import { getCats, publishedArticles } from '@/lib/data';
import { Card } from '@/components/Parts';
export const revalidate = 3600;
export async function generateMetadata({ params }) {
  const { tag } = await params; const t = decodeURIComponent(tag);
  return { title: '#' + String(t).trim().replace(/\s+/g, '_'), alternates: { canonical: `/tag/${encodeURIComponent(t)}` } };
}
export default async function Tag({ params }) {
  const { tag } = await params; const t = decodeURIComponent(tag);
  const cats = await getCats(); const all = (await publishedArticles()).filter((a) => (a.tags || []).includes(t));
  return (<div className="w sec"><div className="ph1"><h1>#{String(t).trim().replace(/\s+/g, '_')}</h1><p>{all.length} مقال</p></div>
    <div className="grid g3">{all.map((a) => <Card key={a.id} a={a} cats={cats} />)}</div></div>);
}
