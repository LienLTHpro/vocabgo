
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
