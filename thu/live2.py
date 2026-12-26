import sys
from playwright.sync_api import sync_playwright
from PIL import Image
B=sys.argv[1]
S={'en':['today','roadmap','news','me','lesson/song-auld','lesson/b1-life-09'],'zh':['today','roadmap','library','lesson/zh1-06','lesson/zh-poem-1','lesson/zhs-05']}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);n=0;E=[]
    for tg in S:
        c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');g=c.new_page()
        g.on('pageerror',lambda e:E.append(str(e)[:200]));g.on('response',lambda r:r.status>=400 and E.append(f'{r.status} {r.url}'))
        g.goto(B);k='vg2.state'+('.zh' if tg=='zh' else '');g.evaluate(f"localStorage.setItem('vg2.target','{tg}');localStorage.setItem('{k}',JSON.stringify({{v:2,updatedAt:1,onboarded:true,profile:{{name:'Li',level:'{'L3' if tg=='en' else 'L1'}'}}}}))")
        hs=S[tg]
        if tg=='zh':g.goto('about:blank');g.goto(B+'#/today');g.wait_for_timeout(1200);nav=g.evaluate("[...document.querySelectorAll('nav a')].map(a=>a.getAttribute('href')+'|'+a.innerText)");print(nav);hs=hs+[x.split('|')[0][2:] for x in nav if 'chữ' in x]
        for h in hs:
            g.goto('about:blank');g.goto(B+'#/'+h);g.wait_for_timeout(1700);g.screenshot(path=f'/tmp/v{n}.png');n+=1
            if h[:4]=='less':
                r=g.evaluate("(()=>{const b=[...document.querySelectorAll('[data-l=hero-play],[data-l=play],.playbtn,[aria-label=Phát],[aria-label^=Nghe]')].find(x=>x.offsetParent);if(!b)return 'không có nút';b.click();return b.outerHTML.slice(0,80)})()");g.wait_for_timeout(3000);print(h,r,g.evaluate("[VG.debug().PL.playing,VG.debug().AUD.currentTime]"))
    print('ERR',E)
W=Image.new('RGB',(7*390,1688))
for i in range(n):W.paste(Image.open(f'/tmp/v{i}.png').resize((390,844)),((i if i<6 else i-6)*390,(0 if i<6 else 1)*844))
W.resize((1911,1181)).save('/tmp/vall.png')
