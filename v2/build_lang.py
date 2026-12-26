"""python build_lang.py zh : lang/<code>/ (bản thảo) -> site/lang/<code>/data (app đọc). Giữ lại timing/audio đã có trong repo."""
import json,glob,os,re,sys,shutil
V=os.path.dirname(os.path.abspath(__file__));L=sys.argv[1];A=f'{V}/lang/{L}';O=f'{V}/site/lang/{L}/data';REPO=f'/home/claude/vocabgo/lang/{L}'
for d in('lessons','films'):
    shutil.rmtree(f'{O}/{d}',ignore_errors=True);os.makedirs(f'{O}/{d}')
HAN=re.compile(r'[\u3400-\u9fff]')
tp=f'{REPO}/data/timing.json';T=json.load(open(tp)) if os.path.exists(tp) else {}
sg=f'{V}/songs/out/{L}-timing.json'
for i,t in (json.load(open(sg)) if os.path.exists(sg) else {}).items():T[i]={**T.get(i,{}),**t}
WPS={'L1':1.6,'L2':1.9,'L3':2.3,'L4':2.6}
def dur(i,p,n,lv):
    for k,v in T.get(i,{}).items():
        if k!='phx' and p in v:return round(v[p]['spans'][-1][1]-v[p]['spans'][0][0])
    return round(n/(WPS.get(lv,2)*1.3)+2)
def nw(s):return len(HAN.findall(s)) if L in('zh','ja') else len(s.split())
def meta(d,film):
    lv=d['level'];P=[];tot=0
    for p in d['parts']:
        n=sum(nw(s['en']) for s in p['sentences']);x=dur(d['id'],p['id'],n,lv);tot+=x
        P.append({k:v for k,v in{'id':p['id'],'title':p.get('title',''),'title_vi':p.get('title_vi',''),'img':p.get('img') if film else None,'duration_sec':x}.items() if v is not None})
    m={k:d[k] for k in('id','level','cefr','strand','family','topic','title','title_vi','summary_vi') if k in d}
    m.update(img=d.get('img') or P[0].get('img'),duration_sec=tot,n_sentences=sum(len(p['sentences']) for p in d['parts']),parts=P,voices=[k for k in T.get(d['id'],{}) if k!='phx'])
    if film:m.update(kind='film',genre=d.get('genre',''),speakers=d.get('speakers',[]))
    return m
