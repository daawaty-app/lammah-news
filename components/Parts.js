import Link from 'next/link';
import { ago } from '@/lib/data';

import { isBrk as _isBrk } from '@/lib/brk';
export const isBrk = (a) => _isBrk(a);
export const dt = (a) => (a && a.title ? String(a.title).replace(/^\s*(عاجل|عاجل جدا|عاجل جدًا)\s*[:：|\-–]\s*/, '') : '');
export function Bds({ a, cats, big }) {
  return <div className="bds"><BrkBadge a={a} big={big} /><CatTag cats={cats} id={a.category} /></div>;
}
export function BrkBadge({ a, big }) {
  return isBrk(a) ? <span className={'brk-b' + (big ? ' big' : '')}><i />عاجل</span> : null;
}

export const imgOf = (a) => a.image || '';
export function Thumb({ a, cls = 'thumb', w = 640, priority = false }) {
  return (
    <span className={cls} style={{ display: 'block' }}>
      {a.image ? <img src={a.image} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding={priority ? 'sync' : 'async'} alt={a.title} /> : <span className="ph" style={{ height: '100%', aspectRatio: 'auto' }}><img className="lg" src="/logo.png" alt={a.title} /></span>}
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
export function Pager({ page, pages, base, pathMode }) {
  if (pages <= 1) return null;
  const sep = base.includes('?') ? '&' : '?';
  // pathMode: /archive/2 instead of /archive?page=2, so the target route can stay static.
  const href = (n) => (pathMode ? (n === 1 ? base : base + '/' + n) : `${base}${sep}page=${n}`);
  // Bounded window: a 1585-article archive would otherwise render 132 links into the HTML on every
  // render, which costs server CPU and page weight for nothing.
  const win = new Set([1, pages, page, page - 1, page + 1, page - 2, page + 2]);
  const nums = [...win].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = []; let prev = 0;
  for (const n of nums) { if (prev && n - prev > 1) out.push('gap' + n); out.push(n); prev = n; }
  return (<div className="pager">{out.map((n) => (typeof n === 'string' ? <span key={n} style={{ padding: '0 4px' }}>…</span> : <Link key={n} href={href(n)} className={n === page ? 'on' : ''}>{n}</Link>))}</div>);
}

export function AdBanner({ s }) {
  const b = s && s.banner;
  if (!b || !b.on || !b.image) return null;
  const img = <img src={b.image} alt={b.alt || 'إعلان'} loading="lazy" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 2 }} />;
  const inner = b.link ? <a href={b.link} target="_blank" rel="noopener sponsored nofollow">{img}</a> : img;
  return (<div className="w admb"><div style={{ position: 'relative', maxWidth: 1100, margin: '0 auto' }}>
    <span style={{ position: 'absolute', top: 8, insetInlineStart: 8, zIndex: 2, background: 'rgba(11,13,10,.72)', color: '#fff', fontSize: 11, fontWeight: 700, lineHeight: 1.7, padding: '1px 7px', borderRadius: 3, pointerEvents: 'none' }}>إعلان</span>
    {inner}
  </div></div>);
}
