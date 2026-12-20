// Offline checks for Ecwid hydration, repeated renders and product switching.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const source=fs.readFileSync(path.join(__dirname,'../site.js'),'utf8');
const section=source.slice(source.indexOf('SMI_DOM_RUNNER.add(function productPanels'),source.indexOf('/* Interactions for content authored'));
const templates={
  rich:'<div data-sm-content-version="sample"><p>Paper</p><div class="sm-compact-highlights">Bright</div><ul><li>Recycled</li></ul><details class="sm-order-card"><summary>Delivery</summary>Local</details><h2>Sheets</h2><p>Twenty</p><iframe title="Guide"></iframe></div><h2>More</h2><p>Extra</p><dialog>Details</dialog>',
  simple:'<div class="sm-basic"><p>Ink</p><div class="sm-basic-panel">Blue</div></div>',
  empty:''
};
for(const engine of [chromium,webkit])test(engine.name()+' product cards',async t=>{
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 t.after(()=>b.close());
 const p=await b.newPage({offline:true});
 await p.setContent('<div id="ec-instantsite"><div class="ec-store__product-page"><div class="product-details__general-info"><div class="product-details-module__title">Product Details</div><div id="productDescription"></div></div><div class="details-product-options"><div class="details-product-option"><div class="form-control--select"><select><option>Choose</option><option>Long label for a type of paper with a large number of print finishes and additional options</option></select></div></div></div></div></div>');
 await p.addStyleTag({path:path.join(__dirname,'../site.css')});
 await p.evaluate(()=>{window.SMI_DOM_RUNNER={add(fn){window.decorate=fn},ready(){return window.ready}}});
 await p.addScriptTag({content:section});
 for(const width of [1440,320]){
  await p.setViewportSize({width,height:810});
  for(const kind of ['simple','rich','empty','rich','simple','empty']){
   const checks=await p.evaluate(markup=>{
    const d=document.getElementById('productDescription'),sel=document.querySelector('select');
    d.innerHTML=markup;
    sel.selectedIndex=1;sel.focus();
    const original=d.innerHTML,copy=d.textContent,children=[...d.querySelectorAll('*')];
    const fixed=children.filter(e=>e.matches('iframe,dialog,details')).map(e=>[e,e.parentElement]);
    window.ready=false;window.decorate();
    const delayed=original===d.innerHTML;
    window.ready=true;window.decorate();const once=d.innerHTML;window.decorate();
    return [delayed,once===d.innerHTML,copy===d.textContent,children.every(e=>d.contains(e)),fixed.every(([e,parent])=>e.parentElement===parent),sel===document.activeElement,sel.selectedIndex,d.querySelectorAll('.sm-description-panel').length,document.documentElement.scrollWidth-innerWidth];
   },templates[kind]);
   assert.deepEqual(checks,[true,true,true,true,true,true,1,kind==='rich'?3:0,0],kind+' at '+width);
   if(kind==='rich'){
    await p.locator('summary').focus();await p.keyboard.press('Enter');
    assert(await p.evaluate(()=>{window.decorate();return document.querySelector('details').open&&document.activeElement.matches('summary')}));
   }
  }
 }
});
