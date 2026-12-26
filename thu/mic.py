import sys,time
from playwright.sync_api import sync_playwright as P
I=open('/tmp/say.id').read();U='http://localhost:8077/shadow/v2/site/index.html'
local='local' in sys.argv
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/say.wav%noloop' if 0 else '--use-file-for-fake-audio-capture=/tmp/say.wav'])
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,permissions=['microphone'],service_workers='block');g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and 'graph_utils' not in m.text and print('C',m.text[:150]))
    g.goto(U);g.evaluate("localStorage.setItem('vg2.target','en');localStorage.setItem('vg2.state',JSON.stringify({v:2,updatedAt:1,onboarded:true,profile:{name:'Li',level:'L3'}}))")
    g.goto('about:blank');g.goto(U+'#/lesson/'+I);g.wait_for_timeout(2500)
    for t in g.query_selector_all('.lesson button'):
        if t.inner_text().strip()=='Từng câu':t.click();break
    g.wait_for_timeout(900);g.screenshot(path='/tmp/m0.png');print('thẻ tải',g.evaluate("document.querySelector('[data-asr]')?.innerText"))
    if local:
        t=time.time();g.click('[data-asrget]');g.wait_for_function("VG.debug().ASR.st!='load'",timeout=120000);print('nạp',g.evaluate("VG.debug().ASR.st"),round(time.time()-t,1))
    g.evaluate("(()=>{const d=VG.debug();d.LV.drill.pos=1;d.drawDrill()})()")
    g.click('[data-d=model]');g.wait_for_timeout(1800);print('phát',g.evaluate("(()=>{const {AUD}=VG.debug();return [AUD.src.slice(0,30),AUD.currentTime,AUD.duration,AUD.paused]})()"))
    for k in range(5):
        g.click('[data-d=rec]' if k==0 else '[data-d=again]');t=time.time()
        try:g.wait_for_selector('.res .sc',timeout=25000)
        except Exception as e:print(k,'không ra điểm',g.inner_text('.shcard')[:300]);break
        print(k,round(time.time()-t,1),'s',g.inner_text('.res .sc').replace('\n',' '),'|',g.evaluate("VG.debug().LV.drill.said"),'| nghe lại',g.evaluate("!!VG.debug().LV.drill.blob"))
        g.wait_for_timeout(3000)
    g.screenshot(path='/tmp/m.png')
