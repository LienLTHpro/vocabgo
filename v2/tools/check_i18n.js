// Chuỗi EN nào còn dùng trong mã nguồn; ZH còn thiếu gì; chuỗi tiếng Việt nào trong mã chưa có bản EN/ZH (thêm --all để in hết)
const fs=require('fs'),S=__dirname+'/../fixtures/src/';
const files=fs.readdirSync(S).filter(f=>f.endsWith('.js'));
const src=files.filter(f=>!f.startsWith('i18n')).map(f=>fs.readFileSync(S+f,'utf8')).join('\n');
const EN={},EN_RX=[],ZH={},ZH_RX=[];const trStr=s=>s;
const i18nAdd=(d,r)=>{Object.assign(EN,d);(r||[]).forEach(x=>EN_RX.push(x))},i18nZh=(d,r)=>{Object.assign(ZH,d);(r||[]).forEach(x=>ZH_RX.push(x))};
const LANG='en',P={},I=0;
eval(fs.readFileSync(S+'i18n-en.js','utf8'));
for(const f of files.filter(f=>!f.startsWith('i18n'))){const t=fs.readFileSync(S+f,'utf8');let i=-1;while((i=t.indexOf('\ni18nAdd(',i+1))>=0){let d=0,j=i+8;for(;j<t.length;j++){if(t[j]==='(')d++;if(t[j]===')'){d--;if(!d)break}}try{eval(t.slice(i+1,j+1))}catch(e){console.error('eval',f,e.message)}}}
for(const f of ['i18n-zh.js','i18n-a4.js'])try{eval(fs.readFileSync(S+f,'utf8'))}catch(e){console.error(f,e)}
const body=src.replace(/\ni18nAdd\([\s\S]*?\n\}/g,'');
const used=Object.keys(EN).filter(k=>body.includes(k)||body.includes(k.replace(/'/g,"\\'")));
// chữ tiếng Việt nằm giữa thẻ hoặc trong nháy, ${…} coi như số 1
const VN=/[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹđĐăâêôơưàáãèéìíòóõùúý]/i;
const cover=(d,rx,s)=>{const k=s.replace(/\s+/g,' ').trim();return d[k]!=null||rx.some(([re])=>re.test(k)&&String(re).length>12&&!String(re).startsWith('/^(.+?)('))||(k.includes(' · ')&&k.split(' · ').every(x=>!VN.test(x)||cover(d,rx,x)))};
const lits=new Set();
for(const l of body.replace(/\/\*[\s\S]*?\*\//g,'').split('\n'))for(let t of l.replace(/\$\{I\([^{}`]*\)\}/g,"").replace(/\$\{[^{}`]*\}/g,'1').split(/['"`<>]/)){t=t.trim();if(VN.test(t)&&!/[={}\\|]|=>|\$/.test(t))lits.add(t)}
const miss=(d,rx)=>[...lits].filter(s=>!cover(d,rx,s));
module.exports={EN,EN_RX,ZH,ZH_RX,used,miss};
if(require.main===module){const m=used.filter(k=>ZH[k]==null);console.log('EN',Object.keys(EN).length,'đang dùng',used.length,'ZH thiếu',m.length);console.log(m.join(' ¦ '));
 if(process.argv.includes('--all')){console.log('\nCHƯA CÓ EN:\n'+miss(EN,EN_RX).join('\n'));console.log('\nCHƯA CÓ ZH:\n'+miss(ZH,ZH_RX).join('\n'))}}
