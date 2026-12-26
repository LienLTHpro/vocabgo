// PNG icons from site/icon.svg: node v2/fixtures/make_icons.js (run from /home/claude/shadow)
const { chromium } = require('playwright'); const fs = require('fs');
const S = '/home/claude/shadow/v2/site/'; const svg = fs.readFileSync(S + 'icon.svg', 'utf8');
const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="512" height="512" rx="120"/, '<rect width="512" height="512" rx="0"');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [name, size, mask] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 1]]) {
    await p.setViewportSize({ width: size, height: size });
    // maskable: full-bleed square background, artwork scaled into the 80% safe zone
    const body = mask ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4B6BFF"/><stop offset="1" stop-color="#2440D8"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/><g transform="translate(51.2 51.2) scale(.8)">${inner.replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/<rect[^>]*\/>/, '')}</g></svg>`
      : svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
    await p.setContent(`<html><body style="margin:0;background:transparent">${body}</body></html>`);
    await p.screenshot({ path: S + name, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  await b.close(); console.log('icons ok');
})();
