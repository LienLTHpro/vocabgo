"""Gop giong moi vao app: thay am thanh cu, ghi danh sach da xong vao data/voice2.json"""
import json,glob,os,shutil,sys
if len(sys.argv)>1 and sys.argv[1]=='zh':
    for a in glob.glob('in'):os.path.exists('lang/zh/in') or os.rename(a,'lang/zh/in')
    os.chdir('lang/zh')
T=json.load(open('data/timing.json'));D=set(json.load(open('data/voice2.json'))) if os.path.exists('data/voice2.json') else set();n=0
for f in glob.glob('in/**/audio/*.mp3',recursive=True):shutil.copy2(f,'audio/'+os.path.basename(f))
for f in glob.glob('in/**/*.timing.json',recursive=True):
    for i,t in json.load(open(f)).items():
        if 'alt' in t:
            if os.path.exists(f'audio/{i}-alt.mp3') and i in T:T[i]['alt']=t['alt'];n+=1
            continue
        if not os.path.exists(f'audio/{i}-v2.mp3'):continue
        keep={k:v for k,v in T.get(i,{}).items() if k=='song'};T[i]={**keep,**t};D.add(i);n+=1
json.dump(T,open('data/timing.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(sorted(D),open('data/voice2.json','w'))
import re
use=set(re.findall(r'audio/([\w.\-]+\.mp3)',''.join(open('data/'+f).read() for f in('timing.json','pron.json','placement.json') if os.path.exists('data/'+f))))|{f for f in os.listdir('audio') if f.startswith('words-')}
for f in os.listdir('audio'):
    if f not in use:os.remove('audio/'+f)
for name in('index','films'):
    I=json.load(open(f'data/{name}.json'))
    for e in I:
        if e['id'] not in D:continue
        t=T[e['id']];e['voices']=[k for k in t if k!='phx'];v=t.get('song') or t.get('cast') or t.get('heart')
        for p in e['parts']:
            if p['id'] in v:p['duration_sec']=round(v[p['id']]['spans'][-1][1]-v[p['id']]['spans'][0][0])
        e['duration_sec']=sum(p['duration_sec'] for p in e['parts'])
    json.dump(I,open(f'data/{name}.json','w'),ensure_ascii=False,separators=(',',':'))
print('gop',n);shutil.rmtree('in',ignore_errors=True)
