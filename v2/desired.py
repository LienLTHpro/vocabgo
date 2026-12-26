import os,re,json
S='/home/claude/shadow/v2/site'
t=open(S+'/data/timing.json').read()
ref=set(re.findall(r'"file":"(audio/[^"]+)"',t))|{'audio/words-0.mp3','audio/words-1.mp3'}
desired=set(['app.css','app.js','index.html','icon.svg','manifest.webmanifest','sw.js','design-system.html'])
for d in ['data','data/lessons','data/news','img']:
    for f in os.listdir(S+'/'+d):
        if os.path.isfile(S+'/'+d+'/'+f) and f not in ('legacy-index.json','legacy-timing.json'): desired.add(d+'/'+f)
desired|={r for r in ref if os.path.exists(S+'/'+r)}
print(len(desired)); json.dump(sorted(desired),open('/tmp/desired.json','w'))
