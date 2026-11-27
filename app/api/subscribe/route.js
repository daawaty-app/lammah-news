import { hset, rid } from '@/lib/data';
export async function POST(req) {
  try {
    const { email } = await req.json();
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email || '')) return Response.json({ ok: false, error: 'البريد غير صالح' });
    await hset('lm:subs', String(email).toLowerCase(), JSON.stringify({ id: String(email).toLowerCase(), email: String(email).toLowerCase(), at: Date.now() }));
    return Response.json({ ok: true });
  } catch { return Response.json({ ok: false, error: 'خطأ' }, { status: 400 }); }
}
