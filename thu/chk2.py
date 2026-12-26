import json,subprocess,soundfile as sf,sherpa_onnx,random,re,sys,numpy as np
from difflib import SequenceMatcher as SM
N='/tmp/sv/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'
r=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=N+'model.int8.onnx',tokens=N+'tokens.txt',language='en',use_itn=False)
R='/home/claude/vocabgo/data/';T=json.load(open(R+'timing.json'));n=lambda s:''.join(re.sub(r'[^a-z]','',s.lower()));sc=[];low=[]
D=json.load(open(R+'voice2.json'));random.seed(int(sys.argv[1]) if len(sys.argv)>1 else 1)
for i in D:
    f='news' if i.startswith('news') else 'films' if i.startswith('film') else 'lessons';d=json.load(open(f'{R}{f}/{i}.json'));k=[x for x in T[i] if x not in('phx','song')][0]
    p=random.choice(d['parts']);t=T[i][k][p['id']]
    if len(t['spans'])!=len(p['sentences']):print('LỆCH',i,p['id'])
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/home/claude/vocabgo/'+t['file'],'-ar','16000','-ac','1','/tmp/q2.wav']);a,sr=sf.read('/tmp/q2.wav',dtype='float32')
    for j in random.sample(range(len(p['sentences'])),min(4,len(p['sentences']))):
        s,e=t['spans'][j];st=r.create_stream();st.accept_waveform(sr,a[int(max(0,s-.1)*sr):int((e+.1)*sr)]);r.decode_stream(st);x=SM(None,n(p['sentences'][j]['en']),n(st.result.text)).ratio();sc.append(x)
        if x<.85:low.append((round(x,2),i,p['sentences'][j]['en'][:80],st.result.text[:80]))
print(len(D),'bài',len(sc),'câu, khớp trung bình',round(np.mean(sc),3),'dưới 0.85:',len(low))
for x in sorted(low)[:12]:print(x)
