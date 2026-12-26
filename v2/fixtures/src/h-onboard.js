
/* ================= onboarding v3: chào → ngôn ngữ → tên → trình độ → mục tiêu + phút → lộ trình =================
   Hàm cùng tên ở đây đè bản cũ trong e-round2.js. Cần: PACKS, P, TARGET, switchTarget (a1-packs.js); tranh art/hello.svg đã xuất ra img/ui.
   #/welcome/0 chào · 1 ngôn ngữ · 2 tên · 3 trình độ · 4 mục tiêu · 5 sẵn sàng · skip = lưu mặc định rồi vào app */
/* tranh xuất sẵn từ art/hello.svg (Safari vẽ bộ lọc SVG bị mờ); ART_HI là riêng cô gái đang chào */
const ART_HELLO = '<img src="img/ui/hello.webp" width="1200" height="1080" alt="">', ART_HI = '<img src="img/ui/hi.webp" width="522" height="630" alt="">';
Object.assign(ICONS, {
  obScore: '<path d="M18.9 7.2A8.5 8.5 0 1 0 20.5 12"/><path d="M8.2 12.2l2.9 2.9 5.4-6"/>' + acc(18.9, 7.2),
  obAgain: '<path d="M4.5 9.5A8 8 0 0 1 18.6 7.6M19.5 14.5A8 8 0 0 1 5.4 16.4"/><path d="M19 3.8v4h-4M5 20.2v-4h4"/>' + acc(12, 12)
});
const OB_LAST = 4, OB_READY = 5;
const OB_FEATS = [['headphones', 'Nghe', 1], ['mic', 'Nói theo', 2], ['obScore', 'Chấm điểm', 3], ['obAgain', 'Ôn lại', 4], ['news', 'Đọc tin', 5]];
const OB_GOALS = [['work', 'work', 'Công việc', 1], ['travel', 'travel', 'Du lịch', 3], ['news', 'news', 'Thời sự', 4], ['pron', 'pron', 'Phát âm', 2]];
const OB_MINS = [10, 15, 20, 30];
/* câu mẫu (bậc "Chưa biết gì" không có câu): người học tự thấy mình hiểu tới đâu, không phải đoán theo tên bậc. Gói mới có thể khai `sample` ngay trong levels */
const OB_SAMPLES = {
  en: { L1: 'I drink coffee every day.', L2: 'I went to the market yesterday.', L3: 'I’ve worked here for years.', L4: 'The meeting got moved up.', L5: 'That’s easier said than done.', L6: 'I wouldn’t read too much into it.' },
  zh: { L2: '你想喝什么？', L3: '我把手机忘在家里了。', L4: '虽然下雨，我们还是决定去。' }
};
const OB_HELLO = { en: n => n ? `Hi, ${n}!` : 'Hi!', zh: n => n ? `你好，${n}！` : '你好！' };
/* vệt màu nước: hai lớp lệch nhau, không dùng filter nên nhẹ máy */
const obWash = n => `<svg class="ob-wash w${n}" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 14C20 3 43 3 53 12c9 9 9 29 2 39-9 10-32 12-43 4C1 46 1 25 10 14z"/><path d="M13 11c12-7 30-6 39 5 8 11 6 27-3 36-11 8-27 7-36-1C4 41 4 20 13 11z"/></svg>`;
const obPic = (inner, n) => `<span class="ob-pic">${obWash(n)}${inner}</span>`;
const obTick = () => `<span class="ob-tick">${I('check')}</span>`;
/* mặt đồng hồ tô đúng số phút */
function obClock(m) {
  const a = m / 60 * 2 * Math.PI, x = 20 + 15 * Math.sin(a), y = 20 - 15 * Math.cos(a);
  return `<svg class="ob-clock" viewBox="0 0 40 40" aria-hidden="true"><path class="sl" d="M20 20V5A15 15 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}z"/><circle cx="20" cy="20" r="17"/><path d="M20 5V20L${x.toFixed(1)} ${y.toFixed(1)}"/></svg>`;
}
/* đường lộ trình vẽ tay, mỗi bậc một chặng */
function obMap() {
  const n = LEVELS.length, me = LEVELS.indexOf(ST.profile.level);
  const pt = t => [32 + t * 286, 192 - t * 134 + Math.sin(t * Math.PI * 3) * 15];
  const line = (t0, t1) => { let d = ''; for (let i = 0; i <= 40; i++) { const [x, y] = pt(t0 + (t1 - t0) * i / 40); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
  const nodes = LEVELS.map((lv, i) => {
    const [x, y] = pt(i / (n - 1)), st = i < me ? 'past' : i === me ? 'here' : 'next';
    return `<g class="nd ${st}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${st === 'here' ? 21 : 16}"/><text x="${x.toFixed(1)}" y="${(y + (st === 'here' ? 5 : 4.2)).toFixed(1)}">${esc(CEFR[lv].replace(/^\D+ /, ''))}</text></g>`;
  }).join('');
  const [hx, hy] = pt(me / (n - 1)), [ex, ey] = pt(1);
  const atEnd = me === n - 1;
  return `<svg class="ob-map" viewBox="0 0 350 226" role="img" aria-label="Lộ trình của bạn"><path class="road" d="${line(0, 1)}"/><path class="dash" d="${line(0, 1)}"/><path class="walk" pathLength="1" d="${line(me / (n - 1), 1)}"/>
    ${atEnd ? '' : `<path class="pole" d="M${ex.toFixed(1)} ${(ey - 16).toFixed(1)}v-30"/><path class="flag" d="M${ex.toFixed(1)} ${(ey - 46).toFixed(1)}l-22 7 22 8z"/>`}
    ${nodes}<text class="you" x="${clamp(hx, 47, 303).toFixed(1)}" y="${(hy - 29).toFixed(1)}">Bạn ở đây</text></svg>`;
}
/* màu theo tiếng đang chọn (xem trước ngay ở bước 1) */
function obPaint(code) {
  if (document.documentElement.dataset.target === code) return;
  document.documentElement.dataset.target = code; applyTheme();
}
/* ngăn xếp bước đã đi, để nút Quay lại không làm lặp lịch sử trình duyệt */
const OB_TRAIL = [];

function viewWelcome(V, seg) {
  if (seg[0] === 'skip') { if (!ST.onboarded) finishOnboarding(); location.replace('#/today'); return; }
  let st = clamp(parseInt(seg[0], 10) || 0, 0, OB_READY);
  if (st === OB_READY && !ST.onboarded) st = OB_LAST;
  const same = OB_TRAIL[OB_TRAIL.length - 1] === st;
  if (OB_TRAIL[OB_TRAIL.length - 2] === st) OB_TRAIL.pop(); else if (!same) OB_TRAIL.push(st);
  OB.step = st;
  if (!OB.sched) {
    OB.sched = { minutesPerDay: ST.schedule.minutesPerDay }; OB.name = ST.profile.name || ''; OB.goals = [...(ST.profile.goals || [])];
    OB.level = ST.onboarded ? ST.profile.level : null; OB.target = TARGET; OB.mode = ST.schedule.mode;
    if (!ST.onboarded) { try { const d = JSON.parse(sessionStorage.getItem('vg2.ob') || 'null'); if (d) { OB.name = d.name || OB.name; OB.goals = d.goals || OB.goals; OB.sched.minutesPerDay = d.min || OB.sched.minutesPerDay; if (d.target === TARGET && LEVELS.includes(d.level)) OB.level = d.level; } } catch { } }
  }
  if (!OB.target) OB.target = TARGET;
  obPaint(st === 1 ? OB.target : TARGET);
  onLeave(() => obPaint(TARGET));

  if (st === 0) {
    V.innerHTML = `<div class="ob ob-hi">
      <div class="ob-hi-top"><button class="btn ghost ob-skip" data-ob="skip">Bỏ qua</button></div>
      <div class="ob-art">${ART_HELLO}</div>
      <div class="ob-name">${markSVG()}<div><h1 data-c>VocabGo</h1><p>Luyện nói, mỗi ngày một chút</p></div></div>
      <ul class="ob-feats">${OB_FEATS.map(([ic, t, w]) => `<li>${obPic(I(ic), w)}<span>${t}</span></li>`).join('')}</ul>
      <div class="ob-foot"><button class="btn lg block" data-ob="next">Bắt đầu</button></div></div>`;
    bindOb(V); return;
  }
  if (st === OB_READY) {
    ensureRoadmap();
    const at = currentStageIndex(), flat = roadmapFlat(), nm = esc(ST.profile.name || '');
    const first = flat.find(it => it.t === 'lesson' && it.si >= at && !itemDone(it)) || flat.find(it => it.t === 'lesson');
    const info = first && itemInfo(first);
    V.innerHTML = `<div class="ob ob-ready">
      <h1>Đã sẵn sàng${nm ? `, <span data-c>${nm}</span>` : ''}</h1>
      <p class="ob-sub">${obClock(ST.schedule.minutesPerDay)}<span>${ST.schedule.minutesPerDay} phút mỗi ngày</span></p>
      <a class="ob-maplink" href="#/roadmap" aria-label="Xem lộ trình">${obMap()}<span class="link">Xem lộ trình${I('right')}</span></a>
      ${info && info.meta ? `<h2>Bài đầu tiên</h2><a class="ob-first" href="${esc(info.href)}">${thumbHTML(info.meta)}<span><b lang="${TARGET}" data-c>${esc(info.title)}</b>${viName(info)}<small>${fmtMin(info.meta.duration_sec)}</small></span></a>` : ''}
      <div class="ob-foot">${info ? `<a class="btn lg block" href="${esc(info.href)}">${I('play')}Học bài đầu tiên</a><a class="ob-later" href="#/today">Để sau</a>` : `<a class="btn lg block" href="#/today">Vào học</a>`}</div></div>`;
    return;
  }

  let body = '', next = 'Tiếp tục', off = false;
  if (st === 1) {
    const tongue = (l, t) => `<button class="ob-opt ob-tongue" data-tongue="${l}" aria-pressed="${LANG === l}" lang="${l}"><b data-c>${t}</b>${obTick()}</button>`;
    const packs = Object.values(PACKS), soon = packs.filter(k => !k.ready);
    body = `<h1>Bạn nói</h1><div class="ob-two ob-three">${LANGS.map(([l, t]) => tongue(l, t)).join('')}</div>
      <h2 class="h1">Bạn học</h2><div class="ob-two">${packs.filter(k => k.ready).map(k => `<button class="ob-opt ob-lang" data-learn="${k.code}" aria-pressed="${OB.target === k.code}">
        ${obPic(`<i lang="${k.code}" data-c>${k.glyph}</i>`, k.code === 'zh' ? 3 : 1)}<b lang="${k.code}" data-c>${k.name}</b>${LANG === k.code ? '' : `<small>${k.name_vi}</small>`}${obTick()}</button>`).join('')}</div>
      ${soon.length ? `<h3>Sắp có</h3><ul class="ob-soon">${soon.map(k => `<li lang="${k.code}" data-c><i>${k.glyph}</i><span>${k.name}</span></li>`).join('')}</ul>` : ''}`;
  } else if (st === 2) {
    body = `<div class="ob-greet"><div class="ob-who">${ART_HI}</div><p class="ob-bub" lang="${TARGET}" data-c><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M22 2L2 15l20 4"/></svg><span id="ob-hello">${esc((OB_HELLO[TARGET] || OB_HELLO.en)(OB.name))}</span></p></div>
      <h1><label for="ob-name">Tên của bạn là gì?</label></h1>
      <input class="input xl" id="ob-name" maxlength="24" autocomplete="given-name" enterkeyhint="next" placeholder="Tên của bạn" value="${esc(OB.name)}">`;
    next = OB.name ? 'Tiếp tục' : 'Để sau';
  } else if (st === 3) {
    const smp = OB_SAMPLES[TARGET] || {}, tr = OB.test, test = !!D.placement?.shadowing?.length;
    if (!OB.level && P.start === LEVELS[0]) OB.level = P.start; /* tiếng mới: chọn sẵn mục đầu */
    body = `<h1>Bạn hiểu đến câu nào?</h1>
      ${tr ? `<p class="ob-res">${I('check')}<span>Gợi ý cho bạn: <b data-c>${esc(CEFR[tr.level])}</b></span></p>` : ''}
      <div class="ob-levels">${(!OB.level || P.levels.some(x => x.level === OB.level) ? P.levels : [...P.levels, { level: OB.level }].sort((a, b) => lvlN(a.level) - lvlN(b.level))).map(c => { const s = c.sample || smp[c.level] || ''; return `<button class="ob-opt ob-lvl" data-lvl="${c.level}" aria-pressed="${OB.level === c.level}">
        <span class="ob-lv lv${lvlN(c.level) + 1}" data-c>${esc(CEFR[c.level]).replace(/^(\D+) /, '<small>$1</small>')}</span><span class="ob-ltx">${s ? `<b lang="${TARGET}" data-c>${esc(s)}</b>` : `<b>${c.none || ''}</b>`}<small>${esc(lvName(c.level))}</small></span>${obTick()}</button>`; }).join('')}</div>
      ${test ? `<a class="ob-test" href="#/placement">${I('mic')}<span>Kiểm tra trình độ</span><small>3 phút</small>${I('right')}</a>` : ''}`;
    off = !OB.level;
  } else {
    body = `<h1>Bạn học để làm gì?</h1><div class="ob-goals">${OB_GOALS.map(([id, ic, t, w]) => `<button class="ob-opt ob-goal" data-goal="${id}" aria-pressed="${OB.goals.includes(id)}">${obPic(I(ic), w)}<b>${t}</b>${obTick()}</button>`).join('')}</div>
      <h2 class="h1">Mỗi ngày bao nhiêu phút?</h2><div class="ob-mins">${OB_MINS.map(m => `<button class="ob-opt ob-min" data-min="${m}" aria-pressed="${OB.sched.minutesPerDay === m}" aria-label="${m} phút">${obClock(m)}<b>${m}</b></button>`).join('')}</div>`;
    next = 'Tạo lộ trình';
  }
  V.innerHTML = `<div class="ob ob-s${st}">
    <div class="ob-top"><button class="ib" data-ob="back" aria-label="Quay lại">${I('back')}</button><div class="dots-prog" role="img" aria-label="Bước ${st}/${OB_LAST}">${Array.from({ length: OB_LAST }, (_, i) => `<i class="${i + 1 === st ? 'on' : i + 1 < st ? 'done' : ''}"></i>`).join('')}</div><button class="btn ghost ob-skip" data-ob="skip">Bỏ qua</button></div>
    <div class="ob-body ${same ? '' : 'in'}">${body}</div>
    <div class="ob-foot"><button class="btn lg block" data-ob="${st === OB_LAST ? 'build' : 'next'}" ${off ? 'disabled' : ''}>${next}</button></div></div>`;
  bindOb(V);
}

function finishOnboarding() {
  const p = ST.profile;
  p.name = OB.name || p.name || '';
  const lv = OB.level || (ST.onboarded ? p.level : P.start);
  p.level = LEVELS.includes(lv) ? lv : LEVELS[0];
  p.goals = OB.goals;
  if (OB.test) Object.assign(p, { pronScore: OB.test.pron, weakSounds: OB.test.weak, placementAt: dayKey() });
  ST.schedule = { ...ST.schedule, minutesPerDay: OB.sched?.minutesPerDay || ST.schedule.minutesPerDay, mode: OB.mode };
  if (!ST.onboarded && p.level === LEVELS[0]) p.uiPrefs.showVi = true; /* người mới: bật sẵn bản dịch */
  try { sessionStorage.removeItem('vg2.ob'); } catch { }
  ST.onboarded = true; ST.roadmap = null; ST.dayPlan = null; ensureRoadmap(); save({ now: true });
}

/* cất tạm để tải lại trang giữa chừng không mất gì */
function obKeep() { if (ST.onboarded || !OB.sched) return; try { sessionStorage.setItem('vg2.ob', JSON.stringify({ name: OB.name, goals: OB.goals, min: OB.sched.minutesPerDay, level: OB.level, target: OB.target })); } catch { } }
function bindOb(V) {
  const nameIn = $('#ob-name'), main = $('.ob-foot .btn', V);
  /* sang tiếng khác: app nạp lại, nên cất tạm những gì đã nhập vào ST để switchTarget mang theo */
  const move = hash => { Object.assign(ST.profile, { name: OB.name || ST.profile.name, goals: OB.goals }); ST.schedule.minutesPerDay = OB.sched.minutesPerDay; switchTarget(OB.target, hash, ST.onboarded); };
  const next = () => { if (OB.step === 1) move('#/welcome/2'); else location.hash = '#/welcome/' + (OB.step + 1); };
  const press = (sel, on) => $$(sel, V).forEach(b => b.setAttribute('aria-pressed', String(!!on(b.dataset))));
  if (nameIn) {
    if (finePointer()) setTimeout(() => nameIn.focus({ preventScroll: true }), 60);
    nameIn.oninput = () => { OB.name = nameIn.value.trim(); obKeep(); $('#ob-hello').textContent = (OB_HELLO[TARGET] || OB_HELLO.en)(OB.name); main.textContent = OB.name ? 'Tiếp tục' : 'Để sau'; };
    nameIn.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); next(); } };
  }
  V.onclick = e => {
    setTimeout(obKeep, 0);
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.tongue) { if (d.tongue !== LANG) setLang(d.tongue); return; }
    if (d.learn) { OB.target = d.learn; press('[data-learn]', x => x.learn === OB.target); obPaint(OB.target); return; }
    if (d.lvl) { OB.level = d.lvl; press('[data-lvl]', x => x.lvl === OB.level); main.disabled = false; return; }
    if (d.goal) { OB.goals = OB.goals.includes(d.goal) ? OB.goals.filter(x => x !== d.goal) : [...OB.goals, d.goal]; press('[data-goal]', x => OB.goals.includes(x.goal)); return; }
    if (d.min) { OB.sched.minutesPerDay = +d.min; press('[data-min]', x => +x.min === OB.sched.minutesPerDay); return; }
    if (d.ob === 'next') return next();
    if (d.ob === 'back') { if (OB_TRAIL[OB_TRAIL.length - 2] === OB.step - 1) history.back(); else location.replace('#/welcome/' + (OB.step - 1)); return; }
    if (d.ob === 'build') { finishOnboarding(); location.replace('#/welcome/' + OB_READY); return; }
    if (d.ob === 'skip') { if (OB.step === 1 && OB.target !== TARGET) { move('#/welcome/skip'); return; } finishOnboarding(); OB_TRAIL.length = 0; go('#/today'); }
  };
}

