import Link from 'next/link';
import { getSettings, getCats, publishedArticles, ago, subscribers, siteUrl } from '@/lib/data';
import { Bds, dt, Thumb, CatTag, Card, Row, SecHead, MostRead, BrkBadge, isBrk, AdBanner } from '@/components/Parts';
import { Newsletter } from '@/components/Client';
import { MatchesWidget } from '@/components/Matches';
import { getMatches } from '@/lib/matches';

export const revalidate = 60;
export async function generateMetadata() {
  const s = await getSettings();
  return { title: { absolute: s.name + ' | ' + s.tagline }, description: s.description, alternates: { canonical: '/' } };
}
export default async function Home() {
  const s = await getSettings(); const cats = await getCats();
  const arts = await publishedArticles();
  // auto-rotate: lead = newest article; side = newest ones from different sections, no same section back to back
  const nowT = Date.now();
  const pins = arts.filter((a) => a.featured && a.pinnedAt && nowT < a.pinnedAt + (a.pinHours || 2) * 3600000).sort((a, b) => b.pinnedAt - a.pinnedAt);
  const brkA = arts.filter((a) => isBrk(a) && nowT - (a.publishedAt || 0) < 3 * 3600000).sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0))[0];
  const lead = brkA || pins[0] || arts[0];
  const pool = arts.filter((a) => a !== lead);
  const side = [];
  let prev = lead?.category;
  for (const a of pool) { if (side.length >= 4) break; if (a.category !== prev) { side.push(a); prev = a.category; } }
  for (const a of pool) { if (side.length >= 4) break; if (!side.includes(a)) side.push(a); }
  const used = new Set([lead?.id, ...side.map((a) => a.id)]);
  const latest = arts.filter((a) => !used.has(a.id)).slice(0, 8);
  const most = [...arts].sort((a, b) => b.views - a.views).slice(0, 6);
  const readingNow = [...arts].sort((a, b) => b.views - a.views).slice(6, 12);
  const secs = cats.map((c) => ({ c, list: arts.filter((a) => a.category === c.id).slice(0, 4) })).filter((x) => x.list.length);
  const tc = {}; for (const a of arts.filter((x) => nowT - (x.publishedAt || 0) < 3 * 86400000)) for (const t of a.tags || []) { const k = String(t).trim(); if (k) tc[k] = (tc[k] || 0) + 1; }
  const hot = Object.entries(tc).sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]);
  const totalViews = arts.reduce((n, a) => n + a.views, 0);
  const subs = (await subscribers()).length;
  const ms = await getMatches(s.matchLeagues?.length ? s.matchLeagues : null, 0, 4);
  if (!lead) return <div className="w sec"><p>لا توجد مقالات بعد. ادخل لوحة التحكم وأضف أول مقال.</p></div>;
  const base = siteUrl();
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'لماح', alternateName: ['Lammah', 'لماح نيوز'], url: base + '/', inLanguage: 'ar', potentialAction: { '@type': 'SearchAction', target: base + '/search?q={search_term_string}', 'query-input': 'required name=search_term_string' } },
    { '@context': 'https://schema.org', '@type': 'NewsMediaOrganization', name: 'لماح', alternateName: 'Lammah', url: base + '/', logo: { '@type': 'ImageObject', url: base + '/logo-512.png', width: 512, height: 512 }, sameAs: ['https://www.instagram.com/bylammah', 'https://x.com/bylammah', 'https://www.tiktok.com/@bylammahh', 'https://www.facebook.com/share/1A4K7hhKrx/'] },
  ];
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    {false && brkA && (<div className="w"><Link href={`/article/${brkA.slug}`} className="brkband"><span className="brk-b big"><i />عاجل</span><strong>{brkA.title}</strong><em>{ago(brkA.publishedAt)}</em></Link></div>)}
    <section className="sec"><div className="w hero">
      <Link href={`/article/${lead.slug}`} className={"lead rv" + (lead === brkA ? " lead-brk" : "")}>
        <Thumb a={lead} w={1080} />
        <div className="ov"><Bds a={lead} cats={cats} big /><h1>{dt(lead)}</h1><p>{lead.excerpt}</p></div>
      </Link>
      <div className="side">
        {side.map((a) => (
          <Link key={a.id} href={`/article/${a.slug}`} className="rv"><span className="t"><Thumb a={a} /></span>
            <span><Bds a={a} cats={cats} /><h4>{dt(a)}</h4><span className="meta">{ago(a.publishedAt)}</span></span></Link>
        ))}
      </div>
    </div></section>
    {hot.length > 0 && (<div className="w hotbar"><b><i />الأكثر تداولًا</b><div>{hot.map((t) => <Link key={t} href={`/tag/${encodeURIComponent(t)}`}>#{t.replace(/\s+/g, '_')}</Link>)}</div></div>)}
    {(<section className="mwrap"><div className="w"><div className="mwh"><b>مباريات اليوم</b><Link href="/matches">كل المباريات ←</Link></div>{ms.length ? <MatchesWidget initial={ms} /> : <p style={{ padding: '14px 0', color: '#777' }}>لا توجد مباريات اليوم في البطولات المتابعة. المباريات القادمة في صفحة المباريات.</p>}</div></section>)}
    {false && (
      <section className="stats"><div className="w">
        <div className="rv"><b data-count={arts.length}>0</b><span>مقال منشور</span></div>
        <div className="rv"><b data-count={cats.length}>0</b><span>قسم</span></div>
        <div className="rv"><b data-count={totalViews}>0</b><span>قراءة</span></div>
        <div className="rv"><b data-count={subs}>0</b><span>مشترك في النشرة</span></div>
      </div></section>
    )}
    <AdBanner s={s} />
    <section className="sec"><div className="w cols">
      <div>
        <SecHead title="آخر الأخبار" href="/news" />
        <div className="rows">{latest.map((a) => <Row key={a.id} a={a} cats={cats} />)}</div>
      </div>
      <aside>
        <SecHead title="الأكثر قراءة" />
        <MostRead list={most} />
        {readingNow.length ? (<div className="mnow">
          <SecHead title="المقالات التي يقرؤها زوارنا الآن" />
          <MostRead list={readingNow} />
        </div>) : null}
        {s.adSide ? <div style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: s.adSide }} /> : null}
      </aside>
    </div></section>
    {secs.map(({ c, list }) => (
      <section className="sec" key={c.id} style={{ paddingTop: 10 }}><div className="w">
        <SecHead title={c.name} href={`/category/${c.slug}`} />
        <div className="csec">
          <Link href={`/article/${list[0].slug}`} className="cbig rv"><Thumb a={list[0]} w={900} /><span className="cb"><Bds a={list[0]} cats={cats} /><h3>{dt(list[0])}</h3><p>{list[0].excerpt}</p><span className="meta">{ago(list[0].publishedAt)}</span></span></Link>
          <div className="clist">{list.slice(1).map((a) => (<Link key={a.id} href={`/article/${a.slug}`} className="rv"><span className="t"><Thumb a={a} /></span><span><h4>{dt(a)}</h4><span className="meta">{ago(a.publishedAt)}</span></span></Link>))}</div>
        </div>
      </div></section>
    ))}
    {s.newsletterOn && <Newsletter title={s.newsletterTitle} text={s.newsletterText} />}
  </>);
}
