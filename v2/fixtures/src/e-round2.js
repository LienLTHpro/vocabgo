
/* ================= round 2: brand, themes, i18n, nav, onboarding, profile, Mentor AI, news ================= */
const MARK_T = __MARK__; let mkN = 0; const markSVG = () => MARK_T.replace(/mkg/g, 'mkg' + (++mkN));
const ART_WELCOME = __WELCOME__;
const ART_READY = __READY__;

Object.assign(ICONS, {
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="3"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/>' + acc(12, 12.6),
  travel: '<path d="M10.5 13.5L4 11l1.4-1.4 7 .6 3.9-3.9a2 2 0 0 1 2.8 2.8l-3.9 3.9.6 7L14.4 21l-2.5-6.5"/><path d="M7 17l-2 2"/>',
  news: '<rect x="3.5" y="4.5" width="14" height="15" rx="2.5"/><path d="M17.5 8.5h1.5a1.5 1.5 0 0 1 1.5 1.5v7.5a2 2 0 0 1-2 2H6"/><path d="M7 8.5h7M7 12h7M7 15.5h4"/>' + acc(19.6, 5.2),
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5z"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.8-.9 1.4-1.9-.5-1.2.3-2.4 1.6-2.4h1.8a3.7 3.7 0 0 0 3.7-3.7C20.5 7.4 16.7 3.5 12 3.5z"/><circle cx="8" cy="11" r="1.2" fill="currentColor"/><circle cx="11" cy="7.6" r="1.2" fill="currentColor"/><circle cx="15.2" cy="8.4" r="1.2" fill="currentColor"/>',
  level: '<path d="M5 19v-4M10 19v-8M15 19v-11M20 19V5"/>',
  shield: '<path d="M12 3.5l7 2.8v5.4c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.3z"/><path d="M9 12l2 2 4-4"/>',
  send: '<path d="M4.5 12L19.5 5l-4 14-3.6-5.4z"/><path d="M11.9 13.6L19.5 5"/>',
  more: '<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
});

/* ---------- themes (token swaps, see app.css) ---------- */
const THEMES = [
  { id: 'auto', name: 'Theo máy', sw: ['#FBF8F3', '#2952E3', '#16181C', '#6F8BFF'] },
  { id: 'light', name: 'Sáng', sw: ['#FBF8F3', '#2952E3', '#FF7A59', '#FFC94D'] },
  { id: 'dark', name: 'Tối', sw: ['#16181C', '#6F8BFF', '#FF8A6B', '#E5B84A'] },
  { id: 'ocean', name: 'Biển', sw: ['#F2F8F8', '#0E8A93', '#FF8A5B', '#8FD3D0'] },
  { id: 'sunset', name: 'Hoàng hôn', sw: ['#FFF6F0', '#E2603F', '#F4A62A', '#FFD3BF'] },
  { id: 'forest', name: 'Rừng', sw: ['#F5F7F1', '#3F7D5A', '#E8875B', '#C9DDB8'] }
];
function applyTheme() {
  let t = prefs().theme || 'light';
  if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  const m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--blue').trim() || '#2952E3');
}

/* ---------- i18n: Vietnamese is the source; dictionary + patterns for English ---------- */
let LANG = 'vi';
const EN = {};
const EN_RX = [];
const ZH = {}, ZH_RX = [];
function i18nZh(dict, rx) { Object.assign(ZH, dict); (rx || []).forEach(x => ZH_RX.push(x)); }
const LANGS = [['vi', 'Tiếng Việt'], ['en', 'English'], ['zh', '中文']];
const langOk = l => LANGS.some(x => x[0] === l) ? l : 'vi';
const htmlLang = () => LANG === 'zh' ? 'zh-Hans' : LANG;
function i18nAdd(dict, rx) { Object.assign(EN, dict); (rx || []).forEach(x => EN_RX.push(x)); }
const SKIP_I18N = 'script,style,textarea,[data-c],.tr-body,.big,.phr-row .w,.phx-head h3,.ex-txt,.fc .ans,.fc .ex,.words,.heard,.res-i .words,.item .t,.trick b,.nrow .w,.rrow p,.vi,.vi-l';
function trStr(s) {
  if (LANG === 'vi' || !s) return s;
  const dict = LANG === 'zh' ? ZH : EN, rxs = LANG === 'zh' ? ZH_RX : EN_RX;
  const k = s.replace(/\s+/g, ' ').trim(); if (!k || !/[À-ỹà-ỹ]|[A-Za-z]/.test(k)) return s;
  if (dict[k] != null) return s.replace(s.trim(), () => dict[k]);
  for (const [re, out] of rxs) { const m = k.match(re); if (m) { const v = typeof out === 'function' ? out(...m) : k.replace(re, out); if (v !== k) return s.replace(s.trim(), v); } }
  if (k.includes(' · ')) { const parts = k.split(' · '); const tp = parts.map(x => trStr(x)); if (tp.some((x, i) => x !== parts[i])) return s.replace(s.trim(), tp.join(' · ')); }
  return s;
}

function i18nApply(root) {
  if (LANG === 'vi' || !root) return;
  const doNode = n => {
    if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest(SKIP_I18N)) return; const v = trStr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || n.closest(SKIP_I18N)) return;
    ['aria-label', 'placeholder', 'title', 'alt'].forEach(a => { const v = n.getAttribute(a); if (v) { const w = trStr(v); if (w !== v) n.setAttribute(a, w); } });
    const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let x; while ((x = tw.nextNode())) {
      if (x.nodeType === 1) { if (x.matches(SKIP_I18N)) continue; ['aria-label', 'placeholder', 'title', 'alt'].forEach(a => { const v = x.getAttribute(a); if (v) { const w = trStr(v); if (w !== v) x.setAttribute(a, w); } }); continue; }
      const p = x.parentElement; if (!p || p.closest(SKIP_I18N)) continue;
      const v = trStr(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v;
    }
  };
  doNode(root);
}
const i18nObs = new MutationObserver(ms => {
  if (LANG === 'vi') return;
  for (const m of ms) {
    if (m.type === 'characterData') { const n = m.target, p = n.parentElement; if (p && !p.closest(SKIP_I18N)) { const v = trStr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } }
    else m.addedNodes.forEach(n => i18nApply(n));
  }
});
function setLang(l) {
  LANG = langOk(l); prefs().lang = LANG; save();
  document.documentElement.lang = htmlLang();
  route();
}