W=lambda o,f:json.dump(o,open(f'{O}/{f}','w'),ensure_ascii=False,separators=(',',':'))
idx=[];fl=[]
for p in sorted(glob.glob(A+'/lessons/*.json')):d=json.load(open(p));idx.append(meta(d,0));W(d,f"lessons/{d['id']}.json")
for p in sorted(glob.glob(A+'/films/*.json')):d=json.load(open(p));fl.append(meta(d,1));W(d,f"films/{d['id']}.json")
W(idx,'index.json');W(fl,'films.json');W({'bundled':False},'bundles.json');W(T,'timing.json');W({},'words.json')
W(json.load(open(A+'/placement.json')) if os.path.exists(A+'/placement.json') else {},'placement.json')
u=json.load(open(A+'/pron.json')) if os.path.exists(A+'/pron.json') else {'units':[]};W(u,'pron.json')
W({'levels':[],'roadmap':{'levels':[]}},'curriculum.json')
if L=='zh':
    from pypinyin import pinyin,Style
    import tarfile
    rd=lambda f,e:json.load(open(f'{A}/{f}')) if os.path.exists(f'{A}/{f}') else e
    t3=lambda c:pinyin(c,style=Style.TONE3,neutral_tone_with_five=True)[0][0]
    # bảng âm: mọi chữ GB2312 cộng mọi chữ có trong bài, phim, phát âm, chữ Hán, bài kiểm tra
    used=set(HAN.findall(''.join(open(f).read() for f in glob.glob(A+'/lessons/*.json')+glob.glob(A+'/films/*.json')+glob.glob(A+'/*.json'))))
    gb={chr(c) for c in range(0x4e00,0x9fa6) if len(chr(c).encode('gb2312','ignore'))==2}
    W({c:t3(c) for c in sorted(gb|used) if re.search('[a-z]',t3(c))},'chars.json')
    W(rd('path.json',{}),'path.json')
    H=rd('hanzi.json',{'sets':[]})
    # tiếng cho chữ và từ: tệp riêng hanzi-Hxx nếu có (thứ tự: chữ, từ 1, từ 2 của từng chữ), không thì mượn đúng từ đó trong bài học
    say={}
    for f in sorted(glob.glob(A+'/lessons/*.json')):
        d=json.load(open(f));t=T.get(d['id'],{})
        for k,p in enumerate(d.get('phrases',[])):
            if 'phx' in t and k*2<len(t['phx']['spans']):say.setdefault(p['w'],[t['phx']['file'],*t['phx']['spans'][k*2]])
        for v,parts in t.items():
            if v in('phx','song'):continue
            for p in d['parts']:
                for j,x in enumerate(p['sentences']):
                    w=''.join(HAN.findall(x['en']))
                    if p['id'] in parts and w and j<len(parts[p['id']]['spans']):say.setdefault(w,[parts[p['id']]['file'],*parts[p['id']]['spans'][j]])
    mark=lambda c:pinyin(c,style=Style.TONE)[0][0]
    for s in H['sets']:
        own=next((v['items'] for v in T.get('hanzi-'+s['id'],{}).values() if 'items' in v),None)
        for n,c in enumerate(s['chars']):
            for j,x in enumerate([c,*c['words'][:2]]):
                w=x.get('w') or x['c'];q=own and len(own['spans'])>n*3+j and n*3+j not in own.get('bad',[]) and [own['file'],*own['spans'][n*3+j]] or say.get(w)
                if q:x['a']=q
            if 'a' not in c and mark(c['c'])!=c['py']:c['x']=1 # chữ nhiều âm: giọng máy đọc riêng một chữ dễ sai
    W(H,'hanzi.json')
    # nét chữ: npm hanzi-writer-data 2.0.1 (Make Me a Hanzi, Arphic Public License)
    need=list(dict.fromkeys([c['c'] for s in H['sets'] for c in s['chars']]+[x['example'] for k in('strokes','rules_vi') for x in H.get('basics',{}).get(k,[])]))
    S={}
    with tarfile.open(V+'/tools/vendor/hanzi-writer-data-2.0.1.tgz') as z:
        rf=lambda n:z.extractfile('package/'+n).read()
        names=set(z.getnames())
        for c in need:
            if f'package/{c}.json' not in names:print('thiếu nét',c);continue
            j=json.loads(rf(c+'.json'));S[c]={'s':[re.sub(r'\s*([A-Z])\s*',r'\1',x) for x in j['strokes']],'m':[[v for pt in m for v in pt] for m in j['medians']]}
        open(O+'/strokes-LICENSE-ARPHICPL.txt','wb').write(rf('ARPHICPL.TXT'))
    W(S,'strokes.json')
    open(O+'/strokes-NOTICE.txt','w').write("""strokes.json: Chinese character stroke data.
Source: npm package hanzi-writer-data 2.0.1 (https://github.com/chanind/hanzi-writer-data), derived from
Make Me a Hanzi (https://github.com/skishore/makemeahanzi), which extracted it from fonts by Arphic Technology Co., Ltd.
Licence: Arphic Public License, full text in strokes-LICENSE-ARPHICPL.txt. This file stays under the same licence.
Changes: only the characters used by this app were kept; whitespace removed; medians flattened to [x,y,x,y,...]. Shapes and stroke order unchanged.
""")
    have={e['id'] for e in idx};pi=[i for v in rd('path.json',{}).values() for g in v for i in g['items']]
    aud=[x for s in H['sets'] for c in s['chars'] for x in [c,*c['words']]]
    print('chữ',sum(len(s['chars']) for s in H['sets']),'nét',len(S),'có giọng thật',sum('a' in x for x in aud),'/',len(aud),'| lộ trình',len(pi),'mục, chưa có tệp',[i for i in pi if ':' not in i and i not in have][:9],'| ngoài lộ trình',[i for i in have if i not in pi])
print(L,len(idx),'bài',len(fl),'phim',len(u['units']),'bài phát âm',sum(1 for e in idx+fl if e['voices']),'có giọng')
