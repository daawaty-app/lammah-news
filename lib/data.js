import { getJSON, setJSON, hallJSON, hset, hget, hdel, hincr, hgetall, hsetMany, J, set, get, del } from './store';
import { DEFAULT_SETTINGS, DEFAULT_CATS, DEFAULT_AUTHORS, DEFAULT_PAGES, SEED_ARTICLES } from './defaults';

// After any content/settings save, drop every cached page so the next visit re-renders fresh
// (pages are ISR-cached at the edge; the data cache tag is already purged by the store write itself).
let _rp;
async function purgePages(paths) {
  try {
    _rp = _rp || (await import('next/cache')).revalidatePath;
    if (!paths || !paths.length) { _rp('/', 'layout'); return; }
    for (const p of paths) _rp(p);
  } catch {}
}
// Only the pages an article can actually change: the article itself, its section, its author and
// its tags. Everything else keeps its cache, so a publish no longer forces a site-wide re-render.
const articlePaths = (a) => {
  const out = ['/', '/news', '/breaking', '/live', '/matches'];
  if (a.slug) out.push('/article/' + encodeURIComponent(a.slug));
  if (a.category) out.push('/category/' + a.category);
  if (a.author) out.push('/author/' + a.author);
  for (const t of (a.tags || []).slice(0, 6)) out.push('/tag/' + encodeURIComponent(t));
  return out;
};

export async function getSettings() {
  const s = (await getJSON('lm:settings')) || {};
  return { ...DEFAULT_SETTINGS, ...s, social: { ...DEFAULT_SETTINGS.social, ...(s.social || {}) } };
}
export const saveSettings = async (s) => { const r = await setJSON('lm:settings', s); await purgePages(); return r; };

