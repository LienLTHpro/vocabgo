const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type()==='error' && console.log('CERR', m.text()));
  await p.goto('http://localhost:8811/design-system.html'); await p.waitForTimeout(1500);
  await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/d22-design-system-full.png', fullPage: true });
  await p.evaluate(() => document.querySelector('.icon-big').scrollIntoView()); await p.waitForTimeout(200);
  await p.screenshot({ path: '/home/claude/shadow/v2/fixtures/shots/d23-icons.png' });
  await b.close();
})();
