"""Bài hát và thơ -> site/data (Anh) và lang/zh/lessons (Trung) + nhạc, mốc giờ. Chạy sau build_site.py và trước build_lang.py zh."""
import json,glob,os,shutil,subprocess,sys
V=os.path.dirname(os.path.abspath(__file__));S=V+'/site';SG=json.load(open(V+'/songs/out/songs.json'))
P=V+'/songs/out/poems.json'
if os.path.exists(P):SG.update(json.load(open(P)))
dur=lambda f:float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
ix=json.load(open(S+'/data/index.json'));ix=[e for e in ix if e.get('strand')!='song'];tm=json.load(open(S+'/data/timing.json'));zt=f'{V}/songs/out/zh-timing.json';ZT={}
for f in sorted(glob.glob(V+'/songs/content/*.json')):
    d=json.load(open(f));i=d['id'];zh=i.startswith('zh-');mp=f'{V}/songs/out/{i}.mp3'
    if not os.path.exists(mp):print('chưa có nhạc',i);continue
    sp=SG[i]['spans'];n=0;T={}
    for p in d['parts']:T[p['id']]={'file':f'audio/{i}.mp3','spans':sp[n:n+len(p['sentences'])]};n+=len(p['sentences'])
    assert n==len(sp),(i,n,len(sp))
    A=f'{S}/lang/zh/audio' if zh else f'{S}/audio';os.makedirs(A,exist_ok=True);shutil.copy2(mp,A)
    if zh:
        json.dump(d,open(f'{V}/lang/zh/lessons/{i}.json','w'),ensure_ascii=False,indent=1);ZT[i]={'song':T};continue
    json.dump(d,open(f'{S}/data/lessons/{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    tm[i]={**{k:v for k,v in tm.get(i,{}).items()},'song':T}
    ix.append({**{k:d.get(k) for k in('id','level','cefr','strand','topic','title','title_vi','summary_vi','img')},'duration_sec':round(dur(mp)),'word_count':sum(len(s['en'].split()) for p in d['parts'] for s in p['sentences']),'n_sentences':n,'parts':[{'id':p['id'],'title':p['title'],'title_vi':p['title_vi'],'duration_sec':round(T[p['id']]['spans'][-1][1]-T[p['id']]['spans'][0][0])} for p in d['parts']],'voices':['song']})
json.dump(ix,open(S+'/data/index.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(tm,open(S+'/data/timing.json','w'),separators=(',',':'));json.dump(ZT,open(zt,'w'))
print('bài hát',sum(e['strand']=='song' for e in ix),'Anh,',len(ZT),'Trung')
