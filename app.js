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

/* ================= language packs: everything that differs between languages lives here =================
   To add a language: put its data in site/lang/<code>/, add an entry here, set ready:true. See QUY_TRINH_THEM_NGON_NGU.md */
const PACKS = {
  en: { code: 'en', name: 'English', name_vi: 'Tiếng Anh', lang_vi: 'tiếng Anh', glyph: 'Aa', ready: true, base: '', sr: 'en-US', tts: 'en', news: true, start: 'L3',
    labels: { L1: 'A1', L2: 'A2', L3: 'B1', L4: 'B2', L5: 'C1', L6: 'C1+' }, voices: ['heart', 'michael', 'fenrir', 'emma'],
    levels: [
      { level: 'L1', n: 1, name: 'Mới bắt đầu', desc: 'Câu ngắn, nói chậm' }, { level: 'L3', n: 2, name: 'Nói được chút ít', desc: 'Chuyện hằng ngày' },
      { level: 'L4', n: 3, name: 'Khá', desc: 'Họp và bài nói' }, { level: 'L5', n: 4, name: 'Tốt', desc: 'Nghe tốc độ thường' }] },
  zh: { code: 'zh', name: '中文', name_vi: 'Tiếng Trung', lang_vi: 'tiếng Trung', glyph: '你', ready: true, base: 'lang/zh/', sr: 'zh-CN', tts: 'zh', news: false, start: 'L1', han: true,
    labels: { L1: 'HSK 1', L2: 'HSK 2', L3: 'HSK 3', L4: 'HSK 4' }, voices: ['heart'],
    level_names: { L1: 'Nhập môn', L2: 'Đời thường', L3: 'Kể chuyện', L4: 'Bài nói' },
    voice_meta: { heart: { name: 'Giọng nữ', desc: 'Tiếng phổ thông' } },
    levels: [
      { level: 'L1', n: 1, name: 'Chưa biết gì', desc: 'Học từ số 0' }, { level: 'L2', n: 2, name: 'Biết chút ít', desc: 'Chào hỏi, mua đồ' },
      { level: 'L3', n: 3, name: 'Nói được', desc: 'Kể chuyện, nêu ý kiến' }, { level: 'L4', n: 4, name: 'Khá', desc: 'Nghe bài nói dài' }],
    pgroups: [{ title: 'Thanh điệu', test: n => n <= 3 }, { title: 'Âm', test: n => n >= 4 && n <= 13 }, { title: 'Nói cả câu', test: n => n >= 14 }] },
  ko: { code: 'ko', name: '한국어', name_vi: 'Tiếng Hàn', glyph: '한' }, th: { code: 'th', name: 'ไทย', name_vi: 'Tiếng Thái', glyph: 'ก' },
  fr: { code: 'fr', name: 'Français', name_vi: 'Tiếng Pháp', glyph: 'Çç' }, de: { code: 'de', name: 'Deutsch', name_vi: 'Tiếng Đức', glyph: 'ß' },
  it: { code: 'it', name: 'Italiano', name_vi: 'Tiếng Ý', glyph: 'Èè' }, es: { code: 'es', name: 'Español', name_vi: 'Tiếng Tây Ban Nha', glyph: 'Ññ' }
};
const TARGET = (() => { let t = null; try { t = localStorage.getItem('vg2.target'); } catch { } return PACKS[t]?.ready ? t : 'en'; })();
const P = PACKS[TARGET];
const LEVELS = Object.keys(P.labels), CEFR = P.labels;
document.documentElement.dataset.target = TARGET;
if (P.han) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap'; document.head.appendChild(l); }
/* change the language being learned: carries name + settings over, progress is kept per language */
function switchTarget(code, hash = '#/welcome/2') {
  if (!PACKS[code]?.ready) return;
  if (code === TARGET) { location.hash = hash; return; }
  try {
    const k = 'vg2.state' + (code === 'en' ? '' : '.' + code);
    let other = null; try { other = JSON.parse(localStorage.getItem(k)); } catch { }
    if (!other) { const u = { ...ST.profile.uiPrefs, voice: 'heart' }; other = { v: 2, updatedAt: 0, profile: { name: ST.profile.name, goals: ST.profile.goals, level: PACKS[code].start, uiPrefs: u }, schedule: ST.schedule }; }
    else { other.profile = { ...other.profile, name: ST.profile.name }; Object.assign(other.profile.uiPrefs || {}, { theme: prefs().theme, lang: prefs().lang }); }
    localStorage.setItem(k, JSON.stringify(other)); localStorage.setItem('vg2.target', code);
    history.replaceState(null, '', location.pathname + location.search + (other.onboarded ? '#/today' : hash)); location.reload();
  } catch { toast('Máy đang chặn lưu dữ liệu nên chưa đổi được ngôn ngữ.'); }
}
/* ---- Chinese text helpers ---- */
const HAN = /[\u3400-\u9fff]/;
const sylOf = s => String(s || '').trim().split(/\s+/).filter(Boolean);
/* html of a slice [a,b) of text with pinyin above each character */
function hanHTML(text, py, a = 0, b = text.length) {
  const sy = sylOf(py); let k = 0, h = '';
  for (let i = 0; i < text.length && i < b; i++) {
    const c = text[i], is = HAN.test(c), p = is ? sy[k++] : '';
    if (i < a) continue;
    h += is && p ? `<ruby>${c}<rt>${esc(p)}</rt></ruby>` : esc(c);
  }
  return h;
}
/* text of a sentence for display (plain in alphabetic languages, with pinyin in Chinese) */
const sentText = (s, a, b) => P.han ? hanHTML(s.en, s.py, a, b) : esc(a == null ? s.en : s.en.slice(a, b));
const nWords = t => P.han ? (String(t).match(/[\u3400-\u9fff]/g) || []).length / 1.6 : String(t).split(/\s+/).length;
const wordJoin = P.han ? '' : ' ';

