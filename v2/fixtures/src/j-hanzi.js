/* ================= tiếng Trung: mục "Âm & chữ", thẻ chữ Hán, ôn nhanh, lộ trình theo path.json =================
   Dữ liệu: hanzi.json (320 chữ, 40 bộ), strokes.json (nét, nạp khi cần), path.json. Nét vẽ bằng SVG, không dùng thư viện.
   #/sound · #/sound/hanzi · #/hanzi/basics · #/hanzi/H01 · #/hanzi/H01/人 · #/hanzi/quiz/H01 · #/hanzi/quiz/mix */
PICS.sound = [3, '<text x="14" y="34" style="font-size:23px;font-weight:600">a</text><path d="M7.500 11.500l6 6 7-8.500" class="k3" stroke-width="3.200"/><rect x="23" y="15" width="19" height="21" rx="4.500" class="f0"/><text x="32.500" y="31" style="font-size:15px">字</text>'];
PICS.hanzi = [3, '<rect x="9.500" y="9.500" width="29" height="29" rx="5" class="f0"/><text x="24" y="32" style="font-size:21px">字</text>'];
Object.assign(ICONS, {
  /* chữ ǎ và chữ 文 đứng cạnh nhau */
  sound: '<circle cx="5.900" cy="15.700" r="3.300"/><path d="M9.200 12.300v6.800M2.800 5.300l2.900 2.900 3.500-4" /><path d="M17.200 6.300v2.200M12.800 9.300h8.800M19.900 9.300c-.9 4.200-3.200 7.600-6.700 9.700M14.500 9.300c.9 4.200 3.200 7.600 6.700 9.700"/>',
  stepb: '<path d="M14.500 6.500L9 12l5.500 5.500M6 6.500v11"/>', stepf: '<path d="M9.500 6.500L15 12l-5.500 5.500M18 6.500v11"/>'
});
/* bảng chữ dựng một lần từ hanzi.json */
function hzInit() {
  D.hz = {}; D.hsets = (D.hanzi?.sets || []).filter(s => s && s.chars?.length);
  D.hsets.forEach(s => s.chars.forEach(c => { c.set = s.id; D.hz[c.c] = c; }));
  hzVoice();
}
/* không chờ: máy trả danh sách giọng chậm thì lần sau dùng */
function hzVoice() { Promise.resolve(deviceVoice()).then(v => { HZ.voice = !!v; }); }
const hzSet = id => (D.hsets || []).find(s => s.id === id);
const hzMem = () => ST.hz || (ST.hz = {});
const hzDone = () => ST.hanziDone || (ST.hanziDone = {});
const hzLearned = () => (D.hsets || []).flatMap(s => s.chars).filter(c => hzMem()[c.c]);
const hzTitle = s => trStr(s.title_vi);
let strokesP = null;
function loadStrokes() { return strokesP || (strokesP = getJSON(P.base + 'data/strokes.json').then(o => { if (!o) strokesP = null; D.strokes = o || {}; return D.strokes; })); }
/* tiếng của chữ và từ: đoạn ghi âm thật nếu có, không thì giọng máy. Chữ nhiều âm thì đọc từ đầu tiên của chữ đó */
function sayHan(x) {
  if (x.a) return playClip(x.a[0], x.a[1], x.a[2], 1);
  if (x.x && x.words?.[0]) return sayHan(x.words[0]);
  stopAll(); return speakIfAble(x.w || x.c, 0.85);
}

/* ---------- khung nét tự chạy ----------
   Mỗi nét là hình đầy (path) làm khuôn cắt; một đường to chạy dọc giữa nét lộ dần hình đó, đúng chiều bút. */
