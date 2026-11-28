import { getJSON, setJSON, hallJSON, hset, hget, hdel, hincr, hgetall, J, set, get, del } from './store';
import { DEFAULT_SETTINGS, DEFAULT_CATS, DEFAULT_AUTHORS, DEFAULT_PAGES, SEED_ARTICLES } from './defaults';

export async function getSettings() {
  const s = (await getJSON('lm:settings')) || {};
  return { ...DEFAULT_SETTINGS, ...s, social: { ...DEFAULT_SETTINGS.social, ...(s.social || {}) } };
}
export const saveSettings = (s) => setJSON('lm:settings', s);
export async function getCats() { return (await getJSON('lm:cats')) || DEFAULT_CATS; }
export const saveCats = (c) => setJSON('lm:cats', c);
export async function getAuthors() { return (await getJSON('lm:authors')) || DEFAULT_AUTHORS; }
export const saveAuthors = (a) => setJSON('lm:authors', a);
export async function getPages() { return { ...DEFAULT_PAGES, ...((await getJSON('lm:pages')) || {}) }; }
export const savePages = (p) => setJSON('lm:pages', p);

let seeded = false;
async function ensureSeed() {
  if (seeded) return;
  const done = await get('lm:seeded');
  if (!done) {
    const now = Date.now();
    let i = 0;
    for (const a of SEED_ARTICLES) { await hset('lm:art', a.id, JSON.stringify({ ...a, publishedAt: now - i * 3600e3 * 5, updatedAt: now })); i++; }
    await set('lm:seeded', '1');
  }
  seeded = true;
}
export async function allArticles() {
  await ensureSeed();
  const list = await hallJSON('lm:art');
  const views = await hgetall('lm:views');
  return list.map((a) => ({ ...splitCredit(a), views: Number(views[a.id] || 0) + (a.views || 0) * 0 }));
}
const CRED = /\n*\*صورة الغلاف:\s*([^\[]*?)\.?\s*\[([^\]]*)\]\((https?:\/\/\S+?)\)،\s*المصدر:\s*([^،]*)،\s*الترخيص:\s*([^،]*)،[^*]*\*\s*$/;
function splitCredit(a) {
  const m = typeof a.body === 'string' && a.body.match(CRED);
  if (!m) return a;
  return { ...a, body: a.body.replace(CRED, '').trimEnd(), imgNote: a.imgNote || m[1].trim(), imgTitle: a.imgTitle || m[2].trim(), imgUrl: a.imgUrl || m[3], imgAuthor: a.imgAuthor || m[4].trim(), imgLic: a.imgLic || m[5].trim() };
}
const live = (a) => a.status === 'published' || (a.status === 'scheduled' && a.publishedAt <= Date.now());
export async function publishedArticles() {
  const l = (await allArticles()).filter(live);
  return l.sort((a, b) => b.publishedAt - a.publishedAt);
}
export async function getArticleBySlug(slug) {
  const l = await allArticles();
  return l.find((a) => a.slug === slug) || null;
}
export const saveArticle = (a) => hset('lm:art', a.id, JSON.stringify(a));
export const deleteArticle = async (id) => { await hdel('lm:art', id); await hdel('lm:views', id); };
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
