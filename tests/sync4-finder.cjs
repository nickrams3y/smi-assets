// Run with node --test tests/sync4-finder.cjs (Playwright, Chrome and WebKit).
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const source = require('node:fs').readFileSync(process.env.TEST_SITE || require('node:path').join(__dirname, '../site.js'), 'utf8');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert(a >= 0 && b > a);
  return source.slice(a,b);
}
const script = [
  section('var D={Ford:', '/* Product-card presentation'),
  section('var SYSTEM_IMAGE_ROOT=', 'function home()'),
  section('var finderPrices=', 'function finderCard('),
  section('function finderUpdatePrice(', 'function display('),
  section(source.includes('function sync4Years(') ? 'function sync4Years(' : 'function sync4Models(', 'function init()')
].join('\n');

for (const engine of [chromium, webkit]) {
  test(engine.name(), async t => {
    const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {});
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.route('https://example.test/**', route => route.fulfill({contentType:'text/html',body:'<body></body>'}));
    await page.goto('https://example.test/products/ford-sync-4-apim-replacement-with-navigation-8-display');
    await page.addScriptTag({content:script});
    await t.test('year changes filter both picker cards and native options', async () => {
      await page.route('**/system-selector/**', route=>route.abort());
      await page.evaluate(() => {
        document.body.innerHTML='<form><input id="fit-brand" value="Ford"><input id="fit-model" value="F-150"><input id="fit-year" value="2015"><label><select id="fit-system">'+
          ['','8','3','4','u'].map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select></label></form>';
        const select=document.querySelector('select'), refresh=visualSystemPicker(select);
        select.value='8';
        window.optionsFor=(model,year)=>{
          document.querySelector('#fit-model').value=model;
          document.querySelector('#fit-year').value=year;
          refresh();
          return [Array.from(document.querySelectorAll('[data-system]'),e=>e.dataset.system).join(' '),
            Array.from(select.options).filter(o=>!o.disabled&&!o.hidden&&o.value).map(o=>o.value).sort().join(' '),select.value];
        };
      });
      for(const [model,year,expected] of [
        ['F-150',2022,'s4non s4nav s412 s412non u'],['F-150',2024,'s412 s412non u'],
        ['F-150',2020,'3 4 u'],['F-150',2015,'8 3 4 u'],['F-250',2022,'3 4 s412 s412non u'],
        ['Transit',2023,'4 s412 s412non u'],['Escape',2023,'s4non s4nav u']
      ]) {
        assert.deepEqual(await page.evaluate(([m,y])=>optionsFor(m,y),[model,year]),
          [expected,expected.split(' ').sort().join(' '),''],model+' '+year);
      }
    });
    const product = (overrides={}) => '<script type="application/ld+json">'+JSON.stringify({
      '@type':'Product',sku:'AP4-NAV',offers:{priceCurrency:'USD',price:339},...overrides
    })+'</script>';
    const valid=product(), missing='<html><body>No metadata</body></html>';
    const cases=[
      ['valid initial response',[valid],1,true],
      ['missing Product JSON-LD recovers',[missing,valid],2,true],
      ['malformed JSON-LD recovers',['<script type="application/ld+json">{bad</script>',valid],2,true],
      ['incorrect SKU recovers',[product({sku:'OTHER'}),valid],2,true],
      ['incorrect currency recovers',[product({offers:{priceCurrency:'CAD',price:339}}),valid],2,true],
      ...[undefined,null,'','invalid'].map(price=>['invalid price '+String(price)+' recovers',[product({offers:{priceCurrency:'USD',price}}),valid],2,true]),
      ...[-1,'Infinity','NaN'].map(price=>['rejects '+price+' twice',Array(2).fill(product({offers:{priceCurrency:'USD',price}})),2,false]),
      ['both responses missing metadata',[missing,missing],2,false],
      ['timeout then success',['timeout',valid],2,true],
      ['HTTP error then success',['http',valid],2,true],
      ['body read error then success',['body-error',valid],2,true],
      ['both network requests fail',['network','network'],2,false],
      ['cached price and expiration',[valid,valid],2,true,'cache'],
      ['failed price can hydrate again',['network','network',valid],3,true,'rehydrate'],
      ['pending hydration deduplicates',[valid],1,true,'pending'],
      ['render failure does not retry',[valid],1,false,'render'],
      ['graph and offers array',[ '<script type="application/ld+json">'+JSON.stringify({'@graph':[{'@type':'Product',sku:'AP4-NAV',offers:[{priceCurrency:'USD',price:'339'}]}]})+'</script>'],1,true]
    ];
    for(const [name,responses,count,success,mode] of cases)await t.test(name,{timeout:10000},async t=>{
      const fixture=await browser.newPage();
      try {
        await fixture.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
        await fixture.goto('https://example.test/');
        await fixture.addScriptTag({content:script});
        const result=await fixture.evaluate(async ({responses,mode})=>{
          const original={fetch:window.fetch,setTimeout:window.setTimeout,clearTimeout:window.clearTimeout,now:Date.now,update:finderUpdatePrice};
          const signals=[],credentials=[],deadlines=[],timers=new Set();
          let calls=0, cachedCalls, pendingCalls, expires;
          const wait=async()=>{const end=performance.now()+2000;while(finderPriceActive||finderPriceQueue.length){if(performance.now()>end)throw Error('Queue did not settle');await new Promise(r=>original.setTimeout.call(window,r,5))}};
          document.body.innerHTML='<div id="result"><div class="sm-finder-catalog"><a href="/module?prefill=test"><span data-sm-finder-price="/module?prefill=test"></span></a></div></div>';
          const url='/module?prefill=test',root=document.querySelector('#result');
          window.FINDER_CATALOG={[url]:{sku:'AP4-NAV'}};
          finderPrices={};finderPriceQueue=[];finderPriceActive=0;
          window.setTimeout=(fn,ms)=>{deadlines.push(ms);const id=original.setTimeout.call(window,()=>{timers.delete(id);fn()},responses[calls]==='timeout'?20:ms);timers.add(id);return id};
          window.clearTimeout=id=>{timers.delete(id);original.clearTimeout.call(window,id)};
          window.fetch=async (_,options)=>{
            signals.push(options.signal);credentials.push(options.credentials);
            const response=responses[calls++];
            if(response==='timeout')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('Timeout')),{once:true}));
            if(response==='network')throw Error('Offline');
            if(response==='body-error')return {ok:true,text:async()=>{throw Error('Body read failed')}};
            return new Response(response,{status:response==='http'?503:200});
          };
          try {
            if(mode==='render'){let once=true;finderUpdatePrice=(...args)=>{if(once){once=false;throw Error('Rendering failed')}return original.update(...args)}}
            finderHydrate(root);
            if(mode==='pending'){finderHydrate(root);pendingCalls=calls}
            await wait();
            if(mode==='cache'){
              expires=finderPrices[url].expires-original.now();
              finderHydrate(root);await wait();cachedCalls=calls;
              Date.now=()=>original.now()+300001;
              finderHydrate(root);await wait();
            }
            if(mode==='rehydrate'){if(url in finderPrices)throw Error('Failure was cached');finderHydrate(root);await wait()}
            return {text:root.querySelector('span').textContent,href:root.querySelector('a').getAttribute('href'),calls,
              cached:finderPrices[url]||null,signals:signals.map(s=>s.aborted),uniqueSignals:new Set(signals).size,
              credentials,deadlines,timers:timers.size,active:finderPriceActive,queued:finderPriceQueue.length,cachedCalls,pendingCalls,expires};
          } finally {
            for(const id of timers)original.clearTimeout.call(window,id);
            window.fetch=original.fetch;window.setTimeout=original.setTimeout;window.clearTimeout=original.clearTimeout;Date.now=original.now;finderUpdatePrice=original.update;
            finderPrices={};finderPriceQueue=[];finderPriceActive=0;
          }
        },{responses,mode});
        if(name==='missing Product JSON-LD recovers')t.diagnostic(JSON.stringify(result));
        assert.equal(result.calls,count);
        assert.equal(result.text,success?'$339.00':'View current price');
        assert.equal(result.href,'/module?prefill=test');
        assert.equal(result.cached?.price??null,success?339:null);
        assert.equal(result.uniqueSignals,count);
        assert.deepEqual(result.credentials,Array(count).fill('omit'));
        assert.equal(result.timers,0);assert.equal(result.active,0);assert.equal(result.queued,0);
        assert.deepEqual(result.deadlines,mode==='cache'?[12000,12000]:mode==='rehydrate'?[12000,20000,12000]:count===2?[12000,20000]:[12000]);
        assert.deepEqual(result.signals,Array.from({length:count},(_,i)=>responses[i]==='timeout'));
        if(mode==='cache'){assert.equal(result.cachedCalls,1);assert(result.expires>298000&&result.expires<=300000)}
        if(mode==='pending')assert.equal(result.pendingCalls,1);
      } finally {await fixture.close()}
    });
    await t.test('retry retains its queue slot and failure allows queued products to finish',{timeout:10000},async()=>{
      const fixture=await browser.newPage();
      try {
        await fixture.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
        await fixture.goto('https://example.test/');await fixture.addScriptTag({content:script});
        const result=await fixture.evaluate(async ({valid,missing})=>{
          const original=window.fetch,requests=[],counts={},states=[];let active=0,max=0;
          window.FINDER_CATALOG={};finderPrices={};finderPriceQueue=[];finderPriceActive=0;
          document.body.innerHTML='<div id="result"><div class="sm-finder-catalog">'+['/a','/b','/c'].map(url=>{FINDER_CATALOG[url]={sku:'AP4-NAV'};return '<span data-sm-finder-price="'+url+'"></span>'}).join('')+'</div></div>';
          window.fetch=(url,options)=>{active++;max=Math.max(max,active);counts[url]=(counts[url]||0)+1;return new Promise(resolve=>requests.push({url,signal:options.signal,finish:body=>{active--;resolve(new Response(body))}}))};
          const wait=async predicate=>{const end=performance.now()+2000;while(!predicate()){if(performance.now()>end)throw Error('Queue stalled');await new Promise(r=>setTimeout(r,5))}};
          try {
            finderHydrate(document.querySelector('#result'));
            states.push([requests.length,finderPriceActive,finderPriceQueue.length]);
            requests[0].finish(missing);await wait(()=>requests.length===3||finderPriceActive<2);
            states.push([requests.map(r=>r.url).join(','),finderPriceActive,finderPriceQueue.length]);
            if(requests[2]?.url!=='/a')throw Error('Retry released its slot before completion');
            requests[2].finish(missing);await wait(()=>requests.length===4);
            states.push([requests[3].url,finderPriceActive,finderPriceQueue.length]);
            requests[1].finish(valid);requests[3].finish(valid);await wait(()=>finderPriceActive===0);
            return {states,max,counts,text:Array.from(document.querySelectorAll('span'),e=>e.textContent),cached:Object.keys(finderPrices).sort(),queued:finderPriceQueue.length,aborted:requests.some(r=>r.signal.aborted)};
          } finally {window.fetch=original;finderPrices={};finderPriceQueue=[];finderPriceActive=0}
        },{valid,missing});
        assert.deepEqual(result,{states:[[2,2,1],['/a,/b,/a',2,1],['/c',2,0]],max:2,counts:{'/a':2,'/b':1,'/c':1},text:['View current price','$339.00','$339.00'],cached:['/b','/c'],queued:0,aborted:false});
      } finally {await fixture.close()}
    });
    await t.test('switching models clears only incompatible years and restores native choices', async () => {
      await page.evaluate(html=>{document.body.innerHTML=html},'<div class="details-product-options"><select aria-label="Model"><option>Ford Bronco</option><option>Ford Escape</option><option>Other</option></select><select aria-label="Model Year"><option>Please choose</option>'+[2021,2022,2023,2024,2025,2026,2027].map(y=>'<option>'+y+'</option>').join('')+'</select></div>');
      await page.evaluate(()=>sync4Models());
      const model=page.locator('[aria-label="Model"]'), year=page.locator('[aria-label="Model Year"]');
      const years=()=>year.locator('option:not([disabled]):not([hidden])').allTextContents();
      assert.deepEqual(await years(),['Please choose','2021','2022','2023']);
      await year.selectOption('2021');
      await model.selectOption('Ford Escape');
      assert.equal(await year.inputValue(),'Please choose');
      assert.deepEqual(await years(),['Please choose','2023','2024','2025','2026']);
      await year.selectOption('2023');
      await model.selectOption('Ford Bronco');
      assert.equal(await year.inputValue(),'2023');
      await model.selectOption('Other');
      assert.equal((await years()).length,8);
    });
  });
}
