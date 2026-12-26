import json,sys
sys.argv=['x']; exec(open('/home/claude/shadow/v2/gen_v2.py').read().split('def claim')[0])
P=json.load(open(SITE+'/data/pron.json'))
import os
T=json.load(open(TD+'/_pron_partial.json')) if os.path.exists(TD+'/_pron_partial.json') else {}
save=lambda: json.dump(T,open(TD+'/_pron_partial.json','w'))
for u in P['units']:
    if 'pron-'+u['id'] in T: continue
    items=[(it['text'],'af_heart') for it in u['items']]
    if u.get('passage'):
        import re
        for s in re.split(r'(?<=[.!?])\s+',u['passage']['en'].strip()):
            if s: items.append((s,'af_heart'))
    f=f"audio/pron-{u['id']}.mp3"; T['pron-'+u['id']]={'heart':{'items':{'file':f,'spans':render(items,f,.9,gap=.5)}}}
    save(); print(u['id'],flush=True)
f='audio/pron-tricky.mp3'; T['tricky']={'heart':{'items':{'file':f,'spans':render([(t['w'],'af_heart') for t in P['tricky']],f,.9,gap=.4)}}}
PL=json.load(open(SITE+'/data/placement.json'))
for s in PL['shadowing']:
    wpm={'A2':.92,'B1':1.0,'B2':1.05}.get(s['level'],1.0)
    T['placement-'+s['id']]={'heart':{'items':{'file':s['audio'],'spans':render([(s['text'],'af_heart')],s['audio'],wpm)}}}
for c in PL['listening']:
    gm={x['id']:('af_heart' if x.get('gender','f').startswith('f') else 'am_michael') for x in c.get('speakers',[])}
    T['placement-'+c['id']]={'cast':{'items':{'file':c['audio'],'spans':render([(l['en'],gm.get(l['speaker'],'af_heart')) for l in c['lines']],c['audio'],1.0)}}}
json.dump(T,open(TD+'/_pron.json','w')); print('DONE')
