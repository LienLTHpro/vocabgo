import json,glob,os,subprocess,numpy as np,soundfile as sf
V='/home/claude/shadow/v2'; S=V+'/site'; SR=24000
def load(f):
    w='/tmp/_m.wav'; subprocess.run(['ffmpeg','-loglevel','error','-y','-i',S+'/'+f,'-ac','1','-ar',str(SR),w],check=True)
    a,_=sf.read(w,dtype='float32'); return a
for tf in sorted(glob.glob(V+'/timing/*.json')):
    if tf.endswith('.merged.json') or os.path.basename(tf).startswith('_'): continue
    mf=tf[:-5]+'.merged.json'
    if os.path.exists(mf) and os.path.getmtime(mf)>=os.path.getmtime(tf): continue
    lid,T=next(iter(json.load(open(tf)).items()))
    out={}
    keys=[k for k in T if k!='phx']
    for k in keys:
        parts=[];pos=0;nt={}
        for pid,v in T[k].items():
            a=load(v['file']); off=pos/SR
            nt[pid]={'file':f'audio/{lid}-{k}.mp3','spans':[[round(s+off,3),round(e+off,3)] for s,e in v['spans']]}
            parts.append(a); pos+=len(a)
        if 'phx' in T and k in ('heart','cast'):
            a=load(T['phx']['file']); off=pos/SR
            out['phx']={'file':f'audio/{lid}-{k}.mp3','spans':[[round(s+off,3),round(e+off,3)] for s,e in T['phx']['spans']]}
            parts.append(a); pos+=len(a)
        sf.write('/tmp/_o.wav',np.concatenate(parts),SR)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/_o.wav','-ac','1','-b:a','48k',f'{S}/audio/{lid}-{k}.mp3'],check=True)
        out[k]=nt
    json.dump({lid:out},open(mf,'w')); print(lid,flush=True)
