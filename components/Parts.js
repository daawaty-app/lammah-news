import Link from 'next/link';
import { ago } from '@/lib/data';

export const isBrk = (a) => !!a.breaking && Date.now() - (a.publishedAt || 0) < 12 * 3600000;
export const dt = (a) => (a && a.title ? String(a.title).replace(/^\s*(عاجل|عاجل جدا|عاجل جدًا)\s*[:：|\-–]\s*/, '') : '');
export function Bds({ a, cats, big }) {
  return <div className="bds"><BrkBadge a={a} big={big} /><CatTag cats={cats} id={a.category} /></div>;
}
export function BrkBadge({ a, big }) {
  return isBrk(a) ? <span className={'brk-b' + (big ? ' big' : '')}><i />عاجل</span> : null;
}

export const imgOf = (a) => a.image || '';
export function Thumb({ a, cls = 'thumb', w = 640 }) {
  return (
    <span className={cls} style={{ display: 'block' }}>
      {a.image ? <img src={a.image.startsWith('/api/img/') ? `/_next/image?url=${encodeURIComponent(a.image)}&w=${w}&q=72` : a.image} alt={a.title} /> : <span className="ph" style={{ height: '100%', aspectRatio: 'auto' }}><img className="lg" src="/logo.png" alt="" /></span>}
    </span>
  );
}
export function CatTag({ cats, id }) {
  const c = cats.find((x) => x.id === id);
  if (!c) return null;
  return <span className="cat" style={{ background: c.color || undefined }}>{c.name}</span>;
}
export function Card({ a, cats }) {
  return (
    <Link href={`/article/${a.slug}`} className="card rv" style={{ display: 'block' }}>
      <Thumb a={a} />
      <div className="b">
        <Bds a={a} cats={cats} />
        <h3>{dt(a)}</h3>
        {a.excerpt && <p>{a.excerpt}</p>}
        <div className="meta">{ago(a.publishedAt)}</div>
      </div>
    </Link>
  );
}
export function Row({ a, cats }) {
  return (
    <Link href={`/article/${a.slug}`} className="row rv">
      <span className="t"><Thumb a={a} /></span>
      <span style={{ flex: 1 }}>
        <Bds a={a} cats={cats} />
        <h3>{dt(a)}</h3>
        <p style={{ margin: 0, color: 'var(--muted)' }}>{a.excerpt}</p>
        <span className="meta">{ago(a.publishedAt)}</span>
      </span>
    </Link>
  );
}
export function SecHead({ title, href, bar = false }) {
  if (bar) return (<div className="shbar rv"><h2>{title}</h2>{href && <Link href={href}><span>تابع المزيد</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></Link>}</div>);
  return (<div className="sh rv"><h2>{title}</h2>{href && <Link href={href}>عرض الكل ←</Link>}</div>);
}
export function MostRead({ list }) {
  return (<div className="mr">{list.map((a) => (<Link key={a.id} href={`/article/${a.slug}`}><h4>{dt(a)}</h4></Link>))}</div>);
}
export function Pager({ page, pages, base }) {
  if (pages <= 1) return null;
  const sep = base.includes('?') ? '&' : '?';
  return (<div className="pager">{Array.from({ length: pages }, (_, i) => i + 1).map((n) => (<Link key={n} href={`${base}${sep}page=${n}`} className={n === page ? 'on' : ''}>{n}</Link>))}</div>);
}

export function AdBanner({ s }) {
  const b = s && s.banner;
  if (!b || !b.on || !b.image) return null;
  const img = <img src={b.image} alt={b.alt || ''} loading="lazy" />;
  return (<div className="w admb">{b.link ? <a href={b.link} target="_blank" rel="noopener sponsored">{img}</a> : img}</div>);
}
