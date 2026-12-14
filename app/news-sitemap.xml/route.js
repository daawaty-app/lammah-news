import { publishedArticles, getSettings, siteUrl } from '@/lib/data';
// Always the newest set: Google News polls this file and must never receive a stale copy.
export const dynamic = 'force-dynamic';
export const revalidate = 0;
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export async function GET() {
  const u = siteUrl(); const s = await getSettings(); const cut = Date.now() - 48 * 3600000;
  const list = (await publishedArticles()).filter((a) => a.publishedAt >= cut && !a.sample).slice(0, 1000);
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' + list.map((a) =>
    `<url><loc>${u}/article/${encodeURIComponent(a.slug)}</loc><news:news><news:publication><news:name>${esc(s.name || 'لماح')}</news:name><news:language>ar</news:language></news:publication><news:publication_date>${new Date(a.publishedAt).toISOString()}</news:publication_date><news:title>${esc(a.seoTitle || a.title)}</news:title></news:news></url>`).join('\n') + '\n</urlset>';
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'no-store, max-age=0, must-revalidate', 'x-lammah-generated': String(Date.now()) } });
}
