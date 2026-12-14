import { publishedArticles, getCats, siteUrl } from '@/lib/data';
// Always regenerated: a cached copy must never lag behind the published set.
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export default async function sitemap() {
  const u = siteUrl(); const a = await publishedArticles(); const c = await getCats();
  const pages = ['about','identity','team','editorial','platforms','privacy','terms'].map((k) => ({ url: `${u}/p/${k}` }));
  return [{ url: u + '/', lastModified: new Date() }, { url: u + '/news', lastModified: new Date() }, { url: u + '/archive', lastModified: new Date(a[0]?.updatedAt || a[0]?.publishedAt || Date.now()) }, { url: u + '/breaking', lastModified: new Date() }, { url: u + '/matches', lastModified: new Date() }, ...pages, ...c.map((x) => ({ url: `${u}/category/${x.slug}`, lastModified: new Date(a.find((y) => y.category === x.id)?.publishedAt || Date.now()) })), ...a.map((x) => ({ url: `${u}/article/${encodeURIComponent(x.slug)}`, lastModified: new Date(x.updatedAt || x.publishedAt) }))];
}
