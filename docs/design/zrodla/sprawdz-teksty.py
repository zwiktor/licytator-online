import json,re,sys
# Użycie (z katalogu repozytorium): python3 docs/design/zrodla/sprawdz-teksty.py docs/design/zrodla/mockup.html docs/design/teksty.json
from playwright.sync_api import sync_playwright
d=json.load(open(sys.argv[2]))
vals=[]
def walk(x):
    if isinstance(x,str): vals.append(x)
    elif isinstance(x,list): [walk(i) for i in x]
    elif isinstance(x,dict): [walk(v) for k,v in x.items() if not k.startswith('$')]
walk(d)
pats=[re.compile('^'+re.sub(r'\\\{[^}]*\\\}','.+?',re.escape(v))+'$') for v in vals]
low=' '.join(vals)
NAMES=r"(Ania|Bartek|Celina|Dawid|Bot \d)( \(ty\))?"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page()
    pg.route('http*://**',lambda r:r.abort())
    pg.set_content(open(sys.argv[1]).read(),wait_until='domcontentloaded'); pg.wait_for_timeout(1500)
    texts=pg.evaluate("()=>[...new Set([...document.querySelectorAll('#app .fr')].filter(f=>!f.querySelector('p').innerText.startsWith('Szablon karty')).flatMap(f=>[...f.querySelectorAll('svg text')]).filter(t=>!t.closest('[data-card]')&&!t.closest('[data-under]')).map(t=>t.textContent.trim()).filter(Boolean))]")
    b.close()
import re as _r
src=open('src/domain/dane/karty.js').read()+open('src/domain/dane/scenariusze.js').read()
DATA=set(_r.findall(r'"([^"]+)"',src))|{'Biedna','Klasyczna','Bogata','Egipt','Inkowie','Słowianie','Polinezja','Orient','Unikaty'}
def ok(t):
    if _r.fullmatch(r"[−+]?\d[\d ]*( zł)?( ✓)?|\d+ s|[0-9–:/ ]+|"+NAMES+r"|[A-Z]{4}|\?|i|W|R[123]",t): return True
    if t in DATA or any(pt.match(t) for pt in pats) or t.lower() in low.lower(): return True
    return False
miss=[]
for t in texts:
    if ok(t) or all(ok(x) for x in t.split(' · ')) or all(ok(x) for x in t.split(' + ')) or all(ok(x) for x in _r.split(r'; | · ',t)): continue
    miss.append(t)
print(len(texts),'napisów,',len(miss),'bez klucza'); [print(' ',m) for m in sorted(miss)]
