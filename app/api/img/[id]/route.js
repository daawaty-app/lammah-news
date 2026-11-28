import { get } from '@/lib/store';
export const dynamic = 'force-dynamic';
export async function GET(_, { params }) {
  const { id } = await params;
  const v = await get('lm:img:' + id.replace(/[^\w-]/g, ''));
  if (!v) return new Response('not found', { status: 404 });
  const i = v.indexOf('|'); const mime = v.slice(0, i); const buf = Buffer.from(v.slice(i + 1), 'base64');
  return new Response(buf, { headers: { 'content-type': mime, 'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable' } });
}
