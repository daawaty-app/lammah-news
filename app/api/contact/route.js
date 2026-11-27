import { hset, rid } from '@/lib/data';
export async function POST(req) {
  try {
    const b = await req.json(); const lim = (s, n) => String(s || '').slice(0, n);
    if (!b.name || !b.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || '')) return Response.json({ ok: false, error: 'اكتب الاسم والبريد والرسالة' });
    const id = rid();
    await hset('lm:msgs', id, JSON.stringify({ id, name: lim(b.name, 80), email: lim(b.email, 120), subject: lim(b.subject, 120), message: lim(b.message, 4000), at: Date.now(), read: false }));
    return Response.json({ ok: true });
  } catch { return Response.json({ ok: false, error: 'خطأ' }, { status: 400 }); }
}
