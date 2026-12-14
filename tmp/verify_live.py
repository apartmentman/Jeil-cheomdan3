import json
from playwright.sync_api import sync_playwright
URL="https://apartmentman.github.io/Jeil-cheomdan3/"
errs=[]; failed=[]
res={}
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page()
    pg.on("console", lambda m: errs.append((m.type,m.text)) if m.type=="error" else None)
    pg.on("pageerror", lambda e: errs.append(("pageerror",str(e))))
    pg.on("requestfailed", lambda r: failed.append((r.url, r.failure)))
    pg.goto(URL, wait_until="networkidle"); pg.wait_for_timeout(2500)
    h=pg.evaluate("document.body.scrollHeight"); y=0
    while y<h: pg.mouse.wheel(0,600); y+=600; pg.wait_for_timeout(60)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(900)
    res['mobile']=pg.evaluate("""() => {
      const hd=document.getElementById('hd'), bd=document.querySelector('.anti-badge');
      const sd=document.getElementById('smipImgDiv');
      return {
        headerHeight: Math.round(hd.getBoundingClientRect().height),
        headerChildren: Array.from(document.querySelector('.hd-in').children).map(c=>c.className),
        badgeTop: Math.round(bd.getBoundingClientRect().top),
        badgeLeft: Math.round(bd.getBoundingClientRect().left),
        badgeText: bd.textContent.trim(),
        headerBottom: Math.round(hd.getBoundingClientRect().bottom),
        smipHomeCode: window.smipHomeCode,
        smipDiv: sd ? {rect: sd.getBoundingClientRect().toJSON(), pos: getComputedStyle(sd).position, opacity: getComputedStyle(sd).opacity} : null,
        lightbox: !!document.getElementById('lightbox'),
        dataLightbox: document.querySelectorAll('[data-lightbox]').length,
        zoomChips: document.querySelectorAll('.zoom-chip').length,
        imgCursor: getComputedStyle(document.querySelector('.shot-img')).cursor,
        sectionOrder: Array.from(document.querySelectorAll('main > section, main > ul')).map(s=>s.id||s.className),
        communityBottom: Math.round(document.getElementById('community').getBoundingClientRect().bottom + window.scrollY),
        contactTop: Math.round(document.getElementById('contact-section').getBoundingClientRect().top + window.scrollY),
        footerCg: (document.querySelector('.ft-cg')||{}).textContent,
        footerText: document.querySelector('.ft').innerText,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        brokenImgs: Array.from(document.images).filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src'))
      };
    }""")
    pg.screenshot(path="/workspace/drafts/jeil_v6_mobile_hero.png")
    # click first shot image
    pg.evaluate("document.querySelector('.shot-img').scrollIntoView({block:'center'})"); pg.wait_for_timeout(400)
    before=pg.evaluate("document.body.className")
    pg.locator('.shot-img').first.click(force=True); pg.wait_for_timeout(500)
    res['afterImageClick']=pg.evaluate("""() => ({
      bodyClass: document.body.className,
      url: location.href,
      fixedOverlays: Array.from(document.body.querySelectorAll('div')).filter(d=>{const s=getComputedStyle(d);return s.position==='fixed'&&s.display!=='none'&&parseInt(s.zIndex||0)>=150;}).map(d=>d.id||d.className)
    })""")
    res['beforeClickBodyClass']=before
    # community + contact boundary
    top=pg.evaluate("document.getElementById('contact-section').getBoundingClientRect().top+window.scrollY")
    pg.evaluate(f"window.scrollTo(0,{top-844+120})"); pg.wait_for_timeout(800)
    pg.screenshot(path="/workspace/drafts/jeil_v6_mobile_community.png")
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(800)
    pg.screenshot(path="/workspace/drafts/jeil_v6_mobile_footer.png")
    # desktop check
    d=ctx=b.new_context(viewport={'width':1440,'height':900})
    p2=d.new_page(); p2.goto(URL, wait_until="networkidle"); p2.wait_for_timeout(2000)
    res['desktop']=p2.evaluate("""() => ({
      headerHeight: Math.round(document.getElementById('hd').getBoundingClientRect().height),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")
    pg2=p2
    p2.evaluate("window.scrollTo(0,0)"); p2.wait_for_timeout(600)
    p2.screenshot(path="/workspace/drafts/jeil_v6_desktop_hero.png")
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
print("CONSOLE_ERRORS:", json.dumps(errs, ensure_ascii=False))
print("FAILED_REQ:", json.dumps([ (u.split('/')[-1], (f or {}).get('errorText')) for u,f in failed], ensure_ascii=False))