let hzUid = 0;
function hzStage(host, c, o = {}) {
  const d = D.strokes?.[c];
  if (!d) { host.innerHTML = `<span class="hz-plain" lang="zh" data-c>${esc(c)}</span>`; return null; }
  const id = 'hz' + (++hzUid), n = d.s.length, slowK = 0.42;
  const pts = m => { const a = []; for (let i = 0; i < m.length; i += 2) a.push([m[i], m[i + 1]]); return a; };
  const len = m => { const p = pts(m); let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
  const lens = d.m.map(len);
  host.innerHTML = `<svg class="hz-svg" viewBox="0 0 1024 1024" role="img" aria-label="Thứ tự nét của chữ ${esc(c)}">
    ${o.grid === false ? '' : '<g class="hz-grid"><rect x="6" y="6" width="1012" height="1012" rx="56"/><path d="M512 10V1014M10 512H1014"/></g>'}
    <defs>${d.s.map((p, i) => `<clipPath id="${id}-${i}"><path d="${p}"/></clipPath>`).join('')}</defs>
    <g transform="translate(0 900) scale(1 -1)"><g class="hz-base">${d.s.map(p => `<path d="${p}"/>`).join('')}</g>
    ${d.s.map((p, i) => `<path class="hz-full" data-i="${i}" d="${p}" visibility="hidden"/><g clip-path="url(#${id}-${i})"><path class="hz-run" data-i="${i}" d="M${pts(d.m[i]).map(x => x.join(' ')).join('L')}" stroke-dasharray="${lens[i] + 220} ${lens[i] + 260}" visibility="hidden"/></g>`).join('')}</g></svg>`;
  const full = $$('.hz-full', host), run = $$('.hz-run', host), base = $$('.hz-base path', host);
  const S = { n, i: 0, slow: !!o.slow, playing: false, raf: 0, only: o.only };
  /* vẽ trạng thái: i nét đã xong, nét thứ i đang ở phần p */
  const paint = (i, p = 0) => {
    for (let k = 0; k < n; k++) {
      const done = k < i, now = k === i && p > 0;
      full[k].setAttribute('visibility', done ? 'visible' : 'hidden'); full[k].classList.toggle('last', done && k === i - 1 && !p && !o.noLast);
      run[k].setAttribute('visibility', now ? 'visible' : 'hidden');
      if (now) run[k].setAttribute('stroke-dashoffset', String((lens[k] + 110) * (1 - p)));
    }
  };
  const tell = () => o.on && o.on(S);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = () => { S.playing = false; cancelAnimationFrame(S.raf); };
  S.stop = () => { stop(); tell(); };
  S.go = i => { stop(); S.i = clamp(i, 0, n); paint(S.i); tell(); };
  S.play = (from = 0, to = n) => {
    stop(); S.playing = true; S.i = from; paint(from); tell(); let t0 = performance.now() + 160;
    const step = t => {
      if (!S.playing) return; if (!host.isConnected) { S.playing = false; return; }
      const k = S.slow ? slowK : 1, dur = clamp(lens[S.i] * 0.85, 260, 900) / k;
      const p = still ? (t - t0 > 450 / k ? 1 : 0) : clamp((t - t0) / dur, 0, 1);
      if (p >= 1) { S.i++; paint(S.i); t0 = t + (S.i < to ? 130 / k : 0); if (S.i >= to) { S.playing = false; if (to === n) full.forEach(x => x.classList.remove('last')); tell(); o.onEnd && o.onEnd(); return; } tell(); }
      else paint(S.i, p > 0 ? p * (2 - p) * .25 + p * .75 : 0);
      S.raf = requestAnimationFrame(step);
    };
    S.raf = requestAnimationFrame(step);
  };
  /* chỉ chạy một nét trên nền chữ mờ (dùng ở phần 8 nét) */
  S.playOnly = k => { stop(); S.playing = true; paint(0); let t0 = performance.now() + 160; const dur = still ? 1 : clamp(lens[k] * 1.3, 450, 1100);
    const step = t => { if (!S.playing || !host.isConnected) return; const p = clamp((t - t0) / dur, 0, 1); if (p >= 1) { run[k].setAttribute('visibility', 'hidden'); full[k].setAttribute('visibility', 'visible'); full[k].classList.add('last'); S.playing = false; return; } if (p > 0) { run[k].setAttribute('visibility', 'visible'); run[k].setAttribute('stroke-dashoffset', String((lens[k] + 110) * (1 - p))); } S.raf = requestAnimationFrame(step); };
    S.raf = requestAnimationFrame(step); };
  S.mark = (k, cls) => { full[k].setAttribute('visibility', 'visible'); full[k].classList.add(cls); };
  S.base = base;
  paint(o.at || 0); S.i = o.at || 0;
  return S;
}
/* chạy khi cuộn tới, mỗi khung một lần */
function hzWhenSeen(els, f) {
  if (!('IntersectionObserver' in window)) { els.forEach(f); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); f(e.target); } }), { threshold: .6 });
  els.forEach(e => io.observe(e)); onLeave(() => io.disconnect());
}

