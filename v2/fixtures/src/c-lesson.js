
/* ================= lesson helpers ================= */
function phraseOccurrences(L) {
  if (L.phOcc) return L.phOcc;
  const occ = {};
  L.phrases.forEach((p, k) => {
    const w = p.w.trim(); if (!w) return;
    if (P.han) { for (const s of L.flat) { const a = s.en.indexOf(w); if (a < 0) continue; const b = a + w.length, list = occ[s.gi] || (occ[s.gi] = []); if (list.some(o => a < o.b && b > o.a)) continue; list.push({ a, b, k }); p._gi = s.gi; break; } return; }
    const re = new RegExp('(^|[^A-Za-z\'])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + ')(?![A-Za-z])', 'i');
    for (const s of L.flat) {
      const m = re.exec(s.en); if (!m) continue;
      const a = m.index + m[1].length, b = a + m[2].length;
      const list = occ[s.gi] || (occ[s.gi] = []);
      if (list.some(o => a < o.b && b > o.a)) continue;
      list.push({ a, b, k }); p._gi = s.gi; break;
    }
  });
  return (L.phOcc = occ);
}
function sentInner(L, gi, withPh = true) {
  const s = L.flat[gi]; const occs = withPh ? (phraseOccurrences(L)[gi] || []) : [];
  if (P.han) { let at = 0, o = ''; [...occs].sort((x, y) => x.a - y.a).forEach(c => { o += hanHTML(s.en, s.py, at, c.a) + `<span class="ph-u" data-ph="${c.k}" role="button" tabindex="0" aria-label="Cụm từ: ${esc(L.phrases[c.k].w)}">${hanHTML(s.en, s.py, c.a, c.b)}</span>`; at = c.b; }); return `<span lang="zh">${o}${hanHTML(s.en, s.py, at)}</span>`; }
  const re = /\S+/g; let m, i = 0, open = null, h = '';
  while ((m = re.exec(s.en))) {
    const occ = occs.find(o => m.index >= o.a && m.index < o.b) || null;
    if (occ !== open && open) h += '</span>';
    if (i) h += ' ';
    if (occ !== open && occ) h += `<span class="ph-u" data-ph="${occ.k}" role="button" tabindex="0" aria-label="Cụm từ: ${esc(L.phrases[occ.k].w)}">`;
    open = occ; h += `<span class="w">${esc(m[0])}</span>`; i++;
  }
  if (open) h += '</span>';
  return h;
}
function chunkSentence(L, gi) {
  const s = L.flat[gi], text = s.en, words = text.match(/\S+/g) || [];
  if (P.han) { const o = []; let a = 0; if (nWords(text) > 9) for (const m of text.matchAll(/[，；]/g)) if (m.index - a >= 4 && text.length - m.index > 4) { o.push({ a, b: m.index + 1 }); a = m.index + 1; } o.push({ a, b: text.length }); return o; }
  if (words.length <= 12) return [{ a: 0, b: text.length }];
  const cuts = [];
  const re = /(,|;|:)\s+|\s+(?=(and|but|because|so|which|that|when|while|if|although|before|after)\b)/gi; let m;
  while ((m = re.exec(text))) cuts.push(m.index + (m[1] ? 1 : 0));
  const out = []; let start = 0;
  for (const c of cuts) { const seg = text.slice(start, c).trim().split(/\s+/).length; if (seg >= 4 && (text.slice(c).trim().split(/\s+/).length >= 4)) { out.push({ a: start, b: c }); start = c; } }
  out.push({ a: start, b: text.length });
  return out.map(o => ({ a: o.a, b: o.b }));
}
function chunkTime(tr, s, c) { const [t0, t1] = tr.span; const n = s.en.length || 1; return [t0 + (t1 - t0) * c.a / n, t0 + (t1 - t0) * c.b / n]; }
function saveSentence(L, gi, r) {
  const s = L.flat[gi]; const lid = s.srcLesson || L.id, sgi = s.srcGi != null ? s.srcGi : gi;
  if (!lid || lid === 'review' || lid === 'pron') { ST.stats.sentences = (ST.stats.sentences || 0) + 1; logDay({ sentences: 1, sec: 10 }); save(); return; }
  const p = prog(lid); const o = p.sentences[sgi] || {};
  p.sentences[sgi] = { best: Math.max(o.best ?? 0, r.pct), last: r.pct, wrongWords: r.wrong.slice(0, 8), at: Date.now(), pinned: o.pinned && r.pct < PASS };
  if (p.status === 'new') p.status = 'started';
  p.lastAt = dayKey();
  ST.stats.sentences = (ST.stats.sentences || 0) + 1; logDay({ sentences: 1, lesson: lid, sec: 10 });
  if (p.status === 'done') p.score = Math.round(avg(Object.values(p.sentences).map(x => x.best || 0)));
  save();
}
/* xong bài = đã nói ít nhất 80% số câu, tính cả những lần trước */
const spokenLeft = L => { const p = prog(L.id); return L.flat.filter(s => !p.sentences?.[s.gi] && !p.spoken?.[s.gi]).map(s => s.gi); };
function tryComplete(L) { if (L.virtual || !L.flat.length) return; if (L.flat.length - spokenLeft(L).length >= Math.ceil(L.flat.length * .8)) completeLesson(L); }
function completeLesson(L) {
  if (!L || L.virtual) return;
  const p = prog(L.id); const vals = Object.values(p.sentences).map(x => x.best || 0);
  p.score = vals.length ? Math.round(avg(vals)) : p.score ?? null;
  const first = p.status !== 'done';
  p.status = 'done'; p.doneAt = p.doneAt || Date.now(); p.lastAt = dayKey();
  L.phrases.forEach((_, k) => addCard(L, k, 'auto'));
  logDay({ lesson: L.id }); save();
  if (first) { checkUnlock(); }
}

