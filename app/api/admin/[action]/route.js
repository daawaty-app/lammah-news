import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { checkToken, keyOk, makeToken, adminKeySet, hashPw, pwOk, adminPath, SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/auth';
import * as D from '@/lib/data';
import { persistent, set, get, del, hset, hdel, hgetall, hget, J } from '@/lib/store';

export const dynamic = 'force-dynamic';
globalThis.__lm_nocache = true;
const bad = (m, c = 400) => Response.json({ ok: false, error: m }, { status: c });
const audit = async (who, role, act, info = '') => { try { const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6); await hset('lm:audit', id, JSON.stringify({ at: Date.now(), who, role, act, info: String(info).slice(0, 140) })); } catch {} };
const TR = 'lm:trash'; const TTL = 30 * 864e5;
const trashPut = async (kind, data, title, by, extra = {}) => { const id = D.rid(); await hset(TR, id, JSON.stringify({ id, kind, title: String(title || '').slice(0, 200), data, deletedAt: Date.now(), deletedBy: by, ...extra })); return id; };
const trashAll = async () => { const o = await hgetall(TR); const out = []; for (const [k, v] of Object.entries(o)) { const t = J(v); if (!t) continue; if (Date.now() - t.deletedAt > TTL) { if (t.kind === 'media') await del('lm:img:' + t.data.id); await hdel(TR, k); continue; } out.push(t); } return out.sort((a, b) => b.deletedAt - a.deletedAt); };
const tries = globalThis.__lm_tries || (globalThis.__lm_tries = new Map());
// Login throttling: RL_MAX failed tries inside RL_WIN minutes per IP, stored in the database so
// every server instance shares the same counter (memory map is only a fallback).
const RL_WIN = 15 * 60 * 1000; const RL_MAX = 5;

