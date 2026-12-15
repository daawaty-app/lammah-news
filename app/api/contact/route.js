import { hset, rid } from '@/lib/data';
// Public form: keep a light per-IP ceiling so the dashboard inbox can't be flooded.
const hits = globalThis.__lm_formrl || (globalThis.__lm_formrl = new Map());
function limited(req, max, win) {
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim() || 'x';
  const t = hits.get(ip) || { n: 0, at: Date.now() };
  if (Date.now() - t.at > win) { t.n = 0; t.at = Date.now(); }
  t.n++; if (hits.size > 5000) hits.clear(); hits.set(ip, t);
  return t.n > max;
}
export async function POST(req) {
  try {
    if (limited(req, 5, 10 * 60 * 1000)) return Response.json({ ok: false, error: 'بعتّ رسايل كتير، جرّب بعد شوية' }, { status: 429 });
    const b = await req.json(); const lim = (s, n) => String(s || '').slice(0, n);
    if (!b.name || !b.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || '')) return Response.json({ ok: false, error: 'اكتب الاسم والبريد والرسالة' });
    const id = rid();
    await hset('lm:msgs', id, JSON.stringify({ id, name: lim(b.name, 80), email: lim(b.email, 120), subject: lim(b.subject, 120), message: lim(b.message, 4000), at: Date.now(), read: false }));
    return Response.json({ ok: true });
  } catch { return Response.json({ ok: false, error: 'خطأ' }, { status: 400 }); }
}
