'use client';
import { formatChecked } from '@/lib/format';
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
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
const STATUS = { published: 'منشور', draft: 'مسودة', scheduled: 'مجدول' };


const IP = { dash: 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10', articles: 'M5 3h10l4 4v14H5zM8 11h8M8 15h8M8 7h4', cats: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', authors: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0', media: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M9 9.5h.01', pages: 'M6 3h9l3 3v15H6zM9 10h6M9 14h6', menu: 'M4 6h16M4 12h16M4 18h16', look: 'M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.6-2.5H18a3 3 0 003-3c0-5-4-10.5-9-10.5z', site: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1a7 7 0 00-2-1l-.5-2h-5L9 7a7 7 0 00-2 1l-2-1-2 4 2 1a7 7 0 000 2l-2 1 2 4 2-1a7 7 0 002 1l.5 2h5l.5-2a7 7 0 002-1l2 1 2-4-2-1a7 7 0 000-2z', subs: 'M3 6h18v12H3zM3 7l9 7 9-7', msgs: 'M4 4h16v12H8l-4 4z', backup: 'M12 3v12M7 10l5 5 5-5M4 20h16', audit: 'M12 8v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z', users: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4' };
const Ico = ({ k }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IP[k] || IP.dash} /></svg>;

export default function Admin({ authed }) {
  return (<div className="ad"><style>{CSS}</style>{authed ? <Panel /> : <Login />}</div>);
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
  const [d, setD] = useState(null); const [tab, setTab] = useState('dash'); const [edit, setEdit] = useState(null); const [toast, setToast] = useState(''); const [nav, setNav] = useState(false);
  const load = useCallback(async () => { const j = await api('bootstrap'); if (j.ok) setD(j); }, []);
  useEffect(() => { load(); }, [load]);
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  if (!d) return <div style={{ padding: 40 }}>جاري التحميل...</div>;
  const unread = d.msgs.filter((m) => !m.read).length;
  const T0 = [['dash', 'الرئيسية'], ['articles', 'المقالات'], ['cats', 'الأقسام'], ['authors', 'الكتّاب'], ['media', 'مكتبة الصور'], ['pages', 'الصفحات'], ['menu', 'القائمة والرئيسية'], ['look', 'الشكل والألوان'], ['site', 'إعدادات الموقع'], ['subs', `المشتركون (${d.subs.length})`], ['msgs', `الرسائل${unread ? ` (${unread})` : ''}`], ['backup', 'نسخ احتياطي'], ['audit', 'سجل النشاط']];
  const owner = d.role === 'owner';
  const P = (x) => owner || (d.perms || []).includes(x);
  const vis = { dash: 1, articles: P('articles.write') || P('articles.editAll'), cats: P('taxonomy'), authors: P('taxonomy'), media: P('media'), pages: P('pages'), menu: P('settings'), look: P('settings'), site: P('settings'), subs: P('inbox'), msgs: P('inbox'), backup: P('backup'), audit: P('audit') };
  const T = owner ? [...T0, ['users', 'الأدوار والحسابات']] : T0.filter((x) => vis[x[0]]);
  const GRP = { dash: 'عام', articles: 'المحتوى', cats: 'المحتوى', authors: 'المحتوى', media: 'المحتوى', pages: 'المحتوى', menu: 'الموقع', look: 'الموقع', site: 'الموقع', subs: 'التواصل', msgs: 'التواصل', backup: 'الإدارة', audit: 'الإدارة', users: 'الإدارة' };
  const ctx = { d, load, say, setEdit, setTab };
  return (<div className="shell">
    <aside className={'sd' + (nav ? ' o' : '')}>
      <div className="sdh"><img src="/logo.png" alt="" /><small>{d.roleName}{d.me && d.role !== 'owner' ? ' · ' + d.me : ''}</small></div>
      {T.map(([k, l], i) => <div key={k} className="sdi">{GRP[k] !== GRP[T[i - 1]?.[0]] && <div className="sdg">{GRP[k]}</div>}<button className={tab === k && !edit ? 'on' : ''} onClick={() => { setTab(k); setEdit(null); setNav(false); }}><Ico k={k} />{l}</button></div>)}
      <div className="sdf"><a href="/" target="_blank">فتح الموقع ↗</a><button onClick={async () => { await api('logout'); location.reload(); }}>خروج</button></div>
    </aside>
    <section className="mn">
      <div className="tb"><button className="b bg" onClick={() => setNav(!nav)}>☰</button><b>{edit ? 'محرر المقال' : T.find((x) => x[0] === tab)?.[1]}</b>
        <button className="b pri" onClick={() => setEdit({ id: '' })} style={P('articles.write') || P('articles.editAll') ? {} : { display: 'none' }}>+ مقال جديد</button></div>
      {!d.persistent && <div className="warn">التخزين مؤقت حاليًا (قاعدة البيانات لسه متوصلتش). أي تعديل ممكن يضيع.</div>}
      <div className="ct">
        {edit ? <Editor {...ctx} edit={edit} /> :
          tab === 'dash' ? <Dash {...ctx} /> : tab === 'articles' ? <Articles {...ctx} /> : tab === 'cats' ? <Cats {...ctx} /> :
          tab === 'authors' ? <Authors {...ctx} /> : tab === 'media' ? <Media {...ctx} /> : tab === 'pages' ? <Pages {...ctx} /> :
          tab === 'menu' ? <MenuTab {...ctx} /> : tab === 'look' ? <Look {...ctx} /> : tab === 'site' ? <Site {...ctx} /> :
          tab === 'audit' && P('audit') ? <Audit /> : tab === 'users' && owner ? <Users {...ctx} /> : tab === 'subs' ? <Subs {...ctx} /> : tab === 'msgs' ? <Msgs {...ctx} /> : <Backup {...ctx} />}
      </div>
    </section>
    {toast && <div className="toast">{toast}</div>}
  </div>);
}