/* ---------- header + nav ---------- */
const NAV = [
  { id: 'today', label: 'Hôm nay', icon: 'today', pic: 'today' }, { id: 'roadmap', label: 'Lộ trình', icon: 'route', pic: 'route' }, { id: 'news', label: 'Tin mới', icon: 'news', pic: 'news' },
  { id: 'library', label: 'Thư viện', icon: 'library', pic: 'library' }, { id: 'notebook', label: 'Từ vựng', icon: 'notebook', pic: 'vocab' }
].filter(n => n.id !== 'news' || P.news);
if (P.han) NAV.splice(2, 0, { id: 'sound', label: 'Âm & chữ', icon: 'sound', pic: 'sound' });
function renderNav(cur) {
  const tb = $('#tabbar'); if (!tb) return;
  tb.innerHTML = NAV.map(n => `<a class="tab" href="#/${n.id}" ${cur === n.id ? 'aria-current="page"' : ''}>${cur === n.id ? PIC(n.pic) : I(n.icon)}<span>${n.label}</span></a>`).join('');
}
function renderHdr() {
  const el = $('#hdr-r'); if (!el) return;
  const sk = streak();
  el.innerHTML = `<button class="hlang" data-hlang aria-label="Đổi tiếng đang học">${I('globe')}<b data-c>${P.han ? '中' : P.code.toUpperCase()}</b></button><span class="hstreak ${sk ? '' : 'zero'}" title="Chuỗi ngày học" aria-label="Chuỗi ${sk} ngày">${I('flame', 'flame')}${sk ? `<b>${sk}</b>` : ''}</span>
    <a class="mebtn" href="#/me" aria-label="Cá nhân và cài đặt" ${VIEW === 'me' ? 'aria-current="page"' : ''}>${PIC('me')}</a>`;
  const bm = $('#brandmark'); if (bm && !bm.innerHTML) bm.innerHTML = markSVG();
}
document.addEventListener('click', e => { if (e.target.closest('[data-hlang]')) langSheet(); });
/* choose the language to learn */
function langSheet() {
  const box = openPop(null, `${sheetHead('Bạn học tiếng gì?')}<div class="opts-list">${Object.values(PACKS).map(k => `<button class="srow" data-tg="${k.code}" ${k.ready ? '' : 'disabled'}><span class="sic ${k.ready ? 'blue' : ''}" data-c><b>${k.glyph}</b></span><span class="sl">${k.name_vi}<small data-c>${k.name}</small></span><span class="sv">${k.code === TARGET ? I('check') : k.ready ? '' : 'Sắp có'}</span></button>`).join('')}</div>`, { sheet: true, label: 'Bạn học tiếng gì?' });
  box.addEventListener('click', e => { const b = e.target.closest('[data-tg]'); if (b && !b.disabled) { const c = b.dataset.tg; closeLayer(); setTimeout(() => switchTarget(c), 80); } });
}

