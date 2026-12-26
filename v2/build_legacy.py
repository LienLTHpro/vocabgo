import json, shutil, os
S='/home/claude/shadow'; D=S+'/v2/site'
L=json.load(open(S+'/lessons.json')); T=json.load(open(S+'/site/data/timing.json'))
VK={'af_heart':'heart','am_michael':'michael'}
LV={'A1':'L1','A2':'L2','B1':'L3','B2':'L4'}
STR={'work':'work','money':'news','city':'life'}
idx=[]; timing={}
for l in L:
    lid='legacy-'+l['id']
    sents=[{'en':s['en'],'vi':s['vi'],'speaker':'N'} for s in l['sentences']]
    les={'id':lid,'level':('L1' if l['id'].endswith('-s') else 'L2'),'cefr':('A1' if l['id'].endswith('-s') else 'A2'),'strand':STR.get(l['topic'],'life'),'topic':l['topic'],
         'title':l['title'],'title_vi':l['title_vi'],'summary_vi':l['message_vi'],'message_vi':l['message_vi'],
         'speakers':[{'id':'N','name':'Narrator','gender':'f'}],
         'parts':[{'id':'p1','title':l['title'],'title_vi':l['title_vi'],'sentences':sents}],
         'phrases':[{'w':v['w'],'vi':v['vi'],'note':v['note']} for v in l['vocab']],
         'legacy':True,'originality':'original'}
    json.dump(les,open(f'{D}/data/lessons/{lid}.json','w'),ensure_ascii=False)
    timing[lid]={}
    tl=T.get(l['id'],{})
    for v,k in VK.items():
        if v in tl:
            f=f"audio/{l['id']}-{v}.mp3"
            if not os.path.exists(f'{D}/{f}'): shutil.copy(f'{S}/site/{f}',f'{D}/{f}')
            timing[lid][k]={'p1':{'file':f,'spans':tl[v]}}
    dur=max((sp[-1][1] for sp in tl.values()),default=0) if tl else 0
    idx.append({'id':lid,'level':les['level'],'cefr':les['cefr'],'strand':les['strand'],'topic':l['topic'],'title':l['title'],
      'title_vi':l['title_vi'],'summary_vi':l['message_vi'],'img':f"img/legacy-{l['topic']}.svg",'duration_sec':round(dur),
      'word_count':sum(len(s['en'].split()) for s in sents),'n_sentences':len(sents),
      'parts':[{'id':'p1','title':l['title'],'title_vi':l['title_vi'],'duration_sec':round(dur)}],
      'voices':[VK[v] for v in VK if v in tl],'legacy':True})
json.dump(idx,open(f'{D}/data/legacy-index.json','w'),ensure_ascii=False)
json.dump(timing,open(f'{D}/data/legacy-timing.json','w'))
for f in ['words.json']: shutil.copy(f'{S}/site/data/{f}',f'{D}/data/{f}')
for f in os.listdir(S+'/site/audio'):
    if f.startswith('words-'): shutil.copy(f'{S}/site/audio/{f}',f'{D}/audio/{f}')
shutil.copy(S+'/plan/curriculum.json',D+'/data/curriculum.json')
print(len(idx), json.dumps(timing['legacy-hello-s'])[:200])
