# Site data contract (what the app reads) — site root = /home/claude/shadow/v2/site/

data/index.json   — array, one entry per lesson (v2 + 24 legacy), sorted by level then roadmap order:
  {id, level:"L1".."L6", cefr, strand:"news|work|life|talk|drama|rhythm", topic, title, title_vi,
   summary_vi, img:"img/<id>.svg", duration_sec, word_count, n_sentences,
   parts:[{id, title, title_vi, duration_sec}], voices:["heart","michael"] (or ["cast"] for drama, or legacy ["heart","michael","fenrir","emma"]),
   legacy?:true}
data/lessons/<id>.json — full lesson exactly as in SCHEMA.md (parts[].sentences[] {en, vi, speaker?}, phrases, explainer_vi, grammar_points, pronunciation_focus, comprehension, retell_prompt, speakers…). Legacy lessons are converted to the same shape (one part "p1", vocab→phrases).
data/timing.json  — { "<lessonId>": { "<voiceKey>": { "<partId>": {"file":"audio/xxx.mp3", "spans":[[start,end], …one per sentence, seconds]} } ,
                                       "phx": {"file":"audio/<id>-phx.mp3", "spans":[[s,e]…]} } }
   phx = phrase audio for the lesson: spans in order [phrase0 word, phrase0 example, phrase1 word, phrase1 example, …] (voice heart).
   voiceKey meanings: heart = US female (Kokoro af_heart), michael = US male (am_michael), fenrir = US young male, emma = UK female, cast = multi-speaker drama (one file, each line in its character's voice).
data/words.json   — { "<lowercase word>": [start, end, fileIndex] } → audio/words-<fileIndex>.mp3 (single-word pronunciations for scoring feedback; may be missing words → fall back to TTS).
data/pron.json    — pronunciation track: {units:[{id:"P01", title, title_vi, goal_vi, explain_vi, tips_vi[], items:[{text, ipa?, note_vi?}], passage?:{en, vi}}], tricky:[{w, ipa, wrong_vi, note_vi}]}
   audio: timing.json key "pron-P01" → {"heart": {"items": {"file":"audio/pron-P01.mp3","spans":[[s,e]…per item, then passage sentences]}}}; key "tricky" → {"heart":{"items":{file, spans per tricky word}}}
data/curriculum.json — copy of the curriculum (levels, strands, placement_test, roadmap, pronunciation_units).
data/placement.json — {shadowing:[{id, level, text, audio:"audio/placement-S1.mp3"}], listening:[{id, level, audio, transcript, questions:[{q, options, answer}]}]}

Kokoro speed by level: L1 .85, L2 .92, L3 1.0, L4 1.05, L5 1.1, L6 1.12. Audio files mono MP3.
