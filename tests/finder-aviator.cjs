// Run offline with node --test tests/finder-aviator.cjs. No requests leave the browser.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const source = require('node:fs').readFileSync(require('node:path').join(__dirname,'../site.js'),'utf8');
const start=source.indexOf('var D={Ford:'), end=source.indexOf('SMI_DOM_RUNNER.add(init);',start);
assert(start>0 && end>start);
const script=source.slice(start,end)+'\ninit();init();';
const years=['2020','2021','2022','2023','2024'];
const products=['with','without'].map(s=>'/products/ford-lincoln-sync-3-apim-replacement-'+s+'-navigation');
const catalog={products:['an','ax','hub'].map(key=>[key,key,key,key,'photo.jpg'])};
const options=values=>values.map(v=>'<option value="'+v+'">'+v+'</option>').join('');
const product='<div class="details-product-options">'+[
 ['Model',['Please choose','Lincoln Aviator','Lincoln MKC']],
 ['Model Year',['Please choose','2011 (converted only)','2019',...years,'2025']]
].map(([label,values])=>'<div class="details-product-option"><label>'+label+'</label><select aria-label="'+label+'">'+options(values)+'</select></div>').join('')+'</div>';
function finder(prefix){
 const field=(name,values=[])=>'<label><span>'+name+'</span><select id="'+prefix+name+'"><option value="">Select</option>'+options(values)+'</select></label>';
 return '<form id="'+prefix+'form">'+field('brand',['Lincoln','Ford'])+field('model')+field('year')+field('system',['8','3','4','u'])+
 '<button type="submit">Find</button></form><div hidden id="'+prefix+'result"></div><script type="application/json" id="sm-finder-catalog-data">'+JSON.stringify(catalog)+'</script>';
}
for(const engine of [chromium,webkit])test(engine.name()+' Aviator',async t=>{
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(4500);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  if(r.request().resourceType()!=='document')return r.abort();
  const path=new URL(r.request().url()).pathname;
  return r.fulfill({contentType:'text/html',body:products.includes(path)?product:finder(path==='/'?'sm-home-fit-':'sm-fit-')});
 });
 const enabled=sel=>sel.locator('option:not([disabled]):not([hidden])').allTextContents();
 for(const path of ['/','/upgrade_guide','/products/sync-2-to-sync-3-upgrades','/products/sync-3-apims']){
  await t.test(path,async()=>{
   const field=name=>page.locator((path==='/'?'#sm-home-fit-':'#sm-fit-')+name);
   const result=field('result'), model=page.getByLabel('Model',{exact:true}), year=page.getByLabel('Model Year',{exact:true});
   for(const [idx,y] of ['2020','2024'].entries()){
    await page.goto('https://simplymichigan.co'+path);
    await page.addScriptTag({content:script});
    await field('brand').selectOption('Lincoln');
    await field('model').selectOption('Aviator');
    assert.deepEqual((await enabled(field('year'))).slice(1),years);
    await field('year').selectOption(y);
    assert.deepEqual((await enabled(field('system'))).slice(1),['10.1" Sync 3 (touch screen)','u']);
    const trigger=page.locator('.sm-system-picker__trigger');
    await trigger.press('Enter');
    assert.deepEqual(await page.getByRole('radio').locator('strong').allTextContents(),['10.1" Sync 3','Not sure']);
    await page.locator('[data-system="3"]').press('Enter');
    const submit=page.getByRole('button',{name:'Find',exact:true});
    await submit.click();
    const paths=()=>result.locator('a').evaluateAll(links=>links.map(a=>new URL(a.href).pathname));
    assert.deepEqual(await paths(),products);
    await trigger.click();
    await page.locator('[data-system="u"]').click();
    assert(await result.isHidden());
    await submit.click();
    assert.deepEqual(await paths(),['/contact-us']);
    await field('model').selectOption('MKC');
    assert(await result.isHidden());
    await field('year').selectOption('2019');
    assert.match((await enabled(field('system')))[1],/^8" Sync 3/);
    await field('model').selectOption('Aviator');
    await field('year').selectOption(y);
    await trigger.click();
    await page.locator('[data-system="3"]').click();
    await submit.click();
    await result.locator('a').nth(idx).click();
    await page.waitForURL('**'+products[idx]);
    await page.addScriptTag({content:script});
    await page.locator('.sm-prefill-notice').waitFor();
    assert.equal(await model.inputValue(),'Lincoln Aviator');
    assert.equal(await year.inputValue(),y);
    assert.deepEqual((await enabled(year)).slice(1),years);
    if(idx===0){
     await year.selectOption('2021');
     assert.equal(await page.locator('.sm-prefill-notice').count(),0);
    }
    await model.selectOption('Lincoln MKC');
    await page.evaluate(()=>init());
    assert.equal(await page.locator('.sm-prefill-notice').count(),0);
    assert.equal(await year.inputValue(),idx===0?'2021':y);
    await year.selectOption('2019');
    await model.selectOption('Lincoln Aviator');
    assert.equal(await year.inputValue(),'Please choose');
    assert.deepEqual((await enabled(year)).slice(1),years);
   }
  });
 }
 assert.deepEqual(errors,[]);
});
