p = 'lib/store.js'
s = open(p, encoding='utf-8').read()
old = "const cacheable = (k) => !g.__lm_nocache && !String(k).startsWith('lm:img:') && !/(^|:)lm:art(idx)?$/.test(String(k));"
new = ("const cacheable = (k) => !g.__lm_nocache && !String(k).startsWith('lm:img:') && "
       "!/(^|:)lm:art(idx)?$/.test(String(k)) && !/(^|:)lm:idxver$/.test(String(k));")
assert old in s, 'cacheable line not found'
s = s.replace(old, new, 1)
open(p, 'w', encoding='utf-8').write(s)
print('store.js: lm:idxver now always read from the database (no 90s per-instance cache)')
