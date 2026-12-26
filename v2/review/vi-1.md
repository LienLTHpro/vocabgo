# vi-1 · Biên tập tiếng Việt theo VI_STYLE.md

Phạm vi: 28 bài trong vi-1.txt (content/<id>.json) + site/data/pron.json. placement.json không có trường tiếng Việt hiển thị cho người học; phần ghi chú quy tắc chấm điểm bằng tiếng Việt (rules.*) giữ nguyên, không sửa.
Kiểm tra: JSON hợp lệ; mọi trường không phải tiếng Việt giống hệt bản gốc (đã so với bản lưu ở /tmp/vi-1/); định dạng file giữ nguyên (indent 1).

Các lỗi sửa nhiều nhất: gọi tên "Li" trong summary; "Chào buổi sáng" dịch máy; message_vi kiểu khẩu hiệu; ngoặc đơn bao quanh tiếng Anh trong note; cấu trúc dịch từng chữ ("quá sợ để nói ra", "được thông báo", "tận hưởng việc làm quen"); "không chỉ… mà"; số liệu trong explainer chưa theo chuẩn VN; explain_vi chỉ chép lại câu tiếng Anh.

| id | số chỗ sửa | ví dụ trước → sau |
|---|---|---|
| a1-life-02 | 7 | "Toàn những câu Li có thể dùng ngay…" → "Những câu này dùng được ngay…"; "Hay quá. Cảm ơn nhiều nhé." → "Tốt quá. Cảm ơn nhiều nhé."; "Đây là tiền thừa và hóa đơn của anh." → "Của anh đây, tiền thừa và hóa đơn ạ." |
| a1-news-01 | 18 | message "Mỗi mùa đều có một điều để yêu, chỉ cần mình để ý." → "Kể về một mùa chỉ cần thời tiết và một món ăn hay hình ảnh đặc trưng."; "Bài nói Every home has…: nhà nào…" → "Câu Every home has… nghĩa là nhà nào…" |
| a1-rhythm-01 | 16 | "Còn mẹ bạn? Bà làm gì?" → "Còn mẹ bạn? Mẹ bạn làm gì?"; "Mẹ tôi mở một cửa hàng nhỏ và quen hết mọi người." → "Mẹ tôi trông một cửa hàng nhỏ, ai cũng quen."; explain_vi "'My sister works in a bank.'" → "Câu My sister works in a bank cho biết chị gái làm ở ngân hàng." |
| a1-work-01 | 19 | "Chào buổi sáng mọi người." → "Chào mọi người."; "Tôi là quản lý sản phẩm mới." → "Tôi mới về làm quản lý sản phẩm."; explain_vi "I am the new…" → "I'm the new…" (khớp câu gốc) |
| a2-drama-02 | 18 | message "Khi có sự cố, hãy so sánh cái giá của từng lựa chọn rồi quyết định nhanh." → "Gặp sự cố thì cân nhanh cái được cái mất rồi chốt."; "Không thể tin được." → "Không tin nổi." |
| a2-life-02 | 17 | "Chào buổi tối, thực đơn đây ạ. Chị dùng gì chưa ạ?" → "Chào chị, thực đơn đây ạ. Chị có muốn gọi gì trước không ạ?"; "Món cá nướng chanh của chúng tôi rất được ưa chuộng." → "Cá nướng chanh là món khách ở đây rất thích." |
| a2-life-04 | 19 | "Hôm nay tôi có thể giúp gì cho anh?" → "Tôi giúp gì được cho anh ạ?"; "Khoảng một tuần nữa thẻ sẽ được gửi đến qua bưu điện." → "Thẻ sẽ được gửi qua bưu điện, khoảng một tuần là tới." |
| a2-life-06 | 12 | message "Small talk hay là khi bạn kể một chút và hỏi lại một câu." → "Small talk chỉ cần kể một chút rồi hỏi lại một câu."; note catch a cold rút từ 3 câu còn 2 |
| a2-news-02 | 21 | message → "AI hỏi gì cũng trả lời, nhưng chuyện thuốc thì vẫn nên hỏi bác sĩ." (mẫu của brief); title phần "Người trợ giúp kiên nhẫn" → "Trợ lý không biết mệt"; "Vì vậy, với thuốc mới, mẹ luôn hỏi người thật trước." → "Vì thế, có thuốc gì mới là mẹ hỏi lại người chứ không hỏi máy." |
| a2-news-04 | 17 | message "Thói quen nhỏ, lặp lại mỗi ngày, mới là thứ thay đổi được nhiều nhất." → "Bỏ túi ni lông lúc đầu thấy khó, nhưng quen nhanh hơn mình tưởng."; "ba mươi tám triệu túi" → "38 triệu túi"; "quen với thói quen mới" → "quen cái mới" |
| a2-rhythm-01 | 20 | note viết hoa đầu câu ("all day không cần the" → "All day không cần the"); explain_vi "Câu: I typed…" → "Người nói kể I typed…, tức là đã sửa máy in." |
| a2-talk-02 | 19 | message "Nói không với việc nhỏ là cách để nói có với việc quan trọng." → "Từ chối việc nhỏ để còn sức cho việc lớn."; explainer bỏ cấu trúc "không khuyên… mà đưa ra…"; "…và xem điều gì xảy ra." → "…xem sao." |
| a2-work-02 | 18 | "Chào buổi sáng mọi người, đây là phần cập nhật của tôi hôm nay." → "Chào mọi người, tôi xin cập nhật phần việc hôm nay."; note 3 câu → 2 câu, bỏ ngoặc kép quanh tiếng Anh |
| a2-work-04 | 20 | message "Xin nghỉ hiệu quả nhất là đi kèm một kế hoạch bàn giao rõ ràng." → "Xin nghỉ thì nói luôn ai làm thay việc gì, sếp sẽ dễ gật đầu."; "Vào đi, mời em ngồi." → "Em vào ngồi đi." |
| b1-drama-02 | 27 | "Anh biết lỗi là của anh, nhưng anh đã quá sợ để nói ra." → "…nhưng anh sợ quá nên không dám nói."; phrases vi "quá sợ để (làm gì)" → "sợ quá nên không dám"; "luôn thấy áy náy" → "luôn day dứt" |
| b1-life-02 | 25 | message "Lịch sự nhưng rõ ràng, và dựa vào hợp đồng, là cách thương lượng hiệu quả nhất." → "Thương lượng với chủ nhà thì cứ mềm mỏng, nhưng bám vào hợp đồng."; "nhưng chẳng thay đổi gì" → "nhưng chẳng ăn thua gì" |
| b1-life-04 | 21 | message "Nhờ người khác thay đổi dễ hơn nhiều khi mình thừa nhận cái khó của họ trước." → "Nhờ vả dễ thành hơn khi mình nói trước là hiểu cái khó của người ta."; "Em hỏi chút, việc sửa…" → "Cho em hỏi, việc sửa…" |
| b1-news-01 | 30 | message "…bắt đầu từ bảng chi tiêu, không chỉ từ trái tim." → "Sinh thêm con hay không, nhiều nhà phải nhìn vào bảng chi tiêu trước."; "một phẩy chín con" → "1,9 con"; "Những người phản biện nói một khoản trả một lần không thể bù cho…" → "Bên phản biện nói khoản tiền trả một lần không bù nổi…" |
| b1-news-03 | 27 | message "Người bị thay thế không phải người làm cùng AI, mà là người không chịu học." → "Người dễ mất việc nhất là người không chịu học."; explainer "hơn mười bốn triệu", "40 phần trăm" → "hơn 14 triệu", "40%" |
| b1-news-05 | 25 | message "Hiểu con số AQI mỗi sáng là bước đầu để bảo vệ phổi của cả nhà." → "Mùa đông, xem chỉ số AQI trước khi cho cả nhà ra đường."; explainer số theo chuẩn VN (270, 6 triệu, 50/100/150/200), tách câu dài |
| b1-news-07 | 23 | title "Cà phê đã chinh phục Việt Nam như thế nào" → "Cà phê phủ khắp Việt Nam thế nào"; message liệt kê ba ý → "Quán cà phê giờ vừa là chỗ gặp bạn, vừa là văn phòng thứ hai." |
| b1-rhythm-01 | 28 | message "Có những khoảng cách chỉ vượt qua được khi cả hai cùng chèo." → "Muốn qua được sông, phải cả hai cùng chèo."; phrases sink or swim "được ăn cả ngã về không" (sai nghĩa) → "chìm hay nổi, tự bơi" |
| b1-talk-02 | 26 | "kỹ năng cứng như dùng phần mềm" → "Kỹ năng chuyên môn như dùng phần mềm"; "Đó không chỉ là một khoảng trống trong CV, mà là…" → "Đó đâu chỉ là một khoảng trống trong CV, đó là…" |
| b1-work-01 | 27 | "Chào buổi sáng cả nhà" → "Chào cả nhà"; "vì đây là chỗ các dự án hay đi chệch hướng nhất" → "vì dự án hay hỏng nhất ở chỗ này"; explain_vi chép câu Anh → "Lan nói mục tiêu là…, tức là…" |
| b1-work-03 | 24 | message "Giới thiệu sản phẩm hay nhất khi bắt đầu từ nỗi khổ của người dùng." → "Giới thiệu tính năng thì kể cái khổ của người dùng trước."; "quản lý của bạn được thông báo ngay lập tức" → "quản lý nhận được thông báo ngay" |
| b1-work-05 | 26 | title "Hãy giới thiệu về bản thân" → "Giới thiệu đôi chút về bản thân"; pronunciation note sửa câu mẫu cho khớp audio: "I am really PROUD…, but I want to GROW FURther" → "I'm really PROUD of that, but I want to keep GROWing" |
| b1-work-07 | 26 | "Hãy hỏi, ghi chép và tận hưởng việc làm quen với đồng nghiệp mới." → "Cứ hỏi, ghi chép và vui vẻ làm quen với đồng nghiệp mới nhé."; "Tôi là Tuấn, tôi làm ở nhóm Nhân sự của công ty." → "Tôi là Tuấn, làm ở nhóm Nhân sự." |
| b1-work-09 | 25 | message dài 26 chữ → "Phản biện mà không mất lòng: ghi nhận trước, nêu lo ngại sau, rồi đề xuất thử nhỏ."; "…có thể ảnh hưởng đến hàng nghìn bảng lương" → "…ảnh hưởng đến lương của hàng nghìn người" |
| pron.json | 14 | "chuyển liền mạch", "để câu chạy liền mạch", "khi đếm liền mạch" → bỏ từ "liền mạch"; passage "uống ba cốc cà phê và một chiếc bánh kẹp" → "uống ba cốc cà phê, ăn một chiếc bánh kẹp"; "Mục tiêu chính của unit này" → "của bài này"; "Chào buổi sáng mọi người." → "Chào mọi người." |

Tổng: 615 chỗ sửa (601 trong 28 bài, 14 trong pron.json).
