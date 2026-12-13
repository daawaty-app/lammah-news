import { NextResponse } from 'next/server';
import { hget } from '@/lib/store';
import { siteUrl } from '@/lib/data';
// Share redirects are stable per id; cache them at the edge so a viral link doesn't re-run the
// function (and the store read) on every click.
export const revalidate = 21600;

// Short ASCII redirect for sharing (e.g. X/Twitter): /a/<articleId> -> /article/<slug>
// Legacy ids of removed duplicates keep working and point at the surviving article.
const LEGACY = {
  nlm8yjcqav7a: 'karnak-temple-dinner-party-investigation-parliament',
};
export async function GET(req, { params }) {
  const { id } = await params;
  if (!/^[a-z0-9]{2,20}$/i.test(id || '')) return new NextResponse('Not found', { status: 404 });
  if (LEGACY[id]) return NextResponse.redirect(`${siteUrl()}/article/${encodeURIComponent(LEGACY[id])}`, 301);
  let a = null;
  try { a = JSON.parse((await hget('lm:art', id)) || 'null'); } catch { a = null; }
  if (!a || !a.slug || a.status === 'draft' || (a.status === 'scheduled' && a.publishedAt > Date.now())) {
    return new NextResponse('Not found', { status: 404 });
  }
  return NextResponse.redirect(`${siteUrl()}/article/${encodeURIComponent(a.slug)}`, 302);
}
