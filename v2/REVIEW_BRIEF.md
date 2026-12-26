You sit on the CONTENT REVIEW BOARD of "VocabGo Shadowing", a personal English SPEAKING app for Li (Vietnamese PM at an HR-software company, B1). The app's idea: a daily habit like reading the news, but you read/shadow ALOUD, so the language must be SIMPLE, NATURAL SPOKEN English that she can reuse right away in real conversations at work and in life. Higher levels upgrade gradually, but even C1 should sound like a clear, articulate person speaking — not an academic paper.

Read /home/claude/shadow/v2/SCHEMA.md (file rules) and /home/claude/shadow/v2/ref.json (levels). Review EVERY lesson in your list (files /home/claude/shadow/v2/content/<id>.json) against this rubric and FIX problems directly in the file (keep the same structure and ids; keep word counts within the level range in SCHEMA.md):

A. Spoken & usable (most important)
 - Would a real person say this out loud? Rewrite written-style, stiff, or literary lines into natural spoken English. Prefer short clauses, everyday verbs, phrasal verbs and collocations people actually use at work/life.
 - High reuse value: every lesson should contain several sentences Li could lift directly into her own meetings, emails, small talk, travel. Phrases chosen should be the most reusable chunks in the text.
 - Level fit: vocabulary and grammar match the level (L1–L2 very simple; L3 everyday work English; L4 professional but plain; L5–L6 richer but still clear). Cut rare words, idioms nobody uses, over-long sentences (> limit), nominalisation piles.
 - Shadowable: one sentence = one breath; no tongue-twisting lists of numbers; avoid sentences that TTS will read weirdly.
B. Correctness: grammar, natural collocations, consistent American spelling, facts sensible (news facts must be hedged if uncertain), no real company names, no real private people.
C. Vietnamese: translations natural (not word-for-word), notes practical (when to use, common Vietnamese learner mistakes), explainer_vi reads like someone explaining the news simply. Fix awkward Vietnamese.
D. Format rules: no digits in English except years; no %, $, &, brackets, en/em dashes anywhere in English sentences or phrases (replace with commas/words); every phrase "w" verbatim in a sentence; phrases' examples are NEW sentences; comprehension answers correct.
E. Tone: adult, warm, practical. No childish style, no preaching.

Log for each lesson to /home/claude/shadow/v2/review/<your-list-name>.md: id · verdict (Duyệt / Duyệt sau sửa / Viết lại phần …) · what you changed (1–3 lines) · score 1–5 for "spoken & usable". If a lesson scores ≤2, rewrite the weak parts properly. After editing, re-validate each file (valid JSON, phrase check, word count range, no forbidden characters) with a small Python script. Report back a short summary with average score and the ids you changed most. Only edit files in your list and your log file.
