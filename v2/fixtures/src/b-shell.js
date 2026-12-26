
/* ================= notebook cards (SRS + mastery) ================= */
const MASTER_READS = 5, MASTER_PCT = PASS;
function cardsAll() { return Object.entries(ST.notebook).map(([id, c]) => ({ ...c, id })); }
function cardStats() {
  const t = dayKey(), all = cardsAll();
  const active = all.filter(c => !c.retired);
  return { total: all.length, active: active.length, due: active.filter(c => (c.srs?.due || t) <= t).length, retired: all.length - active.length };
}
function ctxSentence(L, w) { const lw = w.toLowerCase(); const s = L.flat.find(x => x.en.toLowerCase().includes(lw)); return s ? s.en : ''; }
function addCard(L, k, source = 'user') {
  const p = L.phrases[k]; if (!p) return null;
  const id = `${L.id}:${k}`;
  const ex = ST.notebook[id];
  if (ex) { if (source === 'user') ex.source = 'user'; return ex; }
  ST.notebook[id] = {
    lessonId: L.id, level: L.level, w: p.w, ipa: p.ipa || '', vi: p.vi || '', note: p.note || '', example: p.example || (p.examples && p.examples[0]) || '',
    example_vi: p.example_vi || '', ctx: ctxSentence(L, p.w), savedAt: Date.now(), source,
    srs: { box: 0, due: dayKey() }, correct: 0, retired: false, retiredAt: null, seen: 0, lapses: 0, lastAt: null, phraseIdx: k
  };
  return ST.notebook[id];
}
function isSaved(lessonId, k) { return !!ST.notebook[`${lessonId}:${k}`]; }
/* quality: forgot | vague | clear ; pct = speech score or null */
function gradeCard(id, quality, pct, resurfacing) {
  const c = ST.notebook[id]; if (!c) return;
  const t = dayKey(); c.seen = (c.seen || 0) + 1; c.lastAt = t;
  ST.reviewDays = ST.reviewDays || {}; ST.reviewDays[t] = (ST.reviewDays[t] || 0) + 1;
  c.srs = c.srs || { box: 0, due: t };
  if (pct != null && pct >= MASTER_PCT) c.correct = (c.correct || 0) + 1;
  if (quality === 'forgot') { c.srs.box = 0; c.srs.due = addDays(t, SRS_DAYS[0]); c.lapses = (c.lapses || 0) + 1; }
  else if (quality === 'vague') { c.srs.due = addDays(t, SRS_DAYS[c.srs.box] || 1); }
  else { c.srs.box = Math.min(SRS_DAYS.length - 1, c.srs.box + 1); c.srs.due = addDays(t, SRS_DAYS[c.srs.box]); }
  let msg = '';
  if (c.retired && (quality === 'forgot' || (pct != null && pct < MASTER_PCT))) {
    c.retired = false; c.correct = Math.min(c.correct, MASTER_READS - 2); c.srs.box = 0; c.srs.due = addDays(t, 1); msg = 'Cụm từ này sẽ được ôn lại hằng ngày.';
  } else if (!c.retired && c.correct >= MASTER_READS) { c.retired = true; c.retiredAt = t; msg = `Đã thuộc “${c.w}”.`; }
  save();
  return msg;
}
/* retired cards resurface: weight toward older/weaker, randomness grows with each round */
function sampleRetired(n, round) {
  const t = dayKey();
  const pool = cardsAll().filter(c => c.retired);
  const mix = clamp(0.2 + round * 0.08, 0.2, 0.85);
  return pool.map(c => {
    const age = daysBetween(c.lastAt || c.retiredAt || t, t);
    const w = (1 + age / 7) * (1 + (c.lapses || 0) * 0.6);
    return { c, k: (1 - mix) * w + mix * Math.random() * 4 };
  }).sort((a, b) => b.k - a.k).slice(0, n).map(x => x.c.id);
}
function lessonsDone() { return Object.entries(ST.progress).filter(([, p]) => p.status === 'done').sort((a, b) => (a[1].doneAt || 0) - (b[1].doneAt || 0)).map(([id]) => id); }
function resurfaceDue() { const n = lessonsDone().length; const m = Math.floor(n / 5) * 5; return m >= 5 && m > (ST.lastResurface || 0) && cardsAll().some(c => c.retired) ? m : 0; }
function weakSentences(filter = () => true) {
  const out = [];
  for (const [id, p] of Object.entries(ST.progress)) {
    if (!filter(id)) continue;
    for (const [gi, s] of Object.entries(p.sentences || {})) if (s && s.best != null && (s.best < PASS || s.pinned)) out.push({ lessonId: id, gi: +gi, best: s.best, wrong: s.wrongWords || [], at: s.at || 0 });
  }
  return out.sort((a, b) => a.best - b.best);
}