const lvlN = l => Math.max(0, LEVELS.indexOf(l));
const STRANDS = [
  { id: 'news', name: 'Tin tức', short: 'Tin tức' }, { id: 'work', name: 'Công việc' }, { id: 'life', name: 'Đời sống' },
  { id: 'talk', name: 'Bài nói' }, { id: 'drama', name: 'Hội thoại' }, { id: 'rhythm', name: 'Bài vè' },
  { id: 'film', name: 'Phim hoạt hình', short: 'Phim ngắn' }
];
const strandName = (id, short) => { const s = STRANDS.find(x => x.id === id) || {}; return (short && s.short) || s.name || 'Bài học'; };
const VOICE_META = {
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
function scoreCls(p) { return p == null ? 'na' : p >= 85 ? 'hi' : p >= 70 ? 'md' : 'lo'; }
function scoreChip(p) { return `<span class="score ${scoreCls(p)}">${p == null ? '–' : Math.round(p)}</span>`; }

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
            u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
            setTimeout(res, 2000 + text.length * 120);
          } catch { res(); }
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
    canListen() { return !!caps.dict || !!SR; },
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
      if (SR) {
        let rec = null;
        const L = {
          active: false,
          async start() {
            L.active = true;
            const mk = () => {
              rec = new SR(); rec.lang = P.sr; rec.continuous = !!h.continuous; rec.interimResults = true; rec.maxAlternatives = 1;
              rec.onresult = e => {
                let interim = '';
                for (let i = e.resultIndex; i < e.results.length; i++) {
                  const r = e.results[i], t = r[0] && r[0].transcript || '';
                  if (r.isFinal) { if (t.trim()) h.onFinal && h.onFinal(t.trim(), performance.now()); } else interim += t;
                }
                if (interim) h.onPartial && h.onPartial(interim);
              };
              rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { L.denied = true; L.active = false; } };
              rec.onend = () => { if (L.active && h.continuous && !L.denied) { try { mk(); rec.start(); } catch { L.active = false; h.onEnd && h.onEnd(); } } else { L.active = false; h.onEnd && h.onEnd(L.denied ? 'denied' : null); } };
            };
            mk(); rec.start();
          },
          async stop() { L.active = false; try { rec && rec.stop(); } catch { } await sleep(300); }
        };
        return L;
      }
      return null;
    },
    /* ---- recording ---- */
    canRecord() {
      if (!('MediaRecorder' in window) || !navigator.mediaDevices?.getUserMedia) return false;
      return api.inClaude ? !!caps.mic : true;
    },
    async record() {
      if (!api.canRecord()) return null;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = []; const mr = new MediaRecorder(stream);
        mr.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
        const startedAt = performance.now(); mr.start(250);
        return {
          startedAt,
          stop: () => new Promise(res => {
            const done = () => { stream.getTracks().forEach(t => t.stop()); res(chunks.length ? new Blob(chunks, { type: mr.mimeType || 'audio/webm' }) : null); };
            if (mr.state === 'inactive') return done();
            mr.onstop = done; try { mr.stop(); } catch { done(); }
          })
        };
      } catch { if (api.inClaude) caps.mic = false; return null; }
    },
    /* ---- AI explain (claude only) ---- */
    canExplain() { return !!caps.sample; },
    explain(prompt) { return caps.sample ? caps.sample.json(prompt, { modelTier: 'quick' }) : null; },
    canUpload() { return !!caps.assets; }
  };
  return api;
})();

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
function loadImgBundle(n) {
  if (BUN.imgP[n]) return BUN.imgP[n];
  const f = BUN.cfg.img.files[n]; if (!f) return Promise.resolve();
  return (BUN.imgP[n] = getJSON(f).then(obj => { if (obj && typeof obj === 'object') for (const [k, svg] of Object.entries(obj)) if (typeof svg === 'string') BUN.imgs[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); hydrateImgs(); }));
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
  const [index, timing, words, cur, pron, placement, films, chars] = await Promise.all(['data/index.json', 'data/timing.json', 'data/words.json', 'data/curriculum.json', 'data/pron.json', 'data/placement.json', 'data/films.json', P.han ? 'data/chars.json' : null].map(u => u ? getJSON(P.base + u) : null));
  D.films = (Array.isArray(films) ? films : []).filter(e => e && e.id).map(e => ({ ...e, kind: 'film', strand: 'film', level: LEVELS.includes(e.level) ? e.level : 'L3', parts: Array.isArray(e.parts) ? e.parts : [], voices: Array.isArray(e.voices) ? e.voices : [], speakers: Array.isArray(e.speakers) ? e.speakers : [] }));
  D.index = (Array.isArray(index) ? index : []).filter(e => e && e.id).map(e => ({ ...e, level: LEVELS.includes(e.level) ? e.level : 'L3', parts: Array.isArray(e.parts) ? e.parts : [], voices: Array.isArray(e.voices) ? e.voices : [] }));
  D.index.forEach((e, i) => { e._ord = i; D.byId[e.id] = e; });
  D.timing = timing && typeof timing === 'object' ? timing : {};
  D.index.forEach(e => { if (!D.timing[e.id] && e.word_count) e.duration_sec = estDur(e.word_count, e.level); });
  D.films.forEach((e, i) => { e._ord = i; D.filmById[e.id] = e; if (!D.byId[e.id]) D.byId[e.id] = e; });
  D.timing = timing && typeof timing === 'object' ? timing : {};
  D.chars = chars || {};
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
  if (L.isNews) return platform.canSpeak() ? ['tts'] : [];
  const t = D.timing[L.id] || {};
  const vs = Object.keys(t).filter(k => k !== 'phx' && t[k] && typeof t[k] === 'object' && L.parts.some(p => t[k][p.id] && Array.isArray(t[k][p.id].spans)));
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
function imgFor(meta) { if (meta.img_svg && typeof meta.img_svg === 'string' && /^\s*<svg[\s>]/i.test(meta.img_svg)) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(meta.img_svg); if (meta.kind === 'news') return meta.img && /^img\//.test(meta.img) ? bimg(meta.img) : 'data:,'; return IMG[meta.id] || bimg(meta.img || `img/${meta.id}.svg`); }
function thumbHTML(meta, opts = {}) {
  const done = ST.progress[meta.id]?.status === 'done';
  return `<div class="thumb" data-s="${esc(meta.strand)}"><img src="${esc(imgFor(meta))}" alt="" loading="lazy" decoding="async"><span class="ph">${esc(meta.title)}</span>${done && opts.done !== false ? `<span class="done" aria-label="Đã học">${I('check')}</span>` : ''}</div>`;
}
/* broken images -> styled placeholder */
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG') { const p = t.closest('.thumb,.hero'); if (p) p.classList.add('broken'); } }, true);

/* ================= audio engine (single element + rAF span tracking) ================= */
const AUD = new Audio(); AUD.preload = 'auto';
try { AUD.preservesPitch = true; } catch { }
const CLIP = new Audio(); CLIP.preload = 'auto';
const PL = { playing: false, tok: 0, raf: 0, listeners: new Set() };
const emitPL = () => PL.listeners.forEach(f => { try { f(); } catch { } });
function stopAll() {
  PL.tok++; cancelAnimationFrame(PL.raf);
  const c = PL.cancel; PL.cancel = null; if (c) c(false);
  try { AUD.pause(); } catch { } try { CLIP.pause(); } catch { }
  platform.stopSpeak(); stopMine();
  if (PL.playing) { PL.playing = false; emitPL(); }
}
function absUrl(u) { try { return new URL(u, location.href).href; } catch { return u; } }
function setSrc(el, file) { const u = absUrl(P.base && /^audio\//.test(file) ? P.base + file : file); if (el.src !== u) { el.src = u; } }
function waitMeta(el) {
  if (el.readyState >= 1) return Promise.resolve(true);
  return new Promise(res => {
    const ok = () => { cl(); res(true); }, bad = () => { cl(); res(false); };
    const cl = () => { el.removeEventListener('loadedmetadata', ok); el.removeEventListener('error', bad); clearTimeout(t); };
    el.addEventListener('loadedmetadata', ok); el.addEventListener('error', bad);
    const t = setTimeout(bad, 8000);
    if (el.networkState === 0) { try { el.load(); } catch { bad(); } }
  });
}
/* play one sentence (or a sub-range) of L. resolves true when finished, false when interrupted/failed */
async function playOne(L, gi, opt, my) {
  const voice = opt.voice, rate = opt.rate || 1;
  const tr = voice === 'claude' ? null : trackFor(L, voice, gi);
  if (!tr) {
    const p = voice === 'claude' ? platform.speak(L.flat[gi].en, { rate }) : platform.speakAs(L.flat[gi].en, { rate, who: L.spkWho ? L.spkWho(L.flat[gi].speaker) : null });
    if (!p) return false;
    opt.onTick && opt.onTick(gi, 0.5);
    await p; return my === PL.tok;
  }
  const [s0, e0] = opt.range || tr.span;
  setSrc(AUD, tr.file);
  if (!(await waitMeta(AUD)) || my !== PL.tok) return false;
  AUD.playbackRate = rate;
  const near = !AUD.paused && AUD.currentTime >= s0 - 0.9 && AUD.currentTime <= s0 + 0.15;
  if (!near) { try { AUD.currentTime = Math.max(0, s0 - 0.03); } catch { } }
  try { await AUD.play(); } catch { return false; }
  if (my !== PL.tok) return false;
  return new Promise(res0 => {
    const res = v => { if (PL.cancel === res) PL.cancel = null; res0(v); };
    PL.cancel = res;
    const tick = () => {
      if (my !== PL.tok) return res(false);
      const t = AUD.currentTime;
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
  stopAll(); const my = PL.tok;
  PL.playing = true; emitPL();
  const rep = opt.rep || 1;
  for (let gi = from; gi <= to; gi++) {
    for (let r = 0; r < rep; r++) {
      if (my !== PL.tok) return false;
      opt.onSent && opt.onSent(gi);
      const nextSameFile = rep === 1 && gi < to && (() => { const a = trackFor(L, opt.voice, gi), b = trackFor(L, opt.voice, gi + 1); return a && b && a.file === b.file; })();
      const ok = await playOne(L, gi, { ...opt, keepGoing: nextSameFile }, my);
      if (my !== PL.tok) return false;
      if (!ok) { PL.playing = false; emitPL(); toast('Chưa phát được câu này. Bạn thử lại nhé.'); return false; }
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
  stopAll(); const my = PL.tok;
  setSrc(CLIP, file);
  if (!(await waitMeta(CLIP)) || my !== PL.tok) return false;
  CLIP.playbackRate = rate;
  try { CLIP.currentTime = s || 0; } catch { }
  try { await CLIP.play(); } catch { return false; }
  const end = e || CLIP.duration || 0;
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
function sayWord(w, rate = 1) {
  const seg = D.words[wkey(w)];
  if (seg) return playClip(`audio/words-${seg[2] || 0}.mp3`, seg[0], seg[1], rate);
  stopAll();
  const p = platform.speak(w, { rate: Math.max(0.6, rate) });
  if (!p) toast('Chưa có âm thanh mẫu cho từ này.');
  return p || Promise.resolve(false);
}
function sayText(text, rate = 1) {
  if (!text) return Promise.resolve(false);
  if (D.words[wkey(text)]) return sayWord(text, rate);
  stopAll();
  const p = platform.speak(text, { rate });
  if (!p) toast('Máy này chưa có giọng đọc.');
  return p || Promise.resolve(false);
}
/* my recording playback */
const MINE = new Audio(); let mineTimer = 0;
function stopMine() { clearTimeout(mineTimer); try { MINE.pause(); } catch { } }
function playMine(url, from = 0, to = 0) {
  return new Promise(async res => {
    stopMine();
    if (!url) return res(false);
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
const FUNC = new Set(['a', 'an', 'the', 'to', 'of', 'and', 'in', 'is', 'are', 'am', 'for', 'at', 'on']);
/* Chinese: compare by sound. Same syllable, wrong tone = half a point */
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
  return { pct: n ? Math.round(hit.reduce((a, b) => a + b, 0) / n * 100) : 0, words, okWord, tone: hit.map(h => h === .5), wrong: uniq(tt.filter((_, k) => !okWord[k])), said: said || '' };
}
/* returns {pct, words[], okWord[], wrong[]} ; function words missed cost 0.5 (curriculum §4) */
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
  let pts = 0; tt.forEach((x, k) => { pts += hit[k] ? 1 : (FUNC.has(x.t) && m ? 0.5 : 0); });
  const okWord = words.map((w, wi) => { const own = tt.map((x, k) => x.wi === wi ? hit[k] : null).filter(x => x !== null); return own.length ? own.every(Boolean) : true; });
  const wrong = uniq(words.filter((w, k) => !okWord[k]).map(w => w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '')).filter(Boolean));
  return { pct: n ? Math.round(pts / n * 100) : 0, words, okWord, wrong, said: said || '' };
}
/* pronunciation hints for missed words (heuristic, for Vietnamese speakers) */
const SOUND_RULES = [
  { id: 'th', re: /th/, unit: 'P07', vi: 'âm /θ ð/', tip: 'Đặt đầu lưỡi giữa hai hàm răng rồi thổi nhẹ. Đừng đọc thành “t” hay “đ”.' },
  { id: 'ed', re: /[a-z]ed$/, unit: 'P03', vi: 'đuôi -ed', tip: 'Đuôi -ed đọc là t, d hoặc ịd. Đừng bỏ âm cuối.' },
  { id: 'final_s', re: /[^s'][sz]$|es$|'s$/, unit: 'P02', vi: 'âm cuối /s/ /z/', tip: 'Đọc rõ đuôi -s, để hơi xì nhẹ ở cuối từ.' },
  { id: 'final_stop', re: /[ptkdbg]$/, unit: 'P01', vi: 'âm cuối /t/ /k/ /p/', tip: 'Đọc rõ âm cuối. Từ sau bắt đầu bằng a, e, i, o, u thì đọc nối sang.' },
  { id: 'cluster', re: /^(str|spr|scr|spl|st|sp|sk|sl|pl|pr|tr|cr|gr|br|fr|fl|cl|bl|gl|dr)/, unit: 'P06', vi: 'hai, ba âm đi liền ở đầu từ', tip: 'Đọc liền nhau, đừng chèn “ơ” vào giữa.' },
  { id: 'final_l', re: /l$|ll$/, unit: 'P04', vi: 'âm /l/ cuối', tip: 'Hết từ, đưa đầu lưỡi chạm phía sau răng trên.' },
  { id: 'sh', re: /sh|tion|sion|ci[ao]/, unit: 'P08', vi: 'âm /ʃ ʒ/', tip: 'Tròn môi, lưỡi lùi lại một chút, như khi nói “suỵt”.' },
  { id: 'vw', re: /^[vw]/, unit: 'P11', vi: 'âm /v/ /w/', tip: 'v: răng trên chạm môi dưới. w: tròn môi, răng không chạm môi.' }
];
function wordHint(w) {
  if (P.han) { const k = D.chars && D.chars[String(w)[0]]; const t = k && +k.slice(-1); return ({ 1: 'Thanh 1: giữ giọng cao và đều.', 2: 'Thanh 2: đưa giọng từ giữa lên cao, gần như dấu sắc.', 3: 'Thanh 3: hạ giọng xuống thấp rồi hơi nhấc lên.', 4: 'Thanh 4: từ cao xuống thật nhanh và dứt khoát.' })[t] || 'Đọc nhẹ và ngắn.'; }
  const lw = String(w).toLowerCase();
  const tr = trickyList().find(t => t.w.toLowerCase() === lw);
  if (tr) return (tr.wrong_vi ? `Hay đọc sai thành “${tr.wrong_vi}”. ` : '') + (tr.note_vi || '') + (tr.ipa ? ` ${tr.ipa}` : '');
  const r = SOUND_RULES.find(r => r.re.test(lw));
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

/* ================= notebook cards (SRS + mastery) ================= */
const MASTER_READS = 5, MASTER_PCT = 85;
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
    c.retired = false; c.correct = Math.min(c.correct, MASTER_READS - 2); c.srs.box = 0; c.srs.due = addDays(t, 1); msg = 'Cụm này sẽ được ôn lại hằng ngày.';
  } else if (!c.retired && c.correct >= MASTER_READS) { c.retired = true; c.retiredAt = t; msg = `Đã thuộc “${c.w}”. Thẻ sẽ quay lại trong các buổi ôn tổng hợp.`; }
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
    for (const [gi, s] of Object.entries(p.sentences || {})) if (s && s.best != null && (s.best < 70 || s.pinned)) out.push({ lessonId: id, gi: +gi, best: s.best, wrong: s.wrongWords || [], at: s.at || 0 });
  }
  return out.sort((a, b) => a.best - b.best);
}

/* ================= roadmap ================= */
function roadmapSig() { return 'v4:' + D.index.map(e => e.id).join('|').length + ':' + D.index.length + ':' + pronUnits().length; }
function ensureRoadmap() {
  if (!D.index.length) return;
  if (!ST.roadmap || ST.roadmap.level !== ST.profile.level || ST.roadmap.sig !== roadmapSig()) { ST.roadmap = buildRoadmap(ST.profile.level); ST.dayPlan = null; save(); }
}
function itemDone(it) {
  if (it.t === 'lesson') return ST.progress[it.id]?.status === 'done';
  if (it.t === 'pron') return !!ST.pronDone[it.id];
  return !!ST.reviewDone[it.id];
}
function roadmapFlat() { return (ST.roadmap?.stages || []).flatMap((s, si) => s.items.map(it => ({ ...it, si, lv: s.level }))); }
function itemMinutes(it) {
  if (it.t === 'lesson') { const m = D.byId[it.id]; return clamp(Math.round((m?.duration_sec || 60) / 60 * 4 + 4), 5, 18); }
  return it.t === 'pron' ? 6 : 4;
}
function itemInfo(it) {
  if (it.t === 'lesson') { const m = D.byId[it.id]; return m ? { title: m.title, sub: `${m.kind === 'film' ? 'Phim ngắn' : strandName(m.strand, true)} · ${CEFR[m.level]} · ${fmtMin(m.duration_sec)}`, href: m.kind === 'film' ? `#/film/${m.id}` : `#/lesson/${m.id}`, meta: m } : null; }
  if (it.t === 'pron') { const u = unitById(it.id); return u ? { title: u.title_vi || u.title, sub: `Phát âm · ${u.id}`, href: `#/pron/${u.id}`, icon: 'pron', cls: 'pron' } : null; }
  return { title: 'Ôn tập cuối chặng', sub: 'Câu còn yếu và cụm từ của chặng', href: `#/review/mix/${it.id}`, icon: 'cards', cls: 'review' };
}
function lessonStatus(id) { return ST.progress[id]?.status || 'new'; }
function todayPlan() {
  const t = dayKey();
  if (ST.dayPlan && ST.dayPlan.date === t && ST.dayPlan.items.every(it => it.t !== 'lesson' || D.byId[it.id])) return ST.dayPlan.items;
  const target = ST.schedule.minutesPerDay || 15, items = []; let mins = 0;
  for (const [id, p] of Object.entries(ST.progress)) {
    if (items.length >= 1) break;
    if (D.byId[id] && p.status === 'done' && p.score != null && p.score < 70 && p.lastAt && daysBetween(p.lastAt, t) >= 2) { items.push({ t: 'lesson', id, again: true }); mins += itemMinutes({ t: 'lesson', id }); }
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
  return D.index.filter(e => lessonStatus(e.id) !== 'done').map(e => ({ e, d: Math.abs(lvlN(e.level) - lv) + (lvlN(e.level) < lv ? 0.5 : 0) })).sort((a, b) => a.d - b.d || a.e._ord - b.e._ord).slice(0, n).map(x => x.e);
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
  const navCur = { lesson: 'library', film: 'library', review: 'notebook', pron: 'roadmap', me: '' }[name] ?? name;
  renderNav(navCur); renderHdr();
  const V = $('#view'); V.innerHTML = '';
  VIEW = lessonLike ? 'lesson' : name;
  const fn = { today: viewToday, roadmap: viewRoadmap, news: (V2, s2, q2) => s2[0] ? viewLesson(V2, s2, q2, true) : viewNews(V2, q2), library: viewLibrary, pron: viewPron, notebook: viewNotebook, me: viewMe, lesson: viewLesson, film: (V2, s2, q2) => s2[0] ? viewLesson(V2, s2, q2, false, true) : (location.replace('#/library?s=film'), null), welcome: viewWelcome, placement: viewPlacement, review: viewReview }[name] || viewToday;
  window.scrollTo(0, 0);
  Promise.resolve(fn(V, seg.slice(1), q)).catch(err => { console.warn(err); V.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:40px"><b>Không mở được trang này</b>Thử tải lại trang.</div></div>`; }).then(() => i18nApply(document.body));
}
const go = h => { if (location.hash === h) route(); else location.hash = h; };

/* ================= layer: popovers + sheets ================= */
let layerClose = null, layerPushed = false;
function closeLayer(fromNav) {
  const l = $('#layer'); const had = l && l.children.length; if (l) l.innerHTML = '';
  if (layerPushed) { layerPushed = false; if (!fromNav && had) history.back(); }
  if (layerClose) { const f = layerClose; layerClose = null; try { f(); } catch { } }
}
addEventListener('popstate', () => { if (layerPushed) { layerPushed = false; closeLayer(true); } });
/* openPop(anchor, html, {sheet:'auto'|true|false, onClose, cls, center}) */
function openPop(anchor, html, o = {}) {
  closeLayer();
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
  const f = box.querySelector('button:not([data-dismiss]),[href],input,select,textarea,[tabindex]') || box.querySelector('button'); if (f && !o.noFocus) setTimeout(() => f.focus({ preventScroll: true }), 30);
  return box;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-dismiss]')) { closeLayer(); return; }
  const bk = e.target.closest('[data-back]'); if (bk) { e.preventDefault(); if (navDepth > 1) history.back(); else location.hash = bk.getAttribute('href') || '#/today'; return; }
  const soon = e.target.closest('[data-soon]'); if (soon) { toast(`${soon.dataset.soon} đang được chuẩn bị. Hiện có tiếng Anh.`); }
});
function confirmBox(title, body, okLabel, danger) {
  return new Promise(res => {
    const box = openPop(null, `<h3>${esc(title)}</h3><p class="muted" style="margin-top:8px">${esc(body)}</p><div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn sec" data-c="0">Huỷ</button><button class="btn ${danger ? 'red' : ''}" data-c="1">${esc(okLabel)}</button></div>`, { center: true, onClose: () => res(false) });
    box.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; layerClose = null; closeLayer(); res(b.dataset.c === '1'); });
  });
}

/* ================= placement test (curriculum §4) ================= */
const PT = { phase: 'intro', i: 0, best: [], tries: [], wrong: [], said: '', live: '', rec: false, ans: {}, clip: 0, res: null };
function ptData() {
  const cp = D.cur?.placement_test || {};
  const sh = (D.placement?.shadowing?.length ? D.placement.shadowing : (cp.shadowing || [])).slice(0, 3);
  const ls = D.placement?.listening?.length ? D.placement.listening : ((cp.listening?.clips) || []).map(c => ({ id: c.id, level: c.level, transcript: c.script, questions: c.questions }));
  return { sh, ls };
}
function ptCompute() {
  const { ls } = ptData();
  const S = [0, 1, 2].map(i => PT.best[i] || 0);
  const totalQ = ls.reduce((n, c) => n + (c.questions || []).length, 0) || 6;
  let correct = 0; ls.forEach((c, ci) => (c.questions || []).forEach((q, qi) => { if (PT.ans[ci + ':' + qi] === q.answer) correct++; }));
  const lis = PT.listenSkipped ? avg(S) : correct / totalQ * 100;
  const comp = 0.15 * S[0] + 0.25 * S[1] + 0.30 * S[2] + 0.30 * lis;
  let n = comp >= 88 ? 4 : comp >= 75 ? 3 : comp >= 60 ? 2 : comp >= 40 ? 1 : 0;
  const c6 = PT.listenSkipped ? (lis >= 99 ? 6 : Math.round(lis / 100 * 6)) : Math.round(correct / totalQ * 6);
  if (n >= 4 && !(S[2] >= 85 && c6 >= 6)) n = 3;
  if (n >= 3 && !(S[2] >= 65 && c6 >= 4)) n = 2;
  if (S[0] < 50) n = 0;
  const hi = [1, 2, 3].filter((lv, i) => S[i] >= 70).pop() || 0; /* S1=A2(L2) S2=B1(L3) S3=B2(L4) -> index 1..3 */
  n = Math.min(n, hi + 1);
  return { level: LEVELS[n], comp: Math.round(comp * 10) / 10, pron: Math.round(avg(S)), weak: weakSoundsFrom(PT.wrong), correct, totalQ };
}
let ptListener = null;
function viewPlacement(V) {
  const { sh, ls } = ptData();
  const wrapS = inner => `<div class="onb-wrap"><div class="onb-top fixedh"><button class="ib" data-pt="quit" aria-label="Quay lại">${I('back')}</button><span class="pt-prog small muted">${PT.phase === 'intro' ? '' : PT.phase === 'result' ? 'Kết quả' : PT.phase === 'shadow' ? 'Phần 1/2 · Đọc theo' : 'Phần 2/2 · Nghe hiểu'}</span><button class="btn ghost sm skip" data-pt="quit">Thoát</button></div>${inner}</div>`;
  const draw = () => {
    let h = '';
    if (!sh.length) { h = `<h1>Bài kiểm tra chưa sẵn sàng</h1><p class="lead">Bài kiểm tra đang được chuẩn bị. Bạn tự chọn trình độ nhé.</p><div class="onb-foot"><button class="btn lg" data-pt="quit">Quay lại</button></div>`; V.innerHTML = wrapS(h); return; }
    const total = sh.length + ls.length;
    const stepN = PT.phase === 'shadow' ? PT.i : PT.phase === 'listen' ? sh.length + PT.clip : PT.phase === 'result' ? total : -1;
    const bar = stepN >= 0 ? `<div class="onb-steps" style="grid-template-columns:repeat(${total},1fr)">${Array.from({ length: total }, (_, i) => `<i class="${i <= stepN ? 'on' : ''}"></i>`).join('')}</div>` : '';
    if (PT.phase === 'intro') {
      h = `<div class="onb-art sm">${markSVG()}</div><h1>Nghe thử giọng bạn</h1><p class="lead">Không có đúng sai, chỉ để chọn bài vừa sức. Phần 1: nghe rồi đọc theo ${sh.length} câu, khó dần (được thử lại 1 lần). Phần 2: nghe và trả lời câu hỏi.</p>
        <div class="onb-body"><p class="inforow">${I('mic', 'ic-s')}<span>${platform.canListen() ? 'Nói vào micro, máy sẽ chấm' : 'Dùng micro trên bàn phím để nói'}</span><button class="link" data-pt="why">Vì sao?</button></p></div>
        <div class="onb-foot"><button class="btn lg" data-pt="start">Bắt đầu</button></div>`;
    } else if (PT.phase === 'shadow') {
      const it = sh[PT.i], best = PT.best[PT.i], tries = PT.tries[PT.i] || 0, r = PT.lastRes;
      h = `${bar}<p class="eyebrow">Phần 1 · Câu ${PT.i + 1}/${sh.length} · ${esc(it.level || '')}</p>
        <div class="card pt-card" style="margin-top:12px"><p class="big">${esc(it.text)}</p>
          <div class="sh-acts">${it.audio || platform.canSpeak() ? `<button class="btn sec" data-pt="hear">${I('spk')}Nghe câu mẫu</button>` : ''}
          ${platform.canListen() ? `<button class="recbtn ${PT.rec ? 'on' : ''}" data-pt="rec" aria-label="${PT.rec ? 'Dừng và chấm' : 'Ghi âm'}">${I(PT.rec ? 'stop' : 'mic')}</button>` : ''}</div>
          ${platform.canListen() ? `<p class="live">${esc(PT.rec ? (PT.live || 'Đang nghe…') : tries ? '' : 'Nghe mẫu, rồi bấm micro và đọc theo.')}</p>` : `<div class="typed"><textarea class="input" id="pt-said" placeholder="Bấm vào đây, bật micro trên bàn phím rồi đọc câu trên" aria-label="Câu bạn vừa đọc"></textarea><div class="row"><button class="btn" data-pt="typed">Chấm điểm</button></div></div>`}
          ${r ? `<div class="res ${r.pct >= 85 ? 'good' : r.pct >= 70 ? 'mid' : 'bad'}"><div class="sc"><b>${r.pct}</b><span>${tries < 2 ? 'Bạn có thể thử lại 1 lần' : 'Đã ghi điểm cao nhất'}</span></div><p class="words">${r.words.map((w, k) => `<span class="${r.okWord[k] ? 'w-ok' : 'w-bad'}">${esc(w)}</span>`).join(' ')}</p></div>` : ''}
        </div>
        <div class="onb-foot">${best != null ? `<button class="btn lg" data-pt="next">${PT.i < sh.length - 1 ? 'Câu tiếp' : 'Sang phần nghe'}</button>` : `<button class="btn ghost" data-pt="skipq">Bỏ qua câu này</button>`}</div>`;
    } else if (PT.phase === 'listen') {
      const c = ls[PT.clip];
      const can = !!(c.audio || platform.canSpeak());
      h = `${bar}<p class="eyebrow">Phần 2 · Đoạn ${PT.clip + 1}/${ls.length} · ${esc(c.level || '')}</p>
        <div class="card pt-card" style="margin-top:12px">
          ${can ? `<button class="btn sec" data-pt="play">${I('headphones')}Nghe đoạn này</button><p class="small faint" style="margin-top:8px">Nghe tối đa 2 lần rồi trả lời.</p>` : `<p class="muted small">Máy không phát được âm thanh. Đọc đoạn sau rồi trả lời:</p><p class="big" style="font-size:17px">${esc(c.transcript || '')}</p>`}
          <div class="quiz" style="margin-top:18px">${(c.questions || []).map((q, qi) => { const a = PT.ans[PT.clip + ':' + qi]; return `<div class="q"><h4>${esc(q.q)}</h4><div class="opts">${(q.options || []).map((o, oi) => `<button class="o" data-ans="${qi}:${oi}" aria-pressed="${a === oi}" style="${a === oi ? 'border-color:var(--blue);background:var(--blue-soft)' : ''}"><span class="k">${'ABCD'[oi]}</span>${esc(o)}</button>`).join('')}</div></div>`; }).join('')}</div>
        </div>
        <div class="onb-foot"><button class="btn lg" data-pt="nextclip" ${(c.questions || []).every((q, qi) => PT.ans[PT.clip + ':' + qi] != null) ? '' : 'disabled'}>${PT.clip < ls.length - 1 ? 'Đoạn tiếp' : 'Xem kết quả'}</button></div>`;
    } else {
      const r = PT.res || (PT.res = ptCompute());
      h = `${bar}<h1>Kết quả</h1><p class="lead">Trình độ gợi ý: ${CEFR[r.level]} · Phát âm: ${r.pron}/100${r.weak.length ? ` · Cần luyện: ${r.weak.map(soundVi).join(', ')}` : ''}</p>
        <div class="onb-body"><div class="pt-res"><div><b>${CEFR[r.level]}</b><small>Nghe và nói (điểm ${r.comp})</small></div><div><b>${r.pron}</b><small>Phát âm /100</small></div>
          <div class="wide"><small>Câu đọc theo</small><div class="row" style="margin-top:6px">${sh.map((s, i) => `${scoreChip(PT.best[i] ?? 0)}<span class="small muted">${esc(s.level || 'S' + (i + 1))}</span>`).join('')}</div>
          <small style="display:block;margin-top:10px">Nghe hiểu: ${PT.listenSkipped ? 'bỏ qua' : `${r.correct}/${r.totalQ} câu đúng`}</small></div></div></div>
        <div class="onb-foot"><button class="btn sec lg" data-pt="redo" style="flex:none">Tự chọn lại</button><button class="btn lg" data-pt="use">Dùng kết quả này</button></div>`;
    }
    V.innerHTML = wrapS(h);
  };
  const finish = said => {
    const it = sh[PT.i]; PT.rec = false;
    if (!said) { toast('Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.'); draw(); return; }
    const r = scoreSpeech(it.text, said); PT.lastRes = r;
    PT.tries[PT.i] = (PT.tries[PT.i] || 0) + 1;
    if (PT.best[PT.i] == null || r.pct > PT.best[PT.i]) { PT.best[PT.i] = r.pct; PT.wrongBy = PT.wrongBy || {}; PT.wrongBy[PT.i] = r.wrong; PT.wrong = Object.values(PT.wrongBy).flat(); }
    draw();
  };
  V.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.pt === 'quit') { ptListener && ptListener.stop(); go(ST.onboarded ? '#/me' : '#/welcome/3'); return; }
    if (d.pt === 'why') { openPop(null, `${sheetHead('Chấm điểm thế nào?')}<p>${platform.canListen() ? 'Máy ghi lại lời bạn nói thành chữ rồi so từng từ với câu mẫu.' : 'Bấm vào ô chữ, bật micro trên bàn phím rồi đọc. App so từng từ với câu mẫu.'}</p><p class="muted small" style="margin-top:10px">Điểm cho biết máy nghe đúng bao nhiêu từ, chưa chấm được từng âm.</p>`, { sheet: true }); return; }
    if (d.pt === 'start') { Object.assign(PT, { phase: 'shadow', i: 0, best: [], tries: [], wrong: [], ans: {}, clip: 0, res: null, lastRes: null, listenSkipped: false }); draw(); return; }
    if (d.pt === 'hear') { const it = sh[PT.i]; if (it.audio) playClip(it.audio, 0, 0, 1); else sayText(it.text, 1); return; }
    if (d.pt === 'rec') {
      if (PT.rec) { await ptListener?.stop(); finish((PT.said || PT.live || '').trim()); return; }
      stopAll(); PT.said = ''; PT.live = '';
      ptListener = platform.listen({ onPartial: t => { PT.live = (PT.said + ' ' + t).trim(); const l = $('.live', V); if (l) l.textContent = PT.live; }, onFinal: t => { PT.said = (PT.said + ' ' + t).trim(); PT.live = PT.said; }, onEnd: () => { if (PT.rec) finish((PT.said || PT.live || '').trim()); } });
      try { await ptListener.start(); PT.rec = true; draw(); } catch { toast('Chưa mở được micro.'); }
      return;
    }
    if (d.pt === 'typed') { finish(($('#pt-said')?.value || '').trim()); return; }
    if (d.pt === 'skipq') { PT.best[PT.i] = 0; d.pt = 'next'; }
    if (d.pt === 'next') { PT.lastRes = null; if (PT.i < sh.length - 1) PT.i++; else { PT.phase = ls.length ? 'listen' : 'result'; if (!ls.length) PT.listenSkipped = true; } draw(); return; }
    if (d.pt === 'play') { const c = ls[PT.clip]; if (c.audio) playClip(c.audio, 0, 0, 1); else sayText(c.transcript, 1); return; }
    if (d.ans) { const [qi, oi] = d.ans.split(':').map(Number); PT.ans[PT.clip + ':' + qi] = oi; draw(); return; }
    if (d.pt === 'nextclip') { stopAll(); if (PT.clip < ls.length - 1) PT.clip++; else PT.phase = 'result'; draw(); return; }
    if (d.pt === 'redo') { PT.phase = 'intro'; go(ST.onboarded ? '#/me' : '#/welcome/3'); return; }
    if (d.pt === 'use') {
      const r = PT.res;
      if (!ST.onboarded) { OB.test = r; OB.level = r.level; OB.step = 3; PT.phase = 'intro'; go('#/welcome/3'); return; }
      const before = ST.profile.level;
      Object.assign(ST.profile, { pronScore: r.pron, weakSounds: r.weak, placementAt: dayKey() });
      ST.profile.level = r.level; if (r.level !== before) { ST.roadmap = null; ensureRoadmap(); }
      save(); PT.phase = 'intro'; toast('Đã cập nhật trình độ.'); go('#/me');
    }
  };
  onLeave(() => { try { ptListener && ptListener.stop(); } catch { } PT.rec = false; });
  draw();
}

/* ================= Today ================= */
function itemRow(it) {
  const info = itemInfo(it); if (!info) return '';
  const st = it.t === 'lesson' ? lessonStatus(it.id) : itemDone(it) ? 'done' : 'new';
  const stLabel = { new: 'Chưa học', started: 'Đang học', done: 'Xong' }[st];
  const media = info.meta ? thumbHTML(info.meta, { done: false }) : `<div class="icon-tile ${info.cls}">${I(info.icon)}</div>`;
  return `<a class="titem" href="${info.href}">${media}<span><b>${esc(info.title)}${it.again ? ' <span class="tag gold">Học lại</span>' : ''}</b><small class="meta1">${esc(info.sub)}</small></span><span class="sglyph ${st}" role="img" aria-label="${stLabel}" title="${stLabel}">${st === 'done' ? I('check') : ''}</span></a>`;
}
function showRoadmap() {
  const st = ST.roadmap?.stages || [];
  openPop(null, `<div class="row"><h3>Lộ trình ${CEFR[ST.profile.level]}</h3><span class="spacer"></span><button class="ib" data-dismiss aria-label="Đóng">${I('close')}</button></div>
    <div style="margin-top:8px">${st.map((s, i) => `<p class="eyebrow" style="margin:16px 0 4px">Chặng ${i + 1} · ${esc(s.title)}</p><div class="tlist" style="margin:0 -6px">${s.items.map(itemRow).join('')}</div>`).join('')}</div>`, { sheet: true, label: 'Lộ trình' });
}

/* ================= Library ================= */
const LIB = { strand: '', level: '', len: '', q: '' };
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
  if (LIB.strand === 'pron') {
    const units = pronUnits(); const rec = recommendedUnits();
    g.innerHTML = units.map(u => `<a class="lcard unit" href="#/pron/${u.id}"><div class="thumb"><small>${esc(u.id)}${rec.includes(u.id) ? ' · Nên học trước' : ''}</small><b>${esc(u.title_vi || u.title)}</b></div><span><h3>${esc(u.title)}</h3><p class="vi">${esc(u.goal_vi || '')}</p></span></a>`).join('') || '<div class="empty"><b>Chưa có bài phát âm</b></div>';
    $('#lib-count').textContent = `${units.length} bài`; return;
  }
  const list = libMatches();
  if (LIB.strand === 'film') {
    $('#lib-count').textContent = `${list.length} phim`;
    const by = LEVELS.map(l => [l, list.filter(e => e.level === l)]).filter(x => x[1].length);
    g.innerHTML = by.length ? by.map(([l, es]) => `<h3 class="lvh">${lvBadge(l)}<span>${esc(lvName(l))}</span><small class="faint">${es.length} phim</small></h3>${es.map(lcardHTML).join('')}`).join('') : `<div class="empty" style="grid-column:1/-1"><b>Không có phim phù hợp</b>Thử bỏ bớt bộ lọc.</div>`;
    return;
  }
  $('#lib-count').textContent = `${list.length} bài`;
  g.innerHTML = list.length ? list.map(lcardHTML).join('') : `<div class="empty" style="grid-column:1/-1"><b>Không có bài phù hợp</b>Thử bỏ bớt bộ lọc.</div>`;
}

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
  p.sentences[sgi] = { best: Math.max(o.best ?? 0, r.pct), last: r.pct, wrongWords: r.wrong.slice(0, 8), at: Date.now(), pinned: o.pinned && r.pct < 70 };
  if (p.status === 'new') p.status = 'started';
  p.lastAt = dayKey();
  ST.stats.sentences = (ST.stats.sentences || 0) + 1; logDay({ sentences: 1, lesson: lid, sec: 10 });
  if (p.status === 'done') p.score = Math.round(avg(Object.values(p.sentences).map(x => x.best || 0)));
  save();
}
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
async function viewLesson(V, seg, q, isNews, isFilm) {
  const id = seg[0]; const back = isNews ? '#/news' : isFilm || D.filmById[id] ? '#/library?s=film' : '#/library';
  V.innerHTML = `<div class="lbar"><a class="ib" href="${back}" aria-label="Quay lại" data-back>${I('back')}</a><h2></h2></div><div class="lesson"><div class="hero"></div><div class="lhead"><p class="muted">Đang tải bài…</p></div></div>`;
  const L = isNews ? await getNews(id) : await getLesson(id);
  if (VIEW !== 'lesson' || location.hash.indexOf(encodeURIComponent(id)) < 0 && location.hash.indexOf(id) < 0) return;
  if (!L) { V.innerHTML = `<div class="lbar"><a class="ib" href="${back}" aria-label="Quay lại" data-back>${I('back')}</a><h2>Không tìm thấy bài</h2></div><div class="wrap"><div class="empty" style="margin-top:40px"><b>Bài này chưa có dữ liệu</b><a class="link" href="#/library">Về Thư viện</a></div></div>`; return; }
  const meta = (isNews && D.newsById[id]) || D.byId[id] || { id, title: L.title, title_vi: L.title_vi, level: L.level, cefr: L.cefr, strand: L.strand, img: `img/${id}.svg`, duration_sec: 0, parts: L.parts };
  const voices = lessonVoices(L);
  const pv = prefs().voice;
  const p = prog(id);
  Object.assign(LV, {
    L, meta, voices, back, isNews: !!isNews, voice: voices.includes(pv) ? pv : voices[0] || 'claude', rate: prefs().speed || 1,
    mode: ['listen', 'sentence', 'whole'].includes(q.m) ? q.m : 'listen', cur: clamp(+q.s || 0, 0, L.flat.length - 1),
    started: false, unlocked: p.listens > 0 || p.status !== 'new', blindNow: false, showSubs: prefs().showSubs !== false, showVi: !!prefs().showVi,
    auto: prefs().autoDesk !== false && wideScreen() && finePointer(), drill: null, hf: null, kgi: -1, kw: null, played: false,
    isFilm: !!(isFilm || L.isFilm), cineEn: prefs().filmSubs !== false
  });
  if (q.m || isNews || LV.isFilm) LV.unlocked = true;
  LV.txOpen = new Set();
  renderLessonPage(V);
  const onKey = e => lessonKey(e);
  document.addEventListener('keydown', onKey);
  const unsub = () => PL.listeners.delete(syncPlayIcons); PL.listeners.add(syncPlayIcons);
  onLeave(() => { document.removeEventListener('keydown', onKey); unsub(); if (LV.hf) LV.hf.abort = true; if (LV.drill?.lis) LV.drill.lis.stop(); });
  if (wideScreen() && finePointer() && !ST.hints.kbd) { ST.hints.kbd = 1; save(); setTimeout(() => toast('Mẹo: Space phát/dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.', 5000), 900); }
  if (q.s && LV.mode === 'listen') setTimeout(() => hl(LV.cur, true), 200);
}
function renderLessonPage(V) {
  const { L, meta } = LV;
  const dur = meta.duration_sec || 0;
  const multi = L.parts.length > 1;
  const p = prog(L.id);
  const hasExplain = L.explainer_vi || (L.grammar_points || []).length || (L.comprehension || []).length || L.retell_prompt || platform.canExplain();
  const msg = L.message_vi || L.summary_vi || meta.summary_vi || '';
  V.innerHTML = `
  <div class="lbar"><a class="ib" href="${LV.back}" aria-label="Quay lại" data-back>${I('back')}</a><h2>${esc(L.title)}</h2>${platform.canExplain() ? `<button class="mentor-pill" data-l="mentor" aria-label="Mentor AI">${I('sparkle')}Mentor</button>` : ''}</div>
  <div class="lesson ${L.phrases.length ? 'has-aside' : ''}">
    <div class="lesson-main">
      ${LV.isNews ? newsHeadHTML(L, meta) : ''}
      ${LV.isFilm ? cineHTML() : `<div class="hero ${LV.started ? 'mini' : ''}" id="hero" data-s="${esc(L.strand)}">
        <img src="${esc(imgFor(meta))}" alt="Minh hoạ: ${esc(L.title)}">
        <button class="play" data-l="hero-play" aria-label="Phát bài">${I('play')}</button>
        <span class="hthumb" aria-hidden="true"><img src="${esc(imgFor(meta))}" alt=""></span><span class="htitle"><b data-c>${esc(L.title)}</b><small>${LV.isNews ? `${esc(L.cefr || CEFR[L.level])} · ${esc(sectionOf(meta))}` : esc(L.title_vi)}</small></span>
        <span class="hmeta">${dur ? fmtMin(dur) + ' · ' : ''}${esc(L.cefr || CEFR[L.level])} · ${esc(strandName(L.strand, true))}</span>
        ${platform.canUpload() ? `<button class="swap" data-l="swap">Đổi ảnh</button><input type="file" id="img-file" accept="image/png,image/jpeg,image/webp" hidden>` : ''}
      </div>`}
      <div class="lhead ${LV.isNews ? 'nh' : ''}">
        ${LV.isNews ? '' : `<div class="crumbs">${lvBadge(L.level)}<span class="tag">${esc(LV.isFilm ? 'Phim ngắn' : strandName(L.strand, true))}</span>${LV.isFilm && L.genre ? `<span class="tag">${esc(genreVi(L.genre))}</span>` : ''}${p.status === 'done' ? `<span class="tag ok">${I('check', 'ic-xs')}Đã học${p.score != null ? ' · ' + p.score : ''}</span>` : ''}</div>`}
        ${LV.isNews ? '' : `<h1>${esc(L.title)}</h1><p class="vi">${esc(L.title_vi)}</p>${LV.isFilm ? castHTML(L) : listenPillHTML(dur)}`}
        ${lvlN(L.level) > lvlN(ST.profile.level) ? `<p class="peeknote">${I('bulb', 'ic-s')}<span>Bài cấp ${CEFR[L.level]}, cao hơn trình độ hiện tại của bạn. Cứ học thử: bật bản dịch và nghe 0.75x nếu thấy khó. Trình độ của bạn không thay đổi.</span></p>` : ''}
        ${msg && !LV.isNews ? `<div class="msg"><b>Ý nghĩa</b><span data-c>${esc(msg)}</span></div>` : ''}
        ${hasExplain && !LV.isNews ? `<button class="explain-link" data-l="jump-explain">${I('bulb', 'ic-s')}<span>Giải thích bài này</span>${I('right', 'ic-s')}</button>` : ''}
        ${multi && !LV.isNews && !LV.isFilm ? `<div class="parts" id="parts">${L.parts.map((pt, i) => { const ps = meta.parts?.find(x => x.id === pt.id); const best = p.parts?.[pt.id]?.bestScore; return `<button class="p" data-part="${i}"><span class="n">${i + 1}</span><span><b>${esc(pt.title || 'Phần ' + (i + 1))}</b><small>${esc(pt.title_vi || '')}</small></span><span class="r">${best != null ? scoreChip(best) : ''}${ps?.duration_sec ? fmtClock(ps.duration_sec) : pt.sentences.length + ' câu'}</span></button>`; }).join('')}</div>` : ''}
      </div>
      <div class="ltabs" id="ltabs">
        <div class="seg" role="tablist" aria-label="Chế độ học">
          <button role="tab" data-mode="listen" aria-selected="${LV.mode === 'listen'}">${I(LV.isFilm ? 'subs' : 'headphones', 'ic-s')}<span>${LV.isFilm ? 'Kịch bản' : 'Nghe'}</span></button>
          <button role="tab" data-mode="sentence" aria-selected="${LV.mode === 'sentence'}" aria-label="Đọc từng câu"><span class="lab-l">Đọc từng câu</span><span class="lab-s">Đọc thử</span></button>
          <button role="tab" data-mode="whole" aria-selected="${LV.mode === 'whole'}" aria-label="Nói theo cả bài"><span class="lab-l">Nói theo cả bài</span><span class="lab-s">Cả bài</span></button>
        </div>
      </div>
      <div class="tab-tools" id="tab-extra"></div>
      <div id="lbody"></div>
      ${L.phrases.length ? `<details class="card lsec phr-inline" open><summary>${I('bookmark', 'faint')}Cụm từ trong bài (${L.phrases.length})${I('chev', 'chev')}</summary><div class="body">${phrasesBlock()}</div></details>` : ''}
      ${hasExplain ? `<details class="card lsec" id="explain"><summary>${I('bulb', 'faint')}Giải thích bài này${I('chev', 'chev')}</summary><div class="body" id="explain-body">${explainHTML()}</div></details>` : ''}
    </div>
    ${L.phrases.length ? `<aside class="lesson-aside"><div class="card lsec" style="margin:0"><div class="h">${I('bookmark', 'faint')}Cụm từ trong bài <span class="faint small" style="font-weight:500">${L.phrases.length}</span></div><div class="body">${phrasesBlock()}</div></div></aside>` : ''}
  </div>`;
  bindLesson(V);
  if (!V._lp) { V._lp = 1; bindLongPress(V); }
  renderBody();
}
function phrasesBlock() {
  const L = LV.L; const all = L.phrases.every((_, k) => isSaved(L.id, k));
  return `<div class="phr-list">${L.phrases.map((p, k) => `<div class="phr-row"><button class="w" data-ph="${k}">${esc(p.w)}</button><span class="m">${esc(p.vi || '')}</span>
    <span class="acts"><button class="ib sm" data-say-ph="${k}" aria-label="Nghe ${esc(p.w)}">${I('spk')}</button><button class="ib sm star ${isSaved(L.id, k) ? 'on' : ''}" data-save="${k}" aria-label="${isSaved(L.id, k) ? 'Bỏ lưu' : 'Lưu vào sổ'}">${I(isSaved(L.id, k) ? 'saved' : 'bookmark')}</button></span></div>`).join('')}</div>
    <button class="btn sec sm" data-saveall style="margin-top:12px" ${all ? 'disabled' : ''}>${I(all ? 'saved' : 'bookmark')}${all ? 'Đã lưu tất cả' : 'Lưu tất cả vào sổ'}</button>`;
}
function refreshPhrases() { $$('.phr-inline .body, .lesson-aside .body').forEach(b => { b.innerHTML = phrasesBlock(); }); }
function explainHTML() {
  const L = LV.L; const out = [];
  const ex = L.explainer_vi || '';
  if (ex) out.push(`<div class="ex-txt">${ex.split(/\n+/).map(x => `<p>${esc(x)}</p>`).join('')}</div>`);
  if ((L.grammar_points || []).length) out.push(`<p class="eyebrow" style="margin:20px 0 4px">Ngữ pháp trong bài</p>${L.grammar_points.map(g => `<div class="gp"><b>${esc(g.pattern)}</b><p class="muted small">${esc(g.vi || '')}</p>${g.example ? `<p class="eg">${esc(g.example)}</p>` : ''}</div>`).join('')}`);
  if ((L.pronunciation_focus || []).length) out.push(`<p class="eyebrow" style="margin:20px 0 8px">Phát âm liên quan</p><div class="row wrapx">${L.pronunciation_focus.map(f => { const u = unitById(f.unit_id); return u ? `<a class="chip" href="#/pron/${u.id}">${I('pron', 'ic-s')}${esc(u.title_vi || u.title)}${(f.words || []).length ? ' · ' + esc(f.words.slice(0, 3).join(', ')) : ''}</a>` : ''; }).join('')}</div>`);
  if ((L.comprehension || []).length) out.push(`<p class="eyebrow" style="margin:22px 0 10px">Bạn hiểu bài chưa?</p><div class="quiz">${L.comprehension.map((q, i) => `<div class="q" data-q="${i}"><h4>${i + 1}. ${esc(q.q)}</h4><div class="opts">${(q.options || []).map((o, j) => `<button class="o" data-qa="${i}:${j}"><span class="k">${'ABCD'[j]}</span>${esc(o)}</button>`).join('')}</div><div class="why" hidden></div></div>`).join('')}</div>`);
  if (L.retell_prompt) out.push(`<p class="eyebrow" style="margin:22px 0 8px">Kể lại</p><div class="retell"><p class="en">${esc(L.retell_prompt)}</p><p class="small muted" style="margin-top:6px">Kể lại bằng lời của bạn trong 30 đến 60 giây.</p>
    ${platform.canRecord() ? `<div class="row" style="margin-top:10px"><button class="btn sec sm" data-l="retell">${I('mic')}Ghi âm kể lại</button><span id="retell-out"></span></div>` : ''}</div>`);
  if (platform.canExplain()) out.push(`<div style="margin-top:20px"><button class="btn sec" data-l="mentor">${I('sparkle')}Mentor AI</button><p class="small muted" style="margin-top:6px">Hỏi gì về bài cũng được.</p></div>`);
  return out.join('');
}
function bindLesson(V) {
  V.onclick = e => {
    const t = e.target.closest('button,[data-ph],.s'); if (!t) return;
    const d = t.dataset;
    if (d.ph !== undefined) { e.stopPropagation(); openPhrase(+d.ph, t); return; }
    if (d.sayPh !== undefined) { phraseAudio(+d.sayPh, 'w'); return; }
    if (d.save !== undefined) { toggleSave(+d.save); return; }
    if (d.saveall !== undefined) { LV.L.phrases.forEach((_, k) => addCard(LV.L, k, 'user')); save(); refreshPhrases(); toast(`Đã lưu ${LV.L.phrases.length} cụm vào Sổ tay.`); return; }
    if (d.mode) { setMode(d.mode); return; }
    if (d.part !== undefined) { const pt = LV.L.parts[+d.part]; if (LV.mode === 'listen') { LV.unlocked = true; LV.cur = pt.start; renderBody(); hl(pt.start, !LV.isFilm); if (PL.playing) listenPlay(pt.start); } else if (LV.mode === 'sentence') { stopAll(); LV.drill = null; LV.hf = null; LV.cur = pt.start; renderBody(); } else { LV.cur = pt.start; renderBody(); } if (LV.isFilm) cineSync(LV.cur); return; }
    if (d.l === 'cine-en') { LV.cineEn = !LV.cineEn; prefs().filmSubs = LV.cineEn; save(); cineRefresh(); announce(LV.cineEn ? 'Đã bật phụ đề' : 'Đã tắt phụ đề'); return; }
    if (d.l === 'cine-vi') { setVi(!LV.showVi); cineRefresh(); return; }
    if (d.tx !== undefined) { e.stopPropagation(); toggleTx(+d.tx); return; }
    if (t.classList.contains('s') && LV.mode === 'listen') { if (LV.lpFired) { LV.lpFired = false; return; } listenPlay(+d.gi); return; }
    if (d.l === 'pill-play') { heroPlay(); return; }
    if (d.l === 'hero-play') { heroPlay(); return; }
    if (d.l === 'read-first') { LV.unlocked = true; LV.blindNow = false; renderBody(); return; }
    if (d.l === 'jump-explain') { const ex = $('#explain'); ex.open = true; ex.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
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
    try { const a = await platform.caps.assets.upload(file); IMG[LV.L.id] = a.url; if (platform.caps.db) await platform.caps.db.doc('images/' + LV.L.id).set({ id: a.id, url: a.url }); $('#hero img').src = a.url; $('#hero').classList.remove('broken'); toast('Đã đổi ảnh minh hoạ.'); }
    catch (err) { toast(err?.message || 'Chưa tải được ảnh.'); }
  };
}
const popts = () => ({ voice: LV.voice, rate: LV.rate, onSent: gi => hl(gi, true), onTick: karaoke });
function setMode(m) {
  if (LV.hf && LV.hf.state === 'run') { LV.hf.abort = true; }
  stopAll(); LV.mode = m; LV.drill = null; LV.hf = null;
  if (m !== 'listen') LV.unlocked = true;
  $$('#ltabs [data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  renderBody();
  const tabs = $('#ltabs'); if (tabs && tabs.getBoundingClientRect().top < 0) tabs.scrollIntoView({ block: 'start' });
}
function heroPlay() {
  if (PL.playing) { stopAll(); return; }
  if (LV.mode !== 'listen') setMode('listen');
  const p = prog(LV.L.id);
  if (!LV.started) {
    LV.started = true;
    if (prefs().blindFirst && !p.listens && !LV.unlocked && !LV.isNews) LV.blindNow = true;
    LV.unlocked = true;
    $('#hero')?.classList.add('mini'); $('#cine')?.classList.add('started');
    renderBody();
  }
  listenPlay(LV.cur >= LV.L.flat.length - 1 ? 0 : LV.cur);
}
function listenPlay(from) {
  const L = LV.L;
  if (!LV.started) { LV.started = true; LV.unlocked = true; $('#hero')?.classList.add('mini'); $('#cine')?.classList.add('started'); renderBody(); }
  const p = prog(L.id); if (p.status === 'new') { p.status = 'started'; p.lastAt = dayKey(); logDay({ lesson: L.id }); save(); }
  playSeq(L, from, L.flat.length - 1, { ...popts(), onDone: listenDone });
}
function listenDone() {
  const p = prog(LV.L.id); p.listens = (p.listens || 0) + 1; p.lastAt = dayKey(); save();
  if (LV.blindNow) {
    const box = openPop(null, `<h3>Bật phụ đề và nghe lại?</h3><p class="muted" style="margin-top:8px">Nghe lại một lần có chữ để xem chỗ nào chưa nghe ra.</p>
      <div class="dlg-stack"><button class="btn lg block" data-c="re">${I('replay')}Nghe lại có phụ đề</button><button class="btn sec lg block" data-c="sh">Sang phần nói theo</button><button class="link" data-c="later">Để sau</button></div>`, { center: true, cls: 'dlg' });
    box.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; closeLayer(); LV.blindNow = false; LV.showSubs = true; if (b.dataset.c === 're') { renderBody(); listenPlay(0); } else if (b.dataset.c === 'sh') setMode('sentence'); else renderBody(); };
  }
}
function syncPlayIcons() {
  const hp = $('#hero .play'); if (hp) { hp.innerHTML = I(PL.playing ? 'pause' : 'play'); hp.classList.toggle('pause', PL.playing); hp.setAttribute('aria-label', PL.playing ? 'Tạm dừng' : 'Phát bài'); }
  const trEl = document.getElementById('tr'); if (trEl) trEl.classList.toggle('playing', PL.playing);
  $$('[data-l=pill-play]').forEach(b => { b.classList.toggle('on', PL.playing); const ic = $('.pi', b); if (ic) ic.innerHTML = I(PL.playing ? 'pause' : 'play'); const idle = LV.isFilm ? 'Xem phim' : 'Nghe bài'; const tx = $('.pt', b); if (tx) tx.textContent = trStr(PL.playing ? 'Tạm dừng' : idle); b.setAttribute('aria-label', trStr(PL.playing ? 'Tạm dừng' : idle)); });
  const cb = $('#cine'); if (cb) { cb.classList.toggle('playing', PL.playing); const bg = $('.cine-big', cb); if (bg) { bg.innerHTML = I(PL.playing ? 'pause' : 'play'); bg.setAttribute('aria-label', trStr(PL.playing ? 'Tạm dừng' : 'Xem phim')); } }
  const pp = $('[data-p=play]'); if (pp) { pp.innerHTML = I(PL.playing ? 'pause' : 'play'); pp.setAttribute('aria-label', PL.playing ? 'Tạm dừng' : 'Phát'); }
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
  if (LV.mode !== 'listen') $('#hero')?.classList.add('mini');
  if (LV.mode === 'listen') { b.innerHTML = `<div class="tr ${LV.unlocked || LV.started ? '' : 'locked'} ${PL.playing ? 'playing' : ''}" id="tr">${trHTML()}</div>`; renderPlayer(); hl(LV.cur, false); }
  else if (LV.mode === 'sentence') renderSentenceMode(b);
  else renderWholeMode(b);
}
function trHTML() {
  const L = LV.L; const n = L.flat.length;
  if (LV.blindNow || !LV.showSubs) {
    return `<div class="blind"><b>${LV.blindNow ? 'Lần đầu nghe chưa xem chữ' : 'Phụ đề đang tắt'}</b><p class="muted small" style="margin-top:4px">${LV.blindNow ? 'Nghe trước, đoán xem bài nói gì.' : 'Bật lại bằng nút phụ đề bên dưới.'}</p>
      <div class="dots" id="blind-dots">${L.flat.map((_, i) => `<i class="${i < LV.cur ? 'past' : i === LV.cur ? 'on' : ''}"></i>`).join('')}</div><p class="small faint" id="blind-count">Câu ${LV.cur + 1}/${n}</p>
      <button class="btn ghost sm" data-l="subs-on" style="margin-top:8px">${I('subs')}Hiện phụ đề</button></div>`;
  }
  const blocks = L.multiSpk; /* dialogue keeps one line per turn; everything else reads as flowing paragraphs */
  let h = '';
  L.parts.forEach((p, pi) => {
    if (L.parts.length > 1) h += LV.isNews ? (p.title ? `<h3 class="subh">${esc(p.title)}</h3>` : '') : `<p class="part-h">${LV.isFilm ? 'Cảnh' : 'Phần'} ${pi + 1}${p.title ? ' · ' + esc(p.title) : ''}</p>`;
    if (blocks) {
      let last = null;
      p.sentences.forEach((_, li) => {
        const gi = p.start + li, s = L.flat[gi];
        const spk = s.speaker && s.speaker !== last ? `<span class="spk c${(L.spkIdx[s.speaker] || 0) % 3}">${esc(L.spkName(s.speaker))}</span>` : '';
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
  const lock = !(LV.unlocked || LV.started) ? `<div class="lockmsg"><p>Bấm ${I('play', 'ic-s')} trên ảnh để nghe trước, phụ đề sẽ hiện theo.</p><div class="row"><button class="link" data-l="read-first">Đọc trước</button></div></div>` : '';
  return `${lock}<div class="tr-body ${blocks ? 'blocks' : ''} ${LV.showVi ? 'allvi' : ''}">${h}</div>`;
}
/* one sentence: inline text + subtle translate button; its Vietnamese opens beneath it */
function sentHTML(L, gi) {
  const s = L.flat[gi], open = LV.showVi || (LV.txOpen && LV.txOpen.has(gi));
  const lab = LANG === 'en' ? 'Translate this sentence' : 'Dịch câu này';
  const tx = s.vi ? `<button class="tx ${open ? 'on' : ''}" data-tx="${gi}" aria-label="${lab}" aria-expanded="${open}" title="${lab}">${I('translate')}</button>` : '';
  return `<span class="s" id="s-${gi}" data-gi="${gi}">${sentInner(L, gi)}</span>${tx}${open && s.vi ? `<span class="vi-l" id="vi-${gi}" lang="vi">${esc(s.vi)}</span>` : ''}`;
}
function redrawTr() { const tr = $('#tr'); if (!tr) return; const y = scrollY; tr.innerHTML = trHTML(); hl(LV.cur, false); scrollTo(0, y); }
function toggleTx(gi) {
  if (!LV.txOpen) LV.txOpen = new Set();
  if (LV.showVi) { LV.showVi = false; prefs().showVi = false; save(); LV.L.flat.forEach(x => { if (x.gi !== gi) LV.txOpen.add(x.gi); }); LV.txOpen.delete(gi); }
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
  $('#player-slot').innerHTML = `<div class="player" role="region" aria-label="Trình phát"><div class="player-in">
    <button class="pb" data-p="prev" aria-label="Câu trước">${I('prev')}</button>
    <button class="pb main" data-p="play" aria-label="Phát">${I(PL.playing ? 'pause' : 'play')}</button>
    <button class="pb" data-p="next" aria-label="Câu sau">${I('next')}</button>
    <div class="pmid"><small id="p-txt"></small><div class="ptrack" id="p-track" role="slider" aria-label="Vị trí trong bài" tabindex="0"><i id="p-bar"></i></div></div>
    <span class="pspace"></span>
    <div class="pills">
      <button class="pill" data-p="speed" aria-label="Tốc độ" aria-haspopup="true">${I('speed')}<span id="p-rate">${LV.rate}x</span></button>
      <button class="pill" data-p="voice" aria-label="Giọng đọc" aria-haspopup="true">${I('voice')}<span class="vn">${esc(voiceLabel(LV.voice))}</span></button>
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
    const was = PL.playing; LV.voice = o.dataset.v; if (!['cast', 'claude'].includes(LV.voice)) { prefs().voice = LV.voice; save(); }
    closeLayer(); const vn = $('.pill .vn'); if (vn) vn.textContent = voiceLabel(LV.voice); updatePlayer(0);
    if (was) listenPlay(LV.cur);
  };
}
function setSubs(on) { LV.showSubs = on; if (on) LV.blindNow = false; if (!on) LV.showVi = false; prefs().showSubs = on; save(); if (LV.mode === 'listen') { const tr = $('#tr'); if (tr) { tr.innerHTML = trHTML(); hl(LV.cur, false); } } else renderBody(); announce(on ? 'Đã bật phụ đề' : 'Đã tắt phụ đề'); }
function setVi(on) { if (on && (!LV.showSubs || LV.blindNow)) { LV.showSubs = true; LV.blindNow = false; } LV.showVi = on; prefs().showVi = on; prefs().showSubs = LV.showSubs; save(); if (!on && LV.txOpen) LV.txOpen.clear(); if (LV.isNews) { const nh = $('.nhead'); if (nh) { nh.outerHTML = newsHeadHTML(LV.L, LV.meta); i18nApply($('.nhead')); } } if (LV.mode === 'listen') redrawTr(); else if (LV.drill) drawDrill(); announce(on ? 'Đã bật bản dịch' : 'Đã tắt bản dịch'); }
function aaPop(anchor) {
  const subs = LV.showSubs && !LV.blindNow;
  const box = openPop(anchor, `<p class="ph">Phụ đề</p>
    <label class="sw"><span>Hiện phụ đề</span><span class="switch"><input type="checkbox" id="aa-subs" ${subs ? 'checked' : ''}></span></label>
    <label class="sw"><span>Hiện bản dịch<small class="faint" style="display:block;font-size:12px">Nghĩa tiếng Việt dưới mỗi câu</small></span><span class="switch"><input type="checkbox" id="aa-vi" ${LV.showVi && subs ? 'checked' : ''} ${subs ? '' : 'disabled'}></span></label>${P.han ? `<label class="sw"><span>Hiện pinyin</span><span class="switch"><input type="checkbox" id="aa-py" ${prefs().showPy !== false ? 'checked' : ''}></span></label>` : ''}`);
  $('#aa-subs', box).onchange = e => { setSubs(e.target.checked); const vi = $('#aa-vi', box); vi.disabled = !e.target.checked; if (!e.target.checked) vi.checked = false; };
  $('#aa-vi', box).onchange = e => setVi(e.target.checked);
  const py = $('#aa-py', box); if (py) py.onchange = e => { prefs().showPy = e.target.checked; save(); applyPy(); };
}
function kbdPop(anchor) {
  openPop(anchor, `<p class="ph">Phím tắt</p><div class="kbd-list">
    <kbd>Space</kbd><span>Phát / dừng</span><kbd>R</kbd><span>Bắt đầu / dừng ghi âm</span><kbd>← →</kbd><span>Câu trước / sau</span><kbd>Enter</kbd><span>Câu tiếp, chấm điểm</span>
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
  if (ST.notebook[id]) { delete ST.notebook[id]; toast('Đã bỏ khỏi Sổ tay.'); } else { addCard(L, k, 'user'); toast('Đã lưu vào Sổ tay.'); }
  save(); refreshPhrases();
}
function openPhrase(k, anchor) {
  const L = LV.L, p = L.phrases[k]; if (!p) return;
  stopAll();
  const exs = p.example ? [{ en: p.example, py: P.han ? p.example_py : '', vi: p.example_vi }] : (p.examples || []).map(x => typeof x === 'string' ? { en: x } : x).slice(0, 2);
  const html = () => `<div class="phx-head"><div style="flex:1"><h3>${esc(p.w)}</h3>${p.ipa ? `<p class="ipa">${esc(p.ipa)}</p>` : ''}</div>
      <button class="ib" data-x="w" aria-label="Nghe cụm từ">${I('spk')}</button><button class="ib" data-dismiss aria-label="Đóng">${I('close')}</button></div>
    ${p.vi ? `<div class="phx-sec"><b>Nghĩa</b>${esc(p.vi)}</div>` : ''}
    ${p.note ? `<div class="phx-sec"><b>Ghi chú</b>${esc(p.note)}</div>` : ''}
    ${exs.length ? `<div class="phx-sec"><b>Ví dụ</b>${exs.map(x => `<div class="phx-ex"><p>${x.py ? hanHTML(x.en, x.py) : esc(x.en)}</p><button class="ib" data-x="ex" aria-label="Nghe ví dụ">${I('spk')}</button>${x.vi ? `<small>${esc(x.vi)}</small>` : ''}</div>`).join('')}</div>` : ''}
    ${p._gi != null && L.flat[p._gi] ? `<div class="phx-sec"><b>Trong bài</b><div class="phx-ex"><p>${sentText(L.flat[p._gi])}</p><button class="ib" data-x="ctx" aria-label="Nghe câu trong bài">${I('spk')}</button>${L.flat[p._gi].vi ? `<small>${esc(L.flat[p._gi].vi)}</small>` : ''}</div></div>` : ''}
    <div class="phx-acts half"><button class="btn sec" data-x="save">${I(isSaved(L.id, k) ? 'saved' : 'bookmark')}${isSaved(L.id, k) ? 'Đã lưu' : 'Lưu vào sổ'}</button><button class="btn" data-x="speak">${I('mic')}Luyện nói</button></div>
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
    if (x === 'save') { if (!isSaved(L.id, k)) { addCard(L, k, 'user'); save(); b.innerHTML = I('saved') + 'Đã lưu'; refreshPhrases(); } else { toggleSave(k); b.innerHTML = I('bookmark') + 'Lưu vào sổ'; } }
    if (x === 'speak') quickSpeak(p.w, $('#phx-res', box));
  };
}
/* one-shot speak & score */
function resMini(r) {
  return `<div class="res ${r.pct >= 85 ? 'good' : r.pct >= 70 ? 'mid' : 'bad'}"><div class="sc"><b>${r.pct}</b><span>${r.pct >= 85 ? 'Rõ và đủ từ' : r.pct >= 70 ? 'Gần đúng' : 'Thử lại'}</span></div>
    <p class="words">${r.words.map((w, k) => r.okWord[k] ? `<span class="w-ok">${esc(w)}</span>` : `<span class="w-bad ${r.tone?.[k] ? 'w-tone' : ''}" data-word="${esc(w)}" role="button" tabindex="0">${esc(w)}</span>`).join(wordJoin)}</p>${r.said ? `<p class="heard">Máy nghe được: “${esc(r.said)}”</p>` : ''}</div>`;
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
  el.innerHTML = `<p class="live">Đang nghe… đọc to: “${esc(target)}”</p>`;
  let said = '', fin = false, lis = null;
  const finish = async () => {
    if (fin) return; fin = true; clearTimeout(to);
    try { await lis.stop(); } catch { }
    if (!said) { el.innerHTML = `<p class="small muted" style="margin-top:10px">Máy chưa nghe thấy gì. Bấm lại và nói to hơn.</p>`; return; }
    done(scoreSpeech(target, said));
  };
  lis = platform.listen({ onPartial: t => { const l = $('.live', el); if (l) l.textContent = t; }, onFinal: t => { said = (said + ' ' + t).trim(); finish(); }, onEnd: () => finish() });
  const to = setTimeout(finish, Math.max(5000, nWords(target) * 700 + 3000));
  stopAll();
  lis.start().catch(() => { fin = true; clearTimeout(to); el.innerHTML = '<p class="small muted">Chưa mở được micro.</p>'; });
}
document.addEventListener('click', e => { const w = e.target.closest('.w-bad[data-word]'); if (w) { sayWord(w.dataset.word.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ''), 1); } });
/* ---------- quiz / retell / AI ---------- */
function answerQuiz(qi, oi) {
  const L = LV.L, q = L.comprehension[qi]; const box = $(`.q[data-q="${qi}"]`); if (!box) return;
  $$('.o', box).forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('right'); else if (j === oi) b.classList.add('wrong'); });
  const why = $('.why', box); why.hidden = false; why.innerHTML = `${oi === q.answer ? '<b style="color:var(--ok)">Đúng.</b> ' : '<b style="color:var(--bad)">Chưa đúng.</b> '}${esc(q.explain_vi || '')}`;
  const p = prog(L.id); p.quiz = p.quiz || {}; p.quiz[qi] = oi === q.answer; save();
}
let retellRec_ = null;
async function retellRec(btn) {
  const out = $('#retell-out');
  if (retellRec_) { const blob = await retellRec_.stop(); retellRec_ = null; btn.innerHTML = I('mic') + 'Ghi âm kể lại'; if (blob) out.innerHTML = `<audio controls src="${URL.createObjectURL(blob)}" style="height:36px;max-width:240px"></audio>`; return; }
  stopAll(); retellRec_ = await platform.record();
  if (!retellRec_) { toast('Chưa mở được micro.'); return; }
  btn.innerHTML = I('stop') + 'Dừng ghi'; out.innerHTML = '<span class="small muted">Đang ghi…</span>';
}
async function runAI() {
  const L = LV.L, box = $('#ai-box'); const key = 'vg2.ai.' + L.id;
  const show = a => { box.innerHTML = `<div class="ai-box">${a.context_vi ? `<div><b>Bối cảnh</b><p>${esc(a.context_vi)}</p></div>` : ''}${(a.key_points || []).map(k => `<p>• ${esc(k)}</p>`).join('')}${(a.hard_sentences || []).map(h => `<div><b>${esc(h.en)}</b><p class="muted">${esc(h.vi_explain)}</p></div>`).join('')}${a.tip_vi ? `<p class="small">${esc(a.tip_vi)}</p>` : ''}</div>`; };
  const cached = LS.get(key); if (cached) { show(cached); return; }
  box.innerHTML = '<div class="thinking"><span class="dots3"><i></i><i></i><i></i></span>Claude đang đọc bài…</div>';
  try {
    const a = await platform.explain(`Bạn là người đọc báo hộ và giảng lại cho một người Việt đi làm, tiếng Anh ${L.cefr}. Bài "${L.title}":\n${L.flat.map(s => s.en).join(' ')}\nGiải thích bằng tiếng Việt, ngắn gọn, giọng người lớn. Chỉ trả về JSON: {"context_vi":"bối cảnh 2-3 câu","key_points":["3 ý chính"],"hard_sentences":[{"en":"1-2 câu khó nhất trong bài","vi_explain":"giải thích cấu trúc và nghĩa"}],"tip_vi":"1 mẹo khi nói theo bài này"}`);
    if (!a || typeof a !== 'object') throw new Error('bad'); LS.set(key, a); show(a);
  } catch (e) { box.innerHTML = `<p class="small" style="color:var(--bad)">${e?.code === 'not_granted' ? 'Bạn chưa cho phép hỏi Claude.' : 'Chưa trả lời được. Bạn thử lại sau nhé.'}</p><button class="btn sec sm" data-l="ai" style="margin-top:8px">Thử lại</button>`; }
}

/* ================= shadowing: per-sentence drill ================= */
function newDrill(L, list, opts = {}) { return { L, list, pos: 0, phase: 'idle', said: '', live: '', res: null, best: {}, blob: '', lis: null, rec: null, done: false, ...opts }; }
function drillVoice(SH) { return SH.voice || LV.voice; }
function renderSentenceMode(b) {
  const ex = $('#tab-extra');
  if (ex) ex.innerHTML = `<label class="switch" title="Tự chạy"><input type="checkbox" id="auto-sw" ${LV.auto ? 'checked' : ''}><span>Tự động</span></label><span class="spacer"></span>${speedSegHTML()}${LV.auto ? `<button class="ib gearbtn" data-hf="settings" aria-label="Cài đặt tự chạy">${I('gear')}</button>` : ''}`;
  const sg = ex && $('.spdseg', ex); if (sg) sg.onclick = e => { const o = e.target.closest('[data-sr]'); if (o) setRate(+o.dataset.sr); };
  const sw = $('#auto-sw'); if (sw) sw.onchange = () => { LV.auto = sw.checked; if (LV.hf) LV.hf.abort = true; LV.hf = null; LV.drill = null; stopAll(); renderBody(); };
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
  return `<div class="spdseg" role="radiogroup" aria-label="Tốc độ">${I('speed', 'ic-s')}${SPEEDS.map(r => `<button role="radio" data-sr="${r}" aria-checked="${LV.rate === r}">${String(r).replace(/^0\./, '.')}${r === 1 ? 'x' : ''}</button>`).join('')}</div>`;
}
function drawDrill(SH = LV.drill, host = $('#shw')) {
  if (!SH || !host) return;
  if (SH.done) { host.innerHTML = resultsHTML(SH.results); bindResults(host, SH.results); return; }
  const L = SH.L, gi = SH.list[SH.pos], s = L.flat[gi], r = SH.res, n = SH.list.length;
  if (LV.isFilm && SH === LV.drill) cineSync(gi);
  const best = g => { const v = SH.best[g]; return v == null ? '' : scoreCls(v); };
  const canL = platform.canListen(), canR = platform.canRecord();
  const showVi = SH.showVi != null ? SH.showVi : LV.showVi;
  const spk = L.multiSpk && s.speaker ? `<span class="spk c${(L.spkIdx[s.speaker] || 0) % 3}" style="font:600 12px var(--ui);text-transform:uppercase;letter-spacing:.04em">${esc(L.spkName(s.speaker))}</span> · ` : '';
  host.innerHTML = `<div class="sh-top"><span class="count">Câu ${SH.pos + 1}/${n}</span><div class="sh-dots">${SH.list.map((g, i) => `<i class="${i === SH.pos ? 'cur' : best(g)}" data-d="go" data-i="${i}" title="Câu ${i + 1}"></i>`).join('')}</div></div>
  <div class="card shcard">
    <p class="num">${spk}${s.srcTitle ? esc(s.srcTitle) : L.parts.length > 1 ? `${L.isFilm ? 'Cảnh' : 'Phần'} ${s.pi + 1}` : ''}</p>
    <p class="big">${L.virtual ? sentText(s) : sentInner(L, gi)}</p>
    ${showVi && s.vi ? `<p class="vi">${esc(s.vi)}</p>` : ''}
    <div class="sh-acts">
      <button class="btn sec" data-d="model" aria-label="Nghe mẫu">${I('spk')}<span>Nghe mẫu</span></button>
      ${canL || canR ? `<button class="recbtn ${SH.phase === 'rec' ? 'on' : ''}" data-d="rec" aria-label="${SH.phase === 'rec' ? 'Dừng và chấm' : 'Ghi âm'}">${I(SH.phase === 'rec' ? 'stop' : 'mic')}</button>` : ''}
      <button class="btn sec" data-d="slow" aria-label="Nghe chậm 0.75x">${I('speed')}<span>Nghe chậm</span></button>
    </div>
    ${canL ? `<p class="live">${esc(SH.phase === 'rec' ? (SH.live || 'Đang nghe… đọc theo câu trên. Bấm lại để chấm.') : r ? '' : 'Nghe mẫu, rồi bấm micro và đọc theo.')}</p>`
      : `<div class="typed"><p class="small muted">${canR ? 'Nút micro dùng để ghi âm và nghe lại. Muốn chấm điểm, bấm vào ô dưới rồi nói bằng micro bàn phím.' : 'Bấm vào ô dưới, nói bằng micro bàn phím rồi bấm Chấm điểm.'}</p>
        <textarea class="input" id="said-in" placeholder="Nói hoặc gõ câu bạn vừa đọc" aria-label="Câu bạn vừa đọc">${esc(SH.said)}</textarea><div class="row"><button class="btn" data-d="typed">Chấm điểm</button></div></div>`}
    ${r ? `<div class="res ${r.pct >= 85 ? 'good' : r.pct >= 70 ? 'mid' : 'bad'}">
      <div class="sc"><b>${r.pct}</b><span>${r.pct >= 85 ? 'Rõ và đủ từ' : r.pct >= 70 ? 'Gần đúng' : 'Luyện thêm câu này'}</span></div>
      <p class="words">${r.words.map((w, k) => r.okWord[k] ? `<span class="w-ok">${esc(w)}</span>` : `<span class="w-bad ${r.tone?.[k] ? 'w-tone' : ''}" data-word="${esc(w)}" role="button" tabindex="0">${esc(w)}</span>`).join(wordJoin)}</p>
      ${r.wrong.length ? `<div class="fixes">${r.wrong.slice(0, 5).map(w => `<div class="fix"><b>${esc(w)}</b><span>${esc(wordHint(w))}</span><button class="ib sm" data-word="${esc(w)}" aria-label="Nghe ${esc(w)}">${I('spk')}</button><button class="ib sm" data-wslow="${esc(w)}" aria-label="Nghe chậm ${esc(w)}">${I('speed')}</button></div>`).join('')}</div>` : ''}
      ${r.said ? `<p class="heard">Máy nghe được: “${esc(r.said)}”</p>` : ''}
      <div class="row">${SH.blob ? `<button class="btn sec sm" data-d="mine">${I('play')}Giọng mình</button>` : ''}<button class="btn sec sm" data-d="again">${I('replay')}Thử lại</button><span class="spacer"></span><button class="btn sm" data-d="next">${SH.pos === n - 1 ? 'Xem kết quả' : 'Câu tiếp'}${I('right')}</button></div></div>` : ''}
    <p class="note">Điểm cho biết máy nghe đúng bao nhiêu từ, chưa chấm được từng âm.</p>
  </div>`;
  host.onclick = e => {
    const b = e.target.closest('[data-d],[data-word],[data-wslow]'); if (!b) return;
    if (b.dataset.wslow) { sayWord(b.dataset.wslow, 0.7); return; }
    if (b.dataset.word && !b.dataset.d) { if (!b.classList.contains('w-bad')) sayWord(b.dataset.word, 1); return; }
    drillAct(SH, b.dataset.d, b);
  };
  const ta = $('#said-in', host); if (ta) ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); drillAct(SH, 'typed'); } };
}
function drillRedraw(SH) { if (SH.host) drawDrill(SH, SH.host); else drawDrill(SH); }
async function drillAct(SH, a, el) {
  const L = SH.L, gi = SH.list[SH.pos];
  if (a === 'model') { playSeq(L, gi, gi, { voice: drillVoice(SH), rate: LV.rate || 1 }); }
  else if (a === 'slow') { playSeq(L, gi, gi, { voice: drillVoice(SH), rate: 0.75 }); }
  else if (a === 'go') { await drillStop(SH, true); SH.pos = +el.dataset.i; SH.res = null; SH.said = ''; SH.blob = ''; drillRedraw(SH); }
  else if (a === 'rec') { if (SH.phase === 'rec') { await drillStop(SH); } else drillStart(SH); }
  else if (a === 'typed') { const v = ($('#said-in')?.value || '').trim(); SH.said = v; drillScore(SH, v); }
  else if (a === 'again') { SH.res = null; SH.said = ''; drillRedraw(SH); if (platform.canListen()) drillStart(SH); }
  else if (a === 'mine') { stopAll(); playMine(SH.blob); }
  else if (a === 'next') drillNext(SH);
}
async function drillStart(SH) {
  stopAll(); SH.phase = 'rec'; SH.said = ''; SH.live = ''; SH.res = null; SH.blob = '';
  drillRedraw(SH);
  if (platform.canListen()) {
    SH.lis = platform.listen({
      onPartial: t => { SH.live = (SH.said + ' ' + t).trim(); const l = $('.live'); if (l) l.textContent = SH.live; },
      onFinal: t => { SH.said = (SH.said + ' ' + t).trim(); SH.live = SH.said; const l = $('.live'); if (l) l.textContent = SH.live; },
      onEnd: () => { if (SH.phase === 'rec') drillStop(SH); }
    });
    try { await SH.lis.start(); } catch (e) { SH.phase = 'idle'; SH.lis = null; toast(e?.code === 'not_granted' ? 'Micro đang tắt cho trang này. Dùng micro bàn phím để nói.' : 'Chưa mở được micro.'); drillRedraw(SH); return; }
  }
  SH.rec = await platform.record();
  if (!platform.canListen() && !SH.rec) { SH.phase = 'idle'; drillRedraw(SH); toast('Chưa mở được micro.'); }
}
async function drillStop(SH, silent) {
  if (SH.phase !== 'rec') return; SH.phase = 'idle';
  const lis = SH.lis; SH.lis = null; if (lis) await lis.stop();
  const rec = SH.rec; SH.rec = null; if (rec) { const blob = await rec.stop(); if (blob) { SH.blob = URL.createObjectURL(blob); IDB.putRec({ id: `${SH.L.id}:${SH.list[SH.pos]}:${Date.now()}`, lessonId: SH.L.id, blob, createdAt: Date.now() }); } }
  if (silent) return;
  if (platform.canListen()) drillScore(SH, (SH.said || SH.live || '').trim()); else drillRedraw(SH);
}
function drillScore(SH, said) {
  const L = SH.L, gi = SH.list[SH.pos];
  if (!said) { SH.res = null; drillRedraw(SH); toast('Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.'); return; }
  const r = scoreSpeech(L.flat[gi].en, said); SH.res = r;
  SH.best[gi] = Math.max(SH.best[gi] ?? 0, r.pct); SH.bestRes = SH.bestRes || {}; if (!SH.bestRes[gi] || r.pct >= SH.bestRes[gi].pct) SH.bestRes[gi] = { ...r, blob: SH.blob };
  saveSentence(L, gi, r);
  drillRedraw(SH);
  if (SH.onScore) SH.onScore(gi, r);
}
async function drillNext(SH) {
  await drillStop(SH, true);
  if (SH.pos < SH.list.length - 1) {
    SH.pos++; SH.res = null; SH.said = ''; SH.blob = ''; drillRedraw(SH);
    const gi = SH.list[SH.pos]; if (!SH.L.virtual) LV.cur = gi;
    setTimeout(() => playSeq(SH.L, gi, gi, { voice: drillVoice(SH), rate: LV.rate || 1 }), 250);
    return;
  }
  SH.results = { L: SH.L, rows: SH.list.map(g => ({ gi: g, pct: SH.best[g] ?? null, said: SH.bestRes?.[g]?.said || '', wrong: SH.bestRes?.[g]?.wrong || [], blob: SH.bestRes?.[g]?.blob || '' })), kind: 'drill' };
  SH.done = true;
  const full = SH.list.length === SH.L.flat.length;
  if (full && !SH.L.virtual) completeLesson(SH.L);
  if (SH.onDone) SH.onDone(SH.results);
  drillRedraw(SH);
}

/* ================= hands-free & whole-lesson shadowing ================= */
function newHF(L, list, mode, extra = {}) { return { L, list: list.length ? list : L.flat.map(s => s.gi), mode, state: 'ready', pos: 0, ci: 0, phase: 'model', finals: [], win: {}, results: null, paused: false, abort: false, ...extra }; }
function hfSettingsPop(anchor) {
  const p = prefs();
  const box = openPop(anchor, `<p class="ph">Rảnh tay</p>
    <div class="sw"><span>Thời gian dừng</span><div class="seg">${[1, 1.2, 1.5].map(f => `<button data-f="${f}" aria-pressed="${p.pauseFactor === f}">×${f}</button>`).join('')}</div></div>
    <div class="sw"><span>Lặp mỗi câu</span><div class="seg">${[1, 2].map(f => `<button data-rp="${f}" aria-pressed="${p.repeat === f}">${f} lần</button>`).join('')}</div></div>
    <label class="sw"><span>Phát tiếp ngay khi tôi nói xong</span><span class="switch"><input type="checkbox" id="hf-sil" ${p.advanceOnSilence ? 'checked' : ''} ${platform.canListen() ? '' : 'disabled'}></span></label>`, { below: true });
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
    host.innerHTML = `<div class="card hf-start"><h3>${flow ? 'Nói theo liền một lượt' : 'Nói theo từng câu, tự chạy'}</h3>
      <ul>${flow ? `<li>Bài phát liền một mạch, bạn nói theo ngay sau người đọc.</li><li>Hết bài, máy chấm từng câu.</li>` : `<li>Máy phát một câu, tự dừng ×${p.pauseFactor} thời lượng câu để bạn nói lại.</li><li>Câu dài được chia thành đoạn ngắn.</li><li>Điểm hiện khi hết bài.</li>`}</ul>
      ${!platform.canListen() ? `<p class="small" style="color:var(--mid)">Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có điểm.</p>` : ''}
      ${platform.canRecord() ? `<p class="small muted">Giọng của bạn được ghi lại để so với giọng mẫu.</p>` : ''}
      <p class="small muted">${H.list.length} câu${H.label ? ' · ' + esc(H.label) : ''} · Space để tạm dừng.</p>
      <div class="row"><button class="btn lg" data-h="start">${I('play')}Bắt đầu</button>${flow ? '' : `<button class="btn ghost" data-h="settings">${I('gear')}Tuỳ chọn</button>`}</div></div>`;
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
        ${nxt && showText ? `<p class="faint" style="font-family:var(--serif);font-size:17px">${esc(nxt)}</p>` : ''}
        ${H.mode === 'flow' ? ringSVG(1, 'listen', 'mic') : ringSVG(you ? 1 : 0, you ? '' : 'idle', you ? 'mic' : 'headphones')}
        ${H.mode === 'step' ? `<div class="cdbar ${you ? 'on' : ''}"><i id="cd-fill"></i></div>` : ''}
        <p class="turn" id="hf-turn">${H.paused ? '' : you ? 'Nói lại câu trên' : H.mode === 'flow' ? (H.lisOn ? 'Đang nghe bạn nói' : '') : ''}</p>
        <div class="hf-ctrl">${H.paused ? `<button class="btn" data-h="resume">${I('play')}Tiếp tục</button>` : `<button class="btn sec" data-h="pause">${I('pause')}Tạm dừng</button>`}${H.mode === 'step' ? `<button class="btn sec" data-h="skip">${I('next')}Bỏ qua</button>` : ''}<button class="btn ghost" data-h="end">Kết thúc</button></div>
      </div>`;
  }
  host.onclick = e => { const b = e.target.closest('[data-h]'); if (b) hfAct(H, b.dataset.h, b); };
}
function hfAct(H, a, b) {
  if (a === 'start') hfRun(H);
  else if (a === 'settings') hfSettingsPop(b);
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
      if (prefs().advanceOnSilence && H.lastAct > start + 400 && performance.now() - H.lastAct > 600 && el > 900) return fin('done');
      if (el >= secs * 1000) return fin('done');
      H.craf = requestAnimationFrame(tick);
    };
    H.craf = requestAnimationFrame(tick);
  });
}
async function hfRun(H) {
  const L = H.L, p = prefs();
  Object.assign(H, { state: 'run', pos: 0, ci: 0, finals: [], win: {}, marks: [], results: null, paused: false, abort: false, lastAct: 0 });
  stopAll(); drawHF(H);
  const hostEl = H.host || $('#shw'); if (hostEl && !H.host) { const tabs = $('#ltabs'); if (tabs) tabs.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  H.lis = platform.listen({ continuous: true, onPartial: () => { H.lastAct = performance.now(); }, onFinal: (t, ts) => { H.finals.push({ t: ts, text: t, gi: hfCaptureGi(H, ts) }); H.lastAct = performance.now(); } });
  if (H.lis) { try { await H.lis.start(); H.lisOn = true; } catch { H.lis = null; } }
  H.rec = await platform.record();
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
          const v = await hfCountdown(H, Math.max(1.5, dur * (p.pauseFactor || 1.2)));
          (H.win[gi] || (H.win[gi] = [])).push([w0, performance.now()]);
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
  const rows = H.list.filter(gi => H.win[gi]).map(gi => {
    const ws = H.win[gi]; const r = H.lis !== null && platform.canListen() ? scoreSpeech(L.flat[gi].en, said[gi] || '') : null;
    if (r && said[gi]) saveSentence(L, gi, r);
    return { gi, pct: r ? r.pct : null, said: said[gi] || '', wrong: r ? r.wrong : [], mine: url ? [(ws[0][0] - t0) / 1000, (ws[ws.length - 1][1] - t0) / 1000] : null };
  });
  H.results = { L, rows, blob: url, kind: H.mode, label: H.label, hf: H };
  H.state = 'done';
  const covered = rows.length;
  if (H.mode === 'flow' && H.partId && covered) { const pp = prog(L.id); pp.parts = pp.parts || {}; const sc = Math.round(avg(rows.map(r => r.pct ?? 0))); const o = pp.parts[H.partId] || {}; pp.parts[H.partId] = { bestScore: Math.max(o.bestScore ?? 0, sc), attempts: (o.attempts || 0) + 1 }; save(); }
  if (!L.virtual && !H.abort && covered === L.flat.length) completeLesson(L);
  if (!L.virtual && H.mode === 'flow' && L.parts.every(pt => prog(L.id).parts?.[pt.id]?.bestScore != null)) completeLesson(L);
  if (H.onDone) H.onDone(H.results);
  drawHF(H);
}
/* which sentence a recognition result belongs to, decided when it arrives */
function hfCaptureGi(H, ts) {
  if (H.mode === 'flow') { const m = (H.marks || []).filter(x => x[1] <= ts - 700).pop() || (H.marks || [])[0]; return m ? m[0] : null; }
  if (H.phase === 'you' && H.youGi != null) return H.youGi;
  if (H.phase === 'model' && H.lastYouGi != null && ts - (H.modelStart || 0) < 1800) return H.lastYouGi; /* late result from the previous turn */
  return H.lastYouGi != null ? H.lastYouGi : H.list[Math.min(H.pos, H.list.length - 1)];
}
/* ---------- results (shared) ---------- */
function resultsHTML(R) {
  const L = R.L, rows = R.rows, scored = rows.filter(r => r.pct != null);
  const a = scored.length ? Math.round(avg(scored.map(r => r.pct))) : null;
  const low = scored.filter(r => r.pct < 70).length;
  const band = a == null ? 'na' : a >= 80 ? 'hi' : a >= 50 ? 'md' : 'lo';
  const C = 2 * Math.PI * 34;
  return `<div class="card results"><div class="avg"><span class="scorering ${band}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - (a || 0) / 100)}"/></svg><b>${a == null ? '–' : a}</b></span><span><b style="font-size:17px">Kết quả${R.label ? ' · ' + esc(R.label) : ''}</b><span class="muted small" style="display:block">${a == null ? 'Lần này không có điểm vì máy chưa nghe được giọng nói.' : low ? `${low} câu cần luyện thêm. Bấm một câu để nghe mẫu rồi giọng bạn.` : 'Tất cả các câu đều từ 70 điểm. Bấm một câu để nghe lại.'}</span></span></div>
    <div class="rlist">${rows.map((r, i) => `<button class="rrow" data-rr="${i}"><span class="i">${i + 1}</span><span><p>${sentText(L.flat[r.gi])}</p>${r.said ? `<small>Máy nghe: ${esc(r.said)}</small>` : ''}</span>${scoreChip(r.pct)}</button>`).join('')}</div>
    <div class="acts"><button class="btn sec sm" data-r="again">${I('redo')}Làm lại</button>${L.virtual ? '' : `<button class="btn ghost sm" data-r="listen">Về phần Nghe</button>`}</div>
    ${low ? `<div class="stickybar"><button class="btn" data-r="redo">${I('replay')}Luyện lại câu dưới 70</button><button class="btn sec" data-r="pin">${I('bookmark')}Lưu câu yếu</button></div>` : ''}</div>`;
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
    const low = R.rows.filter(r => r.pct != null && r.pct < 70).map(r => r.gi);
    if (b.dataset.r === 'pin') { R.rows.filter(r => r.pct != null && r.pct < 70).forEach(r => { const s = R.L.flat[r.gi]; const lid = s.srcLesson || R.L.id, g = s.srcGi ?? r.gi; const p = ST.progress[lid]; if (p?.sentences?.[g]) p.sentences[g].pinned = true; }); save(); toast(`Đã lưu ${low.length} câu vào Sổ tay › Câu cần luyện.`); b.disabled = true; return; }
    if (R.restart) { R.restart(b.dataset.r, low); return; }
    if (b.dataset.r === 'listen') { setMode('listen'); return; }
    if (b.dataset.r === 'redo') { if (R.kind === 'drill') { LV.auto = false; LV.drill = newDrill(R.L, low); drawDrill(); } else { LV.hf = newHF(R.L, low, 'step'); LV.auto = true; renderBody(); hfRun(LV.hf); } return; }
    if (b.dataset.r === 'again') { if (R.kind === 'drill') { LV.drill = null; } else LV.hf = null; if (R.kind === 'flow') renderBody(); else renderBody(); }
  };
}
/* ---------- whole lesson mode ---------- */
function renderWholeMode(b) {
  const L = LV.L, p = prog(L.id), multi = L.parts.length > 1;
  if (LV.hf) { b.innerHTML = '<div class="shw" id="shw"></div>'; drawHF(); return; }
  const allDone = L.parts.every(pt => p.parts?.[pt.id]?.bestScore != null);
  b.innerHTML = `<div class="shw"><div class="card hf-start"><h3>Nói theo cả bài</h3><p class="muted">Bài phát liền một mạch, bạn nói theo người đọc. Hết bài, máy chấm từng câu.${multi ? ' Làm xong từng phần thì mở được cả bài.' : ''}</p></div>
    <div class="card parts" style="margin-top:12px">${L.parts.map((pt, i) => { const best = p.parts?.[pt.id]?.bestScore; return `<button class="p" data-wp="${i}"><span class="n">${i + 1}</span><span><b>${multi ? esc(pt.title || 'Phần ' + (i + 1)) : 'Cả bài'}</b><small>${pt.sentences.length} câu${best != null ? '' : ' · chưa làm'}</small></span><span class="r">${best != null ? scoreChip(best) : ''}${I('play', 'ic-s')}</span></button>`; }).join('')}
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
    else if (SH && !SH.done) { e.preventDefault(); const i = clamp(SH.pos + d, 0, SH.list.length - 1); drillStop(SH, true).then(() => { SH.pos = i; SH.res = null; SH.said = ''; SH.blob = ''; drawDrill(); }); }
    else if (H && H.state === 'run' && d > 0) hfAct(H, 'skip');
    return;
  }
  if (k === 'r' || k === 'R') { if (SH && !SH.done && (platform.canListen() || platform.canRecord())) { e.preventDefault(); drillAct(SH, 'rec'); } return; }
  if (k === 'Enter') { if (SH && !SH.done) { e.preventDefault(); if (SH.phase === 'rec') drillStop(SH); else if (SH.res) drillNext(SH); } return; }
  if (k === 's' || k === 'S') { e.preventDefault(); setSubs(!(LV.showSubs && !LV.blindNow)); toast(LV.showSubs ? 'Đã bật phụ đề' : 'Đã tắt phụ đề', 1200); return; }
  if (k === 'v' || k === 'V') { e.preventDefault(); setVi(!LV.showVi); toast(LV.showVi ? 'Đã bật bản dịch' : 'Đã tắt bản dịch', 1200); return; }
  if (/^[1-5]$/.test(k)) { e.preventDefault(); setRate(SPEEDS[+k - 1]); toast(`Tốc độ ${SPEEDS[+k - 1]}x`, 1000); }
}

function applyPy() { document.documentElement.dataset.py = prefs().showPy === false ? 'off' : 'on'; }

/* ================= round 2: brand, themes, i18n, nav, onboarding, profile, Mentor AI, news ================= */
const MARK_T = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\">\n <defs><linearGradient id=\"mkg\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4B6BFF\"/><stop offset=\"1\" stop-color=\"#2440D8\"/></linearGradient></defs>\n <rect width=\"512\" height=\"512\" rx=\"120\" fill=\"url(#mkg)\"/>\n <path d=\"M118 150c0-22 18-40 40-40h196c22 0 40 18 40 40v136c0 22-18 40-40 40H246l-74 60v-60h-14c-22 0-40-18-40-40z\" fill=\"#fff\"/>\n <path d=\"M178 208l42 70 42-70\" fill=\"none\" stroke=\"#2F4FEA\" stroke-width=\"30\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n <path d=\"M296 186a62 62 0 0 1 0 84M330 160a100 100 0 0 1 0 136\" fill=\"none\" stroke=\"#2F4FEA\" stroke-width=\"22\" stroke-linecap=\"round\" opacity=\".9\"/>\n <circle cx=\"400\" cy=\"118\" r=\"38\" fill=\"#FF7A59\" stroke=\"#fff\" stroke-width=\"14\"/>\n</svg>"; let mkN = 0; const markSVG = () => MARK_T.replace(/mkg/g, 'mkg' + (++mkN));
const ART_WELCOME = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 420\" preserveAspectRatio=\"xMidYMax slice\">\n<defs>\n <filter id=\"wInk\" x=\"-5%\" y=\"-5%\" width=\"110%\" height=\"110%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"2\" seed=\"4\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"2.4\"/></filter>\n <filter id=\"wWash\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.018\" numOctaves=\"3\" seed=\"9\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"14\"/><feGaussianBlur stdDeviation=\"1.6\"/></filter>\n</defs>\n<rect width=\"640\" height=\"420\" fill=\"#FBF8F1\"/>\n<g filter=\"url(#wWash)\" opacity=\".55\">\n <circle cx=\"512\" cy=\"86\" r=\"46\" fill=\"#F2D48A\"/>\n <path d=\"M40 150 h70 v200 h-70z M118 110 h62 v240 h-62z\" fill=\"#8FB3C9\"/>\n <path d=\"M470 160 h56 v190 h-56z M534 128 h70 v222 h-70z\" fill=\"#D9CBB0\"/>\n <path d=\"M188 196 h48 v154 h-48z\" fill=\"#B7C99A\"/>\n <ellipse cx=\"330\" cy=\"372\" rx=\"290\" ry=\"24\" fill=\"#D9CBB0\"/>\n <path d=\"M296 176 q34-14 64 0 l10 92 q-42 12 -84 0z\" fill=\"#E9B872\"/>\n <path d=\"M300 266 L270 354 L292 357 L318 284 L344 356 L368 356 L350 266z\" fill=\"#8FB3C9\"/>\n <path d=\"M366 168 l40 -22 l12 44 l-40 18z\" fill=\"#F2D48A\"/>\n <path d=\"M262 214 q-18 10 -20 40 q20 10 34 -2 l6 -36z\" fill=\"#D98C7A\"/>\n <circle cx=\"415\" cy=\"292\" r=\"16\" fill=\"#D98C7A\"/>\n</g>\n<g filter=\"url(#wInk)\" fill=\"none\" stroke=\"#25221E\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n <path d=\"M24 352 Q330 340 616 354\" stroke-width=\"2.4\"/>\n <!-- city -->\n <path d=\"M40 350 V150 h70 v200 M118 350 V110 h62 v240 M188 350 V196 h48 v154\" stroke-width=\"2\"/>\n <path d=\"M54 172 h12 v14 h-12z M82 172 h12 v14 h-12z M54 206 h12 v14 h-12z M82 206 h12 v14 h-12z M54 240 h12 v14 h-12z M82 240 h12 v14 h-12z M132 130 h10 v12 h-10z M156 130 h10 v12 h-10z M132 162 h10 v12 h-10z M156 162 h10 v12 h-10z M132 194 h10 v12 h-10z M156 194 h10 v12 h-10z M200 214 h10 v12 h-10z M216 214 h10 v12 h-10z\" stroke-width=\"1.4\"/>\n <path d=\"M470 350 V160 h56 v190 M534 350 V128 h70 v222\" stroke-width=\"2\"/>\n <path d=\"M484 178 h10 v12 h-10z M504 178 h10 v12 h-10z M484 208 h10 v12 h-10z M504 208 h10 v12 h-10z M548 148 h12 v14 h-12z M576 148 h12 v14 h-12z M548 182 h12 v14 h-12z M576 182 h12 v14 h-12z M548 216 h12 v14 h-12z M576 216 h12 v14 h-12z\" stroke-width=\"1.4\"/>\n <path d=\"M512 30 v-10 M548 46 l8-8 M476 46 l-8-8 M566 86 h10 M448 86 h-10\" stroke-width=\"1.8\"/>\n <!-- lamp post -->\n <path d=\"M440 352 V214 q0-14 14-14 h10\" stroke-width=\"2.2\"/><path d=\"M462 196 h16 l-4 12 h-8z\" stroke-width=\"1.8\"/>\n <!-- woman walking: head -->\n <path d=\"M318 112 q2-30 30-30 q28 2 28 30 q0 26 -26 30 q-28 0 -32 -30z\" stroke-width=\"2.6\"/>\n <!-- hair -->\n <path d=\"M318 108 q4-34 36-32 q26 4 24 30 q-10-14 -30-16 q-14 8 -30 18z M374 104 q10 16 2 40 q-4 8 -12 10\" stroke-width=\"2.2\"/>\n <!-- face -->\n <path d=\"M334 116 q4 3 8 0 M352 116 q4 3 8 0 M342 130 q6 4 12 0 M348 118 q-2 6 1 8\" stroke-width=\"1.5\"/>\n <!-- headphones -->\n <path d=\"M314 116 q-4-46 36-48 q40 2 34 48\" stroke-width=\"3\"/>\n <rect x=\"306\" y=\"108\" width=\"14\" height=\"24\" rx=\"6\" stroke-width=\"2.6\"/><rect x=\"376\" y=\"108\" width=\"14\" height=\"24\" rx=\"6\" stroke-width=\"2.6\"/>\n <!-- music notes -->\n <path d=\"M412 96 v-22 l14 -4 v20 M412 96 q-6 -4 -10 2 q2 6 10 2 M426 90 q-6 -4 -10 2 q2 6 10 2\" stroke-width=\"1.8\"/>\n <path d=\"M282 88 v-16 l10 -3 v14 M282 88 q-5-3 -8 2 q2 5 8 1\" stroke-width=\"1.6\"/>\n <!-- neck, torso coat -->\n <path d=\"M340 142 v14 M356 142 v14\" stroke-width=\"2.2\"/>\n <path d=\"M300 170 q48-24 64 -2 l8 98 q-44 14 -86 0 z\" stroke-width=\"2.6\"/>\n <path d=\"M330 162 l12 22 l12 -22 M342 184 v80\" stroke-width=\"1.8\"/>\n <path d=\"M318 214 h10 M318 238 h10\" stroke-width=\"1.4\"/>\n <!-- arms: right arm holding phone up -->\n <path d=\"M362 176 q24 22 22 42 q-2 6 -10 4\" stroke-width=\"2.6\"/>\n <path d=\"M360 190 q16 14 14 30\" stroke-width=\"2\"/>\n <!-- phone/newspaper -->\n <path d=\"M366 168 l40 -22 l12 44 l-40 18z\" stroke-width=\"2.4\"/>\n <path d=\"M376 172 l24 -13 M379 182 l24 -13 M382 191 l18 -10\" stroke-width=\"1.4\"/>\n <!-- left arm swinging + bag strap -->\n <path d=\"M302 176 q-24 30 -18 66 q4 10 12 6\" stroke-width=\"2.6\"/>\n <path d=\"M312 168 q-30 30 -46 46\" stroke-width=\"1.8\"/>\n <path d=\"M262 214 q-18 10 -20 40 q20 10 34 -2 l6 -36z\" stroke-width=\"2.4\"/>\n <!-- legs, mid stride -->\n <path d=\"M300 266 L270 354 L292 357 L318 284 M328 284 L344 356 L368 356 L350 266\" stroke-width=\"2.6\"/><path d=\"M318 284 q5 -6 10 0\" stroke-width=\"2\"/>\n <path d=\"M266 362 q-4 -8 6 -8 h22 l-2 8z M342 362 q-2 -8 8 -8 h22 q8 4 0 8z\" stroke-width=\"2.2\"/>\n <!-- coffee cup on ground? speech bubble -->\n <path d=\"M222 70 h56 a12 12 0 0 1 12 12 v22 a12 12 0 0 1 -12 12 h-30 l-14 12 v-12 h-12 a12 12 0 0 1 -12 -12 v-22 a12 12 0 0 1 12 -12z\" stroke-width=\"2\"/>\n <path d=\"M226 90 h24 M226 100 h40\" stroke-width=\"1.6\"/>\n <!-- dog? small bird -->\n <path d=\"M430 60 q8 -6 14 0 q6 -6 14 0\" stroke-width=\"1.6\"/>\n <path d=\"M80 64 q8 -6 14 0 q6 -6 14 0\" stroke-width=\"1.6\"/>\n <!-- bench / plant -->\n <path d=\"M402 352 v-40 M415 276 v76 M415 292 q-14 -10 -10 -26 q12 4 10 26 M415 300 q14 -8 12 -24 q-12 4 -12 24\" stroke-width=\"2\"/>\n</g>\n<g stroke=\"#25221E\" stroke-width=\"1\" opacity=\".3\" filter=\"url(#wInk)\">\n <path d=\"M44 340 l16-16 M44 326 l16-16 M122 340 l14-14 M122 326 l14-14 M538 340 l16-16 M538 326 l16-16 M290 262 l10-10 M296 266 l12-12\"/>\n</g>\n</svg>";
const ART_READY = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 360\">\n<defs>\n <filter id=\"rInk\" x=\"-5%\" y=\"-5%\" width=\"110%\" height=\"110%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"2\" seed=\"5\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"2.4\"/></filter>\n <filter id=\"rWash\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.018\" numOctaves=\"3\" seed=\"11\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"14\"/><feGaussianBlur stdDeviation=\"1.6\"/></filter>\n</defs>\n<rect width=\"640\" height=\"360\" fill=\"#FBF8F1\"/>\n<g filter=\"url(#rWash)\" opacity=\".55\">\n <path d=\"M60 330 q120 -40 200 -40 q90 0 120 -60 q30 -60 120 -70 q60 -6 90 -60 l20 10 q-30 70 -104 76 q-80 6 -104 62 q-36 70 -140 74 q-80 2 -190 40z\" fill=\"#E9B872\"/>\n <circle cx=\"140\" cy=\"300\" r=\"16\" fill=\"#8FB3C9\"/><circle cx=\"292\" cy=\"262\" r=\"16\" fill=\"#B7C99A\"/><circle cx=\"410\" cy=\"158\" r=\"16\" fill=\"#D98C7A\"/><circle cx=\"560\" cy=\"88\" r=\"20\" fill=\"#F2D48A\"/>\n <path d=\"M566 40 l40 12 l-40 14z\" fill=\"#D98C7A\"/>\n <circle cx=\"96\" cy=\"80\" r=\"30\" fill=\"#F2D48A\"/>\n</g>\n<g filter=\"url(#rInk)\" fill=\"none\" stroke=\"#25221E\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n <path d=\"M60 330 q120 -40 200 -40 q90 0 120 -60 q30 -60 120 -70 q60 -6 90 -60\" stroke-width=\"2.6\"/>\n <path d=\"M80 344 q120 -36 196 -38 q100 -4 130 -66 q28 -56 112 -64 q60 -6 92 -54\" stroke-width=\"1.6\" stroke-dasharray=\"6 9\"/>\n <circle cx=\"140\" cy=\"300\" r=\"16\" stroke-width=\"2.4\"/><path d=\"M133 300 l5 5 l9 -10\" stroke-width=\"2\"/>\n <circle cx=\"292\" cy=\"262\" r=\"16\" stroke-width=\"2.4\"/><path d=\"M286 262 h12 M292 256 v12\" stroke-width=\"1.6\"/>\n <circle cx=\"410\" cy=\"158\" r=\"16\" stroke-width=\"2.4\"/>\n <circle cx=\"560\" cy=\"88\" r=\"20\" stroke-width=\"2.4\"/>\n <path d=\"M566 92 V24 M566 28 l40 12 l-40 14\" stroke-width=\"2.4\"/>\n <path d=\"M96 40 v-10 M126 50 l7 -7 M66 50 l-7 -7 M136 80 h10 M56 80 h-10\" stroke-width=\"1.8\"/>\n <path d=\"M210 120 l6 -14 l6 14 l14 6 l-14 6 l-6 14 l-6 -14 l-14 -6z M470 260 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4z M340 70 l4 -9 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4z\" stroke-width=\"1.8\"/>\n <path d=\"M250 60 l10 6 M380 300 l12 -4 M520 200 l8 8 M180 200 l-10 6 M460 40 l6 -10\" stroke-width=\"2\"/>\n</g>\n</svg>";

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
  { id: 'auto', name: 'Theo hệ thống', sw: ['#FBF8F3', '#2952E3', '#16181C', '#6F8BFF'] },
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
function i18nAdd(dict, rx) { Object.assign(EN, dict); (rx || []).forEach(x => EN_RX.push(x)); }
const SKIP_I18N = 'script,style,textarea,[data-c],.tr-body,.big,.phr-row .w,.phx-head h3,.ex-txt,.fc .ans,.fc .ex,.words,.heard,.res-i .words,.item .t,.trick b,.nrow .w,.rrow p,.vi,.vi-l,.msg';
function trStr(s) {
  if (LANG === 'vi' || !s) return s;
  const k = s.replace(/\s+/g, ' ').trim(); if (!k || !/[À-ỹà-ỹ]|[A-Za-z]/.test(k)) return s;
  if (EN[k] != null) return s.replace(s.trim(), EN[k]);
  for (const [re, out] of EN_RX) { const m = k.match(re); if (m) { const v = typeof out === 'function' ? out(...m) : k.replace(re, out); if (v !== k) return s.replace(s.trim(), v); } }
  if (k.includes(' · ')) { const parts = k.split(' · '); const tp = parts.map(x => trStr(x)); if (tp.some((x, i) => x !== parts[i])) return s.replace(s.trim(), tp.join(' · ')); }
  return s;
}

function i18nApply(root) {
  if (LANG === 'vi' || !root) return;
  const doNode = n => {
    if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest(SKIP_I18N)) return; const v = trStr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || n.closest(SKIP_I18N)) return;
    ['aria-label', 'placeholder', 'title'].forEach(a => { const v = n.getAttribute(a); if (v) { const w = trStr(v); if (w !== v) n.setAttribute(a, w); } });
    const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let x; while ((x = tw.nextNode())) {
      if (x.nodeType === 1) { if (x.matches(SKIP_I18N)) continue; ['aria-label', 'placeholder', 'title'].forEach(a => { const v = x.getAttribute(a); if (v) { const w = trStr(v); if (w !== v) x.setAttribute(a, w); } }); continue; }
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
  LANG = l === 'en' ? 'en' : 'vi'; prefs().lang = LANG; save();
  document.documentElement.lang = LANG;
  route();
}

/* ---------- header + nav ---------- */
const NAV = [
  { id: 'today', label: 'Hôm nay', icon: 'today' }, { id: 'roadmap', label: 'Lộ trình', icon: 'route' }, { id: 'news', label: 'Tin mới', icon: 'news' },
  { id: 'library', label: 'Thư viện', icon: 'library' }, { id: 'notebook', label: 'Sổ tay', icon: 'notebook' }
].filter(n => n.id !== 'news' || P.news);
function renderNav(cur) {
  const tb = $('#tabbar'); if (!tb) return;
  tb.innerHTML = NAV.map(n => `<a class="tab" href="#/${n.id}" ${cur === n.id ? 'aria-current="page"' : ''}>${I(n.icon)}<span>${n.label}</span></a>`).join('');
}
function renderHdr() {
  const el = $('#hdr-r'); if (!el) return;
  const nm = (ST.profile.name || '').trim();
  const sk = streak();
  el.innerHTML = `<button class="hlang" data-hlang aria-label="Đổi tiếng đang học" data-c>${P.glyph}</button><span class="hstreak ${sk ? '' : 'zero'}" title="Chuỗi ngày học" aria-label="Chuỗi ${sk} ngày">${I('flame', 'flame')}${sk ? `<b>${sk}</b>` : ''}</span>
    <a class="avatar" href="#/me" aria-label="Cá nhân">${nm ? esc(nm[0].toUpperCase()) : I('user')}</a>`;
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
  { id: 'travel', icon: 'travel', name: 'Du lịch & đời sống', desc: 'Khách sạn, nhà hàng, giao tiếp' },
  { id: 'news', icon: 'news', name: 'Tin tức & bài nói', desc: 'Nghe báo, nghe ý tưởng hay' },
  { id: 'pron', icon: 'pron', name: 'Phát âm chuẩn hơn', desc: 'Âm cuối, nối âm, trọng âm' }
];
const LEVEL_CARDS = [
  { level: 'L1', n: 1, name: 'Mới bắt đầu', cefr: 'A1–A2', desc: 'Hiểu câu ngắn, nói chậm' },
  { level: 'L3', n: 2, name: 'Giao tiếp cơ bản', cefr: 'B1', desc: 'Nói được việc hằng ngày' },
  { level: 'L4', n: 3, name: 'Khá', cefr: 'B2', desc: 'Theo được họp và bài nói' },
  { level: 'L5', n: 4, name: 'Tốt', cefr: 'C1', desc: 'Nghe tốc độ tự nhiên' }
];
const MINUTES = [[10, 'Nhẹ nhàng', 'Một bài ngắn'], [15, 'Vừa đủ', 'Một bài và ôn nhanh'], [20, 'Chăm chỉ', 'Thêm phát âm'], [30, 'Tăng tốc', 'Hai bài mỗi ngày']];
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
        <a class="pt-link" href="#/placement"><span class="pic sun">${I('mic')}</span><span><b>Kiểm tra nhanh · 3 phút</b><small>Đọc theo vài câu, app gợi ý trình độ</small></span>${I('right')}</a>
      </div>`;
    foot = `<button class="btn lg block" data-ob="next" ${OB.level ? '' : 'disabled'}>Tiếp tục</button>`;
  } else if (st === 4) {
    body = `<div class="onb-ill">${I('clock')}</div><h1>Mỗi ngày bạn dành bao nhiêu phút?</h1><p class="lead">Ít mà đều đặn hiệu quả hơn nhiều mà bỏ dở.</p>
      <div class="onb-body mins">${MINUTES.map(([m, n, d]) => `<button class="mcard" data-min="${m}" aria-pressed="${OB.sched.minutesPerDay === m}"><b>${m}</b><span>phút</span><em>${n}</em><small>${d}</small></button>`).join('')}</div>`;
    foot = `<button class="btn lg block" data-ob="next">Tiếp tục</button>`;
  } else if (st === 5) {
    const s = OB.sched;
    const slots = [['morning', 'Sáng sớm', '06:30'], ['noon', 'Trưa', '12:15'], ['evening', 'Tối', '21:00'], ['any', 'Tuỳ hôm', '']];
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
      <div class="rd-path" aria-label="Lộ trình từ A1 đến C1+">${LEVELS.map((lv, i) => { const ns = rm.stages.filter(s => s.level === lv).length; const here = lv === ST.profile.level; const past = lvlN(lv) < lvlN(ST.profile.level); return ns ? `<div class="rdl ${here ? 'here' : past ? 'past' : ''}">${lvBadge(lv, 'big')}<span><b>${esc(lvName(lv))}</b><small>${ns} chặng${here ? ' · Bạn bắt đầu ở đây' : past ? ' · có thể bỏ qua' : ''}</small></span></div>` : ''; }).join('')}</div>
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
function viewMe(V, seg) {
  if (seg && seg[0] === 'settings') return viewSettings(V);
  const p = ST.profile;
  const totalSec = Object.values(ST.dayLog).reduce((a, d) => a + (d.sec || 0), 0);
  const totalMin = totalSec ? Math.max(1, Math.round(totalSec / 60)) : 0;
  const wk = weekData(), mx = Math.max(10, ...wk.map(x => x.min)), any = wk.some(x => x.min);
  const lvNm = lvName(p.level);
  const cs = cardStats();
  V.innerHTML = `<div class="me">
    <section class="phead"><a class="ib gearbtn settings-btn" href="#/me/settings" aria-label="Cài đặt">${I('gear')}</a>
      <span class="av-big">${esc((p.name || 'B').trim()[0] || 'B').toUpperCase()}</span>
      <h1>${esc(p.name || 'Bạn')}</h1><span class="lvchip lv lv${lvlN(p.level) + 1}">${CEFR[p.level]}${lvNm ? ' · ' + esc(lvNm) : ''}</span></section>
    <div class="wrap">
    <section class="card statcard">
      <div class="pstats"><div><b>${streak()}</b><small>ngày liên tiếp</small></div><div><b>${totalMin}</b><small>phút</small></div><div><b>${ST.stats.sentences || 0}</b><small>câu đã nói</small></div></div>
      <div class="weekhead"><span>7 ngày qua</span><span class="muted">${wk.reduce((a, x) => a + x.min, 0)} phút</span></div>
      <div class="week ${any ? '' : 'empty'}" aria-label="Số phút học 7 ngày qua">${any ? '' : '<p class="wempty">Tuần này chưa học. Bắt đầu 5 phút nhé.</p>'}${wk.map(x => `<div class="wcol ${x.today ? 'today' : ''}"><span class="wv">${x.min || ''}</span><i style="height:${Math.max(6, x.min / mx * 64)}px" class="${x.min ? 'on' : ''}"></i><small>${x.label}</small></div>`).join('')}</div>
    </section>
    <section class="card statcard mini3"><a href="#/notebook/phrases"><b>${cs.active}</b><small>cụm đang học</small></a><a href="#/notebook/review"><b>${cs.due}</b><small>cần ôn hôm nay</small></a><a href="#/notebook/phrases"><b>${cs.retired}</b><small>đã thuộc</small></a></section>
    ${D.placement?.shadowing?.length ? `<a class="srow solo" href="#/placement"><span class="sic coral">${I('mic')}</span><span class="sl">Bài kiểm tra trình độ<small>${p.pronScore != null ? `Phát âm ${p.pronScore}/100` : 'Nghe thử giọng bạn · 3 phút'}</small></span><span class="sv"></span>${I('right', 'chev-r')}</a>` : ''}
    <p class="small faint" style="text-align:center;margin:24px 0 8px">VocabGo Shadowing 2.1</p>
  </div></div>`;
}
function viewSettings(V) {
  const p = ST.profile, s = ST.schedule, u = prefs();
  const theme = THEMES.find(x => x.id === (u.theme || 'light')) || THEMES[1];
  const row = (act, icon, label, value, tone) => `<button class="srow" data-me="${act}"><span class="sic ${tone || ''}">${I(icon)}</span><span class="sl">${label}</span><span class="sv">${value || ''}</span>${I('right', 'chev-r')}</button>`;
  const days = s.days.length === 7 ? 'Mỗi ngày' : `${s.days.length} ngày/tuần`;
  V.innerHTML = `<div class="ubar"><a class="ib" href="#/me" aria-label="Quay lại" data-back>${I('back')}</a><h2>Cài đặt</h2></div><div class="wrap me">
    <p class="sgroup">Học tập</p>
    <div class="slist">
      ${row('schedule', 'today', 'Lịch học', `${s.minutesPerDay} phút · ${days}`, 'blue')}
      ${row('level', 'level', 'Trình độ', CEFR[p.level], 'sun')}
      ${row('placement', 'mic', 'Bài kiểm tra trình độ', p.pronScore != null ? `${p.pronScore}/100` : 'Chưa làm', 'coral')}
      ${row('learnlang', 'flag', 'Đang học', P.name_vi, 'blue')}
    </div>
    <p class="sgroup">Nghe & hiển thị</p>
    <div class="slist">
      ${row('voice', 'voice', 'Giọng đọc & tốc độ', `${voiceName(u.voice)} · ${u.speed}x`, 'blue')}
      ${row('theme', 'palette', 'Giao diện', theme.name, 'coral')}
      ${row('lang', 'globe', 'Ngôn ngữ hiển thị', LANG === 'en' ? 'English' : 'Tiếng Việt', 'green')}
    </div>
    <div class="slist" style="margin-top:20px">
      <details class="adv" style="border-top:0"><summary class="srow"><span class="sic">${I('more')}</span><span class="sl">Nâng cao</span><span class="sv"></span>${I('chev', 'chev-r')}</summary>
        <div class="advbody">
          <label class="kv"><span>Lần đầu nghe chưa xem chữ</span><span class="switch"><input type="checkbox" id="me-blind" ${u.blindFirst ? 'checked' : ''}></span></label>
          <label class="kv"><span>Hiện bản dịch mặc định</span><span class="switch"><input type="checkbox" id="me-vi" ${u.showVi ? 'checked' : ''}></span></label>
          <label class="kv"><span>Tự chạy trên máy tính<small>Bật sẵn phần tự chạy khi nói theo</small></span><span class="switch"><input type="checkbox" id="me-auto" ${u.autoDesk ? 'checked' : ''}></span></label>
          <a class="kv" href="design-system.html" target="_blank" rel="noopener"><span>Design system<small>Dành cho người làm app</small></span>${I('right', 'chev-r')}</a>
          <p class="small muted" style="margin:12px 0 8px">${platform.inClaude ? (remoteDoc ? 'Dữ liệu lưu trên máy và đồng bộ với Claude.' : 'Dữ liệu lưu trên máy này.') : 'Kết quả học lưu trên máy này. Đổi máy thì bấm Xuất dữ liệu, rồi Nhập ở máy mới.'}</p>
          <div class="row wrapx" style="margin-bottom:10px"><button class="btn sec sm" data-x="export">${I('down')}Xuất dữ liệu</button><button class="btn sec sm" data-x="import">${I('up')}Nhập dữ liệu</button></div>
          <button class="btn ghost sm" data-x="reset" style="color:var(--bad);padding:0">Đặt lại toàn bộ</button><input type="file" id="me-file" accept="application/json,.json" hidden>
        </div></details>
    </div><div style="height:24px"></div></div>`;
  $('#me-blind').onchange = e => { u.blindFirst = e.target.checked; save(); };
  $('#me-vi').onchange = e => { u.showVi = e.target.checked; save(); };
  $('#me-auto').onchange = e => { u.autoDesk = e.target.checked; save(); };
  $('#me-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); const st = j.state || j; if (!st || typeof st !== 'object' || !st.profile) throw new Error('bad');
      if (!(await confirmBox('Nhập dữ liệu?', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng file vừa chọn.', 'Nhập'))) return;
      ST = deepMerge(defaults(), st); ST.onboarded = true; save({ now: true }); applyTheme(); toast('Đã nhập dữ liệu.'); route();
    } catch { toast('File không đúng định dạng của VocabGo.'); }
  };
  V.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.me === 'schedule') sheetSchedule();
    if (d.me === 'level') sheetLevel();
    if (d.me === 'placement') go('#/placement');
    if (d.me === 'voice') sheetVoice();
    if (d.me === 'theme') sheetTheme();
    if (d.me === 'lang') sheetLang();
    if (d.me === 'learnlang') { langSheet(); return; }
    if (d.x === 'export') exportData();
    if (d.x === 'import') $('#me-file').click();
    if (d.x === 'reset') { if (await confirmBox('Đặt lại toàn bộ?', 'Tiến độ, sổ tay và lịch học trên máy này sẽ bị xoá. Nên xuất dữ liệu trước.', 'Xoá và đặt lại', true)) { LS.del(KEY); ST = defaults(); save({ now: true }); applyTheme(); OB.step = 0; OB.sched = null; go('#/welcome'); } }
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
  const box = openPop(null, draw(), { sheet: true, label: 'Lịch học', onClose: () => { if (VIEW === 'me') route(); } });
  const bind = () => {
    ['#sc-h', '#sc-m'].forEach(sel => { const el = $(sel, box); if (el) el.onchange = () => { readTime('sc', s); ST.dayPlan = null; save(); }; });
    const rm = $('#sc-remind', box); if (rm) rm.onchange = e => { s.remind = e.target.checked; if (s.remind) askNotify(); save(); };
    i18nApply(box);
  };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sm) s.mode = d.sm; else if (d.mm) s.minutesPerDay = +d.mm; else if (d.dd) { const n = +d.dd; s.days = s.days.includes(n) ? s.days.filter(x => x !== n) : [...s.days, n].sort(); } else return;
    ST.dayPlan = null; save(); box.innerHTML = draw(); bind(); };
  bind();
}
function sheetLevel() {
  const p = ST.profile;
  const box = openPop(null, `${sheetHead('Trình độ')}<div class="opts-list">${LEVELS.map(l => `<button class="srow" data-l="${l}"><span class="sic sun">${lvlBars(Math.min(4, lvlN(l) + 1))}</span><span class="sl">${CEFR[l]} · ${esc(lvName(l) || l)}</span><span class="sv">${p.level === l ? I('check') : ''}</span></button>`).join('')}</div><p class="small muted" style="margin-top:10px">Bài học được xếp lại theo cấp mới. Kết quả cũ vẫn còn.</p>`, { sheet: true, label: 'Trình độ' });
  box.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const to = b.dataset.l; if (lvlN(to) > lvlN(p.level)) levelUp(to); else { p.level = to; ST.roadmap = null; ensureRoadmap(); save(); } closeLayer(); route(); };
}
function sheetVoice() {
  const u = prefs();
  const draw = () => `${sheetHead('Giọng đọc & tốc độ')}<div class="opts-list">${P.voices.map(v => `<button class="srow" data-v="${v}"><span class="sic blue">${I('voice')}</span><span class="sl">${VOICE_META[v].name}<small>${VOICE_META[v].desc}</small></span><span class="sv">${u.voice === v ? I('check') : ''}</span></button>`).join('')}</div>
    <p class="ob-label" style="margin-top:16px">Tốc độ mặc định</p><div class="seg" style="display:flex">${SPEEDS.map(r => `<button style="flex:1" data-sp="${r}" aria-pressed="${u.speed === r}">${r}x</button>`).join('')}</div>`;
  const box = openPop(null, draw(), { sheet: true, label: 'Giọng đọc', onClose: () => { if (VIEW === 'me') route(); } });
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) u.voice = b.dataset.v; else if (b.dataset.sp) u.speed = +b.dataset.sp; else return; save(); box.innerHTML = draw(); i18nApply(box); };
}
function sheetTheme() {
  const u = prefs();
  const draw = () => `${sheetHead('Giao diện')}<div class="themes">${THEMES.map(th => `<button class="thcard ${(u.theme || 'light') === th.id ? 'on' : ''}" data-th="${th.id}" aria-pressed="${(u.theme || 'light') === th.id}">${(u.theme || 'light') === th.id ? `<span class="thcheck">${I('check')}</span>` : ''}<span class="thprev ${th.id === 'auto' ? 'auto' : ''}" style="background:${th.sw[0]}"><i style="background:${th.sw[1]}"></i><i style="background:${th.sw[2]}"></i><i style="background:${th.sw[3]}"></i><em style="background:${th.sw[1]}"></em></span><b>${th.name}</b></button>`).join('')}</div>`;
  const box = openPop(null, draw(), { sheet: true, label: 'Giao diện', onClose: () => { if (VIEW === 'me') route(); } });
  box.onclick = e => { const b = e.target.closest('[data-th]'); if (!b) return; u.theme = b.dataset.th; save(); applyTheme(); box.innerHTML = draw(); i18nApply(box); };
}
function sheetLang() {
  const box = openPop(null, `${sheetHead('Ngôn ngữ hiển thị')}<div class="opts-list"><button class="srow" data-lg="vi"><span class="sic green">${I('globe')}</span><span class="sl">Tiếng Việt</span><span class="sv">${LANG === 'vi' ? I('check') : ''}</span></button><button class="srow" data-lg="en"><span class="sic green">${I('globe')}</span><span class="sl">English</span><span class="sv">${LANG === 'en' ? I('check') : ''}</span></button></div><p class="small muted" style="margin-top:10px">Chỉ đổi chữ trên các nút. Bài học giữ nguyên.</p>`, { sheet: true, label: 'Ngôn ngữ' });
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
    <form class="mform" id="mform"><input class="input" id="mq" placeholder="Hỏi Mentor về bài này…" autocomplete="off" aria-label="Câu hỏi"><button class="ib send" aria-label="Gửi">${I('send')}</button></form></div>`, { sheet: true, cls: 'tall', label: 'Mentor AI', noFocus: true });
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
      pend.pending = false; pend.text = (a && (a.answer_vi || a.answer || a.text)) || 'Mentor chưa trả lời được, thử hỏi lại nhé.';
    } catch (e) { pend.pending = false; pend.text = e?.code === 'not_granted' ? 'Trang chưa được phép dùng Mentor AI.' : 'Mentor đang bận, thử lại sau một lát.'; }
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

/* ================= round 4: level colours, full roadmap, Today redesign, swap, library filters, newspaper ================= */
const lvBadge = (lv, extra = '') => `<span class="lv lv${lvlN(LEVELS.includes(lv) ? lv : P.start) + 1} ${extra}">${esc(CEFR[lv] || lv)}</span>`;
const lvName = lv => P.level_names?.[lv] || (D.cur?.levels || []).find(x => x.id === lv)?.name_vi || '';

/* ---------- roadmap: every level, many small stages ---------- */
const TOPIC_VI = { travel: 'Du lịch', family: 'Gia đình', money: 'Tiền bạc', philosophy: 'Suy ngẫm', hr: 'Nhân sự', tech_ai: 'Công nghệ, AI', food: 'Ăn uống', meetings: 'Họp hành', vietnam: 'Việt Nam', health: 'Sức khoẻ', environment: 'Môi trường', email: 'Email', shopping: 'Mua sắm', friendship: 'Tình bạn', society: 'Xã hội', presenting: 'Thuyết trình', negotiation: 'Đàm phán', smalltalk: 'Bắt chuyện', chant: 'Nhịp điệu', doctor: 'Khám bệnh', banking: 'Ngân hàng', motivation: 'Động lực', culture: 'Văn hoá', product: 'Sản phẩm', feedback: 'Góp ý', interview: 'Phỏng vấn', office: 'Văn phòng', hello: 'Làm quen', music: 'Âm nhạc', daily: 'Hằng ngày', work: 'Công việc', friends: 'Bạn bè', weather: 'Thời tiết', city: 'Thành phố', learning: 'Học tập', standup: 'Họp nhanh', decision: 'Quyết định', housing: 'Nhà ở', neighbours: 'Hàng xóm', folk_song: 'Dân ca', career: 'Sự nghiệp', wellbeing: 'Sống khoẻ' };
const STAGE_TOPIC = { news: 'Tin tức', work: 'Công việc', life: 'Đời sống', talk: 'Bài nói', drama: 'Hội thoại', rhythm: 'Nhịp điệu' };
function buildRoadmap(level) {
  const avail = new Set(pronUnits().map(u => u.id));
  const stages = [];
  LEVELS.forEach(lv => {
    const ls = D.index.filter(e => e.level === lv).sort((a, b) => a._ord - b._ord);
    if (!ls.length) return;
    const rl = (D.cur?.roadmap?.levels || []).find(x => x.level === lv);
    let units = ((rl && rl.pron_units) || []).filter(u => avail.has(u));
    if (lv === level) units = uniq([...recommendedUnits().filter(u => avail.has(u)), ...units]);
    if (!units.length) units = pronUnits().filter(u => (u.level || u.suggested_from_level || 'L1') === lv).map(u => u.id);
    const size = clamp(Math.round(ls.length / 8) || 4, 4, 6);
    const chunks = []; for (let i = 0; i < ls.length; i += size) chunks.push(ls.slice(i, i + size));
    if (chunks.length > 1 && chunks[chunks.length - 1].length < 3) { const last = chunks.pop(); chunks[chunks.length - 1].push(...last); }
    const seen = {};
    chunks.forEach((ch, k) => {
      const tops = uniq(ch.map(e => TOPIC_VI[e.topic]).filter(Boolean));
      let title = tops.length ? tops.slice(0, 2).join(' & ') : uniq(ch.map(e => STAGE_TOPIC[e.strand])).slice(0, 2).join(' & ');
      if (seen[title]) { const alt = tops.slice(1, 3).join(' & '); if (alt && !seen[alt]) title = alt; }
      seen[title] = (seen[title] || 0) + 1; if (seen[title] > 1) title += ' ' + ['', '', 'II', 'III', 'IV', 'V'][Math.min(5, seen[title])];
      const items = ch.map(e => ({ t: 'lesson', id: e.id }));
      if (units.length) items.push({ t: 'pron', id: units[k % units.length] });
      items.push({ t: 'review', id: `r-${lv}-${k + 1}` });
      stages.push({ level: lv, n: k + 1, title, items });
    });
  });
  return { id: 'path-v4', level, sig: roadmapSig(), stages };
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
const PATH_X = [50, 70, 78, 70, 50, 30, 22, 30];
function viewRoadmap(V, seg) {
  ensureRoadmap();
  const sub = seg[0] === 'pron' ? 'pron' : 'path';
  const ul = ST.profile.level, next = LEVELS[Math.min(LEVELS.length - 1, lvlN(ul) + 1)];
  const st = ST.roadmap?.stages || [];
  const ci = currentStageIndex(); const cs = st[ci];
  const lvStages = st.filter(s => s.level === ul);
  const lvDone = lvStages.filter(s => s.items.every(itemDone)).length;
  V.innerHTML = `<div class="wrap rmwrap">
    <div class="page-h"><h1>Lộ trình</h1></div>
    <div class="seg segfull" role="tablist"><a role="tab" class="segbtn" href="#/roadmap" aria-selected="${sub === 'path'}">${I('route', 'ic-s')}Lộ trình chính</a><a role="tab" class="segbtn" href="#/roadmap/pron" aria-selected="${sub === 'pron'}">${I('pron', 'ic-s')}Phát âm</a></div>
    <div id="rm-body"></div></div>`;
  const body = $('#rm-body');
  if (sub === 'pron') { const box = document.createElement('div'); body.appendChild(box); viewPron(box, []); const h = $('.page-h', box); if (h) h.remove(); return; }
  body.innerHTML = `
    <section class="card rmhead">
      <div class="row">${lvBadge(ul, 'big')}<span style="flex:1"><b>${esc(lvName(ul))}</b><small class="muted">${lvDone}/${lvStages.length} chặng cấp ${CEFR[ul]}</small></span></div>
      <div class="bar" style="margin-top:12px"><i style="width:${lvStages.length ? lvDone / lvStages.length * 100 : 0}%;background:var(--lvc-${lvlN(ul) + 1})"></i></div>
      ${cs ? `<p class="rmnow">Bạn ở đây: <b>Chặng ${cs.n} · ${esc(cs.title)}</b></p>` : ''}
      <div class="row" style="margin-top:12px;gap:8px">${cs ? `<button class="btn sm" data-stage="${ci}">${I('play')}Học tiếp</button>` : ''}${next !== ul ? `<button class="btn sec sm" data-peek="${next}">${I('sparkle')}Thử cấp ${CEFR[next]}</button>` : ''}</div>
    </section>
    <div class="path">${LEVELS.map(lv => {
      const ss = st.map((s, i) => ({ s, i })).filter(x => x.s.level === lv); if (!ss.length) return '';
      const n = lvlN(lv) + 1, rowH = 128, H = ss.length * rowH + 30;
      const pts = ss.map((x, k) => [PATH_X[k % PATH_X.length], 70 + k * rowH]);
      let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; d += ` C ${x0} ${y0 + rowH / 2}, ${x1} ${y1 - rowH / 2}, ${x1} ${y1}`; }
      const lessons = ss.reduce((a, x) => a + x.s.items.filter(it => it.t === 'lesson').length, 0);
      const higher = lvlN(lv) > lvlN(ul), lower = lvlN(lv) < lvlN(ul);
      return `<section class="plevel lvsec${n} ${higher ? 'is-locked' : ''}" id="lv-${lv}">
        <div class="lvbanner">${lvBadge(lv, 'big')}<span><b>${esc(lvName(lv))}</b><small>${ss.length} chặng · ${lessons} bài${lv === ul ? ' · trình độ của bạn' : lower ? ' · đã qua' : ''}</small></span>${higher ? `<button class="btn ghost sm" data-peek="${lv}">Thử</button>` : ''}</div>
        <div class="pnodes" style="height:${H}px"><svg class="pline" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke"/></svg>
        ${ss.map((x, k) => { const sst = stageState(x.s, x.i); const [px, py] = pts[k];
          return `<button class="pnode ${sst.st}" style="left:${px}%;top:${py}px" data-stage="${x.i}" aria-label="Chặng ${x.s.n}: ${esc(x.s.title)}">
            ${sst.st === 'current' ? '<span class="here">Bạn ở đây</span>' : ''}
            <span class="dot">${sst.st === 'done' ? I('check') : sst.st === 'locked' ? I('lock') : `<b>${x.s.n}</b>`}</span>
            <span class="plabel"><b>${esc(x.s.title)}</b><small>${sst.done}/${sst.total}</small></span></button>`; }).join('')}
        </div></section>`;
    }).join('')}</div>`;
  body.onclick = e => {
    const sb = e.target.closest('[data-stage]'); if (sb) { stageSheet(+sb.dataset.stage); return; }
    const pk = e.target.closest('[data-peek]'); if (pk) { peekSheet(pk.dataset.peek); }
  };
  setTimeout(() => { const cur = $('.pnode.current'); if (cur) cur.scrollIntoView({ block: 'center' }); }, 60);
}
function stageSheet(si) {
  const s = ST.roadmap?.stages?.[si]; if (!s) return;
  const sst = stageState(s, si);
  const first = s.items.find(it => !itemDone(it)) || s.items[0];
  const box = openPop(null, `${sheetHead(`Chặng ${s.n} · ${esc(s.title)}`)}
    <div class="row" style="gap:8px;margin:-6px 0 12px">${lvBadge(s.level)}<span class="small muted">${sst.done}/${sst.total} mục · ${s.items.filter(x => x.t === 'lesson').length} bài, 1 bài phát âm, 1 ôn tập</span></div>
    ${sst.st === 'locked' ? `<p class="peeknote">${I('bulb', 'ic-s')}<span>Chặng này thuộc cấp ${CEFR[s.level]}, cao hơn trình độ hiện tại. Bạn vẫn học thử được; nếu thấy khó, bật bản dịch và nghe 0.75x. Trình độ của bạn không đổi.</span></p>` : ''}
    <div class="tlist">${s.items.map(it => itemRow(it)).join('')}</div>
    ${first && itemInfo(first) ? `<a class="btn lg block" style="margin-top:14px" href="${itemInfo(first).href}">${I('play')}${sst.done ? 'Học tiếp chặng này' : sst.st === 'locked' ? 'Học thử' : 'Bắt đầu chặng'}</a>` : ''}`, { sheet: true, label: 'Chặng ' + s.n });
  i18nApply(box);
}
function peekSheet(lv) {
  const st = ST.roadmap?.stages || [];
  const first = st.find(s => s.level === lv);
  const ls = first ? first.items.filter(x => x.t === 'lesson').slice(0, 3) : [];
  const box = openPop(null, `${sheetHead(`Thử cấp ${CEFR[lv]}`)}
    <p class="peeknote">${I('bulb', 'ic-s')}<span>Bạn có thể xem và học thử các bài cấp ${CEFR[lv]} mà không đổi trình độ. Bài sẽ nhanh và dài hơn; cứ thử, nghe 0.75x và bật bản dịch nếu cần.</span></p>
    <p class="ob-label" style="margin-top:14px">Vài bài đầu của ${esc(lvName(lv))}</p>
    <div class="tlist">${ls.map(it => itemRow(it)).join('') || '<p class="muted small">Chưa có bài ở cấp này.</p>'}</div>
    <button class="btn sec block" style="margin-top:12px" data-goto="${lv}">${I('route')}Xem trên lộ trình</button>`, { sheet: true, label: 'Thử cấp ' + CEFR[lv] });
  box.onclick = e => { const g = e.target.closest('[data-goto]'); if (!g) return; closeLayer(); if (VIEW !== 'roadmap') { location.hash = '#/roadmap'; setTimeout(() => $('#lv-' + g.dataset.goto)?.scrollIntoView({ block: 'start' }), 300); } else $('#lv-' + g.dataset.goto)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  i18nApply(box);
}

/* ---------- Hôm nay ---------- */
function reviewStreak() { const r = ST.reviewDays || {}; let k = dayKey(), n = 0; if (!r[k]) k = addDays(k, -1); while (r[k]) { n++; k = addDays(k, -1); } return n; }
const DECK_SVG = `<svg viewBox="0 0 120 96" aria-hidden="true"><g stroke="#25221E" stroke-width="1.8" stroke-linejoin="round"><rect x="26" y="18" width="62" height="70" rx="10" transform="rotate(-12 57 53)" fill="#8FB3C9"/><rect x="30" y="14" width="62" height="70" rx="10" transform="rotate(6 61 49)" fill="#F2D48A"/><rect x="28" y="10" width="62" height="70" rx="10" fill="#FBF8F1"/></g><text x="59" y="52" text-anchor="middle" font-family="Source Serif 4,Georgia,serif" font-size="22" font-weight="600" fill="#25221E">Aa</text><path d="M46 62h26" stroke="#E0B23A" stroke-width="2.4" stroke-linecap="round"/><circle cx="92" cy="14" r="6" fill="#FF7A59"/></svg>`;
function todayLessonRow(it, idx) {
  const info = itemInfo(it); if (!info) return '';
  const st = it.t === 'lesson' ? lessonStatus(it.id) : itemDone(it) ? 'done' : 'new';
  const stLabel = { new: 'Chưa học', started: 'Đang học', done: 'Xong' }[st];
  const m = info.meta;
  const media = m ? thumbHTML(m, { done: false }) : `<div class="icon-tile ${info.cls}">${I(info.icon)}</div>`;
  const sub = m ? `${lvBadge(m.level)}<span>${esc(strandName(m.strand, true))} · ${fmtMin(m.duration_sec)}</span>` : `<span>${esc(info.sub)}</span>`;
  return `<div class="trow"><a class="titem" href="${info.href}">${media}<span><b>${esc(info.title)}${it.again ? ' <span class="tag gold">Học lại</span>' : ''}</b><small class="meta1 lvmeta">${sub}</small></span><span class="sglyph ${st}" role="img" aria-label="${stLabel}" title="${stLabel}">${st === 'done' ? I('check') : ''}</span></a>
    ${it.t === 'lesson' && st !== 'done' ? `<button class="swapbtn ic-only" data-swap="${idx}" aria-label="Đổi bài" title="Đổi bài">${I('redo', 'ic-s')}</button>` : ''}</div>`;
}
function viewToday(V) {
  const nm = ST.profile.name || 'bạn', d = new Date();
  const plan = todayPlan();
  const mins = Math.floor((ST.dayLog[dayKey()]?.sec || 0) / 60), target = ST.schedule.minutesPerDay;
  const first = plan.find(it => !(it.t === 'lesson' ? lessonStatus(it.id) === 'done' : itemDone(it)));
  const cs = cardStats(), rsk = reviewStreak();
  const sess = (D.cur?.roadmap?.daily_sessions || {})[target >= 45 ? 45 : target >= 30 ? 30 : 15];
  const lu = ST.pendingLevelUp, rs = resurfaceDue(), prevMaterial = lessonsDone().length > 0;
  const stg = ST.roadmap?.stages || [], ci = currentStageIndex(), cur = stg[ci];
  const stops = stg.slice(Math.max(0, ci - 1), Math.max(0, ci - 1) + 5);
  const curSt = cur ? stageState(cur, ci) : null;
  V.innerHTML = `<div class="wrap narrow today">
    <div class="greet"><div><h1>Chào ${esc(nm)}</h1><p class="date">${WD[d.getDay()]}, ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}</p></div></div>
    ${!D.index.length ? `<div class="empty" style="margin-top:16px"><b>Chưa tải được thư viện bài</b>Kiểm tra mạng rồi mở lại app.</div>` : ''}
    ${lu ? `<a class="card pad review-card" href="#/review/levelup" style="margin-top:14px;border-color:var(--gold)"><span class="icon-tile review" style="width:48px;aspect-ratio:1">${I('route')}</span><span style="flex:1"><b>Ôn cuối cấp ${CEFR[lu.from]} → ${CEFR[lu.to]}</b><small class="muted" style="display:block">Câu còn yếu và cụm từ của cấp trước.</small></span>${I('right', 'faint')}</a>` : ''}
    <section class="card pad tcard" aria-labelledby="t-today" style="margin-top:14px">
      <div class="row"><h2 id="t-today">Hôm nay</h2><span class="spacer"></span><span class="small muted">${ST.schedule.mode === 'free' ? 'Tự chọn' : 'Theo lộ trình'}</span></div>
      <div class="tprog"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(mins, target)}"><i style="width:${clamp(mins / target * 100, 0, 100)}%"></i></div><b>${Math.min(mins, 999)}/${target} phút</b></div>
      <div class="tlist">${plan.map((it, i) => todayLessonRow(it, i)).join('') || '<p class="muted" style="padding:8px 6px">Bạn đã học hết bài trong lộ trình. Vào Thư viện chọn thêm nhé.</p>'}</div>
      ${first ? `<a class="btn block lg" href="${itemInfo(first).href}">${I('play')}${plan.some(it => it.t === 'lesson' && lessonStatus(it.id) !== 'new') ? 'Học tiếp' : 'Bắt đầu'}</a>` : plan.length ? `<p class="small" style="color:var(--ok);font-weight:600">${I('check', 'ic-xs')} Xong kế hoạch hôm nay.</p>` : ''}
      ${sess ? `<details style="margin-top:12px"><summary class="disc small muted">${I('chev', 'ic-s')}Gợi ý chia ${target} phút</summary><ul class="session">${sess.map(([a, x]) => `<li><span>${esc(a)}</span>${esc(x)}</li>`).join('')}</ul></details>` : ''}
    </section>
    ${P.news ? '<div id="today-news" style="margin-top:18px"></div>' : ''}
    ${filmShelfHTML()}
    ${cur && ST.schedule.mode !== 'free' ? `<a class="card tpath" href="#/roadmap" aria-label="Mở lộ trình">
      <div class="row"><h2>Lộ trình</h2><span class="spacer"></span>${lvBadge(cur.level)}</div>
      <p class="tp-now"><b>Chặng ${cur.n} · ${esc(cur.title)}</b><span class="muted small">${curSt.done}/${curSt.total} mục</span></p>
      <div class="bar"><i style="width:${curSt.done / curSt.total * 100}%;background:var(--lvc-${lvlN(cur.level) + 1})"></i></div>
      <div class="mpath">${stops.map(s => { const i = stg.indexOf(s); const x = stageState(s, i); return `<span class="mstop ${x.st}"><i>${x.st === 'done' ? I('check') : x.st === 'locked' ? I('lock') : s.n}</i><small>${esc(s.title)}</small></span>`; }).join('')}</div>
      <span class="tp-cta">Mở lộ trình${I('right', 'ic-s')}</span></a>` : ST.schedule.mode === 'free' ? `<section class="card pad tcard"><h2>Gợi ý cho bạn</h2><div class="tlist">${suggestions(3).map(e => itemRow({ t: 'lesson', id: e.id })).join('')}</div></section>` : ''}
    ${cs.total ? `<section class="card rvcard">
      <div class="rv-art">${DECK_SVG}</div>
      <div class="rv-body">
        <h2>Ôn nhanh</h2>
        ${cs.total ? `<p class="rv-big"><b>${cs.due}</b><span>${cs.due ? 'cụm cần ôn hôm nay' : 'Hôm nay đã ôn xong'}</span></p>
          <p class="rv-meta">${rsk ? `<span class="rv-streak">${I('flame', 'flame')}Ôn ${rsk} ngày liên tiếp</span>` : ''}<span>${cs.active} đang học · ${cs.retired} đã thuộc</span></p>` :
          `<p class="muted small" style="margin-top:6px">Chưa có gì cần ôn. Bấm vào chữ gạch chân trong bài để lưu.</p>`}
      </div>
      ${cs.due ? `<a class="btn block lg rv-cta" href="${prevMaterial ? '#/review/mix' : '#/notebook/review'}">${I('cards')}Ôn ${cs.due} cụm ngay</a>` : rs ? `<a class="btn sec block rv-cta" href="#/review/resurface">${I('sparkle')}Ôn tổng hợp sau ${rs} bài</a>` : ''}
    </section>` : ''}
  </div>`;
  V.onclick = e => { const sw = e.target.closest('[data-swap]'); if (sw) { e.preventDefault(); swapSheet(+sw.dataset.swap); } };
  fillTodayNews();
}
function swapAlternatives(idx) {
  const plan = ST.dayPlan?.items || []; const cur = plan[idx]; if (!cur) return [];
  const m = D.byId[cur.id]; const inPlan = new Set(plan.map(x => x.id));
  const ok = e => e.id !== cur.id && !inPlan.has(e.id) && lessonStatus(e.id) !== 'done';
  const stage = (ST.roadmap?.stages || []).find(s => s.items.some(it => it.t === 'lesson' && it.id === cur.id));
  const a = stage ? stage.items.filter(it => it.t === 'lesson').map(it => D.byId[it.id]).filter(e => e && ok(e)) : [];
  const b = D.index.filter(e => m && e.level === m.level && ok(e));
  const out = uniq([...a, ...b.filter(e => e.strand !== m?.strand), ...b]);
  return out.slice(0, 4);
}
function replacePlanItem(idx, id) { if (!ST.dayPlan?.items?.[idx]) return; ST.dayPlan.items[idx] = { t: 'lesson', id }; save(); }
function swapSheet(idx) {
  const alts = swapAlternatives(idx); const cur = D.byId[ST.dayPlan?.items?.[idx]?.id];
  const box = openPop(null, `${sheetHead('Đổi bài hôm nay')}
    ${cur ? `<p class="small muted" style="margin:-6px 0 10px">Thay cho “${esc(cur.title)}”. Bài gợi ý cùng chặng hoặc cùng trình độ.</p>` : ''}
    <div class="tlist swaplist">${alts.map(e => `<button class="titem" data-pick="${esc(e.id)}">${thumbHTML(e, { done: false })}<span><b>${esc(e.title)}</b><small class="meta1 lvmeta">${lvBadge(e.level)}<span>${esc(strandName(e.strand, true))} · ${fmtMin(e.duration_sec)}</span></small></span><span class="pickic">${I('check')}</span></button>`).join('') || '<p class="muted small">Không còn bài khác cùng trình độ.</p>'}</div>
    <a class="btn sec block" style="margin-top:12px" href="#/library?swap=${idx}">${I('library')}Chọn từ thư viện</a>`, { sheet: true, label: 'Đổi bài' });
  box.onclick = e => { const p = e.target.closest('[data-pick]'); if (!p) return; replacePlanItem(idx, p.dataset.pick); closeLayer(); toast('Đã đổi bài trong kế hoạch hôm nay.'); if (VIEW === 'today') viewToday($('#view')); };
  i18nApply(box);
}

/* ---------- Thư viện: compact dropdown filters ---------- */
function libMatches() {
  const q = LIB.q.trim().toLowerCase(); const ul = lvlN(ST.profile.level);
  const src = LIB.strand === 'film' ? D.films : q && !LIB.strand ? D.index.concat(D.films) : D.index;
  return src.slice().sort((a, b) => { const da = Math.abs(lvlN(a.level) - ul), db = Math.abs(lvlN(b.level) - ul); return da - db || (lvlN(b.level) <= ul) - (lvlN(a.level) <= ul) || a._ord - b._ord; }).filter(e => {
    if (LIB.strand && e.strand !== LIB.strand) return false;
    if (LIB.strand === 'film') e._hit = null;
    if (LIB.level && e.level !== LIB.level) return false;
    if (LIB.len) { const s = e.duration_sec || 0; if (LIB.len === 's' && s >= 60) return false; if (LIB.len === 'm' && (s < 60 || s > 180)) return false; if (LIB.len === 'l' && s <= 180) return false; }
    if (q) { const hay = [e.title, e.title_vi, e.topic, e.summary_vi].join(' ').toLowerCase(); const ph = (phraseIndex?.[e.id] || []).find(w => w.toLowerCase().includes(q)); e._hit = !hay.includes(q) && ph ? ph : null; if (!hay.includes(q) && !ph) return false; } else e._hit = null;
    return true;
  });
}
function lcardHTML(e) {
  if (e.kind === 'film') return filmLcardHTML(e);
  const parts = e.parts?.length > 1 ? ` · ${e.parts.length} phần` : '';
  const tagAttr = LIB.swap != null ? `data-pick="${esc(e.id)}"` : '';
  return `<a class="lcard" href="#/lesson/${encodeURIComponent(e.id)}" ${tagAttr}>${thumbHTML(e)}<span><h3>${esc(e.title)}</h3><p class="vi">${esc(e.title_vi)}</p>
    <p class="meta">${lvBadge(e.level)}${fmtMin(e.duration_sec)}${parts}${lessonStatus(e.id) === 'started' ? ' · <span style="color:var(--blue-ink)">Đang học</span>' : ''}</p>${e._hit ? `<span class="hit">Cụm: ${esc(e._hit)}</span>` : ''}</span></a>`;
}
const LIB_LABELS = {
  strand: { '': 'Chủ đề', ...Object.fromEntries(STRANDS.map(s => [s.id, s.name])), pron: 'Phát âm' },
  level: { '': 'Trình độ', ...Object.fromEntries(LEVELS.map(l => [l, CEFR[l]])) },
  len: { '': 'Độ dài', s: 'Dưới 1 phút', m: '1–3 phút', l: 'Bài dài' }
};
function viewLibrary(V, seg, q = {}) {
  LIB.swap = q.swap != null && q.swap !== '' ? +q.swap : null;
  if (q.s && (LIB_LABELS.strand[q.s] || q.s === 'film')) { LIB.strand = q.s; try { history.replaceState(history.state, '', '#/library' + (LIB.swap != null ? '?swap=' + LIB.swap : '')); } catch { } q = { ...q, s: '' }; }
  const showShelf = !LIB.strand && !LIB.q.trim() && LIB.swap == null && D.films.length;
  const tags = ['strand', 'level', 'len'].filter(k => LIB[k]);
  V.innerHTML = `<div class="wrap">
    ${LIB.swap != null ? `<div class="swapbanner">${I('redo', 'ic-s')}<span>Chọn một bài để thay vào kế hoạch hôm nay</span><a class="link" href="#/today">Huỷ</a></div>` : ''}
    <div class="page-h"><h1>Thư viện</h1></div>
    <label class="search full">${I('search')}<input class="input" id="lib-q" type="search" placeholder="Tìm bài, cụm từ…" value="${esc(LIB.q)}" aria-label="Tìm bài, cụm từ"></label>
    <div class="fbar">${['strand', 'level', 'len'].map(k => `<button class="fdd ${LIB[k] ? 'on' : ''}" data-drop="${k}" aria-haspopup="true"><span>${esc(LIB_LABELS[k][''])}</span>${I('chev', 'ic-s')}</button>`).join('')}</div>
    ${tags.length ? `<div class="ftags">${tags.map(k => `<button class="ftag" data-clr="${k}" aria-label="Bỏ lọc ${esc(LIB_LABELS[k][LIB[k]])}">${k === 'level' ? lvBadge(LIB[k]) : esc(LIB_LABELS[k][LIB[k]])}${I('close', 'ic-xs')}</button>`).join('')}<span class="count" id="lib-count"></span></div>` : `<div class="ftags"><span class="count" id="lib-count"></span></div>`}
    ${showShelf ? filmShelfHTML('Phim hoạt hình', `${D.films.length} phim, mỗi phim 4 đến 5 phút`) : ''}
    ${showShelf ? `<h2 class="lib-sub">Bài học</h2>` : ''}
    <div class="grid" id="lib-grid"></div></div>`;
  drawLibGrid();
  const qi = $('#lib-q');
  qi.addEventListener('input', () => { LIB.q = qi.value; if (LIB.q.trim().length >= 2) buildPhraseIndex(); drawLibGrid(); });
  V.onclick = e => {
    const pk = e.target.closest('[data-pick]');
    if (pk && LIB.swap != null) { e.preventDefault(); replacePlanItem(LIB.swap, pk.dataset.pick); LIB.swap = null; toast('Đã đổi bài trong kế hoạch hôm nay.'); location.hash = '#/today'; return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.clr) { LIB[d.clr] = ''; viewLibrary(V, seg, q); return; }
    if (d.drop) {
      const key = d.drop, opts = LIB_LABELS[key];
      const box = openPop(b, Object.entries(opts).map(([k, n]) => `<button class="opt" role="menuitemradio" aria-checked="${LIB[key] === k}" data-v="${k}">${k ? (key === 'level' ? `${lvBadge(k)} <span style="margin-left:6px">${esc(lvName(k))}</span>` : esc(n)) : 'Tất cả'}</button>`).join(''), { below: true });
      box.onclick = ev => { const o = ev.target.closest('[data-v]'); if (!o) return; LIB[key] = o.dataset.v; closeLayer(); viewLibrary(V, seg, q); };
      i18nApply(box);
    }
  };
}

/* ---------- Tin mới: online newspaper ---------- */
const SECTIONS = { money: 'Kinh tế', economy: 'Kinh tế', business: 'Kinh tế', finance: 'Kinh tế', tech: 'Công nghệ', tech_ai: 'Công nghệ', ai: 'Công nghệ', technology: 'Công nghệ', work: 'Việc làm', jobs: 'Việc làm', career: 'Việc làm', hr: 'Việc làm', health: 'Sức khoẻ', environment: 'Môi trường', climate: 'Môi trường', society: 'Xã hội', culture: 'Văn hoá', family: 'Đời sống', life: 'Đời sống', lifestyle: 'Đời sống', education: 'Giáo dục', vietnam: 'Việt Nam', world: 'Thế giới', science: 'Khoa học', travel: 'Du lịch', city: 'Đô thị' };
const sectionOf = m => SECTIONS[String(m.topic || '').toLowerCase()] || 'Thời sự';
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
function storyMeta(m) { return `<span class="smeta">${lvBadge(m.level)}<span>${fmtMin(m.duration_sec)} nghe</span>${lessonStatus(m.id) === 'done' ? '<span class="okt">Đã học</span>' : ''}</span>`; }
async function viewNews(V) {
  const today = dayKey();
  V.innerHTML = `<div class="wrap paper"><header class="masthead"><div class="mh-top"><span>${fullDate(today)}</span><span>Tin tiếng Anh</span></div><h1 class="mh-title">Tin mới</h1><p class="mh-sub">Nghe, đọc và nói theo</p></header><div id="news-body"><div class="nskel"></div><div class="nskel"></div></div></div>`;
  await loadNews();
  if (VIEW !== 'news') return;
  const body = $('#news-body'); if (!body) return;
  const all = D.news;
  if (!all.length) {
    body.innerHTML = `<div class="nempty"><div class="nempty-art">${ART_WELCOME}</div><b>Chưa có bản tin nào</b><p class="muted">Mỗi sáng có tin mới. Trong lúc chờ, bạn học một bài trong Thư viện nhé.</p><a class="btn sec" href="#/library">${I('library')}Mở Thư viện</a></div>`;
    i18nApply(body); return;
  }
  const lvls = [['', 'Tất cả'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1+']];
  const list = all.filter(m => !NEWSF.lv || (NEWSF.lv === 'C1' ? /^C/.test(m.cefr) : m.cefr === NEWSF.lv));
  const lead = list[0]; const rest = list.slice(1);
  const groups = {}; rest.forEach(m => (groups[m.date] = groups[m.date] || []).push(m));
  const ready = lvlN(ST.profile.level) >= 2;
  const vi = newsVi();
  body.innerHTML = `<div class="nfilters" role="group" aria-label="Trình độ">${lvls.map(([k, n]) => `<button class="nchip ${NEWSF.lv === k ? 'on' : ''}" data-nl="${k}" aria-pressed="${NEWSF.lv === k}">${n}</button>`).join('')}<span class="spacer"></span><button class="nchip ntx ${vi ? 'on' : ''}" data-nvi aria-pressed="${vi}" aria-label="Hiện bản dịch tiếng Việt">${I('translate', 'ic-s')}<span>Bản dịch</span></button></div>
    ${ready ? '' : `<div class="ninfo">${I('bulb')}<span>Tin viết cho cấp B1 trở lên. Thấy khó thì bật bản dịch và nghe chậm 0.75x.</span></div>`}
    ${lead ? `<a class="lead" href="#/news/${encodeURIComponent(lead.id)}"><div class="thumb" data-s="news"><img src="${esc(imgFor(lead))}" alt=""><span class="ph">${esc(lead.title)}</span></div>
      <span class="nsec">${esc(sectionOf(lead))} · ${esc(dateLabel(lead.date))}</span><h2 class="hl" lang="en" data-c>${esc(lead.title)}</h2>${vi && headVi(lead) ? `<p class="vi nvi">${esc(headVi(lead))}</p>` : ''}${ledeEn(lead) ? `<p class="sapo" lang="en" data-c>${esc(ledeEn(lead))}</p>` : ''}${vi && sapoVi(lead) ? `<p class="vi nvi">${esc(sapoVi(lead))}</p>` : ''}${storyMeta(lead)}</a>` : '<div class="empty"><b>Không có bản tin ở mức này</b></div>'}
    ${Object.keys(groups).sort().reverse().map(k => `<h3 class="dayrule"><span>${esc(dateLabel(k))}</span><small>${fullDate(k)}</small></h3><div class="stories">${groups[k].map(m => `<a class="story" href="#/news/${encodeURIComponent(m.id)}"><span class="sbody"><span class="nsec">${esc(sectionOf(m))}</span><h4 lang="en" data-c>${esc(m.title)}</h4>${vi && headVi(m) ? `<p class="vi nvi">${esc(headVi(m))}</p>` : ''}${storyMeta(m)}</span><span class="thumb sthumb" data-s="news"><img src="${esc(imgFor(m))}" alt="" loading="lazy"><span class="ph"></span></span></a>`).join('')}</div>`).join('')}`;
  body.onclick = e => { if (e.target.closest('[data-nvi]')) { prefs().showVi = !newsVi(); save(); viewNews(V); return; } const b = e.target.closest('[data-nl]'); if (b) { NEWSF.lv = b.dataset.nl; viewNews(V); } };
  i18nApply(body);
}
function newsHeadHTML(L, meta) {
  const m = D.newsById[L.id] || meta, vi = LV.showVi, lede = ledeEn(m);
  return `<header class="nhead"><p class="nsec">${esc(sectionOf(m))} · ${esc(fullDate(m.date || dayKey()))}</p>
    <h1 class="hl" lang="en" data-c>${esc(L.title)}</h1>${vi && headVi(m) ? `<p class="vi nvi">${esc(headVi(m))}</p>` : ''}
    ${lede ? `<p class="sapo" lang="en" data-c>${esc(lede)}</p>` : ''}${vi && sapoVi(m) ? `<p class="vi nvi">${esc(sapoVi(m))}</p>` : ''}
    <p class="byline"><span>Ban biên tập VocabGo</span><span>${fmtMin(m.duration_sec)} đọc</span>${lvBadge(L.level)}</p>${listenPillHTML(m.duration_sec)}</header>`;
}
async function fillTodayNews() {
  const slot = $('#today-news'); if (!slot) return;
  const list = await loadNews(); const el = $('#today-news'); if (!el || !list?.length) return;
  const m = list[0];
  el.innerHTML = `<a class="tnews" href="#/news/${encodeURIComponent(m.id)}"><div class="thumb" data-s="news"><img src="${esc(imgFor(m))}" alt=""><span class="ph">${esc(m.title)}</span></div><span class="tn-b"><span class="eyebrow">${I('news', 'ic-xs')} Bản tin ${dateLabel(m.date).toLowerCase()}</span><b lang="en" data-c>${esc(m.title)}</b><small class="lvmeta">${lvBadge(m.level)}<span>${fmtMin(m.duration_sec)} nghe</span></small></span>${I('right', 'faint')}</a>`;
  i18nApply(el);
}

/* ================= Phim: original short animated films (kind "film", 6 scenes) ================= */
const GENRE_VI = { comedy: 'Hài', 'animated comedy': 'Hoạt hình hài', 'animated slice-of-life': 'Hoạt hình đời thường', 'warm comedy': 'Hài ấm áp', 'magical workplace comedy': 'Hài công sở',
  'animated fantasy comedy': 'Hoạt hình kỳ ảo', 'gentle comedy': 'Hài nhẹ nhàng', mystery: 'Bí ẩn', adventure: 'Phiêu lưu', 'workplace comedy': 'Hài công sở', 'action-thriller': 'Hành động',
  heist: 'Trộm và cảnh sát', 'newsroom drama': 'Chuyện toà soạn', 'sci-fi': 'Khoa học viễn tưởng' };
const genreVi = g => GENRE_VI[String(g || '').toLowerCase()] || (g ? g[0].toUpperCase() + g.slice(1) : '');
const isNarr = (L, id) => id === 'N' || /narrator/i.test(L.spkName(id));
function spkCls(L, id) { if (isNarr(L, id)) return 'nar'; const i = L.speakers.findIndex(x => x.id === id); return 'sc' + ((i < 0 ? (L.spkIdx[id] || 0) : i) % 6); }
function sceneSrc(L, i) { const p = L.parts[i] || {}; const m = D.filmById[L.id]; return bimg(p.img || m?.parts?.[i]?.img || `img/${L.id}-s${i + 1}.svg`); }
function castHTML(L) {
  const cast = L.speakers.filter(x => !isNarr(L, x.id));
  return cast.length ? `<p class="cast"><span class="faint">Nhân vật</span>${cast.map(x => `<span class="cn ${spkCls(L, x.id)}" data-c>${esc(x.name)}</span>`).join('')}</p>` : '';
}
function cineHTML() {
  const { L, meta } = LV; const pi = L.flat[LV.cur]?.pi || 0; const pt = L.parts[pi] || {};
  const dur = meta.duration_sec || 0;
  return `<section class="cine ${LV.started ? 'started' : ''} ${PL.playing ? 'playing' : ''}" id="cine" data-scene="${pi}" aria-label="Phim: ${esc(L.title)}">
    <div class="cine-stage">
      <div class="cine-fr on kb${pi % 4}"><img src="${esc(sceneSrc(L, pi))}" alt="Cảnh ${pi + 1}: ${esc(pt.title || '')}"></div>
      <div class="cine-fr"><img src="${BLANK}" alt=""></div>
      <span class="cine-tag" id="cine-tag"><b>Cảnh ${pi + 1}/${L.parts.length}</b><span data-c>${esc(pt.title || '')}</span></span>
      <button class="cine-big" data-l="hero-play" aria-label="Xem phim">${I(PL.playing ? 'pause' : 'play')}</button>
    </div>
    <div class="cine-subs" id="cine-subs">${cineSubHTML(LV.cur)}</div>
    <div class="cine-ctrl">
      <button class="lpill ${PL.playing ? 'on' : ''}" data-l="pill-play" aria-label="${PL.playing ? 'Tạm dừng' : 'Xem phim'}"><span class="pi">${I(PL.playing ? 'pause' : 'play')}</span><span class="pt">${PL.playing ? 'Tạm dừng' : 'Xem phim'}</span>${dur ? `<span class="pd">${fmtMin(dur)}</span>` : ''}</button>
      <span class="spacer"></span>
      <button class="cine-tg ${LV.cineEn ? 'on' : ''}" data-l="cine-en" aria-pressed="${LV.cineEn}" aria-label="Phụ đề tiếng Anh">${I('subs', 'ic-s')}<span>${P.han ? '中' : 'EN'}</span></button>
      <button class="cine-tg ${LV.showVi ? 'on' : ''}" data-l="cine-vi" aria-pressed="${LV.showVi}" aria-label="Bản dịch tiếng Việt">${I('translate', 'ic-s')}<span>VI</span></button>
    </div>
    <div class="cine-chips" role="group" aria-label="Chọn cảnh">${L.parts.map((p, i) => `<button class="cchip ${i === pi ? 'on' : ''}" data-part="${i}" aria-pressed="${i === pi}" aria-label="Cảnh ${i + 1}: ${esc(p.title || '')}" title="${esc(p.title || '')}">${i + 1}</button>`).join('')}</div>
  </section>`;
}
function cineSubHTML(gi) {
  const L = LV.L, s = L.flat[gi]; if (!s) return '';
  const nar = isNarr(L, s.speaker);
  const en = LV.cineEn ? `<p class="cs-en ${nar ? 'nar' : ''}" lang="${TARGET}" data-c>${sentText(s)}</p>` : '';
  const vi = LV.showVi && s.vi ? `<p class="cs-vi" lang="vi" data-c>${esc(s.vi)}</p>` : '';
  return `<p class="cs-spk ${spkCls(L, s.speaker)}"><i></i><span data-c>${esc(s.speaker ? L.spkName(s.speaker) : '')}</span><small>${gi + 1}/${L.flat.length}</small></p>${en}${vi}${!en && !vi ? `<p class="cs-off">Phụ đề đang tắt. Bật EN hoặc VI để xem lời thoại.</p>` : ''}`;
}
function cineSync(gi) {
  const c = $('#cine'); const s = LV.L?.flat[gi]; if (!c || !s) return;
  const subs = $('#cine-subs', c);
  if (subs && subs.dataset.gi !== String(gi)) { subs.dataset.gi = String(gi); subs.innerHTML = cineSubHTML(gi); subs.classList.remove('in'); void subs.offsetWidth; subs.classList.add('in'); }
  if (+c.dataset.scene !== s.pi) cineScene(s.pi);
}
function cineScene(pi) {
  const c = $('#cine'); if (!c) return; const L = LV.L, pt = L.parts[pi] || {};
  c.dataset.scene = String(pi);
  const frs = $$('.cine-fr', c); const cur = frs.find(f => f.classList.contains('on')) || frs[0]; const nxt = frs.find(f => f !== cur) || frs[1];
  const img = $('img', nxt); img.setAttribute('src', sceneSrc(L, pi)); img.alt = `Cảnh ${pi + 1}: ${pt.title || ''}`;
  img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
  nxt.className = `cine-fr on kb${pi % 4}`; cur.classList.remove('on'); $('img', cur).alt = '';
  const tag = $('#cine-tag', c); if (tag) tag.innerHTML = `<b>${trStr('Cảnh')} ${pi + 1}/${L.parts.length}</b><span data-c>${esc(pt.title || '')}</span>`;
  $$('.cchip', c).forEach((b, i) => { b.classList.toggle('on', i === pi); b.setAttribute('aria-pressed', String(i === pi)); });
}
function cineRefresh() {
  const c = $('#cine'); if (!c) return;
  const subs = $('#cine-subs', c); if (subs) { subs.dataset.gi = ''; cineSync(LV.cur); }
  const en = $('[data-l=cine-en]', c), vi = $('[data-l=cine-vi]', c);
  if (en) { en.classList.toggle('on', LV.cineEn); en.setAttribute('aria-pressed', String(LV.cineEn)); }
  if (vi) { vi.classList.toggle('on', LV.showVi); vi.setAttribute('aria-pressed', String(LV.showVi)); }
}
/* ---- film cards: Hôm nay shelf + Thư viện ---- */
function filmThumb(e) {
  const done = lessonStatus(e.id) === 'done';
  return `<div class="thumb fthumb" data-s="film"><img src="${esc(imgFor(e))}" alt="" loading="lazy" decoding="async"><span class="ph">${esc(e.title)}</span><span class="fplay" aria-hidden="true">${I('play')}</span><span class="fdur">${fmtClock(e.duration_sec)}</span>${done ? `<span class="done" aria-label="Đã xem">${I('check')}</span>` : ''}</div>`;
}
function filmCardHTML(e) {
  return `<a class="fcard" href="#/film/${encodeURIComponent(e.id)}">${filmThumb(e)}<span class="fc-b"><b>${esc(e.title)}</b><small class="vi">${esc(e.title_vi || '')}</small><small class="lvmeta">${lvBadge(e.level)}<span>${esc(genreVi(e.genre))}</span></small></span></a>`;
}
function filmsForYou(n = 8) {
  const ul = lvlN(ST.profile.level);
  return D.films.map(e => ({ e, d: Math.abs(lvlN(e.level) - ul) + (lvlN(e.level) > ul ? 0.4 : 0) + (lessonStatus(e.id) === 'done' ? 10 : 0) })).sort((a, b) => a.d - b.d || a.e._ord - b.e._ord).slice(0, n).map(x => x.e);
}
function filmShelfHTML(title = 'Phim ngắn', sub = 'Mỗi phim 4 đến 5 phút') {
  if (!D.films.length) return '';
  return `<section class="fshelf" aria-labelledby="fs-h"><div class="row fs-head"><span><h2 id="fs-h">${esc(title)}</h2><small class="muted">${esc(sub)}</small></span><span class="spacer"></span><a class="link" href="#/library?s=film">Xem tất cả</a></div>
    <div class="fs-row">${filmsForYou(8).map(filmCardHTML).join('')}</div></section>`;
}
function filmLcardHTML(e) {
  const tagAttr = LIB.swap != null ? `data-pick="${esc(e.id)}"` : '';
  return `<a class="lcard film" href="#/film/${encodeURIComponent(e.id)}" ${tagAttr}>${filmThumb(e)}<span><h3>${esc(e.title)}</h3><p class="vi">${esc(e.title_vi)}</p>
    <p class="meta">${lvBadge(e.level)}${esc(genreVi(e.genre))}${lessonStatus(e.id) === 'started' ? ' · <span style="color:var(--blue-ink)">Đang xem</span>' : ''}</p>${e._hit ? `<span class="hit">Cụm: ${esc(e._hit)}</span>` : ''}</span></a>`;
}

/* ---------- English UI dictionary (keys = Vietnamese source strings) ---------- */
(() => {
const WDX = { 'Chủ Nhật': 'Sunday', 'Thứ Hai': 'Monday', 'Thứ Ba': 'Tuesday', 'Thứ Tư': 'Wednesday', 'Thứ Năm': 'Thursday', 'Thứ Sáu': 'Friday', 'Thứ Bảy': 'Saturday' };
const DAYS = { T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat', CN: 'Sun' };
i18nAdd({
  'Đang học': 'Learning', 'Bạn học tiếng gì?': 'What do you want to learn?', 'Sắp có': 'Soon', 'Hiện pinyin': 'Show pinyin', 'Đổi tiếng đang học': 'Change language', 'Tiếng Anh': 'English', 'Tiếng Trung': 'Chinese', 'Tiếng Hàn': 'Korean', 'Tiếng Thái': 'Thai', 'Tiếng Pháp': 'French', 'Tiếng Đức': 'German', 'Tiếng Ý': 'Italian', 'Tiếng Tây Ban Nha': 'Spanish', 'Nhập môn': 'Starter', 'Kể chuyện': 'Stories', 'Thanh điệu': 'Tones', 'Âm': 'Sounds', 'Nói cả câu': 'Whole sentences',
  'Hôm nay': 'Today', 'Tin mới': 'News', 'Thư viện': 'Library', 'Phát âm': 'Sounds', 'Sổ tay': 'Notebook', 'Cá nhân': 'Profile',
  'Đang học': 'Learning language', 'Đang học: English': 'Learning language: English', 'sắp có': 'soon', 'Chuỗi ngày học': 'Day streak',
  'Điều hướng chính': 'Main navigation', 'Quay lại': 'Back', 'Đóng': 'Close', 'Huỷ': 'Cancel', 'Bỏ qua': 'Skip', 'Tiếp tục': 'Continue', 'Xong': 'Done',
  'Không mở được trang này': 'This page could not be opened', 'Thử tải lại trang.': 'Try reloading the page.',
  'Nói tiếng Anh tự tin hơn, mỗi ngày 15 phút.': 'Speak English with more confidence, 15 minutes a day.',
  'Nghe người đọc chuẩn, nói theo từng câu. App chấm điểm và nhắc bạn ôn đúng lúc.': 'Listen to clear native reading, speak along sentence by sentence. The app scores you and reminds you to review at the right time.',
  'Nghe': 'Listen', 'Nói theo': 'Speak along', 'Nhớ lâu': 'Remember', 'Bắt đầu': 'Get started', 'Tôi muốn vào thẳng app': 'Take me straight to the app',
  'Chúng mình gọi bạn là gì?': 'What should we call you?', 'Tên chỉ dùng để chào bạn mỗi ngày.': 'We only use it to greet you each day.', 'Tên của bạn': 'Your name', 'Tên bạn': 'Your name',
  'Chọn một hoặc nhiều. Gợi ý bài sẽ ưu tiên theo mục tiêu này.': 'Pick one or more. Suggestions will follow these goals.',
  'Công việc': 'Work', 'Họp, thuyết trình, email': 'Meetings, presenting, email', 'Du lịch & đời sống': 'Travel & daily life', 'Khách sạn, nhà hàng, bắt chuyện': 'Hotels, restaurants, small talk',
  'Tin tức & bài nói': 'News & talks', 'Nghe báo, nghe ý tưởng hay': 'News and good ideas', 'Phát âm chuẩn hơn': 'Clearer pronunciation', 'Âm cuối, nối âm, trọng âm': 'Final sounds, linking, stress',
  'Tiếng Anh của bạn đang ở đâu?': 'Where is your English now?', 'Chọn mức gần nhất, sau này đổi được.': 'Pick the closest level. You can change it later.',
  'Mới bắt đầu': 'Beginner', 'Hiểu câu ngắn, nói chậm': 'Short sentences, slow speech', 'Giao tiếp cơ bản': 'Everyday conversation', 'Nói được việc hằng ngày': 'Can talk about daily things',
  'Khá': 'Upper-intermediate', 'Theo được họp và bài nói': 'Can follow meetings and talks', 'Tốt': 'Advanced', 'Nghe tốc độ tự nhiên': 'Understands natural speed',
  'Nghe thử giọng bạn · 3 phút': 'Try your voice · 3 minutes', 'Đọc theo 3 câu, app gợi ý mức phù hợp': 'Read 3 sentences aloud and get a level suggestion', 'Gợi ý từ giọng bạn:': 'Suggested from your voice:',
  'Mỗi ngày bạn dành bao nhiêu phút?': 'How many minutes a day?', 'Ít mà đều đặn hiệu quả hơn nhiều mà bỏ dở.': 'A little every day beats a lot now and then.',
  'phút': 'min', 'Nhẹ nhàng': 'Easy', 'Một bài ngắn': 'One short lesson', 'Vừa đủ': 'Steady', 'Một bài và ôn nhanh': 'A lesson and a quick review', 'Chăm chỉ': 'Committed', 'Thêm phát âm': 'Plus pronunciation', 'Tăng tốc': 'Fast track', 'Hai bài mỗi ngày': 'Two lessons a day',
  'Học vào lúc nào?': 'When will you study?', 'Một khung giờ quen thuộc giúp giữ chuỗi ngày học.': 'A regular time helps keep your streak.',
  'Sáng sớm': 'Early morning', 'Trưa': 'Lunchtime', 'Tối': 'Evening', 'Tuỳ hôm': 'Varies', 'Linh hoạt': 'Flexible', 'Giờ nhắc': 'Reminder time', 'Giờ cụ thể': 'Exact time', 'Ngày học': 'Study days', 'Nhắc tôi học': 'Remind me',
  'Tạo lộ trình': 'Build my plan', 'Đang chọn bài cho bạn…': 'Arranging lessons for your level and goals…',
  'Lộ trình của bạn đã sẵn sàng': 'Your learning path is ready', 'Học bài đầu tiên': 'Start the first lesson', 'Xem Hôm nay': 'Go to Today',
  'Câu ngắn đời sống': 'Short everyday sentences', 'Tình huống công việc': 'Work situations', 'Đoạn hội thoại dài': 'Longer conversations',
  'Câu ngắn, nhịp chậm': 'Short sentences, slow pace', 'Câu dài hơn, nối ý': 'Longer sentences', 'Đoạn dài, nhiều ý': 'Long passages', 'Tốc độ tự nhiên': 'Natural speed',
  'Nghe thử giọng bạn': 'Try your voice', '3 phút': '3 minutes', 'Thoát': 'Exit', 'Máy sẽ nhận giọng nói của bạn để chấm.': 'The app will recognise your voice to score it.',
  'Trình duyệt này chưa nhận giọng nói. Bạn dùng micro trên bàn phím để đọc vào ô chữ.': 'This browser cannot recognise speech. Use your keyboard microphone to dictate into the box.',
  'Điểm dựa trên độ khớp từ, không đo được âm chuẩn tuyệt đối.': 'Scores measure word match, not perfect accent.',
  'Nghe câu mẫu': 'Hear the model', 'Nghe mẫu, rồi bấm micro và đọc theo.': 'Listen, then tap the red button and read along.', 'Bạn có thể thử lại 1 lần': 'You can try once more', 'Đã ghi điểm cao nhất': 'Best score saved',
  'Câu tiếp': 'Next', 'Sang phần nghe': 'Go to listening', 'Bỏ qua câu này': 'Skip this one', 'Nghe đoạn này': 'Play this clip', 'Nghe tối đa 2 lần rồi trả lời.': 'Listen up to twice, then answer.',
  'Máy không phát được âm thanh. Đọc đoạn sau rồi trả lời:': 'Audio is unavailable. Read the text and answer:', 'Đoạn tiếp': 'Next clip', 'Xem kết quả': 'See results', 'Kết quả': 'Results',
  'Câu đọc theo': 'Read-aloud sentences', 'Tự chọn lại': 'Choose myself', 'Dùng kết quả này': 'Use this result', 'bỏ qua': 'skipped', 'Bài kiểm tra chưa sẵn sàng': 'The test is not ready yet',
  'Phát âm /100': 'Pronunciation, word match /100', 'Đã cập nhật trình độ.': 'Level updated.',
  'Theo lộ trình': 'Following the path', 'Tự chọn': 'Free choice', 'Chưa học': 'Not started', 'Đang học': 'Learning', 'Học lại': 'Redo', 'Học tiếp': 'Continue', 'Xong kế hoạch hôm nay.': "Today's plan is done.",
  'Lộ trình': 'Learning path', 'Xem lộ trình': 'View path', 'Gợi ý cho bạn': 'Suggested for you', 'Ôn nhanh': 'Quick review', 'Ôn ngay': 'Review now',
  'cụm từ cần ôn hôm nay': 'phrases due today', 'Gặp lại các cụm đã thuộc': 'Revisit mastered phrases', 'Ôn tập tổng hợp': 'Mixed review', 'Câu điểm thấp và cụm từ các bài trước': 'Low-score sentences and phrases from earlier lessons',
  'Bạn đã học hết bài trong lộ trình. Vào Thư viện chọn thêm nhé.': 'You have finished the path. Pick more lessons in the Library.',
  'Chưa tải được thư viện bài': 'Could not load the library', 'Kiểm tra mạng rồi mở lại app.': 'Check your connection and reload.',
  'Câu còn yếu và cụm từ của cấp trước.': 'Re-speak a few low-score sentences and phrases from the previous level.',
  'Tìm bài, cụm từ…': 'Search lessons, phrases…', 'Tìm bài, cụm từ': 'Search lessons, phrases', 'Tất cả': 'All', 'Đọc báo hộ': 'News explained', 'Đời sống': 'Daily life', 'Bài nói': 'Talks', 'Hội thoại': 'Drama', 'Bài vè': 'Songs & chants',
  'Trình độ': 'Level', 'Độ dài': 'Length', 'Dưới 1 phút': 'Under 1 min', '1–3 phút': '1–3 min', 'Bài dài': 'Long', 'Bỏ lọc': 'Clear filters', 'Không có bài phù hợp': 'No matching lessons', 'Thử bỏ bớt bộ lọc.': 'Try removing a filter.',
  'Mảng': 'Strand', 'Bài học': 'Lesson',
  'Đang tải bài…': 'Loading lesson…', 'Không tìm thấy bài': 'Lesson not found', 'Bài này chưa có dữ liệu': 'This lesson has no data yet', 'Về Thư viện': 'Back to Library',
  'Ý nghĩa': 'Why it matters', 'Đã học': 'Done', 'Phát bài': 'Play lesson', 'Đổi ảnh': 'Change image', 'Chế độ học': 'Study mode',
  'Shadowing từng câu': 'Shadow by sentence', 'Từng câu': 'By sentence', 'Đọc từng câu': 'Practice read, sentence by sentence', 'Đọc thử': 'Practice read', 'Nghe bài': 'Listen', 'Tạm dừng': 'Pause', 'Bản dịch': 'Translation', 'Hiện bản dịch tiếng Việt': 'Show Vietnamese translation', 'Dịch câu này': 'Translate this sentence', 'Nói theo cả bài': 'Shadow the whole lesson', 'Cả bài': 'Whole', 'Tự động': 'Hands-free',
  'Bấm': 'Tap', 'để nghe trước, phụ đề sẽ hiện theo.': 'to listen first; subtitles will follow.', 'Đọc trước': 'Read first',
  'Lần đầu nghe chưa xem chữ': 'Blind first listen', 'Nghe trước, đoán xem bài nói gì.': 'Listen and guess the main idea before reading.', 'Phụ đề đang tắt': 'Subtitles off', 'Bật lại bằng nút phụ đề bên dưới.': 'Turn them on with the subtitle button in the player.', 'Hiện phụ đề': 'Show subtitles',
  'Bật phụ đề và nghe lại?': 'Turn on subtitles and listen again?', 'Nghe lại một lần có chữ để xem chỗ nào chưa nghe ra.': 'You just listened without text. Listen again with subtitles to catch what you missed.',
  'Sang phần nói theo': 'Switch to shadowing', 'Nghe lại có phụ đề': 'Replay with subtitles',
  'Trình phát': 'Player', 'Câu trước': 'Previous sentence', 'Câu sau': 'Next sentence', 'Phát': 'Play', 'Tạm dừng': 'Pause', 'Vị trí trong bài': 'Position in lesson', 'Tốc độ': 'Speed', 'Giọng đọc': 'Voice', 'Phụ đề': 'Subtitles', 'Phím tắt': 'Shortcuts',
  'Hiện bản dịch': 'Show translation', 'Nghĩa tiếng Việt dưới mỗi câu': 'Vietnamese meaning under each sentence', 'Chưa có giọng đọc cho bài này.': 'No voice available for this lesson.',
  'Phát / dừng': 'Play / pause', 'Bắt đầu / dừng ghi âm': 'Start / stop recording', 'Câu trước / sau': 'Previous / next sentence', 'Câu tiếp, chấm điểm': 'Next sentence, confirm score', 'Bật/tắt phụ đề': 'Toggle subtitles', 'Bật/tắt bản dịch': 'Toggle translation', 'Tốc độ 0.5x đến 1.5x': 'Speed 0.5x to 1.5x', 'Đóng cửa sổ': 'Close dialog',
  'Giọng Mỹ · nữ': 'US · female', 'Giọng Mỹ · nam': 'US · male', 'Giọng Mỹ · nam trẻ': 'US · young male', 'Giọng Anh · nữ': 'UK · female', 'Nhiều vai': 'Cast', 'Mỗi người một giọng': 'One voice per character', 'Giọng máy': 'Device voice', 'Giọng có sẵn trên máy': 'Read live, no audio file needed', 'Giọng của Claude': 'Claude voice, read live',
  'Cụm từ trong bài': 'Phrases in this lesson', 'Lưu tất cả vào sổ': 'Save all to notebook', 'Đã lưu tất cả': 'All saved', 'Lưu vào sổ': 'Save to notebook', 'Bỏ lưu': 'Unsave', 'Đã lưu': 'Saved', 'Luyện nói cụm này': 'Practise saying it',
  'Nghĩa': 'Meaning', 'Ghi chú': 'Note', 'Ví dụ': 'Example', 'Nghe cụm từ': 'Hear phrase', 'Nghe ví dụ': 'Hear example', 'Đã lưu vào Sổ tay.': 'Saved to notebook.', 'Đã bỏ khỏi Sổ tay.': 'Removed from notebook.',
  'Giải thích bài này': 'Explain this lesson', 'Ngữ pháp trong bài': 'Grammar in this lesson', 'Phát âm liên quan': 'Related pronunciation', 'Bạn hiểu bài chưa?': 'Comprehension check', 'Kể lại': 'Retell',
  'Kể lại bằng lời của bạn trong 30 đến 60 giây.': 'Speak for 30–60 seconds in your own words. Record to listen back.', 'Ghi âm kể lại': 'Record retelling', 'Dừng ghi': 'Stop', 'Đang ghi…': 'Recording…',
  'Đúng.': 'Correct.', 'Chưa đúng.': 'Not quite.', 'Nguồn:': 'Sources:',
  'Hỏi gì về bài cũng được.': 'Ask about the lesson: grammar, phrase usage, more examples.',
  'Mẹo: Space phát/dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.': 'Tip: Space plays/pauses, ←/→ change sentence, R records. Tap the keyboard icon for all shortcuts.',
  'Chưa phát được câu này. Bạn thử lại nhé.': 'Could not play this sentence.', 'Chưa có âm thanh mẫu cho từ này.': 'No sample audio for this word.', 'Máy này chưa có giọng đọc.': 'This needs the browser or Claude voice.',
  'Đã bật phụ đề': 'Subtitles on', 'Đã tắt phụ đề': 'Subtitles off', 'Đã bật bản dịch': 'Translation on', 'Đã tắt bản dịch': 'Translation off',
  'Nghe mẫu': 'Model', 'Nghe chậm': 'Slow', 'Nghe chậm 0.75x': 'Slow 0.75x', 'Ghi âm': 'Record', 'Dừng và chấm': 'Stop and score', 'Chấm điểm': 'Score',
  'Đang nghe… đọc theo câu trên. Bấm lại để chấm.': 'Listening… read the sentence. Tap again to score.', 'Câu bạn vừa đọc': 'What you just said', 'Nói hoặc gõ câu bạn vừa đọc': 'Speak or type what you just said',
  'Bấm vào ô dưới, nói bằng micro bàn phím rồi bấm Chấm điểm.': 'This browser cannot recognise speech. Tap the box, use your keyboard microphone, then tap Score.',
  'Nút micro dùng để ghi âm và nghe lại. Muốn chấm điểm, bấm vào ô dưới rồi nói bằng micro bàn phím.': 'This browser cannot recognise speech. The red button only records for playback; to score, dictate into the box with your keyboard microphone.',
  'Rõ và đủ từ': 'Clear and complete', 'Gần đúng': 'Almost', 'Luyện thêm câu này': 'Practise this one more', 'Thử lại': 'Try again', 'Giọng mình': 'My voice',
  'Điểm cho biết máy nghe đúng bao nhiêu từ, chưa chấm được từng âm.': 'The score measures how many words were recognised, not accent accuracy.',
  'Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.': "Didn't catch anything. Speak a little louder and clearer.", 'Chưa mở được micro.': 'Could not open the microphone.',
  'Bạn chưa nói hay gõ gì.': "You haven't said or typed anything.", 'Nói bằng micro bàn phím hoặc gõ lại': 'Dictate with your keyboard mic, or type', 'Câu bạn vừa nói': 'What you said',
  'Máy chưa nghe thấy gì. Bấm lại và nói to hơn.': "Didn't catch anything. Tap again and speak louder.",
  'Nói theo từng câu, tự chạy': 'Hands-free shadowing', 'Nói theo liền một lượt': 'Continuous shadowing', 'Câu dài được chia thành đoạn ngắn.': 'Sentences over 12 words are split into chunks.',
  'Điểm hiện khi hết bài.': 'No scores mid-way. Results appear at the end.', 'Bài phát liền một mạch, bạn nói theo ngay sau người đọc.': 'The audio plays continuously; you speak right behind the reader.',
  'Hết bài, máy chấm từng câu.': 'The whole run is recorded, then scored sentence by sentence.', 'Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có điểm.': 'This browser cannot recognise speech: you can still practise, but without scores.',
  'Giọng của bạn được ghi lại để so với giọng mẫu.': 'Your voice is recorded so you can compare it with the model.', 'Tuỳ chọn': 'Options', 'Kết thúc': 'End',
  'Đã tạm dừng': 'Paused', 'Đến lượt bạn': 'Your turn', 'Nói lại câu trên': 'Say the sentence', 'Đang nghe bạn nói': 'Mic is on', 'Nói theo': 'Speak along',
  'Rảnh tay': 'Hands-free', 'Thời gian dừng': 'Pause length', 'Lặp mỗi câu': 'Repeat each', 'Phát tiếp ngay khi tôi nói xong': 'Continue as soon as I finish', 'Cài đặt tự chạy': 'Hands-free options', 'Tự chạy': 'Hands-free mode',
  'Lần này không có điểm vì máy chưa nghe được giọng nói.': 'No scores: speech recognition is unavailable.', 'Luyện lại câu dưới 70': 'Redo sentences under 70', 'Lưu câu yếu vào sổ': 'Save weak sentences', 'Làm lại': 'Again', 'Về phần Nghe': 'Back to Listen',
  'Bài phát liền một mạch, bạn nói theo người đọc. Hết bài, máy chấm từng câu.': 'The lesson plays non-stop while you speak along. The mic records the run and scores each sentence afterwards.',
  'Cả bài một lượt': 'Whole lesson in one go', 'Mở khi xong các phần': 'Unlocks after all parts', 'chưa làm': 'not done',
  'Âm': 'Sounds', 'Nối từ, nhấn từ, lên xuống giọng': 'Linking, stress and intonation', 'Từ đọc khác chữ viết': 'Words that sound different from their spelling',
  'Nên học trước': 'Recommended', 'Từ hay đọc sai': 'Commonly mispronounced', 'Hay đọc sai:': 'Often said as', 'Từ bài kiểm tra đầu vào': 'From your placement test', 'Cần luyện:': 'To practise:',
  'Chưa có bài phát âm': 'No pronunciation units yet', 'Nội dung đang được chuẩn bị.': 'Content is on its way.', 'Luyện từng mục': 'Practise each item', 'Nghe, rồi bấm micro để nói và chấm': 'Listen, then tap the mic to speak and score',
  'Đoạn luyện': 'Practice passage', 'Nghe đoạn': 'Play passage', 'Nói theo đoạn này': 'Shadow this passage', 'Danh sách từ hay đọc sai': 'Commonly mispronounced words', 'Học xong bài này': 'Mark as done', 'Đã học bài này': 'Unit done', 'Đã học xong bài phát âm.': 'Pronunciation unit recorded.',
  'Nói và chấm': 'Speak and score', 'Không tìm thấy bài phát âm': 'Unit not found', 'Về Phát âm': 'Back to Pronunciation',
  'Cần ôn hôm nay': 'Due today', 'Đã thuộc': 'Mastered', 'Cụm từ': 'Phrases', 'Câu cần luyện': 'To practise', 'Ôn cụm từ': 'Review', 'Theo ngày lưu': 'By date', 'Theo bài': 'By lesson',
  'tự thêm khi xong bài': 'added when lesson finished', 'Xoá khỏi sổ': 'Remove', 'Đã xoá khỏi Sổ tay.': 'Removed from notebook.',
  'Chưa có cụm từ nào': 'No phrases yet', 'Bấm vào chữ gạch chân trong bài để lưu. Học xong bài nào, cụm từ của bài đó tự vào đây.': 'Tap an underlined phrase in a lesson and choose Save. Phrases from finished lessons are added automatically.',
  'Luyện tất cả': 'Practise all', 'Chưa có câu nào cần luyện': 'No weak sentences yet', 'Câu dưới 70 điểm sẽ nằm ở đây.': 'Sentences scored under 70 in shadowing appear here.',
  'Không có thẻ cần ôn hôm nay': 'Nothing due today', 'Bắt đầu ôn': 'Start review', 'Gặp lại thẻ đã thuộc': 'Revisit mastered cards', 'Ôn tổng hợp các bài trước': 'Mixed review of earlier lessons',
  'Đã thuộc · gặp lại': 'Mastered · revisiting', 'Nói cụm tiếng Anh': 'Say it in English', 'Lật thẻ': 'Flip', 'Quên': 'Forgot', 'Hơi nhớ': 'Vague', 'Nhớ rõ': 'Got it', 'Sang phần nói câu': 'Go to sentences',
  'Ôn cụm từ hôm nay': "Today's phrase review", 'Luyện câu điểm thấp': 'Practise weak sentences', 'Ôn tổng hợp': 'Mixed review', 'Trộn cụm cũ và cụm mới': 'Mastered phrases, old and new mixed',
  'Câu còn yếu và cụm từ của cấp trước': 'Re-speak weak sentences and phrases from the previous level', 'Từ những bài vừa học': 'Phrases and weak sentences from recent lessons',
  'Chưa có gì để ôn': 'Nothing to review yet', 'Học xong một bài là có cụm từ để ôn.': 'Learn more lessons and save phrases; the review deck grows on its own.', 'Xong buổi ôn.': 'Review finished.', 'Về Hôm nay': 'Back to Today', 'Đang chuẩn bị câu…': 'Preparing sentences…',
  'Cụm này sẽ được ôn lại hằng ngày.': 'This phrase is back in the daily review.',
  'Học tập': 'Learning', 'Nghe & hiển thị': 'Listening & display', 'Khác': 'Other', 'Lịch học': 'Schedule', 'Bài kiểm tra trình độ': 'Placement test', 'Chưa làm': 'Not taken',
  'Giọng đọc & tốc độ': 'Voice & speed', 'Giao diện': 'Theme', 'Ngôn ngữ hiển thị': 'Display language', 'Nâng cao': 'Advanced',
  'ngày liên tiếp': 'day streak', 'phút đã học': 'minutes studied', 'câu đã nói': 'sentences spoken', 'Số phút học 7 ngày qua': 'Minutes studied in the last 7 days', 'Mỗi ngày': 'Every day',
  'Lần nghe đầu ẩn chữ': 'First listen without subtitles', 'Hiện bản dịch mặc định': 'Show translation by default', 'Tự chạy trên máy tính': 'Hands-free on laptop', 'Bật sẵn phần tự chạy khi nói theo': 'Start shadowing in hands-free mode',
  'Dữ liệu lưu trên máy này.': 'Data is stored on this device.', 'Dữ liệu lưu trên máy và đồng bộ với Claude.': 'Data is stored on this device and synced with Claude.', 'Kết quả học lưu trên máy này. Đổi máy thì bấm Xuất dữ liệu, rồi Nhập ở máy mới.': 'Data is stored on this device. Use Export to move it to another device.',
  'Xuất dữ liệu': 'Export data', 'Nhập dữ liệu': 'Import data', 'Đặt lại': 'Reset', 'Cách học': 'Study mode', 'Tự chọn bài': 'I choose lessons', 'Phút mỗi ngày': 'Minutes per day', 'Giờ học': 'Study time', 'Cần cho phép thông báo': 'Requires notification permission',
  'Bài học được xếp lại theo cấp mới. Kết quả cũ vẫn còn.': 'Your path is rebuilt for the new level; progress is kept.', 'Tốc độ mặc định': 'Default speed',
  'Chỉ đổi chữ trên các nút. Bài học giữ nguyên.': 'Only the interface text changes. Lessons and translations stay the same.',
  'Sáng': 'Light', 'Biển': 'Ocean', 'Hoàng hôn': 'Sunset', 'Rừng': 'Forest',
  'Nhập dữ liệu?': 'Import data?', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng file vừa chọn.': 'Current data on this device will be replaced by the selected file.', 'Nhập': 'Import',
  'Đặt lại toàn bộ?': 'Reset everything?', 'Tiến độ, sổ tay và lịch học trên máy này sẽ bị xoá. Nên xuất dữ liệu trước.': 'Progress, notebook and schedule on this device will be deleted. Export first.', 'Xoá và đặt lại': 'Delete and reset',
  'Đã xuất file dữ liệu.': 'Data file exported.', 'Đã nhập dữ liệu.': 'Data imported.', 'File không đúng định dạng của VocabGo.': 'This is not a VocabGo data file.',
  'Hỏi Mentor về bài này…': 'Ask Mentor about this lesson…', 'Gửi': 'Send', 'Câu hỏi': 'Question',
  'Tóm tắt bài này giúp tôi': 'Summarise this lesson for me', 'Giải thích câu khó nhất trong bài': 'Explain the hardest sentence', 'Cho tôi thêm ví dụ với các cụm từ trong bài': 'More examples with the phrases', 'Tôi nên luyện âm nào ở bài này?': 'Which sounds should I practise here?',
  'Mentor đang bận, thử lại sau một lát.': 'Mentor is busy, try again shortly.', 'Trang chưa được phép dùng Mentor AI.': 'This page is not allowed to use Mentor AI.',
  'Mỗi ngày một bản tin: nghe, đọc và nói theo.': 'A news story every day: listen, read and speak along.', 'Chưa có bản tin nào': 'No news yet',
  'Bản tin mới được cập nhật mỗi sáng. Trong lúc chờ, thử một bài Đọc báo hộ trong Thư viện.': 'New stories arrive every morning. Meanwhile, try a News explained lesson in the Library.', 'Mở Thư viện': 'Open Library',
  'Tin viết cho cấp B1 trở lên. Thấy khó thì bật bản dịch và nghe chậm 0.75x.': 'News works best from B1. You can still read: turn on translation and listen at 0.75x.', 'Không có bản tin ở mức này': 'No stories at this level', 'Hôm qua': 'Yesterday'
}, [
  [/^Chào bạn$/, 'Hi there'], [/^Chào ([^.]+)$/, 'Hi $1'],
  [/^(Chủ Nhật|Thứ Hai|Thứ Ba|Thứ Tư|Thứ Năm|Thứ Sáu|Thứ Bảy), (\d+\/\d+)$/, (m, d, x) => `${WDX[d]}, ${x}`],
  [/^(\d+)\/(\d+) phút$/, '$1/$2 min'], [/^(\d+) phút$/, '$1 min'], [/^(\d+) giây$/, '$1 sec'], [/^(\d+) phút nghe$/, '$1 min listen'], [/^(\d+) giây nghe$/, '$1 sec listen'],
  [/^(\d+) phút · (Mỗi ngày|\d+ ngày\/tuần)$/, (m, a, b) => `${a} min · ${b === 'Mỗi ngày' ? 'Every day' : b.replace(' ngày/tuần', ' days/week')}`],
  [/^(\d+) ngày$/, '$1 days'], [/^(\d+) bài$/, '$1 lessons'], [/^(\d+) câu$/, '$1 sentences'], [/^(\d+) cụm$/, '$1 phrases'], [/^(\d+) nguồn$/, '$1 sources'],
  [/^Câu (\d+)\/(\d+)$/, 'Sentence $1/$2'], [/^Thẻ (\d+)\/(\d+)$/, 'Card $1/$2'], [/^Câu (\d+)\/(\d+) · (.+)$/, (m, a, b, r) => `Sentence ${a}/${b} · ${r.replace(/Phần (\d+)/, 'Part $1').replace('Giọng máy', 'Device voice').replace('Nhiều vai', 'Cast')}`],
  [/^Phần (\d+)(.*)$/, (m, a, r) => `Part ${a}${r}`], [/^Chặng (\d+) · (.+)$/, (m, a, r) => `Stage ${a} · ${EN[r] || r}`], [/^Bài (\d+)\/(\d+) · Chặng (\d+): (.+)$/, (m, a, b, c, r) => `Lesson ${a}/${b} · Stage ${c}: ${EN[r] || r.replace('Đọc báo hộ', 'News explained')}`],
  [/^Tin tức ([ABC].+)$/, 'News $1'], [/^(\d+) đang học · (\d+) đã thuộc$/, '$1 learning · $2 mastered'], [/^(\d+) thẻ cần ôn hôm nay$/, '$1 cards due today'],
  [/^Hộp (\d+) · (\d+)\/(\d+) lần đúng$/, 'Box $1 · $2/$3 correct'], [/^(\d+)\/(\d+) lần đúng$/, '$1/$2 correct'], [/^(\d+)n$/, '$1d'],
  [/^Gợi ý chia (\d+) phút$/, 'How to split $1 minutes'], [/^Ôn cuối cấp · (.+)$/, 'Level-up review · $1'], [/^Ôn cuối cấp (.+)$/, 'Level-up review $1'], [/^Ôn tổng hợp sau (\d+) bài$/, 'Mixed review after $1 lessons'],
  [/^Từ bài: (.+)$/, 'From: $1'], [/^Máy nghe được: (.+)$/, 'Heard: $1'], [/^Máy nghe: (.+)$/, 'Heard: $1'], [/^Cụm: (.+)$/, 'Phrase: $1'],
  [/^Đã lưu (\d+) cụm vào Sổ tay\.$/, 'Saved $1 phrases to the notebook.'], [/^Đã lưu (\d+) câu vào Sổ tay › Câu cần luyện\.$/, 'Saved $1 sentences to Notebook › Weak sentences.'],
  [/^Đã thuộc “(.+)”\. Thẻ sẽ quay lại trong các buổi ôn tổng hợp\.$/, 'Mastered “$1”. It will come back in mixed reviews.'],
  [/^Xong (\d+) thẻ$/, '$1 cards done'], [/^(\d+) lần đọc đúng \(từ (\d+) điểm\)\. Mỗi cụm cần (\d+) lần đúng để vào nhóm Đã thuộc\.$/, '$1 correct reads (score $2+). Each phrase needs $3 correct reads to be mastered.'],
  [/^Phát âm (\d+)\/100$/, 'Pronunciation $1/100'], [/^Phát âm: (\d+)\/100(.*)$/, (m, a, r) => `Pronunciation: ${a}/100${r.replace('Cần luyện', 'To practise')}`],
  [/^Trình độ gợi ý: (.+)$/, (m, r) => 'Suggested level: ' + r.replace('Phát âm', 'Pronunciation').replace('Cần luyện', 'To practise')],
  [/^Bản tin (.+)$/, (m, r) => 'News · ' + (r === 'hôm nay' ? 'today' : r === 'hôm qua' ? 'yesterday' : r)],
  [/^(.+) bắt đầu ở mức (.+), (\d+) phút mỗi ngày\. Mỗi chặng có bài phát âm xen giữa và buổi ôn sau 5 bài\.$/, '$1 starts at $2, $3 minutes a day. Each stage mixes in pronunciation, with a review every 5 lessons.'],
  [/^Bạn học tiếng Anh để làm gì\?$/, 'Why are you learning English?'], [/^(.+), bạn học tiếng Anh để làm gì\?$/, '$1, why are you learning English?'],
  [/^(T[2-7]|CN)$/, (m, d) => DAYS[d]], [/^Bước (\d+)\/(\d+)$/, 'Step $1/$2'],
  [/^Điểm trung bình (\d+) câu(.*)$/, (m, a, r) => `Average of ${a} sentences${r.replace(/ · (\d+) câu dưới 70/, ' · $1 under 70').replace('. Bấm một câu để nghe mẫu rồi giọng mình.', '. Tap a sentence to hear the model, then your voice.').replace('. Bấm một câu để nghe lại mẫu.', '. Tap a sentence to replay the model.')}`],
  [/^Kết quả · (.+)$/, (m, r) => 'Results · ' + r.replace(/Phần (\d+)/, 'Part $1').replace('Cả bài', 'Whole')],
  [/^(\d+) bài · (\d+) đã học(.*)$/, (m, a, b, r) => `${a} units · ${b} done${r.replace('Điểm đầu vào', 'Placement')}`],
  [/^(.+) · (\d+)\/(\d+) lần đúng$/, (m, r, a, b) => `${r.replace('tự thêm khi xong bài', 'auto-added')} · ${a}/${b} correct`],
  [/^Chào (.+)\. Mình đã đọc bài “(.+)”\. Bạn muốn hỏi gì: nghĩa, ngữ pháp, cách dùng cụm từ hay cách phát âm\?$/, 'Hi $1. I have read “$2”. What would you like to ask: meaning, grammar, phrase usage or pronunciation?'],
  [/^Tốc độ (.+)x$/, 'Speed $1x'], [/^(\d+) câu · (.+)$/, (m, a, r) => `${a} sentences · ${r.replace(/Phần (\d+)/, 'Part $1')}`],
  [/^Máy phát một câu, tự dừng ×(.+) thời lượng câu để bạn nói lại\.$/, 'The app plays a sentence, then pauses ×$1 its length for you to repeat.'],
  [/^Đang nghe… đọc to: (.+)$/, 'Listening… say: $1'], [/^Nghe thử (.+)$/, 'Preview $1'], [/^Nghe chậm (.+)$/, 'Slow $1'], [/^Nghe (.+)$/, 'Hear $1'], [/^Minh hoạ: (.+)$/, 'Illustration: $1'], [/^Cụm từ: (.+)$/, 'Phrase: $1'],
  [/^Cụm từ trong bài \((\d+)\)$/, 'Phrases in this lesson ($1)']
]);
})();
(() => {
const SND = { 'âm /θ ð/': '/θ ð/ sounds', 'đuôi -ed': '-ed endings', 'âm cuối /s/ /z/': 'final /s/ /z/', 'âm cuối /t/ /k/ /p/': 'final /t/ /k/ /p/', 'hai, ba âm đi liền ở đầu từ': 'initial clusters', 'âm /l/ cuối': 'final /l/', 'âm /ʃ ʒ/': '/ʃ ʒ/ sounds', 'âm /v/ /w/': '/v/ /w/ sounds' };
const snd = s => s.split(', ').map(x => SND[x] || x).join(', ');
i18nAdd({
  'Ôn 3–5 câu gắn cờ hôm trước': "Review 3–5 flagged sentences from yesterday", '1 bài mới (bước 1–5)': 'One new lesson (steps 1–5)', 'Luyện 3 từ bị gắn cờ trong bài': 'Practise 3 flagged words',
  'Ôn câu gắn cờ': 'Review flagged sentences', '1 bài mới đủ 5 bước': 'One new lesson, all 5 steps', '1 unit phát âm (hoặc bài nhịp)': 'One pronunciation unit (or a chant)',
  'Shadow lại bài mới không chữ, ghi âm lần 2': 'Shadow the new lesson without text, record again', 'Retell 30s / tự ghi chú 3 cụm mới': 'Retell for 30s / note 3 new phrases',
  'Bài mới strand công việc/tin tức': 'A new work or news lesson', 'Unit phát âm': 'Pronunciation unit', 'Bài thứ 2 strand Talk/Drama, chủ yếu nghe và shadow mù': 'A second talk/drama lesson, mostly listening and blind shadowing',
  'Retell 60s bài 1, ghi âm': 'Retell lesson 1 for 60s, recorded', 'Nghe thụ động bài cũ (tốc độ 1.1x)': 'Passive listening to an old lesson (1.1x)',
  'Tuần này chưa học. Bắt đầu 5 phút nhé.': 'No study minutes this week yet. Study 5 minutes to fill the first bar.', 'VocabGo Shadowing, về Hôm nay': 'VocabGo Shadowing, go to Today', 'Ngôn ngữ': 'Language',
  'Nền tảng': 'Foundation', 'Đời thường': 'Everyday', 'Tiếng Anh đi làm': 'Working English', 'Chuyên nghiệp': 'Professional', 'Nâng cao': 'Advanced', 'Thành thạo': 'Mastery',
  'Bài phát liền một mạch, bạn nói theo người đọc. Hết bài, máy chấm từng câu. Làm xong từng phần thì mở được cả bài.': 'The lesson plays non-stop while you speak along. The mic records the run and scores each sentence afterwards. Long lessons go part by part; finish all parts to unlock the whole lesson in one go.',
  'Mặt trước là nghĩa tiếng Việt. Bạn nói cụm tiếng Anh, máy chấm; từ 85 điểm tính là một lần đọc đúng. 5 lần đúng thì thẻ vào nhóm Đã thuộc và chỉ quay lại trong các buổi ôn tổng hợp.': 'The front shows the Vietnamese meaning. Say the English phrase and get scored; 85+ counts as a correct read. After 5 correct reads the card is mastered and only returns in mixed reviews.',
  'Không có đúng sai, chỉ để chọn bài vừa sức. Phần 1: nghe rồi đọc theo 3 câu, khó dần (được thử lại 1 lần). Phần 2: nghe và trả lời câu hỏi.': 'No right or wrong, just to pick lessons that fit. Part 1: listen and read 3 sentences aloud, getting harder (one retry each). Part 2: listen and answer questions.'
}, [
  [/^Cụm từ (.+)$/, 'Phrase $1'], [/^Cần luyện: (.+)\.$/, (m, r) => `To practise: ${snd(r)}.`], [/^(\d+) câu dưới 70 điểm hoặc đã lưu$/, '$1 sentences under 70 or saved'],
  [/^từ cần luyện: (.+)$/, 'words to practise: $1'], [/^(\d+)\. Câu \((\d+)\)$/, '$1. Sentences ($2)'], [/^(\d+)\. Cụm từ \((\d+)\)$/, '$1. Phrases ($2)'],
  [/^Phần 1: nghe rồi đọc theo (\d+) câu, khó dần \(được thử lại 1 lần\)\. Phần 2: nghe và trả lời câu hỏi\.$/, 'Part 1: listen and read $1 sentences aloud (one retry each). Part 2: listen and answer questions.']
]);
})();

i18nAdd({
  'Tin tức': 'Explained news', 'Tin tức': 'News', 'Cài đặt': 'Settings', 'Đang học': 'Learning language', '7 ngày qua': 'Last 7 days', 'cụm đang học': 'phrases learning', 'cần ôn hôm nay': 'due today', 'đã thuộc': 'mastered',
  'Dữ liệu': 'Data', 'Đặt lại toàn bộ': 'Reset everything', 'Dành cho người làm app': 'Interface documentation for the team', 'Theo hệ thống': 'System', 'Kiểm tra nhanh · 3 phút': 'Quick check · 3 minutes',
  'Đọc theo vài câu, app gợi ý trình độ': 'Read a few sentences, get a level suggestion', 'Khách sạn, nhà hàng, giao tiếp': 'Hotels, restaurants, conversation', 'trên ảnh để nghe trước, phụ đề sẽ hiện theo.': 'on the image to listen first; subtitles will follow.',
  'Để sau': 'Later', 'Luyện nói': 'Practise', 'Trong bài': 'In the lesson', 'Hoàn tác': 'Undo', 'Ngày lưu': 'Date saved', 'Sắp xếp': 'Sort', 'Thêm': 'More', 'Cần ôn': 'Due', 'Ngày mai': 'Tomorrow',
  'Cụm đã thuộc': 'Revisit a mastered phrase', 'Nói cụm tiếng Anh có nghĩa': 'Say the English phrase that means', 'Nghe và nói': 'Word pairs and phrases', 'Nghe trước, rồi bấm micro': 'Listen, then tap the mic to speak', 'Luyện câu': 'Sentence practice', 'Giải thích chi tiết': 'Detailed explanation',
  'Nói vào micro, máy sẽ chấm': 'Your voice is recognised for scoring', 'Dùng micro trên bàn phím để nói': 'Scored via keyboard microphone in this browser', 'Vì sao?': 'Why?', 'Chấm điểm thế nào?': 'How is it scored?',
  'Máy ghi lại lời bạn nói thành chữ rồi so từng từ với câu mẫu.': 'The browser turns your voice into text and the app compares each word with the model.',
  'Bấm vào ô chữ, bật micro trên bàn phím rồi đọc. App so từng từ với câu mẫu.': 'This browser has no speech recognition. Tap the text box, choose the microphone on your phone keyboard and read; the app compares each word with the model.',
  'Điểm cho biết máy nghe đúng bao nhiêu từ, chưa chấm được từng âm.': 'The score measures word match, not perfect accent.',
  'Phần 1/2 · Đọc theo': 'Part 1/2 · Read aloud', 'Phần 2/2 · Nghe hiểu': 'Part 2/2 · Listening', 'Tất cả các câu đều từ 70 điểm. Bấm một câu để nghe lại.': 'Every sentence scored 70 or more. Tap one to replay.', 'Lưu câu yếu': 'Save weak ones',
  'Chưa có cụm từ cần ôn. Lưu cụm từ khi học để ôn ở đây.': 'No phrases to review yet. Save phrases while learning to review them here.', 'Giờ': 'Hour', 'Phút': 'Minute', 'Mỹ': 'US', 'Anh': 'UK', 'Đã học': 'Done', 'Đã thuộc': 'Mastered', 'Giờ học': 'Study time', 'Giờ nhắc': 'Reminder time'
}, [
  [/^(\d+) câu cần luyện thêm\. Bấm một câu để nghe mẫu rồi giọng bạn\.$/, '$1 sentences to practise. Tap one to hear the model, then your voice.'],
  [/^Chặng (\d+)\/(\d+) · (.+)$/, (m, a, b, r) => `Stage ${a}/${b} · ${EN[r] || r.replace(/^Tin tức /, 'News ')}`], [/^Bài (\d+)\/(\d+)$/, 'Lesson $1/$2'],
  [/^Sắp xếp: (.+)$/, (m, r) => 'Sort: ' + (r === 'Ngày lưu' ? 'Date saved' : 'By lesson')], [/^(\d+) ngày nữa$/, 'In $1 days'], [/^Đã nói đúng (\d+)\/(\d+) lần$/, 'Said correctly $1/$2 times'],
  [/^Chuỗi (\d+) ngày$/, '$1-day streak'], [/^Phát âm (\d+)\/100$/, 'Pronunciation $1/100']
]);
i18nAdd({
  'Lộ trình chính': 'Main path', 'Học tiếp': 'Continue', 'Bạn ở đây': 'You are here', 'trình độ của bạn': 'your level', 'đã qua': 'passed', 'Thử': 'Try',
  'Học tiếp chặng này': 'Continue this stage', 'Học thử': 'Try it', 'Bắt đầu chặng': 'Start stage', 'Xem trên lộ trình': 'See on the path', 'Ôn tập cuối chặng': 'End-of-stage review',
  'Câu còn yếu và cụm từ của chặng': 'Low-score sentences and phrases from this stage', 'Mở lộ trình': 'Open path', 'Đổi bài': 'Swap', 'Đổi bài hôm nay': "Swap today's lesson",
  'Chọn từ thư viện': 'Choose from library', 'Không còn bài khác cùng trình độ.': 'No other lessons at this level.', 'Đã đổi bài trong kế hoạch hôm nay.': "Lesson swapped in today's plan.",
  'Chọn một bài để thay vào kế hoạch hôm nay': "Pick a lesson to put in today's plan", 'Chủ đề': 'Topic', 'Hôm nay đã ôn xong': 'All reviewed today',
  'Chưa có gì cần ôn. Bấm vào chữ gạch chân trong bài để lưu.': 'Nothing to review yet. Tap an underlined phrase in a lesson and save it to review here.',
  'Xem lộ trình': 'View path', 'có thể bỏ qua': 'can skip', 'Bạn bắt đầu ở đây': 'You start here', 'Tin tiếng Anh': 'English news',
  'Nghe, đọc và nói theo': 'Read the news in English every day · listen, read and speak along', 'Ban biên tập VocabGo': 'VocabGo editors',
  'Kinh tế': 'Economy', 'Công nghệ': 'Technology', 'Việc làm': 'Jobs', 'Sức khoẻ': 'Health', 'Môi trường': 'Environment', 'Xã hội': 'Society', 'Văn hoá': 'Culture', 'Giáo dục': 'Education', 'Việt Nam': 'Vietnam', 'Thế giới': 'World', 'Khoa học': 'Science', 'Du lịch': 'Travel', 'Đô thị': 'Cities', 'Thời sự': 'Current affairs',
  'Mỗi sáng có tin mới. Trong lúc chờ, bạn học một bài trong Thư viện nhé.': 'New stories arrive every morning. Meanwhile, try an Explained news lesson in the Library.',
  'Tổng hợp': 'Mixed', 'Hội thoại': 'Dialogue', 'Nhịp điệu': 'Rhythm', 'Lộ trình từ A1 đến C1+': 'Path from A1 to C1+', 'Mở lộ trình ': 'Open path'
}, [
  [/^Chặng (\d+) · (.+)$/, (m, a, r) => `Stage ${a} · ${r.split(' & ').map(x => EN[x.replace(/ \d+$/, '')] ? EN[x.replace(/ \d+$/, '')] + (x.match(/ \d+$/) || [''])[0] : x).join(' & ')}`],
  [/^Chặng (\d+): (.+)$/, (m, a, r) => `Stage ${a}: ${trStr(r)}`],
  [/^(\d+)\/(\d+) chặng cấp (.+)$/, '$1/$2 stages of $3'], [/^Bạn ở đây: (.+)$/, (m, r) => 'You are here: ' + trStr(r)],
  [/^Thử cấp (.+)$/, 'Try $1'], [/^(\d+) chặng · (\d+) bài(.*)$/, (m, a, b, r) => `${a} stages · ${b} lessons${r.replace(' · trình độ của bạn', ' · your level').replace(' · đã qua', ' · passed')}`],
  [/^(\d+) chặng(.*)$/, (m, a, r) => `${a} stages${r.replace(' · Bạn bắt đầu ở đây', ' · You start here').replace(' · có thể bỏ qua', ' · can skip')}`],
  [/^(\d+)\/(\d+) mục$/, '$1/$2 items'], [/^(\d+)\/(\d+) mục · (\d+) bài, 1 bài phát âm, 1 ôn tập$/, '$1/$2 items · $3 lessons, 1 pronunciation, 1 review'],
  [/^Ôn (\d+) ngày liên tiếp$/, 'Reviewed $1 days in a row'], [/^Ôn (\d+) cụm ngay$/, 'Review $1 phrases now'], [/^(\d+) phút đọc$/, '$1 min read'], [/^(\d+) giây đọc$/, '$1 sec read'],
  [/^Nguồn: (.+)$/, 'Source: $1'], [/^Vài bài đầu của (.+)$/, 'First lessons of $1'], [/^Thay cho “(.+)”\. Bài gợi ý cùng chặng hoặc cùng trình độ\.$/, 'Instead of “$1”. Suggestions from the same stage or level.'],
  [/^(Chủ Nhật|Thứ Hai|Thứ Ba|Thứ Tư|Thứ Năm|Thứ Sáu|Thứ Bảy), (\d+\/\d+\/\d+)$/, (m, d, x) => `${({ 'Chủ Nhật': 'Sunday', 'Thứ Hai': 'Monday', 'Thứ Ba': 'Tuesday', 'Thứ Tư': 'Wednesday', 'Thứ Năm': 'Thursday', 'Thứ Sáu': 'Friday', 'Thứ Bảy': 'Saturday' })[d]}, ${x}`],
  [/^(.+) · (Hôm nay|Hôm qua)$/, (m, a, b) => `${EN[a] || a} · ${b === 'Hôm nay' ? 'Today' : 'Yesterday'}`],
  [/^Bài cấp (.+), cao hơn trình độ hiện tại của bạn\. .*$/, 'A $1 lesson, above your current level. Give it a try: turn on translation and listen at 0.75x if it feels hard. Your level does not change.'],
  [/^Chặng này thuộc cấp (.+), cao hơn trình độ hiện tại\. .*$/, 'This stage is $1, above your current level. You can still try it; if it feels hard, turn on translation and listen at 0.75x. Your level does not change.'],
  [/^Bạn có thể xem và học thử các bài cấp (.+) mà không đổi trình độ\. .*$/, 'You can preview and try $1 lessons without changing your level. They are faster and longer; listen at 0.75x and turn on translation if needed.']
]);

i18nAdd({ 'Gia đình': 'Family', 'Tiền bạc': 'Money', 'Suy ngẫm': 'Reflections', 'Nhân sự': 'HR', 'Công nghệ, AI': 'Tech, AI', 'Ăn uống': 'Food', 'Họp hành': 'Meetings', 'Email': 'Email', 'Mua sắm': 'Shopping', 'Tình bạn': 'Friendship', 'Thuyết trình': 'Presenting', 'Đàm phán': 'Negotiation', 'Bắt chuyện': 'Small talk', 'Khám bệnh': 'At the doctor', 'Ngân hàng': 'Banking', 'Động lực': 'Motivation', 'Sản phẩm': 'Product', 'Góp ý': 'Feedback', 'Phỏng vấn': 'Interviews', 'Văn phòng': 'Office', 'Làm quen': 'Introductions', 'Âm nhạc': 'Music', 'Hằng ngày': 'Daily life', 'Bạn bè': 'Friends', 'Thời tiết': 'Weather', 'Thành phố': 'City', 'Học tập': 'Learning', 'Họp nhanh': 'Stand-ups', 'Quyết định': 'Decisions', 'Nhà ở': 'Housing', 'Hàng xóm': 'Neighbours', 'Dân ca': 'Folk songs', 'Sự nghiệp': 'Career', 'Sống khoẻ': 'Wellbeing' }, [
  [/^(.+?)( (?:II|III|IV|V))?$/, (m, a, n) => { const parts = a.split(' & '); const tr = parts.map(x => EN[x]); return tr.every(Boolean) ? tr.join(' & ') + (n || '') : m; }]
]);
/* Phim */
i18nAdd({ 'Phim ngắn': 'Short films', 'Phim hoạt hình': 'Animated films', 'Mỗi phim 4 đến 5 phút': 'Original animated shorts, 6 scenes each', 'Xem tất cả': 'See all',
  'Kịch bản': 'Script', 'Xem phim': 'Watch', 'Cảnh': 'Scene', 'Nhân vật': 'Cast', 'Phụ đề tiếng Anh': 'English subtitles', 'Bản dịch tiếng Việt': 'Vietnamese translation', 'Chọn cảnh': 'Choose a scene',
  'Phụ đề đang tắt. Bật EN hoặc VI để xem lời thoại.': 'Subtitles are off. Turn on EN or VI to read the lines.', 'Bài học': 'Lessons', 'Đã xem': 'Watched', 'Đang xem': 'Watching',
  'Không có phim phù hợp': 'No matching films', 'Hài': 'Comedy', 'Hoạt hình hài': 'Animated comedy', 'Hoạt hình đời thường': 'Slice of life', 'Hài ấm áp': 'Warm comedy', 'Hài công sở': 'Magical office comedy',
  'Hoạt hình kỳ ảo': 'Fantasy', 'Hài nhẹ nhàng': 'Gentle comedy', 'Bí ẩn': 'Mystery', 'Phiêu lưu': 'Adventure', 'Hài công sở': 'Office comedy', 'Hành động': 'Action thriller', 'Trộm và cảnh sát': 'Heist',
  'Chuyện toà soạn': 'Newsroom drama', 'Khoa học viễn tưởng': 'Sci-fi' }, [
  [/^(\d+) phim$/, '$1 films'], [/^(\d+) cảnh$/, '$1 scenes'], [/^Cảnh (\d+)\/(\d+)$/, 'Scene $1/$2'], [/^Cảnh (\d+)$/, 'Scene $1'], [/^Cảnh (\d+): (.*)$/, 'Scene $1: $2'], [/^Cảnh (\d+) · (.*)$/, 'Scene $1 · $2'], [/^Phim: (.*)$/, 'Film: $1'],
  [/^(\d+) phim, mỗi phim 4 đến 5 phút$/, '$1 films, 4 to 5 minutes each']
]);

/* ================= onboarding v3: chào → ngôn ngữ → tên → trình độ → mục tiêu + phút → lộ trình =================
   Hàm cùng tên ở đây đè bản cũ trong e-round2.js. Cần: PACKS, P, TARGET, switchTarget (a1-packs.js); tranh art/hello.svg do build.py nhúng vào.
   #/welcome/0 chào · 1 ngôn ngữ · 2 tên · 3 trình độ · 4 mục tiêu · 5 sẵn sàng · skip = lưu mặc định rồi vào app */
const ART_HELLO = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 -50 400 360\" aria-hidden=\"true\">\n<defs>\n<filter id=\"hoInk\" x=\"-5%\" y=\"-5%\" width=\"110%\" height=\"110%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"2\" seed=\"4\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"2.2\"/></filter>\n<filter id=\"hoWash\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.018\" numOctaves=\"3\" seed=\"9\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"13\"/><feGaussianBlur stdDeviation=\"1.4\"/></filter>\n</defs>\n<g filter=\"url(#hoWash)\" opacity=\".5\">\n<g class=\"sky\"><path d=\"M34 30 q58 -14 120 0 q8 30 0 62 q-60 12 -120 0 q-10 -32 0 -62z\" fill=\"#8FB3C9\"/>\n<path d=\"M250 20 q52 -12 108 0 q10 34 0 66 q-54 12 -108 0 q-10 -34 0 -66z\" fill=\"#D98C7A\"/>\n<path d=\"M168 -40 q30 -8 58 0 q6 18 0 36 q-30 8 -58 0 q-6 -18 0 -36z\" fill=\"#B7C99A\"/>\n<path d=\"M44 -34 q24 -7 46 0 q5 14 0 28 q-24 7 -46 0 q-5 -14 0 -28z\" fill=\"#A99BC4\"/>\n</g>\n<g class=\"mid\"><path d=\"M14 288 q186 -14 372 0 l-8 20 q-180 6 -356 0z\" fill=\"#D9CBB0\"/>\n<circle cx=\"203\" cy=\"62\" r=\"19\" fill=\"#F2D48A\" class=\"sky\"/></g>\n</g>\n<g filter=\"url(#hoInk)\" fill=\"none\" stroke=\"#25221E\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n<g class=\"sky\"><!-- bubbles -->\n<path d=\"M44 24 h98 a15 15 0 0 1 15 15 v38 a15 15 0 0 1 -15 15 h-20 l-1 11 l-18 -11 h-59 a15 15 0 0 1 -15 -15 v-38 a15 15 0 0 1 15 -15z\"/>\n<path d=\"M258 14 h92 a15 15 0 0 1 15 15 v44 a15 15 0 0 1 -15 15 h-45 l-17 10 l0 -10 h-30 a15 15 0 0 1 -15 -15 v-44 a15 15 0 0 1 15 -15z\"/>\n<path d=\"M203 32 v-9 M224 41 l6 -6 M182 41 l-6 -6 M229 62 h6 M171 62 h6\" stroke-width=\"1.8\"/>\n<circle cx=\"203\" cy=\"62\" r=\"18\" stroke-width=\"1.9\"/>\n<path d=\"M172 -42 h48 a10 10 0 0 1 10 10 v20 a10 10 0 0 1 -10 10 h-15 l-10 9 l-1 -9 h-22 a10 10 0 0 1 -10 -10 v-20 a10 10 0 0 1 10 -10z M48 -36 h36 a9 9 0 0 1 9 9 v14 a9 9 0 0 1 -9 9 h-10 l-9 8 l0 -8 h-17 a9 9 0 0 1 -9 -9 v-14 a9 9 0 0 1 9 -9z\" stroke-width=\"1.8\"/>\n<path d=\"M318 -26 q8 -6 14 0 q6 -6 14 0 M352 -38 q6 -5 11 0 q5 -5 11 0\" stroke-width=\"1.6\"/>\n</g>\n<!-- woman -->\n<path d=\"M82 152 C76 98 162 96 160 150 C160 172 168 194 158 212 Q120 222 84 212 C74 194 84 172 82 152z\" fill=\"#5A4E45\"/>\n<path d=\"M107 180 v24 q12 14 25 0 v-24z\" fill=\"#F0D3B6\"/>\n<path d=\"M54 298 C54 248 66 218 106 202 q14 15 28 0 C166 212 180 246 182 298z\" fill=\"#F3D29F\"/>\n<path d=\"M94 146 C92 116 150 114 151 146 C152 168 142 189 124 190 C106 189 95 168 94 146z\" fill=\"#F7E0C8\"/>\n<path d=\"M91 158 C84 112 122 102 138 112 C154 116 157 136 152 154 C149 142 142 133 134 129 C124 141 106 146 97 147 C95 151 94 155 91 158z\" fill=\"#5A4E45\"/>\n<path d=\"M113 147 q5 -4 10 -1 M134 146 q5 -3 9 1\" stroke-width=\"1.7\"/>\n<path d=\"M119 154 v2.4 M138 154 v2.4\" stroke-width=\"3.4\"/>\n<path d=\"M130 156 q5 7 -1 9\" stroke-width=\"1.6\"/>\n<path d=\"M118 171 q9 5 18 -1 q-1 11 -9 11 q-8 0 -9 -10z\" fill=\"#D98C7A\" stroke-width=\"1.7\"/>\n<path d=\"M88 146 C84 90 160 88 156 143\" stroke-width=\"4.2\"/>\n<rect x=\"80\" y=\"141\" width=\"15\" height=\"28\" rx=\"7\" fill=\"#F2D48A\"/>\n<path d=\"M153 142 q8 1 8 12 q0 11 -8 12\" fill=\"#F2D48A\"/>\n<path d=\"M104 204 q15 22 31 -1\" stroke-width=\"1.8\"/>\n<path d=\"M76 298 q0 -28 8 -44\" stroke-width=\"1.9\"/>\n<path d=\"M148 226 C164 238 172 250 180 254 C184 247 187 240 189 232 L206 239 C203 256 196 280 180 281 C164 281 148 268 138 254\" fill=\"#F3D29F\"/>\n<path d=\"M189 232 C185 221 188 208 193 203 C197 201 199 205 198 212 C202 202 208 197 211 200 C213 203 210 209 208 214 C213 208 218 209 217 213 C216 224 211 233 206 239z\" fill=\"#F7E0C8\" stroke-width=\"2\"/>\n<!-- man -->\n<g class=\"mid\">\n<path d=\"M270 178 v26 q13 13 26 0 v-26z\" fill=\"#F0D3B6\"/>\n<path d=\"M222 298 C222 246 238 214 268 202 l16 16 l14 -16 C334 212 348 246 350 298z\" fill=\"#BFD3DF\"/>\n<path d=\"M255 144 C254 112 312 112 312 146 C312 170 300 191 282 191 C265 190 256 168 255 144z\" fill=\"#F7E0C8\"/>\n<path d=\"M312 150 q9 -4 8 6 q-1 9 -10 8\" fill=\"#F7E0C8\" stroke-width=\"2\"/>\n<path d=\"M254 138 C246 108 274 98 290 104 C312 100 322 124 313 150 C309 146 309 138 306 132 C290 134 272 130 264 124 C262 130 258 134 254 138z\" fill=\"#8A7360\"/>\n<circle cx=\"267\" cy=\"153\" r=\"9\" stroke-width=\"1.9\"/><circle cx=\"290\" cy=\"153\" r=\"9\" stroke-width=\"1.9\"/>\n<path d=\"M276 152 q2 -2 5 0 M299 151 l12 -2\" stroke-width=\"1.8\"/>\n<path d=\"M266 152 v2.4 M289 152 v2.4\" stroke-width=\"3.2\"/>\n<path d=\"M261 140 q5 -4 10 -1 M285 139 q6 -3 11 1 M276 158 q-6 7 1 9\" stroke-width=\"1.7\"/>\n<path d=\"M269 176 q9 6 19 -2\" stroke-width=\"2\"/>\n<path d=\"M268 202 l-6 16 l18 14 l4 -14 M298 202 l8 16 l-20 14 M283 234 v64\" stroke-width=\"1.8\"/>\n<path d=\"M326 298 q2 -26 -6 -44\" stroke-width=\"1.9\"/>\n<path d=\"M238 230 C226 246 222 264 232 280 C244 288 262 284 276 282\" stroke-width=\"2\"/>\n</g>\n<!-- table, cups -->\n<path d=\"M12 298 Q200 291 388 299\" stroke-width=\"2.6\"/>\n<g class=\"mid\"><path d=\"M199 270 h26 l-3 25 h-20z M225 275 q10 0 7 9 q-2 5 -9 4\" fill=\"#EBC4BA\" stroke-width=\"2\"/>\n<path d=\"M208 262 q-4 -5 0 -9 q4 -4 0 -9 M218 262 q-4 -5 0 -9\" stroke-width=\"1.5\"/>\n</g>\n<path d=\"M366 296 v-30 M366 280 q-15 -5 -13 -21 q14 4 13 21 M366 272 q13 -6 11 -21 q-13 5 -11 21\" fill=\"#DAE4CB\" stroke-width=\"1.9\"/>\n<path d=\"M354 284 h24 l-3 13 h-18z\" fill=\"#F3D29F\" stroke-width=\"2\"/>\n</g>\n<g class=\"sky\" font-family=\"'Be Vietnam Pro','Noto Sans SC','PingFang SC',system-ui,sans-serif\" font-weight=\"600\" text-anchor=\"middle\" fill=\"#25221E\">\n<text x=\"93\" y=\"73\" font-size=\"42\">Aa</text><text x=\"304\" y=\"68\" font-size=\"46\" lang=\"zh\">\u4f60</text><text x=\"196\" y=\"-14\" font-size=\"21\" lang=\"ko\">\ud55c</text><text x=\"66\" y=\"-12\" font-size=\"17\">\u00d1\u00f1</text>\n</g>\n</svg>";
Object.assign(ICONS, {
  obScore: '<path d="M18.9 7.2A8.5 8.5 0 1 0 20.5 12"/><path d="M8.2 12.2l2.9 2.9 5.4-6"/>' + acc(18.9, 7.2),
  obAgain: '<path d="M4.5 9.5A8 8 0 0 1 18.6 7.6M19.5 14.5A8 8 0 0 1 5.4 16.4"/><path d="M19 3.8v4h-4M5 20.2v-4h4"/>' + acc(12, 12)
});
const OB_LAST = 4, OB_READY = 5;
const OB_FEATS = [['headphones', 'Nghe', 1], ['mic', 'Nói theo', 2], ['obScore', 'Chấm điểm', 3], ['obAgain', 'Ôn lại', 4], ['news', 'Đọc tin', 5]];
const OB_GOALS = [['work', 'work', 'Công việc', 1], ['travel', 'travel', 'Du lịch', 3], ['news', 'news', 'Tin tức', 4], ['pron', 'pron', 'Phát âm', 2]];
const OB_MINS = [10, 15, 20, 30];
/* câu mẫu (bậc "Chưa biết gì" không có câu): người học tự thấy mình hiểu tới đâu, không phải đoán theo tên bậc. Gói mới có thể khai `sample` ngay trong levels */
const OB_SAMPLES = {
  en: { L1: 'I drink coffee every day.', L2: 'We went to the beach last week.', L3: 'I’ve worked here for years.', L4: 'The meeting got moved up.', L5: 'That’s easier said than done.', L6: 'I wouldn’t read too much into it.' },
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
    OB.level = ST.onboarded ? ST.profile.level : null; OB.target = TARGET;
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
      <h1>Xong rồi${nm ? `, <span data-c>${nm}</span>` : ''}</h1>
      <p class="ob-sub">${obClock(ST.schedule.minutesPerDay)}<span>${ST.schedule.minutesPerDay} phút mỗi ngày</span></p>
      <a class="ob-maplink" href="#/roadmap" aria-label="Xem lộ trình">${obMap()}<span class="link">Xem lộ trình${I('right')}</span></a>
      ${info && info.meta ? `<h2>Bài đầu tiên</h2><a class="ob-first" href="${esc(info.href)}">${thumbHTML(info.meta)}<span><b lang="${TARGET}" data-c>${esc(info.title)}</b><small>${itemMinutes(first)} phút</small></span></a>` : ''}
      <div class="ob-foot">${info ? `<a class="btn lg block" href="${esc(info.href)}">${I('play')}Học bài đầu tiên</a><a class="ob-later" href="#/today">Để sau</a>` : `<a class="btn lg block" href="#/today">Vào học</a>`}</div></div>`;
    return;
  }

  let body = '', next = 'Tiếp tục', off = false;
  if (st === 1) {
    const tongue = (l, t) => `<button class="ob-opt ob-tongue" data-tongue="${l}" aria-pressed="${LANG === l}" lang="${l}"><b data-c>${t}</b>${obTick()}</button>`;
    const packs = Object.values(PACKS), soon = packs.filter(k => !k.ready);
    body = `<h1>Bạn nói</h1><div class="ob-two">${tongue('vi', 'Tiếng Việt')}${tongue('en', 'English')}</div>
      <h2 class="h1">Bạn học</h2><div class="ob-two">${packs.filter(k => k.ready).map(k => `<button class="ob-opt ob-lang" data-learn="${k.code}" aria-pressed="${OB.target === k.code}">
        ${obPic(`<i lang="${k.code}" data-c>${k.glyph}</i>`, k.code === 'zh' ? 3 : 1)}<b lang="${k.code}" data-c>${k.name}</b>${LANG === 'en' && k.code === 'en' ? '' : `<small>${k.name_vi}</small>`}${obTick()}</button>`).join('')}</div>
      ${soon.length ? `<h3>Sắp có</h3><ul class="ob-soon">${soon.map(k => `<li lang="${k.code}" data-c><i>${k.glyph}</i><span>${k.name}</span></li>`).join('')}</ul>` : ''}`;
  } else if (st === 2) {
    body = `<div class="ob-greet"><div class="ob-who">${ART_HELLO.replace(/viewBox="[^"]*"/, 'viewBox="48 90 174 210"')}</div><p class="ob-bub" lang="${TARGET}" data-c><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M22 2L2 15l20 4"/></svg><span id="ob-hello">${esc((OB_HELLO[TARGET] || OB_HELLO.en)(OB.name))}</span></p></div>
      <h1><label for="ob-name">Bạn tên gì?</label></h1>
      <input class="input xl" id="ob-name" maxlength="24" autocomplete="given-name" enterkeyhint="next" placeholder="Tên của bạn" value="${esc(OB.name)}">`;
    next = OB.name ? 'Tiếp tục' : 'Để sau';
  } else if (st === 3) {
    const smp = OB_SAMPLES[TARGET] || {}, tr = OB.test, test = !!D.placement?.shadowing?.length;
    if (!OB.level && P.start === LEVELS[0]) OB.level = P.start; /* tiếng mới: chọn sẵn mục đầu */
    body = `<h1>Bạn hiểu đến câu nào?</h1>
      ${tr ? `<p class="ob-res">${I('check')}<span>Gợi ý cho bạn: <b data-c>${esc(CEFR[tr.level])}</b></span></p>` : ''}
      <div class="ob-levels">${P.levels.map(c => { const s = c.sample || smp[c.level] || ''; return `<button class="ob-opt ob-lvl" data-lvl="${c.level}" aria-pressed="${OB.level === c.level}">
        <span class="ob-lv lv${lvlN(c.level) + 1}" data-c>${esc(CEFR[c.level]).replace(/^(\D+) /, '<small>$1</small>')}</span><span class="ob-ltx">${s ? `<b lang="${TARGET}" data-c>${esc(s)}</b>` : ''}${s ? `<small>${c.name}</small>` : `<b>${c.name}</b>`}</span>${obTick()}</button>`; }).join('')}</div>
      ${test ? `<a class="ob-test" href="#/placement">${I('mic')}<span>Kiểm tra nhanh</span><small>3 phút</small>${I('right')}</a>` : ''}`;
    off = !OB.level;
  } else {
    body = `<h1>Bạn học để làm gì?</h1><div class="ob-goals">${OB_GOALS.map(([id, ic, t, w]) => `<button class="ob-opt ob-goal" data-goal="${id}" aria-pressed="${OB.goals.includes(id)}">${obPic(I(ic), w)}<b>${t}</b>${obTick()}</button>`).join('')}</div>
      <h2 class="h1">Mỗi ngày mấy phút?</h2><div class="ob-mins">${OB_MINS.map(m => `<button class="ob-opt ob-min" data-min="${m}" aria-pressed="${OB.sched.minutesPerDay === m}" aria-label="${m} phút">${obClock(m)}<b>${m}</b></button>`).join('')}</div>`;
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
  ST.onboarded = true; ST.roadmap = null; ST.dayPlan = null; ensureRoadmap(); save({ now: true });
}

