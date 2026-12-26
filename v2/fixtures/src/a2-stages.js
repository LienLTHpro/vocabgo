/* ================= tên chặng lộ trình =================
   Khóa: `${cấp}-${số chặng}` như trong buildRoadmap. vi và en tối đa 24 ký tự, để hiện đủ trên điện thoại.
   build.py nạp phần "stages" của review2/names.json vào đây (nếu có). Thiếu khóa nào thì app dùng tên ghép từ chủ đề. */
const STAGE_NAMES = Object.assign({ en: {}, zh: {} }, __STAGES__);
const stageName = (lv, k) => STAGE_NAMES[TARGET]?.[`${lv}-${k}`] || null;
/* tên hiện ra theo ngôn ngữ giao diện; s là một chặng trong ST.roadmap.stages */
const stageTitle = s => { if (s.path) return trStr(s.title); const n = stageName(s.level, s.k || s.n); return n ? (LANG === 'en' ? n.en || n.vi : trStr(n.vi)) : s.title; };
/* hình đại diện của chặng, khi bài đầu chặng có tranh không hợp tên. Giá trị: mã bài trong chặng, hoặc 'pron:Zxx' */
const STAGE_PIC = {
  en: { 'L1-4': 'a1-life-10', 'L1-5': 'a1-talk-02', 'L1-7': 'legacy-friends-s', 'L1-8': 'legacy-shop-s', 'L2-2': 'a2-work-04', 'L2-3': 'a2-life-05', 'L2-6': 'a2-news-06', 'L2-7': 'a2-talk-03', 'L2-8': 'a2-work-08', 'L3-2': 'b1-work-02', 'L3-3': 'b1-work-09', 'L3-5': 'b1-drama-04', 'L3-6': 'b1-life-06', 'L3-8': 'b1-news-16', 'L3-9': 'b1-talk-04', 'L3-10': 'b1-work-15', 'L3-11': 'b1-work-19', 'L4-1': 'b2-news-02', 'L4-2': 'b2-work-01', 'L4-3': 'b2-life-01', 'L4-4': 'b2-drama-02', 'L4-5': 'b2-life-05', 'L4-6': 'b2-news-13', 'L4-7': 'b2-talk-03', 'L4-8': 'b2-work-10', 'L5-1': 'c1-news-03', 'L5-2': 'c1-talk-01', 'L5-3': 'c1-drama-03', 'L5-4': 'c1-news-06', 'L5-5': 'c1-news-09', 'L5-6': 'c1-work-03', 'L5-7': 'c1-work-06', 'L6-1': 'c2-work-01', 'L6-2': 'c2-drama-04', 'L6-5': 'c2-work-04' },
  zh: { 'L1-5': 'zh1-08', 'L1-6': 'zh1-11', 'L1-7': 'zh1-13', 'L1-8': 'zh1-16', 'L1-9': 'zh1-18', 'L1-10': 'zh1-19', 'L1-11': 'zh1-22', 'L1-12': 'zh1-25', 'L1-13': 'zh1-30', 'L1-14': 'zh1-34', 'L1-15': 'zh1-35', 'L1-16': 'zh1-37', 'L2-3': 'zh2-04', 'L2-4': 'zhv-27', 'L2-6': 'zh2-19', 'L2-7': 'zh2-05', 'L2-9': 'zh2-06', 'L2-10': 'zh2-20', 'L2-11': 'zh2-32', 'L2-12': 'zhs-26', 'L2-13': 'zh2-31', 'L2-15': 'zh2-34', 'L2-16': 'zh2-33', 'L3-1': 'zhs-45', 'L3-3': 'zh3-17', 'L3-4': 'zh3-11', 'L3-5': 'zh3-13', 'L3-9': 'zhs-51', 'L3-11': 'zh3-06', 'L3-12': 'zh3-25', 'L4-1': 'zh4-14', 'L4-3': 'zh4-20' }
};
