/* Bộ nghe giọng chạy ngay trên máy: nhận sóng tiếng 16 kHz, trả lại chữ. Không gửi giọng đi đâu. */
importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
let M = null, lang = '';
/* ---- đặc trưng tiếng nói (fbank 80 dải, cùng cách tính với Kaldi) ---- */
const N = 400, H = 160, F = 512, B = 80;
const win = Float32Array.from({ length: N }, (_, i) => Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)), 0.85));
const mel = f => 1127 * Math.log(1 + f / 700);
const bank = (() => { const lo = mel(20), hi = mel(7600), d = (hi - lo) / (B + 1), out = []; for (let b = 0; b < B; b++) { const l = lo + b * d, c = l + d, r = c + d, w = []; let s = -1; for (let i = 0; i < F / 2; i++) { const m = mel(i * 16000 / F); if (m > l && m < r) { if (s < 0) s = i; w.push(m <= c ? (m - l) / (c - l) : (r - m) / (r - c)); } } out.push([s, w]); } return out; })();
const cosT = new Float32Array(F / 2), sinT = new Float32Array(F / 2), rev = new Uint16Array(F); for (let i = 0; i < F / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / F); sinT[i] = Math.sin(2 * Math.PI * i / F); } for (let i = 0; i < F; i++) { let r = 0; for (let b = 0; b < 9; b++) r |= ((i >> b) & 1) << (8 - b); rev[i] = r; }
function fbank(x) {
  const T = Math.floor((x.length + H / 2) / H), out = new Float32Array(T * B), re = new Float32Array(F), im = new Float32Array(F), fr = new Float32Array(N);
  for (let t = 0; t < T; t++) {
    let s0 = t * H + H / 2 - N / 2, m = 0;
    for (let i = 0; i < N; i++) { let k = s0 + i; while (k < 0 || k >= x.length) k = k < 0 ? -k - 1 : 2 * x.length - 1 - k; fr[i] = x[k]; m += fr[i]; }
    m /= N; for (let i = 0; i < N; i++) fr[i] -= m; for (let i = N - 1; i > 0; i--) fr[i] -= 0.97 * fr[i - 1]; fr[0] -= 0.97 * fr[0];
    re.fill(0); im.fill(0); for (let i = 0; i < N; i++) re[rev[i]] = fr[i] * win[i];
    for (let n = 2; n <= F; n <<= 1) { const h = n >> 1, st = F / n; for (let i = 0; i < F; i += n) for (let j = 0; j < h; j++) { const c = cosT[j * st], s = sinT[j * st], a = i + j, b = a + h, tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
    for (let b = 0; b < B; b++) { const [s, w] = bank[b]; let e = 0; for (let i = 0; i < w.length; i++) { const k = s + i; e += w[i] * (re[k] * re[k] + im[k] * im[k]); } out[t * B + b] = Math.log(Math.max(e, 1.1920929e-7)); }
  }
  return [out, T];
}
/* ---- tải mô hình, có báo tiến độ, giữ lại trong máy ---- */
const FILES = ['encoder.onnx', 'decoder.onnx', 'joiner.onnx', 'tokens.txt'];
async function grab(u, note) {
  const c = await caches.open('vg2-asr').catch(() => null), hit = c && await c.match(u); if (hit) { const b = await hit.arrayBuffer(); note(b.byteLength); return b; }
  const r = await fetch(u); if (!r.ok) throw new Error('http ' + r.status); const rd = r.body.getReader(), ps = []; let n = 0;
  for (; ;) { const { done, value } = await rd.read(); if (done) break; ps.push(value); n += value.length; note(value.length); }
  const b = new Uint8Array(n); let o = 0; for (const p of ps) { b.set(p, o); o += p.length; }
  if (c) await c.put(u, new Response(b, { headers: { 'Content-Length': String(n) } })).catch(() => { });
  return b.buffer;
}
async function load(l, total) {
  if (M && lang === l) return; if (M) { for (const k of ['enc', 'dec', 'joi']) try { await M[k].release(); } catch { } M = null; }
  let got = 0, last = 0; const note = n => { got += n; if (got - last > 5e5 || got >= total) { last = got; postMessage({ prog: Math.min(1, got / total) }); } };
  const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false }, m = {};
  for (const [k, f] of [['enc', 0], ['dec', 1], ['joi', 2]]) m[k] = await ort.InferenceSession.create(new Uint8Array(await grab(new URL(l + '/' + FILES[f], self.location.href).href, note)), opt);
  m.tok = new TextDecoder().decode(await grab(new URL(l + '/tokens.txt', self.location.href).href, note)).trim().split('\n').map(x => x.slice(0, x.lastIndexOf(' ')));
  M = m; lang = l;
}
async function run(x) {
  const y = new Float32Array(x.length + 11200); y.set(x, 4800); const [f, T] = fbank(y);
  const e = await M.enc.run({ x: new ort.Tensor('float32', f, [1, T, B]), x_lens: new ort.Tensor('int64', BigInt64Array.from([BigInt(T)]), [1]) });
  const E = e.encoder_out, D = E.dims[2], L = Number(e.encoder_out_lens.data[0]), hyp = [0, 0], out = [];
  const dec = async () => (await M.dec.run({ y: new ort.Tensor('int64', BigInt64Array.from(hyp.slice(-2).map(BigInt)), [1, 2]) })).decoder_out;
  let d = await dec();
  for (let t = 0; t < L; t++) {
    const g = (await M.joi.run({ encoder_out: new ort.Tensor('float32', E.data.slice(t * D, (t + 1) * D), [1, D]), decoder_out: d })).logit.data;
    let b = 0; for (let i = 1; i < g.length; i++) if (g[i] > g[b]) b = i;
    if (b !== 0 && M.tok[b] !== '<unk>') { hyp.push(b); out.push([M.tok[b], t * 0.04 - 0.3]); d = await dec(); }
  }
  return { text: out.map(o => o[0]).join('').replace(/▁/g, ' ').trim().toLowerCase(), toks: out };
}
let q = Promise.resolve();
onmessage = ({ data: m }) => { q = q.then(async () => { try { if (m.load) { await load(m.load, m.total); postMessage({ id: m.id, ok: true }); } else { const t = performance.now(), r = await run(m.pcm); postMessage({ id: m.id, ok: true, ...r, ms: performance.now() - t }); } } catch (e) { postMessage({ id: m.id, err: String(e && e.message || e) }); } }); };
