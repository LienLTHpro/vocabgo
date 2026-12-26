# Ghi chú hội đồng nội dung
Ba góc nhìn: giáo viên ngoại ngữ (GV), biên tập viên báo chí (BTV), người viết chữ cho app (UX).

## Phương án đã cân nhắc
| Mục | Phương án | Phản biện | Chốt |
|---|---|---|---|
| Ôn nhanh | Ôn tập hôm nay | UX: nằm trong màn Hôm nay, lặp chữ | |
| | Gặp lại cụm từ | GV: có duyên nhưng chưa rõ là việc học | |
| | Củng cố từ vựng | GV: đúng thuật ngữ sư phạm; UX: khớp tab Từ vựng | **Củng cố từ vựng** |
| Lần nghe đầu ẩn chữ | Ẩn chữ ở lượt nghe đầu | BTV: rõ nhưng khô, giống mô tả kỹ thuật | |
| | Luyện tai trước | GV: gợi nhưng không nói được là chữ bị ẩn | |
| | Nghe trước, đọc sau | Cân nhịp, hiểu ngay, dùng được cả trong bài lẫn Cài đặt | **Nghe trước, đọc sau** |
| Dòng dưới "Tin mới" | Cập nhật thông tin mỗi ngày bằng tiếng Anh | BTV: đúng ý chủ app, nhưng "cập nhật thông tin" hơi hành chính, dài | |
| | Chuyện thế giới, kể bằng tiếng Anh | BTV: sai phạm vi, app có cả tin Việt Nam | |
| | Thời sự mỗi ngày, bằng tiếng Anh | Giữ ý chủ app, ngắn hơn, giọng tòa soạn | **Thời sự mỗi ngày, bằng tiếng Anh** |
| Tab tin | Thời sự / Đọc báo / Tin mới | "Thời sự" trùng dòng dưới và tên một mục tin; "Đọc báo" bỏ mất phần nghe, nói | **Tin mới** (giữ) |
| Tab từ | Sổ tay / Cụm từ / Từ vựng | Chủ app đã chốt | **Từ vựng** |
| Tab còn lại | Hôm nay, Lộ trình, Thư viện | Ngắn, rõ | giữ |
| Cài đặt, nhóm 1 | Việc học / Kế hoạch học / Học tập | "Việc học" là văn nói; "Kế hoạch học" không bao được trình độ | **Học tập** (giữ) |
| Cài đặt, nhóm 2 | Nghe & hiển thị / Hiển thị / Âm thanh và giao diện | Cần nêu đúng hai thứ bên trong: giọng đọc, giao diện | **Âm thanh và giao diện** |
| Cài đặt, nhóm 3 | Nâng cao / Dữ liệu / Tuỳ chọn thêm | "Nâng cao" trùng tên cấp C1; "Dữ liệu" thiếu các nút bật tắt | **Tuỳ chọn thêm** |

## Khi áp vào mã
- Thay trong một lượt, khóa dài trước khóa ngắn (có khóa nằm trong khóa khác, ví dụ "Sổ tay"). Khóa kèm thẻ HTML hoặc dấu nháy là cố ý, để không chạm chữ trùng ở chỗ khác.
- `names.json` khớp bản mã chụp lúc bắt đầu; nhà thiết kế có thể đã sửa dòng nào đó, nên đối chiếu lại.
- Mục "remove": bỏ cả thẻ bao quanh nếu còn trống. "Gợi ý chia…" bỏ cả khối `<details>`: nội dung bên trong còn chữ nội bộ ("câu gắn cờ", "strand Talk/Drama", "shadow mù"). "Dành cho người làm app" nên bỏ cả dòng Design system.
- Từ điển tiếng Anh `i18n-en.js` tra theo chữ Việt, phải đổi khóa cùng lúc. Các mẫu regex phải sửa tay: thẻ cần ôn; Đã lưu … vào Sổ tay (2 mẫu); Đã thuộc “…”; Xong … thẻ; lần đọc đúng; Bản tin …; câu dưới 70 điểm; Ôn … cụm ngay; Vài bài đầu; Thay cho; Bài cấp; Chặng này thuộc cấp; Bạn có thể xem và học thử.
- Bản tiếng Anh cũng nên đổi: Củng cố từ vựng = Vocabulary review; Nghe trước, đọc sau = Listen first, read later; Thời sự mỗi ngày, bằng tiếng Anh = Daily news in English; Từ vựng = Vocabulary; Lưu = Save; Bắt đầu = Start; Bài học = Lessons.
- Thêm bản dịch cho chuỗi chưa có trong từ điển: Mẫu = Model, Chậm = Slow, Ngôn ngữ đang học = Learning language, Chấm điểm thế nào? = How scoring works.
- Tên chặng hiện do `buildRoadmap` ghép từ chủ đề; cần đọc từ `names.json` và dựng lại lộ trình đã lưu trên máy người học. "Chi tiêu", "Cuộc họp" chỉ là tên dự phòng.

## Ngoài phạm vi, nên xem
- Tên cấp B1 "Tiếng Anh đi làm" nằm trong `curriculum.json`, cũng là văn nói: đề xuất "Tiếng Anh công sở".
- Màn chào cũ trong `e-round2.js` đã bị `h-onboard.js` thay, không sửa chữ ở đó; nên xóa khỏi mã.
- Dòng "Ban biên tập VocabGo" ở bài tin: nếu tin do AI viết thì nên ghi rõ.
