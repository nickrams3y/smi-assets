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
  section('function finderUpdatePrice(', 'function finderHydrate('),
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
    await t.test('timeout retries with a fresh signal and returns the verified USD price', async () => {
      const result = await page.evaluate(async () => {
        document.body.innerHTML='<span data-sm-finder-price="/module"></span>';
        window.FINDER_CATALOG={'/module':{sku:'AP4-NAV'}};
        const signals=[], deadlines=[], later=window.setTimeout;
        window.setTimeout=(fn,ms)=>{ deadlines.push(ms); return later(fn, 25) };
        window.fetch=(_, {signal})=>{
          signals.push(signal);
          if(signals.length===1)return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
          return Promise.resolve(new Response('<script type="application/ld+json">{"@type":"Product","sku":"AP4-NAV","offers":{"priceCurrency":"USD","price":"339"}}</script>'));
        };
        finderPriceQueue.push('/module');
        finderRunPrices();
        while(finderPriceActive)await new Promise(resolve=>later(resolve,10));
        window.setTimeout=later;
        return [document.body.innerText, signals.map(s=>s.aborted),deadlines];
      });
      assert.deepEqual(result,['$339.00',[true,false],[12000,20000]]);
    });
    await t.test('two failures keep the product link and do not cache a missing price', async () => {
      const result = await page.evaluate(async () => {
        document.body.innerHTML='<a href="/module"><span data-sm-finder-price="/module"></span></a>';
        let calls=0;
        window.fetch=async()=>{calls++;throw new Error('Offline')};
        finderPrices['/module']={pending:true};
        finderPriceQueue.push('/module');
        finderRunPrices();
        while(finderPriceActive)await new Promise(resolve=>setTimeout(resolve,10));
        return [document.body.innerText,document.querySelector('a').pathname,calls,'/module' in finderPrices];
      });
      assert.deepEqual(result,['View current price','/module',2,false]);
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
