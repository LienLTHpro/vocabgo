const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['microphone'] });
  await c.addInitScript(`window.__recs=[];window.SpeechRecognition=class{constructor(){window.__recs.push(this)}start(){window.__rec=this;this.on=true}stop(){this.on=false;setTimeout(()=>this.onend&&this.onend(),20)}abort(){this.stop()}};window.webkitSpeechRecognition=window.SpeechRecognition;window.__say=t=>{const r=window.__rec;if(!r||!r.on)return false;const a=[{transcript:t}];a.isFinal=true;r.onresult({resultIndex:0,results:[a]});return true};
  localStorage.setItem('vg2.state', JSON.stringify({onboarded:true, profile:{name:'Li',level:'L3'}}));`);
  const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('LOG', m.text()));
  await p.goto('http://localhost:8811/#/lesson/legacy-hello-s?m=sentence'); await p.waitForTimeout(1200);
  await p.keyboard.press('Space');
  const st = () => p.evaluate(() => { const H = VG.debug().LV.hf; const A=VG.debug().AUD; return H && { t:A.currentTime.toFixed(2), paused:A.paused, rs:A.readyState, tok:VG.debug().PL.tok, state: H.state, pos: H.pos, phase: H.phase, abort: H.abort, finals: H.finals.length }; });
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(700); console.log(JSON.stringify(await st())); if (i===4) await p.evaluate(()=>__say("Hi, I'm Li. It's really nice to meet you.")); }
  await p.click('[data-h=end]'); 
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(600); console.log('after', JSON.stringify(await st())); }
  await b.close();
})();
