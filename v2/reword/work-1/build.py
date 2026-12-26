import json,re,sys
src=[l.rstrip('\n').split('\t') for l in open('../in-1.tsv',encoding='utf8')]
print(len(src))
def load(fs):
    d={}
    for f in fs:
        for l in open(f,encoding='utf8'):
            n,t=l.rstrip('\n').split('\t'); d[int(n)]=t
    return d
allo={}
for tag,fs in (('a',['a.txt','a2.txt']),('b',['b.txt','b2.txt']),('c',['c.txt']),('d',['d.txt'])):
    allo[tag]=load(fs)
tot={}
for t,d in allo.items():
    o={}
    for n,x in d.items():
        if src[n-1][1]!=x: o[src[n-1][0]]=x
        else: print('same',n)
        assert src[n-1][0] not in tot; 
    tot.update(o)
    json.dump(o,open(f'../out-1-{t}.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
json.dump(tot,open('../out-1.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
print('changed',len(tot),len(set(s[0] for s in src)))
bad=re.compile(r'chẻ|cleft|hedging|nói giảm|rào đón|đảo ngữ|inversion|khuyết thiếu|modal|trợ động từ|phân từ|danh động từ|gerund|mệnh đề|tường thuật|diễn ngôn|liên từ|collocation|phrasal|cụm động từ|tân ngữ|bổ ngữ|chủ ngữ|định ngữ|điều kiện (loại|hỗn)|bị động|passive|perfect|vô thanh|hữu thanh|phụ âm cuối|ngữ điệu|ngữ cảnh|bối cảnh|sắc thái|trang trọng|bản ngữ|tricolon|ellipsis|participle|conditional|simple|continuous|–|—|từ chức năng|hậu tố|đại từ|nguyên mẫu|nguyên âm đôi|âm tiết|khẩu ngữ|thành ngữ|biến thể|thuật ngữ|cấu trúc|văn nói|\bcâm\b|small talk|phản biện|nghĩa bóng|/[^/ ]*[ʃʒθðəɪʊæɑɔɛŋˈː][^/]*/|soma|chant',re.I)
for i,s in enumerate(src,1):
    v=tot.get(s[0],s[1]); m=bad.search(v)
    if m: print(i,'NEW' if s[0] in tot else 'OLD',m.group(),'|',v[:170])
print('--patterns unchanged')
for i,s in enumerate(src,1):
    if s[0].endswith('.pattern') and s[0] not in tot: print(i,s[1])
print('--gvi unchanged')
for i,s in enumerate(src,1):
    if re.search(r'grammar_points\.\d+\.vi$',s[0]) and s[0] not in tot: print(i,s[1])
for i,s in enumerate(src,1):
    v=tot.get(s[0],s[1])
    if s[0].endswith('summary_vi') and re.search(r'[.?!] \w',v): print('SUM',i,v)
    if (s[0].endswith('note') or s[0].endswith('.vi')) and len(re.findall(r'[.?!](?: |$)',v))>2: print('LONG',i,v)
