import './globals.css';
import Link from 'next/link';
import { getSettings, getCats, publishedArticles, siteUrl, fmtDate } from '@/lib/data';
import { Fx, NavToggle, SearchForm, ThemeToggle, AiChat } from '@/components/Client';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.name} | ${s.tagline}`, template: `%s | ${s.name}` },
    description: s.description,
    icons: { icon: s.favicon || '/logo.png' },
    openGraph: { title: s.name, description: s.description, siteName: s.name, locale: 'ar_EG', type: 'website', images: [s.ogImage || '/logo.png'] },
    twitter: { card: 'summary_large_image' },
    alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  };
}
const SOC = { instagram: 'إنستجرام', tiktok: 'تيك توك', facebook: 'فيسبوك', x: 'إكس', youtube: 'يوتيوب', telegram: 'تيليجرام', whatsapp: 'واتساب' };

export default async function Root({ children }) {
  const s = await getSettings();
  const cats = await getCats();
  const arts = await publishedArticles();
  const breaking = arts.filter((a) => a.breaking).slice(0, 8);
  const tick = s.tickerOn ? (s.tickerCustom ? s.tickerCustom.split('\n').filter(Boolean).map((t) => ({ t })) : breaking.map((a) => ({ t: a.title, h: `/article/${a.slug}` }))) : [];
  const css = `:root{--primary:${s.c_primary};--dark:${s.c_dark};--link:${s.c_link};--bg:${s.c_bg};--text:${s.c_text};--muted:${s.c_muted};--card:${s.c_card};--line:${s.c_line};--breaking:${s.c_breaking};--font:'${s.font}'}[data-theme=dark]{--bg:${s.d_bg};--text:${s.d_text};--muted:${s.d_muted};--card:${s.d_card};--line:${s.d_line};--link:${s.c_primary};--rule:#3a4132}`;
  const soc = Object.entries(s.social || {}).filter(([, v]) => v);
  const menuCats = s.menuCats ? cats.slice(0, 6) : [];
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(s.font).replace(/%20/g, '+')}:wght@400;600;700;800;900&display=swap`} rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('lm_theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body>
        <div className="strip"><div className="w">
          <span>{fmtDate(Date.now())}</span>
          <div className="soc">{soc.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener">{SOC[k] || k}</a>)}</div>
        </div></div>
        <header className="hdr"><div className="w">
          <Link href="/" className="logo"><img src={s.logo || '/logo.png'} alt={s.name} /></Link>
          <NavToggle>
            {s.menu.map((m, i) => <Link key={i} href={m.href}>{m.label}</Link>)}
            {menuCats.map((c) => <Link key={c.id} href={`/category/${c.slug}`}>{c.name}</Link>)}
          </NavToggle>
          <SearchForm />
          <ThemeToggle />
        </div></header>
        {tick.length > 0 && (
          <div className="tick"><div className="w"><b>{s.tickerLabel}</b>
            <div className="tk"><div>{[...tick, ...tick].map((x, i) => x.h ? <Link key={i} href={x.h}>{x.t}</Link> : <span key={i} style={{ fontWeight: 700, fontSize: 14 }}>{x.t}</span>)}</div></div>
          </div></div>
        )}
        {s.adTop ? <div className="w" style={{ padding: '14px 20px' }} dangerouslySetInnerHTML={{ __html: s.adTop }} /> : null}
        <main>{children}</main>
        <footer className="ft"><div className="w">
          <div><img src={s.logo || '/logo.png'} alt={s.name} /><p>{s.footerText}</p>
            {(s.email || s.phone) && <p>{s.email} {s.phone}</p>}
          </div>
          <div><h5>الأقسام</h5>{cats.map((c) => <Link key={c.id} href={`/category/${c.slug}`}>{c.name}</Link>)}</div>
          <div><h5>الموقع</h5>
            <Link href="/news">آخر الأخبار</Link><Link href="/p/about">من نحن</Link><Link href="/p/contact">تواصل معنا</Link><Link href="/p/privacy">سياسة الخصوصية</Link><Link href="/p/terms">الشروط والأحكام</Link><a href="/rss.xml">RSS</a>
          </div>
          <div className="cp">© {new Date().getFullYear()} {s.name}. {s.copyright}</div>
        </div></footer>
        {s.aiOn && <AiChat name={s.aiName} greeting={s.aiGreeting} />}
        <Fx />
      </body>
    </html>
  );
}
