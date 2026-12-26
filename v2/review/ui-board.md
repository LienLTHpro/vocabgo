# VocabGo Shadowing v2 — UI Review Board

Reviewers: Senior mobile product designer · UX researcher · Accessibility & brand reviewer (findings reconciled into one list).
Input: 50 screenshots in `v2/fixtures/shots2/` (390×844, 360×780, 1440 wide), `plan/spec-v2.md`, Li's latest feedback (inviting onboarding, refined profile, icon-based/hidden settings, Mentor AI, Tin mới, themes, display language).
Contrast figures below were computed with the WCAG 2.1 formula from token hex values or sampled pixels.

## Overall

The look is much closer to "adult, airy, friendly" than v1. Be Vietnam Pro + Source Serif 4, the cream background, the 12–16px radii and the ink-sketch library art work well. Onboarding (01–08) is the strongest part and already compares well with Speak and Headway.

Five things stop it shipping:
1. The lesson hero still uses the old flat, round-faced cartoon characters.
2. The collapsed hero band puts white text on grey, low-contrast photos.
3. The weekly chart on the profile can't be read.
4. The bottom nav is see-through.
5. There are data/labelling bugs: "20 giây nghe" on a 5-minute news item, shadowing transcripts landing on the wrong sentences, and a Mentor reply that doesn't answer the question asked.

The profile still reads as a settings list, not a refined profile. Li asked for settings to be icon-based and hidden.

## Verdict per screen

