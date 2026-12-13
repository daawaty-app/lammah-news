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

const SHI = {
  wa: 'M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm5.200 14c-.2.600-1.300 1.200-1.800 1.200-.5.100-1 .2-3.300-.7-2.800-1.200-4.600-4-4.700-4.200-.1-.2-1.100-1.500-1.100-2.800 0-1.300.7-1.900.9-2.200.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.600-.3.400c-.1.100-.3.300-.1.600.2.300.8 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.100.5.100.6-.1l.9-1.100c.2-.3.4-.2.6-.1l1.900.9c.3.100.5.200.5.300.1.200.1.800-.1 1.400Z',
  fb: 'M13.500 22v-8.200h2.800l.5-3.300h-3.300V8.400c0-1 .4-1.700 1.800-1.700H17V3.800c-.4-.1-1.400-.2-2.500-.2-2.600 0-4.300 1.600-4.300 4.400v2.500H7.400v3.300h2.800V22h3.300Z',
  x: 'M17.800 3h3l-6.600 7.500L22 21h-6l-4.700-6.100L5.900 21h-3l7.100-8.100L2.300 3h6.100l4.300 5.600L17.800 3Zm-1 16.200h1.700L7.500 4.700H5.700l11.100 14.500Z',
  tg: 'M21.500 4.200 2.700 11.400c-.8.300-.8.800-.1 1l4.800 1.500 1.800 5.600c.2.600.4.800.9.800.4 0 .6-.2.900-.4l2.300-2.200 4.700 3.500c.9.500 1.500.2 1.700-.8L22.900 5.500c.3-1.200-.5-1.700-1.400-1.300ZM9 13.600l9.500-6c.4-.3.8-.1.500.2l-7.700 7-.3 3.200L9 13.600Z',
};
export function FontPop() {
  const [o, setO] = useState(false);
  const [fs, setFs] = useState(1);
  useEffect(() => { try { setFs(parseFloat(localStorage.getItem('lm_fs') || '1') || 1); } catch (e) {} }, []);
  const set = (n) => { const v = Math.min(1.4, Math.max(0.85, Math.round(n * 100) / 100)); setFs(v); document.documentElement.style.setProperty('--fs', v); try { localStorage.setItem('lm_fs', String(v)); } catch (e) {} };
  return (
    <span className="aa-wrap no-print">
      <button type="button" className="sh-aa" aria-label="حجم الخط" title="حجم الخط" aria-expanded={o} onClick={() => setO(!o)}>Aa</button>
      {o && <span className="aa-pop" role="group" aria-label="حجم الخط">
        <button type="button" onClick={() => set(fs - 0.1)} disabled={fs <= 0.85} aria-label="تصغير الخط">أ-</button>
        <button type="button" onClick={() => set(fs + 0.1)} disabled={fs >= 1.4} aria-label="تكبير الخط">أ+</button>
      </span>}
    </span>
  );
}

export function Share({ url, title }) {
  const [c, setC] = useState(false);
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const L = [['wa', 'واتساب', `https://wa.me/?text=${t}%20${u}`], ['fb', 'فيسبوك', `https://www.facebook.com/sharer/sharer.php?u=${u}`], ['x', 'إكس', `https://twitter.com/intent/tweet?text=${t}&url=${u}`], ['tg', 'تيليجرام', `https://t.me/share/url?url=${u}&text=${t}`]];
  return (
    <div className="share">
      <span className="shl">شارك</span>
      {L.map(([k, n, h]) => <a key={k} href={h} target="_blank" rel="noopener noreferrer" aria-label={n} title={n} className={'sh-' + k}><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d={SHI[k]} /></svg><span className="sht">{n}</span></a>)}
      <button type="button" aria-label="نسخ الرابط" title="نسخ الرابط" onClick={() => { navigator.clipboard?.writeText(url); setC(true); setTimeout(() => setC(false), 1800); }}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1" /><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" /></svg><span className="sht">نسخ</span>
      </button>
      <button type="button" className="sh-pr" aria-label="طباعة المقال" title="طباعة المقال" onClick={() => window.print()}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg><span className="sht">طباعة</span>
      </button>
      {c && <span className="shtoast" role="status">تم النسخ</span>}
    </div>
  );
}

