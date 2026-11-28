'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export function Fx() {
  const p = usePathname();
  useEffect(() => {
    const els = [...document.querySelectorAll('.rv:not(.in)')];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; const idx = [...el.parentElement.children].indexOf(el);
      el.style.transitionDelay = Math.min(idx, 6) * 80 + 'ms';
      el.classList.add('in'); io.unobserve(el);
      el.querySelectorAll('[data-count]').forEach(count);
      if (el.hasAttribute('data-count')) count(el);
    }), { threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    function count(n) {
      if (n.dataset.done) return; n.dataset.done = 1;
      const to = Number(n.dataset.count) || 0; const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 1400); n.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('ar-EG'); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    const onS = () => document.querySelector('.hdr')?.classList.toggle('sc', window.scrollY > 8);
    window.addEventListener('scroll', onS, { passive: true }); onS();
    return () => { io.disconnect(); window.removeEventListener('scroll', onS); };
  }, [p]);
  return null;
}

export function NavToggle({ children }) {
  const [o, setO] = useState(false);
  const p = usePathname();
  useEffect(() => setO(false), [p]);
  return (<>
    <button className="burger" aria-label="القائمة" onClick={() => setO(!o)}>{o ? '✕' : '☰'}</button>
    <nav className={'nav' + (o ? ' open' : '')}>{children}</nav>
  </>);
}

export function SearchForm() {
  const r = useRouter();
  const [q, setQ] = useState('');
  return (
    <form className="sform" onSubmit={(e) => { e.preventDefault(); if (q.trim()) r.push('/search?q=' + encodeURIComponent(q.trim())); }}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث..." aria-label="بحث" />
      <button className="sbtn" type="submit">بحث</button>
    </form>
  );
}

export function ViewTracker({ id }) {
  useEffect(() => { const k = 'v_' + id; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, 1); fetch('/api/view', { method: 'POST', body: JSON.stringify({ id }) }).catch(() => {}); }, [id]);
  return null;
}

export function Newsletter({ title, text }) {
  const [m, setM] = useState(''); const [v, setV] = useState('');
  async function go(e) {
    e.preventDefault(); setM('...');
    const r = await fetch('/api/subscribe', { method: 'POST', body: JSON.stringify({ email: v }) });
    const j = await r.json().catch(() => ({}));
    setM(j.ok ? 'تم الاشتراك، شكرًا لك' : (j.error || 'حصل خطأ')); if (j.ok) setV('');
  }
  return (
    <div className="nl"><div className="w">
      <div><h3>{title}</h3><p>{text}</p></div>
      <div style={{ flex: 1, maxWidth: 460, minWidth: 260 }}>
        <form onSubmit={go} style={{ display: 'flex' }}>
          <input type="email" required placeholder="بريدك الإلكتروني" value={v} onChange={(e) => setV(e.target.value)} />
          <button className="btn" type="submit">اشترك</button>
        </form>
        {m && <div className="msg">{m}</div>}
      </div>
    </div></div>
  );
}

export function ContactForm() {
  const [m, setM] = useState('');
  async function go(e) {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); setM('...');
    const r = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    setM(j.ok ? 'وصلتنا رسالتك، هنرد عليك قريبًا' : (j.error || 'حصل خطأ')); if (j.ok) e.target.reset();
  }
  return (
    <form className="contact" onSubmit={go}>
      <input name="name" required placeholder="الاسم" />
      <input name="email" type="email" required placeholder="البريد الإلكتروني" />
      <input name="subject" placeholder="الموضوع" />
      <textarea name="message" required rows={6} placeholder="رسالتك" />
      <button className="btn pri" type="submit">إرسال</button>
      {m && <div className="msg">{m}</div>}
    </form>
  );
}

export function Share({ url, title }) {
  const [c, setC] = useState(false);
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  return (
    <div className="share">
      <a href={`https://wa.me/?text=${t}%20${u}`} target="_blank" rel="noopener">واتساب</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener">فيسبوك</a>
      <a href={`https://twitter.com/intent/tweet?text=${t}&url=${u}`} target="_blank" rel="noopener">إكس</a>
      <a href={`https://t.me/share/url?url=${u}&text=${t}`} target="_blank" rel="noopener">تيليجرام</a>
      <button onClick={() => { navigator.clipboard?.writeText(url); setC(true); setTimeout(() => setC(false), 1800); }}>{c ? 'تم النسخ' : 'نسخ الرابط'}</button>
    </div>
  );
}

export function ThemeToggle() {
  const [d, setD] = useState(false);
  useEffect(() => setD(document.documentElement.dataset.theme === 'dark'), []);
  return (<button className="tgl" aria-label="تبديل الوضع الليلي" title="الوضع الليلي" onClick={() => { const n = !d; setD(n); document.documentElement.dataset.theme = n ? 'dark' : 'light'; try { localStorage.setItem('lm_theme', n ? 'dark' : 'light'); } catch {} }}>{d ? '☀' : '☾'}</button>);
}