function Dash({ d, setEdit, setTab }) {
  const [s, setS] = useState(null);
  useEffect(() => { api('stats').then(setS); }, []);
  const arts = d.articles; const pub = arts.filter((a) => a.status === 'published');
  const days = Array.from({ length: 14 }).map((_, i) => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - (13 - i)); const a = t.getTime(); return { a, n: pub.filter((x) => x.publishedAt >= a && x.publishedAt < a + 86400000).length }; });
  const mx = Math.max(1, ...days.map((x) => x.n));
  const catc = d.cats.map((c) => ({ c, n: pub.filter((a) => a.category === c.id).length })).sort((a, b) => b.n - a.n).slice(0, 6); const cm = Math.max(1, ...catc.map((x) => x.n));
  const hr = new Date().getHours(); const hi = hr < 12 ? 'صباح الخير' : hr < 18 ? 'مساء الخير' : 'مساء النور';
  const today = days[13].n;
  const cards = [['المقالات', arts.length, 'articles'], ['منشور', pub.length, 'pages'], ['مسودات', arts.filter((a) => a.status === 'draft').length, 'menu'], ['منشور اليوم', today, 'dash'], ['المشاهدات', s?.views ?? '...', 'audit'], ['المشتركون', d.subs.length, 'subs'], ['رسائل جديدة', d.msgs.filter((m) => !m.read).length, 'msgs']];
  return (<>
    <div className="hello"><div><h2>{hi} {d.role === 'owner' ? 'يا مالك' : d.me}</h2><p>{today ? `نُشر اليوم ${today.toLocaleString('ar-EG')} مقال.` : 'لم يُنشر شيء اليوم بعد.'}</p></div>
      <div className="fl"><button className="b pri" onClick={() => setEdit({ id: '' })}>+ مقال جديد</button><button className="b" onClick={() => setTab('articles')}>كل المقالات</button><a className="b" href="/" target="_blank">فتح الموقع ↗</a></div></div>
    <div className="cards">{cards.map(([l, v, ic]) => <div className="sc" key={l}><i><Ico k={ic} /></i><b>{typeof v === 'number' ? v.toLocaleString('ar-EG') : v}</b><span>{l}</span></div>)}</div>
    <div className="two">
      <div className="bx"><h3>النشر آخر 14 يوم</h3><div className="bars">{days.map((x) => <div key={x.a} title={x.n + ' مقال'}><span style={{ height: Math.max(4, (x.n / mx) * 100) + '%' }} /><small>{new Date(x.a).getDate()}</small></div>)}</div></div>
      <div className="bx"><h3>المنشور حسب القسم</h3>{catc.map(({ c, n }) => <div className="hb" key={c.id}><span>{c.name}</span><div><i style={{ width: (n / cm) * 100 + '%' }} /></div><b>{n.toLocaleString('ar-EG')}</b></div>)}</div>
    </div>
    <div className="two">
      <div className="bx"><h3>الأكثر قراءة</h3>{s?.top?.length ? s.top.map((a) => <div className="ln" key={a.id}><span>{a.title}</span><b>{a.views.toLocaleString('ar-EG')}</b></div>) : <p className="mt">لا توجد بيانات بعد.</p>}</div>
      <div className="bx"><h3>آخر التعديلات</h3>{arts.slice(0, 7).map((a) => <div className="ln" key={a.id}><a onClick={() => setEdit({ id: a.id })}>{a.title}</a><em>{STATUS[a.status]}</em></div>)}</div>
    </div>
  </>);
}

