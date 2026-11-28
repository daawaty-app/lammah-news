// Formatting only: never adds, removes or rewrites words. Whitespace and markdown markers only.
const SENT = /([.!؟?…])\s+(?=\S)/g;
const isMarkup = (l) => /^(#{1,3}\s|>|[-*]\s|\d+[.)]\s|!\[|@\[|---)/.test(l);
export const plain = (s) => String(s).replace(/\r/g, '').split('\n').map((l) => l.replace(/^\s*(#{1,3}\s+|>\s?|[-*]\s+|---+\s*$)/, '')).join('').replace(/\s+/g, '');
export function formatBody(src = '') {
  if (!String(src).trim()) return String(src);
  const lines = String(src).replace(/\r/g, '').split('\n').map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim());
  const blocks = []; let cur = [];
  const push = () => { if (cur.length) { blocks.push(cur); cur = []; } };
  for (const l of lines) { if (!l) push(); else if (isMarkup(l)) { push(); blocks.push([l]); } else cur.push(l); }
  push();
  const out = [];
  blocks.forEach((b, i) => {
    if (b.length === 1 && isMarkup(b[0])) {
      let l = b[0].replace(/^(#{1,3})\s*/, (m, h) => h + ' ');
      out.push(l); return;
    }
    const txt = b.join(' ');
    const next = blocks[i + 1];
    const short = txt.length <= 70 && !/[.!؟?…:،,؛;]$/.test(txt) && b.length === 1 && next && !isMarkup(next[0]) && out.length > 0 && !/\*\*/.test(txt);
    if (short) { out.push('## ' + txt); return; }
    if (txt.length > 420) {
      const parts = txt.replace(SENT, '$1\u0001').split('\u0001'); let p = '';
      for (const s of parts) { if (p && (p + ' ' + s).length > 380) { out.push(p); p = s; } else p = p ? p + ' ' + s : s; }
      if (p) out.push(p);
    } else out.push(txt);
  });
  // list items stay tight, everything else separated by a blank line
  let res = '';
  out.forEach((l, i) => { const prev = out[i - 1]; const sep = i === 0 ? '' : (/^([-*]\s|\d+[.)]\s)/.test(l) && /^([-*]\s|\d+[.)]\s)/.test(prev)) ? '\n' : '\n\n'; res += sep + l; });
  return res + '\n';
}
export function formatChecked(src) { const f = formatBody(src); return { text: f, same: plain(f) === plain(src) }; }
