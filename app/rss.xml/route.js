import { getSettings, publishedArticles, siteUrl } from '@/lib/data';
// 60-second CDN cache with background refresh (was force-dynamic; too much CPU on the free plan).
export const revalidate = 60;
const x = (s) => String(s || '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
export async function GET() {
  const s = await getSettings();
  const l = (await publishedArticles()).slice(0, 50);
  const u = siteUrl();
  const logo = (s.logo || '/logo.png').startsWith('http') ? (s.logo || '/logo.png') : u + (s.logo || '/logo.png');
  const items = l.map((a) => {
    const link = `${u}/article/${encodeURIComponent(a.slug)}`;
    const img = a.image ? (String(a.image).startsWith('http') ? a.image : u + a.image) : logo;
    return `<item><title>${x(a.title)}</title><link>${link}</link><guid isPermaLink="false">${x(a.id)}</guid>` +
      `<pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>` +
      `<dc:creator>${x(s.name)}</dc:creator><category>${x((s.cats || []).find?.(() => false) ? '' : '')}${x(a.category || '')}</category>` +
      `<description>${x(a.excerpt || '')}</description>` +
      `<enclosure url="${x(img)}" type="image/jpeg" length="0" />` +
      `<media:content url="${x(img)}" medium="image" type="image/jpeg" />` +
      `</item>`;
  }).join('');
  const last = l[0] ? new Date(l[0].publishedAt).toUTCString() : new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>` +
    `<title>${x(s.name)}</title><link>${u}</link><description>${x(s.description)}</description><language>ar</language>` +
    `<copyright>${x(s.name)} - ${new Date().getFullYear()}</copyright><lastBuildDate>${last}</lastBuildDate>` +
    `<image><url>${x(logo)}</url><title>${x(s.name)}</title><link>${u}</link></image>` +
    `<atom:link href="${u}/rss.xml" rel="self" type="application/rss+xml" />` +
    `${items}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=60, stale-while-revalidate=60' } });
}
