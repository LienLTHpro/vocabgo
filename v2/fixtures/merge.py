#!/usr/bin/env python3
"""Make /tmp/vgtest = site + fixtures (merged index/timing). Usage: merge.py [--bare] (bare = site only, no fixtures)."""
import json, os, shutil, sys
V2 = '/home/claude/shadow/v2'; SITE = V2 + '/site'; FX = V2 + '/fixtures'; OUT = '/tmp/vgtest'
bare = '--bare' in sys.argv
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(SITE, OUT)
if not bare:
    for d in ['audio', 'img', 'data/lessons']:
        for f in os.listdir(FX + '/' + d):
            if d == 'img' and os.path.exists(SITE + '/img/' + f): continue  # never shadow the real site art
            shutil.copy(FX + '/' + d + '/' + f, OUT + '/' + d + '/' + f)
    os.makedirs(OUT + '/data/news', exist_ok=True)
    if '--nonews' not in sys.argv:
        for f in os.listdir(FX + '/data/news'):
            if f == 'index.json' or os.path.exists(SITE + '/data/news/' + f): continue  # never shadow real articles
            shutil.copy(FX + '/data/news/' + f, OUT + '/data/news/' + f)
        # merged index: REAL site news first, then fixture extras (deduped)
        real = json.load(open(SITE + '/data/news/index.json')) if os.path.exists(SITE + '/data/news/index.json') else []
        seen = {e['id'] for e in real}
        extra = [e for e in json.load(open(FX + '/data/news/index.json')) if e['id'] not in seen]
        json.dump(real + extra, open(OUT + '/data/news/index.json', 'w'), ensure_ascii=False)
    for f in ['pron.json', 'placement.json']:
        if not os.path.exists(SITE + '/data/' + f): shutil.copy(FX + '/data/' + f, OUT + '/data/' + f)
    idx = json.load(open(SITE + '/data/index.json')) + json.load(open(FX + '/data/index-extra.json'))
    order = {'L1': 1, 'L2': 2, 'L3': 3, 'L4': 4, 'L5': 5, 'L6': 6}
    idx.sort(key=lambda e: order[e['level']])
    json.dump(idx, open(OUT + '/data/index.json', 'w'), ensure_ascii=False)
    t0 = json.load(open(SITE + '/data/timing.json')); t = dict(t0); ex = json.load(open(FX + '/data/timing-extra.json'))
    if os.path.exists(SITE + '/data/pron.json'): ex = {k: v for k, v in ex.items() if not (k.startswith('pron-') or k == 'tricky')}
    t.update(ex)
    json.dump(t, open(OUT + '/data/timing.json', 'w'), ensure_ascii=False)
print('merged ->', OUT, '(bare)' if bare else '')
