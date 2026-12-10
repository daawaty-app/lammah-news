import { getMatches } from '@/lib/matches';
import { getSettings } from '@/lib/data';
export const dynamic = 'force-dynamic';
export async function GET() {
  const s = await getSettings();
  const m = await getMatches(s.matchLeagues?.length ? s.matchLeagues : null);
  return Response.json({ matches: m, at: Date.now() }, { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=600' } });
}
