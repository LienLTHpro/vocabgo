# VocabGo: bản gốc và cách làm tiếp
Nhánh `main` là app đang chạy (GitHub Pages tự đăng sau mỗi lần đẩy). Nhánh `source` là bản gốc để sửa.

## Dựng máy làm việc
1. `git clone https://github.com/LienLTHpro/vocabgo /home/claude/vocabgo` (nhánh main).
2. Lấy nhánh `source`, chép `v2/` vào `/home/claude/shadow/v2`, `plan/` vào `/home/claude/shadow/plan` (các script dùng đường dẫn này).
3. Chép từ main sang `v2/site`: mọi tệp trừ `.git`, `.github`, `tools`. Bài học, tiếng, tranh, bộ nghe giọng nằm sẵn ở đó.

## Sửa và đưa lên
1. Giao diện: sửa `v2/fixtures/src/*.js`, `v2/site/*.css` → `python3 fixtures/src/build.py` → `node --check site/app.js`.
2. Bài tiếng Trung: `v2/lang/zh/` → `python3 lang/validate_lang.py zh` → `python3 build_lang.py zh`.
3. Tăng số phiên bản `V` trong `site/sw.js`.
4. LUÔN `git pull` ở vocabgo rồi chép `data/timing.json`, `lang/zh/data/timing.json` và `audio/` mới về `site/` trước khi chạy `python3 deploy_pages.py`, nếu không sẽ mất giọng mới.
5. Thử bằng `thu/*.py` (Chrome giả lập), rồi commit và đẩy main; đẩy lại nhánh `source`.

## Giọng đọc
Sửa `tools/voice/request2.txt` (tiếng Anh: `lesson`, `film`, `news`, `alt:L1,L2` là giọng thứ hai) hoặc `request3.txt` (tiếng Trung) rồi đẩy main; máy của GitHub tự thu.

## Quy tắc
- Từ ngữ: `v2/TU_DIEN.md`, `v2/VI_STYLE.md`. Thiết kế: `v2/brief/`. Thêm tiếng: `v2/QUY_TRINH_THEM_NGON_NGU.md`.
- Không chép bài báo, lời thoại, lời bài hát. Bài hát chỉ dùng bài hết bản quyền hoặc được phép.
- Không đưa dữ liệu cá nhân lên đây. Trang không được quá 1 GB.