function bindOb(V) {
  const nameIn = $('#ob-name'), main = $('.ob-foot .btn', V);
  /* sang tiếng khác: app nạp lại, nên cất tạm những gì đã nhập vào ST để switchTarget mang theo */
  const move = hash => { Object.assign(ST.profile, { name: OB.name || ST.profile.name, goals: OB.goals }); ST.schedule.minutesPerDay = OB.sched.minutesPerDay; switchTarget(OB.target, hash); };
  const next = () => { if (OB.step === 1) move('#/welcome/2'); else location.hash = '#/welcome/' + (OB.step + 1); };
  const press = (sel, on) => $$(sel, V).forEach(b => b.setAttribute('aria-pressed', String(!!on(b.dataset))));
  if (nameIn) {
    if (finePointer()) setTimeout(() => nameIn.focus({ preventScroll: true }), 60);
    nameIn.oninput = () => { OB.name = nameIn.value.trim(); $('#ob-hello').textContent = (OB_HELLO[TARGET] || OB_HELLO.en)(OB.name); main.textContent = OB.name ? 'Tiếp tục' : 'Để sau'; };
    nameIn.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); next(); } };
  }
  V.onclick = e => {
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
  'Bạn tên gì?': 'What’s your name?', 'Bạn hiểu đến câu nào?': 'How far can you follow?', 'Gợi ý cho bạn:': 'Suggested for you:', 'Kiểm tra nhanh': 'Quick test',
  'Nói được chút ít': 'Can get by', 
  'Chưa biết gì': 'Brand new', 'Biết chút ít': 'Know a little', 'Nói được': 'Can hold a chat',
  'Bạn học để làm gì?': 'Why are you learning?', 'Mỗi ngày mấy phút?': 'Minutes a day?',
  'Xong rồi': 'All set', 'Xong rồi,': 'All set,', 'Lộ trình của bạn': 'Your roadmap', 'Bạn ở đây': 'You are here', 'Bài đầu tiên': 'First lesson', 'Vào học': 'Start learning'
}, [[/^(\d+) phút mỗi ngày$/, '$1 minutes a day']]);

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
  const ipaOf = u => { const m = String(u.title || '').match(/\/[^/]{1,9}\//) || String(u.title_vi || '').match(/\/[^/]{1,9}\//); return m ? m[0] : String(u.id).replace(/^[PZ]0?/, ''); };
  const row = u => `<a class="card urow" href="#/pron/${u.id}"><span class="uid">${esc(ipaOf(u))}</span><span><b>${esc(LANG === 'en' ? (u.title || u.title_vi) : (u.title_vi || u.title))}</b><small>${esc(u.goal_vi || u.title || '')}</small></span><span class="row" style="gap:6px">${rec.includes(u.id) ? '<span class="tag gold">Nên học trước</span>' : ''}${ST.pronDone[u.id] ? `<span class="tag ok">${I('check', 'ic-xs')}</span>` : ''}</span></a>`;
  V.innerHTML = `<div class="wrap"><div class="page-h"><h1>Phát âm</h1><span class="small muted">${units.length} bài · ${Object.keys(ST.pronDone).length} đã học${ST.profile.pronScore != null ? ` · Điểm đầu vào ${ST.profile.pronScore}/100` : ''}</span></div>
    ${!units.length ? '<div class="empty"><b>Chưa có bài phát âm</b>Nội dung đang được chuẩn bị.</div>' : ''}
    ${rec.length ? `<div class="card pad" style="margin-bottom:6px"><p class="eyebrow">Từ bài kiểm tra đầu vào</p><p style="margin-top:6px">Cần luyện: ${(ST.profile.weakSounds || []).map(soundVi).join(', ')}.</p></div>` : ''}
    ${PGROUPS.map(g => { const us = units.filter(u => g.test(unitNum(u.id))); return us.length ? `<section class="pgroup"><h2>${g.title}</h2><div class="ulist">${us.map(row).join('')}</div></section>` : ''; }).join('')}
    ${tr.length ? `<section class="pgroup"><h2>Từ hay đọc sai <span class="faint small" style="font-weight:500">${tr.length}</span></h2><div class="card pad" style="padding-top:4px;padding-bottom:4px">${trickyHTML(tr)}</div></section>` : ''}
  </div>`;
  V.onclick = e => { const b = e.target.closest('[data-tw]'); if (b) trickyAudio(+b.dataset.tw); };
}
function trickyHTML(tr) {
  return tr.map((t, i) => `<div class="trick"><span><b>${esc(t.w)}</b><span class="ipa">${esc(t.ipa || '')}</span></span><button class="ib sm" data-tw="${i}" aria-label="Nghe ${esc(t.w)}">${I('spk')}</button><small>${t.wrong_vi ? `Hay đọc sai: <s>${esc(t.wrong_vi)}</s>. ` : ''}${esc(t.note_vi || '')}</small></div>`).join('');
}
function trickyAudio(i) {
  const t = trickyList()[i]; if (!t) return;
  const tm = D.timing.tricky?.heart?.items; if (tm && tm.spans?.[i]) return playClip(tm.file, tm.spans[i][0], tm.spans[i][1], 1);
  sayWord(t.w, 1);
}
function pronClip(u, idx) {
  const tm = D.timing['pron-' + u.id]?.heart?.items;
  if (tm && tm.file && tm.spans?.[idx]) return playClip(tm.file, tm.spans[idx][0], tm.spans[idx][1], 1);
  return null;
}
function viewUnit(V, id) {
  const u = unitById(id);
  if (!u) { V.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:40px"><b>Không tìm thấy bài phát âm</b><a class="link" href="#/pron">Về Phát âm</a></div></div>`; return; }
  const isWords = !P.han && unitNum(u.id) >= 27; const tr = trickyList();
  const passS = u.passage?.en ? (u.passage.en.match(/[^.!?。！？]+[.!?。！？]+/g) || [u.passage.en]).map(x => x.trim()) : [];
  V.innerHTML = `<div class="ubar"><a class="ib" href="#/pron" aria-label="Quay lại" data-back>${I('back')}</a><h2>${esc(LANG === 'en' ? u.title : (u.title_vi || u.title))}</h2></div>
    <div class="wrap narrow"><div class="uhead">
      <div class="row"><span class="tag blue">${esc(u.id)}</span>${recommendedUnits().includes(u.id) ? '<span class="tag gold">Nên học trước</span>' : ''}</div>
      <h1 style="margin-top:8px">${esc(u.title_vi || u.title)}</h1>${u.goal_vi ? `<p class="usum" data-c>${esc(u.goal_vi)}</p>` : ''}</div>
    <div class="sec-h"><h2>Nghe và nói</h2><span class="small muted">Nghe trước, rồi bấm micro</span></div>
    <div class="card pad" style="padding-top:4px;padding-bottom:4px"><div class="items">${u.items.map((it, i) => `<div class="item"><span><span class="t">${esc(it.text)}</span>${it.ipa ? ` <span class="ipa">${esc(it.ipa)}</span>` : ''}${it.note_vi ? `<span class="ipa" style="display:block">${esc(it.note_vi)}</span>` : ''}</span>
      <span class="acts">${ST.pronScores?.[u.id + ':' + i] != null ? scoreChip(ST.pronScores[u.id + ':' + i]) : ''}<button class="ib" data-it="${i}" aria-label="Nghe">${I('spk')}</button><button class="ib" data-sp="${i}" aria-label="Nói và chấm">${I('mic')}</button></span><div class="res-i" id="it-res-${i}"></div></div>`).join('')}</div></div>
    ${passS.length ? `<div class="sec-h"><h2>Luyện câu</h2></div><div class="card pad"><p class="ex-txt" style="font-size:19px">${sentText(u.passage)}</p>${u.passage.vi ? `<p class="muted" style="margin-top:6px">${esc(u.passage.vi)}</p>` : ''}
      <div class="row" style="margin-top:14px"><button class="btn sec" data-pass="play">${I('spk')}Nghe đoạn</button><button class="btn" data-pass="shadow">${I('mic')}Nói theo đoạn này</button></div><div id="pass-drill" style="margin-top:14px"></div></div>` : ''}
    ${u.explain_vi || u.tips_vi.length ? `<details class="card lsec" style="margin:20px 0 0"><summary>${I('bulb', 'faint')}Giải thích chi tiết${I('chev', 'chev')}</summary><div class="body">${u.explain_vi ? `<p class="ex-txt">${esc(u.explain_vi)}</p>` : ''}${u.tips_vi.length ? `<ul class="tips">${u.tips_vi.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div></details>` : ''}
    ${isWords && tr.length ? `<div class="sec-h"><h2>Danh sách từ hay đọc sai</h2></div><div class="card pad" style="padding-top:4px;padding-bottom:4px">${trickyHTML(tr)}</div>` : ''}
    <div class="row" style="margin:24px 0 10px"><button class="btn ${ST.pronDone[u.id] ? 'sec' : ''}" data-done>${I('check')}${ST.pronDone[u.id] ? 'Đã học bài này' : 'Học xong bài này'}</button></div>
  </div>`;
  const passLesson = () => {
    const tm = D.timing['pron-' + u.id]?.heart?.items;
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
    if (d.done !== undefined) { ST.pronDone[u.id] = dayKey(); logDay({ lesson: 'pron-' + u.id }); save(); b.className = 'btn sec'; b.innerHTML = I('check') + 'Đã học bài này'; toast('Đã học xong bài phát âm.'); }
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
      host.innerHTML = `<div class="card fc"><span class="icon-tile review" style="width:56px;aspect-ratio:1">${I('check')}</span><p class="front">Xong ${FC.done} thẻ</p><p class="muted">${FC.good} lần đọc đúng (từ ${MASTER_PCT} điểm). Mỗi cụm cần ${MASTER_READS} lần đúng để vào nhóm Đã thuộc.</p>${opt.doneBtn || ''}</div>`;
      opt.onDone && opt.onDone({ done: FC.done, good: FC.good });
      return;
    }
    const c = ST.notebook[FC.ids[FC.i]]; const r = FC.res;
    const src = D.byId[c.lessonId];
    host.innerHTML = `<div class="fc-wrap"><div class="sh-top"><span class="count">Thẻ ${FC.i + 1}/${FC.ids.length}</span><div class="sh-dots">${FC.ids.map((_, j) => `<i class="${j < FC.i ? 'hi' : j === FC.i ? 'cur' : ''}"></i>`).join('')}</div></div>
      <div class="card fc">
        <p class="eyebrow">${c.retired ? 'Cụm đã thuộc' : `Nói cụm ${P.lang_vi} có nghĩa`}</p>
        <p class="front">${esc(c.vi || '…')}</p>
        ${c.ctx ? `<p class="ex" style="font-size:16px">${blankCtx(c.ctx, c.w)}</p>` : ''}
        ${FC.flipped ? `<div style="border-top:1px solid var(--line);width:100%;padding-top:14px;margin-top:4px;display:flex;flex-direction:column;align-items:center;gap:8px">
            <div class="row" style="justify-content:center"><span class="ans">${esc(c.w)}</span><button class="ib" data-f="say" aria-label="Nghe">${I('spk')}</button></div>
            ${c.ipa ? `<p class="ipa">${esc(c.ipa)}</p>` : ''}${c.note ? `<p class="small muted" style="max-width:440px">${esc(c.note)}</p>` : ''}
            ${c.example ? `<p class="ex">${esc(c.example)} <button class="ib sm" data-f="ex" aria-label="Nghe ví dụ">${I('spk')}</button></p>` : ''}
            ${src ? `<p class="small faint">Từ bài: ${esc(src.title)}</p>` : ''}</div>` : ''}
        <div id="fc-res" style="width:100%;text-align:left">${r ? resMini(r) : ''}</div>
        ${!FC.flipped ? `<div class="row wrapx" style="justify-content:center;margin-top:6px"><button class="btn" data-f="speak">${I('mic')}Nói</button><button class="btn sec" data-f="flip">Lật thẻ</button></div>` : ''}
      </div>
      ${FC.flipped ? `<div class="fc-acts"><button class="btn forgot" data-q="forgot">Quên<small>${intervalLabel(c, 'forgot')}</small></button><button class="btn vague" data-q="vague">Hơi nhớ<small>${intervalLabel(c, 'vague')}</small></button><button class="btn clear" data-q="clear" ${r && r.pct >= MASTER_PCT ? 'style="box-shadow:0 0 0 2px var(--ok)"' : ''}>Nhớ rõ<small>${intervalLabel(c, 'clear')}</small></button></div>` : ''}
      <p class="fc-prog small muted">${c.retired ? 'Đã thuộc' : `Đã nói đúng ${c.correct || 0}/${MASTER_READS} lần`}</p></div>`;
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
  if (kind === 'daily') { cards = due.slice(0, 20); title = 'Ôn cụm từ hôm nay'; }
  else if (kind === 'weak') { sents = weakSentences().slice(0, 12); title = 'Luyện câu điểm thấp'; }
  else if (kind === 'resurface') {
    const round = (ST.resurfaceRounds || 0) + 1;
    cards = uniq([...sampleRetired(8, round), ...due.slice(0, 4)]);
    sents = weakSentences().slice(0, 6); title = 'Ôn tổng hợp'; sub = 'Trộn cụm cũ và cụm mới';
  } else if (kind === 'levelup') {
    const from = ST.pendingLevelUp?.from || LEVELS[Math.max(0, lvlN(ST.profile.level) - 1)];
    cards = shuffle(all.filter(c => c.level === from).map(c => c.id)).slice(0, 10);
    sents = weakSentences(id => D.byId[id]?.level === from).slice(0, 8);
    if (sents.length < 4) {
      const extra = [];
      for (const [id, p] of Object.entries(ST.progress)) if (D.byId[id]?.level === from) for (const [gi, s] of Object.entries(p.sentences || {})) extra.push({ lessonId: id, gi: +gi, best: s.best ?? 0, wrong: s.wrongWords || [] });
      sents = uniq([...sents, ...extra.sort((a, b) => a.best - b.best)]).slice(0, 6);
    }
    title = `Ôn cuối cấp · ${CEFR[from]}`; sub = 'Câu còn yếu và cụm từ của cấp trước';
  } else {
    const prev = done.slice(-3);
    const fromPrev = all.filter(c => prev.includes(c.lessonId) && !c.retired && !due.includes(c.id)).map(c => c.id).slice(0, 6);
    cards = uniq([...due.slice(0, 12), ...fromPrev, ...sampleRetired(3, ST.resurfaceRounds || 0)]);
    sents = weakSentences(id => prev.includes(id)).slice(0, 8);
    if (sents.length < 4) sents = uniq([...sents, ...weakSentences()]).slice(0, 8);
    title = 'Ôn tập tổng hợp'; sub = prev.length ? 'Từ những bài vừa học' : '';
  }
  return { kind, title, sub, cards: shuffle(cards), sents };
}
async function virtualLesson(sents) {
  const L = { id: 'review', title: 'Ôn tập', parts: [{ id: 'p1', sentences: [] }], phrases: [], speakers: [] };
  for (const x of sents) {
    const src = await getLesson(x.lessonId); if (!src) continue;
    const s = src.flat[x.gi]; if (!s) continue;
    const vs = lessonVoices(src); const v = vs.includes(prefs().voice) ? prefs().voice : vs[0];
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
  const head = (cur) => `<div class="ubar"><a class="ib" href="#/notebook" aria-label="Quay lại" data-back>${I('back')}</a><h2>${esc(plan.title)}</h2></div><div class="page-h" style="padding-bottom:6px">${plan.sub ? `<p class="muted small">${esc(plan.sub)}</p>` : ''}</div>
    <div class="row" style="margin-bottom:16px;gap:6px">${steps.map((s, i) => `<span class="tag ${s === cur ? 'blue' : i < steps.indexOf(cur) || cur === 'done' ? 'ok' : ''}">${i + 1}. ${s === 'cards' ? `Cụm từ (${plan.cards.length})` : `Câu (${plan.sents.length})`}</span>`).join('')}</div>`;
  const finish = () => {
    if (itemId) ST.reviewDone[itemId] = dayKey();
    if (kind === 'resurface') { ST.lastResurface = Math.floor(lessonsDone().length / 5) * 5; ST.resurfaceRounds = (ST.resurfaceRounds || 0) + 1; }
    if (kind === 'levelup') ST.pendingLevelUp = null;
    logDay({ lesson: 'review' }); save();
  };
  if (!steps.length) {
    V.innerHTML = `<div class="wrap narrow">${head('')}<div class="empty"><b>Chưa có gì để ôn</b>Học xong một bài là có cụm từ để ôn.</div></div>`;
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
      doneBtn: steps.includes('sents') ? `<button class="btn" id="rv-next">Sang phần nói câu${I('right')}</button>` : `<a class="btn" href="#/today">Về Hôm nay</a>`,
      onDone: () => { if (!steps.includes('sents')) finish(); const nb = $('#rv-next'); if (nb) nb.onclick = runSents; }
    });
  } else runSents();
}

/* ================= Notebook ================= */
function viewNotebook(V, seg) {
  const tab = ['phrases', 'sentences', 'review'].includes(seg[0]) ? seg[0] : 'phrases';
  const cs = cardStats();
  V.innerHTML = `<div class="wrap narrow"><div class="page-h"><h1>Sổ tay</h1></div>
    <div class="nstats"><div class="card"><b>${cs.active}</b><small>Đang học</small></div><div class="card"><b>${cs.due}</b><small>Cần ôn</small></div><div class="card"><b>${cs.retired}</b><small>Đã thuộc</small></div></div>
    <div class="seg ntabs" role="tablist" style="display:flex;max-width:520px"><a role="tab" class="segbtn" href="#/notebook/phrases" aria-selected="${tab === 'phrases'}">Cụm từ</a><a role="tab" class="segbtn" href="#/notebook/sentences" aria-selected="${tab === 'sentences'}">Câu cần luyện</a><a role="tab" class="segbtn" href="#/notebook/review" aria-selected="${tab === 'review'}">Ôn cụm từ${cs.due ? ` <span class="badge">${cs.due}</span>` : ''}</a></div>
    <div id="nb"></div></div>`;
  const nb = $('#nb');
  if (tab === 'phrases') {
    const by = ST.nbSort || 'date';
    const cards = cardsAll().sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    const row = c => `<div class="nrow"><span class="w">${esc(c.w)}</span><span class="m">${esc(c.vi)}</span><span class="src">${by === 'date' ? esc(D.byId[c.lessonId]?.title || '') + ' · ' : ''}${new Date(c.savedAt || Date.now()).toLocaleDateString('vi-VN')} · ${c.retired ? '<b style="color:var(--ok)">Đã thuộc</b>' : `${c.correct || 0}/${MASTER_READS} lần đúng`}</span>
      <span class="acts"><button class="ib sm" data-cs="${esc(c.id)}" aria-label="Nghe">${I('spk')}</button><button class="ib sm" data-cm="${esc(c.id)}" aria-label="Thêm">${I('more')}</button></span></div>`;
    let body;
    if (!cards.length) body = `<div class="empty"><b>Chưa có cụm từ nào</b>Bấm vào chữ gạch chân trong bài để lưu. Học xong bài nào, cụm từ của bài đó tự vào đây.</div>`;
    else if (by === 'lesson') { const g = {}; cards.forEach(c => (g[c.lessonId] = g[c.lessonId] || []).push(c)); body = Object.entries(g).map(([lid, cs2]) => `<p class="eyebrow" style="margin:18px 0 6px">${esc(D.byId[lid]?.title || lid)}</p><div class="card">${cs2.map(row).join('')}</div>`).join(''); }
    else body = `<div class="card">${cards.map(row).join('')}</div>`;
    nb.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="sortbtn" data-sortmenu>Sắp xếp: ${by === 'date' ? 'Ngày lưu' : 'Theo bài'}${I('chev', 'ic-s')}</button><span class="spacer"></span><span class="small muted">${cards.length} cụm</span></div>${body}`;
  } else if (tab === 'sentences') {
    const ws = weakSentences();
    nb.innerHTML = ws.length ? `<div class="row" style="margin-bottom:12px"><span class="small muted">${ws.length} câu dưới 70 điểm hoặc đã lưu</span><span class="spacer"></span><a class="btn sm" href="#/review/weak">${I('mic')}Luyện tất cả</a></div><div class="card" id="ws-list">${ws.map((w, i) => `<a class="nrow" href="#/lesson/${encodeURIComponent(w.lessonId)}?m=sentence&s=${w.gi}" style="text-decoration:none;color:inherit"><span class="w" style="font-weight:400" data-wsi="${i}">…</span><span class="src">${esc(D.byId[w.lessonId]?.title || w.lessonId)}${w.wrong.length ? ' · từ cần luyện: ' + esc(w.wrong.slice(0, 4).join(', ')) : ''}</span><span class="acts">${scoreChip(w.best)}${I('right', 'faint')}</span></a>`).join('')}</div>`
      : `<div class="empty"><b>Chưa có câu nào cần luyện</b>Câu dưới 70 điểm sẽ nằm ở đây.</div>`;
    ws.forEach(async (w, i) => { const L = await getLesson(w.lessonId); const el = $(`[data-wsi="${i}"]`); if (el && L) el.textContent = L.flat[w.gi]?.en || ''; });
  } else {
    const t = dayKey(); const due = cardsAll().filter(c => !c.retired && (c.srs?.due || t) <= t);
    if (ST.nbReviewing && due.length) { renderFlash(nb, due.map(c => c.id).slice(0, 20), { onDone: () => { ST.nbReviewing = false; } }); }
    else nb.innerHTML = `<div class="card pad stack" style="text-align:center;align-items:center;padding:32px 20px"><span class="icon-tile review" style="width:56px;aspect-ratio:1">${I('cards')}</span>
      <p style="font-size:18px;font-weight:600">${due.length ? `${due.length} thẻ cần ôn hôm nay` : 'Không có thẻ cần ôn hôm nay'}</p>
      <p class="muted small" style="max-width:420px">Mặt trước là nghĩa tiếng Việt. Bạn nói cụm ${P.lang_vi}, máy chấm; từ ${MASTER_PCT} điểm tính là một lần đọc đúng. ${MASTER_READS} lần đúng thì thẻ vào nhóm Đã thuộc và chỉ quay lại trong các buổi ôn tổng hợp.</p>
      <div class="row wrapx" style="justify-content:center">${due.length ? `<button class="btn lg" data-rv="start">${I('cards')}Bắt đầu ôn</button>` : ''}${cs.retired ? `<a class="btn sec" href="#/review/resurface">${I('sparkle')}Gặp lại thẻ đã thuộc</a>` : ''}${lessonsDone().length ? `<a class="btn ghost" href="#/review/mix">Ôn tổng hợp các bài trước</a>` : ''}</div></div>`;
  }
  V.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sort) { ST.nbSort = d.sort; save(); viewNotebook(V, seg); }
    if (d.cs) cardAudio(ST.notebook[d.cs], 'w');
    if (d.sortmenu !== undefined) { const box = openPop(b, `<p class="ph">Sắp xếp</p><button class="opt" aria-checked="${(ST.nbSort || 'date') === 'date'}" data-sort="date">Ngày lưu</button><button class="opt" aria-checked="${ST.nbSort === 'lesson'}" data-sort="lesson">Theo bài</button>`, { below: true }); box.onclick = ev => { const o = ev.target.closest('[data-sort]'); if (!o) return; ST.nbSort = o.dataset.sort; save(); closeLayer(); viewNotebook(V, seg); }; return; }
    if (d.cm) { const id = d.cm; const box = openPop(b, `<button class="opt" data-del style="color:var(--bad)">${I('trash', 'ic-s')}Xoá khỏi sổ</button>`, { below: true }); box.onclick = ev => { if (!ev.target.closest('[data-del]')) return; closeLayer(); const keep = ST.notebook[id]; delete ST.notebook[id]; save(); viewNotebook(V, seg); undoToast('Đã xoá khỏi Sổ tay.', () => { ST.notebook[id] = keep; save(); viewNotebook(V, seg); }); }; return; }
    if (d.rv === 'start') { ST.nbReviewing = true; viewNotebook(V, seg); }
  };
}

