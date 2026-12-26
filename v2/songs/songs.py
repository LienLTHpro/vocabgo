"""Bài hát hết hạn bản quyền: giai điệu + lời theo dòng -> mp3 nhạc đệm + mốc giờ từng dòng."""
import numpy as np,json,subprocess,soundfile as sf,sys
SR=32000
# mỗi dòng: (lời, "nốt:phách ...", "hợp âm theo ô")   nốt: C4..; R = nghỉ
S={
'song-twinkle':dict(lang='en',bpm=92,meter=4,rep=2,inst='box',lines=[
 ('Twinkle, twinkle, little star,','C4 C4 G4 G4 A4 A4 G4:2','C F C'),('How I wonder what you are!','F4 F4 E4 E4 D4 D4 C4:2','F C G C'),
 ('Up above the world so high,','G4 G4 F4 F4 E4 E4 D4:2','C F C G'),('Like a diamond in the sky.','G4 G4 F4 F4 E4 E4 D4:2','C F C G'),
 ('Twinkle, twinkle, little star,','C4 C4 G4 G4 A4 A4 G4:2','C F C'),('How I wonder what you are!','F4 F4 E4 E4 D4 D4 C4:2','F C G C')]),
'song-row':dict(lang='en',bpm=66,meter=2,rep=3,inst='box',lines=[
 ('Row, row, row your boat,','C4 C4 C4:.667 D4:.333 E4','C C'),('Gently down the stream.','E4:.667 D4:.333 E4:.667 F4:.333 G4:2','C C'),
 ('Merrily, merrily, merrily, merrily,','C5:.333 C5:.333 C5:.334 G4:.333 G4:.333 G4:.334 E4:.333 E4:.333 E4:.334 C4:.333 C4:.333 C4:.334','C C'),('Life is but a dream.','G4:.667 F4:.333 E4:.667 D4:.333 C4:2','G C')]),
'song-auld':dict(lang='en',bpm=88,meter=4,rep=2,pick=1,inst='guitar',lines=[
 ('Should auld acquaintance be forgot,','C4 F4:1.5 F4:.5 F4 A4 G4:1.5 F4:.5 G4','F C'),('And never brought to mind?','A4 F4:1.5 F4:.5 A4 C5 D5:3','F Bb'),
 ('Should auld acquaintance be forgot,','D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4','F C'),('And days of auld lang syne?','A4 F4:1.5 D4:.5 D4 C4 F4:3','Bb F'),
 ('For auld lang syne, my dear,','D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4','F C'),('For auld lang syne,','D5 C5:1.5 A4:.5 A4 C5 D5:3','F Bb'),
 ("We'll take a cup of kindness yet,",'D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4','F C'),('For auld lang syne.','A4 F4:1.5 D4:.5 D4 C4 F4:3','Bb F')]),
'song-grace':dict(lang='en',bpm=84,meter=3,rep=2,pick=1,inst='guitar',lines=[
 ('Amazing grace, how sweet the sound','D4 G4:2 B4:.5 G4:.5 B4:2 A4 G4:2 E4 D4:2','G G C G'),('That saved a wretch like me!','D4 G4:2 B4:.5 G4:.5 B4:2 A4 D5:5','G G D D'),
 ('I once was lost, but now am found,','B4 D5:2 B4:.5 G4:.5 B4:2 A4 G4:2 E4 D4:2','G G C G'),('Was blind, but now I see.','D4 G4:2 B4:.5 G4:.5 B4:2 A4 G4:5','G D G G')]),
'song-saints':dict(lang='en',bpm=138,meter=4,rep=2,pick=3,inst='guitar',lines=[
 ('Oh, when the saints','C4 E4 F4 G4:5','C C'),('Go marching in,','C4 E4 F4 G4:5','C C'),('Oh, when the saints go marching in,','C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:5','C C G G'),
 ('Oh, I want to be in that number','E4 E4 D4 C4:3 C4 E4:2 G4 G4 F4:5','C C7 F F'),('When the saints go marching in.','E4 F4 G4:2 E4:2 C4:2 D4:2 C4:5','C G C C')]),
'song-silent':dict(lang='en',bpm=104,meter=3,rep=2,inst='box',lines=[
 ('Silent night, holy night,','G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3','C C C C'),('All is calm, all is bright','D5:2 D5 B4:3 C5:2 C5 G4:3','G G C C'),
 ('Round yon virgin mother and child.','A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3','F F C C'),('Holy infant, so tender and mild,','A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3','F F C C'),
 ('Sleep in heavenly peace,','D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3','G G C C'),('Sleep in heavenly peace.','C5:1.5 G4:.5 E4 G4:1.5 F4:.5 D4 C4:6','C G C C')]),
'song-jingle':dict(lang='en',bpm=150,meter=4,rep=2,inst='box',lines=[
 ('Jingle bells, jingle bells,','E4 E4 E4:2 E4 E4 E4:2','C C'),('Jingle all the way!','E4 G4 C4:1.5 D4:.5 E4:4','C C'),
 ('Oh, what fun it is to ride','F4 F4 F4:1.5 F4:.5 F4 E4 E4','F C'),('In a one-horse open sleigh!','E4:.5 E4:.5 E4 D4 D4 E4 D4:2 G4:2','D G'),
 ('Jingle bells, jingle bells,','E4 E4 E4:2 E4 E4 E4:2','C C'),('Jingle all the way!','E4 G4 C4:1.5 D4:.5 E4:4','C C'),
 ('Oh, what fun it is to ride','F4 F4 F4:1.5 F4:.5 F4 E4 E4','F C'),('In a one-horse open sleigh!','E4:.5 E4:.5 G4 G4 F4 D4 C4:4','G C')]),
'zh-song-songbie':dict(lang='zh',bpm=76,meter=4,rep=2,inst='guitar',lines=[
 ('长亭外，古道边，','G4 E4:.5 G4:.5 C5:2 A4 C5 G4:2','C F'),('芳草碧连天。','G4 C4:.5 D4:.5 E4 D4:.5 C4:.5 D4:4','C G'),
 ('晚风拂柳笛声残，','G4 E4:.5 G4:.5 C5:1.5 B4:.5 A4 C5 G4:2','C F'),('夕阳山外山。','G4 D4:.5 E4:.5 F4:1.5 B3:.5 C4:4','G C'),
 ('天之涯，地之角，','A4 C5 C5:2 B4 A4:.5 B4:.5 C5:2','F G'),('知交半零落。','A4:.5 B4:.5 C5:.5 A4:.5 A4:.5 G4:.5 E4:.5 C4:.5 D4:4','F G'),
 ('一壶浊酒尽余欢，','G4 E4:.5 G4:.5 C5:1.5 B4:.5 A4 C5 G4:2','C F'),('今宵别梦寒。','G4 D4:.5 E4:.5 F4:1.5 B3:.5 C4:4','G C')]),
'zh-song-molihua':dict(lang='zh',bpm=80,meter=4,rep=2,inst='zheng',lines=[
 ('好一朵茉莉花，','E4 E4:.5 G4:.5 A4:.5 C5:.5 C5:.5 A4:.5 G4 G4:.5 A4:.5 G4:2','C C'),('好一朵茉莉花，','E4 E4:.5 G4:.5 A4:.5 C5:.5 C5:.5 A4:.5 G4 G4:.5 A4:.5 G4:2','C C'),
 ('满园花草香也香不过它。','G4 G4 G4 E4:.5 G4:.5 A4 A4 G4:2 E4 D4:.5 E4:.5 G4 E4:.5 D4:.5 C4 C4:.5 D4:.5 C4:2','C F C C'),
 ('我有心采一朵戴，','E4:.5 D4:.5 C4:.5 E4:.5 D4:1.5 E4:.5 G4 A4:.5 C5:.5 G4:2','C C'),('看花的人儿要将我骂。','D4 E4:.5 G4:.5 D4:.5 E4:.5 C4:.5 A3:.5 G3:2 A3 C4 D4:1.5 E4:.5 C4:.5 D4:.5 C4:.5 A3:.5 G3:4','Am G Am G')]),
}
NO={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    k=NO[n[0]]+(1 if '#' in n else -1 if 'b' in n[1:] else 0)+12*(int(n[-1])+1);return 440*2**((k-69)/12)
CH={'C':[48,52,55,60],'F':[41,48,53,57],'G':[43,50,55,59],'Bb':[46,53,58,62],'D':[50,54,57,62],'Am':[45,52,57,60],'C7':[48,52,58,60]}
rng=np.random.default_rng(3)
def pluck(f,d,bright=.5,dec=.996):
    n=int(SR*d);p=int(SR/f);b=rng.uniform(-1,1,p);b=np.convolve(np.r_[b,b],np.ones(int(1+6*(1-bright)))/int(1+6*(1-bright)),'same')[:p];out=np.empty(n+p);out[:p]=b
    for i in range(p,n+p,p):
        seg=out[i-p:i];nx=dec*.5*(seg+np.r_[out[i-p-1] if i>p else 0,seg[:-1]]);out[i:i+p]=nx[:len(out[i:i+p])]
    return out[:n]
def bell(f,d):
    t=np.arange(int(SR*d))/SR;return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*q) for k,a,q in((1,1,2.2),(2,.35,3.5),(3,.12,5),(4.2,.08,9)))*np.minimum(1,t/.004)
