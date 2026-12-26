const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8811/'); await p.waitForTimeout(1500);
  await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/smoke.png' });
  console.log(await p.evaluate(() => location.hash));
  console.log('errors:', errs.join('\n') || 'none'); await b.close();
})();
