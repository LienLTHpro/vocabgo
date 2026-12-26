"""Ghi chữ đã biên tập (reword/overrides.json + chief.json) vào site/data. Chạy cuối build_site.py."""
import json,os
V=os.path.dirname(os.path.abspath(__file__));S=V+'/site/data'
O=json.load(open(V+'/reword/overrides.json'))
for f in('chief.json','extra.json','trans.json','fix.json','ui-pron.json'):
    if os.path.exists(f'{V}/reword/{f}'):O.update(json.load(open(f'{V}/reword/{f}')))
by={}
for k,v in O.items():
    i,p=k.split('|',1);by.setdefault(i,[]).append((p,v))
n=0;top={}
def put(d,p,v):
    ks=p.split('.')
    for x in ks[:-1]:d=d[int(x)] if x.isdigit() else d[x]
    x=ks[-1];d[int(x) if x.isdigit() else x]=v.replace('\\n','\n')
for i,L in by.items():
    f=S+'/pron.json' if i=='PRON' else f'{S}/news/{i[5:]}.json' if i.startswith('NEWS:') else f'{S}/films/{i}.json' if os.path.exists(f'{S}/films/{i}.json') else f'{S}/lessons/{i}.json'
    if not os.path.exists(f):print('không có',f);continue
    d=json.load(open(f))
    for p,v in L:
        try:put(d,p,v);n+=1
        except Exception as e:print(i,p,repr(e))
        if p in('title_vi','summary_vi'):top.setdefault(i,{})[p]=v
    json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':'))
for f in('index','films'):
    a=json.load(open(f'{S}/{f}.json'))
    for e in a:e.update(top.get(e['id'],{}))
    json.dump(a,open(f'{S}/{f}.json','w'),ensure_ascii=False,separators=(',',':'))
print('đã thay',n,'/',len(O))
