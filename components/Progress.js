'use client';
import { useEffect, useRef } from 'react';
export default function Progress() {
  const r = useRef(null);
  useEffect(() => {
    const el = document.querySelector('.art .body'); let raf = 0;
    const f = () => { raf = 0; if (!el || !r.current) return; const b = el.getBoundingClientRect(); const t = b.height - window.innerHeight * 0.4; const p = Math.min(1, Math.max(0, (-b.top + window.innerHeight * 0.3) / Math.max(t, 1))); r.current.style.transform = `scaleX(${p})`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(f); };
    window.addEventListener('scroll', on, { passive: true }); f();
    return () => window.removeEventListener('scroll', on);
  }, []);
  return <div className="rprog" aria-hidden="true"><i ref={r} /></div>;
}
