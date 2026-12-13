// Internal-link graph: pick the articles that are genuinely related to a given one.
// Used by the article page ("مواضيع ذات صلة") and the home "أهم الموضوعات" block.
// Relatedness is scored on: same section, shared title/excerpt words, shared keywords,
// and (weakly) how close in time the two stories are. Deterministic, no network.

const AR_DIACRITICS = /[\u064B-\u0652\u0640]/g;
const norm = (s) => String(s || '')
  .replace(AR_DIACRITICS, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

const STOP = new Set(('في من على عن الي إلى مع بعد قبل بين هذا هذه هذي التي الذي كما ان أن او أو ما لا لم لن كل قد هو هي تم يوم اليوم عام العام الجاري جديد جديده جديد ة ضد حتي حتى خلال دون عبر حول ضمن اول أول اكثر أكثر اقل أقل منذ حين عند عبد ال التي عليه عليها اليه إليه بها به لها له منها منه وذلك كذلك ايضا أيضا فقط حيث بينما اما أما الا إلا').split(/\s+/).filter(Boolean));

const tokCache = new Map();
export function tokens(a) {
  const key = a && a.id;
  const stamp = a && (a.updatedAt || a.publishedAt);
  if (key && tokCache.has(key) && tokCache.get(key).stamp === stamp) return tokCache.get(key).set;
  const set = new Set([...norm(a && a.title).split(' '), ...norm(a && a.excerpt).split(' ')]
    .filter((w) => w.length > 3 && !STOP.has(w)));
  if (key) {
    if (tokCache.size > 4000) tokCache.clear();
    tokCache.set(key, { stamp, set });
  }
  return set;
}

export function relatedFor(a, arts, n = 5) {
  if (!a || !Array.isArray(arts) || !arts.length) return [];
  const A = tokens(a);
  const kwA = (a.keywords || []).map(norm).filter(Boolean);
  const t0 = a.publishedAt || 0;
  const scored = [];
  for (const b of arts) {
    if (!b || b.id === a.id || !b.slug) continue;
    let s = 0;
    if (b.category && b.category === a.category) s += 4;
    const B = tokens(b);
    let shared = 0;
    A.forEach((w) => { if (B.has(w)) shared += 1; });
    s += Math.min(shared, 6) * 2;
    const bt = norm(b.title) + ' ' + norm(b.excerpt);
    for (const k of kwA) if (k.length > 2 && bt.includes(k)) s += 3;
    for (const k of (b.keywords || [])) { const nk = norm(k); if (nk.length > 2 && norm(a.title).includes(nk)) s += 2; }
    const gapH = Math.abs(t0 - (b.publishedAt || 0)) / 3600000;
    if (gapH < 72) s += 1.5; else if (gapH < 24 * 14) s += 0.5;
    if (s > 0) scored.push([s, b]);
  }
  scored.sort((x, y) => (y[0] - x[0]) || ((y[1].publishedAt || 0) - (x[1].publishedAt || 0)));
  const out = [];
  const perCat = {};
  for (const [, b] of scored) {
    if (out.length >= n) break;
    const c = b.category || '_';
    if ((perCat[c] || 0) >= 3) continue;
    perCat[c] = (perCat[c] || 0) + 1;
    out.push(b);
  }
  for (const [, b] of scored) { if (out.length >= n) break; if (!out.includes(b)) out.push(b); }
  return out;
}

// Topic chips for the home page: the keywords that recur most across recent stories,
// each pointing at the newest article that carries it (a real, working destination).
export function topTopics(arts, limit = 10) {
  const counts = new Map();
  const newest = new Map();
  for (const a of arts) {
    const kws = new Set([...(a.keywords || []), ...String(a.title || '').split(/[«»:"،.:!؟()\-–—|]+/)].map((x) => String(x).trim()).filter((x) => x.length >= 5 && x.length <= 34 && x.split(/\s+/).length <= 4));
    for (const k of kws) {
      const nk = norm(k);
      if (!nk || STOP.has(nk) || nk.split(' ').every((w) => STOP.has(w) || w.length < 3)) continue;
      counts.set(k, (counts.get(k) || 0) + 1);
      if (!newest.has(k) || (a.publishedAt || 0) > (newest.get(k).publishedAt || 0)) newest.set(k, a);
    }
  }
  return [...counts.entries()]
    .filter(([k, c]) => c >= 2)
    .sort((x, y) => y[1] - x[1])
    .slice(0, limit)
    .map(([kw, count]) => ({ kw, count, a: newest.get(kw) }))
    .filter((x) => x.a && x.a.slug);
}
