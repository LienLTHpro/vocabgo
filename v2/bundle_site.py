#!/usr/bin/env python3
"""Copy site/ -> site_bundled/ with few files (claude.ai artifact limit ~500 files).

Lessons, films and images (WebP from tools/make_webp.py, else SVG) are packed into JSON bundles described by data/bundles.json:
  {"lessons":"data/lessons-bundle.json","films":"data/films-bundle.json",
   "img":{"map":{"img/s/x.webp":0,"img/x.webp":3,...},"files":["data/img-bundle-0.json",...]}}
The app loads the lesson/film bundle on first use and an image bundle when one of its images is shown.
Audio, news and everything else stay individual files. Run after build_site.py.
"""
import base64, json, os, re, shutil, glob

V = '/home/claude/shadow/v2'; S = V + '/site'; O = V + '/site_bundled'
IMG_MAX = {'s': 1_200_000, 'b': 3_000_000}  # bytes of JSON per image bundle: small art loads first and fast, large art on demand
SKIP_DATA = {'lessons', 'films', 'legacy-index.json', 'legacy-timing.json', 'bundles.json'}  # build inputs / bundled below


def link_or_copy(src, dst):
    try: os.link(src, dst)  # same disk: hard link (no 200 MB of audio duplicated)
    except OSError: shutil.copy2(src, dst)


def audio_refs():
    """audio files the app can actually request (timing, pronunciation, placement, word sprites); raw renders are left out"""
    txt = ''.join(open(S + '/data/' + f).read() for f in ('timing.json', 'pron.json', 'placement.json') if os.path.exists(S + '/data/' + f))
    refs = set(re.findall(r'audio/([\w.\-]+\.mp3)', txt))
    if os.path.exists(S + '/data/words.json'):
        refs |= {f'words-{v[2] if len(v) > 2 else 0}.mp3' for v in json.load(open(S + '/data/words.json')).values()}
    return refs


AUDIO = audio_refs()


def ignore(d, names):
    rel = os.path.relpath(d, S)
    if rel == 'audio': return [n for n in names if n not in AUDIO]
    if rel == 'data': return [n for n in names if n in SKIP_DATA]
    if rel == '.': return [n for n in names if n in ('lang', 'design-system.html')]
    if rel == 'img': return [n for n in names if n != 'ui']  # everything but the welcome art is bundled
    return []


def dump(obj, path):
    if os.path.exists(path): os.unlink(path)  # never write through a hard link into site/
    with open(path, 'w') as f: json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


if os.path.exists(O): shutil.rmtree(O)
shutil.copytree(S, O, copy_function=link_or_copy, ignore=ignore)

lessons = {os.path.basename(p)[:-5]: json.load(open(p)) for p in sorted(glob.glob(S + '/data/lessons/*.json'))}
films = {os.path.basename(p)[:-5]: json.load(open(p)) for p in sorted(glob.glob(S + '/data/films/*.json'))}
dump(lessons, O + '/data/lessons-bundle.json')
dump(films, O + '/data/films-bundle.json')

# image order follows likely use: each film's scenes together, then lessons in library order, then the rest
order = []
for f in json.load(open(S + '/data/films.json')):
    order += [p['img'] for p in f.get('parts', []) if p.get('img')]
for e in json.load(open(S + '/data/index.json')):
    if e.get('img'): order.append(e['img'])
order += ['img/' + os.path.basename(p) for p in sorted(glob.glob(S + '/img/*.svg'))]
seen, paths = set(), []
for p in order:
    if p not in seen and p.endswith('.svg') and os.path.exists(S + '/' + p): seen.add(p); paths.append(p)

files, cmap, cur, size = [], {}, {}, 2


def flush():
    global cur, size
    if not cur: return
    name = f'data/img-bundle-{len(files)}.json'; dump(cur, O + '/' + name); files.append(name); cur, size = {}, 2


for kind, pre in (('s', 'img/s/'), ('b', 'img/')):
    for p in paths:
        key = pre + os.path.basename(p)[:-4] + '.webp'
        if os.path.exists(S + '/' + key): v = 'data:image/webp;base64,' + base64.b64encode(open(S + '/' + key, 'rb').read()).decode()
        else: v = open(S + '/' + p, encoding='utf-8').read().strip()  # no WebP yet: the app strips the SVG filters
        n = len(json.dumps({key: v}, ensure_ascii=False).encode())
        if cur and size + n > IMG_MAX[kind]: flush()
        cmap[key] = len(files); cur[key] = v; size += n
    flush()

dump({'lessons': 'data/lessons-bundle.json', 'films': 'data/films-bundle.json', 'img': {'map': cmap, 'files': files}}, O + '/data/bundles.json')

