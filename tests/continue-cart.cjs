const {readFileSync}=require('node:fs')
const {runInNewContext}=require('node:vm')
const assert=require('node:assert/strict')
const {test}=require('node:test')
const helper=readFileSync('checkout/continue.js','utf8')
assert.ok(readFileSync('site.js','utf8').endsWith(helper))
const origin='https://simplymichigan.co'
const items=[{id:9,quantity:2,options:{Color:'Blue'}}]
const before={id:'12',cartId:'a',items:[{product:{id:9},quantity:2,options:items[0].options}]}
const after={...before,id:null,cartId:'b'}
async function scenario(fault){
 const storage=new Map(),posted=[],redirects=[],prefill=[],alerts=[]
 const note='Private hint 🔑 café\n<test> & https://example.invalid/'
 const withNote=fault.startsWith('note')
 let phase=0
 const page=async()=>{
   const cart=structuredClone(phase?after:before)
   if(fault==='changed'&&!phase)cart.items[0].quantity++
   if(fault==='stale'&&phase)cart.cartId=before.cartId
   if(fault==='option'&&phase)cart.items[0].options.Color='Yellow'
   let now=0
   const panel={style:{},setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false},remove(){},appendChild(){alerts.push(true)},focus(){}}
   const context={
     Date:{now:()=>now},document:{body:{appendChild(){}},createElement:()=>panel,querySelector:()=>({focus(){}})},
     location:{origin,pathname:phase||fault==='sameDocument'?'/products':'/products/cart',search:'',hash:phase||fault==='plain'?'':'#smi-continue='+'a'.repeat(64),replace:path=>redirects.push(path)},
     history:{replaceState(){}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>{assert.ok(!v.includes('Private hint'));storage.set(k,v)},removeItem:k=>storage.delete(k)},
     setTimeout(fn,n){if(n<25000){now+=n;queueMicrotask(fn)}},clearTimeout(){},
     Ecwid:{Cart:{get:ok=>ok(cart),setAddress(a,ok,fail){
       if(fault==='setterFailed')return fail()
       if(fault!=='hidden')cart.shippingPerson=fault==='conflict'?{street:'2 Other St'}:a
       prefill.push('address');ok()
     },setOrderComments(value,ok,fail){
       assert.equal(value,note)
       if(fault==='noteFailed')return fail()
       if(fault==='noteSwapped')cart.cartId='another'
       prefill.push('note');ok()
     },setCustomerEmail(e,ok){prefill.push('email');ok()}}},
     async fetch(url,opts){
       assert.equal(url,'https://checkout.simplymichigan.co/nmi/continue')
       assert.equal(opts.credentials,'include');assert.equal(opts.redirect,'error')
       const input=JSON.parse(opts.body)
       assert.ok(!opts.body.includes('Private hint'))
       if(!phase)assert.equal(input.notes,true)
       posted.push(input.step)
       return {ok:fault!=='denied',json:async()=>phase?{email:'example@example.invalid',address:{street:'1 Test St'},orderComments:withNote?(fault==='noteInvalid'?{}:note):undefined}:{items,challenge:'b'.repeat(64)}}
     }
   }
   context.window=context.self=context.top=context
   runInNewContext(helper,context)
   runInNewContext(helper,context)
   await new Promise(resolve=>setImmediate(resolve))
 }
 await page()
 if(redirects.length){
   assert.equal(redirects.length,1)
   if(fault==='sameDocument')assert.equal(new URL(redirects[0],origin).search,'?resume=1')
   assert.deepEqual(JSON.parse(decodeURIComponent(redirects[0].split('create=')[1])),{products:items,gotoCheckout:false})
   phase++
   await page()
 }
 assert.equal(storage.size,0)
 if(withNote){
   assert.deepEqual(posted,['start','profile'])
   assert.deepEqual(prefill,fault==='noteOk'?['address','note','email']:fault==='noteSwapped'?['address','note']:['address'])
   assert.equal(alerts.length,fault==='noteOk'?0:1)
 }else if(!fault||fault==='hidden'||fault==='sameDocument'){
   assert.deepEqual(posted,['start','profile']);assert.deepEqual(prefill,['address','email'])
   assert.equal(alerts.length,0)
 }else{
   assert.deepEqual(prefill,fault==='conflict'?['address','email']:[])
   assert.equal(alerts.length,fault==='plain'?0:1)
   assert.equal(posted.length,fault==='plain'?0:['setterFailed','conflict'].includes(fault)?2:1)
 }
}
for(const fault of ['noteOk','noteFailed','noteSwapped','noteInvalid','','sameDocument','hidden','setterFailed','conflict','plain','changed','denied','stale','option'])test('Storefront continuation '+(fault||'once'),()=>scenario(fault))
