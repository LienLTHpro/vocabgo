import json
parts=['a-core.js','b-shell.js','c-lesson.js','c2-result.js','e1-pics.js','e-round2.js','f-round4.js','g-films.js','i18n-en.js','h-onboard.js','j-hanzi.js','i18n-zh.js','i18n-a4.js','d-rest.js']
import os
parts=[p for p in parts if os.path.exists('/home/claude/shadow/v2/fixtures/src/'+p)]
src=''.join(open('/home/claude/shadow/v2/fixtures/src/'+p).read() for p in parts)
def names():
    try: return json.load(open('/home/claude/shadow/v2/review2/names.json')).get('stages') or {}
    except (OSError, ValueError): return {}
stages=open('/home/claude/shadow/v2/fixtures/src/a2-stages.js').read().replace('__STAGES__',json.dumps(names(),ensure_ascii=False))
src=src.replace('__PACKS__',open('/home/claude/shadow/v2/fixtures/src/a1-packs.js').read()+stages)
def svg(p, pre):
    s=open(p).read().strip()
    # unique ids per art
    for i in ['wInk','wWash','rInk','rWash','"g"','url(#g)']:
        pass
    return json.dumps(s.replace('id="g"','id="'+pre+'g"').replace('url(#g)','url(#'+pre+'g)'))
src=src.replace('__HELLO__', svg('/home/claude/shadow/v2/fixtures/src/art/hello.svg','ho'))
src=src.replace('__MARK__', svg('/home/claude/shadow/v2/fixtures/src/art/mark.svg','mk')).replace('__WELCOME__', svg('/home/claude/shadow/v2/fixtures/src/art/welcome.svg','wl')).replace('__READY__', svg('/home/claude/shadow/v2/fixtures/src/art/ready.svg','rd'))
open('/home/claude/shadow/v2/site/app.js','w').write(src)
