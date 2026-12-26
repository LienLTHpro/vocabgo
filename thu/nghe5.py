from playwright.sync_api import sync_playwright as P
import random,json
B='http://localhost:8077/shadow/v2/site/index.html';random.seed(9)
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for tg,f in(('en','data/index.json'),('zh','lang/zh/data/index.json')):
        d=json.load(open('/home/claude/shadow/v2/site/'+f));d=d if isinstance(d,list) else d.get('lessons',d);t=json.load(open('/home/claude/shadow/v2/site/'+f.replace('index','timing')))
        ids=[x['id'] for x in d if x['id'] in t];c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');g=c.new_page();ok=0;bad=[]
        g.goto(B);k='vg2.state'+('.zh' if tg=='zh' else '');g.evaluate(f"localStorage.setItem('vg2.target','{tg}');localStorage.setItem('{k}',JSON.stringify({{v:2,updatedAt:1,onboarded:true,profile:{{name:'Li',level:'L1'}}}}))")
        for i in random.sample(ids,10):
            g.goto('about:blank');g.goto(B+'#/lesson/'+i);g.wait_for_timeout(1500)
            try:
                g.evaluate("[...document.querySelectorAll('[data-l=pill-play],[data-l=hero-play]')].find(x=>x.offsetParent).click()");g.wait_for_function("VG.debug().AUD.currentTime>.3",timeout=12000);ok+=1
            except Exception as e:bad.append((i,str(e)[:90]))
        print(tg,ok,'/10',bad)
