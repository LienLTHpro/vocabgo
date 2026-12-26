#!/usr/bin/env python3
"""Builds test fixtures under fixtures/ and a merged test site at /tmp/vgtest.
Never writes into v2/site/data, audio or img."""
import json, os, shutil
V2 = '/home/claude/shadow/v2'; SITE = V2 + '/site'; FX = V2 + '/fixtures'; OUT = '/tmp/vgtest'
os.makedirs(FX + '/data/lessons', exist_ok=True); os.makedirs(FX + '/audio', exist_ok=True); os.makedirs(FX + '/img', exist_ok=True)
T = json.load(open(SITE + '/data/timing.json'))
W = json.load(open(SITE + '/data/words.json'))

def cp_audio(src, dst):
    shutil.copy(SITE + '/audio/' + src, FX + '/audio/' + dst)
    return 'audio/' + dst

# ---------- news lesson, 3 parts ----------
news_parts = [
 ("p1", "The question", "Câu hỏi mở đầu", "money-m", [
  ("Should a normal working week be four days instead of five?", "Một tuần làm việc bình thường nên là bốn ngày thay vì năm?"),
  ("A few years ago, this idea sounded like a dream.", "Vài năm trước, ý tưởng này nghe như một giấc mơ."),
  ("Today, a growing number of companies are testing it.", "Ngày nay, ngày càng nhiều công ty đang thử nghiệm nó."),
  ("Some of them say their staff are happier and just as productive.", "Một số nói nhân viên vui hơn mà năng suất vẫn như cũ."),
  ("Others worry that customers will not wait an extra day.", "Số khác lo khách hàng sẽ không chờ thêm một ngày."),
  ("So what do we actually know so far?", "Vậy đến nay chúng ta thực sự biết gì?"),
  ("Let's start with the trials that have already finished.", "Hãy bắt đầu với các thử nghiệm đã kết thúc."),
  ("In several countries, hundreds of firms took part.", "Ở nhiều nước, hàng trăm công ty đã tham gia."),
  ("Most of them decided to keep the shorter week afterwards.", "Phần lớn quyết định giữ tuần làm việc ngắn hơn sau đó."),
  ("That is a surprising result for many managers.", "Đó là kết quả bất ngờ với nhiều nhà quản lý."),
 ]),
 ("p2", "Two points of view", "Hai góc nhìn", "work-m", [
  ("Supporters argue that people waste a lot of time at work.", "Người ủng hộ cho rằng mọi người lãng phí nhiều thời gian ở chỗ làm."),
  ("Fewer meetings and clearer goals can make up for the lost day.", "Ít họp hơn và mục tiêu rõ hơn có thể bù cho ngày nghỉ."),
  ("They also point out that rested people make fewer mistakes.", "Họ cũng chỉ ra rằng người được nghỉ ngơi ít mắc lỗi hơn."),
  ("Critics, on the other hand, say it depends on the job.", "Ngược lại, người phản đối nói điều đó tùy công việc."),
  ("A hospital or a factory cannot simply close on Fridays.", "Bệnh viện hay nhà máy không thể đơn giản đóng cửa vào thứ Sáu."),
  ("For them, the shorter week may mean longer days instead.", "Với họ, tuần ngắn hơn có thể đồng nghĩa với ngày làm dài hơn."),
  ("And longer days can be just as tiring.", "Và ngày làm dài cũng mệt không kém."),
  ("There is also the question of pay.", "Còn có câu hỏi về lương."),
  ("Will workers keep the same salary for less time?", "Người lao động có giữ nguyên lương khi làm ít giờ hơn không?"),
  ("In most trials, the answer was yes.", "Trong phần lớn thử nghiệm, câu trả lời là có."),
 ]),
 ("p3", "What it means for us", "Điều này có ý nghĩa gì với chúng ta", "city-m", [
  ("In Vietnam, many offices still work on Saturday mornings.", "Ở Việt Nam, nhiều văn phòng vẫn làm sáng thứ Bảy."),
  ("So a four day week may feel very far away.", "Vì vậy tuần bốn ngày có thể còn rất xa."),
  ("But the real lesson is not about the number of days.", "Nhưng bài học thật không nằm ở số ngày."),
  ("It is about how we measure good work.", "Mà ở cách chúng ta đo lường công việc tốt."),
  ("If we count results instead of hours, things start to change.", "Nếu đếm kết quả thay vì số giờ, mọi thứ bắt đầu thay đổi."),
  ("Teams talk more about priorities and less about being busy.", "Các nhóm nói nhiều hơn về ưu tiên và ít hơn về sự bận rộn."),
  ("That shift is possible in any company, of any size.", "Thay đổi đó khả thi ở mọi công ty, mọi quy mô."),
  ("It does not need a new law or a big budget.", "Nó không cần luật mới hay ngân sách lớn."),
  ("So here is a question to think about today.", "Vậy đây là câu hỏi để bạn nghĩ hôm nay."),
  ("If you had one more free day each week, what would you do with it?", "Nếu mỗi tuần có thêm một ngày rảnh, bạn sẽ làm gì?"),
 ]),
]
news = {
 "id": "fx-news-01", "level": "L4", "cefr": "B2", "strand": "news", "topic": "society",
 "title": "Should We Work Fewer Days?", "title_vi": "Có nên làm việc ít ngày hơn?",
 "summary_vi": "Tuần làm bốn ngày đang được thử ở nhiều nước. Bài điểm lại kết quả, hai luồng ý kiến và điều thực sự đáng học cho văn phòng ở Việt Nam.",
 "message_vi": "Đo công việc bằng kết quả, không bằng số giờ ngồi ở bàn.",
 "speakers": [{"id": "N", "name": "Narrator", "gender": "f"}],
 "parts": [{"id": p, "title": t, "title_vi": tv, "sentences": [{"en": e, "vi": v, "speaker": "N"} for e, v in ss]} for p, t, tv, _, ss in news_parts],
 "phrases": [
  {"w": "a growing number of", "ipa": "/ə ˈɡroʊɪŋ ˈnʌmbər əv/", "vi": "ngày càng nhiều", "note": "Đi với danh từ số nhiều và động từ số nhiều: a growing number of people are…", "example": "A growing number of parents are choosing online classes.", "example_vi": "Ngày càng nhiều phụ huynh chọn lớp học trực tuyến."},
  {"w": "took part", "ipa": "/tʊk pɑrt/", "vi": "tham gia", "note": "take part in + hoạt động. Trang trọng hơn join một chút.", "example": "Twenty teams took part in the hackathon.", "example_vi": "Hai mươi đội đã tham gia cuộc thi lập trình."},
  {"w": "on the other hand", "ipa": "/ɑn ði ˈʌðər hænd/", "vi": "mặt khác, ngược lại", "note": "Dùng để đưa ra ý đối lập. Đứng đầu câu hoặc sau chủ ngữ, có dấu phẩy.", "example": "The flat is small. On the other hand, it is close to work.", "example_vi": "Căn hộ nhỏ. Nhưng mặt khác, nó gần chỗ làm."},
  {"w": "make up for", "ipa": "/meɪk ʌp fɔr/", "vi": "bù đắp cho", "note": "Phrasal verb rất hay dùng ở công sở khi nói về thời gian hay sai sót.", "example": "I'll stay late tomorrow to make up for today.", "example_vi": "Mai tôi sẽ ở lại muộn để bù cho hôm nay."},
  {"w": "point out", "ipa": "/pɔɪnt aʊt/", "vi": "chỉ ra", "note": "point out that + mệnh đề. Lịch sự hơn nói thẳng là ai đó sai.", "example": "She pointed out a small error in the report.", "example_vi": "Cô ấy chỉ ra một lỗi nhỏ trong báo cáo."},
  {"w": "it depends on", "ipa": "/ɪt dɪˈpɛndz ɑn/", "vi": "còn tùy vào", "note": "Không nói depends of. Có thể trả lời ngắn: It depends.", "example": "It depends on the budget.", "example_vi": "Còn tùy vào ngân sách."},
  {"w": "instead of", "ipa": "/ɪnˈstɛd əv/", "vi": "thay vì", "note": "Sau instead of là danh từ hoặc V-ing.", "example": "Let's walk instead of taking a taxi.", "example_vi": "Mình đi bộ thay vì đi taxi nhé."},
 ],
 "explainer_vi": "Tuần làm bốn ngày không phải chuyện mới, nhưng vài năm gần đây nhiều nước đã thử nghiệm quy mô lớn với hàng trăm công ty. Điểm chung của các thử nghiệm là giữ nguyên lương và yêu cầu giữ nguyên kết quả. Phần lớn công ty tham gia chọn tiếp tục sau khi kết thúc. Tuy vậy, kết quả này chủ yếu đến từ công việc văn phòng; các ngành vận hành liên tục như y tế hay sản xuất khó áp dụng hơn. Bài nghe mở bằng một câu hỏi, đưa dữ kiện, rồi đặt hai góc nhìn cạnh nhau trước khi quay về điều có thể áp dụng ngay: đo công việc bằng kết quả.",
 "grammar_points": [
  {"pattern": "a growing number of + N số nhiều", "vi": "Diễn tả xu hướng tăng; động từ chia số nhiều.", "example": "Today, a growing number of companies are testing it."},
  {"pattern": "If + quá khứ đơn, would + V", "vi": "Câu điều kiện loại 2: giả định không có thật ở hiện tại.", "example": "If you had one more free day each week, what would you do with it?"},
 ],
 "pronunciation_focus": [{"unit_id": "P02", "words": ["companies", "days", "results"], "note_vi": "Giữ đuôi -s rõ ràng."}],
 "comprehension": [
  {"q": "What happened after most trials ended?", "options": ["Most firms kept the shorter week", "Most firms went back to five days", "Workers asked for more pay", "Customers complained"], "answer": 0, "explain_vi": "Câu 9 phần 1: Most of them decided to keep the shorter week afterwards."},
  {"q": "Why do critics doubt the idea?", "options": ["It is too expensive", "It depends on the type of job", "Workers do not like it", "It needs a new law"], "answer": 1, "explain_vi": "Critics say it depends on the job, ví dụ bệnh viện hay nhà máy."},
  {"q": "What is the real lesson, according to the speaker?", "options": ["Work on Saturdays", "Count results instead of hours", "Hold more meetings", "Hire more people"], "answer": 1, "explain_vi": "If we count results instead of hours, things start to change."},
 ],
 "retell_prompt": "In about forty seconds, explain what the trials found and give one argument for and one against.",
 "originality": "original"
}
json.dump(news, open(FX + '/data/lessons/fx-news-01.json', 'w'), ensure_ascii=False, indent=1)

