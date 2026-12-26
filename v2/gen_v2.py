import json, os, re, sys, time, subprocess, glob, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
B='/home/claude/shadow'; V=B+'/v2'; SITE=V+'/site'; TD=V+'/timing'
os.makedirs(TD,exist_ok=True)
k=Kokoro(B+'/kokoro/kokoro.onnx',B+'/kokoro/voices.bin')
SR=24000; SPEED={'L1':.85,'L2':.92,'L3':1.0,'L4':1.05,'L5':1.1,'L6':1.12}
LANG={'af_heart':'en-us','am_michael':'en-us','am_fenrir':'en-us','bf_emma':'en-gb','af_sarah':'en-us','af_nicole':'en-us','am_puck':'en-us','bm_george':'en-gb','bm_lewis':'en-gb','af_sky':'en-us','am_echo':'en-us'}
def tts(text,voice,speed):
    a,_=k.create(text,voice=voice,speed=speed,lang=LANG[voice]); return a.astype(np.float32)
def render(items,out,speed,gap=.45):
    # items: list of (text, voice)
    z=lambda s: np.zeros(int(SR*s),np.float32)
    parts=[z(.25)]; pos=len(parts[0]); spans=[]
    for t,v in items:
        a=tts(t,v,speed); spans.append([round(pos/SR,3),round((pos+len(a))/SR,3)])
        parts+= [a,z(gap)]; pos+=len(a)+int(SR*gap)
    wav=f'/tmp/_{os.getpid()}.wav'; sf.write(wav,np.concatenate(parts),SR)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-ac','1','-b:a','48k',SITE+'/'+out],check=True)
    return spans
def cast_map(les):
    f=['bf_emma','af_sarah','af_sky','af_nicole']; m=['am_fenrir','bm_george','am_puck','am_echo']; cm={}
    for sp in les.get('speakers',[]):
        g=sp.get('gender','f')[:1]
        if sp['id']=='N':
            cm['N']='af_heart' if g=='f' else 'am_michael'; continue
        pool=f if g=='f' else m
        if not cm.get('_firstf') and g=='f': cm[sp['id']]='af_heart' if not any(x.get('id')=='N' for x in les.get('speakers',[])) else pool.pop(0) if pool else 'bf_emma'
        else: cm[sp['id']]=pool.pop(0) if pool else ('bf_emma' if g=='f' else 'bm_lewis')
        if g=='f': cm['_firstf']=1
    cm.pop('_firstf',None); return cm
PHASE=sys.argv[1] if len(sys.argv)>1 else 'heart'
ORDER={'L3':0,'L2':1,'L4':2,'L1':3,'L5':4,'L6':5}
def do_lesson(path):
    les=json.load(open(path)); lid=les['id']; sp=SPEED.get(les.get('level'),1.0)
    tf=f'{TD}/{lid}.json'; T=json.load(open(tf))[lid] if os.path.exists(tf) else {}
    drama = les.get('strand') in ('drama','film') or len({s.get('speaker') for p in les['parts'] for s in p['sentences']})>1
    if drama and PHASE!='heart':
        json.dump({lid:T},open(tf,'w')); return
    if drama:
        cm=cast_map(les); T['cast']={}
        for p in les['parts']:
            f=f"audio/{lid}-{p['id']}-cast.mp3"
            T['cast'][p['id']]={'file':f,'spans':render([(s['en'],cm.get(s.get('speaker'),'af_heart')) for s in p['sentences']],f,sp)}
    else:
        for key,voice in ((('heart','af_heart'),) if PHASE=='heart' else (('michael','am_michael'),)):
            T[key]={}
            for p in les['parts']:
                f=f"audio/{lid}-{p['id']}-{key}.mp3"
                T[key][p['id']]={'file':f,'spans':render([(s['en'],voice) for s in p['sentences']],f,sp)}
    if PHASE!='heart':
        json.dump({lid:T},open(tf,'w')); return
    items=[]
    for ph in les.get('phrases',[]):
        items.append((ph['w'],'af_heart')); items.append((ph.get('example') or ph['w'],'af_heart'))
    if items:
        f=f"audio/{lid}-phx.mp3"; T['phx']={'file':f,'spans':render(items,f,.95,gap=.35)}
    json.dump({lid:T},open(tf,'w'))
def claim(name):
    try: fd=os.open(f'{TD}/.claim-{name}',os.O_CREAT|os.O_EXCL); os.close(fd); return True
    except FileExistsError: return False
while True:
    todo=sorted([p for p in glob.glob(V+'/content/*.json')+glob.glob(V+'/films/film-*.json') if not os.path.exists(f"{TD}/.done-{PHASE}-{os.path.basename(p)[:-5]}")], key=lambda p:(ORDER.get(json.load(open(p)).get('level'),9),p))
    # wait until file is stable (writer finished) for 60s
    todo=[p for p in todo if time.time()-os.path.getmtime(p)>60]
    did=False
    for p in todo:
        lid=os.path.basename(p)[:-5]
        if not claim(PHASE+'-'+lid): continue
        try:
            t=time.time(); do_lesson(p); open(f'{TD}/.done-{PHASE}-{lid}','w').close(); print(lid,'ok',round(time.time()-t),'s',flush=True)
        except Exception as e:
            print(lid,'ERR',e,flush=True); os.remove(f'{TD}/.claim-{PHASE}-{lid}')
        did=True; break
    if not did:
        if os.path.exists(V+'/STOP'): break
        time.sleep(30)
print('DONE',flush=True)