def flute(f,d):
    t=np.arange(int(SR*d))/SR;v=1+.004*np.sin(2*np.pi*5*t)*np.minimum(1,t/.4);ph=2*np.pi*np.cumsum(f*v)/SR
    return (np.sin(ph)+.28*np.sin(2*ph)+.1*np.sin(3*ph))*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.08)
def put(a,s,x,g):
    i=int(s*SR);x=x[:max(0,len(a)-i)];a[i:i+len(x)]+=x*g
def render(k,c):
    b=60/c['bpm'];pick=c.get('pick',0);m=c['meter'];t=m*b*2 if not pick else m*b*2+(m-pick)*b
    tot=sum(sum(float(x.split(':')[1]) if ':' in x else 1 for x in l[1].split()) for l in c['lines'])*b*c['rep']+t+6;A=np.zeros(int(tot*SR));sp=[]
    intro=c['lines'][-1][2].split()[-1]
    for q in range(2):
        for j,nn in enumerate([0,2,1,2] if m==4 else [0,1,2] if m==3 else [0,2]):put(A,q*m*b+j*b*(m/len([0,2,1,2] if m==4 else [0,1,2] if m==3 else [0,2])),pluck(440*2**((CH[intro][nn]-69)/12),2.2),.3)
    for r in range(c['rep']):
        for w,notes,ch in c['lines']:
            s=t;L=[]
            for x in notes.split():
                n,d=x.split(':') if ':' in x else(x,1);d=float(d)*b;L.append((t,n,d));t+=d
            for u,n,d in L:
                f=hz(n)
                if c['inst']=='box':put(A,u,bell(f*2,min(3,d+1.2)),.16);put(A,u,flute(f,d),.13)
                elif c['inst']=='zheng':put(A,u,pluck(f*2,min(3,d+1.5),.95,.998),.3);put(A,u,flute(f,d),.1)
                else:put(A,u,flute(f,d),.2);put(A,u,pluck(f,min(2.5,d+1),.8),.18)
            C=ch.split();span=(t-s-(pick*b if pick else 0))+(pick*b if pick else 0);st=s+(pick*b if pick else 0);bar=(t-st)/len(C) if not pick else m*b
            for i,cc in enumerate(C):
                pat=[0,2,1,3,2,1] if m==3 else [0,2,1,2,3,2,1,2]
                for j,nn in enumerate(pat):
                    u=st+i*bar+j*bar/len(pat)
                    if u<tot-3:put(A,u,pluck(440*2**((CH[cc][nn]-69)/12),1.8,.45),.2 if j else .28)
            sp.append([round(s-.05,3),round(t-.05,3)])
    d=int(.11*SR);W=A.copy()
    for g,q in((.22,1),(.12,2.3),(.07,3.7)):W[int(d*q):]+=A[:-int(d*q)]*g
    W=W[:int((t+2.5)*SR)];f=int(1.8*SR);W[-f:]*=np.linspace(1,0,f);W/=np.abs(W).max()/.85
    sf.write('/tmp/_s.wav',W.astype(np.float32),SR);subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/_s.wav','-ac','1','-ar','44100','-b:a','96k',f'out/{k}.mp3'],check=True)
    return sp
if __name__=='__main__':
    T={}
    for k,c in S.items():T[k]=dict(lang=c['lang'],rep=c['rep'],lines=[l[0] for l in c['lines']],spans=render(k,c));print(k,T[k]['spans'][-1],flush=True)
    json.dump(T,open('out/songs.json','w'),ensure_ascii=False,indent=0)
