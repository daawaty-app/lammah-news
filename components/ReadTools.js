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
  return (<>
    <div className="rp" aria-hidden="true"><div id="rp-bar" /></div>
  </>);
}
