import { getSettings, getCats, publishedArticles } from '@/lib/data';
import { Row, Pager } from '@/components/Parts';
export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const page = Math.max(1, Number(sp.page) || 1);
  return { title: 'آخر الأخبار', alternates: { canonical: page > 1 ? `/news?page=${page}` : '/news' } };
}
export const revalidate = 300;
export default async function News({ searchParams }) {
  const sp = await searchParams; const s = await getSettings(); const cats = await getCats();
  const all = await publishedArticles(); const per = s.postsPerPage || 12;
  const page = Math.max(1, Number(sp.page) || 1); const pages = Math.ceil(all.length / per);
  return (<div className="w sec">
    <div className="ph1"><h1>آخر الأخبار</h1><p>كل ما نشرناه بترتيب الأحدث.</p></div>
    <div className="rows">{all.slice((page - 1) * per, page * per).map((a) => <Row key={a.id} a={a} cats={cats} />)}</div>
    <Pager page={page} pages={pages} base="/news" />
  </div>);
}
