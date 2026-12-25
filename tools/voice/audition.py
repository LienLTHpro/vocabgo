import sys,time,json,os,re,subprocess,numpy as np,soundfile as sf,torch
from difflib import SequenceMatcher as SM
from qwen_tts import Qwen3TTSModel
E=sys.argv[1];os.makedirs('aud',exist_ok=True);C=json.load(open('tools/voice/cast_design.json'))
torch.manual_seed(7);L=lambda n:Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-'+n,device_map='cpu',dtype=torch.float32)
def out(a,sr,f):
    sf.write('t.wav',a,sr);subprocess.run(['ffmpeg','-loglevel','error','-y','-i','t.wav','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','44100','-ac','1','-b:a','96k',f],check=True)
if E=='design':
    m=L('1.7B-VoiceDesign')
    for k,(g,d,t) in C.items():
        w,sr=m.generate_voice_design(text=t,language='English',instruct=d);a=np.asarray(w[0],np.float32);sf.write(f'aud/ref-{k}.wav',a,sr);out(a,sr,f'aud/ref-{k}.mp3');print(k,round(len(a)/sr,1),flush=True)
else:
    m=L('1.7B-Base' if E=='base17' else '0.6B-Base');P={}
    def tts(v,t):
        if v not in P:P[v]=m.create_voice_clone_prompt(ref_audio=f'aud/ref-{v}.wav',ref_text=C[v][2])
        w,sr=m.generate_voice_clone(text=t,language='English',voice_clone_prompt=P[v]);return np.asarray(w[0],np.float32),sr
    F=json.load(open('data/films/film-01-robot-barista.json'));N=json.load(open('data/lessons/b1-news-01.json'));T=json.load(open('data/films/film-12-night-train.json'));D=json.load(open('data/lessons/a2-life-04.json'))
    S={'phim':[({'N':'nar_f','A':'boy','B':'woman','C':'grandpa'}[s['speaker']],s['en']) for s in F['parts'][1]['sentences']],
       'phim2':[({'N':'nar_m','A':'granny','B':'man','C':'man'}[s['speaker']],s['en']) for s in T['parts'][2]['sentences'][:7]],
       'tin':[('nar_f',s['en']) for s in N['parts'][0]['sentences'][:6]],'hoithoai':[]}
    ids=[x['id'] for x in D['speakers']];mp={x['id']:('woman' if x['gender'][0]=='f' else 'man') for x in D['speakers']};S['hoithoai']=[(mp[s['speaker']],s['en']) for s in D['parts'][0]['sentences'][:7]]
    for n,q in S.items():
        t0=time.time();A=[]
        for v,t in q:
            a,sr=tts(v,t);A+= [a,np.zeros(int(sr*.35),np.float32)]
        A=np.concatenate(A);out(A,sr,f'aud/{E}-{n}.mp3');r=f'{E} {n} audio {len(A)/sr:.1f} gen {time.time()-t0:.1f}';print(r,flush=True);open(f'aud/{E}.txt','a').write(r+'\n')