| # | Screen | Verdict | Score |
|---|---|---|---|
| 01 / 40 | Welcome | Approve with changes | 4 |
| 02 | Onb · name | Approve with changes | 4 |
| 03 | Onb · goals | Approve with changes | 4 |
| 04 | Onb · level | Approve with changes (CTA clipped) | 3 |
| 05 | Onb · minutes | Approve | 5 |
| 06 | Onb · schedule | Rework (broken day chips, truncated time) | 2 |
| 07 | Building roadmap | Approve with changes | 3 |
| 08 | Roadmap ready | Approve with changes | 4 |
| 09 | Placement intro | Approve with changes | 3 |
| 10 / 41 | Hôm nay | Approve with changes | 3 |
| 11 / 34 | Tin mới list | Approve with changes | 3 |
| 12 | News article (pre-play) | Approve with changes | 3 |
| 13 | Blind-listen dialog | Approve with changes | 3 |
| 14 / 31 | Thư viện | Approve with changes | 4 |
| 15 / 32 | Lesson pre-play | Rework (off-brand flat art, 3 play buttons) | 2 |
| 16 | Lesson playing | Approve with changes | 3 |
| 17 | Aa popover | Approve | 5 |
| 18 | Phrase sheet | Approve with changes | 3 |
| 19 | Shadow · sentence scored | Approve with changes | 3 |
| 20 | Shadow · results | Rework (wrong transcript mapping, punitive score) | 2 |
| 21 | Phát âm list | Approve with changes | 3 |
| 22 | Phát âm unit | Rework (wall of text, no practice above fold) | 2 |
| 23 / 33 | Sổ tay | Approve with changes | 3 |
| 24 | Flashcard front | Approve with changes | 4 |
| 25 | Flashcard back | Approve with changes | 3 |
| 26 / 29 / 43 | Cá nhân (profile) | Rework (unreadable chart, settings not hidden, dev row exposed) | 2 |
| 27 | Theme picker | Approve with changes | 4 |
| 28 | Themes: dark / forest / ocean / sunset | Approve with changes | 4 |
| 30 | EN · Today | Approve with changes | 3 |
| 35 | Mentor AI open | Approve with changes | 4 |
| 36 | Mentor AI answer | Rework (answer doesn't match question) | 2 |
| 37 | Hands-free running | Rework (toolbar wraps, band overlap) | 2 |
| 38 | Hands-free results | Approve with changes | 3 |
| 42 | 360 · lesson with parts | Approve with changes | 3 |
| 44 | Wide (1440) | Rework (no desktop layout) | 2 |
| 45 | Design system page | Approve with changes (dev-only) | 4 |

## Broken / wrong things spotted (raw list)

- **Off-brand art:** lesson heroes 15/16/19/32/37/38 use flat-vector, round-headed, closed-eye characters. Spec §2 explicitly forbids this.
- **Collapsed hero band (13/16/18/19/20/37/38/42):** white text sits on sampled backgrounds of #8C8C8B / #6B7675, roughly 2.9:1 or less. In 42 the title runs over sketch lines.
- **Band overlap:** in 19 the A2 chip sits flush against the band with 0px gap. In 37/38 a ghost "Nice to Meet You" shows behind the top bar, and the Ý nghĩa quote is cut off under the band.
- **Profile weekly chart (26/29/43):** the empty-state text and day labels are dark indigo on #5A61D8, about 1.5:1.
- **See-through bottom nav:** content shows through it in 10, 23, 26, 30, 33 and 43 ("what do you do", "KHÁC", stage labels visible behind the tab labels).
- **News duration:** "20 giây nghe" / "24 giây nghe" (10, 11, 28, 30, 34, 44) contradicts "Bản tin ngắn … trong 5 phút". Either the duration is computed wrong or the audio is a 20-second stub.
- **Results 20:** "Máy nghe" lines are attached to the wrong sentences. Row 2 shows row 3's transcript and vice versa, and row 4 repeats row 3's. The scores are therefore wrong.
- **Mentor 36:** the user tapped "Tóm tắt bài này giúp tôi" and got "Câu khó nhất là…". This is the answer to a different chip.
- **Onboarding 04:** "Tiếp tục" is clipped at the bottom edge. The placement card title wraps to "· 3 / phút".
- **Onboarding 06:** day chips T2…CN have their labels left-aligned, touching the circle edge. The time field shows a truncated "09:00 PI" in 12-hour format while the cards use 24-hour (21:00).
- **Header jump:** the onboarding header sits at a different y on steps 1–3 vs steps 4–5 (progress dots at about 32px vs 25px CSS).
- **Truncated stage labels on Today:** "Câu ngắn đời", "Đoạn hội" (10, 28, 30). At 360px (41) lesson titles are cut to "My Suitcase Didn't…".
- **Hands-free toolbar 37/38:** the "Tự động" toggle and ⚙ wrap onto two rows next to a squeezed segmented control.
- **Language chip:** the header shows "EN" in both Vietnamese (10) and English (30) UI, so it reflects neither the current state nor the action.
- **Data inconsistency in profile:** "1 ngày liên tiếp · 0 phút đã học · 5 câu đã nói". Minutes are not being logged.
- **Stuck hover/pressed backgrounds:** row "Bài kiểm tra trình độ" (26), "Theme" (29), card P04 border (21), results row 2 (20).
- **Rogue darker blue:** primary buttons in 09 ("Bắt đầu"), 19 ("Chấm điểm") and 24 ("Nói cụm tiếng Anh") are about #2B48D6. Every other primary uses `--blue` #3A5BF0.
- **Segmented control width:** Nghe/Từng câu/Cả bài stops about 30px short of the right content edge (12, 15, 16, 42).
- **Player margins:** the player's right padding is about 9px while the left is 20px (12–17).
- **Body background:** in full-page captures (10-full, 11-full, 26-full) the body is #EFE8E0 while the app is #FBF8F3, so a band of a different colour appears below the content.
- **EN mode:** "Ý NGHĨA" is untranslated (32). Meta wraps to "B1 · / 1:02" (30). "Weak sentences" collides with the active segment (33). `untranslated.json` is empty, so the i18n check misses hard-coded labels.
- **Contrast tokens:** `--accent` #FF7A59 used as text ("BẢN TIN HÔM NAY", 2.42:1). `--faint` #8B919B used as text ("Chưa học", meta, 2.99:1). "Nhớ mơ hồ" amber on cream (about 2:1). The sunset-theme news label is lighter still.

## Prioritized change list

### P0 — must fix before release

1. **Lesson hero art (15, 16, 19, 32, 37, 38 + every lesson that still uses v1 art).** Replace with 16:9 ink-sketch watercolour images made with the spec §2 base prompt, the same style as the library cards. Add a CI check that fails a lesson whose `img` path is under the v1 asset folder. Until the new art exists, fall back to the library thumbnail for that lesson. Never fall back to the flat art.

2. **Collapsed hero band (all lesson/news screens).** Replace the photo band with an opaque mini-header:
   - height 64px, background `var(--card)`, bottom border 1px `var(--line)`;
   - 48×48 thumbnail with 8px radius on the left, then title 15px/600 `--ink` and VI subtitle 13px `--muted`, each one line with ellipsis;
   - remove the play/pause button from the band, since the sticky player already has one.

   Content below must start at least 16px under the band (fixes the 19 chip collision and the 37/38 ghost title and cut quote). If the photo band is kept, add a scrim of `linear-gradient(90deg, rgba(17,20,26,.78), rgba(17,20,26,.35))` so white text reaches at least 4.5:1.

3. **Profile weekly chart (26, 29, 43).** On the gradient card:
   - empty-state text `rgba(255,255,255,.88)` 14px;
   - day labels `rgba(255,255,255,.72)` 12px, today label #FFFFFF 600;
   - empty bars `rgba(255,255,255,.28)`, dashed border `rgba(255,255,255,.4)`.

   Better: move the chart out of the gradient onto a white card (see item 26).

4. **News duration (10, 11, 28, 30, 34, 44).**
   - Compute from the actual audio length summed over all parts. Format with `<60s → "45 giây"` and `≥60s → "Math.ceil(min) phút"`.
   - Label: "3 phút nghe".
   - Replace the description "Bản tin ngắn để đọc, nghe và nói theo trong 5 phút." with the real total: "Khoảng {n} phút: nghe, đọc và nói theo".
   - If the fixture audio really is 20 seconds, it's a stub: block it from production.

5. **Bottom nav transparency (all tab screens).**
   - Nav background `color-mix(in srgb, var(--bg) 92%, transparent)` + `backdrop-filter: blur(20px) saturate(180%)`, falling back to solid `var(--bg)` when backdrop-filter is unsupported.
   - Border-top 1px `var(--line)`.
   - Scroll container `padding-bottom: calc(64px + env(safe-area-inset-bottom) + 24px)`.
   - Also set `html, body { background: var(--bg) }`.

6. **Shadowing results mapping (20).**
   - Attach each recognition result to the sentence index it was recorded for: store `{sentenceIdx, transcript}` at capture time, never by array order after the fact.
   - Add a unit test: 5 sentences, results arriving out of order, each row shows its own transcript.
   - Show the score only after the mapping is verified.

7. **Mentor AI reply mismatch (36).**
   - The reply must answer the chip that was tapped: key each request by `promptId` and render the response under the matching user bubble.
   - Keep the 4 suggestion chips visible after the first answer, as a horizontal scroll row above the input, 36px tall.

8. **Onboarding schedule (06).**
   - Day chips: 40×40 circles with centred labels (`display:grid; place-items:center`), 8px gap so all 7 fit inside 350px.
   - Selected: `--blue-soft` #EBEFFF background, `--blue` text and 1.5px border. Unselected: `--card` with `--line` border. Seven solid blue circles is too heavy.
   - Time field: 24-hour "21:00", width 120px, no truncation. Use `<input type="time">` with `lang="vi"` or a custom wheel.
   - Order: "Nhắc tôi học" toggle first, default ON per spec. Show "Giờ nhắc" only when the toggle is on.
   - Choosing Sáng sớm / Trưa / Tối writes 06:30 / 12:15 / 21:00 into the field.

9. **Onboarding level CTA clipped (04) + header jump (02–06).**
   - Make the onboarding footer sticky: `position:sticky; bottom:0; padding:12px 20px calc(12px + env(safe-area-inset-bottom)); background: linear-gradient(transparent, var(--bg) 24%)`.
   - Lock the header at 56px for every step so the progress dots never move.
   - Placement card copy: title "Kiểm tra nhanh · 3 phút" (one line), subtitle "Đọc theo vài câu, app gợi ý trình độ".

10. **Hands-free toolbar (37, 38) and 19.**
    - Segmented control full width on its own row.
    - Below it, a 44px row: "Tự động" switch on the left, ⚙ icon button (44×44 hit area, 20px glyph) on the right.
    - While hands-free is running, show what the spec asks for: "ĐẾN LƯỢT BẠN" + a 4px countdown bar that drains over `len×1.2s`.
    - Change "Nói lại câu trên" from red #C2412D to `--ink2` #3A3F48. Red means "wrong".

11. **Contrast tokens (global, light + every theme).**
    - Add `--accent-text: #B4462A` (5.2:1 on cream) for every coral text label: "BẢN TIN HÔM NAY", badges. Keep #FF7A59 for fills and icons only.
    - Retire `--faint` #8B919B for text and use `--muted` #5B6472 (5.65:1). Use this for the "Chưa học" chips too, on `--sunk`: 5.2:1.
    - Flashcard "Nhớ mơ hồ" text: #9A5B12 on #FDF3E1 (4.9:1). "Quên": #B42318 on #FDECEA (5.75:1). "Nhớ rõ": #1F7A50 on #E6F4EC (4.7:1).
    - Every theme must pass the same pairs. The sunset news label currently fails.

12. **Lesson / news pre-play (12, 15, 32).**
    - Remove the "Nghe" button inside the blurred-transcript overlay. There are currently 3 play buttons on screen (hero, overlay, player). Keep the overlay copy "Bấm ▶ trên ảnh để nghe trước, phụ đề sẽ hiện theo." plus the text link "Đọc trước".
    - Make the segmented control `width:100%`.

### P1 — should fix

13. **Welcome (01, 40).** The three bordered chips "Nghe · Nói theo · Nhớ lâu" look tappable but do nothing. Render them as a plain inline row: 20px icon + 15px text, no border, 16px gap. Cut the empty space between the body copy and the CTA by 48px, or give the illustration that height. Keep "Tôi muốn vào thẳng app" but use 15px `--muted`, so it doesn't compete with the CTA.

14. **Onboarding goals (03).** Shorten the second card's description to "Khách sạn, nhà hàng, giao tiếp" so all four cards are the same 80px height.

15. **Building screen (07).** Add an indeterminate 4px progress bar under the logo, or a small sketch of the path animating. Cap the screen at 1.2s. Set the text to `max-width:280px; text-wrap:balance` so "bạn…" doesn't sit alone on a line.

16. **Roadmap ready (08).** Change the 2×2 grid to a 1-column list of 4 rows, 56px each: "1 · Câu ngắn đời sống · 16 bài". This stops titles wrapping, e.g. "B1– / B2". Make "Xem Hôm nay" a text button, not a second filled button.

17. **Strand name "Đọc báo hộ" (08, 12, 14, 42, 44).** In Vietnamese this reads as "reading the paper on someone's behalf". Rename to **"Tin tức giải thích"** (chip) / **"Tin tức"** (short tag) everywhere, spec included.

18. **Placement intro (09).**
    - Remove the duplicate title: the header becomes just "Thoát" on the right with a progress label.
    - Put the browser-support notice in a one-line info row: 16px mic icon, then "Chấm bằng micro bàn phím trên trình duyệt này", then a "Vì sao?" link that opens a sheet.
    - Primary button must use `--blue`. This also applies to the rogue #2B48D6 buttons in 19 and 24, so remove the stray `--blue-strong` usage.

19. **Today (10, 28, 30, 41).**
    - Replace the status pill ("Chưa học") with a 20px status glyph at the end of the meta line (○ not started, half-filled started, ✓ done in `--ok`). This returns about 90px to the title, so there's no ellipsis at 360px. Add `white-space:nowrap` to the meta line.
    - Roadmap card: show segment bars without labels, plus one line "Chặng 1/4 · Câu ngắn đời sống". Drop the 4 truncated labels.
    - "Gợi ý chia 15 phút": swap the ▶ disclosure (looks like play) for a chevron-down 16px.

20. **Header (all tabs).**
    - Remove the "EN ▾" chip. Display language lives in Cá nhân → Cài đặt, which matches Li's "settings hidden".
    - Streak pill: when the streak is 0, show a neutral `--sunk` background with a grey flame and no number, or hide it. A red "0" punishes the user.

21. **Ôn nhanh empty state (10-full).** Instead of a big "0" next to an active "Ôn ngay" button, show "Chưa có cụm từ cần ôn. Lưu cụm từ khi học để ôn ở đây." and hide the button.

22. **Tin mới list (11).**
    - Make the hero image full-bleed at the top of the card (top radius 16px, no inner 10px inset and nested radius).
    - "Hôm qua" rows: 112×72 thumbnail with 12px radius and `--sunk` background. Today the art floats without a surface.
    - Each row needs a ✓ when finished.

23. **Top-bar icons (12, 35, 37).** The 💡 lightbulb and orange sparkle sit side by side, unlabelled. Keep one entry: a 32px pill "✦ Mentor" in the top bar. Move "Giải thích bài này" to a text row under the Ý nghĩa block. For news, write an article-specific Ý nghĩa line. "Đọc tin bằng tiếng Anh mỗi ngày…" is a placeholder.

24. **Blind-listen dialog (13).** Stack buttons full width with 12px gap: primary "Nghe lại có phụ đề" (52px) first, secondary "Chuyển sang Shadowing" (outlined, 52px) below, plus a text link "Để sau". Use 24px dialog padding on all sides.

25. **Player (12–17).**
    - Equal 16px side padding.
    - The voice pill reads "Giọng máy" on news but "Heart" on lessons. Always show the voice name plus accent, e.g. "Heart · Mỹ". The pill gets max-width 120px with ellipsis.
    - All pills are 36px tall with a 44px hit area.

26. **Profile (26, 29, 43) — Li's "refined, settings hidden".**
    - Header: avatar 64px, name 22px/700, level chip, then a 24px ⚙ icon button top-right that opens **Cài đặt** as a full-screen sheet.
    - Below: one white card with 3 stats in a row (number 24px/700, label 13px `--muted`, labels one line: "ngày liên tiếp / phút / câu đã nói"), then the weekly bar chart on white.
    - Keep only a light gradient strip (`--blue` → #6B5CE7 at 12% opacity) behind the avatar.
    - Inside Cài đặt, keep the grouped rows: Lịch học, Trình độ, Bài kiểm tra, Giọng đọc & tốc độ, Giao diện, Ngôn ngữ hiển thị, Xuất/Nhập dữ liệu.
    - Remove the "Design system" row from production. Gate it behind `?dev=1`.
    - Fix minute logging: "0 phút đã học" alongside a 1-day streak and 5 sentences spoken is a bug.

27. **Shadow results (20, 38).**
    - Big score 56px in `--ink`, with a 6px ring around it coloured by band (≥80 `--ok`, 50–79 #B7791F, <50 `--err`). A huge red "31" demotivates.
    - Copy: "4 câu cần luyện thêm. Bấm một câu để nghe mẫu rồi giọng bạn."
    - Shrink the index column from 80px to 32px.
    - Sticky action bar: "Luyện lại câu dưới 70" (primary) + "Lưu câu yếu vào sổ" (secondary), as the spec requires.

28. **Phrase sheet (18).**
    - Add the IPA under the phrase (15px `--muted`) and a "VÍ DỤ" section with 1–2 sentences, each with a 🔊 button (44px), per spec 5.5.
    - Buttons 50/50 width: "Lưu vào sổ" / "Luyện nói". "Luyện nói cụm này" currently touches the button edge.

29. **Phát âm list + unit (21, 22).**
    - List: replace the serif "P01" tiles with an IPA tile (e.g. "/t/") in Be Vietnam Pro 600 20px on `--blue-soft`. Show "Nên học trước" badges from placement results. Fix the stuck P04 border.
    - Unit: replace the 16-line paragraph with this order:
      1. 2-line summary;
      2. 16:9 mouth sketch;
      3. "Cặp từ" list (word · 🔊 · word · 🔊);
      4. "Luyện câu" with record button;
      5. "Giải thích chi tiết" collapsed by default.
    - Use the lesson-style top bar (back + title) and remove the extra "‹ Phát âm" link.

30. **Sổ tay + flashcards (23–25, 33).**
    - Stat tiles: 88px tall with one-line labels ("Đang học · Cần ôn · Đã thuộc").
    - Make the second segmented control ("Theo ngày lưu / Theo bài") a sort dropdown "Sắp xếp: Ngày lưu ▾".
    - Move the trash icon to a ⋯ overflow or swipe-to-delete, with a 5s "Hoàn tác" toast. Delete must not sit next to 🔊.
    - Drop "tự thêm khi xong bài" from the meta line.
    - Flashcards: remove the "1n 3n 7n 14n 30n" chip row and the "HỘP 1 · 0/5 LẦN ĐÚNG" jargon. Under each grade button show the next interval in words. "Quên" means "Hôm nay", re-queued in this session, not "1 ngày", which duplicates "Nhớ mơ hồ".

31. **Desktop layout (44).** At ≥1024px: a 240px left sidebar nav, a content max-width of 1080px, a 4-column library grid, the lesson with transcript left and the phrase panel right. Spec §3 needs this, and Li uses hands-free on her laptop.

32. **EN mode (29–33).**
    - Translate "Ý NGHĨA" → "WHY IT MATTERS".
    - Nav label "Pronunciation" → "Sounds", to fit 72px. Notebook tab "Weak sentences" → "To practise".
    - Extend the i18n scanner so hard-coded labels show up in `untranslated.json`.

### P2 — nice to have

33. **Theme picker (27).** Add a "Theo hệ thống" option first, using the light/dark auto preview. Put a 20px ✓ badge on the selected swatch, top-right. In dark theme (28), apply `filter: brightness(.88)` and a 1px `rgba(255,255,255,.08)` border to illustrations to stop cream rectangles glaring.

34. **Library (14).**
    - Let the strand chip row bleed to the screen edge: `margin-inline:-20px; padding-inline:20px; scroll-snap-type:x`. Today it clips inside the content padding.
    - Default sort: the user's level first (B1), then ±1 level. Today the grid opens on A1 lessons for a B1 user.

35. **Brand blue.** The spec says #2952E3 but the tokens use #3A5BF0. Pick one. #2952E3 gives 6.2:1 with white text vs 5.3:1, and is closer to the logo. Update `manifest theme_color` to match. Mentor's orange gradient avatar is fine as a secondary identity, but it should use `--accent` tokens, not a one-off gradient.
