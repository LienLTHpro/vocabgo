"""Giong doc co cam xuc (Qwen3-TTS, giong tu thiet ke). python gen2.py <shard> <shards> [loc]
Doc data/lessons, data/films, data/news; bo qua bai da co khoa 'v2' trong data/voice2.json. Moi cau duoc may nghe lai, sai thi doc lai."""
import json,os,sys,glob,re,time,subprocess,zlib,numpy as np,soundfile as sf,torch,sherpa_onnx
from difflib import SequenceMatcher as SM
from qwen_tts import Qwen3TTSModel
SH,N=int(sys.argv[1]),int(sys.argv[2]);FILT=sys.argv[3] if len(sys.argv)>3 else 'all';MODEL=os.environ.get('VOICE_MODEL','1.7B-Base');T0=time.time();LIMIT=5.2*3600
ZH=os.environ.get('VOICE_LANG')=='zh';RT='lang/zh/' if ZH else '';C=json.load(open('tools/voice/cast_design.json'));DONE=set(json.load(open(RT+'data/voice2.json'))) if os.path.exists(RT+'data/voice2.json') else set()
TEMPO={'L1':.84,'L2':.9,'L3':.96} if ZH else {'L1':.88,'L2':.93,'L3':.98}
HAN=re.compile(r'[\u4e00-\u9fff]')
if ZH:
    from pypinyin import lazy_pinyin
ALT=FILT.startswith('alt:');FILT=FILT[4:] if ALT else FILT;TM=json.load(open(RT+'data/timing.json')) if ALT else {}
jobs=[]
for kind,pat in(('news','data/news/news-*.json'),('film','data/films/*.json'),('lesson','data/lessons/*.json')):
    for p in glob.glob(RT+pat):
        i=os.path.basename(p)[:-5]
        if not ALT and i in DONE:continue
        L=json.load(open(p))
        if ALT and (i not in DONE or 'heart' not in TM.get(i,{}) or 'alt' in TM[i] or L.get('strand')=='song'):continue
        F=FILT.split(',')
        if FILT!='all' and kind not in F and not (kind=='lesson' and L['level'] in F):continue
        if L.get('strand')=='song' and kind=='lesson':pass
        w=sum((len(s['en'])/1.6 if ZH else len(s['en'].split())) for q in L['parts'] for s in q['sentences'])+sum(len((q.get('example') or '').split())+3 for q in L.get('phrases',[]))
        jobs.append((w,i,L))
jobs.sort(key=lambda j:(-j[0],j[1]));bins=[[0,[]] for _ in range(N)]
for j in jobs:
    b=min(bins,key=lambda b:b[0]);b[0]+=j[0];b[1].append(j)
PR={'L3':0,'L4':1,'L2':2,'L1':3,'L5':4,'L6':5}
mine=sorted(bins[SH][1],key=lambda j:PR.get(j[2]['level'],9));print(len(jobs),'bai cho,',len(mine),'o day',flush=True)
if not mine:sys.exit()
torch.manual_seed(11+SH);m=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-'+MODEL,device_map='cpu',dtype=torch.float32);P={}
A='nghe-lai/';rec=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=A+'model.int8.onnx',tokens=A+'tokens.txt',language='zh' if ZH else 'en',use_itn=False,num_threads=2)
nrm=lambda s:lazy_pinyin(''.join(HAN.findall(s))) if ZH else re.sub(r'[^a-z ]','',s.lower().replace('-',' ')).split()
def hear(a,sr):
    st=rec.create_stream();z=np.zeros(int(sr*.15),np.float32);st.accept_waveform(sr,np.concatenate([z,a,z]));rec.decode_stream(st);return st.result.text
def trim(a,sr):
    e=np.where(np.abs(a)>.01)[0];return a[max(0,e[0]-int(.03*sr)):e[-1]+int(.09*sr)] if len(e) else a
