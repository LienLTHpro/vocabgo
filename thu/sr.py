# giả lập bộ nghe iPhone: hay tự ngắt giữa câu, lần 3 im lặng không báo gì
from playwright.sync_api import sync_playwright as P
import time
I=open('/tmp/say.id').read();U='http://localhost:8077/shadow/v2/site/index.html'
F='''window.__n=0;window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){if(window.__live)throw new Error('InvalidState');window.__live=1;const k=++window.__n;if(k%4==3)return;/*câm*/const W='If this is about the restructuring slide I have already told you quite clearly that I am not presenting it today'.split(' ');window.__p=window.__p||0;setTimeout(()=>this.onstart&&this.onstart(),100);let got=[];const st=window.__p>=W.length?(window.__p=0):window.__p;const t=setInterval(()=>{if(!window.__live)return clearInterval(t);got.push(W[window.__p++]);const r=[{transcript:got.join(' ')}];r.isFinal=got.length>=8||window.__p>=W.length;this.onresult&&this.onresult({resultIndex:0,results:[r]});if(r.isFinal){clearInterval(t);setTimeout(()=>this.end(),80)}},180)}
end(){if(!window.__live)return;window.__live=0;this.onend&&this.onend()}stop(){setTimeout(()=>this.end(),150)}abort(){setTimeout(()=>this.end(),50)}}'''
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    c=b.new_context(viewport={'width':390,'height':844},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Version/18 Mobile Safari/604',is_mobile=True,has_touch=True,permissions=['microphone'],service_workers='block');c.add_init_script(F);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e))
    g.goto(U);g.evaluate("localStorage.setItem('vg2.target','en');localStorage.setItem('vg2.state',JSON.stringify({v:2,updatedAt:1,onboarded:true,profile:{name:'Li',level:'L3'}}))")
    g.goto('about:blank');g.goto(U+'#/lesson/'+I);g.wait_for_timeout(3000);g.screenshot(path='/tmp/sr.png');print(g.evaluate("[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).join('|')")[:300]);g.evaluate("[...document.querySelectorAll('.lesson button')].find(b=>b.innerText.trim()=='Từng câu').click()");g.wait_for_timeout(600);g.evaluate("(()=>{const d=VG.debug();d.LV.drill.pos=1;d.drawDrill()})()")
    for k in range(6):
        g.evaluate("window.__p=0;VG.debug().LV.drill.res=null;VG.debug().drawDrill()");g.evaluate("document.querySelector('[data-d=rec]').click()");t=time.time()
        try:g.wait_for_function("VG.debug().LV.drill.res",timeout=30000);print(k,round(time.time()-t,1),'s',g.evaluate("VG.debug().LV.drill.res.pct"),g.evaluate("VG.debug().LV.drill.said"))
        except Exception:print(k,'HỎNG',g.evaluate("[VG.debug().LV.drill.phase,window.__live,window.__n]"))
