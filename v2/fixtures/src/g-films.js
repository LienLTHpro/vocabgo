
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
