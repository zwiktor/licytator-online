import sys
from playwright.sync_api import sync_playwright
f=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('http*://**', lambda r: r.abort())
    pg.set_content(open(f).read(), wait_until='domcontentloaded'); pg.wait_for_timeout(2500)
    print('ERRORS:',errs)
    pg.wait_for_function('document.getElementById("report").innerText.includes("Proporcje")', timeout=180000)
    rep=pg.evaluate('document.getElementById("report").innerText')
    for line in rep.split('\n'):
        if 'Proporcje' in line: break
        print(line[:300])
    hidden=pg.evaluate("""()=>{ document.querySelectorAll("#app text").forEach(t=>t.style.pointerEvents="bounding-box"); [...document.querySelectorAll("#app rect")].filter(r=>r.getAttribute("fill")==="url(#vg)").forEach(r=>r.style.pointerEvents="none"); const out=[]; const names=[...document.querySelectorAll('#app .fr > p')].map(p=>p.innerText.split(' · ').slice(0,2).join(' · '));
      [...document.querySelectorAll('#app svg')].forEach((svg,si)=>{ svg.scrollIntoView({block:'center'});
        svg.querySelectorAll('text').forEach(t=>{ if(t.closest('[data-under]')||!t.textContent.trim()) return; const r=t.getBoundingClientRect(); if(r.width<1) return;
          const pts=[[r.left+r.width*0.5,r.top+r.height*0.55],[r.left+Math.min(6,r.width/4),r.top+r.height*0.55],[r.right-Math.min(6,r.width/4),r.top+r.height*0.55]];
          for(const [x,y] of pts){ const e=document.elementFromPoint(x,y); if(e&&e!==t&&!t.contains(e)&&e.closest('svg')===svg&&e.tagName!=='text'&&e.tagName!=='tspan'){ out.push(names[si]+': „'+t.textContent.trim()+'” zasłonięty ('+e.tagName+')'); break; } } }); });
      return out; }""")
    print('Test zasłoniętego tekstu:', 'brak zasłoniętych napisów' if not hidden else f'problemy: {len(hidden)}'); [print('  ',h) for h in hidden[:40]]
    light=pg.evaluate("""()=>{ const L=['#F7EFDC','#E4D7BF','#CDBFA6','#F2D27A','#FF9A8A','#FFFFFF']; const out=[]; const names=[...document.querySelectorAll('#app .fr > p')].map(p=>p.innerText.split(' · ').slice(0,2).join(' · '));
      [...document.querySelectorAll('#app svg')].forEach((svg,si)=>{ const els=[...svg.querySelectorAll('ellipse')].filter(e=>e.getAttribute('fill')==='#F4EBD9'&&!e.closest('[data-under]'));
        if(!els.length) return;
        svg.querySelectorAll('text').forEach(t=>{ if(t.closest('[data-card]')||t.closest('[data-under]')) return; const f=(t.getAttribute('fill')||'').toUpperCase(); if(!L.includes(f)) return;
          const b=t.getBBox(); const mx=b.x+b.width/2,my=b.y+b.height/2; if([...svg.querySelectorAll('rect')].some(r=>['#1B1A1F','#2E2419'].includes((r.getAttribute('fill')||'').toUpperCase())&&(()=>{const q=r.getBBox();return mx>q.x&&mx<q.x+q.width&&my>q.y&&my<q.y+q.height;})())) return; const pts=[[b.x+2,b.y+b.height/2],[b.x+b.width/2,b.y+b.height/2],[b.x+b.width-2,b.y+b.height/2]];
          for(const e of els){ const cx=+e.getAttribute('cx'),cy=+e.getAttribute('cy'),rx=+e.getAttribute('rx'),ry=+e.getAttribute('ry');
            if(pts.some(([x,y])=>((x-cx)/rx)**2+((y-cy)/ry)**2<1)){ out.push(names[si]+': „'+t.textContent.trim()+'” (jasny tekst na kremowym stole)'); break; } } }); });
      return out; }""")
    print('Test jasnego tekstu na obrusie:', 'brak' if not light else f'problemy: {len(light)}'); [print('  ',h) for h in light[:40]]
    if len(sys.argv)>2:
        names=sys.argv[2].split('|')
        for i,el in enumerate(pg.query_selector_all('#app .fr')):
            t=el.query_selector('p').inner_text()
            if any(t.startswith(n) for n in names):
                el.query_selector('svg').screenshot(path=f'shot-{i}.png'); print('shot',i,t[:50])
    b.close()
