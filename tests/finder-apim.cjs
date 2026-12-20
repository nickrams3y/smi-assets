// Offline: run with node --test tests/finder-apim.cjs. Exercise the real finder,
// handoff storage and Ecwid select changes without any network or cart actions.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../site.js'),'utf8');
const start=source.indexOf('var D={Ford:'),end=source.indexOf('SMI_DOM_RUNNER.add(init);',start);
assert(start>0&&end>start);
const cases=[
 ['Ford','Bronco Sport',2021,2024,'8'],
 ['Ford','Maverick',2022,2024,'8'],
 ['Ford','Transit Connect',2016,2023,'6.5'],
 ['Ford','Expedition MAX',2018,2021,'8'],
 ['Lincoln','Continental',2017,2020,'8'],
 ['Lincoln','Corsair',2020,2022,'8'],
 ['Lincoln','Nautilus',2019,2020,'8'],
 ['Ford','Edge',2011,2020,'8'],
 ['Ford','Explorer',2011,2024,'8'],
 ['Lincoln','Navigator',2015,2021,'8']
];
for(const engine of [chromium,webkit])test(engine.name()+' APIM selection',async t=>{
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:320,height:780}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:'<body></body>'}):r.abort());
 for(const route of ['/','/upgrade_guide','/products/sync-2-to-sync-3-upgrades','/products/sync-3-apims']){
  await t.test(route,async()=>{
   await page.goto('https://simplymichigan.co'+route);
   await page.addScriptTag({content:source.slice(start,end)});
   const count=await page.evaluate(({cases,route})=>{
    const prefix=route==='/'?'sm-home-fit-':'sm-fit-';
    const field=(key,values)=>'<label><span>'+key+'</span><select id="'+prefix+key+'"><option value="">Select</option>'+values.map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select></label>';
    document.body.innerHTML='<form id="'+prefix+'form">'+field('brand',['Ford','Lincoln'])+field('model',[])+field('year',[])+field('system',['8','3','4','u'])+'<button>Find</button></form><div id="'+prefix+'result"></div><script id="sm-finder-catalog-data" type="application/json">'+JSON.stringify({products:['an','ax','hub'].map(k=>[k,k,k,k,'photo.jpg'])})+'</script>';
    // Prices are covered separately by sync4-finder. Keep these checks synchronous.
    window.fetch=async()=>new Response('',{status:404});
    init();init();
    const el=k=>document.getElementById(prefix+k);
    const pick=(s,v)=>{s.value=String(v);s.dispatchEvent(new Event('change',{bubbles:true}))};
    const options=s=>Array.from(s.options).filter(o=>o.value&&!o.disabled&&!o.hidden).map(o=>o.value);
    const years=(lo,hi)=>Array.from({length:hi-lo+1},(_,n)=>String(lo+n));
    const result=el('result');
    const handoffs=[];
    let context='';
    const check=(ok,n)=>{if(!ok)throw Error(context+' '+n)};
    const box=document.createElement('div');
    box.className='details-product-options';
    document.body.append(box);
    function product(){
     delete box.dataset.smPrefilled;
     box.innerHTML=['Model','Model Year'].map(label=>'<div class="details-product-option"><label>'+label+'</label><select aria-label="'+label+'"><option value="">Please choose</option></select></div>').join('');
     const [model,year]=box.querySelectorAll('select');
     for(const [make,name] of cases)model.add(new Option(make+' '+name));
     for(const y of years(2011,2025))year.add(new Option(y));
     return [model,year]
    }
    result.addEventListener('click',e=>e.preventDefault());
    function submit(system){
     pick(el('system'),system);
     check(result.hidden,'stale recommendations');
     el('form').requestSubmit();
     return [...result.querySelectorAll('a')].map(a=>a.href)
    }
    for(const [make,name,lo,hi,size] of cases){
     context=make+' '+name;
     pick(el('brand'),make);pick(el('model'),name);
     check(options(el('year')).join()===years(lo,name==='Expedition MAX'?2024:hi).join(),'finder bounds');
     for(const year of years(lo,hi)){
      context=make+' '+name+' '+year;
      pick(el('year'),year);
      const sys=el('system'),portrait=name==='Explorer'&&+year>=2020;
      const expected=name==='Navigator'&&+year>=2018?'10':size;
      check(sys.querySelector('[value="3"]').textContent.startsWith(expected+'" Sync 3'),'screen size');
      check(options(sys).includes('3portrait')===portrait,'portrait years');
      check(options(sys).includes('baseAudio')===(name==='Maverick'),'base audio');
      if(name==='Maverick')check(submit('baseAudio').join()===U.c,'base radio sold an APIM');
      check(submit('u').join()===U.c,'unknown');
      for(const system of portrait?['3','3portrait']:['3']){
       const links=submit(system);
       check(links.includes(U.an)&&links.includes(U.ax),'both APIMs');
       if(system==='3portrait'||expected!=='8'||['Maverick','Bronco Sport','Continental','Corsair','Nautilus'].includes(name))check(links.join()===[U.an,U.ax].join(),'extra products');
       if(name==='Expedition MAX')check(links.includes(U.exp12),'missing existing upgrade');
       for(const url of [U.an,U.ax]){
        result.querySelector('a[href="'+url+'"]').click();
        const h=saved();
        check(h&&h.target===new URL(url).pathname,'link destination');
        handoffs.push({h,make,name,year,lo,hi});
        sessionStorage.removeItem(HKEY);
       }
      }
     }
    }
    pick(el('brand'),'Ford');pick(el('model'),'Explorer');pick(el('year'),2020);pick(el('system'),'3portrait');pick(el('year'),2019);
    check(!el('system').value,'portrait selection retained');
    pick(el('model'),'Expedition MAX');pick(el('year'),2022);
    check(!options(el('system')).includes('3')&&options(el('system')).includes('s412'),'MAX SYNC 4');
    // Switch to each product once, then replay all the captured handoffs for it.
    for(const url of [U.ax,U.an]){
     history.replaceState({},'',new URL(url).pathname);
     for(const {h,make,name,year,lo,hi} of handoffs){
      if(h.target!==location.pathname)continue;
      context=make+' '+name+' '+year;
      const [model,yr]=product();
      applyPrefill(h,box);
      check(model.value===make+' '+name&&yr.value===year,'native prefill');
      check(options(yr).join()===years(lo,hi).join(),'order bounds');
      check(box.querySelector('.sm-prefill-notice'),'missing notice');
      pick(model,name==='Nautilus'?'Ford Bronco Sport':'Lincoln Nautilus');
      check(!box.querySelector('.sm-prefill-notice'),'stale notice');
      check(yr.value===(options(yr).includes(year)?year:''),'changed model');
     }
    }
    const [m,y]=product();m.querySelectorAll('option')[1].remove();
    applyPrefill({make:'Ford',model:'Bronco Sport',year:2022,system:'3',target:location.pathname},box);
    check(!box.querySelector('.sm-prefill-notice'),'partial prefill confirmation');
    return handoffs.length
   },{cases,route});
   t.diagnostic(count+' handoffs across both APIMs');
   assert.equal(count,128);
  });
 }
 assert.deepEqual(errors,[]);
});
