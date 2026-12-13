p = 'lib/data.js'
s = open(p, encoding='utf-8').read()

# 1) Short TTL fallback: even if the version counter read lags on another instance, a stale index
#    can live at most 20s, so a publish purge can never bake an hours-old list into an ISR page.
old = "  if (c.list && c.v === ver && Date.now() - c.t < 1800000) return c.list;"
new = "  if (c.list && c.v === ver && Date.now() - c.t < 20000) return c.list;"
assert old in s
s = s.replace(old, new, 1)

# 2) Bust the in-process index immediately on every write, so the instance that handled the save
#    always re-renders fresh.
old2 = "export async function bumpIndex() { try { await incr(IDXVER); } catch {} }"
new2 = ("export async function bumpIndex() { try { g0.__lm_idx = { v: null, t: 0, list: null }; await incr(IDXVER); } catch {} }")
assert old2 in s
s = s.replace(old2, new2, 1)
open(p, 'w', encoding='utf-8').write(s)
print('index cache: 20s TTL + local bust on write')
