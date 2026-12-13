// Which articles are worth putting in the sitemap. A young site with more than 1,500 URLs
// spreads Google's crawl budget thin, so the sitemap carries the strongest pages only:
// the longest, best-structured, illustrated articles, plus everything published in the last
// week (fresh news still deserves a crawl).
export const SITEMAP_TOP = 500;
export const SITEMAP_FRESH_DAYS = 2;

// Works on the light index (bodyLen, hasH2) and on full articles alike.
export const artScore = (a) => {
  const len = Number(a && a.bodyLen) || String((a && a.body) || '').length;
  const h2 = a && (a.hasH2 || /^##\s/m.test(String(a.body || ''))) ? 400 : 0;
  const img = a && a.image ? 300 : 0;
  const kw = Array.isArray(a && a.keywords) && a.keywords.length ? 100 : 0;
  return len + h2 + img + kw;
};

export function sitemapArticles(all, now = Date.now()) {
  const live = (all || []).filter((a) => a && a.status === 'published' && a.slug);
  const fresh = live.filter((a) => now - (a.publishedAt || 0) < SITEMAP_FRESH_DAYS * 86400000);
  const top = live.slice().sort((x, y) => artScore(y) - artScore(x)).slice(0, SITEMAP_TOP);
  const seen = new Set();
  const out = [];
  for (const a of [...fresh, ...top]) {
    if (seen.has(a.slug)) continue;
    seen.add(a.slug);
    out.push(a);
  }
  return out;
}
