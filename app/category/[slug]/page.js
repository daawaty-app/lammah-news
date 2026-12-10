import { notFound } from 'next/navigation';
import { getSettings, getCats, publishedArticles } from '@/lib/data';
import { Card, Pager } from '@/components/Parts';
export const revalidate = 600;
export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params; const s = decodeURIComponent(slug);
  const c = (await getCats()).find((x) => x.slug === s);
  const sp = (await searchParams) || {}; const page = Math.max(1, Number(sp.page) || 1);
  const base = `/category/${encodeURIComponent(s)}`;
  return { title: c?.name || 'قسم', description: c?.desc, alternates: { canonical: page > 1 ? `${base}?page=${page}` : base } };
}
export default async function Cat({ params, searchParams }) {
  const { slug } = await params; const sp = await searchParams;
  const s = await getSettings(); const cats = await getCats();
  const c = cats.find((x) => x.slug === decodeURIComponent(slug)); if (!c) notFound();
  const all = (await publishedArticles()).filter((a) => a.category === c.id);
  const per = s.postsPerPage || 12; const page = Math.max(1, Number(sp.page) || 1);
  return (<div className="w sec">
    <div className="ph1"><h1>{c.name}</h1><p>{c.desc}</p></div>
    {all.length === 0 ? <p>لا توجد مقالات في هذا القسم بعد.</p> : <div className="grid g3">{all.slice((page - 1) * per, page * per).map((a) => <Card key={a.id} a={a} cats={cats} />)}</div>}
    <Pager page={page} pages={Math.ceil(all.length / per)} base={`/category/${c.slug}`} />
  </div>);
}
