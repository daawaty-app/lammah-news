import { publishedArticles, getCats, siteUrl } from '@/lib/data';
export const dynamic = 'force-dynamic';
export default async function sitemap() {
  const u = siteUrl(); const a = await publishedArticles(); const c = await getCats();
  return [{ url: u }, { url: u + '/news' }, ...c.map((x) => ({ url: `${u}/category/${x.slug}` })), ...a.map((x) => ({ url: `${u}/article/${encodeURIComponent(x.slug)}`, lastModified: new Date(x.updatedAt || x.publishedAt) }))];
}
