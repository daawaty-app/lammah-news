import { isBrk } from '@/lib/brk';
import './globals.css';
import Link from 'next/link';
import { getSettings, getCats, publishedArticles, siteUrl, fmtDate } from '@/lib/data';
import { Fx, MainNav, Weather, SearchForm, ThemeToggle, AiChat } from '@/components/Client';
import Analytics from '@/components/Analytics';


export async function generateMetadata() {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.name} | ${s.tagline}`, template: `%s | ${s.name}` },
    description: s.description,
    icons: (s.favicon && s.favicon !== '/logo.png') ? (() => { const u = s.favicon + '?v=' + [...s.favicon].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36); return { icon: [{ url: u, type: 'image/jpeg' }], shortcut: [{ url: u }], apple: [{ url: u }] }; })() : { icon: [{ url: '/favicon.ico', sizes: '48x48' }, { url: '/icon-48.png', sizes: '48x48', type: 'image/png' }, { url: '/icon-96.png', sizes: '96x96', type: 'image/png' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { url: '/logo-512.png', sizes: '512x512', type: 'image/png' }], apple: '/apple-touch-icon.png' },
    applicationName: s.name,
    openGraph: { title: s.name, description: s.description, siteName: s.name, locale: 'ar_EG', type: 'website', images: [{ url: (s.ogImage || '/logo.png') + '?v=' + [...(s.ogImage || '/logo.png')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36) }] },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
    alternates: { canonical: '/', types: { 'application/rss+xml': '/rss.xml' } },
  };
}
const SOC = { instagram: 'إنستجرام', tiktok: 'تيك توك', facebook: 'فيسبوك', x: 'إكس', youtube: 'يوتيوب', telegram: 'تيليجرام', whatsapp: 'واتساب' };

const IC = {
  instagram: 'M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4H7.6Zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  facebook: 'M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-1 .4-1.7 1.8-1.7H17V3.8C16.6 3.7 15.600 3.600 14.500 3.600c-2.600 0-4.300 1.600-4.300 4.400v2.500H7.400v3.300h2.800V22h3.300Z',
  tiktok: 'M16.6 2h-3.2v13.300a2.800 2.800 0 1 1-2.800-2.800c.3 0 .6 0 .8.100V9.300a6 6 0 1 0 5.200 5.900V8.600a7.300 7.300 0 0 0 4.200 1.300V6.700A4.300 4.300 0 0 1 16.600 2Z',
  x: 'M17.800 3h3l-6.600 7.500L22 21h-6l-4.700-6.100L5.900 21h-3l7.100-8.100L2.300 3h6.100l4.300 5.600L17.800 3Zm-1 16.200h1.700L7.500 4.700H5.700l11.100 14.500Z',
  youtube: 'M21.600 7.200a2.600 2.600 0 0 0-1.800-1.800C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.600 2.600 0 0 0 2.400 7.200C2 8.800 2 12 2 12s0 3.200.4 4.800a2.600 2.600 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.600 2.600 0 0 0 1.800-1.800c.4-1.600.4-4.800.4-4.800s0-3.200-.4-4.800ZM10 15V9l5.200 3-5.200 3Z',
  telegram: 'M21.500 4.200 2.700 11.400c-.8.300-.8.800-.1 1l4.800 1.500 1.800 5.600c.2.600.4.800.9.800.4 0 .6-.2.900-.4l2.300-2.200 4.700 3.500c.9.500 1.500.2 1.700-.8L22.900 5.500c.3-1.200-.5-1.700-1.400-1.300ZM9 13.600l9.500-6c.4-.3.8-.1.500.2l-7.700 7-.3 3.200L9 13.600Z',
  whatsapp: 'M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm5.200 14c-.2.600-1.300 1.200-1.800 1.200-.5.100-1 .2-3.300-.7-2.800-1.200-4.600-4-4.700-4.200-.1-.2-1.100-1.500-1.100-2.800 0-1.300.7-1.900.9-2.200.2-.3.500-.3.700-.3h.5c.2 0 .4 0 .6.500l.8 2c.1.200.1.400 0 .5l-.4.600-.3.400c-.1.100-.3.300-.1.600.2.300.8 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.100.5.100.6-.1l.9-1.100c.2-.3.400-.2.600-.1l1.900.9c.3.100.5.200.5.300.1.200.1.800-.1 1.400Z',
};
const SocIcons = ({ items }) => items.map(([k, v]) => (
  <a key={k} href={v} target="_blank" rel="noopener noreferrer" aria-label={SOC[k] || k} title={SOC[k] || k} style={{ display: 'inline-flex', width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={IC[k] || IC.x} /></svg>
  </a>
));

export default async function Root({ children }) {
  const s = await getSettings();
  const cats = await getCats();
  const arts = await publishedArticles();
  // شريط العاجل: آخر ٦ ساعات بس — عاجل عمره يوم كان بيقعد فوق المحتوى ويوهم إن الموقع واقف
  const breaking = arts.filter((a) => isBrk(a) && Date.now() - (a.publishedAt || 0) < 6 * 3600000).slice(0, 8);
  const tick = s.tickerOn ? (s.tickerCustom ? s.tickerCustom.split('\n').filter(Boolean).map((t) => ({ t })) : breaking.map((a) => ({ t: String(a.title).replace(/^\s*عاجل\s*[:：|\-–]\s*/, ''), h: `/article/${a.slug}` }))) : [];
  const css = `:root{--primary:${s.c_primary};--dark:${s.c_dark};--link:${s.c_link};--bg:${s.c_bg};--text:${s.c_text};--muted:${s.c_muted};--card:${s.c_card};--line:${s.c_line};--breaking:${s.c_breaking};--font:'${s.font}'}[data-theme=dark]{--bg:${s.d_bg};--text:${s.d_text};--muted:${s.d_muted};--card:${s.d_card};--line:${s.d_line};--link:${s.c_primary};--rule:#3a4132}`;
  const soc = Object.entries({ ...s.social, tiktok: (s.social || {}).tiktok || 'https://www.tiktok.com/@bylammahh', facebook: (s.social || {}).facebook || 'https://www.facebook.com/share/1A4K7hhKrx/' }).filter(([k, v]) => v && IC[k]);
  const topHrefs = new Set(['/', '/matches', ...cats.map((c) => '/category/' + c.slug)]);
  const rest = (s.menu || []).filter((m) => m.href && !topHrefs.has(m.href));
  const navItems = [{ label: 'الرئيسية', href: '/' }, ...cats.map((c) => ({ label: c.name, href: `/category/${c.slug}` })), { label: 'المباريات', href: '/matches' }, { label: 'المزيد', kids: [{ label: 'كل المقالات', href: '/archive' }, ...rest, { label: 'سياسة الخصوصية', href: '/p/privacy' }].filter((m, i, arr) => arr.findIndex((x) => x.href === m.href) === i) }];
  const base = siteUrl();
  const orgLd = { '@context': 'https://schema.org', '@type': 'NewsMediaOrganization', '@id': base + '/#org', name: s.name, alternateName: 'Lammah', url: base + '/', logo: { '@type': 'ImageObject', url: base + '/logo-512.png', width: 512, height: 512 }, sameAs: Object.values(s.social || {}).filter((v) => /^https?:\/\//.test(v || '')) };
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2705811967894351" crossOrigin="anonymous"></script>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(s.font).replace(/%20/g, '+')}:wght@400;600;700;800;900&display=swap`} rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('lm_theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body>
        <div className="strip"><div className="w">
          <div className="sl"><span className="dt"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>{fmtDate(Date.now())}</span><Weather /></div>
          <div className="soc"><SocIcons items={soc} /></div>
        </div></div>
        <header className="hdr"><div className="w">
          <Link href="/" className="logo"><img src={s.logo || '/logo.png'} alt={s.name} /></Link>
          <SearchForm />
          <ThemeToggle />
        </div></header>
        <MainNav items={navItems} />
        {tick.length > 0 && (
          <div className="tick"><div className="w"><b><i />{s.tickerLabel}</b>
            <div className="tk"><div>{[...tick, ...tick].map((x, i) => x.h ? <Link key={i} href={x.h}>{x.t}</Link> : <span key={i} style={{ fontWeight: 700, fontSize: 14 }}>{x.t}</span>)}</div></div>
          </div></div>
        )}
        {s.adTop ? <div className="w" style={{ padding: '14px 20px' }} dangerouslySetInnerHTML={{ __html: s.adTop }} /> : null}
        <main>{children}</main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
        <Analytics />
        <footer className="ft2">
          <div className="ftop"><div className="w"><Link href="/"><img src={s.logo || '/logo.png'} alt={s.name} /></Link></div></div>
          <div className="w fbody">
            <nav className="flinks" aria-label="روابط الموقع">
              {(s.footerLinks && s.footerLinks.length ? s.footerLinks : []).map((l, i) => <Link key={i} href={l.href || '/'}>{l.label}</Link>)}
              <a href="#follow">التواصل الاجتماعي</a>
              <Link href="/archive">كل المقالات</Link>
            </nav>
            <h5 id="follow">تابعونا على</h5>
            <div className="fsoc"><SocIcons items={soc} /></div>
            <p className="fdesc">{s.footerText}</p>
            <div className="cp"><span>© {new Date().getFullYear()} {s.name}. {s.copyright}</span><span className="fbrand">Product by <a href="https://brandx360.vercel.app" target="_blank" rel="noopener noreferrer">BrandX360</a></span></div>
          </div>
        </footer>
        {s.aiOn && <AiChat name={s.aiName} greeting={s.aiGreeting} />}
        <Fx />
      </body>
    </html>
  );
}