/* ================= lesson page ================= */
const LV = {};
/* tên phần: bài hát ghi Lần 1, Lần 2 vì lời lặp lại */
const partName = (L, pt, i) => L.strand === 'song' ? `${trStr('Lần')} ${i + 1}` : pt.title || '';
async function viewLesson(V, seg, q, isNews, isFilm) {
  const id = seg[0]; const back = isNews ? '#/news' : isFilm || D.filmById[id] ? '#/library?s=film' : '#/library';
  V.innerHTML = `<div class="lbar"><a class="ib" href="${back}" aria-label="Quay lại" data-back>${I('back')}</a><h2></h2></div><div class="lesson"><div class="hero"></div><div class="lhead"><p class="muted">Đang tải bài…</p></div></div>`;
  const L = isNews ? await getNews(id) : await getLesson(id);
  if (VIEW !== 'lesson' || location.hash.indexOf(encodeURIComponent(id)) < 0 && location.hash.indexOf(id) < 0) return;
  if (!L) { V.innerHTML = `<div class="lbar"><a class="ib" href="${back}" aria-label="Quay lại" data-back>${I('back')}</a><h2>${navigator.onLine === false ? 'Đang mất mạng' : 'Không tìm thấy bài'}</h2></div><div class="wrap"><div class="empty" style="margin-top:40px"><b>${navigator.onLine === false ? 'Đang mất mạng' : 'Bài này chưa có dữ liệu'}</b>${navigator.onLine === false ? '<p>Bài này chưa lưu trên máy. Có mạng rồi mở lại.</p>' : ''}<a class="link" href="#/library">Về Thư viện</a></div></div>`; return; }
  const meta = (isNews && D.newsById[id]) || D.byId[id] || { id, title: L.title, title_vi: L.title_vi, level: L.level, cefr: L.cefr, strand: L.strand, img: `img/${id}.svg`, duration_sec: 0, parts: L.parts };
  const voices = lessonVoices(L);
  const pv = prefs().voice;
  const p = prog(id);
  Object.assign(LV, {
    L, meta, voices, back, isNews: !!isNews, voice: bestVoice(voices, pv), rate: prefs().speed || 1,
    mode: ['listen', 'sentence', 'whole'].includes(q.m) ? q.m : 'listen', cur: clamp(+q.s || 0, 0, L.flat.length - 1),
    started: false, unlocked: p.listens > 0 || p.status !== 'new', blindNow: false, showSubs: prefs().showSubs !== false, showVi: !!(isFilm || L.isFilm ? prefs().filmVi ?? prefs().showVi : prefs().showVi),
    auto: prefs().autoDesk !== false && wideScreen() && finePointer(), drill: null, hf: null, kgi: -1, kw: null, played: false,
    isFilm: !!(isFilm || L.isFilm), cineEn: prefs().filmSubs !== false
  });
  if (q.m || isNews || LV.isFilm || L.strand === 'song' || prefs().blindFirst === false) LV.unlocked = true;
  LV.txOpen = new Set(); LV.heard = new Set();
  renderLessonPage(V);
  const onKey = e => lessonKey(e);
  document.addEventListener('keydown', onKey);
  const unsub = () => PL.listeners.delete(syncPlayIcons); PL.listeners.add(syncPlayIcons);
  onLeave(() => { document.removeEventListener('keydown', onKey); unsub(); if (LV.hf) LV.hf.abort = true; if (LV.drill?.phase === 'rec') drillStop(LV.drill, true); });
  if (wideScreen() && finePointer() && !ST.hints.kbd) { ST.hints.kbd = 1; save(); setTimeout(() => toast('Mẹo: Space để nghe hoặc tạm dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.', 5000), 900); }
  if (q.s && LV.mode === 'listen') setTimeout(() => hl(LV.cur, true), 200);
}
function renderLessonPage(V) {
  const { L, meta } = LV;
  warmLesson(L, LV.voice); if (ASR.has() && !ASR.ready()) ASR.load();
  const dur = meta.duration_sec || 0;
  const multi = L.parts.length > 1;
  const p = prog(L.id);
  const hasExplain = L.explainer_vi || (L.grammar_points || []).length || L.retell_prompt || platform.canExplain();
  const msg = L.message_vi || L.summary_vi || meta.summary_vi || '', song = L.strand === 'song' && !LV.isFilm, poem = song && L.topic === 'poetry';
  V.innerHTML = `
  <div class="lbar"><a class="ib" href="${LV.back}" aria-label="Quay lại" data-back>${I('back')}</a><h2>${esc(L.title)}</h2>${platform.canExplain() ? `<button class="mentor-pill" data-l="mentor" aria-label="Mentor AI">${I('sparkle')}Mentor</button>` : ''}</div>
  <div class="lesson ${L.phrases.length ? 'has-aside' : ''} ${song ? 'is-song' : ''}" data-mode="${LV.mode}">
    <div class="lesson-main">
      ${LV.isNews ? newsHeadHTML(L, meta) : ''}
      ${LV.isFilm ? cineHTML() : `<div class="hero" id="hero" data-s="${esc(L.strand)}">
        <img src="${esc(imgFor(meta))}" alt="Minh họa: ${esc(L.title)}">
        <button class="play" data-l="hero-play" aria-label="Nghe bài">${I('play')}</button>
                ${platform.canUpload() ? `<button class="swap" data-l="swap">Đổi ảnh</button><input type="file" id="img-file" accept="image/png,image/jpeg,image/webp" hidden>` : ''}
      </div>`}
      <div class="lhead ${LV.isNews ? 'nh' : ''}">
        ${LV.isNews ? '' : `<div class="crumbs">${lvBadge(L.level)}<span class="muted small">${esc(LV.isFilm ? genreVi(L.genre) || 'Phim ngắn' : strandName(L.strand, true))}</span>${dur ? `<span class="muted small">${fmtMin(dur)}</span>` : ''}${p.status === 'done' ? `<span class="tag ok">${I('check', 'ic-xs')}Đã học${p.score != null ? ' · ' + scoreName(p.score) : ''}</span>` : ''}</div>`}
        ${LV.isNews ? '' : `<h1>${esc(L.title)}</h1><p class="vi">${esc(L.title_vi)}</p>${LV.isFilm ? castHTML(L) : ''}`}
        ${song ? `<div class="btns songcta"><button class="btn lpill2" data-l="pill-play" data-idle="Nghe cả bài"><span class="pi">${I('play')}</span><span class="pt">Nghe cả bài</span></button><button class="btn sec" data-mode="sentence">${I('mic')}Từng câu</button></div>` : ''}
        <div id="lfirst"></div>
        ${lvlN(L.level) > lvlN(ST.profile.level) ? `<p class="peeknote">${I('bulb', 'ic-s')}<span>Bài cấp ${CEFR[L.level]}, cao hơn trình độ của bạn. Thấy khó, bạn bật bản dịch và nghe 0.75x.</span></p>` : ''}
        ${multi && !song && !LV.isNews && !LV.isFilm ? `<div class="parts" id="parts">${L.parts.map((pt, i) => { const ps = meta.parts?.find(x => x.id === pt.id); const best = p.parts?.[pt.id]?.bestScore; return `<button class="p" data-part="${i}"><span class="n">${i + 1}</span><span><b data-c>${esc(partName(L, pt, i) || 'Phần ' + (i + 1))}</b>${L.strand === 'song' ? '' : `<small>${esc(pt.title_vi || '')}</small>`}</span><span class="r">${best != null ? scoreChip(best) : ''}${ps?.duration_sec ? fmtClock(ps.duration_sec) : pt.sentences.length + ' câu'}</span></button>`; }).join('')}</div>` : ''}
      </div>
      <div class="ltabs" id="ltabs">
        <div class="seg" role="tablist" aria-label="Chế độ học">
          <button role="tab" data-mode="listen" aria-selected="${LV.mode === 'listen'}"><span>${LV.isFilm ? 'Lời thoại' : 'Nghe'}</span></button>
          <button role="tab" data-mode="sentence" aria-selected="${LV.mode === 'sentence'}" aria-label="Nói theo từng câu"><span class="lab-l">Nói theo từng câu</span><span class="lab-s">Từng câu</span></button>
          <button role="tab" data-mode="whole" aria-selected="${LV.mode === 'whole'}" aria-label="Nói theo cả bài"><span class="lab-l">Nói theo cả bài</span><span class="lab-s">${song ? poem ? 'Đọc cả bài' : 'Hát cả bài' : 'Cả bài'}</span></button>
        </div>
      </div>
      <div class="tab-tools" id="tab-extra"></div>
      <div id="lbody"></div>
      ${msg && !LV.isNews ? `<div class="msg after"><b>Ý chính của bài</b><span data-c>${esc(msg)}</span></div>` : ''}
      ${L.phrases.length ? `<details class="card lsec phr-inline" ${LV.mode === 'listen' ? 'open' : ''}><summary>Cụm từ trong bài${I('chev', 'chev')}</summary><div class="body">${phrasesBlock()}</div></details>` : ''}
      ${(L.comprehension || []).length ? `<details class="card lsec" id="quiz"><summary>Câu hỏi hiểu bài${I('chev', 'chev')}</summary><div class="body">${quizHTML(L)}</div></details>` : ''}
      ${hasExplain ? `<details class="card lsec" id="explain"><summary>Giải thích bài này${I('chev', 'chev')}</summary><div class="body" id="explain-body">${explainHTML()}</div></details>` : ''}
    </div>
    ${L.phrases.length ? `<aside class="lesson-aside"><div class="card lsec" style="margin:0"><div class="h">${I('bookmark', 'faint')}Cụm từ trong bài <span class="faint small" style="font-weight:500">${L.phrases.length}</span></div><div class="body">${phrasesBlock()}</div></div></aside>` : ''}
  </div>`;
  bindLesson(V);
  const h1 = $('.lesson h1', V), bar = $('.lbar', V);
  if (h1 && bar && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => bar.classList.toggle('show', !es[0].isIntersecting), { rootMargin: '-60px 0px 0px 0px' }); io.observe(h1); onLeave(() => io.disconnect()); } else bar?.classList.add('show');
  if (!V._lp) { V._lp = 1; bindLongPress(V); }
  renderBody();
}
function phrasesBlock() {
  const L = LV.L; const all = L.phrases.every((_, k) => isSaved(L.id, k));
  return `<div class="phr-list">${L.phrases.map((p, k) => `<div class="phr-row"><button class="w" data-ph="${k}">${esc(p.w)}</button><span class="m">${esc(p.vi || '')}</span>
    <span class="acts"><button class="ib sm" data-say-ph="${k}" aria-label="Nghe ${esc(p.w)}">${I('spk')}</button><button class="ib sm star ${isSaved(L.id, k) ? 'on' : ''}" data-save="${k}" aria-label="${isSaved(L.id, k) ? 'Bỏ lưu' : 'Lưu'}">${I(isSaved(L.id, k) ? 'saved' : 'bookmark')}</button></span></div>`).join('')}</div>
    <button class="btn sec sm" data-saveall style="margin-top:12px" ${all ? 'disabled' : ''}>${I(all ? 'saved' : 'bookmark')}${all ? 'Đã lưu tất cả' : 'Lưu tất cả'}</button>`;
}
function refreshPhrases() { $$('.phr-inline .body, .lesson-aside .body').forEach(b => { b.innerHTML = phrasesBlock(); }); }
/* in đậm từ tiếng Anh nằm giữa lời giảng tiếng Việt. Từ không ghép được theo vần tiếng Việt là mốc, rồi nối sang các từ không dấu ngay cạnh cho đủ cụm */
const VN_SYL = /^(ngh|ng|nh|ph|th|tr|kh|gi|gh|ch|qu|[bcdghklmnpqrstvx])?(a|e|i|o|u|y|ai|ao|au|ay|eo|eu|ia|ie|ieu|iu|oa|oai|oan|oay|oe|oi|ou|ua|uai|uan|uay|ue|ui|uo|uoi|uou|uu|uy|uya|uye|uyen|ye|yeu)(ch|ng|nh|[cmnpt])?$/i;
const VN_ASCII = /^(hay|sang|ban|an|anh|em|ta|cho|theo|trong|khi|xin|tin|trang|sau|qua|ra|đi|chia|chung|mua|nghe|ghi|gia|tay|chi|thay|nhanh|chai|hai|ba|nam|minh|khen|xem|quen|quan|tranh|thanh|hoa|khoe|nhau|cao|chua|than|nhau|vui|xe|bao|tan|tham|gian|thi|kinh|doanh|nay|ngay|bay|vay|may|hơn|công|giao|bên|ai|gì|la|ma|na|da|xa|cha|con|nh|ph|kh|tr|ch|thu|xong|lan|khoan|ngang|gay|tai|lo|vai|sinh|ăn|trưa|linh|nga|mai|nhi|khung|trung|dung|dai|dao|tan)$/i;
const VN_LOAN = /^(emails?|apps?|online|offline|startups?|marketing|deadline|laptop|videos?|taxi|pizza|sofa|internet|website|blog|robot|podcast|team|shop|menu|virus|clip|web|pinyin|sales?|show|wifi|fan|carbon|chatbot|demo|tour|burnout|michelin|scotland|singapore|york|google|facebook|youtube|tiktok|iphone|excel|slack|zoom|mentor|grab|spa|yoga|vr|led|euro|dollar|gram|kilogram|ok)$/i;
const FW_AFTER = /^\s*(là|nghĩa|dùng|ở|nhấn|đọc|đi|cũng|không|chỉ|có|khác|trong|đứng|\+|=|\(|:|,|\.|”|"|')/;
function rich(t) {
  t = String(t || ''); if (P.han) return esc(t);
  const word = w => /^[A-Za-z][A-Za-z'’-]*$/.test(w);
  const eng = w => word(w) && w.length > 2 && /[aeiouy]/i.test(w) && !VN_LOAN.test(w) && !/^[A-Z]{2,}$/.test(w) && !w.split('-').every(x => VN_SYL.test(x));
  const tk = t.split(/([A-Za-zÀ-ỹ]+(?:['’-][A-Za-zÀ-ỹ]+)*)/), hot = tk.map((w, i) => i % 2 ? eng(w) : false);
  for (let k = 0; k < 8; k++) for (let i = 1; i < tk.length; i += 2) if (!hot[i] && word(tk[i]) && !VN_ASCII.test(tk[i]) && (hot[i - 2] && tk[i - 1] === ' ' || hot[i + 2] && tk[i + 1] === ' ')) hot[i] = true;
  /* tên người, tên nơi đứng một mình thì để nguyên: chỉ in đậm từ viết hoa khi câu đang giảng về chính từ đó */
  for (let i = 1; i < tk.length; i += 2) if (hot[i] && /^[A-Z]/.test(tk[i])) { let e = i; while (hot[e + 2] && tk[e + 1] === ' ') e += 2; const alone = !(hot[i - 2] && tk[i - 1] === ' ') && tk.slice(i, e + 1).every((w, k) => k % 2 || /^[A-Z]/.test(w)); if (alone && !(e === i && /^(\s*|.*[.!?:(“"]\s*)$/s.test(tk[i - 1]) && FW_AFTER.test(tk.slice(e + 1, e + 3).join('')) && D.words && wkey(tk[i]) in D.words)) for (let k = i; k <= e; k += 2) hot[k] = false; }
  let h = '', open = false;
  tk.forEach((w, i) => { const on = i % 2 ? hot[i] : open && w === ' ' && hot[i + 1]; if (on && !open) h += '<b class="fw" lang="en">'; if (!on && open) h += '</b>'; open = on; h += esc(w); });
  return h + (open ? '</b>' : '');
}
const quizHTML = L => `<div class="quiz">${L.comprehension.map((q, i) => `<div class="q" data-q="${i}"><h4>${i + 1}. ${esc(q.q)}</h4><div class="opts">${(q.options || []).map((o, j) => `<button class="o" data-qa="${i}:${j}"><span class="k">${'ABCD'[j]}</span>${esc(o)}</button>`).join('')}</div><div class="why" hidden></div></div>`).join('')}</div>`;
function explainHTML() {
  const L = LV.L; const out = [];
  const ex = L.explainer_vi || '';
  if (ex) out.push(`<div class="ex-txt">${ex.split(/\n+/).map(x => `<p>${rich(x)}</p>`).join('')}</div>`);
  if ((L.grammar_points || []).length) out.push(`<p class="eyebrow" style="margin:20px 0 4px">Ngữ pháp trong bài</p>${L.grammar_points.map(g => `<div class="gp"><b>${esc(g.pattern)}</b><p class="muted small">${rich(g.vi)}</p>${g.example ? `<p class="eg">${esc(g.example)}</p>` : ''}</div>`).join('')}`);
  if ((L.pronunciation_focus || []).length) out.push(`<p class="eyebrow" style="margin:20px 0 8px">Phát âm trong bài</p><div class="row wrapx">${L.pronunciation_focus.map(f => { const u = unitById(f.unit_id); return u ? `<a class="chip" href="#/pron/${u.id}">${I('pron', 'ic-s')}${esc(LANG !== 'vi' ? u.title || u.title_vi : u.title_vi || u.title)}${(ws => ws.length ? ' · ' + esc(ws.slice(0, 3).join(', ')) : '')((f.words || []).filter(w => L.flat.some(s => s.en.toLowerCase().includes(String(w).toLowerCase()))))}</a>` : ''; }).join('')}</div>`);
  if (L.retell_prompt) out.push(`<p class="eyebrow" style="margin:22px 0 8px">Kể lại</p><div class="retell"><p class="en">${esc(L.retell_prompt)}</p><p class="small muted" style="margin-top:6px">Kể lại bằng lời của bạn trong 30 đến 60 giây.</p>
    ${platform.canRecord() ? `<div class="row" style="margin-top:10px"><button class="btn sec sm" data-l="retell">${I('mic')}Ghi âm kể lại</button><span id="retell-out"></span></div>` : ''}</div>`);
  if (platform.canExplain()) out.push(`<div style="margin-top:20px"><button class="btn sec" data-l="mentor">${I('sparkle')}Mentor AI</button></div>`);
  return out.join('');
}
function bindLesson(V) {
  V.onclick = e => {
    const t = e.target.closest('button,[data-ph],.s,.cine-stage'); if (!t) return;
    const d = t.dataset;
    if (d.ph !== undefined) { e.stopPropagation(); openPhrase(+d.ph, t); return; }
    if (d.sayPh !== undefined) { phraseAudio(+d.sayPh, 'w'); return; }
    if (d.save !== undefined) { toggleSave(+d.save); return; }
    if (d.saveall !== undefined) { LV.L.phrases.forEach((_, k) => addCard(LV.L, k, 'user')); save(); refreshPhrases(); toast(`Đã lưu ${LV.L.phrases.length} cụm vào Từ vựng.`); return; }
    if (d.mode) { setMode(d.mode); return; }
    if (d.part !== undefined) { const pt = LV.L.parts[+d.part]; if (LV.mode === 'listen') { LV.unlocked = true; LV.cur = pt.start; renderBody(); hl(pt.start, !LV.isFilm); if (PL.playing) listenPlay(pt.start); } else if (LV.mode === 'sentence') { stopAll(); LV.drill = null; LV.hf = null; LV.cur = pt.start; renderBody(); } else { LV.cur = pt.start; renderBody(); } if (LV.isFilm) cineSync(LV.cur); return; }
    if (d.l === 'cine-en') { LV.cineEn = !LV.cineEn; prefs().filmSubs = LV.cineEn; save(); cineRefresh(); announce(LV.cineEn ? 'Đã bật phụ đề' : 'Đã tắt phụ đề'); return; }
    if (d.l === 'cine-vi') { setVi(!LV.showVi); cineRefresh(); return; }
    if (d.tx !== undefined) { e.stopPropagation(); toggleTx(+d.tx); return; }
    if (t.classList.contains('s') && LV.mode === 'listen') { if (LV.lpFired) { LV.lpFired = false; return; } listenPlay(+d.gi); return; }
    if (d.l === 'cine-tap') { cineUI(); return; }
    if (d.l === 'pill-play') { heroPlay(); return; }
    if (d.l === 'hero-play') { heroPlay(); return; }
    if (d.l === 'read-first') { LV.unlocked = true; LV.blindNow = false; LV.showSubs = true; renderBody(); return; }
    if (d.l === 'swap') { $('#img-file').click(); return; }
    if (d.l === 'retell') { retellRec(t); return; }
    if (d.l === 'mentor') { openMentor(); return; }
    if (d.l === 'subs-on') { LV.blindNow = false; LV.showSubs = true; renderBody(); return; }
    if (d.qa) { const [qi, oi] = d.qa.split(':').map(Number); answerQuiz(qi, oi); return; }
  };
  V.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-ph][role=button]')) { e.preventDefault(); e.stopPropagation(); openPhrase(+e.target.dataset.ph, e.target); } };
  const f = $('#img-file'); if (f) f.onchange = async ev => {
    const file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
    toast('Đang tải ảnh lên…');
    try { const a = await platform.caps.assets.upload(file); IMG[LV.L.id] = a.url; if (platform.caps.db) await platform.caps.db.doc('images/' + LV.L.id).set({ id: a.id, url: a.url }); $('#hero img').src = a.url; $('#hero').classList.remove('broken'); toast('Đã đổi ảnh minh họa.'); }
    catch (err) { toast(err?.message || 'Chưa tải được ảnh.'); }
  };
}
const popts = () => ({ voice: LV.voice, rate: LV.rate, onSent: gi => { (LV.heard = LV.heard || new Set()).add(gi); hl(gi, true); }, onTick: karaoke });
/* đưa một khối lên ngay dưới các thanh đang dính ở trên */
function toTop(el, smooth) {
  if (!el) return; const tabs = el.closest('.lesson') && $('#ltabs'), bar = $('.lbar') || $('.ubar') || $('.top');
  const ex = $('#tab-extra'), over = (bar?.offsetHeight || 0) + (tabs ? tabs.offsetHeight : 0) + (tabs && ex ? ex.offsetHeight : 8);
  const y = Math.max(0, el.getBoundingClientRect().top + scrollY - over);
  if (scrollY > y + 2 || y - scrollY > innerHeight * .35) scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
}
/* sang mục Từng câu mà giữ danh sách câu vừa dựng */
function setMode2(m) { const d = LV.drill, h = LV.hf; setMode(m); LV.drill = d; LV.hf = h; renderBody(); toTop($('#lbody')); }
function setMode(m) {
  if (LV.hf && LV.hf.state === 'run') { LV.hf.abort = true; }
  if (LV.drill?.phase === 'rec') drillStop(LV.drill, true);
  stopAll(); LV.mode = m; LV.drill = null; LV.hf = null;
  if (m !== 'listen') LV.unlocked = true;
  $$('#ltabs [data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  renderBody();
  toTop($('#lbody'));
}
function heroPlay() {
  if (PL.playing) { stopAll(); return; }
  if (LV.mode !== 'listen') setMode('listen');
  const p = prog(LV.L.id);
  if (!LV.started) {
    LV.started = true;
    if (prefs().blindFirst && LV.L.strand !== 'song' && !p.listens && !LV.unlocked && !LV.isNews) LV.blindNow = true;
    LV.unlocked = true;
    $('#cine')?.classList.add('started');
    renderBody();
  }
  listenPlay(LV.cur >= LV.L.flat.length - 1 ? 0 : LV.cur);
}
function listenPlay(from) {
  const L = LV.L;
  if (!LV.started) { LV.started = true; LV.unlocked = true; $('#cine')?.classList.add('started'); renderBody(); }
  const p = prog(L.id); if (p.status === 'new') { p.status = 'started'; p.lastAt = dayKey(); logDay({ lesson: L.id }); save(); }
  playSeq(L, from, L.flat.length - 1, { ...popts(), onDone: listenDone });
}
/* bài kế tiếp: phim → phim, bài hát → bài hát, tin → tin, còn lại theo kế hoạch hôm nay rồi tới lộ trình */
function nextUp(L) {
  const wrap = e => e ? { title: e.title, vi: e.title_vi, href: e.kind === 'film' ? `#/film/${e.id}` : e.kind === 'news' ? `#/news/${e.id}` : `#/lesson/${e.id}`, meta: e } : null;
  const fresh = e => e.id !== L.id && lessonStatus(e.id) !== 'done';
  if (LV.isFilm) return wrap(filmsForYou(99).find(fresh));
  if (LV.isNews) return wrap(D.news.find(fresh));
  if (L.strand === 'song') { const ss = D.index.filter(e => e.strand === 'song'), i = ss.findIndex(e => e.id === L.id); return wrap(ss[(i + 1) % ss.length]); }
  const it = [...todayPlan(), ...roadmapFlat().filter(x => x.si >= currentStageIndex())].find(x => x.id !== L.id && !itemDone(x) && itemInfo(x));
  const info = it && itemInfo(it); return info ? { title: info.title, vi: info.meta?.title_vi, href: info.href, meta: info.meta, info } : null;
}
function nextHTML(L) {
  const n = nextUp(L); if (!n) return '';
  return `<a class="nextcard" href="${esc(n.href)}">${itemMedia(n.info || { meta: n.meta })}<span><small>${LV.isFilm ? 'Phim tiếp theo' : L.strand === 'song' ? 'Bài hát tiếp theo' : 'Bài tiếp theo'}</small><b data-c>${esc(n.title)}</b>${n.meta ? viName(n) : ''}</span>${I('right', 'chev-r')}</a>`;
}
function doneSheet() {
  const L = LV.L, box = openPop(null, `${sheetHead(LV.isFilm ? 'Đã xem xong' : 'Đã nghe xong')}
    <button class="btn lg block" data-c="sh">${I('mic')}Nói theo từng câu</button>${nextHTML(L)}`, { sheet: true, label: 'Đã nghe xong', noFocus: true });
  i18nApply(box);
  box.onclick = e => { if (e.target.closest('[data-c=sh]')) { closeLayer(); LV.cur = 0; setMode('sentence'); } };
}
function listenDone() {
  const n = LV.L.flat.length, all = (LV.heard?.size || 0) >= n * .8;
  const p = prog(LV.L.id); if (all || LV.blindNow) p.listens = (p.listens || 0) + 1; p.lastAt = dayKey();
  if (all && LV.isFilm && p.status !== 'done') { p.status = 'done'; p.doneAt = Date.now(); LV.L.phrases.forEach((_, k) => addCard(LV.L, k, 'auto')); logDay({ lesson: LV.L.id }); }
  save();
  if (!LV.blindNow) { if (all) { LV.heard.clear(); doneSheet(); } return; }
  if (LV.blindNow) {
    const box = openPop(null, `<h3>Bạn đã nghe xong</h3>
      <div class="dlg-stack"><button class="btn lg block" data-c="re">${I('replay')}Nghe lại có phụ đề</button><button class="btn sec lg block" data-c="read">${I('subs')}Đọc nội dung bài</button><button class="link" data-c="sh">Nói theo từng câu</button></div>`, { center: true, cls: 'dlg', onClose: () => { if (LV.blindNow) { LV.blindNow = false; renderBody(); } } });
    box.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; LV.blindNow = false; LV.showSubs = true; closeLayer(); if (b.dataset.c === 're') { renderBody(); listenPlay(0); } else if (b.dataset.c === 'sh') setMode('sentence'); else { renderBody(); toTop($('#lbody')); } };
  }
}
function syncPlayIcons() {
  const hp = $('#hero .play'); if (hp) { hp.innerHTML = I(PL.playing ? 'pause' : 'play'); hp.classList.toggle('pause', PL.playing); hp.setAttribute('aria-label', PL.playing ? 'Tạm dừng' : 'Nghe bài'); }
  const trEl = document.getElementById('tr'); if (trEl) trEl.classList.toggle('playing', PL.playing);
  $('.firstcard')?.classList.toggle('playing', PL.playing);
  $$('[data-l=pill-play]').forEach(b => { b.classList.toggle('on', PL.playing); const ic = $('.pi', b); if (ic) ic.innerHTML = I(PL.playing ? 'pause' : 'play'); const idle = b.dataset.idle || (LV.isFilm ? 'Xem phim' : 'Nghe bài'); const tx = $('.pt', b); if (tx) tx.textContent = trStr(PL.playing ? 'Tạm dừng' : idle); b.setAttribute('aria-label', trStr(PL.playing ? 'Tạm dừng' : idle)); });
  const cb = $('#cine'); if (cb) { if (PL.playing && !cb.classList.contains('playing')) setTimeout(cineUI, 0); cb.classList.toggle('playing', PL.playing); const bg = $('.cine-big', cb); if (bg) { bg.innerHTML = I(PL.playing ? 'pause' : 'play'); bg.setAttribute('aria-label', trStr(PL.playing ? 'Tạm dừng' : 'Xem phim')); } }
  const pp = $('[data-p=play]'); if (pp) { pp.innerHTML = I(PL.playing ? 'pause' : 'play'); pp.setAttribute('aria-label', PL.playing ? 'Tạm dừng' : 'Nghe'); }
}
function hl(gi, scroll) {
  LV.cur = gi;
  $$('#tr .s.on').forEach(x => { x.classList.remove('on'); $$('.w.lit', x).forEach(w => w.classList.remove('lit')); });
  const el = document.getElementById('s-' + gi);
  if (LV.isFilm) { cineSync(gi); const cs = $('#cine .cine-stage'); if (cs && cs.getBoundingClientRect().bottom > 60) scroll = false; }
  if (el) { el.classList.add('on'); if (scroll && LV.mode === 'listen') { const r = el.getBoundingClientRect(); if (r.top < 200 || r.bottom > innerHeight - 120) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  LV.kgi = -1;
  const dots = $$('#blind-dots i'); dots.forEach((d, i) => { d.className = i < gi ? 'past' : i === gi ? 'on' : ''; });
  const bc = $('#blind-count'); if (bc) bc.textContent = `Câu ${gi + 1}/${LV.L.flat.length}`;
  const pi = LV.L.flat[gi]?.pi; $$('#parts .p').forEach((b, i) => b.classList.toggle('cur', i === pi));
  updatePlayer(0);
}
function karaoke(gi, frac) {
  updatePlayer(frac);
  if (LV.kgi !== gi) {
    const el = document.getElementById('s-' + gi); if (!el) return;
    const ws = $$('.w', el); let c = 0; const cum = ws.map(w => (c += w.textContent.length + 1));
    LV.kw = { ws, cum, tot: c || 1 }; LV.kgi = gi;
  }
  const { ws, cum, tot } = LV.kw;
  const lim = frac * tot + 2;
  for (let i = 0; i < ws.length; i++) { const on = cum[i] - ws[i].textContent.length <= lim; if (ws[i].classList.contains('lit') !== on) ws[i].classList.toggle('lit', on); }
}
function listenPillHTML(dur) {
  return `<div class="lpill-row"><button class="lpill ${PL.playing ? 'on' : ''}" data-l="pill-play" aria-label="${PL.playing ? 'Tạm dừng' : 'Nghe bài'}"><span class="pi">${I(PL.playing ? 'pause' : 'play')}</span><span class="pt">${PL.playing ? 'Tạm dừng' : 'Nghe bài'}</span>${dur ? `<span class="pd">${fmtMin(dur)}</span>` : ''}</button></div>`;
}
/* ---------- body by mode ---------- */
function renderBody() {
  const b = $('#lbody'); if (!b) return;
  $('#player-slot').innerHTML = '';
  const ex = $('#tab-extra'); if (ex) ex.innerHTML = '';
  $('#hero')?.classList.toggle('mini', LV.mode !== 'listen'); { const ls = $('.lesson'); if (ls) ls.dataset.mode = LV.mode; }
  { const ls = $('.lesson'), f = $('#lfirst'), first = LV.mode === 'listen' && (LV.blindNow || !(LV.unlocked || LV.started)); if (ls) ls.classList.toggle('first', first); if (f) f.innerHTML = first ? firstHTML() : ''; const ph = $('.phr-inline'); if (ph && LV.lastMode !== LV.mode) ph.open = LV.mode === 'listen'; LV.lastMode = LV.mode; if (first) { b.innerHTML = ''; renderPlayer(); hl(LV.cur, false); return; } }
  if (LV.mode === 'listen') { b.innerHTML = `<div class="tr ${PL.playing ? 'playing' : ''}" id="tr">${trHTML()}</div>`; renderPlayer(); hl(LV.cur, false); }
  else if (LV.mode === 'sentence') renderSentenceMode(b);
  else renderWholeMode(b);
}
/* lần đầu mở bài: nghe trước, chưa hiện chữ */
function firstHTML() {
  const n = LV.L.flat.length, go = LV.blindNow;
  return `<div class="firstcard ${PL.playing ? 'playing' : ''}">${PIC('ear', 'xl')}<b class="t3">Nghe trước, đọc sau</b>
    ${go ? `<div class="dots" id="blind-dots">${LV.L.flat.map((_, i) => `<i class="${i < LV.cur ? 'past' : i === LV.cur ? 'on' : ''}"></i>`).join('')}</div><p class="small muted" id="blind-count">Câu ${LV.cur + 1}/${n}</p>` : ''}
    <button class="btn lg block lpill2" data-l="pill-play" data-idle="${go ? 'Nghe tiếp' : 'Nghe'}"><span class="pi">${I(PL.playing ? 'pause' : 'play')}</span><span class="pt">${PL.playing ? 'Tạm dừng' : go ? 'Nghe tiếp' : 'Nghe'}</span></button>
    <button class="link" data-l="read-first">Đọc nội dung bài</button></div>`;
}
function trHTML() {
  const L = LV.L; const n = L.flat.length;
  if (!LV.showSubs) {
    return `<div class="blind"><b>Phụ đề đang tắt</b>
      <div class="dots" id="blind-dots">${L.flat.map((_, i) => `<i class="${i < LV.cur ? 'past' : i === LV.cur ? 'on' : ''}"></i>`).join('')}</div><p class="small faint" id="blind-count">Câu ${LV.cur + 1}/${n}</p>
      <button class="btn ghost sm" data-l="subs-on" style="margin-top:8px">${I('subs')}Hiện phụ đề</button></div>`;
  }
  const blocks = L.multiSpk || L.strand === 'song'; /* dialogue keeps one line per turn; everything else reads as flowing paragraphs */
  let h = '';
  L.parts.forEach((p, pi) => {
    if (L.parts.length > 1) h += LV.isNews ? (p.title ? `<h3 class="subh">${esc(p.title)}</h3>` : '') : `<p class="part-h" data-c>${L.strand === 'song' ? partName(L, p, pi) : `${trStr(LV.isFilm ? 'Cảnh' : 'Phần')} ${pi + 1}${p.title ? ' · ' + esc(p.title) : ''}`}</p>`;
    if (blocks) {
      let last = null;
      p.sentences.forEach((_, li) => {
        const gi = p.start + li, s = L.flat[gi];
        const spk = s.speaker && s.speaker !== last && L.strand !== 'song' ? `<span class="spk c${(L.spkIdx[s.speaker] || 0) % 3}">${spkHTML(L.spkName(s.speaker))}</span>` : '';
        last = s.speaker;
        h += `<div class="sb">${spk}${sentHTML(L, gi)}</div>`;
      });
    } else {
      /* one part = one paragraph block; long parts break into readable paragraphs of ~5 sentences */
      let para = [], words = 0; h += '<div class="pblock">';
      const flush = () => { if (para.length) h += `<p class="para">${para.join(' ')}</p>`; para = []; words = 0; };
      p.sentences.forEach((s, li) => { const gi = p.start + li; para.push(sentHTML(L, gi)); words += nWords(s.en); if (para.length >= 5 || words > 80) flush(); });
      flush(); h += '</div>';
    }
  });
  return `<div class="tr-body ${blocks ? 'blocks' : ''} ${LV.showVi ? 'allvi' : ''}">${h}</div>`;
}
/* one sentence: inline text + subtle translate button; its Vietnamese opens beneath it */
function sentHTML(L, gi) {
  const s = L.flat[gi], open = LV.showVi || (LV.txOpen && LV.txOpen.has(gi));
  const lab = trStr('Dịch câu này');
  const tx = s.vi ? `<button class="tx ${open ? 'on' : ''}" data-tx="${gi}" aria-label="${lab}" aria-expanded="${open}" title="${lab}">${I('translate')}</button>` : '';
  return `<span class="s" id="s-${gi}" data-gi="${gi}">${sentInner(L, gi)}${s.hv_line ? `<small class="hv-l" lang="vi">${esc(s.hv_line)}</small>` : ''}</span>${tx}${open && s.vi ? `<span class="vi-l" id="vi-${gi}" lang="vi">${esc(s.vi)}</span>` : ''}`;
}
function redrawTr() { const tr = $('#tr'); if (!tr) return; const y = scrollY; tr.innerHTML = trHTML(); hl(LV.cur, false); scrollTo(0, y); }
function toggleTx(gi) {
  if (!LV.txOpen) LV.txOpen = new Set();
  if (LV.showVi) { LV.showVi = false; prefs()[LV.isFilm ? 'filmVi' : 'showVi'] = false; save(); LV.L.flat.forEach(x => { if (x.gi !== gi) LV.txOpen.add(x.gi); }); LV.txOpen.delete(gi); }
  else if (LV.txOpen.has(gi)) LV.txOpen.delete(gi); else LV.txOpen.add(gi);
  redrawTr();
  const b = document.querySelector(`[data-tx="${gi}"]`); if (b) b.focus({ preventScroll: true });
}
/* long-press a sentence to reveal its translation */
function bindLongPress(V) {
  let tm = 0, sx = 0, sy = 0;
  const clear = () => { clearTimeout(tm); tm = 0; };
  V.addEventListener('pointerdown', e => { const el = e.target.closest('#tr .s'); if (!el || e.target.closest('.ph-u') || (e.pointerType === 'mouse' && e.button !== 0)) return; sx = e.clientX; sy = e.clientY; clear(); LV.lpFired = false; tm = setTimeout(() => { tm = 0; LV.lpFired = true; if (navigator.vibrate) try { navigator.vibrate(12); } catch { } toggleTx(+el.dataset.gi); }, 520); });
  V.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clear(); });
  ['pointerup', 'pointercancel', 'scroll'].forEach(ev => V.addEventListener(ev, clear, { passive: true }));
  V.addEventListener('contextmenu', e => { if (e.target.closest('#tr .s')) e.preventDefault(); });
}
/* ---------- player ---------- */
function renderPlayer() {
  $('#player-slot').innerHTML = `<div class="player" role="region" aria-label="Thanh nghe"><div class="player-in">
    <button class="pb" data-p="prev" aria-label="Câu trước">${I('prev')}</button>
    <button class="pb main" data-p="play" aria-label="Phát">${I(PL.playing ? 'pause' : 'play')}</button>
    <button class="pb" data-p="next" aria-label="Câu tiếp">${I('next')}</button>
    <div class="pmid"><small id="p-txt"></small><div class="ptrack" id="p-track" role="slider" aria-label="Vị trí trong bài" tabindex="0"><i id="p-bar"></i></div></div>
    <span class="pspace"></span>
    <div class="pills">
      <button class="pill" data-p="speed" aria-label="Tốc độ" aria-haspopup="true"><span id="p-rate">${LV.rate}x</span></button>
      ${LV.voices.length > 1 ? `<button class="pill" data-p="voice" aria-label="Giọng đọc" aria-haspopup="true">${I('voice')}</button>` : ''}
      <button class="pill" data-p="aa" aria-label="Phụ đề" aria-haspopup="true">${I('subs')}</button>
    </div>
    <button class="pb kbd" data-p="kbd" aria-label="Phím tắt">${I('kbd')}</button>
  </div></div>`;
  const P = $('#player-slot');
  P.onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const a = b.dataset.p, n = LV.L.flat.length;
    if (a === 'play') { if (PL.playing) stopAll(); else listenPlay(LV.cur >= n - 1 && !LV.played ? 0 : LV.cur); LV.played = true; }
    if (a === 'prev' || a === 'next') stepSentence(a === 'next' ? 1 : -1);
    if (a === 'speed') speedPop(b);
    if (a === 'voice') voicePop(b);
    if (a === 'aa') aaPop(b);
    if (a === 'kbd') kbdPop(b);
  };
  const tr = $('#p-track');
  tr.onclick = e => { const r = tr.getBoundingClientRect(); const gi = clamp(Math.floor((e.clientX - r.left) / r.width * LV.L.flat.length), 0, LV.L.flat.length - 1); if (PL.playing) listenPlay(gi); else hl(gi, true); };
  updatePlayer(0);
}
function updatePlayer(frac) {
  const L = LV.L; if (!L) return; const n = L.flat.length, s = L.flat[LV.cur];
  const t = $('#p-txt'); if (t) t.textContent = `Câu ${LV.cur + 1}/${n}${L.parts.length > 1 ? ` · Phần ${s.pi + 1}` : ''} · ${voiceName(LV.voice)}`;
  const b = $('#p-bar'); if (b) b.style.width = ((LV.cur + (frac || 0)) / n * 100) + '%';
}
function stepSentence(dir) {
  const n = LV.L.flat.length, gi = clamp(LV.cur + dir, 0, n - 1);
  if (PL.playing) listenPlay(gi); else hl(gi, true);
}
function setRate(r) { LV.rate = r; prefs().speed = r; save(); AUD.playbackRate = r; const el = $('#p-rate'); if (el) el.textContent = r + 'x'; $$('.spdseg [data-sr]').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.sr === r))); announce(`Tốc độ ${r}x`); }
function speedPop(anchor) {
  const box = openPop(anchor, `<p class="ph">Tốc độ</p>${SPEEDS.map((r, i) => `<button class="opt" role="menuitemradio" aria-checked="${LV.rate === r}" data-r="${r}">${r}x <small style="margin-left:auto;display:inline">${i + 1}</small></button>`).join('')}`);
  box.onclick = e => { const o = e.target.closest('[data-r]'); if (!o) return; setRate(+o.dataset.r); closeLayer(); };
}
function voicePop(anchor) {
  const box = openPop(anchor, `<p class="ph">Giọng đọc</p>${LV.voices.map(v => `<div class="row" style="gap:2px"><button class="opt" role="menuitemradio" aria-checked="${LV.voice === v}" data-v="${v}"><span>${esc(voiceName(v))}<small>${esc((VOICE_META[v] || {}).desc || '')}</small></span></button><button class="ib sm" data-try="${v}" aria-label="Nghe thử ${esc(voiceName(v))}">${I('play')}</button></div>`).join('') || '<p class="small muted" style="padding:10px">Chưa có giọng đọc cho bài này.</p>'}`);
  box.onclick = async e => {
    const tr = e.target.closest('[data-try]');
    if (tr) { const v = tr.dataset.try; const gi = LV.cur; const tk = trackFor(LV.L, v, gi); if (tk) { playClip(tk.file, tk.span[0], Math.min(tk.span[1], tk.span[0] + 2.2), LV.rate); } else sayText(LV.L.flat[gi].en.split(' ').slice(0, 6).join(' '), LV.rate); return; }
    const o = e.target.closest('[data-v]'); if (!o) return;
    const was = PL.playing && LV.mode === 'listen'; stopAll(); LV.voice = o.dataset.v; warmLesson(LV.L, LV.voice); if (!['cast', 'claude', 'song'].includes(LV.voice)) { prefs().voice = LV.voice; save(); }
    closeLayer(); const vn = $('.pill .vn'); if (vn) vn.textContent = voiceLabel(LV.voice); updatePlayer(0);
    if (was) listenPlay(LV.cur);
  };
}
function setSubs(on) { LV.showSubs = on; if (on) LV.blindNow = false; if (!on) LV.showVi = false; prefs().showSubs = on; save(); if (LV.mode === 'listen') { const tr = $('#tr'); if (tr) { tr.innerHTML = trHTML(); hl(LV.cur, false); } } else renderBody(); announce(on ? 'Đã bật phụ đề' : 'Đã tắt phụ đề'); }
function setVi(on) { if (on && (!LV.showSubs || LV.blindNow)) { LV.showSubs = true; LV.blindNow = false; } LV.showVi = on; prefs()[LV.isFilm ? 'filmVi' : 'showVi'] = on; prefs().showSubs = LV.showSubs; save(); if (!on && LV.txOpen) LV.txOpen.clear(); if (LV.isNews) { const nh = $('.nhead'); if (nh) { nh.outerHTML = newsHeadHTML(LV.L, LV.meta); i18nApply($('.nhead')); } } if (LV.mode === 'listen') redrawTr(); else if (LV.drill) drawDrill(); announce(on ? 'Đã bật bản dịch' : 'Đã tắt bản dịch'); }
function aaPop(anchor) {
  const subs = LV.showSubs && !LV.blindNow;
  const box = openPop(anchor, `<p class="ph">Phụ đề</p>
    <div class="sw"><span>Cỡ chữ</span>${fsSeg()}</div>
    <label class="sw"><span>Hiện phụ đề</span><span class="switch"><input type="checkbox" id="aa-subs" ${subs ? 'checked' : ''}></span></label>
    <label class="sw"><span>Hiện bản dịch</span><span class="switch"><input type="checkbox" id="aa-vi" ${LV.showVi && subs ? 'checked' : ''} ${subs ? '' : 'disabled'}></span></label>${P.han ? `<label class="sw"><span>Hiện pinyin</span><span class="switch"><input type="checkbox" id="aa-py" ${prefs().showPy !== false ? 'checked' : ''}></span></label>` : ''}`);
  $('#aa-subs', box).onchange = e => { setSubs(e.target.checked); const vi = $('#aa-vi', box); vi.disabled = !e.target.checked; if (!e.target.checked) vi.checked = false; };
  $('#aa-vi', box).onchange = e => setVi(e.target.checked);
  const py = $('#aa-py', box); if (py) py.onchange = e => { prefs().showPy = e.target.checked; save(); applyPy(); };
}
function kbdPop(anchor) {
  openPop(anchor, `<p class="ph">Phím tắt</p><div class="kbd-list">
    <kbd>Space</kbd><span>Nghe / tạm dừng</span><kbd>R</kbd><span>Bắt đầu / dừng ghi âm</span><kbd>← →</kbd><span>Câu trước / câu tiếp</span><kbd>Enter</kbd><span>Câu tiếp, chấm điểm</span>
    <kbd>S</kbd><span>Bật/tắt phụ đề</span><kbd>V</kbd><span>Bật/tắt bản dịch</span><kbd>1–5</kbd><span>Tốc độ 0.5x đến 1.5x</span><kbd>Esc</kbd><span>Đóng cửa sổ</span></div>`);
}
/* ---------- phrase sheet ---------- */
function phraseAudio(k, which) {
  const L = LV.L || {}; const p = (L.phrases || [])[k]; if (!p) return;
  const phx = D.timing[L.id]?.phx;
  const idx = k * 2 + (which === 'ex' ? 1 : 0);
  if (phx && phx.file && phx.spans && phx.spans[idx]) return playClip(phx.file, phx.spans[idx][0], phx.spans[idx][1], 1);
  return which === 'ex' ? sayText(p.example || (p.examples || [])[0], 1) : sayText(p.w, 1);
}
function toggleSave(k) {
  const L = LV.L, id = `${L.id}:${k}`;
  if (ST.notebook[id]) { delete ST.notebook[id]; toast('Đã bỏ khỏi Từ vựng.'); } else { addCard(L, k, 'user'); toast('Đã lưu vào Từ vựng.'); }
  save(); refreshPhrases();
}
function openPhrase(k, anchor) {
  const L = LV.L, p = L.phrases[k]; if (!p) return;
  stopAll();
  const exs = p.example ? [{ en: p.example, py: P.han ? p.example_py : '', vi: p.example_vi }] : (p.examples || []).map(x => typeof x === 'string' ? { en: x } : x).slice(0, 2);
  const html = () => `<div class="phx-head"><div style="flex:1"><h3>${hzPlain(p.w)}</h3>${p.ipa ? `<p class="ipa">${esc(p.ipa)}</p>` : ''}</div>
      <button class="ib" data-x="w" aria-label="Nghe cụm từ">${I('spk')}</button><button class="ib" data-dismiss aria-label="Đóng">${I('close')}</button></div>
    ${p.vi ? `<div class="phx-sec"><b>Nghĩa</b>${esc(p.vi)}</div>` : ''}
    ${p.note ? `<div class="phx-sec"><b>Ghi chú</b>${rich(p.note)}</div>` : ''}
    ${exs.length ? `<div class="phx-sec"><b>Ví dụ</b>${exs.map(x => `<div class="phx-ex"><p>${x.py ? hanHTML(x.en, x.py) : esc(x.en)}</p><button class="ib" data-x="ex" aria-label="Nghe ví dụ">${I('spk')}</button>${x.vi ? `<small>${esc(x.vi)}</small>` : ''}</div>`).join('')}</div>` : ''}
    ${p._gi != null && L.flat[p._gi] ? `<div class="phx-sec"><b>Trong bài</b><div class="phx-ex"><p>${sentText(L.flat[p._gi])}</p><button class="ib" data-x="ctx" aria-label="Nghe câu trong bài">${I('spk')}</button>${L.flat[p._gi].vi ? `<small>${esc(L.flat[p._gi].vi)}</small>` : ''}</div></div>` : ''}
    <div class="phx-acts half"><button class="btn sec" data-x="save">${I(isSaved(L.id, k) ? 'saved' : 'bookmark')}${isSaved(L.id, k) ? 'Đã lưu' : 'Lưu'}</button><button class="btn" data-x="speak">${I('mic')}Luyện nói</button></div>
    <div id="phx-res"></div>`;
  $$('.ph-u.open').forEach(x => x.classList.remove('open'));
  if (anchor && anchor.classList.contains('ph-u')) anchor.classList.add('open');
  const desk = isDesk();
  const box = openPop(desk ? anchor : null, html(), { sheet: !desk, sheetLike: desk, label: 'Cụm từ ' + p.w, onClose: () => $$('.ph-u.open').forEach(x => x.classList.remove('open')) });
  if (desk && anchor) {
    const r = anchor.getBoundingClientRect(); const bw = box.offsetWidth, bh = box.offsetHeight;
    box.style.left = clamp(r.left, 12, innerWidth - bw - 12) + 'px';
    let top = r.bottom + 10; if (top + bh > innerHeight - 80) top = Math.max(70, r.top - bh - 10);
    box.style.top = top + 'px';
  }
  box.onclick = e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const x = b.dataset.x;
    if (x === 'w') phraseAudio(k, 'w');
    if (x === 'ex') phraseAudio(k, 'ex');
    if (x === 'ctx') playSeq(L, p._gi, p._gi, { voice: LV.voice, rate: LV.rate });
    if (x === 'save') { if (!isSaved(L.id, k)) { addCard(L, k, 'user'); save(); b.innerHTML = I('saved') + 'Đã lưu'; refreshPhrases(); } else { toggleSave(k); b.innerHTML = I('bookmark') + 'Lưu'; } }
    if (x === 'speak') quickSpeak(p.w, $('#phx-res', box));
  };
}
/* one-shot speak & score */
function resMini(r) {
  const m = scoreCls(r.pct);
  return `<div class="res mini ${m}"><div class="sc">${MOOD(m, true)}<span><b>${SC_NAME[m]}</b><small>${tallyText(tally(r))}</small></span></div>
    <p class="words">${r.words.map((w, k) => r.okWord[k] ? `<span class="w-ok">${esc(w)}</span>` : `<span class="w-bad ${r.tone?.[k] ? 'w-tone' : ''}" data-word="${esc(w)}" role="button" tabindex="0">${esc(w)}</span>`).join(wordJoin)}</p></div>`;
}
function quickSpeak(target, el, onScore) {
  if (!el) return;
  const done = r => { el.innerHTML = resMini(r); onScore && onScore(r); };
  if (!platform.canListen()) {
    el.innerHTML = `<div class="typed"><textarea class="input" placeholder="Nói bằng micro bàn phím hoặc gõ lại" aria-label="Câu bạn vừa nói"></textarea><div class="row"><button class="btn sm">Chấm điểm</button></div></div>`;
    const ta = $('textarea', el); ta.focus();
    const go = () => { const v = ta.value.trim(); if (!v) { toast('Bạn chưa nói hay gõ gì.'); return; } done(scoreSpeech(target, v)); };
    $('button', el).onclick = go; ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } };
    return;
  }
  el.innerHTML = `<p class="live">Đang nghe… Nói: “${esc(target)}”</p>`;
  let fin = false;
  const T = hearTurn({ target, onText: t => { const l = $('.live', el); if (l) l.textContent = t; }, onEnd: () => finish() });
  const finish = async () => {
    if (fin) return; fin = true; const l = $('.live', el); if (l) l.textContent = 'Đang chấm…';
    await T.stop();
    if (!T.text) { el.innerHTML = `<p class="small muted" style="margin-top:10px">${hearMsg(T.err)}</p>`; return; }
    done(scoreSpeech(target, T.text));
  };
  el.onclick = e => { if (e.target.closest('.live')) finish(); };
  stopAll();
  T.start().catch(e => { fin = true; el.innerHTML = `<p class="small muted">${hearMsg('mic')}</p>`; });
}
document.addEventListener('click', e => { const w = e.target.closest('.w-bad[data-word]'); if (w) { sayWord(w.dataset.word.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ''), 1); } });
/* ---------- quiz / retell / AI ---------- */
function answerQuiz(qi, oi) {
  const L = LV.L, q = L.comprehension[qi]; const box = $(`.q[data-q="${qi}"]`); if (!box) return;
  $$('.o', box).forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('right'); else if (j === oi) b.classList.add('wrong'); });
  const why = $('.why', box); why.hidden = false; why.innerHTML = `${oi === q.answer ? '<b style="color:var(--ok)">Đúng.</b> ' : '<b style="color:var(--bad)">Chưa đúng.</b> '}${rich(q.explain_vi)}`;
  const p = prog(L.id); p.quiz = p.quiz || {}; p.quiz[qi] = oi === q.answer; save();
}
let retellRec_ = null;
async function retellRec(btn) {
  const out = $('#retell-out');
  if (retellRec_) { const blob = await retellRec_.stop(); retellRec_ = null; btn.innerHTML = I('mic') + 'Ghi âm kể lại'; if (blob) { const u = URL.createObjectURL(blob); out.innerHTML = `<button class="btn sec sm">${I('play')}Giọng bạn</button>`; $('button', out).onclick = ev => { ev.stopPropagation(); stopAll(); playMine(u); }; } return; }
  stopAll(); retellRec_ = await platform.record();
  if (!retellRec_) { toast('Chưa mở được micro.'); return; }
  btn.innerHTML = I('stop') + 'Dừng ghi âm'; out.innerHTML = '<span class="small muted">Đang ghi…</span>';
}
async function runAI() {
  const L = LV.L, box = $('#ai-box'); const key = 'vg2.ai.' + L.id;
  const show = a => { box.innerHTML = `<div class="ai-box">${a.context_vi ? `<div><b>Bối cảnh</b><p>${esc(a.context_vi)}</p></div>` : ''}${(a.key_points || []).map(k => `<p>• ${esc(k)}</p>`).join('')}${(a.hard_sentences || []).map(h => `<div><b>${esc(h.en)}</b><p class="muted">${esc(h.vi_explain)}</p></div>`).join('')}${a.tip_vi ? `<p class="small">${esc(a.tip_vi)}</p>` : ''}</div>`; };
  const cached = LS.get(key); if (cached) { show(cached); return; }
  box.innerHTML = '<div class="thinking"><span class="dots3"><i></i><i></i><i></i></span>Đang đọc bài…</div>';
  try {
    const a = await platform.explain(`Bạn là người đọc báo hộ và giảng lại cho một người Việt đi làm, tiếng Anh ${L.cefr}. Bài "${L.title}":\n${L.flat.map(s => s.en).join(' ')}\nGiải thích bằng tiếng Việt, ngắn gọn, giọng người lớn. Chỉ trả về JSON: {"context_vi":"bối cảnh 2-3 câu","key_points":["3 ý chính"],"hard_sentences":[{"en":"1-2 câu khó nhất trong bài","vi_explain":"giải thích cấu trúc và nghĩa"}],"tip_vi":"1 mẹo khi nói theo bài này"}`);
    if (!a || typeof a !== 'object') throw new Error('bad'); LS.set(key, a); show(a);
  } catch (e) { box.innerHTML = `<p class="small" style="color:var(--bad)">${e?.code === 'not_granted' ? 'Trang chưa được phép dùng Mentor AI.' : 'Chưa trả lời được. Thử lại sau một lát.'}</p><button class="btn sec sm" data-l="ai" style="margin-top:8px">Thử lại</button>`; }
}

/* ================= shadowing: per-sentence drill ================= */
function newDrill(L, list, opts = {}) { return { L, list, pos: 0, phase: 'idle', said: '', msg: '', res: null, best: {}, blob: '', lis: null, rec: null, done: false, ...opts }; }
function drillVoice(SH) { return SH.voice || LV.voice; }
function renderSentenceMode(b) {
  const ex = $('#tab-extra');
  if (ex) ex.innerHTML = `<label class="switch" title="Tự chuyển câu"><input type="checkbox" id="auto-sw" ${LV.auto ? 'checked' : ''}><span>Tự động</span></label><span class="spacer"></span>${speedSegHTML()}${LV.voices.length > 1 ? `<button class="ib gearbtn" data-vc aria-label="Giọng đọc" aria-haspopup="true">${I('voice')}</button>` : ''}${LV.auto ? `<button class="ib gearbtn" data-hf="settings" aria-label="Cài đặt tự chuyển câu">${I('gear')}</button>` : ''}`;
  const sg = ex && $('.spdseg', ex); if (sg) sg.onclick = e => { const o = e.target.closest('[data-sr]'); if (o) setRate(+o.dataset.sr); };
  const sw = $('#auto-sw'); if (sw) sw.onchange = () => { LV.auto = sw.checked; if (LV.hf) LV.hf.abort = true; LV.hf = null; LV.drill = null; stopAll(); renderBody(); };
  const vc = ex && $('[data-vc]', ex); if (vc) vc.onclick = () => voicePop(vc);
  const gs = ex && $('[data-hf=settings]', ex); if (gs) gs.onclick = () => hfSettingsPop(gs);
  const L = LV.L;
  if (LV.auto) {
    if (!LV.hf) LV.hf = newHF(L, L.flat.map(s => s.gi).filter(gi => gi >= LV.cur), 'step');
    b.innerHTML = '<div class="shw" id="shw"></div>'; drawHF(); return;
  }
  if (!LV.drill) { LV.drill = newDrill(L, L.flat.map(s => s.gi)); LV.drill.pos = clamp(LV.cur, 0, L.flat.length - 1); }
  b.innerHTML = '<div class="shw" id="shw"></div>'; drawDrill();
}
function speedSegHTML() {
  return `<div class="spdseg" role="radiogroup" aria-label="Tốc độ">${SPEEDS.map(r => `<button role="radio" data-sr="${r}" aria-checked="${LV.rate === r}">${String(r).replace(/^0\./, '.')}${r === 1 ? 'x' : ''}</button>`).join('')}</div>`;
}
function drawDrill(SH = LV.drill, host = $('#shw')) {
  if (!SH || !host || (!SH.host && SH !== LV.drill)) return;
  const slot = SH.host ? null : $('#player-slot');
  if (SH.done) { if (slot) slot.innerHTML = ''; host._k = ''; host.innerHTML = resultsHTML(SH.results); bindResults(host, SH.results); return; }
  const L = SH.L, gi = SH.list[SH.pos], s = L.flat[gi], r = SH.res, n = SH.list.length, rec = SH.phase === 'rec', busy = SH.phase === 'busy';
  if (LV.isFilm && SH === LV.drill) cineSync(gi);
  const canL = platform.canListen(), canR = canL || platform.canRecord() || ASR.can();
  const vi = !!((SH.showVi != null ? SH.showVi : LV.showVi) || SH.tx?.has(gi)) && !!s.vi;
  SH.uid = SH.uid || Math.random();
  const key = [SH.uid, SH.pos, vi, canL].join(':');
  /* dựng thẻ một lần cho mỗi câu; sau đó chỉ đổi màu chữ, kết quả và nút, để màn hình không nhảy */
  if (host._k !== key || !$('.shcard', host)) {
    const spk = L.multiSpk && s.speaker && L.strand !== 'song' ? `<span class="spk c${(L.spkIdx[s.speaker] || 0) % 3}">${spkHTML(L.spkName(s.speaker))}</span> ` : '';
    const plain = P.han ? sentText(s) : s.en.replace(/\s+/g, ' ').trim().split(' ').map(w => `<span class="w">${esc(w)}</span>`).join(' ');
    host.innerHTML = `<div class="sh-top"><span class="count">Câu ${SH.pos + 1}/${n}</span><div class="sh-dots ${n > 24 ? 'many' : ''}">${SH.list.map((g, i) => `<i data-d="go" data-i="${i}" title="Câu ${i + 1}"></i>`).join('')}</div></div>
    <div class="card shcard">
      <div class="num"><span>${spk}${s.srcTitle ? esc(s.srcTitle) : L.parts.length > 1 ? (L.strand === 'song' ? partName(L, {}, s.pi) : `${L.isFilm ? 'Cảnh' : 'Phần'} ${s.pi + 1}`) : ''}</span>${s.vi && !L.virtual ? `<button class="ib" data-d="tx" aria-pressed="${vi}" aria-label="Dịch câu này" title="Dịch câu này">${I('translate')}</button>` : ''}</div>
      <p class="big">${L.virtual ? plain : sentInner(L, gi)}</p>
      ${vi ? `<p class="vi">${esc(s.vi)}</p>` : ''}
      ${SH.host ? '<div class="dockhere"></div>' : ''}
      <div class="res-slot" aria-live="polite"></div>
      ${canL ? '' : `<div class="typed"><textarea class="input" id="said-in" placeholder="Nói bằng micro bàn phím hoặc gõ lại" aria-label="Câu bạn vừa đọc">${esc(SH.said)}</textarea><div class="row"><button class="btn sec" data-d="typed">Chấm điểm</button></div></div>`}
    </div>${asrCard()}`;
    host._k = key; host._r = null;
    const ta = $('#said-in', host); if (ta) ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); drillAct(SH, 'typed'); } };
  }
  $$('.sh-dots i', host).forEach((x, i) => { const v = SH.best[SH.list[i]]; x.className = (v == null ? '' : scoreCls(v)) + (i === SH.pos ? ' cur' : ''); });
  markSent($('.big', host), r);
  /* kết quả: đang đọc lại thì giữ chỗ sai lần trước để nhìn mà sửa */
  const rs = $('.res-slot', host), rk = [r ? r.id : 0, rec || busy, SH.msg || '', !!SH.blob].join('|');
  if (host._r !== rk) {
    rs.innerHTML = (SH.msg ? `<p class="hmsg">${esc(SH.msg)}</p>` : '') + (r ? resHTML(SH, gi, r, { old: rec || busy, go: SH.fresh }) : '');
    host._r = rk; SH.fresh = false;
  }
  const dock = SH.host ? $('.dockhere', host) : slot;
  if (dock) {
    if (!$('.rdock', dock)) dock.innerHTML = `<div class="rdock ${SH.host ? 'in' : ''}" role="region" aria-label="Nghe và đọc"><p class="live"></p><div class="rd-in">
      <button class="btn sec" data-d="model">${I('spk')}Nghe mẫu</button>${canR ? `<button class="recbtn" data-d="rec"></button>` : '<span></span>'}<button class="btn" data-d="next"><span></span>${I('right')}</button></div></div>`;
    const rb = $('.recbtn', dock); if (rb && rb.dataset.ph !== SH.phase) { rb.dataset.ph = SH.phase; rb.classList.toggle('on', rec); rb.classList.toggle('busy', busy); rb.classList.remove('hear'); rb.disabled = busy; rb.style.removeProperty('--lv'); rb.innerHTML = busy ? '<i class="spin"></i>' : I(rec ? 'stop' : 'mic'); }
    if (rb) rb.setAttribute('aria-label', trStr(rec ? 'Dừng và chấm' : r ? 'Nói lại' : 'Ghi âm'));
    const nx = $('[data-d=next]', dock); nx.classList.toggle('sec', !r || rec || busy); $('span', nx).textContent = trStr(SH.pos === n - 1 ? 'Kết quả' : 'Câu tiếp');
    $('.live', dock).textContent = trStr(busy ? 'Đang chấm…' : rec ? 'Đang nghe…' : r ? 'Bấm micro để nói lại' : canL ? 'Bấm micro rồi nói câu trên' : '');
    /* câu dài đẩy kết quả xuống dưới màn hình: báo kết quả ngay trên nút micro */
    if (r && !rec && !busy && slot && rs.getBoundingClientRect().top > innerHeight - 190) $('.live', dock).innerHTML = `<b class="s-${scoreCls(r.pct)}">${trStr(scoreName(r.pct))}</b> · ${esc(trStr(tallyText(tally(r))))}`;
  }
  const act = e => {
    const b = e.target.closest('[data-d],[data-word],[data-wslow]'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.wslow || b.dataset.word) { hearWord(SH, b.dataset.wslow || b.dataset.word, b.dataset.k == null ? null : +b.dataset.k, b.dataset.wslow ? .7 : 1); return; }
    drillAct(SH, b.dataset.d, b);
  };
  host.onclick = act; if (slot) $('.rdock', slot).onclick = act;
}
function drillRedraw(SH) { if (SH.host) drawDrill(SH, SH.host); else drawDrill(SH); }
async function drillAct(SH, a, el) {
  const L = SH.L, gi = SH.list[SH.pos];
  if (a === 'model') { if (SH.phase === 'rec') await drillStop(SH, true), drillRedraw(SH); playSeq(L, gi, gi, { voice: drillVoice(SH), rate: LV.rate || 1 }); }
  else if (a === 'go') { await drillStop(SH, true); drillGo(SH, +el.dataset.i); drillRedraw(SH); }
  else if (a === 'rec') { if (SH.phase === 'rec') drillStop(SH); else if (SH.phase !== 'busy') drillStart(SH); }
  else if (a === 'typed') { const v = ($('#said-in')?.value || '').trim(); SH.said = v; drillScore(SH, v); }
  else if (a === 'tx') { if (LV.showVi) { SH.tx = null; setVi(false); return; } SH.tx = SH.tx || new Set(); if (SH.tx.has(gi)) SH.tx.delete(gi); else SH.tx.add(gi); drillRedraw(SH); }
  else if (a === 'mine') { stopAll(); playMine(SH.blob); }
  else if (a === 'next') drillNext(SH);
}
/* sang câu khác: hiện lại kết quả lần đọc gần nhất của câu đó, nếu có */
function drillGo(SH, i) { SH.pos = i; const o = SH.last?.[SH.list[i]]; SH.res = o || null; SH.said = o?.said || ''; SH.blob = o?.blob || ''; SH.msg = ''; SH.fresh = false; }
async function drillStart(SH) {
  stopAll(); if (SH.phase === 'busy') return;
  if (!platform.canListen()) { if (ASR.can()) { SH.msg = 'Đang tải bộ nghe giọng. Tải xong là nói được.'; drillRedraw(SH); await ASR.load(); SH.msg = ''; drillRedraw(SH); } return; }
  SH.phase = 'rec'; SH.said = ''; SH.msg = ''; drillRedraw(SH);
  const T = SH.turn = hearTurn({ target: SH.L.flat[SH.list[SH.pos]].en, onText: () => { }, onLevel: v => { const b = $('.recbtn.on', SH.host || document); if (b) { b.classList.add('hear'); b.style.setProperty('--lv', Math.min(1, v * 8).toFixed(2)); } }, onEnd: () => { if (SH.turn === T && SH.phase === 'rec') drillStop(SH); } });
  try { await T.start(); } catch (e) { if (SH.turn !== T) return; SH.phase = 'idle'; SH.turn = null; SH.msg = e?.code === 'not_granted' ? 'Micro đang tắt cho trang này. Dùng micro bàn phím để nói.' : hearMsg('mic'); drillRedraw(SH); }
}
async function drillStop(SH, silent) {
  if (SH.phase !== 'rec') return; const T = SH.turn, gi = SH.list[SH.pos]; SH.turn = null; SH.phase = 'busy';
  if (!silent) drillRedraw(SH);
  try { await T.stop(); } finally { SH.phase = 'idle'; }
  if (T.blob && (T.text || !SH.res)) { SH.blob = URL.createObjectURL(T.blob); IDB.putRec({ id: `${SH.L.id}:${gi}:${Date.now()}`, lessonId: SH.L.id, blob: T.blob, createdAt: Date.now() }); }
  if (silent) return;
  if (!T.text) { SH.msg = hearMsg(T.err); drillRedraw(SH); return; }
  SH.said = T.text; drillScore(SH, T.text);
}
function drillScore(SH, said) {
  const L = SH.L, gi = SH.list[SH.pos];
  if (!said) { SH.msg = 'Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.'; drillRedraw(SH); return; }
  const r = scoreSpeech(L.flat[gi].en, said), old = SH.last?.[gi];
  r.id = SH.n = (SH.n || 0) + 1; r.blob = SH.blob; if (old) r.fixed = r.okWord.map((ok, k) => ok && !old.okWord[k]);
  SH.res = r; (SH.last = SH.last || {})[gi] = r; SH.msg = ''; SH.fresh = true;
  SH.best[gi] = Math.max(SH.best[gi] ?? 0, r.pct); SH.bestRes = SH.bestRes || {}; if (!SH.bestRes[gi] || r.pct >= SH.bestRes[gi].pct) SH.bestRes[gi] = { ...r, blob: SH.blob };
  saveSentence(L, gi, r);
  drillRedraw(SH);
  if (SH.onScore) SH.onScore(gi, r);
}
async function drillNext(SH) {
  await drillStop(SH, true);
  if (SH.pos < SH.list.length - 1) {
    drillGo(SH, SH.pos + 1); drillRedraw(SH); toTop(SH.host || $('#shw'));
    const gi = SH.list[SH.pos]; if (!SH.L.virtual) LV.cur = gi;
    setTimeout(async () => { if (trackFor(SH.L, drillVoice(SH), gi) || await deviceVoice()) playSeq(SH.L, gi, gi, { voice: drillVoice(SH), rate: LV.rate || 1 }); }, 250);
    return;
  }
  SH.results = { L: SH.L, rows: SH.list.map(g => ({ gi: g, pct: SH.best[g] ?? null, said: SH.bestRes?.[g]?.said || '', wrong: SH.bestRes?.[g]?.wrong || [], t: SH.bestRes?.[g] ? tally(SH.bestRes[g]) : null, blob: SH.bestRes?.[g]?.blob || '' })), kind: 'drill' };
  SH.done = true;
  tryComplete(SH.L);
  if (SH.onDone) SH.onDone(SH.results);
  drillRedraw(SH); toTop(SH.host || $('#shw'));
}

