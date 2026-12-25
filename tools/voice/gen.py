"""Voice generator, runs on GitHub Actions. python gen.py <lang> <shard> <shards>
Finds lessons/films/pronunciation units without audio, renders one MP3 per lesson + a timing fragment in out/."""
import json,os,sys,glob,subprocess,re,numpy as np,soundfile as sf
LANG,SH,N=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
ROOT=os.getcwd(); BASE=ROOT if LANG=='en' else f'{ROOT}/lang/{LANG}'
CFG=json.load(open(f'{ROOT}/tools/voice/voices.json'))[LANG]; SR=24000
from kokoro_onnx import Kokoro
k=Kokoro('model/kokoro.onnx','model/voices.bin',**({'vocab_config':'model/config.json'} if CFG.get('vocab') else {}))
g2p=None
if CFG['g2p']=='zh':
    from misaki import zh; g2p=zh.ZHG2P(version=CFG.get('zh_version'))
def tts(t,v,s):
    if g2p:
        ph,_=g2p(t); a,_=k.create(ph,voice=v,speed=s,is_phonemes=True)
    else: a,_=k.create(t,voice=v,speed=s,lang=CFG['voices'].get(v,CFG['lang']))
    return a.astype(np.float32)
z=lambda s:np.zeros(int(SR*s),np.float32)
def cast(les):
    f=list(CFG['cast_f']);m=list(CFG['cast_m']);cm={};nar=any(s['id']=='N' for s in les.get('speakers',[]));first=True
    for sp in les.get('speakers',[]):
        fem=sp.get('gender','f')[:1]=='f'
        if sp['id']=='N': cm['N']=CFG['main_f'] if fem else CFG['main_m'];continue
        if fem and first and not nar: cm[sp['id']]=CFG['main_f'];first=False;continue
        pool=f if fem else m; cm[sp['id']]=pool.pop(0) if pool else (CFG['cast_f'] if fem else CFG['cast_m'])[-1]
    return cm
def build(groups,out):
    """groups: [(partId,[(text,voice)],speed,gap)] -> one mp3, absolute spans"""
    A=[];pos=0;R={}
    for pid,items,sp,gap in groups:
        A.append(z(.25));pos+=len(A[-1]);S=[]
        for t,v in items:
            a=tts(t,v,sp);S.append([round(pos/SR,3),round((pos+len(a))/SR,3)]);A+=[a,z(gap)];pos+=len(a)+int(SR*gap)
        R[pid]={'file':out,'spans':S}
    os.makedirs('out/audio',exist_ok=True);sf.write('_t.wav',np.concatenate(A),SR)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','_t.wav','-ac','1','-b:a','48k','out/'+out],check=True);return R
tp=f'{BASE}/data/timing.json';T=json.load(open(tp)) if os.path.exists(tp) else {}
jobs=[]
for p in sorted(glob.glob(f'{BASE}/data/lessons/*.json')+glob.glob(f'{BASE}/data/films/*.json')):
    i=os.path.basename(p)[:-5]
    if i.startswith('legacy-') or (i in T and any(x!='phx' for x in T[i])):continue
    jobs.append((os.path.getsize(p),'lesson',i,p))
pp=f'{BASE}/data/pron.json'
if os.path.exists(pp):
    P=json.load(open(pp))
    for u in P.get('units',[]):
        if 'pron-'+u['id'] not in T: jobs.append((9000,'pron','pron-'+u['id'],u))
    if P.get('tricky') and 'tricky' not in T: jobs.append((9000,'tricky','tricky',P['tricky']))
jobs.sort(key=lambda j:(-j[0],j[2]));mine=jobs[SH::N];print(len(jobs),'pending,',len(mine),'here',flush=True)
for _,kind,i,x in mine:
    f=CFG['main_f']
    try:
        if kind=='lesson':
            L=json.load(open(x));sp=CFG['speed'][L.get('level','L3')]
            multi=L.get('strand') in('drama','film') or len({s.get('speaker') for p in L['parts'] for s in p['sentences']})>1
            key='cast' if multi else CFG['key'];cm=cast(L) if multi else {}
            say=lambda s:s.get('tts') or s['en']
            G=[(p['id'],[(say(s),cm.get(s.get('speaker'),f)) for s in p['sentences']],sp,.45) for p in L['parts']]
            ph=[(t,f) for q in L.get('phrases',[]) for t in(q.get('tts') or q['w'],q.get('example') or q['w'])]
            if ph:G.append(('phx',ph,CFG['speed_phrase'],.35))
            R=build(G,f'audio/{i}-{key}.mp3');px=R.pop('phx',None);o={key:R}
            if px:o['phx']=px
        else:
            items=[t.get('tts') or t['text'] for t in x.get('items',[])] if kind=='pron' else [t.get('tts') or t['w'] for t in x]
            if kind=='pron' and (x.get('passage') or {}).get('en'): items+=[s.strip() for s in re.findall(r'[^.!?。！？]+[.!?。！？]+',x['passage']['en'])] or [x['passage']['en']]
            o={CFG['key']:build([('items',[(t,f) for t in items],CFG['speed']['L1'],.6)],f'audio/{i}.mp3')}
        json.dump({i:o},open(f'out/{i}.timing.json','w'));print(i,'ok',flush=True)
    except Exception as e: print(i,'ERR',repr(e)[:300],flush=True)
