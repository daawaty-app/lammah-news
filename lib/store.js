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
export async function get(key) {
  if (!persistent) return mem.s.get(key) ?? null;
  return redis(['GET', key]);
}
export async function set(key, val) {
  if (!persistent) { mem.s.set(key, val); return 'OK'; }
  return redis(['SET', key, val]);
}
export async function del(key) {
  if (!persistent) { mem.s.delete(key); return 1; }
  return redis(['DEL', key]);
}
export async function incr(key, by = 1) {
  if (!persistent) { const v = (Number(mem.s.get(key)) || 0) + by; mem.s.set(key, String(v)); return v; }
  return redis(['INCRBY', key, by]);
}
export async function hgetall(key) {
  if (!persistent) { return Object.fromEntries(mem.h.get(key) || []); }
  const a = (await redis(['HGETALL', key])) || [];
  const o = {};
  for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1];
  return o;
}
export async function hset(key, field, val) {
  if (!persistent) { if (!mem.h.has(key)) mem.h.set(key, new Map()); mem.h.get(key).set(field, val); return 1; }
  return redis(['HSET', key, field, val]);
}
export async function hget(key, field) {
  if (!persistent) return (mem.h.get(key) || new Map()).get(field) ?? null;
  return redis(['HGET', key, field]);
}
export async function hdel(key, field) {
  if (!persistent) { (mem.h.get(key) || new Map()).delete(field); return 1; }
  return redis(['HDEL', key, field]);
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
