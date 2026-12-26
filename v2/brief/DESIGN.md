# Đề bài thiết kế: màn mở đầu và làm quen
App VocabGo (điện thoại trước, 320–430px; vẫn chạy trên laptop). Chủ app nói: câu giới thiệu "Nghe người đọc chuẩn, nói theo từng câu. App chấm điểm…" là văn quảng cáo, bỏ; thay bằng icon, thêm 1–2 icon; hình hóa thay cho chữ; tập trung tính năng chính; màn ngoài cho chọn tiếng mẹ đẻ và ngôn ngữ muốn học; đẹp, hiện đại, thân thiện.
Nguồn: fixtures/src/*.js ghép bằng `python3 fixtures/src/build.py` ra site/app.js; style ở site/app.css (biến màu, font sẵn có); icon ở ICONS trong a-core.js, e-round2.js (nét tròn, chấm màu nhấn). Tranh welcome: fixtures/src/art/welcome.svg.
KHÔNG sửa file có sẵn. Viết: fixtures/src/h-onboard.js (định nghĩa lại viewWelcome, bindOb, finishOnboarding cùng tên; hàm sau đè hàm trước), site/onboard.css (nạp sau app.css), tranh mới nếu cần ở fixtures/src/art/. Tự làm bản build thử ra thư mục riêng /tmp/ob/ (copy build.py đổi đường dẫn, symlink data/img/audio), đừng ghi site/app.js.
Có sẵn (Cá sẽ đưa vào, bản thử thì tự khai tạm): 
- PACKS = {en:{code:'en',name:'English',name_vi:'Tiếng Anh',ready:true,levels:[...]}, zh:{…'中文','Tiếng Trung',ready:true}, ko/th/it/fr/de/es ready:false}
- TARGET = mã ngôn ngữ đang học; switchTarget(code) lưu lựa chọn và nạp lại app ở '#/welcome/2'.
- Ngôn ngữ giao diện/tiếng mẹ đẻ: LANG 'vi'|'en', setLang(l).
Luồng mới (ít chữ nhất có thể):
0. Chào: tranh ký họa + tên app + một dòng tối đa 6 từ + hàng 4–5 icon có nhãn 1–2 từ (Nghe, Nói theo, Chấm điểm, Ôn lại, Đọc tin) + nút Bắt đầu. 
1. Ngôn ngữ: "Bạn nói" (Tiếng Việt, English) và "Bạn học" (thẻ lớn cho English, 中文; các tiếng sắp có hiện nhỏ, mờ, nhãn "Sắp có"). Không dùng cờ quốc gia làm nút chính (tiếng không trùng nước); dùng chữ mẫu lớn Aa / 你 / 한 / ก… trong ô màu. Không dùng emoji.
2. Tên (bỏ qua được). 3. Trình độ (từ PACKS[TARGET].levels, gồm mục "Chưa biết gì" cho tiếng mới; nút bài kiểm tra ngắn chỉ hiện khi D.placement có dữ liệu). 4. Mục tiêu + số phút/ngày gọn trong một màn. Giờ học và nhắc: bỏ khỏi luồng (đã có trong Cài đặt). Rồi màn sẵn sàng (giữ ý bản đồ lộ trình hiện có, làm gọn).
Giữ các hành vi: nút quay lại, Bỏ qua, ST.onboarded, ensureRoadmap, sửa trình độ từ Cài đặt, hash #/welcome/N.
Màu: tiếng Anh nền sáng xanh dương như hiện tại; tiếng Trung thiên đỏ (biến màu: đề xuất bộ [data-target="zh"] cho light và dark, tương phản chữ đạt 4.5:1).
Font: một bộ font chung như bản tiếng Anh; chữ Hán rơi về "Noto Sans SC","PingFang SC".
Chữ: theo TU_DIEN.md, VI_STYLE.md; mọi chuỗi tiếng Việt mới phải có bản tiếng Anh qua i18nAdd({...}) ở cuối h-onboard.js.
Kiểm: Playwright (/usr/bin/google-chrome, --no-sandbox) khổ 320, 390, 430 và 1280; không tràn ngang; nút ≥44px; chụp mọi màn, tự nhìn ảnh và sửa đến khi thật ổn (khoảng cách, thẳng hàng, không trống quãng lớn, nút chính luôn thấy). Tự đóng vai hội đồng giao diện: chấm từng màn về rõ ràng, thân thiện, hiện đại, ít chữ; màn nào dưới 4/5 thì làm lại.
Ngoài ra xem màn Hôm nay (#/today) và đưa danh sách đề xuất ngắn (không sửa).
