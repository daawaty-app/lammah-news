const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (u) => (/^(https?:\/\/|\/|mailto:|#)/i.test(u) ? u : '#');
function inline(t) {
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => `<img src="${safeUrl(u.replace(/&amp;/g, '&'))}" alt="${a}" loading="lazy"/>`);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `<a href="${safeUrl(u.replace(/&amp;/g, '&'))}" ${/^https?:/i.test(u) ? 'target="_blank" rel="noopener"' : ''}>${a}</a>`);
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return t;
}
export function md(src = '') {
  const lines = String(src).replace(/\r/g, '').split('\n');
  const out = [];
  let list = null, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const endList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    let m;
    if (!l) { flush(); endList(); continue; }
    if ((m = l.match(/^@\[youtube\]\(([\w-]{6,20})\)$/))) { flush(); endList(); out.push(`<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" allowfullscreen loading="lazy"></iframe></div>`); continue; }
    if ((m = l.match(/^@\[x\]\((\d{8,22})\)$/))) { flush(); endList(); out.push(`<div class="embed x"><iframe src="https://platform.twitter.com/embed/Tweet.html?id=${m[1]}&dnt=true&lang=ar&theme=light" allowfullscreen loading="lazy" title="منشور على إكس"></iframe></div>`); continue; }
    if ((m = l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) { flush(); endList(); out.push(`<figure><img src="${safeUrl(m[2])}" alt="${esc(m[1])}" loading="lazy"/>${m[1] ? `<figcaption>${esc(m[1])}</figcaption>` : ''}</figure>`); continue; }
    if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { flush(); endList(); const n = m[1].length; out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if (/^---+$/.test(l)) { flush(); endList(); out.push('<hr/>'); continue; }
    if ((m = l.match(/^>\s?(.*)$/))) { flush(); endList(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if ((m = l.match(/^[-*]\s+(.*)$/))) { flush(); if (list !== 'ul') { endList(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    if ((m = l.match(/^\d+[.)]\s+(.*)$/))) { flush(); if (list !== 'ol') { endList(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    endList(); para.push(l);
  }
  flush(); endList();
  return out.join('\n');
}
export const plain = (src = '') => String(src).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#>*_`-]/g, '').replace(/\s+/g, ' ').trim();
export const readMins = (src = '') => Math.max(1, Math.round(plain(src).split(' ').length / 180));
