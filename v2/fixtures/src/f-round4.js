
/* ================= round 4: level colours, full roadmap, Today redesign, swap, library filters, newspaper ================= */
const lvBadge = (lv, extra = '') => `<span class="lv lv${lvlN(LEVELS.includes(lv) ? lv : P.start) + 1} ${extra}">${esc(CEFR[lv] || lv)}</span>`;
const lvName = lv => P.level_names?.[lv] || (D.cur?.levels || []).find(x => x.id === lv)?.name_vi || '';

/* ---------- roadmap: every level, many small stages ---------- */
const TOPIC_VI = { travel: 'Du lịch', family: 'Gia đình', money: 'Chi tiêu', philosophy: 'Suy ngẫm', hr: 'Nhân sự', tech_ai: 'Công nghệ, AI', food: 'Ăn uống', meetings: 'Cuộc họp', vietnam: 'Việt Nam', health: 'Sức khỏe', environment: 'Môi trường', email: 'Email', shopping: 'Mua sắm', friendship: 'Tình bạn', society: 'Xã hội', presenting: 'Thuyết trình', negotiation: 'Đàm phán', smalltalk: 'Bắt chuyện', chant: 'Đọc theo nhịp', doctor: 'Khám bệnh', banking: 'Ngân hàng', motivation: 'Động lực', culture: 'Văn hóa', product: 'Sản phẩm', feedback: 'Góp ý', interview: 'Phỏng vấn', office: 'Văn phòng', hello: 'Làm quen', music: 'Âm nhạc', daily: 'Hằng ngày', work: 'Công việc', friends: 'Bạn bè', weather: 'Thời tiết', city: 'Thành phố', learning: 'Học tập', standup: 'Họp nhanh', decision: 'Quyết định', housing: 'Nhà ở', neighbours: 'Hàng xóm', folk_song: 'Dân ca', career: 'Sự nghiệp', wellbeing: 'Sống khỏe' };
const STAGE_TOPIC = { news: 'Thời sự', work: 'Công việc', life: 'Đời sống', talk: 'Bài nói', drama: 'Hội thoại', rhythm: 'Đọc theo nhịp' };
/* mục đích học: bài nào hợp thì lên trước trong cùng cấp. Chặng giữ nguyên bài và tên, chỉ đổi thứ tự; chặng đầu của cấp thấp nhất luôn đứng đầu vì là nền cho người mới */
const GOAL_FIT = {
  work: e => e.strand === 'work' || ['hr', 'meetings', 'career', 'office', 'interview', 'email', 'presenting', 'negotiation', 'jobs', 'workplace'].includes(e.topic),
  travel: e => ['travel', 'food', 'eating', 'ordering', 'paying', 'coffee', 'shopping', 'hotel', 'directions', 'taxi', 'metro', 'tickets', 'signs', 'city', 'weather', 'banking', 'smalltalk'].includes(e.topic),
  news: e => e.strand === 'news' || e.strand === 'talk', pron: e => e.strand === 'rhythm'
};
const goalFit = e => (ST.profile.goals || []).some(k => GOAL_FIT[k]?.(e));
function buildRoadmap(level) {
  if (hasPath()) return pathRoadmap(level);
  const avail = new Set(pronUnits().map(u => u.id));
  const stages = [];
  LEVELS.forEach(lv => {
    const ls = D.index.filter(e => e.level === lv && e.strand !== 'song').sort((a, b) => a._ord - b._ord);
    if (!ls.length) return;
    const rl = (D.cur?.roadmap?.levels || []).find(x => x.level === lv);
    let units = ((rl && rl.pron_units) || []).filter(u => avail.has(u));
    if (lv === level) units = uniq([...recommendedUnits().filter(u => avail.has(u)), ...units]);
    if (!units.length) units = pronUnits().filter(u => (u.level || u.suggested_from_level || 'L1') === lv).map(u => u.id);
    const size = clamp(Math.round(ls.length / 8) || 4, 4, 6);
    const chunks = []; for (let i = 0; i < ls.length; i += size) chunks.push(ls.slice(i, i + size));
    if (chunks.length > 1 && chunks[chunks.length - 1].length < 3) { const last = chunks.pop(); chunks[chunks.length - 1].push(...last); }
    const seen = {}, mine = [];
    chunks.forEach((ch, k) => {
      const tops = uniq(ch.map(e => TOPIC_VI[e.topic]).filter(Boolean));
      let title = tops.length ? tops.slice(0, 2).join(' & ') : uniq(ch.map(e => STAGE_TOPIC[e.strand])).slice(0, 2).join(' & ');
      if (seen[title]) { const alt = tops.slice(1, 3).join(' & '); if (alt && !seen[alt]) title = alt; }
      seen[title] = (seen[title] || 0) + 1; if (seen[title] > 1) title += ' ' + ['', '', 'II', 'III', 'IV', 'V'][Math.min(5, seen[title])];
      const base = lv === LEVELS[0] && k === 0;
      const items = (base ? ch : [...ch.filter(goalFit), ...ch.filter(e => !goalFit(e))]).map(e => ({ t: 'lesson', id: e.id }));
      if (units.length) items.splice(base && P.han || (ST.profile.goals || []).includes('pron') ? 1 : items.length, 0, { t: 'pron', id: units[k % units.length] }); /* tiếng Trung: Bốn thanh ngay sau bài đầu */
      items.push({ t: 'review', id: `r-${lv}-${k + 1}` });
      mine.push({ level: lv, k: k + 1, title, items, fit: base ? 9 : ch.filter(goalFit).length / ch.length });
    });
    mine.sort((a, b) => b.fit - a.fit || a.k - b.k).forEach((s, i) => { delete s.fit; stages.push({ ...s, n: i + 1 }); });
  });
  return { id: 'path-v6', level, sig: roadmapSig(), stages };
}
function stageState(s, si) {
  const ul = lvlN(ST.profile.level), sl = lvlN(s.level);
  const done = s.items.filter(itemDone).length, total = s.items.length;
  const cur = currentStageIndex();
  if (done === total) return { st: 'done', done, total };
  if (si === cur) return { st: 'current', done, total };
  if (sl > ul) return { st: 'locked', done, total };
  return { st: done ? 'started' : 'open', done, total };
}
function currentStageIndex() {
  const st = ST.roadmap?.stages || []; const ul = lvlN(ST.profile.level);
  const i = st.findIndex(s => lvlN(s.level) >= ul && !s.items.every(itemDone));
  return i < 0 ? st.length - 1 : i;
}

