# VocabGo Shadowing v2 — lesson file contract (MUST follow exactly)

One lesson = one UTF-8 JSON file: /home/claude/shadow/v2/content/<id>.json

```json
{
  "id": "b1-news-01",                 // from first_batch, unchanged
  "level": "L3", "cefr": "B1",
  "strand": "news",                    // news|work|life|talk|drama|rhythm
  "topic": "money",                    // from first_batch
  "title": "Can a Family Live on Eight Million a Month?",
  "title_vi": "Lương tám triệu có đủ nuôi một gia đình?",
  "summary_vi": "2–3 câu tiếng Việt: bài này nói gì, vì sao đáng nghe.",
  "message_vi": "1 câu chốt để mang theo trong ngày.",
  "speakers": [ {"id": "N", "name": "Narrator", "gender": "f"} ],
  "parts": [
    {"id": "p1", "title": "The numbers", "title_vi": "Những con số",
     "sentences": [ {"en": "…", "vi": "…", "speaker": "N"} ] }
  ],
  "phrases": [ {"w": "make ends meet", "ipa": "/meɪk endz miːt/", "vi": "xoay xở đủ sống",
                "note": "Ghi chú dùng thế nào, sắc thái, lỗi hay gặp (tiếng Việt, 1–2 câu).",
                "example": "Một câu ví dụ MỚI, không lấy trong bài.", "example_vi": "…"} ],
  "explainer_vi": "Chỉ bắt buộc với strand news và talk: 80–200 chữ tiếng Việt giải thích bối cảnh, vì sao chuyện này đang được bàn, cách hiểu các ý khó. Viết như người đọc báo hộ và giảng lại.",
  "grammar_points": [ {"pattern": "used to + V", "vi": "giải thích ngắn", "example": "câu trong bài"} ],
  "pronunciation_focus": [ {"unit_id": "P02", "words": ["works", "costs"], "note_vi": "…"} ],
  "comprehension": [ {"q": "What is the main question of the report?", "options": ["…","…","…","…"],
                      "answer": 0, "explain_vi": "…"} ],
  "retell_prompt": "B1 trở lên: một câu tiếng Anh gợi ý kể lại bài trong 30–60 giây.",
  "source_notes": "Dữ kiện thật đã dùng + nguồn (URL). Không hiển thị trong app.",
  "originality": "original"
}
```

## Rules
1. 100% ORIGINAL writing for this app. Never copy or closely paraphrase any existing article, transcript, lyric, or subtitle. Real facts/topics/statistics are fine; put them + URLs in source_notes. If unsure of a number, phrase it generally ("about half") — never invent a precise statistic. Public-domain pre-1929 traditional lyrics allowed only for rhythm lessons that the brief names (originality: "public_domain:<title>, <year>").
2. Length must match the level (see table). Count words. The audio is TTS, so length = words / wpm.
   | level | cefr | words per sentence | total words | parts |
   |---|---|---|---|---|
   | L1 | A1 | 5–8 | 50–80 | 1 |
   | L2 | A2 | 8–12 | 90–150 | 1 |
   | L3 | B1 | 10–16 | 160–280 | 1–2 (split at ~150 words) |
   | L4 | B2 | 14–22 | 330–550 | 2–3, each part 140–200 words |
   | L5 | C1 | 18–30 | 500–800 | 3, each part 170–260 words |
   | L6 | C2 | mixed | 650–900 | 3–4 |
3. TTS-friendly English: write numbers and money as words ("eight million dong", "twenty percent"); years may be digits ("2026"). No abbreviations (e.g., etc., Mr. is OK), no symbols (%, $, &), no emoji, no brackets, no em-dashes (use commas/periods). Vietnamese names without diacritics in the English text (Hanoi, Da Lat, Tet, Pho).
4. One sentence object = one sentence a learner can shadow in one breath; split very long sentences into two.
5. Drama/dialogue (strand drama, and any life/work lesson written as a conversation): 2–3 speakers with ids "A","B","C", give each a name + gender; every sentence has "speaker". Monologues use one speaker "N" (choose gender that fits; mix across your lessons).
6. phrases: 5–8 for L1–L2, 6–10 for L3+. Each "w" MUST appear verbatim (case-insensitive) inside one of the lesson sentences. Prefer useful chunks/collocations/phrasal verbs over single easy words. IPA in American English.
7. vi translations: natural Vietnamese, not word-by-word. Address the learner neutrally.
8. comprehension: 2 items for L1–L2, 3–4 for L3+. Questions in English; options short.
9. pronunciation_focus: 1–2 items, unit ids P01–P28 from the curriculum, words taken from the lesson.
10. Tone: adult, warm, intelligent; Vietnamese context where natural (Hanoi, Saigon, Vietnamese companies, Tet), international where natural. No childish language, no real companies' names in work scenes, no real private people.
11. Validate your files: valid JSON (python -m json.tool), all fields present, phrase check (each w in text), word counts in range. Fix before reporting.