i18nAdd({
  'Luyện nói, mỗi ngày một chút': 'Speak a little every day', 'Ôn lại': 'Review', 'Đọc tin': 'News',
  'Bạn nói': 'I speak', 'Bạn học': 'I’m learning', 'Sắp có': 'Coming soon', 'Tiếng Anh': 'English', 'Tiếng Trung': 'Chinese',
  'Tên của bạn là gì?': 'What’s your name?', 'Bạn hiểu đến câu nào?': 'How far can you follow?', 'Gợi ý cho bạn:': 'Suggested for you:', 'Kiểm tra nhanh': 'Quick test',
  'Giao tiếp cơ bản': 'Can get by', 
  'Chưa học bao giờ': 'Brand new', 'Biết cơ bản': 'Know a little', 'Nói được': 'Can hold a chat',
  'Bạn học để làm gì?': 'Why are you learning?', 'Mỗi ngày bao nhiêu phút?': 'Minutes a day?',
  'Đã sẵn sàng': 'All set', 'Xong rồi,': 'All set,', 'Lộ trình của bạn': 'Your roadmap', 'Bạn ở đây': 'You are here', 'Bài đầu tiên': 'First lesson', 'Vào học': 'Start learning'
}, [[/^(\d+) phút mỗi ngày$/, '$1 minutes a day']]);
