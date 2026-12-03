'use client';
import { formatChecked } from '@/lib/format';
import { useEffect, useState, useCallback, useMemo, useRef, useDeferredValue, Fragment } from 'react';
import { md } from '@/lib/md';

async function api(action, body = {}) {
  const r = await fetch('/api/admin/' + action, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ ok: false, error: 'خطأ في الاتصال' }));
  if (r.status === 401 && action !== 'login') location.reload();
  return j;
}
function shrink(file, max = 1600) {
  return new Promise((res, rej) => {
    const img = new Image(); const u = URL.createObjectURL(file);
    img.onload = () => {
      let { width: w, height: h } = img; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      let q = 0.82, d = c.toDataURL('image/jpeg', q);
      while (d.length > 700000 && q > 0.35) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      URL.revokeObjectURL(u); res(d);
    };
    img.onerror = () => rej(new Error('تعذر قراءة الصورة')); img.src = u;
  });
}
const fdate = (t) => t ? new Date(t).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : '';
const toLocal = (t) => { const d = new Date(t || Date.now()); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const STATUS = { published: 'منشور', draft: 'قيد التجهيز', scheduled: 'مجدول' };


const IP = { dash: 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10', articles: 'M5 3h10l4 4v14H5zM8 11h8M8 15h8M8 7h4', cats: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', authors: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0', media: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M9 9.5h.01', pages: 'M6 3h9l3 3v15H6zM9 10h6M9 14h6', menu: 'M4 6h16M4 12h16M4 18h16', look: 'M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.6-2.5H18a3 3 0 003-3c0-5-4-10.5-9-10.5z', site: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1a7 7 0 00-2-1l-.5-2h-5L9 7a7 7 0 00-2 1l-2-1-2 4 2 1a7 7 0 000 2l-2 1 2 4 2-1a7 7 0 002 1l.5 2h5l.5-2a7 7 0 002-1l2 1 2-4-2-1a7 7 0 000-2z', subs: 'M3 6h18v12H3zM3 7l9 7 9-7', msgs: 'M4 4h16v12H8l-4 4z', backup: 'M12 3v12M7 10l5 5 5-5M4 20h16', audit: 'M12 8v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6', users: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4' };
const Ico = ({ k }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IP[k] || IP.dash} /></svg>;

export default function Admin({ authed }) {
  return (<div className="ad"><style>{CSS}</style><style>{E2_CSS}</style>{authed ? <Panel /> : <Login />}</div>);
}

function Login() {
  const [mode, setMode] = useState('owner'); const [k, setK] = useState(''); const [u, setU] = useState(''); const [e, setE] = useState(''); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false); const [caps, setCaps] = useState(false); const [shake, setShake] = useState(0);
  async function go(ev) {
    ev.preventDefault(); if (busy) return; setBusy(true); setE('');
    const j = await api('login', { key: k, user: mode === 'owner' ? '' : u });
    if (j.ok) location.reload(); else { setE(j.error || 'تعذر الدخول'); setShake((x) => x + 1); setBusy(false); }
  }
  return (<div className="lgw">
    <div className="lgmain">
      <form onSubmit={go} className={'lgcard' + (shake ? ' sh' : '')} key={shake}>
        <h2>أهلًا بيك</h2><p className="lgs">سجّل دخولك لإدارة الموقع</p>
        <div className="seg" role="tablist"><button type="button" className={mode === 'owner' ? 'on' : ''} onClick={() => { setMode('owner'); setE(''); }}>المالك</button><button type="button" className={mode === 'staff' ? 'on' : ''} onClick={() => { setMode('staff'); setE(''); }}>فريق التحرير</button></div>
        {mode === 'staff' && <label className="fld"><span>اسم المستخدم</span><input type="text" autoComplete="username" autoCapitalize="none" spellCheck="false" value={u} onChange={(x) => setU(x.target.value)} placeholder="مثال: ahmed" required /></label>}
        <label className="fld"><span>{mode === 'owner' ? 'مفتاح الأدمن' : 'كلمة المرور'}</span>
          <div className="pw"><input type={show ? 'text' : 'password'} autoComplete={mode === 'owner' ? 'current-password' : 'current-password'} value={k} onChange={(x) => setK(x.target.value)} onKeyUp={(x) => setCaps(x.getModifierState && x.getModifierState('CapsLock'))} placeholder="••••••••" required />
            <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="إظهار">{show ? 'إخفاء' : 'إظهار'}</button></div></label>
        {caps && <div className="cap">زر Caps Lock شغال</div>}
        {e && <div className="er" role="alert">{e}</div>}
        <button className="b pri lgbtn" disabled={busy}>{busy ? 'جاري الدخول...' : 'دخول'}</button>
        <a href="/" className="lgback">← الرجوع للموقع</a>
      </form>
    </div>
  </div>);
}

function Panel() {
  const [d, setD] = useState(null); const [tab, setTab] = useState('dash'); const [edit, setEdit] = useState(null); const [toast, setToast] = useState(null); const tt = useRef(null); const [nav, setNav] = useState(false); const [z, setZ] = useState(100); const [cmp, setCmp] = useState(false);
  const [pw, setPw] = useState(false);
  useEffect(() => { try { const a = +localStorage.getItem('lm_zoom'); if (a >= 70 && a <= 160) setZ(a); setCmp(localStorage.getItem('lm_cmp') === '1'); } catch {} }, []);
  const setZoom = (v) => { const n = Math.max(70, Math.min(160, v)); setZ(n); try { localStorage.setItem('lm_zoom', n); } catch {} };
  const togCmp = () => { const n = !cmp; setCmp(n); try { localStorage.setItem('lm_cmp', n ? '1' : '0'); } catch {} };
  const load = useCallback(async () => { const j = await api('bootstrap'); if (j.ok) setD(j); }, []);
  useEffect(() => { load(); }, [load]);
  const say = (m, u) => { setToast({ m, u }); clearTimeout(tt.current); tt.current = setTimeout(() => setToast(null), u && u.length ? 8000 : 2600); };
  const undo = async (ids) => { setToast(null); const j = await api('trash.restore', { ids }); await load(); say(j.ok ? 'رجّعناه ✓' : (j.error || 'تعذر التراجع')); };
  if (!d) return <div style={{ padding: 40 }}>جاري التحميل...</div>;
  const unread = d.msgs.filter((m) => !m.read).length;
  const T0 = [['dash', 'الرئيسية'], ['articles', 'المقالات'], ['seo', 'جاهزية SEO'], ['cats', 'الأقسام'], ['authors', 'الكتّاب'], ['media', 'مكتبة الصور'], ['pages', 'الصفحات'], ['menu', 'القائمة والرئيسية'], ['look', 'الشكل والألوان'], ['site', 'إعدادات الموقع'], ['subs', `المشتركون (${d.subs.length})`], ['msgs', `الرسائل${unread ? ` (${unread})` : ''}`], ['trash', `سلة المهملات${d.trashN ? ` (${d.trashN})` : ''}`], ['backup', 'نسخ احتياطي'], ['audit', 'سجل النشاط']];
  const owner = d.role === 'owner';
  const P = (x) => owner || (d.perms || []).includes(x);
  const vis = { dash: 1, articles: P('articles.write') || P('articles.editAll'), seo: P('articles.write') || P('articles.editAll'), cats: P('taxonomy'), authors: P('taxonomy'), media: P('media'), pages: P('pages'), menu: P('settings'), look: P('settings'), site: P('settings'), subs: P('inbox'), msgs: P('inbox'), trash: P('articles.delete') || P('media.delete') || P('inbox'), backup: P('backup'), audit: P('audit') };
  const T = owner ? [...T0, ['users', 'الأدوار والحسابات']] : T0.filter((x) => vis[x[0]]);
  const GRP = { dash: 'عام', articles: 'المحتوى', seo: 'المحتوى', cats: 'المحتوى', authors: 'المحتوى', media: 'المحتوى', pages: 'المحتوى', menu: 'الموقع', look: 'الموقع', site: 'الموقع', subs: 'التواصل', msgs: 'التواصل', trash: 'الإدارة', backup: 'الإدارة', audit: 'الإدارة', users: 'الإدارة' };
  const ctx = { d, load, say, setEdit, setTab };
  return (<div className={'shell' + (cmp ? ' cmp' : '')} style={{ zoom: z / 100, '--z': z / 100 }}>
    <aside className={'sd' + (nav ? ' o' : '')}>
      <div className="sdh"><img src="/logo.png" alt="" /><small>{d.roleName}{d.me && d.role !== 'owner' ? ' · ' + d.me : ''}</small></div>
      {T.map(([k, l], i) => <div key={k} className="sdi">{GRP[k] !== GRP[T[i - 1]?.[0]] && <div className="sdg">{GRP[k]}</div>}<button className={tab === k && !edit ? 'on' : ''} onClick={() => { setTab(k); setEdit(null); setNav(false); }}><Ico k={k} />{l}</button></div>)}
      <div className="sdf"><a href="/" target="_blank">فتح الموقع ↗</a>{!owner && <button onClick={() => setPw(true)}>تغيير كلمة السر</button>}<button onClick={async () => { await api('logout'); location.reload(); }}>خروج</button></div>
    </aside>
    {nav && <div className="sdbk" onClick={() => setNav(false)} />}
    <section className="mn">
      <div className="tb"><button className="b bg" onClick={() => setNav(!nav)}>☰</button><b>{edit ? 'محرر المقال' : T.find((x) => x[0] === tab)?.[1]}</b>
        <div className="zm" title="تكبير وتصغير الواجهة"><button onClick={() => setZoom(z - 10)} disabled={z <= 70} aria-label="تصغير">A−</button><span onClick={() => setZoom(100)} title="رجوع للحجم الأصلي">{z.toLocaleString('ar-EG')}٪</span><button onClick={() => setZoom(z + 10)} disabled={z >= 160} aria-label="تكبير">A+</button><button className={cmp ? 'on' : ''} onClick={togCmp} title="عرض مضغوط">≡</button></div>
        <button className="b pri" onClick={() => setEdit({ id: '' })} style={P('articles.write') || P('articles.editAll') ? {} : { display: 'none' }}>+ مقال جديد</button></div>
      {!d.persistent && <div className="warn">التخزين مؤقت حاليًا (قاعدة البيانات لسه متوصلتش). أي تعديل ممكن يضيع.</div>}
      <div className="ct">
        {edit ? <Editor {...ctx} edit={edit} /> :
          tab === 'dash' ? <Dash {...ctx} /> : tab === 'articles' ? <Articles {...ctx} /> : tab === 'seo' ? <Seo {...ctx} /> : tab === 'cats' ? <Cats {...ctx} /> :
          tab === 'authors' ? <Authors {...ctx} /> : tab === 'media' ? <Media {...ctx} /> : tab === 'pages' ? <Pages {...ctx} /> :
          tab === 'menu' ? <MenuTab {...ctx} /> : tab === 'look' ? <Look {...ctx} /> : tab === 'site' ? <Site {...ctx} /> :
          tab === 'trash' && vis.trash ? <Trash {...ctx} /> : tab === 'audit' && P('audit') ? <Audit /> : tab === 'users' && owner ? <Users {...ctx} /> : tab === 'subs' ? <Subs {...ctx} /> : tab === 'msgs' ? <Msgs {...ctx} /> : <Backup {...ctx} />}
      </div>
    </section>
    {pw && <PwModal say={say} close={() => setPw(false)} />}
    {toast && <div className="toast" key={toast.m + (toast.u || []).join()}><span>{toast.m}</span>{toast.u && toast.u.length > 0 && <button onClick={() => undo(toast.u)}>تراجع</button>}</div>}
  </div>);
}