// Queue of articles waiting to go out on X. Kept outside settings so pushing/marking a row
// never purges page caches.
export async function getXq() { const v = await getJSON('lm:xq'); return Array.isArray(v) ? v : []; }
export const saveXq = async (v) => setJSON('lm:xq', (Array.isArray(v) ? v : []).slice(0, 200));
const NOTRED = { news: '#1d3f8f', trend: '#0e7c7b' };
export async function getCats() { const c = (await getJSON('lm:cats')) || DEFAULT_CATS; return c.map((x) => (NOTRED[x.id] && /^#(d9202c|d7263d|c4430a|e[0-9a-f]{5}|f[0-9a-f]{5})$/i.test(x.color || '') ? { ...x, color: NOTRED[x.id] } : x)); }
export const saveCats = async (c) => { const r = await setJSON('lm:cats', c); await purgePages(); return r; };
export async function getAuthors() { return (await getJSON('lm:authors')) || DEFAULT_AUTHORS; }
export const saveAuthors = async (a) => { const r = await setJSON('lm:authors', a); await purgePages(); return r; };
export async function getPages() { return { ...DEFAULT_PAGES, ...((await getJSON('lm:pages')) || {}) }; }
export const savePages = async (p) => { const r = await setJSON('lm:pages', p); await purgePages(); return r; };

let seeded = false;
async function ensureSeed() {
  if (seeded) return;
  // Never auto-seed on the Turso store: the migrated corpus comes from the live site,
  // and re-seeding would republish the starter articles as brand-new posts.
  if (process.env.TURSO_DATABASE_URL) { seeded = true; return; }
  const done = await get('lm:seeded');
  if (!done) {
    const now = Date.now();
    let i = 0;
    for (const a of SEED_ARTICLES) { await hset('lm:art', a.id, JSON.stringify({ ...a, publishedAt: now - i * 3600e3 * 5, updatedAt: now })); i++; }
    await set('lm:seeded', '1');
  }
  seeded = true;
}
const CAPS = { 'salah-trabzonspor-cska-sofia': 'محمد صلاح (صورة أرشيفية)', 'egypt-league-round9-sanctions': 'من مباراة سابقة بين الزمالك والأهلي (أرشيفية)', 'google-fixes-gemini-chrome-memory': 'شريحة ذاكرة رام للحاسوب (توضيحية)', 'farthest-quasar-euclid': 'تصور فني لكوازار بعيد (توضيحي)', 'waraq-fire-toll-32': 'منطقة الوراق على النيل من الفضاء (أرشيفية)', 'sada-alayam-prince-taz': 'قصر الأمير طاز', 'ali-maher-plan-younger-egypt-squad': 'منتخب مصر (أرشيفية)', 'egypt-targets-22bn-fdi-2027-28': 'الحي المالي بالعاصمة الإدارية (توضيحية)', 'national-reading-project-closing-abdeen-palace': 'قصر عابدين (أرشيفية)', 'egypt-denmark-energy-committee-renewables-45-percent-2028': 'توربينات رياح في الزعفرانة (أرشيفية)' };
export async function allArticles() {
  await ensureSeed();
  const list = await hallJSON('lm:art');
  const views = await hgetall('lm:views');
  return list.map((a) => ({ ...seoFill(splitCredit(a)), imgCaption: a.imgCaption || CAPS[a.slug] || '', views: Number(views[a.id] || 0) + (a.views || 0) * 0 }));
}
// Light article index (lm:artidx): every article WITHOUT its body. Listing pages, sitemaps, rss and
// slug resolution read this small hash instead of the full multi-MB corpus; lm:art stays the source
// of truth and is only read whole for admin, search and the AI assistant. Backfilled lazily on first
// read; no existing key is ever deleted.
const IDX = 'lm:artidx';
// Version counter: bumped by every article write. The parsed index is kept per instance and only
// rebuilt when the version changes, so a page render costs one small read instead of re-parsing
// ~1600 JSON rows (the single biggest CPU cost of a render).
const IDXVER = 'lm:idxver';
const g0 = globalThis;
g0.__lm_idx = g0.__lm_idx || { v: null, t: 0, list: null };
async function idxVersion() { try { return String((await get(IDXVER)) || '0'); } catch { return '0'; } }
export async function bumpIndex() { try { g0.__lm_idx = { v: null, t: 0, list: null }; await incr(IDXVER); } catch {} }
async function indexArticles() {
  await ensureSeed();
  const ver = await idxVersion();
  const c = g0.__lm_idx;
  if (c.list && c.v === ver && Date.now() - c.t < 20000) return c.list;
  let idx = await hgetall(IDX);
  if (!Object.keys(idx).length) {
    const corpus = await hallJSON('lm:art');
    idx = {};
    for (const a of corpus) { const s = JSON.stringify(stripBody(a)); idx[a.id] = s; await hset(IDX, a.id, s); }
  }
  const views = await hgetall('lm:views');
  const list = Object.values(idx).map(J).filter(Boolean).map((a) => ({ ...seoFill(splitCredit(a)), imgCaption: a.imgCaption || CAPS[a.slug] || '', views: Number(views[a.id] || 0) }));
  g0.__lm_idx = { v: ver, t: Date.now(), list };
  return list;
}
const CRED = /\n*\*صورة الغلاف:\s*([^\[]*?)\.?\s*\[([^\]]*)\]\((https?:\/\/\S+?)\)،\s*(?:المصور\/)?المصدر:\s*([^،]*)،\s*الترخيص:\s*([^،]*)،[^*]*\*\s*$/;
const REWRITE = /\n*\*أُعيدت صياغة الخبر[^*]*\*\s*$/;
const SRCL = /\n*\*\*المصدر:\*\*\s*\[([^\]]*)\]\((https?:\/\/\S+?)\)\s*$/;
const cut = (t, n) => { t = t.trim(); if (t.length <= n) return t; const c = t.slice(0, n + 1); const i = Math.max(c.lastIndexOf(' '), c.lastIndexOf('،'), c.lastIndexOf(':')); return c.slice(0, i > n * 0.5 ? i : n).replace(/[\s،:\-]+$/, ''); };
function seoFill(a) {
  if (!a || a.seoTitle && a.seoDesc) return a;
  const plain = String(a.body || '').replace(/[#>*_`\-]|!?\[([^\]]*)\]\([^)]*\)/g, ' $1 ').replace(/\s+/g, ' ').trim();
  const first = plain.split(/[.؟!]\s/)[0] || '';
  const base = (a.excerpt || '').trim();
  const desc = cut(base && base.length >= 110 ? base : (base + (base && !/[.؟!]$/.test(base) ? '. ' : ' ') + first).trim(), 155);
  const st = a.seoTitle || cut(a.title || '', 60);
  return { ...a, seoTitle: st.length > 62 ? cut(st, 60) : st, seoDesc: a.seoDesc && a.seoDesc.length >= 110 ? a.seoDesc : desc };
}
function splitCredit(a) {
  if (typeof a.body === 'string') { const t0 = a.body; let b = a.body.replace(CRED, ''); b = b.replace(REWRITE, ''); const sm = b.match(SRCL); if (sm) b = b.replace(SRCL, ''); if (b !== t0) a = { ...a, body: b.trimEnd(), srcName: a.srcName || (sm && sm[1]) || '', srcUrl: a.srcUrl || (sm && sm[2]) || '' }; if (a.body !== t0 && t0.match(CRED)) { const m = t0.match(CRED); a = { ...a, imgNote: a.imgNote || m[1].trim(), imgTitle: a.imgTitle || m[2].trim(), imgUrl: a.imgUrl || m[3], imgAuthor: a.imgAuthor || m[4].trim(), imgLic: a.imgLic || m[5].trim() }; } }
  return a;
}
function splitCreditOld(a) {
  const m = typeof a.body === 'string' && a.body.match(CRED);
  if (!m) return a;
  return { ...a, body: a.body.replace(CRED, '').trimEnd(), imgNote: a.imgNote || m[1].trim(), imgTitle: a.imgTitle || m[2].trim(), imgUrl: a.imgUrl || m[3], imgAuthor: a.imgAuthor || m[4].trim(), imgLic: a.imgLic || m[5].trim() };
}
const live = (a) => a.status === 'published' || (a.status === 'scheduled' && a.publishedAt <= Date.now());
export const isLive = live;
export async function publishedArticles() {
  const l = (await indexArticles()).filter(live);
  return l.sort((a, b) => b.publishedAt - a.publishedAt);
}
export async function getArticleBySlug(slug) {
  const meta = (await indexArticles()).find((a) => a.slug === slug);
  if (!meta) { const l = await allArticles(); return l.find((a) => a.slug === slug) || null; }
  const full = J(await hget('lm:art', meta.id));
  if (!full) return meta;
  return { ...seoFill(splitCredit(full)), imgCaption: full.imgCaption || CAPS[full.slug] || '', views: meta.views };
}
// Admin read path: the light index (no bodies) plus one body only when a single article is needed.
export const articlesIndex = () => indexArticles();
export async function articleById(id) {
  await ensureSeed();
  const meta = J(await hget(IDX, id));
  const full = J(await hget('lm:art', id));
  if (!full) return meta || null;
  return { ...seoFill(splitCredit(full)), imgCaption: full.imgCaption || CAPS[full.slug] || '' };
}
// One-off: put bodyLen/hasH2 into every existing index entry so the admin list and the SEO panel
// keep working from the light index instead of reading the whole corpus.
export async function backfillIndexMeta() {
  const corpus = await hallJSON('lm:art');
  const rows = corpus.map((a) => {
    const body = String(a.body || '');
    return [a.id, JSON.stringify({ ...stripBody(a), bodyLen: body.length, hasH2: /^##\s/m.test(body) })];
  });
  await hsetMany(IDX, rows);
  return rows.length;
}
export const saveArticle = async (a, opts) => {
  await hset('lm:art', a.id, JSON.stringify(a));
  const body = String(a.body || '');
  await hset(IDX, a.id, JSON.stringify({ ...stripBody(a), bodyLen: body.length, hasH2: /^##\s/m.test(body) }));
  await bumpIndex();
  if (!opts || !opts.skipPurge) await purgePages(articlePaths(a));
  if ((!opts || !opts.skipPing) && a.status === 'published' && a.slug && !a.sample) {
    const { pingIndexNow } = await import('./indexnow');
    const u = siteUrl();
    await pingIndexNow([u + '/article/' + encodeURIComponent(a.slug), u + '/', u + '/news']);
  }
};
export const purgePagesNow = () => purgePages();
export const deleteArticle = async (id) => { await hdel('lm:art', id); await hdel(IDX, id); await hdel('lm:views', id); await bumpIndex(); await purgePages(); };
export const addView = (id) => hincr('lm:views', id, 1);

export function stripBody(a) { const { body, ...r } = a; return r; }
export async function subscribers() { return (await hallJSON('lm:subs')).sort((a, b) => b.at - a.at); }
export async function messages() { return (await hallJSON('lm:msgs')).sort((a, b) => b.at - a.at); }
export const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const slugify = (t) => String(t).trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 80) || rid();
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL ? 'https://lammah-news.vercel.app' : 'http://localhost:3000'));
export const fmtDate = (t) => new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long', timeZone: 'Africa/Cairo' }).format(new Date(t));
export const fmtDT = (t) => new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' }).format(new Date(t));
export function ago(t) {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return 'الآن';
  if (d < 3600) return `منذ ${Math.floor(d / 60)} دقيقة`;
  if (d < 86400) return `منذ ${Math.floor(d / 3600)} ساعة`;
  if (d < 86400 * 7) return `منذ ${Math.floor(d / 86400)} يوم`;
  return fmtDate(t);
}
export { hset, hget, hdel, J, set, get, del, getJSON, setJSON };
