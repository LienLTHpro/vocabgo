import json
SVG1 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#FBF8F1"/><g opacity=".55"><circle cx="500" cy="90" r="44" fill="#F2D48A"/><rect x="120" y="150" width="200" height="140" rx="10" fill="#8FB3C9"/><rect x="360" y="190" width="150" height="100" rx="10" fill="#E9B872"/></g><g fill="none" stroke="#25221E" stroke-width="2.4" stroke-linecap="round"><path d="M60 300 Q320 290 590 302"/><rect x="120" y="150" width="200" height="140" rx="10"/><path d="M150 190h140M150 220h110M150 250h130"/><rect x="360" y="190" width="150" height="100" rx="10"/><path d="M385 270v-40M415 270v-60M445 270v-30M475 270v-50"/></g></svg>'
SVG2 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#FBF8F1"/><g opacity=".55"><ellipse cx="320" cy="300" rx="260" ry="26" fill="#B7C99A"/><circle cx="180" cy="110" r="40" fill="#D98C7A"/></g><g fill="none" stroke="#25221E" stroke-width="2.4" stroke-linecap="round"><path d="M60 300 Q320 290 590 302"/><path d="M260 300v-120q60-60 120 0v120M300 300v-50h40v50"/><path d="M420 300v-80M420 230q-30-10-30-40q30 0 30 40M420 250q30-10 30-40q-30 0-30 40"/></g></svg>'
def doc(i, date, title, tvi, cefr, level, sents, phrases, q, svg, sources):
    return {"id": i, "kind": "news", "date": date, "level": level, "cefr": cefr, "strand": "news", "topic": "society",
            "title": title, "title_vi": tvi, "summary_vi": "Bản tin ngắn để đọc, nghe và nói theo trong 5 phút.",
            "message_vi": "Đọc tin bằng tiếng Anh mỗi ngày, mỗi ngày một ít.",
            "speakers": [{"id": "N", "name": "Narrator", "gender": "f"}],
            "parts": [{"id": "p1", "title": "The story", "title_vi": "Câu chuyện", "sentences": [{"en": e, "vi": v, "speaker": "N"} for e, v in sents]}],
            "phrases": phrases, "comprehension": q, "retell_prompt": "Retell the story in thirty seconds.",
            "explainer_vi": "Bối cảnh ngắn gọn của tin này, viết như người đọc báo hộ.", "sources": sources, "img_svg": svg, "originality": "original"}
d1 = doc("news-2026-12-25-ai-office", "2026-12-25", "More Offices Try an AI Assistant for Meeting Notes", "Nhiều văn phòng thử trợ lý AI ghi biên bản họp", "B1", "L3",
 [("Many offices are now testing AI tools that write meeting notes.", "Nhiều văn phòng đang thử công cụ AI viết biên bản họp."),
  ("Staff say the tools save about half an hour each day.", "Nhân viên nói công cụ tiết kiệm khoảng nửa tiếng mỗi ngày."),
  ("However, some managers worry about privacy.", "Tuy vậy, một số quản lý lo về quyền riêng tư."),
  ("They want clear rules before using the tools with clients.", "Họ muốn có quy định rõ trước khi dùng với khách hàng."),
  ("Experts suggest checking every summary before sending it.", "Chuyên gia khuyên kiểm tra mọi bản tóm tắt trước khi gửi.")],
 [{"w": "save about half an hour", "vi": "tiết kiệm khoảng nửa tiếng", "note": "save + thời gian.", "example": "The new process saves about half an hour.", "example_vi": "Quy trình mới tiết kiệm khoảng nửa tiếng."},
  {"w": "worry about", "vi": "lo lắng về", "note": "worry about + danh từ.", "example": "Don't worry about the slides.", "example_vi": "Đừng lo về slide."},
  {"w": "clear rules", "vi": "quy định rõ ràng", "note": "Hay dùng trong công việc.", "example": "We need clear rules for remote work.", "example_vi": "Chúng ta cần quy định rõ cho làm từ xa."}],
 [{"q": "What do the AI tools do?", "options": ["Write meeting notes", "Book rooms", "Send invoices"], "answer": 0, "explain_vi": "Write meeting notes."},
  {"q": "What do managers worry about?", "options": ["Cost", "Privacy", "Speed"], "answer": 1, "explain_vi": "Privacy."}],
 SVG1, [{"title": "Example Tech News", "url": "https://example.com/ai-notes"}, {"title": "unsafe", "url": "javascript:alert(1)"}])
d2 = doc("news-2026-12-24-green-roofs", "2026-12-24", "Green Roofs Cool Down a Busy City", "Mái nhà xanh giúp thành phố mát hơn", "B2", "L4",
 [("A growing number of buildings in large cities now have gardens on their roofs.", "Ngày càng nhiều toà nhà ở thành phố lớn có vườn trên mái."),
  ("These green roofs can lower the temperature inside by several degrees.", "Mái xanh có thể giảm nhiệt độ bên trong vài độ."),
  ("They also absorb rainwater, which helps during heavy storms.", "Chúng cũng hấp thụ nước mưa, giúp ích khi mưa lớn."),
  ("The main obstacle is the cost of building and maintaining them.", "Trở ngại chính là chi phí xây và bảo dưỡng."),
  ("Some cities now offer small grants to owners who try.", "Một số thành phố hỗ trợ một khoản nhỏ cho chủ nhà muốn thử.")],
 [{"w": "a growing number of", "vi": "ngày càng nhiều", "note": "Đi với danh từ số nhiều.", "example": "A growing number of people work from home.", "example_vi": "Ngày càng nhiều người làm ở nhà."},
  {"w": "main obstacle", "vi": "trở ngại chính", "note": "obstacle to + N.", "example": "Time is the main obstacle.", "example_vi": "Thời gian là trở ngại chính."}],
 [{"q": "What is the main obstacle?", "options": ["Cost", "Weather", "Law"], "answer": 0, "explain_vi": "The cost."}],
 SVG2, [{"title": "City Planning Weekly", "url": "https://example.org/green-roofs"}])
for d in (d1, d2): json.dump(d, open(f"data/news/{d['id']}.json", "w"), ensure_ascii=False, indent=1)
json.dump([{"id": d1["id"], "date": d1["date"]}, {"id": d2["id"], "date": d2["date"]}], open("data/news/index.json", "w"), ensure_ascii=False, indent=1)
json.dump([d1, d2], open("data/news-docs.json", "w"), ensure_ascii=False)
print("news ok")
