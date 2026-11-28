import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { checkToken, keyOk, makeToken, adminKeySet, hashPw, pwOk } from '@/lib/auth';
import * as D from '@/lib/data';
import { persistent, set, get, del, hset, hdel, hgetall, J } from '@/lib/store';

export const dynamic = 'force-dynamic';
const bad = (m, c = 400) => Response.json({ ok: false, error: m }, { status: c });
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
    else { const u = J((await hgetall('lm:users'))[un]); if (u && pwOk(b.key, u.salt, u.hash)) tok = makeToken('editor', un); else keyOk('x'); }
    if (!tok) { t.n++; tries.set(ip, t); return bad('بيانات الدخول غلط', 401); }
    ck.set('lm_admin', tok, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14 });
    return Response.json({ ok: true });
  }
  if (action === 'logout') { ck.delete('lm_admin'); return Response.json({ ok: true }); }
  const me = checkToken(ck.get('lm_admin')?.value);
  if (!me) return bad('غير مصرح', 401);
  if (me.role === 'editor') {
    const users = await hgetall('lm:users');
    if (!users[me.user]) { ck.delete('lm_admin'); return bad('غير مصرح', 401); }
    if (!['bootstrap', 'article.get', 'article.save', 'article.delete', 'article.bulk', 'media.upload', 'stats', 'me.password'].includes(action)) return bad('الصلاحية للمالك فقط', 403);
  }
  const ok = (x = {}) => Response.json({ ok: true, ...x });

  switch (action) {
    case 'bootstrap': {
      const [settings, cats, authors, pages, arts, subs, msgs, media] = await Promise.all([D.getSettings(), D.getCats(), D.getAuthors(), D.getPages(), D.allArticles(), D.subscribers(), D.messages(), hgetall('lm:media')]);
      return ok({ role: me.role, me: me.user, persistent, settings, cats, authors, pages, articles: arts.map(D.stripBody).sort((a, b) => b.updatedAt - a.updatedAt), subs: me.role === 'owner' ? subs : [], msgs: me.role === 'owner' ? msgs : [], media: Object.values(media).map(J).filter(Boolean).sort((a, b) => b.at - a.at) });
    }
    case 'users.list': { const u = await hgetall('lm:users'); return ok({ users: Object.entries(u).map(([k, v]) => ({ user: k, name: (J(v) || {}).name || k, at: (J(v) || {}).at })) }); }
    case 'users.save': {
      const un = String(b.user || '').trim().toLowerCase(); const pw = String(b.password || '');
      if (!/^[a-z0-9_.-]{3,30}$/.test(un) || ['owner', 'admin'].includes(un)) return bad('اسم المستخدم: حروف انجليزي وأرقام 3-30، ومش owner/admin');
      if (pw.length < 8) return bad('الباسورد 8 حروف على الأقل');
      const salt = crypto.randomBytes(16).toString('hex');
      await hset('lm:users', un, JSON.stringify({ name: b.name || un, salt, hash: hashPw(pw, salt), role: 'editor', at: Date.now() })); return ok();
    }
    case 'users.delete': await hdel('lm:users', String(b.user)); return ok();
    case 'article.get': { const l = await D.allArticles(); const a = l.find((x) => x.id === b.id); return a ? ok({ article: a }) : bad('مش موجود', 404); }
    case 'article.save': {
      const a = b.article || {}; if (!a.title?.trim()) return bad('العنوان مطلوب');
      const all = await D.allArticles(); const old = all.find((x) => x.id === a.id);
      const id = old ? old.id : D.rid();
      let slug = a.slug?.trim() ? D.slugify(a.slug) : D.slugify(a.title);
      if (all.some((x) => x.slug === slug && x.id !== id)) slug += '-' + id.slice(0, 4);
      const now = Date.now();
      const out = {
        id, slug, title: a.title.trim(), excerpt: (a.excerpt || '').trim(), body: a.body || '', category: a.category || 'news',
        tags: (a.tags || []).map((t) => String(t).trim()).filter(Boolean), author: a.author || 'lammah', image: a.image || '',
        status: ['draft', 'published', 'scheduled'].includes(a.status) ? a.status : 'draft', featured: !!a.featured, breaking: !!a.breaking,
        seoTitle: a.seoTitle || '', seoDesc: a.seoDesc || '', sample: false,
        publishedAt: a.publishedAt ? Number(a.publishedAt) : (old?.publishedAt || now), updatedAt: now,
      };
      if (out.status === 'published' && (!old || old.status === 'draft') && !a.publishedAt) out.publishedAt = now;
      await D.saveArticle(out); return ok({ id, slug });
    }
    case 'article.delete': for (const id of [].concat(b.ids || b.id)) await D.deleteArticle(id); return ok();
    case 'article.bulk': {
      const all = await D.allArticles();
      for (const id of b.ids || []) { const a = all.find((x) => x.id === id); if (!a) continue; await D.saveArticle({ ...a, status: b.status, updatedAt: Date.now(), publishedAt: b.status === 'published' && a.status === 'draft' ? Date.now() : a.publishedAt }); }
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
