import sys,time,json,os,subprocess,numpy as np,soundfile as sf
E=sys.argv[1];os.makedirs('aud',exist_ok=True)
film=json.load(open('data/films/film-01-robot-barista.json'));news=json.load(open('data/lessons/b1-news-01.json'));low=json.load(open('data/lessons/a2-life-04.json'))
sc=lambda d,i,n:[(s.get('speaker','N'),s['en']) for s in d['parts'][i]['sentences']][:n]
SETS={'phim':(film,sc(film,1,9)),'tin':(news,sc(news,0,5)),'hoithoai':(low,sc(low,0,6))}
G={d['id']:{s['id']:(s.get('gender','f')[:1],i) for i,s in enumerate(d.get('speakers',[]))} for d,_ in SETS.values()}
FI='Lively animated-film voice acting: warm, playful, clear articulation, natural emotion for the line.'
NI='Engaging news podcast host: bright, confident, varied pitch, clear pronunciation, moderate pace.'
HI='Friendly everyday conversation, natural and lively, very clear pronunciation, slightly slow.'
INS={'phim':FI,'tin':NI,'hoithoai':HI}
def save(name,chunks,sr,gen):
    g=np.zeros(int(sr*.3),np.float32);A=np.concatenate([x for c in chunks for x in(c,g)]);sf.write('t.wav',A,sr)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','t.wav','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','44100','-ac','1','-b:a','96k',f'aud/{E}-{name}.mp3'],check=True)
    print(E,name,'audio',round(len(A)/sr,1),'s gen',round(gen,1),'s',flush=True);open(f'aud/{E}.txt','a').write(f'{name} audio {len(A)/sr:.1f} gen {gen:.1f}\n')
if E.startswith('qwen'):
    import torch
    from qwen_tts import Qwen3TTSModel
    m=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-'+('1.7B' if E=='qwen17' else '0.6B')+'-CustomVoice',device_map='cpu',dtype=torch.float32)
    print(m.get_supported_speakers());F=['Serena','Vivian','Sohee','Ono_Anna'];M=['Ryan','Aiden','Uncle_Fu','Eric']
    def tts(t,g,i,ins):
        kw={'instruct':ins} if E=='qwen17' else {}
        w,sr=m.generate_custom_voice(text=t,language='English',speaker=(F if g=='f' else M)[i%4],**kw);return np.asarray(w[0],np.float32),sr
elif E=='pocket':
    from pocket_tts import TTSModel
    m=TTSModel.load_model();V={}
    F=['alba','cosette','fantine','eponine'];M=['marius','javert','jean','marius']
    def tts(t,g,i,ins):
        v=(F if g=='f' else M)[i%4]
        if v not in V:V[v]=m.get_state_for_audio_prompt(v)
        return m.generate_audio(V[v],t).numpy().astype(np.float32),m.sample_rate
else:
    from kokoro_onnx import Kokoro
    k=Kokoro('model/kokoro.onnx','model/voices.bin');F=['af_heart','af_bella','bf_emma','af_aoede'];M=['am_michael','am_fenrir','am_puck','bm_george']
    def tts(t,g,i,ins):
        v=(F if g=='f' else M)[i%4];a,sr=k.create(t,voice=v,speed=1.05,lang='en-gb' if v[0]=='b' else 'en-us');return a.astype(np.float32),sr
for n,(d,L) in SETS.items():
    t0=time.time();C=[]
    for sp,t in L:
        g,i=G[d['id']].get(sp,('f',0));a,sr=tts(t,g,i,INS[n]);C.append(a)
    save(n,C,sr,time.time()-t0)
if E.startswith('qwen'):
    t0=time.time();C=[]
    for t in ['你好！请问，洗手间在哪儿？','我想要一杯咖啡，不要糖。','这个多少钱？太贵了，便宜一点儿吧！']:
        w,sr=m.generate_custom_voice(text=t,language='Chinese',speaker='Serena',**({'instruct':'语气亲切自然，吐字清楚，语速稍慢'} if E=='qwen17' else {}));C.append(np.asarray(w[0],np.float32))
    save('trung',C,sr,time.time()-t0)
