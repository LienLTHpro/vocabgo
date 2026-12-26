from playwright.sync_api import sync_playwright as P
import json
B='http://localhost:8077/shadow/v2/site/index.html';T=json.load(open('/home/claude/shadow/v2/site/data/timing.json'));I=[i for i in T if i.startswith('b1-') and 'heart' in T[i]][0]
T[I]['alt']={**T[I]['heart'],'g':'m'}
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':844},service_workers='block');g=c.new_page();g.on('pageerror',lambda e:print('ERR',e))
    g.route('**/data/timing.json*',lambda r:r.fulfill(json=T) if '/lang/' not in r.request.url else r.continue_())
    g.goto(B);g.evaluate("localStorage.setItem('vg2.target','en');localStorage.setItem('vg2.state',JSON.stringify({v:2,updatedAt:1,onboarded:true,profile:{name:'Li',level:'L3'}}))")
    g.goto('about:blank');g.goto(B+'#/lesson/'+I);g.wait_for_timeout(2500);print(I,g.evaluate(f"Object.keys(VG.debug().D.timing['{I}'])"),g.evaluate("VG.debug().LV.voice"),g.evaluate("/Giọng (nữ|nam)/.test(document.body.innerHTML)"));
