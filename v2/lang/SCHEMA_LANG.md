# Khuôn bài cho ngôn ngữ mới (gói ngôn ngữ)
Cùng khuôn với bài tiếng Anh (../SCHEMA.md). Trường tên `en` chứa CÂU CỦA NGÔN NGỮ ĐANG HỌC (giữ tên cũ để dùng chung app).

```json
{"id":"zh1-01","level":"L1","cefr":"HSK 1","strand":"life","topic":"greetings",
 "title":"你好！","title_py":"nǐ hǎo","title_vi":"Xin chào",
 "summary_vi":"1 câu: học xong nói được gì","message_vi":"1 câu ngắn mang theo trong ngày",
 "img":"img/….svg",
 "speakers":[{"id":"A","name":"小兰","gender":"f"},{"id":"B","name":"大明","gender":"m"}],
 "parts":[{"id":"p1","title":"…","title_vi":"…","sentences":[{"en":"你好！","py":"nǐ hǎo","vi":"Xin chào!","speaker":"A"}]}],
 "phrases":[{"w":"你好","ipa":"nǐ hǎo","vi":"xin chào","hv":"nhĩ hảo","note":"…","example":"你好，我是小兰。","example_py":"nǐ hǎo wǒ shì xiǎo lán","example_vi":"Xin chào, mình là Tiểu Lan."}],
 "explainer_vi":"40–120 chữ: người Trung dùng thế nào, khi nào",
 "grammar_points":[{"pattern":"A 是 B","vi":"nói ai là ai, cái gì là cái gì","example":"我是越南人。"}],
 "pronunciation_focus":[{"unit_id":"Z01","words":["你好"],"note_vi":"…"}],
 "comprehension":[{"q":"câu hỏi (tiếng Việt ở L1–L2, tiếng Trung ở L3–L4)","options":["","","",""],"answer":0,"explain_vi":"…"}],
 "retell_prompt":"L2 trở lên: gợi ý tiếng Việt để nói lại","originality":"original"}
```
Luật:
1. Chữ giản thể. `py`: pinyin có dấu thanh, MỖI ÂM TIẾT CÁCH NHAU MỘT DẤU CÁCH, bỏ dấu câu, số âm tiết = số chữ Hán (儿 hóa: 哪儿 → "nǎ r"). Ghi thanh gốc của chữ (你好 → nǐ hǎo), riêng 不 và 一 ghi theo thanh thật khi đọc (bú shì, yí ge). Thanh nhẹ không dấu (de, ma, xiè xie).
2. Không chữ số Ả Rập, không chữ Latinh trong câu tiếng Trung (trừ khi bất khả kháng); số viết bằng chữ Hán. Dấu câu Trung: ，。？！
3. Câu nói thật ngoài đời, không văn sách giáo khoa. Một câu = một hơi.
4. `phrases[].w` phải nằm nguyên văn trong bài. `hv` = âm Hán Việt (giúp người Việt nhớ), bỏ trống nếu không tự nhiên.
5. 100% tự viết. Không chép giáo trình, lời bài hát, lời thoại phim.
6. `img`: chọn một tranh hợp nội dung trong ../IMAGES.tsv (cột 1 là đường dẫn). Cố không lặp trong cùng cấp.
7. Đáp án đúng rải đều vị trí 0–3.
8. Tiếng Việt theo ../../TU_DIEN.md và ../../VI_STYLE.md: ai không học chuyên ngữ cũng hiểu.

| level | nhãn | chữ/câu | số câu | phần | từ mới | cụm từ | câu hỏi |
|---|---|---|---|---|---|---|---|
| L1 | HSK 1 | 2–9 | 6–9 | 1 | 5–8 | 5–7 | 2 |
| L2 | HSK 2 | 5–13 | 9–12 | 1 | 6–9 | 6–8 | 2 |
| L3 | HSK 3 | 8–18 | 14–18 | 2 | 8–10 | 8–10 | 3 |
| L4 | HSK 4 | 12–24 | 20–26 | 3 | 10–12 | 8–12 | 4 |

strand: life | work | talk | drama | news | rhythm (vè, câu đọc vần tự viết). Bài hội thoại: 2–3 người, mỗi câu có speaker. Bài một người nói: speaker "N", name "旁白".