/* ================= roadmap ================= */
function roadmapSig() { return 'v8:' + (hasPath() ? 'p' + Object.values(D.path).flat().reduce((a, g) => a + g.items.length, 0) + (D.hsets || []).length : '') + (ST.profile.goals || []).slice().sort().join('+') + ':' + D.index.map(e => e.id).join('|').length + ':' + D.index.length + ':' + pronUnits().length; }
function ensureRoadmap() {
  if (!D.index.length) return;
  if (!ST.roadmap || ST.roadmap.level !== ST.profile.level || ST.roadmap.sig !== roadmapSig()) { ST.roadmap = buildRoadmap(ST.profile.level); ST.dayPlan = null; save(); }
}
function itemDone(it) {
  if (it.t === 'lesson') return ST.progress[it.id]?.status === 'done';
  if (it.t === 'pron') return !!ST.pronDone[it.id];
  if (it.t === 'hanzi') return !!hzDone()[it.id];
  return !!ST.reviewDone[it.id];
}
function roadmapFlat() { return (ST.roadmap?.stages || []).flatMap((s, si) => s.items.map(it => ({ ...it, si, lv: s.level }))); }
function itemMinutes(it) {
  if (it.t === 'lesson') { const m = D.byId[it.id]; return clamp(Math.round((m?.duration_sec || 60) / 60 * 4 + 4), 5, 18); }
  return it.t === 'pron' ? 6 : it.t === 'hanzi' ? 7 : 4;
}
function itemInfo(it) {
  if (it.t === 'lesson') { const m = D.byId[it.id]; return m ? { title: m.title, sub: `${m.kind === 'film' ? 'Phim ngắn' : strandName(m.strand, true)} · ${CEFR[m.level]} · ${fmtMin(m.duration_sec)}`, href: m.kind === 'film' ? `#/film/${m.id}` : `#/lesson/${m.id}`, meta: m } : null; }
  if (it.t === 'pron') { const u = unitById(it.id); return u ? { title: LANG !== 'vi' ? u.title || u.title_vi : u.title_vi || u.title, sub: `Phát âm · ${u.id}`, href: `#/pron/${u.id}`, icon: 'pron', cls: 'pron', art: pronArt(u) } : null; }
  if (it.t === 'hanzi') { const s = hzSet(it.id); return s ? { title: hzTitle(s), sub: 'Chữ Hán', href: `#/hanzi/${s.id}`, icon: 'sound', cls: 'hanzi', art: hanziArt(s), han: s.chars.map(c => c.c).join('') } : null; }
  return { title: 'Ôn cuối chặng', sub: '', href: `#/review/mix/${it.id}`, icon: 'cards', cls: 'review' };
}
function lessonStatus(id) { return ST.progress[id]?.status || 'new'; }
function todayPlan() {
  const t = dayKey();
  if (ST.dayPlan && ST.dayPlan.date === t && ST.dayPlan.items.every(it => it.t !== 'lesson' || D.byId[it.id])) return ST.dayPlan.items;
  const target = ST.schedule.minutesPerDay || 15, items = []; let mins = 0;
  for (const [id, p] of Object.entries(ST.progress)) {
    if (items.length >= 1) break;
    if (D.byId[id] && p.status === 'done' && p.score != null && p.score < PASS && p.lastAt && daysBetween(p.lastAt, t) >= 2) { items.push({ t: 'lesson', id, again: true }); mins += itemMinutes({ t: 'lesson', id }); }
  }
  let src;
  if (ST.schedule.mode === 'free') src = suggestions(6).map(e => ({ t: 'lesson', id: e.id }));
  else { ensureRoadmap(); const ul = lvlN(ST.profile.level); src = roadmapFlat().filter(it => (it.lv == null || lvlN(it.lv) >= ul) && !itemDone(it) && itemInfo(it)); }
  for (const it of src) { if (items.length >= 3 || (mins >= target && items.length >= 1)) break; if (items.some(x => x.t === it.t && x.id === it.id)) continue; items.push({ t: it.t, id: it.id }); mins += itemMinutes(it); }
  ST.dayPlan = { date: t, items }; save();
  return items;
}
function suggestions(n = 3) {
  const lv = lvlN(ST.profile.level);
  return D.index.filter(e => e.strand !== 'song' && lessonStatus(e.id) !== 'done').map(e => ({ e, d: Math.abs(lvlN(e.level) - lv) + (lvlN(e.level) < lv ? 0.5 : 0) })).sort((a, b) => a.d - b.d || a.e._ord - b.e._ord).slice(0, n).map(x => x.e);
}
/* level unlock: >=70% of level done + recent best avg >=80 over >=3 strands (checkpoint = TBD) */
function checkUnlock() {
  const lv = ST.profile.level, n = lvlN(lv); if (n >= 5) return;
  const atLv = D.index.filter(e => e.level === lv); if (atLv.length < 3) return;
  const done = atLv.filter(e => lessonStatus(e.id) === 'done');
  if (done.length < Math.ceil(atLv.length * 0.7)) return;
  const recent = done.map(e => ({ e, p: ST.progress[e.id] })).sort((a, b) => (b.p.doneAt || 0) - (a.p.doneAt || 0)).slice(0, 10);
  const strands = new Set(recent.map(x => x.e.strand)); const need = Math.min(3, new Set(atLv.map(e => e.strand)).size);
  if (avg(recent.map(x => x.p.score || 0)) < 80 || strands.size < need) return;
  levelUp(LEVELS[n + 1]);
}
/* người học tự đổi cấp: không phải "lên cấp", chỉ giao buổi ôn khi đã học xong ít nhất một bài ở cấp cũ */
function setLevel(to) {
  const from = ST.profile.level; if (to === from) return;
  const had = D.index.some(e => e.level === from && lessonStatus(e.id) === 'done');
  ST.profile.level = to; ST.pendingLevelUp = lvlN(to) > lvlN(from) && had ? { from, to, at: dayKey() } : null;
  ST.roadmap = null; ensureRoadmap(); save(); toast(`Đã đổi sang ${CEFR[to]}.`);
}
function levelUp(to) {
  const from = ST.profile.level; if (lvlN(to) <= lvlN(from)) { ST.profile.level = to; save(); return; }
  ST.profile.level = to; ST.pendingLevelUp = { from, to, at: dayKey() }; ST.roadmap = null; ensureRoadmap(); save();
  toast(`Đã lên cấp ${CEFR[to]}. Có một buổi ôn đang chờ bạn.`, 4000);
}

