
/* ================= Pronunciation tab ================= */
const PGROUPS = P.pgroups || [
  { title: 'Âm', test: n => n <= 16 },
  { title: 'Nối từ, nhấn từ, lên xuống giọng', test: n => n >= 17 && n <= 26 },
  { title: 'Từ đọc khác chữ viết', test: n => n >= 27 }
];
function unitNum(id) { return parseInt(String(id).replace(/\D/g, ''), 10) || 0; }
function viewPron(V, seg) {
  if (seg[0]) return viewUnit(V, seg[0]);
  const units = pronUnits(), rec = recommendedUnits(), tr = trickyList();
  const row = u => `<a class="card urow" href="#/pron/${u.id}">${artBox(pronArt(u))}<span><b>${esc(LANG !== 'vi' ? (u.title || u.title_vi) : (u.title_vi || u.title))}</b></span><span class="row" style="gap:6px">${rec.includes(u.id) ? '<span class="tag gold">Nên học trước</span>' : ''}${ST.pronDone[u.id] ? `<span class="tag ok">${I('check', 'ic-xs')}</span>` : ''}</span></a>`;
  V.innerHTML = `<div class="wrap"><div class="page-h"><h1>Phát âm</h1><span class="small muted">${units.length} bài · ${Object.keys(ST.pronDone).length} đã học</span></div>
    ${!units.length ? '<div class="empty"><b>Chưa có bài phát âm</b>Nội dung đang được chuẩn bị.</div>' : ''}
    ${rec.length ? `<div class="card pad" style="margin-bottom:6px"><p class="eyebrow">Theo kết quả kiểm tra</p><p style="margin-top:6px">Cần luyện: ${(ST.profile.weakSounds || []).map(soundVi).join(', ')}.</p></div>` : ''}
    ${PGROUPS.map(g => { const us = units.filter(u => g.test(unitNum(u.id))); return us.length ? `<section class="pgroup"><h2>${g.title}</h2><div class="ulist">${us.map(row).join('')}</div></section>` : ''; }).join('')}
    ${tr.length ? `<section class="pgroup"><h2>Từ hay đọc sai <span class="faint small" style="font-weight:500">${tr.length}</span></h2><div class="card pad">${trickyHTML(tr)}</div></section>` : ''}
  </div>`;
  V.onclick = e => { const b = e.target.closest('[data-tw]'); if (b) trickyAudio(+b.dataset.tw); };
}
function trickyHTML(tr) {
  return tr.map((t, i) => `<div class="trick"><span><b>${esc(t.w)}</b><span class="ipa">${esc(t.ipa || '')}</span></span><button class="ib sm" data-tw="${i}" aria-label="Nghe ${esc(t.w)}">${I('spk')}</button><small>${t.wrong_vi ? `Hay đọc sai: <s>${esc(t.wrong_vi)}</s>. ` : ''}${esc(t.note_vi || '')}</small></div>`).join('');
}
function trickyAudio(i) {
  const t = trickyList()[i]; if (!t) return;
  const tm = itemsTm('tricky'); if (tm && tm.spans?.[i]) return playClip(tm.file, tm.spans[i][0], tm.spans[i][1], 1);
  sayWord(t.w, 1);
}
function pronClip(u, idx) {
  const tm = itemsTm('pron-' + u.id);
  if (tm && tm.file && tm.spans?.[idx]) return playClip(tm.file, tm.spans[idx][0], tm.spans[idx][1], 1);
  return null;
}
function viewUnit(V, id) {
  const u = unitById(id);
  if (!u) { V.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:40px"><b>Không tìm thấy bài phát âm</b><a class="link" href="#/pron">Về Phát âm</a></div></div>`; return; }
  const isWords = !P.han && unitNum(u.id) >= 27; const tr = trickyList();
  const passS = u.passage?.en ? (u.passage.en.match(/[^.!?。！？]+[.!?。！？]+/g) || [u.passage.en]).map(x => x.trim()) : [];
  V.innerHTML = `<div class="ubar"><a class="ib" href="#/pron" aria-label="Quay lại" data-back>${I('back')}</a></div>
    <div class="wrap"><div class="uhead withart">${artBox(pronArt(u))}
      <h1>${esc(LANG !== 'vi' ? u.title : (u.title_vi || u.title))}</h1>${u.goal_vi ? `<p class="usum" data-c>${esc(u.goal_vi)}</p>` : ''}</div>
    <div class="sech"><h2>Nghe và nói</h2></div>
    <div class="card pad"><div class="items">${u.items.map((it, i) => `<div class="item"><span><span class="t">${esc(it.text)}</span>${it.ipa ? ` <span class="ipa">${esc(it.ipa)}</span>` : ''}${it.note_vi ? `<span class="ipa" style="display:block">${esc(it.note_vi)}</span>` : ''}${ST.pronScores?.[u.id + ':' + i] != null ? scoreChip(ST.pronScores[u.id + ':' + i]) : ''}</span>
      <span class="acts"><button class="ib" data-it="${i}" aria-label="Nghe">${I('spk')}</button><button class="ib" data-sp="${i}" aria-label="Nói và chấm">${I('mic')}</button></span><div class="res-i" id="it-res-${i}"></div></div>`).join('')}</div></div>
    ${passS.length ? `<div class="sech"><h2>Luyện câu</h2></div><div class="card pad"><p class="ex-txt" >${sentText(u.passage)}</p>${u.passage.vi ? `<p class="muted" style="margin-top:6px">${esc(u.passage.vi)}</p>` : ''}
      <div class="row" style="margin-top:14px"><button class="btn sec" data-pass="play">${I('spk')}Nghe đoạn</button><button class="btn" data-pass="shadow">${I('mic')}Nói theo đoạn này</button></div><div id="pass-drill" style="margin-top:14px"></div></div>` : ''}
    ${u.explain_vi || u.tips_vi.length ? `<details class="card lsec" style="margin:20px 0 0"><summary>${I('bulb', 'faint')}Giải thích chi tiết${I('chev', 'chev')}</summary><div class="body">${u.explain_vi ? `<p class="ex-txt">${esc(u.explain_vi)}</p>` : ''}${u.tips_vi.length ? `<ul class="tips">${u.tips_vi.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div></details>` : ''}
    ${isWords && tr.length ? `<div class="sech"><h2>Từ hay đọc sai</h2></div><div class="card pad">${trickyHTML(tr)}</div>` : ''}
    <div class="row" style="margin:24px 0 10px"><button class="btn ${ST.pronDone[u.id] ? 'sec' : ''}" data-done>${I('check')}${ST.pronDone[u.id] ? 'Đã học' : 'Học xong'}</button></div>
  </div>`;
  const passLesson = () => {
    const tm = itemsTm('pron-' + u.id);
    const sents = passS.map((en, j) => { const sp = tm?.spans?.[u.items.length + j]; const k0 = passS.slice(0, j).join('').replace(/[^\u3400-\u9fff]/g, '').length; return { en, py: P.han ? sylOf(u.passage.py).slice(k0, k0 + en.replace(/[^\u3400-\u9fff]/g, '').length).join(' ') : undefined, vi: j === 0 ? (u.passage.vi || '') : '', track: sp ? { file: tm.file, span: sp } : null }; });
    const L = { id: 'pron', virtual: true, title: u.title, parts: [{ id: 'p1', sentences: sents }], phrases: [], speakers: [], level: ST.profile.level };
    const N = normLesson(L, {}); N.virtual = true; N.flat.forEach((s, i) => { s.track = sents[i].track; if (!s.track) delete s.track; }); return N;
  };
  V.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tw) { trickyAudio(+d.tw); return; }
    if (d.it) { const i = +d.it; if (!pronClip(u, i)) sayText(u.items[i].text.replace(/[–—]/g, ','), 0.9); return; }
    if (d.sp) { const i = +d.sp; quickSpeak(u.items[i].text.replace(/[–—]/g, ' '), $('#it-res-' + i), r => { ST.pronScores = ST.pronScores || {}; ST.pronScores[u.id + ':' + i] = Math.max(ST.pronScores[u.id + ':' + i] || 0, r.pct); ST.stats.sentences++; logDay({ sentences: 1 }); save(); }); return; }
    if (d.pass === 'play') { const N = passLesson(); playSeq(N, 0, N.flat.length - 1, { voice: 'heart', rate: 1 }); return; }
    if (d.pass === 'shadow') { const N = passLesson(); const SH = newDrill(N, N.flat.map(s => s.gi), { host: $('#pass-drill'), voice: 'heart', showVi: false }); drawDrill(SH, SH.host); return; }
    if (d.done !== undefined) { ST.pronDone[u.id] = dayKey(); logDay({ lesson: 'pron-' + u.id }); save(); b.className = 'btn sec'; b.innerHTML = I('check') + 'Đã học'; toast('Đã học xong bài phát âm.'); }
  };
}

/* ================= Flashcards ================= */
function blankCtx(ctx, w) { if (!ctx) return ''; const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); return esc(ctx.replace(re, '\u0000')).replace('\u0000', '<span class="blank">______</span>'); }
function cardAudio(c, which) {
  const phx = D.timing[c.lessonId]?.phx; const k = c.phraseIdx;
  const idx = k != null ? k * 2 + (which === 'ex' ? 1 : 0) : -1;
  if (phx && idx >= 0 && phx.spans?.[idx]) return playClip(phx.file, phx.spans[idx][0], phx.spans[idx][1], 1);
  return sayText(which === 'ex' ? c.example : c.w, 1);
}
/* renderFlash(host, ids, {resurfacing, onDone(summary)}) */
function renderFlash(host, ids, opt = {}) {
  const FC = { ids: ids.filter(id => ST.notebook[id]), i: 0, flipped: false, res: null, good: 0, done: 0 };
  const intervalLabel = (c, q) => { const b = c.srs?.box || 0; if (q === 'forgot') return 'Hôm nay'; const n = q === 'vague' ? SRS_DAYS[b] : SRS_DAYS[Math.min(SRS_DAYS.length - 1, b + 1)]; return n === 1 ? 'Ngày mai' : `${n} ngày nữa`; };
  const draw = () => {
    if (FC.i >= FC.ids.length) {
      host.innerHTML = `<div class="card fc">${PIC('review', 'xl')}<p class="front">Đã ôn ${FC.done} cụm</p><p class="muted">Nói đạt ${FC.good} lần. Mỗi cụm nói đạt ${MASTER_READS} lần là thuộc.</p>${opt.doneBtn || ''}</div>`;
      opt.onDone && opt.onDone({ done: FC.done, good: FC.good });
      return;
    }
    const c = ST.notebook[FC.ids[FC.i]]; const r = FC.res;
    const src = D.byId[c.lessonId];
    host.innerHTML = `<div class="fc-wrap"><div class="sh-top"><span class="count">Cụm ${FC.i + 1}/${FC.ids.length}</span><div class="sh-dots">${FC.ids.map((_, j) => `<i class="${j < FC.i ? 'hi' : j === FC.i ? 'cur' : ''}"></i>`).join('')}</div></div>
      <div class="card fc">
        <p class="eyebrow">${c.retired ? 'Cụm đã thuộc' : `Nói bằng ${P.lang_vi}`}</p>
        <p class="front">${esc(c.vi || '…')}</p>
        ${c.ctx ? `<p class="ex">${blankCtx(c.ctx, c.w)}</p>` : ''}
        ${FC.flipped ? `<div style="border-top:1px solid var(--line);width:100%;padding-top:14px;margin-top:4px;display:flex;flex-direction:column;align-items:center;gap:8px">
            <div class="row" style="justify-content:center"><span class="ans">${esc(c.w)}</span><button class="ib" data-f="say" aria-label="Nghe">${I('spk')}</button></div>
            ${c.ipa ? `<p class="ipa">${esc(c.ipa)}</p>` : ''}${c.note ? `<p class="small muted" style="max-width:440px">${esc(c.note)}</p>` : ''}
            ${c.example ? `<p class="ex">${esc(c.example)} <button class="ib sm" data-f="ex" aria-label="Nghe ví dụ">${I('spk')}</button></p>` : ''}
            ${src ? `<p class="small faint">Từ bài: ${esc(src.title)}</p>` : ''}</div>` : ''}
        <div id="fc-res" style="width:100%;text-align:left">${r ? resMini(r) : ''}</div>
        ${!FC.flipped ? `<div class="row wrapx" style="justify-content:center;margin-top:6px"><button class="btn" data-f="speak">${I('mic')}Nói</button><button class="btn sec" data-f="flip">Lật thẻ</button></div>` : ''}
      </div>
      ${FC.flipped ? `<div class="fc-acts"><button class="btn forgot" data-q="forgot">Quên<small>${intervalLabel(c, 'forgot')}</small></button><button class="btn vague" data-q="vague">Chưa chắc<small>${intervalLabel(c, 'vague')}</small></button><button class="btn clear" data-q="clear" ${r && r.pct >= MASTER_PCT ? 'style="box-shadow:0 0 0 2px var(--ok)"' : ''}>Nhớ rõ<small>${intervalLabel(c, 'clear')}</small></button></div>` : ''}
      <p class="fc-prog small muted">${c.retired ? 'Đã thuộc' : `Đã nói đạt ${c.correct || 0}/${MASTER_READS} lần`}</p></div>`;
    if (FC.flipped && FC.autoPlay) { FC.autoPlay = false; cardAudio(c, 'w'); }
  };
  host.onclick = e => {
    const b = e.target.closest('[data-f],[data-q]'); if (!b) return;
    const c = ST.notebook[FC.ids[FC.i]];
    if (b.dataset.f === 'flip') { FC.flipped = true; FC.autoPlay = true; draw(); }
    if (b.dataset.f === 'say') cardAudio(c, 'w');
    if (b.dataset.f === 'ex') cardAudio(c, 'ex');
    if (b.dataset.f === 'speak') quickSpeak(c.w, $('#fc-res', host), r => { FC.res = r; FC.flipped = true; FC.autoPlay = true; ST.stats.sentences++; logDay({ sentences: 1, sec: 8 }); draw(); });
    if (b.dataset.q) {
      const pct = FC.res ? FC.res.pct : null; if (pct != null && pct >= MASTER_PCT) FC.good++;
      const msg = gradeCard(FC.ids[FC.i], b.dataset.q, pct, opt.resurfacing); if (msg) toast(msg, 3200);
      if (b.dataset.q === 'forgot' && !FC.requeued?.[FC.ids[FC.i]]) { FC.requeued = FC.requeued || {}; FC.requeued[FC.ids[FC.i]] = 1; FC.ids.push(FC.ids[FC.i]); }
      FC.done++; FC.i++; FC.flipped = false; FC.res = null; draw();
    }
  };
  FC.key = e => {
    if (!host.isConnected) { document.removeEventListener('keydown', FC.key); return; }
    if (e.target.matches('input,textarea')) return;
    if (e.key === ' ' && !FC.flipped && FC.i < FC.ids.length) { e.preventDefault(); FC.flipped = true; FC.autoPlay = true; draw(); }
    else if (FC.flipped && /^[123]$/.test(e.key)) { const q = ['forgot', 'vague', 'clear'][+e.key - 1]; $(`[data-q=${q}]`, host)?.click(); }
  };
  document.addEventListener('keydown', FC.key); onLeave(() => document.removeEventListener('keydown', FC.key));
  draw();
  return FC;
}

/* ================= review sessions (bài sau cover bài trước) ================= */
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function buildReviewPlan(kind) {
  const t = dayKey(), all = cardsAll();
  const due = all.filter(c => !c.retired && (c.srs?.due || t) <= t).sort((a, b) => (a.srs?.due || '').localeCompare(b.srs?.due || '')).map(c => c.id);
  const done = lessonsDone();
  let cards = [], sents = [], title = 'Ôn tập', sub = '';
  if (kind === 'daily') { cards = due.slice(0, 20); title = 'Ôn tập hôm nay'; }
  else if (kind === 'weak') { sents = weakSentences().slice(0, 12); title = 'Câu cần luyện'; }
  else if (kind === 'resurface') {
    const round = (ST.resurfaceRounds || 0) + 1;
    cards = uniq([...sampleRetired(8, round), ...due.slice(0, 4)]);
    sents = weakSentences().slice(0, 6); title = 'Ôn tổng hợp'; sub = '';
  } else if (kind === 'levelup') {
    const from = ST.pendingLevelUp?.from || LEVELS[Math.max(0, lvlN(ST.profile.level) - 1)];
    cards = shuffle(all.filter(c => c.level === from).map(c => c.id)).slice(0, 10);
    sents = weakSentences(id => D.byId[id]?.level === from).slice(0, 8);
    if (sents.length < 4) {
      const extra = [];
      for (const [id, p] of Object.entries(ST.progress)) if (D.byId[id]?.level === from) for (const [gi, s] of Object.entries(p.sentences || {})) extra.push({ lessonId: id, gi: +gi, best: s.best ?? 0, wrong: s.wrongWords || [] });
      sents = uniq([...sents, ...extra.sort((a, b) => a.best - b.best)]).slice(0, 6);
    }
    title = `Ôn cuối cấp · ${CEFR[from]}`; sub = '';
  } else {
    const prev = done.slice(-3);
    const fromPrev = all.filter(c => prev.includes(c.lessonId) && !c.retired && !due.includes(c.id)).map(c => c.id).slice(0, 6);
    cards = uniq([...due.slice(0, 12), ...fromPrev, ...sampleRetired(3, ST.resurfaceRounds || 0)]);
    sents = weakSentences(id => prev.includes(id)).slice(0, 8);
    if (sents.length < 4) sents = uniq([...sents, ...weakSentences()]).slice(0, 8);
    title = 'Ôn tổng hợp'; sub = '';
  }
  return { kind, title, sub, cards: shuffle(cards), sents };
}
async function virtualLesson(sents) {
  const L = { id: 'review', title: 'Ôn tập', parts: [{ id: 'p1', sentences: [] }], phrases: [], speakers: [] };
  for (const x of sents) {
    const src = await getLesson(x.lessonId); if (!src) continue;
    const s = src.flat[x.gi]; if (!s) continue;
    const vs = lessonVoices(src), v = bestVoice(vs);
    L.parts[0].sentences.push({ en: s.en, py: s.py, vi: s.vi, track: trackFor(src, v, x.gi), srcLesson: x.lessonId, srcGi: x.gi, srcTitle: src.title });
  }
  const N = normLesson(L, {}); N.virtual = true;
  N.flat.forEach((s, i) => { const o = L.parts[0].sentences[i]; s.track = o.track || undefined; if (!s.track) delete s.track; });
  return N;
}
async function viewReview(V, seg) {
  const kind = seg[0] || 'mix', itemId = seg[1] || null;
  const plan = buildReviewPlan(kind);
  const steps = [plan.cards.length ? 'cards' : null, plan.sents.length ? 'sents' : null].filter(Boolean);
  const head = (cur) => `<div class="ubar"><a class="ib" href="#/notebook" aria-label="Quay lại" data-back>${I('back')}</a><h2>${esc(plan.title)}</h2></div><div class="row rvsteps">${steps.map((s, i) => `<span class="tag ${s === cur ? 'blue' : i < steps.indexOf(cur) || cur === 'done' ? 'ok' : ''}">${i + 1}. ${s === 'cards' ? `Cụm từ (${plan.cards.length})` : `Câu (${plan.sents.length})`}</span>`).join('')}</div>`;
  const finish = () => {
    if (itemId) ST.reviewDone[itemId] = dayKey();
    if (kind === 'resurface') { ST.lastResurface = Math.floor(lessonsDone().length / 5) * 5; ST.resurfaceRounds = (ST.resurfaceRounds || 0) + 1; }
    if (kind === 'levelup') ST.pendingLevelUp = null;
    logDay({ lesson: 'review' }); save();
  };
  if (!steps.length) {
    V.innerHTML = `<div class="wrap narrow">${head('')}<div class="empty">${PIC('review', 'xl')}<b>Chưa có gì để ôn</b>Học xong một bài là có cụm từ để ôn.</div></div>`;
    if (kind === 'levelup') { ST.pendingLevelUp = null; save(); }
    return;
  }
  const doneCard = `<div class="card pad" style="margin-top:14px;text-align:center"><p style="font-weight:600">Xong buổi ôn.</p><div class="row" style="justify-content:center;margin-top:12px"><a class="btn" href="#/today">Về Hôm nay</a></div></div>`;
  const runSents = async () => {
    V.innerHTML = `<div class="wrap narrow">${head('sents')}<div id="rv-host"><p class="muted">Đang chuẩn bị câu…</p></div></div>`;
    const N = await virtualLesson(plan.sents);
    const host = $('#rv-host'); if (!host) return;
    if (!N.flat.length) { finish(); host.innerHTML = doneCard; return; }
    const SH = newDrill(N, N.flat.map(s => s.gi), { host, voice: 'x', showVi: true });
    SH.onDone = R => { finish(); R.restart = (a, low) => { const S2 = newDrill(N, a === 'redo' ? low : N.flat.map(s => s.gi), { host, voice: 'x', showVi: true }); S2.onDone = SH.onDone; drawDrill(S2, host); }; setTimeout(() => host.insertAdjacentHTML('beforeend', doneCard), 0); };
    drawDrill(SH, host);
  };
  if (steps[0] === 'cards') {
    V.innerHTML = `<div class="wrap narrow">${head('cards')}<div id="rv-host"></div></div>`;
    renderFlash($('#rv-host'), plan.cards, {
      resurfacing: kind === 'resurface' || kind === 'levelup',
      doneBtn: steps.includes('sents') ? `<button class="btn" id="rv-next">Luyện nói câu${I('right')}</button>` : `<a class="btn" href="#/today">Về Hôm nay</a>`,
      onDone: () => { if (!steps.includes('sents')) finish(); const nb = $('#rv-next'); if (nb) nb.onclick = runSents; }
    });
  } else runSents();
}

/* ================= Notebook ================= */
function viewNotebook(V, seg) {
  const tab = ['phrases', 'sentences', 'review'].includes(seg[0]) ? seg[0] : 'phrases';
  const cs = cardStats();
  V.innerHTML = `<div class="wrap"><div class="page-h"><h1>Từ vựng</h1></div>
    ${!cs.total || (tab === 'review' && ST.nbReviewing && cs.due) ? '' : `<div class="nstats"><div class="card"><b>${cs.active}</b><small>Đang học</small></div><div class="card"><b>${cs.due}</b><small>Cần ôn</small></div><div class="card"><b>${cs.retired}</b><small>Đã thuộc</small></div></div>`}
    <div class="seg auto" role="tablist"><a role="tab" class="segbtn" href="#/notebook/phrases" aria-selected="${tab === 'phrases'}">Cụm từ</a><a role="tab" class="segbtn" href="#/notebook/sentences" aria-selected="${tab === 'sentences'}">Câu cần luyện</a><a role="tab" class="segbtn" href="#/notebook/review" aria-selected="${tab === 'review'}">Ôn tập${cs.due ? ` <span class="badge">${cs.due}</span>` : ''}</a></div>
    <div id="nb"></div></div>`;
  const nb = $('#nb');
  if (tab === 'phrases') {
    const by = ST.nbSort || 'date';
    const cards = cardsAll().sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    const row = c => `<div class="nrow"><span class="w">${esc(c.w)}</span><span class="m">${esc(c.vi)}</span><span class="src">${by === 'date' ? esc(D.byId[c.lessonId]?.title || '') + ' · ' : ''}${new Date(c.savedAt || Date.now()).toLocaleDateString('vi-VN')} · ${c.retired ? '<b style="color:var(--ok)">Đã thuộc</b>' : `${c.correct || 0}/${MASTER_READS} lần đạt`}</span>
      <span class="acts"><button class="ib sm" data-cs="${esc(c.id)}" aria-label="Nghe">${I('spk')}</button><button class="ib sm" data-cm="${esc(c.id)}" aria-label="Thêm">${I('more')}</button></span></div>`;
    let body;
    if (!cards.length) body = `<div class="empty">${PIC('vocab', 'xl')}<b>Chưa có cụm từ nào</b>Bấm vào chữ gạch chân trong bài để lưu. Học xong bài, cụm từ tự vào đây.</div>`;
    else if (by === 'lesson') { const g = {}; cards.forEach(c => (g[c.lessonId] = g[c.lessonId] || []).push(c)); body = Object.entries(g).map(([lid, cs2]) => `<p class="eyebrow" style="margin:18px 0 6px">${esc(D.byId[lid]?.title || lid)}</p><div class="card">${cs2.map(row).join('')}</div>`).join(''); }
    else body = `<div class="card">${cards.map(row).join('')}</div>`;
    nb.innerHTML = !cards.length ? body : `<div class="row nbar"><button class="btn sec sm" data-sortmenu>${by === 'date' ? 'Ngày lưu' : 'Theo bài'}${I('chev', 'ic-s')}</button><span class="spacer"></span><span class="small muted">${cards.length} cụm</span></div>${body}`;
  } else if (tab === 'sentences') {
    const ws = weakSentences();
    nb.innerHTML = ws.length ? `<div class="row nbar"><span class="small muted">${ws.length} câu</span><span class="spacer"></span><a class="btn sm" href="#/review/weak">${I('mic')}Luyện tất cả</a></div><div class="card" id="ws-list">${ws.map((w, i) => `<a class="nrow" href="#/lesson/${encodeURIComponent(w.lessonId)}?m=sentence&s=${w.gi}" style="text-decoration:none;color:inherit"><span class="w" style="font-weight:400" data-wsi="${i}">…</span><span class="src">${esc(D.byId[w.lessonId]?.title || w.lessonId)}${w.wrong.length ? ' · từ cần luyện: ' + esc(w.wrong.slice(0, 4).join(', ')) : ''}</span><span class="acts">${scoreChip(w.best)}${I('right', 'faint')}</span></a>`).join('')}</div>`
      : `<div class="empty">${PIC('talk', 'xl')}<b>Chưa có câu nào cần luyện</b>Câu bạn nói chưa đạt sẽ nằm ở đây.</div>`;
    ws.forEach(async (w, i) => { const L = await getLesson(w.lessonId); const el = $(`[data-wsi="${i}"]`); if (el && L) el.textContent = L.flat[w.gi]?.en || ''; });
  } else {
    const t = dayKey(); const due = cardsAll().filter(c => !c.retired && (c.srs?.due || t) <= t);
    if (ST.nbReviewing && due.length) { renderFlash(nb, due.map(c => c.id).slice(0, 20), { onDone: () => { ST.nbReviewing = false; } }); }
    else nb.innerHTML = `<div class="card pad stack" style="text-align:center;align-items:center;padding:32px 20px">${PIC('review', 'xl')}
      <p class="t3">${due.length ? `${due.length} cụm cần ôn hôm nay` : 'Hôm nay không có cụm cần ôn'}</p>
      <p class="muted small">Nhìn nghĩa tiếng Việt, nói cụm ${P.lang_vi}. Nói đạt ${MASTER_READS} lần là thuộc.</p>
      <div class="row wrapx" style="justify-content:center">${due.length ? `<button class="btn lg" data-rv="start">${I('cards')}Bắt đầu ôn</button>` : ''}${cs.retired ? `<a class="btn sec" href="#/review/resurface">${I('sparkle')}Ôn lại cụm đã thuộc</a>` : ''}${lessonsDone().length ? `<a class="btn ghost" href="#/review/mix">Ôn tổng hợp các bài trước</a>` : ''}</div></div>`;
  }
  V.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sort) { ST.nbSort = d.sort; save(); viewNotebook(V, seg); }
    if (d.cs) cardAudio(ST.notebook[d.cs], 'w');
    if (d.sortmenu !== undefined) { const box = openPop(b, `<p class="ph">Sắp xếp</p><button class="opt" aria-checked="${(ST.nbSort || 'date') === 'date'}" data-sort="date">Ngày lưu</button><button class="opt" aria-checked="${ST.nbSort === 'lesson'}" data-sort="lesson">Theo bài</button>`, { below: true }); box.onclick = ev => { const o = ev.target.closest('[data-sort]'); if (!o) return; ST.nbSort = o.dataset.sort; save(); closeLayer(); viewNotebook(V, seg); }; return; }
    if (d.cm) { const id = d.cm; const box = openPop(b, `<button class="opt" data-del style="color:var(--bad)">${I('trash', 'ic-s')}Xóa</button>`, { below: true }); box.onclick = ev => { if (!ev.target.closest('[data-del]')) return; closeLayer(); const keep = ST.notebook[id]; delete ST.notebook[id]; save(); viewNotebook(V, seg); undoToast('Đã xóa khỏi Từ vựng.', () => { ST.notebook[id] = keep; save(); viewNotebook(V, seg); }); }; return; }
    if (d.rv === 'start') { ST.nbReviewing = true; viewNotebook(V, seg); }
  };
}

function exportData() {
  const data = { app: 'VocabGo Shadowing', version: 2, target: TARGET, exportedAt: new Date().toISOString(), state: ST };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `vocabgo-${TARGET}-${dayKey()}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('Đã xuất tệp dữ liệu.');
}

/* ================= reminders (PWA only) ================= */
function askNotify() { try { if (!platform.inClaude && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => { }); } catch { } }
function checkReminder() {
  try {
    const s = ST.schedule; if (!s.remind || platform.inClaude || !('Notification' in window) || Notification.permission !== 'granted') return;
    const now = new Date(), wd = now.getDay() || 7, k = dayKey();
    if (!s.days.includes(wd) || ST.hints['rem' + k]) return;
    const [h, m] = (s.time || '21:00').split(':').map(Number); if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
    if ((ST.dayLog[k]?.sec || 0) >= 60) return;
    ST.hints['rem' + k] = 1; save();
    const body = `Dành ${s.minutesPerDay} phút hôm nay để giữ chuỗi ${streak()} ngày.`;
    if (navigator.serviceWorker?.controller) navigator.serviceWorker.ready.then(r => r.showNotification('VocabGo Shadowing', { body, icon: 'icon-192.png', tag: 'remind' })).catch(() => { });
    else new Notification('VocabGo Shadowing', { body, icon: 'icon-192.png' });
  } catch { }
}

/* ================= boot ================= */
async function syncRemote() {
  const c = platform.caps; if (!c.db) return;
  try { const snap = await c.db.collection('images').get(); snap.docs.forEach(d => { const v = d.data(); if (v && typeof v.id === 'string' && /^[\w-]+$/.test(v.id)) IMG[d.id] = '/_blob/' + v.id; }); } catch { }
  if (!c.user) return;
  try {
    const uid = await c.user.id(); platform.uid = uid;
    remoteDoc = c.db.doc('data/users/' + uid + '/state' + KSUF.replace('.', '-'));
    const s = await remoteDoc.get();
    if (s.exists) { const r = s.data(); if (r && (r.updatedAt || 0) > (ST.updatedAt || 0)) { ST = deepMerge(defaults(), r); sane(); LS.set(KEY, ST); return true; } }
    save({ now: true });
  } catch { remoteDoc = null; }
  return false;
}
async function boot() {
  LANG = langOk(prefs().lang); document.documentElement.lang = htmlLang(); applyTheme(); applyPy(); applyFs(); voiceList();
  try { i18nObs.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch { }
  if (!LS.get(KEY)) { const fromIdb = await IDB.get('state' + KSUF); if (fromIdb && fromIdb.profile) { ST = deepMerge(defaults(), fromIdb); sane(); } }
  await Promise.all([loadData(), platform.init()]);
  if (ST.onboarded) ensureRoadmap();
  addEventListener('hashchange', route);
  route();
  if (platform.inClaude) { const changed = await syncRemote(); if (changed) { LANG = langOk(prefs().lang); applyTheme(); ensureRoadmap(); route(); } }
  /* active learning time */
  let lastInput = Date.now(), ticks = 0;
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !['lesson', 'review', 'pron', 'hanzi', 'notebook', 'news', 'placement'].includes(VIEW)) return;
    if (Date.now() - lastInput > 90000 && !PL.playing && !(LV.hf && LV.hf.state === 'run')) return;
    logDay({ sec: 5 }); if (++ticks % 2 === 0) save();
  }, 5000);
  /* PWA left open for hours: refresh the daily news when it comes back to the foreground */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D.newsAt && Date.now() - D.newsAt > 30 * 60000) loadNews(true).then(() => { if (VIEW === 'news' || VIEW === 'today') route(); }); });
  setInterval(checkReminder, 60000); setTimeout(checkReminder, 5000);
  IDB.pruneRecs(30);
  /* PWA: only outside claude.ai */
  try {
    let top = true; try { top = window.top === window.self; } catch { top = false; }
    if (!platform.inClaude && top && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { });
  } catch { }
}
window.VG = { ICONS, I, PICS, PIC, markSVG, THEMES, version: '3.0', debug: () => ({ LV, ST, PL, AUD, D, ASR, MIC, drawDrill, say: t => drillScore(LV.drill, t) }) };
if (window.__VG_DS) return;
boot();
})();