# ---------- drama lesson, cast voice ----------
drama_lines = [
 ("A", "Hey, do you have a minute? I need to tell you something.", "Này, anh có một phút không? Em cần nói với anh chuyện này."),
 ("B", "Sure. You look worried. What's going on?", "Được chứ. Trông em lo lắng thế. Có chuyện gì vậy?"),
 ("A", "I got a job offer from a company in Singapore.", "Em nhận được lời mời làm việc từ một công ty ở Singapore."),
 ("B", "Wow, that's amazing news! Congratulations!", "Ồ, tin tuyệt quá! Chúc mừng em!"),
 ("A", "Thanks, but I haven't decided yet.", "Cảm ơn anh, nhưng em chưa quyết định."),
 ("B", "Why not? It sounds like a big step forward.", "Sao lại chưa? Nghe như một bước tiến lớn mà."),
 ("A", "It is, but my parents are getting older.", "Đúng vậy, nhưng bố mẹ em đang già đi."),
 ("B", "I see. That's a hard choice to make.", "Anh hiểu. Đó là một lựa chọn khó."),
 ("A", "I keep changing my mind every day.", "Ngày nào em cũng đổi ý."),
 ("B", "Take your time. Whatever you choose, I'm on your side.", "Cứ từ từ. Em chọn gì thì anh cũng ủng hộ em."),
]
drama = {
 "id": "fx-drama-01", "level": "L3", "cefr": "B1", "strand": "drama", "topic": "decision",
 "title": "The Job Offer", "title_vi": "Lời mời làm việc",
 "summary_vi": "Mai nhận được lời mời làm việc ở nước ngoài và kể với đồng nghiệp thân. Cảnh ngắn luyện ngữ điệu khi chia sẻ tin vui lẫn băn khoăn.",
 "message_vi": "Quyết định lớn cần thời gian, và cần người đứng về phía mình.",
 "speakers": [{"id": "A", "name": "Mai", "gender": "f"}, {"id": "B", "name": "Duc", "gender": "m"}],
 "parts": [{"id": "p1", "title": "Big news", "title_vi": "Tin lớn", "sentences": [{"en": e, "vi": v, "speaker": s} for s, e, v in drama_lines]}],
 "phrases": [
  {"w": "do you have a minute", "ipa": "/du ju hæv ə ˈmɪnɪt/", "vi": "anh/chị có rảnh một chút không", "note": "Cách mở lời lịch sự trước khi nói chuyện quan trọng.", "example": "Do you have a minute to look at this slide?", "example_vi": "Anh có một phút xem slide này không?"},
  {"w": "what's going on", "ipa": "/wʌts ˈɡoʊɪŋ ɑn/", "vi": "có chuyện gì vậy", "note": "Thân mật, dùng với người quen.", "example": "Everyone is outside. What's going on?", "example_vi": "Mọi người ra ngoài hết. Có chuyện gì vậy?"},
  {"w": "a big step forward", "ipa": "/ə bɪɡ stɛp ˈfɔrwərd/", "vi": "một bước tiến lớn", "note": "Dùng cho sự nghiệp, dự án, sản phẩm.", "example": "The new version is a big step forward.", "example_vi": "Phiên bản mới là một bước tiến lớn."},
  {"w": "changing my mind", "ipa": "/ˈtʃeɪndʒɪŋ maɪ maɪnd/", "vi": "đổi ý", "note": "change one's mind: đổi ý, không dùng change my idea.", "example": "I was going to stay home, but I changed my mind.", "example_vi": "Tôi định ở nhà nhưng rồi đổi ý."},
  {"w": "on your side", "ipa": "/ɑn jɔr saɪd/", "vi": "đứng về phía bạn", "note": "Thể hiện sự ủng hộ.", "example": "Don't worry, the whole team is on your side.", "example_vi": "Đừng lo, cả nhóm đứng về phía bạn."},
 ],
 "grammar_points": [{"pattern": "present perfect: haven't + V3", "vi": "Việc chưa xảy ra tính đến bây giờ.", "example": "I haven't decided yet."}],
 "comprehension": [
  {"q": "Where is the job offer from?", "options": ["Singapore", "Hanoi", "Tokyo", "Seoul"], "answer": 0, "explain_vi": "A company in Singapore."},
  {"q": "Why hasn't she decided?", "options": ["The salary is low", "Her parents are getting older", "She doesn't like the job", "Her boss said no"], "answer": 1, "explain_vi": "My parents are getting older."},
 ],
 "retell_prompt": "Tell the story of Mai's choice in thirty seconds.",
 "originality": "original"
}
json.dump(drama, open(FX + '/data/lessons/fx-drama-01.json', 'w'), ensure_ascii=False, indent=1)