/* ================= shell, router ================= */
let VIEW = null; const cleanups = [];
function onLeave(fn) { cleanups.push(fn); }
let navDepth = 0;
function route() {
  navDepth++;
  while (cleanups.length) { try { cleanups.pop()(); } catch { } }
  stopAll(); closeLayer(true);
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?'); const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  let name = seg[0] || 'today';
  if (!ST.onboarded && name !== 'welcome' && name !== 'placement') { location.replace('#/welcome'); return; }
  const lessonLike = name === 'lesson' || name === 'film' || (name === 'news' && seg[1]);
  document.body.classList.toggle('in-lesson', !!lessonLike);
  document.body.classList.toggle('onb', name === 'welcome' || name === 'placement');
  $('#player-slot').innerHTML = '';
  const navCur = { lesson: 'library', film: 'library', review: 'notebook', pron: P.han ? 'sound' : 'roadmap', hanzi: 'sound', me: '' }[name] ?? name;
  renderNav(navCur); renderHdr();
  const V = $('#view'); V.innerHTML = '';
  VIEW = lessonLike ? 'lesson' : name;
  if (P.han && name === 'pron' && !seg[1]) { location.replace('#/sound/pron'); return; }
  const fn = { sound: viewSound, hanzi: viewHanzi, today: viewToday, roadmap: viewRoadmap, news: (V2, s2, q2) => s2[0] ? viewLesson(V2, s2, q2, true) : viewNews(V2, q2), library: viewLibrary, pron: viewPron, notebook: viewNotebook, me: viewMe, lesson: viewLesson, film: (V2, s2, q2) => s2[0] ? viewLesson(V2, s2, q2, false, true) : (location.replace('#/library?s=film'), null), welcome: viewWelcome, placement: viewPlacement, review: viewReview }[name] || viewToday;
  window.scrollTo(0, 0);
  Promise.resolve(fn(V, seg.slice(1), q)).catch(err => { console.warn(err); V.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:40px"><b>Chưa mở được trang này</b>Thử tải lại trang.</div></div>`; }).then(() => i18nApply(document.body));
}
const go = h => { if (location.hash === h) route(); else location.hash = h; };

/* ================= layer: popovers + sheets ================= */
let layerClose = null, layerPushed = false;
function closeLayer(fromNav, reuse) {
  const l = $('#layer'); const had = l && l.children.length; if (l) l.innerHTML = '';
  if (layerPushed && !reuse) { layerPushed = false; if (!fromNav && had) history.back(); }
  if (layerClose) { const f = layerClose; layerClose = null; try { f(); } catch { } }
}
addEventListener('popstate', () => { if (layerPushed) { layerPushed = false; closeLayer(true); } });
/* openPop(anchor, html, {sheet:'auto'|true|false, onClose, cls, center}) */
function openPop(anchor, html, o = {}) {
  closeLayer(false, true); /* giữ mục lịch sử của hộp đang mở để hộp mới dùng tiếp */
  const asSheet = o.center ? 'center' : (o.sheet === true || (o.sheet === 'auto' && !isDesk()));
  const layer = $('#layer');
  layer.innerHTML = `<div class="pop-layer ${asSheet ? 'dim' : ''}" data-dismiss></div><div class="${asSheet ? 'sheet' + (asSheet === 'center' ? ' center' : '') : (o.sheetLike ? 'sheet pop-like' : 'pop')} ${o.cls || ''}" role="dialog" aria-modal="${asSheet ? 'true' : 'false'}" ${o.label ? `aria-label="${esc(o.label)}"` : ''}>${html}</div>`;
  const box = layer.lastElementChild;
  if (!asSheet && anchor) {
    const r = anchor.getBoundingClientRect(); const bw = box.offsetWidth, bh = box.offsetHeight;
    let left = clamp(r.left + r.width / 2 - bw / 2, 12, innerWidth - bw - 12);
    let top = r.top - bh - 10; if (o.below || top < 64) top = r.bottom + 10;
    if (top + bh > innerHeight - 8) top = Math.max(8, innerHeight - bh - 8);
    box.style.left = left + 'px'; box.style.top = top + 'px';
  }
  layerClose = o.onClose || null;
  if (asSheet && !layerPushed) { try { history.pushState({ vgSheet: 1 }, ''); layerPushed = true; } catch { } }
  box.tabIndex = -1; if (!o.noFocus) setTimeout(() => box.focus({ preventScroll: true }), 30);
  return box;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-dismiss]')) { closeLayer(); return; }
  const bk = e.target.closest('[data-back]'); if (bk) { e.preventDefault(); if (navDepth > 1) history.back(); else location.hash = bk.getAttribute('href') || '#/today'; return; }
  const soon = e.target.closest('[data-soon]'); if (soon) { toast(`${soon.dataset.soon} đang được chuẩn bị.`); }
});
function confirmBox(title, body, okLabel, danger) {
  return new Promise(res => {
    const box = openPop(null, `<h3>${esc(title)}</h3><p class="muted" style="margin-top:8px">${esc(body)}</p><div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn sec" data-c="0">Hủy</button><button class="btn ${danger ? 'red' : ''}" data-c="1">${esc(okLabel)}</button></div>`, { center: true, onClose: () => res(false) });
    box.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; layerClose = null; closeLayer(); res(b.dataset.c === '1'); });
  });
}

