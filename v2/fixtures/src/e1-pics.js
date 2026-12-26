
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
