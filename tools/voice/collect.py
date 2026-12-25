"""Merge the shards' output into the site. python collect.py <lang>"""
import json,glob,os,shutil,sys
L=sys.argv[1];B='.' if L=='en' else f'lang/{L}';tp=f'{B}/data/timing.json';T=json.load(open(tp)) if os.path.exists(tp) else {}
os.makedirs(f'{B}/audio',exist_ok=True);n=0
for f in glob.glob('in/**/*.timing.json',recursive=True): T.update(json.load(open(f)));n+=1
for f in glob.glob('in/**/audio/*.mp3',recursive=True): shutil.copy2(f,f'{B}/audio/'+os.path.basename(f))
json.dump(T,open(tp,'w'),ensure_ascii=False,separators=(',',':'))
def dur(i,p):
    for k,v in T.get(i,{}).items():
        if k!='phx' and p in v:return v[p]['spans'][-1][1]-v[p]['spans'][0][0]
for name in('index','films'):
    q=f'{B}/data/{name}.json'
    if not os.path.exists(q):continue
    I=json.load(open(q))
    for e in I:
        if e['id'] not in T:continue
        e['voices']=[k for k in T[e['id']] if k!='phx'];tot=0
        for p in e.get('parts',[]):
            d=dur(e['id'],p['id'])
            if d:p['duration_sec']=round(d);tot+=d
        if tot:e['duration_sec']=round(tot)
    json.dump(I,open(q,'w'),ensure_ascii=False,separators=(',',':'))
print('merged',n)
