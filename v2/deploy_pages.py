"""site/ -> /home/claude/vocabgo (GitHub Pages). Never touches data/news, which the daily job owns."""
import re,os,shutil,json,filecmp
S='/home/claude/shadow/v2/site';D='/home/claude/vocabgo'
t=''.join(open(f'{S}/data/{f}').read() for f in('timing.json','pron.json','placement.json'))
refs=set(re.findall(r'audio/([\w.\-]+\.mp3)',t))|{f'words-{v[2] if len(v)>2 else 0}.mp3' for v in json.load(open(S+'/data/words.json')).values()}
zref=set(re.findall(r'audio/([\w.\-]+\.mp3)',''.join(open(f'{D}/lang/zh/data/{f}').read() for f in('timing.json','pron.json','placement.json','words.json'))))
n=0
for r,ds,fs in os.walk(S):
    rel=os.path.relpath(r,S)
    if rel.startswith('data/news'):continue
    for f in fs:
        p=os.path.normpath(os.path.join(rel,f))
        if re.match(r'lang/\w+/(audio/|data/timing)',p) and os.path.exists(f'{D}/{p}'):continue
        if p in('data/voice2.json','design-system.html','data/legacy-index.json','data/legacy-timing.json') or(p.startswith('audio/')and f not in refs):continue
        if p.startswith('lang/zh/audio/') and f not in zref:continue
        a,b=f'{S}/{p}',f'{D}/{p}'
        if os.path.exists(b) and filecmp.cmp(a,b,False):continue
        os.makedirs(os.path.dirname(b),exist_ok=True);shutil.copy2(a,b);n+=1
print('copied',n,'missing audio',[x for x in refs if not os.path.exists(f'{D}/audio/{x}')][:5])
