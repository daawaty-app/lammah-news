import re

def sub(path, old, new, count=1):
    s = open(path, encoding='utf-8').read()
    assert old in s, (path, old)
    open(path, 'w', encoding='utf-8').write(s.replace(old, new, count))

# Articles: fully static. A publish or edit purges the exact paths (lib/data purgePages), so the
# 6-hour window was buying nothing but 1585 background re-renders every 6 hours.
sub('app/article/[slug]/page.js', 'export const revalidate = 21600;', 'export const revalidate = false;')

# Listing pages: purged on every publish anyway, so a longer window costs no freshness.
sub('app/page.js', 'export const revalidate = 300;', 'export const revalidate = 900;')
sub('app/breaking/page.js', 'export const revalidate = 300;', 'export const revalidate = 900;')
sub('app/news/page.js', 'export const revalidate = 900;', 'export const revalidate = 1800;')

print('cpu cut 2 applied')
