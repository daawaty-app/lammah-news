import { publishedArticles, getCats, siteUrl } from '@/lib/data';
export const revalidate = 300;
export default async function sitemap() {
  const u = siteUrl(); const a = await publishedArticles(); const c = await getCats();
  const pages = ['about','privacy','terms','contact','identity','team','editorial','platforms','jobs','disclaimer','ads','corrections','cookies'].map((k) => ({ url: `${u}/p/${k}` }));
  return [{ url: u + '/', lastModified: new Date() }, { url: u + '/news', lastModified: new Date() }, { url: u + '/breaking', lastModified: new Date() }, { url: u + '/matches', lastModified: new Date() }, ...pages, ...c.map((x) => ({ url: `${u}/category/${x.slug}` })), ...a.map((x) => ({ url: `${u}/article/${encodeURIComponent(x.slug)}`, lastModified: new Date(x.updatedAt || x.publishedAt) }))];
}