function exportData() {
  const data = { app: 'VocabGo Shadowing', version: 2, exportedAt: new Date().toISOString(), state: ST };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `vocabgo-${dayKey()}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('Đã xuất file dữ liệu.');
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
    const body = `Hôm nay bạn chưa học. ${s.minutesPerDay} phút là đủ giữ chuỗi ${streak()} ngày.`;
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
    if (s.exists) { const r = s.data(); if (r && (r.updatedAt || 0) > (ST.updatedAt || 0)) { ST = deepMerge(defaults(), r); LS.set(KEY, ST); return true; } }
    save({ now: true });
  } catch { remoteDoc = null; }
  return false;
}
async function boot() {
  LANG = prefs().lang === 'en' ? 'en' : 'vi'; document.documentElement.lang = LANG; applyTheme(); applyPy();
  try { i18nObs.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch { }
  if (!LS.get(KEY)) { const fromIdb = await IDB.get('state' + KSUF); if (fromIdb && fromIdb.profile) ST = deepMerge(defaults(), fromIdb); }
  await Promise.all([loadData(), platform.init()]);
  if (ST.onboarded) ensureRoadmap();
  addEventListener('hashchange', route);
  route();
  if (platform.inClaude) { const changed = await syncRemote(); if (changed) { LANG = prefs().lang === 'en' ? 'en' : 'vi'; applyTheme(); ensureRoadmap(); route(); } }
  /* active learning time */
  let lastInput = Date.now(), ticks = 0;
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !['lesson', 'review', 'pron', 'notebook', 'news', 'placement'].includes(VIEW)) return;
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
window.VG = { ICONS, I, markSVG, THEMES, version: '2.1', debug: () => ({ LV, ST, PL, AUD, D }) };
if (window.__VG_DS) return;
boot();
})();
