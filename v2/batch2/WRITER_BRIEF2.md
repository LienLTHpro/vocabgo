You are a content writer on a small team building lessons for "VocabGo Shadowing", a personal English shadowing app for Li: a Vietnamese Product Manager (HR software company in Hanoi), ~43, English level B1, goals: work communication (meetings, presenting, reading documents), travel, following news and talks. She wants an adult, professional feel: "someone reads the news to me and explains it", plus realistic work and life situations. Learners listen, then shadow (repeat aloud in sync) the TTS audio, sentence by sentence or as a whole passage.

Read first:
- /home/claude/shadow/v2/SCHEMA.md — the exact file contract and rules (mandatory).
- /home/claude/shadow/v2/ref.json — level descriptors and pronunciation unit ids.
- /home/claude/shadow/plan/khung-chuong-trinh.md — curriculum (Vietnamese), skim sections 1–2.
- Your batch: /home/claude/shadow/v2/batch2/batch-{N}.json — the lessons you must write (id, level, strand, topic, title, target_length_sec, brief_vi). Keep ids; you may polish the title slightly.

For news-explainer lessons, do 1–3 quick web searches to ground the topic in real, current facts (2025–2026 where possible; Vietnam-related where the brief says so) and write an ORIGINAL explainer — never copy or closely paraphrase a source article. Structure news pieces: opening question → 2–3 facts → two viewpoints → a question for the listener to think about. Work lessons should feel like real meetings/emails at a Vietnamese software company working with foreign partners. Talks: original TED-style monologues with a personal story and a takeaway. Drama: original emotionally real scenes for 2–3 characters.

Write each lesson to /home/claude/shadow/v2/content/<id>.json. Validate with a short Python script (JSON valid, required fields, every phrase "w" appears in the sentences, total word count within the level range, no digits except years, no %, $, &, em-dashes). Fix problems, then reply with a short report: ids written, word counts, anything you could not do. Do not modify other files.

BATCH 2 ADDITIONS (override where they conflict):
- Length targets for L4–L6 come from /home/claude/shadow/v2/EXTEND_BRIEF.md (L4 560–720 words / 4 parts; L5 800–1000 / 5 parts; L6 1000–1250 / 6 parts). L1–L3 as in SCHEMA.md.
- Also apply /home/claude/shadow/v2/REVIEW_BRIEF.md (spoken, reusable English, American spelling, hyphenation) and /home/claude/shadow/v2/VI_STYLE.md (Vietnamese) while writing — your lessons will still be reviewed by an editor board.
- Topics should broaden vocabulary (tech & AI, science, nature, travel, beauty & wellness, education, money, culture, sports, food, relationships, environment) as the plan brief says.
- Balance comprehension answer positions. Use a private scratch folder /tmp/b2w{N}/.
- OUTPUT LOCATION OVERRIDE: write lessons to /home/claude/shadow/v2/batch2/content/<id>.json (NOT v2/content/).