/* ================= placement test (curriculum §4) ================= */
const PT = { phase: 'intro', i: 0, best: [], tries: [], wrong: [], said: '', live: '', rec: false, ans: {}, clip: 0, res: null };
function ptData() {
  const cp = D.cur?.placement_test || {};
  const sh = (D.placement?.shadowing?.length ? D.placement.shadowing : (cp.shadowing || []));
  const ls = D.placement?.listening?.length ? D.placement.listening : ((cp.listening?.clips) || []).map(c => ({ id: c.id, level: c.level, transcript: c.script, questions: c.questions }));
  return { sh, ls };
}
/* cấp cao nhất đang có bài */
const topLevel = () => LEVELS.reduce((m, l, i) => D.index.some(e => e.level === l) ? i : m, 0);
/* không đạt câu đầu tiên thì dừng sớm (khi bộ đề có ghi ngưỡng) */
function ptStopEarly() { const { sh } = ptData(), g = (D.placement?.rules?.gates_num || []).find(x => x.shadow_id === sh[0]?.id); return !!g && (PT.best[0] || 0) < g.shadow_min; }
/* trọng số, thang điểm và điều kiện từng bậc đọc từ placement.json (rules) */
function ptCompute() {
  const { sh, ls } = ptData(), R = D.placement?.rules || {}, W = R.weights || { S1: 0.15, S2: 0.25, S3: 0.3, listening: 0.3 };
  const S = sh.map((_, i) => PT.best[i] || 0), by = {}; sh.forEach((s, i) => { by[s.id || 'S' + (i + 1)] = S[i]; });
  const totalQ = ls.reduce((n, c) => n + (c.questions || []).length, 0) || 6;
  let correct = 0; ls.forEach((c, ci) => (c.questions || []).forEach((q, qi) => { if (PT.ans[ci + ':' + qi] === q.answer) correct++; }));
  const lis = PT.listenSkipped ? avg(S) : correct / totalQ * 100;
  const comp = Object.entries(W).reduce((a, [k, w]) => a + w * (k === 'listening' ? lis : by[k] || 0), 0);
  const bands = R.bands || [{ min: 0, level: 'L1' }, { min: 40, level: 'L2' }, { min: 60, level: 'L3' }, { min: 75, level: 'L4' }, { min: 88, level: 'L5' }];
  let n = 0; bands.forEach(b => { if (comp >= b.min) n = Math.max(n, lvlN(b.level)); });
  const heard = PT.listenSkipped ? lis / 100 * totalQ : correct;
  if (R.gates_num) { for (const g of [...R.gates_num].sort((a, b) => lvlN(b.level) - lvlN(a.level))) if (n === lvlN(g.level) && (by[g.shadow_id] < g.shadow_min || heard < g.listening_min)) n--; if (PT.short) n = 0; }
  else {
    const c6 = Math.round(heard / totalQ * 6);
    if (n >= 4 && !(S[2] >= 85 && c6 >= 6)) n = 3;
    if (n >= 3 && !(S[2] >= 65 && c6 >= 4)) n = 2;
    if (S[0] < 50) n = 0;
    n = Math.min(n, ([1, 2, 3].filter((lv, i) => S[i] >= 70).pop() || 0) + 1); /* câu 1 = L2, câu 2 = L3, câu 3 = L4 */
  }
  n = clamp(n, 0, topLevel());
  const said = PT.short ? S.slice(0, 1) : S;
  return { level: LEVELS[n], comp: Math.round(comp * 10) / 10, pron: Math.round(avg(said)), weak: weakSoundsFrom(PT.wrong), correct, totalQ };
}
/* chặng đầu tiên người học sẽ gặp nếu dùng kết quả này */
function ptFirstStage(level) { const st = buildRoadmap(level).stages.filter(s => lvlN(s.level) >= lvlN(level)); return st.find(s => !s.items.every(itemDone)) || st[0]; }
/* phát tệp; chưa có tệp hoặc tệp hỏng thì dùng giọng máy */
function clipOr(file, text) { if (!file) return sayText(text, 1); const p = playClip(file, 0, 0, 1), my = PL.tok; return p.then(ok => ok === false && PL.tok === my ? sayText(text, 1) : ok); }
let ptListener = null;
function viewPlacement(V) {
  const { sh, ls } = ptData();
  const wrapS = inner => `<div class="onb-wrap"><div class="onb-top fixedh"><button class="ib" data-pt="quit" aria-label="Quay lại">${I('back')}</button><span class="pt-prog small muted">${PT.phase === 'intro' ? '' : PT.phase === 'result' ? 'Kết quả' : PT.phase === 'shadow' ? 'Phần 1/2 · Nói theo' : 'Phần 2/2 · Nghe hiểu'}</span><button class="btn ghost sm skip" data-pt="quit">Thoát</button></div>${inner}</div>`;
  const draw = () => {
    let h = '';
    if (!sh.length) { h = `<h1>Chưa có bài kiểm tra</h1><p class="lead">Bạn tự chọn trình độ trước.</p><div class="onb-foot"><button class="btn lg" data-pt="quit">Quay lại</button></div>`; V.innerHTML = wrapS(h); return; }
    const total = sh.length + ls.length;
    const stepN = PT.phase === 'shadow' ? PT.i : PT.phase === 'listen' ? sh.length + PT.clip : PT.phase === 'result' ? total : -1;
    const bar = stepN >= 0 ? `<div class="onb-steps" style="grid-template-columns:repeat(${total},1fr)">${Array.from({ length: total }, (_, i) => `<i class="${i <= stepN ? 'on' : ''}"></i>`).join('')}</div>` : '';
    if (PT.phase === 'intro') {
      h = `<div class="onb-art sm">${markSVG()}</div><h1>Kiểm tra trình độ</h1><p class="lead">Phần 1: nói theo ${sh.length} câu. Phần 2: nghe và trả lời câu hỏi.</p>
        <div class="onb-body"><p class="inforow">${I('mic', 'ic-s')}<span>${platform.canListen() ? 'Nói vào micro, app sẽ chấm' : 'Dùng micro trên bàn phím để nói'}</span><button class="link" data-pt="why">Chấm điểm thế nào?</button></p></div>
        <div class="onb-foot${D.placement?.rules?.beginner ? ' col' : ''}"><button class="btn lg" data-pt="start">Bắt đầu</button>${D.placement?.rules?.beginner ? `<button class="btn sec lg" data-pt="none">Chưa học bao giờ, học từ đầu</button>` : ''}</div>`;
    } else if (PT.phase === 'shadow') {
      const it = sh[PT.i], best = PT.best[PT.i], tries = PT.tries[PT.i] || 0, r = PT.lastRes;
      h = `${bar}<p class="eyebrow">Phần 1 · Câu ${PT.i + 1}/${sh.length} · ${esc(it.level || '')}</p>
        <div class="card pt-card" style="margin-top:12px"><p class="big"${P.han ? ' lang="zh"' : ''}>${it.py ? hanHTML(it.text, it.py) : esc(it.text)}</p>
          <div class="sh-acts">${it.audio || platform.canSpeak() ? `<button class="btn sec" data-pt="hear" aria-label="Nghe câu mẫu" title="Nghe câu mẫu">${I('spk')}</button>` : ''}
          ${platform.canListen() ? `<button class="recbtn ${PT.rec ? 'on' : ''}" data-pt="rec" aria-label="${PT.rec ? 'Dừng và chấm' : 'Ghi âm'}">${I(PT.rec ? 'stop' : 'mic')}</button>` : ''}</div>
          ${platform.canListen() ? `<p class="live">${esc(PT.rec ? (PT.live || 'Đang nghe…') : tries ? '' : 'Nghe câu mẫu, bấm micro rồi nói theo.')}</p>` : `<div class="typed"><textarea class="input" id="pt-said" placeholder="Bấm vào đây, bật micro trên bàn phím rồi nói câu trên" aria-label="Câu bạn vừa nói"></textarea><div class="row"><button class="btn" data-pt="typed">Chấm điểm</button></div></div>`}
          ${r ? resMini(r) + (tries < 2 ? '<p class="small muted" style="margin-top:8px">Bạn được nói lại 1 lần nữa.</p>' : '') : ''}
        </div>
        <div class="onb-foot">${best != null ? `<button class="btn lg" data-pt="next">${PT.i < sh.length - 1 ? 'Câu tiếp' : 'Sang phần nghe'}</button>` : `<button class="btn ghost" data-pt="skipq">Bỏ qua câu này</button>`}</div>`;
    } else if (PT.phase === 'listen') {
      const c = ls[PT.clip];
      const can = !!(c.audio || platform.canSpeak());
      h = `${bar}<p class="eyebrow">Phần 2 · Đoạn ${PT.clip + 1}/${ls.length} · ${esc(c.level || '')}</p>
        <div class="card pt-card" style="margin-top:12px">
          ${can ? `<button class="btn sec" data-pt="play" ${(PT.plays?.[PT.clip] || 0) >= 2 ? 'disabled' : ''}>${I('headphones')}Nghe đoạn này</button><p class="small muted" style="margin-top:8px">${(PT.plays?.[PT.clip] || 0) >= 2 ? 'Đã nghe đủ 2 lần.' : 'Nghe tối đa 2 lần rồi trả lời.'}</p>` : `<p class="muted small">Máy không phát được âm thanh. Đọc đoạn sau rồi trả lời:</p><p class="big" style="font-size:var(--t4)">${esc(c.transcript || '')}</p>`}
          <div class="quiz" style="margin-top:18px">${(c.questions || []).map((q, qi) => { const a = PT.ans[PT.clip + ':' + qi]; return `<div class="q"><h4>${esc(q.q)}</h4><div class="opts">${(q.options || []).map((o, oi) => `<button class="o" data-ans="${qi}:${oi}" aria-pressed="${a === oi}" style="${a === oi ? 'border-color:var(--blue);background:var(--blue-soft)' : ''}"><span class="k">${'ABCD'[oi]}</span>${esc(o)}</button>`).join('')}</div></div>`; }).join('')}</div>
        </div>
        <div class="onb-foot"><button class="btn lg" data-pt="nextclip" ${(c.questions || []).every((q, qi) => PT.ans[PT.clip + ':' + qi] != null) ? '' : 'disabled'}>${PT.clip < ls.length - 1 ? 'Đoạn tiếp' : 'Xem kết quả'}</button></div>`;
    } else {
      const r = PT.res || (PT.res = ptCompute());
      const fs = ptFirstStage(r.level), used = PT.short ? sh.slice(0, 1) : sh;
      h = `${bar}<h1>Kết quả</h1>
        <div class="onb-body"><div class="pt-lv" style="--nc:var(--lvc-${lvlN(r.level) + 1})"><small>Trình độ gợi ý</small><b data-c>${CEFR[r.level]}</b><span>${esc(lvName(r.level))}</span></div>
          ${fs ? `<div class="pt-first"><span class="dot">${stagePic(fs)}</span><span><small>Bắt đầu từ chặng ${fs.n}</small><b data-c>${esc(stageTitle(fs))}</b></span></div>` : ''}
          <div class="pt-rows">${used.map((s, i) => `<div><span>Nói câu ${i + 1}<small data-c>${esc(s.level || '')}</small></span>${scoreChip(PT.best[i] ?? 0)}</div>`).join('')}
          ${PT.short ? '' : `<div><span>Nghe hiểu</span><b>${PT.listenSkipped ? 'bỏ qua' : `${r.correct}/${r.totalQ} câu đúng`}</b></div>`}
          ${r.weak.length ? `<div><span>Cần luyện</span><b>${r.weak.map(soundVi).join(', ')}</b></div>` : ''}</div>
          ${PT.short ? '<p class="small muted">Câu đầu còn khó, nên bài kiểm tra dừng ở đây.</p>' : ''}</div>
        <div class="onb-foot col"><button class="btn lg" data-pt="use">Dùng kết quả này</button><button class="btn sec lg" data-pt="redo">Tự chọn trình độ</button></div>`;
    }
    V.innerHTML = wrapS(h);
  };
  const finish = said => {
    const it = sh[PT.i]; PT.rec = false;
    if (!said) { toast('App chưa nghe thấy gì. Nói to và rõ hơn một chút.'); draw(); return; }
    const r = scoreSpeech(it.text, said); PT.lastRes = r;
    PT.tries[PT.i] = (PT.tries[PT.i] || 0) + 1;
    if (PT.best[PT.i] == null || r.pct > PT.best[PT.i]) { PT.best[PT.i] = r.pct; PT.wrongBy = PT.wrongBy || {}; PT.wrongBy[PT.i] = r.wrong; PT.wrong = Object.values(PT.wrongBy).flat(); }
    draw();
  };
  V.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.pt === 'quit') { ptListener && ptListener.stop(); go(ST.onboarded ? '#/me' : '#/welcome/3'); return; }
    if (d.pt === 'why') { openPop(null, `${sheetHead('Chấm điểm thế nào?')}<p>${platform.canListen() ? 'App chuyển lời bạn nói thành chữ, rồi so từng từ với câu mẫu.' : 'Bấm vào ô chữ, bật micro trên bàn phím rồi nói. App so từng từ với câu mẫu.'}</p>`, { sheet: true }); return; }
    if (d.pt === 'start') { Object.assign(PT, { phase: 'shadow', i: 0, best: [], tries: [], wrong: [], ans: {}, plays: {}, clip: 0, res: null, lastRes: null, listenSkipped: false, short: false }); draw(); return; }
    if (d.pt === 'hear') { const it = sh[PT.i]; clipOr(it.audio, it.text); return; }
    if (d.pt === 'rec') {
      const endPT = async () => { if (!PT.rec) return; PT.rec = false; const T = ptListener; const l = $('.live', V); if (l) l.textContent = 'Đang chấm…'; await T.stop(); if (T.text) finish(T.text); else { toast(hearMsg(T.err)); draw(); } };
      if (PT.rec) { await endPT(); return; }
      stopAll(); PT.said = ''; PT.live = '';
      ptListener = hearTurn({ target: sh[PT.i].text, onText: t => { PT.live = t; const l = $('.live', V); if (l) l.textContent = t; }, onEnd: endPT });
      PT.rec = true; draw(); try { await ptListener.start(); } catch { PT.rec = false; toast(hearMsg('mic')); draw(); }
      return;
    }
    if (d.pt === 'typed') { finish(($('#pt-said')?.value || '').trim()); return; }
    if (d.pt === 'skipq') { PT.best[PT.i] = 0; d.pt = 'next'; }
    if (d.pt === 'none') { PT.phase = 'intro'; if (!ST.onboarded) { OB.level = LEVELS[0]; OB.test = null; OB.step = 3; go('#/welcome/3'); } else { ST.profile.placementAt = dayKey(); setLevel(LEVELS[0]); save(); go('#/roadmap'); } return; }
    if (d.pt === 'next' && PT.i === 0 && ptStopEarly()) { PT.lastRes = null; PT.short = true; PT.phase = 'result'; draw(); return; }
    if (d.pt === 'next') { PT.lastRes = null; if (PT.i < sh.length - 1) PT.i++; else { PT.phase = ls.length ? 'listen' : 'result'; if (!ls.length) PT.listenSkipped = true; } draw(); return; }
    if (d.pt === 'play') { const c = ls[PT.clip]; PT.plays[PT.clip] = (PT.plays[PT.clip] || 0) + 1; draw(); clipOr(c.audio, c.transcript); return; }
    if (d.ans) { const [qi, oi] = d.ans.split(':').map(Number); PT.ans[PT.clip + ':' + qi] = oi; draw(); return; }
    if (d.pt === 'nextclip') { stopAll(); if (PT.clip < ls.length - 1) PT.clip++; else PT.phase = 'result'; draw(); return; }
    if (d.pt === 'redo') { PT.phase = 'intro'; go(ST.onboarded ? '#/me' : '#/welcome/3'); return; }
    if (d.pt === 'use') {
      const r = PT.res;
      if (!ST.onboarded) { OB.test = r; OB.level = r.level; OB.step = 3; PT.phase = 'intro'; go('#/welcome/3'); return; }
      const before = ST.profile.level;
      Object.assign(ST.profile, { pronScore: r.pron, weakSounds: r.weak, placementAt: dayKey() });
      ST.profile.level = r.level; if (r.level !== before) { ST.roadmap = null; ensureRoadmap(); }
      save(); PT.phase = 'intro'; toast('Đã cập nhật trình độ.'); go('#/roadmap');
    }
  };
  onLeave(() => { try { ptListener && ptListener.stop(); } catch { } PT.rec = false; PT.phase = 'intro'; });
  draw();
}

