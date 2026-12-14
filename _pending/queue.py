#!/usr/bin/env python3
"""Queue an article for publishing when the site is unreachable.

usage: queue.py <draft.json> [cover.jpg]
The draft is the same dict the admin API takes under {article: ...}.
Writes _pending/<UTC-stamp>-<slug>/article.json (+ cover.jpg) and prints the path.
"""
import json, os, re, shutil, sys, datetime

base = os.path.dirname(os.path.abspath(__file__))

def main():
    if len(sys.argv) < 2:
        sys.exit("usage: queue.py <draft.json> [cover.jpg]")
    draft = json.load(open(sys.argv[1], encoding='utf-8'))
    art = draft.get('article', draft)
    slug = art.get('slug') or re.sub(r'[^\w-]+', '-', art.get('title', 'article'))[:60]
    stamp = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H%M')
    d = os.path.join(base, f'{stamp}-{slug}')
    os.makedirs(d, exist_ok=True)
    art.setdefault('status', 'published')
    art.setdefault('publishedAt', int(datetime.datetime.now().timestamp() * 1000))
    json.dump(art, open(os.path.join(d, 'article.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if len(sys.argv) > 2 and os.path.exists(sys.argv[2]):
        shutil.copy(sys.argv[2], os.path.join(d, 'cover.jpg'))
    print(d)

if __name__ == '__main__':
    main()
