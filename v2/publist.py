import json,os,re,subprocess
subprocess.run(['python3','/home/claude/shadow/v2/build_site.py'],check=True)
S='/home/claude/shadow/v2/site'; st='/home/claude/shadow/v2/.published.json'
done=set(json.load(open(st))) if os.path.exists(st) else set()
t=open(S+'/data/timing.json').read()
ref=sorted(r for r in set(re.findall(r'"file":"(audio/[^"]+)"',t)) if os.path.exists(S+'/'+r))
new=[r for r in ref if r not in done]
files=new+['data/timing.json','data/index.json']
json.dump([{'as':p,'path':S+'/'+p} for p in files],open('/tmp/pubN.json','w'))
json.dump(sorted(done|set(new)),open(st+'.pending','w'))
print(len(new)); print(open('/tmp/pubN.json').read())
