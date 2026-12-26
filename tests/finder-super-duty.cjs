'use strict'
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const source = fs.readFileSync(process.argv[2] || path.join(__dirname,'../site.js'),'utf8')
const tables = source.slice(source.indexOf('var D={Ford:'), source.indexOf('/* Product-card presentation'))
const helpers = source.slice(source.indexOf('function display(a,v)'), source.indexOf('var HKEY='))
const homeHelper = source.match(/ function has12\(k,v\)\{[^\n]+/)[0]
const handlers = [...source.matchAll(/f\.addEventListener\("submit",function\(e\)\{([\s\S]*?)\n \}\);/g)]
assert.equal(handlers.length,2)
const errors=[]
let count=0
for(const route of ['home','guide','upgrades','apims']){
  const ctx={b:{value:'Ford'},m:{},y:{},s:{},isApim:route==='apims'}
  vm.createContext(ctx)
  vm.runInContext(tables+helpers+'\n'+homeHelper+
    '\nvar V=F;function base(){return F[b.value][m.value]} function key(){return m.value}',ctx)
  const submit=vm.runInContext('(function(e){'+handlers[route==='home'?0:1][1]+'})',ctx)
  const get=(model,year,system)=>{
    let links
    ctx.m.value=model
    ctx.y.value=String(year)
    ctx.s.value=system
    ctx.show=(title,copy,items)=>{links=(items||[]).map(x=>x[1])}
    submit({preventDefault(){}})
    return links
  }
  for(let year=2016;year<=2023;year++){
    for(const system of ['3','4','8','u','s4non','s4nav','s412','s412non','']){
      const label=[route,year,system].join(' ')
      const links=get('F-450',year,system)
      const fits=year>=2017&&year<=2022&&['3','4'].includes(system)
      if(links.filter(x=>x===ctx.U.t).length!==Number(fits))errors.push(label)
      assert.equal(links.includes(ctx.U.sd1719),year>=2017&&year<=2019&&system==='4',label)
      assert.ok(!links.includes(ctx.U.sd4)&&!links.includes(ctx.U.lite)&&!links.includes(ctx.U.exp12),label)
      if(fits&&system==='3')assert.ok(links.includes(ctx.U.an)&&links.includes(ctx.U.ax),label)
      if(fits&&system==='4'){
        assert.ok(links.includes(ctx.U.c),label)
        assert.equal(links.includes(ctx.U.g),year>=2020,label)
        assert.equal(links.includes(ctx.P+'sync-2-to-sync-3-upgrades'),route==='apims'&&year>=2020,label)
      }
      if(year===2022&&system==='s412')assert.deepEqual([...links],[ctx.U.s412])
      count++
    }
  }
  for(const model of ['F-250','F-350']){
    assert.ok(get(model,2019,'4').includes(ctx.U.sd1719))
    assert.ok(get(model,2022,'4').includes(ctx.U.sd4))
    assert.equal(get(model,2022,'3').includes(ctx.U.t),route==='home')
  }
  assert.ok(!get('F-150',2022,'3').includes(ctx.U.t))
  assert.ok(!get('F-450',2022,'').length)
}
assert.equal(errors.length,0,'K12 mismatches: '+errors.length+' '+errors.slice(0,6).join(', '))
console.log(count+' F-450 model year and system checks across four finders plus neighboring models passed')