const CHIPS = ['آخر الأخبار', 'أخبار الرياضة اليوم', 'إيه الترند دلوقتي؟', 'لخّصلي أهم خبر'];
export function AiChat({ name, greeting }) {
  const [open, setOpen] = useState(false); const [v, setV] = useState(''); const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: greeting }]);
  const end = useRef(null); const inp = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, open, busy]);
  useEffect(() => { if (open) setTimeout(() => inp.current?.focus(), 60); const k = (e) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open]);
  async function ask(q) {
    q = q.trim(); if (!q || busy) return; setV('');
    const next = [...msgs, { role: 'user', content: q }]; setMsgs(next); setBusy(true);
    try {
      const r = await fetch('/api/ai', { method: 'POST', body: JSON.stringify({ messages: next.slice(1) }) }); const j = await r.json();
      setMsgs([...next, { role: 'assistant', content: j.ok ? j.text : (j.error || 'حصل خطأ'), links: j.links }]);
    } catch { setMsgs([...next, { role: 'assistant', content: 'حصل خطأ في الاتصال' }]); }
    setBusy(false);
  }
  const fresh = msgs.length === 1;
  return (<>
    <button className={'lai-b' + (open ? ' on' : '')} onClick={() => setOpen(!open)} aria-label={name} aria-expanded={open}>
      <span className="lai-ic">{open ? <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg> : <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2l2.2 6.3L21 10l-6.8 1.7L12 18l-2.200-6.300L3 10l6.800-1.700L12 2Zm7 12l1 2.800 2.800 1-2.800 1L19 21.600l-1-2.800-2.800-1 2.800-1L19 14Z" /></svg>}</span>
      {!open && <span className="lai-t">{name}</span>}
    </button>
    {open && (<div className="lai-p" role="dialog" aria-label={name}>
      <div className="lai-h">
        <span className="lai-av"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2l2.200 6.300L21 10l-6.800 1.700L12 18l-2.200-6.300L3 10l6.800-1.700L12 2Z" /></svg></span>
        <div className="lai-ti"><b>{name}</b><small><i /> يرد من مقالات لماح · قد يخطئ</small></div>
        {!fresh && <button className="lai-x" onClick={() => setMsgs([{ role: 'assistant', content: greeting }])} aria-label="محادثة جديدة" title="محادثة جديدة">↺</button>}
        <button className="lai-x" onClick={() => setOpen(false)} aria-label="إغلاق"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" /></svg></button>
      </div>
      <div className="lai-m">
        {msgs.map((m, i) => (<div key={i} className={'lai-r ' + m.role}><div className="lai-bb"><p>{m.content}</p>{m.links?.length > 0 && <div className="lai-l">{m.links.map((l) => <a key={l.href} href={l.href}>{l.title}</a>)}</div>}</div></div>))}
        {fresh && <div className="lai-c">{CHIPS.map((c) => <button key={c} onClick={() => ask(c)}>{c}</button>)}</div>}
        {busy && <div className="lai-r assistant"><div className="lai-bb lai-ty"><i /><i /><i /></div></div>}
        <div ref={end} />
      </div>
      <form className="lai-f" onSubmit={(e) => { e.preventDefault(); ask(v); }}>
        <input ref={inp} value={v} onChange={(e) => setV(e.target.value)} placeholder="اكتب سؤالك..." maxLength={500} />
        <button disabled={busy || !v.trim()} aria-label="إرسال"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style={{ transform: 'scaleX(-1)' }}><path d="M3 20.500V3.500L22 12 3 20.500ZM5 17l9.500-5L5 7v4l6 1-6 1v4Z" /></svg></button>
      </form>
    </div>)}
  </>);
}

export function Weather() {
  const [t, setT] = useState(null);
  useEffect(() => { fetch('https://api.open-meteo.com/v1/forecast?latitude=30.04&longitude=31.24&current=temperature_2m').then((r) => r.json()).then((j) => setT(Math.round(j.current.temperature_2m))).catch(() => {}); }, []);
  return <span className="wx">القاهرة{t !== null && <b dir="ltr"> {t}°C</b>}</span>;
}

export function MainNav({ items, more }) {
  const [o, setO] = useState(false);
  const p = usePathname();
  useEffect(() => setO(false), [p]);
  const on = (h) => (h === '/' ? p === '/' : p === h || p.startsWith(h + '/'));
  return (<div className="nvr"><div className="w nvw">
    <button className="burger" aria-label="القائمة" onClick={() => setO(!o)}>{o ? '✕' : '☰'}<span>القائمة</span></button>
    <nav className={'nav2' + (o ? ' open' : '')}>
      {items.map((it) => it.kids ? (
        <div key={it.label} className={'dd' + (it.kids.some((k) => on(k.href)) ? ' on' : '')}>
          <button type="button" className="ddb">{it.label}<i /></button>
          <div className="ddm">{it.kids.map((k) => <Link key={k.href} href={k.href}>{k.label}</Link>)}</div>
        </div>
      ) : <Link key={it.href} href={it.href} className={on(it.href) ? 'on' : ''}>{it.label}</Link>)}
    </nav>
    <div className="acts">
      <Link href="/category/trend" className="ab trd">ترند</Link>
      <Link href="/news" className="ab brk">عاجل</Link>
      <Link href="/live" className="ab liv"><span />مباشر</Link>
    </div>
  </div></div>);
}