/* ---------- onboarding ---------- */
const OB = { step: 0, name: '', goals: [], level: null, mode: 'roadmap', sched: null, test: null };
const GOALS = [
  { id: 'work', icon: 'work', name: 'Công việc', desc: 'Họp, thuyết trình, email' },
  { id: 'travel', icon: 'travel', name: 'Du lịch và đời sống', desc: 'Khách sạn, nhà hàng, giao tiếp' },
  { id: 'news', icon: 'news', name: 'Thời sự và bài nói', desc: 'Nghe tin, nghe bài nói' },
  { id: 'pron', icon: 'pron', name: 'Phát âm', desc: 'Âm cuối, nối từ, nhấn từ' }
];
const LEVEL_CARDS = [
  { level: 'L1', n: 1, name: 'Mới bắt đầu', cefr: 'A1–A2', desc: 'Hiểu câu ngắn, nói chậm' },
  { level: 'L3', n: 2, name: 'Giao tiếp cơ bản', cefr: 'B1', desc: 'Nói được việc hằng ngày' },
  { level: 'L4', n: 3, name: 'Khá', cefr: 'B2', desc: 'Theo được họp và bài nói' },
  { level: 'L5', n: 4, name: 'Tốt', cefr: 'C1', desc: 'Nghe tốc độ tự nhiên' }
];
const MINUTES = [[10, 'Nhẹ nhàng', 'Một bài ngắn'], [15, 'Vừa đủ', 'Một bài và ôn từ vựng'], [20, 'Chăm chỉ', 'Thêm phát âm'], [30, 'Tăng tốc', 'Hai bài mỗi ngày']];
function lvlBars(n) { return `<span class="lvbars">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}" style="height:${6 + i * 4}px"></i>`).join('')}</span>`; }
function viewWelcome(V, seg) {
  OB.step = seg[0] != null && seg[0] !== '' ? clamp(+seg[0] || 0, 0, 6) : 0;
  if (OB.step === 6 && !ST.onboarded) OB.step = 5;
  if (!OB.sched) { OB.sched = JSON.parse(JSON.stringify(ST.schedule)); if (!ST.onboarded) OB.sched.remind = !platform.inClaude; OB.name = OB.name || ST.profile.name; OB.level = OB.level || (ST.onboarded ? ST.profile.level : null); OB.goals = OB.goals.length ? OB.goals : (ST.profile.goals || []); }
  const st = OB.step, total = 5;
  const dots = st >= 1 && st <= total ? `<div class="dots-prog" aria-label="Bước ${st}/${total}">${Array.from({ length: total }, (_, i) => `<i class="${i + 1 === st ? 'on' : i + 1 < st ? 'done' : ''}"></i>`).join('')}</div>` : '';
  const top = st >= 1 && st <= total ? `<div class="onb-top fixedh"><button class="ib" data-ob="back" aria-label="Quay lại">${I('back')}</button>${dots}<button class="btn ghost sm" data-ob="skip">Bỏ qua</button></div>` : '';
  let body = '', foot = '';
  if (st === 0) {
    V.innerHTML = `<div class="welcome"><div class="wl-art">${ART_WELCOME}</div>
      <div class="wl-body"><div class="wl-brand"><span class="mark">${markSVG()}</span><b>VocabGo</b><span>Shadowing</span></div>
      <h1>Nói tiếng Anh tự tin hơn, mỗi ngày 15 phút.</h1>
      <p class="lead">Nghe người đọc chuẩn, nói theo từng câu. App chấm điểm và nhắc bạn ôn đúng lúc.</p>
      <p class="wl-feats"><span>${I('headphones')}Nghe</span><span>${I('mic')}Nói theo</span><span>${I('cards')}Nhớ lâu</span></p>
      <div class="wl-cta"><button class="btn lg block" data-ob="next">Bắt đầu${I('right')}</button>
      <button class="wl-skip" data-ob="skip">Tôi muốn vào thẳng app</button></div></div></div>`;
    bindOb(V); return;
  }
  if (st === 1) {
    body = `<div class="onb-ill">${I('user')}</div><h1>Chúng mình gọi bạn là gì?</h1><p class="lead">Tên chỉ dùng để chào bạn mỗi ngày.</p>
      <div class="onb-body"><input class="input xl" id="ob-name" autocomplete="given-name" placeholder="Tên của bạn" value="${esc(OB.name)}" aria-label="Tên bạn"></div>`;
    foot = `<button class="btn lg block" data-ob="next">Tiếp tục</button>`;
  } else if (st === 2) {
    body = `<div class="onb-ill">${I('flag')}</div><h1>${OB.name ? esc(OB.name) + ', bạn' : 'Bạn'} học tiếng Anh để làm gì?</h1><p class="lead">Chọn một hoặc nhiều. Gợi ý bài sẽ ưu tiên theo mục tiêu này.</p>
      <div class="onb-body pick">${GOALS.map(g => `<button class="pcard" data-goal="${g.id}" aria-pressed="${OB.goals.includes(g.id)}"><span class="pic">${I(g.icon)}</span><span><b>${g.name}</b><small>${g.desc}</small></span><span class="tick">${I('check')}</span></button>`).join('')}</div>`;
    foot = `<button class="btn lg block" data-ob="next" ${OB.goals.length ? '' : 'disabled'}>Tiếp tục</button>`;
  } else if (st === 3) {
    const tr = OB.test;
    body = `<div class="onb-ill">${I('level')}</div><h1>Tiếng Anh của bạn đang ở đâu?</h1><p class="lead">Chọn mức gần nhất, sau này đổi được.</p>
      <div class="onb-body pick">
        ${tr ? `<div class="pt-done">${I('check')}<span>Gợi ý từ giọng bạn: <b>${CEFR[tr.level]}</b> · Phát âm ${tr.pron}/100</span></div>` : ''}
        ${LEVEL_CARDS.map(c => `<button class="pcard" data-lvl="${c.level}" aria-pressed="${OB.level === c.level}"><span class="pic">${lvlBars(c.n)}</span><span><b>${c.name} ${lvBadge(c.level)}</b><small>${c.desc}</small></span><span class="tick">${I('check')}</span></button>`).join('')}
        <a class="pt-link" href="#/placement"><span class="pic sun">${I('mic')}</span><span><b>Kiểm tra trình độ · 3 phút</b><small>Nói theo vài câu, app gợi ý trình độ</small></span>${I('right')}</a>
      </div>`;
    foot = `<button class="btn lg block" data-ob="next" ${OB.level ? '' : 'disabled'}>Tiếp tục</button>`;
  } else if (st === 4) {
    body = `<div class="onb-ill">${I('clock')}</div><h1>Mỗi ngày bạn dành bao nhiêu phút?</h1><p class="lead">Ít mà đều đặn hiệu quả hơn nhiều mà bỏ dở.</p>
      <div class="onb-body mins">${MINUTES.map(([m, n, d]) => `<button class="mcard" data-min="${m}" aria-pressed="${OB.sched.minutesPerDay === m}"><b>${m}</b><span>phút</span><em>${n}</em><small>${d}</small></button>`).join('')}</div>`;
    foot = `<button class="btn lg block" data-ob="next">Tiếp tục</button>`;
  } else if (st === 5) {
    const s = OB.sched;
    const slots = [['morning', 'Sáng sớm', '06:30'], ['noon', 'Trưa', '12:15'], ['evening', 'Tối', '21:00'], ['any', 'Tùy hôm', '']];
    body = `<div class="onb-ill">${I('today')}</div><h1>Học vào lúc nào?</h1><p class="lead">Một khung giờ quen thuộc giúp giữ chuỗi ngày học.</p>
      <div class="onb-body">
        <div class="slotgrid">${slots.map(([k, n, tm]) => `<button class="slot" data-slot="${k}" data-tm="${tm}" aria-pressed="${s.slot === k}"><b>${n}</b><small>${tm || 'Linh hoạt'}</small></button>`).join('')}</div>
        ${platform.inClaude ? '' : `<label class="switch rowsw"><span>Nhắc tôi học</span><input type="checkbox" id="ob-remind" ${s.remind ? 'checked' : ''}></label>`}
        ${platform.inClaude || s.remind ? `<div class="row rowsw" style="padding-top:0"><span>${platform.inClaude ? 'Giờ học' : 'Giờ nhắc'}</span>${timePicker('ob', s.time || '21:00')}</div>` : ''}
        <div><span class="ob-label">Ngày học</span><div class="days" role="group">${[1, 2, 3, 4, 5, 6, 7].map(d => `<button data-day="${d}" aria-pressed="${s.days.includes(d)}">${d === 7 ? 'CN' : 'T' + (d + 1)}</button>`).join('')}</div></div>
      </div>`;
    foot = `<button class="btn lg block" data-ob="build">Tạo lộ trình</button>`;
  } else {
    ensureRoadmap(); const rm = ST.roadmap || buildRoadmap(OB.level || 'L3');
    const first = roadmapFlat().find(it => it.t === 'lesson');
    V.innerHTML = `<div class="onb-wrap ready"><div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 6) * .12}s;--c:${['var(--accent)', 'var(--sun)', 'var(--blue)', '#7BC8A4'][i % 4]}"></i>`).join('')}</div>
      <div class="rd-art">${ART_READY}</div>
      <h1>Lộ trình của bạn đã sẵn sàng</h1>
      <p class="lead">${esc(ST.profile.name || 'Bạn')} bắt đầu ở mức ${CEFR[ST.profile.level]}, ${ST.schedule.minutesPerDay} phút mỗi ngày. Mỗi chặng có bài phát âm xen giữa và buổi ôn sau 5 bài.</p>
      <div class="rd-path" aria-label="Lộ trình từ A1 đến C2">${LEVELS.map((lv, i) => { const ns = rm.stages.filter(s => s.level === lv).length; const here = lv === ST.profile.level; const past = lvlN(lv) < lvlN(ST.profile.level); return ns ? `<div class="rdl ${here ? 'here' : past ? 'past' : ''}">${lvBadge(lv, 'big')}<span><b>${esc(lvName(lv))}</b><small>${ns} chặng${here ? ' · Bạn bắt đầu ở đây' : past ? ' · có thể bỏ qua' : ''}</small></span></div>` : ''; }).join('')}</div>
      <a class="btn sec block" href="#/roadmap" style="margin-top:12px">${I('route')}Xem lộ trình</a>
      <div class="onb-foot col sticky">${first ? `<a class="btn lg block" href="#/lesson/${encodeURIComponent(first.id)}">${I('play')}Học bài đầu tiên</a>` : ''}<a class="link center" href="#/today">Xem Hôm nay</a></div></div>`;
    return;
  }
  V.innerHTML = `<div class="onb-wrap">${top}<div class="onb-step" key="${st}">${body}</div><div class="onb-foot sticky">${foot}</div></div>`;
  bindOb(V);
  const rmd = $('#ob-remind'); if (rmd) rmd.onchange = () => { readTime('ob', OB.sched); OB.sched.remind = rmd.checked; viewWelcome(V, [String(OB.step)]); };
}
function timePicker(id, val) {
  const [h, m] = String(val || '21:00').split(':').map(Number);
  const mins = [0, 15, 30, 45]; const mm = mins.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a, 0);
  return `<span class="tpick"><select class="input" id="${id}-h" aria-label="Giờ">${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${i === h ? 'selected' : ''}>${pad2(i)}</option>`).join('')}</select><b>:</b><select class="input" id="${id}-m" aria-label="Phút">${mins.map(x => `<option value="${x}" ${x === mm ? 'selected' : ''}>${pad2(x)}</option>`).join('')}</select></span>`;
}
function readTime(id, obj) { const h = $('#' + id + '-h'), m = $('#' + id + '-m'); if (h && m) obj.time = `${pad2(+h.value)}:${pad2(+m.value)}`; }
function finishOnboarding() {
  readTime('ob', OB.sched);
  const rm = $('#ob-remind'); if (rm) OB.sched.remind = rm.checked;
  if (OB.sched.remind) askNotify();
  ST.profile.name = OB.name || ST.profile.name || '';
  ST.profile.level = OB.level || ST.profile.level || 'L3';
  ST.profile.goals = OB.goals;
  if (OB.test) Object.assign(ST.profile, { pronScore: OB.test.pron, weakSounds: OB.test.weak, placementAt: dayKey() });
  ST.schedule = { ...ST.schedule, ...OB.sched, mode: OB.mode };
  ST.onboarded = true; ST.roadmap = null; ST.dayPlan = null; ensureRoadmap(); save({ now: true });
}
function bindOb(V) {
  const nameIn = $('#ob-name'); if (nameIn) { setTimeout(() => nameIn.focus(), 60); nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { OB.name = nameIn.value.trim(); location.hash = '#/welcome/2'; } }); }
  V.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (nameIn) OB.name = nameIn.value.trim();
    const re = () => viewWelcome(V, [String(OB.step)]);
    if (d.goal) { OB.goals = OB.goals.includes(d.goal) ? OB.goals.filter(x => x !== d.goal) : [...OB.goals, d.goal]; re(); return; }
    if (d.lvl) { OB.level = d.lvl; re(); return; }
    if (d.min) { OB.sched.minutesPerDay = +d.min; re(); return; }
    if (d.slot) { OB.sched.slot = d.slot; if (d.tm) OB.sched.time = d.tm; else readTime('ob', OB.sched); re(); return; }
    if (d.day || d.min || d.goal || d.lvl) readTime('ob', OB.sched);
    if (d.day) { const n = +d.day, a = OB.sched.days; OB.sched.days = a.includes(n) ? a.filter(x => x !== n) : [...a, n].sort(); re(); return; }
    if (d.ob === 'next') { location.hash = '#/welcome/' + (OB.step + 1); return; }
    if (d.ob === 'back') { if (navDepth > 1) history.back(); else location.hash = '#/welcome/' + Math.max(0, OB.step - 1); return; }
    if (d.ob === 'build') {
      finishOnboarding();
      V.innerHTML = `<div class="onb-wrap building"><div class="spinner-mark">${markSVG()}</div><div class="indet"><i></i></div><p class="lead bal">Đang chọn bài cho bạn…</p></div>`;
      setTimeout(() => { location.replace('#/welcome/6'); }, 1100); return;
    }
    if (d.ob === 'skip') { finishOnboarding(); OB.step = 0; go('#/today'); }
  };
}

