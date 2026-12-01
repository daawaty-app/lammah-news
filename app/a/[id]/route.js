import { NextResponse } from 'next/server';
import { hget } from '@/lib/store';
import { siteUrl } from '@/lib/data';

// Short ASCII redirect for sharing (e.g. X/Twitter): /a/<articleId> -> /article/<slug>
export async function GET(req, { params }) {
  const { id } = await params;
  if (!/^[a-z0-9]{6,20}$/i.test(id || '')) return new NextResponse('Not found', { status: 404 });
  let a = null;
  try { a = JSON.parse((await hget('lm:art', id)) || 'null'); } catch { a = null; }
  if (!a || !a.slug || a.status === 'draft' || (a.status === 'scheduled' && a.publishedAt > Date.now())) {
    return new NextResponse('Not found', { status: 404 });
  }
  return NextResponse.redirect(`${siteUrl()}/article/${encodeURIComponent(a.slug)}`, 302);
}
