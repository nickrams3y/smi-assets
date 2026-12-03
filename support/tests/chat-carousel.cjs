// BROWSER=chromium|webkit node --test support/tests/chat-carousel.cjs
// CHROME_CHANNEL=chrome uses installed Chrome; omit for Playwright Chromium.
// All requests are intercepted. CHAT_WIDGET_SCRIPT supports a before/after replay.
const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),playwright=require('playwright');
const engine=process.env.BROWSER||'webkit';
const script=process.env.CHAT_WIDGET_SCRIPT||path.join(__dirname,'../chat-widget.js');
const shop='https://simplymichigan.co',worker='https://simply-michigan-support.s98wfrdp7b.workers.dev';
const chat=fs.readFileSync(path.join(__dirname,'fixtures/chat-draft.html'),'utf8');
const questions=['My vehicle came with factory navigation. Do I need to keep it?','Are your APIM modules preprogrammed?','Will I keep my vehicle’s existing features after the upgrade?','Which Sync upgrade kit fits my vehicle?','Do I need factory navigation to use Google Maps?','Will my factory backup camera still work after the upgrade?','Do I need FORScan to install my upgrade?','How long will my order take to ship?'];
let browser;
before(async()=>{browser=await playwright[engine].launch(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
after(async()=>browser?.close());
async function fixture(t,{width=1280,replies=['ready'],reducedMotion='no-preference'}={}){
 const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<600,isMobile:width<600,reducedMotion});
 const page=await context.newPage();page.setDefaultTimeout(4000);
 const errors=[],requests=[],messages=[];let release;const held=new Promise(r=>release=r);
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin===shop)return route.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:16px;font:16px Arial}.sm-contact-intro{max-width:351px}button,a{font:inherit}</style><button id="before">Before carousel</button><div class="sm-contact-intro"><div class="sm-contact-description"><p><a href="${worker}/">Chat</a></p></div></div>`});
  if(url.pathname==='/api/chat'){messages.push(route.request().postData());return route.abort()}
  if(url.pathname==='/api/launcher-activity')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':shop}});
  if(url.origin!==worker||url.pathname!=='/')return route.abort();
  const mode=replies[requests.length]||'ready';requests.push(url.href);
  if(mode==='hold')await held;
  if(mode==='503')return route.fulfill({status:503,contentType:'text/html',body:'Unavailable'});
  return route.fulfill({contentType:'text/html',body:mode==='silent'?chat.replace("if(!location.search.includes('silent'))announce();",''):chat});
 });
 await page.clock.install({time:new Date('2026-12-02T12:00:00Z')});await page.clock.pauseAt(new Date('2026-12-02T12:00:00Z'));
 await page.goto(shop+'/contact-us',{waitUntil:'domcontentloaded'});await page.evaluate(()=>{
  window.mediaEvents=0;matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>mediaEvents++);
  window.carouselTimers=new Map();const set=window.setTimeout,clear=window.clearTimeout;
  window.setTimeout=(fn,ms,...args)=>{let id=set(()=>{carouselTimers.delete(id);fn(...args)},ms);if([0,220,6500].includes(ms))carouselTimers.set(id,ms);return id};
  window.clearTimeout=id=>{carouselTimers.delete(id);clear(id)};
 });await page.addScriptTag({path:script});await page.clock.runFor(20);
 const card=page.locator('#smi-ai-contact-card'),bubble=card.locator('.bubble'),input=page.frameLocator('.smi-ai-frame').locator('#question');await card.waitFor();
 await card.evaluate(el=>{window.insideCarousel=false;el.addEventListener('mouseenter',()=>window.insideCarousel=true);el.addEventListener('mouseleave',()=>window.insideCarousel=false)});
 t.after(async()=>{release();assert.equal(messages.length,0,'sample selection never calls the chat API');for(const frame of page.frames().filter(f=>f.url().startsWith(worker)))assert.equal(await frame.evaluate(()=>window.submissions||0),0,'sample selection never submits');await context.close();assert.deepEqual(errors,[])});
 async function state(index){assert.equal(await card.getAttribute('data-question'),String(index));assert.equal(await card.locator('.question').innerText(),questions[index]);assert.equal(await bubble.getAttribute('aria-label'),'Ask: '+questions[index]);assert.equal(await card.locator('.dot[aria-pressed=true]').count(),1);assert.equal(await card.locator('.dot').nth(index).getAttribute('aria-pressed'),'true')}
 async function transition(){await page.clock.runFor(6500);assert.ok(await card.evaluate(e=>e.classList.contains('changing')));assert.equal(await card.locator('.question').innerText(),questions[0])}
 async function received(count=1){await input.waitFor();const frame=page.frames().find(f=>f.url().startsWith(worker));await frame.waitForFunction(n=>window.received?.length>=n,count);return frame}
 async function leave(){await page.mouse.move(100,800,{steps:5});await page.waitForFunction(()=>!window.insideCarousel);await page.locator('#before').focus();await page.clock.runFor(20)}
 async function motion(value){const count=await page.evaluate(()=>mediaEvents);await page.emulateMedia({reducedMotion:value});await page.waitForFunction(n=>mediaEvents>n,count)}
 return {motion,page,card,bubble,input,state,transition,received,leave,release,requests};
}
for(const width of [1280,390]){
 const label=engine+' '+width;
 for(const activation of ['pointer','Enter','Space',...(width<600?['touch']:[])])test(label+' '+activation+' selects the displayed question during the fade',async t=>{
  const f=await fixture(t,{width});await f.page.locator('#before').focus();await f.transition();
  if(activation==='pointer')await f.bubble.click();
  else if(activation==='touch')await f.bubble.tap();
  else{await f.page.keyboard.press(engine==='webkit'?'Alt+Tab':'Tab');assert.ok(await f.bubble.evaluate(e=>e===document.activeElement));await f.page.keyboard.press(activation)}
  await f.received();assert.equal(await f.input.inputValue(),questions[0]);await f.page.clock.runFor(300);await f.state(0);assert.equal(await f.card.evaluate(e=>e.classList.contains('changing')),false);
 });
 for(const interaction of ['hover','focus','pause','reduced motion'])test(label+' '+interaction+' cancels an unfinished fade',async t=>{
  const f=await fixture(t,{width});await f.transition();
  if(interaction==='hover')await f.bubble.hover();
  if(interaction==='focus')await f.bubble.focus();
  if(interaction==='pause')await f.card.locator('.pause').click();
  if(interaction==='reduced motion'){await f.motion('reduce');await f.page.clock.runFor(20)}
  await f.page.clock.runFor(300);await f.state(0);assert.equal(await f.card.evaluate(e=>e.classList.contains('changing')),false);
 });
 test(label+' automatic completion keeps text, label, dot and dataset synchronized',async t=>{
  const f=await fixture(t,{width});await f.transition();await f.page.clock.runFor(200);await f.state(0);await f.page.clock.runFor(20);await f.state(1);
  await f.page.clock.runFor(6500);assert.ok(await f.card.evaluate(e=>e.classList.contains('changing')));await f.state(1);await f.page.clock.runFor(220);await f.state(2);
 });
 test(label+' rapid pagination cancels pending work and pause/play stays consistent',async t=>{
  const f=await fixture(t,{width});await f.transition();for(const i of [7,2,5,1])await f.card.locator('.dot').nth(i).click();await f.page.clock.runFor(300);await f.state(1);
  for(let i=0;i<5;i++)await f.card.locator('.pause').click();await f.leave();await f.page.clock.runFor(15000);await f.state(1);
  await f.card.locator('.pause').click();await f.leave();await f.page.clock.runFor(6750);await f.state(2);
 });
 test(label+' delayed readiness keeps the selected displayed draft through recovery',async t=>{
  const f=await fixture(t,{width,replies:['hold']});await f.transition();await f.bubble.click();await f.page.clock.runFor(13000);assert.ok(await f.page.locator('.smi-ai-recovery').isVisible());f.release();await f.received();assert.equal(await f.input.inputValue(),questions[0]);assert.equal(f.requests.length,1);assert.ok(await f.page.locator('.smi-ai-recovery').isHidden());
 });
 test(label+' retry after failed startup retains the selected draft',async t=>{
  const f=await fixture(t,{width,replies:['503','ready']});await f.transition();await f.bubble.click();await f.page.clock.runFor(13000);await f.page.locator('.smi-ai-recovery button').click();await f.received();assert.equal(await f.input.inputValue(),questions[0]);assert.equal(f.requests.length,2);
 });
 test(label+' existing customer draft and reply in progress are protected',async t=>{
  const f=await fixture(t,{width});await f.card.locator('.smi-ai-open').click();await f.input.fill('My own unsent message');await f.page.locator('.smi-ai-close').click();await f.bubble.click();const frame=await f.received();assert.equal(await f.input.inputValue(),'My own unsent message');assert.match(await f.page.locator('.smi-ai-load-status').innerText(),/already have a draft/);
  await f.input.fill('');await frame.evaluate(()=>busy=true);await f.page.locator('.smi-ai-close').click();await f.card.locator('.dot').nth(2).click();await f.bubble.click();await f.received(2);assert.equal(await f.input.inputValue(),'');
 });
 test(label+' reduced motion initially pauses and changes during fade do not restart rotation',async t=>{
  const f=await fixture(t,{width,reducedMotion:'reduce'});await f.page.clock.runFor(20000);await f.state(0);await f.motion('no-preference');await f.page.clock.runFor(7000);await f.state(0);
  await f.card.locator('.pause').click();await f.leave();await f.page.clock.runFor(6500);assert.ok(await f.card.evaluate(e=>e.classList.contains('changing')));await f.motion('reduce');await f.page.clock.runFor(500);await f.state(0);await f.motion('no-preference');await f.page.clock.runFor(7000);await f.state(0);
 });
 test(label+' Open chat loads lazily without adding a sample draft',async t=>{
  const f=await fixture(t,{width});assert.equal(f.requests.length,0);await f.transition();await f.card.locator('.smi-ai-open').click();await f.input.waitFor();assert.equal(await f.input.inputValue(),'');await f.page.clock.runFor(300);await f.state(0);
 });
 test(label+' all eight questions fit without changing the card height',async t=>{
  const f=await fixture(t,{width,reducedMotion:'reduce'});const heights=[];for(let i=0;i<8;i++){await f.card.locator('.dot').nth(i).click();await f.state(i);heights.push(await f.card.evaluate(e=>e.getBoundingClientRect().height));assert.ok(await f.card.locator('.question').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return a.bottom<=b.bottom-10&&a.right<=b.right-10}))}assert.equal(new Set(heights).size,1);assert.ok(await f.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 });
 test(label+' removal during fade and focusout cleans up old timers and listeners',async t=>{
  const f=await fixture(t,{width});await f.transition();await f.bubble.focus();await f.page.evaluate(()=>{window.oldCard=document.querySelector('#smi-ai-contact-card');oldCard.remove()});await f.page.clock.runFor(30);await f.card.waitFor();await f.state(0);assert.deepEqual(await f.page.evaluate(()=>[...carouselTimers.values()].filter(ms=>ms===6500||ms===220)),[6500]);
  // Let an accidentally retained focusout timeout run, then stimulate global listeners.
  await f.motion('reduce');await f.page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await f.page.clock.runFor(20000);
  assert.deepEqual(await f.page.evaluate(()=>({index:oldCard.dataset.question,changing:oldCard.classList.contains('changing'),paused:oldCard.querySelector('.pause').getAttribute('aria-pressed')})),{index:'0',changing:false,paused:'false'});
  assert.deepEqual(await f.page.evaluate(()=>[...carouselTimers.values()]),[]);await f.state(0);await f.motion('no-preference');await f.card.locator('.pause').click();await f.leave();await f.page.clock.runFor(6750);await f.state(1);assert.equal(await f.page.locator('#smi-ai-contact-card').count(),1);
 });
}
