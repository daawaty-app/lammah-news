import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { checkToken, keyOk, makeToken, adminKeySet, hashPw, pwOk } from '@/lib/auth';
import * as D from '@/lib/data';
import { persistent, set, get, del, hset, hdel, hgetall, J } from '@/lib/store';

export const dynamic = 'force-dynamic';
const bad = (m, c = 400) => Response.json({ ok: false, error: m }, { status: c });
const audit = async (who, role, act, info = '') => { try { const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6); await hset('lm:audit', id, JSON.stringify({ at: Date.now(), who, role, act, info: String(info).slice(0, 140) })); } catch {} };
const tries = globalThis.__lm_tries || (globalThis.__lm_tries = new Map());

export async function POST(req, { params }) {
  const { action } = await params;
  let b = {}; try { b = await req.json(); } catch {}
  const ck = await cookies();
  if (action === 'login') {
    const ip = req.headers.get('x-forwarded-for') || 'x'; const t = tries.get(ip) || { n: 0, at: Date.now() };
    if (Date.now() - t.at > 600000) { t.n = 0; t.at = Date.now(); }
    if (t.n >= 8) return bad('محاولات كتير، استنى شوية', 429);
    if (!adminKeySet() && process.env.NODE_ENV === 'production') return bad('مفتاح الأدمن غير مضبوط على السيرفر');
    const un = String(b.user || '').trim().toLowerCase();
    let tok = null;
    if (!un || un === 'owner' || un === 'admin') { if (keyOk(b.key)) tok = makeToken('owner', 'owner'); }
    else { const u = J((await hgetall('lm:users'))[un]); if (u && u.disabled && pwOk(b.key, u.salt, u.hash)) { await audit(un, 'editor', 'login.blocked', 'حساب موقوف'); return bad('الحساب موقوف، كلم المالك', 403); } if (u && pwOk(b.key, u.salt, u.hash)) { tok = makeToken('editor', un); await hset('lm:users', un, JSON.stringify({ ...u, last: Date.now() })); } else keyOk('x'); }
    if (!tok) { t.n++; tries.set(ip, t); await audit(un || 'owner', '', 'login.fail', 'محاولة دخول فاشلة'); return bad('بيانات الدخول غلط', 401); }
    await audit(un || 'owner', un && un !== 'owner' && un !== 'admin' ? 'editor' : 'owner', 'login.ok', '');
    ck.set('lm_admin', tok, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14 });
    return Response.json({ ok: true });
  }
  if (action === 'logout') { ck.delete('lm_admin'); return Response.json({ ok: true }); }
  const me = checkToken(ck.get('lm_admin')?.value);
  if (!me) return bad('غير مصرح', 401);
  let perms = null; let roleName = 'المالك';
  if (me.role === 'editor') {
    const u = J((await hgetall('lm:users'))[me.user]);
    const r = u && J((await hgetall('lm:roles'))[u.role]);
    if (!u || !r || u.disabled) { ck.delete('lm_admin'); return bad('غير مصرح', 401); }
    perms = new Set(r.perms || []); roleName = r.name;
    if (r.v !== 2 && perms.has('articles.publish')) { perms.add('articles.breaking'); perms.add('media.delete'); }
    if (r.v !== 2 && perms.has('media')) perms.add('media.delete');
    if (r.v !== 2 && (perms.has('articles.write') || perms.has('articles.editAll'))) perms.add('analytics');
    const need = {
      'article.get': ['articles.write', 'articles.editAll'], 'article.save': ['articles.write', 'articles.editAll'], 'article.delete': ['articles.delete'], 'article.bulk': ['articles.publish'],
      'media.upload': ['media'], 'media.delete': ['media.delete'], 'audit.list': ['audit'], 'cats.save': ['taxonomy'], 'authors.save': ['taxonomy'], 'pages.save': ['pages'], 'settings.save': ['settings'],
      'subs.delete': ['inbox'], 'msgs.update': ['inbox'], 'msgs.delete': ['inbox'], 'export': ['backup'], 'import': ['backup'], 'reset.samples': ['backup'],
    };
    if (['bootstrap', 'stats'].includes(action)) { /* any account */ }
    else if (!need[action] || !need[action].some((x) => perms.has(x))) return bad('ليس لديك صلاحية لهذا الإجراء', 403);
  }
  const can = (x) => !perms || perms.has(x);
  if (['article.save', 'article.delete', 'article.bulk', 'settings.save', 'cats.save', 'authors.save', 'pages.save', 'media.upload', 'media.delete', 'users.save', 'users.delete', 'roles.delete', 'import', 'export', 'reset.samples'].includes(action)) await audit(me.user, me.role, action, b.article?.title || b.id || b.user || (b.ids || []).length || '');
  const ok = (x = {}) => Response.json({ ok: true, ...x });

  switch (action) {
    case 'bootstrap': {
      const [settings, cats, authors, pages, arts, subs, msgs, media] = await Promise.all([D.getSettings(), D.getCats(), D.getAuthors(), D.getPages(), D.allArticles(), D.subscribers(), D.messages(), hgetall('lm:media')]);
      return ok({ role: me.role, me: me.user, roleName, perms: perms ? [...perms] : null, persistent, settings, cats, authors, pages, articles: arts.filter((x) => can('articles.editAll') || x.createdBy === me.user || !perms).map(D.stripBody).sort((a, b) => b.updatedAt - a.updatedAt), subs: can('inbox') ? subs : [], msgs: can('inbox') ? msgs : [], media: Object.values(media).map(J).filter(Boolean).sort((a, b) => b.at - a.at) });
    }
    case 'users.list': { if (me.role !== 'owner') return bad('للمالك فقط', 403); const u = await hgetall('lm:users'); const arts = await D.allArticles(); return ok({ users: Object.entries(u).map(([k, v]) => { const x = J(v) || {}; return { user: k, name: x.name || k, role: x.role, at: x.at, last: x.last || 0, disabled: !!x.disabled, count: arts.filter((a) => a.createdBy === k).length }; }), roles: Object.entries(await hgetall('lm:roles')).map(([k, v]) => ({ id: k, ...J(v) })) }); }
    case 'users.toggle': { if (me.role !== 'owner') return bad('للمالك فقط', 403); const x = J((await hgetall('lm:users'))[String(b.user)]); if (!x) return bad('الحساب غير موجود'); await hset('lm:users', String(b.user), JSON.stringify({ ...x, disabled: !x.disabled })); await audit(me.user, me.role, x.disabled ? 'user.enable' : 'user.disable', b.user); return ok(); }
    case 'audit.list': { const o = await hgetall('lm:audit'); const l = Object.entries(o).map(([k, v]) => ({ id: k, ...J(v) })).filter((x) => x.at).sort((a, b) => b.at - a.at); if (l.length > 400) for (const x of l.slice(400)) await hdel('lm:audit', x.id); return ok({ log: l.slice(0, 200) }); }
    case 'users.save': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const un = String(b.user || '').trim().toLowerCase(); const pw = String(b.password || '');
      if (!/^[a-z0-9_.-]{3,30}$/.test(un) || ['owner', 'admin'].includes(un)) return bad('اسم المستخدم: حروف انجليزي وأرقام 3-30، ومش owner/admin');
      const roles = await hgetall('lm:roles'); if (!roles[b.role]) return bad('اختار دور');
      const ex = J((await hgetall('lm:users'))[un]);
      if (!ex && pw.length < 8) return bad('الباسورد 8 حروف على الأقل');
      if (pw && pw.length < 8) return bad('الباسورد 8 حروف على الأقل');
      let salt = ex?.salt, hash = ex?.hash; if (pw) { salt = crypto.randomBytes(16).toString('hex'); hash = hashPw(pw, salt); }
      await hset('lm:users', un, JSON.stringify({ name: b.name || un, role: b.role, salt, hash, at: ex?.at || Date.now() })); return ok();
    }
    case 'users.delete': if (me.role !== 'owner') return bad('للمالك فقط', 403); await hdel('lm:users', String(b.user)); return ok();
    case 'roles.save': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const name = String(b.name || '').trim(); if (!name) return bad('اسم الدور مطلوب');
      const ALL = ['articles.write', 'articles.editAll', 'articles.delete', 'articles.publish', 'articles.breaking', 'media', 'media.delete', 'taxonomy', 'pages', 'settings', 'inbox', 'backup', 'analytics', 'audit'];
      const id = b.id && /^[a-z0-9]+$/.test(b.id) ? b.id : D.rid();
      await hset('lm:roles', id, JSON.stringify({ v: 2, name, desc: String(b.desc || '').slice(0, 120), perms: (b.perms || []).filter((x) => ALL.includes(x)) })); await audit(me.user, me.role, 'role.save', name); return ok({ id });
    }
    case 'roles.delete': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const us = Object.values(await hgetall('lm:users')).map(J).filter(Boolean);
      if (us.some((u) => u.role === b.id)) return bad('فيه حسابات على الدور ده، غيّر دورهم الأول');
      await hdel('lm:roles', String(b.id)); return ok();
    }
    case 'article.get': { const l = await D.allArticles(); const a = l.find((x) => x.id === b.id); if (a && perms && !can('articles.editAll') && a.createdBy !== me.user) return bad('مش مقالك', 403); return a ? ok({ article: a }) : bad('مش موجود', 404); }
    case 'article.save': {
      const a = b.article || {}; if (!a.title?.trim()) return bad('العنوان مطلوب');
      const all = await D.allArticles(); const old = all.find((x) => x.id === a.id);
      if (old && perms && !can('articles.editAll') && old.createdBy !== me.user) return bad('مش مقالك', 403);
      const id = old ? old.id : D.rid();
      let slug = a.slug?.trim() ? D.slugify(a.slug) : D.slugify(a.title);
      if (all.some((x) => x.slug === slug && x.id !== id)) slug += '-' + id.slice(0, 4);
      const now = Date.now();
      const out = {
        id, slug, title: a.title.trim(), excerpt: (a.excerpt || '').trim(), body: a.body || '', category: a.category || 'news',
        tags: (a.tags || []).map((t) => String(t).trim()).filter(Boolean), author: a.author || 'lammah', image: a.image || '',
        status: ['draft', 'published', 'scheduled'].includes(a.status) ? a.status : 'draft', featured: !!a.featured, breaking: !!a.breaking,
        pinHours: Math.max(0.25, Number(a.pinHours) || 2), pinnedAt: a.featured ? ((old && old.featured && old.pinnedAt) ? old.pinnedAt : now) : 0,
        seoTitle: a.seoTitle || '', seoDesc: a.seoDesc || '', sample: false,
        imgCaption: a.imgCaption || '', srcName: a.srcName || '', srcUrl: a.srcUrl || '', imgNote: a.imgNote || '', imgTitle: a.imgTitle || '', imgUrl: a.imgUrl || '', imgAuthor: a.imgAuthor || '', imgLic: a.imgLic || '',
        publishedAt: a.publishedAt ? Number(a.publishedAt) : (old?.publishedAt || now), updatedAt: now,
      };
      out.createdBy = old?.createdBy || (perms ? me.user : 'owner');
      if (perms && !can('articles.publish')) { out.status = old ? old.status : 'draft'; }
      if (perms && !can('articles.breaking')) { out.featured = old ? !!old.featured : false; out.breaking = old ? !!old.breaking : false; out.pinnedAt = old ? old.pinnedAt || 0 : 0; }
      if (out.status === 'published' && (!old || old.status === 'draft') && !a.publishedAt) out.publishedAt = now;
      await D.saveArticle(out); return ok({ id, slug });
    }
    case 'article.delete': { const all = await D.allArticles(); for (const id of [].concat(b.ids || b.id)) { const a = all.find((x) => x.id === id); if (perms && a && !can('articles.editAll') && a.createdBy !== me.user) continue; await D.deleteArticle(id); } return ok(); }
    case 'article.bulk': {
      const all = await D.allArticles();
      for (const id of b.ids || []) { const a = all.find((x) => x.id === id); if (!a) continue; if (perms && !can('articles.editAll') && a.createdBy !== me.user) continue; await D.saveArticle({ ...a, status: b.status, updatedAt: Date.now(), publishedAt: b.status === 'published' && a.status === 'draft' ? Date.now() : a.publishedAt }); }
      return ok();
    }
    case 'settings.save': { const cur = await D.getSettings(); await D.saveSettings({ ...cur, ...b.settings }); return ok(); }
    case 'cats.save': await D.saveCats(b.cats); return ok();
    case 'authors.save': await D.saveAuthors(b.authors); return ok();
    case 'pages.save': await D.savePages(b.pages); return ok();
    case 'media.upload': {
      const m = String(b.data || '').match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/); if (!m) return bad('صورة غير صالحة');
      if (m[2].length > 900000) return bad('الصورة كبيرة (الحد حوالي 650 كيلوبايت)');
      const id = D.rid(); await set('lm:img:' + id, m[1] + '|' + m[2]);
      const rec = { id, url: '/api/img/' + id, name: String(b.name || 'image').slice(0, 80), size: Math.round(m[2].length * 0.75), at: Date.now() };
      await hset('lm:media', id, JSON.stringify(rec)); return ok({ media: rec });
    }
    case 'media.delete': await del('lm:img:' + b.id); await hdel('lm:media', b.id); return ok();
    case 'subs.delete': await hdel('lm:subs', b.id); return ok();
    case 'msgs.update': { const raw = await D.hget('lm:msgs', b.id); const m = D.J(raw); if (m) { m.read = b.read !== false; await hset('lm:msgs', b.id, JSON.stringify(m)); } return ok(); }
    case 'msgs.delete': await hdel('lm:msgs', b.id); return ok();
    case 'export': {
      const arts = await D.allArticles();
      return ok({ backup: { v: 1, at: Date.now(), settings: await D.getSettings(), cats: await D.getCats(), authors: await D.getAuthors(), pages: await D.getPages(), articles: arts, subs: await D.subscribers() } });
    }
    case 'import': {
      const x = b.backup; if (!x || x.v !== 1) return bad('ملف غير صالح');
      if (x.settings) await D.saveSettings(x.settings); if (x.cats) await D.saveCats(x.cats); if (x.authors) await D.saveAuthors(x.authors); if (x.pages) await D.savePages(x.pages);
      for (const a of x.articles || []) await D.saveArticle(a);
      await set('lm:seeded', '1'); return ok();
    }
    case 'reset.samples': { const l = await D.allArticles(); for (const a of l.filter((x) => x.sample)) await D.deleteArticle(a.id); return ok(); }
    case 'stats': {
      const arts = await D.allArticles(); const pub = arts.filter((a) => a.status === 'published');
      return ok({ total: arts.length, published: pub.length, drafts: arts.filter((a) => a.status === 'draft').length, views: arts.reduce((n, a) => n + a.views, 0), top: [...arts].sort((a, b) => b.views - a.views).slice(0, 8).map((a) => ({ id: a.id, title: a.title, views: a.views })) });
    }
    default: return bad('غير معروف', 404);
  }
}
