import { publishedArticles, getCats, getPages, siteUrl } from '@/lib/data';
// 60-second cache: fresh enough for crawlers, cheap enough for the free CPU budget.
export const revalidate = 60;
export default async function sitemap() {
  const u = siteUrl(); const a = await publishedArticles(); const c = await getCats();
  const pg = await getPages();
  // every visible page, so contact/corrections/ads/jobs are listed too
  const pages = Object.values(pg).filter((p) => p && p.slug && !p.hidden).map((p) => ({ url: `${u}/p/${encodeURIComponent(p.slug)}` }));
  return [{ url: u + '/', lastModified: new Date() }, { url: u + '/news', lastModified: new Date() }, { url: u + '/archive', lastModified: new Date(a[0]?.updatedAt || a[0]?.publishedAt || Date.now()) }, { url: u + '/breaking', lastModified: new Date() }, { url: u + '/matches', lastModified: new Date() }, ...pages, ...c.map((x) => ({ url: `${u}/category/${x.slug}`, lastModified: new Date(a.find((y) => y.category === x.id)?.publishedAt || Date.now()) })), ...a.map((x) => ({ url: `${u}/article/${encodeURIComponent(x.slug)}`, lastModified: new Date(x.updatedAt || x.publishedAt) }))];
}
