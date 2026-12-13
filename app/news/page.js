import { getSettings, getCats, publishedArticles } from '@/lib/data';
import Link from 'next/link';
import { Row } from '@/components/Parts';
// Static (ISR) on purpose: reading searchParams made this the most expensive page on the site —
// every visit and every bot hit re-rendered the whole listing on the server. Page 1 is prerendered
// and refreshed on publish; deeper navigation goes to /archive.
export const revalidate = 3600;
export async function generateMetadata() {
  const arts = await publishedArticles();
  const newest = arts[0];
  return {
    title: 'آخر الأخبار',
    description: `آخر الأخبار كما نشرها لماح${newest ? ` - أحدث خبر: ${String(newest.title).slice(0, 90)}` : ''}. ${arts.length.toLocaleString('ar-EG')} خبر منشور حتى الآن، مرتبة من الأحدث للأقدم.`,
    alternates: { canonical: '/news' },
  };
}
export default async function News() {
  const s = await getSettings(); const cats = await getCats();
  const all = await publishedArticles(); const per = Math.max(24, Number(s.postsPerPage) || 24);
  const shown = all.slice(0, per);
  return (<div className="w sec">
    <div className="ph1"><h1>آخر الأخبار</h1><p>كل ما نشرناه بترتيب الأحدث.</p></div>
    <div className="rows">{shown.map((a) => <Row key={a.id} a={a} cats={cats} />)}</div>
    <div style={{ marginTop: 12, fontSize: 14, fontWeight: 700 }}><Link href="/archive" style={{ color: 'var(--link)' }}>كل المقالات في الأرشيف ←</Link></div>
  </div>);
}
