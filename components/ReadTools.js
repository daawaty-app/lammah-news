'use client';
import { useEffect, useState } from 'react';

export default function ReadTools() {
  const [fs, setFs] = useState(1);
  useEffect(() => {
    let v = 1;
    try { v = parseFloat(localStorage.getItem('lm_fs') || '1') || 1; } catch (e) {}
    setFs(v);
    document.documentElement.style.setProperty('--fs', v);
    const bar = document.getElementById('rp-bar');
    const onS = () => {
      const b = document.querySelector('.art .body'); if (!b || !bar) return;
      const r = b.getBoundingClientRect(); const total = r.height - window.innerHeight * 0.5;
      const k = total > 0 ? Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.3) / total)) : 0;
      bar.style.transform = 'scaleX(' + k + ')';
    };
    window.addEventListener('scroll', onS, { passive: true }); window.addEventListener('resize', onS); onS();
    return () => { window.removeEventListener('scroll', onS); window.removeEventListener('resize', onS); };
  }, []);
  const set = (n) => { const v = Math.min(1.4, Math.max(0.85, Math.round(n * 100) / 100)); setFs(v); document.documentElement.style.setProperty('--fs', v); try { localStorage.setItem('lm_fs', String(v)); } catch (e) {} };
  return (<>
    <div className="rp" aria-hidden="true"><div id="rp-bar" /></div>
    <div className="fsz no-print" role="group" aria-label="حجم الخط">
      <button type="button" onClick={() => set(fs - 0.1)} aria-label="تصغير الخط" disabled={fs <= 0.85}>أ-</button>
      <button type="button" onClick={() => set(fs + 0.1)} aria-label="تكبير الخط" disabled={fs >= 1.4}>أ+</button>
    </div>
  </>);
}
