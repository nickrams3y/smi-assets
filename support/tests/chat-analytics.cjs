// BROWSER=chromium|webkit node --test support/tests/chat-analytics.cjs
// All traffic is intercepted; no live messages or analytics are sent.
const {before,after,test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require('playwright');
const engine=process.env.BROWSER||'webkit',shop='https://simplymichigan.co',worker='https://simply-michigan-support.s98wfrdp7b.workers.dev';
// Reuse the existing isolated draft receiver; add only the submission signal under test.
const chat=fs.readFileSync(path.join(__dirname,'fixtures/chat-draft.html'),'utf8').replace('<button>Send</button>','<button id="send">Send</button>').replace('window.submissions++','window.submissions++;parent.postMessage({type:"smi-chat-submitted",test:question.value.startsWith("[Codex test]")},"https://simplymichigan.co")');
let browser;before(async()=>browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{}));after(async()=>browser?.close());
async function fixture(t,{url=shop+'/contact-us',privacy={},width=1280,failAnalytics=false,slowFirst=false}={}){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',hasTouch:width<600});
 await context.addInitScript(privacy=>{Object.defineProperty(navigator,'webdriver',{value:false});for(const [k,v] of Object.entries(privacy))Object.defineProperty(navigator,k,{value:v})},privacy);
 const page=await context.newPage(),events=[],errors=[],messages=[];let frames=0;page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.pathname==='/api/chat-activity'){events.push(JSON.parse(r.request().postData()));return failAnalytics?r.abort():r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':shop}})}
  if(u.pathname==='/api/launcher-activity')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':shop}});
  if(u.pathname==='/api/chat'){messages.push(r.request().postDataJSON());return r.fulfill({contentType:'application/json',body:JSON.stringify({answer:'Synthetic test response.',sources:[{title:'A product',url:shop+'/products/sync-3-apim'},{title:'A guide',url:shop+'/support#article=104293'},{title:'Contact support',url:shop+'/contact-us'}]})})}
  if(u.origin===worker&&u.pathname==='/'){frames++;return r.fulfill({contentType:'text/html',body:slowFirst&&frames===1?'<textarea id=question></textarea>':chat})}
  if(u.origin===shop)return r.fulfill({contentType:'text/html',body:`<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px Arial;margin:16px}.sm-contact-intro{max-width:351px}</style><main id="sm-support"><div class="sh-hero"></div><div class="sh-quick"></div></main><div class="sm-contact-intro"><div class="sm-contact-description"><p><a href="${worker}/">Chat</a></p></div></div>`});
  return r.abort();
 });
 if(slowFirst)await page.clock.install();
 await page.goto(url);if(!url.startsWith(worker))await page.addScriptTag({path:path.join(__dirname,'../chat-widget.js')});
 async function wait(stage){await page.waitForFunction(()=>true);for(let i=0;i<50;i++){if(events.some(x=>x.stage===stage))return events.find(x=>x.stage===stage);await new Promise(r=>setTimeout(r,20))}assert.fail('Missing '+stage)}
 t.after(async()=>{await context.close();assert.deepEqual(errors,[])});return {page,events,messages,wait};
}
for(const [entry,url,selector] of [['floating','/products/sync-3-apim?vin=secret','.smi-ai-launcher'],['support','/support','#smi-ai-support-card .smi-ai-open'],['contact','/contact-us','#smi-ai-contact-card .smi-ai-open'],['contact_sample','/contact-us','#smi-ai-contact-card .bubble'],['full_page','/support?chat=1',null]])test(entry+' records page, entry, ready and sent once',async t=>{
 const f=await fixture(t,{url:shop+url,width:entry==='contact_sample'?390:1280});if(selector)await f.page.locator(selector).click();const opened=await f.wait('opened');await f.wait('ready');assert.equal(opened.entry,entry);assert.equal(opened.page,url.split('?')[0]);assert.equal(opened.test,false);assert.equal(opened.sample,entry==='contact_sample'?'navigation_retention':'');assert.equal(opened.device,entry==='contact_sample'?'mobile':'desktop');
 const q=f.page.frameLocator('.smi-ai-frame').locator('#question');await q.fill('Test question');await f.page.frameLocator('.smi-ai-frame').locator('#send').click();await f.wait('sent');assert.equal(f.events.filter(x=>x.stage==='sent').length,1);assert(f.events.every(x=>x.id===opened.id));assert(!JSON.stringify(f.events).includes('secret'));
});
test('Reopening makes a new opening with fresh attribution',async t=>{const f=await fixture(t);await f.page.locator('#smi-ai-contact-card .smi-ai-open').click();const first=await f.wait('opened');await f.wait('ready');await f.page.locator('.smi-ai-close').click();await f.page.locator('.smi-ai-launcher').click();for(let i=0;i<50&&f.events.filter(e=>e.stage==='opened').length<2;i++)await new Promise(r=>setTimeout(r,20));const opens=f.events.filter(e=>e.stage==='opened');assert.equal(opens.length,2);assert.notEqual(opens[0].id,opens[1].id);assert.equal(opens[1].entry,'floating');assert.equal(first.page,'/contact-us')});
for(const privacy of [{globalPrivacyControl:true},{doNotTrack:'1'}])test('Opt-out suppresses analytics '+Object.keys(privacy)[0],async t=>{const f=await fixture(t,{privacy});await f.page.locator('.smi-ai-launcher').click();await f.page.frameLocator('.smi-ai-frame').locator('#question').waitFor();await new Promise(r=>setTimeout(r,100));assert.equal(f.events.length,0)});
test('Analytics failure does not block opening or sending a question',async t=>{const f=await fixture(t,{failAnalytics:true});await f.page.locator('.smi-ai-launcher').click();const q=f.page.frameLocator('.smi-ai-frame').locator('#question');await q.fill('Test');await f.page.frameLocator('.smi-ai-frame').locator('#send').click();await f.wait('sent');assert.equal(await f.page.frameLocator('.smi-ai-frame').locator('body').evaluate(()=>window.submissions),1)});

test('Slow startup and retry keep one opening and report recovery',async t=>{const f=await fixture(t,{slowFirst:true});await f.page.locator('.smi-ai-launcher').click();const opened=await f.wait('opened');await f.page.clock.fastForward(13000);await f.wait('slow');await f.page.locator('.smi-ai-recovery button').click();await f.wait('retry');await f.wait('ready');assert(f.events.every(x=>x.id===opened.id));assert.equal(f.events.filter(x=>x.stage==='opened').length,1)});