/* ---------- Cá nhân ---------- */
function weekData() {
  const out = []; const today = dayKey();
  for (let i = 6; i >= 0; i--) { const k = addDays(today, -i); const [y, m, d] = k.split('-').map(Number); const wd = new Date(y, m - 1, d).getDay(); out.push({ k, min: Math.round((ST.dayLog[k]?.sec || 0) / 60), label: wd === 0 ? 'CN' : 'T' + (wd + 1), today: i === 0 }); }
  return out;
}
/* Một trang duy nhất: chọn giao diện, cài đặt, rồi kết quả tuần. #/me/settings cũng mở trang này. */
function themeSwatches() {
  const on = prefs().theme || 'light', main = { light: '#BE2F36', dark: '#CE4448' };
  return `<div class="swatches" role="radiogroup" aria-label="Giao diện">${THEMES.map(t => { const c = TARGET === 'zh' && main[t.id] ? main[t.id] : t.sw[1]; const c2 = t.id === 'auto' ? t.sw[2] : t.sw[0]; return `<button class="swt" role="radio" data-th="${t.id}" aria-checked="${on === t.id}" aria-label="${t.name}" title="${t.name}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="${t.sw[0]}"/>${t.id === 'auto' ? `<path d="M24 3a21 21 0 0 1 0 42z" fill="${c2}"/>` : `<path d="M3.500 27C11 21 17 33 25 27s13-7 19.500-1A21 21 0 0 1 3.500 27z" fill="${c}"/><circle cx="31" cy="15" r="4.500" fill="${t.sw[2]}"/>`}<circle cx="24" cy="24" r="21" class="rim"/></svg></button>`; }).join('')}</div>`;
}
function meRefresh() { const V = $('#view'); if (VIEW !== 'me' || !V) return; const y = scrollY; renderHdr(); viewMe(V, []); i18nApply(V); scrollTo(0, y); }
function viewMe(V) {
  const p = ST.profile, s = ST.schedule, u = prefs();
  const totalSec = Object.values(ST.dayLog).reduce((a, d) => a + (d.sec || 0), 0);
  const totalMin = totalSec ? Math.max(1, Math.round(totalSec / 60)) : 0;
  const wk = weekData(), mx = Math.max(10, ...wk.map(x => x.min)), any = wk.some(x => x.min);
  const theme = THEMES.find(x => x.id === (u.theme || 'light')) || THEMES[1];
  const row = (act, pic, label, value) => `<button class="srow" data-me="${act}">${PIC(pic)}<span class="sl">${label}</span><span class="sv">${value || ''}</span>${I('right', 'chev-r')}</button>`;
  const row2 = (act, pic, label, note) => `<button class="srow" data-me="${act}">${PIC(pic)}<span class="sl">${label}<small>${note}</small></span>${I('right', 'chev-r')}</button>`;
  const tog = (id, pic, label, on) => `<label class="srow">${PIC(pic)}<span class="sl">${label}</span><span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></span></label>`;
  const days = s.days.length === 7 ? '' : ` · ${s.days.length} ngày/tuần`;
  V.innerHTML = `<div class="wrap me">
    <header class="mehead"><h1 data-c>${esc(p.name || trStr('Bạn'))}</h1><span class="lvmeta">${lvBadge(p.level)}<span>${esc(lvName(p.level))}</span></span></header>
    <section class="mesec"><div class="sech"><h2>Giao diện</h2><span class="muted" id="th-name">${theme.name}</span></div>${themeSwatches()}</section>
    <section class="mesec"><h2>Học tập</h2><div class="slist">
      ${row('learnlang', 'lang', 'Tiếng đang học', P.name_vi)}
      ${row('level', 'level', 'Trình độ', CEFR[p.level])}
      ${row('goal', 'goal', 'Mục đích học', (p.goals || []).length ? OB_GOALS.filter(g => p.goals.includes(g[0])).map(g => g[2]).join(', ') : 'Chưa chọn')}
      ${row('schedule', 'schedule', 'Lịch học', `${s.minutesPerDay} phút${days}`)}
      ${D.placement?.shadowing?.length ? row('placement', 'test', 'Kiểm tra trình độ', p.placementAt ? 'Làm lại' : '3 phút') : ''}
    </div></section>
    <section class="mesec"><h2>Nghe và đọc</h2><div class="slist">
      ${realVoices().length > 1 ? row('voice', 'voice', 'Giọng đọc và tốc độ', `${esc(voiceName(bestVoice(realVoices())))} · ${u.speed}x`) : row('voice', 'voice', 'Tốc độ đọc', `${u.speed}x`)}
      ${ASR.can() ? `<div class="srow norow asrrow" data-asr>${asrInner()}</div>` : ''}
      <div class="srow norow">${PIC('size')}<span class="sl">Cỡ chữ bài học</span>${fsSeg()}</div>
      ${tog('me-vi', 'translate', 'Luôn hiện bản dịch', u.showVi)}
      ${P.han ? tog('me-py', 'pinyin', 'Hiện pinyin', u.showPy !== false) : ''}
      ${tog('me-blind', 'blind', 'Nghe trước, đọc sau', u.blindFirst)}
      ${wideScreen() ? tog('me-auto', 'auto', 'Tự chuyển câu trên máy tính', u.autoDesk) : ''}
    </div></section>
    <section class="mesec"><h2>Ứng dụng</h2><div class="slist">
      ${row('lang', 'globe', 'Ngôn ngữ hiển thị', `<span data-c>${LANGS.find(x => x[0] === LANG)[1]}</span>`)}
      ${row('data', 'data', 'Dữ liệu của bạn', '')}
    </div></section>
    <section class="mesec"><h2>Kết quả học tập</h2><div class="card statcard">
      <div class="pstats"><div><b>${streak()}</b><small>ngày liên tiếp</small></div><div><b>${totalMin}</b><small>phút</small></div><div><b>${ST.stats.sentences || 0}</b><small>câu đã nói</small></div></div>
      ${any ? `<div class="week" aria-label="Số phút học 7 ngày qua">${wk.map(x => `<div class="wcol ${x.today ? 'today' : ''}"><span class="wv">${x.min || ''}</span><i style="height:${Math.max(6, x.min / mx * 64)}px" class="${x.min ? 'on' : ''}"></i><small>${x.label}</small></div>`).join('')}</div>` : ''}
    </div></section>
    <section class="mesec"><h2>Bắt đầu lại</h2><div class="slist two">
      ${row2('replay', 'again', 'Xem lại màn mở đầu', 'Kết quả học vẫn còn')}
      ${row2('wipe', 'wipe', 'Xóa hết, học lại từ đầu', 'Cả tiếng Anh và tiếng Trung')}
    </div></section>
    <input type="file" id="me-file" accept="application/json,.json" hidden></div>`;
  const on = (id, f) => { const el = $(id); if (el) el.onchange = e => { f(e.target.checked); save(); }; };
  on('#me-blind', v => { u.blindFirst = v; }); on('#me-vi', v => { u.showVi = v; }); on('#me-auto', v => { u.autoDesk = v; }); on('#me-py', v => { u.showPy = v; applyPy(); });
  $('#me-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); const st = j.state || j; if (!st || typeof st !== 'object' || !st.profile) throw new Error('bad');
      const from = PACKS[j.target]?.ready ? j.target : Object.keys(st.progress || {}).some(k => /^zh/.test(k)) ? 'zh' : 'en';
      if (from !== TARGET) { toast(`Tệp này là dữ liệu ${PACKS[from].lang_vi}. Đổi tiếng đang học rồi nhập lại.`, 5000); return; }
      if (!(await confirmBox('Nhập dữ liệu?', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng tệp vừa chọn.', 'Nhập'))) return;
      ST = deepMerge(defaults(), st); sane(); ST.onboarded = true; save({ now: true }); applyTheme(); toast('Đã nhập dữ liệu.'); route();
    } catch { toast('Tệp không đúng định dạng của VocabGo.'); }
  };
  V.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.th) { u.theme = d.th; save(); applyTheme(); $$('[data-th]', V).forEach(x => x.setAttribute('aria-checked', String(x === b))); $('#th-name').textContent = trStr(THEMES.find(t => t.id === d.th).name); return; }
    if (d.me === 'schedule') sheetSchedule();
    if (d.me === 'level') sheetLevel();
    if (d.me === 'goal') sheetGoal();
    if (d.me === 'placement') go('#/placement');
    if (d.me === 'voice') sheetVoice();
    if (d.me === 'lang') sheetLang();
    if (d.me === 'learnlang') langSheet();
    if (d.me === 'data') sheetData();
    if (d.me === 'replay') { OB_TRAIL.length = 0; Object.assign(OB, { sched: null, step: 0, test: null }); go('#/welcome/0'); }
    if (d.me === 'wipe') confirmBox('Xóa hết, học lại từ đầu?', 'Kết quả học, từ đã lưu, bản ghi âm và cài đặt của cả tiếng Anh lẫn tiếng Trung sẽ mất, không lấy lại được. Bộ nghe giọng đã tải vẫn giữ.', 'Xóa hết', true).then(ok => ok && wipeAll());
  };
}
/* xóa dữ liệu học của mọi thứ tiếng rồi về màn chào. Giữ ngôn ngữ hiển thị để còn đọc được, giữ bộ nghe giọng (vg2.asr.*) */
async function wipeAll() {
  const codes = Object.keys(PACKS).filter(c => PACKS[c].ready), suf = c => c === 'en' ? '' : '.' + c;
  const blank = c => { const s = defaults(); s.profile.level = PACKS[c].start; s.profile.uiPrefs.lang = LANG; s.updatedAt = Date.now(); return s; };
  clearTimeout(syncTimer); stopAll();
  if (platform.caps.db && platform.uid) await Promise.race([Promise.all(codes.map(c => platform.caps.db.doc('data/users/' + platform.uid + '/state' + suf(c).replace('.', '-')).set(blank(c)).catch(() => { }))), sleep(6000)]);
  remoteDoc = null; ST = blank(TARGET);
  await Promise.race([Promise.all([...codes.map(c => IDB.del('state' + suf(c))), IDB.clearRecs()]), sleep(3000)]);
  codes.forEach(c => LS.del('vg2.state' + suf(c))); LS.del('vg2.target'); LS.set('vg2.state', blank('en'));
  try { sessionStorage.removeItem('vg2.ob'); } catch { }
  history.replaceState(null, '', location.pathname + location.search + '#/welcome/0'); location.reload();
}
function sheetData() {
  const box = openPop(null, `${sheetHead('Dữ liệu của bạn')}<p class="muted">${platform.inClaude ? (remoteDoc ? 'Dữ liệu lưu trên máy và đồng bộ với Claude.' : 'Dữ liệu lưu trên máy này.') : 'Kết quả học lưu trên máy này. Khi đổi máy, xuất dữ liệu rồi nhập ở máy mới.'}</p>
    <div class="btns"><button class="btn sec" data-x="export">${I('up')}Xuất dữ liệu</button><button class="btn sec" data-x="import">${I('down')}Nhập dữ liệu</button></div>
`, { sheet: true, label: 'Dữ liệu của bạn' });
  i18nApply(box);
  box.onclick = async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'export') { exportData(); return; }
    if (x === 'import') { $('#me-file')?.click(); return; }
  };
}
function sheetHead(title) { return `<div class="sh-head"><button class="ib" data-dismiss aria-label="Quay lại">${I('back')}</button><h3>${title}</h3><button class="ib" data-dismiss aria-label="Đóng">${I('close')}</button></div>`; }
function sheetSchedule() {
  const s = ST.schedule;
  const draw = () => `${sheetHead('Lịch học')}
    <p class="ob-label">Cách học</p><div class="seg" style="display:flex"><button style="flex:1" data-sm="roadmap" aria-pressed="${s.mode === 'roadmap'}">Theo lộ trình</button><button style="flex:1" data-sm="free" aria-pressed="${s.mode === 'free'}">Tự chọn bài</button></div>
    <p class="ob-label" style="margin-top:18px">Phút mỗi ngày</p><div class="seg" style="display:flex">${[10, 15, 20, 30].map(m => `<button style="flex:1" data-mm="${m}" aria-pressed="${s.minutesPerDay === m}">${m}</button>`).join('')}</div>
    <p class="ob-label" style="margin-top:18px">Ngày học</p><div class="days">${[1, 2, 3, 4, 5, 6, 7].map(d => `<button data-dd="${d}" aria-pressed="${s.days.includes(d)}">${d === 7 ? 'CN' : 'T' + (d + 1)}</button>`).join('')}</div>
    <div class="kv" style="margin-top:14px"><span>Giờ học</span>${timePicker('sc', s.time)}</div>
    ${platform.inClaude ? '' : `<label class="kv"><span>Nhắc tôi học<small>Cần cho phép thông báo</small></span><span class="switch"><input type="checkbox" id="sc-remind" ${s.remind ? 'checked' : ''}></span></label>`}`;
  const box = openPop(null, draw(), { sheet: true, label: 'Lịch học', onClose: meRefresh });
  const bind = () => {
    ['#sc-h', '#sc-m'].forEach(sel => { const el = $(sel, box); if (el) el.onchange = () => { readTime('sc', s); ST.dayPlan = null; save(); }; });
    const rm = $('#sc-remind', box); if (rm) rm.onchange = e => { s.remind = e.target.checked; if (s.remind) askNotify(); save(); };
    i18nApply(box);
  };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sm) s.mode = d.sm; else if (d.mm) s.minutesPerDay = +d.mm; else if (d.dd) { const n = +d.dd; if (s.days.length === 1 && s.days[0] === n) { toast('Giữ ít nhất một ngày học.'); return; } s.days = s.days.includes(n) ? s.days.filter(x => x !== n) : [...s.days, n].sort(); } else return;
    ST.dayPlan = null; save(); box.innerHTML = draw(); bind(); };
  bind();
}
function sheetLevel() {
  const p = ST.profile;
  const box = openPop(null, `${sheetHead('Trình độ')}<div class="opts-list">${LEVELS.map(l => `<button class="srow" data-l="${l}">${lvBadge(l, 'big')}<span class="sl">${esc(lvName(l) || l)}</span><span class="sv">${p.level === l ? I('check') : ''}</span></button>`).join('')}</div><p class="small muted" style="margin-top:10px">Bài học được xếp lại theo cấp mới. Kết quả cũ vẫn còn.</p>`, { sheet: true, label: 'Trình độ' });
  box.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const to = b.dataset.l; setLevel(to); closeLayer(); meRefresh(); };
}
function sheetGoal() {
  const p = ST.profile, draw = () => `${sheetHead('Bạn học để làm gì?')}<div class="opts-list">${OB_GOALS.map(([id, , t]) => `<button class="srow" data-g="${id}" aria-pressed="${(p.goals || []).includes(id)}">${PIC(id === 'travel' ? 'globe' : id)}<span class="sl">${t}</span><span class="sv">${(p.goals || []).includes(id) ? I('check') : ''}</span></button>`).join('')}</div>`;
  const box = openPop(null, draw(), { sheet: true, label: 'Mục đích học', onClose: meRefresh });
  box.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const id = b.dataset.g, a = p.goals || []; p.goals = a.includes(id) ? a.filter(x => x !== id) : [...a, id]; ST.roadmap = null; ensureRoadmap(); save(); box.innerHTML = draw(); i18nApply(box); };
  i18nApply(box);
}
/* chỉ liệt kê giọng có tệp âm thanh thật */
function realVoices() { return fileVoices().map(x => x.v); }
function sheetVoice() {
  const u = prefs(), vs = fileVoices(), many = vs.length > 1, title = many ? 'Giọng đọc và tốc độ' : 'Tốc độ đọc';
  const draw = () => { const cur = bestVoice(vs.map(x => x.v)); return `${sheetHead(title)}${many ? `<div class="opts-list vlist">${vs.map(({ v, n }) => `<div class="vrow"><button class="ib" data-try="${v}" aria-label="Nghe thử ${esc(voiceName(v))}">${I('spk')}</button><button class="srow" data-v="${v}" role="radio" aria-checked="${cur === v}"><span class="sl">${esc(voiceName(v))}<small>${VOICE_META[v].desc ? `${VOICE_META[v].desc} · ` : ''}${n} bài</small></span><span class="sv">${cur === v ? I('check') : ''}</span></button></div>`).join('')}</div>
    <p class="ob-label" style="margin-top:16px">Tốc độ</p>` : ''}<div class="seg" style="display:flex">${SPEEDS.map(r => `<button style="flex:1" data-sp="${r}" aria-pressed="${u.speed === r}">${r}x</button>`).join('')}</div>`; };
  const box = openPop(null, draw(), { sheet: true, label: title, onClose: () => { stopAll(); meRefresh(); } });
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.try) { tryVoice(b.dataset.try); return; } if (b.dataset.v) u.voice = b.dataset.v; else if (b.dataset.sp) u.speed = +b.dataset.sp; else return; save(); box.innerHTML = draw(); i18nApply(box); };
}
function sheetLang() {
  const box = openPop(null, `${sheetHead('Ngôn ngữ hiển thị')}<div class="opts-list">${LANGS.map(([l, n]) => `<button class="srow" data-lg="${l}"><span class="sl" data-c>${n}</span><span class="sv">${LANG === l ? I('check') : ''}</span></button>`).join('')}</div>`, { sheet: true, label: 'Ngôn ngữ' });
  box.onclick = e => { const b = e.target.closest('[data-lg]'); if (!b) return; closeLayer(); setLang(b.dataset.lg); };
}

