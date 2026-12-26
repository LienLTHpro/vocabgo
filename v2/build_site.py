import json,glob,os,shutil
V='/home/claude/shadow/v2'; S=V+'/site'
ORDER={'L1':1,'L2':2,'L3':3,'L4':4,'L5':5,'L6':6}
idx=[]; timing=json.load(open(S+'/data/legacy-timing.json'))
if os.path.exists(V+'/timing/_pron.json'): timing.update(json.load(open(V+'/timing/_pron.json')))
for p in sorted(glob.glob(V+'/content/*.json')):
    L=json.load(open(p)); lid=L['id']
    json.dump(L,open(f'{S}/data/lessons/{lid}.json','w'),ensure_ascii=False)
    mf=f'{V}/timing/{lid}.merged.json'; tf=mf if os.path.exists(mf) else f'{V}/timing/{lid}.json'; T=json.load(open(tf))[lid] if os.path.exists(tf) else {}
    if T: timing[lid]=T
    voices=[k for k in ('heart','michael','cast') if k in T]
    parts=[]
    for pt in L['parts']:
        d=0
        for k in voices:
            if pt['id'] in T[k]: d=round(T[k][pt['id']]['spans'][-1][1]); break
        if not d: d=round(sum(len(s['en'].split()) for s in pt['sentences'])/2.2)
        parts.append({'id':pt['id'],'title':pt.get('title',''),'title_vi':pt.get('title_vi',''),'duration_sec':d})
    sents=[s for pt in L['parts'] for s in pt['sentences']]
    idx.append({'id':lid,'level':L['level'],'cefr':L.get('cefr'),'strand':L['strand'],'topic':L.get('topic'),'title':L['title'],
      'title_vi':L.get('title_vi'),'summary_vi':L.get('summary_vi'),'img':f'img/{lid}.svg','duration_sec':sum(x['duration_sec'] for x in parts),
      'word_count':sum(len(s['en'].split()) for s in sents),'n_sentences':len(sents),'parts':parts,'voices':voices})
    if os.path.exists(f'{V}/img/{lid}.svg'): shutil.copy(f'{V}/img/{lid}.svg',f'{S}/img/{lid}.svg')
for f in glob.glob(V+'/img/legacy-*.svg'): shutil.copy(f,S+'/img/')
first=json.load(open('/home/claude/shadow/plan/curriculum.json'))['first_batch']
rank={x['id']:i for i,x in enumerate(first)}
idx.sort(key=lambda x:(ORDER[x['level']],rank.get(x['id'],999)))
leg=json.load(open(S+'/data/legacy-index.json'))
allidx=idx+leg
json.dump(allidx,open(S+'/data/index.json','w'),ensure_ascii=False)
# ---- films: kind "film", 6 scenes (parts) each with its own illustration; timing voiceKey "cast" ----
os.makedirs(S+'/data/films',exist_ok=True)
films=[]
for p in sorted(glob.glob(V+'/films/film-*.json')):
    F=json.load(open(p)); fid=F['id']
    json.dump(F,open(f'{S}/data/films/{fid}.json','w'),ensure_ascii=False)
    mf=f'{V}/timing/{fid}.merged.json'; tf=mf if os.path.exists(mf) else f'{V}/timing/{fid}.json'
    T=(json.load(open(tf)).get(fid) or {}) if os.path.exists(tf) else {}
    if T: timing[fid]=T
    voices=[k for k in ('cast','heart','michael') if k in T]
    parts=[]
    for pt in F['parts']:
        d=0
        for k in voices:
            if pt['id'] in T[k] and T[k][pt['id']].get('spans'): d=round(T[k][pt['id']]['spans'][-1][1]); break
        if not d: d=round(sum(len(s['en'].split()) for s in pt['sentences'])/2.2+len(pt['sentences'])*0.45)
        img=pt.get('img') or f'img/{fid}-{pt["id"]}.svg'
        if os.path.exists(V+'/'+img): shutil.copy(V+'/'+img,S+'/'+img)
        parts.append({'id':pt['id'],'title':pt.get('title',''),'title_vi':pt.get('title_vi',''),'duration_sec':d,'img':img})
    sents=[s for pt in F['parts'] for s in pt['sentences']]
    films.append({'id':fid,'kind':'film','strand':'film','level':F['level'],'cefr':F.get('cefr'),'genre':F.get('genre',''),'title':F['title'],
      'title_vi':F.get('title_vi'),'summary_vi':F.get('summary_vi'),'img':parts[0]['img'] if parts else f'img/{fid}-s1.svg',
      'duration_sec':sum(x['duration_sec'] for x in parts),'word_count':sum(len(s['en'].split()) for s in sents),'n_sentences':len(sents),
      'speakers':[{k:v for k,v in sp.items() if k in ('id','name','gender','age')} for sp in F.get('speakers',[])],'parts':parts,'voices':voices})
films.sort(key=lambda x:(ORDER[x['level']],x['id']))
json.dump(films,open(S+'/data/films.json','w'),ensure_ascii=False)
# unbundled site: a stub so the app can probe for bundles without a 404 (bundle_site.py overwrites it)
json.dump({'bundled':False},open(S+'/data/bundles.json','w'))
json.dump(timing,open(S+'/data/timing.json','w'),separators=(',',':'))
# giọng đọc tạo trên GitHub: lấy từ bản repo
REPO='/home/claude/vocabgo'
import re,subprocess
if os.path.exists(REPO+'/data/timing.json'):
    RT=json.load(open(REPO+'/data/timing.json'))
    V2=set(json.load(open(REPO+'/data/voice2.json'))) if os.path.exists(REPO+'/data/voice2.json') else set()
    for i,t in RT.items():
        if i in V2 or i not in timing or not any(k!='phx' for k in timing[i]): timing[i]=t
    for f in set(re.findall(r'audio/([\w.\-]+\.mp3)',json.dumps(timing))):
        if not os.path.exists(f'{S}/audio/{f}') and os.path.exists(f'{REPO}/audio/{f}'): shutil.copy2(f'{REPO}/audio/{f}',f'{S}/audio/{f}')
    json.dump(timing,open(S+'/data/timing.json','w'),separators=(',',':'))
    for name in ('index','films'):
        A=json.load(open(f'{S}/data/{name}.json'))
        for e in A:
            t={k:v for k,v in timing.get(e['id'],{}).items() if k!='phx'}
            if not t or (e['voices'] and e['id'] not in V2): continue
            e['voices']=list(t); v=next(iter(t.values()))
            for pt in e['parts']:
                if pt['id'] in v: pt['duration_sec']=round(v[pt['id']]['spans'][-1][1]-v[pt['id']]['spans'][0][0])
            e['duration_sec']=sum(pt['duration_sec'] for pt in e['parts'])
        json.dump(A,open(f'{S}/data/{name}.json','w'),ensure_ascii=False)
        if name=='index': idx=[e for e in A if not e['id'].startswith('legacy')]
        else: films=A
print(len(films),'films,',sum(1 for x in films if x['voices']),'with audio;',len(allidx),'lessons;',sum(1 for x in idx if x['voices']),'with audio')

subprocess.run(['python3',V+'/apply_overrides.py'],check=True)
subprocess.run(['python3',V+'/tools/make_webp.py'],check=True) # tranh WebP cho iPhone
