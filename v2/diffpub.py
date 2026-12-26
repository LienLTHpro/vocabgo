import json,hashlib,sys
raw=json.load(open(sys.argv[1])); d=json.loads(raw[0]['text']); cur={f['path']:f.get('sha256') for f in d['files']}
S='/home/claude/shadow/v2/site'; des=json.load(open('/tmp/desired.json'))
remove=sorted(set(cur)-set(des))
add=[p for p in des if cur.get(p)!=hashlib.sha256(open(S+'/'+p,'rb').read()).hexdigest()]
print('version',d['version'],'cur',len(cur),'remove',len(remove),'add',len(add))
print(json.dumps(remove)); print(json.dumps([{'as':p,'path':S+'/'+p} for p in add]))
