# Đưa VocabGo lên GitHub Pages

App chạy tĩnh hoàn toàn, mọi đường dẫn là tương đối, nên chạy được ở `https://<user>.github.io/<repo>/`.

## 1. Chuẩn bị
```
python3 build_site.py        # tạo site/data (bài học, phim, timing, ảnh)
```
Đẩy **nội dung thư mục `site/`** (bản không gộp file) lên gốc repo, gồm:
`index.html, app.js, app.css, sw.js, manifest.webmanifest, icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, design-system.html, data/, img/, audio/`.
Không cần `site_bundled/` (bản đó chỉ dùng cho artifact trên claude.ai). Không đẩy `data/legacy-*.json` cũng được.

Lưu ý: GitHub giới hạn file 100 MB và repo nên dưới 1 GB. Audio hiện khoảng 200 MB; nếu thấy repo nặng, chỉ đẩy các file mp3 có tên trong `data/timing.json`, `pron.json`, `placement.json` và `audio/words-*.mp3` (đúng danh sách mà `bundle_site.py` giữ lại).

## 2. Bật Pages
Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, thư mục `/ (root)` → Save. Vài phút sau mở `https://<user>.github.io/<repo>/`.

## 3. Cài lên điện thoại
Mở link bằng Chrome (Android) → *Cài đặt ứng dụng*; Safari (iPhone) → Chia sẻ → *Thêm vào MH chính*. App mở được khi không có mạng (giao diện, dữ liệu đã xem, audio vừa nghe).

## 4. Bản tin hằng ngày
Job hằng ngày chỉ cần commit vào `data/news/`:
- `data/news/index.json`: mảng `[{ "id": "...", "date": "YYYY-MM-DD", ... }]`
- `data/news/<id>.json`: bài đầy đủ (cùng khuôn với bài học).

App luôn tải lại `data/news/*` khi mở (không dùng cache cũ), không cần `window.claude`.

## 5. Cập nhật app
Sau khi sửa code: `python3 fixtures/src/build.py` → đẩy `app.js`. Khi đổi danh sách file vỏ app, tăng `V` trong `sw.js` để máy người dùng lấy bản mới.
