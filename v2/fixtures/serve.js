// Static server with HTTP Range support (like Cloudflare Pages). node serve.js <root> <port>
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || '/tmp/vgtest', port = +(process.argv[3] || 8811);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { r.writeHead(404); return r.end(); }
    const type = T[path.extname(f)] || 'application/octet-stream', range = q.headers.range;
    if (range) { const m = /bytes=(\d*)-(\d*)/.exec(range); let a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : st.size - 1; b = Math.min(b, st.size - 1);
      r.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
    r.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
  });
}).listen(port, () => console.log('serving', root, port));