export function ThemeToggle() {
  const [d, setD] = useState(false);
  useEffect(() => setD(document.documentElement.dataset.theme === 'dark'), []);
  return (<button className="tgl" aria-label="تبديل الوضع الليلي" title="الوضع الليلي" onClick={() => { const n = !d; setD(n); document.documentElement.dataset.theme = n ? 'dark' : 'light'; try { localStorage.setItem('lm_theme', n ? 'dark' : 'light'); } catch {} }}><span className="tk"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{d ? <g><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g> : <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>}</svg></span></button>);
}

const CHIPS = ['آخر الأخبار', 'أخبار الرياضة اليوم', 'إيه الترند دلوقتي؟', 'لخّصلي أهم خبر'];
export function AiChat({ name, greeting }) {
  const [open, setOpen] = useState(false); const [v, setV] = useState(''); const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: greeting }]); const [chips, setChips] = useState(CHIPS);
  useEffect(() => { try { const h = JSON.parse(sessionStorage.getItem('lm_ai') || 'null'); if (h?.length) setMsgs(h); } catch {} fetch('/api/ai').then((r) => r.json()).then((j) => j.chips?.length && setChips(j.chips)).catch(() => {}); }, []);
  useEffect(() => { try { if (msgs.length > 1) sessionStorage.setItem('lm_ai', JSON.stringify(msgs.slice(-12))); else sessionStorage.removeItem('lm_ai'); } catch {} }, [msgs]);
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
        {fresh && <div className="lai-c">{chips.map((c) => <button key={c} onClick={() => ask(c)}>{c}</button>)}</div>}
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
  return <span className="wx"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.5 12a3.5 3.5 0 0 0 .5 7z"/></svg><span className="wc">القاهرة</span>{t !== null && <b dir="ltr">{t}°C</b>}</span>;
}

export function MainNav({ items, more }) {
  const [o, setO] = useState(false);
  const [dd, setDd] = useState(null);
  const wrap = useRef(null);
  const p = usePathname();
  useEffect(() => { setO(false); setDd(null); }, [p]);
  // click / keyboard dropdown: a tap on «المزيد» has to open it, hover alone is not enough
  useEffect(() => {
    if (!dd) return;
    const away = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setDd(null); };
    const esc = (e) => { if (e.key === 'Escape') setDd(null); };
    document.addEventListener('mousedown', away);
    document.addEventListener('touchstart', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('touchstart', away); document.removeEventListener('keydown', esc); };
  }, [dd]);
  const on = (h) => (h === '/' ? p === '/' : p === h || p.startsWith(h + '/'));
  return (<div className="nvr"><div className="w nvw" ref={wrap}>
    <button className="burger" aria-label="القائمة" aria-expanded={o} onClick={() => setO(!o)}>{o ? '✕' : '☰'}<span>القائمة</span></button>
    <nav className={'nav2' + (o ? ' open' : '')}>
      {items.map((it) => it.kids ? (
        <div key={it.label} className={'dd' + (dd === it.label ? ' open' : '') + (it.kids.some((k) => on(k.href)) ? ' on' : '')}>
          <button type="button" className="ddb" aria-haspopup="true" aria-expanded={dd === it.label} onClick={() => setDd(dd === it.label ? null : it.label)}>{it.label}<i /></button>
          <div className="ddm">{it.kids.map((k) => <Link key={k.href} href={k.href}>{k.label}</Link>)}</div>
        </div>
      ) : <Link key={it.href} href={it.href} className={on(it.href) ? 'on' : ''}>{it.label}</Link>)}
    </nav>
    <div className="acts">
      <Link href="/category/trend" className="ab trd">ترند</Link>
      <Link href="/breaking" className="ab brk">عاجل</Link>
      <Link href="/category/economy" className="ab liv"><svg className="eco" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>اقتصاد</Link>
    </div>
  </div></div>);
}

export function ImgInfo({ title, url, author, lic }) {
  const [o, setO] = useState(false);
  return (<span className="ii">
    <button type="button" aria-label="حقوق الصورة" aria-expanded={o} onClick={() => setO(!o)}>i</button>
    {o && <span className="iip" role="dialog">
      <b>حقوق الصورة</b>
      {title && (url ? <a href={url} target="_blank" rel="noopener noreferrer">{title}</a> : <span>{title}</span>)}
      {author && <span>المصوّر/المصدر: {author}</span>}
      {lic && <span>الترخيص: {lic}</span>}
      <span>عبر ويكيميديا كومنز</span>
    </span>}
  </span>);
}
