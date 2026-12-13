import { notFound } from 'next/navigation';
import { getAuthors, getCats, publishedArticles } from '@/lib/data';
import { Card } from '@/components/Parts';
export const revalidate = 21600;
export async function generateStaticParams() {
  try { return (await getAuthors()).map((a) => ({ slug: a.slug })); } catch { return []; }
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { alternates: { canonical: `/author/${encodeURIComponent(decodeURIComponent(slug))}` } };
}
export default async function Author({ params }) {
  const { slug } = await params; const au = (await getAuthors()).find((x) => x.slug === decodeURIComponent(slug)); if (!au) notFound();
  const cats = await getCats(); const all = (await publishedArticles()).filter((a) => a.author === au.id);
  return (<div className="w sec"><div className="ph1"><h1>{au.name}</h1><p>{au.bio}</p></div>
    <div className="grid g3">{all.map((a) => <Card key={a.id} a={a} cats={cats} />)}</div></div>);
}