function Articles({ d, load, say, setEdit }) {
  const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [cat, setCat] = useState(''); const [sel, setSel] = useState([]);
  const list = d.articles.filter((a) => (!q || a.title.includes(q)) && (!st || a.status === st) && (!cat || a.category === cat));
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  async function bulk(kind) {
    if (!sel.length) return;
    if (kind === 'del') { if (!confirm(`حذف ${sel.length} مقال؟`)) return; await api('article.delete', { ids: sel }); } else await api('article.bulk', { ids: sel, status: kind });
    setSel([]); await load(); say('تم');
  }
  return (<>
    <div className="fl"><input placeholder="بحث في العناوين" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={st} onChange={(e) => setSt(e.target.value)}><option value="">كل الحالات</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">كل الأقسام</option>{d.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
    {sel.length > 0 && <div className="fl"><b>{sel.length} محدد</b><button className="b" onClick={() => bulk('published')}>نشر</button><button className="b" onClick={() => bulk('draft')}>تحويل لمسودة</button><button className="b dg" onClick={() => bulk('del')}>حذف</button></div>}
    <table className="tbl"><thead><tr><th></th><th>العنوان</th><th>القسم</th><th>الحالة</th><th>مشاهدات</th><th>التاريخ</th></tr></thead><tbody>
      {list.map((a) => (<tr key={a.id}><td><input type="checkbox" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} /></td>
        <td><a onClick={() => setEdit({ id: a.id })} style={{ cursor: 'pointer', fontWeight: 800 }}>{a.title}</a>{a.sample && <em className="tg">تجريبي</em>}{a.featured && <em className="tg g">مميز</em>}{a.breaking && <em className="tg r">عاجل</em>}</td>
        <td>{d.cats.find((c) => c.id === a.category)?.name}</td><td>{STATUS[a.status]}</td><td>{a.views.toLocaleString('ar-EG')}</td><td>{fdate(a.publishedAt)}</td></tr>))}
    </tbody></table>{!list.length && <p className="mt">لا توجد مقالات.</p>}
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

function Editor({ d, load, say, edit, setEdit }) {
  const blank = { title: '', slug: '', excerpt: '', body: '', category: d.cats[0]?.id || 'news', author: d.authors[0]?.id || 'lammah', tags: [], image: '', status: 'draft', featured: false, breaking: false, seoTitle: '', seoDesc: '', publishedAt: 0 };
  const [a, setA] = useState(edit.id ? null : blank); const [prev, setPrev] = useState(false); const [busy, setBusy] = useState(false); const [undo, setUndo] = useState(null); const ta = useRef(); const fileRef = useRef();
  useEffect(() => { if (edit.id) api('article.get', { id: edit.id }).then((j) => j.ok && setA(j.article)); }, [edit.id]);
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
  async function del() { if (!confirm('حذف المقال نهائيًا؟')) return; await api('article.delete', { id: a.id }); await load(); setEdit(null); say('تم الحذف'); }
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
      <div className="bx"><h4>الصورة الرئيسية</h4><ImagePicker d={d} load={load} say={say} value={a.image} onChange={(v) => S('image', v)} /><label>وصف الصورة (يظهر تحتها)<input value={a.imgCaption || ''} onChange={(e) => S('imgCaption', e.target.value)} /></label></div>
    </div></div>);
}

