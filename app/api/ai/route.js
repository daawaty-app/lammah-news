import { getSettings, publishedArticles } from '@/lib/data';
import { plain } from '@/lib/md';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const rate = globalThis.__lm_ai || (globalThis.__lm_ai = new Map());

function pick(arts, q) {
  const words = q.split(/\s+/).filter((w) => w.length > 2);
  return arts.map((a) => { const txt = (a.title + ' ' + a.excerpt + ' ' + (a.tags || []).join(' ') + ' ' + plain(a.body)); let s = 0; for (const w of words) if (txt.includes(w)) s += a.title.includes(w) ? 4 : 1; return { a, s }; })
    .filter((x) => x.s > 0).sort((x, y) => y.s - x.s).slice(0, 4).map((x) => x.a);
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
  const arts = await publishedArticles(); const rel = pick(arts, last.content);
  const ctx = rel.map((a, i) => `[${i + 1}] ${a.title}\n${a.excerpt}\n${plain(a.body).slice(0, 900)}`).join('\n\n');
  const system = `أنت "${s.aiName || 'مساعد لماح'}"، مساعد موقع ${s.name} للأخبار والمعلومات والثقافة. اتكلم بالعربية بلهجة مصرية مبسطة ومهذبة، وخلي الإجابة قصيرة وواضحة. لو السؤال عن خبر أو معلومة موجودة في مقالات الموقع اعتمد عليها. لو مش متأكد قول إنك مش متأكد ولا تخترع أخبار أو أرقام أو تواريخ. ${s.aiSystem || ''}\n\nمقالات من الموقع ممكن تفيد:\n${ctx || '(لا توجد مقالات مطابقة)'}`;
  let text = null;
  try { if (process.env.GEMINI_API_KEY) text = await gemini(system, msgs); } catch {}
  if (!text) { try { text = await pollinations(system, msgs); } catch {} }
  const links = rel.slice(0, 3).map((a) => ({ title: a.title, href: `/article/${a.slug}` }));
  if (!text) return Response.json({ ok: true, text: links.length ? 'المساعد مشغول دلوقتي، بس دي مقالات ممكن تفيدك:' : 'المساعد مشغول دلوقتي، جرّب تاني بعد شوية.', links });
  return Response.json({ ok: true, text: text.trim(), links });
}
