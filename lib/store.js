// Storage: Upstash/Vercel KV Redis REST when env vars exist, otherwise in-memory (dev only).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const persistent = !!(URL_ && TOKEN);
const g = globalThis;
g.__lm_mem = g.__lm_mem || { s: new Map(), h: new Map() };
const mem = g.__lm_mem;

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd), cache: 'no-store' });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
// Edge-cached read: Upstash REST GET endpoint + Next data cache (60s, tag "lm"), so repeat reads
// across instances are served from the cache instead of hitting Upstash on every request.
// Freshness is safe because every write purges the tag (purgeEdge below).
async function redisGet(cmd) {
  const path = cmd.map((c) => encodeURIComponent(String(c))).join('/');
  const r = await fetch(`${URL_}/${path}`, { headers: { Authorization: `Bearer ${TOKEN}` }, next: { revalidate: 60, tags: ['lm'] } });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
let _rt;
async function purgeEdge() {
  try { _rt = _rt || (await import('next/cache')).revalidateTag; _rt('lm'); } catch {}
}
// Read cache (per server instance): the site was suspended by the free-tier bandwidth cap because every request re-read all articles.
const RC = (g.__lm_rc = g.__lm_rc || new Map());
const RC_TTL = 90000;
const cacheable = (k) => !g.__lm_nocache && !String(k).startsWith('lm:img:');
// Edge cache eligibility: everything except binary image blobs (too big / already CDN-cached via /api/img).
const edgeOk = (k) => persistent && !String(k).startsWith('lm:img:');
async function cached(k, fn) {
  if (!cacheable(k)) return fn();
  const h = RC.get(k);
  if (h && Date.now() - h.t < RC_TTL) return h.v;
  const v = await fn();
  if (RC.size > 200) RC.clear();
  RC.set(k, { t: Date.now(), v });
  return v;
}
const bust = (k) => { RC.delete('g:' + k); RC.delete('h:' + k); };
export async function get(key) {
  if (!persistent) return mem.s.get(key) ?? null;
  return cached('g:' + key, () => (edgeOk(key) ? redisGet(['GET', key]) : redis(['GET', key])));
}
export async function set(key, val) {
  if (!persistent) { mem.s.set(key, val); return 'OK'; }
  bust(key); const r = await redis(['SET', key, val]); await purgeEdge(); return r;
}
export async function del(key) {
  if (!persistent) { mem.s.delete(key); return 1; }
  bust(key); const r = await redis(['DEL', key]); await purgeEdge(); return r;
}
export async function incr(key, by = 1) {
  if (!persistent) { const v = (Number(mem.s.get(key)) || 0) + by; mem.s.set(key, String(v)); return v; }
  return redis(['INCRBY', key, by]);
}
export async function hgetall(key) {
  if (!persistent) { return Object.fromEntries(mem.h.get(key) || []); }
  // lm:art hgetall = full article corpus incl. bodies; too large for the 2MB data-cache entry limit, kept no-store.
  const a = (await cached('h:' + key, () => (edgeOk(key) && key !== 'lm:art' ? redisGet(['HGETALL', key]) : redis(['HGETALL', key])))) || [];
  const o = {};
  for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1];
  return o;
}
export async function hset(key, field, val) {
  if (!persistent) { if (!mem.h.has(key)) mem.h.set(key, new Map()); mem.h.get(key).set(field, val); return 1; }
  bust(key); const r = await redis(['HSET', key, field, val]); await purgeEdge(); return r;
}
export async function hget(key, field) {
  if (!persistent) return (mem.h.get(key) || new Map()).get(field) ?? null;
  return edgeOk(key) ? redisGet(['HGET', key, field]) : redis(['HGET', key, field]);
}
export async function hdel(key, field) {
  if (!persistent) { (mem.h.get(key) || new Map()).delete(field); return 1; }
  bust(key); const r = await redis(['HDEL', key, field]); await purgeEdge(); return r;
}
export async function hincr(key, field, by = 1) {
  if (!persistent) { const m = mem.h.get(key) || new Map(); const v = (Number(m.get(field)) || 0) + by; if (!mem.h.has(key)) mem.h.set(key, m); m.set(field, String(v)); return v; }
  return redis(['HINCRBY', key, field, by]);
}
export const J = (s) => { try { return JSON.parse(s); } catch { return null; } };
export async function getJSON(key) { const v = await get(key); return v ? J(v) : null; }
export async function setJSON(key, obj) { return set(key, JSON.stringify(obj)); }
export async function hallJSON(key) {
  const o = await hgetall(key);
  return Object.values(o).map(J).filter(Boolean);
}
