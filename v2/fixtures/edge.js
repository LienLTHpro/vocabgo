const { chromium } = require('playwright');
const FAKE_SR = `window.SpeechRecognition=class{start(){window.__rec=this;this.on=true}stop(){this.on=false;setTimeout(()=>this.onend&&this.onend(),20)}abort(){this.stop()}};window.webkitSpeechRecognition=window.SpeechRecognition;window.__say=t=>{const r=window.__rec;if(!r||!r.on)return false;const a=[{transcript:t}];a.isFinal=true;r.onresult({resultIndex:0,results:[a]});return true};`;
(async () => {
  const port = process.argv[2] || 8811;
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
  await c.addInitScript(FAKE_SR);
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('requestfailed', r => errs.push('FAIL ' + r.url() + ' ' + r.failure()?.errorText));
  const B = `http://localhost:${port}/`;
  await p.goto(B); await p.waitForTimeout(1000);
  await p.click('[data-ob=skip]'); await p.waitForTimeout(600);
  for (const r of ['today', 'library', 'pron', 'pron/P01', 'pron/P27', 'notebook', 'notebook/sentences', 'notebook/review', 'me', 'review/mix', 'review/levelup', 'lesson/legacy-money-m', 'lesson/nope', 'placement']) {
    await p.goto(B + '#/' + r); await p.waitForTimeout(700);
  }
  await p.goto(B + '#/placement'); await p.waitForTimeout(400); await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/e-placement-intro-' + port + '.png' });
  // mastery: card with 4 correct reads, speak correctly -> retired
  await p.goto(B + '#/lesson/legacy-hello-s'); await p.waitForTimeout(800);
  await p.click('.phr-inline [data-saveall]');
  await p.evaluate(() => { const st = VG.debug().ST; Object.values(st.notebook).forEach((c, i) => { c.correct = 4; }); });
  await p.goto(B + '#/notebook/review'); await p.waitForTimeout(400); await p.click('[data-rv=start]'); await p.waitForTimeout(300);
  await p.click('[data-f=speak]'); await p.waitForTimeout(300);
  const w = await p.evaluate(() => { const t = document.querySelector('.fc .front').textContent; return Object.values(VG.debug().ST.notebook).find(c => c.vi === t).w; });
  await p.evaluate(t => __say(t), w); await p.waitForTimeout(500); await p.click('[data-q=clear]'); await p.waitForTimeout(300);
  console.log('toast:', await p.evaluate(() => document.querySelector('.toast')?.textContent));
  console.log('retired:', await p.evaluate(() => Object.values(VG.debug().ST.notebook).filter(c => c.retired).length));
  // fake 5 done lessons -> resurface due; levelup pending
  await p.evaluate(() => { const st = VG.debug().ST; ['legacy-hello-s', 'legacy-music-s', 'legacy-daily-s', 'legacy-friends-s', 'legacy-family-s'].forEach((id, i) => { st.progress[id] = { status: 'done', doneAt: Date.now() - i * 1000, score: 60, listens: 1, parts: {}, sentences: { 0: { best: 40 + i, last: 40, wrongWords: ['really'] }, 2: { best: 65, last: 65, wrongWords: [] } } }; }); st.pendingLevelUp = { from: 'L2', to: 'L3', at: '2026-12-25' }; st.updatedAt = Date.now(); localStorage.setItem('vg2.state', JSON.stringify(st)); });
  await p.goto(B + '#/today'); await p.waitForTimeout(800); await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/e-today-levelup-' + port + '.png', fullPage: true });
  await p.goto(B + '#/review/resurface'); await p.waitForTimeout(800); await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/e-resurface-' + port + '.png' });
  await p.goto(B + '#/review/levelup'); await p.waitForTimeout(800);
  // skip through cards by flipping
  for (let i = 0; i < 12; i++) { const f = await p.$('[data-f=flip]'); if (!f) break; await f.click(); await p.waitForTimeout(100); await p.click('[data-q=vague]'); await p.waitForTimeout(100); }
  const nx = await p.$('#rv-next'); if (nx) { await nx.click(); await p.waitForTimeout(1200); }
  await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/e-levelup-sentences-' + port + '.png' });
  console.log('levelup pending after:', await p.evaluate(() => !!VG.debug().ST.pendingLevelUp));
  console.log('errors:', errs.filter(e => !/ERR_ABORTED/.test(e)).join('\n') || 'none');
  console.log('aborted reqs:', errs.filter(e => /ERR_ABORTED/.test(e)).length, errs.filter(e => /ERR_ABORTED/.test(e)).slice(0,2));
  await b.close();
})();
