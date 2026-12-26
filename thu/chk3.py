import re
s=open('/tmp/chk2.py').read()
s=re.sub(r"\nfor i in D:","\nD=random.sample([i for i in D if not i.startswith(('film','news'))],20)\nfor i in D:",s,count=1)
exec(s)