INS={'nar_f':('Serena','讲故事的语气，亲切自然，有起伏，吐字清楚'),'nar_m':('Dylan','讲故事的语气，亲切自然，有起伏，吐字清楚'),'woman':('Vivian','日常对话，自然活泼，吐字清楚'),'man':('Dylan','日常对话，自然活泼，吐字清楚'),'girl':('Vivian','活泼开心的年轻女孩'),'boy':('Dylan','活泼有趣的年轻人'),'granny':('Serena','慈祥温和的老奶奶，语速慢'),'grandpa':('Uncle_Fu','温和风趣的老爷爷'),'boss_f':('Serena','稳重从容'),'boss_m':('Uncle_Fu','稳重从容')}
def one(v,t,tempo):
    if v not in P and not ZH:P[v]=m.create_voice_clone_prompt(ref_audio=f'tools/voice/refs/ref-{v}.wav',ref_text=C[v][2])
    best=(-1,None);sr=24000
    for k in range(4):
        w,sr=(m.generate_custom_voice(text=t,language='Chinese',speaker=INS[v][0],instruct=INS[v][1]) if ZH else m.generate_voice_clone(text=t,language='English',voice_clone_prompt=P[v]));a=trim(np.asarray(w[0],np.float32),sr)
        x,y=nrm(t),nrm(hear(a,sr));q=SM(None,''.join(x),''.join(y)).ratio();wps=len(x)/max(.2,len(a)/sr)
        if len(x)>4 and not (1.8 if ZH else 1.3)<wps<(7.5 if ZH else 5.2):q-=.3
        if q>best[0]:best=(q,a)
        if q>=.93:break
    a=best[1];r=np.sqrt(np.mean(a**2)) or .05;a=np.clip(a*min(4,.085/r),-.97,.97)
    if tempo!=1:
        sf.write('s.wav',a,sr);subprocess.run(['ffmpeg','-loglevel','error','-y','-i','s.wav','-af',f'atempo={tempo}','s2.wav'],check=True);a,_=sf.read('s2.wav',dtype='float32')
    return a,sr,best[0]
def cast(L):
    cm={};use=set()
    for s in L.get('speakers',[]):
        f=s.get('gender','f')[:1]=='f';age=s.get('age','adult')
        if s['id']=='N' or len(L['speakers'])==1:cm[s['id']]='nar_f' if f else 'nar_m';use.add(cm[s['id']]);continue
        o=(['girl'] if age in('child','young') else ['granny'] if age=='old' else [])+['woman','boss_f','nar_f','girl','granny'] if f else (['boy'] if age in('child','young') else ['grandpa'] if age=='old' else [])+['man','boss_m','nar_m','boy','grandpa']
        cm[s['id']]=next((v for v in o if v not in use),o[0]);use.add(cm[s['id']])
    return cm
SFX='alt' if ALT else 'v2'
os.makedirs('out/audio',exist_ok=True)
for w,i,L in mine:
    if time.time()-T0>LIMIT:print('het gio, de lan sau');break
    try:
        news=i.startswith('news-');multi=len({s.get('speaker') for p in L['parts'] for s in p['sentences']})>1;cm=cast(L);sg=L.get('strand')=='song';tp=TEMPO.get(L['level'],1)
        main='nar_m' if news and zlib.crc32(i.encode())%2 else 'nar_f'
        if news or not cm:cm={k:main for k in list(cm)+['N']}
        if ALT:
            main='nar_f' if next(iter(cm.values()),main).startswith(('nar_m','man','boy','grandpa','boss_m')) else 'nar_m';cm={k:main for k in list(cm)+['N']}
        key='alt' if ALT else 'cast' if multi else 'heart';out=[];pos=0;R={};px=[];sr=24000;low=[]
        def add(a,g):
            global pos
            s=pos/sr;out.append(a);pos+=len(a);e=pos/sr;z=np.zeros(int(sr*g),np.float32);out.append(z);pos+=len(z);return [round(s,3),round(e,3)]
        for p in L['parts']:
            S=[];prev=None
            for s in p['sentences']:
                a,sr,q=one(cm.get(s.get('speaker'),main),s['en'],tp);S.append(add(a,.38 if multi else .42))
                if q<.85:low.append([round(q,2),s['en']])
            R[p['id']]={'file':f'audio/{i}-{SFX}.mp3','spans':S}
        for q in [] if ALT else L.get('phrases',[]):
            for t in(q['w'],q.get('example') or q['w']):a,sr,_=one('nar_f',t if re.search(r'[.?!。？！]$',t) else t+('。' if ZH else '.'),.95);px.append(add(a,.35))
        sf.write('t.wav',np.concatenate(out),sr);subprocess.run(['ffmpeg','-loglevel','error','-y','-i','t.wav','-ac','1','-b:a','64k',f'out/audio/{i}-{SFX}.mp3'],check=True)
        G=lambda v:'m' if v.startswith(('nar_m','man','boy','grandpa','boss_m')) else 'f'
        R['g']='x' if multi and not ALT else G(next(iter(cm.values()),main))
        o={key:R}
        if px:o['phx']={'file':f'audio/{i}-v2.mp3','spans':px}
        json.dump({i:o},open(f'out/{i}.timing.json','w'));print(i,'ok',round(pos/sr),'s, da chay',round((time.time()-T0)/60),'phut',low,flush=True)
    except Exception as e:print(i,'ERR',repr(e)[:300],flush=True)