export async function POST(req, { params }) {
  const { action } = await params;
  let b = {}; try { b = await req.json(); } catch {}
  const ck = await cookies();
  if (action === 'login') {
    const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim() || 'x';
    const f = 'ip:' + crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24);
    let rl = null;
    try { rl = J(await hget('lm:rl', f)); } catch {}
    if (!rl) rl = tries.get(f) || null;
    if (!rl || Date.now() - rl.at > RL_WIN) rl = { n: 0, at: Date.now() };
    if (rl.n >= RL_MAX) return Response.json({ ok: false, error: 'محاولات كتير، استنى ربع ساعة' }, { status: 429, headers: { 'retry-after': String(Math.max(60, Math.ceil((RL_WIN - (Date.now() - rl.at)) / 1000))) } });
    if (!adminKeySet() && process.env.NODE_ENV === 'production') return bad('مفتاح الأدمن غير مضبوط على السيرفر');
    const un = String(b.user || '').trim().toLowerCase();
    let tok = null;
    if (!un || un === 'owner' || un === 'admin') {
      let okKey = false;
      const opw = J(await hget('lm:ownerpw', 'pw'));
      if (opw && opw.salt && opw.hash) okKey = pwOk(b.key, opw.salt, opw.hash);
      else okKey = keyOk(b.key);
      if (okKey) tok = makeToken('owner', 'owner');
    }
    else { const u = J((await hgetall('lm:users'))[un]); if (u && u.disabled && pwOk(b.key, u.salt, u.hash)) { await audit(un, 'editor', 'login.blocked', 'حساب موقوف'); return bad('الحساب موقوف، كلم المالك', 403); } if (u && pwOk(b.key, u.salt, u.hash)) { tok = makeToken('editor', un); await hset('lm:users', un, JSON.stringify({ ...u, last: Date.now() })); } else keyOk('x'); }
    if (!tok) {
      rl.n++; tries.set(f, rl);
      try { await hset('lm:rl', f, JSON.stringify(rl)); } catch {}
      await audit(un || 'owner', '', 'login.fail', 'محاولة دخول فاشلة');
      return bad('بيانات الدخول غلط', 401);
    }
    tries.delete(f);
    try { await hdel('lm:rl', f); } catch {}
    await audit(un || 'owner', un && un !== 'owner' && un !== 'admin' ? 'editor' : 'owner', 'login.ok', '');
    ck.set(SESSION_COOKIE, tok, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: SESSION_MAX_AGE });
    return Response.json({ ok: true });
  }
  if (action === 'logout') { ck.delete(SESSION_COOKIE); return Response.json({ ok: true }); }
  const me = checkToken(ck.get(SESSION_COOKIE)?.value);
  if (!me) return bad('غير مصرح', 401);
  let perms = null; let roleName = 'مهند';
  if (me.role === 'editor') {
    const u = J((await hgetall('lm:users'))[me.user]);
    const r = u && J((await hgetall('lm:roles'))[u.role]);
    if (!u || !r || u.disabled) { ck.delete(SESSION_COOKIE); return bad('غير مصرح', 401); }
    perms = new Set(r.perms || []); roleName = r.name;
    if (r.v !== 2 && perms.has('articles.publish')) { perms.add('articles.breaking'); perms.add('media.delete'); }
    if (r.v !== 2 && perms.has('media')) perms.add('media.delete');
    if (r.v !== 2 && (perms.has('articles.write') || perms.has('articles.editAll'))) perms.add('analytics');
    const need = {
      'article.get': ['articles.write', 'articles.editAll'], 'articles.index': ['articles.write', 'articles.editAll'], 'article.save': ['articles.write', 'articles.editAll'], 'article.delete': ['articles.delete'], 'article.bulk': ['articles.publish'],
      'media.upload': ['media'], 'media.delete': ['media.delete'], 'audit.list': ['audit'], 'cats.save': ['taxonomy'], 'authors.save': ['taxonomy'], 'pages.save': ['pages'], 'settings.save': ['settings'],
      'trash.list': ['articles.delete', 'media.delete', 'inbox'], 'trash.restore': ['articles.delete', 'media.delete', 'inbox'], 'trash.update': ['articles.delete', 'media.delete', 'inbox'], 'subs.delete': ['inbox'], 'msgs.update': ['inbox'], 'msgs.delete': ['inbox'], 'export': ['backup'], 'import': ['backup'], 'img.restore': ['backup'], 'reset.samples': ['backup'],
    };
    if (['bootstrap', 'stats', 'pw.request', 'pw.status'].includes(action)) { /* any account */ }
    else if (!need[action] || !need[action].some((x) => perms.has(x))) return bad('ليس لديك صلاحية لهذا الإجراء', 403);
  }
  const can = (x) => !perms || perms.has(x);
  if (['article.save', 'article.delete', 'article.bulk', 'settings.save', 'cats.save', 'authors.save', 'pages.save', 'media.upload', 'media.delete', 'users.save', 'users.delete', 'roles.delete', 'import', 'export', 'reset.samples', 'trash.restore', 'trash.purge', 'trash.empty', 'trash.update', 'subs.delete', 'msgs.delete'].includes(action)) await audit(me.user, me.role, action, b.article?.title || b.title || b.id || b.user || (b.ids || []).length || '');
  const ok = (x = {}) => Response.json({ ok: true, ...x });
  const mapArts = (arts) => arts.filter((x) => can('articles.editAll') || x.createdBy === me.user || !perms).map((x) => { const r = D.stripBody(x); if (typeof r.bodyLen !== 'number') r.bodyLen = String(x.body || '').length; if (typeof r.hasH2 !== 'boolean') r.hasH2 = /^##\s/m.test(String(x.body || '')); return r; }).sort((a, b) => b.updatedAt - a.updatedAt);

  switch (action) {
    // Authenticated callers can ask where the panel lives; the answer never leaves a session.
    case 'where': return ok({ path: adminPath() });
    // Rotating the owner password: once a hash exists here it replaces the ADMIN_KEY for owner
    // logins, so the old key stops working. Setting it needs an owner session.
    case 'owner.pw': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const nw = String(b.password || '');
      if (nw.length < 12) return bad('كلمة السر 12 حرف على الأقل');
      const salt = crypto.randomBytes(16).toString('hex');
      await hset('lm:ownerpw', 'pw', JSON.stringify({ salt, hash: hashPw(nw, salt), at: Date.now() }));
      await audit(me.user, me.role, 'owner.pw', 'تغيير كلمة سر المالك');
      return ok();
    }
    case 'owner.pw.status': { if (me.role !== 'owner') return bad('للمالك فقط', 403); const r = J(await hget('lm:ownerpw', 'pw')); return ok({ set: !!(r && r.hash), at: (r && r.at) || 0 }); }
    case 'bootstrap': {
      const [settings, cats, authors, pages, subs, msgs, media] = await Promise.all([D.getSettings(), D.getCats(), D.getAuthors(), D.getPages(), D.subscribers(), D.messages(), hgetall('lm:media')]);
      return ok({ trashN: (await trashAll()).length, role: me.role, me: me.user, roleName, perms: perms ? [...perms] : null, persistent, settings, cats, authors, pages, subs: can('inbox') ? subs : [], msgs: can('inbox') ? msgs : [], media: Object.values(media).map(J).filter(Boolean).sort((a, b) => b.at - a.at) });
    }
    case 'articles.index': { const arts = await D.articlesIndex(); return ok({ articles: mapArts(arts) }); }
    case 'users.list': { if (me.role !== 'owner') return bad('للمالك فقط', 403); const u = await hgetall('lm:users'); const arts = await D.articlesIndex(); return ok({ users: Object.entries(u).map(([k, v]) => { const x = J(v) || {}; return { user: k, name: x.name || k, role: x.role, at: x.at, last: x.last || 0, disabled: !!x.disabled, count: arts.filter((a) => a.createdBy === k).length }; }), roles: Object.entries(await hgetall('lm:roles')).map(([k, v]) => ({ id: k, ...J(v) })) }); }
    case 'users.toggle': { if (me.role !== 'owner') return bad('للمالك فقط', 403); const x = J((await hgetall('lm:users'))[String(b.user)]); if (!x) return bad('الحساب غير موجود'); await hset('lm:users', String(b.user), JSON.stringify({ ...x, disabled: !x.disabled })); await audit(me.user, me.role, x.disabled ? 'user.enable' : 'user.disable', b.user); return ok(); }
    case 'audit.list': { const o = await hgetall('lm:audit'); const l = Object.entries(o).map(([k, v]) => ({ id: k, ...J(v) })).filter((x) => x.at).sort((a, b) => b.at - a.at); if (l.length > 400) for (const x of l.slice(400)) await hdel('lm:audit', x.id); return ok({ log: l.slice(0, 200) }); }
    case 'xq.list': { const s = await D.getSettings(); return ok({ autoPub: s.autoPub || null, xAuto: s.xAuto || null, xq: await D.getXq() }); }
    case 'xq.push': {
      if (!can('articles.write')) return bad('غير مصرح', 403);
      const rows = Array.isArray(b.rows) ? b.rows : [];
      const cur = await D.getXq(); const seen = new Set(cur.map((x) => x.slug));
      const add = rows.filter((r) => r && r.slug && !seen.has(String(r.slug))).map((r) => ({ slug: String(r.slug).slice(0, 200), title: String(r.title || '').slice(0, 240), url: String(r.url || '').slice(0, 300), at: Number(r.at) || Date.now(), status: 'pending' }));
      const next = [...add, ...cur].slice(0, 200); await D.saveXq(next);
      return ok({ added: add.length, total: next.length });
    }
    case 'xq.import': {
      if (!can('articles.write')) return bad('غير مصرح', 403);
      const hrs = Math.max(1, Math.min(168, Number(b.hours) || 48));
      const since = Date.now() - hrs * 3600e3;
      const arts = (await D.allArticles()).filter((a) => a.status === 'published' && (a.publishedAt || 0) >= since).sort((x, y) => (y.publishedAt || 0) - (x.publishedAt || 0));
      const cur = await D.getXq(); const seen = new Set(cur.map((x) => x.slug));
      const add = arts.filter((a) => a.slug && !seen.has(a.slug)).map((a) => ({ slug: String(a.slug).slice(0, 200), title: String(a.title || '').slice(0, 240), url: '/article/' + a.slug, at: Number(a.publishedAt) || Date.now(), status: 'pending' }));
      const next = [...add, ...cur].slice(0, 200); await D.saveXq(next);
      await audit(me.user, me.role, 'xq.import', add.length + ' items / ' + hrs + 'h');
      return ok({ added: add.length, total: next.length });
    }
    case 'xq.mark': {
      if (!can('articles.write')) return bad('غير مصرح', 403);
      const st = ['pending', 'approved', 'skipped', 'posted'].includes(b.status) ? b.status : 'pending';
      const cur = await D.getXq();
      const next = cur.map((x) => (x.slug === String(b.slug) ? { ...x, status: st, markedAt: Date.now(), markedBy: me.user, ...(b.postUrl ? { postUrl: String(b.postUrl).slice(0, 300) } : {}) } : x));
      await D.saveXq(next); await audit(me.user, me.role, 'xq.mark', String(b.slug) + ' ' + st);
      return ok();
    }
    case 'xq.clear': {
      if (!can('articles.write')) return bad('غير مصرح', 403);
      const keep = (await D.getXq()).filter((x) => x.status !== 'skipped' && x.status !== 'posted');
      await D.saveXq(keep); return ok({ total: keep.length });
    }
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
    case 'pw.request': {
      if (me.role === 'owner') return bad('المالك بيغيّر كلمته من إعدادات السيرفر');
      const cur = String(b.current || ''); const nw = String(b.password || '');
      if (nw.length < 8) return bad('الكلمة الجديدة 8 حروف على الأقل');
      if (nw === cur) return bad('الكلمة الجديدة لازم تختلف عن الحالية');
      const u = J((await hgetall('lm:users'))[me.user]); if (!u || !pwOk(cur, u.salt, u.hash)) return bad('كلمة السر الحالية غلط');
      const salt = crypto.randomBytes(16).toString('hex');
      await hset('lm:pwreq', me.user, JSON.stringify({ user: me.user, name: u.name || me.user, salt, hash: hashPw(nw, salt), at: Date.now() }));
      await audit(me.user, me.role, 'pw.request', 'طلب تغيير كلمة السر'); return ok();
    }
    case 'pw.status': { const r = J((await hgetall('lm:pwreq'))[me.user]); return ok({ pending: !!r, at: r?.at || 0 }); }
    case 'pw.list': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const o = await hgetall('lm:pwreq'); return ok({ reqs: Object.values(o).map(J).filter(Boolean).map((r) => ({ user: r.user, name: r.name, at: r.at })).sort((a, b) => b.at - a.at) });
    }
    case 'pw.approve': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const un = String(b.user || ''); const r = J((await hgetall('lm:pwreq'))[un]); if (!r) return bad('الطلب مش موجود');
      const u = J((await hgetall('lm:users'))[un]); if (!u) { await hdel('lm:pwreq', un); return bad('الحساب مش موجود'); }
      await hset('lm:users', un, JSON.stringify({ ...u, salt: r.salt, hash: r.hash })); await hdel('lm:pwreq', un);
      await audit(me.user, me.role, 'pw.approve', un); return ok();
    }
    case 'pw.reject': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const un = String(b.user || ''); await hdel('lm:pwreq', un); await audit(me.user, me.role, 'pw.reject', un); return ok();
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
    case 'article.get': { const a = await D.articleById(b.id); if (a && perms && !can('articles.editAll') && a.createdBy !== me.user) return bad('مش مقالك', 403); return a ? ok({ article: a }) : bad('مش موجود', 404); }
    case 'article.save': {
      const a = b.article || {}; if (!a.title?.trim()) return bad('العنوان مطلوب');
      const all = await D.articlesIndex(); let old = all.find((x) => x.id === a.id);
      const now = Date.now();
      // Publish-time dedup: a story already on the site never gets a second URL.
      // Same slug (with or without the -xxxx suffix) or the same normalised title inside 72h
      // updates that article instead of creating one; a very close title is refused with 409
      // so the caller can pass {merge: id} on purpose.
      const normT = (t) => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
      const toks = (t) => new Set(normT(t).split(' ').filter((w) => w.length > 2));
      const jac = (x, y) => { const A = toks(x), B = toks(y); if (!A.size || !B.size) return 0; let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n / (A.size + B.size - n); };
      const WIN = 72 * 3600e3;
      const baseSlug = a.slug?.trim() ? D.slugify(a.slug) : D.slugify(a.title);
      let merged = false;
      if (!old && !b.force) {
        const pool = all.filter((x) => !x.sample);
        let dup = pool.find((x) => x.slug === baseSlug || x.slug.replace(/-[a-z0-9]{4}$/, '') === baseSlug);
        if (!dup) { const nt = normT(a.title); dup = pool.find((x) => normT(x.title) === nt && Math.abs(now - (x.publishedAt || 0)) < WIN); }
        if (dup) { old = dup; merged = true; }
        else {
          const close = pool.filter((x) => Math.abs(now - (x.publishedAt || 0)) < WIN && jac(x.title, a.title) >= 0.8).slice(0, 3);
          if (close.length) return Response.json({ ok: false, error: 'قريب من مقال موجود — لو نفس الموضوع ابعت نفس الـ id أو force', dup: close.map((x) => ({ id: x.id, slug: x.slug, title: x.title, at: x.publishedAt })) }, { status: 409 });
        }
      }
      if (old && perms && !can('articles.editAll') && old.createdBy !== me.user) return bad('مش مقالك', 403);
      if (b.auto && old && old.status !== 'draft') return ok({ id: old.id, slug: old.slug, skipped: true });
      const id = old ? old.id : D.rid();
      const st0 = await D.getSettings();
      let slug = merged ? old.slug : (a.slug?.trim() ? D.slugify(a.slug) : D.slugify(a.title));
      if (all.some((x) => x.slug === slug && x.id !== id)) slug += '-' + id.slice(0, 4);
      const out = {
        id, slug, title: a.title.trim(), excerpt: (a.excerpt || '').trim(), body: a.body || '', category: a.category || 'news',
        tags: (a.tags || []).map((t) => String(t).trim()).filter(Boolean), keywords: (a.keywords || []).map((t) => String(t).trim()).filter(Boolean).slice(0, 12), author: a.author || 'lammah', image: a.image || '',
        status: ['draft', 'published', 'scheduled'].includes(a.status) ? a.status : 'draft', featured: !!a.featured, breaking: !!a.breaking, brkHours: Math.min(168, Math.max(0.25, Number(a.brkHours) || 12)),
        pinHours: Math.max(0.25, Number(a.pinHours) || Number(st0.pinHoursDefault) || 2), pinnedAt: a.featured ? ((old && old.featured && old.pinnedAt) ? old.pinnedAt : now) : 0,
        seoTitle: a.seoTitle || '', seoDesc: a.seoDesc || '', sample: false,
        imgCaption: a.imgCaption || '', notes: a.notes || '', srcName: a.srcName || '', srcUrl: a.srcUrl || '', imgNote: a.imgNote || '', imgTitle: a.imgTitle || '', imgUrl: a.imgUrl || '', imgAuthor: a.imgAuthor || '', imgLic: a.imgLic || '',
        publishedAt: a.publishedAt ? Number(a.publishedAt) : (old?.publishedAt || now), updatedAt: now,
      };
      out.createdBy = old?.createdBy || (perms ? me.user : 'owner');
      if (perms && !can('articles.publish')) { out.status = old ? old.status : 'draft'; }
      if (perms && !can('articles.breaking')) { out.featured = old ? !!old.featured : false; out.breaking = old ? !!old.breaking : false; out.pinnedAt = old ? old.pinnedAt || 0 : 0; }
      if (out.status === 'published' && (!old || old.status === 'draft') && !a.publishedAt) out.publishedAt = now;
      await D.saveArticle(out); return ok({ id, slug, ...(merged ? { merged: true, mergedFrom: old.slug } : {}) });
    }
    case 'article.delete': { const tids = []; for (const id of [].concat(b.ids || b.id)) { const a = await D.articleById(id); if (!a) continue; if (perms && !can('articles.editAll') && a.createdBy !== me.user) continue; tids.push(await trashPut('article', a, a.title, me.user)); await D.deleteArticle(id); } return ok({ trashed: tids }); }
    case 'article.bulk': {
      for (const id of b.ids || []) { const a = await D.articleById(id); if (!a) continue; if (perms && !can('articles.editAll') && a.createdBy !== me.user) continue; await D.saveArticle({ ...a, status: b.status, updatedAt: Date.now(), publishedAt: b.status === 'published' && a.status === 'draft' ? Date.now() : a.publishedAt }); }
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
    case 'media.delete': { const rec = J(await hget('lm:media', b.id)); if (!rec) return ok({ trashed: [] }); const t = await trashPut('media', rec, rec.name, me.user); await hdel('lm:media', b.id); return ok({ trashed: [t] }); }
    case 'subs.delete': { const rec = J(await hget('lm:subs', b.id)); if (!rec) return ok({ trashed: [] }); const t = await trashPut('sub', rec, rec.email, me.user); await hdel('lm:subs', b.id); return ok({ trashed: [t] }); }
    case 'msgs.update': { const raw = await D.hget('lm:msgs', b.id); const m = D.J(raw); if (m) { m.read = b.read !== false; await hset('lm:msgs', b.id, JSON.stringify(m)); } return ok(); }
    case 'msgs.delete': { const rec = J(await hget('lm:msgs', b.id)); if (!rec) return ok({ trashed: [] }); const t = await trashPut('msg', rec, (rec.subject || rec.message || '').slice(0, 80) || rec.name, me.user); await hdel('lm:msgs', b.id); return ok({ trashed: [t] }); }
    case 'export': {
      const arts = await D.allArticles();
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const mraw = await hgetall('lm:media'); const media = Object.values(mraw).map((v) => J(v)).filter(Boolean);
      return ok({ backup: { v: 2, at: Date.now(), site: 'lammah', settings: await D.getSettings(), cats: await D.getCats(), authors: await D.getAuthors(), pages: await D.getPages(), articles: arts, subs: await D.subscribers(), msgs: await D.messages(), media } });
    }
    case 'import': {
      const x = b.backup; if (!x || (x.v !== 1 && x.v !== 2)) return bad('ملف غير صالح');
      if (x.v === 2 && me.role !== 'owner') return bad('للمالك فقط', 403);
      for (const m of x.msgs || []) if (m && m.id) await hset('lm:msgs', m.id, JSON.stringify(m));
      for (const m of x.media || []) if (m && m.id) await hset('lm:media', m.id, JSON.stringify(m));
      for (const e of x.subs || []) { if (e && e.id) await hset('lm:subs', e.id, JSON.stringify(e)); }
      if (x.settings) await D.saveSettings(x.settings); if (x.cats) await D.saveCats(x.cats); if (x.authors) await D.saveAuthors(x.authors); if (x.pages) await D.savePages(x.pages);
      for (const a of x.articles || []) await D.saveArticle(a, { skipPing: true, skipPurge: true });
      if ((x.articles || []).length) await D.purgePagesNow();
      await set('lm:seeded', '1'); return ok();
    }
    case 'img.restore': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const id = String(b.id || ''); const m = String(b.data || '').match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/);
      if (!/^[\w-]{4,40}$/.test(id) || !m || m[2].length > 1500000) return bad('صورة غير صالحة');
      await set('lm:img:' + id, m[1] + '|' + m[2]); return ok();
    }
    case 'img.gc': {
      if (me.role !== 'owner') return bad('للمالك فقط', 403);
      const ids = [].concat(b.ids || []).map(String).filter((x) => /^[\w-]{4,40}$/.test(x));
      if (!ids.length || ids.length > 200) return bad('قائمة غير صالحة');
      const origin = new URL(req.url).origin;
      const out = { checked: 0, deleted: 0, kept: 0, bytes: 0, fails: [] };
      for (const id of ids) {
        let head = null; try { head = await fetch(origin + '/imgs/' + id + '.jpg', { method: 'HEAD', cache: 'no-store' }); } catch {}
        if (!head || !head.ok) { out.kept++; out.fails.push(id); continue; }
        out.checked++;
        const raw = await get('lm:img:' + id); out.bytes += (raw || '').length;
        await del('lm:img:' + id); out.deleted++;
      }
      await audit(me.user, me.role, 'img.gc', out.deleted + '/' + ids.length);
      return ok(out);
    }
    case 'reset.samples': { const l = await D.allArticles(); for (const a of l.filter((x) => x.sample)) { await trashPut('article', a, a.title, me.user); await D.deleteArticle(a.id); } return ok(); }
    case 'trash.list': {
      const okKind = (k) => !perms || (k === 'article' && can('articles.delete')) || (k === 'media' && can('media.delete')) || ((k === 'msg' || k === 'sub') && can('inbox'));
      const items = (await trashAll()).filter((t) => okKind(t.kind));
      return ok({ items, ttlDays: 30, canPurge: !perms });
    }
    case 'trash.restore': {
      const all = await trashAll(); const ids = [].concat(b.ids || b.id); const done = [];
      const arts = await D.articlesIndex();
      for (const id of ids) {
        const t = all.find((x) => x.id === id); if (!t) continue;
        if (perms && !((t.kind === 'article' && can('articles.delete')) || (t.kind === 'media' && can('media.delete')) || ((t.kind === 'msg' || t.kind === 'sub') && can('inbox')))) continue;
        if (t.kind === 'article') {
          const a = { ...t.data }; if (b.asDraft) a.status = 'draft';
          if (arts.some((x) => x.slug === a.slug && x.id !== a.id)) a.slug += '-' + a.id.slice(0, 4);
          if (arts.some((x) => x.id === a.id)) a.id = D.rid();
          const views = a.views || 0; delete a.views; a.updatedAt = Date.now(); await D.saveArticle(a); if (views) await hset('lm:views', a.id, String(views)); arts.push(a);
        } else if (t.kind === 'media') await hset('lm:media', t.data.id, JSON.stringify(t.data));
        else if (t.kind === 'sub') await hset('lm:subs', t.data.id, JSON.stringify(t.data));
        else if (t.kind === 'msg') await hset('lm:msgs', t.data.id, JSON.stringify(t.data));
        await hdel(TR, id); done.push(id);
      }
      return ok({ restored: done });
    }
    case 'trash.update': {
      const t = J(await hget(TR, b.id)); if (!t) return bad('العنصر مش موجود في السلة', 404);
      const p = b.patch || {};
      if (t.kind === 'article') {
        const F = ['title', 'slug', 'excerpt', 'body', 'category', 'author', 'image', 'seoTitle', 'seoDesc', 'imgCaption', 'srcName', 'srcUrl', 'imgNote', 'imgTitle', 'imgUrl', 'imgAuthor', 'imgLic', 'status'];
        for (const k of F) if (typeof p[k] === 'string') t.data[k] = k === 'slug' ? D.slugify(p[k] || t.data.title) : p[k];
        if (Array.isArray(p.tags)) t.data.tags = p.tags.map((x) => String(x).trim()).filter(Boolean);
        if (typeof p.featured === 'boolean') t.data.featured = p.featured; if (typeof p.breaking === 'boolean') t.data.breaking = p.breaking;
        t.title = t.data.title;
      } else if (t.kind === 'media') { if (typeof p.name === 'string') { t.data.name = p.name.slice(0, 80); t.title = t.data.name; } }
      else if (t.kind === 'sub') { if (typeof p.email === 'string') { t.data.email = p.email.trim(); t.title = t.data.email; } }
      else if (t.kind === 'msg') { for (const k of ['name', 'email', 'subject', 'message']) if (typeof p[k] === 'string') t.data[k] = p[k]; t.title = (t.data.subject || t.data.message || '').slice(0, 80) || t.data.name; }
      t.editedAt = Date.now(); t.editedBy = me.user; await hset(TR, t.id, JSON.stringify(t)); return ok({ item: t });
    }
    case 'trash.purge': {
      if (perms) return bad('للمالك فقط', 403);
      const all = await trashAll(); const ids = [].concat(b.ids || b.id); let n = 0;
      for (const id of ids) { const t = all.find((x) => x.id === id); if (!t) continue; if (t.kind === 'media') await del('lm:img:' + t.data.id); await hdel(TR, id); n++; }
      return ok({ purged: n });
    }
    case 'trash.empty': {
      if (perms) return bad('للمالك فقط', 403);
      const all = await trashAll(); for (const t of all) { if (t.kind === 'media') await del('lm:img:' + t.data.id); await hdel(TR, t.id); }
      return ok({ purged: all.length });
    }
    case 'idx.backfill': { if (me.role !== 'owner') return bad('للمالك فقط', 403); const n = await D.backfillIndexMeta(); return ok({ rows: n }); }
    case 'stats': {
      const arts = await D.articlesIndex(); const pub = arts.filter((a) => a.status === 'published');
      return ok({ total: arts.length, published: pub.length, drafts: arts.filter((a) => a.status === 'draft').length, views: arts.reduce((n, a) => n + a.views, 0), top: [...arts].sort((a, b) => b.views - a.views).slice(0, 8).map((a) => ({ id: a.id, title: a.title, views: a.views })) });
    }
    default: return bad('غير معروف', 404);
  }
}