/* ---------- Lộ trình tab ---------- */
/* mỗi chặng một hàng: tranh bên này, tên bên kia, đổi bên liên tục. Tên luôn hiện đủ (tối đa 2 dòng). */
const ROW_H = 124;
/* hình của chặng: bài hợp tên chặng nhất ghi trong STAGE_PIC, không có thì bài phát âm mở đầu chặng (tiếng Trung), rồi tới bài đầu tiên */
function stagePic(s) {
  const [k, id] = String((STAGE_PIC[TARGET] || {})[`${s.level}-${s.k || s.n}`] || '').split(':'), own = id ? null : D.byId[k];
  const it = s.items[0], u = id ? unitById(id) : !own && s.path && it?.t === 'pron' ? unitById(it.id) : null;
  if (u) return pronArt(u);
  const m = own || D.byId[s.items.find(x => x.t === 'lesson')?.id];
  return m ? `<img src="${esc(imgFor(m, true))}" alt="" loading="lazy" decoding="async">` : PIC('route');
}
function viewRoadmap(V, seg) {
  ensureRoadmap();
  if (P.han && seg[0] === 'pron') { location.replace('#/sound/pron'); return; }
  const sub = seg[0] === 'pron' ? 'pron' : 'path';
  const ul = ST.profile.level, st = ST.roadmap?.stages || [];
  V.innerHTML = `<div class="wrap rmwrap ${P.han ? '' : 'has-seg'}">
    <div class="page-h"><h1>Lộ trình</h1></div>
    ${P.han ? '' : `<div class="rmseg"><div class="seg" role="tablist"><a role="tab" class="segbtn" href="#/roadmap" aria-selected="${sub === 'path'}">Bài học</a><a role="tab" class="segbtn" href="#/roadmap/pron" aria-selected="${sub === 'pron'}">Phát âm</a></div></div>`}
    <div id="rm-body"></div></div>`;
  const body = $('#rm-body');
  if (sub === 'pron') { const box = document.createElement('div'); body.appendChild(box); viewPron(box, []); const h = $('.page-h', box); if (h) h.remove(); const w = $('.wrap', box); if (w) w.className = ''; return; }
  const by = LEVELS.map(lv => ({ lv, ss: st.map((s, i) => ({ s, i })).filter(x => x.s.level === lv) })).filter(x => x.ss.length);
  body.innerHTML = `<div class="lvstrip" id="lvstrip"><div class="lvs-row" role="group" aria-label="Chọn cấp">${by.map(({ lv }) => `<button class="lvs" data-goto="${lv}" style="--nc:var(--lvc-${lvlN(lv) + 1})" aria-label="${CEFR[lv]} ${esc(lvName(lv))}">${CEFR[lv]}</button>`).join('')}</div><p class="lvs-now" id="lvs-now" aria-live="polite"></p></div>
    <div class="path">${by.map(({ lv, ss }) => {
      const n = lvlN(lv) + 1, H = ss.length * ROW_H;
      const pts = ss.map((x, k) => [k % 2 ? 83 : 17, ROW_H / 2 + k * ROW_H]);
      let d = `M${pts[0][0]} ${pts[0][1]}`; for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; d += ` C${x0} ${y0 + ROW_H * .62},${x1} ${y1 - ROW_H * .62},${x1} ${y1}`; }
      const higher = lvlN(lv) > lvlN(ul);
      return `<section class="plevel ${higher ? 'is-locked' : ''}" id="lv-${lv}" data-lv="${lv}" style="--nc:var(--lvc-${n})">
        <div class="lvhead">${lvBadge(lv, 'big')}<h2>${esc(lvName(lv))}</h2>${higher ? `<button class="btn sec sm" data-peek="${lv}">Học thử</button>` : ''}</div>
        <div class="pnodes" style="height:${H}px"><svg class="pline" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="rd" d="${d}" vector-effect="non-scaling-stroke"/><path class="ds" d="${d}" vector-effect="non-scaling-stroke"/></svg>
        ${ss.map((x, k) => { const q = stageState(x.s, x.i), t = stageTitle(x.s);
          return `<button class="pnode ${q.st} ${k % 2 ? 'rt' : ''}" style="top:${k * ROW_H}px" data-stage="${x.i}" aria-label="Chặng ${x.s.n}: ${esc(t)}">
            <span class="dot">${stagePic(x.s)}<i>${q.st === 'done' ? I('check') : x.s.n}</i></span>
            <span class="plabel">${q.st === 'current' ? '<em>Bạn ở đây</em>' : ''}<b data-c>${esc(t)}</b>${q.done && q.st !== 'done' ? `<span class="pdots" role="img" aria-label="${q.done}/${q.total}">${Array.from({ length: q.total }, (_, j) => `<i class="${j < q.done ? 'on' : ''}"></i>`).join('')}</span>` : ''}</span></button>`; }).join('')}
        </div></section>`;
    }).join('')}</div>`;
  /* thanh cấp độ dính ở trên: sáng cấp đang xem, bấm để nhảy */
  const strip = $('#lvstrip'), now = $('#lvs-now'), secs = $$('.plevel', body); let cur = '', tick = 0;
  const sync = () => {
    tick = 0; const line = strip.getBoundingClientRect().bottom + 60;
    let s = secs[0]; for (const x of secs) if (x.getBoundingClientRect().top <= line) s = x;
    if (!s) return; strip.classList.toggle('named', $('.lvhead', s).getBoundingClientRect().bottom < strip.getBoundingClientRect().bottom + 20);
    if (s.dataset.lv === cur) return; cur = s.dataset.lv;
    const ss = by.find(x => x.lv === cur).ss, dn = ss.filter(x => x.s.items.every(itemDone)).length;
    $$('.lvs', strip).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.goto === cur)));
    now.innerHTML = `<b data-c>${esc(trStr(lvName(cur)))}</b><span>${dn}/${ss.length} chặng</span>`;
  };
  const onS = () => { if (!tick) tick = requestAnimationFrame(sync); };
  addEventListener('scroll', onS, { passive: true }); onLeave(() => removeEventListener('scroll', onS));
  body.onclick = e => {
    const g = e.target.closest('[data-goto]'); if (g) { $('#lv-' + g.dataset.goto)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    const sb = e.target.closest('[data-stage]'); if (sb) { stageSheet(+sb.dataset.stage); return; }
    const pk = e.target.closest('[data-peek]'); if (pk) peekSheet(pk.dataset.peek);
  };
  sync();
  setTimeout(() => { const c = $('.pnode.current'); const i = currentStageIndex(); if (c && i > 0) (st[i].n === 1 ? c.closest('.plevel') : c).scrollIntoView({ block: st[i].n === 1 ? 'start' : 'center' }); sync(); }, 60);
}
function stageSheet(si) {
  const s = ST.roadmap?.stages?.[si]; if (!s) return;
  const sst = stageState(s, si);
  const first = s.items.find(it => !itemDone(it)) || s.items[0];
  const box = openPop(null, `${sheetHead(`<span data-c>${esc(stageTitle(s))}</span>`)}
    <p class="lvmeta shmeta">${lvBadge(s.level)}<span>Chặng ${s.n}</span><span>${sst.done}/${sst.total} bài</span></p>
    ${sst.st === 'locked' ? `<p class="peeknote">${I('bulb', 'ic-s')}<span>Chặng này thuộc cấp ${CEFR[s.level]}, cao hơn trình độ của bạn. Thấy khó, bạn bật bản dịch và nghe 0.75x.</span></p>` : ''}
    <div class="tlist">${s.items.map(it => itemRow(it)).join('')}</div>
    ${first && itemInfo(first) ? `<div class="sheet-cta"><a class="btn lg block" href="${itemInfo(first).href}">${I('play')}${sst.done ? 'Học tiếp' : sst.st === 'locked' ? 'Học thử' : 'Bắt đầu'}</a></div>` : ''}`, { sheet: true, label: 'Chặng ' + s.n, noFocus: true });
  i18nApply(box);
}
function peekSheet(lv) {
  const st = ST.roadmap?.stages || [];
  const first = st.find(s => s.level === lv);
  const ls = first ? first.items.filter(x => x.t === 'lesson').slice(0, 3) : [];
  const box = openPop(null, `${sheetHead(`Thử cấp ${CEFR[lv]}`)}
    <p class="peeknote">${I('bulb', 'ic-s')}<span>Học thử bài cấp ${CEFR[lv]}, trình độ của bạn vẫn giữ nguyên.</span></p>
    <p class="ob-label">Bài mở đầu · ${esc(lvName(lv))}</p>
    <div class="tlist">${ls.map(it => itemRow(it)).join('') || '<p class="muted small">Chưa có bài ở cấp này.</p>'}</div>
    <button class="btn sec block" data-goto="${lv}">Xem trên lộ trình</button>`, { sheet: true, label: 'Thử cấp ' + CEFR[lv] });
  box.onclick = e => { const g = e.target.closest('[data-goto]'); if (!g) return; closeLayer(); if (VIEW !== 'roadmap') { location.hash = '#/roadmap'; setTimeout(() => $('#lv-' + g.dataset.goto)?.scrollIntoView({ block: 'start' }), 300); } else $('#lv-' + g.dataset.goto)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  i18nApply(box);
}

/* ---------- Hôm nay ---------- */
function reviewStreak() { const r = ST.reviewDays || {}; let k = dayKey(), n = 0; if (!r[k]) k = addDays(k, -1); while (r[k]) { n++; k = addDays(k, -1); } return n; }
const DECK_SVG = `<svg viewBox="0 0 120 96" aria-hidden="true"><g stroke="#25221E" stroke-width="1.8" stroke-linejoin="round"><rect x="26" y="18" width="62" height="70" rx="10" transform="rotate(-12 57 53)" fill="#8FB3C9"/><rect x="30" y="14" width="62" height="70" rx="10" transform="rotate(6 61 49)" fill="#F2D48A"/><rect x="28" y="10" width="62" height="70" rx="10" fill="#FBF8F1"/></g><text x="59" y="52" text-anchor="middle" font-family="Source Serif 4,Georgia,serif" font-size="22" font-weight="600" fill="#25221E">Aa</text><path d="M46 62h26" stroke="#E0B23A" stroke-width="2.4" stroke-linecap="round"/><circle cx="92" cy="14" r="6" fill="#FF7A59"/></svg>`;
const isDoneItem = it => it.t === 'lesson' ? lessonStatus(it.id) === 'done' : itemDone(it);
/* tên bài tiếng Trung luôn kèm nghĩa */
const viName = info => info.han ? `<span class="tvi hzl" lang="zh" data-c>${info.han}</span>` : P.han && info.meta?.title_vi ? `<span class="tvi" data-c>${esc(info.meta.title_vi)}</span>` : '';
function itemMedia(info) { return info.meta ? thumbHTML(info.meta, { done: false }) : info.art ? artBox(info.art) : `<div class="icon-tile ${info.cls}">${PIC(info.cls)}</div>`; }
function itemMeta(it, info) { const m = info.meta; return `<small class="lvmeta">${it.again ? '<span class="tag gold">Học lại</span>' : ''}${m ? lvBadge(m.level) : ''}<span>${itemMinutes(it)} phút</span></small>`; }
function todayRow(it, idx) {
  const info = itemInfo(it); if (!info) return '';
  const done = isDoneItem(it);
  return `<div class="trow ${done ? 'is-done' : ''}"><a class="titem" href="${info.href}">${itemMedia(info)}<span><b>${esc(info.title)}</b>${viName(info)}${itemMeta(it, info)}</span>${done ? `<span class="sglyph done" role="img" aria-label="Xong">${I('check')}</span>` : I('right', 'chev-r')}</a></div>`;
}
/* đồng hồ tô đúng phần đã học trong mục tiêu ngày */
function dayDial(mins, target) {
  const f = clamp(mins / target, 0, 1), a = f * 2 * Math.PI, x = 20 + 16 * Math.sin(a), y = 20 - 16 * Math.cos(a);
  return `<span class="dial" role="img" aria-label="${mins}/${target} phút"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="bg"/>${f >= 1 ? '<circle cx="20" cy="20" r="16" class="sl"/>' : f > 0 ? `<path class="sl" d="M20 20V4A16 16 0 ${f > .5 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}z"/>` : ''}<circle cx="20" cy="20" r="16" class="rim"/></svg><b>${Math.min(mins, 999)}/${target} phút</b></span>`;
}
/* thẻ lộ trình: con đường ký họa, tranh của chặng hiện tại ở giữa */
function pathCard(cur, ci, stg) {
  const q = stageState(cur, ci), prev = stg[ci - 1], next = stg[ci + 1];
  const road = 'M-10 122C30 128 52 100 88 96S132 118 172 92S232 30 268 44S318 58 356 22';
  return `<a class="card tpath" href="#/roadmap" aria-label="Lộ trình" style="--nc:var(--lvc-${lvlN(cur.level) + 1})">
    <div class="tp-art"><svg viewBox="0 0 346 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path class="hill h1" d="M-10 86C40 40 84 66 120 74S210 24 262 60s70 14 100 6v80H-10z"/><path class="hill h2" d="M-10 124c60-26 110 8 172-4s120-40 200-22v52H-10z"/>
      <circle class="sun" cx="52" cy="32" r="13"/><path class="ink" d="M52 12V6M66 18l4-4M38 18l-4-4M72 32h6M32 32h-6"/>
      <path class="rd" d="${road}"/><path class="ds" d="${road}"/>
      <path class="ink" d="M288 104v18M288 104c-9 0-11-6-9-11 1-6 5-9 9-9s8 3 9 9c2 5 0 11-9 11zM312 114v12M312 114c-6 0-8-4-6-8 1-4 3-6 6-6s5 2 6 6c2 4 0 8-6 8z"/>
      <path class="ink" d="M262 20q5-4 9 0q4-4 9 0"/></svg>
      ${prev ? `<i class="tp-n p">${stageState(prev, ci - 1).st === 'done' ? I('check') : prev.level === cur.level ? prev.n : CEFR[prev.level].replace(/^\D+ /, '')}</i>` : ''}${next ? `<i class="tp-n x">${next.level === cur.level ? next.n : CEFR[next.level].replace(/^\D+ /, '')}</i>` : ''}
      <span class="tp-pic">${stagePic(cur)}</span></div>
    <div class="tp-b"><span class="lvmeta">${lvBadge(cur.level)}<span>Chặng ${cur.n}</span></span><h2 data-c>${esc(stageTitle(cur))}</h2>
      <span class="pdots" role="img" aria-label="${q.done}/${q.total}">${Array.from({ length: q.total }, (_, j) => `<i class="${j < q.done ? 'on' : ''}"></i>`).join('')}</span></div>${I('right', 'chev-r')}</a>`;
}
/* chưa học gì: màn Hôm nay là lời mời, không phải danh sách việc */
const itemStarted = it => it.t === 'lesson' ? lessonStatus(it.id) === 'started' : it.t === 'pron' ? Object.keys(ST.pronScores || {}).some(k => k.startsWith(it.id + ':')) : it.t === 'hanzi' ? !!hzSet(it.id)?.chars.some(c => hzMem()[c.c]) : false;
const isFresh = () => !Object.values(ST.progress).some(p => p.status !== 'new') && ![ST.pronDone, ST.pronScores, ST.hz, ST.hanziDone].some(o => Object.keys(o || {}).length);
/* bài đang học dở (kể cả mở từ Thư viện) đứng đầu; đã chủ động đổi bài thì không đưa lại */
function planResume() {
  const plan = todayPlan(), p = ST.dayPlan, skip = p?.skip || [], t = dayKey();
  let i = plan.findIndex(it => !isDoneItem(it) && itemStarted(it));
  if (i < 0) {
    const x = Object.entries(ST.progress).filter(([id, s]) => s.status === 'started' && D.byId[id] && !skip.includes(id) && s.lastAt && daysBetween(s.lastAt, t) <= 14).sort((a, b) => String(b[1].lastAt).localeCompare(String(a[1].lastAt)))[0];
    if (x) { if (plan.length > 2) { const k = plan.map(isDoneItem).lastIndexOf(false); if (k >= 0) plan.splice(k, 1); } plan.unshift({ t: 'lesson', id: x[0] }); save(); i = 0; }
  }
  return { plan, fi: i >= 0 ? i : plan.findIndex(it => !isDoneItem(it) && itemInfo(it)), going: i >= 0 };
}
/* một mục ở trang Hôm nay: tiêu đề, lối xem hết, một thẻ nhỏ */
const pickHTML = (title, all, href, img, body) => `<div class="sech"><h2>${title}</h2><a class="link" href="${all}">Xem tất cả</a></div><a class="card tnews" href="${href}"><div class="thumb" data-s="news"><img src="${esc(img)}" alt=""><span class="ph"></span></div><span>${body}</span></a>`;
function filmPickHTML() {
  const e = filmsForYou(1)[0]; if (!e) return '';
  return `<section>${pickHTML('Phim ngắn', '#/library?s=film', '#/film/' + encodeURIComponent(e.id), imgFor(e, true), `<b data-c>${esc(e.title)}</b>${P.han ? `<span class="tvi" data-c>${esc(e.title_vi || '')}</span>` : ''}<small class="lvmeta">${lvBadge(e.level)}<span>${fmtMin(e.duration_sec)}</span></small>`)}</section>`;
}
function viewToday(V) {
  const nm = ST.profile.name, d = new Date();
  const { plan, fi, going } = planResume(), fresh = isFresh();
  const mins = Math.floor((ST.dayLog[dayKey()]?.sec || 0) / 60), target = ST.schedule.minutesPerDay;
  const first = plan[fi], finfo = first && itemInfo(first);
  const cs = cardStats(), rsk = reviewStreak();
  const lu = ST.pendingLevelUp, rs = resurfaceDue(), prevMaterial = lessonsDone().length > 0;
  const stg = ST.roadmap?.stages || [], ci = currentStageIndex(), cur = stg[ci];
  const rest = plan.map((it, i) => i === fi ? '' : todayRow(it, i)).join('');
  const why = first?.t === 'pron' && P.han ? 'Cùng một âm, đổi thanh là ra từ khác. Nghe quen bốn thanh điệu trước, các bài sau sẽ dễ hơn.' : 'Nghe một bài ngắn, rồi nói theo từng câu. App chỉ ra từ cần sửa.';
  V.innerHTML = `<div class="wrap today">
    <header class="greet"><div><h1>${nm ? `Chào <span data-c>${esc(nm)}</span>` : 'Chào bạn'}</h1><p class="muted">${WD[d.getDay()]}, ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}</p></div>${dayDial(mins, target)}</header>
    ${!D.index.length ? `<div class="empty"><b>Chưa tải được thư viện bài</b>Kiểm tra mạng rồi mở lại app.</div>` : ''}
    ${lu ? `<a class="card rowcard" href="#/review/levelup">${PIC('review')}<b>Ôn cuối cấp ${CEFR[lu.from]}</b>${I('right', 'chev-r')}</a>` : ''}
    ${plan.length ? `<section class="card tcard" aria-label="Hôm nay">
      ${finfo ? `<h2>${fresh ? 'Buổi học đầu tiên' : going ? 'Đang học dở' : 'Bài tiếp theo'}</h2>${fresh ? `<p class="twhy">${why}</p>` : ''}
      <div class="tlist">${todayRow(first, fi)}</div>
      <a class="btn block lg" href="${finfo.href}">${I('play')}${going ? 'Học tiếp' : 'Bắt đầu'}</a>
      <div class="talt"><button class="link" data-swap="${fi}">Chọn bài khác</button>${fresh && D.placement?.shadowing?.length && !ST.profile.placementAt ? '<a class="link" href="#/placement">Kiểm tra trình độ</a>' : ''}</div>` : `<p class="tdone">${PIC('today')}<b>Đã hoàn thành bài hôm nay</b></p>`}
      ${rest ? `${finfo ? `<h3 class="tnext">Hôm nay còn</h3>` : ''}<div class="tlist">${rest}</div>` : ''}
    </section>` : D.index.length ? '<div class="empty"><b>Bạn đã hoàn thành lộ trình</b><a class="link" href="#/library">Mở Thư viện</a></div>' : ''}
    ${cs.total ? `<section class="card rvcard">
      <div class="rv-art">${DECK_SVG}</div>
      <div class="rv-body"><h2>Củng cố từ vựng</h2>
        <p class="rv-big">${cs.due ? `<b>${cs.due}</b><span>cụm cần ôn</span>` : '<span>Hôm nay đã ôn xong</span>'}</p>
        ${rsk ? `<p class="rv-streak">${I('flame', 'flame')}${rsk} ngày liên tiếp</p>` : ''}</div>
      ${cs.due ? `<a class="btn sec block rv-cta" href="${prevMaterial ? '#/review/mix' : '#/notebook/review'}">Ôn ${cs.due} cụm</a>` : rs ? `<a class="btn sec block rv-cta" href="#/review/resurface">Ôn tổng hợp sau ${rs} bài</a>` : ''}
    </section>` : ''}
    ${cur && ST.schedule.mode !== 'free' ? `<section><div class="sech"><h2>Lộ trình</h2></div>${pathCard(cur, ci, stg)}</section>` : ST.schedule.mode === 'free' ? `<section><div class="sech"><h2>Gợi ý cho bạn</h2></div><div class="card tcard"><div class="tlist">${suggestions(3).map(e => itemRow({ t: 'lesson', id: e.id })).join('')}</div></div></section>` : ''}
    ${P.news && !fresh ? '<div id="today-news"></div>' : ''}
    ${fresh ? '' : filmPickHTML()}
  </div>`;
  V.onclick = e => { const sw = e.target.closest('[data-swap]'); if (sw) { e.preventDefault(); swapSheet(+sw.dataset.swap); } };
  fillTodayNews();
}
function swapAlternatives(idx) {
  const plan = ST.dayPlan?.items || []; const cur = plan[idx]; if (!cur) return [];
  const m = D.byId[cur.id], lv = m?.level || ST.profile.level, inPlan = new Set(plan.map(x => x.id));
  const ok = e => e.id !== cur.id && !inPlan.has(e.id) && lessonStatus(e.id) !== 'done';
  const stage = (ST.roadmap?.stages || []).find(s => s.items.some(it => it.t === cur.t && it.id === cur.id));
  const a = stage ? stage.items.filter(it => it.t === 'lesson').map(it => D.byId[it.id]).filter(e => e && ok(e)) : [];
  const b = D.index.filter(e => e.level === lv && ok(e));
  const out = uniq([...a, ...b.filter(e => e.strand !== m?.strand), ...b]);
  return out.slice(0, 5);
}
function replacePlanItem(idx, id) { const p = ST.dayPlan; if (!p?.items?.[idx]) return; (p.skip = p.skip || []).push(p.items[idx].id); p.items[idx] = { t: 'lesson', id }; save(); }
function swapSheet(idx) {
  const alts = swapAlternatives(idx); const it = ST.dayPlan?.items?.[idx], cur = it && itemInfo(it);
  const box = openPop(null, `${sheetHead('Chọn bài khác')}
    ${cur ? `<p class="small muted" data-c>${trStr('Thay cho')} “${esc(cur.title)}”</p>` : ''}
    <div class="tlist swaplist">${alts.map(e => `<button class="titem" data-pick="${esc(e.id)}">${thumbHTML(e, { done: false })}<span><b>${esc(e.title)}</b>${viName({ meta: e })}<small class="lvmeta">${lvBadge(e.level)}<span>${itemMinutes({ t: 'lesson', id: e.id })} phút</span></small></span>${I('right', 'chev-r')}</button>`).join('') || '<p class="muted small">Không còn bài khác cùng trình độ.</p>'}</div>
    <a class="btn sec block" href="#/library?swap=${idx}">Chọn từ thư viện</a>`, { sheet: true, label: 'Chọn bài khác' });
  box.onclick = e => { const p = e.target.closest('[data-pick]'); if (!p) return; replacePlanItem(idx, p.dataset.pick); closeLayer(); toast('Đã đổi bài.'); if (VIEW === 'today') viewToday($('#view')); };
  i18nApply(box);
}

/* ---------- Thư viện: compact dropdown filters ---------- */
/* tìm không cần dấu; tiếng Trung tìm được bằng pinyin, viết liền hay cách đều được */
const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
function libMatches() {
  const q = fold(LIB.q.trim()), qp = q.replace(/\s+/g, ''); const ul = lvlN(ST.profile.level);
  const src = LIB.strand === 'film' ? D.films : q && !LIB.strand ? D.index.concat(D.films) : D.index;
  return src.slice().sort((a, b) => { const da = Math.abs(lvlN(a.level) - ul), db = Math.abs(lvlN(b.level) - ul); return da - db || (lvlN(b.level) <= ul) - (lvlN(a.level) <= ul) || a._ord - b._ord; }).filter(e => {
    if (LIB.strand && e.strand !== LIB.strand) return false;
    if (LIB.strand === 'film') e._hit = null;
    if (LIB.level && e.level !== LIB.level) return false;
    if (LIB.fam && LIB.strand !== 'film' && e.family !== LIB.fam) return false;
    if (LIB.len) { const s = e.duration_sec || 0; if (LIB.len === 's' && s >= 60) return false; if (LIB.len === 'm' && (s < 60 || s > 180)) return false; if (LIB.len === 'l' && s <= 180) return false; }
    if (q) { const hay = fold([e.title, e.title_vi, e.topic, e.summary_vi].join(' ')); if (P.han && e._py == null) e._py = fold(pyOf(e.title)).replace(/\s+/g, ''); const py = w => P.han && qp.length > 1 && fold(pyOf(w)).replace(/\s+/g, '').includes(qp); const hit = hay.includes(q) || P.han && qp.length > 1 && e._py.includes(qp); const ph = (phraseIndex?.[e.id] || []).find(w => fold(w).includes(q) || py(w)); e._hit = !hit && ph ? ph : null; if (!hit && !ph) return false; } else e._hit = null;
    return true;
  });
}
function lcardHTML(e) {
  if (e.kind === 'film') return filmLcardHTML(e);
  const tagAttr = LIB.swap != null ? `data-pick="${esc(e.id)}"` : '';
  return `<a class="lcard" href="#/lesson/${encodeURIComponent(e.id)}" ${tagAttr}>${thumbHTML(e)}<span><h3>${esc(e.title)}</h3><p class="vi">${esc(e.title_vi)}</p>
    <p class="lvmeta">${lvBadge(e.level)}<span>${fmtMin(e.duration_sec)}</span>${lessonStatus(e.id) === 'started' ? '<span class="on">Đang học</span>' : ''}</p>${e._hit ? `<span class="hit">Cụm: ${esc(e._hit)}</span>` : ''}</span></a>`;
}
const LIB_LABELS = {
  strand: { '': 'Chủ đề', ...Object.fromEntries(STRANDS.map(s => [s.id, s.name])) },
  level: { '': 'Trình độ', ...Object.fromEntries(LEVELS.map(l => [l, CEFR[l]])) },
  fam: { '': 'Loại bài', vocab: 'Từ vựng', pattern: 'Mẫu câu', scene: 'Tình huống', story: 'Chuyện kể' },
  len: { '': 'Độ dài', s: 'Dưới 1 phút', m: '1–3 phút', l: 'Trên 3 phút' }
};
/* đổi một bộ lọc mà hết bài thì tự bỏ bộ lọc cũ cản đường, giữ lại cái vừa chọn */
function libRelax(keep) { for (const k of ['len', 'fam', 'strand', 'level']) { if (k === keep || !LIB[k]) continue; if (libMatches().length) return; LIB[k] = ''; } }
/* chủ đề xếp lưới 4 × 2, luôn đứng yên một chỗ; danh sách và bộ lọc nằm ngay dưới */
const LIB_TOPICS = ['film', 'song', 'life', 'work', 'news', 'talk', 'drama', 'rhythm'];
const libOn = () => !!(LIB.strand || LIB.level || LIB.fam || LIB.len || LIB.q.trim());
function libPaint() {
  $$('.topic').forEach(b => b.setAttribute('aria-pressed', String(LIB.strand === b.dataset.topic)));
  const keys = ['level', 'len', ...(P.han && LIB.strand !== 'film' && D.index.some(e => e.family) ? ['fam'] : [])];
  $('#lib-bar').innerHTML = keys.map(k => `<button class="fdd ${LIB[k] ? 'on' : ''}" data-drop="${k}" aria-haspopup="true"><span>${k === 'level' && LIB[k] ? CEFR[LIB[k]] : esc(LIB_LABELS[k][LIB[k]])}</span>${I('chev', 'ic-s')}</button>`).join('');
  drawLibGrid(); i18nApply($('#view'));
}
function viewLibrary(V, seg, q = {}) {
  LIB.swap = q.swap != null && q.swap !== '' ? +q.swap : null;
  if (q.s === 'pron') { location.replace(P.han ? '#/sound/pron' : '#/roadmap/pron'); return; }
  if (q.s && LIB_LABELS.strand[q.s]) { LIB.level = LIB.len = LIB.fam = LIB.q = ''; LIB.strand = q.s; try { history.replaceState(history.state, '', '#/library' + (LIB.swap != null ? '?swap=' + LIB.swap : '')); } catch { } }
  V.innerHTML = `<div class="wrap">
    ${LIB.swap != null ? `<div class="swapbanner">${I('swap')}<span>Chọn bài thay cho hôm nay</span><a class="link" href="#/today">Hủy</a></div>` : ''}
    <div class="page-h"><h1>Thư viện</h1></div>
    <label class="search full">${I('search')}<input class="input" id="lib-q" type="search" placeholder="Tìm bài, cụm từ…" value="${esc(LIB.q)}" aria-label="Tìm bài, cụm từ"></label>
    <div class="topics" role="group" aria-label="Chủ đề">${LIB_TOPICS.filter(k => (k === 'film' ? D.films : D.index).some(e => e.strand === k)).map(k => `<button class="topic" data-topic="${k}" aria-pressed="false">${PIC(k)}<span>${esc(LIB_LABELS.strand[k])}</span></button>`).join('')}</div>
    <div class="lib-h"><h2 id="lib-title"></h2><span class="count" id="lib-count"></span><button class="link" data-clearf id="lib-all">Xem tất cả</button></div>
    <div class="fbar" id="lib-bar"></div>
    <div class="grid" id="lib-grid"></div></div>`;
  libPaint();
  const qi = $('#lib-q');
  qi.addEventListener('input', () => { LIB.q = qi.value; if (LIB.q.trim() && LIB.swap == null) LIB.strand = ''; if (LIB.q.trim().length >= 2) buildPhraseIndex(); libPaint(); });
  V.onclick = e => {
    const pk = e.target.closest('[data-pick]');
    if (pk && LIB.swap != null) { e.preventDefault(); replacePlanItem(LIB.swap, pk.dataset.pick); LIB.swap = null; toast('Đã đổi bài.'); location.hash = '#/today'; return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.topic) { LIB.strand = LIB.strand === d.topic ? '' : d.topic; if (LIB.strand === 'film') LIB.fam = ''; if (LIB.strand) LIB.q = qi.value = ''; libRelax('strand'); libPaint(); return; }
    if (d.clearf != null) { LIB.level = LIB.len = LIB.fam = LIB.strand = LIB.q = qi.value = ''; libPaint(); return; }
    if (d.drop) {
      const key = d.drop, src = LIB.strand === 'film' ? D.films : D.index, any = f => src.some(e => f(e.duration_sec || 0));
      const has = key === 'len' ? { s: any(s => s < 60), m: any(s => s >= 60 && s <= 180), l: any(s => s > 180) } : null;
      const opts = Object.entries(LIB_LABELS[key]).filter(([k]) => !k || (has ? has[k] : key !== 'level' || src.some(e => e.level === k)));
      const box = openPop(b, opts.map(([k, n]) => `<button class="opt" role="menuitemradio" aria-checked="${LIB[key] === k}" data-v="${k}">${k ? (key === 'level' ? `${lvBadge(k)} <span style="margin-left:6px">${esc(lvName(k))}</span>` : esc(n)) : 'Tất cả'}</button>`).join(''), { below: true });
      box.onclick = ev => { const o = ev.target.closest('[data-v]'); if (!o) return; LIB[key] = o.dataset.v; libRelax(key); closeLayer(); libPaint(); };
      i18nApply(box);
    }
  };
}

/* ---------- Tin mới: online newspaper ---------- */
const SECTIONS = { money: 'Kinh tế', economy: 'Kinh tế', business: 'Kinh tế', finance: 'Kinh tế', tech: 'Công nghệ', tech_ai: 'Công nghệ', ai: 'Công nghệ', technology: 'Công nghệ', work: 'Việc làm', jobs: 'Việc làm', career: 'Việc làm', hr: 'Việc làm', health: 'Sức khỏe', environment: 'Môi trường', climate: 'Môi trường', society: 'Xã hội', culture: 'Văn hóa', family: 'Đời sống', life: 'Đời sống', lifestyle: 'Đời sống', education: 'Giáo dục', vietnam: 'Việt Nam', world: 'Thế giới', science: 'Khoa học', travel: 'Du lịch', city: 'Đô thị' };
const sectionOf = m => SECTIONS[String(m.topic || '').toLowerCase()] || 'Thời sự';
const secTag = m => SECTIONS[String(m.topic || '').toLowerCase()] ? `<span class="nsec">${esc(sectionOf(m))}</span>` : '';
const headVi = m => m.headline_vi || m._doc?.headline_vi || m.title_vi || '';
const sapoVi = m => m.sapo_vi || m._doc?.sapo_vi || m.summary_vi || '';
/* English lede: sapo_en, else the first one or two sentences of part 1 */
function ledeEn(m) {
  const d = m._doc || m; if (d.sapo_en || m.sapo_en) return String(d.sapo_en || m.sapo_en);
  const ss = ((d.parts || [])[0]?.sentences || []).map(x => String(x?.en || '')).filter(Boolean); if (!ss.length) return '';
  return ss[0].split(/\s+/).length < 18 && ss[1] ? ss[0] + ' ' + ss[1] : ss[0];
}
const newsVi = () => !!prefs().showVi;
function fullDate(k) { const [y, mo, d] = k.split('-').map(Number); return `${WD[new Date(y, mo - 1, d).getDay()]}, ${pad2(d)}/${pad2(mo)}/${y}`; }
function storyMeta(m) { return `<span class="smeta">${lvBadge(m.level)}<span>${fmtMin(m.duration_sec)}</span>${lessonStatus(m.id) === 'done' ? '<span class="okt">Đã học</span>' : ''}</span>`; }
async function viewNews(V) {
  const today = dayKey();
  V.innerHTML = `<div class="wrap paper"><header class="masthead"><p class="mh-date">${fullDate(today)}</p><h1>Tin mới</h1><p class="mh-sub">Thời sự mỗi ngày, bằng tiếng Anh</p></header><div id="news-body"><div class="nskel"></div><div class="nskel"></div></div></div>`;
  await loadNews();
  if (VIEW !== 'news') return;
  const body = $('#news-body'); if (!body) return;
  const all = D.news;
  if (!all.length) {
    body.innerHTML = `<div class="nempty">${PIC('news', 'xl')}<b>Chưa có tin</b><p class="muted">Tin mới lên mỗi sáng.</p><a class="btn sec" href="#/library">Mở Thư viện</a></div>`;
    i18nApply(body); return;
  }
  const lvls = [['', 'Tất cả'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1']];
  const list = all.filter(m => !NEWSF.lv || (NEWSF.lv === 'C1' ? /^C/.test(m.cefr) : m.cefr === NEWSF.lv));
  const lead = list[0]; const rest = list.slice(1);
  const groups = {}; rest.forEach(m => (groups[m.date] = groups[m.date] || []).push(m));
  const ready = lvlN(ST.profile.level) >= 2;
  const vi = newsVi();
  body.innerHTML = `<div class="nfilters" role="group" aria-label="Trình độ">${lvls.map(([k, n]) => `<button class="ntab" data-nl="${k}" aria-pressed="${NEWSF.lv === k}">${n}</button>`).join('')}<span class="spacer"></span><button class="ib ntx" data-nvi aria-pressed="${vi}" aria-label="Hiện bản dịch tiếng Việt" title="Hiện bản dịch tiếng Việt">${I('translate')}</button></div>
    ${ready ? '' : `<div class="ninfo">${I('bulb')}<span>Tin viết cho trình độ B1 trở lên. Thấy khó, bạn bật bản dịch và nghe 0.75x.</span></div>`}
    ${lead ? `<a class="lead" href="#/news/${encodeURIComponent(lead.id)}"><div class="thumb" data-s="news"><img src="${esc(imgFor(lead))}" alt=""><span class="ph">${esc(lead.title)}</span></div>
      ${secTag(lead)}<h2 class="hl" lang="en" data-c>${esc(lead.title)}</h2>${vi && headVi(lead) ? `<p class="vi nvi">${esc(headVi(lead))}</p>` : ''}${ledeEn(lead) ? `<p class="sapo" lang="en" data-c>${esc(ledeEn(lead))}</p>` : ''}${vi && sapoVi(lead) ? `<p class="vi nvi">${esc(sapoVi(lead))}</p>` : ''}${storyMeta(lead)}</a>` : '<div class="empty"><b>Chưa có tin ở trình độ này</b></div>'}
    ${Object.keys(groups).sort().reverse().map(k => `<h3 class="dayrule"><span>${esc(dateLabel(k))}</span></h3><div class="stories">${groups[k].map(m => `<a class="story" href="#/news/${encodeURIComponent(m.id)}"><span class="sbody">${secTag(m)}<h4 lang="en" data-c>${esc(m.title)}</h4>${vi && headVi(m) ? `<p class="vi nvi">${esc(headVi(m))}</p>` : ''}${storyMeta(m)}</span><span class="thumb sthumb" data-s="news"><img src="${esc(imgFor(m))}" alt="" loading="lazy"><span class="ph"></span></span></a>`).join('')}</div>`).join('')}`;
  body.onclick = e => { if (e.target.closest('[data-nvi]')) { prefs().showVi = !newsVi(); save(); viewNews(V); return; } const b = e.target.closest('[data-nl]'); if (b) { NEWSF.lv = b.dataset.nl; viewNews(V); } };
  i18nApply(body);
}
function newsHeadHTML(L, meta) {
  const m = D.newsById[L.id] || meta, vi = LV.showVi, lede = ledeEn(m);
  return `<header class="nhead"><p class="nsec">${esc(sectionOf(m))} · ${esc(fullDate(m.date || dayKey()))}</p>
    <h1 class="hl" lang="en" data-c>${esc(L.title)}</h1>${vi && headVi(m) ? `<p class="vi nvi">${esc(headVi(m))}</p>` : ''}
    ${lede ? `<p class="sapo" lang="en" data-c>${esc(lede)}</p>` : ''}${vi && sapoVi(m) ? `<p class="vi nvi">${esc(sapoVi(m))}</p>` : ''}
    <p class="byline"><span>Ban biên tập VocabGo</span>${lvBadge(L.level)}</p>${listenPillHTML(m.duration_sec)}</header>`;
}
async function fillTodayNews() {
  const slot = $('#today-news'); if (!slot) return;
  const list = await loadNews(); const el = $('#today-news'); if (!el || !list?.length) return;
  const m = list[0];
  el.innerHTML = pickHTML('Tin mới', '#/news', '#/news/' + encodeURIComponent(m.id), imgFor(m, true), `<b lang="en" data-c>${esc(m.title)}</b><small class="lvmeta">${lvBadge(m.level)}<span>${fmtMin(m.duration_sec)}</span></small>`);
  i18nApply(el);
}
