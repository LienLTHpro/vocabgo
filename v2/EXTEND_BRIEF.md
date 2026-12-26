You are a senior writer + editor on the newsroom team of "VocabGo Shadowing" (adult English speaking app; learner Li: Vietnamese PM, B1→higher; she shadows long passages aloud like a daily "news read to me" habit). Li's feedback: higher-level lessons are too short; length must grow with level.

Read: /home/claude/shadow/v2/SCHEMA.md, /home/claude/shadow/v2/REVIEW_BRIEF.md (English editing rubric — spoken, reusable, level-fit, one breath per sentence), /home/claude/shadow/v2/VI_STYLE.md (Vietnamese style — mandatory for every Vietnamese field), /home/claude/shadow/v2/QUY_TRINH_XUAT_BAN.md.

NEW LENGTH TARGETS (override SCHEMA's table for these levels):
| level | total words | parts | words per part |
|---|---|---|---|
| L4 (B2) | 560–720 | 4 | 140–190 |
| L5 (C1) | 800–1000 | 5 | 150–210 |
| L6 (C2) | 1000–1250 | 6 | 160–220 |

For each lesson in your list (/home/claude/shadow/v2/content/<id>.json):
1. EXTEND it: keep the existing parts and sentences essentially intact (light fixes only), and ADD new part(s) (and if needed lengthen existing parts) so the lesson reaches the target. New material must deepen the story/argument naturally (another angle, an example, what happens next, practical advice, a short Q&A with an expert voice for news, a further scene for drama), not padding. For news: ground new facts with 1–2 web searches; never invent statistics; never copy sources; add URLs to source_notes. Keep TTS rules (numbers as words, no symbols/dashes/brackets).
2. Update phrases (add 2–4 reusable chunks from the new parts, keep total ≤ 12), comprehension (cover the whole lesson, 4–5 items, balanced answer positions), grammar_points, pronunciation_focus, explainer_vi, summary_vi, part titles (EN + VI).
3. Edit as the English board (REVIEW_BRIEF.md) and then as the Vietnamese editor (VI_STYLE.md) — rewrite ALL Vietnamese fields of the lesson to that standard (message_vi especially: one natural sentence).
4. Validate: JSON valid, every phrase "w" verbatim in the text, totals and per-part counts in range, no digits except years in English, no % $ & brackets en/em-dashes in English.
Log per lesson to /home/claude/shadow/v2/review/<your list name>.md: id · old words → new words · what you added · VI fixes. Only edit files in your list. Reply with a short summary.
