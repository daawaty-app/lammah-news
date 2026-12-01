import { get } from '@/lib/store';
export const dynamic = 'force-dynamic';
const H = { 'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable' };
export async function GET(req, { params }) {
  const { id: raw } = await params;
  const id = raw.replace(/[^\w-]/g, '');
  try {
    const r = await fetch(new URL('/imgs/' + id + '.jpg', req.url));
    if (r.ok && (r.headers.get('content-type') || '').startsWith('image/')) {
      return new Response(await r.arrayBuffer(), { headers: { ...H, 'content-type': 'image/jpeg', 'x-src': 'static' } });
    }
  } catch (e) {}
  const v = await get('lm:img:' + id);
  if (!v) return new Response('not found', { status: 404 });
  const i = v.indexOf('|'); const mime = v.slice(0, i); const buf = Buffer.from(v.slice(i + 1), 'base64');
  return new Response(buf, { headers: { ...H, 'content-type': mime, 'x-src': 'redis' } });
}
