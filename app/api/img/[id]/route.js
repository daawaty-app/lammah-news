import { get } from '@/lib/store';
// Images that exist as real files in public/imgs are rewritten straight to the CDN by next.config
// (never reaching this route). Anything else lives in the store under lm:img:<id>. The old
// self-fetch to /imgs/<id>.jpg is gone: it cost one extra function invocation per image request
// and always 404'd for store-only images.
export const revalidate = 31536000;
const H = { 'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable' };
export async function GET(req, { params }) {
  const { id: raw } = await params;
  const id = raw.replace(/[^\w-]/g, '');
  const v = await get('lm:img:' + id);
  if (!v) return new Response('not found', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
  const i = v.indexOf('|'); const mime = v.slice(0, i); const buf = Buffer.from(v.slice(i + 1), 'base64');
  return new Response(buf, { headers: { ...H, 'content-type': mime } });
}
