// Return to the storefront only after the checkout service verifies the earlier purchase.
// A fragment alone cannot claim a cart. The service also requires its own HttpOnly cookie.
;(function(){
 'use strict';
 if(location.origin!=='https://simplymichigan.co'||window.top!==window.self)return;
 var ticket=/^#smi-continue=([a-f0-9]{64})$/.exec(location.hash);
 var slot='smi.cart.continue.v1',pending;
 try{pending=sessionStorage.getItem(slot);}catch(e){if(!ticket)return;}
 if(!ticket&&!pending)return;
 if(!ticket){
   try{
     if(!/^\/products(?:\/cart)?\/?$/.test(location.pathname)||JSON.parse(pending).expires<=Date.now()){
       sessionStorage.removeItem(slot);
       return;
     }
   }catch(e){return;}
 }
 if(window.smiCartContinue)return;
 window.smiCartContinue=true;
 var limit=Date.now()+25000;
 var panel=document.createElement('dialog');
 panel.setAttribute('aria-label','Continue checkout');
 panel.style.cssText='max-width:min(90vw,28rem);padding:24px;border:0;border-radius:12px;color:#202528;background:white;font:16px/1.5 system-ui';
 panel.textContent='Checking your cart…';
 panel.addEventListener('cancel',function(e){e.preventDefault();});
 function stop(){
   panel.textContent='We couldn’t verify this cart. Please contact us before trying to pay again. ';
   var help=document.createElement('a');
   help.href='/contact-us';
   help.textContent='Contact Simply Michigan';
   panel.appendChild(help);
   if(!panel.open)panel.showModal();
   help.focus();
 }
 function check(ok){if(!ok||Date.now()>=limit)throw Error('Cart unavailable');}
 function delay(ms){return new Promise(function(resolve){setTimeout(resolve,ms);});}
 async function read(){
   while(!window.Ecwid||!Ecwid.Cart||!Ecwid.Cart.get){check(true);await delay(150);}
   var cart=await new Promise(function(resolve){Ecwid.Cart.get(resolve);});
   check(cart);
   return cart;
 }
 function lines(items){
   return items.map(function(i){
     return JSON.stringify([i.product?i.product.id:i.id,i.quantity,Object.entries(i.options||{}).sort()]);
   }).sort().join('\n');
 }
 async function request(data){
   var response=await fetch('https://checkout.simplymichigan.co/nmi/continue',{
     method:'POST',credentials:'include',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
     headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
   });
   check(response.ok);
   return response.json();
 }
 async function resume(){
   sessionStorage.removeItem(slot);
   if(ticket){
     history.replaceState(history.state,'',location.pathname+location.search);
     var before=await read();
     while(!before.cartId||!before.id){await delay(200);before=await read();}
     var sourceId=before.id,sourceCart=before.cartId;
     var transfer=await request({step:'start',challenge:ticket[1],id:sourceId,notes:typeof Ecwid.Cart.setOrderComments==='function'});
     var current=await read();
     check(current.id===sourceId&&current.cartId===sourceCart&&lines(current.items)===lines(transfer.items));
     sessionStorage.setItem(slot,JSON.stringify({expires:Date.now()+60000,cart:sourceCart,
       items:transfer.items,challenge:transfer.challenge}));
     var code=encodeURIComponent(JSON.stringify({products:transfer.items,gotoCheckout:false}));
     // Changing only a fragment would leave this document and dialog in place.
     var base=location.pathname==='/products'&&!location.search?'/products?resume=1':'/products';
     location.replace(base+'#!/~/cart/create='+code);
     return;
   }
   var move=JSON.parse(pending);
   check(move.expires>Date.now()&&/^\/products(?:\/cart)?\/?$/.test(location.pathname));
   // The JS API exists while Ecwid is still replacing the cart. Wait for
   // the native cart form before reading it or applying any contact fields.
   while(!document.querySelector('input[name=email]')){check(true);await delay(150);}
   var fresh=await read();
   while(!fresh.cartId||fresh.cartId===move.cart||fresh.id||lines(fresh.items)!==lines(move.items)){
     await delay(250);fresh=await read();
   }
   var replacementCart=fresh.cartId;
   var profile=await request({step:'profile',challenge:move.challenge});
   async function apply(method,value){
     var c=await read();
     check(!c.id&&c.cartId===replacementCart&&lines(c.items)===lines(move.items));
     await new Promise(function(ok,fail){Ecwid.Cart[method](value,ok,fail);});
   }
   await apply('setAddress',profile.address);
   // The private profile is redeemed only after cart replacement. Keep free
   // text out of the cart link, session storage, logs and markup.
   if(profile.orderComments!=null){
     check(typeof profile.orderComments==='string'&&profile.orderComments.length>0);
     await apply('setOrderComments',profile.orderComments);
   }
   await apply('setCustomerEmail',profile.email);
   var after=await read();
   // Ecwid may expose shippingPerson only on the delivery page. Require
   // both successful setters and reject any visible conflicting address.
   // Payment intake compares the full signed and current order independently.
   check(after.cartId===replacementCart&&lines(after.items)===lines(move.items)&&
     (!after.shippingPerson||after.shippingPerson.street===profile.address.street));
   panel.close();
   panel.remove();
   var input=document.querySelector('input[name=email]');
   if(input)input.focus();
 }
 function start(){
   document.body.appendChild(panel);
   panel.showModal();
   var timer=setTimeout(stop,25000);
   resume().catch(stop).finally(function(){clearTimeout(timer);});
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
