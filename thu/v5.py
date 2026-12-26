from playwright.sync_api import sync_playwright as P
from PIL import Image
B='http://localhost:8077/shadow/v2/site/index.html';n=0;E=[]
S=[('zh','L1','today',0),('zh','L1','roadmap',0),('zh','L1','library',0),('zh','L1','today',1),('en','L3','today',1),('en','L3','roadmap',0),('en','L3','library',0),('en','L3','me',0)]
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--host-resolver-rules=MAP accounts.google.com 127.0.0.1'])
    for tg,lv,h,fin in S:
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block');g=c.new_page();g.on('pageerror',lambda e:E.append(str(e)[:200]));g.on('response',lambda r:r.status>=400 and E.append(f'{r.status} {r.url}'))
        g.goto(B);k='vg2.state'+('.zh' if tg=='zh' else '')
        g.evaluate(f"localStorage.setItem('vg2.target','{tg}');localStorage.setItem('{k}',JSON.stringify({{v:2,updatedAt:1,onboarded:true,profile:{{name:'Li',level:'{lv}'}}}}))")
        g.goto('about:blank');g.goto(B+'#/'+h);g.wait_for_timeout(2500)
        if h=='me':g.evaluate("[...document.querySelectorAll('*')].filter(x=>x.children.length==0&&/Bắt đầu lại/.test(x.textContent))[0]?.scrollIntoView({block:'center'})");g.wait_for_timeout(400)
        g.screenshot(path=f'/tmp/w{n}.png');n+=1
    print('ERR',E)
W=Image.new('RGB',(4*500,2*1082))
for i in range(n):W.paste(Image.open(f'/tmp/w{i}.png').convert('RGB').resize((500,1082)),(i%4*500,i//4*1082))
W.save('/tmp/v5.png')
