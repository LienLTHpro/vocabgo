import json,random,subprocess,numpy as np,sherpa_onnx as S,re
from pypinyin import lazy_pinyin as Y
from difflib import SequenceMatcher as M
W='/home/claude/asr3/zh-para/';r=S.OfflineRecognizer.from_paraformer(W+'paraformer.onnx',W+'tokens.txt',num_threads=2)
R='/home/claude/vocabgo/lang/zh/';T=json.load(open(R+'data/timing.json'));random.seed(4)
H=lambda s:Y(re.sub(r'[^\u4e00-\u9fff]','',s));q=[];low=[]
for i in random.sample([k for k in T if re.match(r'zh[vgsk]-(2[1-9]|[3-6]\d|1\d)',k)],25):
    v=next(v for k,v in T[i].items() if k!='phx');L=json.load(open(R+f'data/lessons/{i}.json'));p=random.choice(L['parts']);t=v[p['id']]
    if len(t['spans'])!=len(p['sentences']):print('LỆCH',i);continue
    for n in random.sample(range(len(p['sentences'])),4):
        a,b=t['spans'][n];x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-ss',str(max(0,a-.05)),'-to',str(b+.05),'-i',R+t['file'],'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
        s=r.create_stream();s.accept_waveform(16000,np.concatenate([np.zeros(3000,np.float32),x,np.zeros(5000,np.float32)]));r.decode_stream(s);e=p['sentences'][n]['en'];k=M(None,H(e),H(s.result.text)).ratio();q.append(k);k<.8 and low.append((round(k,2),i,e,s.result.text))
print(len(q),'câu khớp',round(float(np.mean(q)),3),low[:8])
