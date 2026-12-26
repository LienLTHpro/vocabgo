#!/usr/bin/env python3
"""Art check: every lesson image must exist in site/img and must not be a v1 flat-art file. Exit 1 on failure."""
import json, os, sys, hashlib
V2 = '/home/claude/shadow/v2'; SITE = V2 + '/site'; V1 = '/home/claude/shadow/site/img'
h = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()
v1 = {h(os.path.join(V1, f)) for f in os.listdir(V1)} if os.path.isdir(V1) else set()
bad = []
root = sys.argv[1] if len(sys.argv) > 1 else SITE
for e in json.load(open(root + '/data/index.json')):
    img = e.get('img') or f"img/{e['id']}.svg"
    p = os.path.join(root, img)
    if 'shadow/site/img' in img or not img.startswith('img/'): bad.append((e['id'], img, 'path outside img/')); continue
    if not os.path.exists(p): bad.append((e['id'], img, 'missing')); continue
    if h(p) in v1: bad.append((e['id'], img, 'is v1 flat art'))
for b in bad: print('FAIL', *b)
print('art check:', 'OK' if not bad else f'{len(bad)} problems')
sys.exit(1 if bad else 0)
