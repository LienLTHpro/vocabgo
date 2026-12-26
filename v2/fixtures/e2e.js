// E2E: node v2/fixtures/e2e.js  (run from /home/claude/shadow; server on :8811 serving /tmp/vgtest)
const { chromium } = require('playwright');
const OUT = '/home/claude/shadow/v2/fixtures/shots/';
const BASE = 'http://localhost:8811/';
const only = process.argv[2] || 'all';
const FAKE_SR = `window.__recs=[];window.SpeechRecognition=class{constructor(){window.__recs.push(this)}start(){window.__rec=this;this.on=true}stop(){this.on=false;setTimeout(()=>this.onend&&this.onend(),20)}abort(){this.stop()}};
window.webkitSpeechRecognition=window.SpeechRecognition;
window.__say=t=>{const r=window.__rec;if(!r||!r.on)return false;const a=[{transcript:t}];a.isFinal=true;r.onresult({resultIndex:0,results:[a]});return true};`;
const NO_SR = `window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;`;
const errs = [];
async function ctx(b, w, h, init) {
  const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, permissions: ['microphone'] });
  await c.addInitScript(init);
  const p = await c.newPage();
  p.on('pageerror', e => errs.push(`[${w}] PAGE ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND|404/.test(m.text())) errs.push(`[${w}] ${m.text()}`); });
  p.on('requestfailed', r => { if (!/fonts|\.svg$/.test(r.url())) errs.push(`[${w}] REQFAIL ${r.url()}`); });
  return p;
}
const shot = (p, n, full) => p.screenshot({ path: OUT + n + '.png', fullPage: !!full });
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  if (only === 'all' || only === 'phone') {
    const p = await ctx(b, 390, 844, NO_SR);
    await p.goto(BASE); await W(1200);
    await p.fill('#ob-name', 'Li'); await p.click('[data-ob=next]'); await W(300);
    await shot(p, 'm01-onb-level');
    await p.click('[data-lvl=L3]'); await p.click('[data-ob=next]'); await W(300);
    await shot(p, 'm02-onb-roadmap');
    await p.click('[data-ob=next]'); await W(300);
    await shot(p, 'm03-onb-schedule');
    await p.click('[data-ob=finish]'); await W(800);
    await shot(p, 'm04-today'); await shot(p, 'm04-today-full', true);
    await p.goto(BASE + '#/library'); await W(800); await shot(p, 'm05-library');
    await p.click('[data-strand=work]'); await W(200); await p.click('[data-drop=level]'); await W(200); await p.click('.pop [data-v=B2]'); await W(400);
    await shot(p, 'm06-library-filter');
    await p.click('[data-strand=""]'); await W(200); await p.click('[data-clear]').catch(()=>{}); await p.fill('#lib-q', 'make up'); await W(2500); await shot(p, 'm07-library-search');
    // legacy lesson
    await p.goto(BASE + '#/lesson/legacy-hello-m'); await W(1200); await shot(p, 'm08-lesson-locked');
    await p.click('[data-l=hero-play]'); await W(2500);
    console.log('audio t=', await p.evaluate(() => document.querySelector('#hero').className), await p.evaluate(() => ({ cur: document.querySelector('#p-txt')?.textContent })));
    await shot(p, 'm09-lesson-blind');
    await p.click('[data-p=aa]'); await W(300); await shot(p, 'm10-aa-popover');
    await p.click('#aa-subs'); await W(200); await p.keyboard.press('Escape'); await W(1500);
    await shot(p, 'm11-lesson-playing');
    await p.click('[data-p=speed]'); await W(300); await shot(p, 'm12-speed-pop'); await p.click('.pop [data-r="0.75"]'); await W(200);
    await p.click('[data-p=play]'); await W(300);
    await p.click('#tr .ph-u'); await W(400); await shot(p, 'm13-phrase-sheet');
    await p.click('[data-x=save]'); await W(200); await p.click('[data-x=speak]'); await W(200); await p.fill('#phx-res textarea', 'nice to meet you'); await p.click('#phx-res button'); await W(300);
    await shot(p, 'm14-phrase-scored'); await p.keyboard.press('Escape');
    // multipart news + explainer
    await p.goto(BASE + '#/lesson/fx-news-01'); await W(1200); await shot(p, 'm15-news-lesson'); await shot(p, 'm15-news-full', true);
    await p.click('[data-l=read-first]'); await W(300);
    await p.evaluate(() => { document.querySelector('#explain').open = true; });
    await p.click('[data-qa="0:0"]'); await p.click('[data-qa="1:2"]'); await W(200);
    await p.evaluate(() => document.querySelector('#explain').scrollIntoView()); await W(300); await shot(p, 'm16-explainer');
    // per-sentence shadowing with textarea fallback
    await p.goto(BASE + '#/lesson/legacy-hello-s?m=sentence'); await W(1200);
    await p.fill('#said-in', "hi I'm lee it's really nice to meet you"); await p.click('[data-d=typed]'); await W(400);
    await shot(p, 'm17-shadow-scored', true);
    for (let i = 0; i < 4; i++) { await p.click('[data-d=next]'); await W(400); await p.fill('#said-in', 'I work as a product manager'); await p.click('[data-d=typed]'); await W(300); }
    await p.click('[data-d=next]'); await W(500); await shot(p, 'm18-shadow-results', true);
    await p.click('[data-mode=whole]'); await W(300); await shot(p, 'm19-whole-mode');
    // pron
    await p.goto(BASE + '#/pron'); await W(800); await shot(p, 'm20-pron');
    await p.goto(BASE + '#/pron/P01'); await W(800); await p.click('[data-sp="1"]'); await W(200); await p.fill('#it-res-1 textarea', 'cut it out'); await p.click('#it-res-1 button'); await W(300); await shot(p, 'm21-pron-unit', true);
    // notebook
    await p.goto(BASE + '#/notebook'); await W(600); await shot(p, 'm22-notebook');
    await p.goto(BASE + '#/notebook/review'); await W(600); await shot(p, 'm23-review-start');
    await p.click('[data-rv=start]'); await W(400); await shot(p, 'm24-flash-front');
    await p.click('[data-f=speak]'); await W(200); await p.fill('#fc-res textarea', 'nice to meet you'); await p.click('#fc-res button'); await W(500);
    await shot(p, 'm25-flash-back'); await p.click('[data-q=clear]'); await W(300);
    await p.goto(BASE + '#/notebook/sentences'); await W(800); await shot(p, 'm26-weak-sentences');
    await p.goto(BASE + '#/me'); await W(600); await shot(p, 'm27-profile', true);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('[data-x=export]')]);
    console.log('export download:', dl ? dl.suggestedFilename() : 'NONE');
    await p.goto(BASE + '#/today'); await W(600); await shot(p, 'm28-today-after');
  }
  if (only === 'all' || only === 'desk') {
    const p = await ctx(b, 1440, 900, FAKE_SR);
    await p.goto(BASE); await W(1000);
    await p.fill('#ob-name', 'Li'); await p.click('[data-ob=next]'); await W(200); await p.click('[data-lvl=L3]'); await p.click('[data-ob=next]'); await W(200);
    await shot(p, 'd01-onb-roadmap');
    await p.click('[data-ob=next]'); await p.click('[data-ob=finish]'); await W(800);
    await shot(p, 'd02-today');
    await p.goto(BASE + '#/library'); await W(900); await shot(p, 'd03-library');
    await p.goto(BASE + '#/lesson/fx-news-01'); await W(1200); await shot(p, 'd04-lesson-locked');
    await p.click('[data-l=hero-play]'); await W(300); await p.click('[data-p=aa]'); await p.click('#aa-subs'); await W(200); await p.click('#aa-vi'); await p.keyboard.press('Escape'); await W(2500);
    await shot(p, 'd05-lesson-playing');
    await p.click('[data-p=voice]'); await W(300); await shot(p, 'd06-voice-pop'); await p.keyboard.press('Escape');
    await p.click('[data-p=aa]'); await p.click('#aa-vi'); await p.keyboard.press('Escape'); await W(300);
    await p.keyboard.press('Space'); await W(200);
    await p.click('#tr .ph-u'); await W(400); await shot(p, 'd07-phrase-popover'); await p.keyboard.press('Escape');
    await p.click('[data-p=kbd]'); await W(200); await shot(p, 'd08-kbd'); await p.keyboard.press('Escape');
    await p.goto(BASE + '#/lesson/fx-drama-01'); await W(1000); await p.click('[data-l=read-first]'); await W(300); await shot(p, 'd09-drama');
    // hands-free, 2 sentences with fake recognition
    await p.goto(BASE + '#/lesson/legacy-hello-s?m=sentence'); await W(1200); await shot(p, 'd10-handsfree-ready');
    await p.keyboard.press('Space');
    const sents = ["Hi, I'm Li. It's really nice to meet you.", 'I work as a product manager in Hanoi.'];
    for (let i = 0; i < 2; i++) {
      await p.waitForFunction(() => /Đến lượt bạn/.test(document.querySelector('.hf .stage')?.textContent || ''), null, { timeout: 15000 });
      if (i === 0) { await W(300); await shot(p, 'd11-handsfree-yourturn'); }
      await p.evaluate(t => window.__say(t), i === 0 ? sents[0] : 'I work as a product manager in Hanoi');
      await p.waitForFunction(() => /Nghe mẫu/.test(document.querySelector('.hf .stage')?.textContent || ''), null, { timeout: 15000 });
    }
    await p.click('[data-h=end]'); await W(2000);
    await shot(p, 'd12-handsfree-results');
    console.log('hf rows:', await p.$$eval('.rrow .score', els => els.map(e => e.textContent)));
    // flashcard with speech
    await p.goto(BASE + '#/lesson/legacy-hello-s'); await W(800); await p.click('.lesson-aside [data-saveall]'); await W(200);
    await p.goto(BASE + '#/notebook/review'); await W(500); await p.click('[data-rv=start]'); await W(400);
    await shot(p, 'd13-flash-front');
    const w = await p.evaluate(() => { const id = Object.keys(JSON.parse(localStorage.getItem('vg2.state')).notebook)[0]; return null; });
    await p.click('[data-f=flip]'); await W(300); await shot(p, 'd14-flash-back');
    await p.click('[data-q=vague]'); await W(300);
    await p.click('[data-f=speak]'); await W(300);
    const ans = await p.evaluate(() => { const st = JSON.parse(localStorage.getItem('vg2.state')); const t = document.querySelector('.fc .front').textContent; const c = Object.values(st.notebook).find(c => c.vi === t); return c && c.w; });
    await p.evaluate(t => window.__say(t), ans); await W(600); await shot(p, 'd15-flash-spoken');
    await p.goto(BASE + '#/notebook'); await W(500); await shot(p, 'd16-notebook');
    await p.goto(BASE + '#/review/mix'); await W(800); await shot(p, 'd17-review-mix');
    await p.goto(BASE + '#/pron/P01'); await W(800); await shot(p, 'd18-pron-unit');
    await p.goto(BASE + '#/pron'); await W(600); await shot(p, 'd19-pron');
    await p.goto(BASE + '#/me'); await W(600); await shot(p, 'd20-profile');
    await p.goto(BASE + '#/placement'); await W(500); await p.click('[data-pt=start]'); await W(300); await shot(p, 'd21-placement');
    await p.goto(BASE + 'design-system.html'); await W(1200); await shot(p, 'd22-design-system'); await shot(p, 'd22-design-system-full', true);
  }
  console.log('errors:\n' + (errs.join('\n') || 'none'));
  await b.close();
})();
