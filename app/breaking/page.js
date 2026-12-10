import { isBrk } from '@/lib/brk';
import { getCats, publishedArticles } from '@/lib/data';
import { Row } from '@/components/Parts';
export const metadata = { title: 'عاجل', description: 'الأخبار العاجلة أولًا بأول، بترتيب الأحدث.', alternates: { canonical: '/breaking' } };
export const revalidate = 300;
export default async function Breaking() {
  const cats = await getCats();
  const all = (await publishedArticles()).filter((a) => isBrk(a)).sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
  return (<div className="w sec">
    <div className="ph1"><h1><span className="lvdot" /> عاجل</h1><p>الأخبار العاجلة فقط، بترتيب الأحدث.</p></div>
    {all.length ? <div className="rows">{all.map((a) => <Row key={a.id} a={a} cats={cats} />)}</div>
      : <div style={{ textAlign: 'center', padding: '60px 16px', border: '1px solid var(--line)', background: 'var(--card)' }}><h2 style={{ margin: '0 0 8px' }}>لا توجد أخبار عاجلة الآن</h2><p className="meta">سنعرض هنا أي خبر عاجل فور نشره. تابع <a href="/news" style={{ textDecoration: 'underline' }}>آخر الأخبار</a>.</p></div>}
  </div>);
}
