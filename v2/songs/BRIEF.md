# Bài hát và thơ: đề bài nội dung
App VocabGo thêm nhóm "Hát theo" (strand "song"). Nhạc đệm đã có (songs/out/*.mp3), lời theo dòng trong songs/out/songs.json. Mọi bài đều đã hết hạn bản quyền (sáng tác trước 1929 hoặc dân gian). TUYỆT ĐỐI không thêm bài khác, không thêm lời của các bản viết lại sau này.
Đọc: ../SCHEMA.md, ../lang/SCHEMA_LANG.md, ../TU_DIEN.md, ../VI_STYLE.md, ../review2/TR_BRIEF.md (chuẩn dịch), ../lang/IMAGES.tsv.
Viết mỗi bài một JSON vào songs/content/<id>.json (id = khóa trong songs.json), đúng khuôn bài học:
- strand "song", kind "lesson", topic "music", level: song-twinkle, song-row → L1; song-jingle, song-saints → L2; song-silent, song-auld, song-grace → L3; zh-song-molihua → L2; zh-song-songbie → L3. cefr theo cấp (en: A1/A2/B1; zh: HSK 2/HSK 3).
- title gốc, title_vi (nếu Việt Nam có tên quen thì dùng: "Đêm thánh vô cùng" không dùng làm bản dịch lời, chỉ ghi ở giải thích nếu cần), summary_vi 1 câu, message_vi.
- speakers [{"id":"N","name":"Lời","gender":"f"}], parts: đúng số lượt `rep`, mỗi lượt một part (p1, p2…; title "Verse 1"/"Lần 1"…) và sentences = đúng các dòng lời trong songs.json, đúng thứ tự, KHÔNG sửa lời. Tiếng Trung có py từng chữ.
- vi: dịch nghĩa từng dòng của riêng mình, đẹp mà dễ hiểu; không chép lời Việt có sẵn của ai.
- phrases 4–7, grammar_points 1, explainer_vi (80–160 chữ: bài hát ra đời khi nào, ai viết, người ta hát lúc nào; chỉ ghi điều chắc chắn, có thể tra web), comprehension 2, pronunciation_focus 1 (en: P..; zh: Z..; tả bằng lời thường: nối từ, nhấn, lên xuống giọng), originality "public_domain:<tên>, <năm>", source_notes (nguồn về năm và tác giả).
- img: chọn trong IMAGES.tsv tranh hợp cảnh.
Thêm 6 bài thơ Đường (strand "song", topic "poetry", id zh-poem-1…6, đọc trên nền nhạc): 静夜思 (李白), 春晓 (孟浩然), 登鹳雀楼 (王之涣), 相思 (王维), 江雪 (柳宗元), 悯农 (李绅, bài "锄禾日当午"). Mỗi câu thơ một sentence; parts: p1 nguyên bài, p2 đọc lại lần hai. title là tên bài, có tác giả trong explainer. L2 hoặc L3. py chính xác. Thêm "hv_line" cho mỗi sentence: âm Hán Việt cả câu (người Việt rất thích), ví dụ "Sàng tiền minh nguyệt quang".
Kiểm JSON, kiểm phrases có trong bài. Không tạo agent khác, chỉ ghi trong songs/content/. Báo cáo ngắn.