/* ---------- thẻ chữ ---------- */
const hzTap = t => [...String(t)].map(c => D.hz?.[c] ? `<button class="hzt" data-hz="${c}" lang="zh" data-c>${c}</button>` : `<span data-c>${esc(c)}</span>`).join('');
function hzCardHTML(c) {
  return `<div class="hz-stage" data-hzstage></div>
    <div class="hz-ctl"><span class="hz-count" data-hzn aria-live="off"></span><button class="ib" data-hzc="back" aria-label="Lùi một nét">${I('stepb')}</button><button class="hz-play" data-hzc="play" aria-label="Chạy lại các nét">${I('replay')}</button><button class="ib" data-hzc="fwd" aria-label="Thêm một nét">${I('stepf')}</button><button class="chip" data-hzc="slow" aria-label="Chạy chậm" aria-pressed="${!!prefs().hzSlow}">Chậm</button></div>
    <div class="hz-id"><span class="hz-py" data-c>${esc(c.py)}</span><button class="ib" data-hzsay="c" aria-label="Nghe chữ này">${I('spk')}</button><p class="hz-vi" data-c>${esc(c.vi)}</p>${c.hv ? `<p class="hz-hv"><span>Âm Hán Việt</span> <b data-c>${esc(c.hv)}</b></p>` : ''}</div>
    ${c.tip_vi ? `<p class="hz-tip">${I('bulb', 'ic-s')}<span data-c>${esc(c.tip_vi)}</span></p>` : ''}
    ${c.parts ? `<div class="hz-row"><span class="hz-lab">Gồm</span><span class="hz-parts">${hzTap(c.parts)}</span></div>` : ''}
    <div class="hz-words">${(c.words || []).slice(0, 2).map((w, i) => `<div class="hz-word"><span class="hz-w" lang="zh" data-c>${hanHTML(w.w, w.py)}</span><span class="hz-m" data-c>${esc(w.vi)}</span><button class="ib" data-hzsay="${i}" aria-label="Nghe từ này">${I('spk')}</button></div>`).join('')}</div>`;
}
/* gắn khung nét và các nút vào một chỗ chứa đã có hzCardHTML */
function hzBind(box, c) {
  let S = null; const cnt = $('[data-hzn]', box), pb = $('[data-hzc=play]', box);
  const on = s => { cnt.textContent = trStr(s.i >= s.n && !s.playing ? `${s.n} nét` : `Nét ${Math.min(s.n, s.i + (s.playing ? 1 : 0))}/${s.n}`); pb.innerHTML = I(s.playing ? 'pause' : s.i > 0 && s.i < s.n ? 'play' : 'replay'); pb.setAttribute('aria-label', trStr(s.playing ? 'Tạm dừng' : 'Chạy lại các nét')); };
  loadStrokes().then(() => { const h = $('[data-hzstage]', box); if (!h || !h.isConnected) return; S = hzStage(h, c.c, { slow: !!prefs().hzSlow, on }); if (S) { on(S); setTimeout(() => S.play(), 250); } else $('.hz-ctl', box).hidden = true; });
  const click = e => {
    const b = e.target.closest('[data-hzc],[data-hzsay]'); if (!b) return false; const k = b.dataset.hzc;
    if (b.dataset.hzsay) { sayHan(b.dataset.hzsay === 'c' ? c : c.words[+b.dataset.hzsay]); return true; }
    if (!S) return true;
    if (k === 'play') { if (S.playing) S.stop(); else S.play(S.i > 0 && S.i < S.n ? S.i : 0); }
    if (k === 'back') S.go(S.i - 1);
    if (k === 'fwd') { if (S.i >= S.n) S.go(0); S.play(S.i, Math.min(S.n, S.i + 1)); }
    if (k === 'slow') { S.slow = !S.slow; prefs().hzSlow = S.slow; save(); b.setAttribute('aria-pressed', String(S.slow)); S.play(); }
    return true;
  };
  return { click };
}
/* mở thẻ chữ ngay trong bài */
function hzSheet(ch, extra) {
  const c = D.hz?.[ch]; if (!c) return;
  if (!extra || !extra.keep) stopAll();
  const s = hzSet(c.set);
  const box = openPop(null, `${sheetHead(`<span lang="zh" data-c>${esc(ch)}</span>`)}<div class="hz-card">${hzCardHTML(c)}</div>
    <div class="hz-more">${extra?.gi != null ? `<button class="btn sec" data-hzgi>${I('play')}Nghe câu này</button>` : ''}<a class="btn sec" href="#/hanzi/${s.id}">${I('sound')}Học cả bộ</a></div>`, { sheet: true, cls: 'hz-sheet', label: 'Chữ ' + ch, noFocus: true });
  const h = hzBind(box, c); hzMem()[ch] = hzMem()[ch] || { ok: 0, no: 0, at: dayKey() }; save();
  box.onclick = e => { const t = e.target.closest('[data-hz]'); if (t) { hzSheet(t.dataset.hz); return; } if (e.target.closest('[data-hzgi]')) { closeLayer(); extra.play(); return; } h.click(e); };
  i18nApply(box);
}
/* bấm vào một chữ trong bài: đang nghe mà bấm sang câu khác thì vẫn là tua tới câu đó */
document.addEventListener('click', e => {
  if (!P.han || !D.hz) return;
  const rb = e.target.closest?.('ruby,[data-hzp]'); if (!rb || rb.closest('.hz-card,.ph-u,button,a,.wl')) return;
  if (!rb.closest('#view,#layer') || !['lesson', 'pron', 'review'].includes(VIEW) || $('.recbtn.on') || MIC.rec || MIC.sr) return;
  const ch = rb.dataset.hzp || (rb.firstChild?.nodeValue || '').trim(); if (!D.hz[ch]) return;
  const row = rb.closest('.s[data-gi]'), gi = row && LV.mode === 'listen' ? +row.dataset.gi : null;
  if (LV.lpFired || LV.blindNow || (gi != null && PL.playing && gi !== LV.cur)) return;
  e.stopPropagation(); e.preventDefault(); hzSheet(ch, gi != null ? { gi, play: () => listenPlay(gi) } : null);
}, true);
const hzPlain = t => P.han ? [...String(t)].map(c => D.hz?.[c] ? `<span data-hzp="${c}">${c}</span>` : esc(c)).join('') : esc(t);

