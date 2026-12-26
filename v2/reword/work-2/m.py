import json,re
rows=[l.rstrip('\n').split('\t') for l in open('/home/claude/shadow/v2/reword/in-2.tsv',encoding='utf8')]
ed={}
for f in 'abcd':
    part={}
    for l in open(f'/home/claude/shadow/v2/reword/work-2/{f}.txt',encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        n,t=l.split('|',1); n=int(n)
        assert n not in ed,n
        if rows[n-1][1]==t: continue
        ed[n]=t
for l in open('/home/claude/shadow/v2/reword/work-2/fix.txt',encoding='utf8'):
    n,t=l.rstrip('\n').split('|',1); ed[int(n)]=t
out={rows[n-1][0]:t for n,t in sorted(ed.items())}
json.dump(out,open('/home/claude/shadow/v2/reword/out-2.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(rows),len(ed),len(out))
bad=re.compile(r'[–—]|câu chẻ|cleft|hedg|rào đón|nói giảm|đảo ngữ|khuyết thiếu|modal|trợ động từ|phân từ|participle|mệnh đề|tường thuật|liên từ|collocation|phrasal|cụm động từ|tân ngữ|bổ ngữ|chủ ngữ|định ngữ|điều kiện loại|bị động|passive|perfect|vô thanh|hữu thanh|phụ âm|nguyên âm|ngữ điệu|ngữ cảnh|sắc thái|trang trọng|người bản|shadow|danh động từ|đại từ|tiểu từ|trạng từ|từ chức năng|dạng yếu|nguyên mẫu|nguyên thể|thể phủ định|ngôi|cấu trúc|giới từ|số nhiều|số ít|âm tiết|cụm cố định|thuật ngữ|thành ngữ|nghĩa bóng|âm câm| câm|danh từ ghép|từ ghép|sở hữu|lùi thì|diễn tả|giả định|trọng âm|hậu tố|kickoff|stand-up|/[^ /]*[ˈəɪʃʊæɑʌðθɚɛɔ][^/]*/',re.I)
for i,r in enumerate(rows,1):
    t=ed.get(i,r[1])
    m=bad.findall(t)
    if m: print(i,'E' if i in ed else 'o',r[0].split('|')[1],m,t[:230])
vn=re.compile(r'[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵằắẳẵặầấẩẫậềếểễệồốổỗộờớởỡợừứửữự]',re.I)
print('PAT');
for i,r in enumerate(rows,1):
    t=ed.get(i,r[1]);k=r[0]
    if k.endswith('.pattern') and vn.search(t): print(i,t)
    if '.note' in k and 'note_vi' not in k and len(re.findall(r'[.!?…](?=\s+[A-ZĐÂÁÀÔĂƯÝ"])',t))>1: print('3S',i,t)
    if k.endswith('message_vi') and len(t.split())>20: print('MSG',i,len(t.split()),t)

print('SLASH')
for i,r in enumerate(rows,1):
    t=ed.get(i,r[1])
    if re.search(r'/[^/ ]{1,14}/',t) and not re.search(r'\d/\d',t): print(i,t)
d=json.load(open('/home/claude/shadow/v2/reword/out-2.json',encoding='utf8'))
ks=[r[0] for r in rows]; assert len(set(ks))==len(ks); assert all(k in set(ks) for k in d); print('OK',len(d))
