import io

p = 'app/tag/[tag]/page.js'
s = open(p, encoding='utf-8').read()
old = "export const revalidate = 21600;"
new = """export const revalidate = 21600;
// Prerender the tags that actually get traffic; anything else still renders on first request.
export async function generateStaticParams() {
  try {
    const cnt = new Map();
    for (const a of await publishedArticles()) for (const t of (a.tags || [])) cnt.set(t, (cnt.get(t) || 0) + 1);
    return [...cnt.entries()].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([t]) => ({ tag: t }));
  } catch { return []; }
}"""
assert old in s
s = s.replace(old, new, 1)
s = s.replace(
    "const all = (await publishedArticles()).filter((a) => (a.tags || []).includes(t));",
    "const all = (await publishedArticles()).filter((a) => (a.tags || []).includes(t)).slice(0, 60);")
open(p, 'w', encoding='utf-8').write(s)

p = 'app/author/[slug]/page.js'
s = open(p, encoding='utf-8').read()
old = "export const revalidate = 21600;"
new = """export const revalidate = 21600;
export async function generateStaticParams() {
  try { return (await getAuthors()).map((a) => ({ slug: a.slug })); } catch { return []; }
}"""
assert old in s
s = s.replace(old, new, 1)
open(p, 'w', encoding='utf-8').write(s)
print('tag + author patched')