/* ---------- mục Âm & chữ ---------- */
const HZ = { lv: null, voice: true };
function viewSound(V, seg) {
  if (!P.han) { location.replace('#/pron'); return; }
  const sub = seg[0] === 'hanzi' ? 'hanzi' : seg[0] === 'pron' ? 'pron' : (prefs().soundTab || 'pron'), last = prefs().soundTab;
  if (last !== sub) { prefs().soundTab = sub; save(); }
  V.innerHTML = `<div class="wrap"><div class="page-h"><h1>Âm & chữ</h1></div>
    <div class="seg" role="tablist"><a role="tab" class="segbtn" href="#/sound/pron" aria-selected="${sub === 'pron'}">Phát âm</a><a role="tab" class="segbtn" href="#/sound/hanzi" aria-selected="${sub === 'hanzi'}">Chữ Hán</a></div><div id="snd"></div></div>`;
  const body = $('#snd');
  if (sub === 'pron') { const box = document.createElement('div'); body.appendChild(box); viewPron(box, []); $('.page-h', box)?.remove(); const w = $('.wrap', box); if (w) w.className = ''; return; }
  const lvs = LEVELS.filter(l => D.hsets.some(s => s.level === l)); if (!lvs.length) { body.innerHTML = '<div class="empty"><b>Chưa có bài chữ Hán</b></div>'; return; }
  if (!lvs.includes(HZ.lv)) HZ.lv = lvs[Math.min(lvs.length - 1, lvlN(ST.profile.level))];
  const mem = hzMem(), all = D.hsets.reduce((a, s) => a + s.chars.length, 0), got = hzLearned().length, next = D.hsets.find(s => s.level === HZ.lv && !hzDone()[s.id]);
  body.innerHTML = `<div class="hz-top"><a class="card hz-basic" href="#/hanzi/basics"><span class="hz-mini" ></span><span><b>Nét và thứ tự viết</b><small>8 nét, 7 quy tắc</small></span>${I('right', 'chev-r')}</a>
      ${got ? `<div class="card hz-prog"><span><b>${got}/${all}</b> chữ đã học<i class="bar"><i style="width:${Math.max(2, got / all * 100)}%"></i></i></span>${got >= 4 ? `<a class="btn sm" href="#/hanzi/quiz/mix">Ôn chữ</a>` : ''}</div>` : ''}</div>
    <div class="seg hz-lv" role="group" aria-label="Chọn cấp">${lvs.map(l => `<button data-hzlv="${l}" aria-pressed="${HZ.lv === l}">${CEFR[l]}</button>`).join('')}</div>
    <div class="hz-sets">${D.hsets.filter(s => s.level === HZ.lv).map(s => { const dn = !!hzDone()[s.id]; return `<a class="card hz-set ${s === next ? 'next' : ''}" href="#/hanzi/${s.id}"><span class="hz-seth"><b data-c>${esc(hzTitle(s))}</b>${dn ? `<span class="sglyph done" role="img" aria-label="Xong">${I('check')}</span>` : s === next ? '<span class="tag blue">Học tiếp</span>' : ''}</span><span class="hz-chars" lang="zh" data-c>${s.chars.map(c => `<i class="${mem[c.c] ? 'on' : ''}">${c.c}</i>`).join('')}</span></a>`; }).join('')}</div>`;
  body.onclick = e => { const b = e.target.closest('[data-hzlv]'); if (b) { HZ.lv = b.dataset.hzlv; const y = scrollY; viewSound(V, ['hanzi']); i18nApply(V); scrollTo(0, y); } };
  const mini = $('.hz-mini', body);
  loadStrokes().then(() => { if (mini.isConnected) { const S = hzStage(mini, '小', { grid: false }); S && S.play(); } });
}

function viewHanzi(V, seg) {
  if (!P.han || !D.hsets?.length) { location.replace('#/today'); return; }
  if (seg[0] === 'basics') return viewHzBasics(V);
  if (seg[0] === 'quiz') return viewHzQuiz(V, seg[1] || 'mix');
  const s = hzSet(seg[0]); if (!s) { location.replace('#/sound/hanzi'); return; }
  const c = seg[1] && s.chars.find(x => x.c === seg[1]);
  if (c) return viewHzCard(V, s, c);
  const mem = hzMem(), first = s.chars.find(x => !mem[x.c]) || s.chars[0], started = s.chars.some(x => mem[x.c]);
  V.innerHTML = `<div class="ubar"><a class="ib" href="#/sound/hanzi" aria-label="Quay lại" data-back>${I('back')}</a></div>
    <div class="wrap hz-page"><div class="uhead"><h1 data-c>${esc(hzTitle(s))}</h1><p class="lvmeta">${lvBadge(s.level)}<span>${s.chars.length} chữ</span></p>${s.goal_vi ? `<p class="usum" data-c>${esc(s.goal_vi)}</p>` : ''}</div>
    <div class="hz-grid8">${s.chars.map(x => `<a class="card hz-tile ${mem[x.c] ? 'on' : ''}" href="#/hanzi/${s.id}/${encodeURIComponent(x.c)}"><b lang="zh" data-c>${x.c}</b><span data-c>${esc(x.py)}</span><small data-c>${esc(x.vi)}</small>${mem[x.c] ? `<i role="img" aria-label="Đã học">${I('check')}</i>` : ''}</a>`).join('')}</div>
    <div class="hz-cta"><a class="btn lg" href="#/hanzi/${s.id}/${encodeURIComponent(first.c)}">${I('play')}${started ? 'Học tiếp' : 'Học từng chữ'}</a><a class="btn sec lg" href="#/hanzi/quiz/${s.id}">Ôn chữ</a></div>
    ${s.id === D.hsets[0].id ? '<p class="hz-link"><a class="link" href="#/hanzi/basics">Xem 8 nét cơ bản trước</a></p>' : ''}</div>`;
}
function viewHzCard(V, s, c) {
  const i = s.chars.indexOf(c), nx = s.chars[i + 1], mem = hzMem();
  if (!mem[c.c]) { mem[c.c] = { ok: 0, no: 0, at: dayKey() }; logDay({ lesson: 'hanzi-' + s.id }); save(); }
  V.innerHTML = `<div class="ubar"><a class="ib" href="#/hanzi/${s.id}" aria-label="Quay lại" data-back>${I('back')}</a><h2 data-c>${esc(hzTitle(s))}</h2><span class="hz-pos">${i + 1}/${s.chars.length}</span></div>
    <div class="wrap hz-page"><nav class="hz-strip" aria-label="Các chữ trong bộ">${s.chars.map(x => `<a href="#/hanzi/${s.id}/${encodeURIComponent(x.c)}" data-hzgo lang="zh" data-c ${x === c ? 'aria-current="true"' : ''} class="${mem[x.c] ? 'on' : ''}">${x.c}</a>`).join('')}</nav>
    <div class="card hz-card">${hzCardHTML(c)}</div>
    <div class="hz-next">${nx ? `<a class="btn lg block" data-hzgo href="#/hanzi/${s.id}/${encodeURIComponent(nx.c)}"><span>Chữ tiếp</span> <span lang="zh" data-c>${nx.c}</span>${I('right')}</a>` : `<a class="btn lg block" data-hzgo href="#/hanzi/quiz/${s.id}"><span>Ôn ${s.chars.length} chữ này</span>${I('right')}</a>`}</div></div>`;
  const h = hzBind($('.hz-card', V), c);
  V.onclick = e => {
    const g = e.target.closest('[data-hzgo]'); if (g) { e.preventDefault(); stopAll(); location.replace(g.getAttribute('href')); return; } /* không chất thêm lịch sử: nút Quay lại về thẳng bộ chữ */
    const t = e.target.closest('[data-hz]'); if (t) { hzSheet(t.dataset.hz); return; }
    h.click(e);
  };
}

