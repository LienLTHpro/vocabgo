import json,sys
from playwright.sync_api import sync_playwright
src=open('/tmp/ov.py').read();JS=src[src.index("JS='''")+6:src.index("'''",src.index("JS='''")+7)]
from collections import defaultdict
R=defaultdict(list);Er=[]
S='/home/claude/shadow/v2/site/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for W,tg,step in((390,'zh',1),(320,'zh',4),(390,'en',2),(320,'en',8)):
        base=S+('lang/zh/' if tg=='zh' else '')+'data/'
        ids=[l['id'] for l in json.load(open(base+'index.json'))][::step];fl=[f['id'] for f in json.load(open(base+'films.json'))][::max(1,step//2)]
        c=b.new_context(viewport={'width':W,'height':812},is_mobile=True,has_touch=True,service_workers='block');g=c.new_page()
        g.on('pageerror',lambda e:Er.append(str(e)[:200]));g.on('response',lambda r:r.status>=400 and Er.append(f'{r.status} {r.url}'))
        B='http://localhost:8077/shadow/v2/site/';g.goto(B)
        k='vg2.state'+('.zh' if tg=='zh' else '')
        g.evaluate(f"localStorage.setItem('vg2.target','{tg}');localStorage.setItem('{k}',JSON.stringify({{v:2,updatedAt:1,onboarded:true,profile:{{name:'Li',level:'{'L1' if tg=='zh' else 'L3'}'}}}}))")
        g.goto('about:blank');g.goto(B+'#/today');g.wait_for_timeout(1500)
        def chk(n):
            for x in g.evaluate(JS):
                if 'fs-row' in x:continue
                R[f'{tg}{W} '+x[:110]].append(n)
        for h in ['today','roadmap','library','notebook','me','settings','pron','roadmap/pron']+(['news'] if tg=='en' else [])+(['pron/Z0%d'%i for i in range(1,10)] if tg=='zh' else ['pron/P01','pron/P22','pron/P27']):
            g.goto(B+'#/'+h);g.wait_for_timeout(450);chk(h)
        for n,i in enumerate(ids+fl):
            for m in (['','?m=sentence','?m=whole'] if n%5==0 and 'film' not in i and 'zhf' not in i else ['']):
                g.goto(B+f"#/{'film' if i in fl else 'lesson'}/{i}{m}");g.wait_for_timeout(260)
                g.evaluate("(()=>{const r=document.querySelector('[data-l=read-first]');r&&r.click();document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('[data-qa$=\":0\"]').forEach(d=>d.click())})()");g.wait_for_timeout(90);chk(i+m)
        c.close();print('done',tg,W,flush=True)
for k,v in sorted(R.items(),key=lambda t:-len(t[1]))[:25]:print(len(v),k.replace('\n',' '),v[:3])
print('LỖI',len(Er),list(dict.fromkeys(Er))[:8])
