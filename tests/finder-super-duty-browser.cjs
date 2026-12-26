// Offline only. Run with node --test tests/finder-super-duty-browser.cjs
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {chromium,webkit}=require('playwright')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../site.js'),'utf8')
const start=source.indexOf('var D={Ford:'),end=source.indexOf('SMI_DOM_RUNNER.add(init);',start)
assert.ok(start>0&&end>start)
const routes=['/','/upgrade_guide','/products/sync-2-to-sync-3-upgrades','/products/sync-3-apims']
for(const engine of [chromium,webkit])test(engine.name()+' Super Duty finder',async t=>{
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
 t.after(()=>browser.close())
 const page=await browser.newPage({serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:'<body></body>'}):r.abort())
 for(const width of [320,390,1360])for(const route of routes)await t.test(route+' at '+width,async()=>{
  await page.setViewportSize({width,height:820})
  await page.goto('https://simplymichigan.co'+route)
  await page.addScriptTag({content:source.slice(start,end)})
  const prefix=route==='/'?'sm-home-fit-':'sm-fit-'
  await page.evaluate(p=>{
   const field=(name,values=[])=>'<label><span>'+name+'</span><select id="'+p+name+'"><option value="">Select</option>'+values.map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select></label>'
   document.body.innerHTML='<form id="'+p+'form">'+field('brand',['Ford','Lincoln'])+field('model')+field('year')+field('system',['8','3','4','u'])+'<button>Find</button></form><div id="'+p+'result"></div><script id="sm-finder-catalog-data" type="application/json">'+JSON.stringify({products:[['t','K12','12-inch kit','Screen upgrade','photo.jpg']]})+'</script>'
   document.getElementById(p+'result').addEventListener('click',e=>e.preventDefault())
   window.fetch=async()=>new Response('',{status:404})
   init();init()
  },prefix)
  const pick=(k,v)=>page.selectOption('#'+prefix+k,v,{timeout:2000})
  await pick('brand','Ford')
  await pick('model','F-450')
  await pick('year','2022')
  assert.equal(await page.locator('.sm-system-picker__trigger').count(),1)
  await page.locator('.sm-system-picker__trigger').press('Enter')
  await page.locator('[data-system="4"]').press('Enter')
  await page.locator('form button:not([type])').press('Enter')
  assert.equal(await page.locator('#'+prefix+'result:visible [data-sm-finder-sku="K12"]').count(),1)
  const n=await page.evaluate(p=>{
   const get=k=>document.getElementById(p+k)
   const result=get('result')
   const check=(ok,error)=>{if(!ok)throw Error([get('year').value,get('system').value,error].join(' '))}
   function change(k,v){
    const s=get(k)
    s.value=String(v)
    check(s.value===String(v),'unavailable '+k+' '+v)
    s.dispatchEvent(new Event('change',{bubbles:true}))
    check(result.hidden,'stale result')
   }
   const captures=[]
   for(const year of [2016,2017,2018,2019,2020,2021,2022,2023]){
    change('year',year)
    const systems=Array.from(get('system').options).filter(o=>o.value&&!o.hidden&&!o.disabled).map(o=>o.value)
    check(new Set(systems).size===systems.length,'duplicate options')
    if(year>=2017&&year<=2022)check(systems.includes('3')&&systems.includes('4'),'missing Sync 3 path')
    if(year===2022)check(systems.includes('s412'),'missing Sync 4 path')
    for(const system of systems){
     change('system',system)
     get('form').requestSubmit()
     const cards=[...result.querySelectorAll('a')].filter(a=>a.href===U.t)
     const fits=year>=2017&&year<=2022&&(system==='3'||system==='4')
     check(cards.length===Number(fits),'wrong kit shown')
     if(!fits)continue
     check(!result.hidden,'hidden match')
     if(system==='4')check(result.textContent.includes('FORScan'),'missing conversion requirement')
     cards[0].click()
     const h=saved()
     check(h&&h.target===new URL(U.t).pathname&&h.model==='F-450'&&h.year===year&&h.system===system,'wrong handoff')
     captures.push(h)
     sessionStorage.removeItem(HKEY)
    }
   }
   change('year',2022)
   change('system','s412')
   change('year',2019)
   check(!get('system').value,'stale Sync 4 path')
   change('model','F-250')
   check(!get('year').value&&get('system').disabled,'stale model state')
   const box=document.createElement('div')
   box.className='details-product-options'
   document.body.append(box)
   history.replaceState({},'',new URL(U.t).pathname)
   for(const h of captures){
    delete box.dataset.smPrefilled
    box.innerHTML=['Model Year','Truck Model','Choose Your Upgrade Path'].map(label=>'<div class="details-product-option"><label>'+label+'</label><select aria-label="'+label+'"><option>Please choose</option></select></div>').join('')
    const [yr,model,path]=box.querySelectorAll('select')
    for(let y=2015;y<=2022;y++)yr.add(new Option(String(y)))
    for(const m of ['Ford F-150','Ford F-250','Ford F-350','Ford F-450','Ford F-550'])model.add(new Option(m))
    const eight='Sync 3 (8") → Sync 3 (12")'
    path.add(new Option(eight))
    for(const s of ['Sync 2 (8")','Sync 3 (4")'])for(const nav of ['without','with'])path.add(new Option(s+' → Sync 3 (12") '+nav+' Factory Navigation'))
    applyPrefill(h,box)
    check(yr.value===String(h.year)&&model.value==='Ford F-450','incorrect native options')
    check(path.value===(h.system==='4'?'Please choose':eight),'assumed navigation or wrong upgrade path')
    check(box.querySelectorAll('.sm-prefill-notice').length===1,'missing confirmation')
    path.selectedIndex=5
    applyPrefill(h,box)
    check(path.selectedIndex===5,'customer edit overwritten')
   }
   return captures.length
  },prefix)
  assert.equal(n,12)
  if(width===320){
   await page.addStyleTag({path:require('node:path').join(__dirname,'../site.css')})
   const overflows=await page.evaluate(home=>{
    // 122 px is one card in the two-column mobile home finder at 320 px.
    const section=document.createElement('section')
    section.id=home?'sm-home-fit-checker':'sm-fit-checker'
    section.style.fontFamily='Arial, sans-serif'
    section.innerHTML='<div style="width:122px">'+finderCards([['Screen',U.t]],home)+'</div>'
    document.body.replaceChildren(section)
    const row=section.querySelector('[data-sm-finder-sku="K12"] .sm-finder-bottom')
    const measure=()=>row.scrollWidth-row.clientWidth
    const values=[measure()]
    for(const value of [null,799,1299.99]){
     finderUpdatePrice(U.t,value)
     values.push(measure())
    }
    return values
   },route==='/')
   assert.deepEqual(overflows,[0,0,0,0])
  }
  assert.deepEqual(errors,[])
 })
})