/* ================= Today ================= */
function itemRow(it) {
  const info = itemInfo(it); if (!info) return '';
  const st = it.t === 'lesson' ? lessonStatus(it.id) : itemDone(it) ? 'done' : 'new';
  const stLabel = { new: 'Chưa học', started: 'Đang học', done: 'Xong' }[st];
  const media = itemMedia(info);
  return `<a class="titem" href="${info.href}">${media}<span><b>${esc(info.title)}</b>${viName(info)}${itemMeta(it, info)}</span><span class="sglyph ${st}" role="img" aria-label="${stLabel}" title="${stLabel}">${st === 'done' ? I('check') : ''}</span></a>`;
}

/* ================= Library ================= */
const LIB = { strand: '', level: '', len: '', fam: '', q: '' };
let phraseIndex = null, phraseIndexing = false;
async function buildPhraseIndex() {
  if (phraseIndex || phraseIndexing) return; phraseIndexing = true;
  const ids = D.index.map(e => e.id); const out = {};
  for (let i = 0; i < ids.length; i += 6) await Promise.all(ids.slice(i, i + 6).map(async id => { const L = await getLesson(id); if (L) out[id] = L.phrases.map(p => p.w); }));
  phraseIndex = out; phraseIndexing = false;
  if (VIEW === 'library') drawLibGrid();
}
function drawLibGrid() {
  const g = $('#lib-grid'); if (!g) return;
  const list = libMatches();
  $('#lib-title').textContent = trStr(LIB.strand ? LIB_LABELS.strand[LIB.strand] : LIB.q.trim() ? 'Kết quả tìm kiếm' : 'Tất cả bài');
  $('#lib-count').textContent = trStr(`${list.length} ${LIB.strand === 'film' ? 'phim' : 'bài'}`); $('#lib-all').hidden = !libOn();
  g.innerHTML = list.length ? list.map(lcardHTML).join('') : `<div class="empty" style="grid-column:1/-1"><b>Không có bài phù hợp</b><button class="btn sec sm" data-clearf>Bỏ lọc</button></div>`;
}
