import sys,json,glob,subprocess,numpy as np,soundfile as sf
sys.path.insert(0,'/tmp/mk');sys.path.insert(0,'/home/claude/shadow/v2/songs')
from misaki import zh
from kokoro_onnx import Kokoro
import songs as G
SR=G.SR;g=zh.ZHG2P(version='1.1');K=Kokoro('/home/claude/shadow/kokoro/zh11/kokoro-v1.1-zh.onnx','/home/claude/shadow/kokoro/zh11/voices-v1.1-zh.bin',vocab_config='/tmp/zt/config.json')
out={};pent=[57,60,62,64,67,69,72,74,76]
for n,f in enumerate(sorted(glob.glob('/home/claude/shadow/v2/songs/content/zh-poem-*.json'))):
    d=json.load(open(f));i=d['id'];rng=np.random.default_rng(20+n);sp=[];cl=[];t=5.0
    for q,p in enumerate(d['parts']):
        for s in p['sentences']:
            ph,_=g(s['en']);a,sr=K.create(ph,voice='zf_001' if q==0 else 'zm_010',speed=.72,is_phonemes=True);a=a.astype(np.float32);e=np.where(np.abs(a)>.012)[0];a=a[max(0,e[0]-400):e[-1]+1600]
            a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a);sp.append([round(t-.05,3),round(t+len(a)/SR+.1,3)]);cl.append((t,a));t+=len(a)/SR+1.5
        t+=2.2
    tot=t+4;A=np.zeros(int(tot*SR));u=.3;k=4
    while u<tot-3:
        k=int(np.clip(k+rng.choice([-2,-1,-1,1,1,2]),0,8));G.put(A,u,G.pluck(440*2**((pent[k]-69)/12),3,.9,.9985),.3)
        if rng.random()<.35:G.put(A,u+.02,G.pluck(440*2**((pent[max(0,k-4)]-12-69)/12),3.5,.5,.998),.3)
        u+=rng.choice([.5,.75,1,1,1.5])
    dl=int(.13*SR);W=A.copy()
    for a_,q_ in((.28,1),(.17,2.1),(.1,3.3)):W[int(dl*q_):]+=A[:-int(dl*q_)]*a_
    W/=np.abs(W).max();duck=np.ones(len(W))
    for s0,a in cl:x=int((s0-.2)*SR);y=int(s0*SR)+len(a)+int(.2*SR);duck[x:y]=.45
    duck=np.convolve(duck[::64],np.ones(80)/80,'same').repeat(64)[:len(W)];duck=np.pad(duck,(0,len(W)-len(duck)),'edge');W*=duck*.42
    for s0,a in cl:G.put(W,s0,a/np.abs(a).max(),.8)
    z=int(2*SR);W[-z:]*=np.linspace(1,0,z);W/=np.abs(W).max()/.9
    sf.write('/tmp/_p.wav',W.astype(np.float32),SR);subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/_p.wav','-ac','1','-ar','44100','-b:a','96k',f'/home/claude/shadow/v2/songs/out/{i}.mp3'],check=True)
    out[i]={'lang':'zh','spans':sp};print(i,d['title'],round(tot),'s',flush=True)
json.dump(out,open('/home/claude/shadow/v2/songs/out/poems.json','w'))