# ---- LANG PACKS: one lesson bundle, one film bundle, audio joined in groups of 6 files ----
import subprocess, numpy as np, soundfile as sf
for lp in sorted(glob.glob(S + '/lang/*')):
    code = os.path.basename(lp); D0 = lp + '/data'; D1 = f'{O}/lang/{code}/data'; A1 = f'{O}/lang/{code}/audio'; os.makedirs(D1); os.makedirs(A1)
    for f in glob.glob(D0 + '/*.json') + glob.glob(D0 + '/*.txt'):
        if os.path.basename(f) not in ('bundles.json', 'timing.json'): link_or_copy(f, D1 + '/' + os.path.basename(f))
    for k in ('lessons', 'films'): dump({os.path.basename(p)[:-5]: json.load(open(p)) for p in sorted(glob.glob(f'{D0}/{k}/*.json'))}, f'{D1}/{k}-bundle.json')
    dump({'lessons': f'lang/{code}/data/lessons-bundle.json', 'films': f'lang/{code}/data/films-bundle.json'}, D1 + '/bundles.json')
    raw = open(D0 + '/timing.json').read(); T = json.loads(raw); fs = sorted(set(re.findall(r'audio/([\w.\-]+\.mp3)', raw))); mp = {}
    for g in range(0, len(fs), 6):
        out, pos = [], 0
        for f in fs[g:g + 6]:
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{lp}/audio/{f}', '-ac', '1', '-ar', '24000', '/tmp/_b.wav'], check=True)
            a, _ = sf.read('/tmp/_b.wav', dtype='float32'); mp['audio/' + f] = (f'audio/set-{g // 6:02d}.mp3', pos / 24000); out.append(a); pos += len(a)
        sf.write('/tmp/_c.wav', np.concatenate(out), 24000); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-b:a', '48k', f'{A1}/set-{g // 6:02d}.mp3'], check=True)
    def mv(o):
        if isinstance(o, dict):
            if 'file' in o and 'spans' in o: nf, off = mp[o['file']]; return {'file': nf, 'spans': [[round(s + off, 3), round(e + off, 3)] for s, e in o['spans']]}
            return {k: mv(v) for k, v in o.items()}
        return o
    dump(mv(T), D1 + '/timing.json')
    if os.path.exists(D1 + '/hanzi.json'):  # clips borrowed from lesson audio follow the joined files
        H = json.load(open(D1 + '/hanzi.json'))
        for c in (c for s in H.get('sets', []) for c in s['chars']):
            for x in [c, *c.get('words', [])]:
                if 'a' in x: nf, off = mp[x['a'][0]]; x['a'] = [nf, round(x['a'][1] + off, 3), round(x['a'][2] + off, 3)]
        dump(H, D1 + '/hanzi.json')
    for f in glob.glob(f'{lp}/audio/placement-*.mp3'): link_or_copy(f, A1 + '/' + os.path.basename(f))

# ---- EN SETS: lessons voiced after v3 are joined 8 per file, so the artifact stays under its file limit ----
KEEP = set(open(V + '/audio_keep.txt').read().split()) if os.path.exists(V + '/audio_keep.txt') else None
if KEEP:
    raw = open(O + '/data/timing.json').read(); T = json.loads(raw); fs = sorted(f for f in set(re.findall(r'audio/([\w.\-]+\.mp3)', raw)) if 'audio/' + f not in KEEP); mp = {}
    for g in range(0, len(fs), 8):
        out, pos, nm = [], 0, f'audio/en-set-{g // 8:02d}.mp3'
        for f in fs[g:g + 8]:
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{S}/audio/{f}', '-ac', '1', '-ar', '24000', '/tmp/_b.wav'], check=True)
            a, _ = sf.read('/tmp/_b.wav', dtype='float32'); mp['audio/' + f] = (nm, pos / 24000); out.append(a); pos += len(a); os.unlink(f'{O}/audio/{f}')
        sf.write('/tmp/_c.wav', np.concatenate(out), 24000); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-b:a', '48k', f'{O}/{nm}'], check=True)
    def mv2(o):
        if isinstance(o, dict):
            if 'file' in o and 'spans' in o:
                if o['file'] not in mp: return o
                nf, off = mp[o['file']]; return {'file': nf, 'spans': [[round(s + off, 3), round(e + off, 3)] for s, e in o['spans']]}
            return {k: mv2(v) for k, v in o.items()}
        return o
    dump(mv2(T), O + '/data/timing.json')

total = sum(len(fs) for _, _, fs in os.walk(O))
audio = len(os.listdir(O + '/audio')) if os.path.isdir(O + '/audio') else 0
print(f'{O}: {total} files ({audio} audio, {total - audio} other) · {len(lessons)} lessons, {len(films)} films, '
      f'{len(cmap)} images in {len(files)} bundles ({", ".join(str(round(os.path.getsize(O + "/" + f) / 1e6, 2)) + " MB" for f in files)})')
