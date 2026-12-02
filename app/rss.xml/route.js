import { getSettings, publishedArticles, siteUrl } from '@/lib/data';
const x = (s) => String(s || '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
export const dynamic = 'force-dynamic';
export async function GET() {
  const s = await getSettings(); const l = (await publishedArticles()).slice(0, 30);
  const u = siteUrl();
  const items = l.map((a) => `<item><title>${x(a.title)}</title><link>${u}/article/${encodeURIComponent(a.slug)}</link><guid>${a.id}</guid><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate><description>${x(a.excerpt)}</description></item>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${x(s.name)}</title><link>${u}</link><description>${x(s.description)}</description><language>ar</language>${items}</channel></rss>`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=600' } });
}
