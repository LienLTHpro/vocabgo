# Rà soát batch2, danh sách rev-2

Áp dụng REVIEW_BRIEF.md (tiếng Anh) và VI_STYLE.md (tiếng Việt). Độ dài: L1 đến L3 theo SCHEMA.md, L4 đến L6 theo EXTEND_BRIEF.md. Kiểm thêm: chính tả và gạch nối kiểu Mỹ, tựa không có ngoặc, vị trí đáp án cân đối, mọi cụm "w" có nguyên văn trong bài.

Tổng: 50 bài · Duyệt: 18 · Duyệt sau sửa: 32 · Điểm nói được và dùng được trung bình: 4.68/5

Kiểm bằng Python sau khi sửa (/tmp/rv2-2/validate.py): JSON hợp lệ, đủ trường, cụm từ nguyên văn, số chữ từng phần và cả bài trong khung, không có chữ số (trừ năm), không có % $ & ngoặc gạch ngang dài, tựa không ngoặc, đáp án không dồn một vị trí, explainer_vi 80 đến 200 chữ. Kết quả: 50/50 đạt.

| id | verdict | thay đổi | nói được và dùng được |
|---|---|---|---|
| a1-life-04 | Duyệt | Không sửa nội dung; câu ngắn, tự nhiên, dùng lại được ngay. | 5 |
| a1-life-07 | Duyệt sau sửa | flat → apartment (tựa, câu mở, cụm từ, ghi chú phát âm) cho thống nhất tiếng Anh Mỹ. | 4 |
| a1-life-10 | Duyệt sau sửa | "Tall trees stand along the path" (văn viết) → "There are tall trees along the path." | 4 |
| a1-news-05 | Duyệt | Không sửa nội dung; câu ngắn, tự nhiên, dùng lại được ngay. | 4 |
| a1-talk-02 | Duyệt | Không sửa nội dung; câu ngắn, tự nhiên, dùng lại được ngay. | 4 |
| a1-work-03 | Duyệt | Không sửa nội dung; câu ngắn, tự nhiên, dùng lại được ngay. | 5 |
| a2-drama-03 | Duyệt sau sửa | Thêm dấu phẩy gọi tên "Hi, Nam."; thoại tự nhiên, cài cắm vui. | 5 |
| a2-life-07 | Duyệt sau sửa | Ghi chú vé khứ hồi đổi sang cách nói Mỹ "round-trip"; "chạy ở sân ga" → "xuất phát ở sân ga". | 5 |
| a2-life-10 | Duyệt | Không cần sửa; hội thoại tiệm tóc sát thực tế, nhiều câu dùng lại ngay. | 5 |
| a2-life-13 | Duyệt | Không cần sửa; câu hỏi dịch vụ dùng lại được ở mọi quầy đăng ký. | 5 |
| a2-news-07 | Duyệt | Không cần sửa; tin dễ hiểu, có hai quan điểm, số liệu đã nói chung chung. | 5 |
| a2-news-10 | Duyệt sau sửa | explainer_vi: "hàng chục triệu" → "hơn 16 triệu, ước tính từ khảo sát khoảng 1.000 người" cho khớp nguồn; café → cafe. | 5 |
| a2-rhythm-03 | Duyệt sau sửa | Bỏ ngoặc trong tựa: "Rain on the Train: A Chant" / "Mưa trên chuyến tàu: bài chant". Nhịp và vần /eɪ/, /oʊ/ tốt. | 4 |
| a2-talk-05 | Duyệt | Không cần sửa; câu kể thói quen dễ lấy ra dùng. | 5 |
| a2-work-07 | Duyệt | Không cần sửa; kịch bản hỗ trợ khách hàng chuẩn, câu dùng lại ngay khi làm việc với khách. | 5 |
| a2-work-10 | Duyệt | Không cần sửa; khung giới thiệu sản phẩm một phút rất sát công việc PM. | 5 |
| b1-drama-03 | Duyệt | Không cần sửa; thoại tự nhiên, cảm xúc rõ, nhiều câu dùng lại (won't be back, it's a start). | 5 |
| b1-drama-06 | Duyệt sau sửa | Tựa "In-Laws" (chưa cưới) → "Dinner With His Parents"; tách câu lỡ lời dài 17 chữ thành hai câu; cân lại vị trí đáp án (0,1,1,2). | 5 |
| b1-life-08 | Duyệt | Không cần sửa; bộ câu hỏi khi thuê nhà rất thực tế. | 5 |
| b1-life-11 | Duyệt sau sửa | Tách hai câu nối gượng bằng "because/and" thành câu hỏi ngắn tự nhiên; cập nhật ví dụ ngữ pháp. | 4 |
| b1-news-11 | Duyệt sau sửa | Tách câu hỏi cuối thành hai câu nói; bỏ cấu trúc "không chỉ" trong bản dịch; cân lại đáp án (0,1,1,2); cancelled → canceled ở đáp án. | 4 |
| b1-news-14 | Duyệt sau sửa | "grew more than three times" (không tự nhiên) → "more than tripled"; sửa đáp án tương ứng; explainer bỏ lặp "thế hệ Gen Z". | 4 |
| b1-news-17 | Duyệt sau sửa | Sửa câu dịch gượng "lúc nào đó cũng là ý hay" → "ăn chay lúc nào cũng tốt"; café → cafe. | 4 |
| b1-talk-04 | Duyệt sau sửa | Dùng dấu hai chấm cho câu "a simple rule: just show up…"; câu chốt về kiên nhẫn chuyển sang dạng nói "isn't about… it's about…". | 5 |
| b1-talk-07 | Duyệt | Không cần sửa; giọng kể ấm, nhiều câu small talk về sở thích dùng lại được. | 5 |
| b1-work-12 | Duyệt sau sửa | Tách câu xin lỗi thành hai câu ngắn để nói một hơi; trải đều vị trí đáp án (0,1,2,3). | 5 |
| b1-work-15 | Duyệt sau sửa | Chỉ sửa chính tả Mỹ ở đáp án (cancelled → canceled); bộ câu chủ trì họp rất dùng được (I'm conscious of time, What's your view?). | 5 |
| b1-work-18 | Duyệt sau sửa | Ngắt hai câu nối dấu phẩy (comma splice) thành câu ngắn, dễ shadow. | 5 |
| b2-drama-04 | Duyệt sau sửa | car park → parking lot, flat → apartment (tiếng Anh Mỹ). Kịch chặt, cảm xúc thật, nhiều câu dùng được khi bàn chuyện khó (hear me out, to be fair, on one condition). | 5 |
| b2-life-03 | Duyệt sau sửa | Ngắt 9 câu nối chuỗi bằng dấu phẩy/and (kiểu văn viết) thành câu ngắn, nói một hơi; bản dịch bỏ chữ "nội soi" tự thêm. Nội dung cấp cứu, bảo hiểm rất thực dụng. | 4 |
| b2-news-09 | Duyệt sau sửa | kilowatt hour → kilowatt-hour (gạch nối kiểu Mỹ); "since" → "because" cho tự nhiên khi nói; explainer bỏ ngoặc (LFP). | 4 |
| b2-news-12 | Duyệt sau sửa | Tách câu "this isn't just a bad year, it's…" thành hai câu, bỏ "không chỉ… mà" trong bản dịch; "villain" (lạ ở B2) → "thing to blame"; café → cafe. | 5 |
| b2-news-15 | Duyệt sau sửa | Câu định nghĩa và câu "not only… but also" chuyển sang dạng nói ngắn; bản dịch bỏ "không chỉ… mà còn"; explainer rút về dưới 200 chữ. | 4 |
| b2-talk-03 | Duyệt sau sửa | queues → lines, "out of the window" → "out the window" (Mỹ); chuyển did not/had not/could not sang dạng rút gọn cho giống văn nói. | 5 |
| b2-talk-06 | Duyệt sau sửa | "at university" → "in college" (Mỹ); câu dịch "không chỉ nhìn nó" → "không nhìn qua rồi thôi". Nội dung khoa học rõ, gắn thẳng với việc học nói. | 5 |
| b2-work-10 | Duyệt sau sửa | Chỉ sửa chính tả Mỹ ở đáp án (cancelled → canceled). Khung báo cáo quý thẳng thắn, rất hợp công việc PM. | 5 |
| b2-work-13 | Duyệt sau sửa | Sửa lỗi logic: đầu bài nói Tuấn có mặt nhưng sau đó Tuấn vắng; "You're both right, Hung" (nói với hai người mà gọi một tên) → bỏ tên; tách câu cảm ơn cuối. | 5 |
| b2-work-16 | Duyệt | Không cần sửa; cuộc họp đưa AI vào nhóm rất thật, xử lý nỗi lo mất việc và chất lượng khéo, nhiều câu dùng ngay. | 5 |
| c1-drama-03 | Duyệt sau sửa | Ngắt 13 câu nối dấu phẩy (comma splice) thành câu ngắn để thoại có nhịp, dễ shadow; đổi vị trí đáp án câu 4 cho đều hơn. Kịch cảm xúc tốt. | 4 |
| c1-news-04 | Duyệt | Không cần sửa; tin khoa học rõ ràng, số liệu đã rào đón, có hai quan điểm, tiếng Việt mạch lạc. | 4 |
| c1-news-07 | Duyệt sau sửa | Câu "not only philosophical but also…" (văn viết) → "a practical, personal problem, not just a philosophical one"; bản dịch bỏ cấu trúc "không chỉ… mà còn". | 4 |
| c1-talk-03 | Duyệt sau sửa | Chỉ đổi café → cafe trong ví dụ. Bài nói mạch lạc, giọng PM rất gần với người học, nhiều câu dùng được khi bàn về sản phẩm. | 5 |
| c1-talk-06 | Duyệt | Không cần sửa; bài nói chân thật về đổi nghề tuổi trung niên, câu ngắn dài xen kẽ rất hợp để shadow, tiếng Việt tự nhiên. | 5 |
| c1-work-04 | Duyệt sau sửa | Sửa 4 câu: tách "Because… , she was…" thành hai câu; hai câu nối dấu phẩy đổi sang dấu hai chấm; "so if you could all look at…" (câu cụt) → "so please take a look at…". Bài ra mắt sản phẩm rất sát công việc PM nhân sự. | 5 |
| c1-work-07 | Duyệt | Không cần sửa; phỏng vấn cấp cao có cấu trúc rõ (thất bại, chiến lược, khủng hoảng, hỏi ngược), câu trả lời mẫu dùng thẳng được. | 5 |
| c2-drama-04 | Duyệt | Chỉ đổi café → cafe trong ví dụ. Kịch gia đình mạnh, thoại ngắn tự nhiên, cảm xúc tăng dần; "mạnh mẽ" trong Ý nghĩa dùng đúng nghĩa, giữ nguyên. | 5 |
| c2-news-04 | Duyệt sau sửa | "not only… but also" → "a climate problem, and also a question of fairness" cho tự nhiên; viết lại hai câu dịch đầu phần 2 để bỏ khuôn "không chỉ… mà còn". Bản tin dài nhưng mạch lạc, có cảnh mở đầu sống động. | 4 |
| c2-talk-03 | Duyệt sau sửa | Ngắt hai câu nối dấu phẩy ở phần 1 và 2; viết lại ba chỗ tiếng Việt dùng khuôn "không chỉ… mà còn". Bài nói sâu, giọng tự nhiên, rất đáng shadow. | 5 |
| c2-work-02 | Duyệt sau sửa | Đổi tên tờ báo hư cấu "Asia Business Report" (trùng tên chương trình có thật) → "Asia Markets Weekly"; chỉnh câu chào mở đầu tiếng Việt. Họp báo khủng hoảng rất chuẩn, câu nhận trách nhiệm dùng được ngay. | 5 |
| c2-work-05 | Duyệt sau sửa | Ngắt 11 câu nối dấu phẩy (comma splice) thành câu ngắn cho thoại có nhịp, dễ shadow. Câu chuyện phỏng vấn thôi việc rất sát nghề nhân sự, nhiều câu đưa thẳng vào họp được (push back on, warning signs, you have my word). | 5 |
