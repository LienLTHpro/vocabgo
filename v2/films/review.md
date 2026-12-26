# Rà soát 20 phim (films/film-*.json)

Áp dụng REVIEW_BRIEF.md và VI_STYLE.md, điều chỉnh cho thoại: lời thoại tự nhiên, hợp trình độ, mã người nói khớp danh sách speakers, quy tắc TTS (không chữ số trừ năm, không ký hiệu, ngoặc, gạch ngang dài), chính tả Mỹ.

Tổng: 20 phim · Duyệt: 4 · Duyệt sau sửa: 16 · Điểm nói được và dùng được trung bình: 5.00/5

Sửa hàng loạt kiểu Mỹ: grey → gray, holiday (kỳ nghỉ) → vacation, flat (căn hộ) → apartment, cancelled → canceled, car park → parking lot hoặc parking garage, queue → line, Burnt → Burned, torches → flashlights. Số và tính từ ghép có gạch nối (seventy-five, nine-year-old, fifty-one).

Kiểm bằng Python: JSON hợp lệ, 6 cảnh, mọi speaker trong câu đều có trong speakers, cụm từ nguyên văn và đủ số theo cấp (A2 đến B1: 8, B2: 10, C1: 12), 4 câu hỏi với ít nhất 3 vị trí đáp án khác nhau, không ký tự cấm, số chữ trong ngân sách của plan. Kết quả: 20/20 đạt.

| id | verdict | thay đổi | nói được và dùng được |
|---|---|---|---|
| film-01-robot-barista | Duyệt | Không sửa nội dung; thoại ngắn, vui, nhiều câu quán xá dùng ngay (What can I get for you?, Coming right up). | 5 |
| film-02-cat-bakery | Duyệt sau sửa | Gạch nối kiểu Mỹ "nine-year-old"; "look out of the window" → "look out the window". | 5 |
| film-03-grandma-online | Duyệt sau sửa | "seventy five" → "seventy-five"; bỏ so sánh lạ "like a hot cake" → "very carefully, like an egg". | 5 |
| film-04-penguin-beach | Duyệt sau sửa | grey → gray, holiday → vacation (Mỹ) và chỉnh câu dịch tương ứng. Câu chuyện dễ thương, câu ngắn hợp A2. | 5 |
| film-05-wrong-wedding | Duyệt | Không cần sửa; hài tình huống tự nhiên, thoại B1 rõ, nhiều câu giao tiếp tiệc tùng (How do you know the happy couple?, I'm on my way). | 5 |
| film-06-office-plant | Duyệt | Không cần sửa; chuyện tuần đầu đi làm gần gũi, câu dùng ngay trong họp (What do you think?, Good point, Hold on). | 5 |
| film-07-dragon-chef | Duyệt sau sửa | grey → gray, Burnt → Burned, queue → line (Mỹ). Truyện ấm, thoại rõ, nhiều cụm dùng ngay (take your time, shows up on time). | 5 |
| film-08-friendly-ghost | Duyệt sau sửa | flat → apartment (cả câu thoại, câu hỏi và ghi chú cụm từ, sửa mạo từ "an apartment"), holiday → vacation. Thoại duyên, giọng ông ma lịch sự rất có hồn. | 5 |
| film-09-lighthouse-message | Duyệt sau sửa | Sửa câu dịch sai số "lần thứ mười một" → "lần thứ mười"; torches → flashlights, grey → gray (Mỹ). Truyện trinh thám chặt, thoại B2 tự nhiên. | 5 |
| film-10-grandfather-map | Duyệt sau sửa | summary_vi bỏ chữ sáo "hành trình"; "Don't push it" dịch lại thành "đừng được nước làm tới" cho đúng sắc thái trêu chọc giữa hai chị em. | 5 |
| film-11-launch-day | Duyệt sau sửa | Chỉ đổi holiday → vacation. Phim hài công sở rất sát nghề PM: báo sự cố thẳng thắn, cam kết "going forward", không đổ lỗi. | 5 |
| film-12-night-train | Duyệt sau sửa | flat → apartment, grey → gray (Mỹ). Trinh thám nhẹ nhàng, manh mối hợp lý, thoại lịch sự dùng được (Not at all, I wouldn't miss it for the world). | 5 |
| film-13-storm-pass | Duyệt sau sửa | torches → flashlights (Mỹ). Phiêu lưu căng, thoại dứt khoát của người dẫn đoàn rất đáng học (I hear you, but…; for the record). | 5 |
| film-14-yes-assistant | Duyệt sau sửa | Chỉ đổi cancelled → canceled. Hài công sở sát nghề nhân sự, dạy cách từ chối lịch sự và đàm phán hạn chót. | 5 |
| film-15-zero-hour | Duyệt | Không cần sửa; thriller nhịp nhanh, câu ngắn của người chỉ huy sự cố rất đáng shadow (Blame can wait, I'm on it, With respect…). | 5 |
| film-16-quiet-auction | Duyệt sau sửa | car park → underground parking garage (Mỹ). Phim trộm tranh nhịp nhanh, thoại dí dỏm, nhiều câu công sở dùng được (Let me get this straight, not up for discussion, for the record). | 5 |
| film-17-deadline | Duyệt sau sửa | Chỉ đổi cancelled → canceled, holiday → vacation (ví dụ và đáp án). Kịch tòa soạn căng, lời thoại về xác minh, bảo vệ nguồn tin rất có giá trị. | 5 |
| film-18-memory-broker | Duyệt sau sửa | flat → apartment trong ví dụ cụm từ. Khoa học viễn tưởng giàu hình ảnh, thoại C1 tự nhiên, nhiều cụm đàm phán dùng được (tops, how much are we talking, let's not play games). | 5 |
| film-19-far-side-signal | Duyệt sau sửa | Gạch nối số và tính từ ghép kiểu Mỹ (nine-month, fifty-one, seventy-two); sửa dịch sai "miệng núi lửa" → "miệng hố" (crater trên Mặt Trăng). | 5 |
| film-20-the-courier | Duyệt sau sửa | grey → gray (cả tên nhân vật), car park → parking lot, holiday → vacation, "in hospital" → "in the hospital", Afterwards → Afterward (Mỹ). Thriller chặt, kỹ năng phiên dịch là chìa giải quyết, nhiều câu họp hành dùng được (just to confirm, I'll be right back). | 5 |