timing = {}
timing['fx-news-01'] = {}
for vk, vf in [('heart', 'af_heart'), ('michael', 'am_michael')]:
    timing['fx-news-01'][vk] = {}
    for p, _, _, src, _ in news_parts:
        f = cp_audio(f'{src}-{vf}.mp3', f'fx-news-01-{p}-{vk}.mp3')
        timing['fx-news-01'][vk][p] = {"file": f, "spans": T['legacy-' + src][vk]['p1']['spans']}
# phx: phrase audio, word + example per phrase, from the word sprite
cp_audio('words-0.mp3', 'fx-news-01-phx.mp3')
ws = [v for v in W.values() if v[2] == 0][:14]
timing['fx-news-01']['phx'] = {"file": "audio/fx-news-01-phx.mp3", "spans": [[a, b] for a, b, _ in ws]}
f = cp_audio('hello-m-af_heart.mp3', 'fx-drama-01-cast.mp3')
timing['fx-drama-01'] = {"cast": {"p1": {"file": f, "spans": T['legacy-hello-m']['heart']['p1']['spans']}}}

def dur(sp): return round(sp[-1][1])
index_extra = [
 {"id": "fx-news-01", "level": "L4", "cefr": "B2", "strand": "news", "topic": "society", "title": news['title'], "title_vi": news['title_vi'],
  "summary_vi": news['summary_vi'], "img": "img/fx-news-01.svg", "duration_sec": 125, "word_count": 360, "n_sentences": 30,
  "parts": [{"id": p, "title": t, "title_vi": tv, "duration_sec": dur(timing['fx-news-01']['heart'][p]['spans'])} for p, t, tv, _, _ in news_parts],
  "voices": ["heart", "michael"]},
 {"id": "fx-drama-01", "level": "L3", "cefr": "B1", "strand": "drama", "topic": "decision", "title": drama['title'], "title_vi": drama['title_vi'],
  "summary_vi": drama['summary_vi'], "img": "img/fx-drama-01.svg", "duration_sec": 42, "word_count": 85, "n_sentences": 10,
  "parts": [{"id": "p1", "title": "Big news", "title_vi": "Tin lớn", "duration_sec": 42}], "voices": ["cast"]},
]
json.dump(index_extra, open(FX + '/data/index-extra.json', 'w'), ensure_ascii=False, indent=1)

