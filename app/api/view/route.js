import { addView } from '@/lib/data';
export async function POST(req) {
  try { const { id } = await req.json(); if (id && /^[\w-]{1,40}$/.test(id)) await addView(id); } catch {}
  return Response.json({ ok: true });
}