/* ---------- Mentor AI (claude.ai only) ---------- */
const MENTOR = {};
function openMentor() {
  if (!platform.canExplain() || !LV.L) return;
  const L = LV.L; const hist = MENTOR[L.id] || (MENTOR[L.id] = []);
  const sugg = [
    { id: 'summary', q: 'Tóm tắt bài này giúp tôi', task: 'Tóm tắt nội dung bài trong 3–4 ý ngắn (gạch đầu dòng), bằng tiếng Việt. Không giải thích ngữ pháp.' },
    { id: 'hard', q: 'Giải thích câu khó nhất trong bài', task: 'Chọn MỘT câu khó nhất trong bài, trích nguyên câu tiếng Anh, rồi giải thích cấu trúc và nghĩa.' },
    { id: 'examples', q: 'Cho tôi thêm ví dụ với các cụm từ trong bài', task: 'Chọn 2–3 cụm từ trong bài, mỗi cụm cho 1 câu ví dụ tiếng Anh mới kèm nghĩa tiếng Việt.' },
    { id: 'sounds', q: 'Tôi nên luyện âm nào ở bài này?', task: 'Chỉ ra 2–3 âm hoặc từ trong bài người Việt hay đọc sai và cách sửa ngắn gọn.' }];
  const msgs = () => hist.map(m => `<div class="msgb ${m.role}">${m.role === 'ai' ? `<span class="mav">${I('sparkle')}</span>` : ''}<div class="bub">${m.pending ? '<span class="dots3"><i></i><i></i><i></i></span>' : esc(m.text).replace(/\n/g, '<br>')}</div></div>`).join('');
  const box = openPop(null, `<div class="mentor"><div class="sh-head"><span class="mhead"><span class="mav">${I('sparkle')}</span><span><h3>Mentor AI</h3><small class="muted">${esc(L.title)}</small></span></span><button class="ib" data-dismiss aria-label="Đóng">${I('close')}</button></div>
    <div class="mlog" id="mlog">${hist.length ? msgs() : `<div class="msgb ai"><span class="mav">${I('sparkle')}</span><div class="bub">Chào ${esc(ST.profile.name || 'bạn')}. Mình đã đọc bài “${esc(L.title)}”. Bạn muốn hỏi gì: nghĩa, ngữ pháp, cách dùng cụm từ hay cách phát âm?</div></div>`}</div>
    <div class="msugg" id="msugg">${sugg.map(s => `<button class="chip" data-pid="${s.id}">${esc(s.q)}</button>`).join('')}</div>
    <form class="mform" id="mform"><input class="input" id="mq" placeholder="Hỏi Mentor AI về bài này…" autocomplete="off" aria-label="Câu hỏi"><button class="ib send" aria-label="Gửi">${I('send')}</button></form></div>`, { sheet: true, cls: 'tall', label: 'Mentor AI', noFocus: true });
  const log = $('#mlog', box);
  const redraw = () => { log.innerHTML = msgs(); log.scrollTop = log.scrollHeight; };
  let seq = 0;
  const ask = async (q, pid) => {
    q = q.trim(); if (!q) return;
    const preset = sugg.find(s => s.id === pid);
    const rid = ++seq;
    hist.push({ role: 'me', text: q, rid }); const pend = { role: 'ai', pending: true, rid, pid: pid || 'free' }; hist.push(pend); redraw();
    const ctx = L.flat.map(s => s.en).join(' ').slice(0, 6000);
    const phr = L.phrases.map(p => `${p.w} (${p.vi || ''})`).join('; ');
    const convo = hist.filter(m => !m.pending).slice(-6).map(m => `${m.role === 'me' ? 'Học viên' : 'Mentor'}: ${m.text}`).join('\n');
    try {
      const a = await Promise.race([platform.explain(`Bạn là Mentor AI, gia sư ${P.lang_vi} cho người Việt đi làm (trình độ ${L.cefr || ''}). Bài đang học: "${L.title}".\nNội dung bài: ${ctx}\nCụm từ trong bài: ${phr}\nHội thoại gần đây:\n${convo}\nCâu hỏi của học viên (mã ${pend.pid}): "${q}"\nNhiệm vụ: ${preset ? preset.task : 'Trả lời đúng câu hỏi trên.'} Trả lời bằng tiếng Việt, tối đa 120 chữ, giọng người lớn. Chỉ trả về JSON: {"prompt_id":"${pend.pid}","answer_vi":"..."}`), sleep(30000).then(() => { throw new Error('timeout'); })]);
      pend.pending = false; pend.text = (a && (a.answer_vi || a.answer || a.text)) || 'Chưa trả lời được. Thử lại sau một lát.';
    } catch (e) { pend.pending = false; pend.text = e?.code === 'not_granted' ? 'Trang chưa được phép dùng Mentor AI.' : 'Mentor AI đang bận. Thử lại sau một lát.'; }
    redraw();
  };
  box.addEventListener('click', e => { const c = e.target.closest('[data-pid]'); if (c) { const s = sugg.find(x => x.id === c.dataset.pid); ask(s.q, s.id); } });
  $('#mform', box).onsubmit = e => { e.preventDefault(); const i = $('#mq', box); const v = i.value; i.value = ''; ask(v); };
  log.scrollTop = log.scrollHeight;
}

