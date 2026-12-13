'use client';
import { useEffect, useMemo, useState } from 'react';
const day = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(t));
const hm = (t) => new Intl.DateTimeFormat('ar-EG', { timeStyle: 'short', timeZone: 'Africa/Cairo', hour12: true }).format(new Date(t));
const dlabel = (t) => new Intl.DateTimeFormat('ar-EG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' }).format(new Date(t));
const num = (n) => (n ?? 0).toLocaleString('ar-EG');

function Team({ t }) {
  return (<span className="tm">{t.logo ? <img src={t.logo} alt={t.name} loading="lazy" /> : <i />}<b>{t.name}</b></span>);
}
export function MatchRow({ m }) {
  return (
    <div className={'mt ' + m.state}>
      <Team t={m.home} />
      <span className="sc">{m.state === 'pre' ? <em>{hm(m.t)}</em> : <><strong>{num(m.home.score)} - {num(m.away.score)}</strong>{m.state === 'in' ? <small className="lv">مباشر {m.status}</small> : <small>{m.status}</small>}</>}</span>
      <Team t={m.away} />
    </div>
  );
}
function useLive(initial, every = 0) {
  const [ms, setMs] = useState(initial);
  // every = 0: no polling. The page's ISR render is the source, so a visitor costs nothing on the
  // server. Only /live and /matches poll, and only while the tab is visible.
  useEffect(() => {
    if (!every) return;
    const f = () => { if (document.hidden) return; fetch('/api/matches').then((r) => r.json()).then((j) => j.matches && setMs(j.matches)).catch(() => {}); };
    const i = setInterval(f, every); return () => clearInterval(i);
  }, [every]);
  return ms;
}
export function MatchesPage({ initial, leagues }) {
  const ms = useLive(initial, 900000);
  const days = useMemo(() => { const a = []; for (let i = -1; i <= 5; i++) { const t = Date.now() + i * 86400000; a.push({ k: day(t), t }); } return a; }, []);
  const today = day(Date.now());
  const [d, setD] = useState(today); const [lg, setLg] = useState('');
  const list = ms.filter((m) => day(m.t) === d && (!lg || m.league === lg));
  const groups = []; for (const m of list) { let g = groups.find((x) => x.id === m.league); if (!g) groups.push((g = { id: m.league, name: m.leagueName, items: [] })); g.items.push(m); }
  return (<>
    <div className="dstrip">{days.map((x) => <button key={x.k} className={x.k === d ? 'on' : ''} onClick={() => setD(x.k)}>{x.k === today ? 'اليوم' : dlabel(x.t)}</button>)}</div>
    <div className="chips"><button className={!lg ? 'on' : ''} onClick={() => setLg('')}>كل البطولات</button>{leagues.map((l) => <button key={l.id} className={lg === l.id ? 'on' : ''} onClick={() => setLg(l.id)}>{l.name}</button>)}</div>
    {groups.length === 0 && <p className="meta" style={{ padding: '30px 0' }}>لا توجد مباريات في هذا اليوم لهذه البطولات.</p>}
    {groups.map((g) => (<div className="lgb2" key={g.id}><h3>{g.name}</h3>{g.items.map((m) => <MatchRow key={m.id} m={m} />)}</div>))}
  </>);
}
export function MatchesWidget({ initial }) {
  const ms = useLive(initial); const today = day(Date.now());
  const now = Date.now();
  let list = ms.filter((m) => day(m.t) === today);
  if (!list.length) list = ms.filter((m) => m.t > now).slice(0, 8);
  list = list.slice(0, 10);
  if (!list.length) return null;
  return (<div className="mw">{list.map((m) => (
    <a key={m.id} href="/matches" className={'mc ' + m.state}>
      <small>{m.leagueName}</small>
      <div><span><Team t={m.home} /></span><span><Team t={m.away} /></span></div>
      <em>{m.state === 'pre' ? hm(m.t) : `${num(m.home.score)} - ${num(m.away.score)}`}{m.state === 'in' && <b className="lv"> مباشر</b>}</em>
    </a>))}</div>);
}

export function LivePage({ initial }) {
  const ms = useLive(initial, 300000); const today = day(Date.now());
  const live = ms.filter((m) => m.state === 'in');
  const up = ms.filter((m) => m.state === 'pre' && day(m.t) === today && m.t > Date.now() - 600000);
  const done = ms.filter((m) => m.state === 'post' && day(m.t) === today);
  const grp = (list) => { const g = []; for (const m of list) { let x = g.find((y) => y.id === m.league); if (!x) g.push((x = { id: m.league, name: m.leagueName, items: [] })); x.items.push(m); } return g; };
  const Sec = ({ title, list, empty }) => (<section style={{ marginBottom: 26 }}>
    <h2 className="lvh">{title}</h2>
    {list.length === 0 ? (empty ? <p className="meta" style={{ padding: '14px 0' }}>{empty}</p> : null) : grp(list).map((g) => (<div className="lgb2" key={g.id}><h3>{g.name}</h3>{g.items.map((m) => <MatchRow key={m.id} m={m} />)}</div>))}
  </section>);
  return (<>
    <Sec title="تُلعب الآن" list={live} empty="لا توجد مباريات مباشرة الآن. هتظهر هنا أول ما تبدأ أي مباراة، والصفحة بتتحدث لوحدها كل دقيقة." />
    <Sec title="مباريات اليوم القادمة" list={up} empty={live.length ? '' : 'لا توجد مباريات قادمة اليوم في البطولات المتابعة.'} />
    <Sec title="انتهت اليوم" list={done} />
  </>);
}
