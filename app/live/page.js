import { getSettings } from '@/lib/data';
import { getMatches } from '@/lib/matches';
import { LivePage } from '@/components/Matches';
export const metadata = { title: 'مباشر الآن', description: 'المباريات الجارية الآن بالنتيجة والدقيقة، ومباريات اليوم القادمة، وتتحدث تلقائيًا كل بضع دقائق.', alternates: { canonical: '/live' } };
export const revalidate = 600;
export default async function Page() {
  const s = await getSettings(); const ids = s.matchLeagues?.length ? s.matchLeagues : null;
  const m = await getMatches(ids, 0, 1);
  return (<div className="w sec"><div className="ph1"><h1><span className="lvdot" /> مباشر الآن</h1><p>النتائج والدقيقة بتتحدث تلقائيًا كل بضع دقائق. التوقيت بتوقيت القاهرة.</p></div>
    <LivePage initial={m} />
    <p className="meta" style={{ marginTop: 24 }}>مصدر البيانات: ESPN والموقع المجاني TheSportsDB. قد تتأخر النتائج بضع دقائق. <a href="/matches" style={{ textDecoration: 'underline' }}>جدول كل المباريات</a></p></div>);
}