/* ---------- News (Tin mới) ---------- */
function newsMeta(doc) {
  const L0 = doc || {};
  const lv = LEVELS.includes(L0.level) ? L0.level : ({ A1: 'L1', A2: 'L2', B1: 'L3', B2: 'L4', C1: 'L5' }[L0.cefr] || 'L3');
  const n = (L0.parts || []).reduce((a, p) => a + ((p.sentences || []).length), 0);
  const words = (L0.parts || []).reduce((a, p) => a + (p.sentences || []).reduce((b, s) => b + String(s.en || '').split(/\s+/).length, 0), 0);
  return { id: String(L0.id), kind: 'news', date: /^\d{4}-\d{2}-\d{2}$/.test(L0.date || '') ? L0.date : dayKey(), level: lv, cefr: L0.cefr || CEFR[lv], strand: 'news', topic: L0.topic || '', title: L0.title || '', title_vi: L0.title_vi || '', headline_vi: L0.headline_vi || '', sapo_vi: L0.sapo_vi || '', sapo_en: typeof L0.sapo_en === 'string' ? L0.sapo_en : '', summary_vi: L0.summary_vi || '', img_svg: typeof L0.img_svg === 'string' ? L0.img_svg : '', img: L0.img || '', duration_sec: estDur(words, lv), n_sentences: n, word_count: words, parts: (L0.parts || []).map(p => ({ id: p.id, title: p.title, title_vi: p.title_vi })), sources: Array.isArray(L0.sources) ? L0.sources : [], _doc: L0 };
}
function addNewsDoc(doc) { if (!doc || !doc.id || !Array.isArray(doc.parts)) return; const m = newsMeta(doc); D.newsById[m.id] = m; }
async function loadNews(force) {
  if (!P.news) { D.newsLoaded = true; return []; }
  if (D.newsLoaded && !force) return D.news;
  const jobs = [];
  jobs.push((async () => {
    const idx = await getFresh('data/news/index.json'); const list = Array.isArray(idx) ? idx : Array.isArray(idx?.items) ? idx.items : [];
    await Promise.all(list.slice(0, 40).map(async e => { if (!e || !e.id) return; if (Array.isArray(e.parts)) return addNewsDoc(e); const doc = await getFresh(`data/news/${encodeURIComponent(e.id)}.json`); if (doc) addNewsDoc({ ...e, ...doc }); }));
  })());
  const db = platform.caps.db;
  if (db) jobs.push(Promise.race([(async () => {
    let col = db.collection('news'), q = col;
    try { if (typeof col.orderBy === 'function') q = col.orderBy('date', 'desc'); if (typeof q.limit === 'function') q = q.limit(30); } catch { q = col; }
    const snap = await q.get();
    (snap?.docs || []).forEach(d => { try { const v = typeof d.data === 'function' ? d.data() : d; addNewsDoc({ id: d.id, ...v }); } catch { } });
  })().catch(() => { }), sleep(10000)]));
  await Promise.all(jobs);
  if (Object.keys(D.newsById).some(k => !D.timing[k])) { const t = await getFresh(P.base + 'data/timing.json'); if (t && typeof t === 'object') Object.assign(D.timing, t); }
  D.news = Object.values(D.newsById).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  D.newsLoaded = true; D.newsAt = Date.now(); return D.news;
}
async function getNews(id) {
  if (!D.newsById[id]) await loadNews();
  const m = D.newsById[id]; if (!m) return null;
  if (D.lessons['news:' + id]) return D.lessons['news:' + id];
  const L = normLesson(JSON.parse(JSON.stringify(m._doc)), m); L.isNews = true; L.kind = 'news'; L.sources = m.sources;
  if (!L.flat.length) return null;
  D.lessons['news:' + id] = L; return L;
}
function sourcesHTML() { return ''; } /* articles are original rewrites: no sources line */
function dateLabel(k) { const t = dayKey(); if (k === t) return 'Hôm nay'; if (k === addDays(t, -1)) return 'Hôm qua'; const [y, m, d] = k.split('-').map(Number); return `${WD[new Date(y, m - 1, d).getDay()]}, ${pad2(d)}/${pad2(m)}`; }
function newsCard(m, big) {
  const st = lessonStatus(m.id);
  return `<a class="ncard ${big ? 'big' : ''}" href="#/news/${encodeURIComponent(m.id)}"><div class="thumb" data-s="news"><img src="${esc(imgFor(m))}" alt="" loading="lazy"><span class="ph">${esc(m.title)}</span>${st === 'done' ? `<span class="done" aria-label="Đã học">${I('check')}</span>` : ''}</div>
    <span class="nbody"><span class="nmeta"><span class="tag blue">${esc(m.cefr)}</span>${fmtMin(m.duration_sec)} nghe${st === 'done' ? ' · <span class="okt">Đã học</span>' : ''}</span><h3>${esc(m.title)}</h3><p class="vi">${esc(m.title_vi)}</p>${big && m.summary_vi ? `<p class="nsum">${esc(m.summary_vi)}</p>` : ''}</span></a>`;
}
const NEWSF = { lv: '' };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && VIEW !== 'lesson' && $('#layer')?.children.length) { closeLayer(); } });
