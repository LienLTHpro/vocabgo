# Hội đồng từ ngữ — đề bài
App học tiếng Anh cho người đi làm Việt Nam. Chủ app gặp chữ "câu chẻ" và nói: "tớ cũng không biết là câu gì". Yêu cầu: rà lại TOÀN BỘ chữ tiếng Việt trong app; chuẩn, phổ biến, đơn giản; không được giống văn AI.
Đọc trước: ../TU_DIEN.md, ../VI_STYLE.md.
Đầu vào: reword/in-<N>.tsv, mỗi dòng: KEY<TAB>chữ hiện tại (kèm <TAB>câu tiếng Anh liên quan nếu có). KEY = <id bài>|<đường dẫn trường>.
Loại trường (nhìn cuối KEY):
- grammar_points.i.pattern: CHỈ còn mẫu câu tiếng Anh, không kèm tên ngữ pháp. "Câu chẻ: What hurts most is..." → "What hurts most is…". "Bị động hiện tại đơn: are worn" → "are worn (be + V3)". Được giữ "+ V", "+ V-ing", "+ V3".
- grammar_points.i.vi: nói DÙNG KHI NÀO bằng lời thường, 1 câu, tối đa 2.
- phrases.i.note: dùng khi nào; lỗi người Việt hay mắc nếu có thật. Tối đa 2 câu ngắn. Bỏ câu nhận xét chung chung.
- explainer_vi, summary_vi, message_vi: gọn, kể như nói chuyện, câu ngắn. explainer_vi giữ đủ ý. summary_vi 1 câu.
- comprehension.i.explain_vi: một câu, vì sao đáp án đúng.
- pronunciation_focus.i.note_vi và các trường của bài phát âm: tả môi, lưỡi, hơi, chỗ lên/xuống giọng. Người không học ngữ âm làm theo được.
- *.vi (bản dịch) chỉ xuất hiện khi nghi có vấn đề.
Đọc TỪNG dòng, không chỉ tìm từ trong bảng. Dòng nào đã dễ hiểu, tự nhiên thì bỏ qua. Không đổi nghĩa, không thêm thông tin, không sửa tiếng Anh. Không dùng "–" "—".
Đầu ra: reword/out-<N>.json = {KEY: "chữ mới"} chỉ gồm dòng có sửa. Viết thẳng bằng tay theo từng đợt (ghi out-<N>-a.json, -b.json… được), KHÔNG dùng script thay từ hàng loạt để sinh câu. Kiểm lại JSON đọc được, KEY có thật.
Trả lời cuối: số dòng đã đọc, số đã sửa, 10 ví dụ trước → sau, từ khó nào nên thêm vào bảng.