function Cats({ d, load, say }) {
  const [c, setC] = useState(d.cats);
  const U = (i, k, v) => setC(c.map((x, j) => j === i ? { ...x, [k]: v } : x));
  async function save() { const j = await api('cats.save', { cats: c.map((x) => ({ ...x, slug: x.slug || x.id })) }); if (j.ok) { await load(); say('تم الحفظ'); } }
  const mv = (i, n) => { const a = [...c]; const [x] = a.splice(i, 1); a.splice(i + n, 0, x); setC(a); };
  return (<>
    {c.map((x, i) => (<div className="bx rowf" key={x.id}>
      <input value={x.name} onChange={(e) => U(i, 'name', e.target.value)} placeholder="اسم القسم" />
      <input dir="ltr" value={x.slug} onChange={(e) => U(i, 'slug', e.target.value.replace(/[^\w-]/g, ''))} placeholder="slug" style={{ maxWidth: 140 }} />
      <input value={x.desc || ''} onChange={(e) => U(i, 'desc', e.target.value)} placeholder="وصف" />
      <input type="color" value={x.color || '#222222'} onChange={(e) => U(i, 'color', e.target.value)} />
      <button className="b" onClick={() => i > 0 && mv(i, -1)}>↑</button><button className="b" onClick={() => i < c.length - 1 && mv(i, 1)}>↓</button>
      <button className="b dg" onClick={() => { if (d.articles.some((a) => a.category === x.id)) return say('في مقالات في القسم ده، انقلها الأول'); setC(c.filter((_, j) => j !== i)); }}>حذف</button></div>))}
    <div className="fl"><button className="b" onClick={() => { const id = 'c' + Math.random().toString(36).slice(2, 6); setC([...c, { id, slug: id, name: 'قسم جديد', color: '#222222', desc: '' }]); }}>+ قسم</button><button className="b pri" onClick={save}>حفظ الأقسام</button></div>
  </>);
}

function Authors({ d, load, say }) {
  const [c, setC] = useState(d.authors);
  const U = (i, k, v) => setC(c.map((x, j) => j === i ? { ...x, [k]: v } : x));
  async function save() { const j = await api('authors.save', { authors: c.map((x) => ({ ...x, slug: x.slug || x.id })) }); if (j.ok) { await load(); say('تم الحفظ'); } }
  return (<>
    {c.map((x, i) => (<div className="bx rowf" key={x.id}>
      <input value={x.name} onChange={(e) => U(i, 'name', e.target.value)} placeholder="الاسم" /><input dir="ltr" value={x.slug} onChange={(e) => U(i, 'slug', e.target.value.replace(/[^\w-]/g, ''))} style={{ maxWidth: 130 }} />
      <input value={x.bio || ''} onChange={(e) => U(i, 'bio', e.target.value)} placeholder="نبذة" />
      <button className="b dg" onClick={() => { if (c.length < 2) return say('لازم كاتب واحد على الأقل'); setC(c.filter((_, j) => j !== i)); }}>حذف</button></div>))}
    <div className="fl"><button className="b" onClick={() => { const id = 'a' + Math.random().toString(36).slice(2, 6); setC([...c, { id, slug: id, name: 'كاتب جديد', bio: '' }]); }}>+ كاتب</button><button className="b pri" onClick={save}>حفظ</button></div>
  </>);
}

function Media({ d, load, say }) {
  const ref = useRef();
  async function up(files) { for (const f of files) { try { const data = await shrink(f); const j = await api('media.upload', { data, name: f.name }); if (!j.ok) say(j.error); } catch (e) { say(e.message); } } await load(); say('تم الرفع'); }
  return (<>
    <div className="fl"><button className="b pri" onClick={() => ref.current.click()}>رفع صور</button><input hidden multiple type="file" accept="image/*" ref={ref} onChange={(e) => { up([...e.target.files]); e.target.value = ''; }} /></div>
    <div className="mg big">{d.media.map((m) => (<div key={m.id}><img src={m.url} alt="" /><input readOnly dir="ltr" value={m.url} onFocus={(e) => e.target.select()} />
      <button className="b dg" onClick={async () => { if (confirm('حذف الصورة؟')) { await api('media.delete', { id: m.id }); await load(); } }}>حذف</button></div>))}</div>
    {!d.media.length && <p className="mt">لا توجد صور.</p>}
  </>);
}