# ---------- pron.json ----------
pron = {"units": [
 {"id": "P01", "title": "Final stops /p t k/", "title_vi": "Âm cuối /p t k/", "goal_vi": "Giữ âm cuối /p t k/ và nối sang nguyên âm sau.",
  "explain_vi": "Tiếng Việt có âm cuối p, t, c nhưng thường nuốt hẳn. Trong tiếng Anh, bạn không cần bật hơi mạnh nhưng phải đóng miệng đúng chỗ, và khi từ sau bắt đầu bằng nguyên âm thì nối sang: cut it out nghe như cu-ti-tout.",
  "tips_vi": ["Đóng môi với /p/, chạm đầu lưỡi lợi trên với /t/, nâng cuống lưỡi với /k/.", "Từ sau bắt đầu bằng nguyên âm: nối luôn, đừng ngắt.", "Nói chậm trước, rồi tăng dần tốc độ."],
  "items": [{"text": "cap, cat, back", "ipa": "/kæp kæt bæk/"}, {"text": "cut it out", "ipa": "/kʌt ɪt aʊt/", "note_vi": "nối t với i"}, {"text": "stop it"}, {"text": "I like it"}, {"text": "a black cat"}, {"text": "Keep it up"}],
  "passage": {"en": "I like it a lot. Keep it up. Don't stop it now.", "vi": "Tôi rất thích. Cứ thế phát huy. Đừng dừng lại lúc này."}},
 {"id": "P02", "title": "Final -s", "title_vi": "Đuôi -s /s z ɪz/", "goal_vi": "Không bỏ đuôi -s ở danh từ số nhiều và động từ ngôi ba.",
  "explain_vi": "Tiếng Việt không đổi hình thức từ nên người Việt hay bỏ -s. Có ba cách đọc: /s/ sau âm vô thanh, /z/ sau âm hữu thanh, /ɪz/ sau âm gió.",
  "tips_vi": ["works, costs: /s/", "plans, days: /z/", "changes, offices: /ɪz/"],
  "items": [{"text": "She works in HR."}, {"text": "It costs a lot."}, {"text": "He plans his days."}],
  "passage": {"en": "She works in HR. She plans her days and checks her messages.", "vi": "Cô ấy làm nhân sự. Cô ấy lên kế hoạch cho ngày và kiểm tra tin nhắn."}},
 {"id": "P07", "title": "TH sounds", "title_vi": "Âm /θ ð/", "goal_vi": "Đặt đầu lưỡi giữa hai răng.", "explain_vi": "Không thay /θ/ bằng /t/ hay /s/.", "tips_vi": ["Lưỡi chạm nhẹ răng trên."], "items": [{"text": "three things"}, {"text": "with the team"}]},
 {"id": "P28", "title": "Words that sound different", "title_vi": "Từ đọc khác mặt chữ", "goal_vi": "Đọc đúng các từ hay sai.", "explain_vi": "Một số từ có cách đọc khác hẳn chữ viết.", "tips_vi": [], "items": [{"text": "comfortable"}, {"text": "Wednesday"}]},
],
 "tricky": [
  {"w": "comfortable", "ipa": "/ˈkʌmftərbəl/", "wrong_vi": "com-for-ta-ble", "note_vi": "Ba âm tiết, chữ or gần như câm."},
  {"w": "Wednesday", "ipa": "/ˈwɛnzdeɪ/", "wrong_vi": "uét-nét-đây", "note_vi": "Chữ d đầu tiên câm."},
  {"w": "colleague", "ipa": "/ˈkɑliɡ/", "wrong_vi": "cô-li-gơ", "note_vi": "Hai âm tiết, nhấn âm đầu."},
  {"w": "schedule", "ipa": "/ˈskɛdʒul/", "wrong_vi": "sờ-chê-đun", "note_vi": "Mỹ: sked-jool; Anh: shed-yool."},
 ]}