function Spark({ v, w = 110, h = 34 }) {
  const mx = Math.max(1, ...v); const st = w / (v.length - 1);
  const pts = v.map((n, i) => [i * st, h - 3 - (n / mx) * (h - 8)]);
  const dl = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  return <svg className="spk" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true"><path d={dl + `L${w} ${h}L0 ${h}Z`} className="sa" /><path d={dl} className="sl" /></svg>;
}
function Donut({ rows }) {
  const tot = rows.reduce((n, r) => n + r.n, 0) || 1; let acc = 0; const R = 42, C = 2 * Math.PI * R;
  const cols = ['#0b0d0a', '#c4f019', '#5b6350', '#9ed60c', '#aab2a0', '#d9dccf'];
  return <div className="dn"><svg viewBox="0 0 100 100" width="150" height="150"><circle cx="50" cy="50" r={R} fill="none" stroke="#eef0ea" strokeWidth="13" />
    {rows.map((r, i) => { const len = (r.n / tot) * C; const el = <circle key={r.c.id} cx="50" cy="50" r={R} fill="none" stroke={cols[i % 6]} strokeWidth="13" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 50 50)" />; acc += len; return el; })}
    <text x="50" y="49" textAnchor="middle" className="dnn">{tot.toLocaleString('ar-EG')}</text><text x="50" y="63" textAnchor="middle" className="dnl">منشور</text></svg>
    <ul>{rows.map((r, i) => <li key={r.c.id}><i style={{ background: cols[i % 6] }} /><span>{r.c.name}</span><b>{r.n.toLocaleString('ar-EG')}</b></li>)}</ul></div>;
}
function Dash({ d, setEdit, setTab }) {
  const [s, setS] = useState(null);
  useEffect(() => { api('stats').then(setS); }, []);
  const arts = d.articles; const pub = arts.filter((a) => a.status === 'published'); const now = Date.now();
  const N = 14;
  const days = Array.from({ length: N }).map((_, i) => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - (N - 1 - i)); const a = t.getTime(); return { a, n: pub.filter((x) => x.publishedAt >= a && x.publishedAt < a + 86400000).length }; });
  const mx = Math.max(1, ...days.map((x) => x.n));
  const catc = d.cats.map((c) => ({ c, n: pub.filter((a) => a.category === c.id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 6);
  const hr = new Date().getHours(); const hi = hr < 12 ? 'صباح الخير' : hr < 18 ? 'مساء الخير' : 'مساء النور';
  const today = days[N - 1].n; const w1 = days.slice(7).reduce((n, x) => n + x.n, 0); const w0 = days.slice(0, 7).reduce((n, x) => n + x.n, 0);
  const dl = w0 ? Math.round(((w1 - w0) / w0) * 100) : null;
  const cat = (id) => d.cats.find((c) => c.id === id)?.name || '';
  const sc = arts.filter((a) => a.status !== 'trash').map((a) => seoCheck(a, arts).score); const avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : 0;
  const unread = d.msgs.filter((m) => !m.read).length; const drafts = arts.filter((a) => a.status === 'draft').length; const sched = arts.filter((a) => a.status === 'scheduled').length;
  const brk = pub.filter((a) => a.breaking && now - a.publishedAt < (Number(a.brkHours) > 0 ? Number(a.brkHours) : 12) * 3600e3);
  const noSeo = pub.filter((a) => !(a.seoTitle || '').trim() || !(a.seoDesc || '').trim()).length;
  const last = pub.reduce((m, a) => Math.max(m, a.publishedAt || 0), 0); const ago = last ? Math.max(1, Math.round((now - last) / 60000)) : 0;
  const agoT = !last ? '—' : ago < 60 ? `قبل ${ago.toLocaleString('ar-EG')} دقيقة` : `قبل ${Math.round(ago / 60).toLocaleString('ar-EG')} ساعة`;
  const kp = [['إجمالي المشاهدات', s?.views == null ? '…' : s.views, days.map((x) => x.n), 'audit', null], ['منشور', pub.length, days.map((x) => x.n), 'pages', dl], ['منشور اليوم', today, days.map((x) => x.n), 'dash', null], ['مسودات', drafts, [1, 2, 2, 3, 2, drafts, drafts], 'menu', null], ['المشتركون', d.subs.length, [0, 0, 1, 1, 2, d.subs.length, d.subs.length], 'subs', null], ['رسائل جديدة', unread, [0, 1, 0, 2, 1, unread, unread], 'msgs', null]];
  const dt = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const W = 560, H = 190, st = (W - 16) / (N - 1); const P = days.map((x, i) => [8 + i * st, H - 24 - (x.n / mx) * (H - 52)]);
  const line = P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const hl = [['عاجل نشط خلال 6 ساعات', brk.length ? `${brk.length.toLocaleString('ar-EG')} خبر` : 'لا يوجد', brk.length ? 'g' : 'm', 'articles'], ['آخر نشر', agoT, ago && ago < 90 ? 'g' : 'm', 'articles'], ['متوسط جاهزية SEO', avg.toLocaleString('ar-EG') + '٪', seoCls(avg), 'seo'], ['منشور بلا SEO كامل', noSeo.toLocaleString('ar-EG'), noSeo ? 'm' : 'g', 'seo'], ['مجدول', sched.toLocaleString('ar-EG'), 'g', 'articles'], ['التخزين', d.persistent ? 'دائم' : 'مؤقت', d.persistent ? 'g' : 'r', 'backup']];
  return (<div className="dsh">
    <div className="hero2"><div><small>{dt}</small><h2>{hi} {d.role === 'owner' ? 'يا مهند' : d.me}</h2><p>{today ? `نُشر اليوم ${today.toLocaleString('ar-EG')} مقال، وآخر نشر ${agoT}.` : 'لم يُنشر شيء اليوم بعد.'}</p></div>
      <div className="fl"><button className="b pri" onClick={() => setEdit({ id: '' })}>+ مقال جديد</button><button className="b" onClick={() => setTab('articles')}>كل المقالات</button><button className="b" onClick={() => setTab('seo')}>جاهزية SEO</button><a className="b" href="/" target="_blank">فتح الموقع ↗</a></div></div>
    <div className="kp">{kp.map(([l, v, sp, ic, dd]) => <div className="kc" key={l}><div className="kt"><i><Ico k={ic} /></i><span>{l}</span></div><b>{typeof v === 'number' ? v.toLocaleString('ar-EG') : v}</b><div className="kb"><Spark v={sp} />{dd != null && <em className={dd >= 0 ? 'up' : 'dn2'}>{dd >= 0 ? '▲' : '▼'} {Math.abs(dd).toLocaleString('ar-EG')}٪</em>}</div></div>)}</div>
    <div className="dg3">
      <div className="bx pn"><div className="dph"><h3>النشر آخر 14 يوم</h3><small>أسبوع مقابل الأسبوع السابق: {w1.toLocaleString('ar-EG')} / {w0.toLocaleString('ar-EG')}</small></div>
        <svg className="ar" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4f019" stopOpacity=".55" /><stop offset="1" stopColor="#c4f019" stopOpacity="0" /></linearGradient></defs>
          {[0, 1, 2, 3].map((i) => <line key={i} x1="0" x2={W} y1={26 + i * ((H - 52) / 3)} y2={26 + i * ((H - 52) / 3)} className="gl" />)}
          <path d={line + `L${W} ${H - 24}L0 ${H - 24}Z`} fill="url(#ag)" /><path d={line} className="dal" />{P.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r="4" className="ad2"><title>{days[i].n} مقال</title></circle></g>)}</svg>
        <div className="ax">{days.map((x) => <span key={x.a}>{new Date(x.a).getDate().toLocaleString('ar-EG')}</span>)}</div></div>
      <div className="bx pn"><div className="dph"><h3>المنشور حسب القسم</h3></div>{catc.length ? <Donut rows={catc} /> : <p className="mt">لا بيانات.</p>}</div>
      <div className="bx pn"><div className="dph"><h3>صحة الموقع</h3></div><div className="dhl">{hl.map(([l, v, c, t]) => <button key={l} onClick={() => setTab(t)}><i className={'dot ' + c} /><span>{l}</span><b>{v}</b></button>)}</div></div>
    </div>
    <div className="dg2">
      <div className="bx pn"><div className="dph"><h3>الأكثر قراءة</h3><a onClick={() => setTab('articles')}>عرض الكل</a></div>{s?.top?.length ? s.top.slice(0, 6).map((a, i) => { const f = arts.find((x) => x.id === a.id); const mv = s.top[0].views || 1; return <div className="tp2" key={a.id} onClick={() => setEdit({ id: a.id })}><b className="rk">{(i + 1).toLocaleString('ar-EG')}</b>{f?.image ? <img src={f.image} alt="" loading="lazy" /> : <span className="ni" />}<div><span>{a.title}</span><div className="mb"><i style={{ width: (a.views / mv) * 100 + '%' }} /></div></div><em>{a.views.toLocaleString('ar-EG')}</em></div>; }) : <p className="mt">لا توجد بيانات بعد.</p>}</div>
      <div className="bx pn"><div className="dph"><h3>آخر المقالات</h3><a onClick={() => setTab('articles')}>إدارة المقالات</a></div>{arts.slice(0, 7).map((a) => <div className="rw" key={a.id} onClick={() => setEdit({ id: a.id })}><div><span>{a.breaking && <u className="bk">عاجل</u>}{a.title}</span><small>{cat(a.category)} · {d.authors.find((x) => x.id === a.author)?.name || 'فريق لماح'} · {fdate(a.publishedAt)}</small></div><em className={'st ' + a.status}>{STATUS[a.status]}{a.status === 'draft' ? ' · ' + (d.authors.find((x) => x.id === a.author)?.name || 'فريق لماح') : ''}</em></div>)}</div>
    </div>
  </div>);
}

function seoCheck(a, all) {
  const L = (x) => (x || '').trim().length; const t = L(a.seoTitle), ds = L(a.seoDesc), body = a.body || ''; const bodyLen = typeof a.bodyLen === 'number' ? a.bodyLen : body.length; const hasH2 = typeof a.hasH2 === 'boolean' ? a.hasH2 : /^##\s/m.test(body);
  const kw = (a.tags && a.tags[0]) || '';
  const dup = all.some((o) => o.id !== a.id && o.seoTitle && o.seoTitle === a.seoTitle);
  const it = [];
  const add = (w, ok, label, fix, warn) => it.push({ w, ok, warn: !ok && !!warn, label, fix });
  add(20, t >= 25 && t <= 60, 'عنوان SEO', t === 0 ? 'ناقص: أضف عنوان SEO (25 إلى 60 حرف)' : t < 25 ? `قصير (${t} حرف): خليه من 25 إلى 60` : t > 60 ? `طويل (${t} حرف): قصّه لـ 60 أو أقل` : '', t > 0);
  add(20, ds >= 110 && ds <= 165, 'وصف SEO', ds === 0 ? 'ناقص: أضف وصفًا من 110 إلى 160 حرف' : ds < 110 ? `قصير (${ds} حرف): وسّعه لحوالي 150` : ds > 165 ? `طويل (${ds} حرف): قصّه لحوالي 160` : '', ds > 0);
  add(10, /^[a-z0-9][a-z0-9-]*$/.test(a.slug || '') && (a.slug || '').length <= 80, 'الرابط (slug)', !a.slug ? 'ناقص' : (a.slug || '').length > 80 ? 'الرابط طويل (أكثر من 80)' : 'الرابط فيه رموز أو حروف غير لاتينية: استخدم حروفًا لاتينية وشرطات', true);
  add(15, !!a.image, 'صورة الغلاف', 'أضف صورة غلاف', false);
  add(10, !!a.image && L(a.imgCaption) > 0, 'وصف الصورة (alt)', !a.image ? 'لا توجد صورة' : 'أضف تعليقًا للصورة يُستخدم كنص بديل', true);
  add(10, !!kw && (a.title.includes(kw) || (a.seoTitle || '').includes(kw)), 'كلمة مفتاحية', !kw ? 'أضف وسمًا (أول وسم = الكلمة المفتاحية)' : `الكلمة «${kw}» غير موجودة في العنوان`, !!kw);
  add(10, bodyLen >= 400, 'طول المحتوى', `المحتوى قصير (${bodyLen} حرف): الأفضل 400 فأكثر`, bodyLen >= 150);
  add(5, hasH2 || bodyLen < 400, 'عناوين فرعية', 'أضف عناوين فرعية (##) لتقسيم المقال', false);
  if (dup) add(0, false, 'تكرار', 'عنوان SEO مكرر في مقال آخر', true);
  const sc = Math.round(it.reduce((n, x) => n + (x.ok ? x.w : x.warn ? x.w / 2 : 0), 0));
  return { score: sc, items: it, t, ds };
}
const seoCls = (n) => (n >= 80 ? 'g' : n >= 55 ? 'm' : 'r');
const seoLbl = (n) => (n >= 80 ? 'ممتاز' : n >= 55 ? 'متوسط' : 'ضعيف');

function SeoBadge({ r, onClick }) { return <button className={'sb ' + seoCls(r.score)} onClick={onClick} title="تفاصيل SEO"><i style={{ '--p': r.score + '%' }} />{r.score.toLocaleString('ar-EG')}</button>; }

function SeoItems({ r }) { return <div className="si">{r.items.map((x, i) => <div key={i} className={x.ok ? 'ok' : x.warn ? 'wr' : 'no'}><b>{x.ok ? '✓' : x.warn ? '!' : '✕'}</b><span>{x.label}</span>{!x.ok && <em>{x.fix}</em>}</div>)}</div>; }

function Seo({ d, setEdit }) {
  const pub = d.articles.filter((a) => a.status === 'published');
  const rows = pub.map((a) => ({ a, r: seoCheck(a, d.articles) })).sort((x, y) => x.r.score - y.r.score);
  const [open, setOpen] = useState(null); const [f, setF] = useState('all');
  const avg = rows.length ? Math.round(rows.reduce((n, x) => n + x.r.score, 0) / rows.length) : 0;
  const cnt = { g: rows.filter((x) => x.r.score >= 80).length, m: rows.filter((x) => x.r.score >= 55 && x.r.score < 80).length, r: rows.filter((x) => x.r.score < 55).length };
  const probs = {}; rows.forEach((x) => x.r.items.forEach((i) => { if (!i.ok) probs[i.label] = (probs[i.label] || 0) + 1; }));
  const list = rows.filter((x) => f === 'all' || seoCls(x.r.score) === f);
  const site = [['خريطة الموقع', '/sitemap.xml'], ['خريطة أخبار جوجل', '/news-sitemap.xml'], ['robots.txt', '/robots.txt']];
  return (<>
    <div className="seo-top">
      <div className={'ring ' + seoCls(avg)} style={{ '--p': avg + '%' }}><b>{avg.toLocaleString('en')}</b><small>متوسط الموقع</small></div>
      <div className="seo-c"><button className={f === 'g' ? 'on' : ''} onClick={() => setF(f === 'g' ? 'all' : 'g')}><b className="dsg">{cnt.g.toLocaleString('en')}</b>ممتاز</button><button className={f === 'm' ? 'on' : ''} onClick={() => setF(f === 'm' ? 'all' : 'm')}><b className="dsm">{cnt.m.toLocaleString('en')}</b>متوسط</button><button className={f === 'r' ? 'on' : ''} onClick={() => setF(f === 'r' ? 'all' : 'r')}><b className="dsr">{cnt.r.toLocaleString('en')}</b>ضعيف</button></div>
      <div className="bx seo-p"><h3>أكثر المشاكل تكرارًا</h3>{Object.keys(probs).length ? Object.entries(probs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => <div className="ln" key={k}><span>{k}</span><b>{v.toLocaleString('en')} مقال</b></div>) : <p className="mt">لا توجد مشاكل. ممتاز.</p>}</div>
    </div>
    <div className="bx gn"><h3>حالة جوجل</h3><div className="seo-s"><span><b>؟</b>تقديم الخريطة: غير معروف</span><span><b>؟</b>آخر قراءة: غير معروف</span><span><b>؟</b>الفهرسة: غير معروفة</span></div><p className="mt">الدرجات هنا تقيس جاهزية الصفحة (on-page) فقط: العنوان والوصف والرابط والصورة والمحتوى. مش حالة الفهرسة في جوجل. حالة جوجل الحقيقية تظهر في Search Console، ولم يتم التحقق منها من هنا.</p></div>
    <div className="bx"><h3>ملفات الموقع</h3><div className="seo-s">{site.map(([l, u]) => <a key={u} href={u} target="_blank" rel="noreferrer"><b>✓</b>{l}<code dir="ltr">{u}</code></a>)}</div><p className="mt">خريطة الموقع تُحدّث تلقائيًا مع كل مقال. في Search Console أضف: sitemap.xml</p></div>
    <p className="mt">جاهزية الصفحة لمحركات البحث (ليست حالة الفهرسة). {list.length.toLocaleString('ar-EG')} مقال منشور، الأضعف أولًا. اضغط على المقال لرؤية ما يلزم إصلاحه.</p>
    <div className="seo-l">{list.map(({ a, r }) => (<div key={a.id} className={'seo-r' + (open === a.id ? ' op' : '')}>
      <div className="seo-h" onClick={() => setOpen(open === a.id ? null : a.id)}><SeoBadge r={r} /><span className="tt">{a.title}</span><em>{seoLbl(r.score)}</em><button className="b" onClick={(e) => { e.stopPropagation(); setEdit({ id: a.id }); }}>تعديل</button></div>
      {open === a.id && <div className="seo-d"><SeoItems r={r} /><div className="seo-g"><small>عنوان SEO ({r.t})</small><p>{a.seoTitle || '(غير محدد: يُستخدم عنوان المقال)'}</p><small>الوصف ({r.ds})</small><p>{a.seoDesc || '(غير محدد)'}</p><small>الرابط</small><p dir="ltr">/article/{a.slug}</p></div></div>}
    </div>))}</div>
  </>);
}

function Articles({ d, load, say, setEdit }) {
  const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [cat, setCat] = useState(''); const [sel, setSel] = useState([]); const [sq, setSq] = useState(null); const [srt, setSrt] = useState('new'); const [lim, setLim] = useState(40);
  const all = d.articles.filter((a) => (!q || a.title.includes(q)) && (!cat || a.category === cat)); const cnt = (k) => all.filter((a) => !k || a.status === k).length;
  const full = all.filter((a) => !st || a.status === st).sort((a, b) => srt === 'views' ? b.views - a.views : srt === 'old' ? a.publishedAt - b.publishedAt : b.publishedAt - a.publishedAt); const list = full.slice(0, lim);
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  async function bulk(kind) {
    if (!sel.length) return;
    if (kind === 'del') { if (!confirm(`نقل ${sel.length} مقال إلى سلة المهملات؟ (تقدر ترجعهم)`)) return; const j = await api('article.delete', { ids: sel }); setSel([]); await load(); return say('اتنقلوا لسلة المهملات', j.trashed); } else await api('article.bulk', { ids: sel, status: kind });
    setSel([]); await load(); say('تم');
  }
  return (<>
    <div className="achips">{[['', 'الكل'], ...Object.entries(STATUS)].map(([k, v]) => <button key={k} className={st === k ? 'on' : ''} onClick={() => { setSt(k); setLim(40); }}>{v}<em>{cnt(k).toLocaleString('ar-EG')}</em></button>)}</div>
    <div className="fl"><input placeholder="بحث في العناوين" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={srt} onChange={(e) => setSrt(e.target.value)}><option value="new">الأحدث أولًا</option><option value="old">الأقدم أولًا</option><option value="views">الأكثر مشاهدة</option></select>
      <select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">كل الأقسام</option>{d.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
    {sel.length > 0 && <div className="fl"><b>{sel.length} محدد</b><button className="b" onClick={() => bulk('published')}>نشر</button><button className="b" onClick={() => bulk('draft')}>تحويل لمسودة</button><button className="b dg" onClick={() => bulk('del')}>حذف</button></div>}
    <div className="tw"><table className="tbl atb"><thead><tr><th></th><th></th><th className="ttl">العنوان</th><th>القسم</th><th>الكاتب</th><th>الحالة</th><th>جاهزية SEO</th><th>مشاهدات</th><th>التاريخ</th></tr></thead><tbody>
      {list.map((a) => { const r = seoCheck(a, d.articles); return (<Fragment key={a.id}><tr><td><input type="checkbox" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} /></td>
        <td className="thc">{a.image ? <img src={a.image} alt="" loading="lazy" /> : <span />}</td>
        <td className="ttl"><a onClick={() => setEdit({ id: a.id })} style={{ cursor: 'pointer', fontWeight: 800 }}>{a.title}</a>{a.sample && <em className="tg">تجريبي</em>}{a.featured && <em className="tg g">مميز</em>}{a.breaking && <em className="tg r">عاجل</em>}</td>
        <td className="anw">{d.cats.find((c) => c.id === a.category)?.name}</td><td className="anw">{d.authors.find((x) => x.id === a.author)?.name || 'فريق لماح'}</td><td className="anw"><span className={'st ' + a.status}>{STATUS[a.status]}{a.status === 'draft' ? ' · ' + (d.authors.find((x) => x.id === a.author)?.name || 'فريق لماح') : ''}</span></td><td className="anw"><SeoBadge r={r} onClick={() => setSq(sq === a.id ? null : a.id)} /></td><td className="anw">{a.views.toLocaleString('ar-EG')}</td><td className="anw">{fdate(a.publishedAt)}</td></tr>
        {sq === a.id && <tr className="sqr"><td colSpan={9}><SeoItems r={r} /></td></tr>}</Fragment>); })}
    </tbody></table></div>{!list.length && <p className="mt">لا توجد مقالات.</p>}{full.length > lim && <div className="fl" style={{ justifyContent: 'center' }}><button className="b" onClick={() => setLim(lim + 40)}>عرض المزيد ({(full.length - lim).toLocaleString('ar-EG')} متبقي)</button></div>}
  </>);
}

function ImagePicker({ d, load, value, onChange, say }) {
  const [open, setOpen] = useState(false); const ref = useRef();
  async function up(f) {
    if (!f) return; try { const data = await shrink(f); const j = await api('media.upload', { data, name: f.name }); if (j.ok) { await load(); onChange(j.media.url); setOpen(false); } else say(j.error); } catch (e) { say(e.message); }
  }
  return (<div>
    {value && <img src={value} alt="" className="pv" />}
    <div className="fl"><button type="button" className="b" onClick={() => ref.current.click()}>رفع صورة</button><button type="button" className="b" onClick={() => setOpen(!open)}>من المكتبة</button>{value && <button type="button" className="b dg" onClick={() => onChange('')}>إزالة</button>}
      <input hidden type="file" accept="image/*" ref={ref} onChange={(e) => { up(e.target.files[0]); e.target.value = ''; }} /></div>
    <input placeholder="أو الصق رابط صورة" value={value || ''} onChange={(e) => onChange(e.target.value)} />
    {open && <div className="mg">{d.media.map((m) => <img key={m.id} src={m.url} alt="" onClick={() => { onChange(m.url); setOpen(false); }} />)}{!d.media.length && <p className="mt">المكتبة فاضية.</p>}</div>}
  </div>);
}

function EditorOld({ d, load, say, edit, setEdit }) {
  const blank = { title: '', slug: '', excerpt: '', body: '', category: d.cats[0]?.id || 'news', author: d.authors[0]?.id || 'lammah', tags: [], image: '', status: 'draft', featured: false, breaking: false, seoTitle: '', seoDesc: '', publishedAt: 0 };
  const [a, setA] = useState(edit.id ? null : blank); const [prev, setPrev] = useState(false); const [busy, setBusy] = useState(false); const [undo, setUndo] = useState(null); const ta = useRef(); const fileRef = useRef();
  useEffect(() => { if (edit.id) api('article.get', { id: edit.id }).then((j) => j.ok && setA(j.article)); }, [edit.id]);
  const auto = useRef({ mine: false, busy: false, snap: '' });
  useEffect(() => {
    if (!a || a.status !== 'draft' || (a.title || '').trim().length < 3) return;
    if (a.id && !auto.current.mine) return;
    const snap = JSON.stringify([a.title, a.excerpt, a.body, a.category, a.tags, a.image]);
    if (snap === auto.current.snap) return;
    const h = setTimeout(async () => {
      if (auto.current.busy) return; auto.current.busy = true;
      try { const j = await api('article.save', { article: a, auto: true }); if (j.ok && !j.skipped) { auto.current.mine = true; auto.current.snap = snap; if (!a.id) setA((x) => (x && !x.id ? { ...x, id: j.id, slug: j.slug } : x)); load(); } } catch (e) {} auto.current.busy = false;
    }, a.id ? 4000 : 1500);
    return () => clearTimeout(h);
  }, [a]);
  if (!a) return <p>جاري التحميل...</p>;
  const S = (k, v) => setA((x) => ({ ...x, [k]: v }));
  function wrap(pre, post = pre, ph = 'نص') {
    const t = ta.current; const s = t.selectionStart, e = t.selectionEnd; const sel = a.body.slice(s, e) || ph;
    S('body', a.body.slice(0, s) + pre + sel + post + a.body.slice(e)); setTimeout(() => { t.focus(); t.setSelectionRange(s + pre.length, s + pre.length + sel.length); }, 0);
  }
  function line(pre) { const t = ta.current; const s = t.selectionStart; const st = a.body.lastIndexOf('\n', s - 1) + 1; S('body', a.body.slice(0, st) + pre + a.body.slice(st)); setTimeout(() => t.focus(), 0); }
  async function insImg(f) { if (!f) return; try { const data = await shrink(f); const j = await api('media.upload', { data, name: f.name }); if (j.ok) { await load(); const t = ta.current; const s = t.selectionStart; S('body', a.body.slice(0, s) + `\n\n![وصف الصورة](${j.media.url})\n\n` + a.body.slice(s)); } else say(j.error); } catch (e) { say(e.message); } }
  async function save(status) {
    setBusy(true); const art = { ...a, status: status || a.status };
    if (art.status === 'scheduled' && !art.publishedAt) { say('اختار وقت النشر'); setBusy(false); return; }
    const j = await api('article.save', { article: art }); setBusy(false);
    if (!j.ok) return say(j.error); await load(); say('تم الحفظ'); if (!a.id) setA({ ...art, id: j.id, slug: j.slug }); else setA({ ...art, slug: j.slug });
  }
  async function del() { if (!confirm('نقل المقال إلى سلة المهملات؟ (تقدر ترجعه)')) return; const j = await api('article.delete', { id: a.id }); await load(); setEdit(null); say('اتنقل لسلة المهملات', j.trashed); }
  return (<div className="ed">
    <div className="edm">
      <input className="ti" placeholder="عنوان المقال" value={a.title} onChange={(e) => S('title', e.target.value)} />
      <textarea className="ex" rows={2} placeholder="ملخص قصير يظهر تحت العنوان وفي المشاركة" value={a.excerpt} onChange={(e) => S('excerpt', e.target.value)} />
      <div className="tool">
        <button type="button" onClick={() => line('## ')}>عنوان</button><button type="button" onClick={() => line('### ')}>عنوان فرعي</button>
        <button type="button" onClick={() => wrap('**')}><b>B</b></button><button type="button" onClick={() => wrap('*')}><i>I</i></button>
        <button type="button" onClick={() => line('> ')}>اقتباس</button><button type="button" onClick={() => line('- ')}>قائمة</button>
        <button type="button" onClick={() => wrap('[', '](https://)', 'النص')}>رابط</button>
        <button type="button" onClick={() => fileRef.current.click()}>صورة</button>
        <button type="button" onClick={() => { const v = prompt('رابط يوتيوب'); const m = v && v.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,20})/); if (m) wrap('\n@[youtube](' + m[1] + ')\n', '', ''); }}>فيديو</button>
        <button type="button" onClick={() => { const r = formatChecked(a.body || ''); if (!r.same) return say('تم الإلغاء: التنسيق كان سيغيّر النص'); setUndo(a.body); S('body', r.text); say('تم التنسيق والنص كما هو بدون أي تغيير ✓'); }}>تنسيق المقال</button>{undo !== null && <button type="button" onClick={() => { S('body', undo); setUndo(null); }}>تراجع</button>}<button type="button" className={prev ? 'on' : ''} onClick={() => setPrev(!prev)}>{prev ? 'تحرير' : 'معاينة'}</button>
        <input hidden type="file" accept="image/*" ref={fileRef} onChange={(e) => { insImg(e.target.files[0]); e.target.value = ''; }} />
      </div>
      {prev ? <div className="body pvb" dangerouslySetInnerHTML={{ __html: md(a.body) }} /> : <textarea ref={ta} className="bd" rows={22} placeholder="اكتب المقال هنا..." value={a.body} onChange={(e) => S('body', e.target.value)} />}
      {(() => { const w = (a.body || '').trim().split(/\s+/).filter(Boolean).length; const tl = (a.title || '').length; const el = (a.excerpt || '').length; return <div className="edst"><span className={w >= 400 ? 'ok' : ''}>{w} كلمة</span><span>≈ {Math.max(1, Math.round(w / 200))} د قراءة</span><span className={tl > 0 && tl <= 70 ? 'ok' : ''}>العنوان {tl}</span><span className={el >= 80 && el <= 200 ? 'ok' : ''}>الملخص {el}</span></div>; })()}
      <details><summary>إعدادات SEO</summary>
        <label>عنوان محركات البحث<input value={a.seoTitle || ''} onChange={(e) => S('seoTitle', e.target.value)} /></label>
        <label>وصف محركات البحث<textarea rows={2} value={a.seoDesc || ''} onChange={(e) => S('seoDesc', e.target.value)} /></label>
        <label>الرابط (slug)<input dir="ltr" value={a.slug || ''} onChange={(e) => S('slug', e.target.value)} placeholder="يتولد تلقائيًا" /></label></details>
    </div>
    <div className="eds">
      <div className="bx"><h4>النشر</h4>
        <label>الحالة<select value={a.status} onChange={(e) => S('status', e.target.value)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {a.status === 'scheduled' && <label>وقت النشر<input type="datetime-local" value={toLocal(a.publishedAt)} onChange={(e) => S('publishedAt', new Date(e.target.value).getTime())} /></label>}
        <label className="ck"><input type="checkbox" checked={!!a.featured} onChange={(e) => S('featured', e.target.checked)} />تثبيت في رأس الرئيسية (ينتهي تلقائيًا)</label>
        {a.featured && <label>مدة التثبيت (ساعات)<input type="number" min="0.25" step="0.25" value={a.pinHours || 2} onChange={(e) => S('pinHours', e.target.value)} /></label>}
        <label className="ck"><input type="checkbox" checked={!!a.breaking} onChange={(e) => S('breaking', e.target.checked)} />خبر عاجل (الشريط العلوي)</label>
        {a.breaking && <label>مدة العاجل (ساعات، ينتهي تلقائيًا)<input type="number" min="0.25" max="168" step="0.25" value={a.brkHours || 12} onChange={(e) => S('brkHours', e.target.value)} /></label>}
        <div className="fl"><button className="b pri" disabled={busy} onClick={() => save(a.status === 'draft' ? 'published' : a.status)}>{a.status === 'draft' ? 'نشر' : 'حفظ'}</button>
          <button className="b" disabled={busy} onClick={() => save('draft')}>حفظ كمسودة</button></div>
        {a.id && a.status === 'published' && <a className="lk" href={`/article/${a.slug}`} target="_blank">عرض المقال ↗</a>}
        {a.id && <button className="b dg" onClick={del}>حذف</button>}
        <button className="b bg" onClick={() => setEdit(null)}>رجوع للقائمة</button>
      </div>
      <div className="bx"><h4>التصنيف</h4>
        <label>القسم<select value={a.category} onChange={(e) => S('category', e.target.value)}>{d.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>الكاتب<select value={a.author} onChange={(e) => S('author', e.target.value)}>{d.authors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>الوسوم (بفاصلة)<input value={(a.tags || []).join('، ')} onChange={(e) => S('tags', e.target.value.split(/[,،]/).map((x) => x.trim()).filter(Boolean))} /></label></div>
      <div className="bx"><h4>الصورة الرئيسية</h4><ImagePicker d={d} load={load} say={say} value={a.image} onChange={(v) => S('image', v)} /><label>وصف الصورة (يظهر تحتها)<input value={a.imgCaption || ''} onChange={(e) => S('imgCaption', e.target.value)} /></label><label>ملاحظة الصورة (ⓘ)<input value={a.imgNote || ''} onChange={(e) => S('imgNote', e.target.value)} /></label><label>المصوّر<input value={a.imgAuthor || ''} onChange={(e) => S('imgAuthor', e.target.value)} /></label><label>الترخيص<input value={a.imgLic || ''} onChange={(e) => S('imgLic', e.target.value)} /></label><label>عنوان الملف<input value={a.imgTitle || ''} onChange={(e) => S('imgTitle', e.target.value)} /></label><label>رابط الصورة الأصلي<input dir="ltr" value={a.imgUrl || ''} onChange={(e) => S('imgUrl', e.target.value)} /></label></div><div className="bx"><h4>المصدر</h4><label>اسم المصدر<input value={a.srcName || ''} onChange={(e) => S('srcName', e.target.value)} /></label><label>رابط المصدر<input dir="ltr" value={a.srcUrl || ''} onChange={(e) => S('srcUrl', e.target.value)} /></label></div>
    </div></div>);
}

const E2_QS = [['بعد ساعة', 60], ['الليلة 8 م', 'tonight'], ['بكرة 9 ص', 'tomorrow']];
const stripH = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim();

function Editor({ d, load, say, edit, setEdit }) {
  const blank = { title: '', slug: '', excerpt: '', body: '', category: d.cats[0]?.id || 'news', author: d.authors[0]?.id || 'lammah', tags: [], image: '', status: 'draft', featured: false, breaking: false, seoTitle: '', seoDesc: '', publishedAt: 0, notes: '' };
  const [a, setA] = useState(edit.id ? null : blank);
  const [view, setView] = useState('edit'); const [side, setSide] = useState(false); const [tab, setTab] = useState('pub'); const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false); const [savedAt, setSavedAt] = useState(0); const [focus, setFocus] = useState(false);
  const [tagIn, setTagIn] = useState(''); const [lib, setLib] = useState(false); const [undo, setUndo] = useState(null); const [bak, setBak] = useState(null);
  const [wasPub, setWasPub] = useState(false); const [fetching, setFetching] = useState(false);
  const ta = useRef(); const fileRef = useRef(); const covRef = useRef(); const auto = useRef({ mine: false, busy: false, snap: '' });
  const bkKey = 'lm_ed_' + (edit.id || 'new');
  useEffect(() => {
    if (!edit.id) { try { const b = JSON.parse(localStorage.getItem(bkKey) || 'null'); if (b && b.a && (b.a.title || b.a.body)) setBak(b); } catch {} return; }
    api('article.get', { id: edit.id }).then((j) => {
      if (!j.ok) return; setA(j.article); setWasPub(j.article.status === 'published');
      try { const b = JSON.parse(localStorage.getItem(bkKey) || 'null'); if (b && b.a && b.t > (j.article.updatedAt || 0) + 1000 && (b.a.body !== j.article.body || b.a.title !== j.article.title)) setBak(b); } catch {}
    });
  }, [edit.id]);
  useEffect(() => { if (!a || !dirty) return; const h = setTimeout(() => { try { localStorage.setItem(bkKey, JSON.stringify({ t: Date.now(), a })); } catch {} }, 1200); return () => clearTimeout(h); }, [a, dirty]);
  useEffect(() => {
    if (!a || a.status !== 'draft' || (a.title || '').trim().length < 3) return;
    if (a.id && !auto.current.mine) return;
    const snap = JSON.stringify([a.title, a.excerpt, a.body, a.category, a.tags, a.image]);
    if (snap === auto.current.snap) return;
    const h = setTimeout(async () => {
      if (auto.current.busy) return; auto.current.busy = true;
      try { const j = await api('article.save', { article: a, auto: true }); if (j.ok && !j.skipped) { auto.current.mine = true; auto.current.snap = snap; setSavedAt(Date.now()); setDirty(false); if (!a.id) setA((x) => (x && !x.id ? { ...x, id: j.id, slug: j.slug } : x)); load(); } } catch (e) {} auto.current.busy = false;
    }, a.id ? 4000 : 1500);
    return () => clearTimeout(h);
  }, [a]);
  useEffect(() => { const f = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f); }, [dirty]);
  useEffect(() => { if (!focus) return; const k = (e) => e.key === 'Escape' && setFocus(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [focus]);
  const saveRef = useRef(null);
  useEffect(() => { const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveRef.current && saveRef.current(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const da = useDeferredValue(a);
  const meta = useMemo(() => {
    if (!da) return null; const b = da.body || '';
    const rep = seoCheck({ ...da, bodyLen: b.length, hasH2: /^##\s/m.test(b) }, d.articles);
    return { rep, words: b.trim() ? b.trim().split(/\s+/).length : 0, len: b.length, h2: (b.match(/^##\s/gm) || []).length, imgs: (b.match(/!\[/g) || []).length };
  }, [da, d.articles]);
  if (!a) return <p style={{ padding: 20 }}>جاري التحميل...</p>;
  const S = (k, v) => { setA((x) => ({ ...x, [k]: v })); setDirty(true); };
  const body = a.body || '';
  function wrap(pre, post = pre, ph = 'نص') {
    const t = ta.current; if (!t) return; const s = t.selectionStart, e = t.selectionEnd; const sel = body.slice(s, e) || ph;
    S('body', body.slice(0, s) + pre + sel + post + body.slice(e)); setTimeout(() => { t.focus(); t.setSelectionRange(s + pre.length, s + pre.length + sel.length); }, 0);
  }
  function line(pre) { const t = ta.current; if (!t) return; const s = t.selectionStart; const st = body.lastIndexOf('\n', s - 1) + 1; S('body', body.slice(0, st) + pre + body.slice(st)); setTimeout(() => t.focus(), 0); }
  function ins(txt) { const t = ta.current; const s = t ? t.selectionStart : body.length; S('body', body.slice(0, s) + txt + body.slice(s)); }
  async function up(f) { if (!f) return null; try { const data = await shrink(f); const j = await api('media.upload', { data, name: f.name }); if (j.ok) { await load(); return j.media; } say(j.error); } catch (e) { say(e.message); } return null; }
  async function insImg(f) { const m = await up(f); if (m) ins(`\n\n![وصف الصورة](${m.url})\n\n`); }
  async function covUp(f) { const m = await up(f); if (m) S('image', m.url); }
  function onKey(e) {
    if (!(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase();
    if (k === 'b') { e.preventDefault(); wrap('**'); } else if (k === 'i') { e.preventDefault(); wrap('*'); } else if (k === 'k') { e.preventDefault(); wrap('[', '](https://)', 'النص'); }
  }
  const words = meta.words; const tl = (a.title || '').length; const el = (a.excerpt || '').length;
  const rep = meta.rep;
  const sTitle = (a.seoTitle || a.title || ''); const sDesc = (a.seoDesc || a.excerpt || '');
  const chk = [
    ['العنوان واضح (15 حرف فأكثر)', tl >= 15, true], ['نص المقال (400 حرف فأكثر)', meta.len >= 400, true], ['الملخص مكتوب', el >= 40, false],
    ['القسم محدد', !!a.category, true], ['صورة الغلاف', !!a.image, false], ['وصف الصورة', !!a.imgCaption, false], ['كريدت الصورة (المصور والترخيص)', !a.image || (!!a.imgAuthor && !!a.imgLic) || !a.imgUrl, false],
    ['وسم واحد على الأقل', (a.tags || []).length > 0, false], ['جاهزية SEO 55 فأكثر', rep.score >= 55, false],
  ];
  const bad = chk.filter((x) => !x[1]); const blockers = bad.filter((x) => x[2]);
  async function save(status) {
    if (busy) return; const art = { ...a, status: status || a.status };
    if (blockers.length && art.status !== 'draft') { say('ناقص: ' + blockers.map((x) => x[0]).join('، ')); return; }
    if (art.status === 'scheduled' && (!art.publishedAt || art.publishedAt < Date.now() - 60000)) { say('اختار وقت نشر في المستقبل'); setTab('pub'); return; }
    if (art.status === 'published' && !wasPub && bad.length && !confirm('في ملاحظات قبل النشر:\n- ' + bad.map((x) => x[0]).join('\n- ') + '\n\nتنشر برضه؟')) return;
    setBusy(true); const j = await api('article.save', { article: art }); setBusy(false);
    if (!j.ok) return say(j.error); await load(); try { localStorage.removeItem(bkKey); } catch {}
    setDirty(false); setSavedAt(Date.now()); auto.current.mine = true; setWasPub(art.status === 'published');
    say(art.status === 'published' ? (wasPub ? 'اتحدّث المقال ✓' : 'اتنشر المقال ✓') : art.status === 'scheduled' ? 'اتجدول المقال ✓' : 'اتحفظت المسودة ✓');
    setA({ ...art, id: a.id || j.id, slug: j.slug });
  }
  saveRef.current = () => save(a.status === 'published' && !wasPub ? 'draft' : a.status);
  async function del() { if (!confirm('نقل المقال إلى سلة المهملات؟ (تقدر ترجعه)')) return; const j = await api('article.delete', { id: a.id }); await load(); try { localStorage.removeItem(bkKey); } catch {} setDirty(false); setEdit(null); say('اتنقل لسلة المهملات', j.trashed); }
  function back() { if (dirty && !confirm('في تغييرات لسه ما اتحفظتش. تخرج برضه؟')) return; setEdit(null); }
  function quick(q) { const n = new Date(); let t; if (typeof q === 'number') t = Date.now() + q * 60000; else if (q === 'tonight') { n.setHours(20, 0, 0, 0); if (n < new Date()) n.setDate(n.getDate() + 1); t = n.getTime(); } else { n.setDate(n.getDate() + 1); n.setHours(9, 0, 0, 0); t = n.getTime(); } setA((x) => ({ ...x, status: 'scheduled', publishedAt: t })); setDirty(true); }
  function addTag(v) { const t = String(v || '').split(/[,،]/).map((x) => x.trim()).filter(Boolean); if (!t.length) return; S('tags', [...new Set([...(a.tags || []), ...t])]); setTagIn(''); }
  const allTags = useMemo(() => { const c = {}; d.articles.forEach((x) => (x.tags || []).forEach((t) => { c[t] = (c[t] || 0) + 1; })); return Object.entries(c).sort((p, q) => q[1] - p[1]).map((x) => x[0]); }, [d.articles]);
  const sugg = allTags.filter((t) => !(a.tags || []).includes(t) && (!tagIn || t.includes(tagIn))).slice(0, 8);
  async function wiki() {
    const m = String(a.imgUrl || '').match(/commons\.wikimedia\.org\/wiki\/(File:[^?#]+)/i); if (!m) return say('الصق رابط صفحة الصورة من ويكيميديا كومنز في خانة الرابط الأصلي');
    setFetching(true);
    try { const t = decodeURIComponent(m[1]).replace(/_/g, ' '); const r = await fetch('https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=Artist|LicenseShortName|ObjectName&format=json&origin=*&titles=' + encodeURIComponent(t)); const j = await r.json(); const p = Object.values(j.query.pages)[0]; const x = p.imageinfo && p.imageinfo[0].extmetadata; if (!x) throw new Error('x');
      setA((z) => ({ ...z, imgAuthor: stripH(x.Artist && x.Artist.value) || z.imgAuthor, imgLic: stripH(x.LicenseShortName && x.LicenseShortName.value) || z.imgLic, imgTitle: z.imgTitle || stripH(x.ObjectName && x.ObjectName.value) || t.replace(/^File:/, '') })); setDirty(true); say('اتجابت بيانات الكريدت ✓');
    } catch (e) { say('تعذر جلب البيانات من ويكيميديا'); }
    setFetching(false);
  }
  const url = (typeof location !== 'undefined' ? location.host : 'lammah-news.vercel.app') + ' › article › ' + (a.slug || '...');
  const stateTxt = busy ? 'جاري الحفظ...' : dirty ? 'تغييرات غير محفوظة' : savedAt ? 'اتحفظ ' + new Date(savedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : (a.id ? 'محفوظ' : 'مقال جديد');
  const prim = a.status === 'published' ? (wasPub ? 'تحديث المقال' : 'نشر الآن') : a.status === 'scheduled' ? 'جدولة النشر' : 'حفظ المسودة';
  const bar = (v, lo, hi) => <i className={'e2bar ' + (v === 0 ? '' : v >= lo && v <= hi ? 'ok' : 'no')}><b style={{ width: Math.min(100, (v / hi) * 100) + '%' }} /></i>;
  return (<div className={'e2' + (focus ? ' foc' : '')}>
    <div className="e2top">
      <button className="b bg" onClick={back}>→ المقالات</button>
      <span className={'e2pill ' + a.status}>{STATUS[a.status]}</span><span className={'e2st' + (dirty ? ' dr' : '')}>{stateTxt}</span>
      <div className="e2sp" />
      <div className="e2seg" title="طريقة العرض"><button className={view === 'edit' ? 'on' : ''} onClick={() => setView('edit')}>كتابة</button><button className={view === 'prev' ? 'on' : ''} onClick={() => setView('prev')}>معاينة</button></div>
      <button className={'b e2set' + (side ? ' on' : '')} onClick={() => setSide(!side)}>⚙ الإعدادات{!side && blockers.length > 0 && <u className="e2dot" />}</button>
      <button className={'b e2ic' + (focus ? ' on' : '')} onClick={() => setFocus(!focus)} title="وضع التركيز (Esc للخروج)">⛶</button>
      {a.id && wasPub && <a className="b" href={`/article/${a.slug}`} target="_blank">عرض على الموقع ↗</a>}
      {!wasPub && a.status !== 'draft' && <button className="b" disabled={busy} onClick={() => save('draft')}>حفظ كمسودة</button>}
      <button className="b pri" disabled={busy} onClick={() => save()}>{prim}</button>
    </div>
    {bak && <div className="e2bak">لقينا نسخة أحدث محفوظة على جهازك ({new Date(bak.t).toLocaleString('ar-EG')}). <button className="b" onClick={() => { setA(bak.a); setDirty(true); setBak(null); }}>استرجاعها</button><button className="b bg" onClick={() => { try { localStorage.removeItem(bkKey); } catch {} setBak(null); }}>تجاهل</button></div>}
    <div className={'e2g' + (side ? ' sd' : '')}>
      <div className="e2m">
        <div className="e2card e2h">
          <input className="e2t" placeholder="عنوان المقال" value={a.title} onChange={(e) => S('title', e.target.value)} />
          <div className="e2cn">{bar(tl, 20, 80)}<span className={tl > 0 && tl <= 80 ? 'ok' : tl > 80 ? 'no' : ''}>{tl.toLocaleString('ar-EG')} / 80</span></div>
          <textarea className="e2x" rows={2} placeholder="الملخص: جملة أو اتنين يظهروا تحت العنوان وفي المشاركة" value={a.excerpt} onChange={(e) => S('excerpt', e.target.value)} />
          <div className="e2cn">{bar(el, 80, 200)}<span className={el >= 80 && el <= 200 ? 'ok' : ''}>{el.toLocaleString('ar-EG')} / 200</span></div>
        </div>
        <div className="e2card e2ed">
          <div className="e2tb">
            <div className="g"><button type="button" onClick={() => line('## ')} title="عنوان رئيسي">H2</button><button type="button" onClick={() => line('### ')} title="عنوان فرعي">H3</button></div>
            <div className="g"><button type="button" onClick={() => wrap('**')} title="غامق Ctrl+B"><b>B</b></button><button type="button" onClick={() => wrap('*')} title="مائل Ctrl+I"><i>I</i></button><button type="button" onClick={() => wrap('[', '](https://)', 'النص')} title="رابط Ctrl+K">🔗</button></div>
            <div className="g"><button type="button" onClick={() => line('> ')} title="اقتباس">❝</button><button type="button" onClick={() => line('- ')} title="قائمة نقطية">•≡</button><button type="button" onClick={() => line('1. ')} title="قائمة مرقمة">١.</button><button type="button" onClick={() => ins('\n\n---\n\n')} title="فاصل">―</button></div>
            <div className="g"><button type="button" onClick={() => fileRef.current.click()} title="رفع صورة داخل المقال">🖼 رفع</button><button type="button" onClick={() => setLib(true)} title="صورة من المكتبة">المكتبة</button><button type="button" onClick={() => { const v = prompt('رابط يوتيوب'); const m = v && v.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,20})/); if (m) ins('\n@[youtube](' + m[1] + ')\n'); }} title="فيديو يوتيوب">▶</button></div>
            <div className="g"><button type="button" onClick={() => { const r = formatChecked(body); if (!r.same) return say('تم الإلغاء: التنسيق كان سيغيّر النص'); setUndo(body); S('body', r.text); say('اتنسّق المقال والنص كما هو ✓'); }}>تنسيق</button>{undo !== null && <button type="button" onClick={() => { S('body', undo); setUndo(null); }}>تراجع</button>}</div>
            <input hidden type="file" accept="image/*" ref={fileRef} onChange={(e) => { insImg(e.target.files[0]); e.target.value = ''; }} />
          </div>
          <div className={'e2pn ' + view}>
            {view !== 'prev' && <textarea ref={ta} className="e2bd" placeholder="اكتب المقال هنا... (## عنوان فرعي، **غامق**، > اقتباس)" value={body} onKeyDown={onKey} onChange={(e) => S('body', e.target.value)} />}
            {view !== 'edit' && <div className="e2pv"><div className="e2pvh"><small>{(d.cats.find((c) => c.id === a.category)?.name || '')}</small><h1>{a.title || 'عنوان المقال'}</h1>{a.excerpt && <p className="e2ex">{a.excerpt}</p>}{a.image && <figure><img src={a.image} alt="" />{a.imgCaption && <figcaption>{a.imgCaption}</figcaption>}</figure>}</div><div className="body" dangerouslySetInnerHTML={{ __html: md(body) }} /></div>}
          </div>
          <div className="e2sb"><span className={words >= 300 ? 'ok' : ''}>{words.toLocaleString('ar-EG')} كلمة</span><span>{meta.len.toLocaleString('ar-EG')} حرف</span><span>≈ {Math.max(1, Math.round(words / 200)).toLocaleString('ar-EG')} د قراءة</span><span>{meta.h2.toLocaleString('ar-EG')} عناوين فرعية</span><span>{meta.imgs.toLocaleString('ar-EG')} صور</span></div>
        </div>
      </div>
      {side && <div className="e2s">
        <div className="e2tabs">{[['pub', 'النشر'], ['seo', 'SEO'], ['img', 'الصورة'], ['tax', 'التصنيف']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{k === 'seo' && <em className={'e2sc ' + seoCls(rep.score)}>{rep.score.toLocaleString('ar-EG')}</em>}</button>)}</div>
        {tab === 'pub' && <div className="e2card">
          <h4>حالة المقال</h4>
          <div className="e2seg w">{Object.entries(STATUS).map(([k, v]) => <button key={k} className={a.status === k ? 'on' : ''} onClick={() => { S('status', k); if (k === 'scheduled' && !(a.publishedAt > Date.now())) quick(60); }}>{v}</button>)}</div>
          {a.status === 'scheduled' && <div className="e2sch"><label>وقت النشر<input type="datetime-local" value={toLocal(a.publishedAt)} onChange={(e) => S('publishedAt', new Date(e.target.value).getTime())} /></label><div className="e2qs">{E2_QS.map(([l, q]) => <button key={l} className="b" onClick={() => quick(q)}>{l}</button>)}</div></div>}
          {a.status === 'published' && wasPub && <label>تاريخ النشر<input type="datetime-local" value={toLocal(a.publishedAt)} onChange={(e) => S('publishedAt', new Date(e.target.value).getTime())} /></label>}
          <h4>أولوية العرض</h4>
          <label className="e2sw"><input type="checkbox" checked={!!a.breaking} onChange={(e) => S('breaking', e.target.checked)} /><span><b>خبر عاجل</b><small>يظهر في الشريط العلوي بالأحمر</small></span></label>
          {a.breaking && <label>مدة العاجل (ساعات)<input type="number" min="0.25" max="168" step="0.25" value={a.brkHours || 12} onChange={(e) => S('brkHours', e.target.value)} /></label>}
          <label className="e2sw"><input type="checkbox" checked={!!a.featured} onChange={(e) => S('featured', e.target.checked)} /><span><b>تثبيت في رأس الرئيسية</b><small>ينتهي تلقائيًا</small></span></label>
          {a.featured && <label>مدة التثبيت (ساعات)<input type="number" min="0.25" step="0.25" value={a.pinHours || 2} onChange={(e) => S('pinHours', e.target.value)} /></label>}
          <h4>قائمة ما قبل النشر</h4>
          <ul className="e2ck">{chk.map(([l, ok, req]) => <li key={l} className={ok ? 'ok' : req ? 'no' : 'wr'}><b>{ok ? '✓' : req ? '✕' : '!'}</b>{l}</li>)}</ul>
          <h4>ملاحظات داخلية</h4>
          <textarea rows={3} placeholder="ملاحظة للفريق (مش بتظهر للقراء)" value={a.notes || ''} onChange={(e) => S('notes', e.target.value)} />
          {a.id && <button className="b dg" onClick={del}>نقل لسلة المهملات</button>}
        </div>}
        {tab === 'seo' && <div className="e2card">
          <h4>معاينة نتيجة جوجل</h4>
          <div className="e2gg"><small>{url}</small><b>{sTitle.slice(0, 62) || 'عنوان الصفحة'}</b><p>{sDesc.slice(0, 165) || 'الوصف يظهر هنا.'}</p></div>
          <label>عنوان SEO<input value={a.seoTitle || ''} placeholder={a.title} onChange={(e) => S('seoTitle', e.target.value)} /></label><div className="e2cn">{bar(rep.t, 25, 60)}<span className={rep.t >= 25 && rep.t <= 60 ? 'ok' : rep.t ? 'no' : ''}>{rep.t.toLocaleString('ar-EG')} / 60</span></div>
          <label>وصف SEO<textarea rows={3} value={a.seoDesc || ''} placeholder={a.excerpt} onChange={(e) => S('seoDesc', e.target.value)} /></label><div className="e2cn">{bar(rep.ds, 110, 165)}<span className={rep.ds >= 110 && rep.ds <= 165 ? 'ok' : rep.ds ? 'no' : ''}>{rep.ds.toLocaleString('ar-EG')} / 165</span></div>
          <label>الرابط (slug)<input dir="ltr" value={a.slug || ''} onChange={(e) => S('slug', e.target.value)} placeholder="latin-words-with-dashes" /></label>
          <div className="e2sr"><div className={'e2big ' + seoCls(rep.score)}>{rep.score.toLocaleString('ar-EG')}<small>{seoLbl(rep.score)}</small></div><SeoItems r={rep} /></div>
          <h4>بطاقة المشاركة</h4>
          <div className="e2so">{a.image ? <img src={a.image} alt="" /> : <div className="e2np">بدون صورة</div>}<div><small>{(typeof location !== 'undefined' ? location.host : '')}</small><b>{sTitle.slice(0, 70)}</b></div></div>
        </div>}
        {tab === 'img' && <div className="e2card">
          <h4>صورة الغلاف</h4>
          <div className="e2cv">{a.image ? <img src={a.image} alt="" /> : <span>16:9 · لا توجد صورة</span>}</div>
          <div className="fl"><button type="button" className="b" onClick={() => covRef.current.click()}>رفع صورة</button><button type="button" className="b" onClick={() => setLib('cover')}>من المكتبة</button>{a.image && <button type="button" className="b dg" onClick={() => S('image', '')}>إزالة</button>}<input hidden type="file" accept="image/*" ref={covRef} onChange={(e) => { covUp(e.target.files[0]); e.target.value = ''; }} /></div>
          <input placeholder="أو الصق رابط صورة" value={a.image || ''} onChange={(e) => S('image', e.target.value)} />
          <h4>الكريدت والترخيص</h4>
          <label>رابط الصورة الأصلي (صفحة ويكيميديا مثلًا)<input dir="ltr" value={a.imgUrl || ''} onChange={(e) => S('imgUrl', e.target.value)} /></label>
          <button type="button" className="b" disabled={fetching} onClick={wiki}>{fetching ? 'جاري الجلب...' : 'جلب المصوّر والترخيص من ويكيميديا'}</button>
          <label>المصوّر<input value={a.imgAuthor || ''} onChange={(e) => S('imgAuthor', e.target.value)} /></label>
          <label>الترخيص<input value={a.imgLic || ''} onChange={(e) => S('imgLic', e.target.value)} placeholder="CC BY-SA 4.0" /></label>
          <label>وصف الصورة (يظهر تحتها وكنص بديل)<input value={a.imgCaption || ''} onChange={(e) => S('imgCaption', e.target.value)} /></label>
          <label>عنوان الملف<input value={a.imgTitle || ''} onChange={(e) => S('imgTitle', e.target.value)} /></label>
          <label>ملاحظة تظهر في ⓘ<input value={a.imgNote || ''} onChange={(e) => S('imgNote', e.target.value)} /></label>
        </div>}
        {tab === 'tax' && <div className="e2card">
          <h4>القسم</h4><div className="e2cats">{d.cats.map((c) => <button key={c.id} className={a.category === c.id ? 'on' : ''} onClick={() => S('category', c.id)}>{c.name}</button>)}</div>
          <h4>الكاتب</h4><select value={a.author} onChange={(e) => S('author', e.target.value)}>{d.authors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <h4>الوسوم <small>(أول وسم = الكلمة المفتاحية)</small></h4>
          <div className="e2tg">{(a.tags || []).map((t, i) => <span key={t} className={i === 0 ? 'k' : ''}>{t}<button onClick={() => S('tags', a.tags.filter((x) => x !== t))}>×</button></span>)}</div>
          <input placeholder="اكتب وسم واضغط Enter" value={tagIn} onChange={(e) => setTagIn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',' || e.key === '،') { e.preventDefault(); addTag(tagIn); } }} onBlur={() => addTag(tagIn)} />
          {sugg.length > 0 && <div className="e2sg"><small>مقترحة:</small>{sugg.map((t) => <button key={t} onClick={() => addTag(t)}>+ {t}</button>)}</div>}
        </div>}
      </div>}
    </div>
    {lib && <div className="e2md" onClick={() => setLib(false)}><div className="e2mb" onClick={(e) => e.stopPropagation()}><div className="e2mh"><b>مكتبة الصور</b><button className="b bg" onClick={() => setLib(false)}>إغلاق</button></div><div className="e2mg">{d.media.map((m) => <button key={m.id} onClick={() => { if (lib === 'cover') S('image', m.url); else ins(`\n\n![وصف الصورة](${m.url})\n\n`); setLib(false); }}><img src={m.url} alt="" loading="lazy" /><small>{m.name}</small></button>)}{!d.media.length && <p className="mt">المكتبة فاضية.</p>}</div></div></div>}
  </div>);
}

const E2_CSS = `
.e2{display:flex;flex-direction:column;gap:12px}
.e2top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:sticky;top:0;z-index:20;background:#f4f6ee;padding:10px 0;border-bottom:1px solid #dfe3d4}
.e2sp{flex:1}.e2pill{font-size:12.5px;font-weight:800;padding:3px 12px;border-radius:99px;background:#eef0ea}.e2pill.published{background:#e6f7c0;color:#3a5200}.e2pill.draft{background:#fff1c2;color:#7a5200}.e2pill.scheduled{background:#dbeafe;color:#1e40af}
.e2st{font-size:12.5px;color:#6b7360}.e2st.dr{color:#b45309;font-weight:800}
.e2seg{display:inline-flex;border:1.5px solid #0b0d0a;border-radius:10px;overflow:hidden;background:#fff}.e2seg button{border:0;background:none;padding:6px 14px;font-family:inherit;font-weight:800;font-size:13.5px;cursor:pointer}.e2seg button.on{background:#0b0d0a;color:#C4F019}.e2seg.w{display:flex}.e2seg.w button{flex:1}
.e2ic{min-width:38px}.e2ic.on{background:#0b0d0a;color:#C4F019}
.e2bak{background:#fff7d6;border:1.5px solid #e6c84a;border-radius:10px;padding:10px 14px;font-size:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.e2g{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}
.e2m{display:flex;flex-direction:column;gap:12px;min-width:0}
.e2card{background:#fff;border:1.5px solid #e3e6dc;border-radius:14px;padding:16px}
.e2s .e2card{display:flex;flex-direction:column;gap:10px}.e2card h4{margin:6px 0 0;font-size:14px;font-weight:900}.e2card h4 small{font-weight:600;color:#7a8270}
.e2card label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700}
.e2s{position:sticky;top:64px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 80px);overflow:auto}
.e2t{width:100%;border:0!important;outline:0;font-size:28px!important;font-weight:900;line-height:1.5;padding:4px 0!important;background:none;font-family:inherit;box-shadow:none!important}
.e2x{width:100%;border:0!important;outline:0;font-size:16px;line-height:1.8;resize:vertical;background:#f7f8f3!important;border-radius:10px!important;padding:10px 12px!important;font-family:inherit;margin-top:6px}
.e2cn{display:flex;align-items:center;gap:10px;font-size:12px;color:#7a8270;margin:2px 0 4px}.e2cn span.ok{color:#2f7a12;font-weight:800}.e2cn span.no{color:#b91c1c;font-weight:800}
.e2bar{flex:1;height:4px;background:#e6e9de;border-radius:4px;overflow:hidden;display:block}.e2bar b{display:block;height:100%;background:#c9cfbc}.e2bar.ok b{background:#7cb518}.e2bar.no b{background:#e0662b}
.e2ed{padding:0;overflow:hidden}
.e2tb{display:flex;gap:10px;flex-wrap:wrap;padding:8px 10px;background:#f7f8f3;border-bottom:1.5px solid #e3e6dc;position:sticky;top:58px;z-index:5}
.e2tb .g{display:flex;gap:2px;padding-inline-end:10px;border-inline-end:1px solid #dcdfd2}.e2tb .g:last-child{border:0}
.e2tb button{border:0;background:none;min-width:34px;height:34px;padding:0 9px;border-radius:8px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#0b0d0a}.e2tb button:hover{background:#e8ebdf}
.e2pn{display:grid;grid-template-columns:1fr 1fr;min-height:62vh}.e2pn.edit,.e2pn.prev{grid-template-columns:1fr}
.e2bd{border:0!important;outline:0;resize:vertical;min-height:62vh;padding:18px 20px!important;font-size:17px!important;line-height:2;font-family:inherit;border-radius:0!important;box-shadow:none!important;background:#fff!important}
.e2pn.split .e2bd{border-inline-end:1.5px solid #e3e6dc!important}
.e2pv{padding:18px 22px;overflow:auto;max-height:80vh;background:#fcfdfa}.e2pvh h1{font-size:26px;line-height:1.5;margin:6px 0}.e2pvh small{color:#5b7c00;font-weight:800}.e2ex{font-size:17px;color:#444;line-height:1.8}.e2pvh figure{margin:12px 0}.e2pvh img{width:100%;border-radius:10px}.e2pvh figcaption{font-size:13px;color:#6b7360;margin-top:6px}
.e2sb{display:flex;gap:16px;flex-wrap:wrap;padding:8px 16px;background:#f7f8f3;border-top:1.5px solid #e3e6dc;font-size:12.5px;color:#6b7360}.e2sb .ok{color:#2f7a12;font-weight:800}
.e2tabs{display:flex;background:#fff;border:1.5px solid #e3e6dc;border-radius:12px;padding:4px;gap:2px}.e2tabs button{flex:1;border:0;background:none;padding:8px 4px;font-family:inherit;font-weight:800;font-size:13.5px;border-radius:9px;cursor:pointer;display:flex;gap:6px;justify-content:center;align-items:center}.e2tabs button.on{background:#0b0d0a;color:#C4F019}
.e2sc{font-style:normal;font-size:11px;padding:1px 7px;border-radius:99px;background:#eef0ea;color:#0b0d0a}.e2sc.g{background:#C4F019}.e2sc.m{background:#ffd966}.e2sc.r{background:#ffb4a2}
.e2sw{flex-direction:row!important;align-items:flex-start;gap:10px!important;padding:8px 10px;background:#f7f8f3;border-radius:10px}.e2sw input{margin-top:4px}.e2sw span{display:flex;flex-direction:column}.e2sw small{font-weight:500;color:#7a8270;font-size:12px}
.e2qs{display:flex;gap:6px;flex-wrap:wrap}
.e2ck{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;font-size:13.5px}.e2ck li{display:flex;gap:8px;align-items:center}.e2ck b{width:20px;height:20px;border-radius:99px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;background:#eef0ea}.e2ck .ok b{background:#C4F019}.e2ck .no b{background:#ffb4a2}.e2ck .wr b{background:#ffe08a}
.e2gg{border:1px solid #e3e6dc;border-radius:10px;padding:12px;background:#fff;direction:rtl}.e2gg small{color:#2f7a12;font-size:12px;display:block;direction:ltr;text-align:right}.e2gg b{display:block;color:#1a0dab;font-size:17.5px;font-weight:600;margin:3px 0;line-height:1.4}.e2gg p{margin:0;color:#4d5156;font-size:13.5px;line-height:1.6}
.e2sr{display:flex;gap:12px;align-items:flex-start}.e2big{min-width:70px;text-align:center;font-size:28px;font-weight:900;padding:10px 6px;border-radius:12px;background:#eef0ea}.e2big small{display:block;font-size:12px}.e2big.g{background:#C4F019}.e2big.m{background:#ffe08a}.e2big.r{background:#ffb4a2}
.e2so{border:1px solid #e3e6dc;border-radius:10px;overflow:hidden}.e2so img{width:100%;aspect-ratio:1.91/1;object-fit:cover;display:block}.e2so div:last-child{padding:8px 10px}.e2so small{display:block;color:#7a8270;font-size:11.5px}.e2np{aspect-ratio:1.91/1;background:#eef0ea;display:flex;align-items:center;justify-content:center;color:#7a8270}
.e2cv{aspect-ratio:16/9;background:#eef0ea;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#7a8270;font-size:13px}.e2cv img{width:100%;height:100%;object-fit:cover}
.e2cats{display:flex;flex-wrap:wrap;gap:6px}.e2cats button{border:1.5px solid #d9ddcf;background:#fff;border-radius:99px;padding:5px 14px;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer}.e2cats button.on{background:#0b0d0a;color:#C4F019;border-color:#0b0d0a}
.e2tg{display:flex;flex-wrap:wrap;gap:6px}.e2tg span{background:#eef0ea;border-radius:99px;padding:3px 4px 3px 12px;font-size:13px;font-weight:700;display:inline-flex;gap:4px;align-items:center}.e2tg span.k{background:#e6f7c0}.e2tg button{border:0;background:none;cursor:pointer;font-size:16px;line-height:1;color:#6b7360}
.e2sg{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.e2sg button{border:1px dashed #b9bfab;background:#fff;border-radius:99px;padding:3px 10px;font-family:inherit;font-size:12.5px;cursor:pointer}
.e2md{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px}.e2mb{background:#fff;border-radius:16px;width:min(920px,100%);max-height:86vh;overflow:auto;padding:16px}.e2mh{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.e2mg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.e2mg button{border:1.5px solid #e3e6dc;background:#fff;border-radius:10px;padding:0;overflow:hidden;cursor:pointer;text-align:start;font-family:inherit}.e2mg button:hover{border-color:#0b0d0a}.e2mg img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}.e2mg small{display:block;padding:5px 8px;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.e2.foc{position:fixed;inset:0;z-index:90;background:#f4f6ee;padding:12px 20px;overflow:auto}.e2.foc .e2s{display:none}.e2.foc .e2g{grid-template-columns:1fr;max-width:1100px;margin:0 auto;width:100%}
@media(max-width:1000px){.e2g{grid-template-columns:1fr}.e2s{position:static;max-height:none}.e2pn{grid-template-columns:1fr}.e2tb{top:0}.e2t{font-size:22px!important}}

.e2{max-width:none}
.e2top{background:rgba(255,255,255,.92);border-bottom:1px solid #e8eadf;padding:10px 4px;margin:0 -4px}
.e2top .b{border-radius:99px}.e2set.on{background:#0b0d0a;color:#C4F019}.e2dot{display:inline-block;width:7px;height:7px;border-radius:9px;background:#e0662b;margin-inline-start:6px}
.e2g{display:block;position:relative}.e2m{max-width:860px;margin:0 auto;gap:0}
.e2card.e2h{background:none;border:0;padding:34px 0 6px}
.e2t{font-size:40px!important;font-weight:900;line-height:1.35;letter-spacing:-.3px}.e2t::placeholder{color:#c3c8b8}
.e2x{background:none!important;padding:6px 0!important;font-size:19px;color:#555;border-bottom:1px solid #ecefe4!important;border-radius:0!important}
.e2cn{opacity:.55;font-size:11.5px}.e2cn .e2bar{max-width:90px;flex:none}
.e2card.e2ed{background:#fff;border:0;border-radius:0;box-shadow:none;overflow:visible;margin-top:14px}
.e2tb{top:54px;background:#fff;border:1px solid #e8eadf;border-radius:12px;padding:5px 8px;gap:6px;box-shadow:0 4px 18px rgba(0,0,0,.05);justify-content:center}
.e2tb .g{border-inline-end-color:#eceee4}
.e2bd{padding:26px 2px!important;font-size:20px!important;line-height:2.1;min-height:70vh;resize:none;background:none!important}
.e2pv{padding:10px 0;max-height:none;background:none}
.e2sb{border:0;background:none;padding:10px 2px;color:#9aa08c;position:sticky;bottom:0;background:rgba(255,255,255,.9)}
.e2s{position:fixed;top:0;bottom:0;left:0;width:380px;max-width:92vw;max-height:none;background:#f7f8f3;z-index:60;padding:14px;box-shadow:8px 0 40px rgba(0,0,0,.18);overflow:auto;animation:e2in .22s ease both}
@keyframes e2in{from{transform:translateX(-30px);opacity:0}to{transform:none;opacity:1}}
.e2.foc .e2g{max-width:none}
@media(max-width:1000px){.e2m{max-width:100%}.e2t{font-size:26px!important}}
.lkh{margin:18px 0 8px;font-size:15px;font-weight:900}
.lkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.lkc{display:flex!important;flex-direction:row!important;align-items:center;justify-content:space-between;gap:10px;background:#fff;border:1.5px solid #e3e6dc;border-radius:12px;padding:10px 12px;cursor:pointer}
.lkc:hover{border-color:#0b0d0a}.lkn{font-weight:800;font-size:14px}
.lkv{display:flex;align-items:center;gap:10px;direction:ltr}.lkv code{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;color:#4a5340;background:#f2f4ec;padding:3px 8px;border-radius:6px;unicode-bidi:isolate}
.lksw{position:relative;width:34px;height:34px;border-radius:10px;border:2px solid #fff;box-shadow:0 0 0 1.5px #c9cdbd;overflow:hidden;flex:none}
.lksw input{position:absolute;inset:-8px;width:60px;height:60px;opacity:0;cursor:pointer;padding:0;border:0}
.lkup{display:inline-flex;align-items:center;cursor:pointer;background:#0b0d0a;color:#C4F019;border-color:#0b0d0a}
`;

function Cats({ d, load, say }) {
  const [c, setC] = useState(d.cats);
  const U = (i, k, v) => setC(c.map((x, j) => j === i ? { ...x, [k]: v } : x));
  async function save() { const j = await api('cats.save', { cats: c.map((x) => ({ ...x, slug: x.slug || x.id })) }); if (j.ok) { await load(); say('تم الحفظ'); } }
  const mv = (i, n) => { const a = [...c]; const [x] = a.splice(i, 1); a.splice(i + n, 0, x); setC(a); };
  const cnt = (id) => d.articles.filter((a) => a.category === id && a.status === 'published').length;
  return (<>
    <div className="cg">{c.map((x, i) => (<div className="cc" key={x.id} style={{ '--cc': x.color || '#222222' }}>
      <div className="cc-h"><span className="cc-n">{cnt(x.id).toLocaleString('ar-EG')}<small>مقال منشور</small></span><input type="color" value={x.color || '#222222'} onChange={(e) => U(i, 'color', e.target.value)} title="لون القسم" /></div>
      <label>الاسم<input value={x.name} onChange={(e) => U(i, 'name', e.target.value)} placeholder="اسم القسم" /></label>
      <label>الرابط<input dir="ltr" value={x.slug} onChange={(e) => U(i, 'slug', e.target.value.replace(/[^\w-]/g, ''))} placeholder="slug" /></label>
      <label>الوصف<input value={x.desc || ''} onChange={(e) => U(i, 'desc', e.target.value)} placeholder="وصف" /></label>
      <div className="cc-f"><button className="b" onClick={() => i > 0 && mv(i, -1)} title="تقديم">↑</button><button className="b" onClick={() => i < c.length - 1 && mv(i, 1)} title="تأخير">↓</button>
      <button className="b dg" onClick={() => { if (d.articles.some((a) => a.category === x.id)) return say('في مقالات في القسم ده، انقلها الأول'); setC(c.filter((_, j) => j !== i)); }}>حذف</button></div></div>))}</div>
    <div className="fl"><button className="b" onClick={() => { const id = 'c' + Math.random().toString(36).slice(2, 6); setC([...c, { id, slug: id, name: 'قسم جديد', color: '#222222', desc: '' }]); }}>+ قسم</button><button className="b pri" onClick={save}>حفظ الأقسام</button></div>
  </>);
}

function Authors({ d, load, say }) {
  const [c, setC] = useState(d.authors);
  const U = (i, k, v) => setC(c.map((x, j) => j === i ? { ...x, [k]: v } : x));
  async function save() { const j = await api('authors.save', { authors: c.map((x) => ({ ...x, slug: x.slug || x.id })) }); if (j.ok) { await load(); say('تم الحفظ'); } }
  const cnt = (id) => d.articles.filter((a) => a.author === id && a.status === 'published').length;
  return (<>
    <div className="cg">{c.map((x, i) => (<div className="cc au" key={x.id}>
      <div className="cc-h"><span className="av">{(x.name || '؟').trim().charAt(0)}</span><span className="cc-n">{cnt(x.id).toLocaleString('ar-EG')}<small>مقال منشور</small></span></div>
      <label>الاسم<input value={x.name} onChange={(e) => U(i, 'name', e.target.value)} placeholder="الاسم" /></label>
      <label>الرابط<input dir="ltr" value={x.slug} onChange={(e) => U(i, 'slug', e.target.value.replace(/[^\w-]/g, ''))} /></label>
      <label>نبذة<input value={x.bio || ''} onChange={(e) => U(i, 'bio', e.target.value)} placeholder="نبذة" /></label>
      <div className="cc-f"><button className="b dg" onClick={() => { if (c.length < 2) return say('لازم كاتب واحد على الأقل'); setC(c.filter((_, j) => j !== i)); }}>حذف</button></div></div>))}</div>
    <div className="fl"><button className="b" onClick={() => { const id = 'a' + Math.random().toString(36).slice(2, 6); setC([...c, { id, slug: id, name: 'كاتب جديد', bio: '' }]); }}>+ كاتب</button><button className="b pri" onClick={save}>حفظ</button></div>
  </>);
}

function Media({ d, load, say }) {
  const ref = useRef();
  async function up(files) { for (const f of files) { try { const data = await shrink(f); const j = await api('media.upload', { data, name: f.name }); if (!j.ok) say(j.error); } catch (e) { say(e.message); } } await load(); say('تم الرفع'); }
  const [dr, setDr] = useState(false); const [q, setQ] = useState('');
  const list = d.media.filter((m) => !q || (m.name || m.url || '').toLowerCase().includes(q.toLowerCase()));
  return (<>
    <div className={'dz' + (dr ? ' on' : '')} onClick={() => ref.current.click()} onDragOver={(e) => { e.preventDefault(); setDr(true); }} onDragLeave={() => setDr(false)} onDrop={(e) => { e.preventDefault(); setDr(false); up([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))); }}>
      <b>اسحب الصور هنا أو اضغط للرفع</b><small>{d.media.length.toLocaleString('ar-EG')} صورة في المكتبة. تُضغط تلقائيًا قبل الرفع.</small>
      <input hidden multiple type="file" accept="image/*" ref={ref} onChange={(e) => { up([...e.target.files]); e.target.value = ''; }} />
    </div>
    <div className="fl"><input placeholder="بحث في الصور" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} /></div>
    <div className="dmg">{list.map((m) => (<div className="dmc" key={m.id}><img src={m.url} alt="" loading="lazy" />
      <div className="dmcb"><button className="b" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(location.origin + m.url); say('تم نسخ الرابط'); }}>نسخ الرابط</button>
      <button className="b dg" onClick={async () => { if (confirm('نقل الصورة إلى سلة المهملات؟')) { const j = await api('media.delete', { id: m.id }); await load(); say('اتنقلت لسلة المهملات', j.trashed); } }}>حذف</button></div></div>))}</div>
    {!list.length && <p className="mt">لا توجد صور.</p>}
  </>);
}

function Pages({ d, load, say }) {
  const [p, setP] = useState(d.pages); const [k, setK] = useState(Object.keys(d.pages)[0]);
  const cur = p[k]; const U = (f, v) => setP({ ...p, [k]: { ...cur, [f]: v } });
  async function save() { const j = await api('pages.save', { pages: p }); if (j.ok) { await load(); say('تم الحفظ'); } }
  return (<>
    <div className="pg-l">{Object.entries(p).map(([key, v]) => <button key={key} className={'pg-i' + (key === k ? ' on' : '')} onClick={() => setK(key)}><b>{v.title}</b><small dir="ltr">/p/{v.slug || key}{v.hidden ? ' · مخفية' : ''}</small></button>)}
      <button className="pg-i add" onClick={() => { const s = prompt('رابط الصفحة بالإنجليزي (مثال: team)'); if (s && /^[\w-]+$/.test(s) && !p[s]) { setP({ ...p, [s]: { slug: s, title: 'صفحة جديدة', body: '' } }); setK(s); } }}>+ صفحة</button></div>
    {cur && <div className="bx"><label>العنوان<input value={cur.title} onChange={(e) => U('title', e.target.value)} /></label>
      <label>المحتوى (يدعم ## للعناوين و ** للغامق)<textarea rows={14} value={cur.body} onChange={(e) => U('body', e.target.value)} /></label>
      <label className="ck"><input type="checkbox" checked={!!cur.form} onChange={(e) => U('form', e.target.checked)} />إظهار نموذج التواصل</label>
      <label className="ck"><input type="checkbox" checked={!!cur.hidden} onChange={(e) => U('hidden', e.target.checked)} />إخفاء الصفحة</label>
      <div className="fl"><button className="b pri" onClick={save}>حفظ</button><a className="lk" href={`/p/${cur.slug}`} target="_blank">عرض ↗</a>
        {!['about', 'contact', 'privacy', 'terms'].includes(k) && <button className="b dg" onClick={() => { const n = { ...p }; delete n[k]; setP(n); setK('about'); }}>حذف</button>}</div></div>}
  </>);
}

function useSettings(d, load, say) {
  const [s, setS] = useState(d.settings);
  const set = (k, v) => setS((x) => ({ ...x, [k]: v }));
  async function save() { const j = await api('settings.save', { settings: s }); if (j.ok) { await load(); say('تم الحفظ، التغيير ظاهر على الموقع'); } else say(j.error); }
  return [s, set, save, setS];
}
function Fld({ l, children }) { return <label>{l}{children}</label>; }

function MenuTab({ d, load, say }) {
  const [s, set, save] = useSettings(d, load, say);
  const M = s.menu || []; const U = (i, k, v) => set('menu', M.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const SEC = { latest: 'آخر الأخبار', categories: 'أقسام الصفحة الرئيسية', mostread: 'الأكثر قراءة' };
  return (<div className="dmg">
    <div className="bx dmx"><h4>القائمة العلوية<small>روابط الهيدر بالترتيب الظاهر للزائر</small></h4>
      {M.map((m, i) => (<div className="rowf dmr" key={i}><span className="dmn">{i + 1}</span><input value={m.label} onChange={(e) => U(i, 'label', e.target.value)} /><input dir="ltr" value={m.href} onChange={(e) => U(i, 'href', e.target.value)} />
        <button className="b" onClick={() => { if (i > 0) { const a = [...M]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('menu', a); } }}>↑</button>
        <button className="b dg" onClick={() => set('menu', M.filter((_, j) => j !== i))}>حذف</button></div>))}
      <button className="b" onClick={() => set('menu', [...M, { label: 'رابط جديد', href: '/' }])}>+ رابط</button>
      <label className="ck"><input type="checkbox" checked={!!s.menuCats} onChange={(e) => set('menuCats', e.target.checked)} />إظهار الأقسام في القائمة</label></div>
    <div className="bx"><h4>الصفحة الرئيسية</h4>
      <label className="ck"><input type="checkbox" checked={!!s.statsOn} onChange={(e) => set('statsOn', e.target.checked)} />شريط الأرقام (عدّاد)</label>
      <label className="ck"><input type="checkbox" checked={!!s.tickerOn} onChange={(e) => set('tickerOn', e.target.checked)} />شريط الأخبار العاجلة</label>
      <Fld l="كلمة الشريط"><input value={s.tickerLabel} onChange={(e) => set('tickerLabel', e.target.value)} /></Fld>
      <Fld l="نص مخصص للشريط (سطر لكل خبر، اتركه فاضي لاستخدام المقالات العاجلة)"><textarea rows={3} value={s.tickerCustom} onChange={(e) => set('tickerCustom', e.target.value)} /></Fld>
      <label className="ck"><input type="checkbox" checked={!!s.newsletterOn} onChange={(e) => set('newsletterOn', e.target.checked)} />صندوق الاشتراك في النشرة</label>
      <Fld l="عنوان النشرة"><input value={s.newsletterTitle} onChange={(e) => set('newsletterTitle', e.target.value)} /></Fld>
      <Fld l="نص النشرة"><input value={s.newsletterText} onChange={(e) => set('newsletterText', e.target.value)} /></Fld>
      <Fld l="عدد المقالات في الصفحة الواحدة"><input type="number" min="4" max="48" value={s.postsPerPage} onChange={(e) => set('postsPerPage', Number(e.target.value))} /></Fld></div>
    <div className="bx"><h4>البنر الإعلاني<small>صورة عريضة بلينك، تظهر في الرئيسية وأسفل المقالات</small></h4>
      <label className="ck"><input type="checkbox" checked={!!(s.banner && s.banner.on)} onChange={(e) => set('banner', { ...(s.banner || {}), on: e.target.checked })} />إظهار البنر</label>
      <Fld l="رابط الصورة (ارفعها من تبويب الوسائط وانسخ الرابط)"><input dir="ltr" value={(s.banner && s.banner.image) || ''} onChange={(e) => set('banner', { ...(s.banner || {}), image: e.target.value })} /></Fld>
      <Fld l="رابط البنر (يفتح في تبويب جديد)"><input dir="ltr" value={(s.banner && s.banner.link) || ''} onChange={(e) => set('banner', { ...(s.banner || {}), link: e.target.value })} /></Fld>
      <Fld l="وصف الصورة"><input value={(s.banner && s.banner.alt) || ''} onChange={(e) => set('banner', { ...(s.banner || {}), alt: e.target.value })} /></Fld></div>
    <div className="bx"><h4>المباريات والمساعد الذكي</h4>
      <label className="ck"><input type="checkbox" checked={!!s.matchesOn} onChange={(e) => set('matchesOn', e.target.checked)} />إظهار المباريات (الصفحة الرئيسية + صفحة المباريات)</label>
      <Fld l="الدوريات (رموز مفصولة بفاصلة)"><input dir="ltr" value={s.matchLeagues} onChange={(e) => set('matchLeagues', e.target.value)} /></Fld>
      <label className="ck"><input type="checkbox" checked={!!s.aiOn} onChange={(e) => set('aiOn', e.target.checked)} />تفعيل المساعد الذكي</label>
      <Fld l="اسم المساعد"><input value={s.aiName} onChange={(e) => set('aiName', e.target.value)} /></Fld>
      <Fld l="رسالة الترحيب"><input value={s.aiGreeting} onChange={(e) => set('aiGreeting', e.target.value)} /></Fld>
      <Fld l="تعليمات المساعد"><textarea rows={3} value={s.aiSystem} onChange={(e) => set('aiSystem', e.target.value)} /></Fld></div>
    <div className="dmsv"><button className="b pri" onClick={save}>حفظ التغييرات</button></div>
  </div>);
}

const COLORS = [['c_primary', 'اللون المميز (الليموني)'], ['c_dark', 'لون الهيدر والفوتر'], ['c_link', 'لون الروابط'], ['c_bg', 'خلفية الصفحة'], ['c_text', 'لون النص'], ['c_muted', 'نص ثانوي'], ['c_card', 'خلفية البطاقات'], ['c_line', 'الخطوط الفاصلة'], ['c_breaking', 'لون العاجل'], ['d_bg', 'الوضع الليلي: الخلفية'], ['d_text', 'الوضع الليلي: النص'], ['d_muted', 'الوضع الليلي: ثانوي'], ['d_card', 'الوضع الليلي: البطاقات'], ['d_line', 'الوضع الليلي: الخطوط']];
function Look({ d, load, say }) {
  const [s, set, save, setS] = useSettings(d, load, say);
  const up = async (k, f) => { if (!f) return; const data = await shrink(f, 900); const j = await api('media.upload', { data: data.startsWith('data:image/jpeg') ? data : data, name: f.name }); if (j.ok) { set(k, j.media.url); await load(); } else say(j.error); };
  return (<>
    <div className="bx"><h4>الشعار والأيقونات</h4>
      {[['logo', 'الشعار (يظهر على خلفية داكنة)'], ['favicon', 'أيقونة التبويب'], ['ogImage', 'صورة المشاركة (واتساب وفيسبوك)']].map(([k, l]) => (<div key={k} style={{ marginBottom: 10 }}><b>{l}</b>
        <div className="fl">{s[k] && <img src={s[k]} alt="" style={{ height: 50, background: '#0b0d0a', padding: 6 }} />}<label className="b lkup">رفع صورة<input hidden type="file" accept="image/*" onChange={(e) => { up(k, e.target.files[0]); e.target.value = ''; }} /></label><button className="b bg" onClick={() => set(k, '/logo.png')}>استعادة الأصلي</button></div></div>))}</div>
    <div className="bx"><h4>الألوان</h4>{[['الوضع النهاري', COLORS.filter((c) => c[0][0] === 'c')], ['الوضع الليلي', COLORS.filter((c) => c[0][0] === 'd')]].map(([g, arr]) => (<div key={g}><h5 className="lkh">{g}</h5><div className="lkg">{arr.map(([k, l]) => (<label key={k} className="lkc"><span className="lkn">{l.replace('الوضع الليلي: ', '')}</span><span className="lkv"><code dir="ltr">{String(s[k] || '').toUpperCase()}</code><span className="lksw" style={{ background: s[k] }}><input type="color" value={s[k]} onChange={(e) => set(k, e.target.value)} /></span></span></label>))}</div></div>))}
      <Fld l="الخط"><select value={s.font} onChange={(e) => set('font', e.target.value)}>{['Cairo', 'Tajawal', 'Almarai', 'IBM Plex Sans Arabic', 'Noto Kufi Arabic', 'Readex Pro', 'El Messiri', 'Changa'].map((f) => <option key={f}>{f}</option>)}</select></Fld></div>
    <div className="fl"><button className="b pri" onClick={save}>حفظ الشكل</button><button className="b" onClick={() => setS((x) => ({ ...x, c_primary: '#c4f019', c_dark: '#0b0d0a', c_link: '#4d6f00', c_bg: '#ffffff', c_text: '#14171a', c_muted: '#5f6b76', c_card: '#f4f5f2', c_line: '#e3e5e0', c_breaking: '#d9202c', font: 'Cairo' }))}>رجوع للألوان الأصلية</button><a className="lk" href="/" target="_blank">فتح الموقع ↗</a></div>
  </>);
}

function Site({ d, load, say }) {
  const [s, set, save] = useSettings(d, load, say);
  const so = (k, v) => set('social', { ...s.social, [k]: v });
  const SO = { instagram: 'إنستجرام', tiktok: 'تيك توك', facebook: 'فيسبوك', x: 'إكس', youtube: 'يوتيوب', telegram: 'تيليجرام', whatsapp: 'واتساب' };
  return (<>
    <div className="bx"><h4>الهوية</h4>
      <Fld l="اسم الموقع"><input value={s.name} onChange={(e) => set('name', e.target.value)} /></Fld>
      <Fld l="الشعار اللفظي"><input value={s.tagline} onChange={(e) => set('tagline', e.target.value)} /></Fld>
      <Fld l="وصف الموقع (يظهر في جوجل)"><textarea rows={2} value={s.description} onChange={(e) => set('description', e.target.value)} /></Fld></div>
    <div className="bx"><h4>حسابات التواصل</h4>{Object.entries(SO).map(([k, l]) => <Fld key={k} l={l}><input dir="ltr" value={s.social?.[k] || ''} onChange={(e) => so(k, e.target.value)} placeholder="https://" /></Fld>)}</div>
    <div className="bx"><h4>بيانات التواصل والفوتر</h4>
      <Fld l="البريد"><input dir="ltr" value={s.email} onChange={(e) => set('email', e.target.value)} /></Fld>
      <Fld l="الهاتف"><input dir="ltr" value={s.phone} onChange={(e) => set('phone', e.target.value)} /></Fld>
      <Fld l="نص الفوتر"><textarea rows={2} value={s.footerText} onChange={(e) => set('footerText', e.target.value)} /></Fld>
      <Fld l="الحقوق"><input value={s.copyright} onChange={(e) => set('copyright', e.target.value)} /></Fld></div>
    <div className="bx"><h4>إعلانات (HTML اختياري)</h4>
      <Fld l="أعلى الصفحة"><textarea dir="ltr" rows={3} value={s.adTop} onChange={(e) => set('adTop', e.target.value)} /></Fld>
      <Fld l="الشريط الجانبي"><textarea dir="ltr" rows={3} value={s.adSide} onChange={(e) => set('adSide', e.target.value)} /></Fld></div>
    <button className="b pri" onClick={save}>حفظ الإعدادات</button>
  </>);
}

function Subs({ d, load, say }) {
  const csv = () => { const t = 'email,date\n' + d.subs.map((s) => `${s.email},${new Date(s.at).toISOString()}`).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'subscribers.csv'; a.click(); };
  return (<><div className="fl"><button className="b" onClick={csv}>تصدير CSV</button></div>
    <table className="tbl"><thead><tr><th>البريد</th><th>التاريخ</th><th></th></tr></thead><tbody>{d.subs.map((s) => (<tr key={s.id}><td dir="ltr">{s.email}</td><td>{fdate(s.at)}</td><td><button className="b dg" onClick={async () => { const j = await api('subs.delete', { id: s.id }); load(); say('اتنقل لسلة المهملات', j.trashed); }}>حذف</button></td></tr>))}</tbody></table>
    {!d.subs.length && <p className="mt">لا يوجد مشتركون بعد.</p>}</>);
}
function Msgs({ d, load, say }) {
  return (<>{d.msgs.map((m) => (<div className={'bx' + (m.read ? '' : ' nw')} key={m.id}>
    <div className="ln"><b>{m.name} <span dir="ltr">&lt;{m.email}&gt;</span></b><em>{fdate(m.at)}</em></div>
    {m.subject && <div><b>{m.subject}</b></div>}<p style={{ whiteSpace: 'pre-wrap' }}>{m.message}</p>
    <div className="fl"><a className="b" href={`mailto:${m.email}?subject=${encodeURIComponent('رد: ' + (m.subject || ''))}`}>رد بالبريد</a>
      <button className="b" onClick={async () => { await api('msgs.update', { id: m.id, read: !m.read }); load(); }}>{m.read ? 'علّم غير مقروء' : 'علّم كمقروء'}</button>
      <button className="b dg" onClick={async () => { const j = await api('msgs.delete', { id: m.id }); load(); say('اتنقلت لسلة المهملات', j.trashed); }}>حذف</button></div></div>))}
    {!d.msgs.length && <p className="mt">لا توجد رسائل.</p>}</>);
}
function Backup({ d, load, say }) {
  const ref = useRef(); const [pg, setPg] = useState(null);
  const toData = (blob) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  async function exp() {
    try {
      setPg({ t: 'جاري تجهيز البيانات...', p: 3 });
      const j = await api('export'); if (!j.ok) { setPg(null); return say(j.error || 'تعذر التصدير'); }
      const b = j.backup; const ids = new Set((b.media || []).map((m) => m.id));
      const re = /\/api\/img\/([\w-]+)/g; let m; const txt = JSON.stringify(b); while ((m = re.exec(txt))) ids.add(m[1]);
      b.images = {}; const list = [...ids]; let n = 0;
      for (const id of list) { try { const r = await fetch('/api/img/' + id); if (r.ok) b.images[id] = await toData(await r.blob()); } catch {} n++; setPg({ t: `تحميل الصور ${n.toLocaleString('ar-EG')} من ${list.length.toLocaleString('ar-EG')}`, p: 10 + Math.round((n / Math.max(1, list.length)) * 85) }); }
      b.v = 2;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' })); a.download = 'lammah-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
      setPg({ t: 'تم التحميل ✓', p: 100 }); setTimeout(() => setPg(null), 2500);
      say(`تم تحميل نسخة كاملة: ${b.articles.length.toLocaleString('ar-EG')} مقال و${Object.keys(b.images).length.toLocaleString('ar-EG')} صورة`);
    } catch (e) { setPg(null); say('تعذر التحميل: ' + e.message); }
  }
  async function imp(f) {
    if (!f) return; const t = await f.text(); let b; try { b = JSON.parse(t); } catch { return say('ملف غير صالح'); }
    if (!confirm('استيراد النسخة سيستبدل الإعدادات ويضيف/يحدّث المقالات والصور والرسائل. متأكد؟')) return;
    setPg({ t: 'جاري استيراد البيانات...', p: 5 }); const imgs = b.images || {}; const j = await api('import', { backup: { ...b, images: undefined } });
    if (!j.ok) { setPg(null); return say(j.error || 'فشل الاستيراد'); }
    const ids = Object.keys(imgs); let n = 0;
    for (const id of ids) { await api('img.restore', { id, data: imgs[id] }); n++; setPg({ t: `استرجاع الصور ${n.toLocaleString('ar-EG')} من ${ids.length.toLocaleString('ar-EG')}`, p: 10 + Math.round((n / Math.max(1, ids.length)) * 88) }); }
    setPg(null); say('تم الاستيراد'); load();
  }
  return (<div className="bx"><h4>نسخة احتياطية كاملة</h4><p>تنزّل ملف واحد (JSON) فيه كل بيانات الموقع: المقالات والأقسام والكتّاب والصفحات والإعدادات والمشتركين والرسائل والصور. الحسابات وكلمات السر لا تدخل في النسخة. للمالك فقط.</p>
    <div className="fl"><button className="b pri" onClick={exp} disabled={!!pg}>تحميل نسخة كاملة</button><button className="b" onClick={() => ref.current.click()} disabled={!!pg}>استيراد نسخة</button><input hidden type="file" accept=".json" ref={ref} onChange={(e) => { imp(e.target.files[0]); e.target.value = ''; }} /></div>
    {pg && <div className="bkp"><span>{pg.t}</span><div><i style={{ width: pg.p + '%' }} /></div></div>}
    <h4 style={{ marginTop: 24 }}>المقالات التجريبية</h4><p>{d.articles.filter((a) => a.sample).length} مقال تجريبي موجود.</p>
    <button className="b dg" onClick={async () => { if (confirm('نقل كل المقالات التجريبية إلى سلة المهملات؟')) { await api('reset.samples'); load(); say('اتنقلت لسلة المهملات'); } }}>حذف المقالات التجريبية</button></div>);
}

const CSS = `
.bkp{margin-top:12px;background:#f4f6ee;padding:10px 12px}.bkp span{font-weight:800;font-size:14px}.bkp div{height:6px;background:#dde0d5;margin-top:8px;overflow:hidden}.bkp i{display:block;height:100%;background:#c4f019;transition:width .3s}

.zm{display:flex;border:2px solid #0b0d0a;background:#fff}.zm button,.zm span{border:0;background:none;padding:5px 11px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;border-inline-start:1px solid #dde0d5;transition:background .15s}.zm :first-child{border-inline-start:0}.zm button:hover:not(:disabled){background:#c4f019}.zm button:disabled{opacity:.35;cursor:default}.zm .on{background:#0b0d0a;color:#c4f019}.zm span{min-width:52px;text-align:center;font-variant-numeric:tabular-nums}
.cmp .tbl th,.cmp .tbl td{padding:4px 8px;font-size:13px}.cmp .ct{padding:12px}.cmp .bx{padding:10px}.cmp .sd button{padding:6px 14px}
.tw{overflow-x:auto;-webkit-overflow-scrolling:touch}.atb{min-width:860px}.atb .ttl{min-width:260px;white-space:normal}.anw{white-space:nowrap}.atb th{white-space:nowrap}
.st{display:inline-block;padding:2px 10px;font-size:12.5px;font-weight:800;background:#eef0ea;white-space:nowrap}.st.published{background:#e6f7c0;color:#3a5200}.st.draft{background:#fff1c2;color:#7a5200}.st.draft:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#e0a100;margin-inline-end:6px;animation:stp 1.2s infinite}@keyframes stp{50%{opacity:.25}}.st.scheduled{background:#dbe9ff;color:#1c4a8a}
.sb{position:relative;border:0;cursor:pointer;font-family:inherit;font-weight:900;font-size:13px;padding:3px 12px 5px;min-width:46px;color:#0b0d0a;background:#eef0ea;overflow:hidden;transition:transform .15s}.sb:hover{transform:translateY(-1px)}.sb i{position:absolute;inset:auto 0 0 auto;height:3px;width:var(--p);background:currentColor;transition:width .6s}.sb.g{background:#e3f6b0;color:#2f4a00}.sb.m{background:#fff0c2;color:#7a5300}.sb.r{background:#fddada;color:#a3121c}
.sqr td{background:#fafbf6}.si{display:grid;gap:5px;padding:6px 4px}.si div{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;animation:sIn .3s both}.si b{width:18px;text-align:center}.si .ok b{color:#3a8a00}.si .wr b{color:#c98500}.si .no b{color:#d9202c}.si span{font-weight:800}.si em{font-style:normal;color:#5f6b76;font-size:13.5px}@keyframes sIn{from{opacity:0;transform:translateY(-4px)}}
.seo-top{display:grid;grid-template-columns:auto auto 1fr;gap:16px;align-items:stretch;margin-bottom:14px}
.ring{width:150px;height:150px;border-radius:50%;display:grid;place-content:center;text-align:center;background:conic-gradient(var(--c) var(--p),#e3e6dc 0);position:relative;--c:#7fb800}.ring.m{--c:#e0a100}.ring.r{--c:#d9202c}.ring::after{content:"";position:absolute;inset:14px;background:#fff;border-radius:50%}.ring b,.ring small{position:relative;z-index:1}.ring b{font-size:38px;line-height:1}.ring small{font-size:12px;color:#5f6b76}
.seo-c{display:grid;gap:8px}.seo-c button{background:#fff;border:2px solid #0b0d0a;font-family:inherit;font-weight:800;padding:8px 18px;cursor:pointer;display:flex;gap:12px;align-items:center;min-width:130px;transition:transform .15s}.seo-c button.on{background:#0b0d0a;color:#fff}.seo-c b{font-size:22px}.seo-c .g{color:#5a9400}.seo-c .m{color:#c98500}.seo-c .r{color:#d9202c}
.seo-s{display:flex;gap:10px;flex-wrap:wrap}.seo-s a{display:flex;gap:8px;align-items:center;background:#f4f6ee;padding:7px 12px;color:#0b0d0a;text-decoration:none;font-weight:800}.seo-s b{color:#3a8a00}.gn .seo-s b{color:#c98500}.gn .seo-s span{background:#fff7e0;padding:7px 12px;font-weight:800;display:flex;gap:8px}.seo-s code{font-size:12px;color:#5f6b76}
.seo-l{display:grid;gap:6px;margin-top:8px}.seo-r{background:#fff;border:1px solid #e3e6dc;transition:box-shadow .2s}.seo-r.op{box-shadow:0 6px 18px #0001}.seo-h{display:flex;gap:12px;align-items:center;padding:10px 12px;cursor:pointer}.seo-h .tt{flex:1;font-weight:800;min-width:0}.seo-h em{font-style:normal;font-size:12.5px;color:#5f6b76;white-space:nowrap}.seo-h .b{padding:3px 12px;font-size:13px}
.seo-d{padding:4px 14px 14px;border-top:1px dashed #e3e6dc;display:grid;grid-template-columns:1fr 1fr;gap:14px;animation:sIn .3s both}.seo-g small{color:#5f6b76;font-weight:700}.seo-g p{margin:2px 0 10px;font-size:14px;word-break:break-word}
@media(max-width:800px){.seo-top{grid-template-columns:1fr}.seo-d{grid-template-columns:1fr}.zm{order:5}}

.ad{position:fixed;inset:0;z-index:9999;background:#eef0ea;overflow:auto;font-family:var(--font),system-ui,sans-serif;color:#14171a;direction:rtl;font-size:15px}
.ad *{box-sizing:border-box}.ad input,.ad textarea,.ad select{font-family:inherit;font-size:14.5px;padding:9px 10px;border:1.5px solid #cfd3c8;background:#fff;width:100%;border-radius:0}
.ad input[type=checkbox]{width:auto}.ad input[type=color]{width:46px;height:36px;padding:2px}.ad input[type=file]{border:0;padding:4px 0}
.ad label{display:block;font-weight:700;font-size:13.5px;margin:10px 0 0}.ad label input,.ad label select,.ad label textarea{margin-top:4px;font-weight:400}
.ad .ck{display:flex;gap:8px;align-items:center}.ad .ck input{margin:0}

.er{color:#d9202c;font-weight:800}
.shell{display:flex;min-height:100%}.sd{width:220px;background:#0b0d0a;color:#e9ecdf;display:flex;flex-direction:column;position:sticky;top:0;height:calc(100vh / var(--z,1));overflow:auto;flex:none}
.sdh{padding:16px}.sdh img{height:40px}.sd>button{background:none;border:0;color:#cdd2c4;text-align:right;padding:11px 18px;font-family:inherit;font-size:15px;cursor:pointer;font-weight:700;border-inline-start:4px solid transparent}
.sd>button:hover{background:#171a14}.sd>button.on{background:#171a14;color:#c4f019;border-inline-start-color:#c4f019}
.sdf{margin-top:auto;padding:14px 18px;display:grid;gap:8px}.sdf a{color:#c4f019;font-weight:800}.sdf button{background:#272c22;color:#fff;border:0;padding:8px;cursor:pointer;font-family:inherit}
.mn{flex:1;min-width:0}.tb{background:#fff;border-bottom:2px solid #0b0d0a;padding:10px 20px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:5}.tb b{flex:1;font-size:18px}.tb .bg{display:none}
.ct{padding:20px;max-width:1500px}.warn{background:#fff3cd;padding:8px 20px;font-weight:700}
.b{background:#fff;border:2px solid #0b0d0a;color:#0b0d0a;padding:7px 16px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;display:inline-block;transition:transform .15s}
.b:hover{transform:translateY(-1px)}.b.pri{background:#c4f019}.b.dg{border-color:#d9202c;color:#d9202c}.b.bg{border-color:transparent;background:none}.b:disabled{opacity:.5}
.lk{font-weight:800;color:#4d6f00;display:inline-block;padding:7px 0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:18px}.sc{background:#fff;padding:16px;border-top:4px solid #c4f019}.sc b{display:block;font-size:30px;font-weight:900}.sc span{color:#5f6b76;font-size:13px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}.bx{background:#fff;padding:16px;margin-bottom:14px}.bx h3,.bx h4{margin:0 0 10px}.nw{border-inline-start:5px solid #c4f019}
.ln{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid #eef0ea}.ln a{cursor:pointer;font-weight:700}.ln em{color:#5f6b76;font-style:normal;font-size:13px}.mt{color:#5f6b76}
.fl{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;align-items:center}.fl input,.fl select{width:auto;flex:1;min-width:150px}
.tbl{width:100%;background:#fff;border-collapse:collapse}.tbl th,.tbl td{padding:10px;text-align:right;border-bottom:1px solid #eef0ea;font-size:14px}.tbl th{background:#0b0d0a;color:#fff}
.tg{font-style:normal;background:#eef0ea;font-size:11px;padding:1px 7px;margin-inline-start:6px;font-weight:800}.tg.g{background:#c4f019}.tg.r{background:#d9202c;color:#fff}
.rowf{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.rowf input{flex:1;min-width:120px;width:auto}
.ed{display:grid;grid-template-columns:1fr 300px;gap:16px}.ti{font-size:22px!important;font-weight:900;padding:12px!important}.ex{margin-top:8px}.bd{font-size:16px!important;line-height:1.9;margin-top:0}
.tool{display:flex;gap:4px;flex-wrap:wrap;background:#fff;border:1.5px solid #cfd3c8;border-bottom:0;padding:6px;margin-top:8px}.tool button{background:#eef0ea;border:0;padding:5px 11px;font-family:inherit;font-weight:700;cursor:pointer}.tool button.on,.tool button:hover{background:#c4f019}
.pvb{background:#fff;padding:20px;min-height:400px;font-size:17px}.pv{max-width:100%;max-height:160px;margin-bottom:8px}
.mg{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:6px;margin-top:8px;max-height:240px;overflow:auto}.mg img{width:100%;height:70px;object-fit:cover;cursor:pointer}
.mg.big{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));max-height:none;gap:12px}.mg.big>div{background:#fff;padding:8px;display:grid;gap:6px}.mg.big img{height:120px;cursor:default}
details{background:#fff;padding:12px;margin-top:12px}summary{cursor:pointer;font-weight:800}
.cg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.cl{display:flex!important;align-items:center;gap:10px}.cl span{flex:1}.cl code{font-size:12px;color:#5f6b76}
.tr{position:relative}
.tr-hero{display:flex;align-items:center;gap:18px;background:#0b0d0a;color:#fff;padding:20px 22px;margin-bottom:16px;border-radius:14px;position:relative;overflow:hidden;animation:trIn .5s both}
.tr-hero:after{content:"";position:absolute;inset-inline-end:-40px;top:-60px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(196,240,25,.22),transparent 65%);pointer-events:none}
.tr-ico{width:78px;height:78px;border-radius:20px;background:#c4f019;color:#0b0d0a;display:grid;place-items:center;flex:none;box-shadow:0 8px 24px rgba(196,240,25,.28);animation:trPop .6s cubic-bezier(.2,1.4,.4,1) both}
.tr-ico.has{animation:trPop .6s cubic-bezier(.2,1.4,.4,1) both,trBob 3.2s 1s ease-in-out infinite}
.tr-bin .lid{transform-origin:40px 13px;transition:transform .45s cubic-bezier(.3,1.6,.5,1)}
.tr-ico:hover .tr-bin .lid,.tr-ebin:hover .tr-bin .lid,.tr-c:hover~.x .lid{transform:rotate(-24deg) translateY(-2px)}
.tr-bin.full .ln1,.tr-bin.full .ln2{stroke-dasharray:14;animation:trLn 1.4s ease-in-out infinite alternate}.tr-bin.full .ln2{animation-delay:.25s}
.tr-ht{flex:1;min-width:0}.tr-ht h3{margin:0 0 4px;font-size:24px;font-weight:900;color:#fff}.tr-ht p{margin:0;color:#c9cfc0;line-height:1.7;font-size:14px}.tr-ht b{color:#c4f019}
.tr-num{text-align:center;padding:0 10px}.tr-num b{display:block;font-size:42px;line-height:1;color:#c4f019;font-weight:900}.tr-num span{font-size:12px;color:#aab2a0}
.tr-emp{align-self:center}
.tr-bar{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:14px;animation:trIn .5s .08s both}
.tr-chips{display:flex;gap:6px;flex-wrap:wrap}.tr-chips button{border:0;background:#fff;padding:8px 14px;border-radius:99px;font-weight:800;font-family:inherit;cursor:pointer;box-shadow:inset 0 0 0 1.5px #dfe3d6;transition:all .22s;display:flex;gap:7px;align-items:center}
.tr-chips button em{font-style:normal;background:#eef1e6;border-radius:99px;padding:1px 8px;font-size:12px;transition:all .22s}
.tr-chips button:hover{transform:translateY(-2px)}.tr-chips button.on{background:#0b0d0a;color:#c4f019;box-shadow:none}.tr-chips button.on em{background:#c4f019;color:#0b0d0a}
.tr-tools{display:flex;gap:8px;flex-wrap:wrap}.tr-tools{align-items:center}.tr-tools input,.tr-tools select{width:auto!important;min-width:150px;margin:0!important}.tr-bar{flex-wrap:wrap}.tr-chips{flex:1}
.tr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px}
.tr-c{background:#fff;border-radius:14px;overflow:hidden;position:relative;display:flex;flex-direction:column;box-shadow:0 1px 0 #e3e7da,0 6px 18px rgba(11,13,10,.06);animation:trCard .55s cubic-bezier(.2,.9,.3,1) both;transition:transform .25s,box-shadow .25s,outline-color .2s;outline:2.5px solid transparent}
.tr-c:hover{transform:translateY(-4px);box-shadow:0 12px 30px rgba(11,13,10,.14)}
.tr-c.sl{outline-color:#c4f019;box-shadow:0 0 0 4px rgba(196,240,25,.25)}
.tr-th{height:150px;background:#e9ecdf;position:relative;overflow:hidden}.tr-th img{width:100%;height:100%;object-fit:cover;transition:transform .6s;filter:grayscale(.55)}.tr-c:hover .tr-th img{transform:scale(1.07);filter:none}
.tr-ph{display:grid;place-items:center;height:100%;font-size:46px;color:#9aa38b}
.tr-kd,.tr-st{position:absolute;top:10px;inset-inline-start:10px;background:#0b0d0a;color:#c4f019;font-style:normal;font-weight:800;font-size:12px;padding:3px 10px;border-radius:99px}.tr-st{inset-inline-start:auto;inset-inline-end:10px;background:#fff;color:#0b0d0a}
.tr-chk{position:absolute;top:10px;inset-inline-end:10px;z-index:3;cursor:pointer}.tr-st{top:auto;bottom:10px}
.tr-chk input{position:absolute;opacity:0}.tr-chk i{display:block;width:24px;height:24px;border-radius:7px;background:rgba(255,255,255,.92);box-shadow:inset 0 0 0 2px #0b0d0a;transition:all .2s}
.tr-chk input:checked+i{background:#c4f019;transform:scale(1.1)}.tr-chk input:checked+i:after{content:"✓";display:block;text-align:center;font-weight:900;line-height:24px}
.tr-bd{padding:14px 16px 6px;flex:1;display:flex;flex-direction:column;gap:6px}.tr-tt{font-size:16px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tr-ex{margin:0;color:#5b6350;font-size:13.5px;line-height:1.7;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tr-mt{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:#7a8270}.tr-mt .ed{color:#0b6b2a;font-weight:800}
.tr-life{position:relative;height:22px;background:#eef1e6;border-radius:99px;overflow:hidden;margin-top:4px}.tr-life i{position:absolute;inset-block:0;inset-inline-start:0;background:linear-gradient(90deg,#c4f019,#9ed60c);border-radius:99px;animation:trFill 1.1s cubic-bezier(.2,.9,.3,1) both;transform-origin:right}
.tr-life small{position:relative;display:block;text-align:center;font-weight:800;font-size:11.5px;line-height:22px;color:#0b0d0a}
.tr-life.warn i{background:linear-gradient(90deg,#ffc107,#ff9800)}.tr-life.crit i{background:linear-gradient(90deg,#ff6b6b,#d9202c);animation:trFill 1.1s both,trPulse 1.4s 1s infinite}.tr-life.crit small{color:#fff}
.tr-ac{display:flex;gap:6px;flex-wrap:wrap;padding:10px 16px 16px}
.tr-c.out-restore{animation:trOutR .42s ease-in forwards}.tr-c.out-purge{animation:trOutP .42s ease-in forwards}
.tr-fab{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#0b0d0a;color:#fff;padding:10px 14px;border-radius:16px;display:flex;gap:8px;align-items:center;z-index:900;box-shadow:0 14px 40px rgba(0,0,0,.35);animation:trUp .35s cubic-bezier(.2,1.2,.4,1) both}.tr-fab b{color:#c4f019;padding:0 8px}
.tr-empty{text-align:center;padding:60px 20px;animation:trIn .5s both}.tr-ebin{width:150px;height:150px;border-radius:50%;background:#eef1e6;color:#0b0d0a;display:grid;place-items:center;margin:0 auto 18px;animation:trBob 3.4s ease-in-out infinite}
.tr-empty h4{font-size:24px;margin:0 0 6px;font-weight:900}.tr-empty p{color:#5b6350;max-width:420px;margin:0 auto;line-height:1.8}
.tr-skel{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px}.tr-skel i{height:280px;border-radius:14px;background:linear-gradient(100deg,#e9ecdf 30%,#f6f8ef 50%,#e9ecdf 70%);background-size:300% 100%;animation:trSk 1.3s infinite}
.tr-mb{position:fixed;inset:0;background:rgba(5,6,5,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:grid;place-items:center;z-index:99990;animation:trFade .2s both}
.tr-md{background:#fff;border-radius:18px;padding:26px 28px;max-width:400px;width:90%;text-align:center;animation:trPopM .35s cubic-bezier(.2,1.3,.4,1) both}.tr-md h4{margin:8px 0 6px;font-size:22px;font-weight:900}.tr-md p{color:#5b6350;line-height:1.8;margin:0 0 18px}
.tr-mi{width:84px;height:84px;border-radius:50%;background:#ffe9ea;color:#d9202c;display:grid;place-items:center;margin:0 auto;animation:trShake .6s .2s both}.tr-mb2{display:flex;gap:10px;justify-content:center}.tr-solid{background:#d9202c!important;color:#fff!important;border-color:#d9202c!important}
.tr-dw-w{position:fixed;inset:0;background:rgba(5,6,5,.45);z-index:99980;animation:trFade .2s both}
.tr-dw{position:absolute;inset-block:0;inset-inline-start:0;width:min(640px,100%);background:#f6f8ef;display:flex;flex-direction:column;box-shadow:0 0 60px rgba(0,0,0,.35);animation:trDw .4s cubic-bezier(.2,.9,.3,1) both}
.tr-dh{background:#0b0d0a;color:#fff;padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px}.tr-dh small{display:block;color:#c4f019;font-weight:800;margin-bottom:3px}.tr-dh b{font-size:17px;line-height:1.5}
.tr-x{border:0;background:rgba(255,255,255,.12);color:#fff;width:36px;height:36px;border-radius:10px;cursor:pointer;font-size:16px;transition:all .2s}.tr-x:hover{background:#d9202c;transform:rotate(90deg)}
.tr-db{flex:1;overflow:auto;padding:16px 20px;display:grid;gap:10px;align-content:start}.tr-f{display:grid;gap:5px;font-weight:800;font-size:13px}.tr-f input,.tr-f select,.tr-f textarea,.tr-body{width:100%;box-sizing:border-box;font-weight:400}
.tr-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tr-sec{font-weight:900;margin-top:8px;padding-top:10px;border-top:2px solid #dfe3d6}.tr-body{font-family:inherit;line-height:1.9;padding:10px;min-height:280px!important;height:280px;display:block;resize:vertical}
.tr-tabs{display:flex;gap:4px;background:#e9ecdf;padding:4px;border-radius:10px;width:max-content}.tr-tabs button{border:0;background:none;padding:6px 16px;border-radius:7px;font-weight:800;font-family:inherit;cursor:pointer;transition:all .2s}.tr-tabs button.on{background:#0b0d0a;color:#c4f019}
.tr-pv{background:#fff;padding:14px 18px;border-radius:10px;min-height:260px;animation:trIn .3s both}.tr-big{width:100%;max-height:260px;object-fit:contain;background:#e9ecdf;border-radius:10px}.tr-ck{display:flex;gap:18px;font-weight:800}
.tr-df{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px 20px;background:#fff;border-top:1px solid #dfe3d6}.tr-hint{margin-inline-start:auto;font-size:12px;color:#7a8270}
@keyframes trIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes trCard{from{opacity:0;transform:translateY(22px) scale(.96)}to{opacity:1;transform:none}}
@keyframes trPop{from{opacity:0;transform:scale(.5) rotate(-12deg)}to{opacity:1;transform:none}}
@keyframes trBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes trLn{from{stroke-dashoffset:0}to{stroke-dashoffset:7}}
@keyframes trFill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes trPulse{50%{opacity:.55}}
@keyframes trOutR{0%{opacity:1}35%{transform:translateY(-10px) scale(1.03);box-shadow:0 0 0 4px #c4f019}100%{opacity:0;transform:translateY(-60px) scale(.9);filter:blur(3px)}}
@keyframes trOutP{0%{opacity:1}25%{transform:translateX(7px)}50%{transform:translateX(-7px) scale(.97)}100%{opacity:0;transform:translateY(50px) scale(.6) rotate(5deg);filter:blur(3px)}}
@keyframes trUp{from{opacity:0;transform:translate(-50%,40px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes trFade{from{opacity:0}to{opacity:1}}
@keyframes trPopM{from{opacity:0;transform:scale(.8) translateY(20px)}to{opacity:1;transform:none}}
@keyframes trShake{20%{transform:rotate(-10deg)}40%{transform:rotate(9deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(4deg)}}
@keyframes trDw{from{transform:translateX(-100%)}to{transform:none}}
@keyframes trSk{to{background-position:-300% 0}}
.toast{display:flex;gap:14px;align-items:center;animation:trUp2 .3s both}.toast button{border:0;background:#c4f019;color:#0b0d0a;font-weight:900;padding:4px 12px;border-radius:6px;cursor:pointer;font-family:inherit}
@keyframes trUp2{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@media(max-width:700px){.tr-hero{flex-wrap:wrap}.tr-2{grid-template-columns:1fr}.tr-grid{grid-template-columns:1fr}.tr-fab{width:92%;flex-wrap:wrap;justify-content:center}}
.toast{position:fixed;bottom:20px;inset-inline-start:20px;background:#0b0d0a;color:#c4f019;padding:12px 20px;font-weight:800;z-index:99999}

.lgw{min-height:100%;position:relative;display:flex;align-items:center;justify-content:flex-start;padding:28px 6vw;background:#050605 url(/login-hero.jpg) 12% center/cover no-repeat;overflow:hidden}
.lgw:before{content:"";position:absolute;inset:0;background:linear-gradient(270deg,rgba(5,6,5,.9) 0%,rgba(5,6,5,.72) 32%,rgba(5,6,5,.15) 62%,rgba(5,6,5,0) 80%)}
.lgbg i{position:absolute;inset-inline:-20%;height:2px;background:linear-gradient(90deg,transparent,#c4f019,transparent);opacity:.35;top:calc(8% + var(--i)*13%);animation:lgm 7s linear infinite;animation-delay:calc(var(--i)*-1s)}
@keyframes lgm{0%{transform:translateX(-60%)}100%{transform:translateX(60%)}}
.lgbrand img{height:56px;position:relative}.lgtxt{position:relative;max-width:420px}.lgtxt h1{font-size:44px;line-height:1.2;margin:0 0 14px;font-weight:900;color:#c4f019;animation:lgu .8s both}
.lgtxt p{color:#cdd2c4;font-size:17px;line-height:1.8;margin:0 0 18px;animation:lgu .8s .15s both}.lgtxt ul{list-style:none;padding:0;margin:0;display:grid;gap:10px;animation:lgu .8s .3s both}
.lgtxt li{padding-inline-start:26px;position:relative;font-weight:700}.lgtxt li:before{content:"";position:absolute;inset-inline-start:0;top:6px;width:12px;height:12px;background:#c4f019}
.lgfoot{position:relative;color:#7d8575;font-size:13px}@keyframes lgu{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.lgmain{position:relative;display:flex;align-items:center;justify-content:center;width:100%;max-width:440px}
.lgcard{width:100%;display:grid;gap:14px;animation:lgu .6s both;background:rgba(10,12,8,.58);-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);border:1px solid rgba(255,255,255,.14);padding:34px 30px;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.45);color:#fff}.lgcard.sh{animation:shk .4s}
@keyframes shk{20%{transform:translateX(-9px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}
.lgcard h2{margin:0;font-size:30px;font-weight:900;color:#fff}.lgs{margin:-8px 0 4px;color:#cdd2c4}
.seg{display:grid;grid-template-columns:1fr 1fr;background:rgba(255,255,255,.1);padding:4px;gap:4px;border-radius:8px}.seg button{border:0;background:none;padding:10px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#cdd2c4;transition:all .2s;border-radius:6px}.seg button.on{background:#c4f019;color:#0b0d0a}
.fld{display:grid;gap:6px;margin:0!important}.fld>span{font-weight:800;font-size:13.5px}.fld input{padding:13px 14px!important;border:2px solid rgba(255,255,255,.25)!important;background:rgba(255,255,255,.95)!important;border-radius:8px!important;transition:border-color .2s,box-shadow .2s}.fld input:focus{outline:0;border-color:#c4f019!important;box-shadow:0 0 0 3px rgba(196,240,25,.55)}
.pw{position:relative}.pw input{padding-inline-end:70px!important}.eye{position:absolute;inset-inline-end:8px;top:50%;transform:translateY(-50%);border:0;background:none;font-family:inherit;font-weight:800;font-size:12.5px;color:#4d6f00;cursor:pointer}
.cap{background:#fff3cd;padding:7px 10px;font-weight:700;font-size:13px}.lgbtn{border-radius:8px!important;padding:13px!important;font-size:16px!important;width:100%}.lgback{text-align:center;color:#cdd2c4;font-weight:700;font-size:14px}
.er{background:rgba(217,32,44,.25);color:#fff;padding:8px 12px;border-inline-start:4px solid #ff5a64;border-radius:4px}
.sdh small{display:block;color:#8b9283;margin-top:6px;font-size:12px}.sdg{padding:14px 18px 4px;font-size:11.5px;color:#6f7766;font-weight:800;letter-spacing:.5px}
.sd>.sdi{display:contents}.sdi>button{display:flex;align-items:center;gap:10px;background:none;border:0;border-inline-start:3px solid transparent;color:#cdd2c4;text-align:right;padding:10px 18px;font-family:inherit;font-size:14.5px;cursor:pointer;font-weight:700;width:100%}
.sdi>button:hover{background:#171a14}.sdi>button.on{background:#171a14;color:#c4f019;border-inline-start-color:#c4f019}
.hello{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:center;background:#0b0d0a;color:#fff;padding:20px 22px;margin-bottom:16px;border-inline-start:6px solid #c4f019}.hello h2{margin:0;font-size:24px;color:#c4f019}.hello p{margin:4px 0 0;color:#cdd2c4}.hello .b{background:none;color:#fff;border-color:#4a5340}.hello .b.pri{background:#c4f019;color:#0b0d0a;border-color:#c4f019}
.sc{position:relative}.sc i{position:absolute;inset-inline-end:14px;top:14px;color:#9aa38e}
.bars{display:flex;align-items:flex-end;gap:6px;height:170px}.bars>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}.bars span{width:100%;background:#0b0d0a;display:block;min-height:4px;transition:background .2s}.bars>div:hover span{background:#c4f019}.bars small{color:#7d8575;font-size:11px}
.hb{display:grid;grid-template-columns:90px 1fr 34px;gap:10px;align-items:center;margin:8px 0;font-size:14px}.hb div{background:#eef0ea;height:10px}.hb i{display:block;height:100%;background:#c4f019;border-inline-end:3px solid #0b0d0a}
.tabs{display:flex;gap:4px;margin-bottom:14px;flex-wrap:wrap}.tabs button{background:#fff;border:0;border-bottom:3px solid transparent;padding:11px 18px;font-family:inherit;font-weight:800;font-size:14.5px;cursor:pointer}.tabs button.on{border-bottom-color:#c4f019;background:#0b0d0a;color:#c4f019}
.rh{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start;margin-bottom:10px}.rh p{margin:0}
.tp{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.chip{background:#eef0ea;border:1.5px solid #cfd3c8;padding:5px 12px;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer}button.chip:hover{background:#c4f019;border-color:#0b0d0a}.chip.s{font-size:12px;padding:3px 9px;font-weight:700;cursor:default}
.pg{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-top:12px}.pgc{border:1.5px solid #dfe3d6;padding:10px}.pgh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.lnk{background:none;border:0;color:#4d6f00;font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer}
.pr{display:flex!important;gap:10px;align-items:flex-start;padding:8px;margin:2px 0!important;cursor:pointer;font-weight:400!important;border:1.5px solid transparent}.pr.on{background:#f4fbd5;border-color:#c4f019}.pr input{margin-top:4px}.pr b{display:block;font-size:14px}.pr small{color:#5f6b76;font-size:12px}
.rc{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}.rcard{background:#fff;padding:16px;border-top:4px solid #0b0d0a}.rch{display:flex;justify-content:space-between;align-items:center}.rch b{font-size:17px}.rch em{font-style:normal;background:#c4f019;font-size:12px;font-weight:800;padding:2px 8px}.chips{display:flex;gap:5px;flex-wrap:wrap;margin:10px 0}
.uf{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin:10px 0;align-items:center}.tw{overflow:auto}.ac{white-space:nowrap}.ac .b{padding:4px 10px;margin-inline-start:4px;font-size:13px}tr.off td{opacity:.55}.mt{color:#5f6b76}
.mx td,.mx th{text-align:center!important}.mx td:first-child,.mx th:first-child{text-align:right!important}.mx .y{color:#2f6b00;font-weight:900}.mx .n{color:#b3b8ab}
@media(max-width:900px){.lgw{justify-content:center;padding:20px;background-position:18% top}.lgw:before{background:linear-gradient(180deg,rgba(5,6,5,.2),rgba(5,6,5,.85) 60%)}.lgcard{padding:26px 20px}}
@media(max-width:900px){.sd{position:fixed;z-index:20;inset-block:0;inset-inline-start:0;transform:translateX(100%);transition:transform .25s}.sd.o{transform:none}.tb .bg{display:block}.ed,.two{grid-template-columns:1fr}.ct{padding:12px}}

.edst{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px}.edst span{background:#f2f4f6;border-radius:999px;padding:4px 12px;font-size:12px;color:#5b6570;font-weight:600}.edst span.ok{background:#eefad0;color:#4b6a00}
.eds .bx:first-child{position:sticky;top:76px;z-index:3}

.cg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-bottom:14px}
.cc{background:#fff;border:1px solid #e6e8e0;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:9px;border-top:4px solid var(--cc,#C4F019)}
.cc.au{border-top-color:#0b0d0a}
.cc-h{display:flex;align-items:center;justify-content:space-between;gap:10px}
.cc-n{font-size:26px;font-weight:800;line-height:1}.cc-n small{display:block;font-size:11px;font-weight:500;color:#6b7060;margin-top:3px}
.cc label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7060}
.cc label input{width:100%}
.cc input[type=color]{width:36px;height:36px;padding:2px;border-radius:10px;border:1px solid #e6e8e0;background:#fff}
.cc-f{display:flex;gap:6px;justify-content:flex-start;margin-top:2px}
.av{width:42px;height:42px;border-radius:50%;background:#C4F019;color:#0b0d0a;display:grid;place-items:center;font-weight:800;font-size:18px}

.dz{border:2px dashed #cfd5c2;border-radius:16px;background:#fff;padding:26px;text-align:center;cursor:pointer;display:flex;flex-direction:column;gap:6px;margin-bottom:14px;transition:.15s}
.dz b{font-size:16px}.dz small{color:#6b7060}.dz.on,.dz:hover{border-color:#C4F019;background:#f6fddb}
.dmg{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-top:12px}
.dmc{background:#fff;border:1px solid #e6e8e0;border-radius:14px;overflow:hidden}
.dmc img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#eef0e8}
.dmcb{display:flex;gap:6px;padding:8px;justify-content:space-between}.dmcb .b{padding:7px 10px;font-size:12px;white-space:nowrap;flex:1}
.pg-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-bottom:14px}
.pg-i{background:#fff;border:1px solid #e6e8e0;border-radius:14px;padding:12px;text-align:right;cursor:pointer;display:flex;flex-direction:column;gap:3px;font:inherit}
.pg-i small{color:#6b7060;font-size:11px}.pg-i.on{border-color:#0b0d0a;box-shadow:inset 0 -3px 0 #C4F019}.pg-i.add{align-items:center;justify-content:center;border-style:dashed;color:#6b7060}
.dmg{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.dmg .bx{margin:0;border:1px solid #e3e7da}.dmg .bx h4{font-size:15px;display:flex;flex-direction:column;gap:2px;padding-bottom:10px;border-bottom:1px solid #eef1e8;margin-bottom:12px}.dmg .bx h4 small{font-weight:400;font-size:12px;color:#6b7560}.dmx{grid-row:span 2}.dmr{display:flex;align-items:center;gap:8px;background:#f7f9f2;border:1px solid #e8ecdf;border-radius:10px;padding:6px 8px;margin-bottom:8px}.dmr input{margin:0;min-width:0;flex:1}.dmn{width:24px;height:24px;border-radius:50%;background:#0b0d0a;color:#c4f019;font-size:12px;font-weight:700;display:grid;place-items:center;flex:none}.dmg .ck{display:flex;align-items:center;gap:10px;background:#f7f9f2;border:1px solid #e8ecdf;border-radius:10px;padding:10px 12px;margin:8px 0}.dmsv{grid-column:1/-1;position:sticky;bottom:10px;display:flex;justify-content:flex-start}.dmsv .b{padding:11px 28px;box-shadow:0 6px 20px rgba(11,13,10,.18)}@media(max-width:900px){.dmg{grid-template-columns:1fr}.dmx{grid-row:auto}}
.seo-c{display:grid;gap:8px}.seo-c button{background:#fff;border:1px solid #e3e6dc;border-radius:12px;font-family:inherit;font-weight:800;padding:10px 16px;cursor:pointer;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-direction:row-reverse;min-width:130px;box-shadow:0 1px 2px #0001}.seo-c button.on{background:#f4f9e4;border-color:#C4F019}.seo-c button b{font-size:22px;display:inline-block;min-width:28px;text-align:center}.seo-c .dsg{color:#4f8200}.seo-c .dsm{color:#b97a00}.seo-c .dsr{color:#c4151f}
@media(max-width:800px){.seo-top{grid-template-columns:1fr!important;min-width:0}.seo-top>*{min-width:0;max-width:100%}.seo-top .ring{margin:0 auto}.seo-c{grid-template-columns:repeat(3,1fr)}.seo-c button{flex-direction:column;gap:2px;padding:10px 6px;min-width:0;text-align:center}.seo-h{flex-wrap:wrap}.seo-h em{white-space:normal}.seo-s{flex-direction:column}}
.pwov{position:fixed;inset:0;background:rgba(10,12,16,.55);z-index:90;display:flex;align-items:center;justify-content:center;padding:16px}
.pwbx{background:#fff;border-radius:12px;padding:20px;width:100%;max-width:400px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 40px rgba(0,0,0,.25)}
.pwbx h3{margin:0}.pwbx input{padding:10px 12px;border:1px solid #d9dde3;border-radius:8px;font:inherit}
.pwb{background:#C4F019;color:#0b0d10;border-radius:999px;padding:0 7px;margin-inline-start:6px;font-style:normal;font-size:11px;font-weight:800}
/* ===== v2 dashboard redesign (revert: git checkout pre-dash-redesign) ===== */
@media(max-width:700px){.zm{display:none}.tb{padding:10px 12px;gap:8px}.tb b{white-space:nowrap;font-size:16px;overflow:hidden;text-overflow:ellipsis}.tb .b.pri{padding:7px 12px;white-space:nowrap}.hero2{padding:18px}.hero2 .fl .b{padding:7px 12px;font-size:13px}.kc>b{font-size:24px}.dph{flex-wrap:wrap}.tp2{grid-template-columns:18px 48px 1fr auto;gap:8px}.sd{width:78vw;max-width:300px;box-shadow:-20px 0 60px rgba(0,0,0,.4)}}
.sdbk{position:fixed;inset:0;background:rgba(5,6,5,.5);z-index:19;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
.achips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}.achips button{border:0;background:#fff;padding:8px 16px;border-radius:99px;font-family:inherit;font-weight:800;cursor:pointer;box-shadow:inset 0 0 0 1.5px #dfe3d6;display:flex;gap:8px;align-items:center;transition:all .18s}.achips button em{font-style:normal;background:#eef1e6;border-radius:99px;padding:1px 9px;font-size:12px}.achips button:hover{transform:translateY(-1px)}.achips button.on{background:#0b0d0a;color:#c4f019;box-shadow:none}.achips button.on em{background:#c4f019;color:#0b0d0a}
.thc{width:76px;padding:6px 10px!important}.thc img,.thc span{display:block;width:64px;height:44px;object-fit:cover;border-radius:8px;background:#e9ecdf}
.tbl tbody tr{transition:background .15s}.tbl tbody tr:hover{background:#fafcf4}.tbl td{vertical-align:middle}
.ad{background:#f3f5ef}
.sd{width:244px;background:#0b0d0a;border-inline-end:1px solid #1c2018}.sdh{padding:20px 18px 12px;border-bottom:1px solid #1c2018}.sdh img{height:44px}
.sdg{padding:18px 20px 6px;font-size:11px;letter-spacing:.8px;color:#6f7766}
.sdi>button{margin:1px 10px;width:calc(100% - 20px);border-radius:10px;border-inline-start:0;padding:9px 12px;font-size:14px;font-weight:700;transition:background .18s,color .18s}
.sdi>button:hover{background:#171a14;color:#fff}.sdi>button.on{background:#c4f019;color:#0b0d0a}.sdi>button svg{opacity:.85}
.sdf{border-top:1px solid #1c2018}.sdf button{border-radius:9px}
.tb{background:rgba(255,255,255,.85);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid #e3e7da;padding:12px 24px}.tb b{font-size:19px;font-weight:900}
.zm{border:1px solid #d6dacb;border-radius:10px;overflow:hidden}
.b{border:1.5px solid #d6dacb;border-radius:10px;padding:8px 16px;font-weight:800;transition:all .18s}.b:hover{border-color:#0b0d0a;box-shadow:0 4px 12px rgba(11,13,10,.1)}.b.pri{background:#c4f019;border-color:#c4f019}.b.pri:hover{border-color:#0b0d0a}
.ct{padding:24px;max-width:1560px}
.bx,.sc,.rcard,.tbl{border-radius:14px}.bx{box-shadow:0 1px 0 #e3e7da,0 8px 24px rgba(11,13,10,.04)}
.tbl{overflow:hidden;box-shadow:0 1px 0 #e3e7da,0 8px 24px rgba(11,13,10,.04)}.tbl th{background:#f3f5ef;color:#3b4233;font-size:12.5px;font-weight:800;border-bottom:1px solid #e3e7da}
.ad input,.ad textarea,.ad select{border-radius:10px;border-color:#d6dacb}.ad input:focus,.ad textarea:focus,.ad select:focus{outline:0;border-color:#0b0d0a;box-shadow:0 0 0 3px rgba(196,240,25,.45)}
.dsh{display:grid;gap:18px}
.hero2{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center;background:#0b0d0a;color:#fff;padding:26px 28px;border-radius:18px;position:relative;overflow:hidden}
.hero2:after{content:"";position:absolute;inset-inline-end:-60px;top:-90px;width:280px;height:280px;border-radius:50%;border:38px solid rgba(196,240,25,.14);pointer-events:none}
.hero2 small{color:#aab2a0;font-weight:700}.hero2 h2{margin:4px 0 6px;font-size:30px;font-weight:900;color:#fff}.hero2 p{margin:0;color:#cdd2c4}.hero2 .fl{position:relative;z-index:1}
.hero2 .b{background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.18)}.hero2 .b:hover{border-color:#c4f019}.hero2 .b.pri{background:#c4f019;color:#0b0d0a;border-color:#c4f019}
.kp{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}.kc{padding:14px 14px}.kc>b{font-size:28px}.kt span{font-size:12.5px}.kb svg{max-width:100%}@media(max-width:1000px){.kp{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){.kp{grid-template-columns:repeat(2,1fr)}}
.kc{background:#fff;border-radius:16px;padding:16px 18px;box-shadow:0 1px 0 #e3e7da,0 8px 24px rgba(11,13,10,.04);transition:transform .2s,box-shadow .2s}.kc:hover{transform:translateY(-3px);box-shadow:0 12px 30px rgba(11,13,10,.1)}
.kt{display:flex;align-items:center;gap:10px;color:#5b6350;font-weight:700;font-size:13px}.kt i{width:32px;height:32px;border-radius:10px;background:#f0f6d8;color:#3a5200;display:grid;place-items:center}
.kc>b{display:block;font-size:32px;font-weight:900;margin:10px 0 2px;font-variant-numeric:tabular-nums}.kb{display:flex;align-items:center;justify-content:space-between;gap:8px}
.spk{display:block}.spk .sl{fill:none;stroke:#0b0d0a;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}.spk .sa{fill:rgba(196,240,25,.28)}
.kb em{font-style:normal;font-weight:800;font-size:12px;padding:2px 8px;border-radius:99px}.kb .up{background:#e6f7c0;color:#2f4a00}.kb .dn2{background:#fddada;color:#a3121c}
.dg3{display:grid;grid-template-columns:1.7fr 1fr 1fr;gap:18px}.dg2{display:grid;grid-template-columns:1fr 1fr;gap:18px}.dg3 .bx,.dg2 .bx{margin:0}
.pn{padding:20px}.dph{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:14px}.dph h3{margin:0;font-size:16px;font-weight:900}.dph small{color:#7a8270;font-size:12px}.dph a{cursor:pointer;color:#4d6f00;font-weight:800;font-size:13px}
.ar{width:100%;height:190px;display:block}.ar .gl{stroke:#eef0ea;stroke-width:1}.ar .dal{fill:none;stroke:#0b0d0a;stroke-width:2.2;stroke-linejoin:round;vector-effect:non-scaling-stroke}.ar .ad2{fill:#c4f019;stroke:#0b0d0a;stroke-width:1.6;vector-effect:non-scaling-stroke}
.ax{direction:ltr;display:flex;justify-content:space-between;padding:0 4px;color:#7d8575;font-size:11px;margin-top:2px}
.dn{display:flex;flex-direction:column;align-items:center;gap:12px}.dn .dnn{font-size:20px;font-weight:900;fill:#0b0d0a}.dn .dnl{font-size:7px;fill:#7a8270}.dn ul{list-style:none;margin:0;padding:0;width:100%;display:grid;gap:7px}.dn li{display:flex;align-items:center;gap:8px;font-size:13.5px}.dn li i{width:10px;height:10px;border-radius:3px}.dn li span{flex:1}
.dhl{display:grid;gap:4px}.dhl button{display:flex;align-items:center;gap:10px;border:0;background:#f7f9f2;border-radius:10px;padding:10px 12px;font-family:inherit;cursor:pointer;text-align:right;transition:background .15s}.dhl button:hover{background:#eef4d6}.dhl span{flex:1;font-size:13.5px;color:#3b4233;font-weight:700}.dhl b{font-size:13px}
.dot{width:10px;height:10px;border-radius:50%;background:#7fb800;box-shadow:0 0 0 4px rgba(127,184,0,.18)}.dot.m{background:#e0a100;box-shadow:0 0 0 4px rgba(224,161,0,.18)}.dot.r{background:#d9202c;box-shadow:0 0 0 4px rgba(217,32,44,.18)}
.tp2{display:grid;grid-template-columns:22px 56px 1fr auto;gap:12px;align-items:center;padding:9px 6px;border-radius:10px;cursor:pointer;transition:background .15s}.tp2:hover{background:#f7f9f2}.tp2 .rk{color:#7a8270;font-size:13px;text-align:center}.tp2 img,.tp2 .ni{width:56px;height:40px;object-fit:cover;border-radius:8px;background:#e9ecdf;display:block}.tp2 span{font-weight:700;font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.tp2 em{font-style:normal;font-weight:900;font-size:13px}
.mb{height:5px;border-radius:99px;background:#eef0ea;margin-top:5px;overflow:hidden}.mb i{display:block;height:100%;background:#c4f019;border-radius:99px}
.rw{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 6px;border-bottom:1px solid #eef0ea;cursor:pointer;transition:background .15s}.rw:hover{background:#f7f9f2}.rw:last-child{border:0}.rw span{font-weight:700;font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.rw small{color:#7a8270;font-size:12px}
.bk{background:#d9202c;color:#fff;text-decoration:none;font-size:11px;font-weight:800;padding:1px 7px;border-radius:5px;margin-inline-end:6px}
.st{border-radius:99px;padding:3px 12px}
@media(max-width:1100px){.dg3{grid-template-columns:1fr 1fr}.dg3>:first-child{grid-column:1/-1}}
@media(max-width:800px){.dg3,.dg2{grid-template-columns:1fr}.hero2{padding:20px}.hero2 h2{font-size:24px}.ct{padding:14px}}
`;


const GROUPS = [
  ['المقالات', [['articles.write', 'كتابة مقالات', 'يكتب ويعدّل مقالاته هو فقط'], ['articles.editAll', 'تعديل مقالات الآخرين', 'يفتح ويعدّل أي مقال'], ['articles.delete', 'حذف مقالات', 'حذف نهائي'], ['articles.publish', 'النشر والجدولة', 'تحويل المقال لمنشور أو مجدول'], ['articles.breaking', 'العاجل والمميز', 'تفعيل عاجل وتثبيت مقال']]],
  ['الوسائط', [['media', 'رفع الصور', 'استخدام مكتبة الصور'], ['media.delete', 'حذف الصور', 'حذف من المكتبة']]],
  ['المحتوى', [['taxonomy', 'الأقسام والكتّاب'], ['pages', 'الصفحات الثابتة']]],
  ['الموقع', [['settings', 'الإعدادات والشكل والقوائم'], ['inbox', 'المشتركون والرسائل'], ['backup', 'نسخ احتياطي واستيراد']]],
  ['الإدارة', [['analytics', 'الإحصائيات', 'الأرقام والأكثر قراءة'], ['audit', 'سجل النشاط', 'يشوف مين عمل إيه']]],
];
const PERMS = GROUPS.flatMap((g) => g[1]);
const ALLP = PERMS.map((x) => x[0]);
const TEMPLATES = {
  'مدير': { d: 'كل شيء تقريبًا ما عدا الأدوار والحسابات', p: ALLP },
  'رئيس تحرير': { d: 'يراجع وينشر ويتحكم في العاجل', p: ['articles.write', 'articles.editAll', 'articles.delete', 'articles.publish', 'articles.breaking', 'media', 'media.delete', 'taxonomy', 'pages', 'analytics', 'audit'] },
  'محرر': { d: 'يعدّل وينشر', p: ['articles.write', 'articles.editAll', 'articles.publish', 'media', 'analytics'] },
  'كاتب': { d: 'يكتب مسودات ولا ينشر', p: ['articles.write', 'media'] },
  'مصمم وسائط': { d: 'الصور فقط', p: ['media', 'media.delete'] },
  'مشرف تواصل': { d: 'المشتركون والرسائل', p: ['inbox'] },
};
const ago = (t) => { if (!t) return 'لم يدخل بعد'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'الآن' : m < 60 ? 'من ' + m.toLocaleString('ar-EG') + ' د' : m < 1440 ? 'من ' + Math.round(m / 60).toLocaleString('ar-EG') + ' س' : 'من ' + Math.round(m / 1440).toLocaleString('ar-EG') + ' يوم'; };

function PwModal({ say, close }) {
  const [f, setF] = useState({ current: '', password: '', again: '' }); const [pend, setPend] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { api('pw.status').then((j) => j.ok && setPend(j.pending)); }, []);
  async function go(e) { e.preventDefault(); if (f.password !== f.again) return say('الكلمتين مش متطابقتين'); setBusy(true); const j = await api('pw.request', { current: f.current, password: f.password }); setBusy(false); if (j.ok) { say('اتبعت الطلب، هيشتغل بعد موافقة المالك'); close(); } else say(j.error); }
  return (<div className="pwov" onClick={close}><form className="pwbx" onClick={(x) => x.stopPropagation()} onSubmit={go}>
    <h3>طلب تغيير كلمة السر</h3><p className="mt">الطلب بيوصل للمالك، والكلمة الجديدة مش هتشتغل غير بعد موافقته. كلمتك الحالية تفضل شغالة لحد وقتها.</p>
    {pend && <p className="warn">عندك طلب معلّق. إرسال طلب جديد بيستبدله.</p>}
    <input type="password" autoComplete="current-password" placeholder="كلمة السر الحالية" value={f.current} onChange={(x) => setF({ ...f, current: x.target.value })} />
    <input type="password" autoComplete="new-password" placeholder="الكلمة الجديدة (8 على الأقل)" value={f.password} onChange={(x) => setF({ ...f, password: x.target.value })} />
    <input type="password" autoComplete="new-password" placeholder="أعد كتابة الكلمة الجديدة" value={f.again} onChange={(x) => setF({ ...f, again: x.target.value })} />
    <div className="fl"><button type="button" className="b" onClick={close}>إلغاء</button><button className="b pri" disabled={busy}>إرسال الطلب</button></div></form></div>);
}

function Users({ say }) {
  const [sub, setSub] = useState('roles');
  const [list, setList] = useState([]); const [roles, setRoles] = useState([]);
  const [f, setF] = useState({ user: '', name: '', password: '', role: '' }); const [fo, setFo] = useState(false);
  const [r, setR] = useState(null); const [reqs, setReqs] = useState([]);
  const ld = useCallback(async () => { const j = await api('users.list'); if (j.ok) { setList(j.users); setRoles(j.roles); } const q = await api('pw.list'); if (q.ok) setReqs(q.reqs); }, []);
  useEffect(() => { ld(); }, [ld]);
  async function addU(e) { e.preventDefault(); const j = await api('users.save', f); if (j.ok) { say('تم حفظ الحساب'); setF({ user: '', name: '', password: '', role: f.role }); setFo(false); ld(); } else say(j.error); }
  async function saveR(e) { e.preventDefault(); const j = await api('roles.save', r); if (j.ok) { say('تم حفظ الدور'); setR(null); ld(); } else say(j.error); }
  const tog = (k) => setR({ ...r, perms: r.perms.includes(k) ? r.perms.filter((x) => x !== k) : [...r.perms, k] });
  const grp = (g, on) => { const ks = g[1].map((x) => x[0]); setR({ ...r, perms: on ? [...new Set([...r.perms, ...ks])] : r.perms.filter((x) => !ks.includes(x)) }); };
  const cnt = (id) => list.filter((u) => u.role === id).length;
  return (<div>
    <div className="tabs"><button className={sub === 'roles' ? 'on' : ''} onClick={() => setSub('roles')}>الأدوار والصلاحيات ({roles.length})</button><button className={sub === 'users' ? 'on' : ''} onClick={() => setSub('users')}>الحسابات ({list.length})</button><button className={sub === 'matrix' ? 'on' : ''} onClick={() => setSub('matrix')}>مصفوفة الصلاحيات</button><button className={sub === 'pw' ? 'on' : ''} onClick={() => setSub('pw')}>طلبات كلمة السر{reqs.length > 0 && <em className="pwb">{reqs.length.toLocaleString('ar-EG')}</em>}</button></div>
    {sub === 'pw' && (<div className="bx"><div className="rh"><div><h3>طلبات تغيير كلمة السر</h3><p className="mt">الكلمة الجديدة بتتحفظ مشفّرة فقط ومش بتظهر لأي حد. الموافقة بتفعّلها، والرفض بيحذف الطلب وكلمة السر القديمة تفضل شغالة.</p></div></div>
      <div className="tw"><table className="tbl"><thead><tr><th>الحساب</th><th>وقت الطلب</th><th></th></tr></thead><tbody>
        {reqs.map((q) => (<tr key={q.user}><td><b>{q.name}</b><br /><small className="mt">{q.user}</small></td><td>{ago(q.at)}</td><td className="ac"><button className="b pri" onClick={async () => { const j = await api('pw.approve', { user: q.user }); say(j.ok ? 'تمت الموافقة، كلمة السر الجديدة اشتغلت' : j.error); ld(); }}>موافقة</button><button className="b dg" onClick={async () => { if (!confirm('رفض طلب ' + q.user + '؟')) return; const j = await api('pw.reject', { user: q.user }); say(j.ok ? 'تم رفض الطلب' : j.error); ld(); }}>رفض</button></td></tr>))}
        {!reqs.length && <tr><td colSpan="3" className="mt">لا توجد طلبات معلّقة.</td></tr>}</tbody></table></div></div>)}
    {sub === 'roles' && (<>
      {!r && <div className="bx"><div className="rh"><div><h3>الأدوار</h3><p className="mt">المالك عنده كل الصلاحيات دايمًا. الدور بيحدد اللي يقدر يعمله كل حساب.</p></div><button className="b pri" onClick={() => setR({ id: '', name: '', desc: '', perms: [] })}>+ دور جديد</button></div>
        <div className="tp"><span>ابدأ من قالب:</span>{Object.entries(TEMPLATES).map(([n, t]) => <button key={n} type="button" className="chip" title={t.d} onClick={() => setR({ id: '', name: n, desc: t.d, perms: t.p })}>{n}</button>)}</div></div>}
      {r && (<form onSubmit={saveR} className="bx re"><div className="rh"><h3>{r.id ? 'تعديل الدور' : 'دور جديد'}</h3><div className="fl"><button type="button" className="b" onClick={() => setR(null)}>إلغاء</button><button className="b pri">حفظ الدور</button></div></div>
        <div className="two"><label>اسم الدور<input value={r.name} onChange={(x) => setR({ ...r, name: x.target.value })} placeholder="مثال: محرر رياضة" /></label><label>وصف قصير<input value={r.desc || ''} onChange={(x) => setR({ ...r, desc: x.target.value })} placeholder="اختياري" /></label></div>
        <div className="pg">{GROUPS.map((g) => { const all = g[1].every((x) => r.perms.includes(x[0])); return (<div className="pgc" key={g[0]}><div className="pgh"><b>{g[0]}</b><button type="button" className="lnk" onClick={() => grp(g, !all)}>{all ? 'إلغاء الكل' : 'تحديد الكل'}</button></div>
          {g[1].map(([k, l, h]) => <label key={k} className={'pr' + (r.perms.includes(k) ? ' on' : '')}><input type="checkbox" checked={r.perms.includes(k)} onChange={() => tog(k)} /><span><b>{l}</b>{h && <small>{h}</small>}</span></label>)}</div>); })}</div>
        <p className="mt">المحدد الآن: {r.perms.length.toLocaleString('ar-EG')} من {ALLP.length.toLocaleString('ar-EG')} صلاحية.</p></form>)}
      <div className="rc">{roles.map((x) => (<div className="rcard" key={x.id}><div className="rch"><b>{x.name}</b><em>{cnt(x.id).toLocaleString('ar-EG')} حساب</em></div>{x.desc && <p className="mt">{x.desc}</p>}
        <div className="chips">{(x.perms || []).length ? (x.perms || []).map((k) => <span className="chip s" key={k}>{PERMS.find((p) => p[0] === k)?.[1] || k}</span>) : <span className="mt">بدون صلاحيات</span>}</div>
        <div className="fl"><button className="b" onClick={() => { setR({ id: x.id, name: x.name, desc: x.desc || '', perms: x.perms || [] }); window.scrollTo?.(0, 0); }}>تعديل</button><button className="b" onClick={() => setR({ id: '', name: x.name + ' (نسخة)', desc: x.desc || '', perms: x.perms || [] })}>نسخ</button>
          <button className="b dg" onClick={async () => { if (!confirm('حذف الدور؟')) return; const j = await api('roles.delete', { id: x.id }); if (!j.ok) say(j.error); ld(); }}>حذف</button></div></div>))}
        {!roles.length && <p className="mt">لا توجد أدوار بعد. ابدأ من قالب فوق.</p>}</div>
    </>)}
    {sub === 'users' && (<div className="bx"><div className="rh"><div><h3>الحسابات</h3><p className="mt">للتغيير كلمة المرور احفظ نفس اسم المستخدم بكلمة جديدة. الإيقاف بيمنع الدخول فورًا بدون حذف.</p></div><button className="b pri" onClick={() => setFo(!fo)}>{fo ? 'إغلاق' : '+ حساب جديد'}</button></div>
      {fo && <form onSubmit={addU} className="uf"><input placeholder="اسم المستخدم (انجليزي)" value={f.user} onChange={(x) => setF({ ...f, user: x.target.value })} /><input placeholder="الاسم الظاهر" value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} />
        <input type="password" autoComplete="new-password" placeholder="كلمة المرور (8 على الأقل)" value={f.password} onChange={(x) => setF({ ...f, password: x.target.value })} />
        <select value={f.role} onChange={(x) => setF({ ...f, role: x.target.value })}><option value="">اختار الدور</option>{roles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><button className="b pri">حفظ الحساب</button></form>}
      <div className="tw"><table className="tbl"><thead><tr><th>الحساب</th><th>الدور</th><th>مقالاته</th><th>آخر دخول</th><th>الحالة</th><th></th></tr></thead><tbody>
        {list.map((u) => (<tr key={u.user} className={u.disabled ? 'off' : ''}><td><b>{u.name}</b><br /><small className="mt">{u.user}</small></td><td>{roles.find((x) => x.id === u.role)?.name || 'بدون دور'}</td><td>{u.count.toLocaleString('ar-EG')}</td><td>{ago(u.last)}</td>
          <td><em className={'tg ' + (u.disabled ? 'r' : 'g')}>{u.disabled ? 'موقوف' : 'نشط'}</em></td>
          <td className="ac"><button className="b" onClick={() => { setF({ user: u.user, name: u.name, password: '', role: u.role }); setFo(true); }}>تعديل</button><button className="b" onClick={async () => { await api('users.toggle', { user: u.user }); ld(); }}>{u.disabled ? 'تفعيل' : 'إيقاف'}</button>
            <button className="b dg" onClick={async () => { if (confirm('حذف ' + u.user + '؟')) { await api('users.delete', { user: u.user }); ld(); } }}>حذف</button></td></tr>))}
        {!list.length && <tr><td colSpan="6" className="mt">لا توجد حسابات بعد.</td></tr>}</tbody></table></div></div>)}
    {sub === 'matrix' && (<div className="bx"><h3>مصفوفة الصلاحيات</h3><p className="mt">مقارنة سريعة بين الأدوار. التعديل من تبويب الأدوار.</p>
      <div className="tw"><table className="tbl mx"><thead><tr><th>الصلاحية</th><th>المالك</th>{roles.map((x) => <th key={x.id}>{x.name}</th>)}</tr></thead><tbody>
        {PERMS.map(([k, l]) => (<tr key={k}><td>{l}</td><td className="y">✓</td>{roles.map((x) => <td key={x.id} className={(x.perms || []).includes(k) ? 'y' : 'n'}>{(x.perms || []).includes(k) ? '✓' : '–'}</td>)}</tr>))}</tbody></table></div></div>)}
  </div>);
}

/* ---------- سلة المهملات ---------- */
const TKIND = { article: 'مقال', media: 'صورة', msg: 'رسالة', sub: 'مشترك' };
const TDAY = 864e5, TTTL = 30 * TDAY;
const agoT = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); if (m < 1) return 'الآن'; if (m < 60) return `من ${m.toLocaleString('ar-EG')} دقيقة`; const h = Math.round(m / 60); if (h < 24) return `من ${h.toLocaleString('ar-EG')} ساعة`; return `من ${Math.round(h / 24).toLocaleString('ar-EG')} يوم
`; };
function CountUp({ n }) {
  const [v, setV] = useState(0);
  useEffect(() => { let f = 0, raf; const from = v, to = n; const t0 = performance.now(); const step = (t) => { f = Math.min(1, (t - t0) / 600); setV(Math.round(from + (to - from) * (1 - Math.pow(1 - f, 3)))); if (f < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf); }, [n]);
  return <>{v.toLocaleString('ar-EG')}</>;
}
function BinSvg({ full, size = 44 }) {
  return (<svg className={'tr-bin' + (full ? ' full' : '')} viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="lid"><path d="M8 13h32" /><path d="M18 13V9h12v4" /></g>
    <path d="M11 17l2.2 24a3 3 0 003 2.700h15.600a3 3 0 003-2.700L37 17" />
    <path className="ln1" d="M20 22v14" /><path className="ln2" d="M28 22v14" />
  </svg>);
}
function TModal({ children, onClose }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return <div className="tr-mb" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="tr-md" role="dialog">{children}</div></div>;
}
function TrashEdit({ d, item, onClose, onSave }) {
  const a = item.data; const isA = item.kind === 'article';
  const [f, setF] = useState(() => item.kind === 'article' ? { title: a.title || '', slug: a.slug || '', excerpt: a.excerpt || '', body: a.body || '', category: a.category || 'news', author: a.author || 'lammah', tags: (a.tags || []).join('، '), image: a.image || '', seoTitle: a.seoTitle || '', seoDesc: a.seoDesc || '', imgCaption: a.imgCaption || '', srcName: a.srcName || '', srcUrl: a.srcUrl || '', imgNote: a.imgNote || '', imgTitle: a.imgTitle || '', imgUrl: a.imgUrl || '', imgAuthor: a.imgAuthor || '', imgLic: a.imgLic || '', featured: !!a.featured, breaking: !!a.breaking }
    : item.kind === 'media' ? { name: a.name || '' } : item.kind === 'sub' ? { email: a.email || '' } : { name: a.name || '', email: a.email || '', subject: a.subject || '', message: a.message || '' });
  const [pv, setPv] = useState(false); const [busy, setBusy] = useState(false); const [dirty, setDirty] = useState(false);
  const S = (k, v) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); };
  const T = (k, l, ph, ltr) => <label className="tr-f"><span>{l}</span><input value={f[k]} dir={ltr ? 'ltr' : undefined} placeholder={ph} onChange={(e) => S(k, e.target.value)} /></label>;
  const patch = () => isA ? { ...f, tags: f.tags.split(/[,،]/).map((x) => x.trim()).filter(Boolean) } : f;
  async function go(mode) { setBusy(true); await onSave(item, patch(), mode); setBusy(false); }
  return (<div className="tr-dw-w" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <aside className="tr-dw">
      <div className="tr-dh"><div><small>تعديل داخل السلة · {TKIND[item.kind]}</small><b>{item.title || '(بدون عنوان)'}</b></div><button className="tr-x" onClick={onClose} aria-label="إغلاق">✕</button></div>
      <div className="tr-db">
        {isA ? (<>
          {T('title', 'العنوان')}
          <div className="tr-2">{T('slug', 'الرابط (slug)', '', true)}
            <label className="tr-f"><span>القسم</span><select value={f.category} onChange={(e) => S('category', e.target.value)}>{d.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
          <label className="tr-f"><span>الملخص</span><textarea rows="2" value={f.excerpt} onChange={(e) => S('excerpt', e.target.value)} /></label>
          <div className="tr-tabs"><button className={!pv ? 'on' : ''} onClick={() => setPv(false)}>كتابة</button><button className={pv ? 'on' : ''} onClick={() => setPv(true)}>معاينة</button></div>
          {pv ? <div className="tr-pv body" dangerouslySetInnerHTML={{ __html: md(f.body) }} /> : <textarea className="tr-body" rows="14" value={f.body} onChange={(e) => S('body', e.target.value)} />}
          <div className="tr-2"><label className="tr-f"><span>الكاتب</span><select value={f.author} onChange={(e) => S('author', e.target.value)}>{d.authors.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            {T('tags', 'الوسوم (بفاصلة)')}</div>
          <div className="tr-sec">الصورة</div>
          {T('image', 'رابط الغلاف', '', true)}{T('imgCaption', 'تعليق الصورة')}
          <div className="tr-2">{T('imgAuthor', 'المصوّر')}{T('imgLic', 'الترخيص')}</div>
          <div className="tr-2">{T('imgTitle', 'عنوان الملف')}{T('imgUrl', 'رابط الملف', '', true)}</div>
          {T('imgNote', 'ملاحظة الصورة')}
          <div className="tr-sec">المصدر والـ SEO</div>
          <div className="tr-2">{T('srcName', 'اسم المصدر')}{T('srcUrl', 'رابط المصدر', '', true)}</div>
          {T('seoTitle', 'عنوان SEO')}{T('seoDesc', 'وصف SEO')}
          <div className="tr-ck"><label><input type="checkbox" checked={f.breaking} onChange={(e) => S('breaking', e.target.checked)} /> عاجل</label><label><input type="checkbox" checked={f.featured} onChange={(e) => S('featured', e.target.checked)} /> مثبّت</label></div>
        </>) : item.kind === 'media' ? (<>{<img className="tr-big" src={a.url} alt="" />}{T('name', 'اسم الصورة')}</>)
          : item.kind === 'sub' ? T('email', 'البريد', '', true)
          : (<>{T('name', 'الاسم')}{T('email', 'البريد', '', true)}{T('subject', 'الموضوع')}<label className="tr-f"><span>الرسالة</span><textarea rows="8" value={f.message} onChange={(e) => S('message', e.target.value)} /></label></>)}
      </div>
      <div className="tr-df">
        <button className="b pri" disabled={busy || !dirty} onClick={() => go('save')}>{busy ? '...' : 'حفظ في السلة'}</button>
        <button className="b" disabled={busy} onClick={() => go('restore')}>حفظ واستعادة</button>
        {isA && <button className="b" disabled={busy} onClick={() => go('draft')}>حفظ واستعادة كمسودة</button>}
        <span className="tr-hint">{dirty ? 'فيه تعديلات لسه ما اتحفظتش' : 'كل شيء محفوظ'}</span>
      </div>
    </aside></div>);
}
function Trash({ d, load, say }) {
  const [items, setItems] = useState(null); const [canPurge, setCanPurge] = useState(false);
  const [kind, setKind] = useState('all'); const [q, setQ] = useState(''); const [sort, setSort] = useState('new');
  const [sel, setSel] = useState([]); const [leaving, setLeaving] = useState({}); const [edit, setEdit] = useState(null); const [ask, setAsk] = useState(null); const [lidTick, setLidTick] = useState(0);
  const ld = useCallback(async () => { const j = await api('trash.list'); if (j.ok) { setItems(j.items); setCanPurge(j.canPurge); } else setItems([]); }, []);
  useEffect(() => { ld(); }, [ld]);
  if (!items) return <div className="tr-skel">{[0, 1, 2, 3].map((i) => <i key={i} style={{ animationDelay: i * 120 + 'ms' }} />)}</div>;
  const cnt = (k) => items.filter((x) => k === 'all' || x.kind === k).length;
  let list = items.filter((x) => (kind === 'all' || x.kind === kind) && (!q || (x.title || '').includes(q) || JSON.stringify(x.data).includes(q)));
  if (sort === 'old') list = [...list].sort((a, b) => a.deletedAt - b.deletedAt); else if (sort === 'soon') list = [...list].sort((a, b) => a.deletedAt - b.deletedAt);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tg = (id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  async function act(ids, type, opt = {}) {
    setLeaving((l) => { const n = { ...l }; ids.forEach((i) => { n[i] = type; }); return n; }); await sleep(420);
    let j;
    if (type === 'restore') j = await api('trash.restore', { ids, asDraft: !!opt.draft }); else j = await api('trash.purge', { ids });
    setLeaving((l) => { const n = { ...l }; ids.forEach((i) => delete n[i]); return n; });
    if (!j.ok) { say(j.error || 'حصلت مشكلة'); return ld(); }
    setSel((s) => s.filter((x) => !ids.includes(x))); setLidTick((x) => x + 1); await ld(); load();
    say(type === 'restore' ? (ids.length > 1 ? `اتسترجعوا ${ids.length.toLocaleString('ar-EG')} عناصر` : 'تمت الاستعادة ✓') : 'اتمسح نهائيًا');
  }
  async function empty() { setAsk(null); const ids = items.map((x) => x.id); setLeaving(Object.fromEntries(ids.map((i) => [i, 'purge']))); await sleep(520); const j = await api('trash.empty'); setLeaving({}); if (!j.ok) say(j.error); await ld(); load(); say('اتفضّت السلة'); }
  async function saveEdit(item, patch, mode) {
    const j = await api('trash.update', { id: item.id, patch }); if (!j.ok) { say(j.error || 'تعذر الحفظ'); return; }
    if (mode === 'save') { setItems((x) => x.map((i) => i.id === item.id ? j.item : i)); setEdit(j.item); say('اتحفظت التعديلات'); return; }
    setEdit(null); await act([item.id], 'restore', { draft: mode === 'draft' });
  }
  const chips = [['all', 'الكل'], ['article', 'مقالات'], ['media', 'صور'], ['msg', 'رسائل'], ['sub', 'مشتركون']].filter(([k]) => k === 'all' || cnt(k));
  const cat = (id) => (d.cats.find((c) => c.id === id) || {}).name || id;
  return (<div className="tr">
    <div className="tr-hero">
      <div className={'tr-ico' + (items.length ? ' has' : '')} key={lidTick}><BinSvg full={items.length > 0} size={54} /></div>
      <div className="tr-ht"><h3>سلة المهملات</h3>
        <p>أي حاجة بتتحذف بتفضل هنا <b>30 يوم</b> وبعدها تتمسح تلقائيًا. تقدر ترجّعها أو تعدّل فيها وهي في السلة.</p></div>
      <div className="tr-num"><b><CountUp n={items.length} /></b><span>عنصر في السلة</span></div>
      {canPurge && items.length > 0 && <button className="b dg tr-emp" onClick={() => setAsk({ t: 'empty' })}>إفراغ السلة</button>}
    </div>
    {items.length > 0 && <div className="tr-bar">
      <div className="tr-chips">{chips.map(([k, l]) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{l}<em>{cnt(k).toLocaleString('ar-EG')}</em></button>)}</div>
      <div className="tr-tools"><input placeholder="بحث داخل السلة" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">الأحدث حذفًا</option><option value="old">الأقدم حذفًا</option></select>
        <button className="b" onClick={() => setSel(sel.length === list.length ? [] : list.map((x) => x.id))}>{sel.length === list.length && list.length ? 'إلغاء التحديد' : 'تحديد الكل'}</button></div>
    </div>}
    {!items.length ? (<div className="tr-empty"><div className="tr-ebin"><BinSvg size={96} /></div><h4>السلة فاضية</h4><p>أي مقال أو صورة أو رسالة تتحذف هتلاقيها هنا، وتقدر ترجعها خلال 30 يوم.</p></div>)
      : (<div className="tr-grid">{list.map((x, i) => {
        const left = TTTL - (Date.now() - x.deletedAt); const pct = Math.max(2, Math.min(100, left / TTTL * 100)); const days = Math.max(0, Math.ceil(left / TDAY));
        const dt = x.data || {}; const img = x.kind === 'article' ? dt.image : x.kind === 'media' ? dt.url : '';
        return (<div key={x.id} className={`tr-c k-${x.kind}${sel.includes(x.id) ? ' sl' : ''}${leaving[x.id] ? ' out-' + leaving[x.id] : ''}`} style={{ animationDelay: Math.min(i, 12) * 45 + 'ms' }}>
          <label className="tr-chk"><input type="checkbox" checked={sel.includes(x.id)} onChange={() => tg(x.id)} /><i /></label>
          <div className="tr-th">{img ? <img src={img} alt="" loading="lazy" /> : <span className="tr-ph">{x.kind === 'sub' ? '@' : x.kind === 'msg' ? '✉' : '📰'}</span>}<em className="tr-kd">{TKIND[x.kind]}</em>
            {x.kind === 'article' && dt.status && <em className="tr-st">{STATUS[dt.status] || dt.status}</em>}</div>
          <div className="tr-bd"><b className="tr-tt">{x.title || '(بدون عنوان)'}</b>
            <p className="tr-ex">{x.kind === 'article' ? (dt.excerpt || '') : x.kind === 'msg' ? `${dt.name || ''} · ${dt.email || ''}` : x.kind === 'media' ? `${Math.round((dt.size || 0) / 1024)} KB` : fdate(dt.at)}</p>
            <div className="tr-mt"><span>حُذف {agoT(x.deletedAt)}{x.deletedBy ? ' · ' + x.deletedBy : ''}</span>{x.kind === 'article' && <span>{cat(dt.category)}</span>}{x.editedAt && <span className="ed">اتعدّل في السلة</span>}</div>
            <div className={'tr-life' + (days <= 2 ? ' crit' : days <= 7 ? ' warn' : '')}><i style={{ width: pct + '%' }} /><small>يتمسح بعد {days.toLocaleString('ar-EG')} يوم</small></div></div>
          <div className="tr-ac"><button className="b pri" onClick={() => act([x.id], 'restore')}>استعادة</button>
            {x.kind === 'article' && <button className="b" onClick={() => act([x.id], 'restore', { draft: true })}>كمسودة</button>}
            <button className="b" onClick={() => setEdit(x)}>تعديل</button>
            {canPurge && <button className="b dg" onClick={() => setAsk({ t: 'purge', ids: [x.id], n: x.title })}>حذف نهائي</button>}</div>
        </div>);
      })}{!list.length && <p className="mt">مفيش نتائج للبحث.</p>}</div>)}
    {sel.length > 0 && <div className="tr-fab"><b>{sel.length.toLocaleString('ar-EG')} محدد</b>
      <button className="b pri" onClick={() => act(sel, 'restore')}>استعادة المحدد</button>
      {canPurge && <button className="b dg" onClick={() => setAsk({ t: 'purge', ids: sel })}>حذف نهائي</button>}
      <button className="b" onClick={() => setSel([])}>إلغاء</button></div>}
    {edit && <TrashEdit d={d} item={edit} onClose={() => setEdit(null)} onSave={saveEdit} />}
    {ask && <TModal onClose={() => setAsk(null)}>
      <div className="tr-mi"><BinSvg size={52} full /></div>
      <h4>{ask.t === 'empty' ? 'إفراغ السلة بالكامل؟' : 'حذف نهائي؟'}</h4>
      <p>{ask.t === 'empty' ? `هيتمسح ${items.length.toLocaleString('ar-EG')} عنصر نهائيًا ومش هتقدر ترجعهم.` : `هيتمسح ${(ask.ids || []).length.toLocaleString('ar-EG')} عنصر نهائيًا ومش هتقدر ترجعه.`}</p>
      <div className="tr-mb2"><button className="b" onClick={() => setAsk(null)}>إلغاء</button>
        <button className="b dg tr-solid" onClick={() => ask.t === 'empty' ? empty() : (setAsk(null), act(ask.ids, 'purge'))}>{ask.t === 'empty' ? 'أيوه، افضّي السلة' : 'أيوه، احذف نهائيًا'}</button></div>
    </TModal>}
  </div>);
}

function Audit() {
  const [log, setLog] = useState(null); const [q, setQ] = useState('');
  const LBL = { 'login.ok': 'دخول', 'login.fail': 'محاولة دخول فاشلة', 'login.blocked': 'دخول مرفوض (موقوف)', 'article.save': 'حفظ مقال', 'article.delete': 'نقل مقال للسلة', 'trash.restore': 'استعادة من السلة', 'trash.purge': 'حذف نهائي من السلة', 'trash.empty': 'إفراغ السلة', 'trash.update': 'تعديل داخل السلة', 'article.bulk': 'تعديل جماعي', 'settings.save': 'تعديل الإعدادات', 'cats.save': 'تعديل الأقسام', 'authors.save': 'تعديل الكتّاب', 'pages.save': 'تعديل الصفحات', 'media.upload': 'رفع صورة', 'media.delete': 'نقل صورة للسلة', 'users.save': 'حفظ حساب', 'users.delete': 'حذف حساب', 'user.disable': 'إيقاف حساب', 'pw.request': 'طلب تغيير كلمة سر', 'pw.approve': 'موافقة على كلمة سر', 'pw.reject': 'رفض طلب كلمة سر', 'user.enable': 'تفعيل حساب', 'role.save': 'حفظ دور', 'roles.delete': 'حذف دور', import: 'استيراد', export: 'تصدير', 'reset.samples': 'حذف التجريبي' };
  useEffect(() => { api('audit.list').then((j) => setLog(j.ok ? j.log : [])); }, []);
  if (!log) return <p>جاري التحميل...</p>;
  const l = log.filter((x) => !q || (LBL[x.act] || x.act).includes(q) || String(x.who).includes(q) || String(x.info).includes(q));
  return (<div className="bx"><div className="rh"><div><h3>سجل النشاط</h3><p className="mt">آخر 200 حدث: الدخول والنشر والتعديل والحذف.</p></div></div>
    <div className="fl"><input placeholder="بحث بالحساب أو الإجراء" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="tw"><table className="tbl"><thead><tr><th>الوقت</th><th>الحساب</th><th>الإجراء</th><th>التفاصيل</th></tr></thead><tbody>
      {l.map((x) => <tr key={x.id}><td>{fdate(x.at)}</td><td><b>{x.who === 'owner' ? 'مهند' : x.who}</b>{x.role === 'owner' && <em className="tg g">المالك</em>}</td><td>{LBL[x.act] || x.act}</td><td>{x.info}</td></tr>)}
      {!l.length && <tr><td colSpan="4" className="mt">لا توجد أحداث بعد.</td></tr>}</tbody></table></div></div>);
}