/* ================= hands-free & whole-lesson shadowing ================= */
function newHF(L, list, mode, extra = {}) { return { L, list: list.length ? list : L.flat.map(s => s.gi), mode, state: 'ready', pos: 0, ci: 0, phase: 'model', finals: [], win: {}, results: null, paused: false, abort: false, ...extra }; }
function hfSettingsPop(anchor) {
  const p = prefs();
  const box = openPop(anchor, `<p class="ph">Tự chuyển câu</p>
    <div class="sw"><span>Thời gian dừng</span><div class="seg">${[1, 1.2, 1.5].map(f => `<button data-f="${f}" aria-pressed="${p.pauseFactor === f}">×${f}</button>`).join('')}</div></div>
    <div class="sw"><span>Lặp mỗi câu</span><div class="seg">${[1, 2].map(f => `<button data-rp="${f}" aria-pressed="${p.repeat === f}">${f} lần</button>`).join('')}</div></div>
    <label class="sw"><span>Chuyển câu khi tôi nói xong</span><span class="switch"><input type="checkbox" id="hf-sil" ${p.advanceOnSilence ? 'checked' : ''} ${platform.canListen() ? '' : 'disabled'}></span></label>`, { below: true });
  box.onclick = e => { const b = e.target.closest('[data-f],[data-rp]'); if (!b) return; if (b.dataset.f) p.pauseFactor = +b.dataset.f; if (b.dataset.rp) p.repeat = +b.dataset.rp; save(); $$('[data-f]', box).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.f === p.pauseFactor))); $$('[data-rp]', box).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.rp === p.repeat))); if (LV.hf?.state === 'ready') drawHF(); };
  $('#hf-sil', box).onchange = e => { p.advanceOnSilence = e.target.checked; save(); };
}
function ringSVG(frac, cls, icon) {
  const R = 44, C = 2 * Math.PI * R;
  return `<div class="ring ${cls}"><svg class="r" viewBox="0 0 96 96" aria-hidden="true"><circle class="bg" cx="48" cy="48" r="${R}"/><circle class="fg" id="ring-fg" cx="48" cy="48" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}"/></svg><span class="core">${I(icon)}</span></div>`;
}
function drawHF(H = LV.hf, host = H?.host || $('#shw')) {
  if (!H || !host) return;
  const L = H.L, p = prefs();
  if (H.state === 'done') { host.innerHTML = resultsHTML(H.results); bindResults(host, H.results); return; }
  if (H.state === 'ready') {
    const flow = H.mode === 'flow';
    host.innerHTML = `<div class="card hf-start"><h3>${flow ? 'Nói theo cả bài' : 'Nói theo từng câu'}</h3>
      <ul>${flow ? `<li>Nghe liền cả bài, bạn nói theo ngay sau người đọc.</li><li>Hết bài, app chấm từng câu.</li>` : `<li>App đọc một câu rồi dừng cho bạn nói lại.</li><li>Kết quả hiện khi hết bài.</li>`}</ul>
      ${!platform.canListen() ? `<p class="small" style="color:var(--mid)">Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có kết quả chấm.</p>` : ''}
      ${platform.canRecord() ? `<p class="small muted">Giọng của bạn được ghi lại để so với giọng mẫu.</p>` : ''}
      
      <div class="row"><button class="btn lg" data-h="start">${I('play')}Bắt đầu</button>${flow ? '' : `<button class="btn ghost" data-h="settings">${I('gear')}Tùy chọn</button>`}</div></div>`;
  } else {
    const gi = H.list[Math.min(H.pos, H.list.length - 1)], s = L.flat[gi];
    if (LV.isFilm && H === LV.hf) cineSync(gi);
    let big = sentText(s);
    if (H.chunks && H.chunks.length > 1) { const c = H.chunks[H.ci] || H.chunks[0]; big = `<span class="chunk-off">${sentText(s, 0, c.a)}</span><span class="chunk-on">${sentText(s, c.a, c.b)}</span><span class="chunk-off">${sentText(s, c.b, s.en.length)}</span>`; }
    const nxt = H.mode === 'flow' && H.list[H.pos + 1] != null ? L.flat[H.list[H.pos + 1]].en : '';
    const you = H.phase === 'you';
    const showText = H.mode === 'flow' ? (LV.showSubs !== false) : true;
    host.innerHTML = `<div class="sh-top"><span class="count">Câu ${H.pos + 1}/${H.list.length}</span><div class="sh-dots">${H.list.map((g, i) => `<i class="${i < H.pos ? 'hi' : i === H.pos ? 'cur' : ''}"></i>`).join('')}</div></div>
      <div class="card hf">
        <p class="stage">${H.paused ? 'Đã tạm dừng' : H.mode === 'flow' ? 'Nói theo' : you ? 'Đến lượt bạn' : 'Nghe mẫu'}</p>
        ${showText ? `<p class="big">${big}</p>` : `<p class="muted">Phụ đề đang tắt</p>`}
        ${LV.showVi && s.vi && H.mode !== 'flow' ? `<p class="vi">${esc(s.vi)}</p>` : ''}
        ${nxt && showText ? `<p class="faint" >${esc(nxt)}</p>` : ''}
        ${H.mode === 'flow' ? ringSVG(1, 'listen', 'mic') : ringSVG(you ? 1 : 0, you ? '' : 'idle', you ? 'mic' : 'headphones')}
        ${H.mode === 'step' ? `<div class="cdbar ${you ? 'on' : ''}"><i id="cd-fill"></i></div>` : ''}
        <p class="turn" id="hf-turn">${H.paused ? '' : you ? 'Nói lại câu trên' : H.mode === 'flow' ? (H.lisOn ? 'Đang nghe bạn nói' : '') : ''}</p>
        <div class="hf-ctrl">${H.paused ? `<button class="btn" data-h="resume">${I('play')}Tiếp tục</button>` : `<button class="btn sec" data-h="pause">${I('pause')}Tạm dừng</button>`}${H.mode === 'step' ? `<button class="btn sec" data-h="skip">${I('next')}Bỏ qua</button>` : ''}${s.vi && H.mode === 'step' ? `<button class="ib" data-h="tx" aria-pressed="${LV.showVi}" aria-label="Bản dịch tiếng Việt" title="Bản dịch tiếng Việt">${I('translate')}</button>` : ''}<button class="btn ghost" data-h="end">Kết thúc</button></div>
      </div>`;
  }
  host.onclick = e => { const b = e.target.closest('[data-h]'); if (b) hfAct(H, b.dataset.h, b); };
}
function hfAct(H, a, b) {
  if (a === 'start') hfRun(H);
  else if (a === 'settings') hfSettingsPop(b);
  else if (a === 'tx') { LV.showVi = !LV.showVi; if (LV.isFilm) prefs().filmVi = LV.showVi; else prefs().showVi = LV.showVi; save(); const c = $('.hf', H.host || document), v = c && $('.vi', c), s = H.L.flat[H.list[H.pos]]; if (v) v.remove(); if (LV.showVi && c && s) $('.big', c)?.insertAdjacentHTML('afterend', `<p class="vi">${esc(s.vi)}</p>`); b.setAttribute('aria-pressed', String(LV.showVi)); }
  else if (a === 'pause') { H.paused = true; stopAll(); H.sig && H.sig('pause'); drawHF(H); }
  else if (a === 'resume') { H.paused = false; H.resume && H.resume(); drawHF(H); }
  else if (a === 'skip') { H.sig && H.sig('skip'); if (H.phase === 'model') { stopAll(); H.skipNow = true; } }
  else if (a === 'end') { H.abort = true; stopAll(); H.sig && H.sig('abort'); H.resume && H.resume(); }
}
function hfCountdown(H, secs) {
  return new Promise(res => {
    const start = performance.now(), C = 2 * Math.PI * 44; let doneF = false;
    const fin = v => { if (doneF) return; doneF = true; H.sig = null; cancelAnimationFrame(H.craf); res(v); };
    H.sig = v => fin(v);
    const tick = () => {
      if (doneF) return;
      const el = performance.now() - start, f = clamp(1 - el / (secs * 1000), 0, 1);
      const fg = document.getElementById('ring-fg'); if (fg) fg.setAttribute('stroke-dashoffset', String(C * (1 - f)));
      const cf = document.getElementById('cd-fill'); if (cf) cf.style.width = (f * 100) + '%';
      if (H.abort) return fin('abort');
      if (H.local && H.rec && H.rec.voiceAt > start) H.lastAct = H.rec.voiceAt;
      if (prefs().advanceOnSilence && H.lastAct > start + 400 && performance.now() - H.lastAct > (H.local ? 1000 : 700) && el > 900) return fin('done');
      if (el >= secs * 1000) return fin('done');
      H.craf = requestAnimationFrame(tick);
    };
    H.craf = requestAnimationFrame(tick);
  });
}
async function hfRun(H) {
  const L = H.L, p = prefs();
  if (!trackFor(L, H.voice || LV.voice, H.list[0]) && !(await deviceVoice())) { noVoiceMsg(); return; }
  Object.assign(H, { state: 'run', pos: 0, ci: 0, finals: [], win: {}, marks: [], results: null, paused: false, abort: false, lastAct: 0 });
  stopAll(); drawHF(H);
  const hostEl = H.host || $('#shw'); if (hostEl && !H.host) toTop(hostEl);
  H.local = ASR.ready();
  if (!H.local) {
    H.lis = platform.listen({ continuous: true, each: true, onPartial: () => { H.lastAct = performance.now(); }, onFinal: (t, ts) => { H.finals.push({ t: ts, text: t, gi: hfCaptureGi(H, ts) }); H.lastAct = performance.now(); } });
    if (H.lis) { try { await H.lis.start(); H.lisOn = true; } catch { H.lis = null; } }
  } else H.lis = null;
  H.rec = H.local || !IS_MOBILE || !H.lis ? await platform.record() : null;
  if (H.local && !H.rec) { H.local = false; toast(hearMsg('mic')); }
  const waitResume = () => new Promise(r => { H.resume = () => { H.resume = null; r(); }; });
  const voice = H.voice || LV.voice, rate = LV.rate || 1;
  if (H.mode === 'flow') {
    const from = H.list[0], to = H.list[H.list.length - 1];
    let lastT = 0;
    await playSeq(L, from, to, { voice, rate, onSent: gi => { const now = performance.now(); H.marks.push([gi, now]); H.pos = H.list.indexOf(gi); lastT = now; drawHF(H); } });
    const end = performance.now() + 1500; await sleep(1500);
    H.marks.forEach(([gi, t], i) => { const nx = H.marks[i + 1]; H.win[gi] = [[t, nx ? nx[1] : end]]; });
  } else {
    while (H.pos < H.list.length && !H.abort) {
      if (H.paused) { await waitResume(); if (H.abort) break; }
      const gi = H.list[H.pos], s = L.flat[gi];
      const tr = voice === 'claude' ? null : trackFor(L, voice, gi);
      H.chunks = chunkSentence(L, gi);
      let broke = false, skipped = false;
      for (let r = 0; r < (p.repeat || 1) && !broke && !skipped; r++) {
        for (let ci = 0; ci < H.chunks.length; ci++) {
          const c = H.chunks[ci]; H.ci = ci; H.phase = 'model'; H.skipNow = false; H.modelStart = performance.now(); H.modelGi = gi; drawHF(H);
          const w0 = performance.now(); stopAll(); const my = PL.tok; PL.playing = true;
          let dur;
          if (tr) { const [t0, t1] = chunkTime(tr, s, c); await playOne(L, gi, { voice, rate, range: [t0, t1] }, my); dur = (t1 - t0) / rate; }
          else { const txt = s.en.slice(c.a, c.b); const pr = platform.speak(txt, { rate }); if (pr) await pr; dur = nWords(txt) * 0.42 / rate; }
          PL.playing = false;
          if (H.abort || H.paused) { broke = true; break; }
          if (H.skipNow) { skipped = true; break; }
          H.phase = 'you'; H.youGi = gi; H.lastYouGi = gi; drawHF(H);
          const y0 = performance.now(), v = await hfCountdown(H, Math.max(1.5, dur * (p.pauseFactor || 1.2)));
          (H.win[gi] || (H.win[gi] = [])).push([w0, performance.now(), y0]);
          if (v === 'abort' || v === 'pause') { broke = true; break; }
          if (v === 'skip') { skipped = true; break; }
        }
      }
      if (broke && !H.abort) continue;
      H.pos++;
    }
    await sleep(700);
  }
  if (H.lis) { await H.lis.stop(); H.lisOn = false; }
  let blob = null; if (H.rec) { blob = await H.rec.stop(); if (blob) IDB.putRec({ id: `${L.id}:hf:${Date.now()}`, lessonId: L.id, blob, createdAt: Date.now() }); }
  const url = blob ? URL.createObjectURL(blob) : '';
  /* assign recognised text to sentences by time window */
  const wins = []; Object.entries(H.win).forEach(([gi, ws]) => ws.forEach(w => wins.push({ gi: +gi, a: w[0], b: w[1] })));
  wins.sort((x, y) => x.a - y.a);
  const said = {};
  /* each result was tagged with its sentence at capture time (hfCaptureGi); fall back to time windows only if untagged */
  H.finals.forEach(f => { let g = f.gi; if (g == null) { const w = wins.find(w => f.t >= w.a + 500 && f.t <= w.b + 1200) || wins.filter(w => w.a <= f.t).pop(); g = w ? w.gi : null; } if (g != null) said[g] = ((said[g] || '') + ' ' + f.text).trim(); });
  const t0 = H.rec ? H.rec.startedAt : 0;
  if (H.local && blob) {
    H.state = 'score'; const lv = $('#shw .live, .hf .live'); if (lv) lv.textContent = 'Đang chấm…';
    try { const pcm = await ASR.pcm(blob); for (const gi of H.list) { let best = ''; for (const w of H.win[gi] || []) { const x = await ASR.text(pcm.slice(Math.max(0, ((w[2] || w[0]) - t0) * 16 | 0), Math.max(0, (w[1] + 250 - t0) * 16 | 0))); best = H.chunks && prefs().repeat < 2 ? (best + ' ' + x).trim() : x.length > best.length ? x : best; } said[gi] = best; } } catch { }
  }
  const rows = H.list.filter(gi => H.win[gi]).map(gi => {
    const ws = H.win[gi]; const r = (H.lis !== null || H.local) && platform.canListen() ? scoreSpeech(L.flat[gi].en, said[gi] || '') : null;
    if (r && said[gi]) saveSentence(L, gi, r);
    return { gi, pct: r ? r.pct : null, said: said[gi] || '', wrong: r ? r.wrong : [], t: r ? tally(r) : null, mine: url ? [(ws[0][0] - t0) / 1000, (ws[ws.length - 1][1] - t0) / 1000] : null };
  });
  H.results = { L, rows, blob: url, kind: H.mode, label: H.label, hf: H };
  H.state = 'done';
  const covered = rows.length;
  if (H.mode === 'flow' && H.partId && covered) { const pp = prog(L.id); pp.parts = pp.parts || {}; const sc = Math.round(avg(rows.map(r => r.pct ?? 0))); const o = pp.parts[H.partId] || {}; pp.parts[H.partId] = { bestScore: Math.max(o.bestScore ?? 0, sc), attempts: (o.attempts || 0) + 1 }; save(); }
  /* máy không nhận giọng: tính các câu đã tới lượt. Nói liền cả bài: nghe ra từ nửa số câu thì tính cả đoạn, vì máy hay gán nhầm câu */
  const heard = rows.filter(r => r.said).length, heardOK = (H.lis !== null || H.local) && platform.canListen();
  if (!L.virtual) { const p1 = prog(L.id); p1.spoken = p1.spoken || {}; rows.forEach(r => { if (!heardOK || r.said || H.mode === 'flow' && heard >= rows.length / 2) p1.spoken[r.gi] = 1; }); save(); }
  tryComplete(L);
  if (H.onDone) H.onDone(H.results);
  drawHF(H); toTop(H.host || $('#shw'));
}
/* which sentence a recognition result belongs to, decided when it arrives */
function hfCaptureGi(H, ts) {
  if (H.mode === 'flow') { const m = (H.marks || []).filter(x => x[1] <= ts - 700).pop() || (H.marks || [])[0]; return m ? m[0] : null; }
  if (H.phase === 'you' && H.youGi != null) return H.youGi;
  if (H.phase === 'model' && H.lastYouGi != null && ts - (H.modelStart || 0) < 1800) return H.lastYouGi; /* late result from the previous turn */
  return H.lastYouGi != null ? H.lastYouGi : H.list[Math.min(H.pos, H.list.length - 1)];
}
/* ---------- results (shared) ---------- */
function restHTML(L, a) {
  if (L.virtual) return '';
  const left = spokenLeft(L), done = lessonStatus(L.id) === 'done';
  if (!done) return `<div class="restrow"><span>Còn ${left.length} câu chưa nói</span><button class="btn" data-r="rest">Nói tiếp</button></div>`;
  return `${a != null && a < PASS ? '<p class="restnote">Hai ngày nữa, app sẽ nhắc luyện lại bài này.</p>' : ''}${nextHTML(L)}`;
}
function resultsHTML(R) {
  const L = R.L, rows = R.rows, scored = rows.filter(r => r.pct != null);
  const a = scored.length ? Math.round(avg(scored.map(r => r.pct))) : null;
  const low = scored.filter(r => r.pct < PASS).length, m = scoreCls(a), t = sumTally(scored);
  return `<div class="card results"><div class="rsum ${m}">${a == null ? PIC('ear', 'xl') : MOOD(m, true)}<b>${a == null ? 'Chưa chấm được' : SC_NAME[m]}</b><p>${a == null ? 'App chưa nghe được giọng bạn.' : `${tallyText(t)}`}</p>${a == null ? '' : `<p class="muted">${scored.length - low}/${rows.length} câu đạt${R.label ? ' · ' + esc(R.label) : ''}</p>`}</div>
    ${restHTML(L, a)}
    <div class="rlist">${rows.map((r, i) => `<button class="rrow ${scoreCls(r.pct)}" data-rr="${i}"><span class="i">${i + 1}</span><span><p>${sentText(L.flat[r.gi])}</p><small>${r.pct == null ? 'Chưa chấm' : `<b>${scoreName(r.pct)}</b> · ${tallyText(r.t || { ok: 0, n: 0 })}`}</small></span>${I('spk', 'faint')}</button>`).join('')}</div>
    <div class="acts"><button class="btn sec sm" data-r="again">${I('redo')}Luyện lại cả bài</button>${L.virtual ? '' : `<button class="btn ghost sm" data-r="listen">Về phần Nghe</button>`}</div>
    ${low ? `<div class="stickybar"><button class="btn" data-r="redo">${I('mic')}Luyện lại ${low} câu</button><button class="btn sec" data-r="pin">${I('bookmark')}Lưu để ôn</button></div>` : ''}</div>`;
}
function bindResults(host, R) {
  host.onclick = async e => {
    const row = e.target.closest('[data-rr]');
    if (row) {
      const r = R.rows[+row.dataset.rr]; $$('.rrow', host).forEach(x => x.classList.toggle('playing', x === row));
      const ok = await playSeq(R.L, r.gi, r.gi, { voice: (R.hf && R.hf.voice) || LV.voice, rate: 1 });
      if (ok && (r.mine && R.blob)) await playMine(R.blob, Math.max(0, r.mine[0]), r.mine[1]);
      else if (ok && r.blob) await playMine(r.blob);
      row.classList.remove('playing'); return;
    }
    const b = e.target.closest('[data-r]'); if (!b) return;
    const low = R.rows.filter(r => r.pct != null && r.pct < PASS).map(r => r.gi);
    if (b.dataset.r === 'pin') { R.rows.filter(r => r.pct != null && r.pct < PASS).forEach(r => { const s = R.L.flat[r.gi]; const lid = s.srcLesson || R.L.id, g = s.srcGi ?? r.gi; const p = ST.progress[lid]; if (p?.sentences?.[g]) p.sentences[g].pinned = true; }); save(); toast(`Đã thêm ${low.length} câu vào Câu cần luyện.`); b.disabled = true; return; }
    if (R.restart) { R.restart(b.dataset.r, low); return; }
    if (b.dataset.r === 'listen') { setMode('listen'); return; }
    if (b.dataset.r === 'rest') { const left = spokenLeft(R.L); if (LV.auto) { LV.hf = newHF(R.L, left, 'step'); LV.drill = null; } else { LV.hf = null; LV.drill = newDrill(R.L, left); } LV.mode = 'whole'; setMode2('sentence'); return; }
    if (b.dataset.r === 'redo') { if (R.kind === 'drill') { LV.auto = false; LV.drill = newDrill(R.L, low); drawDrill(); } else { LV.hf = newHF(R.L, low, 'step'); LV.auto = true; renderBody(); hfRun(LV.hf); } return; }
    if (b.dataset.r === 'again') { if (R.kind === 'drill') { LV.drill = null; } else LV.hf = null; if (R.kind === 'flow') renderBody(); else renderBody(); }
  };
}
/* ---------- whole lesson mode ---------- */
function renderWholeMode(b) {
  const L = LV.L, p = prog(L.id), multi = L.parts.length > 1;
  if (LV.hf) { b.innerHTML = '<div class="shw" id="shw"></div>'; drawHF(); return; }
  const allDone = L.parts.every(pt => p.parts?.[pt.id]?.bestScore != null);
  b.innerHTML = `<div class="shw"><div class="card hf-start"><h3>Nói theo cả bài</h3><p class="muted">Nói theo ngay sau người đọc. Hết bài mới chấm điểm.${multi ? '' : ''}</p></div>
    <div class="card parts" style="margin-top:12px">${L.parts.map((pt, i) => { const best = p.parts?.[pt.id]?.bestScore; return `<button class="p" data-wp="${i}"><span class="n">${i + 1}</span><span><b>${multi ? esc(partName(L, pt, i) || 'Phần ' + (i + 1)) : 'Cả bài'}</b><small>${pt.sentences.length} câu${best != null ? '' : ' · chưa luyện'}</small></span><span class="r">${best != null ? scoreChip(best) : ''}${I('play', 'ic-s')}</span></button>`; }).join('')}
      ${multi ? `<button class="p" data-wp="all" ${allDone ? '' : 'disabled'}><span class="n">${I(allDone ? 'play' : 'lock', 'ic-xs')}</span><span><b>Cả bài một lượt</b><small>${allDone ? `${L.flat.length} câu` : 'Mở khi xong các phần'}</small></span><span class="r"></span></button>` : ''}</div></div>`;
  b.onclick = e => {
    const t = e.target.closest('[data-wp]'); if (!t || t.disabled) return;
    if (t.dataset.wp === 'all') LV.hf = newHF(L, L.flat.map(s => s.gi), 'flow', { label: 'Cả bài' });
    else { const pt = L.parts[+t.dataset.wp]; LV.hf = newHF(L, pt.sentences.map((_, li) => pt.start + li), 'flow', { label: multi ? `Phần ${+t.dataset.wp + 1}` : '', partId: pt.id }); }
    LV.hf.onDone = () => { };
    b.onclick = null; renderBody();
  };
}
/* ---------- keyboard ---------- */
function lessonKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tg = e.target; const typing = tg && (tg.matches('input,textarea,select,[contenteditable=true]'));
  if (e.key === 'Escape') { if ($('#layer').children.length) { closeLayer(); e.preventDefault(); } return; }
  if (typing) return;
  if ($('#layer .sheet.center')) return;
  const k = e.key, L = LV.L; if (!L) return;
  const H = LV.hf, SH = LV.drill;
  if (k === ' ' || k === 'Spacebar') {
    if (tg && tg.matches('button,a,[role=button]') && tg.closest('.lsec,.pop,.sheet')) return;
    e.preventDefault();
    if (LV.mode === 'listen') { if (PL.playing) stopAll(); else listenPlay(LV.cur); }
    else if (H) { if (H.state === 'ready') hfRun(H); else if (H.state === 'run') hfAct(H, H.paused ? 'resume' : 'pause'); }
    else if (SH && !SH.done) drillAct(SH, 'model');
    return;
  }
  if (k === 'ArrowRight' || k === 'ArrowLeft') {
    const d = k === 'ArrowRight' ? 1 : -1;
    if (LV.mode === 'listen') { e.preventDefault(); stepSentence(d); }
    else if (SH && !SH.done) { e.preventDefault(); const i = clamp(SH.pos + d, 0, SH.list.length - 1); drillStop(SH, true).then(() => { drillGo(SH, i); drawDrill(); }); }
    else if (H && H.state === 'run' && d > 0) hfAct(H, 'skip');
    return;
  }
  if (k === 'r' || k === 'R') { if (SH && !SH.done && (platform.canListen() || platform.canRecord())) { e.preventDefault(); drillAct(SH, 'rec'); } return; }
  if (k === 'Enter') { if (SH && !SH.done) { e.preventDefault(); if (SH.phase === 'rec') drillStop(SH); else if (SH.res) drillNext(SH); } return; }
  if (k === 's' || k === 'S') { e.preventDefault(); setSubs(!(LV.showSubs && !LV.blindNow)); toast(LV.showSubs ? 'Đã bật phụ đề' : 'Đã tắt phụ đề', 1200); return; }
  if (k === 'v' || k === 'V') { e.preventDefault(); setVi(!LV.showVi); toast(LV.showVi ? 'Đã bật bản dịch' : 'Đã tắt bản dịch', 1200); return; }
  if (/^[1-5]$/.test(k)) { e.preventDefault(); setRate(SPEEDS[+k - 1]); toast(`Tốc độ ${SPEEDS[+k - 1]}x`, 1000); }
}

/* cỡ chữ bài học: md vừa · lg lớn · xl rất lớn */
const FS = [['md', 'Vừa'], ['lg', 'Lớn'], ['xl', 'Rất lớn']];
function applyFs() { document.documentElement.dataset.fs = prefs().fs || 'md'; }
function fsSeg() { return `<span class="seg fsseg" role="radiogroup" aria-label="Cỡ chữ bài học">${FS.map(([k, n]) => `<button role="radio" data-fs="${k}" aria-checked="${(prefs().fs || 'md') === k}" aria-label="${n}" title="${n}">A</button>`).join('')}</span>`; }
document.addEventListener('click', e => { const b = e.target.closest('button[data-fs]'); if (!b) return; prefs().fs = b.dataset.fs; save(); applyFs(); $$('button[data-fs]').forEach(x => x.setAttribute('aria-checked', String(x.dataset.fs === b.dataset.fs))); });
function applyPy() { document.documentElement.dataset.py = prefs().showPy === false ? 'off' : 'on'; }
