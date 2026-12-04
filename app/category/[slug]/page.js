import { notFound } from 'next/navigation';
import { getSettings, getCats, publishedArticles } from '@/lib/data';
import Link from 'next/link';
import { ago } from '@/lib/data';
import { Card, Pager, Row, Bds, Thumb, dt, SecHead, MostRead } from '@/components/Parts';
export const revalidate = 60;
export async function generateMetadata({ params }) { const { slug } = await params; const c = (await getCats()).find((x) => x.slug === decodeURIComponent(slug)); return { title: c?.name || 'قسم', description: c?.desc }; }
export default async function Cat({ params, searchParams }) {
  const { slug } = await params; const sp = await searchParams;
  const s = await getSettings(); const cats = await getCats();
  const c = cats.find((x) => x.slug === decodeURIComponent(slug)); if (!c) notFound();
  const all = (await publishedArticles()).filter((a) => a.category === c.id);
  const per = s.postsPerPage || 12; const page = Math.max(1, Number(sp.page) || 1);
  const list = all.slice((page - 1) * per, page * per);
  const first = page === 1 ? list[0] : null;
  const side = page === 1 ? list.slice(1, 4) : [];
  const rest = page === 1 ? list.slice(4) : list;
  const most = [...all].sort((a, b) => b.views - a.views).slice(0, 6);
  const others = cats.filter((x) => x.id !== c.id);
  return (<div className="w sec">
    <div className="ph1"><h1>{c.name}</h1><p>{c.desc}</p><div className="catmeta"><b>{all.length}</b> مقال في هذا القسم</div></div>
    <div className="catchips">{others.map((x) => <Link key={x.id} href={`/category/${x.slug}`}>{x.name}</Link>)}</div>
    {all.length === 0 ? <p>لا توجد مقالات في هذا القسم بعد.</p> : (<>
      {first && (<div className="hero" style={{ marginBottom: 34 }}>
        <Link href={`/article/${first.slug}`} className="lead rv"><Thumb a={first} w={1080} /><div className="ov"><Bds a={first} cats={cats} big /><h1>{dt(first)}</h1><p>{first.excerpt}</p></div></Link>
        <div className="side">{side.map((a) => (<Link key={a.id} href={`/article/${a.slug}`} className="rv"><span className="t"><Thumb a={a} /></span><span><Bds a={a} cats={cats} /><h4>{dt(a)}</h4><span className="meta">{ago(a.publishedAt)}</span></span></Link>))}</div>
      </div>)}
      <div className="cols">
        <div><SecHead title={page === 1 ? 'المزيد في ' + c.name : 'الصفحة ' + page} /><div className="rows">{rest.map((a) => <Row key={a.id} a={a} cats={cats} />)}</div>
          <Pager page={page} pages={Math.ceil(all.length / per)} base={`/category/${c.slug}`} /></div>
        <aside><SecHead title={'الأكثر قراءة في ' + c.name} /><MostRead list={most} /></aside>
      </div>
    </>)}
  </div>);
}
