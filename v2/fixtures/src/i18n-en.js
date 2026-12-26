
/* ---------- English UI dictionary (keys = Vietnamese source strings) ---------- */
(() => {
const WDX = { 'Chủ Nhật': 'Sunday', 'Thứ Hai': 'Monday', 'Thứ Ba': 'Tuesday', 'Thứ Tư': 'Wednesday', 'Thứ Năm': 'Thursday', 'Thứ Sáu': 'Friday', 'Thứ Bảy': 'Saturday' };
const DAYS = { T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat', CN: 'Sun' };
i18nAdd({
  'Hát theo': 'Sing along', 'Có nhạc': 'With music', 'Nhạc đệm, lời chạy theo': 'Backing music with moving lyrics',
  'Đang học': 'Learning', 'Bạn học tiếng gì?': 'What do you want to learn?', 'Sắp có': 'Soon', 'Hiện pinyin': 'Show pinyin', 'Đổi tiếng đang học': 'Change language', 'Tiếng Anh': 'English', 'Tiếng Trung': 'Chinese', 'Tiếng Hàn': 'Korean', 'Tiếng Thái': 'Thai', 'Tiếng Pháp': 'French', 'Tiếng Đức': 'German', 'Tiếng Ý': 'Italian', 'Tiếng Tây Ban Nha': 'Spanish', 'Nhập môn': 'Starter', 'Kể chuyện': 'Stories', 'Thanh điệu': 'Tones', 'Âm': 'Sounds', 'Nói cả câu': 'Whole sentences',
  'Hôm nay': 'Today', 'Tin mới': 'News', 'Thư viện': 'Library', 'Phát âm': 'Sounds', 'Từ vựng': 'Notebook', 'Cá nhân': 'Profile',
  'Đang học': 'Learning language', 'Đang học: English': 'Learning language: English', 'sắp có': 'soon', 'Chuỗi ngày học': 'Day streak',
  'Điều hướng chính': 'Main navigation', 'Quay lại': 'Back', 'Đóng': 'Close', 'Hủy': 'Cancel', 'Bỏ qua': 'Skip', 'Tiếp tục': 'Continue', 'Xong': 'Done',
  'Không mở được trang này': 'This page could not be opened', 'Thử tải lại trang.': 'Try reloading the page.',
  'Nói tiếng Anh tự tin hơn, mỗi ngày 15 phút.': 'Speak English with more confidence, 15 minutes a day.',
  'Nghe người đọc chuẩn, nói theo từng câu. App chấm điểm và nhắc bạn ôn đúng lúc.': 'Listen to clear native reading, speak along sentence by sentence. The app scores you and reminds you to review at the right time.',
  'Nghe': 'Listen', 'Nói theo': 'Speak along', 'Nhớ lâu': 'Remember', 'Bắt đầu': 'Get started', 'Tôi muốn vào thẳng app': 'Take me straight to the app',
  'Chúng mình gọi bạn là gì?': 'What should we call you?', 'Tên chỉ dùng để chào bạn mỗi ngày.': 'We only use it to greet you each day.', 'Tên của bạn': 'Your name', 'Tên bạn': 'Your name',
  'Chọn một hoặc nhiều. Gợi ý bài sẽ ưu tiên theo mục tiêu này.': 'Pick one or more. Suggestions will follow these goals.',
  'Công việc': 'Work', 'Họp, thuyết trình, email': 'Meetings, presenting, email', 'Du lịch & đời sống': 'Travel & daily life', 'Khách sạn, nhà hàng, bắt chuyện': 'Hotels, restaurants, small talk',
  'Tin tức & bài nói': 'News & talks', 'Nghe báo, nghe ý tưởng hay': 'News and good ideas', 'Phát âm chuẩn hơn': 'Clearer pronunciation', 'Âm cuối, nối âm, trọng âm': 'Final sounds, linking, stress',
  'Tiếng Anh của bạn đang ở đâu?': 'Where is your English now?', 'Chọn mức gần nhất, sau này đổi được.': 'Pick the closest level. You can change it later.',
  'Mới bắt đầu': 'Beginner', 'Hiểu câu ngắn, nói chậm': 'Short sentences, slow speech', 'Giao tiếp cơ bản': 'Everyday conversation', 'Nói được việc hằng ngày': 'Can talk about daily things',
  'Khá': 'Upper-intermediate', 'Theo được họp và bài nói': 'Can follow meetings and talks', 'Tốt': 'Advanced', 'Nghe tốc độ tự nhiên': 'Understands natural speed',
  '3 phút': 'Try your voice · 3 minutes', 'Đọc theo 3 câu, app gợi ý mức phù hợp': 'Read 3 sentences aloud and get a level suggestion', 'Gợi ý từ giọng bạn:': 'Suggested from your voice:',
  'Mỗi ngày bạn dành bao nhiêu phút?': 'How many minutes a day?', 'Ít mà đều đặn hiệu quả hơn nhiều mà bỏ dở.': 'A little every day beats a lot now and then.',
  'phút': 'min', 'Nhẹ nhàng': 'Easy', 'Một bài ngắn': 'One short lesson', 'Vừa đủ': 'Steady', 'Một bài và ôn nhanh': 'A lesson and a quick review', 'Chăm chỉ': 'Committed', 'Thêm phát âm': 'Plus pronunciation', 'Tăng tốc': 'Fast track', 'Hai bài mỗi ngày': 'Two lessons a day',
  'Học vào lúc nào?': 'When will you study?', 'Một khung giờ quen thuộc giúp giữ chuỗi ngày học.': 'A regular time helps keep your streak.',
  'Sáng sớm': 'Early morning', 'Trưa': 'Lunchtime', 'Tối': 'Evening', 'Tùy hôm': 'Varies', 'Linh hoạt': 'Flexible', 'Giờ nhắc': 'Reminder time', 'Giờ cụ thể': 'Exact time', 'Ngày học': 'Study days', 'Nhắc tôi học': 'Remind me',
  'Tạo lộ trình': 'Build my plan', 'Đang chọn bài cho bạn…': 'Arranging lessons for your level and goals…',
  'Lộ trình của bạn đã sẵn sàng': 'Your learning path is ready', 'Học bài đầu tiên': 'Start the first lesson', 'Xem Hôm nay': 'Go to Today',
  'Câu ngắn đời sống': 'Short everyday sentences', 'Tình huống công việc': 'Work situations', 'Đoạn hội thoại dài': 'Longer conversations',
  'Câu ngắn, nhịp chậm': 'Short sentences, slow pace', 'Câu dài hơn, nối ý': 'Longer sentences', 'Đoạn dài, nhiều ý': 'Long passages', 'Tốc độ tự nhiên': 'Natural speed',
  'Kiểm tra trình độ': 'Try your voice', '3 phút': '3 minutes', 'Thoát': 'Exit', 'Máy sẽ nhận giọng nói của bạn để chấm.': 'The app will recognise your voice to score it.',
  'Trình duyệt này chưa nhận giọng nói. Bạn dùng micro trên bàn phím để đọc vào ô chữ.': 'This browser cannot recognise speech. Use your keyboard microphone to dictate into the box.',
  'Điểm dựa trên độ khớp từ, không đo được âm chuẩn tuyệt đối.': 'Scores measure word match, not perfect accent.',
  'Nghe câu mẫu': 'Hear the model', 'Nghe mẫu, rồi bấm micro và đọc theo.': 'Listen, then tap the red button and read along.', 'Bạn có thể thử lại 1 lần': 'You can try once more', 'Đã ghi điểm cao nhất': 'Best score saved',
  'Câu tiếp': 'Next', 'Sang phần nghe': 'Go to listening', 'Bỏ qua câu này': 'Skip this one', 'Nghe đoạn này': 'Play this clip', 'Nghe tối đa 2 lần rồi trả lời.': 'Listen up to twice, then answer.',
  'Máy không phát được âm thanh. Đọc đoạn sau rồi trả lời:': 'Audio is unavailable. Read the text and answer:', 'Đoạn tiếp': 'Next clip', 'Xem kết quả': 'See results', 'Kết quả': 'Results',
  'Câu đọc theo': 'Read-aloud sentences', 'Tự chọn lại': 'Choose myself', 'Dùng kết quả này': 'Use this result', 'bỏ qua': 'skipped', 'Bài kiểm tra chưa sẵn sàng': 'The test is not ready yet',
  'Phát âm /100': 'Pronunciation, word match /100', 'Đã cập nhật trình độ.': 'Level updated.',
  'Theo lộ trình': 'Following the path', 'Tự chọn': 'Free choice', 'Chưa học': 'Not started', 'Đang học': 'Learning', 'Học lại': 'Redo', 'Học tiếp': 'Continue', 'Đã hoàn thành bài hôm nay': "Today's plan is done.",
  'Lộ trình': 'Learning path', 'Xem lộ trình': 'View path', 'Gợi ý cho bạn': 'Suggested for you', 'Củng cố từ vựng': 'Quick review', 'Ôn ngay': 'Review now',
  'cụm từ cần ôn hôm nay': 'phrases due today', 'Gặp lại các cụm đã thuộc': 'Revisit mastered phrases', 'Ôn tổng hợp': 'Mixed review', 'Câu điểm thấp và cụm từ các bài trước': 'Low-score sentences and phrases from earlier lessons',
  'Bạn đã hoàn thành lộ trình. Mời chọn thêm bài trong Thư viện.': 'You have finished the path. Pick more lessons in the Library.',
  'Chưa tải được thư viện bài': 'Could not load the library', 'Kiểm tra mạng rồi mở lại app.': 'Check your connection and reload.',
  'Câu còn yếu và cụm từ của cấp trước.': 'Re-speak a few low-score sentences and phrases from the previous level.',
  'Tìm bài, cụm từ…': 'Search lessons, phrases…', 'Tìm bài, cụm từ': 'Search lessons, phrases', 'Tất cả': 'All', 'Đọc báo hộ': 'News explained', 'Đời sống': 'Daily life', 'Bài nói': 'Talks', 'Hội thoại': 'Drama', 'Đọc theo nhịp': 'Songs & chants',
  'Trình độ': 'Level', 'Độ dài': 'Length', 'Dưới 1 phút': 'Under 1 min', '1–3 phút': '1–3 min', 'Bài dài': 'Long', 'Bỏ lọc': 'Clear filters', 'Không có bài phù hợp': 'No matching lessons', 'Thử bỏ bớt bộ lọc.': 'Try removing a filter.',
  'Mảng': 'Strand', 'Bài học': 'Lesson',
  'Đang tải bài…': 'Loading lesson…', 'Không tìm thấy bài': 'Lesson not found', 'Bài này chưa có dữ liệu': 'This lesson has no data yet', 'Về Thư viện': 'Back to Library',
  'Điều đọng lại': 'Why it matters', 'Đã học': 'Done', 'Phát bài': 'Play lesson', 'Đổi ảnh': 'Change image', 'Chế độ học': 'Study mode',
  'Shadowing từng câu': 'Shadow by sentence', 'Từng câu': 'By sentence', 'Nói theo từng câu': 'Practice read, sentence by sentence', 'Từng câu': 'Practice read', 'Nghe bài': 'Listen', 'Tạm dừng': 'Pause', 'Bản dịch': 'Translation', 'Hiện bản dịch tiếng Việt': 'Show Vietnamese translation', 'Dịch câu này': 'Translate this sentence', 'Nói theo cả bài': 'Shadow the whole lesson', 'Cả bài': 'Whole', 'Tự động': 'Hands-free',
  'Bấm': 'Tap', 'để nghe trước, phụ đề sẽ hiện theo.': 'to listen first; subtitles will follow.', 'Xem chữ ngay': 'Read first',
  'Nghe trước, đọc sau': 'Blind first listen', 'Thử đoán xem bài nói về điều gì.': 'Listen and guess the main idea before reading.', 'Phụ đề đang tắt': 'Subtitles off', 'Bật lại bằng nút phụ đề bên dưới.': 'Turn them on with the subtitle button in the player.', 'Hiện phụ đề': 'Show subtitles',
  'Nghe lại, lần này có chữ?': 'Turn on subtitles and listen again?', 'Nghe lại một lần có chữ để xem chỗ nào chưa nghe ra.': 'You just listened without text. Listen again with subtitles to catch what you missed.',
  'Sang phần nói theo': 'Switch to shadowing', 'Nghe lại có phụ đề': 'Replay with subtitles',
  'Trình phát': 'Player', 'Câu trước': 'Previous sentence', 'Câu sau': 'Next sentence', 'Phát': 'Play', 'Tạm dừng': 'Pause', 'Vị trí trong bài': 'Position in lesson', 'Tốc độ': 'Speed', 'Giọng đọc': 'Voice', 'Phụ đề': 'Subtitles', 'Phím tắt': 'Shortcuts',
  'Hiện bản dịch': 'Show translation', 'Nghĩa tiếng Việt dưới mỗi câu': 'Vietnamese meaning under each sentence', 'Chưa có giọng đọc cho bài này.': 'No voice available for this lesson.',
  'Phát / dừng': 'Play / pause', 'Bắt đầu / dừng ghi âm': 'Start / stop recording', 'Câu trước / sau': 'Previous / next sentence', 'Câu tiếp, chấm điểm': 'Next sentence, confirm score', 'Bật/tắt phụ đề': 'Toggle subtitles', 'Bật/tắt bản dịch': 'Toggle translation', 'Tốc độ 0.5x đến 1.5x': 'Speed 0.5x to 1.5x', 'Đóng cửa sổ': 'Close dialog',
  'Giọng Mỹ · nữ': 'US · female', 'Giọng Mỹ · nam': 'US · male', 'Giọng Mỹ · nam trẻ': 'US · young male', 'Giọng Anh · nữ': 'UK · female', 'Nhiều vai': 'Cast', 'Mỗi người một giọng': 'One voice per character', 'Giọng máy': 'Device voice', 'Giọng có sẵn trên máy': 'Read live, no audio file needed', 'Giọng của Claude': 'Claude voice, read live',
  'Cụm từ trong bài': 'Phrases in this lesson', 'Lưu tất cả': 'Save all to notebook', 'Đã lưu tất cả': 'All saved', 'Lưu': 'Save to notebook', 'Bỏ lưu': 'Unsave', 'Đã lưu': 'Saved', 'Luyện nói cụm này': 'Practise saying it',
  'Nghĩa': 'Meaning', 'Ghi chú': 'Note', 'Ví dụ': 'Example', 'Nghe cụm từ': 'Hear phrase', 'Nghe ví dụ': 'Hear example', 'Đã lưu vào Từ vựng.': 'Saved to notebook.', 'Đã bỏ khỏi Từ vựng.': 'Removed from notebook.',
  'Giải thích bài này': 'Explain this lesson', 'Ngữ pháp trong bài': 'Grammar in this lesson', 'Phát âm trong bài': 'Related pronunciation', 'Câu hỏi hiểu bài': 'Comprehension check', 'Kể lại': 'Retell',
  'Kể lại bằng lời của bạn trong 30 đến 60 giây.': 'Speak for 30–60 seconds in your own words. Record to listen back.', 'Ghi âm kể lại': 'Record retelling', 'Dừng ghi': 'Stop', 'Đang ghi…': 'Recording…',
  'Đúng.': 'Correct.', 'Chưa đúng.': 'Not quite.', 'Nguồn:': 'Sources:',
  'Hỏi gì về bài cũng được.': 'Ask about the lesson: grammar, phrase usage, more examples.',
  'Mẹo: Space phát/dừng, ←/→ đổi câu, R ghi âm. Bấm biểu tượng bàn phím để xem đủ.': 'Tip: Space plays/pauses, ←/→ change sentence, R records. Tap the keyboard icon for all shortcuts.',
  'Chưa phát được câu này. Bạn thử lại nhé.': 'Could not play this sentence.', 'Chưa có âm thanh mẫu cho từ này.': 'No sample audio for this word.', 'Máy này chưa có giọng đọc.': 'This needs the browser or Claude voice.',
  'Đã bật phụ đề': 'Subtitles on', 'Đã tắt phụ đề': 'Subtitles off', 'Đã bật bản dịch': 'Translation on', 'Đã tắt bản dịch': 'Translation off',
  'Nghe mẫu': 'Model', 'Nghe chậm': 'Slow', 'Nghe chậm 0.75x': 'Slow 0.75x', 'Ghi âm': 'Record', 'Dừng và chấm': 'Stop and score', 'Chấm điểm': 'Score',
  'Đang nghe… Bấm lại để chấm.': 'Listening… read the sentence. Tap again to score.', 'Câu bạn vừa đọc': 'What you just said', 'Nói hoặc gõ câu bạn vừa đọc': 'Speak or type what you just said',
  'Bấm vào ô dưới, nói bằng micro bàn phím rồi bấm Chấm điểm.': 'This browser cannot recognise speech. Tap the box, use your keyboard microphone, then tap Score.',
  'Muốn chấm điểm, bấm vào ô dưới rồi nói bằng micro bàn phím.': 'This browser cannot recognise speech. The red button only records for playback; to score, dictate into the box with your keyboard microphone.',
  'Thử lại': 'Try again',
  'Máy chưa nghe thấy gì. Nói to và rõ hơn một chút.': "Didn't catch anything. Speak a little louder and clearer.", 'Chưa mở được micro.': 'Could not open the microphone.',
  'Bạn chưa nói hay gõ gì.': "You haven't said or typed anything.", 'Nói bằng micro bàn phím hoặc gõ lại': 'Dictate with your keyboard mic, or type', 'Câu bạn vừa nói': 'What you said',
  'Máy chưa nghe thấy gì. Bấm lại và nói to hơn.': "Didn't catch anything. Tap again and speak louder.",
  'Nói theo từng câu': 'Hands-free shadowing', 'Nói theo cả bài': 'Continuous shadowing', 'Câu dài được chia thành đoạn ngắn.': 'Sentences over 12 words are split into chunks.',
  'Điểm hiện khi hết bài.': 'No scores mid-way. Results appear at the end.', 'Bài phát liền một mạch, bạn nói theo ngay sau người đọc.': 'The audio plays continuously; you speak right behind the reader.',
  'Hết bài, máy chấm từng câu.': 'The whole run is recorded, then scored sentence by sentence.', 'Máy này chưa chấm được giọng nói. Bạn vẫn luyện được, chỉ không có điểm.': 'This browser cannot recognise speech: you can still practise, but without scores.',
  'Giọng của bạn được ghi lại để so với giọng mẫu.': 'Your voice is recorded so you can compare it with the model.', 'Tùy chọn': 'Options', 'Kết thúc': 'End',
  'Đã tạm dừng': 'Paused', 'Đến lượt bạn': 'Your turn', 'Nói lại câu trên': 'Say the sentence', 'Đang nghe bạn nói': 'Mic is on', 'Nói theo': 'Speak along',
  'Tự chuyển câu': 'Hands-free', 'Thời gian dừng': 'Pause length', 'Lặp mỗi câu': 'Repeat each', 'Chuyển câu khi tôi nói xong': 'Continue as soon as I finish', 'Cài đặt tự chuyển câu': 'Hands-free options', 'Tự chạy': 'Hands-free mode',
  'Lần này không có điểm vì máy chưa nghe được giọng nói.': 'No scores: speech recognition is unavailable.', 'Lưu câu yếu vào sổ': 'Save weak sentences', 'Làm lại': 'Again', 'Về phần Nghe': 'Back to Listen',
  'Nói theo ngay sau người đọc. Hết bài mới chấm điểm.': 'The lesson plays non-stop while you speak along. The mic records the run and scores each sentence afterwards.',
  'Cả bài một lượt': 'Whole lesson in one go', 'Mở khi xong các phần': 'Unlocks after all parts', 'chưa làm': 'not done',
  'Âm': 'Sounds', 'Nối từ, nhấn từ, lên xuống giọng': 'Linking, stress and intonation', 'Từ đọc khác chữ viết': 'Words that sound different from their spelling',
  'Nên học trước': 'Recommended', 'Từ hay đọc sai': 'Commonly mispronounced', 'Hay đọc sai:': 'Often said as', 'Theo kết quả kiểm tra': 'From your placement test', 'Cần luyện:': 'To practise:',
  'Chưa có bài phát âm': 'No pronunciation units yet', 'Nội dung đang được chuẩn bị.': 'Content is on its way.', 'Luyện từng mục': 'Practise each item', 'Nghe, rồi bấm micro để nói và chấm': 'Listen, then tap the mic to speak and score',
  'Đoạn luyện': 'Practice passage', 'Nghe đoạn': 'Play passage', 'Nói theo đoạn này': 'Shadow this passage', 'Từ hay đọc sai': 'Commonly mispronounced words', 'Hoàn thành': 'Mark as done', 'Đã hoàn thành': 'Unit done', 'Đã học xong bài phát âm.': 'Pronunciation unit recorded.',
  'Nói và chấm': 'Speak and score', 'Không tìm thấy bài phát âm': 'Unit not found', 'Về Phát âm': 'Back to Pronunciation',
  'Cần ôn hôm nay': 'Due today', 'Đã thuộc': 'Mastered', 'Cụm từ': 'Phrases', 'Câu cần luyện': 'To practise', 'Ôn tập': 'Review', 'Theo ngày lưu': 'By date', 'Theo bài': 'By lesson',
  'tự thêm khi xong bài': 'added when lesson finished', 'Xóa': 'Remove', 'Đã xóa khỏi Từ vựng.': 'Removed from notebook.',
  'Chưa có cụm từ nào': 'No phrases yet', 'Bấm vào chữ gạch chân trong bài để lưu. Học xong bài, cụm từ tự vào đây.': 'Tap an underlined phrase in a lesson and choose Save. Phrases from finished lessons are added automatically.',
  'Luyện tất cả': 'Practise all', 'Chưa có câu nào cần luyện': 'No weak sentences yet', 
  'Hôm nay không có cụm cần ôn': 'Nothing due today', 'Bắt đầu ôn': 'Start review', 'Ôn lại cụm đã thuộc': 'Revisit mastered cards', 'Ôn tổng hợp các bài trước': 'Mixed review of earlier lessons',
  'Đã thuộc · gặp lại': 'Mastered · revisiting', 'Nói cụm tiếng Anh': 'Say it in English', 'Lật thẻ': 'Flip', 'Quên': 'Forgot', 'Chưa chắc': 'Vague', 'Nhớ rõ': 'Got it', 'Luyện nói câu': 'Go to sentences',
  'Ôn tập hôm nay': "Today's phrase review", 'Câu cần luyện': 'Practise weak sentences', 'Ôn tổng hợp': 'Mixed review', 'Trộn cụm cũ và cụm mới': 'Mastered phrases, old and new mixed',
  'Câu còn yếu và cụm từ của cấp trước': 'Re-speak weak sentences and phrases from the previous level', 'Từ những bài vừa học': 'Phrases and weak sentences from recent lessons',
  'Chưa có gì để ôn': 'Nothing to review yet', 'Học xong một bài là có cụm từ để ôn.': 'Learn more lessons and save phrases; the review deck grows on its own.', 'Xong buổi ôn.': 'Review finished.', 'Về Hôm nay': 'Back to Today', 'Đang chuẩn bị câu…': 'Preparing sentences…',
  'Cụm từ này sẽ được ôn lại hằng ngày.': 'This phrase is back in the daily review.',
  'Học tập': 'Learning', 'Âm thanh và giao diện': 'Listening & display', 'Khác': 'Other', 'Lịch học': 'Schedule', 'Kiểm tra trình độ': 'Placement test', 'Chưa làm': 'Not taken',
  'Giọng đọc và tốc độ': 'Voice & speed', 'Giao diện': 'Theme', 'Ngôn ngữ hiển thị': 'Display language', 'Nâng cao': 'Advanced',
  'ngày liên tiếp': 'day streak', 'phút đã học': 'minutes studied', 'câu đã nói': 'sentences spoken', 'Số phút học 7 ngày qua': 'Minutes studied in the last 7 days', 'Mỗi ngày': 'Every day',
  'Lần nghe đầu ẩn chữ': 'First listen without subtitles', 'Luôn hiện bản dịch': 'Show translation by default', 'Tự chuyển câu trên máy tính': 'Hands-free on laptop', 'Bật sẵn phần tự chạy khi nói theo': 'Start shadowing in hands-free mode',
  'Dữ liệu lưu trên máy này.': 'Data is stored on this device.', 'Dữ liệu lưu trên máy và đồng bộ với Claude.': 'Data is stored on this device and synced with Claude.', 'Kết quả học lưu trên máy này. Khi đổi máy, xuất dữ liệu rồi nhập ở máy mới.': 'Data is stored on this device. Use Export to move it to another device.',
  'Xuất dữ liệu': 'Export data', 'Nhập dữ liệu': 'Import data', 'Đặt lại': 'Reset', 'Cách học': 'Study mode', 'Tự chọn bài': 'I choose lessons', 'Phút mỗi ngày': 'Minutes per day', 'Giờ học': 'Study time', 'Cần cho phép thông báo': 'Requires notification permission',
  'Bài học được xếp lại theo cấp mới. Kết quả cũ vẫn còn.': 'Your path is rebuilt for the new level; progress is kept.', 'Tốc độ mặc định': 'Default speed',
  'Chỉ đổi chữ trên các nút. Bài học giữ nguyên.': 'Only the interface text changes. Lessons and translations stay the same.',
  'Sáng': 'Light', 'Biển': 'Ocean', 'Hoàng hôn': 'Sunset', 'Rừng': 'Forest',
  'Nhập dữ liệu?': 'Import data?', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng file vừa chọn.': 'Current data on this device will be replaced by the selected file.', 'Nhập': 'Import',
  'Đặt lại toàn bộ?': 'Reset everything?', 'Tiến độ, từ vựng và lịch học trên máy này sẽ bị xóa. Nên xuất dữ liệu trước.': 'Progress, notebook and schedule on this device will be deleted. Export first.', 'Xóa và đặt lại': 'Delete and reset',
  'Đã xuất file dữ liệu.': 'Data file exported.', 'Đã nhập dữ liệu.': 'Data imported.', 'File không đúng định dạng của VocabGo.': 'This is not a VocabGo data file.',
  'Hỏi Mentor về bài này…': 'Ask Mentor about this lesson…', 'Gửi': 'Send', 'Câu hỏi': 'Question',
  'Tóm tắt bài này giúp tôi': 'Summarise this lesson for me', 'Giải thích câu khó nhất trong bài': 'Explain the hardest sentence', 'Cho tôi thêm ví dụ với các cụm từ trong bài': 'More examples with the phrases', 'Tôi nên luyện âm nào ở bài này?': 'Which sounds should I practise here?',
  'Mentor đang bận, thử lại sau một lát.': 'Mentor is busy, try again shortly.', 'Trang chưa được phép dùng Mentor AI.': 'This page is not allowed to use Mentor AI.',
  'Mỗi ngày một bản tin: nghe, đọc và nói theo.': 'A news story every day: listen, read and speak along.', 'Chưa có tin': 'No news yet',
  'Bản tin mới được cập nhật mỗi sáng. Trong lúc chờ, thử một bài Đọc báo hộ trong Thư viện.': 'New stories arrive every morning. Meanwhile, try a News explained lesson in the Library.', 'Mở Thư viện': 'Open Library',
  'Tin viết cho trình độ B1 trở lên. Thấy khó, bạn bật bản dịch và nghe 0.75x.': 'News works best from B1. You can still read: turn on translation and listen at 0.75x.', 'Chưa có tin ở trình độ này': 'No stories at this level', 'Hôm qua': 'Yesterday'
}, [
  [/^Chào bạn$/, 'Hi there'], [/^Chào ([^.]+)$/, 'Hi $1'],
  [/^(Chủ Nhật|Thứ Hai|Thứ Ba|Thứ Tư|Thứ Năm|Thứ Sáu|Thứ Bảy), (\d+\/\d+)$/, (m, d, x) => `${WDX[d]}, ${x}`],
  [/^(\d+)\/(\d+) phút$/, '$1/$2 min'], [/^(\d+) phút$/, '$1 min'], [/^(\d+) giây$/, '$1 sec'], [/^(\d+) phút nghe$/, '$1 min listen'], [/^(\d+) giây nghe$/, '$1 sec listen'],
  [/^(\d+) phút · (Mỗi ngày|\d+ ngày\/tuần)$/, (m, a, b) => `${a} min · ${b === 'Mỗi ngày' ? 'Every day' : b.replace(' ngày/tuần', ' days/week')}`],
  [/^(\d+) ngày$/, '$1 days'], [/^(\d+) bài$/, '$1 lessons'], [/^(\d+) câu$/, '$1 sentences'], [/^(\d+) cụm$/, '$1 phrases'], [/^(\d+) nguồn$/, '$1 sources'],
  [/^Câu (\d+)\/(\d+)$/, 'Sentence $1/$2'], [/^Thẻ (\d+)\/(\d+)$/, 'Card $1/$2'], [/^Câu (\d+)\/(\d+) · (.+)$/, (m, a, b, r) => `Sentence ${a}/${b} · ${r.replace(/Phần (\d+)/, 'Part $1').replace('Giọng máy', 'Device voice').replace('Nhiều vai', 'Cast')}`],
  [/^Phần (\d+)(.*)$/, (m, a, r) => `Part ${a}${r}`], [/^Chặng (\d+) · (.+)$/, (m, a, r) => `Stage ${a} · ${EN[r] || r}`], [/^Bài (\d+)\/(\d+) · Chặng (\d+): (.+)$/, (m, a, b, c, r) => `Lesson ${a}/${b} · Stage ${c}: ${EN[r] || r.replace('Đọc báo hộ', 'News explained')}`],
  [/^Tin tức ([ABC].+)$/, 'News $1'], [/^(\d+) đang học · (\d+) đã thuộc$/, '$1 learning · $2 mastered'], [/^(\d+) thẻ cần ôn hôm nay$/, '$1 cards due today'],
  [/^Hộp (\d+) · (\d+)\/(\d+) lần đúng$/, 'Box $1 · $2/$3 correct'], [/^(\d+)\/(\d+) lần đúng$/, '$1/$2 correct'], [/^(\d+)n$/, '$1d'],
  [/^Gợi ý chia (\d+) phút$/, 'How to split $1 minutes'], [/^Ôn cuối cấp · (.+)$/, 'Level-up review · $1'], [/^Ôn cuối cấp (.+)$/, 'Level-up review $1'], [/^Ôn tổng hợp sau (\d+) bài$/, 'Mixed review after $1 lessons'],
  [/^Từ bài: (.+)$/, 'From: $1'], [/^Máy nghe được: (.+)$/, 'Heard: $1'], [/^Máy nghe: (.+)$/, 'Heard: $1'], [/^Cụm: (.+)$/, 'Phrase: $1'],
  [/^Đã lưu (\d+) cụm vào Từ vựng\.$/, 'Saved $1 phrases to the notebook.'], [/^Đã lưu (\d+) câu vào Từ vựng › Câu cần luyện\.$/, 'Saved $1 sentences to Notebook › Weak sentences.'],
  [/^Đã thuộc “(.+)”\. Thẻ sẽ quay lại trong các buổi ôn tổng hợp\.$/, 'Mastered “$1”. It will come back in mixed reviews.'],
  [/^Xong (\d+) thẻ$/, '$1 cards done'], [/^(\d+) lần đọc đúng \(từ (\d+) điểm\)\. Mỗi cụm cần (\d+) lần đúng để vào nhóm Đã thuộc\.$/, '$1 correct reads (score $2+). Each phrase needs $3 correct reads to be mastered.'],
  [/^Phát âm (\d+)\/100$/, 'Pronunciation $1/100'], [/^Phát âm: (\d+)\/100(.*)$/, (m, a, r) => `Pronunciation: ${a}/100${r.replace('Cần luyện', 'To practise')}`],
  [/^Trình độ gợi ý: (.+)$/, (m, r) => 'Suggested level: ' + r.replace('Phát âm', 'Pronunciation').replace('Cần luyện', 'To practise')],
  [/^Bản tin (.+)$/, (m, r) => 'News · ' + (r === 'hôm nay' ? 'today' : r === 'hôm qua' ? 'yesterday' : r)],
  [/^(.+) bắt đầu ở mức (.+), (\d+) phút mỗi ngày\. Mỗi chặng có bài phát âm xen giữa và buổi ôn sau 5 bài\.$/, '$1 starts at $2, $3 minutes a day. Each stage mixes in pronunciation, with a review every 5 lessons.'],
  [/^Bạn học tiếng Anh để làm gì\?$/, 'Why are you learning English?'], [/^(.+), bạn học tiếng Anh để làm gì\?$/, '$1, why are you learning English?'],
  [/^(T[2-7]|CN)$/, (m, d) => DAYS[d]], [/^Bước (\d+)\/(\d+)$/, 'Step $1/$2'],
  [/^Điểm trung bình (\d+) câu(.*)$/, (m, a, r) => `Average of ${a} sentences${r.replace(/ · (\d+) câu dưới 70/, ' · $1 under 70').replace('. Bấm một câu để nghe mẫu rồi giọng mình.', '. Tap a sentence to hear the model, then your voice.').replace('. Bấm một câu để nghe lại mẫu.', '. Tap a sentence to replay the model.')}`],
  [/^Kết quả · (.+)$/, (m, r) => 'Results · ' + r.replace(/Phần (\d+)/, 'Part $1').replace('Cả bài', 'Whole')],
  [/^(\d+) bài · (\d+) đã học(.*)$/, (m, a, b, r) => `${a} units · ${b} done${r.replace('Điểm đầu vào', 'Placement')}`],
  [/^(.+) · (\d+)\/(\d+) lần đúng$/, (m, r, a, b) => `${r.replace('tự thêm khi xong bài', 'auto-added')} · ${a}/${b} correct`],
  [/^Chào (.+)\. Mình đã đọc bài “(.+)”\. Bạn muốn hỏi gì: nghĩa, ngữ pháp, cách dùng cụm từ hay cách phát âm\?$/, 'Hi $1. I have read “$2”. What would you like to ask: meaning, grammar, phrase usage or pronunciation?'],
  [/^Tốc độ (.+)x$/, 'Speed $1x'], [/^(\d+) câu · (.+)$/, (m, a, r) => `${a} sentences · ${r.replace(/Phần (\d+)/, 'Part $1')}`],
  [/^Máy phát một câu, tự dừng ×(.+) thời lượng câu để bạn nói lại\.$/, 'The app plays a sentence, then pauses ×$1 its length for you to repeat.'],
  [/^Đang nghe… đọc to: (.+)$/, 'Listening… say: $1'], [/^Nghe thử (.+)$/, 'Preview $1'], [/^Nghe chậm (.+)$/, 'Slow $1'], [/^Nghe (.+)$/, 'Hear $1'], [/^Minh họa: (.+)$/, 'Illustration: $1'], [/^Cụm từ: (.+)$/, 'Phrase: $1'],
  [/^Cụm từ trong bài \((\d+)\)$/, 'Phrases in this lesson ($1)']
]);
})();
(() => {
const SND = { 'âm /θ ð/': '/θ ð/ sounds', 'đuôi -ed': '-ed endings', 'âm cuối /s/ /z/': 'final /s/ /z/', 'âm cuối /t/ /k/ /p/': 'final /t/ /k/ /p/', 'hai, ba âm đi liền ở đầu từ': 'initial clusters', 'âm /l/ cuối': 'final /l/', 'âm /ʃ ʒ/': '/ʃ ʒ/ sounds', 'âm /v/ /w/': '/v/ /w/ sounds' };
const snd = s => s.split(', ').map(x => SND[x] || x).join(', ');
i18nAdd({
  'Ôn 3–5 câu gắn cờ hôm trước': "Review 3–5 flagged sentences from yesterday", '1 bài mới (bước 1–5)': 'One new lesson (steps 1–5)', 'Luyện 3 từ bị gắn cờ trong bài': 'Practise 3 flagged words',
  'Ôn câu gắn cờ': 'Review flagged sentences', '1 bài mới đủ 5 bước': 'One new lesson, all 5 steps', '1 unit phát âm (hoặc bài nhịp)': 'One pronunciation unit (or a chant)',
  'Shadow lại bài mới không chữ, ghi âm lần 2': 'Shadow the new lesson without text, record again', 'Retell 30s / tự ghi chú 3 cụm mới': 'Retell for 30s / note 3 new phrases',
  'Bài mới strand công việc/tin tức': 'A new work or news lesson', 'Unit phát âm': 'Pronunciation unit', 'Bài thứ 2 strand Talk/Drama, chủ yếu nghe và shadow mù': 'A second talk/drama lesson, mostly listening and blind shadowing',
  'Retell 60s bài 1, ghi âm': 'Retell lesson 1 for 60s, recorded', 'Nghe thụ động bài cũ (tốc độ 1.1x)': 'Passive listening to an old lesson (1.1x)',
  'Tuần này chưa có buổi học nào.': 'No study minutes this week yet. Study 5 minutes to fill the first bar.', 'VocabGo Shadowing, về Hôm nay': 'VocabGo Shadowing, go to Today', 'Ngôn ngữ': 'Language',
  'Nền tảng': 'Foundation', 'Đời thường': 'Everyday', 'Tiếng Anh đi làm': 'Working English', 'Chuyên nghiệp': 'Professional', 'Nâng cao': 'Advanced', 'Thành thạo': 'Mastery',
  'Nói theo ngay sau người đọc. Hết bài mới chấm điểm. Làm xong từng phần thì mở được cả bài.': 'The lesson plays non-stop while you speak along. The mic records the run and scores each sentence afterwards. Long lessons go part by part; finish all parts to unlock the whole lesson in one go.',
  'Mặt trước là nghĩa tiếng Việt. Bạn nói cụm tiếng Anh, máy chấm; từ 85 điểm tính là một lần đọc đúng. 5 lần đúng thì thẻ vào nhóm Đã thuộc và chỉ quay lại trong các buổi ôn tổng hợp.': 'The front shows the Vietnamese meaning. Say the English phrase and get scored; 85+ counts as a correct read. After 5 correct reads the card is mastered and only returns in mixed reviews.',
  'Không có đúng sai, chỉ để chọn bài vừa sức. Phần 1: nghe rồi đọc theo 3 câu, khó dần (được thử lại 1 lần). Phần 2: nghe và trả lời câu hỏi.': 'No right or wrong, just to pick lessons that fit. Part 1: listen and read 3 sentences aloud, getting harder (one retry each). Part 2: listen and answer questions.'
}, [
  [/^Cụm từ (.+)$/, 'Phrase $1'], [/^Cần luyện: (.+)\.$/, (m, r) => `To practise: ${snd(r)}.`], [/^(\d+) câu dưới 70 điểm hoặc đã lưu$/, '$1 sentences under 70 or saved'],
  [/^từ cần luyện: (.+)$/, 'words to practise: $1'], [/^(\d+)\. Câu \((\d+)\)$/, '$1. Sentences ($2)'], [/^(\d+)\. Cụm từ \((\d+)\)$/, '$1. Phrases ($2)'],
  [/^Phần 1: nghe rồi đọc theo (\d+) câu, khó dần \(được thử lại 1 lần\)\. Phần 2: nghe và trả lời câu hỏi\.$/, 'Part 1: listen and read $1 sentences aloud (one retry each). Part 2: listen and answer questions.']
]);
})();

i18nAdd({
  'Tin tức': 'Explained news', 'Tin tức': 'News', 'Cài đặt': 'Settings', 'Đang học': 'Learning language', '7 ngày qua': 'Last 7 days', 'cụm đang học': 'phrases learning', 'cần ôn hôm nay': 'due today', 'đã thuộc': 'mastered',
  'Dữ liệu': 'Data', 'Đặt lại toàn bộ': 'Reset everything', 'Dành cho người làm app': 'Interface documentation for the team', 'Theo hệ thống': 'System', 'Kiểm tra nhanh · 3 phút': 'Quick check · 3 minutes',
  'Đọc theo vài câu, app gợi ý trình độ': 'Read a few sentences, get a level suggestion', 'Khách sạn, nhà hàng, giao tiếp': 'Hotels, restaurants, conversation', 'để nghe trước.': 'on the image to listen first; subtitles will follow.',
  'Để sau': 'Later', 'Luyện nói': 'Practise', 'Trong bài': 'In the lesson', 'Hoàn tác': 'Undo', 'Ngày lưu': 'Date saved', 'Sắp xếp': 'Sort', 'Thêm': 'More', 'Cần ôn': 'Due', 'Ngày mai': 'Tomorrow',
  'Cụm đã thuộc': 'Revisit a mastered phrase', 'Nói cụm tiếng Anh có nghĩa': 'Say the English phrase that means', 'Nghe và nói': 'Word pairs and phrases', 'Nghe trước, rồi bấm micro': 'Listen, then tap the mic to speak', 'Luyện câu': 'Sentence practice', 'Giải thích chi tiết': 'Detailed explanation',
  'Nói vào micro, máy sẽ chấm': 'Your voice is recognised for scoring', 'Dùng micro trên bàn phím để nói': 'Scored via keyboard microphone in this browser', 'Vì sao?': 'Why?', 'Chấm điểm thế nào?': 'How is it scored?',
  'Máy ghi lại lời bạn nói thành chữ rồi so từng từ với câu mẫu.': 'The browser turns your voice into text and the app compares each word with the model.',
  'Bấm vào ô chữ, bật micro trên bàn phím rồi đọc. App so từng từ với câu mẫu.': 'This browser has no speech recognition. Tap the text box, choose the microphone on your phone keyboard and read; the app compares each word with the model.',
  'Phần 1/2 · Đọc theo': 'Part 1/2 · Read aloud', 'Phần 2/2 · Nghe hiểu': 'Part 2/2 · Listening', 'Lưu câu yếu': 'Save weak ones',
  'Chưa có cụm từ cần ôn. Lưu cụm từ khi học để ôn ở đây.': 'No phrases to review yet. Save phrases while learning to review them here.', 'Giờ': 'Hour', 'Phút': 'Minute', 'Mỹ': 'US', 'Anh': 'UK', 'Đã học': 'Done', 'Đã thuộc': 'Mastered', 'Giờ học': 'Study time', 'Giờ nhắc': 'Reminder time'
}, [
  [/^(\d+) câu cần luyện thêm\. Bấm một câu để nghe mẫu rồi giọng bạn\.$/, '$1 sentences to practise. Tap one to hear the model, then your voice.'],
  [/^Chặng (\d+)\/(\d+) · (.+)$/, (m, a, b, r) => `Stage ${a}/${b} · ${EN[r] || r.replace(/^Tin tức /, 'News ')}`], [/^Bài (\d+)\/(\d+)$/, 'Lesson $1/$2'],
  [/^Sắp xếp: (.+)$/, (m, r) => 'Sort: ' + (r === 'Ngày lưu' ? 'Date saved' : 'By lesson')], [/^(\d+) ngày nữa$/, 'In $1 days'], [/^Đã nói đúng (\d+)\/(\d+) lần$/, 'Said correctly $1/$2 times'],
  [/^Chuỗi (\d+) ngày$/, '$1-day streak'], [/^Phát âm (\d+)\/100$/, 'Pronunciation $1/100']
]);
i18nAdd({
  'Bài học': 'Main path', 'Học tiếp': 'Continue', 'Bạn ở đây': 'You are here', 'trình độ của bạn': 'your level', 'đã qua': 'passed', 'Thử': 'Try',
  'Học tiếp': 'Continue this stage', 'Học thử': 'Try it', 'Bắt đầu': 'Start stage', 'Xem trên lộ trình': 'See on the path', 'Ôn tập cuối chặng': 'End-of-stage review',
  'Câu còn yếu và cụm từ của chặng': 'Low-score sentences and phrases from this stage', 'Mở lộ trình': 'Open path', 'Đổi bài': 'Swap', 'Đổi bài hôm nay': "Swap today's lesson",
  'Chọn từ thư viện': 'Choose from library', 'Không còn bài khác cùng trình độ.': 'No other lessons at this level.', 'Đã đổi bài.': "Lesson swapped in today's plan.",
  'Chọn bài thay cho hôm nay': "Pick a lesson to put in today's plan", 'Chủ đề': 'Topic', 'Hôm nay đã ôn xong': 'All reviewed today',
  'Chưa có gì cần ôn. Bấm vào chữ gạch chân trong bài để lưu.': 'Nothing to review yet. Tap an underlined phrase in a lesson and save it to review here.',
  'Xem lộ trình': 'View path', 'có thể bỏ qua': 'can skip', 'Bạn bắt đầu ở đây': 'You start here', 'Tin tiếng Anh': 'English news',
  'Thời sự mỗi ngày, bằng tiếng Anh': 'Read the news in English every day · listen, read and speak along', 'Ban biên tập VocabGo': 'VocabGo editors',
  'Kinh tế': 'Economy', 'Công nghệ': 'Technology', 'Việc làm': 'Jobs', 'Sức khỏe': 'Health', 'Môi trường': 'Environment', 'Xã hội': 'Society', 'Văn hóa': 'Culture', 'Giáo dục': 'Education', 'Việt Nam': 'Vietnam', 'Thế giới': 'World', 'Khoa học': 'Science', 'Du lịch': 'Travel', 'Đô thị': 'Cities', 'Thời sự': 'Current affairs',
  'Tin mới lên mỗi sáng.': 'New stories arrive every morning. Meanwhile, try an Explained news lesson in the Library.',
  'Tổng hợp': 'Mixed', 'Hội thoại': 'Dialogue', 'Nhịp điệu': 'Rhythm', 'Lộ trình từ A1 đến C1+': 'Path from A1 to C1+', 'Mở lộ trình ': 'Open path'
}, [
  [/^Chặng (\d+) · (.+)$/, (m, a, r) => `Stage ${a} · ${r.split(' & ').map(x => EN[x.replace(/ \d+$/, '')] ? EN[x.replace(/ \d+$/, '')] + (x.match(/ \d+$/) || [''])[0] : x).join(' & ')}`],
  [/^Chặng (\d+): (.+)$/, (m, a, r) => `Stage ${a}: ${trStr(r)}`],
  [/^(\d+)\/(\d+) chặng cấp (.+)$/, '$1/$2 stages of $3'], [/^Bạn ở đây: (.+)$/, (m, r) => 'You are here: ' + trStr(r)],
  [/^Thử cấp (.+)$/, 'Try $1'], [/^(\d+) chặng · (\d+) bài(.*)$/, (m, a, b, r) => `${a} stages · ${b} lessons${r.replace(' · trình độ của bạn', ' · your level').replace(' · đã qua', ' · passed')}`],
  [/^(\d+) chặng(.*)$/, (m, a, r) => `${a} stages${r.replace(' · Bạn bắt đầu ở đây', ' · You start here').replace(' · có thể bỏ qua', ' · can skip')}`],
  [/^(\d+)\/(\d+) mục$/, '$1/$2 items'], [/^(\d+)\/(\d+) mục · (\d+) bài, 1 bài phát âm, 1 ôn tập$/, '$1/$2 items · $3 lessons, 1 pronunciation, 1 review'],
  [/^Ôn (\d+) ngày liên tiếp$/, 'Reviewed $1 days in a row'], [/^Ôn (\d+) cụm ngay$/, 'Review $1 phrases now'], [/^(\d+) phút đọc$/, '$1 min read'], [/^(\d+) giây đọc$/, '$1 sec read'],
  [/^Nguồn: (.+)$/, 'Source: $1'], [/^Vài bài đầu của (.+)$/, 'First lessons of $1'], [/^Thay cho “(.+)”\. Bài gợi ý cùng chặng hoặc cùng trình độ\.$/, 'Instead of “$1”. Suggestions from the same stage or level.'],
  [/^(Chủ Nhật|Thứ Hai|Thứ Ba|Thứ Tư|Thứ Năm|Thứ Sáu|Thứ Bảy), (\d+\/\d+\/\d+)$/, (m, d, x) => `${({ 'Chủ Nhật': 'Sunday', 'Thứ Hai': 'Monday', 'Thứ Ba': 'Tuesday', 'Thứ Tư': 'Wednesday', 'Thứ Năm': 'Thursday', 'Thứ Sáu': 'Friday', 'Thứ Bảy': 'Saturday' })[d]}, ${x}`],
  [/^(.+) · (Hôm nay|Hôm qua)$/, (m, a, b) => `${EN[a] || a} · ${b === 'Hôm nay' ? 'Today' : 'Yesterday'}`],
  [/^Bài cấp (.+), cao hơn trình độ hiện tại của bạn\. .*$/, 'A $1 lesson, above your current level. Give it a try: turn on translation and listen at 0.75x if it feels hard. Your level does not change.'],
  [/^Chặng này thuộc cấp (.+), cao hơn trình độ hiện tại\. .*$/, 'This stage is $1, above your current level. You can still try it; if it feels hard, turn on translation and listen at 0.75x. Your level does not change.'],
  [/^Bạn có thể xem và học thử các bài cấp (.+) mà không đổi trình độ\. .*$/, 'You can preview and try $1 lessons without changing your level. They are faster and longer; listen at 0.75x and turn on translation if needed.']
]);

i18nAdd({ 'Gia đình': 'Family', 'Chi tiêu': 'Money', 'Suy ngẫm': 'Reflections', 'Nhân sự': 'HR', 'Công nghệ, AI': 'Tech, AI', 'Ăn uống': 'Food', 'Cuộc họp': 'Meetings', 'Email': 'Email', 'Mua sắm': 'Shopping', 'Tình bạn': 'Friendship', 'Thuyết trình': 'Presenting', 'Đàm phán': 'Negotiation', 'Bắt chuyện': 'Small talk', 'Khám bệnh': 'At the doctor', 'Ngân hàng': 'Banking', 'Động lực': 'Motivation', 'Sản phẩm': 'Product', 'Góp ý': 'Feedback', 'Phỏng vấn': 'Interviews', 'Văn phòng': 'Office', 'Làm quen': 'Introductions', 'Âm nhạc': 'Music', 'Hằng ngày': 'Daily life', 'Bạn bè': 'Friends', 'Thời tiết': 'Weather', 'Thành phố': 'City', 'Học tập': 'Learning', 'Họp nhanh': 'Stand-ups', 'Quyết định': 'Decisions', 'Nhà ở': 'Housing', 'Hàng xóm': 'Neighbours', 'Dân ca': 'Folk songs', 'Sự nghiệp': 'Career', 'Sống khỏe': 'Wellbeing' }, [
  [/^(.+?)( (?:II|III|IV|V))?$/, (m, a, n) => { const parts = a.split(' & '); const tr = parts.map(x => EN[x]); return tr.every(Boolean) ? tr.join(' & ') + (n || '') : m; }]
]);
/* Phim */
i18nAdd({ 'Phim ngắn': 'Short films', 'Phim ngắn': 'Animated films', 'Mỗi phim 4 đến 5 phút': 'Original animated shorts, 6 scenes each', 'Xem tất cả': 'See all',
  'Lời thoại': 'Script', 'Xem phim': 'Watch', 'Cảnh': 'Scene', 'Nhân vật': 'Cast', 'Phụ đề tiếng Anh': 'English subtitles', 'Bản dịch tiếng Việt': 'Vietnamese translation', 'Chọn cảnh': 'Choose a scene',
  'Phụ đề đang tắt. Bật EN hoặc VI để xem lời thoại.': 'Subtitles are off. Turn on EN or VI to read the lines.', 'Bài học': 'Lessons', 'Đã xem': 'Watched', 'Đang xem': 'Watching',
  'Không có phim phù hợp': 'No matching films', 'Hài': 'Comedy', 'Hoạt hình hài': 'Animated comedy', 'Hoạt hình đời thường': 'Slice of life', 'Hài ấm áp': 'Warm comedy', 'Hài công sở': 'Magical office comedy',
  'Hoạt hình kỳ ảo': 'Fantasy', 'Hài nhẹ nhàng': 'Gentle comedy', 'Bí ẩn': 'Mystery', 'Phiêu lưu': 'Adventure', 'Hài công sở': 'Office comedy', 'Hành động': 'Action thriller', 'Phi vụ': 'Heist',
  'Chuyện tòa soạn': 'Newsroom drama', 'Khoa học viễn tưởng': 'Sci-fi' }, [
  [/^(\d+) phim$/, '$1 films'], [/^(\d+) cảnh$/, '$1 scenes'], [/^Cảnh (\d+)\/(\d+)$/, 'Scene $1/$2'], [/^Cảnh (\d+)$/, 'Scene $1'], [/^Cảnh (\d+): (.*)$/, 'Scene $1: $2'], [/^Cảnh (\d+) · (.*)$/, 'Scene $1 · $2'], [/^Phim: (.*)$/, 'Film: $1'],
  [/^(\d+) phim, mỗi phim 4 đến 5 phút$/, '$1 films, 4 to 5 minutes each']
]);
/* v3 */
i18nAdd({
  'Chào': 'Hi', 'Chào bạn': 'Hello', 'Cá nhân và cài đặt': 'Profile and settings', 'Chọn cấp độ': 'Choose a level', 'Lộ trình của bạn': 'Your roadmap', 'Học thử': 'Try it', 'Lộ trình': 'Roadmap',
  'Từ vựng': 'Vocabulary', 'Giao diện': 'Theme', 'Theo máy': 'Match device', 'Học tập': 'Learning', 'Nghe và đọc': 'Listening and reading', 'Ứng dụng': 'App', 'Kết quả học tập': 'Your progress',
  'Tiếng đang học': 'Learning', 'Kiểm tra trình độ': 'Level test', 'Giọng đọc và tốc độ': 'Voice and speed', 'Luôn hiện bản dịch': 'Always show translation', 'Hiện pinyin': 'Show pinyin',
  'Nghe trước, đọc sau': 'Listen first, read after', 'Tự chuyển câu trên máy tính': 'Auto-advance on desktop', 'Dữ liệu của bạn': 'Your data', 'Củng cố từ vựng': 'Strengthen vocabulary',
  'cụm cần ôn': 'phrases to review', 'Hôm nay đã ôn xong': 'All reviewed today', 'Đã hoàn thành bài hôm nay': 'Today’s lessons are done', 'Bạn đã hoàn thành lộ trình': 'You finished the roadmap',
  'Phim ngắn': 'Short films', 'Đọc theo nhịp': 'Rhythm', 'Hội thoại': 'Dialogue', 'Thời sự mỗi ngày, bằng tiếng Anh': 'Daily news in English', 'Hiện bản dịch tiếng Việt': 'Show Vietnamese translation',
  'Điều đọng lại': 'Takeaway', 'Nói bằng tiếng Anh': 'Say it in English', 'Nói bằng tiếng Trung': 'Say it in Chinese', 'Nghe câu trong bài': 'Hear the sentence', 'Thay cho': 'Instead of', 'Lời thoại': 'Script', 'Từng câu': 'By sentence', 'Cả bài': 'Whole lesson',
  'Chưa có tin': 'No news yet', 'Tin mới lên mỗi sáng.': 'New stories every morning.', 'Chưa có tin ở trình độ này': 'No stories at this level', 'Xem chữ ngay': 'Show the text now', 'Nghe lại, lần này có chữ?': 'Listen again with the text?',
  'Đổi bài': 'Swap lesson', 'Đổi bài hôm nay': 'Swap today’s lesson', 'Đã đổi bài.': 'Lesson swapped.', 'Mở Thư viện': 'Open Library', 'Ngôn ngữ hiển thị': 'Display language'
}, [
  [/^Chặng (\d+)$/, 'Stage $1'], [/^(\d+)\/(\d+) chặng$/, '$1/$2 stages'], [/^(\d+)\/(\d+) mục$/, '$1/$2 items'], [/^Ôn (\d+) cụm$/, 'Review $1 phrases'], [/^(\d+) cụm cần ôn hôm nay$/, '$1 phrases to review today'],
  [/^Ôn tổng hợp sau (\d+) bài$/, 'Mixed review after $1 lessons'], [/^Ôn cuối cấp (.+)$/, 'End-of-level review: $1'], [/^(\d+) phút · (\d+) ngày\/tuần$/, '$1 min · $2 days/week'],
  [/^Phần (\d+) · (.+)$/, 'Part $1 · $2'], [/^Cảnh (\d+) · (.+)$/, 'Scene $1 · $2'],
  [/^Chặng này thuộc cấp (\S+), cao hơn trình độ của bạn\..*$/, 'This stage is $1, above your level. If it feels hard, turn on the translation and listen at 0.75x.'],
  [/^Bài cấp (.+), cao hơn trình độ của bạn\..*$/, 'This lesson is $1, above your level. If it feels hard, turn on the translation and listen at 0.75x.'],
  [/^Học thử bài cấp (.+), trình độ của bạn vẫn giữ nguyên\.$/, 'Try $1 lessons. Your level stays the same.'], [/^Bài mở đầu · (.+)$/, (m, a) => 'First lessons · ' + trStr(a)],
  [/^Nhìn nghĩa tiếng Việt, nói cụm .*Từ (\d+) điểm.*đủ (\d+) lần.*$/, 'See the Vietnamese meaning and say the phrase. $1 points counts as one correct answer; $2 correct answers and you know it.'],
  [/^(A1|A2|B1|B2|C1\+?|HSK \d) (.+)$/, (m, a, b) => { const t = trStr(b); return t === b ? m : a + ' ' + t; }]
]);
EN_RX.unshift([/^Phần 1: đọc theo (\d+) câu\. Phần 2: nghe và trả lời câu hỏi\.$/, 'Part 1: read along with $1 sentences. Part 2: listen and answer.'], [/^Đã lưu (\d+) cụm vào Từ vựng\.$/, 'Saved $1 phrases.'], [/^Đã thêm (\d+) câu vào mục Câu cần luyện\.$/, 'Added $1 sentences to practise.']);
i18nAdd({ 'Phần': 'Part', 'Cảnh': 'Scene', 'Đang học': 'Learning', 'Câu cần luyện': 'To practise', 'Ôn tập': 'Review', 'Lưu': 'Save', 'Đã lưu': 'Saved', 'Lưu tất cả': 'Save all', 'Nói': 'Speak', 'Bắt đầu': 'Start', 'Đã lưu vào Từ vựng.': 'Saved.', 'Đã bỏ khỏi Từ vựng.': 'Removed.', 'Đã xóa khỏi Từ vựng.': 'Removed.' });
/* v3.1 */
i18nAdd({
  'Đọc rõ đuôi -s: để hơi xì nhẹ, cổ không rung.': 'Say the final -s clearly: a light hiss, no buzz in the throat.', 'Đuôi -s ở đây đọc là z: cổ hơi rung.': 'This -s sounds like z: feel a slight buzz in the throat.', 'Âm cuối ở đây là z: cổ hơi rung, đừng đọc thành s.': 'This word ends in a z sound, not s: feel a slight buzz.',
  'Đuôi -es ở đây đọc thành một tiếng riêng, nghe như “ịz”.': 'This -es is its own syllable: “iz”.', 'Từ này kết thúc bằng s: để hơi xì nhẹ, cổ không rung.': 'This word ends in an s sound: a light hiss, no buzz.',
  'Gần đúng, xem lại từ gạch đỏ': 'Close. Check the words in red', 'Luyện thêm câu này': 'Practise this one more', 'Máy này chưa có giọng đọc tiếng Anh.': 'This device has no English voice.', 'Máy này chưa có giọng đọc tiếng Trung.': 'This device has no Chinese voice.',
  'Nghe câu mẫu': 'Hear the model', 'Chưa học bao giờ': 'Never studied it', 'Dịch câu này': 'Translate this sentence', 'Đã nghe xong': 'Finished listening', 'Đã xem xong': 'Finished watching', 'Nói theo từng câu': 'Speak sentence by sentence',
  'Phim tiếp theo': 'Next film', 'Bài hát tiếp theo': 'Next song', 'Bài tiếp theo': 'Next lesson', 'Nói tiếp': 'Continue', 'Hai ngày nữa, app sẽ nhắc luyện lại bài này.': 'In two days the app will remind you to practise this again.',
  'Máy đọc một câu rồi dừng cho bạn nói lại.': 'The app reads a sentence, then pauses for you to repeat it.', 'Câu hỏi hiểu bài': 'Comprehension questions', 'Cỡ chữ': 'Text size', 'Cỡ chữ bài học': 'Lesson text size', 'Vừa': 'Medium', 'Lớn': 'Large', 'Rất lớn': 'Extra large',
  'Mục đích học': 'Learning goals', 'Chưa chọn': 'Not set', 'Công việc': 'Work', 'Du lịch': 'Travel', 'Tin tức': 'News', 'Phát âm': 'Pronunciation'
}, [[/^Còn (\d+) câu chưa nói$/, '$1 sentences left to say'], [/^Đã đổi sang (.+)\.$/, 'Switched to $1.'], [/^((?:Công việc|Du lịch|Tin tức|Phát âm)(?:, )?)+$/, m => m.split(', ').map(x => EN[x] || x).join(', ')]]);
i18nAdd({ 'File này là dữ liệu tiếng Trung. Bạn đổi tiếng đang học rồi nhập lại nhé.': 'This file is Chinese data. Switch your learning language, then import again.', 'File này là dữ liệu tiếng Anh. Bạn đổi tiếng đang học rồi nhập lại nhé.': 'This file is English data. Switch your learning language, then import again.' });
/* v3.2 */
i18nAdd({
  'Đã sẵn sàng,': 'All set,', 'Đã sẵn sàng': 'All set', 'Giọng nữ': 'Female voice', 'Tiếng phổ thông': 'Mandarin', 'Đổi tiếng đang học': 'Change learning language', 'Phụ đề tiếng Trung': 'Chinese subtitles', 'Phụ đề tiếng Anh': 'English subtitles',
  'Thanh 1: giữ giọng cao và đều.': 'Tone 1: keep it high and level.', 'Thanh 2: đưa giọng từ giữa lên cao, gần như dấu sắc.': 'Tone 2: rise from middle to high.', 'Thanh 3: hạ giọng xuống thấp rồi hơi nhấc lên.': 'Tone 3: dip low, then lift slightly.', 'Thanh 4: từ cao xuống thật nhanh và dứt khoát.': 'Tone 4: fall fast and firmly from high.', 'Đọc nhẹ và ngắn.': 'Say it light and short.',
  'Bài kiểm tra đang được chuẩn bị. Bạn tự chọn trình độ nhé.': 'The test is being prepared. Please choose your level yourself.', 'Bài kiểm tra chưa sẵn sàng': 'The test is not ready yet', 'Đang mất mạng': 'You are offline', 'Bài này chưa lưu trên máy. Có mạng rồi mở lại nhé.': 'This lesson is not saved on your device. Open it again when you are online.',
  'Giữ ít nhất một ngày học.': 'Keep at least one study day.', 'Đã nghe đủ 2 lần.': 'You have listened twice.', 'Nhiều vai': 'Full cast', 'Giọng máy': 'Device voice'
});
EN_RX.unshift([/^Câu (\d+)$/, 'Sentence $1'], [/^Minh họa: (.*)$/, 'Illustration: $1'], [/^Cảnh (\d+): (.*)$/, 'Scene $1: $2'], [/^Nghe thử (.+)$/, (m, a) => 'Preview ' + (EN[a] || a)]);

/* vòng 5: Hôm nay, Thư viện, Bắt đầu lại */
i18nAdd({
  "Buổi học đầu tiên": "Your first lesson",
  "Đang học dở": "Pick up where you left off",
  "Cùng một âm, đổi thanh là ra từ khác. Nghe quen bốn thanh điệu trước, các bài sau sẽ dễ hơn.": "Same sound, different tone, different word. Get used to the four tones first and later lessons get easier.",
  "Nghe một bài ngắn, rồi nói theo từng câu. Máy chỉ cho bạn từ nào cần sửa.": "Listen to a short lesson, then repeat it sentence by sentence. The app shows you which words to fix.",
  "Chọn bài khác": "Choose another lesson",
  "Hôm nay còn": "Also today",
  "Kết quả tìm": "Search results",
  "Tất cả bài": "All lessons",
  "Dạng bài": "Type",
  "Bắt đầu lại": "Start over",
  "Xem lại màn mở đầu": "See the welcome screens again",
  "Kết quả học vẫn còn": "Your progress is kept",
  "Xóa hết, học lại từ đầu": "Erase everything and start again",
  "Cả tiếng Anh và tiếng Trung": "Both English and Chinese",
  "Xóa hết, học lại từ đầu?": "Erase everything and start again?",
  "Kết quả học, từ đã lưu, bản ghi âm và cài đặt của cả tiếng Anh lẫn tiếng Trung sẽ mất, không lấy lại được. Bộ nghe giọng đã tải vẫn giữ.": "Your results, saved words, recordings and settings in both English and Chinese will be gone for good. The downloaded speech recognizer stays.",
  "Xóa hết": "Erase everything"
});
i18nAdd({ 'Luyện lại cả bài': 'Redo the whole lesson' });
