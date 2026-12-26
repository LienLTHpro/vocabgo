# Hội đồng nội dung: đặt tên và viết lại chữ trên giao diện
Chủ app (cựu biên tập viên truyền hình, PM) góp ý:
- Tên chặng lộ trình đang là "Tiền bạc", "Họp hành": văn nói, không ai đặt tên bài học như vậy. Cần tên sư phạm, trang nhã, gợi tò mò, đúng nội dung các bài trong chặng.
- "Ôn nhanh": đổi tên khác, sư phạm hơn. "Nghe mù lượt đầu"/"Lần đầu nghe chưa xem chữ": đổi cách nói. "Sổ tay" → "Từ vựng" (đã chốt).
- "Đọc báo bằng tiếng Anh mỗi ngày · nghe, đọc và nói theo" (nay là "Nghe, đọc và nói theo"): cần câu có chất marketing mà sang, gợi ý của chủ app: "Cập nhật thông tin mỗi ngày bằng tiếng Anh". Cả màn Tin mới cần viết lại chữ.
- Tiêu đề đã rõ thì bỏ dòng giải thích bên dưới ("Phim ngắn" không cần "Mỗi phim 4 đến 5 phút"). Icon đã rõ thì bỏ chữ. Bỏ mọi chi tiết thừa. Gọn, sạch.
Đọc: ../TU_DIEN.md, ../VI_STYLE.md, stages.json (danh sách chặng en 50, zh 28 kèm bài), và toàn bộ chuỗi giao diện trong ../fixtures/src/*.js (a-core, b-shell, c-lesson, d-rest, e-round2, f-round4, g-films, h-onboard).
Làm như một hội đồng ba người (giáo viên ngoại ngữ, biên tập viên báo chí, người viết chữ cho app): mỗi mục nêu 3 phương án, phản biện, rồi chốt một.
Đầu ra (chỉ ghi trong review2/):
1. names.json: {"stages":{"en":{"L1-1":{"vi":"…","en":"…"},…},"zh":{…}}, "ui":{"chữ hiện tại đúng nguyên văn trong mã nguồn":"chữ mới"}, "remove":["chữ nên bỏ hẳn, nguyên văn"]}.
   Tên chặng tiếng Việt ≤ 24 ký tự kể cả dấu cách (hiện đủ trên điện thoại, không bị cắt), không trùng nhau trong cùng ngôn ngữ, viết hoa chữ đầu; bản "en" ≤ 24 ký tự.
   "ui": rà TẤT CẢ chuỗi, chỉ đưa chuỗi cần sửa. Chuỗi có ${…} thì giữ phần đó.
2. notes.md: bảng ngắn phương án đã cân nhắc cho: Ôn nhanh, lần nghe đầu ẩn chữ, dòng dưới "Tin mới", tab, tên các nhóm trong Cài đặt.
Không tạo agent khác. Trả lời cuối: 15 tên chặng tiêu biểu, các tên đã chốt, số chuỗi sửa và bỏ.
