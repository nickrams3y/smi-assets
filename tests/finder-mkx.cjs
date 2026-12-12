const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = fs.readFileSync(process.argv[2] || path.join(__dirname, '../site.js'), 'utf8');
// Execute the production tables and recommendation handlers, with only UI rendering stubbed.
const tables = source.slice(source.indexOf('var D={Ford:'), source.indexOf('/* Product-card presentation'));
const helpers = source.slice(source.indexOf('function display(a,v)'), source.indexOf('var HKEY='));
const handlers = [...source.matchAll(/f\.addEventListener\("submit",function\(e\)\{([\s\S]*?)\n \}\);/g)];
assert.equal(handlers.length, 2);
let checks = 0;
for (const route of ['home', 'guide', 'upgrades', 'apims']) {
 for (const [model,year,system,expected] of [
  ['Expedition MAX',2021,'4','lite'],['Expedition MAX',2022,'s412','s412'],
  ['Expedition',2024,'s412non','c'],['Expedition MAX',2025,'s412','c'],
  ['F-150',2021,'s4non','s4non'],['F-150',2023,'s4nav','s4nav'],['F-150',2024,'s4nav','c'],
  ['F-150 Lightning',2025,'s412','s412'],['F-150 Lightning',2025,'3','c'],
  ['F-250',2022,'s4nav','c'],['F-350',2022,'s412','s412'],['F-450',2023,'s4non','s4non'],
  ['E-Transit',2026,'s412','s412'],['Transit',2022,'s412','s412'],
  ['Escape',2023,'s412','c'],['Escape',2026,'s4nav','s4nav'],
  ['Bronco',2023,'s4non','s4non'],['Bronco',2024,'s4non','c'],['Bronco',2026,'s412','s412']
 ]) {
  let urls;
  const context={b:{value:'Ford'},m:{value:model},y:{value:String(year)},s:{value:system},
   isApim:route==='apims',key:()=>model,show:(title,description,links)=>{urls=links.map(x=>x[1])}};
  vm.createContext(context);
  vm.runInContext(tables+helpers+'\nvar V=F;function base(){return F[b.value][m.value]}',context);
  vm.runInContext('(function(e){'+handlers[route==='home'?0:1][1]+'})({preventDefault(){}})',context);
  assert.ok(context.U[expected] && urls[0]===context.U[expected],route+' '+model+' '+year+' '+system);
  if(expected!=='lite')assert.equal(urls.length,1);
  checks++;
 }
 for (const model of ['Expedition','Expedition MAX']) {
  for (const year of [2017,2018,2019,2020,2021,2022]) {
   for (const system of ['3','4','8','u','s412']) {
    let urls;
    const context={b:{value:'Ford'},m:{value:model},y:{value:String(year)},s:{value:system},
     isApim:route==='apims',key:()=>model,has12:()=>false,
     show:(title,description,links)=>{urls=links.map(x=>x[1])}};
    vm.createContext(context);
    vm.runInContext(tables+helpers+'\nvar V=F;function base(){return F[b.value][m.value]}',context);
    vm.runInContext('(function(e){'+handlers[route==='home'?0:1][1]+'})({preventDefault(){}})',context);
    const eligible=system==='3' && year>=2018 && year<=2021;
    const url=context.P+'2018-2021-ford-expedition-sync-3-8-to-12-oem-style-screen-upgrade-kit';
    assert.equal(urls.filter(x=>x===url).length,Number(eligible),[route,model,year,system].join(' '));
    assert.ok(!urls.includes(context.U.t),'Never recommend the truck kit for an Expedition');
    if(eligible)assert.ok(urls.includes(context.U.an)&&urls.includes(context.U.ax));
    if(system==='4'&&year>=2018&&year<=2021)assert.equal(urls[0],context.U.lite);
    checks++;
   }
  }
 }
 for (const [make, model, year] of [['Lincoln','MKX',2015],['Lincoln','MKX',2016],['Lincoln','MKX',2017],['Ford','Fusion',2016],['Lincoln','MKZ',2016], ...Array.from({length:9}, (_,i)=>['Ford','Mustang',2015+i])]) {
  for (const system of (model==='Mustang'?['4','8','3','u']:['8','3','u'])) {
   let result;
   const context = { b:{value:make},m:{value:model},y:{value:String(year)},s:{value:system},
    isApim:route==='apims',key:()=>model,has12:()=>false,
    show:(title,description,links)=>{result={title,description,links:links||[]}} };
   vm.createContext(context);
   vm.runInContext(tables + helpers + '\nvar V=F;function base(){return F[b.value][m.value]}', context);
   vm.runInContext('(function(e){'+handlers[route==='home'?0:1][1]+'})({preventDefault(){}})',context);
   assert.ok(result, `${route} ${model} ${year} ${system}`);
   const urls = result.links.map(x=>x[1]);
   if(model==='Mustang'){
    const early = system==='4' && year<=2018;
    const late = system==='4' && year>=2019 && year<=2022;
    assert.equal(urls.includes(context.P+'2015-2018-mustang-4-to-8-complete-sync-3-upgrade-kit'),early);
    assert.equal(urls.includes(context.U.m4),late);
    if(system==='4')assert.equal(urls.includes(context.U.lite),year>=2019);
    if(early)assert.equal(urls.length,1);
   } else if(system==='8' && year<=2016){
    assert.ok(urls.includes(context.U.n) && urls.includes(context.U.y), 'Sync 2 needs both complete kits');
    assert.ok(!urls.includes(context.U.an) && !urls.includes(context.U.ax), 'APIM alone cannot upgrade Sync 2');
    if(model==='MKX' && route!=='apims')assert.match(result.description,/recessed display/);
   } else if(system==='3'){
    assert.ok(urls.includes(context.U.an) && urls.includes(context.U.ax), 'Sync 3 keeps APIM replacement choices');
    assert.ok(!urls.includes(context.U.n) && !urls.includes(context.U.y), 'Sync 3 must not receive a Sync 2 conversion');
    if(model==='MKX' && route!=='apims')assert.ok(urls.includes(context.U.dr));
   } else {
    assert.ok(urls.includes(context.U.c), 'Uncertain systems or unsupported Sync 2 years need verification');
    assert.ok(!urls.includes(context.U.n));
   }
   checks++;
  }
 }
}
console.log(`${checks} recommendation cases passed across all four finder locations.`);
