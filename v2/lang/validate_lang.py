"""python validate_lang.py zh [glob]  kiểm bài của một ngôn ngữ"""
import json,glob,re,sys,os
from pypinyin import pinyin,Style
import unicodedata
L=sys.argv[1];pat=sys.argv[2] if len(sys.argv)>2 else '*';R=os.path.dirname(os.path.abspath(__file__))+'/'+L
imgs={l.split('\t')[0] for l in open(os.path.dirname(R)+'/IMAGES.tsv')}
LIM={'L1':(2,9,6,9,1),'L2':(5,13,9,12,1),'L3':(8,18,14,18,2),'L4':(12,24,20,26,3)}
FAM={'vocab':{'L1':(1,12,30,30,2),'L2':(1,15,30,30,2),'L3':(1,20,30,30,2)},'pattern':{k:(1,v,24,24,3) for k,v in(('L1',11),('L2',16),('L3',21))},'scene':{k:(1,v,24,31,3) for k,v in(('L1',11),('L2',16),('L3',21))},'story':{k:(1,v,28,35,3) for k,v in(('L2',16),('L3',21))}}
H=re.compile(r'[\u3400-\u9fff]');T=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c) or c=='\u0308')
bad=0
def sy(i,zh,py):
    global bad
    n=len(H.findall(zh));p=py.split()
    if n!=len(p):print(i,'PINYIN lệch số âm',n,len(p),zh,'|',py);bad+=1;return
    opts=pinyin(zh,style=Style.NORMAL,heteronym=True,errors='ignore')
    for c,o,q in zip(H.findall(zh),opts,p):
        if T(q).replace('u\u0308','v') not in [x.replace('ü','v') for x in o] and not(c=='儿'and q=='r'):print(i,'PINYIN nghi sai',c,q,o,zh);bad+=1
for f in sorted(glob.glob(f'{R}/lessons/{pat}.json')+glob.glob(f'{R}/films/{pat}.json')):
    try:d=json.load(open(f))
    except Exception as e:print(f,'JSON',e);bad+=1;continue
    i=d['id'];film=d.get('kind')=='film';S=[s for p in d['parts'] for s in p['sentences']];txt=''.join(s['en'] for s in S)
    for k in('level','cefr','strand','topic','title','title_py','title_vi','summary_vi','message_vi','speakers','phrases','grammar_points','comprehension'):
        if not d.get(k):print(i,'thiếu',k);bad+=1
    ids={s['id'] for s in d.get('speakers',[])}
    for s in S:
        sy(i,s['en'],s.get('py',''))
        if re.search(r'[0-9A-Za-z,.?!]',s['en']):print(i,'ký tự lạ',s['en']);bad+=1
        if not s.get('vi') or s.get('speaker') not in ids:print(i,'thiếu vi/speaker',s['en']);bad+=1
        if not film:
            a,b,*_=FAM.get(d.get('family'),LIM)[d['level']];n=len(H.findall(s['en']))
            if n>b+3 and d.get('strand')!='song':print(i,'câu dài',n,s['en']);bad+=1
    if not film and d.get('strand')!='song':
        _,_,a,b,pp=FAM.get(d.get('family'),LIM)[d['level']]
        if not a<=len(S)<=b+3:print(i,'số câu',len(S));bad+=1
        if len(d['parts'])!=pp:print(i,'số phần',len(d['parts']));bad+=1
        if d.get('img') not in imgs:print(i,'img?',d.get('img'));bad+=1
    for q in d.get('phrases',[]):
        if q['w'] not in txt:print(i,'cụm không có trong bài',q['w']);bad+=1
        if not all(q.get(k) for k in('ipa','vi','note','example','example_vi')):print(i,'cụm thiếu trường',q['w']);bad+=1
        else:sy(i,q['w'],q['ipa']);sy(i,q['example'],q.get('example_py',''))
    for q in d.get('comprehension',[]):
        if len(q['options'])!=4 or not 0<=q['answer']<4:print(i,'câu hỏi lỗi');bad+=1
print('files',len(glob.glob(f'{R}/lessons/{pat}.json')),'films',len(glob.glob(f'{R}/films/{pat}.json')),'lỗi',bad)
