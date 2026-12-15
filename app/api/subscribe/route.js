import { hset, rid } from '@/lib/data';
// Public form: a newsletter signup burst from one IP is almost always a script.
const hits = globalThis.__lm_subrl || (globalThis.__lm_subrl = new Map());
function limited(req, max, win) {
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim() || 'x';
  const t = hits.get(ip) || { n: 0, at: Date.now() };
  if (Date.now() - t.at > win) { t.n = 0; t.at = Date.now(); }
  t.n++; if (hits.size > 5000) hits.clear(); hits.set(ip, t);
  return t.n > max;
}
export async function POST(req) {
  try {
    if (limited(req, 10, 60 * 60 * 1000)) return Response.json({ ok: false, error: 'جرّب بعد شوية' }, { status: 429 });
    const { email } = await req.json();
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email || '')) return Response.json({ ok: false, error: 'البريد غير صالح' });
    await hset('lm:subs', String(email).toLowerCase(), JSON.stringify({ id: String(email).toLowerCase(), email: String(email).toLowerCase(), at: Date.now() }));
    return Response.json({ ok: true });
  } catch { return Response.json({ ok: false, error: 'خطأ' }, { status: 400 }); }
}
