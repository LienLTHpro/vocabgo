/* ================= kết quả đọc: hình theo mức, chữ màu trong câu, cách sửa ================= */
/* Bạn nhỏ hình bong bóng nói (cùng dáng logo). Nét mực và màu lấy từ tranh nhỏ PICS, tự đổi theo giao diện. */
const MOOD_BODY = '<path class="mb" d="M27 25h42a15 15 0 0 1 15 15v16a15 15 0 0 1-15 15H50L37 82V71H27a15 15 0 0 1-15-15V40a15 15 0 0 1 15-15z"/>';
const MOODS = {
  hi: `<g class="mv">${MOOD_BODY}<path d="M12 46C5 43 2 36 4 28M84 46c7-3 10-10 8-18"/><path d="M32 46c2-5 8-5 10 0M54 46c2-5 8-5 10 0"/><path class="mm" d="M39 53h18c0 7-4 11-9 11s-9-4-9-11z"/><path class="ck" d="M25 54h6M65 54h6"/></g>`,
  md: `<g class="mv">${MOOD_BODY}<path class="hb" d="M13 36h70v7H13z"/><path class="hb" d="M83 37l9-6 1 7-8 3 8 6-6 4-5-8"/><path d="M12 56c-5 1-8 5-8 9"/><path d="M84 56c5 0 8-3 9-8"/><circle class="fi" cx="93" cy="55" r="0"/><circle class="fk" cx="37" cy="51" r="2.6"/><circle class="fk" cx="59" cy="51" r="2.6"/><path d="M42 58c3 4 9 4 12 0"/><path class="ck" d="M27 57h5M64 57h5"/></g><g class="am"><path d="M88 22l3-6M80 18l0-7M95 28l6-2"/></g>`,
  lo: `<g class="mv">${MOOD_BODY}<path d="M12 56c-6 2-8 7-8 13M84 56c6 2 8 7 8 13"/><path d="M31 42l8-3M65 42l-8-3"/><circle class="fk" cx="37" cy="48" r="2.8"/><circle class="fk" cx="59" cy="48" r="2.8"/><path d="M41 61c3-5 11-5 14 0"/><path class="ck" d="M26 55h5M65 55h5"/></g><path class="tr1" d="M35 53c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z"/>`
};
const CONF = [[10, 14, 1], [22, 6, 3], [36, 12, 5], [48, 3, 2], [60, 11, 4], [73, 5, 1], [86, 13, 3], [16, 22, 4], [80, 21, 5]];
/* go: chạy chuyển động một lần */
function MOOD(m, go) {
  if (!MOODS[m]) return '';
  const cf = m === 'hi' ? CONF.map(([x, y, c], i) => i % 2 ? `<circle class="cf p${c}" style="--i:${i}" cx="${x}" cy="${y}" r="2.6"/>` : `<rect class="cf p${c}" style="--i:${i}" x="${x - 2}" y="${y - 3}" width="4.5" height="7" rx="1.2" transform="rotate(${(i * 37) % 90 - 40} ${x} ${y})"/>`).join('') : '';
  return `<svg class="mood ${m} ${go ? 'go' : ''}" viewBox="0 0 104 88" aria-hidden="true">${cf}${MOODS[m]}</svg>`;
}
/* từ cần sửa: từ, nghe, nghe chậm, mẹo ngắn */
function fixRows(L, gi, r, max = 4) {
  const s = L ? L.flat[gi] : null, sy = P.han && s ? sylOf(s.py) : [], seen = new Set(), out = [];
  r.words.forEach((w, k) => { const c = cleanW(w); if (r.okWord[k] || !isWord(w) || !c || seen.has(c.toLowerCase())) return; seen.add(c.toLowerCase()); out.push({ c, k, py: P.han ? sy[k] || pyOf(c) : '', tone: r.tone?.[k] }); });
  return out.slice(0, max).map(x => `<div class="fix"><b data-c>${esc(x.c)}${x.py ? ` <i>${esc(x.py)}</i>` : ''}</b><button class="ib sm" data-word="${esc(x.c)}" data-k="${x.k}" aria-label="Nghe ${esc(x.c)}">${I('spk')}</button><button class="ib sm" data-wslow="${esc(x.c)}" data-k="${x.k}" aria-label="Nghe chậm ${esc(x.c)}">${I('speed')}</button><span>${P.han && x.tone ? '<em>Sai thanh.</em> ' : ''}${esc(wordHint(x.c))}</span></div>`).join('');
}
const fixedWords = r => uniq((r.fixed || []).map((f, k) => f ? cleanW(r.words[k]) : '').filter(Boolean));
/* thẻ kết quả ngay dưới câu. old: đang đọc lại, đây là kết quả lần trước */
function resHTML(SH, gi, r, o = {}) {
  const m = scoreCls(r.pct), t = tally(r), fx = o.old ? [] : fixedWords(r), rows = fixRows(SH.L, gi, r);
  return `<div class="res ${m}"><div class="sc">${MOOD(m, o.go)}<span><b>${SC_NAME[m]}</b><small>${o.old ? 'Lần trước · ' : ''}${tallyText(t)}</small>${SH.blob && !o.old ? `<button class="btn sec sm" data-d="mine">${I('play')}Giọng bạn</button>` : ''}</span></div>
    ${fx.length ? `<p class="fixed-l">${I('check', 'ic-s')}<span>Đã sửa được: <b data-c>${esc(fx.slice(0, 6).join(P.han ? '、' : ', '))}</b></span></p>` : ''}
    ${rows ? `<div class="fixes">${rows}</div>` : ''}</div>`;
}
/* tô màu ngay trên câu mẫu */
function markSent(big, r) {
  if (!big) return; const els = $$(P.han ? 'ruby' : '.w', big); big.classList.toggle('scored', !!r);
  els.forEach((el, k) => { const bad = r && !r.okWord[k] && isWord(r.words[k] || ''), fx = r && r.fixed?.[k];
    el.classList.toggle('w-bad', !!bad); el.classList.toggle('w-tone', !!(bad && r.tone?.[k])); el.classList.toggle('w-fix', !!fx); el.classList.toggle('w-ok', !!(r && !bad));
    if (bad) { el.dataset.word = cleanW(r.words[k]); el.dataset.k = k; el.setAttribute('role', 'button'); } else { delete el.dataset.word; el.removeAttribute('role'); } });
}
/* nghe một từ: tệp từ có sẵn, rồi giọng của máy, không có thì cắt đúng khúc đó trong câu mẫu */
async function hearWord(SH, w, k, rate = 1) {
  if (D.words[wkey(w)]) return sayWord(w, rate);
  const s = SH.L.flat[SH.list[SH.pos]], tr = s && trackFor(SH.L, drillVoice(SH), s.gi);
  if (tr && k != null && !(await deviceVoice())) {
    const m = [...s.en.matchAll(P.han ? /[\u3400-\u9fff]/g : /\S+/g)][k]; if (!m) return false;
    const [a, b] = chunkTime(tr, s, { a: m.index, b: m.index + m[0].length }), pad = P.han ? .06 : .1;
    return playClip(tr.file, Math.max(tr.span[0], a - pad), Math.min(tr.span[1], b + pad), rate);
  }
  return sayWord(w, rate);
}
/* điểm cả bài: gộp số từ đúng của mọi câu */
function sumTally(rows) { return rows.reduce((o, r) => r.t ? { n: o.n + r.t.n, ok: o.ok + r.t.ok } : o, { n: 0, ok: 0 }); }