json.dump(pron, open(FX + '/data/pron.json', 'w'), ensure_ascii=False, indent=1)
wsp = list(W.values())
timing['pron-P01'] = {"heart": {"items": {"file": "audio/words-0.mp3", "spans": [[a, b] for a, b, i in wsp if i == 0][20:29]}}}
timing['tricky'] = {"heart": {"items": {"file": "audio/words-0.mp3", "spans": [[a, b] for a, b, i in wsp if i == 0][40:44]}}}

# ---------- placement.json ----------
C = json.load(open(SITE + '/data/curriculum.json'))
pt = C['placement_test']
placement = {"shadowing": [{"id": s['id'], "level": s['level'], "text": s['text'], "audio": cp_audio(src, f"placement-{s['id']}.mp3")}
                            for s, src in zip(pt['shadowing'], ['hello-s-af_heart.mp3', 'work-s-af_heart.mp3', 'city-s-af_heart.mp3'])],
             "listening": [{"id": c['id'], "level": c['level'], "audio": cp_audio(src, f"placement-{c['id']}.mp3"), "transcript": c['script'], "questions": c['questions']}
                           for c, src in zip(pt['listening']['clips'], ['travel-s-af_heart.mp3', 'money-m-af_heart.mp3', 'shop-s-af_heart.mp3'])]}
json.dump(placement, open(FX + '/data/placement.json', 'w'), ensure_ascii=False, indent=1)
json.dump(timing, open(FX + '/data/timing-extra.json', 'w'), ensure_ascii=False, indent=1)

# images: fixture copies (v1 topic art renamed, sample sketch)
# (v1 flat art is never copied: the site has its own redrawn ink-sketch images)
shutil.copy(V2 + '/img/_sample.svg', FX + '/img/fx-news-01.svg')
shutil.copy(V2 + '/img/_sample.svg', FX + '/img/fx-drama-01.svg')
print('fixtures ok')
