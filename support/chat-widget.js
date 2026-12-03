/* Simply Michigan AI support launcher. Load the chat only after a visitor opens it. */
(function(){'use strict';
 if(window.SMI_CHAT_WIDGET)return;
 var chatURL='https://simply-michigan-support.s98wfrdp7b.workers.dev/',chatOrigin=new URL(chatURL).origin;
 const supportURL='https://simplymichigan.co/support';
 const fullPageURL=supportURL+'?chat=1';
 const contactURL='https://simplymichigan.co/contact-us';
 const fullPage=/^\/support\/?$/.test(location.pathname) && new URLSearchParams(location.search).get('chat')==='1';
 function pageProduct(){
  const slug=fullPage ? new URLSearchParams(location.hash.slice(1)).get('product') : location.pathname.match(/^\/products\/([a-z0-9-]+)\/?$/i)?.[1];
  return slug && /^[a-z0-9-]{1,180}$/.test(slug) ? slug : '';
 }
 function withProduct(url,slug){return slug ? url+'#product='+encodeURIComponent(slug) : url}
 var icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/></svg>';
 var style=document.createElement('style');style.id='smi-chat-widget-style';style.textContent=`
 .smi-ai-launcher,.smi-ai-open{font-family:inherit;line-height:1.3;display:inline-flex;align-items:center;justify-content:center;gap:9px;background:#315b40;color:#fff!important;border:1px solid #315b40;border-radius:999px;padding:13px 20px;min-height:48px;text-decoration:none!important;box-sizing:border-box;cursor:pointer}
 .smi-ai-launcher{position:fixed;right:20px;bottom:96px;z-index:1000;box-shadow:0 3px 14px #16372326;font-size:14px;font-weight:600}
 .smi-ai-launcher[hidden]{display:none}.smi-ai-launcher svg,.smi-ai-card-icon svg{width:21px;height:21px;flex-shrink:0}.smi-ai-launcher:hover,.smi-ai-open:hover{background:#244a31}
 .smi-ai-launcher:focus-visible,.smi-ai-open:focus-visible,.smi-ai-dialog a:focus-visible{outline:3px solid #f36b32;outline-offset:3px}
 .smi-ai-dialog-bar:focus{outline:none}
 .smi-ai-dialog-links{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-width:0}
 .smi-ai-dialog-links a{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:36px;padding:6px 12px;border:1px solid #bdcdbb;border-radius:8px;background:#f5f8f3;color:#315b40;text-decoration:none;font-family:inherit;font-size:13px;font-weight:600;line-height:1.3}
 .smi-ai-dialog-links a:hover{background:#e7eee4;border-color:#749574}
 .smi-ai-dialog-links a:active{background:#dce7d8}
 @media(pointer:coarse){.smi-ai-dialog-links a{min-height:44px}}
 .smi-ai-load-status{margin:0}.smi-ai-load-status:not(:empty){padding:12px 16px 0;font-size:14px;line-height:1.45}
 .smi-ai-recovery:not([hidden]){display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:0 16px 6px;border-bottom:1px solid #dce2d8}
 .smi-ai-recovery a,.smi-ai-recovery button{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:transparent;color:#315b40;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}
 .smi-ai-recovery button:focus-visible{outline:2px solid #315b40;outline-offset:2px}
 html.smi-ai-chat-page,html.smi-ai-chat-page body{height:100%;min-height:0;overflow:hidden!important;overscroll-behavior:none;background:#f5f5f2}
 html.smi-ai-chat-page body{position:fixed;inset:0;margin:0;padding:0}
 html.smi-ai-chat-page body>:not(#smi-ai-dialog){display:none!important}
 .smi-ai-dialog.smi-ai-full-page{position:fixed;inset:0 auto auto 0;width:100%;height:100dvh;border:0;border-radius:0;box-shadow:none}
 .smi-ai-dialog .smi-ai-close:focus-visible{outline:2px solid #315b40;outline-offset:-3px}
 .smi-ai-card{display:flex;align-items:center;gap:18px;margin:0 0 26px;padding:24px 28px;border:1px solid #d6e0d4;border-radius:16px;background:#f3f6f1;text-align:left;font-family:inherit;box-sizing:border-box}
 .smi-ai-card-icon{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:46px;height:46px;border-radius:12px;background:#e4ede2;color:#315b40}
 :is(#sm-support, .sm-contact-intro) .smi-ai-card h2{margin:0 0 6px;font-size:20px;line-height:1.3;color:#253a2b;font-weight:650;letter-spacing:-.3px}:is(#sm-support, .sm-contact-intro) .smi-ai-card p{margin:0;font-size:14px;line-height:1.5;color:#555f55}.smi-ai-card-copy{flex:1}.smi-ai-open{border-radius:10px;white-space:nowrap;font-size:14px;font-weight:600}
 .smi-ai-dialog{box-sizing:border-box;position:fixed;inset:auto 20px 20px auto;margin:0;padding:0;width:min(520px,calc(100vw - 32px));height:min(780px,calc(100dvh - 40px));max-width:none;max-height:none;border:1px solid #cbd5c8;border-radius:18px;box-shadow:0 14px 60px #0004;overflow:hidden;background:#f5f5f2;color:#202820;font-family:inherit}
 .smi-ai-dialog[open]{display:flex;flex-direction:column}.smi-ai-dialog::backdrop{background:#15221940}.smi-ai-dialog-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 8px 6px 16px;border-bottom:1px solid #dce2d8;background:#fff;flex-shrink:0}.smi-ai-close{flex-shrink:0;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:0;background:transparent;color:#334235;border-radius:8px;cursor:pointer}.smi-ai-close:hover{background:#edf2e9}.smi-ai-close svg{width:22px;height:22px}.smi-ai-frame{display:block;width:100%;flex:1;min-height:0;border:0;background:#f5f5f2}
 @media(max-width:600px){.smi-ai-launcher{right:16px;bottom:70px;min-height:44px;padding:11px 17px;font-size:13px}.smi-ai-card{padding:18px;gap:12px;flex-wrap:wrap;border-radius:14px}.smi-ai-card-icon{width:38px;height:38px}.smi-ai-card-copy{flex:1;min-width:190px}:is(#sm-support, .sm-contact-intro) .smi-ai-card h2{font-size:18px}:is(#sm-support, .sm-contact-intro) .smi-ai-card p{font-size:14px}.smi-ai-open{width:100%;min-height:44px}.smi-ai-dialog{inset:8px;width:calc(100vw - 16px);height:calc(100dvh - 16px);border-radius:14px}.smi-ai-dialog-bar{padding-block:2px}}
 @media(max-width:390px){.smi-ai-dialog-bar{padding-inline:6px;gap:4px}.smi-ai-dialog-links{gap:4px}.smi-ai-dialog-links a{padding-inline:6px;font-size:12px;letter-spacing:normal}}
 #smi-ai-contact-card{display:grid;grid-template-columns:auto minmax(0,1fr);grid-column:1/-1;align-items:start;gap:12px;margin:0;padding:16px}
 #smi-ai-contact-card .smi-ai-card-icon{width:36px;height:36px}
 #smi-ai-contact-card .smi-ai-card-copy{min-width:0}
 #smi-ai-contact-card h2{font-size:18px}
 #smi-ai-contact-card .smi-ai-open{grid-column:1/-1;width:100%;min-height:44px}
 .sm-contact-description:has(+ #smi-ai-contact-card) p:has(> a[href="${chatURL}"]:only-child){display:none}

 #smi-ai-contact-card{--forest:#315b40;display:block;padding:0;border:0;background:transparent}
#smi-ai-contact-card #contact-ai-option-a{border-radius:16px;overflow:hidden;text-align:left;isolation:isolate}#smi-ai-contact-card #contact-ai-option-a .widget-head{display:flex;gap:12px;align-items:flex-start}#smi-ai-contact-card #contact-ai-option-a .widget-icon{width:36px;height:36px;display:grid;place-items:center;flex:none;background:#e4ede2;color:var(--forest);border-radius:11px}#smi-ai-contact-card #contact-ai-option-a .widget-icon svg{width:20px;height:20px}#smi-ai-contact-card #contact-ai-option-a h2{font-size:18px;line-height:1.3;letter-spacing:-.35px;margin:2px 0 7px;font-weight:700}#smi-ai-contact-card #contact-ai-option-a .subtitle{font-size:14px;line-height:1.5;margin:0;color:#586457}#smi-ai-contact-card #contact-ai-option-a .eyebrow{font-size:10px;font-weight:700;letter-spacing:1.25px;text-transform:uppercase;margin:0 0 10px;color:#6c776b}#smi-ai-contact-card #contact-ai-option-a .examples{position:relative;margin-top:21px}#smi-ai-contact-card #contact-ai-option-a .bubble{display:flex;align-items:center;position:relative;width:100%;height:120px;text-align:left;padding:17px 19px;border-radius:17px 17px 5px 17px;border:1px solid #dce4d9;background:white;box-shadow:0 3px 8px #1d382405;font-size:16px;line-height:1.45;letter-spacing:-.15px;color:#293b2d;transition:background .2s,box-shadow .2s}#smi-ai-contact-card #contact-ai-option-a .bubble:hover{box-shadow:0 3px 12px #28483212}#smi-ai-contact-card #contact-ai-option-a .question{display:block;transition:opacity .22s,transform .22s}#smi-ai-contact-card.changing #contact-ai-option-a .question{opacity:0;transform:translateY(7px)}#smi-ai-contact-card #contact-ai-option-a .bubble:after{content:'';position:absolute;bottom:-6px;right:13px;width:11px;height:11px;background:inherit;border-right:inherit;border-bottom:inherit;transform:rotate(45deg);border-bottom-right-radius:2px}#smi-ai-contact-card #contact-ai-option-a .carousel-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 10px;min-height:30px}#smi-ai-contact-card #contact-ai-option-a .dots{display:flex;gap:0;align-items:center}#smi-ai-contact-card #contact-ai-option-a .dot{border:0;background:none;width:22px;height:30px;display:grid;place-items:center;padding:0}#smi-ai-contact-card #contact-ai-option-a .dot:after{content:'';width:5px;height:5px;border-radius:8px;background:#b9c4b7;transition:width .2s,background .2s}#smi-ai-contact-card #contact-ai-option-a .dot[aria-pressed=true]:after{width:14px;background:var(--forest)}#smi-ai-contact-card #contact-ai-option-a .pause{display:grid;place-items:center;border:0;background:transparent;border-radius:6px;width:30px;height:30px;color:#667462}#smi-ai-contact-card #contact-ai-option-a .pause svg{width:14px;height:14px}#smi-ai-contact-card #contact-ai-option-a .pause:hover{background:#315b400d}#smi-ai-contact-card #contact-ai-option-a .open-chat{display:flex;align-items:center;justify-content:center;gap:10px;border:1px solid var(--forest);border-radius:10px;width:100%;height:46px;background:var(--forest);color:white;font-weight:600;font-size:14px}#smi-ai-contact-card #contact-ai-option-a .open-chat svg{width:16px;height:16px}#smi-ai-contact-card #contact-ai-option-a .open-chat:hover{background:#244a31}#smi-ai-contact-card #contact-ai-option-a .widget-foot{font-size:11px;color:#747e71;text-align:center;margin:10px 0 0;line-height:1.5}#smi-ai-contact-card #contact-ai-option-a.design-a{padding:18px 16px 16px;border:1px solid #d6e0d4;background:#f3f6f1}#smi-ai-contact-card #contact-ai-option-a.design-a .bubble{margin:0 0 0 auto}#smi-ai-contact-card #contact-ai-option-a.design-a .examples{margin-top:21px}
 #smi-ai-contact-card #contact-ai-option-a,#smi-ai-contact-card #contact-ai-option-a *{box-sizing:border-box}
 #smi-ai-contact-card #contact-ai-option-a button{font-family:inherit;cursor:pointer}
 #smi-ai-contact-card #contact-ai-option-a button:focus-visible{outline:3px solid #de7747;outline-offset:3px}
 @media(prefers-reduced-motion:reduce){#smi-ai-contact-card *{transition:none!important;animation:none!important}}
 `;document.head.append(style);
 var launcher=document.createElement('a');launcher.className='smi-ai-launcher';launcher.href=fullPageURL;launcher.target='_blank';launcher.rel='noopener';launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-controls','smi-ai-dialog');launcher.setAttribute('aria-expanded','false');launcher.innerHTML=icon+'<span>Ask a question</span>';if(!fullPage)document.body.append(launcher);
 var dialog,frame,previousFocus,savedOverflow,resizeObserver,observedContacts,scheduled=false;
 let loadTimer,frameReady=false,loadStatus,recoveryActions,openingProduct,openerCardId,pressedRecovery;
 const launcherURL=fullPageURL+'&from=launcher';
 const query=new URLSearchParams(location.search);
 const testVisit=navigator.webdriver===true || query.get('chat_test')==='1';
 const activityKey='smi.chat.launcher.visit';
 const visitTimeout=30*60*1000;
 let recentVisit,activeLauncherVisit,seen=false;
 function visit(){
  if(navigator.globalPrivacyControl || navigator.doNotTrack==='1' || !window.crypto?.randomUUID)return null;
  const now=Date.now();
  let entry=recentVisit;
  try{entry=JSON.parse(localStorage.getItem(activityKey)) || entry}catch{}
  if(!entry?.id || now-entry.last>=visitTimeout)entry={id:crypto.randomUUID(),test:false};
  entry.last=now;
  entry.test=!!(entry.test || testVisit);
  recentVisit=entry;
  try{localStorage.setItem(activityKey,JSON.stringify(entry))}catch{}
  return entry;
 }
 const reported=new Map();
 function report(entry,stage,marked=false){
  if(!entry)return;
  if(marked && !entry.test){
   entry.test=true;
   try{const stored=JSON.parse(localStorage.getItem(activityKey));if(stored?.id===entry.id)localStorage.setItem(activityKey,JSON.stringify({...stored,test:true}))}catch{}
  }
  const key=entry.id+':'+stage+':'+entry.test;
  if(reported.has(key))return;
  reported.set(key,true);
  async function deliver(retry){
   try{
    const response=await fetch(chatOrigin+'/api/launcher-activity',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
     body:JSON.stringify({id:entry.id,stage,test:entry.test})});
    if(response.ok)return;
    if(response.status<500)return;
   }catch{}
   if(retry)setTimeout(()=>deliver(false),2000);
   else reported.delete(key);
  }
  deliver(true);
 }
 // Detailed activity counts each closed-to-open interaction once, not unique people.
 let chatOpening;
 const sampleKeys=['navigation_retention','preprogrammed','existing_features','kit_fitment','phone_maps','backup_camera','forscan','shipping'];
 function activity(stage,marked=false){
  if(!chatOpening||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;
  const opening=chatOpening;
  if(marked)opening.test=true;
  const key=stage+':'+opening.test;
  if(opening.reported.has(key))return;
  opening.reported.add(key);
  const body=JSON.stringify({id:opening.id,entry:opening.entry,page:opening.page,device:opening.device,sample:opening.sample,test:opening.test,stage,...(stage==='ready'?{elapsed:Math.min(120000,Math.max(0,Math.round(performance.now()-opening.started)))}:{})});
  async function deliver(retry){try{const r=await fetch(chatOrigin+'/api/chat-activity',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body});if(r.ok||r.status<500)return}catch{}if(retry)setTimeout(()=>deliver(false),2000);else opening.reported.delete(key)}
  deliver(true);
 }
 function startActivity(opener){
  chatOpening=undefined;
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||!window.crypto?.randomUUID)return;
  const card=opener?.closest?.('.smi-ai-card')?.id;
  const sample=opener?.classList?.contains('bubble')?sampleKeys[Number(opener.closest('#smi-ai-contact-card').dataset.question)]||'':'';
  const entry=fullPage?'full_page':opener===launcher?'floating':card==='smi-ai-support-card'?'support':sample?'contact_sample':card==='smi-ai-contact-card'?'contact':'other';
  const raw=location.pathname.replace(/\/$/,'')||'/';
  const page=['/','/support','/contact-us','/install','/troubleshoot','/upgrade_guide'].includes(raw)||/^\/products\/[a-z0-9][a-z0-9-]{0,179}$/.test(raw)?raw:'/other';
  chatOpening={id:crypto.randomUUID(),entry,page,sample,device:matchMedia('(max-width:600px)').matches?'mobile':'desktop',test:testVisit,started:performance.now(),reported:new Set()};
  activity('opened');if(frameReady)activity('ready');
 }

 function panelURL(){return activeLauncherVisit ? launcherURL : fullPageURL}
 function setLoadStatus(message,offerRecovery=false){
  clearTimeout(loadTimer);
  if(!offerRecovery && dialog.open && recoveryActions.contains(document.activeElement)){
   dialog.querySelector('.smi-ai-toolbar-contact').focus({preventScroll:true});
  }
  loadStatus.textContent=message;
  recoveryActions.hidden=!offerRecovery;
 }
 function finishRecoveryPress(){
  pressedRecovery=undefined;
  if(frameReady && !recoveryActions.hidden)setLoadStatus('');
 }
 function watchFrame(){
  clearTimeout(loadTimer);
  if(!frameReady && recoveryActions.hidden)loadTimer=setTimeout(()=>{
   if(dialog.open && !frameReady){activity('slow');setLoadStatus('Chat is taking longer than usual to open. You can keep waiting or contact us for help.',true);}
  },12000);
 }
 function loadFrame(){
  // A cross-origin error page can fire "load". Only the chat's own startup
  // message confirms that it initialized. A slow frame stays in place.
  setLoadStatus(frame ? 'Opening chat again…' : '');
  frameReady=false;
  const next=document.createElement('iframe');
  next.className='smi-ai-frame';next.title='Simply Michigan AI support assistant';next.referrerPolicy='no-referrer';
  next.addEventListener('error',()=>{
   if(frame===next && !frameReady){activity('error');setLoadStatus('Chat couldn’t open here. Try again or contact us for help.',true);}
  });
  next.src=withProduct(chatURL,openingProduct);
  const old=frame;
  frame=next;
  if(old)old.replaceWith(next);else dialog.append(next);
  if(dialog.open)watchFrame();
 }
 function returnToContactForm(event){
  if(event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
  if(!/^\/(?:en\/)?contact-us\/?$/.test(location.pathname))return;
  const form=document.querySelector('textarea[id^="contact-us-"][id$="-message"]')?.form;
  if(!form?.getClientRects().length || getComputedStyle(form).visibility!=='visible')return;
  event.preventDefault();
  // Closing restores focus. Send it to the existing form without opening the mobile keyboard.
  const target=form.querySelector('.sm-contact-form-heading h2') || form;
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
  previousFocus=target;
  close();
  target.scrollIntoView({block:'nearest'});
 }
 function sizePanel(){
  if(!dialog?.open)return;
  const viewport=window.visualViewport;
  if(fullPage){
   // A focused field can pan Safari's visible area independently of its height.
   // Keep native pinch-to-zoom panning available.
   if(viewport && viewport.scale>1.01)return;
   dialog.style.top=Math.max(0,viewport?.offsetTop||0)+'px';
   dialog.style.height=(viewport?.height||innerHeight)+'px';
  }else if(matchMedia('(max-width:600px)').matches){
   dialog.style.top=((viewport?.offsetTop||0)+8)+'px';
   dialog.style.height=Math.max(160,(viewport?.height||innerHeight)-16)+'px';
   dialog.style.bottom='auto';
  }else{dialog.style.top='';dialog.style.height='';dialog.style.bottom=''}
 }
 function restoreFocus(){
  // The storefront can redraw its support or contact card while the dialog is open.
  const currentOpener=openerCardId && document.getElementById(openerCardId)?.querySelector('.smi-ai-open');
  const target=[previousFocus,currentOpener,launcher].find(el=>el?.isConnected && el.getClientRects().length && getComputedStyle(el).visibility==='visible');
  target?.focus({preventScroll:true});
 }
 function close(){
  if(!dialog?.open)return;
  clearTimeout(loadTimer);pressedRecovery=undefined;
  if(fullPage){location.replace(supportURL);return}
  dialog.close();document.body.style.overflow=savedOverflow;
  launcher.setAttribute('aria-expanded','false');restoreFocus();
  if(frameReady && !recoveryActions.hidden)setLoadStatus('');
 }
 function open(event){
  if(event){if(event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault()}
  if(dialog?.open)return;
  previousFocus=event?.currentTarget || document.activeElement;
  startActivity(previousFocus);
  activeLauncherVisit=previousFocus===launcher || (fullPage && query.get('from')==='launcher') ? visit() : null;
  report(activeLauncherVisit,'opened');
  openerCardId=previousFocus?.closest?.('.smi-ai-card')?.id;
  openingProduct=pageProduct();
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='smi-ai-dialog';dialog.className='smi-ai-dialog';dialog.setAttribute('aria-label','Simply Michigan AI support');
   const primaryLink=fullPage
     ? '<a href="'+supportURL+'">Back to support</a>'
     : '<a class="smi-chat-full-link" href="'+withProduct(panelURL(),openingProduct)+'" target="_blank" rel="noopener noreferrer">Open in a full page</a>';
   const closeButton=fullPage
     ? ''
     : '<button class="smi-ai-close" type="button" aria-label="Close AI chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>';
   dialog.innerHTML='<div class="smi-ai-dialog-bar" tabindex="-1"><div class="smi-ai-dialog-links">'+primaryLink+'<a class="smi-ai-toolbar-contact" href="'+contactURL+'" target="_blank" rel="noopener noreferrer">Contact support</a></div>'+closeButton+'</div>'+
     '<p class="smi-ai-load-status" role="status"></p><div class="smi-ai-recovery" hidden><button type="button">Try again</button><a href="'+contactURL+'" target="_blank" rel="noopener noreferrer">Contact Us</a></div>';
   if(fullPage)dialog.classList.add('smi-ai-full-page');
   else dialog.querySelector('.smi-ai-close').onclick=close;
   loadStatus=dialog.querySelector('.smi-ai-load-status');
   recoveryActions=dialog.querySelector('.smi-ai-recovery');
   // Keep the pressed control in place through its native click, even if startup finishes.
   window.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    const control=event.target.closest?.('a,button');
    if(control && recoveryActions.contains(control))pressedRecovery={id:event.pointerId,control};
    else if(pressedRecovery)finishRecoveryPress();
   },true);
   window.addEventListener('pointerup',event=>{
    if(pressedRecovery?.id!==event.pointerId)return;
    // Touch browsers may deliver the click later. Keep its target until activation.
    if(!pressedRecovery.control.contains(document.elementFromPoint(event.clientX,event.clientY)))finishRecoveryPress();
   },true);
   recoveryActions.addEventListener('pointerout',event=>{
    if(pressedRecovery?.id===event.pointerId && event.buttons && (!event.relatedTarget || event.relatedTarget===frame))finishRecoveryPress();
   });
   window.addEventListener('pointercancel',event=>{if(pressedRecovery?.id===event.pointerId)finishRecoveryPress()},true);
   window.addEventListener('blur',()=>{if(pressedRecovery)finishRecoveryPress()});
   recoveryActions.addEventListener('dragend',finishRecoveryPress);
   recoveryActions.addEventListener('click',finishRecoveryPress);
   recoveryActions.querySelector('button').onclick=()=>{if(!frameReady){activity('retry');loadFrame()}};
   recoveryActions.querySelector('a').onclick=returnToContactForm;
   dialog.querySelector('.smi-ai-toolbar-contact').onclick=returnToContactForm;
   dialog.addEventListener('click',event=>{const a=event.target.closest?.('a');if(a?.matches('.smi-chat-full-link'))activity('full_page');else if(a?.href===contactURL)activity('contact')});
   loadFrame();document.body.append(dialog);
   // WebKit can keep the page inert until it dispatches the native close event.
   dialog.addEventListener('close', () => requestAnimationFrame(() => {
     if (!dialog.open && document.activeElement === document.body)restoreFocus();
   }));
   dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('click',e=>{if(e.target===dialog){var r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})}
   if(!fullPage){const link=dialog.querySelector('.smi-chat-full-link');const slug=frameReady ? new URLSearchParams(link.hash.slice(1)).get('product') : openingProduct;link.href=withProduct(panelURL(),slug)}
   frame.contentWindow?.postMessage({type:'smi-chat-page',product:openingProduct},chatOrigin);
   if(fullPage){
    // A standalone page has no storefront underneath it for Safari to reveal on overscroll.
    document.documentElement.classList.add('smi-ai-chat-page');
    dialog.show();
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}});
   }else{
    savedOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    dialog.showModal();
    launcher.setAttribute('aria-expanded','true');
   }
   watchFrame();sizePanel();
   // Pointer users see the toolbar without a ring. Enter moves focus to Close.
   const initialFocus = fullPage || event?.detail > 0 ? '.smi-ai-dialog-bar' : '.smi-ai-close';
   dialog.querySelector(initialFocus).focus({preventScroll:true});
 }
 launcher.addEventListener('click',open);
 window.addEventListener('message',e=>{
  if(e.origin!==chatOrigin||e.source!==frame?.contentWindow)return;
  if(e.data?.type==='smi-chat-engagement' && dialog?.open && ['product','article','installation','contact'].includes(e.data.stage))activity(e.data.stage);
  if(e.data?.type==='smi-chat-submitted' && dialog?.open){
   activity('sent',e.data.test===true);
   if(activeLauncherVisit)report(activeLauncherVisit,'sent',e.data.test===true);
   else if(e.data.test===true)report(visit(),'seen',true);
  }
  if(e.data?.type==='smi-chat-draft-ready' && pendingSample?.id===e.data.id){
   pendingSample=undefined;
   setLoadStatus(e.data.accepted ? '' : 'You already have a draft or a reply in progress. Send or clear your draft before choosing a sample question.');
  }
  if(e.data?.type==='smi-chat-close')close();
  if(e.data?.type==='smi-chat-start-page'){
   if(!frameReady){
    frameReady=true;activity('ready');
    if(pressedRecovery===undefined)setLoadStatus('');
    deliverSample();
    // An open on a second product can happen before the iframe installs its listener.
    frame.contentWindow.postMessage({type:'smi-chat-page',product:openingProduct},chatOrigin);
   }
   const link=dialog.querySelector('.smi-chat-full-link'),slug=e.data.product;
   if(link)link.href=withProduct(panelURL(),typeof slug==='string'&&/^[a-z0-9-]{1,180}$/.test(slug)?slug:'');
  }
 });
 // Contact-page sample questions. Selecting one creates a draft, never a sent message.
 const contactQuestions=[
  'My vehicle came with factory navigation. Do I need to keep it?',
  'Are your APIM modules preprogrammed?',
  'Will I keep my vehicle’s existing features after the upgrade?',
  'Which Sync upgrade kit fits my vehicle?',
  'Do I need factory navigation to use Google Maps?',
  'Will my factory backup camera still work after the upgrade?',
  'Do I need FORScan to install my upgrade?',
  'How long will my order take to ship?'
 ];
 let pendingSample;
 function deliverSample(){
  if(pendingSample && frameReady && dialog?.open)frame.contentWindow.postMessage({type:'smi-chat-draft',...pendingSample},chatOrigin);
 }
 function createContactCard(card){
  const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
  card.innerHTML='<div id="contact-ai-option-a" class="widget design-a"><div class="widget-head"><div class="widget-icon">'+icon+'</div><div><h2 id="smi-ai-contact-title">Ask our AI support assistant</h2><p class="subtitle">Find the right part or troubleshoot your Sync system.</p></div></div><div class="examples"><p class="eyebrow">Try asking something like…</p><button type="button" class="bubble" aria-haspopup="dialog" aria-controls="smi-ai-dialog"><span class="question"></span></button><div class="carousel-bar"><div class="dots" role="group" aria-label="Sample questions">'+contactQuestions.map((q,i)=>'<button class="dot" type="button" aria-label="Show sample question '+(i+1)+'"></button>').join('')+'</div><button class="pause" type="button"></button></div></div><div class="actions"><a class="open-chat smi-ai-open" href="'+fullPageURL+'" target="_blank" rel="noopener" aria-haspopup="dialog" aria-controls="smi-ai-dialog">Open chat '+arrow+'</a><p class="widget-foot">Tap a sample question, or ask your own.</p></div></div>';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),bubble=card.querySelector('.bubble'),text=card.querySelector('.question'),dots=[...card.querySelectorAll('.dot')],pause=card.querySelector('.pause');
  let index=0,timer,transition,focusTimer,paused=reduced.matches,hover=false,focused=false;
  const events=new AbortController();
  function render(){text.textContent=contactQuestions[index];bubble.setAttribute('aria-label','Ask: '+contactQuestions[index]);dots.forEach((d,i)=>d.setAttribute('aria-pressed',String(i===index)));card.dataset.question=String(index);pause.innerHTML='<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'+(paused?'<path d="m5 3 8 5-8 5z"/>':'<rect x="4" y="3" width="2" height="10" rx="1"/><rect x="10" y="3" width="2" height="10" rx="1"/>')+'</svg>';pause.setAttribute('aria-label',paused?'Play sample questions':'Pause sample questions');pause.setAttribute('aria-pressed',String(paused))}
  function cancelTransition(){clearTimeout(transition);card.classList.remove('changing')}
  function cleanup(){clearTimeout(timer);clearTimeout(focusTimer);cancelTransition();events.abort()}
  function schedule(){clearTimeout(timer);if(!events.signal.aborted&&!paused&&!hover&&!focused&&!document.hidden&&!dialog?.open)timer=setTimeout(()=>{if(!card.isConnected){cleanup();return}change((index+1)%contactQuestions.length)},6500)}
  function change(next,manual=false){
   clearTimeout(timer);cancelTransition();
   if(manual||reduced.matches){index=next;render();schedule();return}
   card.classList.add('changing');
   transition=setTimeout(()=>{if(!card.isConnected){cleanup();return}index=next;render();cancelTransition();schedule()},220);
  }
  dots.forEach((d,i)=>d.addEventListener('click',()=>change(i,true)));
  pause.addEventListener('click',()=>{cancelTransition();paused=!paused;render();schedule()});
  card.addEventListener('mouseenter',()=>{cancelTransition();hover=true;schedule()});card.addEventListener('mouseleave',()=>{hover=false;schedule()});
  card.addEventListener('focusin',()=>{cancelTransition();focused=true;schedule()});card.addEventListener('focusout',()=>{clearTimeout(focusTimer);focusTimer=setTimeout(()=>{focused=card.contains(document.activeElement);schedule()},0)});
  document.addEventListener('visibilitychange',schedule,{signal:events.signal});
  reduced.addEventListener('change',e=>{if(e.matches){cancelTransition();paused=true;render();schedule()}},{signal:events.signal});
  bubble.addEventListener('click',event=>{const selectedQuestion=text.textContent;cancelTransition();paused=true;render();schedule();pendingSample={id:crypto.randomUUID(),text:selectedQuestion};open(event);deliverSample()});
  card.querySelector('.smi-ai-open').addEventListener('click',open);
  card.cleanupSamples=cleanup;render();schedule();return card;
 }

 function createCard(page){
  const card=document.createElement('section');
  const titleId='smi-ai-'+page+'-title';
  card.id='smi-ai-'+page+'-card';
  card.className='smi-ai-card';
  card.setAttribute('aria-labelledby',titleId);
  if(page==='contact')return createContactCard(card);
  card.innerHTML='<div class="smi-ai-card-icon">'+icon+'</div><div class="smi-ai-card-copy"><h2 id="'+titleId+'">Ask our AI support assistant</h2><p>Find the right part or troubleshoot your Sync system.</p></div><a class="smi-ai-open" href="'+fullPageURL+'" target="_blank" rel="noopener" aria-haspopup="dialog" aria-controls="smi-ai-dialog">Open chat</a>';
  card.querySelector('a').addEventListener('click',open);
  return card;
 }
 function updateLauncherLink(){
  const href=withProduct(launcherURL,pageProduct());
  if(launcher.href!==href)launcher.href=href;
 }
 let contactCard;
 function position(){scheduled=false;if(contactCard && !contactCard.isConnected){contactCard.cleanupSamples();contactCard=undefined;}updateLauncherLink();var contacts=document.getElementById('tile-contacts-widget');if(contacts!==observedContacts){resizeObserver?.disconnect();observedContacts=contacts;if(contacts&&window.ResizeObserver){resizeObserver=new ResizeObserver(queue);resizeObserver.observe(contacts)}}var rect=contacts?.getBoundingClientRect(),visible=rect&&rect.height>0&&rect.bottom>0&&getComputedStyle(contacts).visibility!=='hidden';launcher.hidden=!!(visible&&rect.height>110);var bottom=visible?Math.max(16,innerHeight-rect.top+12):20;var value=bottom+'px';if(launcher.style.bottom!==value)launcher.style.bottom=value;
 if(!seen && !fullPage && !launcher.hidden && document.visibilityState==='visible'){
  const bounds=launcher.getBoundingClientRect();
  if(bounds.width && bounds.bottom>0 && bounds.top<innerHeight){seen=true;report(visit(),'seen')}
 }
 const quick=document.querySelector('#sm-support .sh-hero + .sh-quick');
 if(quick && !document.getElementById('smi-ai-support-card')) quick.before(createCard('support'));
 const description=document.querySelector('.sm-contact-description');
 if(description?.querySelector('a[href="'+chatURL+'"]') && !document.getElementById('smi-ai-contact-card')){
  // WebKit can attach the widget before its stylesheet participates in layout.
  if(getComputedStyle(launcher).position === 'fixed'){contactCard=createCard('contact');description.after(contactCard)}
  else if(document.documentElement.classList.contains('sm-contact-loading')) queue();
 }
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(position)}}
 updateLauncherLink();
 for(const event of ['focus','pointerdown','contextmenu'])launcher.addEventListener(event,updateLauncherLink);
 window.addEventListener('popstate',updateLauncherLink);
 window.navigation?.addEventListener('currententrychange',updateLauncherLink);
 if(fullPage){
  document.title='AI Support | Simply Michigan';
  open();
 }else{
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('visibilitychange',queue);
  window.addEventListener('resize',queue);window.addEventListener('hashchange',queue);queue();
 }
 window.addEventListener('resize',sizePanel);window.visualViewport?.addEventListener('resize',sizePanel);window.visualViewport?.addEventListener('scroll',sizePanel);
 window.SMI_CHAT_WIDGET={open,close};
})();