/* ================= bấm nghe: đang tải thì quay, lỗi mạng thì có Thử lại ngay cạnh nút ================= */
const AUI = { btn: null, at: 0, t: 0, dog: 0 };
const AUD_BTN = '[data-au],[data-p=play],[data-l=hero-play],[data-l=pill-play],[data-d=model],[data-d=slow],[data-say-ph],[data-x=w],[data-x=ex],[data-x=ctx],[data-it],[data-pass=play],[data-tw],[data-f=say],[data-f=ex],[data-pt=hear],[data-pt=play],button[data-word],[data-wslow],[data-cs],[data-try]';
const mainPlay = () => $('[data-p=play]') || $('.rdock [data-d=model]') || $('[data-d=model]');
function audHeard(force) {
  if (force !== true && AUI.at && performance.now() - AUI.at < 60) return;
  clearTimeout(AUI.t); clearInterval(AUI.dog); $$('.a-load').forEach(b => b.classList.remove('a-load')); AUI.btn = null; AUI.at = 0;
}
function audSpin() { clearTimeout(AUI.t); AUI.t = setTimeout(() => { const b = AUI.btn && AUI.btn.isConnected ? AUI.btn : mainPlay(); if (b) b.classList.add('a-load'); if (b && b.matches('[data-l]')) mainPlay()?.classList.add('a-load'); }, 200); }
/* playSeq gọi: tiếng của bài đang được tải */
function audWait(tok) { if (!AUI.btn || !AUI.btn.isConnected) AUI.btn = mainPlay(); AUI.at = performance.now(); audSpin(); clearInterval(AUI.dog); const t0 = performance.now(); AUI.dog = setInterval(() => { if (tok !== PL.tok || !PL.playing) audHeard(true); else if (performance.now() - t0 > 60000) clearInterval(AUI.dog); }, 250); }
function audFail(retry) {
  let a = AUI.btn && AUI.btn.isConnected && AUI.btn.getClientRects().length ? AUI.btn : mainPlay(); audHeard(true); $$('.a-bub').forEach(x => x.remove());
  if (!a) { toast('Chưa tải được tiếng. Thử lại sau một lát.'); return; }
  const b = document.createElement('button'); b.className = 'a-bub'; b.innerHTML = `<span>${trStr('Chưa tải được tiếng')}</span><b>${I('redo', 'ic-s')}${trStr('Thử lại')}</b>`; b.setAttribute('aria-label', trStr('Chưa tải được tiếng') + '. ' + trStr('Thử lại')); document.body.appendChild(b);
  const r = a.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, fx = !!a.closest('.player,#layer'); let top = r.top - h - 10; if (top < 60) top = r.bottom + 10;
  b.style.position = fx ? 'fixed' : 'absolute'; b.style.left = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12) + 'px'; b.style.top = top + (fx ? 0 : scrollY) + 'px'; b.style.setProperty('--ax', clamp(r.left + r.width / 2 - parseFloat(b.style.left), 18, w - 18) + 'px'); b.classList.toggle('below', top > r.top);
  b.onclick = e => { e.stopPropagation(); b.remove(); if (a.isConnected) AUI.btn = a; retry(); };
}
addEventListener('hashchange', () => $$('.a-bub').forEach(x => x.remove()));
document.addEventListener('click', e => {
  const b = e.target.closest(AUD_BTN); if (e.target.closest('.a-bub')) return;
  if (e.target.closest('button,.s,.cine-stage')) $$('.a-bub').forEach(x => x.remove());
  if (!b || b.disabled) return; audHeard(true);
  if (PL.playing && b.matches('[data-p=play],[data-l=hero-play],[data-l=pill-play]')) return; /* bấm để dừng */
  AUI.btn = b; AUI.at = performance.now(); audSpin();
  /* giọng của máy không báo đang phát qua thẻ tiếng, nên hỏi thẳng. Quá lâu thì coi như lỗi mạng. */
  const t0 = AUI.at; clearInterval(AUI.dog);
  AUI.dog = setInterval(() => { let sp = false; try { sp = speechSynthesis.speaking; } catch { } const el = performance.now() - t0; if (sp || $('.toast') && el > 300) audHeard(true); else if (el > 25000 && !PL.playing) audFail(() => b.click()); }, 200);
}, true);
for (const el of [AUD, CLIP, MINE]) el.addEventListener('playing', () => { if (el.src !== HUSH) audHeard(true); });
CLIP.addEventListener('error', () => { const b = AUI.btn; if (b && CLIP.getAttribute('src')) audFail(() => b.click()); });
/* iPhone chỉ cho giọng của máy đọc nếu lần đầu gọi ngay trong lúc chạm */
document.addEventListener('click', () => { try { if (IS_IOS && 'speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch { } }, { capture: true, once: true });

/* ================= giọng đọc ================= */
Object.assign(VOICE_META, { nu: { name: 'Giọng nữ', desc: '' }, nam: { name: 'Giọng nam', desc: '' } });
const V_SEX = { nu: 'f', heart: 'f', emma: 'f', nam: 'm', michael: 'm', fenrir: 'm' };
/* giọng người học chọn; bài không có thì lấy giọng cùng nam/nữ, rồi mới tới giọng đầu tiên */
function bestVoice(vs, pv = prefs().voice) {
  if (vs[0] === 'song') return 'song'; if (vs.includes(pv)) return pv; if (vs.includes('cast')) return 'cast';
  return vs.find(v => V_SEX[pv] && V_SEX[v] === V_SEX[pv]) || vs[0] || 'claude';
}
/* mọi giọng có tệp thật, kèm số bài */
function fileVoices() {
  const n = {}; D.index.forEach(e => Object.keys(D.timing[e.id] || {}).forEach(v => { if (V_SEX[v]) n[v] = (n[v] || 0) + 1; }));
  let vs = ['nu', 'nam', 'heart', 'michael', 'fenrir', 'emma'].filter(v => n[v]); const seen = new Set();
  vs = vs.filter(v => { const k = voiceName(v); if (seen.has(k)) return false; seen.add(k); return true; });
  return vs.map(v => ({ v, n: n[v] }));
}
/* nghe thử: câu đầu của một bài gần trình độ có giọng đó */
function tryVoice(v) {
  const e = D.index.filter(x => D.timing[x.id]?.[v]).sort((a, b) => Math.abs(lvlN(a.level) - lvlN(ST.profile.level)) - Math.abs(lvlN(b.level) - lvlN(ST.profile.level)))[0]; if (!e) return;
  const t = Object.values(D.timing[e.id][v])[0]; if (t?.spans?.[0]) playClip(t.file, t.spans[0][0], t.spans[0][1], 1);
}
const itemsTm = id => { const t = D.timing[id]; if (!t) return null; const v = t[bestVoice(Object.keys(t).filter(k => t[k]?.items))]; return v?.items || null; };
