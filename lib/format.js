// Formatting only: never adds, removes or rewrites words. Whitespace and markdown markers only.
const SENT = /([.!؟?…])\s+(?=\S)/g;
const isMarkup = (l) => /^(#{1,3}\s|>|[-*]\s|\d+[.)]\s|!\[|@\[|---)/.test(l);
const BUL = /^[•·▪●◦‣–—]\s*/;
export const plain = (s) => String(s).replace(/\r/g, '').split('\n').map((l) => l.replace(/^\s*(#{1,3}\s+|>\s?|[-*•·▪●◦‣–—]\s*|---+\s*$)/, '')).join('').replace(/[*\s]+/g, '');
const UNIT = '(?:%|٪|مليون|مليار|ألف|آلاف|جنيه|جنيهًا|دولار|دولارًا|يورو|كيلومتر|متر|درجة|قتيل|قتيلًا|وفاة|ضحية|ضحايا|مصاب|مصابًا|مصابين|مباراة|مباريات|هدف|أهداف|نقطة|نقاط|شخص|شخصًا|عامل|موظف|موظفَين|يوم|أيام|ساعة|ساعات|دقيقة|سنة|عامًا|شهر|أشهر)';
const NUM = new RegExp('(?<![\\w*])((?:\\d[\\d,.٬٫]*)(?:\\s' + UNIT + '(?![\u0621-\u0652]))?)(?![\\w*])', 'g');
const TITLE = /((?:وزير|الوزير|رئيس الوزراء|الرئيس|المهندس|الدكتور|المستشار|اللواء|المتحدث باسم|الكابتن|المدرب|لاعب|اللاعب)\s+(?:[\u0621-\u064A]{2,}\s?){1,2})/g;
function emph(t) {
  if (/\*/.test(t) || /^\s*(!\[|@\[)/.test(t) || /\]\(/.test(t)) return t;
  let n = 0;
  const lim = (m, re) => (n < 4 ? (n++, '**' + m + '**') : m);
  t = t.replace(/«([^»]{2,40})»/g, (m, a) => (n < 4 ? (n++, '«**' + a + '**»') : m));
  t = t.replace(NUM, (m, a) => (/^\d$/.test(a) ? a : lim(a)));
  t = t.replace(/\*\*([^*]*?)\*\*/g, '**$1**');
  return t;
}
export function formatBody(src = '') {
  if (!String(src).trim()) return String(src);
  const lines = String(src).replace(/\r/g, '').split('\n').map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim()).map((l) => (BUL.test(l) ? '- ' + l.replace(BUL, '') : l));
  const hasBlank = lines.some((l) => !l); const blocks = []; let cur = [];
  const push = () => { if (cur.length) { blocks.push(cur); cur = []; } };
  for (const l of lines) { if (!l) push(); else if (isMarkup(l)) { push(); blocks.push([l]); } else if (!hasBlank) { push(); blocks.push([l]); } else cur.push(l); }
  push();
  const out = []; let heads = 0;
  blocks.forEach((b, i) => {
    if (b.length === 1 && isMarkup(b[0])) {
      const l = b[0].replace(/^(#{1,3})\s*/, (m, h) => h + ' ').replace(/^-\s+(?=\S)/, '- ');
      out.push(/^(#{1,3}\s|>|-\s|\d)/.test(l) && !/^(#{1,3}\s)/.test(l) ? l : l); return;
    }
    const txt = b.join(' ');
    const next = blocks[i + 1];
    if (/^[«"“].{12,220}[»"”]$/.test(txt)) { out.push('> ' + txt); return; }
    const short = txt.length <= 70 && (!/[.!؟?…،,؛;]$/.test(txt)) && b.length === 1 && next && (!isMarkup(next[0]) || /^[-*]\s|^\d+[.)]\s/.test(next[0])) && !/\*\*/.test(txt);
    if (short) { out.push('## ' + txt); heads++; return; }
    if (txt.length > 420) {
      const parts = txt.replace(SENT, '$1\u0001').split('\u0001'); let p = '';
      for (const s of parts) { if (p && (p + ' ' + s).length > 380) { out.push(emph(p)); p = s; } else p = p ? p + ' ' + s : s; }
      if (p) out.push(emph(p));
    } else out.push(emph(txt));
  });
  const isLi = (l) => /^([-*]\s|\d+[.)]\s)/.test(l || '');
  let res = '';
  out.forEach((l, i) => { const sep = i === 0 ? '' : (isLi(l) && isLi(out[i - 1])) ? '\n' : '\n\n'; res += sep + l; });
  return res + '\n';
}
export function formatChecked(src) { const f = formatBody(src); return { text: f, same: plain(f) === plain(src) }; }
