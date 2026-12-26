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
    labels: { L1: 'A1', L2: 'A2', L3: 'B1', L4: 'B2', L5: 'C1', L6: 'C2' }, voices: ['heart', 'michael', 'fenrir', 'emma'],
    level_names: { L1: 'Mới bắt đầu', L2: 'Sơ cấp', L3: 'Trung cấp', L4: 'Trung cao cấp', L5: 'Cao cấp', L6: 'Thành thạo' },
    levels: [
      { level: 'L1' }, { level: 'L2' }, { level: 'L3' }, { level: 'L4' }, { level: 'L5' }] },
  zh: { code: 'zh', name: '中文', name_vi: 'Tiếng Trung', lang_vi: 'tiếng Trung', glyph: '你', ready: true, base: 'lang/zh/', sr: 'zh-CN', tts: 'zh', news: false, start: 'L1', han: true,
    labels: { L1: 'HSK 1', L2: 'HSK 2', L3: 'HSK 3', L4: 'HSK 4' }, voices: ['heart'],
    level_names: { L1: 'Mới bắt đầu', L2: 'Sơ cấp', L3: 'Sơ trung cấp', L4: 'Trung cấp' },
    voice_meta: { heart: { name: 'Giọng nữ', desc: 'Tiếng phổ thông' } },
    levels: [
      { level: 'L1', none: 'Chưa học bao giờ' }, { level: 'L2' }, { level: 'L3' }, { level: 'L4' }],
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
function switchTarget(code, hash = '#/welcome/2', stay) { /* stay: đang xem lại màn mở đầu, đi tiếp các bước chứ không về Hôm nay */
  if (!PACKS[code]?.ready) return;
  if (code === TARGET) { location.hash = hash; return; }
  try {
    const k = 'vg2.state' + (code === 'en' ? '' : '.' + code);
    let other = null; try { other = JSON.parse(localStorage.getItem(k)); } catch { }
    if (!other) { const u = { ...ST.profile.uiPrefs, voice: 'heart' }; other = { v: 2, updatedAt: 0, profile: { name: ST.profile.name, goals: ST.profile.goals, level: PACKS[code].start, uiPrefs: u }, schedule: ST.schedule }; }
    else { other.profile = { ...other.profile, name: ST.profile.name }; Object.assign(other.profile.uiPrefs || {}, { theme: prefs().theme, lang: prefs().lang }); }
    localStorage.setItem(k, JSON.stringify(other)); localStorage.setItem('vg2.target', code);
    history.replaceState(null, '', location.pathname + location.search + (other.onboarded && !stay ? '#/today' : hash)); location.reload();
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
    h += is ? `<ruby>${c}<rt>${esc(p || '')}</rt></ruby>` : esc(c);
  }
  return h;
}
/* text of a sentence for display (plain in alphabetic languages, with pinyin in Chinese) */
const sentText = (s, a, b) => P.han ? hanHTML(s.en, s.py, a, b) : esc(a == null ? s.en : s.en.slice(a, b));
const nWords = t => P.han ? (String(t).match(/[\u3400-\u9fff]/g) || []).length / 1.6 : String(t).split(/\s+/).length;
const wordJoin = P.han ? '' : ' ';
/* ================= tên chặng lộ trình =================
   Khóa: `${cấp}-${số chặng}` như trong buildRoadmap. vi và en tối đa 24 ký tự, để hiện đủ trên điện thoại.
   build.py nạp phần "stages" của review2/names.json vào đây (nếu có). Thiếu khóa nào thì app dùng tên ghép từ chủ đề. */
const STAGE_NAMES = Object.assign({ en: {}, zh: {} }, {"en": {"L1-1": {"vi": "Chào hỏi và gọi cà phê", "en": "Say Hello, Order Coffee"}, "L1-2": {"vi": "Giới thiệu gia đình", "en": "Introduce Your Family"}, "L1-3": {"vi": "Đi chợ và đi taxi", "en": "Shop and Take a Taxi"}, "L1-4": {"vi": "Tả phố xá và thời tiết", "en": "Describe Your City"}, "L1-5": {"vi": "Kể việc hằng ngày", "en": "Talk About Your Day"}, "L1-6": {"vi": "Nói chuyện ở văn phòng", "en": "Talk at the Office"}, "L1-7": {"vi": "Hỏi thăm bạn và gia đình", "en": "Catch Up with People"}, "L1-8": {"vi": "Hỏi đường và mua đồ", "en": "Ask the Way and Shop"}, "L2-1": {"vi": "Nói về giá cả và Tết", "en": "Discuss Prices and Tet"}, "L2-2": {"vi": "Xin nghỉ và dời lịch họp", "en": "Ask for a Day Off"}, "L2-3": {"vi": "Trả hàng và từ chối", "en": "Return Items and Say No"}, "L2-4": {"vi": "Kể chuyện hôm qua", "en": "Talk About Yesterday"}, "L2-5": {"vi": "Thuê nhà và đi cắt tóc", "en": "Rent an Apartment"}, "L2-6": {"vi": "Hỏi và nêu lý do", "en": "Ask Why, Give Reasons"}, "L2-7": {"vi": "Kể thói quen và sở thích", "en": "Share Habits and Hobbies"}, "L2-8": {"vi": "Báo lỗi và giúp khách", "en": "Report and Fix Problems"}, "L2-9": {"vi": "Phỏng vấn và gặp đối tác", "en": "Interview, Meet Partners"}, "L2-10": {"vi": "Kể về người thân và bạn", "en": "Describe Family, Friends"}, "L3-1": {"vi": "Bàn về lương và lối sống", "en": "Discuss Pay and Living"}, "L3-2": {"vi": "Báo cáo số liệu và dự án", "en": "Report on a Project"}, "L3-3": {"vi": "Nói khi không đồng ý", "en": "Disagree Politely"}, "L3-4": {"vi": "Gặp chủ nhà và đi khám", "en": "See a Landlord, a Doctor"}, "L3-5": {"vi": "Kể chuyện gia đình", "en": "Tell Family Stories"}, "L3-6": {"vi": "Đổi vé và ký hợp đồng", "en": "Rebook and Sign a Lease"}, "L3-7": {"vi": "Đổi món và đăng ký học", "en": "Fix Orders, Join Classes"}, "L3-8": {"vi": "Bàn về các trào lưu", "en": "Discuss Trends"}, "L3-9": {"vi": "Kể kinh nghiệm bản thân", "en": "Share Your Experience"}, "L3-10": {"vi": "Chủ trì một cuộc họp", "en": "Lead a Meeting"}, "L3-11": {"vi": "Đề nghị tăng lương", "en": "Ask for a Raise"}, "L4-1": {"vi": "Bàn về nhà ở và việc làm", "en": "Discuss Housing and Jobs"}, "L4-2": {"vi": "Thuyết phục sếp và khách", "en": "Persuade Boss and Client"}, "L4-3": {"vi": "Báo tin xấu và khiếu nại", "en": "Give Bad News, Complain"}, "L4-4": {"vi": "Nghỉ việc và tạm biệt", "en": "Resign and Say Goodbye"}, "L4-5": {"vi": "Đòi tiền cọc và thuê xe", "en": "Get Your Deposit Back"}, "L4-6": {"vi": "Tranh luận về công nghệ", "en": "Debate Technology"}, "L4-7": {"vi": "Bàn về cách nghỉ ngơi", "en": "Discuss Rest and Travel"}, "L4-8": {"vi": "Làm việc với khách hàng", "en": "Work with Clients"}, "L4-9": {"vi": "Thương lượng với đối tác", "en": "Negotiate with Vendors"}, "L5-1": {"vi": "Bàn về dữ liệu và đồ rẻ", "en": "Discuss Data and Prices"}, "L5-2": {"vi": "Bàn về tuổi tác và đổi ý", "en": "Discuss Age and Change"}, "L5-3": {"vi": "Nói về bệnh và thừa kế", "en": "Discuss Health and Wills"}, "L5-4": {"vi": "Bàn về AI và bằng cấp", "en": "Discuss AI and Degrees"}, "L5-5": {"vi": "Bàn về tiền và thời gian", "en": "Discuss Money and Time"}, "L5-6": {"vi": "Đổi nghề và đàm phán lại", "en": "Switch Jobs, Renegotiate"}, "L5-7": {"vi": "Xử lý xung đột nội bộ", "en": "Handle Team Conflict"}, "L6-1": {"vi": "Tranh cãi và đàm phán", "en": "Argue and Negotiate"}, "L6-2": {"vi": "Bàn việc chăm cha mẹ", "en": "Discuss Care for Parents"}, "L6-3": {"vi": "Bàn về gen và khí hậu", "en": "Debate Genes and Climate"}, "L6-4": {"vi": "Nhận sai trước đám đông", "en": "Admit Mistakes in Public"}, "L6-5": {"vi": "Gọi vốn và sáp nhập", "en": "Raise Funds, Merge Teams"}}, "zh": {}});
const stageName = (lv, k) => STAGE_NAMES[TARGET]?.[`${lv}-${k}`] || null;
/* tên hiện ra theo ngôn ngữ giao diện; s là một chặng trong ST.roadmap.stages */
const stageTitle = s => { if (s.path) return trStr(s.title); const n = stageName(s.level, s.k || s.n); return n ? (LANG === 'en' ? n.en || n.vi : trStr(n.vi)) : s.title; };
/* hình đại diện của chặng, khi bài đầu chặng có tranh không hợp tên. Giá trị: mã bài trong chặng, hoặc 'pron:Zxx' */
const STAGE_PIC = {
  en: { 'L1-4': 'a1-life-10', 'L1-5': 'a1-talk-02', 'L1-7': 'legacy-friends-s', 'L1-8': 'legacy-shop-s', 'L2-2': 'a2-work-04', 'L2-3': 'a2-life-05', 'L2-6': 'a2-news-06', 'L2-7': 'a2-talk-03', 'L2-8': 'a2-work-08', 'L3-2': 'b1-work-02', 'L3-3': 'b1-work-09', 'L3-5': 'b1-drama-04', 'L3-6': 'b1-life-06', 'L3-8': 'b1-news-16', 'L3-9': 'b1-talk-04', 'L3-10': 'b1-work-15', 'L3-11': 'b1-work-19', 'L4-1': 'b2-news-02', 'L4-2': 'b2-work-01', 'L4-3': 'b2-life-01', 'L4-4': 'b2-drama-02', 'L4-5': 'b2-life-05', 'L4-6': 'b2-news-13', 'L4-7': 'b2-talk-03', 'L4-8': 'b2-work-10', 'L5-1': 'c1-news-03', 'L5-2': 'c1-talk-01', 'L5-3': 'c1-drama-03', 'L5-4': 'c1-news-06', 'L5-5': 'c1-news-09', 'L5-6': 'c1-work-03', 'L5-7': 'c1-work-06', 'L6-1': 'c2-work-01', 'L6-2': 'c2-drama-04', 'L6-5': 'c2-work-04' },
  zh: { 'L1-5': 'zh1-08', 'L1-6': 'zh1-11', 'L1-7': 'zh1-13', 'L1-8': 'zh1-16', 'L1-9': 'zh1-18', 'L1-10': 'zh1-19', 'L1-11': 'zh1-22', 'L1-12': 'zh1-25', 'L1-13': 'zh1-30', 'L1-14': 'zh1-34', 'L1-15': 'zh1-35', 'L1-16': 'zh1-37', 'L2-3': 'zh2-04', 'L2-4': 'zhv-27', 'L2-6': 'zh2-19', 'L2-7': 'zh2-05', 'L2-9': 'zh2-06', 'L2-10': 'zh2-20', 'L2-11': 'zh2-32', 'L2-12': 'zhs-26', 'L2-13': 'zh2-31', 'L2-15': 'zh2-34', 'L2-16': 'zh2-33', 'L3-1': 'zhs-45', 'L3-3': 'zh3-17', 'L3-4': 'zh3-11', 'L3-5': 'zh3-13', 'L3-9': 'zhs-51', 'L3-11': 'zh3-06', 'L3-12': 'zh3-25', 'L4-1': 'zh4-14', 'L4-3': 'zh4-20' }
};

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

/* ================= tranh nhỏ có màu (48×48): cùng nét mực và màu nước với tranh bài học =================
   Dùng cho mục chính, chủ đề, dòng cài đặt. Icon nét (ICONS) chỉ dùng trong nút và thao tác.
   Màu lấy từ --p1…--p6, nét --pink, nên tự đổi theo giao diện sáng/tối. */
const PW = '<path class="pw" d="M8 11C15 3 32 3 40 9c7 7 7 22 1 29-7 7-24 8-32 3C2 35 2 19 8 11z"/>';
const PICS = {
  today: [2, '<rect x="11" y="12.5" width="26" height="25" rx="5" class="f0"/><path d="M11 20.5v-3a5 5 0 0 1 5-5h16a5 5 0 0 1 5 5v3z" class="f3"/><path d="M17.5 9.5v5.5M30.5 9.5v5.5"/><path d="M18.5 29l4 4 7.5-8" class="k"/>'],
  route: [4, '<path d="M12 39c14 0 22-2 22-8s-20-4-20-11 10-7 17-7" class="rd"/><path d="M12 39c14 0 22-2 22-8s-20-4-20-11 10-7 17-7" stroke-dasharray="2.5 4"/><path d="M33 21V7.5"/><path d="M33 8l-9 3.2 9 3.6z" class="f3"/><circle cx="12" cy="39" r="3" class="fa"/>'],
  news: [1, '<path d="M34 16h4.5v19a3.5 3.5 0 0 1-3.5 3.5" class="f2"/><path d="M9.5 10H34v25a3.5 3.5 0 0 0 3.5 3.5H13A3.5 3.5 0 0 1 9.5 35z" class="f0"/><path d="M14 15.5h15.500" stroke-width="2.6"/><rect x="14" y="20.500" width="7.500" height="7.500" rx="1" class="f3"/><path d="M25 21.500h5M25 26h5M14 32.500h16"/>'],
  film: [6, '<rect x="9.500" y="20" width="29" height="19" rx="3.500" class="f1"/><path d="M9.500 19.500l27.500-8.500 1.600 5-26 8z" class="f0"/><path d="M16 17.600l3.600 3.600M23 15.400l3.600 3.600M30 13.200l3.600 3.600"/><path d="M21.500 25.500v8.500l7-4.250z" class="f5"/>'],
  library: [2, '<rect x="10" y="12" width="7.500" height="26" rx="1.800" class="f1"/><rect x="17.500" y="9" width="8" height="29" rx="1.800" class="f3"/><path d="M27.500 14.500l6.800-1.900 6 23-6.800 1.900z" class="f4"/><path d="M12.500 17h2.500M20 14h3M20 33h3M30.500 19l4-1"/><path d="M7 38.500h33"/>'],
  vocab: [5, '<rect x="13" y="11" width="24" height="27" rx="4.500" transform="rotate(10 25 25)" class="f1"/><rect x="11" y="10.500" width="24" height="27" rx="4.500" transform="rotate(-5 23 24)" class="f0"/><text x="23" y="28.500" transform="rotate(-5 23 24)">__G__</text><circle cx="35.500" cy="10.500" r="3.200" class="fa"/>'],
  pron: [3, '<rect x="8" y="11" width="24" height="27" rx="6" class="f0"/><text x="20" y="31.500" style="font-size:20px">__S__</text><path d="M35.500 19.500c2.600 2.800 2.600 7.400 0 10.200" class="k3"/><path d="M39.500 15.500c4.800 5 4.800 13.200 0 18.200" class="k2"/>'],
  /* che chữ: nghe trước, chưa đọc */
  blind: [6, '<rect x="9" y="9.500" width="30" height="29" rx="5" class="f0"/><path d="M14.500 17h19M14.500 23h12" opacity=".3"/><rect x="6.500" y="26" width="35" height="15" rx="4" class="f1"/><path d="M17 32.500c4 4 10 4 14 0M19.500 35.500l-1.500 2M24 36.500v2.500M28.500 35.500l1.500 2"/>'],
  again: [4, '<circle cx="24" cy="24.500" r="13.500" class="f0"/><path d="M13 13.500v7h7"/><path d="M13.600 20a11.500 11.500 0 1 1-1 7"/><path d="M21.500 20v9.500l7.500-4.750z" class="f2"/>'],
  wipe: [3, '<path d="M13.500 17h21l-1.800 20a3 3 0 0 1-3 2.700H18.300a3 3 0 0 1-3-2.700z" class="f1"/><path d="M10.500 17h27M19 17v-4.500h10V17M20.500 23l.7 11M27.500 23l-.7 11"/>'],
  review: [4, '<rect x="15" y="14" width="18" height="21" rx="3.500" class="f0"/><path d="M20 24.500l3.200 3.200 5.300-6" class="k"/><path d="M9.500 28C8 17 14 8.500 24 8M38.500 20C40 31 34 39.500 24 40"/><path d="M20.500 4.500L24.500 8l-4 3.500M27.500 36.500L23.500 40l4 3.500"/>'],
  work: [2, '<path d="M18 16v-3.500a2.500 2.500 0 0 1 2.500-2.500h7a2.500 2.500 0 0 1 2.500 2.500V16"/><rect x="8.500" y="16" width="31" height="22" rx="4" class="f2"/><path d="M8.500 25.500c10 4 21 4 31 0"/><rect x="21.500" y="24.500" width="5" height="5.500" rx="1.200" class="f5"/>'],
  life: [3, '<path d="M11 19h22v11a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" class="f1"/><path d="M33 22h2.500a4.500 4.500 0 0 1 0 9.500H33"/><path d="M8 41h29"/><path d="M18 14.500c-2.500-2.500 2-4 0-7M25.500 14.500c-2.500-2.500 2-4 0-7"/>'],
  talk: [1, '<path d="M14 28h20l-3 11H17z" class="f2"/><path d="M11.500 28h25"/><path d="M24 28v-8"/><rect x="20" y="8" width="8" height="13" rx="4" class="f3"/><path d="M33 12c1.500 1.500 1.500 4 0 5.500M37 9c3 3 3 8.500 0 11.500M15 12c-1.500 1.500-1.500 4 0 5.500M11 9c-3 3-3 8.500 0 11.500"/>'],
  drama: [6, '<path d="M11 9h17a4 4 0 0 1 4 4v7.500a4 4 0 0 1-4 4H18l-5.500 4.500v-4.500H11a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z" class="f5"/><path d="M36 20.500h1a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-1v4.500l-5.500-4.500H22a4 4 0 0 1-4-4v-1.500" class="f1"/><path d="M13 14.500h12M13 19h7"/>'],
  rhythm: [4, '<path d="M17 10h14l5 29H12z" class="f2"/><path d="M14 31.500h20"/><path d="M24 31.500L35 12.500"/><circle cx="31" cy="19.400" r="3.200" class="fa"/><path d="M21 15h3M20.500 20h2.500M20 25h2.500"/>'],
  song: [5, '<path d="M18.500 33V12.500L35 9v20.500"/><path d="M18.500 18L35 14.500"/><ellipse cx="14.500" cy="33.500" rx="5" ry="4" transform="rotate(-18 14.500 33.500)" class="f3"/><ellipse cx="31" cy="30" rx="5" ry="4" transform="rotate(-18 31 30)" class="f1"/><path d="M8 14l3 1.500M39.500 36l-3-1"/>'],
  schedule: [1, '<circle cx="24" cy="25" r="14" class="f0"/><path d="M24 25V11a14 14 0 0 1 14 14z" class="f5"/><path d="M24 16v9l6 3.500" stroke-width="2.200"/><path d="M11.500 12.500l4-3.500M36.500 12.500l-4-3.500"/>'],
  level: [4, '<rect x="9" y="29" width="7.500" height="9.500" rx="1.500" class="f4"/><rect x="20" y="21" width="7.500" height="17.500" rx="1.500" class="f1"/><rect x="31" y="12" width="7.500" height="26.500" rx="1.500" class="f2"/><path d="M10 21l9-8M19.500 17v-4.500h-4.500"/>'],
  test: [3, '<rect x="11" y="11" width="26" height="29" rx="4" class="f0"/><rect x="18" y="7.500" width="12" height="7" rx="2.500" class="f2"/><path d="M16 21.500l2 2 3.500-4M16 31l2 2 3.500-4" class="k"/><path d="M26 22h6M26 31.500h6"/>'],
  lang: [1, '<path d="M12 9.500h24a5 5 0 0 1 5 5V29a5 5 0 0 1-5 5H24l-8 6.500V34h-4a5 5 0 0 1-5-5V14.500a5 5 0 0 1 5-5z" class="f0"/><text x="24" y="27.500" font-size="14">__G__</text>'],
  voice: [6, '<path d="M9 20.500v8h5.500L24 36V13l-9.500 7.500z" class="f2"/><path d="M29.500 19.500c2.500 2.500 2.500 7.500 0 10M34 15c5 5 5 14 0 19"/>'],
  translate: [5, '<rect x="8" y="9.500" width="32" height="13" rx="4" class="f0"/><rect x="8" y="26.500" width="32" height="13" rx="4" class="f1"/><path d="M13.500 16h21M13.500 33h14"/>'],
  ear: [2, '<path d="M10 29v-5a14 14 0 0 1 28 0v5"/><rect x="7.500" y="26" width="8" height="13" rx="3.500" class="f3"/><rect x="32.500" y="26" width="8" height="13" rx="3.500" class="f3"/>'],
  auto: [4, '<circle cx="24" cy="24" r="14.500" class="f0"/><path d="M20 17.500v13l10.500-6.500z" class="f2"/>'],
  globe: [4, '<circle cx="24" cy="24" r="15" class="f1"/><path d="M9 24h30M24 9c4.500 4 6.500 9 6.500 15S28.500 35 24 39c-4.500-4-6.500-9-6.500-15S19.500 13 24 9z"/>'],
  data: [2, '<path d="M9 21h30v14a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z" class="f2"/><path d="M9 21l4-7h5M39 21l-4-7h-5"/><path d="M24 7v17M19.500 20l4.500 4.500 4.500-4.500"/>'],
  pinyin: [5, '<rect x="9.500" y="10" width="29" height="29" rx="5" class="f0"/><text x="24" y="33.500" font-size="15">拼</text><path d="M18 17l6-2.500 6 2.500"/>'],
  size: [5, '<path d="M8 36L17.500 12 27 36M11.500 28h12" stroke-width="2.600"/><path d="M29 36l5.500-14L40 36M31 31.500h7" class="k"/>'],
  goal: [1, '<circle cx="22" cy="26" r="14" class="f0"/><circle cx="22" cy="26" r="8.500" class="f3"/><circle cx="22" cy="26" r="3" class="fa"/><path d="M24 24L38 10M33.500 9v5.500H39"/>'],
  me: [3, '<path d="M10 40c1-8.500 6.500-12.500 14-12.500S37 31.500 38 40z" class="f1"/><circle cx="24" cy="18" r="8.500" class="f2"/><path d="M15.500 17c0-7 4-10 9-10s8.500 3.500 8 9.500c-4 .5-8-1-10-4-1.500 2.500-4 4-7 4.500z" class="fk"/>']
};
PICS.film_s = PICS.film;
const PIC = (n, cls = '') => { const p = PICS[n] || PICS.library; return `<svg class="pico ${cls}" viewBox="0 0 48 48" aria-hidden="true" style="--w:var(--p${p[0]})">${PW}${p[1].replace('__G__', P.glyph).replace('__S__', P.han ? 'ā' : 'ə')}</svg>`; };
Object.assign(ICONS, {
  /* đổi bài: hai thẻ đổi chỗ cho nhau */
  swap: '<rect x="3.500" y="3.500" width="7.500" height="7.500" rx="2"/><rect x="13" y="13" width="7.500" height="7.500" rx="2"/><path d="M14.500 5.500h2.300a2.700 2.700 0 0 1 2.700 2.700v2M17.400 8.300l2.100 2.100 2.100-2.100"/><path d="M9.500 18.500H7.200a2.700 2.700 0 0 1-2.700-2.700v-2M6.600 15.700l-2.100-2.100-2.100 2.100"/>',
  /* phát âm: ký hiệu âm ə và sóng âm */
  pron: '<path d="M13.200 12.700H3.800a4.700 5 0 0 0 4.700 5 4.700 5 0 0 0 4.700-5c0-3.200-2-5.400-4.800-5.400-1.500 0-2.800.6-3.700 1.700"/><path d="M16.600 9c1.700 2.100 1.700 5.300 0 7.400M19.400 6.500c2.900 3.600 2.900 8.800 0 12.400"/>',
  /* từ vựng: xấp thẻ từ */
  notebook: '<path d="M8 6.200V5.800A2.300 2.300 0 0 1 10.300 3.500h7.900a2.300 2.300 0 0 1 2.300 2.300v10a2.300 2.300 0 0 1-2.300 2.300h-.4"/><rect x="3.500" y="6.300" width="13" height="14.200" rx="2.600"/><path d="M7.200 16.200l2.800-6.400 2.800 6.400M8.100 14.200h3.800"/>',
  cards: '<path d="M8 6.200V5.800A2.300 2.300 0 0 1 10.300 3.500h7.900a2.300 2.300 0 0 1 2.300 2.300v10a2.300 2.300 0 0 1-2.300 2.300h-.4"/><rect x="3.500" y="6.300" width="13" height="14.200" rx="2.600"/><path d="M6.900 13.500l2.300 2.300 4-4.400"/>',
  lang: '<path d="M5.500 4.500h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.200 3.300v-3.300H5.500a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/>'
});
/* ---------- hình cho bài phát âm và bộ chữ Hán: mỗi bài một hình theo đúng nội dung, khổ 16:9 như tranh bài học ----------
   ô chữ: 'b p' · gạch: chữ viết mà không đọc · tones, up, cut, beat… là hình vẽ riêng */
const PRON_ART = {
  zh: { Z01: 'tones', Z02: 'ǎ ǎ a', Z03: '不 一', Z04: 'b p', Z05: 'd t', Z06: 'g k h', Z07: 'j q x', Z08: 'zh ch sh', Z09: 'z c s', Z10: 'ü', Z11: 'n ng', Z12: 'ei ai ou', Z13: 'er 儿', Z14: 'cut' },
  en: { P01: 'p t k', P02: '-s', P03: '-ed', P04: 'l n ng', P05: '-st -ts', P06: 'pl- pr-', P07: 'θ ð', P08: 'ʃ tʃ dʒ', P09: 's ʃ', P10: 'l n r', P11: 'v w f', P12: 'iː ɪ', P13: 'uː ʊ ɔː', P14: 'æ e', P15: 'ə', P16: 'eɪ oʊ', P17: 'stress', P18: '-tion -ity', P19: '13 30', P20: 'beat', P21: 'to of can', P22: 'link', P23: '~t ~d', P24: 'w j t', P25: 'updown', P26: 'cut', P27: '~k n', P28: 'a = ə' }
};
const artSvg = inner => `<svg class="gart" viewBox="0 0 96 54" aria-hidden="true">${inner}</svg>`;
function artTiles(t) {
  const ts = t.split(' '), n = ts.length, w = n === 1 ? 44 : n === 2 ? 34 : 26, g = n === 2 ? 8 : 4, x0 = 48 - (n * w + (n - 1) * g) / 2;
  return ts.map((k, i) => {
    const x = x0 + i * (w + g), cx = x + w / 2; if (k === '=') return `<path class="gi" d="M${cx - 7} 24h14M${cx - 7} 31h14M${cx - 4} 36.500l8-18"/>`;
    const cutK = k[0] === '~', s = cutK ? k.slice(1) : k, hz = /[\u3400-\u9fff]/.test(s), fs = Math.min(hz ? 24 : 21, (w - 5) / (s.length * (hz ? 1 : .6)));
    return `<rect class="g${[1, 2, 4, 3, 6, 5][(i + s.charCodeAt(0)) % 6]}" x="${x}" y="${n === 1 ? 8 : 11}" width="${w}" height="${n === 1 ? 38 : 32}" rx="8"/><text class="${hz ? 'hz' : ''}" x="${cx}" y="${(27 + fs * .35).toFixed(1)}" font-size="${fs.toFixed(1)}">${esc(s)}</text>${cutK ? `<path class="gi" d="M${cx - 9} 35l18-16"/>` : ''}`;
  }).join('');
}
const dot = (x, y, r, c) => `<circle class="g${c} gb" cx="${x}" cy="${y}" r="${r}"/>`;
const ART_DRAW = {
  tones: () => [['M5 12h14', 'ā', 1], ['M28 22c5-1 9-5 13-12', 'á', 2], ['M50 12c2 13 9 13 13 0', 'ǎ', 3], ['M73 9c3 6 7 11 13 14', 'à', 4]].map(([d, l, c], i) => `<path class="q${c}" d="${d}"/><text x="${[12, 34.5, 56.5, 79.5][i]}" y="45" font-size="17">${l}</text>`).join(''),
  stress: () => dot(18, 27, 10, 2) + dot(36, 27, 5, 1) + dot(60, 27, 5, 1) + dot(78, 27, 10, 2) + '<path class="gl" d="M48 14v26"/>',
  beat: () => dot(14, 27, 9, 2) + dot(31, 27, 4.5, 1) + dot(43, 27, 4.5, 1) + dot(60, 27, 9, 2) + dot(76, 27, 4.5, 1) + dot(87, 27, 4.5, 1),
  link: () => '<rect class="g1" x="7" y="9" width="36" height="24" rx="8"/><rect class="g2" x="53" y="9" width="36" height="24" rx="8"/><text x="25" y="25.500" font-size="14">turn</text><text x="71" y="25.500" font-size="14">it</text><path class="q3" d="M32 39c8 8 24 8 32 0"/>',
  updown: () => '<path class="q2" d="M10 38c14-1 22-8 28-24M30.500 16L38 13.500l2.500 7.500"/><path class="q1" d="M56 15c14 1 22 8 28 24M76.500 37L84 39.500l2.500-7.500"/>',
  cut: () => '<path class="q2" d="M8 32c8-16 18-16 30-2"/><path class="q1" d="M56 24c8 12 20 14 32 14"/><path class="gl" d="M47 12v30"/>'
};
const glyphArt = k => k ? artSvg(ART_DRAW[k] ? ART_DRAW[k]() : artTiles(k)) : '';
const pronArt = u => glyphArt((PRON_ART[TARGET] || {})[u.id]) || PIC('pron');
const hanziArt = s => glyphArt(s.chars.slice(0, 3).map(c => c.c).join(' '));
const artBox = a => `<div class="thumb glyph">${a}</div>`;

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

/* ================= Phim: original short animated films (kind "film", 6 scenes) ================= */
const GENRE_VI = { comedy: 'Hài', 'animated comedy': 'Hoạt hình hài', 'animated slice-of-life': 'Hoạt hình đời thường', 'warm comedy': 'Hài ấm áp', 'magical workplace comedy': 'Hài công sở',
  'animated fantasy comedy': 'Hoạt hình kỳ ảo', 'gentle comedy': 'Hài nhẹ nhàng', mystery: 'Bí ẩn', adventure: 'Phiêu lưu', 'workplace comedy': 'Hài công sở', 'action-thriller': 'Hành động',
  heist: 'Phi vụ', 'newsroom drama': 'Chuyện tòa soạn', 'sci-fi': 'Khoa học viễn tưởng' };
const genreVi = g => GENRE_VI[String(g || '').toLowerCase()] || (g ? g[0].toUpperCase() + g.slice(1) : '');
const isNarr = (L, id) => id === 'N' || /narrator/i.test(L.spkName(id));
function spkCls(L, id) { if (isNarr(L, id)) return 'nar'; const i = L.speakers.findIndex(x => x.id === id); return 'sc' + ((i < 0 ? (L.spkIdx[id] || 0) : i) % 6); }
function sceneSrc(L, i) { const p = L.parts[i] || {}; const m = D.filmById[L.id]; return bimg(artOf(p.img || m?.parts?.[i]?.img || `img/${L.id}-s${i + 1}.svg`)); }
function castHTML(L) {
  const cast = L.speakers.filter(x => !isNarr(L, x.id));
  return cast.length ? `<p class="cast"><span class="faint">Nhân vật</span>${cast.map(x => `<span class="cn ${spkCls(L, x.id)}" >${spkHTML(x.name)}</span>`).join('')}</p>` : '';
}
function cineHTML() {
  const { L, meta } = LV; const pi = L.flat[LV.cur]?.pi || 0; const pt = L.parts[pi] || {};
  const dur = meta.duration_sec || 0;
  return `<section class="cine ${LV.started ? 'started' : ''} ${PL.playing ? 'playing' : ''}" id="cine" data-scene="${pi}" aria-label="Phim: ${esc(L.title)}">
    <div class="cine-stage" data-l="cine-tap">
      <div class="cine-fr on kb${pi % 4}"><img src="${esc(sceneSrc(L, pi))}" alt="Cảnh ${pi + 1}: ${esc(pt.title || '')}"></div>
      <div class="cine-fr"><img src="${BLANK}" alt=""></div>
      <span class="cine-tag" id="cine-tag"><b>Cảnh ${pi + 1}/${L.parts.length}</b><span data-c>${esc(pt.title || '')}</span></span>
      <button class="cine-big" data-l="hero-play" aria-label="Xem phim">${I(PL.playing ? 'pause' : 'play')}</button>
    </div>
    <div class="cine-subs" id="cine-subs">${cineSubHTML(LV.cur)}</div>
    <div class="cine-ctrl"><div class="cine-chips" role="group" aria-label="Chọn cảnh">${L.parts.map((p, i) => `<button class="cchip ${i === pi ? 'on' : ''}" data-part="${i}" aria-pressed="${i === pi}" aria-label="Cảnh ${i + 1}: ${esc(p.title || '')}" title="${esc(p.title || '')}">${i + 1}</button>`).join('')}</div>
      <button class="cine-tg ${LV.cineEn ? 'on' : ''}" data-l="cine-en" aria-pressed="${LV.cineEn}" aria-label="Phụ đề ${P.lang_vi}">${P.han ? '中' : 'EN'}</button>
      <button class="cine-tg ${LV.showVi ? 'on' : ''}" data-l="cine-vi" aria-pressed="${LV.showVi}" aria-label="Bản dịch tiếng Việt">VI</button></div>
  </section>`;
}
/* nút tạm dừng hiện 2 giây rồi tự ẩn; chạm vào tranh thì hiện lại */
let cineT = 0;
function cineUI() { const c = $('#cine'); if (!c) return; c.classList.add('ui'); clearTimeout(cineT); cineT = setTimeout(() => c.classList.remove('ui'), 2000); }
function cineSubHTML(gi) {
  const L = LV.L, s = L.flat[gi]; if (!s) return '';
  const nar = isNarr(L, s.speaker);
  const en = LV.cineEn ? `<p class="cs-en ${nar ? 'nar' : ''}" lang="${TARGET}" data-c>${sentText(s)}</p>` : '';
  const vi = LV.showVi && s.vi ? `<p class="cs-vi" lang="vi" data-c>${esc(s.vi)}</p>` : '';
  return `<p class="cs-spk ${spkCls(L, s.speaker)}"><i></i>${s.speaker ? spkHTML(L.spkName(s.speaker)) : ''}<small>${gi + 1}/${L.flat.length}</small></p>${en}${vi}${!en && !vi ? `<p class="cs-off">Phụ đề đang tắt. Bật EN hoặc VI để xem lời thoại.</p>` : ''}`;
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
  return `<div class="thumb fthumb" data-s="film"><img src="${esc(imgFor(e, true))}" alt="" loading="lazy" decoding="async"><span class="ph">${esc(e.title)}</span><span class="fplay" aria-hidden="true">${I('play')}</span><span class="fdur">${fmtClock(e.duration_sec)}</span>${done ? `<span class="done" aria-label="Đã xem">${I('check')}</span>` : ''}</div>`;
}
function filmsForYou(n = 8) {
  const ul = lvlN(ST.profile.level);
  return D.films.map(e => ({ e, d: Math.abs(lvlN(e.level) - ul) + (lvlN(e.level) > ul ? 0.4 : 0) + (lessonStatus(e.id) === 'done' ? 10 : 0) })).sort((a, b) => a.d - b.d || a.e._ord - b.e._ord).slice(0, n).map(x => x.e);
}
function filmLcardHTML(e) {
  const tagAttr = LIB.swap != null ? `data-pick="${esc(e.id)}"` : '';
  return `<a class="lcard film" href="#/film/${encodeURIComponent(e.id)}" ${tagAttr}>${filmThumb(e)}<span><h3>${esc(e.title)}</h3><p class="vi">${esc(e.title_vi)}</p>
    <p class="lvmeta">${lvBadge(e.level)}<span>${esc(genreVi(e.genre))}</span>${lessonStatus(e.id) === 'started' ? '<span class="on">Đang xem</span>' : ''}</p>${e._hit ? `<span class="hit">Cụm: ${esc(e._hit)}</span>` : ''}</span></a>`;
}

/* ---------- English UI dictionary (keys = Vietnamese source strings) ---------- */
(() => {
const WDX = { 'Chủ Nhật': 'Sunday', 'Thứ Hai': 'Monday', 'Thứ Ba': 'Tuesday', 'Thứ Tư': 'Wednesday', 'Thứ Năm': 'Thursday', 'Thứ Sáu': 'Friday', 'Thứ Bảy': 'Saturday' };
const DAYS = { T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat', CN: 'Sun' };
i18nAdd({
  'Hát theo': 'Sing along', 'Có nhạc': 'With music', 'Nhạc đệm, lời chạy theo': 'Backing music with moving lyrics',
  'Đang học': 'Learning', 'Bạn học tiếng gì?': 'What do you want to learn?', 'Sắp có': 'Soon', 'Hiện pinyin': 'Show pinyin', 'Đổi tiếng đang học': 'Change language', 'Tiếng Anh': 'English', 'Tiếng Trung': 'Chinese', 'Tiếng Hàn': 'Korean', 'Tiếng Thái': 'Thai', 'Tiếng Pháp': 'French', 'Tiếng Đức': 'German', 'Tiếng Ý': 'Italian', 'Tiếng Tây Ban Nha': 'Spanish', 'Nhập môn': 'Starter', 'Kể chuyện': 'Stories', 'Thanh điệu': 'Tones', 'Âm': 'Sounds', 'Nói cả câu': 'Whole sentences',
  'Hôm nay': 'Today', 'Tin mới': 'News', 'Thư viện': 'Library', 'Phát âm': 'Sounds', 'Từ vựng': 'Notebook', 'Cá nhân': 'Profile',
  'Đang học': 'Learning language', 'Đang học: English': 'Learning language: English', 'sắp có': 'soon', 'Chuỗi ngày học': 'Day streak',
  'Điều hướng chính': 'Main navigation', 'Quay lại': 'Back', 'Đóng': 'Close', 'Hủy': 'Cancel', 'Bỏ qua': 'Skip', 'Tiếp tục': 'Continue', 'Xong': 'Done',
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
  '3 phút': 'Try your voice · 3 minutes', 'Đọc theo 3 câu, app gợi ý mức phù hợp': 'Read 3 sentences aloud and get a level suggestion', 'Gợi ý từ giọng bạn:': 'Suggested from your voice:',
  'Mỗi ngày bạn dành bao nhiêu phút?': 'How many minutes a day?', 'Ít mà đều đặn hiệu quả hơn nhiều mà bỏ dở.': 'A little every day beats a lot now and then.',
  'phút': 'min', 'Nhẹ nhàng': 'Easy', 'Một bài ngắn': 'One short lesson', 'Vừa đủ': 'Steady', 'Một bài và ôn nhanh': 'A lesson and a quick review', 'Chăm chỉ': 'Committed', 'Thêm phát âm': 'Plus pronunciation', 'Tăng tốc': 'Fast track', 'Hai bài mỗi ngày': 'Two lessons a day',
  'Học vào lúc nào?': 'When will you study?', 'Một khung giờ quen thuộc giúp giữ chuỗi ngày học.': 'A regular time helps keep your streak.',
  'Sáng sớm': 'Early morning', 'Trưa': 'Lunchtime', 'Tối': 'Evening', 'Tùy hôm': 'Varies', 'Linh hoạt': 'Flexible', 'Giờ nhắc': 'Reminder time', 'Giờ cụ thể': 'Exact time', 'Ngày học': 'Study days', 'Nhắc tôi học': 'Remind me',
  'Tạo lộ trình': 'Build my plan', 'Đang chọn bài cho bạn…': 'Arranging lessons for your level and goals…',
  'Lộ trình của bạn đã sẵn sàng': 'Your learning path is ready', 'Học bài đầu tiên': 'Start the first lesson', 'Xem Hôm nay': 'Go to Today',
  'Câu ngắn đời sống': 'Short everyday sentences', 'Tình huống công việc': 'Work situations', 'Đoạn hội thoại dài': 'Longer conversations',
  'Câu ngắn, nhịp chậm': 'Short sentences, slow pace', 'Câu dài hơn, nối ý': 'Longer sentences', 'Đoạn dài, nhiều ý': 'Long passages', 'Tốc độ tự nhiên': 'Natural speed',
  'Kiểm tra trình độ': 'Try your voice', '3 phút': '3 minutes', 'Thoát': 'Exit', 'Máy sẽ nhận giọng nói của bạn để chấm.': 'The app will recognise your voice to score it.',
  'Trình duyệt này chưa nhận giọng nói. Bạn dùng micro trên bàn phím để đọc vào ô chữ.': 'This browser cannot recognise speech. Use your keyboard microphone to dictate into the box.',
  'Điểm dựa trên độ khớp từ, không đo được âm chuẩn tuyệt đối.': 'Scores measure word match, not perfect accent.',
  'Nghe câu mẫu': 'Hear the model', 'Nghe mẫu, rồi bấm micro và đọc theo.': 'Listen, then tap the red button and read along.', 'Bạn có thể thử lại 1 lần': 'You can try once more', 'Đã ghi điểm cao nhất': 'Best score saved',
  'Câu tiếp': 'Next', 'Sang phần nghe': 'Go to listening', 'Bỏ qua câu này': 'Skip this one', 'Nghe đoạn này': 'Play this clip', 'Nghe tối đa 2 lần rồi trả lời.': 'Listen up to twice, then answer.',
  'Máy không phát được âm thanh. Đọc đoạn sau rồi trả lời:': 'Audio is unavailable. Read the text and answer:', 'Đoạn tiếp': 'Next clip', 'Xem kết quả': 'See results', 'Kết quả': 'Results',
  'Câu đọc theo': 'Read-aloud sentences', 'Tự chọn lại': 'Choose myself', 'Dùng kết quả này': 'Use this result', 'bỏ qua': 'skipped', 'Bài kiểm tra chưa sẵn sàng': 'The test is not ready yet',
  'Phát âm /100': 'Pronunciation, word match /100', 'Đã cập nhật trình độ.': 'Level updated.',
  'Theo lộ trình': 'Following the path', 'Tự chọn': 'Free choice', 'Chưa học': 'Not started', 'Đang học': 'Learning', 'Học lại': 'Redo', 'Học tiếp': 'Continue', 'Đã hoàn thành bài hôm nay': "Today's plan is done.",
  'Lộ trình': 'Learning path', 'Xem lộ trình': 'View path', 'Gợi ý cho bạn': 'Suggested for you', 'Củng cố từ vựng': 'Quick review', 'Ôn ngay': 'Review now',
  'cụm từ cần ôn hôm nay': 'phrases due today', 'Gặp lại các cụm đã thuộc': 'Revisit mastered phrases', 'Ôn tổng hợp': 'Mixed review', 'Câu điểm thấp và cụm từ các bài trước': 'Low-score sentences and phrases from earlier lessons',
  'Bạn đã hoàn thành lộ trình. Mời chọn thêm bài trong Thư viện.': 'You have finished the path. Pick more lessons in the Library.',
  'Chưa tải được thư viện bài': 'Could not load the library', 'Kiểm tra mạng rồi mở lại app.': 'Check your connection and reload.',
  'Câu còn yếu và cụm từ của cấp trước.': 'Re-speak a few low-score sentences and phrases from the previous level.',
  'Tìm bài, cụm từ…': 'Search lessons, phrases…', 'Tìm bài, cụm từ': 'Search lessons, phrases', 'Tất cả': 'All', 'Đọc báo hộ': 'News explained', 'Đời sống': 'Daily life', 'Bài nói': 'Talks', 'Hội thoại': 'Drama', 'Đọc theo nhịp': 'Songs & chants',
  'Trình độ': 'Level', 'Độ dài': 'Length', 'Dưới 1 phút': 'Under 1 min', '1–3 phút': '1–3 min', 'Bài dài': 'Long', 'Bỏ lọc': 'Clear filters', 'Không có bài phù hợp': 'No matching lessons', 'Thử bỏ bớt bộ lọc.': 'Try removing a filter.',
  'Mảng': 'Strand', 'Bài học': 'Lesson',
  'Đang tải bài…': 'Loading lesson…', 'Không tìm thấy bài': 'Lesson not found', 'Bài này chưa có dữ liệu': 'This lesson has no data yet', 'Về Thư viện': 'Back to Library',
  'Điều đọng lại': 'Why it matters', 'Đã học': 'Done', 'Phát bài': 'Play lesson', 'Đổi ảnh': 'Change image', 'Chế độ học': 'Study mode',
  'Shadowing từng câu': 'Shadow by sentence', 'Từng câu': 'By sentence', 'Nói theo từng câu': 'Practice read, sentence by sentence', 'Từng câu': 'Practice read', 'Nghe bài': 'Listen', 'Tạm dừng': 'Pause', 'Bản dịch': 'Translation', 'Hiện bản dịch tiếng Việt': 'Show Vietnamese translation', 'Dịch câu này': 'Translate this sentence', 'Nói theo cả bài': 'Shadow the whole lesson', 'Cả bài': 'Whole', 'Tự động': 'Hands-free',
  'Bấm': 'Tap', 'để nghe trước, phụ đề sẽ hiện theo.': 'to listen first; subtitles will follow.', 'Xem chữ ngay': 'Read first',
  'Nghe trước, đọc sau': 'Blind first listen', 'Thử đoán xem bài nói về điều gì.': 'Listen and guess the main idea before reading.', 'Phụ đề đang tắt': 'Subtitles off', 'Bật lại bằng nút phụ đề bên dưới.': 'Turn them on with the subtitle button in the player.', 'Hiện phụ đề': 'Show subtitles',
  'Nghe lại, lần này có chữ?': 'Turn on subtitles and listen again?', 'Nghe lại một lần có chữ để xem chỗ nào chưa nghe ra.': 'You just listened without text. Listen again with subtitles to catch what you missed.',
  'Sang phần nói theo': 'Switch to shadowing', 'Nghe lại có phụ đề': 'Replay with subtitles',
  'Trình phát': 'Player', 'Câu trước': 'Previous sentence', 'Câu sau': 'Next sentence', 'Phát': 'Play', 'Tạm dừng': 'Pause', 'Vị trí trong bài': 'Position in lesson', 'Tốc độ': 'Speed', 'Giọng đọc': 'Voice', 'Phụ đề': 'Subtitles', 'Phím tắt': 'Shortcuts',
  'Hiện bản dịch': 'Show translation', 'Nghĩa tiếng Việt dưới mỗi câu': 'Vietnamese meaning under each sentence', 'Chưa có giọng đọc cho bài này.': 'No voice available for this lesson.',
  'Phát / dừng': 'Play / pause', 'Bắt đầu / dừng ghi âm': 'Start / stop recording', 'Câu trước / sau': 'Previous / next sentence', 'Câu tiếp, chấm điểm': 'Next sentence, confirm score', 'Bật/tắt phụ đề': 'Toggle subtitles', 'Bật/tắt bản dịch': 'Toggle translation', 'Tốc độ 0.5x đến 1.5x': 'Speed 0.5x to 1.5x', 'Đóng cửa sổ': 'Close dialog',
  'Giọng Mỹ · nữ': 'US · female', 'Giọng Mỹ · nam': 'US · male', 'Giọng Mỹ · nam trẻ': 'US · young male', 'Giọng Anh · nữ': 'UK · female', 'Nhiều vai': 'Cast', 'Mỗi người một giọng': 'One voice per character', 'Giọng máy': 'Device voice', 'Giọng có sẵn trên máy': 'Read live, no audio file needed', 'Giọng của Claude': 'Claude voice, read live',
  'Cụm từ trong bài': 'Phrases in this lesson', 'Lưu tất cả': 'Save all to notebook', 'Đã lưu tất cả': 'All saved', 'Lưu': 'Save to notebook', 'Bỏ lưu': 'Unsave', 'Đã lưu': 'Saved', 'Luyện nói cụm này': 'Practise saying it',
  'Nghĩa': 'Meaning', 'Ghi chú': 'Note', 'Ví dụ': 'Example', 'Nghe cụm từ': 'Hear phrase', 'Nghe ví dụ': 'Hear example', 'Đã lưu vào Từ vựng.': 'Saved to notebook.', 'Đã bỏ khỏi Từ vựng.': 'Removed from notebook.',
  'Giải thích bài này': 'Explain this lesson', 'Ngữ pháp trong bài': 'Grammar in this lesson', 'Phát âm trong bài': 'Related pronunciation', 'Câu hỏi hiểu bài': 'Comprehension check', 'Kể lại': 'Retell',
  'Kể lại bằng lời của bạn trong 30 đến 60 giây.': 'Speak for 30–60 seconds in your own words. Record to listen back.', 'Ghi âm kể lại': 'Record retelling', 'Dừng ghi': 'Stop', 'Đang ghi…': 'Recording…',
  'Đúng.': 'Correct.', 'Chưa đúng.': 'Not quite.', 'Nguồn:': 'Sources:',
  'Hỏi gì về bài cũng được.': 'Ask about the lesson: grammar, phrase usage, more examples.',
  'Mẹo: Space phát/dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.': 'Tip: Space plays/pauses, ←/→ change sentence, R records. Tap the keyboard icon for all shortcuts.',
  'Chưa phát được câu này. Bạn thử lại nhé.': 'Could not play this sentence.', 'Chưa có âm thanh mẫu cho từ này.': 'No sample audio for this word.', 'Máy này chưa có giọng đọc.': 'This needs the browser or Claude voice.',
  'Đã bật phụ đề': 'Subtitles on', 'Đã tắt phụ đề': 'Subtitles off', 'Đã bật bản dịch': 'Translation on', 'Đã tắt bản dịch': 'Translation off',
  'Nghe mẫu': 'Model', 'Nghe chậm': 'Slow', 'Nghe chậm 0.75x': 'Slow 0.75x', 'Ghi âm': 'Record', 'Dừng và chấm': 'Stop and score', 'Chấm điểm': 'Score',
  'Đang nghe… Bấm lại để chấm.': 'Listening… read the sentence. Tap again to score.', 'Câu bạn vừa đọc': 'What you just said', 'Nói hoặc gõ câu bạn vừa đọc': 'Speak or type what you just said',
  'Bấm vào ô dưới, nói bằng micro bàn phím rồi bấm Chấm điểm.': 'This browser cannot recognise speech. Tap the box, use your keyboard microphone, then tap Score.',
  'Muốn chấm điểm, bấm vào ô dưới rồi nói bằng micro bàn phím.': 'This browser cannot recognise speech. The red button only records for playback; to score, dictate into the box with your keyboard microphone.',
  'Thử lại': 'Try again',
  'Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.': "Didn't catch anything. Speak a little louder and clearer.", 'Chưa mở được micro.': 'Could not open the microphone.',
  'Bạn chưa nói hay gõ gì.': "You haven't said or typed anything.", 'Nói bằng micro bàn phím hoặc gõ lại': 'Dictate with your keyboard mic, or type', 'Câu bạn vừa nói': 'What you said',
  'Máy chưa nghe thấy gì. Bấm lại và nói to hơn.': "Didn't catch anything. Tap again and speak louder.",
  'Nói theo từng câu': 'Hands-free shadowing', 'Nói theo cả bài': 'Continuous shadowing', 'Câu dài được chia thành đoạn ngắn.': 'Sentences over 12 words are split into chunks.',
  'Điểm hiện khi hết bài.': 'No scores mid-way. Results appear at the end.', 'Bài phát liền một mạch, bạn nói theo ngay sau người đọc.': 'The audio plays continuously; you speak right behind the reader.',
  'Hết bài, máy chấm từng câu.': 'The whole run is recorded, then scored sentence by sentence.', 'Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có điểm.': 'This browser cannot recognise speech: you can still practise, but without scores.',
  'Giọng của bạn được ghi lại để so với giọng mẫu.': 'Your voice is recorded so you can compare it with the model.', 'Tùy chọn': 'Options', 'Kết thúc': 'End',
  'Đã tạm dừng': 'Paused', 'Đến lượt bạn': 'Your turn', 'Nói lại câu trên': 'Say the sentence', 'Đang nghe bạn nói': 'Mic is on', 'Nói theo': 'Speak along',
  'Tự chuyển câu': 'Hands-free', 'Thời gian dừng': 'Pause length', 'Lặp mỗi câu': 'Repeat each', 'Chuyển câu khi tôi nói xong': 'Continue as soon as I finish', 'Cài đặt tự chuyển câu': 'Hands-free options', 'Tự chạy': 'Hands-free mode',
  'Lần này không có điểm vì máy chưa nghe được giọng nói.': 'No scores: speech recognition is unavailable.', 'Lưu câu yếu vào sổ': 'Save weak sentences', 'Làm lại': 'Again', 'Về phần Nghe': 'Back to Listen',
  'Nói theo ngay sau người đọc. Hết bài mới chấm điểm.': 'The lesson plays non-stop while you speak along. The mic records the run and scores each sentence afterwards.',
  'Cả bài một lượt': 'Whole lesson in one go', 'Mở khi xong các phần': 'Unlocks after all parts', 'chưa làm': 'not done',
  'Âm': 'Sounds', 'Nối từ, nhấn từ, lên xuống giọng': 'Linking, stress and intonation', 'Từ đọc khác chữ viết': 'Words that sound different from their spelling',
  'Nên học trước': 'Recommended', 'Từ hay đọc sai': 'Commonly mispronounced', 'Hay đọc sai:': 'Often said as', 'Theo kết quả kiểm tra': 'From your placement test', 'Cần luyện:': 'To practise:',
  'Chưa có bài phát âm': 'No pronunciation units yet', 'Nội dung đang được chuẩn bị.': 'Content is on its way.', 'Luyện từng mục': 'Practise each item', 'Nghe, rồi bấm micro để nói và chấm': 'Listen, then tap the mic to speak and score',
  'Đoạn luyện': 'Practice passage', 'Nghe đoạn': 'Play passage', 'Nói theo đoạn này': 'Shadow this passage', 'Từ hay đọc sai': 'Commonly mispronounced words', 'Hoàn thành': 'Mark as done', 'Đã hoàn thành': 'Unit done', 'Đã học xong bài phát âm.': 'Pronunciation unit recorded.',
  'Nói và chấm': 'Speak and score', 'Không tìm thấy bài phát âm': 'Unit not found', 'Về Phát âm': 'Back to Pronunciation',
  'Cần ôn hôm nay': 'Due today', 'Đã thuộc': 'Mastered', 'Cụm từ': 'Phrases', 'Câu cần luyện': 'To practise', 'Ôn tập': 'Review', 'Theo ngày lưu': 'By date', 'Theo bài': 'By lesson',
  'tự thêm khi xong bài': 'added when lesson finished', 'Xóa': 'Remove', 'Đã xóa khỏi Từ vựng.': 'Removed from notebook.',
  'Chưa có cụm từ nào': 'No phrases yet', 'Bấm vào chữ gạch chân trong bài để lưu. Học xong bài, cụm từ tự vào đây.': 'Tap an underlined phrase in a lesson and choose Save. Phrases from finished lessons are added automatically.',
  'Luyện tất cả': 'Practise all', 'Chưa có câu nào cần luyện': 'No weak sentences yet', 
  'Hôm nay không có cụm cần ôn': 'Nothing due today', 'Bắt đầu ôn': 'Start review', 'Ôn lại cụm đã thuộc': 'Revisit mastered cards', 'Ôn tổng hợp các bài trước': 'Mixed review of earlier lessons',
  'Đã thuộc · gặp lại': 'Mastered · revisiting', 'Nói cụm tiếng Anh': 'Say it in English', 'Lật thẻ': 'Flip', 'Quên': 'Forgot', 'Chưa chắc': 'Vague', 'Nhớ rõ': 'Got it', 'Luyện nói câu': 'Go to sentences',
  'Ôn tập hôm nay': "Today's phrase review", 'Câu cần luyện': 'Practise weak sentences', 'Ôn tổng hợp': 'Mixed review', 'Trộn cụm cũ và cụm mới': 'Mastered phrases, old and new mixed',
  'Câu còn yếu và cụm từ của cấp trước': 'Re-speak weak sentences and phrases from the previous level', 'Từ những bài vừa học': 'Phrases and weak sentences from recent lessons',
  'Chưa có gì để ôn': 'Nothing to review yet', 'Học xong một bài là có cụm từ để ôn.': 'Learn more lessons and save phrases; the review deck grows on its own.', 'Xong buổi ôn.': 'Review finished.', 'Về Hôm nay': 'Back to Today', 'Đang chuẩn bị câu…': 'Preparing sentences…',
  'Cụm từ này sẽ được ôn lại hằng ngày.': 'This phrase is back in the daily review.',
  'Học tập': 'Learning', 'Âm thanh và giao diện': 'Listening & display', 'Khác': 'Other', 'Lịch học': 'Schedule', 'Kiểm tra trình độ': 'Placement test', 'Chưa làm': 'Not taken',
  'Giọng đọc và tốc độ': 'Voice & speed', 'Giao diện': 'Theme', 'Ngôn ngữ hiển thị': 'Display language', 'Nâng cao': 'Advanced',
  'ngày liên tiếp': 'day streak', 'phút đã học': 'minutes studied', 'câu đã nói': 'sentences spoken', 'Số phút học 7 ngày qua': 'Minutes studied in the last 7 days', 'Mỗi ngày': 'Every day',
  'Lần nghe đầu ẩn chữ': 'First listen without subtitles', 'Luôn hiện bản dịch': 'Show translation by default', 'Tự chuyển câu trên máy tính': 'Hands-free on laptop', 'Bật sẵn phần tự chạy khi nói theo': 'Start shadowing in hands-free mode',
  'Dữ liệu lưu trên máy này.': 'Data is stored on this device.', 'Dữ liệu lưu trên máy và đồng bộ với Claude.': 'Data is stored on this device and synced with Claude.', 'Kết quả học lưu trên máy này. Khi đổi máy, xuất dữ liệu rồi nhập ở máy mới.': 'Data is stored on this device. Use Export to move it to another device.',
  'Xuất dữ liệu': 'Export data', 'Nhập dữ liệu': 'Import data', 'Đặt lại': 'Reset', 'Cách học': 'Study mode', 'Tự chọn bài': 'I choose lessons', 'Phút mỗi ngày': 'Minutes per day', 'Giờ học': 'Study time', 'Cần cho phép thông báo': 'Requires notification permission',
  'Bài học được xếp lại theo cấp mới. Kết quả cũ vẫn còn.': 'Your path is rebuilt for the new level; progress is kept.', 'Tốc độ mặc định': 'Default speed',
  'Chỉ đổi chữ trên các nút. Bài học giữ nguyên.': 'Only the interface text changes. Lessons and translations stay the same.',
  'Sáng': 'Light', 'Biển': 'Ocean', 'Hoàng hôn': 'Sunset', 'Rừng': 'Forest',
  'Nhập dữ liệu?': 'Import data?', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng file vừa chọn.': 'Current data on this device will be replaced by the selected file.', 'Nhập': 'Import',
  'Đặt lại toàn bộ?': 'Reset everything?', 'Tiến độ, từ vựng và lịch học trên máy này sẽ bị xóa. Nên xuất dữ liệu trước.': 'Progress, notebook and schedule on this device will be deleted. Export first.', 'Xóa và đặt lại': 'Delete and reset',
  'Đã xuất file dữ liệu.': 'Data file exported.', 'Đã nhập dữ liệu.': 'Data imported.', 'File không đúng định dạng của VocabGo.': 'This is not a VocabGo data file.',
  'Hỏi Mentor về bài này…': 'Ask Mentor about this lesson…', 'Gửi': 'Send', 'Câu hỏi': 'Question',
  'Tóm tắt bài này giúp tôi': 'Summarise this lesson for me', 'Giải thích câu khó nhất trong bài': 'Explain the hardest sentence', 'Cho tôi thêm ví dụ với các cụm từ trong bài': 'More examples with the phrases', 'Tôi nên luyện âm nào ở bài này?': 'Which sounds should I practise here?',
  'Mentor đang bận, thử lại sau một lát.': 'Mentor is busy, try again shortly.', 'Trang chưa được phép dùng Mentor AI.': 'This page is not allowed to use Mentor AI.',
  'Mỗi ngày một bản tin: nghe, đọc và nói theo.': 'A news story every day: listen, read and speak along.', 'Chưa có tin': 'No news yet',
  'Bản tin mới được cập nhật mỗi sáng. Trong lúc chờ, thử một bài Đọc báo hộ trong Thư viện.': 'New stories arrive every morning. Meanwhile, try a News explained lesson in the Library.', 'Mở Thư viện': 'Open Library',
  'Tin viết cho trình độ B1 trở lên. Thấy khó, bạn bật bản dịch và nghe 0.75x.': 'News works best from B1. You can still read: turn on translation and listen at 0.75x.', 'Chưa có tin ở trình độ này': 'No stories at this level', 'Hôm qua': 'Yesterday'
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
  [/^Đã lưu (\d+) cụm vào Từ vựng\.$/, 'Saved $1 phrases to the notebook.'], [/^Đã lưu (\d+) câu vào Từ vựng › Câu cần luyện\.$/, 'Saved $1 sentences to Notebook › Weak sentences.'],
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
  [/^Đang nghe… đọc to: (.+)$/, 'Listening… say: $1'], [/^Nghe thử (.+)$/, 'Preview $1'], [/^Nghe chậm (.+)$/, 'Slow $1'], [/^Nghe (.+)$/, 'Hear $1'], [/^Minh họa: (.+)$/, 'Illustration: $1'], [/^Cụm từ: (.+)$/, 'Phrase: $1'],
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
  'Tuần này chưa có buổi học nào.': 'No study minutes this week yet. Study 5 minutes to fill the first bar.', 'VocabGo Shadowing, về Hôm nay': 'VocabGo Shadowing, go to Today', 'Ngôn ngữ': 'Language',
  'Nền tảng': 'Foundation', 'Đời thường': 'Everyday', 'Tiếng Anh đi làm': 'Working English', 'Chuyên nghiệp': 'Professional', 'Nâng cao': 'Advanced', 'Thành thạo': 'Mastery',
  'Nói theo ngay sau người đọc. Hết bài mới chấm điểm. Làm xong từng phần thì mở được cả bài.': 'The lesson plays non-stop while you speak along. The mic records the run and scores each sentence afterwards. Long lessons go part by part; finish all parts to unlock the whole lesson in one go.',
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
  'Đọc theo vài câu, app gợi ý trình độ': 'Read a few sentences, get a level suggestion', 'Khách sạn, nhà hàng, giao tiếp': 'Hotels, restaurants, conversation', 'để nghe trước.': 'on the image to listen first; subtitles will follow.',
  'Để sau': 'Later', 'Luyện nói': 'Practise', 'Trong bài': 'In the lesson', 'Hoàn tác': 'Undo', 'Ngày lưu': 'Date saved', 'Sắp xếp': 'Sort', 'Thêm': 'More', 'Cần ôn': 'Due', 'Ngày mai': 'Tomorrow',
  'Cụm đã thuộc': 'Revisit a mastered phrase', 'Nói cụm tiếng Anh có nghĩa': 'Say the English phrase that means', 'Nghe và nói': 'Word pairs and phrases', 'Nghe trước, rồi bấm micro': 'Listen, then tap the mic to speak', 'Luyện câu': 'Sentence practice', 'Giải thích chi tiết': 'Detailed explanation',
  'Nói vào micro, máy sẽ chấm': 'Your voice is recognised for scoring', 'Dùng micro trên bàn phím để nói': 'Scored via keyboard microphone in this browser', 'Vì sao?': 'Why?', 'Chấm điểm thế nào?': 'How is it scored?',
  'Máy ghi lại lời bạn nói thành chữ rồi so từng từ với câu mẫu.': 'The browser turns your voice into text and the app compares each word with the model.',
  'Bấm vào ô chữ, bật micro trên bàn phím rồi đọc. App so từng từ với câu mẫu.': 'This browser has no speech recognition. Tap the text box, choose the microphone on your phone keyboard and read; the app compares each word with the model.',
  'Phần 1/2 · Đọc theo': 'Part 1/2 · Read aloud', 'Phần 2/2 · Nghe hiểu': 'Part 2/2 · Listening', 'Lưu câu yếu': 'Save weak ones',
  'Chưa có cụm từ cần ôn. Lưu cụm từ khi học để ôn ở đây.': 'No phrases to review yet. Save phrases while learning to review them here.', 'Giờ': 'Hour', 'Phút': 'Minute', 'Mỹ': 'US', 'Anh': 'UK', 'Đã học': 'Done', 'Đã thuộc': 'Mastered', 'Giờ học': 'Study time', 'Giờ nhắc': 'Reminder time'
}, [
  [/^(\d+) câu cần luyện thêm\. Bấm một câu để nghe mẫu rồi giọng bạn\.$/, '$1 sentences to practise. Tap one to hear the model, then your voice.'],
  [/^Chặng (\d+)\/(\d+) · (.+)$/, (m, a, b, r) => `Stage ${a}/${b} · ${EN[r] || r.replace(/^Tin tức /, 'News ')}`], [/^Bài (\d+)\/(\d+)$/, 'Lesson $1/$2'],
  [/^Sắp xếp: (.+)$/, (m, r) => 'Sort: ' + (r === 'Ngày lưu' ? 'Date saved' : 'By lesson')], [/^(\d+) ngày nữa$/, 'In $1 days'], [/^Đã nói đúng (\d+)\/(\d+) lần$/, 'Said correctly $1/$2 times'],
  [/^Chuỗi (\d+) ngày$/, '$1-day streak'], [/^Phát âm (\d+)\/100$/, 'Pronunciation $1/100']
]);
i18nAdd({
  'Bài học': 'Main path', 'Học tiếp': 'Continue', 'Bạn ở đây': 'You are here', 'trình độ của bạn': 'your level', 'đã qua': 'passed', 'Thử': 'Try',
  'Học tiếp': 'Continue this stage', 'Học thử': 'Try it', 'Bắt đầu': 'Start stage', 'Xem trên lộ trình': 'See on the path', 'Ôn tập cuối chặng': 'End-of-stage review',
  'Câu còn yếu và cụm từ của chặng': 'Low-score sentences and phrases from this stage', 'Mở lộ trình': 'Open path', 'Đổi bài': 'Swap', 'Đổi bài hôm nay': "Swap today's lesson",
  'Chọn từ thư viện': 'Choose from library', 'Không còn bài khác cùng trình độ.': 'No other lessons at this level.', 'Đã đổi bài.': "Lesson swapped in today's plan.",
  'Chọn bài thay cho hôm nay': "Pick a lesson to put in today's plan", 'Chủ đề': 'Topic', 'Hôm nay đã ôn xong': 'All reviewed today',
  'Chưa có gì cần ôn. Bấm vào chữ gạch chân trong bài để lưu.': 'Nothing to review yet. Tap an underlined phrase in a lesson and save it to review here.',
  'Xem lộ trình': 'View path', 'có thể bỏ qua': 'can skip', 'Bạn bắt đầu ở đây': 'You start here', 'Tin tiếng Anh': 'English news',
  'Thời sự mỗi ngày, bằng tiếng Anh': 'Read the news in English every day · listen, read and speak along', 'Ban biên tập VocabGo': 'VocabGo editors',
  'Kinh tế': 'Economy', 'Công nghệ': 'Technology', 'Việc làm': 'Jobs', 'Sức khỏe': 'Health', 'Môi trường': 'Environment', 'Xã hội': 'Society', 'Văn hóa': 'Culture', 'Giáo dục': 'Education', 'Việt Nam': 'Vietnam', 'Thế giới': 'World', 'Khoa học': 'Science', 'Du lịch': 'Travel', 'Đô thị': 'Cities', 'Thời sự': 'Current affairs',
  'Tin mới lên mỗi sáng.': 'New stories arrive every morning. Meanwhile, try an Explained news lesson in the Library.',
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

i18nAdd({ 'Gia đình': 'Family', 'Chi tiêu': 'Money', 'Suy ngẫm': 'Reflections', 'Nhân sự': 'HR', 'Công nghệ, AI': 'Tech, AI', 'Ăn uống': 'Food', 'Cuộc họp': 'Meetings', 'Email': 'Email', 'Mua sắm': 'Shopping', 'Tình bạn': 'Friendship', 'Thuyết trình': 'Presenting', 'Đàm phán': 'Negotiation', 'Bắt chuyện': 'Small talk', 'Khám bệnh': 'At the doctor', 'Ngân hàng': 'Banking', 'Động lực': 'Motivation', 'Sản phẩm': 'Product', 'Góp ý': 'Feedback', 'Phỏng vấn': 'Interviews', 'Văn phòng': 'Office', 'Làm quen': 'Introductions', 'Âm nhạc': 'Music', 'Hằng ngày': 'Daily life', 'Bạn bè': 'Friends', 'Thời tiết': 'Weather', 'Thành phố': 'City', 'Học tập': 'Learning', 'Họp nhanh': 'Stand-ups', 'Quyết định': 'Decisions', 'Nhà ở': 'Housing', 'Hàng xóm': 'Neighbours', 'Dân ca': 'Folk songs', 'Sự nghiệp': 'Career', 'Sống khỏe': 'Wellbeing' }, [
  [/^(.+?)( (?:II|III|IV|V))?$/, (m, a, n) => { const parts = a.split(' & '); const tr = parts.map(x => EN[x]); return tr.every(Boolean) ? tr.join(' & ') + (n || '') : m; }]
]);
/* Phim */
i18nAdd({ 'Phim ngắn': 'Short films', 'Phim ngắn': 'Animated films', 'Mỗi phim 4 đến 5 phút': 'Original animated shorts, 6 scenes each', 'Xem tất cả': 'See all',
  'Lời thoại': 'Script', 'Xem phim': 'Watch', 'Cảnh': 'Scene', 'Nhân vật': 'Cast', 'Phụ đề tiếng Anh': 'English subtitles', 'Bản dịch tiếng Việt': 'Vietnamese translation', 'Chọn cảnh': 'Choose a scene',
  'Phụ đề đang tắt. Bật EN hoặc VI để xem lời thoại.': 'Subtitles are off. Turn on EN or VI to read the lines.', 'Bài học': 'Lessons', 'Đã xem': 'Watched', 'Đang xem': 'Watching',
  'Không có phim phù hợp': 'No matching films', 'Hài': 'Comedy', 'Hoạt hình hài': 'Animated comedy', 'Hoạt hình đời thường': 'Slice of life', 'Hài ấm áp': 'Warm comedy', 'Hài công sở': 'Magical office comedy',
  'Hoạt hình kỳ ảo': 'Fantasy', 'Hài nhẹ nhàng': 'Gentle comedy', 'Bí ẩn': 'Mystery', 'Phiêu lưu': 'Adventure', 'Hài công sở': 'Office comedy', 'Hành động': 'Action thriller', 'Phi vụ': 'Heist',
  'Chuyện tòa soạn': 'Newsroom drama', 'Khoa học viễn tưởng': 'Sci-fi' }, [
  [/^(\d+) phim$/, '$1 films'], [/^(\d+) cảnh$/, '$1 scenes'], [/^Cảnh (\d+)\/(\d+)$/, 'Scene $1/$2'], [/^Cảnh (\d+)$/, 'Scene $1'], [/^Cảnh (\d+): (.*)$/, 'Scene $1: $2'], [/^Cảnh (\d+) · (.*)$/, 'Scene $1 · $2'], [/^Phim: (.*)$/, 'Film: $1'],
  [/^(\d+) phim, mỗi phim 4 đến 5 phút$/, '$1 films, 4 to 5 minutes each']
]);
/* v3 */
i18nAdd({
  'Chào': 'Hi', 'Chào bạn': 'Hello', 'Cá nhân và cài đặt': 'Profile and settings', 'Chọn cấp độ': 'Choose a level', 'Lộ trình của bạn': 'Your roadmap', 'Học thử': 'Try it', 'Lộ trình': 'Roadmap',
  'Từ vựng': 'Vocabulary', 'Giao diện': 'Theme', 'Theo máy': 'Match device', 'Học tập': 'Learning', 'Nghe và đọc': 'Listening and reading', 'Ứng dụng': 'App', 'Kết quả học tập': 'Your progress',
  'Tiếng đang học': 'Learning', 'Kiểm tra trình độ': 'Level test', 'Giọng đọc và tốc độ': 'Voice and speed', 'Luôn hiện bản dịch': 'Always show translation', 'Hiện pinyin': 'Show pinyin',
  'Nghe trước, đọc sau': 'Listen first, read after', 'Tự chuyển câu trên máy tính': 'Auto-advance on desktop', 'Dữ liệu của bạn': 'Your data', 'Củng cố từ vựng': 'Strengthen vocabulary',
  'cụm cần ôn': 'phrases to review', 'Hôm nay đã ôn xong': 'All reviewed today', 'Đã hoàn thành bài hôm nay': 'Today’s lessons are done', 'Bạn đã hoàn thành lộ trình': 'You finished the roadmap',
  'Phim ngắn': 'Short films', 'Đọc theo nhịp': 'Rhythm', 'Hội thoại': 'Dialogue', 'Thời sự mỗi ngày, bằng tiếng Anh': 'Daily news in English', 'Hiện bản dịch tiếng Việt': 'Show Vietnamese translation',
  'Điều đọng lại': 'Takeaway', 'Nói bằng tiếng Anh': 'Say it in English', 'Nói bằng tiếng Trung': 'Say it in Chinese', 'Nghe câu trong bài': 'Hear the sentence', 'Thay cho': 'Instead of', 'Lời thoại': 'Script', 'Từng câu': 'By sentence', 'Cả bài': 'Whole lesson',
  'Chưa có tin': 'No news yet', 'Tin mới lên mỗi sáng.': 'New stories every morning.', 'Chưa có tin ở trình độ này': 'No stories at this level', 'Xem chữ ngay': 'Show the text now', 'Nghe lại, lần này có chữ?': 'Listen again with the text?',
  'Đổi bài': 'Swap lesson', 'Đổi bài hôm nay': 'Swap today’s lesson', 'Đã đổi bài.': 'Lesson swapped.', 'Mở Thư viện': 'Open Library', 'Ngôn ngữ hiển thị': 'Display language'
}, [
  [/^Chặng (\d+)$/, 'Stage $1'], [/^(\d+)\/(\d+) chặng$/, '$1/$2 stages'], [/^(\d+)\/(\d+) mục$/, '$1/$2 items'], [/^Ôn (\d+) cụm$/, 'Review $1 phrases'], [/^(\d+) cụm cần ôn hôm nay$/, '$1 phrases to review today'],
  [/^Ôn tổng hợp sau (\d+) bài$/, 'Mixed review after $1 lessons'], [/^Ôn cuối cấp (.+)$/, 'End-of-level review: $1'], [/^(\d+) phút · (\d+) ngày\/tuần$/, '$1 min · $2 days/week'],
  [/^Phần (\d+) · (.+)$/, 'Part $1 · $2'], [/^Cảnh (\d+) · (.+)$/, 'Scene $1 · $2'],
  [/^Chặng này thuộc cấp (\S+), cao hơn trình độ của bạn\..*$/, 'This stage is $1, above your level. If it feels hard, turn on the translation and listen at 0.75x.'],
  [/^Bài cấp (.+), cao hơn trình độ của bạn\..*$/, 'This lesson is $1, above your level. If it feels hard, turn on the translation and listen at 0.75x.'],
  [/^Học thử bài cấp (.+), trình độ của bạn vẫn giữ nguyên\.$/, 'Try $1 lessons. Your level stays the same.'], [/^Bài mở đầu · (.+)$/, (m, a) => 'First lessons · ' + trStr(a)],
  [/^Nhìn nghĩa tiếng Việt, nói cụm .*Từ (\d+) điểm.*đủ (\d+) lần.*$/, 'See the Vietnamese meaning and say the phrase. $1 points counts as one correct answer; $2 correct answers and you know it.'],
  [/^(A1|A2|B1|B2|C1\+?|HSK \d) (.+)$/, (m, a, b) => { const t = trStr(b); return t === b ? m : a + ' ' + t; }]
]);
EN_RX.unshift([/^Phần 1: đọc theo (\d+) câu\. Phần 2: nghe và trả lời câu hỏi\.$/, 'Part 1: read along with $1 sentences. Part 2: listen and answer.'], [/^Đã lưu (\d+) cụm vào Từ vựng\.$/, 'Saved $1 phrases.'], [/^Đã thêm (\d+) câu vào mục Câu cần luyện\.$/, 'Added $1 sentences to practise.']);
i18nAdd({ 'Phần': 'Part', 'Cảnh': 'Scene', 'Đang học': 'Learning', 'Câu cần luyện': 'To practise', 'Ôn tập': 'Review', 'Lưu': 'Save', 'Đã lưu': 'Saved', 'Lưu tất cả': 'Save all', 'Nói': 'Speak', 'Bắt đầu': 'Start', 'Đã lưu vào Từ vựng.': 'Saved.', 'Đã bỏ khỏi Từ vựng.': 'Removed.', 'Đã xóa khỏi Từ vựng.': 'Removed.' });
/* v3.1 */
i18nAdd({
  'Đọc rõ đuôi -s: để hơi xì nhẹ, cổ không rung.': 'Say the final -s clearly: a light hiss, no buzz in the throat.', 'Đuôi -s ở đây đọc là z: cổ hơi rung.': 'This -s sounds like z: feel a slight buzz in the throat.', 'Âm cuối ở đây là z: cổ hơi rung, đừng đọc thành s.': 'This word ends in a z sound, not s: feel a slight buzz.',
  'Đuôi -es ở đây đọc thành một tiếng riêng, nghe như “ịz”.': 'This -es is its own syllable: “iz”.', 'Từ này kết thúc bằng s: để hơi xì nhẹ, cổ không rung.': 'This word ends in an s sound: a light hiss, no buzz.',
  'Gần đúng, xem lại từ gạch đỏ': 'Close. Check the words in red', 'Luyện thêm câu này': 'Practise this one more', 'Máy này chưa có giọng đọc tiếng Anh.': 'This device has no English voice.', 'Máy này chưa có giọng đọc tiếng Trung.': 'This device has no Chinese voice.',
  'Nghe câu mẫu': 'Hear the model', 'Chưa học bao giờ': 'Never studied it', 'Dịch câu này': 'Translate this sentence', 'Đã nghe xong': 'Finished listening', 'Đã xem xong': 'Finished watching', 'Nói theo từng câu': 'Speak sentence by sentence',
  'Phim tiếp theo': 'Next film', 'Bài hát tiếp theo': 'Next song', 'Bài tiếp theo': 'Next lesson', 'Nói tiếp': 'Continue', 'Hai ngày nữa, app sẽ nhắc luyện lại bài này.': 'In two days the app will remind you to practise this again.',
  'Máy đọc một câu rồi dừng cho bạn nói lại.': 'The app reads a sentence, then pauses for you to repeat it.', 'Câu hỏi hiểu bài': 'Comprehension questions', 'Cỡ chữ': 'Text size', 'Cỡ chữ bài học': 'Lesson text size', 'Vừa': 'Medium', 'Lớn': 'Large', 'Rất lớn': 'Extra large',
  'Mục đích học': 'Learning goals', 'Chưa chọn': 'Not set', 'Công việc': 'Work', 'Du lịch': 'Travel', 'Tin tức': 'News', 'Phát âm': 'Pronunciation'
}, [[/^Còn (\d+) câu chưa nói$/, '$1 sentences left to say'], [/^Đã đổi sang (.+)\.$/, 'Switched to $1.'], [/^((?:Công việc|Du lịch|Tin tức|Phát âm)(?:, )?)+$/, m => m.split(', ').map(x => EN[x] || x).join(', ')]]);
i18nAdd({ 'File này là dữ liệu tiếng Trung. Bạn đổi tiếng đang học rồi nhập lại nhé.': 'This file is Chinese data. Switch your learning language, then import again.', 'File này là dữ liệu tiếng Anh. Bạn đổi tiếng đang học rồi nhập lại nhé.': 'This file is English data. Switch your learning language, then import again.' });
/* v3.2 */
i18nAdd({
  'Đã sẵn sàng,': 'All set,', 'Đã sẵn sàng': 'All set', 'Giọng nữ': 'Female voice', 'Tiếng phổ thông': 'Mandarin', 'Đổi tiếng đang học': 'Change learning language', 'Phụ đề tiếng Trung': 'Chinese subtitles', 'Phụ đề tiếng Anh': 'English subtitles',
  'Thanh 1: giữ giọng cao và đều.': 'Tone 1: keep it high and level.', 'Thanh 2: đưa giọng từ giữa lên cao, gần như dấu sắc.': 'Tone 2: rise from middle to high.', 'Thanh 3: hạ giọng xuống thấp rồi hơi nhấc lên.': 'Tone 3: dip low, then lift slightly.', 'Thanh 4: từ cao xuống thật nhanh và dứt khoát.': 'Tone 4: fall fast and firmly from high.', 'Đọc nhẹ và ngắn.': 'Say it light and short.',
  'Bài kiểm tra đang được chuẩn bị. Bạn tự chọn trình độ nhé.': 'The test is being prepared. Please choose your level yourself.', 'Bài kiểm tra chưa sẵn sàng': 'The test is not ready yet', 'Đang mất mạng': 'You are offline', 'Bài này chưa lưu trên máy. Có mạng rồi mở lại nhé.': 'This lesson is not saved on your device. Open it again when you are online.',
  'Giữ ít nhất một ngày học.': 'Keep at least one study day.', 'Đã nghe đủ 2 lần.': 'You have listened twice.', 'Nhiều vai': 'Full cast', 'Giọng máy': 'Device voice'
});
EN_RX.unshift([/^Câu (\d+)$/, 'Sentence $1'], [/^Minh họa: (.*)$/, 'Illustration: $1'], [/^Cảnh (\d+): (.*)$/, 'Scene $1: $2'], [/^Nghe thử (.+)$/, (m, a) => 'Preview ' + (EN[a] || a)]);

/* vòng 5: Hôm nay, Thư viện, Bắt đầu lại */
i18nAdd({
  "Buổi học đầu tiên": "Your first lesson",
  "Đang học dở": "Pick up where you left off",
  "Cùng một âm, đổi thanh là ra từ khác. Nghe quen bốn thanh điệu trước, các bài sau sẽ dễ hơn.": "Same sound, different tone, different word. Get used to the four tones first and later lessons get easier.",
  "Nghe một bài ngắn, rồi nói theo từng câu. Máy chỉ cho bạn từ nào cần sửa.": "Listen to a short lesson, then repeat it sentence by sentence. The app shows you which words to fix.",
  "Chọn bài khác": "Choose another lesson",
  "Hôm nay còn": "Also today",
  "Kết quả tìm": "Search results",
  "Tất cả bài": "All lessons",
  "Dạng bài": "Type",
  "Bắt đầu lại": "Start over",
  "Xem lại màn mở đầu": "See the welcome screens again",
  "Kết quả học vẫn còn": "Your progress is kept",
  "Xóa hết, học lại từ đầu": "Erase everything and start again",
  "Cả tiếng Anh và tiếng Trung": "Both English and Chinese",
  "Xóa hết, học lại từ đầu?": "Erase everything and start again?",
  "Kết quả học, từ đã lưu, bản ghi âm và cài đặt của cả tiếng Anh lẫn tiếng Trung sẽ mất, không lấy lại được. Bộ nghe giọng đã tải vẫn giữ.": "Your results, saved words, recordings and settings in both English and Chinese will be gone for good. The downloaded speech recognizer stays.",
  "Xóa hết": "Erase everything"
});
i18nAdd({ 'Luyện lại cả bài': 'Redo the whole lesson' });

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
/* ---------- giao diện tiếng Trung (khóa = chuỗi tiếng Việt trong mã nguồn). Chuỗi mới: thêm cả ở i18n-en.js và ở đây. Kiểm thiếu: node tools/check_i18n.js ---------- */
i18nZh({
  /* mục chính, nút chung */
  'Hôm nay': '今天', 'Lộ trình': '路线', 'Âm & chữ': '发音汉字', 'Tin mới': '新闻', 'Thư viện': '课程库', 'Từ vựng': '词汇', 'Phát âm': '发音', 'Chữ Hán': '汉字', 'Cá nhân': '我的', 'Cá nhân và cài đặt': '个人与设置', 'Cài đặt': '设置',
  'Điều hướng chính': '主导航', 'VocabGo Shadowing, về Hôm nay': 'VocabGo Shadowing，回到今天', 'Quay lại': '返回', 'Đóng': '关闭', 'Hủy': '取消', 'Bỏ qua': '跳过', 'Tiếp tục': '继续', 'Tiếp': '下一题', 'Xong': '完成', 'Thoát': '退出', 'Thêm': '更多', 'Xóa': '删除', 'Hoàn tác': '撤销', 'Để sau': '以后再说', 'Bắt đầu': '开始', 'Thử lại': '再试一次', 'Tất cả': '全部', 'Khác': '其他', 'Đặt lại': '重置', 'Nhập': '导入', 'Gửi': '发送', 'Bấm': '点', 'Tải': '下载', 'Trang chủ': '首页',
  'Chuỗi ngày học': '连续学习天数', 'Đổi tiếng đang học': '更换学习语言', 'Ngôn ngữ': '语言',
  'Không mở được trang này': '页面打不开', 'Thử tải lại trang.': '请刷新页面。', 'Đang mất mạng': '网络已断开', 'Bài này chưa lưu trên máy. Có mạng rồi mở lại nhé.': '这一课还没存到手机里，联网后再打开吧。', 'Máy đang chặn lưu dữ liệu nên chưa đổi được ngôn ngữ.': '手机禁止保存数据，暂时换不了语言。',
  /* tiếng */
  'Tiếng Anh': '英语', 'Tiếng Trung': '中文', 'Tiếng Hàn': '韩语', 'Tiếng Thái': '泰语', 'Tiếng Pháp': '法语', 'Tiếng Đức': '德语', 'Tiếng Ý': '意大利语', 'Tiếng Tây Ban Nha': '西班牙语', 'Tiếng phổ thông': '普通话', 'Bạn học tiếng gì?': '你想学什么语言？', 'Sắp có': '即将推出',
  'Nhập môn': '入门', 'Đời thường': '日常', 'Kể chuyện': '讲故事', 'Bài nói': '演讲', 'Thanh điệu': '声调', 'Âm': '音', 'Nói cả câu': '整句', 'Nền tảng': '基础', 'Tiếng Anh đi làm': '职场英语', 'Chuyên nghiệp': '专业', 'Nâng cao': '高级', 'Thành thạo': '精通',
  /* mở đầu */
  'Luyện nói, mỗi ngày một chút': '每天开口说一点', 'Nghe': '听', 'Nói theo': '跟读', 'Nói': '说', 'Ôn lại': '复习', 'Đọc tin': '看新闻', 'Chấm điểm': '评分', 'Nhớ lâu': '记得牢',
  'Bạn nói': '我的语言', 'Bạn học': '我想学', 'Tên của bạn là gì?': '怎么称呼你？', 'Tên của bạn': '你的名字', 'Tên bạn': '你的名字', 'Bạn hiểu đến câu nào?': '你能看懂到哪一句？', 'Gợi ý cho bạn:': '建议：', 'Kiểm tra nhanh': '快速测试', 'Chưa học bao giờ': '从没学过', 'Chưa biết gì, học từ đầu': '零基础，从头学',
  'Giao tiếp cơ bản': '基本交流', 'Biết cơ bản': '会一点', 'Nói được': '能聊天', 'Mới bắt đầu': '初学', 'Hiểu câu ngắn, nói chậm': '听得懂慢速短句', 'Nói được việc hằng ngày': '能聊日常', 'Khá': '中级', 'Theo được họp và bài nói': '听得懂会议和演讲', 'Tốt': '高级', 'Nghe tốc độ tự nhiên': '听得懂正常语速',
  'Bạn học để làm gì?': '你为什么学？', 'Mỗi ngày bao nhiêu phút?': '每天学几分钟？', 'Tạo lộ trình': '生成路线', 'Đã sẵn sàng': '准备好了', 'Đã sẵn sàng,': '准备好了，', 'Xem lộ trình': '查看路线', 'Lộ trình của bạn': '你的路线', 'Bạn ở đây': '你在这里', 'Bài đầu tiên': '第一课', 'Học bài đầu tiên': '开始第一课', 'Vào học': '去学习',
  'Nói tiếng Anh tự tin hơn, mỗi ngày 15 phút.': '每天15分钟，更自信地说英语。', 'Nghe người đọc chuẩn, nói theo từng câu. App chấm điểm và nhắc bạn ôn đúng lúc.': '听标准朗读，一句一句跟读。应用会评分，并按时提醒复习。', 'Tôi muốn vào thẳng app': '直接进入', 'Chúng mình gọi bạn là gì?': '怎么称呼你？', 'Tên chỉ dùng để chào bạn mỗi ngày.': '名字只用来每天问候你。', 'Chọn một hoặc nhiều. Gợi ý bài sẽ ưu tiên theo mục tiêu này.': '可多选，会按目标推荐课程。',
  'Tiếng Anh của bạn đang ở đâu?': '你的英语在什么水平？', 'Chọn mức gần nhất, sau này đổi được.': '选最接近的，以后可以改。', 'Gợi ý từ giọng bạn:': '根据你的发音建议：', 'Mỗi ngày bạn dành bao nhiêu phút?': '每天学几分钟？', 'Ít mà đều đặn hiệu quả hơn nhiều mà bỏ dở.': '少而坚持，胜过多而放弃。', 'Nhẹ nhàng': '轻松', 'Một bài ngắn': '一节短课', 'Vừa đủ': '适中', 'Một bài và ôn nhanh': '一课加快速复习', 'Chăm chỉ': '努力', 'Thêm phát âm': '加发音练习', 'Tăng tốc': '加速', 'Hai bài mỗi ngày': '每天两课',
  'Học vào lúc nào?': '什么时候学？', 'Một khung giờ quen thuộc giúp giữ chuỗi ngày học.': '固定时间更容易坚持。', 'Sáng sớm': '清晨', 'Trưa': '中午', 'Tùy hôm': '不固定', 'Linh hoạt': '灵活', 'Đang chọn bài cho bạn…': '正在为你选课…', 'Lộ trình của bạn đã sẵn sàng': '你的路线准备好了', 'Xem Hôm nay': '查看今天', 'Kiểm tra nhanh · 3 phút': '快速测试 · 3分钟', 'Đọc theo vài câu, app gợi ý trình độ': '跟读几句，推荐水平',
  /* mục đích */
  'Công việc': '工作', 'Du lịch': '旅行', 'Tin tức': '新闻', 'Họp, thuyết trình, email': '开会、演讲、邮件', 'Du lịch & đời sống': '旅行与生活', 'Khách sạn, nhà hàng, giao tiếp': '酒店、餐厅、交流', 'Tin tức & bài nói': '新闻与演讲', 'Nghe báo, nghe ý tưởng hay': '听新闻，听好想法', 'Phát âm chuẩn hơn': '发音更准', 'Âm cuối, nối âm, trọng âm': '尾音、连读、重音', 'Mục đích học': '学习目的', 'Chưa chọn': '未选择',
  /* kiểm tra trình độ */
  'Kiểm tra trình độ': '水平测试', '3 phút': '3分钟', 'Bài kiểm tra chưa sẵn sàng': '测试还没准备好', 'Bài kiểm tra đang được chuẩn bị. Bạn tự chọn trình độ nhé.': '测试正在准备中，请先自己选择水平。', 'Nói vào micro, máy sẽ chấm': '对着麦克风说，自动评分', 'Dùng micro trên bàn phím để nói': '用键盘上的麦克风说', 'Chấm điểm thế nào?': '怎么评分？', 'Máy ghi lại lời bạn nói thành chữ rồi so từng từ với câu mẫu.': '把你说的话转成文字，再和例句逐词对比。', 'Bấm vào ô chữ, bật micro trên bàn phím rồi đọc. App so từng từ với câu mẫu.': '点输入框，打开键盘麦克风朗读，再和例句逐词对比。',
  'Phần 1/2 · Đọc theo': '第1部分 · 跟读', 'Phần 2/2 · Nghe hiểu': '第2部分 · 听力', 'Nghe câu mẫu': '听例句', 'Nghe mẫu, rồi bấm micro và đọc theo.': '先听例句，再点麦克风跟读。', 'Bấm vào đây, bật micro trên bàn phím rồi đọc câu trên': '点这里，打开键盘麦克风，读上面的句子', 'Đang nghe…': '正在听…', 'Đang chấm…': '正在评分…', 'Dừng và chấm': '停止并评分', 'Ghi âm': '录音', 'Câu bạn vừa đọc': '你刚读的句子', 'Câu tiếp': '下一句', 'Sang phần nghe': '进入听力', 'Bỏ qua câu này': '跳过这句', 'Nghe đoạn này': '听这段', 'Đã nghe đủ 2 lần.': '已经听了两遍。', 'Nghe tối đa 2 lần rồi trả lời.': '最多听两遍，然后回答。', 'Máy không phát được âm thanh. Đọc đoạn sau rồi trả lời:': '无法播放声音，请读下文后回答：', 'Đoạn tiếp': '下一段', 'Xem kết quả': '查看结果', 'Kết quả': '结果', 'Trình độ gợi ý': '建议水平', 'Nghe hiểu': '听力', 'Cần luyện': '需要练习', 'bỏ qua': '已跳过', 'Câu đầu còn khó, nên bài kiểm tra dừng ở đây.': '第一句还有点难，测试到这里结束。', 'Dùng kết quả này': '使用这个结果', 'Tự chọn lại': '自己选择', 'Tự chọn': '自选', 'Đã cập nhật trình độ.': '水平已更新。', 'Bạn có thể thử lại 1 lần': '还可以再试一次', 'Đã ghi điểm cao nhất': '已记录最好成绩', 'Bạn đọc lại được 1 lần nữa.': '还可以再读一次。', 'Câu đọc theo': '跟读句子',
  /* hôm nay */
  'Chào': '你好，', 'Chào bạn': '你好', 'Chưa học': '未学', 'Đang học': '学习中', 'Đã học': '已学', 'Học lại': '重学', 'Học tiếp': '继续学', 'Đã hoàn thành bài hôm nay': '今天的课学完了', 'Gợi ý cho bạn': '为你推荐', 'Củng cố từ vựng': '巩固生词', 'cụm cần ôn': '个待复习', 'Hôm nay đã ôn xong': '今天复习完了', 'Ôn tổng hợp': '综合复习', 'Bạn đã hoàn thành lộ trình': '你已走完整条路线', 'Mở Thư viện': '打开课程库', 'Xem tất cả': '查看全部', 'Chưa tải được thư viện bài': '课程加载失败', 'Kiểm tra mạng rồi mở lại app.': '检查网络后重新打开。',
  'Đổi bài': '换一课', 'Đổi bài hôm nay': '更换今天的课', 'Thay cho': '替换', 'Chọn từ thư viện': '从课程库选', 'Không còn bài khác cùng trình độ.': '没有同水平的其他课了。', 'Đã đổi bài.': '已更换。', 'Chọn bài thay cho hôm nay': '选一课替换今天的',
  /* lộ trình */
  'Bài học': '课程', 'Chọn cấp độ': '选择级别', 'Học thử': '试学', 'Thử': '试试', 'Ôn tập cuối chặng': '阶段复习', 'Xem trên lộ trình': '在路线中查看', 'Chưa có bài ở cấp này.': '这一级还没有课。', 'Theo lộ trình': '按路线', 'trình độ của bạn': '你的水平', 'có thể bỏ qua': '可跳过', 'Bạn bắt đầu ở đây': '从这里开始', 'Lộ trình từ A1 đến C1+': '从A1到C1+的路线',
  /* thư viện */
  'Tìm bài, cụm từ…': '搜索课程、词语…', 'Tìm bài, cụm từ': '搜索课程、词语', 'Chủ đề': '主题', 'Trình độ': '水平', 'Độ dài': '时长', 'Dưới 1 phút': '1分钟以内', '1–3 phút': '1–3分钟', 'Bài dài': '长课', 'Bỏ lọc': '清除筛选', 'Không có bài phù hợp': '没有符合的课程', 'Không có phim phù hợp': '没有符合的短片', 'Thử bỏ bớt bộ lọc.': '试试减少筛选条件。', 'Đời sống': '生活', 'Hội thoại': '对话', 'Đọc theo nhịp': '节奏朗读', 'Hát theo': '跟唱', 'Phim ngắn': '短片', 'Loại bài': '类型', 'Mẫu câu': '句型', 'Tình huống': '情景', 'Chuyện kể': '故事', 'Bài hát': '歌曲', 'Bài thơ': '古诗',
  /* bài học */
  'Đang tải bài…': '正在加载…', 'Không tìm thấy bài': '找不到这一课', 'Bài này chưa có dữ liệu': '这一课还没有内容', 'Về Thư viện': '回课程库', 'Điều đọng lại': '一句话记住', 'Phát bài': '播放', 'Đổi ảnh': '更换图片', 'Chế độ học': '学习方式', 'Từng câu': '逐句', 'Cả bài': '整篇', 'Phần': '部分', 'Lần': '第', 'Cảnh': '场景', 'Nghe bài': '听课文', 'Nghe cả bài': '听全文', 'Tập từng câu': '逐句练习', 'Đọc nội dung bài': '阅读课文', 'Tạm dừng': '暂停', 'Bản dịch': '翻译', 'Hiện bản dịch': '显示翻译', 'Hiện bản dịch tiếng Việt': '显示越南语翻译', 'Bản dịch tiếng Việt': '越南语翻译', 'Dịch câu này': '翻译这句', 'Nói theo từng câu': '逐句跟读', 'Nói theo cả bài': '整篇跟读', 'Tự động': '自动', 'Tự chạy': '自动播放',
  'Nghe trước, đọc sau': '先听后看', 'Phụ đề đang tắt': '字幕已关闭', 'Hiện phụ đề': '显示字幕', 'Nghe lại có phụ đề': '带字幕再听一遍', 'Xem chữ ngay': '直接看文字', 'Thử đoán xem bài nói về điều gì.': '猜猜这一课讲什么。',
  'Trình phát': '播放器', 'Câu trước': '上一句', 'Câu sau': '下一句', 'Phát': '播放', 'Vị trí trong bài': '播放位置', 'Tốc độ': '语速', 'Giọng đọc': '朗读声音', 'Phụ đề': '字幕', 'Phím tắt': '快捷键', 'Chưa có giọng đọc cho bài này.': '这一课还没有录音。',
  'Phát / dừng': '播放 / 暂停', 'Bắt đầu / dừng ghi âm': '开始 / 停止录音', 'Câu trước / sau': '上一句 / 下一句', 'Câu tiếp, chấm điểm': '下一句，评分', 'Bật/tắt phụ đề': '开关字幕', 'Bật/tắt bản dịch': '开关翻译', 'Tốc độ 0.5x đến 1.5x': '语速 0.5x 到 1.5x', 'Đóng cửa sổ': '关闭窗口', 'Mẹo: Space phát/dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.': '提示：空格播放/暂停，←/→ 换句，R 录音。点键盘图标查看全部。',
  'Giọng Mỹ · nữ': '美音 · 女声', 'Giọng Mỹ · nam': '美音 · 男声', 'Giọng Mỹ · nam trẻ': '美音 · 青年男声', 'Giọng Anh · nữ': '英音 · 女声', 'Nhiều vai': '多角色', 'Mỗi người một giọng': '每人一个声音', 'Giọng máy': '系统语音', 'Giọng có sẵn trên máy': '手机自带的声音', 'Giọng của Claude': 'Claude 的声音', 'Giọng nữ': '女声', 'Giọng nam': '男声', 'Có nhạc': '带音乐', 'Nhạc đệm, lời chạy theo': '伴奏加滚动歌词', 'Mỹ': '美', 'Anh': '英', 'Người đọc': '旁白',
  'Cụm từ trong bài': '本课词语', 'Lưu tất cả': '全部收藏', 'Đã lưu tất cả': '已全部收藏', 'Lưu': '收藏', 'Bỏ lưu': '取消收藏', 'Đã lưu': '已收藏', 'Luyện nói cụm này': '练说这个词', 'Luyện nói': '练说', 'Nghĩa': '意思', 'Ghi chú': '备注', 'Ví dụ': '例句', 'Trong bài': '课文中', 'Nghe cụm từ': '听词语', 'Nghe ví dụ': '听例句', 'Nghe câu trong bài': '听课文句子', 'Đã lưu vào Từ vựng.': '已加入词汇。', 'Đã bỏ khỏi Từ vựng.': '已从词汇移除。', 'Đã xóa khỏi Từ vựng.': '已从词汇删除。',
  'Giải thích bài này': '课文讲解', 'Ngữ pháp trong bài': '本课语法', 'Phát âm trong bài': '本课发音', 'Câu hỏi hiểu bài': '理解练习', 'Kể lại': '复述', 'Kể lại bằng lời của bạn trong 30 đến 60 giây.': '用自己的话复述30到60秒。', 'Ghi âm kể lại': '录下复述', 'Dừng ghi': '停止录音', 'Đang ghi…': '录音中…', 'Đúng.': '对。', 'Chưa đúng.': '不对。',
  'Chưa phát được câu này. Bạn thử lại nhé.': '这句没播放出来，请再试一次。', 'Đã bật phụ đề': '字幕已打开', 'Đã tắt phụ đề': '字幕已关闭', 'Đã bật bản dịch': '翻译已打开', 'Đã tắt bản dịch': '翻译已关闭', 'Máy này chưa có giọng đọc tiếng Anh.': '这部手机没有英语语音。', 'Máy này chưa có giọng đọc tiếng Trung.': '这部手机没有中文语音。', 'Đang tải ảnh lên…': '正在上传图片…', 'Đã đổi ảnh minh họa.': '图片已更换。', 'Chưa tải được ảnh.': '图片上传失败。',
  /* luyện nói */
  'Nghe mẫu': '听示范', 'Nghe chậm': '慢速听', 'Đạt': '达标', 'Cần cố gắng': '继续加油', 'Chưa đạt': '未达标', 'Đọc lại': '再读一遍', 'Giọng bạn': '你的声音', 'Gần đúng': '差不多', 'Rõ và đủ từ': '清楚完整', 'Luyện thêm câu này': '这句再练练', 'Gần đúng, xem lại từ gạch đỏ': '差不多，看看标红的词', 'Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.': '没听到声音，请大声清楚一点。', 'Chưa mở được micro.': '麦克风打不开。', 'Bạn chưa nói hay gõ gì.': '你还没说，也没输入。', 'Nói bằng micro bàn phím hoặc gõ lại': '用键盘麦克风说，或输入文字', 'Câu bạn vừa nói': '你刚说的句子',
  'Điểm hiện khi hết bài.': '读完后显示结果。', 'Bài phát liền một mạch, bạn nói theo ngay sau người đọc.': '连续播放，你紧跟着读。', 'Hết bài, máy chấm từng câu.': '读完后逐句评分。', 'Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có điểm.': '这台设备不能评分，但仍可以练习。', 'Giọng của bạn được ghi lại để so với giọng mẫu.': '会录下你的声音，和示范对比。', 'Tùy chọn': '选项', 'Kết thúc': '结束', 'Đã tạm dừng': '已暂停', 'Đến lượt bạn': '轮到你了', 'Nói lại câu trên': '重复上面的句子', 'Đang nghe bạn nói': '正在听你说', 'Tự chuyển câu': '自动换句', 'Thời gian dừng': '停顿时间', 'Lặp mỗi câu': '每句重复', 'Chuyển câu khi tôi nói xong': '我说完就换句', 'Cài đặt tự chuyển câu': '自动换句设置', 'Máy đọc một câu rồi dừng cho bạn nói lại.': '读一句，停一下，你来重复。',
  'Làm lại': '重做', 'Về phần Nghe': '回到听力', 'Nói theo ngay sau người đọc. Hết bài mới chấm điểm.': '紧跟着读，读完再评分。', 'Cả bài một lượt': '整篇一次读完', 'Mở khi xong các phần': '完成各部分后开启', 'chưa làm': '未做', 'Đã nghe xong': '听完了', 'Đã xem xong': '看完了', 'Phim tiếp theo': '下一部短片', 'Bài hát tiếp theo': '下一首歌', 'Bài tiếp theo': '下一课', 'Nói tiếp': '继续说', 'Hai ngày nữa, app sẽ nhắc luyện lại bài này.': '两天后会提醒你再练这一课。',
  'Đọc rõ đuôi -s: để hơi xì nhẹ, cổ không rung.': '词尾 -s 读清楚：轻轻送气，喉咙不振动。', 'Đuôi -s ở đây đọc là z: cổ hơi rung.': '这里的 -s 读 z：喉咙微微振动。', 'Âm cuối ở đây là z: cổ hơi rung, đừng đọc thành s.': '词尾是 z：喉咙微微振动，别读成 s。', 'Đuôi -es ở đây đọc thành một tiếng riêng, nghe như “ịz”.': '这里的 -es 单独读一个音节“iz”。', 'Từ này kết thúc bằng s: để hơi xì nhẹ, cổ không rung.': '词尾是 s：轻轻送气，喉咙不振动。',
  'Thanh 1: giữ giọng cao và đều.': '一声：又高又平。', 'Thanh 2: đưa giọng từ giữa lên cao, gần như dấu sắc.': '二声：从中间往上升。', 'Thanh 3: hạ giọng xuống thấp rồi hơi nhấc lên.': '三声：先降到低处，再微微上扬。', 'Thanh 4: từ cao xuống thật nhanh và dứt khoát.': '四声：从高处快速降下来。', 'Đọc nhẹ và ngắn.': '读得又轻又短。', 'Nghe mẫu, đọc to theo 2–3 lần rồi nói lại cả câu.': '听示范，大声跟读两三遍，再说整句。',
  'Đặt đầu lưỡi giữa hai hàm răng rồi thổi nhẹ. Đừng đọc thành “t” hay “đ”.': '舌尖放在上下牙之间，轻轻吹气。', 'Đuôi -ed đọc là t, d hoặc ịd. Đừng bỏ âm cuối.': '词尾 -ed 读 t、d 或 id，不要漏掉。', 'Đọc rõ âm cuối. Từ sau bắt đầu bằng a, e, i, o, u thì đọc nối sang.': '词尾读清楚，后面是元音就连读。', 'Đọc liền nhau, đừng chèn “ơ” vào giữa.': '连着读，中间不要加音。', 'Hết từ, đưa đầu lưỡi chạm phía sau răng trên.': '读完时舌尖碰到上牙后面。', 'Tròn môi, lưỡi lùi lại một chút, như khi nói “suỵt”.': '圆唇，舌头往后一点，像说“嘘”。', 'v: răng trên chạm môi dưới. w: tròn môi, răng không chạm môi.': 'v：上牙碰下唇。w：圆唇，牙不碰唇。',
  'âm th': 'th 音', 'đuôi -ed': '词尾 -ed', 'đuôi -s': '词尾 -s', 'âm cuối t, k, p': '词尾 t、k、p', 'hai, ba âm đi liền ở đầu từ': '词首连音', 'âm l ở cuối từ': '词尾 l', 'âm sh': 'sh 音', 'âm v và w': 'v 和 w',
  'Đã có bộ nghe giọng trong máy': '语音识别包已下载', 'Tải chưa xong. Kiểm tra mạng rồi thử lại.': '下载没完成，检查网络后再试。',
  /* phát âm */
  'Nối từ, nhấn từ, lên xuống giọng': '连读、重音、语调', 'Từ đọc khác chữ viết': '读音和拼写不同的词', 'Nên học trước': '建议先学', 'Từ hay đọc sai': '容易读错的词', 'Hay đọc sai:': '常读错成：', 'Theo kết quả kiểm tra': '根据测试结果', 'Cần luyện:': '需要练习：', 'Chưa có bài phát âm': '还没有发音课', 'Nội dung đang được chuẩn bị.': '内容正在准备中。', 'Nghe và nói': '听和说', 'Luyện câu': '练句子', 'Nghe đoạn': '听这段', 'Nói theo đoạn này': '跟读这段', 'Giải thích chi tiết': '详细讲解', 'Hoàn thành': '完成', 'Đã hoàn thành': '已完成', 'Đã học xong bài phát âm.': '这节发音课学完了。', 'Nói và chấm': '说并评分', 'Không tìm thấy bài phát âm': '找不到这节发音课', 'Về Phát âm': '回到发音',
  /* chữ Hán */
  'Nét và thứ tự viết': '笔画和笔顺', '8 nét, 7 quy tắc': '8种笔画，7条规则', '8 nét cơ bản': '8种基本笔画', '7 quy tắc thứ tự nét': '7条笔顺规则', 'Học bộ chữ đầu tiên': '学第一组汉字', 'Xem 8 nét cơ bản trước': '先看8种基本笔画', 'Chưa có bài chữ Hán': '还没有汉字课', 'chữ đã học': '个已学', 'Ôn nhanh': '快速复习', 'Học từng chữ': '逐字学习', 'Chữ tiếp': '下一个', 'Các chữ trong bộ': '本组汉字', 'Lùi một nét': '后退一笔', 'Chạy lại các nét': '重播笔顺', 'Thêm một nét': '前进一笔', 'Chậm': '慢速', 'Chạy chậm': '慢速播放', 'Nghe chữ này': '听这个字', 'Nghe từ này': '听这个词', 'Âm Hán Việt': '汉越音', 'Gồm': '组成', 'Nghe câu này': '听这句', 'Học cả bộ': '学整组',
  'Ôn chữ đã học': '复习学过的字', 'Đang chuẩn bị…': '正在准备…', 'Chưa có chữ để ôn': '还没有可复习的字', 'Học vài chữ rồi quay lại nhé.': '先学几个字再来吧。', 'Nét nào viết tiếp theo?': '下一笔是哪一笔？', 'Chữ nào có nghĩa này?': '哪个字是这个意思？', 'Bạn vừa nghe chữ nào?': '你听到的是哪个字？', 'Nghe lại': '再听一遍', 'Đúng rồi': '答对了', 'Chưa đúng': '不对', 'Bấm vào chữ để xem lại': '点汉字再看一遍', 'Bạn nhớ hết các chữ này.': '这些字你都记住了。', 'Bộ tiếp theo:': '下一组：', 'Ôn lại chữ sai': '复习错字', 'Ôn lần nữa': '再练一次', 'Về bộ chữ': '回到本组', 'Về Âm & chữ': '回到发音汉字',
  /* từ vựng, ôn tập */
  'Cụm từ': '词语', 'Câu cần luyện': '待练句子', 'Ôn tập': '复习', 'Cần ôn': '待复习', 'Đã thuộc': '已掌握', 'đã thuộc': '已掌握', 'cần ôn hôm nay': '今天待复习', 'Theo bài': '按课程', 'Ngày lưu': '收藏日期', 'Sắp xếp': '排序', 'Chưa có cụm từ nào': '还没有词语', 'Bấm vào chữ gạch chân trong bài để lưu. Học xong bài, cụm từ tự vào đây.': '点课文里带下划线的词收藏。学完一课，词语会自动进来。', 'Luyện tất cả': '全部练习', 'Chưa có câu nào cần luyện': '没有待练的句子', 'Câu chưa đạt sẽ nằm ở đây.': '未达标的句子会出现在这里。', 'Hôm nay không có cụm cần ôn': '今天没有要复习的词语', 'Bắt đầu ôn': '开始复习', 'Ôn lại cụm đã thuộc': '重温已掌握的词语', 'Ôn tổng hợp các bài trước': '综合复习学过的课', 'Cụm đã thuộc': '已掌握的词语', 'Nói bằng tiếng Anh': '用英语说', 'Nói bằng tiếng Trung': '用中文说', 'Lật thẻ': '翻面', 'Quên': '忘了', 'Chưa chắc': '不确定', 'Nhớ rõ': '记得', 'Ngày mai': '明天', 'Luyện nói câu': '练说句子', 'Ôn tập hôm nay': '今天的复习', 'Chưa có gì để ôn': '还没有要复习的', 'Học xong một bài là có cụm từ để ôn.': '学完一课就有词语可以复习。', 'Xong buổi ôn.': '复习完成。', 'Về Hôm nay': '回到今天', 'Đang chuẩn bị câu…': '正在准备句子…', 'Cụm từ này sẽ được ôn lại hằng ngày.': '这个词语会每天复习。',
  /* cá nhân, cài đặt */
  'Bạn': '你', 'Giao diện': '主题', 'Theo máy': '跟随系统', 'Sáng': '浅色', 'Tối': '深色', 'Biển': '海洋', 'Hoàng hôn': '日落', 'Rừng': '森林', 'Học tập': '学习', 'Tiếng đang học': '学习语言', 'Lịch học': '学习计划', 'Nghe và đọc': '听和读', 'Giọng đọc và tốc độ': '声音和语速', 'Tốc độ mặc định': '默认语速', 'Cỡ chữ': '字号', 'Cỡ chữ bài học': '课文字号', 'Vừa': '中', 'Lớn': '大', 'Rất lớn': '特大', 'Luôn hiện bản dịch': '始终显示翻译', 'Hiện pinyin': '显示拼音', 'Tự chuyển câu trên máy tính': '在电脑上自动换句', 'Ứng dụng': '应用', 'Ngôn ngữ hiển thị': '界面语言', 'Dữ liệu': '数据', 'Dữ liệu của bạn': '你的数据', 'Kết quả học tập': '学习成果', 'ngày liên tiếp': '天连续学习', 'phút': '分钟', 'câu đã nói': '句已说', 'Số phút học 7 ngày qua': '近7天学习分钟数', '7 ngày qua': '近7天', 'Mỗi ngày': '每天', 'Bộ nghe giọng': '语音识别',
  'Cách học': '学习方式', 'Tự chọn bài': '自己选课', 'Phút mỗi ngày': '每天分钟数', 'Ngày học': '学习日', 'Giờ học': '学习时间', 'Giờ nhắc': '提醒时间', 'Giờ': '时', 'Phút': '分', 'Nhắc tôi học': '提醒我学习', 'Cần cho phép thông báo': '需要允许通知', 'Giữ ít nhất một ngày học.': '至少保留一天。', 'Bài học được xếp lại theo cấp mới. Kết quả cũ vẫn còn.': '课程会按新水平重排，原有成绩保留。',
  'Dữ liệu lưu trên máy này.': '数据保存在本机。', 'Dữ liệu lưu trên máy và đồng bộ với Claude.': '数据保存在本机，并与 Claude 同步。', 'Kết quả học lưu trên máy này. Khi đổi máy, xuất dữ liệu rồi nhập ở máy mới.': '学习记录保存在本机。换手机时，先导出，再到新手机导入。', 'Xuất dữ liệu': '导出数据', 'Nhập dữ liệu': '导入数据', 'Đặt lại toàn bộ': '全部重置', 'Nhập dữ liệu?': '导入数据？', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng file vừa chọn.': '本机现有数据会被所选文件替换。', 'Đặt lại toàn bộ?': '全部重置？', 'Tiến độ, từ vựng và lịch học trên máy này sẽ bị xóa. Nên xuất dữ liệu trước.': '本机的进度、生词和计划都会删除，建议先导出。', 'Xóa và đặt lại': '删除并重置', 'Đã xuất file dữ liệu.': '数据文件已导出。', 'Đã nhập dữ liệu.': '数据已导入。', 'File không đúng định dạng của VocabGo.': '这不是 VocabGo 的数据文件。', 'File này là dữ liệu tiếng Trung. Bạn đổi tiếng đang học rồi nhập lại nhé.': '这是中文学习数据，请先切换学习语言再导入。', 'File này là dữ liệu tiếng Anh. Bạn đổi tiếng đang học rồi nhập lại nhé.': '这是英语学习数据，请先切换学习语言再导入。',
  /* Mentor */
  'Hỏi Mentor về bài này…': '向 Mentor 提问…', 'Câu hỏi': '问题', 'Tóm tắt bài này giúp tôi': '帮我总结这一课', 'Giải thích câu khó nhất trong bài': '讲讲最难的一句', 'Cho tôi thêm ví dụ với các cụm từ trong bài': '用本课词语多举几个例子', 'Tôi nên luyện âm nào ở bài này?': '这一课我该练哪些音？', 'Mentor đang bận, thử lại sau một lát.': 'Mentor 正忙，请稍后再试。', 'Mentor chưa trả lời được, thử hỏi lại nhé.': 'Mentor 没答上来，再问一次吧。', 'Trang chưa được phép dùng Mentor AI.': '这个页面不能使用 Mentor AI。',
  /* tin */
  'Thời sự mỗi ngày, bằng tiếng Anh': '每日英语新闻', 'Chưa có tin': '还没有新闻', 'Tin mới lên mỗi sáng.': '每天早上更新。', 'Tin viết cho trình độ B1 trở lên. Thấy khó, bạn bật bản dịch và nghe 0.75x.': '新闻适合 B1 以上。觉得难就打开翻译，用 0.75x 听。', 'Chưa có tin ở trình độ này': '这个水平还没有新闻', 'Hôm qua': '昨天', 'Ban biên tập VocabGo': 'VocabGo 编辑部',
  'Kinh tế': '经济', 'Công nghệ': '科技', 'Việc làm': '就业', 'Sức khỏe': '健康', 'Môi trường': '环境', 'Xã hội': '社会', 'Văn hóa': '文化', 'Giáo dục': '教育', 'Việt Nam': '越南', 'Thế giới': '国际', 'Khoa học': '科学', 'Đô thị': '城市', 'Thời sự': '时事', 'Nhịp điệu': '节奏',
  'Gia đình': '家庭', 'Chi tiêu': '花钱', 'Suy ngẫm': '思考', 'Nhân sự': '人事', 'Công nghệ, AI': '科技与AI', 'Ăn uống': '饮食', 'Cuộc họp': '会议', 'Email': '邮件', 'Mua sắm': '购物', 'Tình bạn': '友情', 'Thuyết trình': '演讲', 'Đàm phán': '谈判', 'Bắt chuyện': '闲聊', 'Khám bệnh': '看病', 'Ngân hàng': '银行', 'Động lực': '动力', 'Sản phẩm': '产品', 'Góp ý': '反馈', 'Phỏng vấn': '面试', 'Văn phòng': '办公室', 'Làm quen': '认识', 'Âm nhạc': '音乐', 'Hằng ngày': '日常', 'Bạn bè': '朋友', 'Thời tiết': '天气', 'Thành phố': '城市', 'Họp nhanh': '短会', 'Quyết định': '决定', 'Nhà ở': '住房', 'Hàng xóm': '邻居', 'Dân ca': '民歌', 'Sự nghiệp': '职业', 'Sống khỏe': '健康生活',
  /* phim */
  'Lời thoại': '台词', 'Xem phim': '看短片', 'Nhân vật': '人物', 'Chọn cảnh': '选择场景', 'Phụ đề tiếng Anh': '英文字幕', 'Phụ đề tiếng Trung': '中文字幕', 'Phụ đề đang tắt. Bật EN hoặc VI để xem lời thoại.': '字幕已关闭，打开 EN 或 VI 查看台词。', 'Đã xem': '已看', 'Đang xem': '在看', 'Hài': '喜剧', 'Hoạt hình hài': '搞笑动画', 'Hoạt hình đời thường': '生活动画', 'Hài ấm áp': '温馨喜剧', 'Hài công sở': '办公室喜剧', 'Hoạt hình kỳ ảo': '奇幻动画', 'Hài nhẹ nhàng': '轻喜剧', 'Bí ẩn': '悬疑', 'Phiêu lưu': '冒险', 'Hành động': '动作', 'Phi vụ': '谍战', 'Chuyện tòa soạn': '新闻编辑室', 'Khoa học viễn tưởng': '科幻'
}, [
  [/^(Chủ Nhật|Thứ Hai|Thứ Ba|Thứ Tư|Thứ Năm|Thứ Sáu|Thứ Bảy), (\d+)\/(\d+)(?:\/(\d+))?$/, (m, d, a, b, y) => `${y ? y + '年' : ''}${+b}月${+a}日 ${({ 'Chủ Nhật': '星期日', 'Thứ Hai': '星期一', 'Thứ Ba': '星期二', 'Thứ Tư': '星期三', 'Thứ Năm': '星期四', 'Thứ Sáu': '星期五', 'Thứ Bảy': '星期六' })[d]}`],
  [/^(T[2-7]|CN)$/, (m, d) => ({ T2: '一', T3: '二', T4: '三', T5: '四', T6: '五', T7: '六', CN: '日' })[d]],
  [/^Chào (.+)$/, '你好，$1'], [/^(\d+)\/(\d+) phút$/, '$1/$2分钟'], [/^(\d+) phút$/, '$1分钟'], [/^(\d+) giây$/, '$1秒'], [/^(\d+) phút mỗi ngày$/, '每天$1分钟'], [/^(\d+) phút · (\d+) ngày\/tuần$/, '$1分钟 · 每周$2天'],
  [/^(\d+) ngày$/, '$1天'], [/^(\d+) ngày liên tiếp$/, '连续$1天'], [/^(\d+) ngày nữa$/, '$1天后'], [/^Chuỗi (\d+) ngày$/, '连续$1天'], [/^(\d+) bài$/, '$1课'], [/^(\d+) câu$/, '$1句'], [/^(\d+) cụm$/, '$1个词语'], [/^(\d+) phim$/, '$1部短片'], [/^(\d+) cảnh$/, '$1个场景'], [/^(\d+) chữ$/, '$1个字'],
  [/^Chặng (\d+)$/, '第$1站'], [/^Chặng (\d+): (.+)$/, (m, a, r) => `第${a}站：${trStr(r)}`], [/^(\d+)\/(\d+) chặng$/, '$1/$2站'], [/^(\d+)\/(\d+) mục$/, '$1/$2项'], [/^Bắt đầu từ chặng (\d+)$/, '从第$1站开始'], [/^Bước (\d+)\/(\d+)$/, '第$1步，共$2步'],
  [/^Chặng này thuộc cấp (.+), cao hơn trình độ của bạn\..*$/, '这一站是 $1，比你的水平高。觉得难就打开翻译，用 0.75x 听。'], [/^Bài cấp (.+), cao hơn trình độ của bạn\..*$/, '这一课是 $1，比你的水平高。觉得难就打开翻译，用 0.75x 听。'], [/^Học thử bài cấp (.+), trình độ của bạn vẫn giữ nguyên\.$/, '试学 $1 的课，你的水平不变。'], [/^Thử cấp (.+)$/, '试试 $1'], [/^Bài mở đầu · (.+)$/, (m, a) => '开头几课 · ' + trStr(a)], [/^Đã đổi sang (.+)\.$/, '已换到 $1。'], [/^Đã lên cấp (.+)\. .*$/, '升到 $1 了，有一次复习等着你。'],
  [/^Ôn (\d+) cụm$/, '复习$1个词语'], [/^(\d+) cụm cần ôn hôm nay$/, '今天有$1个词语要复习'], [/^Ôn tổng hợp sau (\d+) bài$/, '学完$1课后的综合复习'], [/^Ôn cuối cấp(?: ·)? (.+)$/, '$1 升级复习'], [/^Đã ôn (\d+) cụm$/, '复习了$1个词语'], [/^Thẻ (\d+)\/(\d+)$/, '第$1张，共$2张'], [/^Đã nói đúng (\d+)\/(\d+) lần$/, '说对 $1/$2 次'], [/^(\d+)\/(\d+) lần đúng$/, '说对 $1/$2 次'], [/^Đã thuộc “(.+)”\.$/, '已掌握“$1”。'], [/^Từ bài: (.+)$/, '来自：$1'], [/^(\d+)\. Cụm từ \((\d+)\)$/, '$1. 词语（$2）'], [/^(\d+)\. Câu \((\d+)\)$/, '$1. 句子（$2）'], [/^(\d+)\. Cụm từ$/, '$1. 词语'], [/^từ cần luyện: (.+)$/, '待练：$1'], [/^Cụm: (.+)$/, '词语：$1'], [/^Cụm từ:? (.+)$/, '词语：$1'], [/^Cụm từ trong bài \((\d+)\)$/, '本课词语（$1）'],
  [/^(\d+) lần đúng \(từ (\d+) điểm\)\. Đủ (\d+) lần là thuộc một cụm\.$/, '说对$1次。同一个词语说对$3次就算掌握。'], [/^Nhìn nghĩa tiếng Việt, nói cụm (?:tiếng Anh|tiếng Trung)\..*đủ (\d+) lần.*$/, '看越南语意思，说出词语。说对$1次就算掌握。'],
  [/^Phần 1: đọc theo (\d+) câu\. Phần 2: nghe và trả lời câu hỏi\.$/, '第1部分：跟读$1句。第2部分：听后答题。'], [/^Phần (\d+)$/, '第$1部分'], [/^Phần (\d+) · (.+)$/, (m, a, r) => `第${a}部分 · ${trStr(r)}`], [/^Đoạn (\d+)\/(\d+)$/, '第$1段，共$2段'], [/^Nói câu (\d+)$/, '跟读第$1句'], [/^(\d+)\/(\d+) câu đúng$/, '答对 $1/$2 题'], [/^Phát âm: (\d+)\/100$/, '发音：$1/100'], [/^Điểm đầu vào (\d+)\/100$/, '入门测试 $1/100'], [/^(\d+) đã học$/, '已学$1课'], [/^Cần luyện: (.+)\.$/, (m, r) => '需要练习：' + r.split(', ').map(trStr).join('、')],
  [/^Câu (\d+)$/, '第$1句'], [/^Câu (\d+)\/(\d+)$/, '第$1句，共$2句'], [/^Cảnh (\d+)$/, '场景$1'], [/^Cảnh (\d+)\/(\d+)$/, '场景 $1/$2'], [/^Cảnh (\d+)(?::| ·) (.*)$/, '场景$1 · $2'], [/^Phim: (.*)$/, '短片：$1'], [/^Bài (\d+)\/(\d+)$/, '第$1课，共$2课'],
  [/^Đúng (\d+)\/(\d+) (từ|chữ)$/, (m, a, b, u) => `对了 ${a}/${b} 个${u === 'chữ' ? '字' : '词'}`], [/^Đúng (\d+)\/(\d+) câu$/, '答对 $1/$2 题'], [/^Đã lưu (\d+) cụm vào Từ vựng\.$/, '已收藏$1个词语。'], [/^Đã thêm (\d+) câu vào mục Câu cần luyện\.$/, '已加入$1个待练句子。'], [/^Còn (\d+) câu chưa nói$/, '还有$1句没说'], [/^Đang tải bộ nghe giọng (\d+)%$/, '正在下载语音识别包 $1%'], [/^Tải bộ nghe giọng về máy \((\d+) MB, một lần\).*$/, '下载语音识别包（$1 MB，只需一次），识别更准，还能回听自己的声音。'], [/^Tốc độ (.+)x$/, '语速 $1x'], [/^Máy nghe(?: được)?: (.+)$/, '听到的是：$1'],
  [/^Nét (\d+)\/(\d+)$/, '$1/$2笔'], [/^(\d+) nét$/, '$1笔'], [/^Nét (\d+)$/, '笔画$1'], [/^Ôn (\d+) chữ này$/, '复习这$1个字'], [/^Đây là nét thứ (\d+) trong (\d+) nét\.$/, '这是$2笔中的第$1笔。'], [/^Thứ tự nét của chữ (.+)$/, '“$1”的笔顺'], [/^Chữ (.+)$/, '汉字 $1'],
  [/^(.+)\. Mình đã đọc bài “(.+)”\. Bạn muốn hỏi gì.*$/, (m, a, b) => `${trStr(a)}！我读过《${b}》了。想问什么：意思、语法、词语用法还是发音？`],
  [/^Nghe thử (.+)$/, (m, a) => '试听 ' + trStr(a)], [/^Nghe chậm (.+)$/, '慢速 $1'], [/^Nghe (.+)$/, '听 $1'], [/^Minh họa: (.*)$/, '插图：$1'], [/^Lần (\d+)$/, '第$1遍'],
  [/^(HSK \d|A1|A2|B1|B2|C1\+?) (.+)$/, (m, a, b) => a + ' ' + trStr(b)],
  [/^(.+?)( (?:II|III|IV|V))?$/, (m, a, n) => { const p = a.split(/ & |, /); return p.length > 1 && p.every(x => ZH[x]) ? p.map(x => ZH[x]).join('、') + (n || '') : m; }]
]);

/* mục Âm & chữ và bài kiểm tra: bản tiếng Anh */
i18nAdd({
  'Âm & chữ': 'Sounds & 字', 'Chữ Hán': 'Characters', 'Nét và thứ tự viết': 'Strokes and stroke order', '8 nét, 7 quy tắc': '8 strokes, 7 rules', '8 nét cơ bản': '8 basic strokes', '7 quy tắc thứ tự nét': '7 stroke order rules', 'Học bộ chữ đầu tiên': 'Learn the first set', 'Xem 8 nét cơ bản trước': 'See the 8 basic strokes first', 'Chưa có bài chữ Hán': 'No character lessons yet', 'chữ đã học': 'characters learned', 'Ôn nhanh': 'Quick review', 'Học từng chữ': 'Learn one by one', 'Chữ tiếp': 'Next', 'Các chữ trong bộ': 'Characters in this set',
  'Lùi một nét': 'Back one stroke', 'Chạy lại các nét': 'Replay strokes', 'Thêm một nét': 'Forward one stroke', 'Chậm': 'Slow', 'Chạy chậm': 'Play slowly', 'Nghe chữ này': 'Hear this character', 'Nghe từ này': 'Hear this word', 'Âm Hán Việt': 'Sino-Vietnamese', 'Gồm': 'Parts', 'Nghe câu này': 'Hear this sentence', 'Học cả bộ': 'Learn the set', 'Ôn chữ đã học': 'Review characters', 'Đang chuẩn bị…': 'Getting ready…', 'Chưa có chữ để ôn': 'Nothing to review yet', 'Học vài chữ rồi quay lại nhé.': 'Learn a few characters, then come back.', 'Nét nào viết tiếp theo?': 'Which stroke comes next?', 'Chữ nào có nghĩa này?': 'Which character means this?', 'Bạn vừa nghe chữ nào?': 'Which character did you hear?', 'Nghe lại': 'Play again', 'Đúng rồi': 'Correct', 'Chưa đúng': 'Not quite', 'Tiếp': 'Next', 'Bấm vào chữ để xem lại': 'Tap a character to see it again', 'Bạn nhớ hết các chữ này.': 'You remember all of these.', 'Bộ tiếp theo:': 'Next set:', 'Ôn lại chữ sai': 'Review missed ones', 'Ôn lần nữa': 'Again', 'Về bộ chữ': 'Back to the set', 'Về Âm & chữ': 'Back to Sounds & 字',
  'Chưa biết gì, học từ đầu': 'I’m brand new, start from zero', 'Trình độ gợi ý': 'Suggested level', 'Nghe hiểu': 'Listening', 'Cần luyện': 'To practise', 'Câu đầu còn khó, nên bài kiểm tra dừng ở đây.': 'The first sentence was still hard, so the test stops here.', 'Lần': 'Round'
}, [[/^(\d+) chữ$/, '$1 characters'], [/^Nét (\d+)\/(\d+)$/, 'Stroke $1/$2'], [/^(\d+) nét$/, '$1 strokes'], [/^Nét (\d+)$/, 'Stroke $1'], [/^Ôn (\d+) chữ này$/, 'Review these $1 characters'], [/^Đây là nét thứ (\d+) trong (\d+) nét\.$/, 'This is stroke $1 of $2.'], [/^Đúng (\d+)\/(\d+) câu$/, '$1 of $2 correct'], [/^Thứ tự nét của chữ (.+)$/, 'Stroke order of $1'], [/^Chữ (.+)$/, 'Character $1'], [/^Bắt đầu từ chặng (\d+)$/, 'Start from stage $1'], [/^Nói câu (\d+)$/, 'Sentence $1'], [/^(\d+)\/(\d+) câu đúng$/, '$1/$2 correct'], [/^Lần (\d+)$/, 'Round $1']]);

/* tên chặng (path.json) và tên bộ chữ (hanzi.json): [tiếng Việt, English, 中文] */
[['Đọc thanh điệu và chào', 'Say tones, say hello', '读声调和问好'],
  ['Đọc âm đầu và hỏi tên', 'First sounds, ask names', '读声母和问名字'],
  ['Đọc âm cong lưỡi và ü', 'Say curled sounds and ü', '读翘舌音和ü'],
  ['Nói tên và quốc tịch', 'Say name, nationality', '说名字和国籍'],
  ['Đếm số và hỏi giá', 'Count and ask prices', '数数和问价'],
  ['Gọi đồ uống', 'Order drinks', '点饮料'],
  ['Gọi món và tính tiền', 'Order and pay the bill', '点菜和结账'],
  ['Hỏi đường', 'Ask the way', '问路'],
  ['Đi tàu điện và taxi', 'Take the metro, a taxi', '坐地铁和出租车'],
  ['Hỏi giờ và hẹn ngày', 'Ask time, set a date', '问时间和约日子'],
  ['Hỏi tuổi và thời tiết', 'Ask age and weather', '问年龄和天气'],
  ['Hỏi nghề và xin nói chậm', 'Ask jobs, “slow down”', '问职业和请人慢说'],
  ['Nhận phòng khách sạn', 'Check in at a hotel', '入住酒店'],
  ['Đi chợ và mua quần áo', 'Buy fruit and clothes', '逛市场和买衣服'],
  ['Nói chỗ đau và sở thích', 'Say what hurts, hobbies', '说哪儿疼和爱好'],
  ['Hỏi chuyện cuối tuần', 'Ask about the weekend', '问周末安排'],
  ['Làm thủ tục sân bay', 'Get through the airport', '办机场手续'],
  ['Ở khách sạn và báo hỏng', 'Report hotel problems', '住酒店和报修'],
  ['Hỏi đường và thuê xe đạp', 'Ask the way, rent a bike', '问路和租自行车'],
  ['Đi tàu cao tốc và đổi vé', 'Take a high-speed train', '坐高铁和改签'],
  ['Gọi món và ăn lẩu', 'Order food, eat hotpot', '点菜和吃火锅'],
  ['Đặt đồ ăn về nhà', 'Order food delivery', '点外卖'],
  ['Thử quần áo và cắt tóc', 'Try clothes, get a trim', '试衣服和理发'],
  ['Mặc cả và trả tiền', 'Bargain and pay', '讲价和付钱'],
  ['Chào hàng xóm và rủ bạn', 'Meet neighbours, invite', '认识邻居和约朋友'],
  ['Rủ bạn đi xem phim', 'Invite friends to a film', '约朋友看电影'],
  ['Thuê nhà và dọn nhà', 'Rent and move in', '租房和搬家'],
  ['Báo mất đồ', 'Report lost things', '报失物品'],
  ['Đi khám và xin nghỉ ốm', 'See a doctor, sick leave', '看病和请病假'],
  ['Họp và nhờ đồng nghiệp', 'Meet and ask colleagues', '开会和请同事帮忙'],
  ['Viết email và hẹn khách', 'Email and meet clients', '写邮件和约客户'],
  ['Báo tin vui và an ủi bạn', 'Share news, comfort', '报喜和安慰朋友'],
  ['Chọn nhà và gọi thợ sửa', 'Choose a flat, fix leaks', '选房和叫人维修'],
  ['Làm giấy tờ ở ngân hàng', 'Do paperwork at the bank', '在银行办手续'],
  ['Kể chuyến đi gặp mưa', 'Describe a rainy trip', '讲雨中的旅行'],
  ['Phỏng vấn và bàn lương', 'Interview, discuss pay', '面试和谈工资'],
  ['Góp ý với đồng nghiệp', 'Give colleagues feedback', '给同事提意见'],
  ['Kể chuyện học hành', 'Talk about studying', '讲学习的事'],
  ['Nói về điện thoại và AI', 'Talk about phones and AI', '谈手机和AI'],
  ['Nói về sức khỏe', 'Talk about health', '谈健康'],
  ['Nói về bạn và người yêu', 'Discuss friends and love', '谈朋友和恋人'],
  ['Kể về người thân', 'Talk about family', '讲讲亲人'],
  ['Kể về người mới gặp', 'Describe people you met', '讲遇见的人'],
  ['Kể về quê và ngày Tết', 'Describe home and Tet', '讲家乡和春节'],
  ['Bàn về lối sống chậm', 'Discuss slow living', '谈慢生活'],
  ['Bàn về công việc và AI', 'Discuss work and AI', '谈工作和AI'],
  ['Kể về kỷ niệm cũ', 'Share old memories', '讲旧日回忆'],
  ['Chữ ít nét: một, hai, ba', 'Few strokes: one, two, three', '笔画少的字：一二三'], ['Trời, đất, nước, lửa', 'Sky, earth, water, fire', '天地水火'], ['Người và cơ thể', 'People and body', '人和身体'], ['Cửa, xe và con cá', 'Door, car and fish', '门、车和鱼'], ['Lời chào', 'Greetings', '问候'], ['Chữ để đặt câu hỏi', 'Characters for questions', '提问用的字'], ['Các con số', 'Numbers', '数字'], ['Gọi món, gọi trà', 'Ordering food and tea', '点菜点茶'], ['Mua bán, hỏi giá', 'Buying and prices', '买卖问价'], ['Ở đâu, bên nào', 'Where and which side', '在哪儿，哪边'], ['Tàu điện, nhà ga', 'Metro and stations', '地铁和车站'], ['Giờ và ngày', 'Hours and days', '时间和日子'], ['Lịch và thời tiết', 'Calendar and weather', '日历和天气'], ['Tên và quê quán', 'Name and hometown', '名字和家乡'], ['Chữ hay dùng trong câu', 'Common sentence words', '句子里的常用字'], ['Đi làm, đi học', 'Work and school', '上班上学'], ['Người trong nhà', 'Family members', '家里人'], ['Chữ trên cửa ra vào', 'Signs on doors', '门上的标牌'], ['Ở sân bay', 'At the airport', '在机场'], ['Nhận phòng', 'Checking in', '办理入住'],
  ['Đông tây nam bắc', 'East west south north', '东西南北'], ['Món nóng, món lạnh', 'Hot and cold dishes', '热菜冷菜'], ['Điện thoại, máy tính', 'Phone and computer', '手机电脑'], ['Quần áo, màu sắc', 'Clothes and colours', '衣服和颜色'], ['Đắt rẻ, xa gần', 'Price and distance', '贵贱远近'], ['Bạn bè', 'Friends', '朋友'], ['Một ngày của tôi', 'My day', '我的一天'], ['Biển cấm, biển báo', 'Warning signs', '警示标志'], ['Đi khám, mua thuốc', 'Doctor and pharmacy', '看病买药'], ['Sách vở, thầy trò', 'Books and teachers', '书本和师生'], ['Có thể, bởi vì, nhưng', 'Can, because, but', '能、因为、但是'], ['Vui, mệt, đói', 'Happy, tired, hungry', '开心、累、饿'], ['Cũng, quá, nhất', 'Also, too, most', '也、太、最'], ['Quét mã, trả tiền', 'Scan and pay', '扫码付款'], ['Đã, đang, từng', 'Done, doing, been', '已经、正在、过'], ['Ở công ty', 'At the office', '在公司'], ['Vận động, giải trí', 'Sports and fun', '运动娱乐'], ['Nhờ và giúp', 'Asking and helping', '请求帮助'], ['Con vật, cà phê', 'Animals and coffee', '动物和咖啡'], ['Bốn mùa', 'Four seasons', '四季']
].forEach(([v, e, z]) => { if (EN[v] == null) EN[v] = e; ZH[v] = z; });

/* tên chặng tiếng Anh (review2/names.json) và thể loại phim */
i18nZh({"Chào hỏi và gọi cà phê": "问好和点咖啡", "Giới thiệu gia đình": "介绍家人", "Đi chợ và đi taxi": "买菜和打车", "Tả phố xá và thời tiết": "描述街道和天气", "Kể việc hằng ngày": "说说每天做的事", "Nói chuyện ở văn phòng": "在办公室聊天", "Hỏi thăm bạn và gia đình": "问候朋友和家人", "Hỏi đường và mua đồ": "问路和买东西", "Nói về giá cả và Tết": "谈物价和春节", "Xin nghỉ và dời lịch họp": "请假和改会议时间", "Trả hàng và từ chối": "退货和拒绝", "Kể chuyện hôm qua": "讲昨天的事", "Thuê nhà và đi cắt tóc": "租房和理发", "Hỏi và nêu lý do": "问原因和说理由", "Kể thói quen và sở thích": "说习惯和爱好", "Báo lỗi và giúp khách": "报告故障和帮助客户", "Phỏng vấn và gặp đối tác": "面试和见合作伙伴", "Kể về người thân và bạn": "说说亲人和朋友", "Bàn về lương và lối sống": "谈工资和生活方式", "Báo cáo số liệu và dự án": "汇报数据和项目", "Nói khi không đồng ý": "表达不同意见", "Gặp chủ nhà và đi khám": "见房东和看医生", "Kể chuyện gia đình": "讲家里的故事", "Đổi vé và ký hợp đồng": "改签和签合同", "Đổi món và đăng ký học": "换菜和报名上课", "Bàn về các trào lưu": "谈流行趋势", "Kể kinh nghiệm bản thân": "讲自己的经验", "Chủ trì một cuộc họp": "主持会议", "Đề nghị tăng lương": "提出加薪", "Bàn về nhà ở và việc làm": "谈住房和工作", "Thuyết phục sếp và khách": "说服老板和客户", "Báo tin xấu và khiếu nại": "告知坏消息和投诉", "Nghỉ việc và tạm biệt": "辞职和告别", "Đòi tiền cọc và thuê xe": "要回押金和租车", "Tranh luận về công nghệ": "辩论科技话题", "Bàn về cách nghỉ ngơi": "谈休息的方式", "Làm việc với khách hàng": "与客户合作", "Thương lượng với đối tác": "与合作方谈判", "Bàn về dữ liệu và đồ rẻ": "谈数据和廉价商品", "Bàn về tuổi tác và đổi ý": "谈年龄和改变想法", "Nói về bệnh và thừa kế": "谈疾病和遗产", "Bàn về AI và bằng cấp": "谈AI和学历", "Bàn về tiền và thời gian": "谈金钱和时间", "Đổi nghề và đàm phán lại": "转行和重新谈判", "Xử lý xung đột nội bộ": "处理内部矛盾", "Tranh cãi và đàm phán": "争论和谈判", "Bàn việc chăm cha mẹ": "商量照顾父母", "Bàn về gen và khí hậu": "谈基因和气候", "Nhận sai trước đám đông": "当众认错", "Gọi vốn và sáp nhập": "融资和合并"});
i18nZh({ 'Hài giả tưởng hoạt hình': '奇幻搞笑动画', 'Hài hoạt hình': '搞笑动画', 'Trinh thám': '侦探' });
i18nAdd({ 'Hài giả tưởng hoạt hình': 'Fantasy comedy', 'Hài hoạt hình': 'Animated comedy', 'Trinh thám': 'Detective' });

/* vòng 5: Hôm nay, Thư viện, Bắt đầu lại */
i18nZh({
  "Buổi học đầu tiên": "第一次学习",
  "Đang học dở": "继续上次的课",
  "Cùng một âm, đổi thanh là ra từ khác. Nghe quen bốn thanh điệu trước, các bài sau sẽ dễ hơn.": "同一个音，声调不同，意思就不同。先听熟四个声调，后面的课会更容易。",
  "Nghe một bài ngắn, rồi nói theo từng câu. Máy chỉ cho bạn từ nào cần sửa.": "先听一篇短课文，再一句一句跟读。应用会告诉你哪些词要改。",
  "Chọn bài khác": "换一课",
  "Hôm nay còn": "今天还有",
  "Kết quả tìm": "搜索结果",
  "Tất cả bài": "全部课程",
  "Dạng bài": "类型",
  "Bắt đầu lại": "重新开始",
  "Xem lại màn mở đầu": "再看一次欢迎页",
  "Kết quả học vẫn còn": "学习记录会保留",
  "Xóa hết, học lại từ đầu": "全部清除，从头学",
  "Cả tiếng Anh và tiếng Trung": "英语和中文都清除",
  "Xóa hết, học lại từ đầu?": "全部清除，从头学？",
  "Kết quả học, từ đã lưu, bản ghi âm và cài đặt của cả tiếng Anh lẫn tiếng Trung sẽ mất, không lấy lại được. Bộ nghe giọng đã tải vẫn giữ.": "英语和中文的学习记录、已存的词、录音和设置都会删除，无法恢复。已下载的语音识别包会保留。",
  "Xóa hết": "全部清除"
});
i18nZh({ 'Luyện lại cả bài': '整课再练一遍' });
/* chữ mới của vòng 4: màn bài học, thư viện (đặt sau i18n-en.js và i18n-zh.js) */
i18nAdd({
  'Tự động': 'Auto', "Đạt": "Good", "Cần cố gắng": "Keep going", "Chưa đạt": "Not yet", "Chưa chấm": "Not scored", "Chưa chấm được": "No score yet", "Máy chưa nghe được giọng bạn.": "We could not hear your voice.", "Giọng bạn": "Your voice", "Đã sửa được:": "Fixed:", "Sai thanh.": "Wrong tone.", "Đọc lại": "Read again", "Bấm micro để đọc lại": "Tap the mic to read again", "Bấm micro rồi đọc câu trên": "Tap the mic, then read the sentence", "Đang nghe…": "Listening…", "Đang chấm…": "Checking…", "Câu tiếp": "Next", "Kết quả": "Results", "Nghe và đọc": "Listen and read", "Luyện lại": "Practise again", "Lưu để ôn": "Save for review", "Bộ nghe giọng": "Speech checker", "Nghe rõ hơn, nghe lại được giọng bạn": "Hears you better and lets you replay your voice", "Đã có trong máy": "Ready on this device", "Tải chưa xong": "Download not finished", "Cần bộ nghe giọng để chấm. Đang tải, xong là đọc được.": "Downloading the speech checker. You can start when it is done.", "Chưa tải được tiếng": "Audio did not load", "Chưa tải được tiếng. Bạn thử lại nhé.": "Audio did not load. Please try again.", "Nghe": "Listen", "Nghe tiếp": "Keep listening", "Đọc nội dung bài": "Read the text", "Bạn đã nghe xong": "You finished listening", "Tập nói từng câu": "Practise line by line", "Nghe cả bài": "Play it all", "Tập từng câu": "Line by line", "Hát cả bài": "Sing it all", "Đọc cả bài": "Read it all", "Tốc độ đọc": "Reading speed", "Giọng nữ": "Female voice", "Giọng nam": "Male voice", "Loại bài": "Lesson type", "Mẫu câu": "Patterns", "Tình huống": "Situations", "Chuyện kể": "Stories", "Bỏ lọc": "Clear filters", "Câu bạn đọc chưa đúng sẽ nằm ở đây.": "Sentences you misread will show up here.", "Bạn đọc lại được 1 lần nữa.": "You can read it one more time.", "Nghe và nói": "Listening and speaking", "Đổi tiếng đang học": "Change learning language"
}, [
  [/^Đúng (\d+)\/(\d+) (từ|chữ)$/, (m, a, b, u) => `${a}/${b} ${u === 'chữ' ? 'characters' : 'words'} right`],
  [/^(Lần trước) · Đúng (\d+)\/(\d+) (từ|chữ)$/, (m, x, a, b, u) => `Last time · ${a}/${b} ${u === 'chữ' ? 'characters' : 'words'} right`],
  [/^(\d+)\/(\d+) câu đạt$/, '$1/$2 sentences passed'], [/^(\d+)\/(\d+) câu đạt · (.+)$/, (m, a, b, r) => `${a}/${b} sentences passed · ${trStr(r)}`],
  [/^Luyện lại (\d+) câu$/, 'Redo $1 sentences'], [/^Tải (\d+) MB$/, 'Get $1 MB'], [/^Đang tải (\d+)%$/, 'Downloading $1%'], [/^Đọc đạt (\d+) lần\. Mỗi cụm đọc đạt (\d+) lần là thuộc\.$/, 'Passed $1 times. $2 passes and a phrase is learned.'],
  [/^Nhìn nghĩa tiếng Việt, nói cụm (.+)\. Đọc đạt (\d+) lần là thuộc\.$/, 'See the Vietnamese, say the phrase. $2 passes and it is learned.'], [/^(Giọng .+) · (\d+) bài$/, (m, r, a) => `${trStr(r)} · ${a} lessons`]
]);
if (typeof i18nZh === 'function') i18nZh({
  "Đạt": "通过", "Cần cố gắng": "再加油", "Chưa đạt": "还没通过", "Chưa chấm": "未评分", "Chưa chấm được": "没能评分", "Máy chưa nghe được giọng bạn.": "没有听到你的声音。", "Giọng bạn": "你的录音", "Đã sửa được:": "改对了：", "Sai thanh.": "声调不对。", "Đọc lại": "再读一次", "Bấm micro để đọc lại": "点麦克风再读一次", "Bấm micro rồi đọc câu trên": "点麦克风，读上面的句子", "Đang nghe…": "正在听…", "Đang chấm…": "正在评分…", "Câu tiếp": "下一句", "Kết quả": "结果", "Nghe và đọc": "听和读", "Luyện lại": "再练", "Lưu để ôn": "保存复习", "Bộ nghe giọng": "语音识别包", "Nghe rõ hơn, nghe lại được giọng bạn": "听得更准，还能回放你的声音", "Đã có trong máy": "已下载", "Tải chưa xong": "没下载完", "Cần bộ nghe giọng để chấm. Đang tải, xong là đọc được.": "正在下载语音识别包，完成后就能读。", "Chưa tải được tiếng": "声音没加载出来", "Chưa tải được tiếng. Bạn thử lại nhé.": "声音没加载出来，请再试一次。", "Nghe": "听", "Nghe tiếp": "继续听", "Đọc nội dung bài": "看课文", "Bạn đã nghe xong": "听完了", "Tập nói từng câu": "逐句跟读", "Nghe cả bài": "听全篇", "Tập từng câu": "逐句练习", "Hát cả bài": "唱全曲", "Đọc cả bài": "读全篇", "Tốc độ đọc": "语速", "Giọng nữ": "女声", "Giọng nam": "男声", "Loại bài": "课文类型", "Mẫu câu": "句型", "Tình huống": "情景", "Chuyện kể": "故事", "Bỏ lọc": "清除筛选", "Câu bạn đọc chưa đúng sẽ nằm ở đây.": "读错的句子会放在这里。", "Bạn đọc lại được 1 lần nữa.": "还可以再读一次。", "Nghe và nói": "听和说", "Đổi tiếng đang học": "切换学习语言"
}, [
  [/^Đúng (\d+)\/(\d+) (từ|chữ)$/, (m, a, b, u) => `${u === 'chữ' ? `读对 ${a}/${b} 个字` : `读对 ${a}/${b} 个词`}`],
  [/^(Lần trước) · Đúng (\d+)\/(\d+) (từ|chữ)$/, (m, x, a, b, u) => `上次 · 读对 ${a}/${b} ${u === 'chữ' ? '个字' : '个词'}`],
  [/^(\d+)\/(\d+) câu đạt$/, '$1/$2 句通过'], [/^(\d+)\/(\d+) câu đạt · (.+)$/, (m, a, b, r) => `${a}/${b} 句通过 · ${trStr(r)}`],
  [/^Luyện lại (\d+) câu$/, '再练 $1 句'], [/^Tải (\d+) MB$/, '下载 $1 MB'], [/^Đang tải (\d+)%$/, '正在下载 $1%'], [/^Đọc đạt (\d+) lần\. Mỗi cụm đọc đạt (\d+) lần là thuộc\.$/, '通过 $1 次。每个短语通过 $2 次就算学会。'],
  [/^Nhìn nghĩa tiếng Việt, nói cụm (.+)\. Đọc đạt (\d+) lần là thuộc\.$/, '看越南语意思，说出短语。通过 $2 次就算学会。'], [/^(Giọng .+) · (\d+) bài$/, (m, r, a) => `${trStr(r)} · ${a} 课`]
]);
/* vòng 5: từ ngữ đã chuẩn hóa (xem TU_DIEN.md) */
i18nAdd({
  "Từng câu": "Line by line",
  "chưa luyện": "not started",
  "Buổi học đầu tiên": "Your first lesson",
  "Bài tiếp theo": "Next lesson",
  "Đang học dở": "Pick up where you left off",
  "Hôm nay còn": "Also today",
  "Chọn bài khác": "Choose another lesson",
  "Tất cả bài": "All lessons",
  "Kết quả tìm kiếm": "Search results",
  "Loại bài": "Lesson type",
  "Nghe một bài ngắn, rồi nói theo từng câu. App chỉ ra từ cần sửa.": "Listen to a short lesson, then repeat it line by line. The app shows which words to fix.",
  "Cùng một âm, đổi thanh là ra từ khác. Nghe quen bốn thanh điệu trước, các bài sau sẽ dễ hơn.": "Change the tone and the word changes. Get used to the four tones first and later lessons get easier.",
  "Bắt đầu lại": "Start over",
  "Xem lại màn mở đầu": "See the welcome screens again",
  "Kết quả học vẫn còn": "Your progress stays",
  "Xóa hết, học lại từ đầu": "Erase all and start again",
  "Xóa hết, học lại từ đầu?": "Erase all and start again?",
  "Cả tiếng Anh và tiếng Trung": "Both English and Chinese",
  "Xóa hết": "Erase all",
  "Kết quả học, từ đã lưu, bản ghi âm và cài đặt của cả tiếng Anh lẫn tiếng Trung sẽ mất, không lấy lại được. Bộ nghe giọng đã tải vẫn giữ.": "Progress, saved words, recordings and settings for both English and Chinese will be erased for good. The downloaded speech checker stays.",
  "Chủ Nhật": "Sunday",
  "Thứ Hai": "Monday",
  "Thứ Ba": "Tuesday",
  "Thứ Tư": "Wednesday",
  "Thứ Năm": "Thursday",
  "Thứ Sáu": "Friday",
  "Thứ Bảy": "Saturday",
  "Bài hát": "Songs",
  "Thời sự": "Current affairs",
  "tiếng Anh": "English",
  "tiếng Trung": "Chinese",
  "Chưa mở được micro. Vào cài đặt của máy, cho phép trang này dùng micro.": "The mic is blocked. Allow this page to use it in your device settings.",
  "Micro chưa thu được tiếng nào. Kiểm tra tai nghe Bluetooth hoặc nói gần máy hơn.": "The mic picked up no sound. Check your Bluetooth headset or move closer.",
  "Bộ nghe của trình duyệt vừa bị ngắt. Bấm micro để thử lại.": "The browser stopped listening. Tap the mic to try again.",
  "Có tiếng nhưng chưa nghe ra chữ. Đọc chậm và rõ hơn một chút.": "We heard you but could not make out the words. Speak more slowly and clearly.",
  "Micro đang tắt cho trang này. Dùng micro bàn phím để nói.": "The mic is off for this page. Use the keyboard mic.",
  "âm th": "the th sound",
  "đuôi -ed": "the -ed ending",
  "đuôi -s": "the -s ending",
  "âm cuối t, k, p": "final t, k, p",
  "hai, ba âm đi liền ở đầu từ": "two or three sounds together at the start",
  "âm l ở cuối từ": "final l",
  "âm sh": "the sh sound",
  "âm v và w": "v and w",
  "Đặt đầu lưỡi giữa hai hàm răng rồi thổi nhẹ. Đừng đọc thành “t” hay “đ”.": "Put the tip of your tongue between your teeth and blow gently. Do not say “t” or “d”.",
  "Đuôi -ed đọc là t, d hoặc ịd. Đừng bỏ âm cuối.": "The -ed ending sounds like t, d or id. Do not drop it.",
  "Đọc rõ âm cuối. Từ sau bắt đầu bằng a, e, i, o, u thì đọc nối sang.": "Finish the last sound. Link it when the next word starts with a, e, i, o, u.",
  "Đọc liền nhau, đừng chèn “ơ” vào giữa.": "Say them together, with no extra vowel in between.",
  "Hết từ, đưa đầu lưỡi chạm phía sau răng trên.": "At the end, touch the back of your top teeth with your tongue.",
  "Tròn môi, lưỡi lùi lại một chút, như khi nói “suỵt”.": "Round your lips and pull your tongue back a little, as in “shh”.",
  "v: răng trên chạm môi dưới. w: tròn môi, răng không chạm môi.": "v: top teeth touch the lower lip. w: round your lips, no teeth.",
  "Mới bắt đầu": "Beginner",
  "Sơ cấp": "Elementary",
  "Sơ trung cấp": "Pre-intermediate",
  "Trung cấp": "Intermediate",
  "Trung cao cấp": "Upper intermediate",
  "Cao cấp": "Advanced",
  "Thành thạo": "Proficient",
  "Lộ trình từ A1 đến C2": "Path from A1 to C2",
  "Máy đang chặn lưu dữ liệu nên chưa đổi được ngôn ngữ.": "This device blocks saved data, so the language was not changed.",
  "Ôn cuối chặng": "End-of-stage review",
  "Chưa mở được trang này": "This page did not open",
  "Chưa có bài kiểm tra": "No test yet",
  "Bạn tự chọn trình độ trước.": "Choose your own level for now.",
  "Chưa học bao giờ, học từ đầu": "Never studied, start from zero",
  "Tự chọn trình độ": "Choose my level",
  "Phần 1/2 · Nói theo": "Part 1/2 · Repeat",
  "Nghe câu mẫu, bấm micro rồi nói theo.": "Listen to the model, tap the mic and repeat.",
  "Nói vào micro, app sẽ chấm": "Speak into the mic and the app checks it",
  "Bấm vào đây, bật micro trên bàn phím rồi nói câu trên": "Tap here, turn on the keyboard mic and say the sentence above",
  "Câu bạn vừa nói": "What you said",
  "Bạn được nói lại 1 lần nữa.": "You can say it one more time.",
  "App chuyển lời bạn nói thành chữ, rồi so từng từ với câu mẫu.": "The app turns your speech into text and compares it word by word with the model.",
  "Bấm vào ô chữ, bật micro trên bàn phím rồi nói. App so từng từ với câu mẫu.": "Tap the text box, turn on the keyboard mic and speak. The app compares it word by word.",
  "App chưa nghe thấy gì. Nói to và rõ hơn một chút.": "The app heard nothing. Speak a little louder and clearer.",
  "App chưa nghe được giọng bạn.": "The app could not hear your voice.",
  "Nói lại": "Say it again",
  "Bấm micro để nói lại": "Tap the mic to say it again",
  "Bấm micro rồi nói câu trên": "Tap the mic, then say the sentence",
  "Đang tải bộ nghe giọng. Tải xong là nói được.": "Downloading the speech checker. You can speak when it is done.",
  "Nghe mẫu, nói theo 2–3 lần rồi nói lại cả câu.": "Listen, repeat 2–3 times, then say the whole sentence.",
  "Nói theo từng câu": "Repeat line by line",
  "Nghe bài": "Listen",
  "Thanh nghe": "Player",
  "Nghe / tạm dừng": "Play / pause",
  "Câu trước / câu tiếp": "Previous / next sentence",
  "Mẹo: Space để nghe hoặc tạm dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.": "Tip: Space plays or pauses, ←/→ change sentence, R records. Tap the keyboard icon for all shortcuts.",
  "Ý chính của bài": "Main idea",
  "Dừng ghi âm": "Stop recording",
  "Luyện lại": "Practise again",
  "Đang đọc bài…": "Reading the lesson…",
  "Bối cảnh": "Background",
  "Đang tải ảnh lên…": "Uploading the picture…",
  "Đã đổi ảnh minh họa.": "Picture changed.",
  "Chưa tải được ảnh.": "The picture did not upload.",
  "Trang chưa được phép dùng Mentor AI.": "This page is not allowed to use Mentor AI.",
  "Chưa trả lời được. Thử lại sau một lát.": "No answer yet. Try again in a moment.",
  "Mentor AI đang bận. Thử lại sau một lát.": "Mentor AI is busy. Try again in a moment.",
  "Hỏi Mentor AI về bài này…": "Ask Mentor AI about this lesson…",
  "Bài này chưa lưu trên máy. Có mạng rồi mở lại.": "This lesson is not saved on your device. Open it again when you are online.",
  "Nghe liền cả bài, bạn nói theo ngay sau người đọc.": "The whole lesson plays through. Speak right after the reader.",
  "Hết bài, app chấm từng câu.": "At the end, the app checks each sentence.",
  "App đọc một câu rồi dừng cho bạn nói lại.": "The app reads a sentence, then pauses for you to repeat.",
  "Kết quả hiện khi hết bài.": "Results appear at the end.",
  "Nói theo ngay sau người đọc. Hết bài mới chấm điểm.": "Speak right after the reader. Checking happens at the end.",
  "Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có kết quả chấm.": "This device cannot check speech yet. You can still practise, without results.",
  "Chưa tải được tiếng. Thử lại sau một lát.": "Audio did not load. Try again in a moment.",
  "Học xong": "Mark as done",
  "Đã học": "Done",
  "Câu bạn nói chưa đạt sẽ nằm ở đây.": "Sentences you have not passed show up here.",
  "Đã xuất tệp dữ liệu.": "Data file exported.",
  "Dữ liệu hiện tại trên máy này sẽ được thay bằng tệp vừa chọn.": "The data on this device will be replaced by the chosen file.",
  "Tệp không đúng định dạng của VocabGo.": "This is not a VocabGo file.",
  "Du lịch và đời sống": "Travel and daily life",
  "Thời sự và bài nói": "Current affairs and talks",
  "Nghe tin, nghe bài nói": "Listen to news and talks",
  "Âm cuối, nối từ, nhấn từ": "Final sounds, linking, stress",
  "Một bài và ôn từ vựng": "One lesson and a vocabulary review",
  "Nói theo vài câu, app gợi ý trình độ": "Repeat a few sentences and the app suggests a level",
  "Kiểm tra trình độ": "Level test",
  "Đọc theo nhịp": "Chants",
  "Ôn từ vựng": "Vocabulary review",
  "Đã học xong hôm nay": "Done for today",
  "Bạn đã học hết lộ trình": "You have finished the path",
  "Trên 3 phút": "Over 3 min",
  "Chọn cấp": "Choose a level",
  "Thử cấp": "Try level",
  "Chặng": "Stage",
  "Ôn chữ": "Review characters",
  "Học vài chữ rồi quay lại ôn.": "Learn a few characters, then come back to review.",
  "Chữ": "Characters",
});
EN_RX.unshift(...[
  [/^Phần 1: nói theo (\d+) câu\. Phần 2: nghe và trả lời câu hỏi\.$/, "Part 1: repeat $1 sentences. Part 2: listen and answer."],
  [/^Đang nghe… Nói: (.+)$/, "Listening… say: $1"],
  [/^Hay đọc sai thành “(.+)”\.$/, "Often misread as “$1”."],
  [/^Đã thêm (\d+) câu vào Câu cần luyện\.$/, "Added $1 sentences to practise."],
  [/^Nói đạt (\d+) lần\. Mỗi cụm nói đạt (\d+) lần là thuộc\.$/, "Passed $1 times. $2 passes and a phrase is learned."],
  [/^Nhìn nghĩa tiếng Việt, nói cụm (.+)\. Nói đạt (\d+) lần là thuộc\.$/, "See the Vietnamese, say the phrase. $2 passes and it is learned."],
  [/^Đã nói đạt (\d+)\/(\d+) lần$/, "Passed $1/$2 times"],
  [/^(\d+)\/(\d+) lần đạt$/, "$1/$2 passes"],
  [/^Cụm (\d+)\/(\d+)$/, "Phrase $1/$2"],
  [/^(\d+)\/(\d+) bài$/, "$1/$2 lessons"],
  [/^Dành (\d+) phút hôm nay để giữ chuỗi (\d+) ngày\.$/, "Take $1 minutes today to keep your $2-day streak."],
  [/^Đã thuộc “(.+)”\.$/, "Learned “$1”."],
  [/^Đã ôn (\d+) cụm$/, "Reviewed $1 phrases"],
  [/^Đã lên cấp (.+)\. Có một buổi ôn đang chờ bạn\.$/, "You reached $1. A review is waiting for you."],
  [/^· Phần (\d+)$/, "· Part $1"],
  [/^Tệp này là dữ liệu (.+)\. Đổi tiếng đang học rồi nhập lại\.$/, (m, a) => `This file holds ${trStr(a)} data. Change your learning language, then import it again.`],
  [/^((?:Công việc|Du lịch|Thời sự|Phát âm)(?:, )?)+$/, m => m.split(', ').map(trStr).join(', ')],
  [/^(A1|A2|B1|B2|C1|C2|HSK \d) (.+)$/, (m, a, b) => { const t = trStr(b); return t === b ? m : a + ' ' + t; }]
]);
if (typeof i18nZh === 'function') {
 i18nZh({
  "Từng câu": "逐句",
  "chưa luyện": "还没练",
  "Buổi học đầu tiên": "第一课",
  "Bài tiếp theo": "下一课",
  "Đang học dở": "继续上次的学习",
  "Hôm nay còn": "今天还有",
  "Chọn bài khác": "换一课",
  "Tất cả bài": "全部课文",
  "Kết quả tìm kiếm": "搜索结果",
  "Loại bài": "课文类型",
  "Nghe một bài ngắn, rồi nói theo từng câu. App chỉ ra từ cần sửa.": "先听一篇短课文，再逐句跟读。应用会指出要改的词。",
  "Cùng một âm, đổi thanh là ra từ khác. Nghe quen bốn thanh điệu trước, các bài sau sẽ dễ hơn.": "同一个音，声调不同，意思就不同。先听熟四个声调，后面的课会更容易。",
  "Bắt đầu lại": "重新开始",
  "Xem lại màn mở đầu": "重看欢迎页",
  "Kết quả học vẫn còn": "学习记录会保留",
  "Xóa hết, học lại từ đầu": "全部清除，从头学",
  "Xóa hết, học lại từ đầu?": "全部清除，从头学？",
  "Cả tiếng Anh và tiếng Trung": "英语和中文都清除",
  "Xóa hết": "全部清除",
  "Kết quả học, từ đã lưu, bản ghi âm và cài đặt của cả tiếng Anh lẫn tiếng Trung sẽ mất, không lấy lại được. Bộ nghe giọng đã tải vẫn giữ.": "英语和中文的学习记录、已存词汇、录音和设置都会清除，无法恢复。已下载的语音识别包会保留。",
  "Chủ Nhật": "星期日",
  "Thứ Hai": "星期一",
  "Thứ Ba": "星期二",
  "Thứ Tư": "星期三",
  "Thứ Năm": "星期四",
  "Thứ Sáu": "星期五",
  "Thứ Bảy": "星期六",
  "Bài hát": "歌曲",
  "Thời sự": "时事",
  "tiếng Anh": "英语",
  "tiếng Trung": "中文",
  "Chưa mở được micro. Vào cài đặt của máy, cho phép trang này dùng micro.": "麦克风没打开。请在设备设置里允许本页使用麦克风。",
  "Micro chưa thu được tiếng nào. Kiểm tra tai nghe Bluetooth hoặc nói gần máy hơn.": "麦克风没收到声音。请检查蓝牙耳机，或离设备近一点。",
  "Bộ nghe của trình duyệt vừa bị ngắt. Bấm micro để thử lại.": "浏览器的识别中断了。请点麦克风再试一次。",
  "Có tiếng nhưng chưa nghe ra chữ. Đọc chậm và rõ hơn một chút.": "听到了声音，但没听清字。请说慢一点、清楚一点。",
  "Micro đang tắt cho trang này. Dùng micro bàn phím để nói.": "本页的麦克风已关闭。请用键盘上的麦克风。",
  "âm th": "th 音",
  "đuôi -ed": "-ed 词尾",
  "đuôi -s": "-s 词尾",
  "âm cuối t, k, p": "词尾 t、k、p",
  "hai, ba âm đi liền ở đầu từ": "词首的连续辅音",
  "âm l ở cuối từ": "词尾 l",
  "âm sh": "sh 音",
  "âm v và w": "v 和 w",
  "Đặt đầu lưỡi giữa hai hàm răng rồi thổi nhẹ. Đừng đọc thành “t” hay “đ”.": "舌尖放在上下齿之间，轻轻吹气。不要读成“t”或“d”。",
  "Đuôi -ed đọc là t, d hoặc ịd. Đừng bỏ âm cuối.": "-ed 读作 t、d 或 id。不要漏掉词尾。",
  "Đọc rõ âm cuối. Từ sau bắt đầu bằng a, e, i, o, u thì đọc nối sang.": "词尾要读清楚。后面的词以 a、e、i、o、u 开头时要连读。",
  "Đọc liền nhau, đừng chèn “ơ” vào giữa.": "连着读，中间不要加元音。",
  "Hết từ, đưa đầu lưỡi chạm phía sau răng trên.": "收尾时舌尖抵住上齿背。",
  "Tròn môi, lưỡi lùi lại một chút, như khi nói “suỵt”.": "嘴唇收圆，舌头稍往后，像说“嘘”。",
  "v: răng trên chạm môi dưới. w: tròn môi, răng không chạm môi.": "v：上齿碰下唇。w：嘴唇收圆，牙齿不碰唇。",
  "Mới bắt đầu": "入门",
  "Sơ cấp": "初级",
  "Sơ trung cấp": "初中级",
  "Trung cấp": "中级",
  "Trung cao cấp": "中高级",
  "Cao cấp": "高级",
  "Thành thạo": "精通",
  "Lộ trình từ A1 đến C2": "从 A1 到 C2 的路线",
  "Máy đang chặn lưu dữ liệu nên chưa đổi được ngôn ngữ.": "设备禁止保存数据，暂时无法切换语言。",
  "Ôn cuối chặng": "阶段复习",
  "Chưa mở được trang này": "这个页面没打开",
  "Chưa có bài kiểm tra": "暂无测试",
  "Bạn tự chọn trình độ trước.": "请先自己选择水平。",
  "Chưa học bao giờ, học từ đầu": "没学过，从零开始",
  "Tự chọn trình độ": "自己选水平",
  "Phần 1/2 · Nói theo": "第 1/2 部分 · 跟读",
  "Nghe câu mẫu, bấm micro rồi nói theo.": "先听示范，再点麦克风跟读。",
  "Nói vào micro, app sẽ chấm": "对着麦克风说，应用会评分",
  "Bấm vào đây, bật micro trên bàn phím rồi nói câu trên": "点这里，打开键盘麦克风，说上面的句子",
  "Câu bạn vừa nói": "你刚说的句子",
  "Bạn được nói lại 1 lần nữa.": "还可以再说一次。",
  "App chuyển lời bạn nói thành chữ, rồi so từng từ với câu mẫu.": "应用把你说的话转成文字，再和示范句逐词比较。",
  "Bấm vào ô chữ, bật micro trên bàn phím rồi nói. App so từng từ với câu mẫu.": "点文本框，打开键盘麦克风再说。应用会和示范句逐词比较。",
  "App chưa nghe thấy gì. Nói to và rõ hơn một chút.": "应用没听到声音。请大声、清楚一点。",
  "App chưa nghe được giọng bạn.": "应用没听到你的声音。",
  "Nói lại": "再说一次",
  "Bấm micro để nói lại": "点麦克风再说一次",
  "Bấm micro rồi nói câu trên": "点麦克风，说上面的句子",
  "Đang tải bộ nghe giọng. Tải xong là nói được.": "正在下载语音识别包，完成后就能说。",
  "Nghe mẫu, nói theo 2–3 lần rồi nói lại cả câu.": "先听示范，跟读两三遍，再说整句。",
  "Nói theo từng câu": "逐句跟读",
  "Nghe bài": "听课文",
  "Thanh nghe": "播放栏",
  "Nghe / tạm dừng": "播放 / 暂停",
  "Câu trước / câu tiếp": "上一句 / 下一句",
  "Mẹo: Space để nghe hoặc tạm dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.": "提示：空格播放或暂停，←/→ 换句，R 录音。点键盘图标看全部快捷键。",
  "Ý chính của bài": "主要意思",
  "Dừng ghi âm": "停止录音",
  "Luyện lại": "再练",
  "Đang đọc bài…": "正在读课文…",
  "Bối cảnh": "背景",
  "Đang tải ảnh lên…": "正在上传图片…",
  "Đã đổi ảnh minh họa.": "图片已更换。",
  "Chưa tải được ảnh.": "图片没上传成功。",
  "Trang chưa được phép dùng Mentor AI.": "本页还不能使用 Mentor AI。",
  "Chưa trả lời được. Thử lại sau một lát.": "暂时无法回答，请稍后再试。",
  "Mentor AI đang bận. Thử lại sau một lát.": "Mentor AI 正忙，请稍后再试。",
  "Hỏi Mentor AI về bài này…": "向 Mentor AI 提问…",
  "Bài này chưa lưu trên máy. Có mạng rồi mở lại.": "本课没有保存在设备上，联网后再打开。",
  "Nghe liền cả bài, bạn nói theo ngay sau người đọc.": "整篇连续播放，你紧跟着说。",
  "Hết bài, app chấm từng câu.": "结束后，应用逐句评分。",
  "App đọc một câu rồi dừng cho bạn nói lại.": "应用读一句，停下来让你重复。",
  "Kết quả hiện khi hết bài.": "结束后显示结果。",
  "Nói theo ngay sau người đọc. Hết bài mới chấm điểm.": "紧跟着说，结束后再评分。",
  "Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có kết quả chấm.": "这台设备还不能评分。你可以照常练习，只是没有结果。",
  "Chưa tải được tiếng. Thử lại sau một lát.": "声音没加载出来，请稍后再试。",
  "Học xong": "学完了",
  "Đã học": "已学",
  "Câu bạn nói chưa đạt sẽ nằm ở đây.": "没通过的句子会放在这里。",
  "Đã xuất tệp dữ liệu.": "数据文件已导出。",
  "Dữ liệu hiện tại trên máy này sẽ được thay bằng tệp vừa chọn.": "本机数据将被所选文件替换。",
  "Tệp không đúng định dạng của VocabGo.": "文件不是 VocabGo 的格式。",
  "Du lịch và đời sống": "旅行和生活",
  "Thời sự và bài nói": "时事和演讲",
  "Nghe tin, nghe bài nói": "听新闻，听演讲",
  "Âm cuối, nối từ, nhấn từ": "词尾音、连读、重音",
  "Một bài và ôn từ vựng": "一课加词汇复习",
  "Nói theo vài câu, app gợi ý trình độ": "跟读几句，应用推荐水平",
  "Kiểm tra trình độ": "水平测试",
  "Đọc theo nhịp": "节奏朗读",
  "Ôn từ vựng": "复习词汇",
  "Đã học xong hôm nay": "今天学完了",
  "Bạn đã học hết lộ trình": "路线已全部学完",
  "Trên 3 phút": "3 分钟以上",
  "Chọn cấp": "选择级别",
  "Thử cấp": "试试级别",
  "Chặng": "阶段",
  "Ôn chữ": "复习汉字",
  "Học vài chữ rồi quay lại ôn.": "先学几个字，再来复习。",
  "Chữ": "汉字",
});
 ZH_RX.unshift(...[
  [/^Phần 1: nói theo (\d+) câu\. Phần 2: nghe và trả lời câu hỏi\.$/, "第 1 部分：跟读 $1 句。第 2 部分：听后回答问题。"],
  [/^Đang nghe… Nói: (.+)$/, "正在听… 请说：$1"],
  [/^Hay đọc sai thành “(.+)”\.$/, "常误读成“$1”。"],
  [/^Đã thêm (\d+) câu vào Câu cần luyện\.$/, "已添加 $1 句到待练句子。"],
  [/^Nói đạt (\d+) lần\. Mỗi cụm nói đạt (\d+) lần là thuộc\.$/, "通过 $1 次。每个短语通过 $2 次就算学会。"],
  [/^Nhìn nghĩa tiếng Việt, nói cụm (.+)\. Nói đạt (\d+) lần là thuộc\.$/, "看越南语意思，说出短语。通过 $2 次就算学会。"],
  [/^Đã nói đạt (\d+)\/(\d+) lần$/, "已通过 $1/$2 次"],
  [/^(\d+)\/(\d+) lần đạt$/, "$1/$2 次通过"],
  [/^Cụm (\d+)\/(\d+)$/, "第 $1/$2 个短语"],
  [/^(\d+)\/(\d+) bài$/, "$1/$2 课"],
  [/^Dành (\d+) phút hôm nay để giữ chuỗi (\d+) ngày\.$/, "今天学 $1 分钟，保持 $2 天连续记录。"],
  [/^Đã thuộc “(.+)”\.$/, "已学会“$1”。"],
  [/^Đã ôn (\d+) cụm$/, "已复习 $1 个短语"],
  [/^Đã lên cấp (.+)\. Có một buổi ôn đang chờ bạn\.$/, "已升到 $1。有一次复习在等你。"],
  [/^· Phần (\d+)$/, "· 第 $1 部分"],
  [/^Tệp này là dữ liệu (.+)\. Đổi tiếng đang học rồi nhập lại\.$/, (m, a) => `这是${trStr(a)}的数据。请先切换学习语言，再导入。`],
  [/^((?:Công việc|Du lịch|Thời sự|Phát âm)(?:, )?)+$/, m => m.split(', ').map(trStr).join('、')],
  [/^(A1|A2|B1|B2|C1|C2|HSK \d) (.+)$/, (m, a, b) => { const t = trStr(b); return t === b ? m : a + ' ' + t; }]
]);
}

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
