/* VocabGo Shadowing v2 — one codebase for claude.ai artifact + standalone PWA */
(() => {
'use strict';

/* ================= utilities ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pad2 = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); const t = new Date(y, m - 1, d + n); return dayKey(t); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const fmtClock = s => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
const fmtMin = s => { s = Math.round(s || 0); return s < 60 ? `${Math.max(1, s)} giây` : `${Math.ceil(s / 60)} phút`; };
let WPM = { L1: 95, L2: 110, L3: 130, L4: 150, L5: 165, L6: 175 };
const estDur = (words, level) => Math.round((words || 0) / (WPM[level] || 130) * 60 * 1.12);
const isDesk = () => false; /* phone-first: one column everywhere */
const wideScreen = () => matchMedia('(min-width:1024px)').matches;
const finePointer = () => matchMedia('(pointer:fine)').matches;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const uniq = a => [...new Set(a)];
const WD = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
__PACKS__
const lvlN = l => Math.max(0, LEVELS.indexOf(l));
const STRANDS = [
  { id: 'news', name: 'Thời sự', short: 'Thời sự' }, { id: 'work', name: 'Công việc' }, { id: 'life', name: 'Đời sống' },
  { id: 'talk', name: 'Bài nói' }, { id: 'drama', name: 'Hội thoại' }, { id: 'rhythm', name: 'Đọc theo nhịp' },
  { id: 'film', name: 'Phim ngắn', short: 'Phim ngắn' }, { id: 'song', name: 'Bài hát' }
];
const strandName = (id, short) => { const s = STRANDS.find(x => x.id === id) || {}; return (short && s.short) || s.name || 'Bài học'; };
const VOICE_META = {
  song: { name: 'Có nhạc', desc: 'Nhạc đệm, lời chạy theo' },
  heart: { name: 'Heart', desc: 'Giọng Mỹ · nữ', acc: 'Mỹ' }, michael: { name: 'Michael', desc: 'Giọng Mỹ · nam', acc: 'Mỹ' },
  fenrir: { name: 'Fenrir', desc: 'Giọng Mỹ · nam trẻ', acc: 'Mỹ' }, emma: { name: 'Emma', desc: 'Giọng Anh · nữ', acc: 'Anh' },
  cast: { name: 'Nhiều vai', desc: 'Mỗi người một giọng' }, tts: { name: 'Giọng máy', desc: 'Giọng có sẵn trên máy' }, claude: { name: 'Buttery', desc: 'Giọng của Claude' }
};
Object.assign(VOICE_META, P.voice_meta || {});
const voiceName = v => (VOICE_META[v] || { name: v }).name;
const voiceLabel = v => { const m = VOICE_META[v] || { name: v }; return m.acc ? `${m.name} · ${m.acc}` : m.name; };
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];
const SRS_DAYS = [1, 3, 7, 14, 30];

/* ---- VocabGo icon set: 24px grid, 1.75 rounded strokes, signature coral dot / speech tail ---- */
const ACC = '<circle cx="CX" cy="CY" r="1.9" fill="var(--accent,#F0644B)" stroke="none"/>';
const acc = (x, y) => ACC.replace('CX', x).replace('CY', y);
const ICONS = {
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M3.5 10h17M8 3v3.5M16 3v3.5"/><path d="M8.5 15.2l2.3 2.2 4.4-4.4"/>' + acc(18.6, 5.4),
  library: '<rect x="4" y="4.5" width="4.5" height="15" rx="1.6"/><rect x="10" y="4.5" width="4.5" height="15" rx="1.6"/><path d="M16.3 6.1l2.9-.8a.9.9 0 0 1 1.1.6l3 11.6" transform="translate(-1.2 .4)"/><path d="M6.25 8h0M12.25 8h0"/>',
  pron: '<path d="M4 12c2.2-4.5 5-6.5 8-6.5s5.8 2 8 6.5c-2.2 4.5-5 6.5-8 6.5s-5.8-2-8-6.5z"/><path d="M7.5 12h9"/>' + acc(12, 15.2),
  notebook: '<path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v15.5l-7-4.2-7 4.2V5a1.5 1.5 0 0 1 1.5-1.5z"/>' + acc(15.5, 7.5),
  bookmark: '<path d="M7 3.8h10a1.2 1.2 0 0 1 1.2 1.2v15.2L12 16.4l-6.2 3.8V5A1.2 1.2 0 0 1 7 3.8z"/>',
  saved: '<path d="M7 3.8h10a1.2 1.2 0 0 1 1.2 1.2v15.2L12 16.4l-6.2 3.8V5A1.2 1.2 0 0 1 7 3.8z" fill="currentColor"/><path d="M9.2 9.6l2 2 3.6-3.6" stroke="var(--card,#fff)"/>',
  cards: '<rect x="3.5" y="7" width="13" height="13.5" rx="3"/><path d="M8 3.5h9.5a3 3 0 0 1 3 3V16"/><path d="M7.5 13.8h5"/>' + acc(10, 10.6),
  user: '<circle cx="12" cy="8.2" r="4"/><path d="M4.5 20.2c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/>',
  play: '<path d="M7.2 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8a1 1 0 0 0-1.5.86z" fill="currentColor" stroke="currentColor" stroke-width="1.2"/>',
  pause: '<rect x="6.2" y="4.8" width="4" height="14.4" rx="1.6" fill="currentColor" stroke="none"/><rect x="13.8" y="4.8" width="4" height="14.4" rx="1.6" fill="currentColor" stroke="none"/>',
  prev: '<path d="M5.8 5.5v13"/><path d="M18.5 6.4v11.2a.9.9 0 0 1-1.4.74l-8-5.6a.9.9 0 0 1 0-1.48l8-5.6a.9.9 0 0 1 1.4.74z" fill="currentColor" stroke-width="1"/>',
  next: '<path d="M18.2 5.5v13"/><path d="M5.5 6.4v11.2a.9.9 0 0 0 1.4.74l8-5.6a.9.9 0 0 0 0-1.48l-8-5.6a.9.9 0 0 0-1.4.74z" fill="currentColor" stroke-width="1"/>',
  replay: '<path d="M4.8 12a7.2 7.2 0 1 0 2.3-5.3"/><path d="M4.5 4.2v4h4"/><path d="M10.5 9.6v4.8l3.8-2.4z" fill="currentColor" stroke-width="1"/>',
  mic: '<rect x="8.8" y="3" width="6.4" height="11.5" rx="3.2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>' + acc(18.5, 4.8),
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.6" fill="currentColor" stroke="none"/>',
  spk: '<path d="M4 9.6v4.8a.8.8 0 0 0 .8.8h2.9l4.3 3.6V5.2L7.7 8.8H4.8a.8.8 0 0 0-.8.8z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  speed: '<path d="M4.2 16.5a8 8 0 1 1 15.6 0"/><path d="M12 14.2l4-4.6"/><circle cx="12" cy="14.6" r="1.4" fill="currentColor"/>' + acc(19.6, 17.6),
  voice: '<path d="M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.2 3.3v-3.3H5.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><path d="M8.5 9v3M12 7.8v5.4M15.5 9v3"/>',
  subs: '<rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="M6.8 14.8l2.4-6 2.4 6M7.6 13h3.2"/><path d="M15.8 11.3a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM17.4 11.2v3.6"/>',
  translate: '<path d="M3.5 5.5h9M8 3.5v2M10.5 5.5c-.8 3.6-3 6.4-6.2 8M6 8.5c1.2 2 2.8 3.6 5 4.6"/><path d="M12.5 20.5l3.6-8.5 3.6 8.5M13.8 17.6h4.6"/>' + acc(20.2, 4.6),
  gear: '<path d="M12 3.2l1.6 1.9 2.4-.5.8 2.3 2.3.8-.5 2.4 1.9 1.6-1.9 1.6.5 2.4-2.3.8-.8 2.3-2.4-.5L12 20.8l-1.6-1.9-2.4.5-.8-2.3-2.3-.8.5-2.4L3.5 12l1.9-1.6-.5-2.4 2.3-.8.8-2.3 2.4.5z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.8 15.8l4.4 4.4"/>' + acc(10.8, 10.8).replace('r="1.9"', 'r="1.5"'),
  filter: '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>',
  check: '<path d="M5 12.6l4.4 4.4L19 7.4"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chev: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>',
  back: '<path d="M14.8 5.2L8 12l6.8 6.8"/>',
  right: '<path d="M9.2 5.2L16 12l-6.8 6.8"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/><path d="M12 14.4v2.4"/>',
  flame: '<path d="M12 21c-4 0-6.8-2.7-6.8-6.4 0-3.3 2.2-5.4 3.8-7.4.4 1.8 1.4 2.9 2.4 3.4-.2-3 1.2-5.6 3.6-7.1-.3 2.6 1 4.4 2.4 6.1 1.2 1.5 2.2 3 2.2 5 0 3.7-3.4 6.4-7.6 6.4z"/>' + acc(12, 16.5).replace('r="1.9"', 'r="2.3"'),
  star: '<path d="M12 3.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.2l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
  headphones: '<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><rect x="3.5" y="14" width="4.2" height="6.5" rx="1.8"/><rect x="16.3" y="14" width="4.2" height="6.5" rx="1.8"/>',
  sparkle: '<path d="M11 3.8l1.7 4.8 4.8 1.7-4.8 1.7L11 16.8l-1.7-4.8-4.8-1.7 4.8-1.7z"/>' + acc(18.2, 17.6).replace('r="1.9"', 'r="2.2"'),
  kbd: '<rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14.2h8"/>',
  bulb: '<path d="M9.2 18h5.6M10.2 21h3.6M12 3a6 6 0 0 0-3.8 10.6c.6.6.9 1.4.9 2.4h5.8c0-1 .3-1.8.9-2.4A6 6 0 0 0 12 3z"/>',
  redo: '<path d="M19.2 12a7.2 7.2 0 1 1-2.3-5.3"/><path d="M19.5 4.2v4h-4"/>',
  down: '<path d="M12 4v11M7.2 10.4l4.8 4.8 4.8-4.8M5 19.5h14"/>',
  up: '<path d="M12 15.5v-11M7.2 9.2L12 4.4l4.8 4.8M5 19.5h14"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.6h5V7M6.6 7l1 12.2a1.4 1.4 0 0 0 1.4 1.3h6a1.4 1.4 0 0 0 1.4-1.3l1-12.2"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-9 8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  route: '<circle cx="6" cy="18" r="2.4"/><path d="M8.4 18H16a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7.6"/>' + acc(18, 6).replace('r="1.9"', 'r="2.4"'),
  flag: '<path d="M5.5 21V4.2h10.8l-1.8 3.9 1.8 3.9H5.5"/>'
};
const I = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

function toast(t, ms = 2800) {
  $$('.toast').forEach(x => x.remove());
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t;
  document.body.appendChild(el); setTimeout(() => el.remove(), ms);
}
function undoToast(t, onUndo) {
  $$('.toast').forEach(x => x.remove());
  const el = document.createElement('div'); el.className = 'toast undo'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(t)}</span><button class="undo-btn">Hoàn tác</button>`;
  document.body.appendChild(el); const tm = setTimeout(() => el.remove(), 5000);
  el.querySelector('button').onclick = () => { clearTimeout(tm); el.remove(); onUndo && onUndo(); };
}
function announce(t) { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); } }
/* Ba mức dùng chung cho cả app: Đạt, Cần cố gắng, Chưa đạt. Không hiện số trần. */
const PASS = 80, TRY = 50;
function scoreCls(p) { return p == null ? 'na' : p >= PASS ? 'hi' : p >= TRY ? 'md' : 'lo'; }
const SC_NAME = { hi: 'Đạt', md: 'Cần cố gắng', lo: 'Chưa đạt', na: 'Chưa chấm' };
const scoreName = p => SC_NAME[scoreCls(p)];
function scoreChip(p) { return `<span class="score ${scoreCls(p)}">${scoreName(p)}</span>`; }

/* ================= local storage (never trusted to work) ================= */
const MEM = {};
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in MEM ? MEM[k] : d); } catch { return k in MEM ? MEM[k] : d; } },
  set(k, v) { MEM[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
  del(k) { delete MEM[k]; try { localStorage.removeItem(k); } catch { } }
};
/* tiny IndexedDB helper (state mirror + recordings); every call is best-effort */
const IDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    try {
      if (!('indexedDB' in window)) return rej(new Error('no idb'));
      const r = indexedDB.open('vocabgo-v2', 1);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('rec')) d.createObjectStore('rec', { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  }));
  const tx = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && 'result' in out ? out.result : undefined); t.onerror = () => rej(t.error); }); };
  return {
    get: k => tx('kv', 'readonly', s => s.get(k)).catch(() => null),
    set: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)).catch(() => null),
    del: k => tx('kv', 'readwrite', s => s.delete(k)).catch(() => null),
    clearRecs: () => tx('rec', 'readwrite', s => s.clear()).catch(() => null),
    putRec: r => tx('rec', 'readwrite', s => s.put(r)).catch(() => null),
    async pruneRecs(days = 30) {
      try {
        const d = await open(); const cut = Date.now() - days * 864e5;
        const t = d.transaction('rec', 'readwrite'); const s = t.objectStore('rec');
        s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if ((c.value.createdAt || 0) < cut) c.delete(); c.continue(); };
      } catch { }
    }
  };
})();

/* ================= persisted state ================= */
const KSUF = TARGET === 'en' ? '' : '.' + TARGET;
const KEY = 'vg2.state' + KSUF;
function defaults() {
  return {
    v: 2, updatedAt: 0, onboarded: false,
    profile: { name: '', level: P.start, pronScore: null, weakSounds: [], placementAt: null, goals: [],
      uiPrefs: { voice: 'heart', speed: 1, showSubs: true, showVi: false, showPy: true, blindFirst: true, autoDesk: true, pauseFactor: 1.2, repeat: 1, advanceOnSilence: false } },
    schedule: { mode: 'roadmap', minutesPerDay: 15, days: [1, 2, 3, 4, 5, 6, 7], slot: 'evening', time: '21:00', remind: false },
    roadmap: null, progress: {}, dayLog: {}, notebook: {}, pronDone: {}, reviewDone: {}, dayPlan: null,
    stats: { sentences: 0 }, hints: {}
  };
}
function deepMerge(base, over) {
  if (over == null) return base;
  if (typeof over !== 'object' || Array.isArray(over)) return over;
  const out = Array.isArray(base) ? [] : { ...base };
  for (const k of Object.keys(over)) out[k] = (base && typeof base[k] === 'object' && base[k] && !Array.isArray(base[k])) ? deepMerge(base[k], over[k]) : over[k];
  return out;
}
let ST = deepMerge(defaults(), LS.get(KEY));
const prefs = () => ST.profile.uiPrefs;
/* dữ liệu cũ hoặc nhập từ file có thể thiếu trường, hay mang cấp không có trong tiếng đang học */
function sane() {
  const p = ST.profile; if (!LEVELS.includes(p.level)) p.level = /^L\d$/.test(p.level) ? LEVELS[LEVELS.length - 1] : P.start;
  if (!Array.isArray(p.goals)) p.goals = [];
  for (const [id, x] of Object.entries(ST.progress)) if (!x || typeof x !== 'object') delete ST.progress[id]; else { x.sentences = x.sentences || {}; x.parts = x.parts || {}; x.listens = x.listens || 0; x.status = x.status || 'new'; }
  for (const d of Object.values(ST.dayLog)) { d.sec = d.sec || 0; d.lessonIds = d.lessonIds || []; }
}
sane();
let syncTimer = 0, remoteDoc = null;
function save(opts = {}) {
  ST.updatedAt = Date.now();
  LS.set(KEY, ST);
  IDB.set('state' + KSUF, JSON.parse(JSON.stringify(ST)));
  if (remoteDoc) { clearTimeout(syncTimer); syncTimer = setTimeout(() => { try { remoteDoc.set(JSON.parse(JSON.stringify(ST))).catch(() => { }); } catch { } }, opts.now ? 0 : 1500); }
  renderHdr();
}
function prog(id) { return ST.progress[id] || (ST.progress[id] = { status: 'new', listens: 0, lastAt: null, parts: {}, sentences: {} }); }
function logDay(patch) {
  const k = dayKey(); const d = ST.dayLog[k] || (ST.dayLog[k] = { sec: 0, lessonIds: [], sentences: 0 });
  if (patch.sec) d.sec += patch.sec;
  if (patch.lesson && !d.lessonIds.includes(patch.lesson)) d.lessonIds.push(patch.lesson);
  if (patch.sentences) d.sentences = (d.sentences || 0) + patch.sentences;
}
function streak() {
  const active = k => { const d = ST.dayLog[k]; return d && (d.sec >= 60 || d.lessonIds.length || d.sentences); };
  let k = dayKey(), n = 0; if (!active(k)) k = addDays(k, -1);
  while (active(k)) { n++; k = addDays(k, -1); }
  return n;
}

/* ================= micro và chế độ tiếng của máy ================= */
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_MOBILE = IS_IOS || /Android/.test(navigator.userAgent);
/* iPhone: sau khi dùng micro, tiếng bị chuyển sang loa thoại rất nhỏ. Báo máy trả về loa ngoài trước khi phát. */
function audioMode(t) { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch { } }
const MIC = { sr: null, rec: null };
/* chờ micro đóng hẳn rồi mới phát tiếng hoặc mở lần ghi tiếp theo */
async function micIdle(ms = 900) { const t = performance.now(); while ((MIC.sr || MIC.closing) && performance.now() - t < ms) await sleep(30); }
/* ghép kết quả nhận giọng: Android trả lại cả câu tăng dần, iPhone trả từng đoạn */
function joinHeard(list) {
  const out = [], key = x => x.toLowerCase().replace(/[\s.,!?。，！？]+/g, ' ').trim();
  for (const t of list) { const k = key(t); if (!k) continue; const l = out.length ? key(out[out.length - 1]) : ''; if (l && k.startsWith(l)) out[out.length - 1] = t; else if (l && l.endsWith(k) && k.length > 3) continue; else out.push(t); }
  return out.join(' ').trim();
}
/* Một lượt nghe. Trình duyệt tự ngắt khi người học dừng lấy hơi, nên nghe nối tiếp đến khi người học bấm dừng hoặc im hẳn.
   Mỗi lượt dùng bộ nhận giọng mới và chờ bộ cũ đóng hẳn, nếu không iPhone sẽ câm ở lần thứ ba. */
function srListen(SR, h) {
  let rec = null, done = [], cur = [], started = 0, heardAt = 0, fails = 0, timer = 0, ended = false;
  const text = () => joinHeard([...done, ...cur]);
  const L = { active: false, denied: false };
  const finish = err => { if (ended) return; ended = true; L.active = false; clearInterval(timer); h.onEnd && h.onEnd(err || null); };
  const kill = r => { if (!r) return; r.onresult = r.onerror = r.onstart = null; r.onend = () => { if (MIC.sr === r) MIC.sr = null; }; try { r.abort(); } catch { } setTimeout(() => { if (MIC.sr === r) MIC.sr = null; }, 700); };
  const mk = () => {
    const r = new SR(); rec = r; MIC.sr = r; let up = false; started = performance.now(); cur = [];
    r.lang = P.sr; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onstart = () => { up = true; fails = 0; };
    r.onresult = e => {
      if (rec !== r) return; up = true; heardAt = performance.now();
      const fin = [], tmp = [];
      for (let i = 0; i < e.results.length; i++) { const x = e.results[i], t = (x[0] && x[0].transcript || '').trim(); if (t) (x.isFinal ? fin : tmp).push(t); }
      cur = [joinHeard([...fin, ...tmp])].filter(Boolean);
      const now = text();
      if (h.each) { const f = joinHeard(fin); if (f && f !== r._sent) { h.onFinal && h.onFinal(r._sent && f.startsWith(r._sent) ? f.slice(r._sent.length).trim() : f, performance.now()); r._sent = f; } }
      h.onPartial && h.onPartial(now);
    };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') L.denied = true; else if (e.error !== 'no-speech') fails++; };
    r.onend = () => {
      if (MIC.sr === r) MIC.sr = null; if (rec !== r) return;
      done = [...done, ...cur]; cur = [];
      if (!L.active) return; if (L.denied) return finish('denied');
      if (fails > 3) return finish('fail');
      setTimeout(() => { if (L.active && rec === r) { try { mk(); } catch { finish('fail'); } } }, up ? 60 : 350);
    };
    r.start();
    setTimeout(() => { if (L.active && rec === r && !up) { fails++; kill(r); rec = null; if (fails > 2) finish('fail'); else setTimeout(() => { if (L.active) { try { mk(); } catch { finish('fail'); } } }, 300); } }, 3000);
  };
  L.start = async () => {
    if (MIC.sr) { kill(MIC.sr); await micIdle(); }
    audioMode('play-and-record'); L.active = true; mk();
    timer = setInterval(() => { if (h.idle && L.active && heardAt && performance.now() - heardAt > (h.idle(text()) || 1e9)) finish(); }, 200);
  };
  L.text = text;
  L.stop = async () => {
    L.active = false; clearInterval(timer); ended = true; const r = rec;
    if (r) { try { r.stop(); } catch { } const t = performance.now(); while (MIC.sr === r && performance.now() - t < 700) await sleep(40); if (MIC.sr === r) kill(r); }
    done = [...done, ...cur]; cur = []; rec = null; audioMode('playback');
    return text();
  };
  return L;
}
/* ghi âm: trả về bản ghi, thời điểm nghe thấy giọng lần cuối và độ to để vẽ */
async function recStart() {
  await micIdle(); audioMode('play-and-record');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', ''].find(m => !m || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)));
  const chunks = [], mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  mr.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  const R = { startedAt: performance.now(), level: 0, voiceAt: 0, voiceMs: 0 };
  let ac = null, iv = 0;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => { });
    const an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); const buf = new Float32Array(an.fftSize); let floor = 0.01;
    iv = setInterval(() => { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; const v = Math.sqrt(s / buf.length); R.level = v; floor = v < floor ? v * 0.5 + floor * 0.5 : floor * 1.004; if (v > Math.max(0.012, floor * 3)) { R.voiceAt = performance.now(); R.voiceMs += 60; } }, 60);
  } catch { }
  mr.start(250);
  R.stop = () => new Promise(res => {
    MIC.closing = true; let once = false;
    const fin = () => { if (once) return; once = true; clearInterval(iv); stream.getTracks().forEach(t => t.stop()); if (ac) ac.close().catch(() => { }); MIC.closing = false; audioMode('playback'); res(chunks.length ? new Blob(chunks, { type: mr.mimeType || 'audio/webm' }) : null); };
    if (mr.state === 'inactive') return fin();
    mr.onstop = fin; setTimeout(fin, 1500); try { mr.stop(); } catch { fin(); }
  });
  return R;
}

/* ================= platform layer ================= */
const platform = (() => {
  const caps = {}; let dictTarget = null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const api = {
    inClaude: !!window.claude, caps, uid: null,
    async init() {
      if (!window.claude) return;
      const use = async n => { try { return await window.claude.use(n); } catch { return null; } };
      const [db, user, sample, tts, dict, assets, perms] = await Promise.all(['db', 'user', 'sample', 'tts', 'dictation', 'assets', 'permissions'].map(use));
      Object.assign(caps, { db, user, sample, tts, dict, assets, perms });
      try { const st = perms ? await perms.state('microphone') : null; caps.mic = !!st && st !== 'unavailable' && st !== 'denied'; } catch { caps.mic = false; }
      if (dict) {
        try {
          dict.onPartial(({ text }) => dictTarget && dictTarget._partial(text));
          dict.onFinal(({ text }) => dictTarget && dictTarget._final(text));
          dict.onState(({ state }) => { if (state === 'idle' && dictTarget) dictTarget._idle(); });
        } catch { caps.dict = null; }
      }
    },
    /* ---- speech out ---- */
    canSpeak() { return !!caps.tts || ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'); },
    speak(text, { rate = 1, who = null } = {}) {
      if (caps.tts) return caps.tts.speak(text, { voice: 'buttery', language: P.tts, rate: clamp(rate, 0.7, 1.5) }).catch(e => { if (e?.code === 'not_granted') caps.tts = null; });
      if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
        return new Promise(res => {
          try {
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(text); u.lang = P.sr; u.rate = clamp(rate, 0.5, 1.6);
            const pk = pickVoice(who); if (pk.v) u.voice = pk.v; u.pitch = pk.pitch;
            u.onend = () => res(); u.onerror = () => res(false); speechSynthesis.speak(u);
            setTimeout(res, 2000 + text.length * 120);
          } catch { res(false); }
        });
      }
      return null;
    },
    speakAs(text, o = {}) {
      if (o.who && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') { const t = caps.tts; caps.tts = null; try { return api.speak(text, o); } finally { caps.tts = t; } }
      return api.speak(text, o);
    },
    stopSpeak() { try { caps.tts?.stop?.(); } catch { } try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { } },
    /* ---- speech in ---- */
    canListen() { return !!caps.dict || !!SR || ASR.ready(); },
    listenKind() { return caps.dict ? 'claude' : SR ? 'web' : null; },
    /* listen({continuous, onPartial(text), onFinal(text, t), onEnd(err)}) -> {start, stop} | null */
    listen(h = {}) {
      if (caps.dict) {
        const L = {
          active: false, buf: '',
          _partial(t) { h.onPartial && h.onPartial(t); },
          _final(t) { if (t && t.trim()) h.onFinal && h.onFinal(t.trim(), performance.now()); },
          _idle() { if (L.active && h.continuous) { caps.dict.start({ language: P.tts }).catch(() => { L.active = false; h.onEnd && h.onEnd(); }); } else if (L.active) { L.active = false; h.onEnd && h.onEnd(); } },
          async start() { dictTarget = L; L.active = true; try { await caps.dict.start({ language: P.tts }); } catch (e) { L.active = false; if (e?.code === 'not_granted') caps.dict = null; throw e; } },
          async stop() { L.active = false; try { await caps.dict.stop(); } catch { } await sleep(250); if (dictTarget === L) dictTarget = null; }
        };
        return L;
      }
      return SR ? srListen(SR, h) : null;
    },
    /* ---- recording ---- */
    canRecord() {
      if (!('MediaRecorder' in window) || !navigator.mediaDevices?.getUserMedia) return false;
      return api.inClaude ? !!caps.mic : true;
    },
    async record(o = {}) {
      if (!api.canRecord()) return null;
      try { return await recStart(o); } catch (e) { if (api.inClaude) caps.mic = false; return null; }
    },
    /* ---- AI explain (claude only) ---- */
    canExplain() { return !!caps.sample; },
    explain(prompt) { return caps.sample ? caps.sample.json(prompt, { modelTier: 'quick' }) : null; },
    canUpload() { return !!caps.assets; }
  };
  return api;
})();

/* ================= bộ nghe giọng tải về máy ================= */
const ASR = {
  st: 'off', prog: 0, lang: '', w: null, n: 0, wait: {}, size: { en: 73142244, zh: 84094094 },
  can() { return !window.claude && !!window.Worker && !!window.WebAssembly && typeof BigInt64Array !== 'undefined' && !!this.size[P.code] && platform.canRecord(); },
  ready() { return this.st === 'ready' && this.lang === P.code; },
  mb() { return Math.round((this.size[P.code] + 15e6) / 1e6); },
  ask(m, tr) { return new Promise((ok, no) => { const id = m.id = ++this.n; this.wait[id] = [ok, no]; this.w.postMessage(m, tr || []); setTimeout(() => { if (this.wait[id]) { delete this.wait[id]; no(new Error('timeout')); } }, m.load ? 9e5 : 45000); }); },
  has() { return store('vg2.asr.' + P.code) === '1'; },
  async load() {
    if (!this.can() || this.ready() || this.st === 'load') return this.ready();
    this.st = 'load'; this.prog = 0; this.lang = P.code; this.tell();
    try {
      if (!this.w) {
        this.w = new Worker('asr/worker.js');
        this.w.onmessage = ({ data: d }) => { if (d.prog != null) { this.prog = d.prog; this.tell(); return; } const q = this.wait[d.id]; if (!q) return; delete this.wait[d.id]; d.err ? q[1](new Error(d.err)) : q[0](d); };
        this.w.onerror = () => { Object.values(this.wait).forEach(q => q[1](new Error('worker'))); this.wait = {}; };
      }
      await this.ask({ load: P.code, total: this.size[P.code] });
      this.st = 'ready'; store('vg2.asr.' + P.code, '1'); try { navigator.storage?.persist?.(); } catch { }
    } catch (e) { this.st = 'fail'; try { this.w && this.w.terminate(); } catch { } this.w = null; }
    this.tell(); return this.ready();
  },
  tell() { document.querySelectorAll('[data-asr]').forEach(el => { el.innerHTML = asrInner(); }); },
  async pcm(blob) { const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(1, 1, 16000), ab = await blob.arrayBuffer(); const b = await new Promise((ok, no) => { const q = oc.decodeAudioData(ab, ok, no); if (q && q.then) q.then(ok, no); }); return b.getChannelData(0).slice(); },
  async text(pcm) { if (pcm.length < 3200) return ''; let m = 0; for (const v of pcm) if (Math.abs(v) > m) m = Math.abs(v); if (m < 0.004) return ''; if (m < 0.3) { const g = 0.3 / m; pcm = pcm.map(v => v * g); } return (await this.ask({ pcm }, [pcm.buffer])).text; }
};
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } }
function asrInner() {
  if (!ASR.can()) return '';
  const pc = Math.round(ASR.prog * 100), load = ASR.st === 'load', fail = ASR.st === 'fail', ok = ASR.ready();
  return `${PIC('ear')}<span class="asr-t"><b>Bộ nghe giọng</b><small>${ok ? 'Đã có trong máy' : load ? `Đang tải ${pc}%` : fail ? 'Tải chưa xong' : 'Nghe rõ hơn, nghe lại được giọng bạn'}</small>${load ? `<i class="asr-bar"><b style="width:${pc}%"></b></i>` : ''}</span>${ok ? `<span class="asr-ok">${I('check')}</span>` : load ? '' : `<button class="btn sm sec" data-asrget>${fail ? 'Thử lại' : `Tải ${ASR.mb()} MB`}</button>`}`;
}
const asrCard = () => ASR.can() && !ASR.ready() ? `<div class="asrcard" data-asr>${asrInner()}</div>` : '';
document.addEventListener('click', e => { if (e.target.closest('[data-asrget]')) ASR.load(); });
/* Một lượt nói. Có bộ nghe trong máy: ghi âm rồi chấm từ bản ghi. Chưa có: dùng bộ nghe của trình duyệt, và trên điện thoại không ghi âm cùng lúc vì hai bên giành micro của nhau. */
function hearTurn(h = {}) {
  const T = { local: false, active: false, blob: null, text: '' }; let lis = null, rec = null, iv = 0, t0 = 0, seen = '', err = null;
  const words = s => P.han ? s.replace(/[^\u4e00-\u9fff]/g, '').length : nWords(s), need = Math.max(1, words(h.target || ''));
  const end = e => { if (!T.active) return; err = e || err; clearInterval(iv); h.onEnd && h.onEnd(err); };
  T.start = async () => {
    T.active = true; t0 = performance.now(); T.local = ASR.ready();
    if (T.local) {
      rec = await platform.record(); if (!rec) { T.active = false; throw new Error('mic'); }
      if (!T.active) { rec.stop(); return; }
      iv = setInterval(() => { const n = performance.now(); h.onLevel && h.onLevel(rec.level); if (rec.voiceMs > 240 && n - rec.voiceAt > 2600) end(); else if (n - rec.startedAt > 60000) end(); else if (!rec.voiceMs && n - rec.startedAt > 12000) end('silent'); }, 120);
      return;
    }
    lis = platform.listen({ onPartial: t => { seen = t; h.onText && h.onText(t); }, onFinal: t => { if (ASR_CLAUDE()) { seen = (T._f = ((T._f || '') + ' ' + t).trim()); h.onText && h.onText(seen); } }, idle: t => words(t) >= need * 0.9 ? 1300 : 4000, onEnd: end });
    if (!lis) { T.active = false; throw new Error('mic'); }
    await lis.start();
    if (!IS_MOBILE) rec = await platform.record();
    if (!ASR_CLAUDE()) iv = setInterval(() => { if (!seen && performance.now() - t0 > 14000) end('silent'); }, 400);
  };
  T.stop = async () => {
    T.active = false; clearInterval(iv);
    if (lis) { const t = await lis.stop(); T.text = (t || seen || '').trim(); }
    if (rec) { T.blob = await rec.stop(); }
    if (T.local && T.blob) { try { T.text = await ASR.text(await ASR.pcm(T.blob)); } catch { ASR.st = 'fail'; T.err = 'asr'; } }
    if (!T.text && !T.err) T.err = err || (rec && T.local && !rec.voiceMs ? 'silent' : 'unclear');
    return T;
  };
  return T;
}
const ASR_CLAUDE = () => platform.listenKind() === 'claude';
const hearMsg = e => e === 'denied' || e === 'mic' ? 'Chưa mở được micro. Vào cài đặt của máy, cho phép trang này dùng micro.' : e === 'silent' ? 'Micro chưa thu được tiếng nào. Kiểm tra tai nghe Bluetooth hoặc nói gần máy hơn.' : e === 'fail' ? 'Bộ nghe của trình duyệt vừa bị ngắt. Bấm micro để thử lại.' : 'Có tiếng nhưng chưa nghe ra chữ. Đọc chậm và rõ hơn một chút.';
const canHear = () => platform.canListen() || ASR.ready();

/* máy có giọng đọc tiếng đang học không? Trả lời ngay nếu biết, nếu danh sách giọng chưa tải thì chờ tối đa 0,8 giây */
const voiceList = () => { try { return speechSynthesis.getVoices(); } catch { return []; } };
const voiceFits = vs => vs.some(v => String(v.lang).toLowerCase().startsWith(P.tts));
function deviceVoice() {
  if (platform.caps.tts) return true;
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
  const vs = voiceList(); if (vs.length) return voiceFits(vs);
  return new Promise(res => { let n = 0; const t = setInterval(() => { const v = voiceList(); if (v.length || ++n >= 8) { clearInterval(t); res(voiceFits(v)); } }, 100); });
}
const noVoiceMsg = () => toast(`Máy này chưa có giọng đọc ${P.lang_vi}.`);
/* pick a browser voice for a film character: {gender:'m'|'f', age:'child'|'young'|'adult'|'old', n:index} */
const FEM_RE = /female|woman|samantha|victoria|karen|moira|tessa|fiona|zira|aria|jenny|susan|serena|allison|\bava\b|kate|libby|sonia|emma|natasha|michelle|google us english/i;
const MAL_RE = /\bmale\b|\bman\b|daniel|\balex\b|fred|david|mark|\bguy\b|george|ryan|thomas|oliver|aaron|arthur|christopher|eric|james|\btom\b|rishi|google uk english male/i;
function pickVoice(who) {
  let vs = []; try { vs = speechSynthesis.getVoices().filter(x => x.lang.toLowerCase().startsWith(P.tts)); } catch { }
  const us = x => x.lang.replace('_', '-').toLowerCase() === P.sr.toLowerCase() ? 0 : 1;
  vs.sort((a, b) => us(a) - us(b));
  if (!who || !who.gender) return { v: vs[0] || null, pitch: 1 };
  const isM = who.gender === 'm';
  const pool = vs.filter(x => isM ? MAL_RE.test(x.name) : FEM_RE.test(x.name) && !MAL_RE.test(x.name));
  const v = pool.length ? pool[(who.n || 0) % pool.length] : vs[0] || null;
  let pitch = isM && !pool.length ? 0.72 : 1;
  pitch *= { child: 1.25, young: 1.1, adult: 1, old: 0.88 }[who.age] || 1;
  if (pool.length && pool.length < 2) pitch *= [1, 0.94, 1.06][(who.n || 0) % 3];
  return { v, pitch: clamp(pitch, 0.5, 1.6) };
}

/* ================= bundles (claude.ai artifact: few files) ================= */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const BUN = { on: false, cfg: null, imgs: {}, imgP: {}, jsonP: {} };
/* sync src for an image path: real path when unbundled, data URL when its bundle is loaded, else a blank marked for hydration */
function bimg(path) {
  if (!BUN.on || !path || typeof path !== 'string') return path;
  if (BUN.imgs[path]) return BUN.imgs[path];
  return path in BUN.cfg.img.map ? BLANK + '#b=' + encodeURIComponent(path) : path;
}
/* Safari vẽ bộ lọc SVG ở độ phân giải thấp nên tranh bị mờ. Tranh có sẵn thì dùng WebP (tools/make_webp.py):
   img/x.webp cho tranh to, img/s/x.webp cho tranh nhỏ. Tranh chỉ có SVG thì bỏ bộ lọc rồi mới hiện. */
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace(/\sfilter="url\([^"]*\)"/g, ''));
const artOf = (p, small) => typeof p === 'string' ? p.replace(/^img\/([^/]+)\.svg$/, small ? 'img/s/$1.webp' : 'img/$1.webp') : p;
function loadImgBundle(n) {
  if (BUN.imgP[n]) return BUN.imgP[n];
  const f = BUN.cfg.img.files[n]; if (!f) return Promise.resolve();
  return (BUN.imgP[n] = getJSON(f).then(obj => { if (obj && typeof obj === 'object') for (const [k, svg] of Object.entries(obj)) if (typeof svg === 'string') BUN.imgs[k] = svg.startsWith('data:') ? svg : svgURL(svg); hydrateImgs(); }));
}
function hydrateImgs() {
  if (!BUN.on) return;
  document.querySelectorAll('img[src*="#b="]').forEach(im => {
    const s = im.getAttribute('src') || ''; const i = s.indexOf('#b='); if (i < 0 || !s.startsWith('data:image/gif')) return;
    const path = decodeURIComponent(s.slice(i + 3));
    if (BUN.imgs[path]) im.setAttribute('src', BUN.imgs[path]); else if (path in BUN.cfg.img.map) loadImgBundle(BUN.cfg.img.map[path]);
  });
}
let hydT = 0;
const bunObs = new MutationObserver(() => { if (BUN.on && !hydT) hydT = requestAnimationFrame(() => { hydT = 0; hydrateImgs(); }); });
function bundleJSON(kind) { return BUN.jsonP[kind] || (BUN.jsonP[kind] = getJSON(BUN.cfg[kind]).then(o => o && typeof o === 'object' ? o : {})); }

/* ================= data ================= */
const D = { films: [], filmById: {}, news: [], newsById: {}, newsLoaded: false, index: [], byId: {}, timing: {}, words: {}, cur: null, pron: null, placement: null, lessons: {}, loaded: false };
const IMG = {};
const getJSON = (u, o) => fetch(u, o && typeof o === 'object' ? o : undefined).then(r => r.ok ? r.json() : null).catch(() => null);
const getFresh = u => getJSON(u, { cache: 'no-cache' }); /* daily files (news): always revalidate */
async function loadData() {
  const root = await getJSON('data/bundles.json');
  const pack = P.base ? await getJSON(P.base + 'data/bundles.json') : root;
  const bcfg = root && typeof root.lessons === 'string' ? { ...(pack || {}), img: root.img } : null;
  if (bcfg && typeof bcfg.lessons === 'string') {
    BUN.on = true; BUN.cfg = { ...bcfg, img: { map: bcfg.img?.map || {}, files: bcfg.img?.files || [] } };
    try { bunObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] }); } catch { }
  }
  const [index, timing, words, cur, pron, placement, films, chars, hanzi, path] = await Promise.all(['data/index.json', 'data/timing.json', 'data/words.json', 'data/curriculum.json', 'data/pron.json', 'data/placement.json', 'data/films.json', P.han ? 'data/chars.json' : null, P.han ? 'data/hanzi.json' : null, P.han ? 'data/path.json' : null].map(u => u ? getJSON(P.base + u) : null));
  D.films = (Array.isArray(films) ? films : []).filter(e => e && e.id).map(e => ({ ...e, kind: 'film', strand: 'film', level: LEVELS.includes(e.level) ? e.level : 'L3', parts: Array.isArray(e.parts) ? e.parts : [], voices: Array.isArray(e.voices) ? e.voices : [], speakers: Array.isArray(e.speakers) ? e.speakers : [] }));
  D.index = (Array.isArray(index) ? index : []).filter(e => e && e.id).map(e => ({ ...e, level: LEVELS.includes(e.level) ? e.level : 'L3', parts: Array.isArray(e.parts) ? e.parts : [], voices: Array.isArray(e.voices) ? e.voices : [] }));
  D.index.forEach((e, i) => { e._ord = i; D.byId[e.id] = e; });
  D.timing = timing && typeof timing === 'object' ? timing : {};
  /* bài có giọng thứ hai: đổi sang tên chung nữ / nam để lựa chọn của người học dùng được cho mọi bài */
  Object.values(D.timing).forEach(t => { if (t && t.alt && t.heart) { const m = t.alt.g === 'f'; t[m ? 'nam' : 'nu'] = t.heart; t[m ? 'nu' : 'nam'] = t.alt; delete t.heart; delete t.alt; } });
  D.index.forEach(e => { if (!D.timing[e.id] && e.word_count) e.duration_sec = estDur(e.word_count, e.level); });
  D.films.forEach((e, i) => { e._ord = i; D.filmById[e.id] = e; if (!D.byId[e.id]) D.byId[e.id] = e; });
  D.timing = timing && typeof timing === 'object' ? timing : {};
  D.chars = chars || {}; D.hanzi = hanzi; D.path = path; if (P.han) hzInit();
  D.words = words && typeof words === 'object' ? words : {};
  D.cur = cur || {}; D.pron = pron && Array.isArray(pron.units) ? pron : null; D.placement = placement || null;
  D.loaded = true;
}
function normLesson(L, meta) {
  L = (L && typeof L === 'object') ? L : {};
  meta = meta || {};
  L.id = L.id || meta.id; L.title = L.title || meta.title || ''; L.title_vi = L.title_vi || meta.title_vi || '';
  L.level = L.level || meta.level || 'L3'; L.cefr = L.cefr || meta.cefr || CEFR[L.level]; L.strand = L.strand || meta.strand || 'life';
  if (!Array.isArray(L.parts) || !L.parts.length) L.parts = [{ id: 'p1', title: L.title, sentences: Array.isArray(L.sentences) ? L.sentences : [] }];
  L.parts = L.parts.map((p, i) => ({ ...p, id: p.id || 'p' + (i + 1), sentences: (Array.isArray(p.sentences) ? p.sentences : []).filter(s => s && s.en) }));
  L.phrases = (Array.isArray(L.phrases) ? L.phrases : Array.isArray(L.vocab) ? L.vocab : []).filter(p => p && p.w);
  L.speakers = Array.isArray(L.speakers) ? L.speakers : [];
  L.flat = [];
  L.parts.forEach((p, pi) => { p.start = L.flat.length; p.sentences.forEach((s, li) => L.flat.push({ ...s, en: String(s.en), vi: s.vi || '', pi, li, gi: L.flat.length })); p.end = L.flat.length - 1; });
  const spk = {}; let n = 0;
  L.flat.forEach(s => { if (s.speaker && !(s.speaker in spk)) spk[s.speaker] = n++; });
  L.spkIdx = spk; L.multiSpk = Object.keys(spk).length > 1;
  L.spkName = id => (L.speakers.find(x => x.id === id) || {}).name || id;
  L.spkWho = id => { const i = L.speakers.findIndex(x => x.id === id); if (i < 0) return null; const sp = L.speakers[i]; const same = L.speakers.slice(0, i).filter(x => x.gender === sp.gender).length; return sp.gender ? { gender: sp.gender, age: sp.age, n: same } : null; };
  if (L.kind === 'film' || L.strand === 'film') { L.isFilm = true; L.kind = 'film'; L.strand = 'film'; }
  return L;
}
async function getLesson(id) {
  if (D.lessons[id]) return D.lessons[id];
  const kind = D.filmById[id] ? 'films' : 'lessons';
  const raw = BUN.on ? (await bundleJSON(kind))[id] || null : await getJSON(`${P.base}data/${kind}/${encodeURIComponent(id)}.json`);
  if (!raw && !D.byId[id]) return null;
  const L = normLesson(raw, D.byId[id]);
  if (!L.flat.length) return null;
  D.lessons[id] = L; return L;
}
function lessonVoices(L) {
  const t = D.timing[L.id] || {};
  let vs = Object.keys(t).filter(k => k !== 'phx' && t[k] && typeof t[k] === 'object' && L.parts.some(p => t[k][p.id] && Array.isArray(t[k][p.id].spans)));
  if (L.strand === 'song' && vs.includes('song')) return ['song', ...vs.filter(v => v !== 'song')];
  if (L.isNews && !vs.length) return platform.canSpeak() ? ['tts'] : [];
  if (L.isFilm && !vs.includes('cast')) { if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') vs.push('tts'); if (platform.caps.tts) vs.push('claude'); return vs; }
  if (platform.caps.tts && L.id !== 'review' && !vs.includes('cast')) vs.push('claude');
  if (!vs.length && platform.canSpeak()) vs.push('tts');
  return vs;
}
function trackFor(L, voice, gi) {
  const s = L.flat[gi]; if (!s) return null;
  if (s.track) return s.track;
  const p = L.parts[s.pi]; const t = D.timing[L.id]?.[voice]?.[p.id];
  if (!t || !t.file || !Array.isArray(t.spans) || !t.spans[s.li]) return null;
  return { file: t.file, span: t.spans[s.li] };
}
function lessonDur(meta) { return meta?.duration_sec || 0; }
function imgFor(meta, small) { if (meta.img_svg && typeof meta.img_svg === 'string' && /^\s*<svg[\s>]/i.test(meta.img_svg)) return svgURL(meta.img_svg); if (meta.kind === 'news') return meta.img && /^img\//.test(meta.img) ? bimg(artOf(meta.img, small)) : 'data:,'; return IMG[meta.id] || bimg(artOf(meta.img || `img/${meta.id}.svg`, small)); }
function thumbHTML(meta, opts = {}) {
  const done = ST.progress[meta.id]?.status === 'done';
  return `<div class="thumb" data-s="${esc(meta.strand)}"><img src="${esc(imgFor(meta, true))}" alt="" loading="lazy" decoding="async"><span class="ph">${esc(meta.title)}</span>${done && opts.done !== false ? `<span class="done" aria-label="Đã học">${I('check')}</span>` : ''}</div>`;
}
/* broken images -> styled placeholder */
document.addEventListener('error', e => {
  const t = e.target; if (!t || t.tagName !== 'IMG') return;
  const bad = () => { const p = t.closest('.thumb,.hero'); if (p) p.classList.add('broken'); };
  const src = t.getAttribute('src') || '', m = src.match(/^img\/(?:s\/)?([\w.-]+)\.webp$/); if (!m) return bad();
  fetch(`img/${m[1]}.svg`).then(r => r.ok ? r.text() : '').catch(() => '').then(s => { if (t.getAttribute('src') !== src) return; /^\s*(<\?xml|<svg)/.test(s) ? t.setAttribute('src', svgURL(s)) : bad(); });
}, true);

/* ================= audio engine (single element + rAF span tracking) ================= */
const AUD = new Audio(); AUD.preload = 'auto';
try { AUD.preservesPitch = true; } catch { }
const CLIP = new Audio(); CLIP.preload = 'auto'; try { CLIP.preservesPitch = true; } catch { }
const MINE = new Audio(); let mineTimer = 0;
const PL = { playing: false, tok: 0, raf: 0, listeners: new Set() };
const emitPL = () => PL.listeners.forEach(f => { try { f(); } catch { } });
function stopAll() {
  PL.tok++; cancelAnimationFrame(PL.raf);
  const c = PL.cancel; PL.cancel = null; if (c) c(false);
  try { AUD.pause(); } catch { } try { CLIP.pause(); } catch { }
  platform.stopSpeak(); stopMine();
  audHeard(); if (PL.playing) { PL.playing = false; emitPL(); }
}
function absUrl(u) { try { return new URL(u, location.href).href; } catch { return u; } }
const fileUrl = file => absUrl(P.base && /^audio\//.test(file) ? P.base + file : file);
/* phần tử tiếng từng báo lỗi thì phải nạp lại, nếu không bài đó câm luôn cho đến khi tắt app */
function setSrc(el, file) { const u = /^(blob|data):/.test(file) ? file : fileUrl(file); if (el.src !== u || el.error) { el.src = u; try { el.load(); } catch { } } }
/* Chạm đầu tiên trên màn hình: mở khóa cả ba phần tử tiếng để iPhone cho phát sau khi tải xong */
const HUSH = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
function unlockAudio() { for (const el of [AUD, CLIP, MINE]) { if (el.src) continue; el.src = HUSH; const p = el.play(); if (p) p.catch(() => { if (el.src === HUSH) el.removeAttribute('src'); }); } }
document.addEventListener('click', unlockAudio, { capture: true, once: true });
/* Tải cả tệp rồi cắt đúng từng câu. Tua trong tệp mp3 bị lệch, nên trước đây đầu câu dính tiếng câu bên cạnh. */
const PCM = new Map();
function loadPCM(file) {
  /* bản trong Claude gộp nhiều bài vào một tệp dài: giải nén cả tệp sẽ quá bộ nhớ điện thoại, nên phát thẳng và tua */
  if (window.claude || /set-\d+\.mp3$/.test(file)) return Promise.reject(new Error('joined'));
  const u = fileUrl(file); if (PCM.has(u)) { const v = PCM.get(u); PCM.delete(u); PCM.set(u, v); return v; }
  const get = async (n = 0) => { try { const r = await fetch(u); if (!r.ok) throw new Error('http ' + r.status); return await r.arrayBuffer(); } catch (e) { if (n < 2) { await sleep(500 * (n + 1)); return get(n + 1); } throw e; } };
  const pr = (async () => {
    const ab = await get(), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(1, 1, 24000);
    const b = await new Promise((ok, no) => { const q = oc.decodeAudioData(ab, ok, no); if (q && q.then) q.then(ok, no); });
    return { d: b.getChannelData(0), sr: b.sampleRate, urls: new Map() };
  })();
  PCM.set(u, pr); pr.catch(() => PCM.delete(u));
  while (PCM.size > 4) { const k = PCM.keys().next().value, old = PCM.get(k); PCM.delete(k); old.then(o => setTimeout(() => { o.urls.forEach(x => URL.revokeObjectURL(x)); if (o.all) URL.revokeObjectURL(o.all); }, 60000), () => { }); }
  return pr;
}
function wavURL(d, sr) {
  const n = d.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  const o = new Int16Array(b, 44); for (let i = 0; i < n; i++) o[i] = Math.max(-1, Math.min(1, d[i])) * 32767;
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
/* mẩu tiếng [s, e] giây, vào tiếng và ra tiếng êm, thêm chút lặng ở đầu để loa Bluetooth không nuốt âm đầu */
function cutURL(p, s, e) {
  const k = s.toFixed(3) + '-' + e.toFixed(3); if (p.urls.has(k)) return p.urls.get(k);
  const { d, sr } = p, a = Math.max(0, Math.round((s - 0.02) * sr)), b = Math.min(d.length, Math.round((e + 0.06) * sr)), pad = Math.round(0.08 * sr), f = Math.round(0.012 * sr);
  const out = new Float32Array(pad + Math.max(1, b - a) + pad); out.set(d.subarray(a, b), pad);
  for (let i = 0; i < f; i++) { out[pad + i] *= i / f; out[pad + b - a - 1 - i] *= i / f; }
  const u = wavURL(out, sr); p.urls.set(k, u); return u;
}
const warmLesson = (L, voice) => { const t = L && L.flat && L.flat.length && voice !== 'claude' ? trackFor(L, voice, 0) : null; if (t) loadPCM(t.file).catch(() => { }); };
function waitMeta(el) {
  if (el.readyState >= 1) return Promise.resolve(true);
  return new Promise(res => {
    const ok = () => { cl(); res(true); }, bad = () => { cl(); res(false); };
    const cl = () => { el.removeEventListener('loadedmetadata', ok); el.removeEventListener('error', bad); clearTimeout(t); };
    el.addEventListener('loadedmetadata', ok); el.addEventListener('error', bad);
    const t = setTimeout(bad, 12000);
    if (el.networkState === 0 || el.networkState === 3) { try { el.load(); } catch { bad(); } }
  });
}
/* tua xong hẳn mới phát, để không lọt tiếng ở chỗ cũ */
function seekTo(el, t) {
  if (Math.abs(el.currentTime - t) < 0.01) return Promise.resolve();
  return new Promise(res => { const ok = () => { el.removeEventListener('seeked', ok); clearTimeout(x); res(); }, x = setTimeout(ok, 1500); el.addEventListener('seeked', ok); try { el.pause(); el.currentTime = t; } catch { ok(); } });
}
/* play one sentence (or a sub-range) of L. resolves true when finished, false when interrupted/failed */
async function playOne(L, gi, opt, my) {
  const voice = opt.voice, rate = opt.rate || 1;
  const tr = voice === 'claude' ? null : trackFor(L, voice, gi);
  if (!tr) {
    let has = deviceVoice(); if (has !== true && has !== false) has = await has;
    if (my !== PL.tok) return false;
    if (!has) { PL.noVoice = true; return false; }
    const p = voice === 'claude' ? platform.speak(L.flat[gi].en, { rate }) : platform.speakAs(L.flat[gi].en, { rate, who: L.spkWho ? L.spkWho(L.flat[gi].speaker) : null });
    if (!p) return false;
    opt.onTick && opt.onTick(gi, 0.5);
    const okv = await p; return my === PL.tok && okv !== false;
  }
  let [s0, e0] = opt.range || tr.span, cut = false;
  let src = tr.file;
  const live = AUD.src === fileUrl(tr.file) && !AUD.paused; /* đang phát thẳng từ mạng thì cứ phát tiếp */
  if (!(opt.whole && live)) try { const w = loadPCM(tr.file), p = opt.whole ? await Promise.race([w, sleep(900).then(() => { throw 0; })]) : await w; if (my !== PL.tok) return false; if (opt.whole) src = p.all || (p.all = wavURL(p.d, p.sr)); else { src = cutURL(p, s0, e0); cut = true; e0 = 0.08 + (e0 - s0) + 0.08; s0 = 0.08; } } catch { }
  if (my !== PL.tok) return false;
  setSrc(AUD, src);
  if (!(await waitMeta(AUD)) || my !== PL.tok) return false;
  AUD.playbackRate = rate;
  const near = !cut && !AUD.paused && AUD.currentTime >= s0 - 0.9 && AUD.currentTime <= s0 + 0.15;
  if (!near) { await seekTo(AUD, cut ? 0 : Math.max(0, s0 - 0.03)); if (my !== PL.tok) return false; }
  try { await AUD.play(); } catch (e) { if (my !== PL.tok) return false; PL.blocked = e && e.name === 'NotAllowedError'; return false; }
  if (my !== PL.tok) { return false; }
  return new Promise(res0 => {
    let last = -1, still = performance.now();
    const res = v => { if (PL.cancel === res) PL.cancel = null; res0(v); };
    PL.cancel = res;
    const tick = () => {
      if (my !== PL.tok) return res(false);
      const t = AUD.currentTime;
      if (t !== last) { last = t; still = performance.now(); } else if (performance.now() - still > 12000) return res(false); /* mạng đứng */
      opt.onTick && opt.onTick(gi, clamp((t - s0) / Math.max(0.1, e0 - s0), 0, 1));
      if (t >= e0 + 0.04 || AUD.ended) {
        if (!opt.keepGoing) AUD.pause();
        return res(true);
      }
      PL.raf = requestAnimationFrame(tick);
    };
    PL.raf = requestAnimationFrame(tick);
  });
}
/* play sentences from..to of L. opt: voice, rate, rep, onSent(gi), onTick(gi,frac), onDone(), continuous */
async function playSeq(L, from, to, opt = {}) {
  stopAll(); await micIdle(); const my = PL.tok; audioMode('playback');
  PL.noVoice = false; PL.playing = true; emitPL(); audWait(my);
  const again = () => playSeq(L, from, to, opt0), opt0 = opt, tick = opt.onTick; opt = { ...opt, onTick: (g, f) => { audHeard(); tick && tick(g, f); } };
  const rep = opt.rep || 1;
  for (let gi = from; gi <= to; gi++) {
    for (let r = 0; r < rep; r++) {
      if (my !== PL.tok) return false;
      opt.onSent && opt.onSent(gi);
      const nextSameFile = rep === 1 && gi < to && (() => { const a = trackFor(L, opt.voice, gi), b = trackFor(L, opt.voice, gi + 1); return a && b && a.file === b.file; })();
      const ok = await playOne(L, gi, { ...opt, keepGoing: nextSameFile, whole: nextSameFile || (gi > from && rep === 1) }, my);
      if (my !== PL.tok) return false;
      if (!ok) { PL.playing = false; emitPL(); if (PL.noVoice) noVoiceMsg(); else audFail(again); return false; }
      if (r < rep - 1) await sleep(450 / (opt.rate || 1));
    }
  }
  if (my !== PL.tok) return false;
  try { AUD.pause(); } catch { }
  PL.playing = false; emitPL();
  opt.onDone && opt.onDone();
  return true;
}
/* clip from any file (word sprite, phrase audio, pron items, placement) */
async function playClip(file, s, e, rate = 1) {
  stopAll(); const my = PL.tok; audioMode('playback');
  let end = 0;
  if (e) { try { const p = await loadPCM(file); if (my !== PL.tok) return false; setSrc(CLIP, cutURL(p, s || 0, e)); } catch { setSrc(CLIP, file); end = e; } } else setSrc(CLIP, file);
  if (my !== PL.tok || !(await waitMeta(CLIP)) || my !== PL.tok) return false;
  CLIP.playbackRate = rate;
  await seekTo(CLIP, end || !e ? s || 0 : 0); if (my !== PL.tok) return false;
  try { await CLIP.play(); } catch { return false; }
  return new Promise(res0 => {
    const res = v => { if (PL.cancel === res) PL.cancel = null; res0(v); };
    PL.cancel = res;
    const tick = () => {
      if (my !== PL.tok) return res(false);
      if ((end && CLIP.currentTime >= end) || CLIP.ended) { CLIP.pause(); return res(true); }
      PL.raf = requestAnimationFrame(tick);
    };
    PL.raf = requestAnimationFrame(tick);
  });
}
const wkey = w => String(w).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]/g, '').replace(/^'+|'+$/g, '').trim();
function speakIfAble(t, rate) {
  const has = deviceVoice(), go = ok => { if (ok) return platform.speak(t, { rate }) || Promise.resolve(false); noVoiceMsg(); return Promise.resolve(false); };
  return has === true || has === false ? go(has) : has.then(go);
}
function sayWord(w, rate = 1) {
  const seg = D.words[wkey(w)];
  if (seg) return playClip(`audio/words-${seg[2] || 0}.mp3`, seg[0], seg[1], rate);
  stopAll(); return speakIfAble(w, Math.max(0.6, rate));
}
function sayText(text, rate = 1) {
  if (!text) return Promise.resolve(false);
  if (D.words[wkey(text)]) return sayWord(text, rate);
  stopAll(); return speakIfAble(text, rate);
}
/* my recording playback */
function stopMine() { clearTimeout(mineTimer); try { MINE.pause(); } catch { } }
function playMine(url, from = 0, to = 0) {
  return new Promise(async res => {
    stopMine();
    if (!url) return res(false);
    audioMode('playback');
    if (MINE.src !== url) MINE.src = url;
    await waitMeta(MINE);
    try { MINE.currentTime = from; } catch { }
    try { await MINE.play(); } catch { return res(false); }
    const ms = to > from ? (to - from) * 1000 : (isFinite(MINE.duration) ? MINE.duration * 1000 : 6000);
    mineTimer = setTimeout(() => { MINE.pause(); res(true); }, ms + 100);
    MINE.onended = () => { clearTimeout(mineTimer); res(true); };
  });
}

/* ================= transcript normalisation + scoring (LCS) ================= */
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function n2w(n) {
  n = +n; if (!isFinite(n)) return '';
  if (n < 20) return NUM[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + NUM[n % 10] : '');
  if (n < 1000) return NUM[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + n2w(n % 100) : '');
  if (n < 1e6) return n2w(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + n2w(n % 1000) : '');
  if (n < 1e9) return n2w(Math.floor(n / 1e6)) + ' million' + (n % 1e6 ? ' ' + n2w(n % 1e6) : '');
  return String(n);
}
const ALIAS = { ok: 'okay', lee: 'li', leigh: 'li', hanoy: 'hanoi', hamoi: 'hanoi', fuh: 'pho', fur: 'pho', alright: 'all right', percent: 'percent', mr: 'mister', mrs: 'missus', dr: 'doctor', gonna: 'going to', wanna: 'want to' };
const EXP = { "can't": 'can not', cannot: 'can not', "won't": 'will not', "let's": 'let us', "shan't": 'shall not', "ain't": 'is not' };
function norm(text) {
  let s = ' ' + String(text).toLowerCase().replace(/[’‘`]/g, "'") + ' ';
  s = s.replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/\$(\d+)/g, (m, a) => ' ' + n2w(a) + ' dollars ').replace(/(\d+)\s?%/g, (m, a) => ' ' + n2w(a) + ' percent ')
    .replace(/(\d+):(\d\d)/g, (m, a, b) => ' ' + n2w(a) + (b === '00' ? '' : ' ' + n2w(b)) + ' ')
    .replace(/(\d+)(st|nd|rd|th)\b/g, '$1').replace(/\d+/g, m => ' ' + n2w(m) + ' ')
    .replace(/-/g, ' ').replace(/[^a-z' ]/g, ' ');
  return s.split(/\s+/).filter(Boolean).flatMap(w => {
    w = w.replace(/^'+|'+$/g, ''); if (!w) return [];
    if (EXP[w]) return EXP[w].split(' ');
    const m = w.match(/^(.+?)(n't|'m|'re|'ve|'ll|'d|'s)$/);
    if (m) return [m[1], { "n't": 'not', "'m": 'am', "'re": 'are', "'ve": 'have', "'ll": 'will', "'d": 'would', "'s": 'is' }[m[2]]];
    return [w];
  }).flatMap(w => (ALIAS[w] || w).split(' '));
}
/* Chinese: compare by sound. Same syllable, wrong tone = sai thanh, chưa tính là đúng */
const DIG = '零一二三四五六七八九';
function hanNum(n) { n = +n; if (n < 10) return DIG[n]; if (n < 20) return '十' + (n % 10 ? DIG[n % 10] : ''); if (n < 100) return DIG[Math.floor(n / 10)] + '十' + (n % 10 ? DIG[n % 10] : ''); if (n < 1000) return DIG[Math.floor(n / 100)] + '百' + (n % 100 ? (n % 100 < 10 ? '零' : n % 100 < 20 ? '一' : '') + hanNum(n % 100) : ''); return String(n).split('').map(d => DIG[d]).join(''); }
function scoreHan(target, said) {
  const words = String(target).match(/[\u3400-\u9fff][^\u3400-\u9fff]*/g) || [];
  const key = c => (D.chars && D.chars[c]) || c, base = c => String(key(c)).replace(/\d/g, '');
  const tt = words.map(w => w[0]), ss = (String(said || '').replace(/\d+/g, hanNum).match(/[\u3400-\u9fff]/g) || []);
  const n = tt.length, m = ss.length, dp = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
  const sim = (a, b) => a === b || key(a) === key(b) ? 1 : base(a) === base(b) ? .5 : 0;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const s = sim(tt[i], ss[j]); dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1], s ? dp[i + 1][j + 1] + s : 0); }
  const hit = new Array(n).fill(0); let i = 0, j = 0;
  while (i < n && j < m) { const s = sim(tt[i], ss[j]); if (s && Math.abs(dp[i][j] - (dp[i + 1][j + 1] + s)) < 1e-4) { hit[i] = s; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const okWord = hit.map(h => h === 1);
  return { pct: pctOf(words, okWord), words, okWord, tone: hit.map(h => h === .5), wrong: uniq(tt.filter((_, k) => !okWord[k])), said: said || '' };
}
/* phiên âm có dấu của một tên chữ Hán, lấy từ bảng chữ */
const TONE = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
function pyMark(k) { let s = k.slice(0, -1).replace('v', 'ü'); const t = +k.slice(-1); if (t < 1 || t > 4) return s; const i = /[ae]/.test(s) ? s.search(/[ae]/) : s.includes('ou') ? s.indexOf('o') : Math.max(...[...s].map((c, j) => TONE[c] ? j : -1)); return i < 0 ? s : s.slice(0, i) + TONE[s[i]][t - 1] + s.slice(i + 1); }
const pyOf = t => P.han && D.chars ? (String(t).match(/[\u3400-\u9fff]/g) || []).map(c => D.chars[c] ? pyMark(D.chars[c]) : '').filter(Boolean).join(' ') : '';
const spkHTML = n => { const py = pyOf(n); return `<span data-c>${esc(n)}</span>${py ? `<small class="spy" data-c>${esc(py)}</small>` : ''}`; };
/* returns {pct, words[], okWord[], wrong[]} */
function scoreSpeech(target, said) {
  if (P.han) return scoreHan(target, said);
  const words = String(target).match(/\S+/g) || [];
  const tt = []; words.forEach((w, wi) => norm(w).forEach(t => tt.push({ t, wi })));
  const ss = norm(said || '');
  const n = tt.length, m = ss.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = tt[i].t === ss[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Array(n).fill(false); let i = 0, j = 0;
  while (i < n && j < m) { if (tt[i].t === ss[j]) { hit[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const okWord = words.map((w, wi) => { const own = tt.map((x, k) => x.wi === wi ? hit[k] : null).filter(x => x !== null); return own.length ? own.every(Boolean) : true; });
  const wrong = uniq(words.filter((w, k) => !okWord[k]).map(w => w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '')).filter(Boolean));
  return { pct: pctOf(words, okWord), words, okWord, wrong, said: said || '' };
}
/* pronunciation hints for missed words (heuristic, for Vietnamese speakers) */
/* chữ s, z cuối từ: 's' xì nhẹ · 'z' rung cổ · 'iz' đọc thành một tiếng · '0' từ vốn có s ở cuối, không phải đuôi */
const S_OWN = /^(this|us|yes|gas|bus|plus|thus|perhaps|christmas|atlas|canvas|bias|chaos|texas|kansas|focus|campus|virus|bonus|status|basis|analysis|crisis|tennis|paris)$|ss$|[^aeo]us$|ous$|sis$/;
const Z_OWN = /^(is|was|his|has|as|does|always|news|series|species|whose|quiz|jazz)$/;
function sKind(w) {
  w = String(w).toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z]+|[^a-z']+$/g, '').replace(/'$/, '');
  if (!/[sz]$/.test(w)) return null;
  if (Z_OWN.test(w) || /z$/.test(w)) return 'z0';
  if (S_OWN.test(w)) return '0';
  if (/'s$/.test(w)) return /([ptkf]|th)'s$/.test(w) ? 's' : /([sxz]|ch|sh|ce|ge)'s$/.test(w) ? 'iz' : 'z';
  if (/aches$/.test(w) && /^(head|tooth|stomach|back|heart)?aches$/.test(w)) return 's';
  if (/([sxzcg]|ch|sh)es$/.test(w)) return 'iz';
  if (/([ptkfc]|[^aeiou]th|onth|laugh|cough|graph|photograph)s$|[ptkf]es$/.test(w)) return 's';
  return 'z';
}
const S_TIP = { s: 'Đọc rõ đuôi -s: để hơi xì nhẹ, cổ không rung.', z: 'Đuôi -s ở đây đọc là z: cổ hơi rung.', z0: 'Âm cuối ở đây là z: cổ hơi rung, đừng đọc thành s.', iz: 'Đuôi -es ở đây đọc thành một tiếng riêng, nghe như “ịz”.', 0: 'Từ này kết thúc bằng s: để hơi xì nhẹ, cổ không rung.' };
/* đếm từ (tiếng Trung: chữ) đọc đúng trong câu */
const isWord = w => P.han ? HAN.test(w) : /[A-Za-z0-9]/.test(w);
function tally(r) { let n = 0, ok = 0; r.words.forEach((w, k) => { if (isWord(w)) { n++; if (r.okWord[k]) ok++; } }); return { n, ok }; }
/* mức điểm tính đúng từ con số người học nhìn thấy: số từ đúng trên tổng số từ */
const pctOf = (words, okWord) => { const t = tally({ words, okWord }); return t.n ? Math.round(t.ok / t.n * 100) : 0; };
const tallyText = t => `Đúng ${t.ok}/${t.n} ${P.han ? 'chữ' : 'từ'}`;
const cleanW = w => P.han ? (String(w).match(HAN) || [w])[0] : String(w).replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
const SOUND_RULES = [
  { id: 'th', re: /th/, unit: 'P07', vi: 'âm th', tip: 'Đặt đầu lưỡi giữa hai hàm răng rồi thổi nhẹ. Đừng đọc thành “t” hay “đ”.' },
  { id: 'ed', re: /[a-z]ed$/, unit: 'P03', vi: 'đuôi -ed', tip: 'Đuôi -ed đọc là t, d hoặc ịd. Đừng bỏ âm cuối.' },
  { id: 'final_s', re: { test: w => !!sKind(w) }, unit: 'P02', vi: 'đuôi -s', tip: '' },
  { id: 'final_stop', re: /[ptkdb]$|[^n]g$/, unit: 'P01', vi: 'âm cuối t, k, p', tip: 'Đọc rõ âm cuối. Từ sau bắt đầu bằng a, e, i, o, u thì đọc nối sang.' },
  { id: 'cluster', re: /^(str|spr|scr|spl|st|sp|sk|sl|pl|pr|tr|cr|gr|br|fr|fl|cl|bl|gl|dr)/, unit: 'P06', vi: 'hai, ba âm đi liền ở đầu từ', tip: 'Đọc liền nhau, đừng chèn “ơ” vào giữa.' },
  { id: 'final_l', re: /l$|ll$/, unit: 'P04', vi: 'âm l ở cuối từ', tip: 'Hết từ, đưa đầu lưỡi chạm phía sau răng trên.' },
  { id: 'sh', re: /sh|tion|sion|ci[ao]/, unit: 'P08', vi: 'âm sh', tip: 'Tròn môi, lưỡi lùi lại một chút, như khi nói “suỵt”.' },
  { id: 'vw', re: /^[vw]/, unit: 'P11', vi: 'âm v và w', tip: 'v: răng trên chạm môi dưới. w: tròn môi, răng không chạm môi.' }
];
function wordHint(w) {
  if (P.han) { const k = D.chars && D.chars[String(w)[0]]; const t = k && +k.slice(-1); return ({ 1: 'Thanh 1: giữ giọng cao và đều.', 2: 'Thanh 2: đưa giọng từ giữa lên cao, gần như dấu sắc.', 3: 'Thanh 3: hạ giọng xuống thấp rồi hơi nhấc lên.', 4: 'Thanh 4: từ cao xuống thật nhanh và dứt khoát.' })[t] || 'Đọc nhẹ và ngắn.'; }
  const lw = String(w).toLowerCase();
  const tr = trickyList().find(t => t.w.toLowerCase() === lw);
  if (tr) return (tr.wrong_vi ? `Hay đọc sai thành “${tr.wrong_vi}”. ` : '') + (tr.note_vi || '') + (tr.ipa ? ` ${tr.ipa}` : '');
  const r = SOUND_RULES.find(r => r.re.test(lw));
  if (r?.id === 'final_s') return S_TIP[sKind(lw)];
  return r ? r.tip : 'Nghe mẫu, đọc to theo 2–3 lần rồi nói lại cả câu.';
}
function weakSoundsFrom(words) {
  if (P.han) return [];
  const cnt = {};
  words.forEach(w => { const lw = String(w).toLowerCase(); SOUND_RULES.forEach(r => { if (r.re.test(lw)) cnt[r.id] = (cnt[r.id] || 0) + 1; }); });
  return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
}
const soundVi = id => (SOUND_RULES.find(r => r.id === id) || {}).vi || id;
const soundUnit = id => (SOUND_RULES.find(r => r.id === id) || {}).unit;

/* ================= pronunciation data (pron.json, else curriculum fallback) ================= */
function pronUnits() {
  if (D.pron) return D.pron.units.filter(u => u && u.id).map(u => ({ ...u, items: (u.items || []).map(x => typeof x === 'string' ? { text: x } : x).filter(x => x && x.text), tips_vi: u.tips_vi || [] }));
  return (D.cur?.pronunciation_units || []).map(u => ({ id: u.id, title: u.title, title_vi: u.title, goal_vi: u.goal, explain_vi: u.angle_vi, tips_vi: [], items: (u.items || []).map(t => ({ text: t })), level: u.suggested_from_level, fallback: true }));
}
function trickyList() {
  if (D.pron && Array.isArray(D.pron.tricky)) return D.pron.tricky.filter(t => t && t.w);
  return (D.cur?.tricky_words || []).map(t => ({ w: t.word, ipa: t.ipa, wrong_vi: t.common_error_vi }));
}
function unitById(id) { return pronUnits().find(u => u.id === id); }
function recommendedUnits() { return uniq((ST.profile.weakSounds || []).map(soundUnit).filter(Boolean)); }
