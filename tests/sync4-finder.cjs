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
  section('var sync4Ranges=', 'function legacyFits').replace('var legacyFord=finderVehicles(A).Ford;', ''),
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
