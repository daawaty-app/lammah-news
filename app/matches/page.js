import { getSettings } from '@/lib/data';
import { getMatches, LEAGUES } from '@/lib/matches';
import { MatchesPage } from '@/components/Matches';
export const revalidate = 1800;
export const metadata = { title: 'جدول المباريات', description: 'مواعيد ونتائج مباريات الدوري المصري والدوريات الأوروبية ودوري الأبطال.', alternates: { canonical: '/matches' } };
export default async function Page() {
  const s = await getSettings(); const ids = s.matchLeagues?.length ? s.matchLeagues : null;
  const m = await getMatches(ids);
  return (<div className="w sec"><div className="ph1"><h1>جدول المباريات</h1><p>المواعيد بتوقيت القاهرة، وتتحدث تلقائيًا.</p></div>
    <MatchesPage initial={m} leagues={LEAGUES.filter((l) => !ids || ids.includes(l.id))} />
    <p className="meta" style={{ marginTop: 24 }}>مصدر البيانات: ESPN والموقع المجاني TheSportsDB. قد تتأخر النتائج بضع دقائق.</p></div>);
}
