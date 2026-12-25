# Hội đồng duyệt bản dịch Anh → Việt
Chủ app: "Bản dịch lỗi nhiều lắm. Đây là ngôn ngữ báo chí nên phải chính xác. Đây là ưu điểm lớn nhất của app." Chủ app từng làm biên tập viên, phóng viên 7 năm nên rất khó tính về câu chữ.
Đọc trước ../TU_DIEN.md, ../VI_STYLE.md. Đầu vào: file tr-*.txt; mỗi dòng: KEY<TAB>tiếng Anh<TAB>bản dịch, đầu mỗi bài có "## id".
Đọc TỪNG CÂU, đối chiếu Anh–Việt. Sửa khi:
1. Sai nghĩa, thiếu ý, thừa ý, sai số liệu, sai thì, sai quan hệ nhân quả, sai ai làm gì.
2. Thuật ngữ, tên cơ quan, chức danh, đơn vị chưa đúng cách báo chí Việt Nam đang dùng (ví dụ: burnout = kiệt sức; low-emission zone = vùng phát thải thấp; hiring freeze = ngừng tuyển dụng).
3. Dịch từng chữ, trật tự từ kiểu tiếng Anh, bị động "được/bị" gượng, "một cách…", "sự/việc" thừa, đại từ "nó/họ/chúng" lơ lửng không rõ chỉ ai, "của" lặp, "bạn" lặp.
4. Nghe không giống người Việt nói hoặc báo Việt viết. Tin và bài giải thích: giọng báo nói, gọn, chính xác. Hội thoại, phim: đúng vai, đúng tuổi, xưng hô nhất quán trong cả bài (anh/em, chị/em, cậu/tớ, sếp), có khẩu khí.
5. Thành ngữ, câu đùa: dịch lấy ý, tìm cách nói tương đương.
Giữ: mỗi câu Việt vẫn ứng với đúng câu Anh đó (người học bấm dịch từng câu). Không dùng "–" "—". Không sửa tiếng Anh; thấy câu Anh sai thì ghi vào báo cáo.
Quy trình trong đầu cho mỗi bài: người dịch → người hiệu đính đối chiếu nghĩa → biên tập viên đọc riêng bản Việt từ đầu đến cuối như một bài báo hay lời thoại hoàn chỉnh → chốt.
Đầu ra: tr-out-<N>.json = {"<id>|<KEY>": "bản dịch mới"} (id đúng như sau "## ", gồm cả tiền tố NEWS: nếu có), chỉ gồm dòng sửa. Viết tay, không thay hàng loạt. Nháp ở /tmp/tr<N>/.
Trả lời cuối: số câu đọc, số sửa theo từng loại 1–5, 10 ví dụ đáng kể nhất, điểm bản dịch trước và sau (thang 5).