/* ---------- 8 nét, 7 quy tắc ---------- */
const HZ_AT = { 一: 0, 十: 1, 人: 0, 八: 1, 六: 0, 打: 2, 口: 1, 小: 0 }; /* nét cần xem là nét thứ mấy trong chữ mẫu */
function viewHzBasics(V) {
  const b = D.hanzi?.basics || {}, rows = (a, t) => a.map((x, i) => `<button class="hz-b" data-b="${t}${i}"><span class="hz-bs" data-kind="${t}" data-ch="${esc(x.example)}"></span><span><b data-c>${esc(t === 's' ? x.name_vi.replace(/^./, m => m.toUpperCase()) : x.rule_vi)}</b>${x.py ? `<em data-c>${esc(x.py)}</em>` : ''}<small data-c>${esc(x.how_vi || '')}</small></span></button>`).join('');
  V.innerHTML = `<div class="ubar"><a class="ib" href="#/sound/hanzi" aria-label="Quay lại" data-back>${I('back')}</a></div>
    <div class="wrap hz-page"><div class="uhead"><h1>Nét và thứ tự viết</h1></div>
    <div class="sech"><h2>8 nét cơ bản</h2></div><div class="card hz-bl">${rows(b.strokes || [], 's')}</div>
    <div class="sech"><h2>7 quy tắc thứ tự nét</h2></div><div class="card hz-bl">${rows(b.rules_vi || [], 'r')}</div>
    <div class="hz-next"><a class="btn lg block" href="#/hanzi/${D.hsets[0].id}">Học bộ chữ đầu tiên${I('right')}</a></div></div>`;
  const St = new Map(), play = el => { const S = St.get(el); if (!S) return; if (el.dataset.kind === 's') S.playOnly(HZ_AT[el.dataset.ch] ?? 0); else S.play(); };
  loadStrokes().then(() => { const els = $$('.hz-bs', V); els.forEach(el => St.set(el, hzStage(el, el.dataset.ch, { slow: el.dataset.kind === 'r' }))); hzWhenSeen(els, play); });
  V.onclick = e => { const r = e.target.closest('[data-b]'); if (r) play($('.hz-bs', r)); };
}

