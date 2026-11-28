// Free sources: ESPN public scoreboard (no key) + TheSportsDB test key "123" (Egyptian league).
export const LEAGUES = [
  { id: 'egy.1', name: 'الدوري المصري', src: 'tsdb', tsdb: 4829 },
  { id: 'caf.champions', name: 'دوري أبطال أفريقيا', src: 'espn' },
  { id: 'caf.confed', name: 'الكونفدرالية الأفريقية', src: 'espn' },
  { id: 'uefa.champions', name: 'دوري أبطال أوروبا', src: 'espn' },
  { id: 'eng.1', name: 'الدوري الإنجليزي', src: 'espn' },
  { id: 'esp.1', name: 'الدوري الإسباني', src: 'espn' },
  { id: 'ita.1', name: 'الدوري الإيطالي', src: 'espn' },
  { id: 'ger.1', name: 'الدوري الألماني', src: 'espn' },
  { id: 'fra.1', name: 'الدوري الفرنسي', src: 'espn' },
  { id: 'uefa.europa', name: 'الدوري الأوروبي', src: 'espn' },
  { id: 'ksa.1', name: 'الدوري السعودي', src: 'espn' },
];
const cairoDay = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(t));
const ymd = (t) => cairoDay(t).replace(/-/g, '');
async function jget(url, rev = 300) {
  try { const r = await fetch(url, { next: { revalidate: rev }, signal: AbortSignal.timeout(8000) }); if (!r.ok) return null; return await r.json(); } catch { return null; }
}
async function espnDay(lg, day) {
  const d = await jget(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.id}/scoreboard?dates=${day}`, 300);
  return (d?.events || []).map((e) => {
    const c = e.competitions?.[0]; const h = c?.competitors?.find((x) => x.homeAway === 'home') || c?.competitors?.[0]; const a = c?.competitors?.find((x) => x.homeAway === 'away') || c?.competitors?.[1];
    if (!h || !a) return null; const st = e.status?.type || {};
    return { id: 'e' + e.id, league: lg.id, leagueName: lg.name, t: new Date(e.date).getTime(), state: st.state || 'pre', status: st.state === 'in' ? (e.status.displayClock || st.shortDetail) : st.state === 'post' ? 'انتهت' : '',
      home: { name: h.team.displayName, logo: h.team.logo || '', score: st.state === 'pre' ? null : Number(h.score) }, away: { name: a.team.displayName, logo: a.team.logo || '', score: st.state === 'pre' ? null : Number(a.score) } };
  }).filter(Boolean);
}
async function tsdb(lg) {
  const [n, p] = await Promise.all([jget(`https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php?id=${lg.tsdb}`, 900), jget(`https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=${lg.tsdb}`, 900)]);
  return [...(n?.events || []), ...(p?.events || [])].map((e) => {
    const t = new Date((e.strTimestamp || `${e.dateEvent}T${e.strTime || '00:00:00'}`) + 'Z').getTime(); if (!t) return null;
    const done = e.intHomeScore !== null && e.intHomeScore !== undefined && e.intHomeScore !== '';
    return { id: 't' + e.idEvent, league: lg.id, leagueName: lg.name, t, state: done ? 'post' : 'pre', status: done ? 'انتهت' : '',
      home: { name: e.strHomeTeam, logo: e.strHomeTeamBadge ? e.strHomeTeamBadge + '/tiny' : '', score: done ? Number(e.intHomeScore) : null },
      away: { name: e.strAwayTeam, logo: e.strAwayTeamBadge ? e.strAwayTeamBadge + '/tiny' : '', score: done ? Number(e.intAwayScore) : null } };
  }).filter(Boolean);
}
export async function getMatches(leagueIds, back = 1, fwd = 5) {
  const lgs = LEAGUES.filter((l) => !leagueIds || leagueIds.includes(l.id));
  const days = []; for (let i = -back; i <= fwd; i++) days.push(ymd(Date.now() + i * 86400000));
  const jobs = [];
  for (const l of lgs) { if (l.src === 'tsdb') jobs.push(tsdb(l)); else for (const d of days) jobs.push(espnDay(l, d)); }
  const all = (await Promise.all(jobs)).flat();
  const seen = new Set(); const lo = days[0], hi = days[days.length - 1];
  return all.filter((m) => { if (seen.has(m.id)) return false; seen.add(m.id); const d = ymd(m.t); return d >= lo && d <= hi; }).sort((a, b) => a.t - b.t);
}
export const dayKey = cairoDay;