function Pages({ d, load, say }) {
  const [p, setP] = useState(d.pages); const [k, setK] = useState(Object.keys(d.pages)[0]);
  const cur = p[k]; const U = (f, v) => setP({ ...p, [k]: { ...cur, [f]: v } });
  async function save() { const j = await api('pages.save', { pages: p }); if (j.ok) { await load(); say('تم الحفظ'); } }
  return (<>
    <div className="fl">{Object.entries(p).map(([key, v]) => <button key={key} className={'b' + (key === k ? ' pri' : '')} onClick={() => setK(key)}>{v.title}</button>)}
      <button className="b" onClick={() => { const s = prompt('رابط الصفحة بالإنجليزي (مثال: team)'); if (s && /^[\w-]+$/.test(s) && !p[s]) { setP({ ...p, [s]: { slug: s, title: 'صفحة جديدة', body: '' } }); setK(s); } }}>+ صفحة</button></div>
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
  return (<>
    <div className="bx"><h4>القائمة العلوية</h4>
      {M.map((m, i) => (<div className="rowf" key={i}><input value={m.label} onChange={(e) => U(i, 'label', e.target.value)} /><input dir="ltr" value={m.href} onChange={(e) => U(i, 'href', e.target.value)} />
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
    <div className="bx"><h4>المباريات والمساعد الذكي</h4>
      <label className="ck"><input type="checkbox" checked={!!s.matchesOn} onChange={(e) => set('matchesOn', e.target.checked)} />إظهار المباريات (الصفحة الرئيسية + صفحة المباريات)</label>
      <Fld l="الدوريات (رموز مفصولة بفاصلة)"><input dir="ltr" value={s.matchLeagues} onChange={(e) => set('matchLeagues', e.target.value)} /></Fld>
      <label className="ck"><input type="checkbox" checked={!!s.aiOn} onChange={(e) => set('aiOn', e.target.checked)} />تفعيل المساعد الذكي</label>
      <Fld l="اسم المساعد"><input value={s.aiName} onChange={(e) => set('aiName', e.target.value)} /></Fld>
      <Fld l="رسالة الترحيب"><input value={s.aiGreeting} onChange={(e) => set('aiGreeting', e.target.value)} /></Fld>
      <Fld l="تعليمات المساعد"><textarea rows={3} value={s.aiSystem} onChange={(e) => set('aiSystem', e.target.value)} /></Fld></div>
    <button className="b pri" onClick={save}>حفظ</button>
  </>);
}

const COLORS = [['c_primary', 'اللون المميز (الليموني)'], ['c_dark', 'لون الهيدر والفوتر'], ['c_link', 'لون الروابط'], ['c_bg', 'خلفية الصفحة'], ['c_text', 'لون النص'], ['c_muted', 'نص ثانوي'], ['c_card', 'خلفية البطاقات'], ['c_line', 'الخطوط الفاصلة'], ['c_breaking', 'لون العاجل'], ['d_bg', 'الوضع الليلي: الخلفية'], ['d_text', 'الوضع الليلي: النص'], ['d_muted', 'الوضع الليلي: ثانوي'], ['d_card', 'الوضع الليلي: البطاقات'], ['d_line', 'الوضع الليلي: الخطوط']];
function Look({ d, load, say }) {
  const [s, set, save, setS] = useSettings(d, load, say);
  const up = async (k, f) => { if (!f) return; const data = await shrink(f, 900); const j = await api('media.upload', { data: data.startsWith('data:image/jpeg') ? data : data, name: f.name }); if (j.ok) { set(k, j.media.url); await load(); } else say(j.error); };
  return (<>
    <div className="bx"><h4>الشعار والأيقونات</h4>
      {[['logo', 'الشعار (يظهر على خلفية داكنة)'], ['favicon', 'أيقونة التبويب'], ['ogImage', 'صورة المشاركة (واتساب وفيسبوك)']].map(([k, l]) => (<div key={k} style={{ marginBottom: 10 }}><b>{l}</b>
        <div className="fl">{s[k] && <img src={s[k]} alt="" style={{ height: 50, background: '#0b0d0a', padding: 6 }} />}<input type="file" accept="image/*" onChange={(e) => up(k, e.target.files[0])} /><button className="b" onClick={() => set(k, '/logo.png')}>الأصلي</button></div></div>))}</div>
    <div className="bx"><h4>الألوان</h4><div className="cg">{COLORS.map(([k, l]) => (<label key={k} className="cl"><input type="color" value={s[k]} onChange={(e) => set(k, e.target.value)} /><span>{l}</span><code>{s[k]}</code></label>))}</div>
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
    <table className="tbl"><thead><tr><th>البريد</th><th>التاريخ</th><th></th></tr></thead><tbody>{d.subs.map((s) => (<tr key={s.id}><td dir="ltr">{s.email}</td><td>{fdate(s.at)}</td><td><button className="b dg" onClick={async () => { await api('subs.delete', { id: s.id }); load(); }}>حذف</button></td></tr>))}</tbody></table>
    {!d.subs.length && <p className="mt">لا يوجد مشتركون بعد.</p>}</>);
}
function Msgs({ d, load }) {
  return (<>{d.msgs.map((m) => (<div className={'bx' + (m.read ? '' : ' nw')} key={m.id}>
    <div className="ln"><b>{m.name} <span dir="ltr">&lt;{m.email}&gt;</span></b><em>{fdate(m.at)}</em></div>
    {m.subject && <div><b>{m.subject}</b></div>}<p style={{ whiteSpace: 'pre-wrap' }}>{m.message}</p>
    <div className="fl"><a className="b" href={`mailto:${m.email}?subject=${encodeURIComponent('رد: ' + (m.subject || ''))}`}>رد بالبريد</a>
      <button className="b" onClick={async () => { await api('msgs.update', { id: m.id, read: !m.read }); load(); }}>{m.read ? 'علّم غير مقروء' : 'علّم كمقروء'}</button>
      <button className="b dg" onClick={async () => { await api('msgs.delete', { id: m.id }); load(); }}>حذف</button></div></div>))}
    {!d.msgs.length && <p className="mt">لا توجد رسائل.</p>}</>);
}
function Backup({ d, load, say }) {
  const ref = useRef();
  async function exp() { const j = await api('export'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j.backup)], { type: 'application/json' })); a.download = 'lammah-backup.json'; a.click(); }
  async function imp(f) { if (!f) return; const t = await f.text(); let b; try { b = JSON.parse(t); } catch { return say('ملف غير صالح'); } if (!confirm('استيراد النسخة سيستبدل الإعدادات ويضيف المقالات. متأكد؟')) return; const j = await api('import', { backup: b }); say(j.ok ? 'تم الاستيراد' : j.error); load(); }
  return (<div className="bx"><h4>نسخة احتياطية</h4><p>حمّل نسخة من المقالات والإعدادات (الصور لا تدخل في النسخة).</p>
    <div className="fl"><button className="b pri" onClick={exp}>تحميل نسخة</button><button className="b" onClick={() => ref.current.click()}>استيراد نسخة</button><input hidden type="file" accept=".json" ref={ref} onChange={(e) => imp(e.target.files[0])} /></div>
    <h4 style={{ marginTop: 24 }}>المقالات التجريبية</h4><p>{d.articles.filter((a) => a.sample).length} مقال تجريبي موجود.</p>
    <button className="b dg" onClick={async () => { if (confirm('حذف كل المقالات التجريبية؟')) { await api('reset.samples'); load(); say('تم'); } }}>حذف المقالات التجريبية</button></div>);
}

const CSS = `
.ad{position:fixed;inset:0;z-index:9999;background:#eef0ea;overflow:auto;font-family:var(--font),system-ui,sans-serif;color:#14171a;direction:rtl;font-size:15px}
.ad *{box-sizing:border-box}.ad input,.ad textarea,.ad select{font-family:inherit;font-size:14.5px;padding:9px 10px;border:1.5px solid #cfd3c8;background:#fff;width:100%;border-radius:0}
.ad input[type=checkbox]{width:auto}.ad input[type=color]{width:46px;height:36px;padding:2px}.ad input[type=file]{border:0;padding:4px 0}
.ad label{display:block;font-weight:700;font-size:13.5px;margin:10px 0 0}.ad label input,.ad label select,.ad label textarea{margin-top:4px;font-weight:400}
.ad .ck{display:flex;gap:8px;align-items:center}.ad .ck input{margin:0}

.er{color:#d9202c;font-weight:800}
.shell{display:flex;min-height:100%}.sd{width:220px;background:#0b0d0a;color:#e9ecdf;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;overflow:auto;flex:none}
.sdh{padding:16px}.sdh img{height:40px}.sd>button{background:none;border:0;color:#cdd2c4;text-align:right;padding:11px 18px;font-family:inherit;font-size:15px;cursor:pointer;font-weight:700;border-inline-start:4px solid transparent}
.sd>button:hover{background:#171a14}.sd>button.on{background:#171a14;color:#c4f019;border-inline-start-color:#c4f019}
.sdf{margin-top:auto;padding:14px 18px;display:grid;gap:8px}.sdf a{color:#c4f019;font-weight:800}.sdf button{background:#272c22;color:#fff;border:0;padding:8px;cursor:pointer;font-family:inherit}
.mn{flex:1;min-width:0}.tb{background:#fff;border-bottom:2px solid #0b0d0a;padding:10px 20px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:5}.tb b{flex:1;font-size:18px}.tb .bg{display:none}
.ct{padding:20px;max-width:1100px}.warn{background:#fff3cd;padding:8px 20px;font-weight:700}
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

function Users({ say }) {
  const [sub, setSub] = useState('roles');
  const [list, setList] = useState([]); const [roles, setRoles] = useState([]);
  const [f, setF] = useState({ user: '', name: '', password: '', role: '' }); const [fo, setFo] = useState(false);
  const [r, setR] = useState(null);
  const ld = useCallback(async () => { const j = await api('users.list'); if (j.ok) { setList(j.users); setRoles(j.roles); } }, []);
  useEffect(() => { ld(); }, [ld]);
  async function addU(e) { e.preventDefault(); const j = await api('users.save', f); if (j.ok) { say('تم حفظ الحساب'); setF({ user: '', name: '', password: '', role: f.role }); setFo(false); ld(); } else say(j.error); }
  async function saveR(e) { e.preventDefault(); const j = await api('roles.save', r); if (j.ok) { say('تم حفظ الدور'); setR(null); ld(); } else say(j.error); }
  const tog = (k) => setR({ ...r, perms: r.perms.includes(k) ? r.perms.filter((x) => x !== k) : [...r.perms, k] });
  const grp = (g, on) => { const ks = g[1].map((x) => x[0]); setR({ ...r, perms: on ? [...new Set([...r.perms, ...ks])] : r.perms.filter((x) => !ks.includes(x)) }); };
  const cnt = (id) => list.filter((u) => u.role === id).length;
  return (<div>
    <div className="tabs"><button className={sub === 'roles' ? 'on' : ''} onClick={() => setSub('roles')}>الأدوار والصلاحيات ({roles.length})</button><button className={sub === 'users' ? 'on' : ''} onClick={() => setSub('users')}>الحسابات ({list.length})</button><button className={sub === 'matrix' ? 'on' : ''} onClick={() => setSub('matrix')}>مصفوفة الصلاحيات</button></div>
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

function Audit() {
  const [log, setLog] = useState(null); const [q, setQ] = useState('');
  const LBL = { 'login.ok': 'دخول', 'login.fail': 'محاولة دخول فاشلة', 'login.blocked': 'دخول مرفوض (موقوف)', 'article.save': 'حفظ مقال', 'article.delete': 'حذف مقال', 'article.bulk': 'تعديل جماعي', 'settings.save': 'تعديل الإعدادات', 'cats.save': 'تعديل الأقسام', 'authors.save': 'تعديل الكتّاب', 'pages.save': 'تعديل الصفحات', 'media.upload': 'رفع صورة', 'media.delete': 'حذف صورة', 'users.save': 'حفظ حساب', 'users.delete': 'حذف حساب', 'user.disable': 'إيقاف حساب', 'user.enable': 'تفعيل حساب', 'role.save': 'حفظ دور', 'roles.delete': 'حذف دور', import: 'استيراد', export: 'تصدير', 'reset.samples': 'حذف التجريبي' };
  useEffect(() => { api('audit.list').then((j) => setLog(j.ok ? j.log : [])); }, []);
  if (!log) return <p>جاري التحميل...</p>;
  const l = log.filter((x) => !q || (LBL[x.act] || x.act).includes(q) || String(x.who).includes(q) || String(x.info).includes(q));
  return (<div className="bx"><div className="rh"><div><h3>سجل النشاط</h3><p className="mt">آخر 200 حدث: الدخول والنشر والتعديل والحذف.</p></div></div>
    <div className="fl"><input placeholder="بحث بالحساب أو الإجراء" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="tw"><table className="tbl"><thead><tr><th>الوقت</th><th>الحساب</th><th>الإجراء</th><th>التفاصيل</th></tr></thead><tbody>
      {l.map((x) => <tr key={x.id}><td>{fdate(x.at)}</td><td><b>{x.who}</b>{x.role === 'owner' && <em className="tg g">مالك</em>}</td><td>{LBL[x.act] || x.act}</td><td>{x.info}</td></tr>)}
      {!l.length && <tr><td colSpan="4" className="mt">لا توجد أحداث بعد.</td></tr>}</tbody></table></div></div>);
}
