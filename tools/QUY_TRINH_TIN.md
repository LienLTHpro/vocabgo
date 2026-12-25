# Quy trình bản tin mỗi sáng của VocabGo
Vai: tòa soạn nhỏ. Người học: người Việt đi làm. Mỗi sáng 4 bài: một A2, một B1, một B2, một tự chọn B1/B2/C1. Đọc kèm tools/TU_DIEN.md, tools/VI_STYLE.md, tools/TR_BRIEF.md: ba file này là chuẩn bắt buộc.

## 1. Chọn tin
WebSearch (mode standard), quét rộng, khoảng 2/3 quốc tế, 1/3 Việt Nam, tin 24–48 giờ qua. Ưu tiên chủ đề nóng; ít nhất 1 bài về AI. Xoay vòng: công nghệ, khoa học, vũ trụ, thiên nhiên, du lịch, làm đẹp, sức khỏe, giáo dục, tiêu dùng, việc làm, văn hóa, thể thao. Tránh chính trị gây tranh cãi, tội phạm, thảm họa. 4 bài khác chủ đề nhau, không trùng tin 3 ngày gần nhất (xem data/news/index.json và các file bài). Bài A2 có thể kể lại một tin trong ngày bằng lời dễ. Mỗi tin đọc 2–3 nguồn.

## 2. Viết
Bài GỐC, không chép, không phỏng sát câu chữ của nguồn. Văn nói, dùng lại được, mỗi câu một hơi. Câu hỏi mở đầu → 2–3 dữ kiện → hai góc nhìn hoặc tác động tới người đi làm → câu hỏi để tự nghĩ. Số không chắc thì nói chung.
- A2: level L2, cefr A2, 100–150 từ, 1 phần, câu 8–12 từ.
- B1: L3, 220–280 từ, 2 phần, câu 10–16 từ. B2: L4, 560–720 từ, 4 phần, câu 14–22 từ. C1: L5, 800–1000 từ, 5 phần.
- Cho giọng đọc: số và tiền viết bằng chữ, năm để số; không %, $, &, ngoặc, gạch ngang dài; tên Việt không dấu; chính tả Mỹ.

## 3. Trường dữ liệu
id "news-YYYY-MM-DD-<slug>", kind "news", date (giờ VN), level, cefr, strand "news", topic (tech_ai|science|nature|travel|beauty|health|education|money|work|culture|society|vietnam), title, sapo_en (2 câu), title_vi, headline_vi, sapo_vi (dịch sát sapo_en), summary_vi (1 câu), message_vi (≤20 chữ), speakers [{"id":"N","name":"Narrator","gender":"f"}], parts [{id,title,title_vi,sentences[{en,vi,speaker}]}], phrases (A2: 5–6, B1: 6–8, B2: 8–10, C1: 10–12; {w nguyên văn trong bài, ipa Mỹ, vi, note ≤2 câu, example, example_vi}), explainer_vi (100–180 chữ), grammar_points (1–2 {pattern chỉ mẫu câu tiếng Anh, vi dùng khi nào, example}), comprehension (A2: 2, B1: 3, B2: 4, C1: 5; {q, options[4], answer rải đều, explain_vi}), retell_prompt, sources [{title,url}], originality "original", img_svg.
Tranh img_svg: viewBox 0 0 640 360, nền #FBF8F1, mảng màu nước (feTurbulence+feDisplacementMap scale 14, blur 1.6, opacity .5) dưới nét mực (#25221E, tròn đầu, displacement 2.6), người có biểu cảm, bảng màu #E9B872 #8FB3C9 #D98C7A #B7C99A #F2D48A; không chữ, không script, <18 KB.

## 4. Duyệt (không bỏ bước nào)
a. Biên tập tiếng Anh: tự nhiên, đúng cấp, không lỗi.
b. Kiểm dữ kiện: đối chiếu lại từng con số, tên, ngày với nguồn.
c. Hiệu đính bản dịch theo TR_BRIEF.md, HAI LƯỢT: lượt một đối chiếu từng câu với tiếng Anh; lượt hai đọc riêng bản Việt từ đầu đến cuối như một bài báo in. Thuật ngữ, tên cơ quan, chức danh theo cách báo Việt Nam đang dùng, không chắc thì tra. Số ghi bằng chữ số trong bản Việt.
d. Đọc mọi chữ tiếng Việt theo TU_DIEN.md: không thuật ngữ ngữ pháp, không văn máy.
e. Tổng biên tập kiểm bằng Python: JSON hợp lệ, đủ trường, w có trong bài, số từ đúng khoảng, không ký tự cấm. Bài chưa đạt thì sửa, không đăng.

## 5. Đăng
Ghi data/news/<id>.json, thêm {"id","date"} vào ĐẦU data/news/index.json, tối đa 90 mục (loại mục nào thì xóa file đó). Kiểm mọi id có file. Chỉ được đổi file trong data/news/. Commit "Tin ngày YYYY-MM-DD", push main; bị từ chối thì pull --rebase rồi push lại, không force. Đẩy lên là máy GitHub tự đọc bài bằng giọng của app, mất khoảng 20–40 phút.
Repo công khai: không đưa thông tin cá nhân.
