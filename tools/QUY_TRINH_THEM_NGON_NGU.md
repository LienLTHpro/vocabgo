# Quy trình thêm một ngôn ngữ vào VocabGo
Một app, nhiều gói ngôn ngữ. Phần khung (màn hình, chấm điểm, ôn tập, lộ trình) dùng chung; mỗi tiếng chỉ thêm một gói. Làm đủ 9 bước theo thứ tự, bước sau chỉ chạy khi bước trước đạt.

| Bước | Việc | Đạt khi |
|---|---|---|
| 1. Giọng đọc | Chọn máy đọc và 1 giọng chính, 1 giọng nam, 3 giọng nữ và 3 giọng nam đóng vai. Đọc thử 5 câu, cho máy nhận giọng nghe lại | Máy nghe lại đúng từ 95% trở lên; giấy phép cho dùng công khai |
| 2. Khung | Viết `lang/<mã>/PLAN.md`: người học là ai, các cấp, danh sách bài theo thứ tự, bài phát âm nhắm đúng lỗi người Việt hay mắc | Đủ tối thiểu 120 bài, 8 phim, 14 bài phát âm; bài sau dùng lại từ bài trước |
| 3. Viết bài | Người viết làm từng đợt 8–10 bài theo `lang/SCHEMA_LANG.md` | `validate_lang.py <mã>` báo 0 lỗi thật |
| 4. Duyệt tiếng gốc | Một biên tập viên đọc với mắt người bản xứ: có ai nói thế không | Không còn câu sách vở, sai ngữ pháp, sai phiên âm |
| 5. Duyệt tiếng Việt | Theo `TU_DIEN.md` và `VI_STYLE.md` | Người không học chuyên ngữ đọc một lần là hiểu |
| 6. Khai báo gói | Thêm mục trong `fixtures/src/a1-packs.js` (tên, cấp, mã nhận giọng nói, giọng), màu trong `app.css` nếu cần, `ready: true` | Chọn được ngôn ngữ ở màn đầu và trong Cá nhân |
| 7. Dựng dữ liệu | `python3 build_lang.py <mã>` rồi `python3 deploy_pages.py` | Đủ số bài |
| 8. Tạo giọng | Thêm mục trong `tools/voice/voices.json`, ghi `<mã> <số lần>` vào `tools/voice/request.txt`, đẩy lên GitHub. Máy GitHub tự đọc bài chưa có giọng và ghép vào app | Mọi bài có giọng; nghe thử mỗi cấp 2 bài |
| 9. Kiểm trên điện thoại | Quét mọi bài ở khổ 320 và 390, chạy thử nghe, nói, chấm điểm, ôn tập | 0 lỗi, không tràn khung |

## Giọng đọc đã khảo sát (25/12/2026)
| Tiếng | Máy đọc | Tình trạng |
|---|---|---|
| Anh, Trung | Kokoro | Đang dùng |
| Pháp, Ý, Tây Ban Nha | Kokoro, có sẵn 1 giọng Pháp, 2 giọng Ý, 3 giọng Tây Ban Nha | Dùng được, cần nghe thử |
| Đức | Piper (giọng Thorsten) | Có file, cần nghe thử |
| Hàn | Mimic 3 (giọng KSS) | Có file, giọng cũ, cần nghe thử; kiểm giấy phép |
| Thái | MMS của Meta | Có file, chất lượng chưa rõ; giấy phép chỉ cho dùng phi thương mại |

Giọng chính luôn đặt khóa `heart` trong timing để app nhận ngay.

## Điểm riêng từng tiếng
- Trung: `py` (pinyin) cho từng chữ; chấm theo âm, sai thanh được nửa điểm. `data/chars.json` do build_lang.py sinh.
- Thái: có thanh điệu và không cách từ, cần thêm phiên âm và cách tách từ như tiếng Trung.
- Hàn: chấm theo từ cách nhau; nên thêm phiên âm cho cấp đầu.
- Pháp, Ý, Đức, Tây Ban Nha: chữ Latinh có dấu; phần chấm hiện bỏ mọi chữ ngoài a–z, phải mở rộng cho chữ có dấu trước khi mở gói.
