// Storage: Turso (libSQL over HTTPS) when env vars exist, otherwise in-memory (dev only).
// Same interface as the old Upstash KV store: get/set/del/incr + h* hashes + JSON helpers.
const TURL = process.env.TURSO_DATABASE_URL;
const TTOK = process.env.TURSO_AUTH_TOKEN;
export const persistent = !!(TURL && TTOK);
const g = globalThis;
g.__lm_mem = g.__lm_mem || { s: new Map(), h: new Map() };
const mem = g.__lm_mem;

let _clientPromise;
async function db() {
  if (!_clientPromise) {
    _clientPromise = (async () => {
      const { createClient } = await import('@libsql/client');
      const c = createClient({ url: TURL, authToken: TTOK });
      await c.batch([
        'CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)',
        'CREATE TABLE IF NOT EXISTS h (hkey TEXT NOT NULL, f TEXT NOT NULL, v TEXT, PRIMARY KEY (hkey, f))',
      ]);
      return c;
    })();
  }
  return _clientPromise;
}

// Read cache (per server instance): repeat reads within 90s don't hit the database.
const RC = (g.__lm_rc = g.__lm_rc || new Map());
const RC_TTL = 90000;
// Article data (lm:art / lm:artidx) is never served from the per-instance read cache: a purge
// triggered by a publish or edit can land on another instance whose 90s copy is stale, which
// would then bake the old text into the ISR cache for the whole revalidate window.
const cacheable = (k) => !g.__lm_nocache && !String(k).startsWith('lm:img:') && !/(^|:)lm:art(idx)?$/.test(String(k));
async function cached(k, fn) {
  if (!cacheable(k)) return fn();
  const hit = RC.get(k);
  if (hit && Date.now() - hit.t < RC_TTL) return hit.v;
  const v = await fn();
  if (RC.size > 200) RC.clear();
  RC.set(k, { t: Date.now(), v });
  return v;
}
const bust = (k) => { RC.delete('g:' + k); RC.delete('h:' + k); };

export async function get(key) {
  if (!persistent) return mem.s.get(key) ?? null;
  return cached('g:' + key, async () => {
    const c = await db();
    const r = await c.execute({ sql: 'SELECT v FROM kv WHERE k = ?', args: [key] });
    return r.rows.length ? r.rows[0].v : null;
  });
}
export async function set(key, val) {
  if (!persistent) { mem.s.set(key, val); return 'OK'; }
  bust(key);
  const c = await db();
  await c.execute({ sql: 'INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', args: [key, String(val)] });
  return 'OK';
}
export async function del(key) {
  if (!persistent) { mem.s.delete(key); return 1; }
  bust(key);
  const c = await db();
  const r = await c.execute({ sql: 'DELETE FROM kv WHERE k = ?', args: [key] });
  return r.rowsAffected;
}
export async function incr(key, by = 1) {
  if (!persistent) { const v = (Number(mem.s.get(key)) || 0) + by; mem.s.set(key, String(v)); return v; }
  bust(key);
  const c = await db();
  const r = await c.execute({
    sql: 'INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = CAST(COALESCE(kv.v, \'0\') AS INTEGER) + ? RETURNING v',
    args: [key, String(by), by],
  });
  return Number(r.rows[0].v);
}
export async function hgetall(key) {
  if (!persistent) { return Object.fromEntries(mem.h.get(key) || []); }
  const rows = await cached('h:' + key, async () => {
    const c = await db();
    const r = await c.execute({ sql: 'SELECT f, v FROM h WHERE hkey = ?', args: [key] });
    return r.rows;
  });
  const o = {};
  for (const row of rows || []) o[row.f] = row.v;
  return o;
}
export async function hset(key, field, val) {
  if (!persistent) { if (!mem.h.has(key)) mem.h.set(key, new Map()); mem.h.get(key).set(field, val); return 1; }
  bust(key);
  const c = await db();
  await c.execute({ sql: 'INSERT INTO h (hkey, f, v) VALUES (?, ?, ?) ON CONFLICT(hkey, f) DO UPDATE SET v = excluded.v', args: [key, field, String(val)] });
  return 1;
}
export async function hget(key, field) {
  if (!persistent) return (mem.h.get(key) || new Map()).get(field) ?? null;
  const c = await db();
  const r = await c.execute({ sql: 'SELECT v FROM h WHERE hkey = ? AND f = ?', args: [key, field] });
  return r.rows.length ? r.rows[0].v : null;
}
export async function hdel(key, field) {
  if (!persistent) { (mem.h.get(key) || new Map()).delete(field); return 1; }
  bust(key);
  const c = await db();
  const r = await c.execute({ sql: 'DELETE FROM h WHERE hkey = ? AND f = ?', args: [key, field] });
  return r.rowsAffected;
}
export async function hincr(key, field, by = 1) {
  if (!persistent) { const m = mem.h.get(key) || new Map(); const v = (Number(m.get(field)) || 0) + by; if (!mem.h.has(key)) mem.h.set(key, m); m.set(field, String(v)); return v; }
  bust(key);
  const c = await db();
  const r = await c.execute({
    sql: 'INSERT INTO h (hkey, f, v) VALUES (?, ?, ?) ON CONFLICT(hkey, f) DO UPDATE SET v = CAST(COALESCE(h.v, \'0\') AS INTEGER) + ? RETURNING v',
    args: [key, field, String(by), by],
  });
  return Number(r.rows[0].v);
}
export const J = (s) => { try { return JSON.parse(s); } catch { return null; } };
export async function getJSON(key) { const v = await get(key); return v ? J(v) : null; }
export async function setJSON(key, obj) { return set(key, JSON.stringify(obj)); }
export async function hallJSON(key) {
  const o = await hgetall(key);
  return Object.values(o).map(J).filter(Boolean);
}