/* ---------- ôn nhanh: nét tiếp theo · cặp dễ nhầm · nghe rồi chọn ---------- */
const HZ_PAIRS = [
  ['人', '入', '人: nét phẩy cao hơn. 入: nét mác vươn lên cao hơn.'], ['大', '太', '太 có thêm một chấm ở dưới.'], ['大', '天', '天 có thêm một nét ngang ở trên.'], ['日', '目', '日 có một vạch ở giữa, 目 có hai vạch.'],
  ['土', '工', '工: nét sổ không vượt lên trên nét ngang đầu.'], ['买', '卖', '卖 có thêm chữ 十 ở trên đầu.'], ['百', '白', '百 có thêm một nét ngang ở trên.'], ['白', '日', '白 có thêm một nét phẩy trên đầu.'], ['力', '刀', '力: nét phẩy nhô lên khỏi nét ngang.'], ['九', '力', '九: nét cuối cong rồi hất lên bên phải.'],
  ['左', '右', '左 có 工 ở dưới, 右 có 口 ở dưới.'], ['在', '左', '在 có 土, 左 có 工.'], ['问', '间', '问 có 口 ở trong, 间 có 日 ở trong.'], ['门', '问', '问 có thêm 口 ở trong cửa.'], ['们', '门', '们 có thêm người 亻 bên trái.'], ['你', '他', '你 có 尔 bên phải, 他 có 也 bên phải.'], ['他', '她', '他 có 亻 (người), 她 có 女 (nữ).'],
  ['吗', '妈', '吗 có 口 (miệng), 妈 có 女 (nữ).'], ['马', '吗', '吗 có thêm 口 bên trái.'], ['吧', '爸', '吧 có 口 bên trái, 爸 có 父 ở trên.'], ['那', '哪', '哪 có thêm 口, dùng để hỏi.'], ['小', '少', '少 có thêm một nét phẩy ở dưới.'], ['手', '毛', '手 móc sang trái, 毛 móc sang phải.'], ['上', '下', '上: vạch ngắn nằm trên nét ngang dài. 下: nét chấm nằm dưới nét ngang.'], ['上', '止', '止 có thêm một nét sổ bên trái.'],
  ['我', '找', '找 có 扌 và 戈 tách rời nhau.'], ['晴', '请', '晴 có 日 (mặt trời), 请 có 讠 (lời nói).'], ['快', '块', '快 có 忄 (lòng), 块 có 土 (đất).'], ['钱', '银', '钱 có 戋 bên phải, 银 có 艮 bên phải.'], ['钱', '铁', '钱 có 戋 bên phải, 铁 có 失 bên phải.'], ['远', '近', '远 có 元 ở trong, 近 có 斤 ở trong.'], ['这', '过', '这 có 文 ở trong, 过 có 寸 ở trong.'], ['进', '近', '进 có 井 ở trong, 近 có 斤 ở trong.'], ['还', '这', '还 có 不 ở trong, 这 có 文 ở trong.'],
  ['店', '床', '店 có 占 ở trong, 床 có 木 ở trong.'], ['房', '旁', '房 có 户 ở trên. 旁 có mái 冖 ở giữa, trên nữa là hai chấm.'], ['饭', '饿', '饭 có 反 bên phải, 饿 có 我 bên phải.'], ['茶', '菜', '茶 ngắn, dưới là 木. 菜 có 采 ở dưới.'], ['体', '休', '体 có 本, thêm một vạch ở gốc cây. 休 có 木.'], ['木', '本', '本 có thêm một vạch ở gốc.'], ['木', '米', '米 có thêm hai chấm ở trên.'], ['水', '冰', '冰 có thêm hai chấm nước bên trái.'], ['水', '木', '水: nét giữa có móc, hai bên không nối nhau.'],
  ['开', '关', '关 có hai chấm ở trên đầu.'], ['看', '着', '看 có 手 ở trên, 着 có 羊 ở trên.'], ['店', '点', '店 có mái 广, 点 có bốn chấm ở dưới.'], ['会', '今', '会 có 云 ở dưới. 今 có một chấm và một nét gập.'], ['吃', '喝', '吃 có 乞 bên phải, 喝 có 曷 bên phải.'], ['车', '东', '东: dưới có hai nét tách sang hai bên.'], ['哥', '可', '哥 là hai chữ 可 chồng lên nhau.'], ['牛', '半', '半: hai chấm ở trên đầu.'], ['牛', '年', '年 có thêm nét sổ ngắn ở giữa.'], ['田', '四', '四: hai nét ở trong cong sang hai bên.'], ['西', '四', '西 có nét ngang ở trên và hai chân nối lên nét ngang đó.'], ['作', '昨', '作 có 亻 (người), 昨 có 日 (ngày).'], ['星', '是', '星 có 生 ở dưới.'], ['姐', '妹', '姐 có 且 bên phải, 妹 có 未 bên phải.'], ['热', '点', '热 có 执 ở trên bốn chấm, 点 có 占.'], ['字', '学', '学 có ba chấm ở trên mái.'], ['字', '子', '字 có thêm mái 宀 ở trên.'], ['冷', '冰', '冷 có 令 bên phải, 冰 có 水 bên phải.'], ['票', '要', '票 có 示 ở dưới, 要 có 女 ở dưới.']
];
const hzPairs = c => HZ_PAIRS.filter(p => (p[0] === c || p[1] === c) && D.hz[p[0]] && D.hz[p[1]]);
const hzBase = py => String(py).normalize('NFC');
function hzQuestion(c, kinds, pool) {
  for (const k of kinds) {
    if (k === 'stroke') { const n = D.strokes?.[c.c]?.s.length || 0; if (n < 3) continue; const at = Math.floor(Math.random() * Math.min(n - 1, 6)); const rest = shuffle(Array.from({ length: n - at - 1 }, (_, i) => at + 1 + i)).slice(0, 2); return { k, c, at, opts: shuffle([at, ...rest]) }; }
    if (k === 'pair') { const ps = hzPairs(c.c); if (!ps.length) continue; const p = shuffle(ps)[0]; return { k, c, opts: shuffle([D.hz[p[0]], D.hz[p[1]]]), note: p[2] }; }
    if (k === 'listen') {
      if (!c.a && (c.x || !HZ.voice)) continue;
      const seen = new Set([hzBase(c.py)]), o = [];
      for (const x of [...shuffle(pool), ...shuffle(D.hsets.filter(s => s.level === 'L1').flatMap(s => s.chars))]) { if (o.length >= 3) break; if (x === c || seen.has(hzBase(x.py))) continue; seen.add(hzBase(x.py)); o.push(x); }
      return { k, c, opts: shuffle([c, ...o]) };
    }
  }
  const o = shuffle(pool.filter(x => x !== c && x.vi !== c.vi)).slice(0, 3); /* chữ một nét, máy không có giọng: hỏi theo nghĩa */
  return o.length ? { k: 'pair', c, opts: shuffle([c, ...o]), note: `${c.c} ${c.py}: ${c.vi}` } : null;
}
function hzBuildQuiz(id) {
  const s = hzSet(id), mem = hzMem();
  const cs = s ? shuffle(s.chars) : hzLearned().map(c => { const m = mem[c.c]; return { c, k: (m.no || 0) * 2 - (m.ok || 0) + Math.min(6, daysBetween(m.at || dayKey(), dayKey())) * .5 + Math.random() * 2 }; }).sort((a, b) => b.k - a.k).slice(0, 10).map(x => x.c);
  const cyc = [['pair', 'stroke', 'listen'], ['stroke', 'listen', 'pair'], ['listen', 'stroke', 'pair']];
  /* chữ có cặp dễ nhầm được hỏi theo cặp trước, tối đa một phần ba số câu */
  const maxPair = Math.ceil(cs.length / 3); let np = 0;
  return cs.map((c, i) => { const order = np < maxPair && hzPairs(c.c).length ? cyc[0] : cyc[1 + (i % 2)]; const q = hzQuestion(c, order, cs); if (q?.k === 'pair') np++; return q; }).filter(Boolean);
}
async function viewHzQuiz(V, id) {
  const s = hzSet(id), back = s ? '#/hanzi/' + s.id : '#/sound/hanzi';
  V.innerHTML = `<div class="ubar"><a class="ib" href="${back}" aria-label="Quay lại" data-back>${I('back')}</a><h2>${s ? `<span data-c>${esc(hzTitle(s))}</span>` : 'Ôn chữ đã học'}</h2></div><div class="wrap hz-page"><div id="hzq"><p class="muted">Đang chuẩn bị…</p></div></div>`;
  hzVoice(); await loadStrokes(); /* máy không có giọng thì chỉ hỏi nghe những chữ có ghi âm thật */
  const host = $('#hzq'); if (!host) return;
  let qs = hzBuildQuiz(id), i = 0, right = 0, wrong = [], picked = null, S = null;
  if (!qs.length) { host.innerHTML = `<div class="empty">${PIC('hanzi', 'xl')}<b>Chưa có chữ để ôn</b>Học vài chữ rồi quay lại ôn.</div>`; i18nApply(host); return; }
  const mem = (c, ok) => { const m = hzMem()[c.c] || (hzMem()[c.c] = { ok: 0, no: 0 }); m[ok ? 'ok' : 'no'] = (m[ok ? 'ok' : 'no'] || 0) + 1; m.at = dayKey(); save(); };
  const draw = () => {
    if (i >= qs.length) return end();
    const q = qs[i], c = q.c; picked = null;
    const ask = q.k === 'stroke' ? 'Nét nào viết tiếp theo?' : q.k === 'pair' ? 'Chữ nào có nghĩa này?' : 'Bạn vừa nghe chữ nào?';
    host.innerHTML = `<div class="hzq-bar" role="img" aria-label="${i + 1}/${qs.length}">${qs.map((_, j) => `<i class="${j < i ? 'on' : j === i ? 'cur' : ''}"></i>`).join('')}</div>
      <h1 class="hzq-ask">${ask}</h1>
      ${q.k === 'stroke' ? `<div class="hzq-main"><div class="hz-stage sm" id="hzq-st"></div><p class="hzq-cap"><b data-c>${esc(c.py)}</b> <span data-c>${esc(c.vi)}</span></p></div>` : q.k === 'pair' ? `<p class="hzq-mean" data-c>${esc(c.vi)}</p>` : `<button class="hzq-play" data-say aria-label="Nghe lại">${I('spk')}</button>`}
      <div class="hzq-opts ${q.k}">${q.opts.map((o, j) => q.k === 'stroke' ? `<button class="hzq-o" data-o="${j}" aria-label="Nét ${j + 1}"><span class="hzq-os"></span></button>` : `<button class="hzq-o" data-o="${j}" lang="zh"><b data-c>${o.c}</b><small data-c></small></button>`).join('')}</div>
      <div class="hzq-fb" id="hzq-fb" aria-live="polite"></div>`;
    if (q.k === 'stroke') {
      S = hzStage($('#hzq-st'), c.c, { at: q.at, noLast: true }); S.base.forEach((b, k) => { if (k >= q.at) b.style.display = 'none'; });
      $$('.hzq-os', host).forEach((el, j) => { const T = hzStage(el, c.c, { grid: false, at: q.at, noLast: true }); T.base.forEach(b => { b.style.display = 'none'; }); T.mark(q.opts[j], 'cand'); });
    }
    if (q.k === 'listen') setTimeout(() => { if (host.isConnected && qs[i] === q && picked == null) sayHan(c); }, 250);
    i18nApply(host);
  };
  const answer = j => {
    if (picked != null) return; picked = j; const q = qs[i], c = q.c, good = q.k === 'stroke' ? q.opts[j] === q.at : q.opts[j] === c;
    if (good) right++; else wrong.push(c); mem(c, good); ST.stats.hanzi = (ST.stats.hanzi || 0) + 1; logDay({ sec: 6 });
    $$('.hzq-o', host).forEach((b, k) => { const ok = q.k === 'stroke' ? q.opts[k] === q.at : q.opts[k] === c; b.disabled = true; b.classList.add(ok ? 'ok' : k === j ? 'no' : 'dimd'); if (q.k !== 'stroke') $('small', b).textContent = q.opts[k].py; });
    if (q.k === 'stroke') { S.base.forEach(b => { b.style.display = ''; }); S.play(q.at); } else if (q.k === 'pair' && (c.a || HZ.voice)) sayHan(c);
    const fb = $('#hzq-fb');
    fb.innerHTML = `<div class="hzq-r ${good ? 'ok' : 'no'}">${I(good ? 'check' : 'close')}<span><b>${good ? 'Đúng rồi' : 'Chưa đúng'}</b>${q.k === 'stroke' ? `<small>Đây là nét thứ ${q.at + 1} trong ${D.strokes[c.c].s.length} nét.</small>` : `<small data-c>${q.k === 'pair' ? esc(q.note) : `${c.c} ${esc(c.py)}: ${esc(c.vi)}`}</small>`}</span></div><button class="btn lg block" data-next>${i < qs.length - 1 ? 'Tiếp' : 'Xem kết quả'}</button>`;
    i18nApply(fb); $('[data-next]', fb).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const end = () => {
    if (s) { hzDone()[s.id] = hzDone()[s.id] || dayKey(); } logDay({ lesson: 'hanzi-' + (s ? s.id : 'mix') }); save();
    const nx = s && D.hsets[D.hsets.indexOf(s) + 1], w = uniq(wrong), redo = !nx || right / qs.length < .8; /* sai nhiều thì mời ôn lại trước */
    const next = nx ? `<a class="btn ${redo ? 'sec' : ''} lg block" data-hzgo href="#/hanzi/${nx.id}">Bộ tiếp theo: <span data-c>${esc(hzTitle(nx))}</span></a>` : '', again = `<button class="btn ${redo ? '' : 'sec'} lg block" data-again>${w.length ? 'Ôn lại chữ sai' : 'Ôn lần nữa'}</button>`;
    host.innerHTML = `<div class="hzq-end">${MOOD(scoreCls(right / qs.length * 100), true)}<h1>Đúng ${right}/${qs.length} câu</h1>
      ${w.length ? `<p class="muted">Bấm vào chữ để xem lại</p><div class="hzq-miss">${w.map(c => `<button data-hz="${c.c}"><b lang="zh" data-c>${c.c}</b><small data-c>${esc(c.vi)}</small></button>`).join('')}</div>` : '<p class="muted">Bạn nhớ hết các chữ này.</p>'}
      <div class="hzq-acts">${redo ? again + next : next + again}<a class="hzq-back" href="${back}" data-back>${s ? 'Về bộ chữ' : 'Về Âm & chữ'}</a></div></div>`;
    host._miss = w; i18nApply(host);
  };
  host.onclick = e => {
    const o = e.target.closest('[data-o]'); if (o) { answer(+o.dataset.o); return; }
    const g = e.target.closest('[data-hzgo]'); if (g) { e.preventDefault(); location.replace(g.getAttribute('href')); return; }
    if (e.target.closest('[data-say]')) { sayHan(qs[i].c); return; }
    if (e.target.closest('[data-next]')) { stopAll(); i++; draw(); scrollTo(0, 0); return; }
    const h = e.target.closest('[data-hz]'); if (h) { hzSheet(h.dataset.hz); return; }
    if (e.target.closest('[data-again]')) { const m = host._miss; qs = m?.length ? m.flatMap(c => [hzQuestion(c, ['stroke', 'listen', 'pair'], hzSet(c.set).chars), hzQuestion(c, ['listen', 'pair', 'stroke'], hzSet(c.set).chars)]).filter(Boolean).slice(0, 10) : hzBuildQuiz(id); i = 0; right = 0; wrong = []; draw(); }
  };
  draw();
}

/* ---------- lộ trình tiếng Trung: đọc thẳng path.json, giữ đúng thứ tự. Bài chưa có tệp thì bỏ qua ---------- */
function pathItem(x) {
  const [k, v] = String(x).split(':');
  if (v) return k === 'pron' ? (unitById(v) ? { t: 'pron', id: v } : null) : k === 'hanzi' ? (hzSet(v) ? { t: 'hanzi', id: v } : null) : null;
  return D.byId[x] ? { t: 'lesson', id: x } : null;
}
function pathRoadmap(level) {
  const stages = [];
  LEVELS.forEach(lv => { let n = 0; (D.path[lv] || []).forEach((g, k) => {
    const items = (g.items || []).map(pathItem).filter(Boolean); if (!items.length) return;
    if (items.some(x => x.t === 'lesson')) items.push({ t: 'review', id: `p-${lv}-${k + 1}` });
    stages.push({ level: lv, k: k + 1, n: ++n, path: 1, title: g.title_vi, items });
  }); });
  return { id: 'path-v7', level, sig: roadmapSig(), stages };
}
const hasPath = () => !!(P.han && D.path && LEVELS.some(l => D.path[l]?.length));
