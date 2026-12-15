import { getCats, publishedArticles } from '@/lib/data';
import { Card } from '@/components/Parts';
export const revalidate = 21600;
// Prerender the tags that actually get traffic; anything else still renders on first request.
export async function generateStaticParams() {
  try {
    const cnt = new Map();
    for (const a of await publishedArticles()) for (const t of (a.tags || [])) cnt.set(t, (cnt.get(t) || 0) + 1);
    return [...cnt.entries()].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([t]) => ({ tag: t }));
  } catch { return []; }
}
export async function generateMetadata({ params }) {
  const { tag } = await params; const t = decodeURIComponent(tag);
  return { title: '#' + String(t).trim().replace(/\s+/g, '_'), alternates: { canonical: `/tag/${encodeURIComponent(t)}` }, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } };
}
export default async function Tag({ params }) {
  const { tag } = await params; const t = decodeURIComponent(tag);
  const cats = await getCats(); const all = (await publishedArticles()).filter((a) => (a.tags || []).includes(t)).slice(0, 60);
  return (<div className="w sec"><div className="ph1"><h1>#{String(t).trim().replace(/\s+/g, '_')}</h1><p>{all.length} مقال</p></div>
    <div className="grid g3">{all.map((a) => <Card key={a.id} a={a} cats={cats} />)}</div></div>);
}
