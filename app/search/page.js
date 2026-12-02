import { getCats, allArticles, isLive } from '@/lib/data';
import { plain } from '@/lib/md';
import { Row } from '@/components/Parts';
export const metadata = { title: 'بحث' };
export default async function Search({ searchParams }) {
  const sp = await searchParams; const q = String(sp.q || '').trim();
  const cats = await getCats();
  const res = q ? (await allArticles()).filter(isLive).filter((a) => (a.title + ' ' + a.excerpt + ' ' + plain(a.body) + ' ' + (a.tags || []).join(' ')).includes(q)) : [];
  return (<div className="w sec"><div className="ph1"><h1>نتائج البحث{q ? `: ${q}` : ''}</h1><p>{q ? `${res.length} نتيجة` : 'اكتب كلمة في خانة البحث.'}</p></div>
    <div className="rows">{res.map((a) => <Row key={a.id} a={a} cats={cats} />)}</div></div>);
}
