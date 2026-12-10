import { getSettings, allArticles, isLive } from '@/lib/data';
import { plain } from '@/lib/md';
export const revalidate = 600;
export const maxDuration = 30;
const rate = globalThis.__lm_ai || (globalThis.__lm_ai = new Map());

const STOP = new Set('ايه اي إيه ما ماذا هل هو هي دي ده دا في على علي من الى إلى عن مع كل لو ان إن انا انت احنا كان كانت يكون بعد قبل بين لما ليه ازاي امتي فين مين كام عايز عاوز قولي لخصلي لخّصلي اخبار أخبار خبر اخر آخر النهارده النهاردة دلوقتي حاليا'.split(' '));
const norm = (t) => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
const stem = (w) => { w = w.replace(/^(وال|بال|كال|فال|لل|ال)/, ''); w = w.replace(/(ات|ون|ين|ان|ها|هم|ه|ي|ا)$/, ''); return w.length > 2 ? w : ''; };
const toks = (t) => [...new Set(norm(t).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w)).map(stem).filter(Boolean))];
const LATEST = /(اخر|آخر|جديد|اهم|أهم|النهار|دلوقت|حاليا|اخبار|أخبار|ترند)/;
function pick(arts, q, prev) {
  const qt = toks(q + ' ' + (prev || '')); const now = Date.now();
  const sc = arts.map((a) => {
    const tt = norm(a.title + ' ' + (a.tags || []).join(' ')); const bt = norm(a.excerpt + ' ' + plain(a.body));
    let s = 0; for (const w of qt) { if (tt.includes(w)) s += 5; else if (bt.includes(w)) s += 1.5; }
    const age = (now - (a.publishedAt || 0)) / 86400000; if (s > 0) s += Math.max(0, 2 - age / 3);
    return { a, s };
  }).filter((x) => x.s > 0).sort((x, y) => y.s - x.s);
  if (sc.length) return sc.slice(0, 5).map((x) => x.a);
  if (LATEST.test(q) || !qt.length) return [...arts].sort((x, y) => (y.publishedAt || 0) - (x.publishedAt || 0)).slice(0, 5);
  return [];
}
async function gemini(system, msgs) {
  const model = process.env.AI_MODEL || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY }, signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })) }),
  });
  const j = await r.json(); return j?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || null;
}
async function pollinations(system, msgs) {
  const r = await fetch('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: system }, ...msgs] }) });
  const j = await r.json(); return j?.choices?.[0]?.message?.content || null;
}
export async function POST(req) {
  const s = await getSettings();
  if (!s.aiOn) return Response.json({ ok: false, error: 'المساعد متوقف' });
  const ip = req.headers.get('x-forwarded-for') || 'x'; const t = rate.get(ip) || { n: 0, at: Date.now() };
  if (Date.now() - t.at > 600000) { t.n = 0; t.at = Date.now(); } t.n++; rate.set(ip, t);
  if (t.n > 20) return Response.json({ ok: false, error: 'كتير أوي، جرّب بعد شوية' });
  let b; try { b = await req.json(); } catch { return Response.json({ ok: false, error: 'خطأ' }, { status: 400 }); }
  const msgs = (b.messages || []).slice(-8).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 1200) })).filter((m) => m.content);
  const last = [...msgs].reverse().find((m) => m.role === 'user'); if (!last) return Response.json({ ok: false, error: 'اكتب سؤالك' });
  const arts = (await allArticles()).filter(isLive); const prevU = msgs.filter((m) => m.role === 'user').slice(-2, -1)[0]; const rel = pick(arts, last.content, last.content.length < 25 ? prevU?.content : '');
  const ctx = rel.map((a, i) => `[${i + 1}] ${a.title}${a.publishedAt ? ' (' + new Date(a.publishedAt).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo' }) + ')' : ''}\n${a.excerpt}\n${plain(a.body).slice(0, 1400)}`).join('\n\n');
  const system = `أنت "${s.aiName || 'مساعد لماح'}"، مساعد موقع ${s.name} للأخبار والمعلومات والثقافة. اتكلم بالعربية بلهجة مصرية مبسطة ومهذبة، وخلي الإجابة قصيرة وواضحة. لو السؤال عن خبر أو معلومة موجودة في مقالات الموقع اعتمد عليها أولًا وقل «بحسب مقال لماح» وانسب الاتهامات لمصدرها. لو السؤال عام ومش في المقالات جاوب باختصار من معرفتك العامة ونبّه إنه مش من مقالات الموقع، ولا تذكر أحداثًا حديثة من عندك. اعتبر الردود السابقة في المحادثة سياقًا للسؤال الأخير. لو مش متأكد قول إنك مش متأكد ولا تخترع أخبار أو أرقام أو تواريخ. ${s.aiSystem || ''}\n\nمقالات من الموقع ممكن تفيد:\n${ctx || '(لا توجد مقالات مطابقة)'}`;
  let text = null;
  try { if (process.env.GEMINI_API_KEY) text = await gemini(system, msgs); } catch {}
  if (!text) { try { text = await pollinations(system, msgs); } catch {} }
  const links = rel.slice(0, 3).map((a) => ({ title: a.title, href: `/article/${a.slug}` }));
  if (!text) return Response.json({ ok: true, text: links.length ? 'المساعد مشغول دلوقتي، بس دي مقالات ممكن تفيدك:' : 'المساعد مشغول دلوقتي، جرّب تاني بعد شوية.', links });
  return Response.json({ ok: true, text: text.trim(), links });
}

export async function GET() {
  const arts = (await allArticles()).filter(isLive); const cut = (t) => (() => { const x = t.replace(/^عاجل:\s*/, ''); const f = x.split(/[:،]/)[0].trim(); return (f.length >= 12 ? f : x).slice(0, 40); })();
  const chips = ['آخر الأخبار', ...arts.slice(0, 6).filter((a) => a.title.length > 12).slice(0, 3).map((a) => 'إيه حكاية: ' + cut(a.title))];
  return Response.json({ chips }, { headers: { 'cache-control': 'public, s-maxage=600, stale-while-revalidate=1200' } });
}
