/* Simply Michigan Infotainment storefront enhancements. */
var SMI_DOM_RUNNER=(function(){
 var tasks=[],observer=null,timer=null,firstQueued=0,running=false,started=false;
 var storeReady=!/^\/products(?:\/|$)/.test(location.pathname),storeEventsBound=false;
 // Product markup may exist before Ecwid has hydrated it. Moving its children
 // then makes native fields inherit our headings, help text and placeholders.
 function bindStoreEvents(){
  if(storeEventsBound)return;
  var api=window.Ecwid;
  if(!api||!api.OnPageLoad||!api.OnPageLoaded)return;
  storeEventsBound=true;
  api.OnPageLoad.add(function(page){
   storeReady=false;
   var paint=window.SMI_PRODUCT_BOOT;
   if(paint){if(page&&page.type==='PRODUCT')paint.begin();else paint.cancel()}
  });
  // Ecwid also calls late subscribers for the current completed page.
  api.OnPageLoaded.add(function(){storeReady=true;schedule(0)});
 }
 function observe(){observer.observe(document.body||document.documentElement,{childList:true,subtree:true})}
 function run(){
  timer=null;firstQueued=0;bindStoreEvents();if(running||!storeReady)return;running=true;observer.disconnect();
  tasks.slice().forEach(function(task){try{task()}catch(error){console.error("SMI enhancement error",error)}});
  if(document.querySelector('.product-details__sidebar')&&window.SMI_PRODUCT_BOOT)window.SMI_PRODUCT_BOOT.finish();
  observe();running=false
 }
 function schedule(delay){
  if(!started)return;
  var now=Date.now();if(!firstQueued)firstQueued=now;if(timer)clearTimeout(timer);
  timer=setTimeout(run,now-firstQueued>800?0:(delay==null?180:delay))
 }
 function start(){if(started)return;started=true;observer=new MutationObserver(function(){schedule(180)});observe();bindStoreEvents();schedule(0)}
 var bindingTimer=setInterval(function(){bindStoreEvents();if(storeEventsBound)clearInterval(bindingTimer)},100);
 function ready(){start()}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ready,{once:true});else ready();
 return{add:function(task){tasks.push(task);if(started)schedule(180)},ready:function(){return storeReady}}
})();

/* Compact storefront footer and mobile launcher visibility. */
(function () {
  const mobile = window.matchMedia('(max-width: 1199px)');
  const root = document.documentElement;
  let footer = null;
  const observer = new IntersectionObserver(function (entries) {
    for (const entry of entries) {
      if (entry.target === footer) root.classList.toggle('sm-footer-in-view', entry.isIntersecting);
    }
  });

  // Leave the native policy links and their destinations under Ecwid's control.
  function addFooterLinks(el) {
    const brand = el.querySelector('.ins-tile__copyright');
    if (!brand || brand.querySelector('.sm-foot-top')) return;
    const top = document.createElement('div');
    top.className = 'sm-foot-top';
    top.hidden = true; // The matching stylesheet reveals the enhanced layout.
    top.innerHTML = `
      <a class="sm-foot-mark" aria-label="Simply Michigan Infotainment home" href="/"></a>
      <nav class="sm-foot-about" aria-label="Simply Michigan community">
        <a class="sm-foot-place" href="https://www.google.com/maps/dir/?api=1&amp;destination=Traverse+City%2C+Michigan%2C+USA"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg><span>Traverse City, <span class="sm-foot-long">Michigan</span><span class="sm-foot-short">MI</span></span></a>
        <a aria-label="Facebook" href="https://www.facebook.com/SimplyMichiganInfotainment"><svg class="sm-foot-facebook" aria-hidden="true" viewBox="0 0 24 24"><path d="M24 12a12 12 0 1 0-13.875 11.855v-8.386H7.078V12h3.047V9.356c0-3.008 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953h-1.513c-1.49 0-1.956.925-1.956 1.874V12h3.328l-.532 3.469h-2.796v8.386A12 12 0 0 0 24 12Z"/></svg><span class="sm-foot-long">Facebook</span></a>
        <a class="sm-foot-amb" href="https://ambassadors.simplymichigan.co/"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 3 6.4 7 .9-5.1 5 .9 7-5.8-3.1-5.8 3.1.9-7-5.1-5 7-.9Z"/></svg><span>Ambassador Program</span></a>
      </nav>
      <nav class="sm-foot-quick" aria-label="Quick links">
        <a href="/products/account"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/></svg>Track order</a>
        <a aria-label="Installation guides" href="/install"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 6C8 3 5 4 2 4v15c3 0 6-1 10 2 4-3 7-2 10-2V4c-3 0-6-1-10 2v15"/></svg><span class="sm-foot-long">Install guides</span><span class="sm-foot-short">Guides</span></a>
        <a href="/support"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01"/></svg><span>Support<span class="sm-foot-extra"> center</span></span></a>
        <a href="/contact-us"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg><span>Contact<span class="sm-foot-long"> us</span></span></a>
      </nav>
    `;
    // Adding a sibling before the links shifts Vue's hydration targets.
    brand.append(top);
  }

  function syncFooter() {
    const el = document.querySelector('.ins-tile--footer footer');
    if (el) addFooterLinks(el);
    const next = mobile.matches ? el : null;
    if (next === footer) return;
    observer.disconnect();
    root.classList.remove('sm-footer-in-view');
    footer = next;
    if (footer) observer.observe(footer);
  }
  syncFooter();
  SMI_DOM_RUNNER.add(syncFooter);
  mobile.addEventListener('change', syncFooter);
})();

/* Validate VIN text options before Ecwid handles a product-page purchase. */
(function () {
  const option = '.details-product-options .details-product-option';
  const fields = ['VIN', 'VIN:', 'New VIN'].map(label =>
    option + ' input[type="text"][aria-label="' + label + '" i]').join(',');
  const addButton = '.details-product-purchase__add-to-bag, .details-product-purchase__add-more';
  const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const values =  '12345678123457923456789';
  const completeKits = '.ec-store__product-page--438297220, .ec-store__product-page--438667764';
  const modelField = 'select[aria-label="Vehicle Model"]';
  // Only listed passenger cars and model families known to stay at or below 10,000 lb GVWR.
  // A Super Duty or Transit model name alone does not establish its weight class.
  const fiveDigitModels = new Set([
    'Ford C-Max', 'Ford C-Max Energi', 'Ford C-Max Hybrid', 'Ford Edge', 'Ford Escape',
    'Ford Expedition', 'Ford Explorer', 'Ford F-150', 'Ford F-150 Raptor', 'Ford Flex',
    'Ford Fiesta', 'Ford Fiesta ST', 'Ford Focus', 'Ford Focus ST', 'Ford Focus Electric',
    'Ford Fusion', 'Ford Fusion Energi', 'Ford Fusion Hybrid', 'Ford Mustang', 'Ford Mustang Shelby GT',
    'Ford Police Interceptor Sedan', 'Ford Police Interceptor Utility', 'Ford Ranger', 'Ford Taurus',
    'Lincoln MKC', 'Lincoln MKS', 'Lincoln MKT', 'Lincoln MKX', 'Lincoln MKZ', 'Lincoln MKZ Hybrid',
    'Lincoln Navigator',
  ]);
  let nextNotice = 0;

  function issue(field) {
    const vin = field.value.trim().replace(/[a-z]/g, ch => ch.toUpperCase());
    if (!vin) {
      const required = field.required || field.getAttribute('aria-required') === 'true' ||
        field.closest('.details-product-option').querySelector('.marker-required');
      return required ? 'Enter your 17-character VIN.' : '';
    }
    if (!/^[A-HJ-NPR-Z0-9]+$/.test(vin)) {
      return 'Use letters and numbers only. VINs never contain I, O, or Q.';
    }
    if (vin.length !== 17) return 'Your VIN must contain exactly 17 characters.';
    const kit = field.closest(completeKits);
    if (kit) {
      if (/^(.)\1{16}$/.test(vin)) return 'Please enter the VIN from your vehicle. A repeated character is a placeholder.';
      if (/[0UZ]/.test(vin[9])) return 'Check the 10th character of your VIN. The model-year code cannot be 0, U, or Z.';
      const model = field.closest('.details-product-options').querySelector(modelField)?.value.split(' (')[0].trim();
      if (fiveDigitModels.has(model) && !/\d{5}$/.test(vin)) {
        return 'The last five characters of the VIN for this vehicle must be numbers.';
      }
    }
    // The last four positions are numeric across vehicle classes, including heavy trucks.
    if (!/\d{4}$/.test(vin)) return 'The last four characters of your VIN must be numbers.';
    let sum = 0;
    for (let i = 0; i < vin.length; i++) {
      const letter = letters.indexOf(vin[i]);
      const value = letter < 0 ? Number(vin[i]) : Number(values[letter]);
      sum += value * weights[i];
    }
    const remainder = sum % 11;
    return vin[8] === (remainder === 10 ? 'X' : String(remainder)) ? '' :
      'This VIN didn’t pass the check digit test. Please double-check all 17 characters against your vehicle.';
  }

  function notice(field, message) {
    const row = field.closest('.details-product-option');
    let note = row.querySelector('.sm-vin-notice');
    if (!message) {
      if (note) {
        const ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== note.id);
        if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
        else field.removeAttribute('aria-describedby');
        field.removeAttribute('aria-invalid');
        note.remove();
      }
      return;
    }
    if (!note) {
      note = document.createElement('p');
      note.id = 'sm-vin-notice-' + (++nextNotice);
      note.className = 'sm-vin-notice';
      note.setAttribute('role', 'status');
      note.style.cssText = 'margin:6px 0 0;font-size:14px;line-height:1.4;color:#9d3020;';
      row.append(note);
    }
    const ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!ids.includes(note.id)) field.setAttribute('aria-describedby', [...ids, note.id].join(' '));
    if (note.textContent !== message) note.textContent = message;
    field.setAttribute('aria-invalid', 'true');
  }

  function edited(event) {
    const field = event.target;
    if (!field.matches?.(fields) || event.isComposing) return;
    // Keep the native option (and therefore the cart) in sync on typing or paste.
    const clean = field.value.trim().replace(/[a-z]/g, ch => ch.toUpperCase());
    if (clean !== field.value) {
      const offset = field.value.length - field.value.trimStart().length;
      const start = Math.max(0, field.selectionStart - offset);
      const end = Math.max(0, field.selectionEnd - offset);
      field.value = clean;
      field.setSelectionRange(start, end);
    }
    if (field.value.length >= 17 || (event.inputType?.startsWith('delete') && field.closest(completeKits)) ||
        field.closest('.details-product-option').querySelector('.sm-vin-notice')) {
      notice(field, issue(field));
    }
  }

  function guard(event) {
    const product = event.target.closest?.('.product-details');
    if (!product) return;
    for (const field of product.querySelectorAll(fields)) {
      if (field.disabled || !field.getClientRects().length) continue;
      const message = issue(field);
      notice(field, message);
      if (!message) continue;
      event.preventDefault();
      event.stopImmediatePropagation();
      field.focus();
      field.scrollIntoView({ block: 'center' });
      return;
    }
  }

  document.addEventListener('input', edited, true);
  document.addEventListener('change', edited, true);
  document.addEventListener('change', event => {
    if (!event.target.matches?.(modelField) || !event.target.closest(completeKits)) return;
    const field = event.target.closest('.details-product-options')?.querySelector(fields);
    if (field && field.value.length >= 17) notice(field, issue(field));
  }, true);
  document.addEventListener('compositionend', edited, true);
  document.addEventListener('keyup', event => {
    const field = event.target;
    if (!event.isComposing && field.matches?.(fields) && field.closest('.details-product-option').querySelector('.sm-vin-notice')) {
      notice(field, issue(field));
    }
  }, true);
  // Ecwid may redraw a field after the input handler. Reconcile existing warnings
  // with the value in the current control, without flagging untouched fields.
  SMI_DOM_RUNNER.add(function () {
    for (const note of document.querySelectorAll('.sm-vin-notice')) {
      const field = note.closest('.details-product-option')?.querySelector(fields);
      if (field) notice(field, issue(field));
    }
  });
  document.addEventListener('focusout', event => {
    if (event.target.matches?.(fields)) notice(event.target, issue(event.target));
  }, true);
  function onPurchase(event) {
    if (event.button === 0 && event.target.closest?.(addButton)) guard(event);
  }
  // Validate before blur can move the button under the pointer, and also handle
  // keyboard or assistive-technology clicks that have no preceding mousedown.
  document.addEventListener('mousedown', onPurchase, true);
  document.addEventListener('click', onPurchase, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches?.(option + ' input[type="text"]')) guard(event);
  }, true);
  document.addEventListener('submit', event => {
    if (event.target.querySelector(addButton) || event.submitter?.closest(addButton)) guard(event);
  }, true);
})();

/* Match the display to the fitment printed in the kit's Vehicle Model menu. */
(function () {
  const modelSelector = 'select[aria-label="Vehicle Model"]';
  const displaySelector = 'select[aria-label="Choose Your Display"]';
  const states = new WeakMap();

  function setOption(select, value) {
    if (select.value === value) return;
    select.value = value;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function showNotice(display, fit) {
    const row = display.closest('.details-product-option');
    let note = row.querySelector('.sm-display-fit-notice');
    if (!fit) {
      note?.remove();
      return;
    }
    if (note?.dataset.fit === fit) return;
    if (!note) {
      note = document.createElement('p');
      note.className = 'sm-display-fit-notice';
      note.setAttribute('role', 'status');
      row.append(note);
    }
    note.dataset.fit = fit;
    if (fit === 'lincoln-8.0') {
      note.textContent = '⚠️ Choose the standard 8.0″ Sync 3 display for this vehicle. The 8.46″ display won’t fit its screen brackets.';
      return;
    }
    if (fit === 'separate') {
      const link = document.createElement('a');
      link.href = '/products/ford-sync-3-apim-and-screen-complete-upgrade-kit-for-fiesta-transit';
      link.textContent = 'View the Fiesta and Transit kit';
      note.replaceChildren('⚠️ This vehicle uses a different display. ', link, '.');
      return;
    }
    const wrong = fit === 'standard' ? 'recessed' : 'standard';
    note.textContent = '⚠️ A ' + wrong + ' screen won’t fit this vehicle. Choose a ' + fit + ' 8.0″ or 8.46″ display.';
  }

  function sync(box, event) {
    const model = box.querySelector(modelSelector);
    const display = box.querySelector(displaySelector);
    if (!model || !display || !display.options.length) return;
    const previous = states.get(box);
    const fit = model.value.match(/\b(standard|recessed)\s+display\b/i)?.[1].toLowerCase();
    if (!fit) {
      const separate = /\b(?:fiesta|transit)\b.*check separate product listing/i.test(model.value);
      if (separate || previous) {
        if (separate) states.set(box, {model: model.value});
        else states.delete(box);
        showNotice(display, separate ? 'separate' : null);
        setOption(display, display.options[0].value);
      }
      return;
    }

    const base = Array.from(display.options).find(opt => opt.value.toLowerCase().startsWith(fit + ' 8.0'));
    if (!base) return;
    const changedModel = previous ? previous.model !== model.value : event?.target === model;
    const state = previous || {};
    states.set(box, state);
    state.model = model.value;
    if (changedModel) state.last = null;

    const chosen = display.value.match(/^(standard|recessed)\b/i)?.[1].toLowerCase();
    const baseOnly = /^Lincoln (?:MKC|MKZ)\b/i.test(model.value) &&
      box.closest('.ec-store__product-page--438297220, .ec-store__product-page--438667764');
    const compatible = chosen === fit && (!baseOnly || display.value === base.value);
    if (event?.target === display && chosen && !compatible) {
      // Deliver only the compatible value to Ecwid's price and cart handlers.
      display.value = baseOnly ? base.value : (state.last || base.value);
      state.last = display.value;
      showNotice(display, baseOnly ? 'lincoln-8.0' : fit);
      return;
    }

    if (changedModel || !compatible) {
      showNotice(display, null);
      state.last = base.value;
      setOption(display, base.value);
    } else {
      if (state.last !== display.value) showNotice(display, null);
      state.last = display.value;
    }
  }

  function onSelection(event) {
    if (!event.target.matches?.(modelSelector + ', ' + displaySelector)) return;
    const box = event.target.closest('.details-product-options');
    if (box) sync(box, event);
  }

  document.addEventListener('input', onSelection, true);
  document.addEventListener('change', onSelection, true);
  SMI_DOM_RUNNER.add(function () {
    document.querySelectorAll('.details-product-options').forEach(box => sync(box));
  });
})();

/* Use the OEM hub fitment list in each complete kit's product description. */
(function () {
  const kits = '.ec-store__product-page--438297220, .ec-store__product-page--438667764';
  const modelSelector = 'select[aria-label="Vehicle Model"]';
  const yearSelector = 'select[aria-label="Model Year"]';
  const hubSelector = 'select[aria-label="Choose Your Connectivity Upgrade"]';
  const states = new WeakMap();
  const oem = /^Ford OEM USB-C Hub\b/i;

  function fitmentMessage(kit, model, year) {
    const modelYears = model.match(/\((20\d{2})(?:-(20\d{2})|\+)?\)/);
    if (!modelYears || !/^20\d{2}$/.test(year)) {
      return 'Choose your vehicle model and year so we can check whether the Ford OEM USB-C hub fits.';
    }
    // Match trims to the family names in the chart, including police and Super Duty models.
    const family = model.replace(/^(?:Ford|Lincoln)\s+/i, '')
      .replace(/^Police Interceptor (?:Sedan|Utility) \((Taurus|Explorer)\)/i, '$1')
      .replace(/^F-(?:250|350|450)\b/i, 'Super Duty').toLowerCase();
    const chart = kit.querySelector('dialog:is(#sm-upgrade-nav-oem, #sm-upgrade-non-nav-oem) .sm-upgrade-modal__body');
    const entries = chart ? Array.from(chart.querySelectorAll('div > div'), cell =>
      cell.textContent.trim().match(/^([a-z][a-z\d -]*?)\s+(20\d{2})(?:\s*[–—-]\s*(20\d{2}))?$/i)
    ).filter(Boolean) : [];
    if (!entries.length) return 'We couldn’t verify the OEM hub fit for this vehicle. Choose the USB-C hub with built-in wireless for a fit that works with all vehicles.';
    const listed = entries.some(([, name, first, last = first]) =>
      family.startsWith(name.toLowerCase() + ' ') && year >= first && year <= last);
    if (listed && year >= modelYears[1] && (!modelYears[2] || year <= modelYears[2])) return '';
    return "Unfortunately the Ford OEM USB-C hub won't fit this vehicle with our available bezels. For USB-C, please choose the hub with built in wireless Apple CarPlay and Android Auto as these will fit all vehicles.";
  }

  function sync(select, event) {
    const kit = select.closest(kits);
    const box = select.closest('.details-product-options');
    if (!kit || !box) return;
    const model = box.querySelector(modelSelector)?.value;
    const year = box.querySelector(yearSelector)?.value;
    if (model == null || year == null) return;
    const row = select.closest('.details-product-option');
    const note = row.querySelector('.sm-hub-fit-notice');
    const previous = states.get(select);
    const details = model + '|' + year;
    const warning = oem.test(select.value) && fitmentMessage(kit, model, year);
    if (!warning) {
      if (previous?.details !== details || previous?.value !== select.value) note?.remove();
      states.set(select, { details, value: select.value });
      return;
    }

    const wired = Array.from(select.options).find(option => /^No upgrade\b/i.test(option.value));
    const prior = previous && !oem.test(previous.value) && Array.from(select.options).find(option => option.value === previous.value && option.index > 0);
    const fallback = prior || wired || select.options[0];
    select.value = fallback.value;
    states.set(select, { details, value: select.value });
    if (!event || event.target !== select) {
      // Ecwid must also remove the surcharge when the vehicle changes or a saved choice is restored.
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const message = note || document.createElement('p');
    message.className = 'sm-hub-fit-notice';
    message.setAttribute('role', 'status');
    message.textContent = '⚠️ ' + warning;
    row.insertBefore(message, row.querySelector('.sm-connectivity-summary'));
  }

  function onSelection(event) {
    if (!event.target.matches?.([modelSelector, yearSelector, hubSelector].join(','))) return;
    const hub = event.target.closest('.details-product-options')?.querySelector(hubSelector);
    if (hub) sync(hub, event);
  }
  document.addEventListener('input', onSelection, true);
  document.addEventListener('change', onSelection, true);
  SMI_DOM_RUNNER.add(() => document.querySelectorAll(hubSelector).forEach(select => sync(select)));
})();

/* Recover the price row when Ecwid hydrates offer content into a breadcrumb node. */
SMI_DOM_RUNNER.add(function(){
 document.querySelectorAll('.product-details__sidebar > .ec-breadcrumbs').forEach(function(row){
  // The affected Safari page retained breadcrumb attributes on its price wrapper.
  // Match the native offer and price together so real navigation is untouched.
  var offer=row.querySelector(':scope > .product-details-module__content[itemprop="offers"]');
  if(!offer||!offer.querySelector(':scope > .product-details__product-price[itemprop="price"]'))return;
  row.classList.remove('ec-breadcrumbs');
  row.classList.add('product-details-module','product-details__product-price-row');
  if(row.getAttribute('itemprop')==='category')row.removeAttribute('itemprop');
  if(row.getAttribute('aria-label')==='Breadcrumbs')row.removeAttribute('aria-label');
  if(row.getAttribute('role')==='region')row.removeAttribute('role');
 });
});

/* Migrate remaining legacy support links in native Ecwid sections and SPA content. */
SMI_DOM_RUNNER.add(function(){
 document.querySelectorAll('a[href*="support.simplymichigan.co"]').forEach(function(link){
  try{
   var old=new URL(link.getAttribute('href'),location.href);
   if(old.hostname!=="support.simplymichigan.co")return;
   var article=old.pathname.match(/^\/articles\/(\d+)/),category=old.pathname.match(/^\/categories\/(\d+)/);
   var target=/^\/contact(?:-us)?\/?$/.test(old.pathname)?'https://simplymichigan.co/contact-us':
    article&&article[1]==='104297'?'https://simplymichigan.co/install':
    'https://simplymichigan.co/support'+(article?'#article='+article[1]:category?'#category='+category[1]:'');
   link.setAttribute('href',target);
  }catch(error){}
 });
});

/* Contact page enhancement: bundled to avoid a second network request. */
(function(){
'use strict';
if(window.SMI_TROUBLESHOOT_CONTACT)return;
const key='sm-troubleshooting-handoff',ttl=30*60*1000;
function read(){
 try{const id=new URL(location.href).searchParams.get('troubleshooting'),data=JSON.parse(sessionStorage.getItem(key)||'null');
  if(!data||!id||data.id!==id||typeof data.created!=='number'||Date.now()-data.created>ttl||data.created>Date.now()||typeof data.summary!=='string'||data.summary.length>16000)return null;
  return data;
 }catch(e){return null;}
}
function setValue(el,value){const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
const mobileContact = matchMedia('(max-width:760px)');
function syncPhoneNote(description){
 if (!description) return;
 const disclosure = description.querySelector('.sm-contact-phone');
 if (mobileContact.matches) {
  if (disclosure) return;
  const heading = Array.from(description.querySelectorAll('p > strong:only-child'))
   .find(strong => strong.textContent.trim() === 'A quick note about phone support');
  const title = heading?.parentElement;
  const body = title?.nextElementSibling;
  if (body?.tagName !== 'P' || !body.textContent.trim()) return;
  const details = document.createElement('details');
  details.className = 'sm-contact-phone';
  const summary = document.createElement('summary');
  title.before(details);
  summary.append(...title.childNodes);
  details.append(summary, body);
  title.remove();
 } else if (disclosure) {
  const title = document.createElement('p');
  title.append(...disclosure.querySelector('summary').childNodes);
  disclosure.replaceWith(title, disclosure.querySelector('p'));
 }
}
// Restyle Ecwid's existing controls without replacing its form or submit handler.
function decorate(form,native){
 if(form.dataset.smContactDesign)return;
 const grid=form.closest('.section__grid'),content=grid?.closest('.section__content'),intro=grid?.querySelector('h1')?.closest('.order-1');
 if(!grid||!content||!intro)return;
 form.dataset.smContactDesign='20261019';form.classList.add('sm-contact-form');
 grid.classList.add('sm-contact-layout');content.classList.add('sm-contact-content');content.parentElement.classList.add('sm-contact-spacing');intro.classList.add('sm-contact-intro');form.parentElement.classList.add('sm-contact-form-column');
 const heading=intro.querySelector('h1'),description=intro.querySelector('h1')?.parentElement.nextElementSibling;
 if(description)description.classList.add('sm-contact-description');
 const eyebrow=document.createElement('p');eyebrow.className='sm-contact-eyebrow';eyebrow.textContent='Here to help';heading.before(eyebrow);
 const title=document.createElement('div');title.className='sm-contact-form-heading';title.innerHTML='<h2>Send us a message</h2><span>* Required</span>';form.prepend(title);
 // Copy and placeholders live in Ecwid, so the first render matches the enhanced form.
 ['name','email','additionalNote','message'].forEach(suffix=>{const input=form.querySelector('[id$="-'+suffix+'"]');if(!input)return;const field=input.parentElement;field.dataset.smContactField=suffix;if(input.required)field.dataset.smContactRequired='true';});
 const submit=form.querySelector('button[id$="-submit-button"]');
 if(submit)submit.parentElement.dataset.smContactActions='true';
 const photoNote=native.parentElement.querySelector(':scope > div.mt-2');
 if(photoNote)photoNote.classList.add('sm-contact-photo-note');
 /* Contact styles live in site.css so they apply before this enhancer runs. */
}

function mount(){
 if(!/^\/(?:en\/)?contact-us\/?$/.test(location.pathname))return;
 const data=read();
 const native=document.querySelector('textarea[id^="contact-us-"][id$="-message"]'),form=native?.closest('form');
 if(!form)return;
 decorate(form,native);
 syncPhoneNote(document.querySelector('.sm-contact-description'));
 if(form.dataset.smTroubleshooting)return;
 if(!data){if(new URL(location.href).searchParams.has('troubleshooting')&&!document.getElementById('sm-results-unavailable')){const warning=document.createElement('p');warning.id='sm-results-unavailable';warning.setAttribute('role','status');warning.append('Your troubleshooting results are no longer available in this tab. ');const resume=document.createElement('a');resume.href='https://simplymichigan.co/support';resume.textContent='Visit the support center';warning.append(resume,' or paste your copied results into the message below.');form.prepend(warning);}return;}
 form.dataset.smTroubleshooting='true';
 const label=form.querySelector('label[for="'+native.id+'"]'),required=native.required;
 const comment=native.cloneNode(false);comment.id=native.id+'-comment';comment.removeAttribute('name');comment.value=native.value;comment.required=required;comment.placeholder='Add your question or anything else we should know. Your troubleshooting results will be included automatically.';
 const separator='\n\n--- Troubleshooting results ---\n';
 if(comment.value.includes(separator))comment.value=comment.value.split(separator)[0];
 native.insertAdjacentElement('afterend',comment);native.hidden=true;native.style.setProperty('display','none','important');native.required=false;native.setAttribute('aria-hidden','true');if(label)label.htmlFor=comment.id;
 const notice=document.createElement('div');notice.className='sm-attached-results';notice.innerHTML='<div class="sm-attached-heading"><span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="m5 12 4 4L19 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><strong>Troubleshooting results attached</strong></div><p>We’ll receive your answers with this message.</p><details><summary>View attached results</summary><pre></pre></details><button type="button">Remove results</button>';
 notice.querySelector('pre').textContent=data.summary;
 if(!document.getElementById('sm-attached-results-style')){const css=document.createElement('style');css.id='sm-attached-results-style';css.textContent='.sm-attached-results{background:#f0f7f2;border:1px solid #c4ddcb;border-radius:10px;padding:18px;margin:0 0 26px;color:#245c3c;font:inherit;line-height:1.5}.sm-attached-heading{display:flex;gap:10px;align-items:flex-start}.sm-attached-heading>span{display:grid;place-items:center;flex:none;background:#28744b;color:#fff;border-radius:50%;width:24px;height:24px}.sm-attached-heading>span svg{display:block;width:16px!important;height:16px!important;max-width:16px;max-height:16px;fill:none;flex:none;stroke:currentColor}.sm-attached-results strong{font-size:16px}.sm-attached-results p,.sm-attached-results summary,.sm-attached-results button{font-size:14px}.sm-attached-results p{margin:8px 0 12px}.sm-attached-results summary{cursor:pointer;text-decoration:underline}.sm-attached-results pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:13px;max-height:260px;overflow:auto;background:#fff;padding:12px;margin-top:10px;color:#252729}.sm-attached-results button{margin-top:12px;background:transparent;border:1px solid #8aab96;border-radius:5px;padding:7px 12px;color:#245c3c;cursor:pointer}';document.head.appendChild(css);}
 const sync=()=>setValue(native,comment.value+separator+data.summary);
 comment.addEventListener('input',sync);
 const submit=e=>{if(!comment.reportValidity()){e.preventDefault();e.stopImmediatePropagation();return;}sync();};
 form.addEventListener('submit',submit,true);
 const order=form.querySelector('input[id$="-additionalNote"]');if(order&&!order.value&&typeof data.order==='string'&&/^SM\d+$/.test(data.order))setValue(order,data.order);
 sync();document.getElementById('sm-results-unavailable')?.remove();form.prepend(notice);
 notice.querySelector('button').addEventListener('click',()=>{observer.disconnect();form.removeEventListener('submit',submit,true);setValue(native,comment.value);native.hidden=false;native.style.removeProperty('display');native.required=required;native.removeAttribute('aria-hidden');if(label)label.htmlFor=native.id;comment.remove();notice.remove();try{sessionStorage.removeItem(key);const url=new URL(location.href);url.searchParams.delete('troubleshooting');history.replaceState(history.state,'',url.href)}catch(e){}native.focus();});
 // Clear the temporary handoff only after Ecwid displays its success state.
 const observer=new MutationObserver(()=>{
  if(!form.isConnected){observer.disconnect();return;}
  const sent=native.disabled&&!form.querySelector('button[id$="-submit-button"]')&&Array.from(form.querySelectorAll('p')).some(p=>p.textContent.trim()==='Your message has been sent');
  if(!sent)return;observer.disconnect();comment.disabled=true;
  notice.querySelector('strong').textContent='Your troubleshooting results were included with your message.';
  notice.querySelector('p').remove();notice.querySelector('button').remove();
  try{sessionStorage.removeItem(key);const url=new URL(location.href);url.searchParams.delete('troubleshooting');history.replaceState(history.state,'',url.href)}catch(e){}
 });
 observer.observe(document.body,{childList:true,subtree:true});
}
mobileContact.addEventListener('change', mount);
window.SMI_TROUBLESHOOT_CONTACT={mount};
// Let Ecwid finish hydrating its native form before attaching behavior.
// The native-markup stylesheet already supplies the layout during this interval.
if(typeof SMI_DOM_RUNNER!=='undefined')SMI_DOM_RUNNER.add(mount);else mount();
})();


/* Use Ecwid's existing 800px derivative for small Instant Site product cards.
   Keep this early: replacing a pending oversized image can cancel its download.
   Product detail galleries, zoom images, and uploaded originals are not changed. */
(function(){
 var selector='.ins-tile__product-card .ins-picture--full',states=new WeakMap();
 function restore(picture,state){
  state.sources.forEach(function(item){if(item.node.parentElement===picture&&item.node.srcset===state.url)item.node.srcset=item.srcset});
  if(state.img.getAttribute('src')===state.url)state.img.setAttribute('src',state.src);
  picture.removeAttribute('data-sm-card-thumbnail');
 }
 function optimize(){
  document.querySelectorAll(selector).forEach(function(picture){
   var img=picture.querySelector('img'),sources=Array.from(picture.querySelectorAll('source'));
   if(!img)return;
   var state=states.get(picture),width=img.getBoundingClientRect().width;
   if(width>400){if(state)restore(picture,state);return}
   if(width<=0)return;
   // Ecwid supplies the medium derivative as the 1x image for its 500px breakpoint.
   var medium=sources.find(function(source){return source.media==='(min-width: 500px)'});
   if(!medium)return;
   if(state&&state.img===img){
    if(state.failed&&medium.srcset===state.medium)return;
    if(sources.every(function(source){return source.srcset===state.url}))return;
   }
   // Do not add another download when a fast connection/cache has finished the image.
   if(img.complete&&img.naturalWidth>0)return;
   var options=medium.srcset.split(',');
   if(options.length<2)return;
   var url=options[0].trim().split(/\s+/)[0];
   if(!/^https:\/\/d2j6dbq0eux0bg.cloudfront.net\/images\/20154142\/products\/\d+\/\d+\.(?:jpg|png|webp)$/.test(url))return;
   if(url.slice(0,url.lastIndexOf('/'))!==img.src.slice(0,img.src.lastIndexOf('/')))return;
   if(state&&state.onError)state.img.removeEventListener('error',state.onError);
   state={img:img,url:url,src:img.getAttribute('src'),medium:medium.srcset,sources:sources.map(function(source){return{node:source,srcset:source.srcset}}),failed:false};
   state.onError=function(){if(states.get(picture)!==state)return;state.failed=true;restore(picture,state)};
   states.set(picture,state);
   img.addEventListener('error',state.onError,{once:true});
   sources.forEach(function(source){source.srcset=url});
   img.src=url;
   picture.setAttribute('data-sm-card-thumbnail','800');
  });
 }
 optimize();
 SMI_DOM_RUNNER.add(optimize);
 var resizeTimer;
 window.addEventListener('resize',function(){clearTimeout(resizeTimer);resizeTimer=setTimeout(optimize,150)});
})();

/* Mobile product previews: navigate Ecwid's existing swipe gallery, not a second gallery. */
(function(){
 var states=new WeakMap(),mobile=window.matchMedia('(max-width: 767px)');
 function imageURL(slide){
  var image=slide.querySelector('.details-gallery__thumb-bg');
  var match=image&&image.style.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
  return match?match[1]:'';
 }
 function remove(gallery,state){
  if(state){state.scroller.removeEventListener('scroll',state.onScroll);cancelAnimationFrame(state.frame);state.row.remove();states.delete(gallery)}
  gallery.classList.remove('sm-mobile-gallery');
 }
 function enhance(){
  if(!SMI_DOM_RUNNER.ready())return;
  document.querySelectorAll('.product-details__gallery').forEach(function(gallery){
   var state=states.get(gallery),scroller=gallery.querySelector('.details-gallery__thumbs');
   // Only enhance the native horizontal mobile layout, and only after our CSS is ready.
   if(!mobile.matches||!scroller||getComputedStyle(scroller).overflowX!=='auto'||getComputedStyle(gallery).getPropertyValue('--sm-mobile-previews').trim()!=='1'){
    remove(gallery,state);return;
   }
   var slides=Array.prototype.filter.call(scroller.children,function(slide){return slide.classList.contains('details-gallery__thumb')});
   var urls=slides.map(imageURL),signature=urls.join('|');
   if(slides.length<2||urls.some(function(url){return !url})){remove(gallery,state);return}
   if(state&&state.scroller===scroller&&state.signature===signature&&state.row.isConnected){state.slides=slides;return}
   remove(gallery,state);
   var row=document.createElement('div');row.className='sm-gallery-previews';
   row.setAttribute('role','group');row.setAttribute('aria-label','Product image previews');
   state={scroller:scroller,slides:slides,row:row,signature:signature,frame:0,selected:-1};
   var buttons=urls.map(function(url,index){
    var button=document.createElement('button'),image=document.createElement('img');
    button.type='button';button.className='sm-gallery-preview';
    button.setAttribute('aria-label','View image '+(index+1)+' of '+urls.length);
    button.setAttribute('aria-pressed','false');
    // Reuse the exact gallery URL so the browser can reuse its existing request/cache.
    image.alt='';image.width=64;image.height=64;image.loading='lazy';image.decoding='async';image.src=url;
    button.appendChild(image);row.appendChild(button);
    button.addEventListener('click',function(){
     var left=state.slides[index].getBoundingClientRect().left-scroller.getBoundingClientRect().left+scroller.scrollLeft;
     scroller.scrollTo({left:left,behavior:'instant'});update();
    });
    button.addEventListener('keydown',function(event){
     var next=event.key==='ArrowRight'?Math.min(index+1,buttons.length-1):event.key==='ArrowLeft'?Math.max(index-1,0):event.key==='Home'?0:event.key==='End'?buttons.length-1:-1;
     if(next<0)return;event.preventDefault();buttons[next].focus({preventScroll:true});buttons[next].click();
    });
    return button;
   });
   function update(){
    if(!row.isConnected)return;
    var left=scroller.getBoundingClientRect().left,closest=0,distance=Infinity;
    state.slides.forEach(function(slide,index){var delta=Math.abs(slide.getBoundingClientRect().left-left);if(delta<distance){distance=delta;closest=index}});
    if(state.selected===closest)return;state.selected=closest;
    buttons.forEach(function(button,index){button.setAttribute('aria-pressed',String(index===closest))});
    // Keep the selected preview visible without scrolling the page vertically.
    var rect=buttons[closest].getBoundingClientRect(),bounds=row.getBoundingClientRect();
    if(rect.left<bounds.left)row.scrollLeft-=bounds.left-rect.left;
    else if(rect.right>bounds.right)row.scrollLeft+=rect.right-bounds.right;
   }
   state.onScroll=function(){if(state.frame)return;state.frame=requestAnimationFrame(function(){state.frame=0;update()})};
   scroller.addEventListener('scroll',state.onScroll,{passive:true});
   gallery.appendChild(row);gallery.classList.add('sm-mobile-gallery');states.set(gallery,state);update();
  });
 }
 SMI_DOM_RUNNER.add(enhance);
 window.addEventListener('resize',enhance);
 // A delayed stylesheet must not leave unstyled preview buttons on the page.
 document.addEventListener('load',function(event){if(event.target.tagName==='LINK')enhance()},true);
 window.addEventListener('load',enhance,{once:true});
})();
(()=>{const e=document,t=t=>e.createElement(t),o=/(apim-(and-screen|replacement)|8-to-12|audio-control-module|amplifier-replacement|sync-3-usb-hub|2015-2018-mustang-4-to-8|2019-2022-mustang-4-to-8|2019-2023-ranger-4-to-8|2017-2019-f-250-f-350-super-duty-4-to-8|2013-2014-f-150-4-to-8|2015-2017-f-150-4-to-8|2018-2020-f-150-4-to-8|2020-2022-f-250-350-super-duty-4-to-8)/,s={d:"Choose Your Display",s:"SimplyCare Coverage",c:"Connectivity Upgrade Options",v:'4" to 8" Conversions',u:"Choose Based on Your Current System",r:"Trying to match your current color and you're unsure of what color you need?"},a=e=>(e||"").replace(/\s+/g," ").trim().toLowerCase();function updateColorHelp(options){
 if(!options)return;
 let source=e.getElementById("sm-trim-color-guide"),button=options.querySelector('.sm-po-help-button[data-help="r"]');
 if(!source||!button)return;
 let label=source.getAttribute("data-sm-help-label");
 if(!label)return;
 if(button.textContent!==label)button.textContent=label;
 button.classList.add("sm-po-color-help");
 button.setAttribute("aria-haspopup","dialog");
 button.setAttribute("aria-label",label+": bezel and trim color");
}
function l(){if(!SMI_DOM_RUNNER.ready())return;let s=location.pathname,l=o.test(s);if(e.documentElement.classList.toggle("sm-product-options-active",l),!l)return;let i=e.querySelector(".details-product-options");updateColorHelp(i);if(!i)return;let r=[...i.querySelectorAll(":scope > .details-product-option")];if(!r.length)return;
// Reconcile if Ecwid replaces rows or their labels without changing the URL.
let previous=i.smOptionsState,titles=r.map(row=>{let title=row.querySelector(".details-product-option__title");if(!title)return "";let copy=title.cloneNode(true);copy.querySelectorAll(".sm-po-help-button").forEach(button=>button.remove());return a(copy.textContent)});
if(previous&&previous.path===s&&previous.rows.length===r.length&&r.every((row,index)=>row===previous.rows[index]&&titles[index]===previous.titles[index]&&row.classList.contains("sm-po-card"))&&previous.additions.every(node=>i.contains(node)))return;
i.querySelectorAll(".sm-po-help-button").forEach(button=>button.remove());
/* Section boundaries follow field names, never a fixed number of options.
   Keep Ecwid's original controls and order; only add the section headings. */
let profile=s.includes("sync-3-usb-hub")
 ? {headings:["Choose Your Hub","Trade-In Details"],start:/^are you trading in/}
 : s.includes("ford-f-150-f-250-sync-3-8-to-12")
 ? {headings:["Truck & Upgrade Details","Optional Upgrades"],start:/connectivity upgrade|extended warranty|upload a vin|include a complimentary sync 3\.4 update usb drive/}
 : {headings:["Vehicle Details","Optional Upgrades"],start:/extended warranty|simplycare|connectivity upgrade|upgrade to hd sync 4 display|4(?:"|-inch)?\s*to\s*8/};
let c=titles.findIndex(title=>profile.start.test(title)),p=profile.headings;
if(c<0)c=r.length;
i.querySelectorAll(".sm-po-section-heading,.sm-po-section-intro").forEach(e=>e.remove());let f=s.includes("8-to-12")?r.findIndex(e=>/did you read the entire product page/.test(a((e.querySelector(".details-product-option__title")||e.querySelector("label")||{}).textContent))):-1;f<=c&&(f=-1);p.push("Review & Confirm");let d=!1;r.forEach((e,o)=>{if(0===o||o===c||o===f){let s=t("h3"),a=o===f?3:o?2:1;if(s.className="sm-po-section-heading",s.innerHTML=`<span class=sm-po-step-number>${a}</span><span>${p[a-1]}</span>`,i.insertBefore(s,e),!o&&c>0){let o=t("p");o.className="sm-po-section-intro",i.insertBefore(o,e)}}let l=e.querySelector(".details-product-option__title")||e.querySelector("label"),n=a(l&&l.textContent);e.classList.add("sm-po-card"),e.classList.toggle("sm-po-hub-size-confirmation",s.includes("sync-3-usb-hub")&&/measured.*usb hub/.test(n)),e.dataset.smPoKind=/replacement usb hub|which usb hub/.test(n)?"conditional":(s.includes("apim-and-screen")||s.includes("2015-2018-mustang-4-to-8")||s.includes("2019-2022-mustang-4-to-8")||s.includes("2019-2023-ranger-4-to-8")||s.includes("2017-2019-f-250-f-350-super-duty-4-to-8")||s.includes("2013-2014-f-150-4-to-8")||s.includes("2015-2017-f-150-4-to-8")||s.includes("2018-2020-f-150-4-to-8")||s.includes("2020-2022-f-250-350-super-duty-4-to-8"))&&o>=c||/4(?:"|-inch)?\s*to\s*8|simplycare|extended warranty|wireless|connectivity upgrade|authentic usb-c|upload a (?:picture|vin)/.test(n)?"optional":"required",e.dataset.smNote="vehicle model"===n?"vehicle":"vin"===n?"vin":s.includes("apim-and-screen")&&/choose your display/.test(n)?"display":/connectivity upgrade/.test(n)?"connectivity":/upload a vin/.test(n)?"vin-photo":"";let r=/upgrade path/.test(n)&&!s.includes("ford-expedition-sync-3-8-to-12")?"u":/bezel and trim color/.test(n)?"r":/choose your display/.test(n)?"d":/extended warranty|simplycare/.test(n)?"s":/4(?:"|-inch)?\s*to\s*8/.test(n)?"v":!d&&/connectivity upgrade|built-in wireless/.test(n)?"c":"";if(r&&l&&!l.querySelector(".sm-po-help-button")){d=d||"c"===r;let e=t("button");e.type="button",e.className="sm-po-help-button",e.dataset.help=r,e.textContent="?",l.append(e)}let u=/^vehicle model$/.test(n)?"Select your vehicle":/^model year$/.test(n)?"Select model year":/choose your display/.test(n)?"Select your display type":"vin"===n?"Enter your 17 character VIN":"",m=u&&e.querySelector(".form-control__placeholder-inner");m&&(m.textContent=u)}),i.dataset.sm=s,i.smOptionsState={path:s,rows:r,titles:titles,additions:[...i.querySelectorAll(".sm-po-section-heading,.sm-po-section-intro,.sm-po-help-button")]} }e.addEventListener("click",o=>{let a=o.target.closest(".sm-po-help-button");if(a){o.preventDefault(),o.stopPropagation();let l=a.dataset.help,n=e.querySelector(".sm-po-dialog");n||(n=t("dialog"),n.className="sm-po-dialog",e.body.append(n)),n.dataset.help=l,n.innerHTML=`<div class=sm-po-dialog__header><h2 class=sm-po-dialog__title>${s[l]}</h2><button type=button class=sm-po-dialog__close aria-label=Close>×</button></div><div class=sm-po-dialog__body>${"<p class=sm-po-copy><b></b><span></span></p>".repeat(3)}<a class=sm-po-dialog__link href=https://simplymichigan.co/support#article=104443-4-to-8-conversion-overview target=_blank>Read the conversion overview</a></div>`;if(l==="s"&&location.pathname.includes("/ford-sync-4-apim-replacement-")){
 n.querySelector(".sm-po-dialog__body").textContent="SimplyCare adds 2 years to the included 1 year hardware warranty for a total of 3 years.";
}else if(l==="r"){
 let source=e.getElementById("sm-trim-color-guide"),content=source&&source.querySelector(".sm-trim-guide-content");
 if(content){
  n.querySelector(".sm-po-dialog__title").textContent=source.getAttribute("data-sm-help-title");
  let body=n.querySelector(".sm-po-dialog__body"),copy=content.cloneNode(true);
  body.replaceChildren(copy);
  copy.querySelectorAll("img").forEach(img=>{img.loading="eager"});
 }
}
n.showModal()}let l=o.target.closest(".sm-po-dialog__close");l&&l.closest("dialog").close()}),SMI_DOM_RUNNER.add(l)})();


/* Keep the complimentary Sync 3.4 USB drive with the optional upgrades. */
SMI_DOM_RUNNER.add(function(){
 if(!location.pathname.includes("8-to-12"))return;
 document.querySelectorAll(".details-product-option").forEach(function(card){
  var title=card.querySelector(".details-product-option__title")||card.querySelector("label");
  if(title&&/include a complimentary sync 3\.4 update usb drive/i.test(title.textContent||"")){
   card.classList.add("sm-po-card");
   card.dataset.smPoKind="optional";
  }
 });
});

(function(){
var D={Ford:{"C-Max":[2013,2015,"Standard"],Edge:[2011,2015,"Recessed"],Escape:[2013,2015,"Standard"],Expedition:[2015,2015,"Standard"],Explorer:[2011,2016,"Recessed"],"F-150":[2013,2015,"F150"],"F-250":[2013,2016,"Recessed"],"F-350":[2013,2016,"Recessed"],"F-450":[2013,2016,"Recessed"],Fiesta:[2013,2015,"Special"],Flex:[2013,2015,"Recessed"],Focus:[2012,2015,"Standard"],Fusion:[2013,2016,"Standard"],Mustang:[2015,2015,"Standard"],Taurus:[2013,2015,"Recessed"],Transit:[2015,2015,"Special"]},Lincoln:{MKC:[2015,2015,"Standard"],MKS:[2013,2015,"Recessed"],MKT:[2013,2015,"Recessed"],MKX:[2011,2016,"Recessed"],MKZ:[2013,2016,"Standard"],Navigator:[2015,2015,"Standard"]}};
var A={Ford:{"Bronco Sport":[2021,2024],Maverick:[2022,2024],"Transit Connect":[2016,2023],"Expedition MAX":[2018,2021],"C-Max":[2013,2018],Edge:[2011,2020],Escape:[2013,2022],Expedition:[2015,2024],Explorer:[2011,2024],"F-150":[2013,2024],"F-250":[2013,2024],"F-350":[2013,2024],"F-450":[2013,2024],Fiesta:[2013,2019],Flex:[2013,2019],Focus:[2012,2018],Fusion:[2013,2020],Mustang:[2015,2023],Taurus:[2013,2019],Transit:[2015,2024],EcoSport:[2018,2022],Ranger:[2019,2023]},Lincoln:{Aviator:[2020,2024],Continental:[2017,2020],Corsair:[2020,2022],MKC:[2015,2019],MKS:[2013,2016],MKT:[2013,2019],MKX:[2011,2018],MKZ:[2013,2020],Nautilus:[2019,2020],Navigator:[2015,2021]}};
// Keep SYNC 3 order years independent of Lite and SYNC 4 extensions to the finder.
// Earlier converted vehicles retain their existing eligibility and Ecwid year warnings.
var apimRanges={
 "Ford Bronco Sport":A.Ford["Bronco Sport"],"Ford Maverick":A.Ford.Maverick,
 "Ford Transit Connect":A.Ford["Transit Connect"],"Ford Expedition MAX":A.Ford["Expedition MAX"],
 "Ford Edge":A.Ford.Edge,"Ford Explorer":A.Ford.Explorer,
 "Lincoln Aviator":A.Lincoln.Aviator,"Lincoln Continental":A.Lincoln.Continental,
 "Lincoln Corsair":A.Lincoln.Corsair,"Lincoln Nautilus":A.Lincoln.Nautilus,"Lincoln Navigator":A.Lincoln.Navigator
};
// Only verified standalone APIMs for these screens. Do not assume display or hub fitment.
var apimScreens={"Bronco Sport":"8",Maverick:"8","Transit Connect":"6.5",Aviator:"10.1",Continental:"8",Corsair:"8",Nautilus:"8"};
function apimScreen(model,year){
 if(model==="Navigator"&&year>=2018)return "10";
 return apimScreens[model]
}
function portraitExplorer(model,year){return model==="Explorer"&&year>=2020&&year<=2024}
/* Factory 4-inch SYNC 3 Lite replacement ranges from the published product fitment table.
   These ranges describe applications, not universal APIM interchangeability. */
var L={"F-150":[2018,2020],Expedition:[2018,2021],"Expedition MAX":[2018,2021],EcoSport:[2018,2022],Mustang:[2019,2023],Ranger:[2019,2023],Edge:[2019,2019],Escape:[2020,2022],"F-250":[2020,2022],"F-350":[2020,2022],Transit:[2020,2025]};
function finderVehicles(source){
 var result={};Object.keys(source).forEach(function(make){result[make]={};Object.keys(source[make]).forEach(function(model){result[make][model]=source[make][model].slice()})});
 Object.keys(L).forEach(function(model){var range=L[model],existing=result.Ford[model];if(existing){existing[0]=Math.min(existing[0],range[0]);existing[1]=Math.max(existing[1],range[1])}else result.Ford[model]=[range[0],range[1],"Unverified"]});return result
}
/* All four finders share the replacement catalog; D only limits Sync 2 conversions.
   Retain existing display guidance where known, otherwise offer a fitment check. */
var F=finderVehicles(A);
Object.keys(F).forEach(function(make){Object.keys(F[make]).forEach(function(model){var conversion=(D[make]||{})[model];F[make][model][2]=conversion?conversion[2]:"Unverified"})});
/* Navigator display fitment is confirmed here for 2015 only. */
F.Lincoln.Navigator[2]={2015:"Standard"};
/* Confirmed standard replacement display for 2019–2023 Ranger. */
F.Ford.Ranger[2]="Standard";
// Factory screen applications only. Navigation and screen size must both match.
var sync4Ranges={
  8:{Bronco:[2021,2023],Escape:[2023,2026],"F-150":[2021,2023],"F-250":[2023,2026],"F-350":[2023,2026],"F-450":[2023,2026]},
  12:{Bronco:[2021,2026],Expedition:[2022,2024],"Expedition MAX":[2022,2024],"F-150":[2021,2026],"F-150 Lightning":[2022,2025],"F-250":[2022,2026],"F-350":[2022,2026],"F-450":[2022,2026],Transit:[2022,2026],"E-Transit":[2022,2026]}
};
var legacyFord=finderVehicles(A).Ford;
function sync4Fits(model,year,size){
 var range=sync4Ranges[size][model];
 return !!range&&year>=range[0]&&year<=range[1]
}
function legacyFits(model,year){
 var range=legacyFord[model];
 return !!range&&year>=range[0]&&year<=range[1]
}
Object.values(sync4Ranges).forEach(function(models){
 Object.keys(models).forEach(function(model){
  var range=models[model],old=F.Ford[model];
  if(old)old[1]=Math.max(old[1],range[1]);
  else F.Ford[model]=[range[0],range[1],"Unverified"]
 })
});
A=F;
var P="https://simplymichigan.co/products/",U={s4non:P+"ford-sync-4-apim-replacement-without-navigation-8-display",s4nav:P+"ford-sync-4-apim-replacement-with-navigation-8-display",s412:P+"ford-sync-4-apim-replacement-with-navigation-12-display",n:P+"ford-lincoln-sync-3-apim-and-screen-complete-upgrade-kit-without-navigation",y:P+"ford-lincoln-sync-3-apim-and-screen-complete-upgrade-kit-with-navigation",t:P+"ford-f-150-f-250-sync-3-8-to-12-screen-upgrade-kit",exp12:P+"2018-2021-ford-expedition-sync-3-8-to-12-oem-style-screen-upgrade-kit",s:P+"ford-sync-3-apim-and-screen-complete-upgrade-kit-for-fiesta-transit",f1314:P+"2013-2014-f-150-4-to-8-complete-sync-3-upgrade-kit",f1517:P+"2015-2017-f-150-4-to-8-complete-sync-3-upgrade-kit",f4:P+"2018-2020-f-150-4-to-8-complete-sync-3-upgrade-kit",sd1719:P+"2017-2019-f-250-f-350-super-duty-4-to-8-complete-sync-3-upgrade-kit",sd4:P+"2020-2022-f-250-350-super-duty-4-to-8-complete-sync-3-upgrade-kit",m1518:P+"2015-2018-mustang-4-to-8-complete-sync-3-upgrade-kit",m4:P+"2019-2022-mustang-4-to-8-complete-sync-3-upgrade-kit",r4:P+"2019-2023-ranger-4-to-8-complete-sync-3-upgrade-kit",an:P+"ford-lincoln-sync-3-apim-replacement-with-navigation",ax:P+"ford-lincoln-sync-3-apim-replacement-without-navigation",lite:P+"ford-sync-3-lite-apim-replacement-for-4-non-touchscreen-systems",ds:P+"sync-3-display-screen-replacement-standard",dr:P+"sync-3-display-screen-replacement-recessed",d4:P+"sync-4-8-46-display-with-sync-3-conversion-bracket",acm:P+"audio-control-module-acm-receiver",g:"https://simplymichigan.co/support#article=104443-4-to-8-conversion-overview",e:"https://simplymichigan.co/upgrade_guide",c:"https://simplymichigan.co/contact-us"};
/* Product-card presentation only: the existing finder branches remain authoritative. */
var FINDER_CATALOG={},FINDER_CONTENT=null;
var FINDER_HUB = P+"sync-3-usb-hub-with-built-in-wireless-apple-carplay-android-auto-and-pd-30w-fast-charging";
/* Catalog copy is stored in Ecwid Custom JavaScript as inert JSON, not in this asset. */
function finderLoadCatalog(){
 if(FINDER_CONTENT)return true;
 var el=document.getElementById('sm-finder-catalog-data');if(!el)return false;
 try{var content=JSON.parse(el.textContent);content.products.forEach(function(row){var url=row[0]==='hub'?FINDER_HUB:U[row[0]];if(url)FINDER_CATALOG[url]={sku:row[1],title:row[2],description:row[3],image:'https://d2j6dbq0eux0bg.cloudfront.net'+(row[4].startsWith('/')?row[4]:'/images/20154142/products/'+row[4])}});FINDER_CONTENT=content;return true}catch(e){return false}
}
var finderPrices={},finderPriceQueue=[],finderPriceActive=0;
function finderEscape(value){return String(value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function finderMoney(value){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value)}
function finderCard(link){
 var product=FINDER_CATALOG[link[1]];
 if(!product)return '<a class="sm-finder-help" href="'+finderEscape(link[1])+'">'+link[0]+'</a>';
 return '<a class="sm-finder-product" data-sm-finder-sku="'+product.sku+'" href="'+finderEscape(link[1])+'"><span class="sm-finder-photo"><img src="'+finderEscape(product.image)+'" alt="'+finderEscape(product.title)+'" loading="lazy" decoding="async"></span><span class="sm-finder-body"><strong class="sm-finder-title">'+finderEscape(product.title)+'</strong><span class="sm-finder-description">'+finderEscape(product.description)+'</span><span class="sm-finder-bottom"><strong class="sm-finder-price" data-sm-finder-price="'+finderEscape(link[1])+'">Checking price…</strong><span class="sm-finder-arrow" aria-hidden="true">→</span></span><span class="sm-finder-cta">View product</span></span></a>'
}
function finderCards(links,home){
 finderLoadCatalog();
 var cls=home?'sm-home-fit__actions':'sm-fit__actions',hasProducts=links.some(function(x){return !!FINDER_CATALOG[x[1]]});
 if(!hasProducts)return '<div class="'+cls+'">'+links.map(function(x){return '<a'+(x[2]?' class="sm-fit__secondary"':'')+' href="'+x[1]+'">'+x[0]+'</a>'}).join('')+'</div>';
 return '<div class="'+cls+' sm-finder-catalog" data-count="'+links.length+'">'+links.map(finderCard).join('')+'</div>'
}
function finderOther(links,system,home,model,year){
 if(apimScreen(model,year)||system==="3"&&!links?.some(function(x){return x[1]===U.an}))return "";
 // Do not infer compatibility for unknown systems, Sync 3 Lite or invalid Sync 2 selections.
 if(!finderLoadCatalog()||!FINDER_CATALOG[FINDER_HUB]||!links||!(system==='3'||system==='8'&&links.some(function(x){return x[1]===U.y||x[1]===U.n||x[1]===U.s})))return '';
 var p=FINDER_CATALOG[FINDER_HUB],conversion=system==='8',note=finderEscape(conversion?FINDER_CONTENT.sync2Note:FINDER_CONTENT.sync3Note);if(conversion)note=note.replace('Sync 3 conversion required first.','<strong>Sync 3 conversion required first.</strong>');
 return '<section class="sm-finder-other"><h4>Other upgrades</h4><div class="sm-finder-hub"><img class="sm-finder-hub-photo" src="'+finderEscape(p.image)+'" alt="Wireless USB-C hub" loading="lazy" decoding="async"><div class="sm-finder-hub-content"><h5>Wireless USB-C Hub Upgrade</h5><p class="sm-finder-hub-copy">'+finderEscape(p.description)+'</p><p class="sm-finder-hub-note" role="note">'+note+'</p></div><div class="'+(home?'sm-home-fit__actions':'sm-fit__actions')+' sm-finder-hub-purchase"><strong class="sm-finder-price" data-sm-finder-price="'+FINDER_HUB+'">Checking price…</strong><a href="'+FINDER_HUB+'">View USB-C upgrade →</a></div></div></section>'
}
function finderUpdatePrice(url,price){
 document.querySelectorAll('[data-sm-finder-price]').forEach(function(el){if(el.getAttribute('data-sm-finder-price')===url)el.textContent=price===null?'View current price':finderMoney(price)})
}
function finderRunPrices(){
 while(finderPriceActive<2&&finderPriceQueue.length){
  (function(url){
   finderPriceActive++;
   // A slow first request must not use up the retry's deadline.
   function read(attempt){
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},attempt?20000:12000);
    return fetch(url,{credentials:'omit',signal:controller.signal}).then(function(response){
     if(!response.ok)throw new Error('Product price unavailable');
     return response.text()
    }).then(function(html){
     var doc=new DOMParser().parseFromString(html,'text/html'),matched=null;
     function inspect(value){if(Array.isArray(value)){value.forEach(inspect);return}if(!value||typeof value!=='object')return;if(value['@graph'])inspect(value['@graph']);if(value['@type']==='Product'&&value.sku===FINDER_CATALOG[url].sku)matched=value}
     doc.querySelectorAll('script[type="application/ld+json"]').forEach(function(el){try{inspect(JSON.parse(el.textContent))}catch(e){}});
     var offer=matched&&matched.offers;if(Array.isArray(offer))offer=offer[0];var price=offer&&offer.price;
     if(!offer||offer.priceCurrency!=='USD'||price==null||price===''||!isFinite(Number(price))||Number(price)<0)throw new Error('Product price unavailable');
     return Number(price)
    }).finally(function(){clearTimeout(timer)}).catch(function(error){
     if(!attempt)return read(1);
     throw error
    })
   }
   read(0).then(function(price){
    finderPrices[url]={price:price,expires:Date.now()+300000};finderUpdatePrice(url,price)
   }).catch(function(){delete finderPrices[url];finderUpdatePrice(url,null)}).finally(function(){finderPriceActive--;finderRunPrices()})
  })(finderPriceQueue.shift())
 }
}
function finderHydrate(result){
 result.classList.toggle('sm-finder-result--catalog',!!result.querySelector('.sm-finder-catalog'));
 if(!result.querySelector('.sm-finder-catalog'))return;
 result.insertAdjacentHTML('beforeend','<p class="sm-finder-fineprint">Prices in USD before optional upgrades, taxes and discounts.</p>');
 result.querySelectorAll('.sm-finder-photo img,.sm-finder-hub-photo').forEach(function(img){img.addEventListener('error',function(){img.style.visibility='hidden'},{once:true})});
 result.querySelectorAll('[data-sm-finder-price]').forEach(function(el){var url=el.getAttribute('data-sm-finder-price'),entry=finderPrices[url];if(entry&&entry.expires>Date.now()){finderUpdatePrice(url,entry.price);return}if(entry&&entry.pending)return;finderPrices[url]={pending:true};finderPriceQueue.push(url)});
 finderRunPrices()
}

function display(a,v){if(a[2]&&typeof a[2]==="object")return a[2][v]||"Unverified";return a[2]==="F150"?(v>=2015?"Standard":"Recessed"):a[2]}
function apimResult(make,model,year,system,show){
 var range=apimRanges[make+" "+model],size=apimScreen(model,year);
 var inRange=range&&year>=range[0]&&year<=range[1];
 // Leave existing conversions, Lite, SYNC 4 and the Expedition MAX screen upgrade alone.
 if(system==="3portrait"){
  size=portraitExplorer(model,year)?"10.1":null
 }else if(!size&&system!=="baseAudio"){
  if(system!=="3"||!range||inRange)return false
 }
 if(size&&inRange&&(system==="3"||system==="3portrait")){
  show("Your vehicle uses Sync 3","Choose a replacement APIM for your "+size+"-inch Sync 3 touchscreen. Keep your existing display.",[["APIM with Factory Navigation",U.an],["APIM without Factory Navigation",U.ax]])
 }else if(system==="baseAudio"){
  show("This radio uses a different system","The standard Maverick 8-inch radio does not use a Sync 3 APIM. Contact us if you need help identifying your system.",[["Contact Us",U.c]],1)
 }else{
  show("We can identify it for you","Send us a clear dashboard photo and your model year, and we will identify your system.",[["Contact Us",U.c]],1)
 }
 return true
}
function sync4Result(make,model,year,system,show){
 var size=system==="s4non"||system==="s4nav"?8:system==="s412"||system==="s412non"?12:0;
 if(!size&&(make!=="Ford"||legacyFits(model,year)||system==="u"))return false;
 if(!size||make!=="Ford"||!sync4Fits(model,year,size)||system==="s412non"){
  show("Let’s check your factory system","Send us your VIN and a photo of your display so we can check which module fits before you order.",[["Check fitment",U.c]],1)
 }else{
  var nav=system==="s4non"?"without":"with";
  show("Your Sync 4 replacement","For a factory "+size+"&quot; Sync 4 display "+nav+" navigation. This replaces the APIM only. Keep your existing screen.",[["View the "+size+"&quot; APIM "+nav+" navigation",U[system]]])
 }
 return true
}
function expeditionKit(make,model,year){
 return make==="Ford"&&(model==="Expedition"||model==="Expedition MAX")&&year>=2018&&year<=2021?U.exp12:null
}
// The 12-inch truck kit has a separate model-year range from the 4-to-8 kits.
function f450Kit(make,model,year){
 return make==="Ford"&&model==="F-450"&&year>=2017&&year<=2022
}
function screenKit(make,model,year){
 return f450Kit(make,model,year)?U.t:expeditionKit(make,model,year)
}
function f450Base(make,model,year,system,show,apim){
 if(system!=="4"||!f450Kit(make,model,year))return false;
 var kit=conversionKit(make,model,year),links=[];
 if(kit)links.push(["View the Super Duty Kit",kit.url]);
 links.push(["12&quot; Upgrade Kit",U.t]);
 if(!kit){
  if(apim)links.push(["Find a Complete Upgrade",P+"sync-2-to-sync-3-upgrades"]);
  links.push(["Read the 4&quot; to 8&quot; Guide",U.g]);
 }
 links.push(["Check fitment",U.c,1]);
 show("F-450 screen upgrades","Upgrading from a 4&quot; screen to 12&quot; requires Sync 3 and FORScan. Choose a kit with or without factory navigation. If you’re unsure which system you have, send us a dashboard photo before ordering.",links);
 return true
}
function replacements(t,twelve,sync4){var q=[];if(twelve)q.push(['12&quot; Upgrade Kit',twelve]);q.push(["APIM (Navigation)",U.an],["APIM (Non-Navigation)",U.ax]);if(t==="Special"||t==="Unverified"){q.push(["Contact Us About a Display",U.c],["ACM Replacement",U.acm]);return q}q.push(['Sync 3 8.0&quot; Screen',t==="Standard"?U.ds:U.dr]);if(sync4)q.push(['Sync 4 8.46&quot; Screen Upgrade',U.d4]);q.push(["ACM Replacement",U.acm]);return q}
function conversionKit(make,model,year){
 if(make!=="Ford")return null;
 if(model==="F-150"){
  if(year>=2013&&year<=2014)return {name:"F-150",url:U.f1314,twelve:false};
  if(year>=2015&&year<=2017)return {name:"F-150",url:U.f1517,twelve:true};
  if(year>=2018&&year<=2020)return {name:"F-150",url:U.f4,twelve:true}
 }
 if(model==="Mustang"&&year>=2015&&year<=2018)return {name:"Mustang",url:U.m1518,twelve:false};
 if(model==="Mustang"&&year>=2019&&year<=2022)return {name:"Mustang",url:U.m4,twelve:false};
 if(model==="Ranger"&&year>=2019&&year<=2023)return {name:"Ranger",url:U.r4,twelve:false};
 if((model==="F-250"||model==="F-350"||model==="F-450")&&year>=2017&&year<=2019)return {name:"Super Duty",url:U.sd1719,twelve:model!=="F-450"};
 if((model==="F-250"||model==="F-350")&&year>=2020&&year<=2022)return {name:"Super Duty",url:U.sd4,twelve:true};
 return null
}
function liteReplacement(make,model,year,show){
 var range=make==="Ford"&&L[model];if(!range||year<range[0]||year>range[1])return false;
 var links=[["APIM (Sync 3 Lite Non-Touchscreen)",U.lite]],kit=conversionKit(make,model,year);
 var copy="Keep your factory 4-inch non-touchscreen Sync 3 Lite system with a replacement APIM. We will verify your vehicle's eligibility using your VIN before shipping.";
 if(model==="Transit")copy+=" Factory Sync 3 Lite is required; base radio and E-Transit models are excluded.";
 if(model==="Expedition"||model==="Expedition MAX")copy+=" Availability depends on factory equipment; some applications are fleet/XL configurations.";
 if(kit){links.push(["Upgrade to 8&quot; Sync 3",kit.url]);if(kit.twelve)links.push(["12&quot; Upgrade Kit",U.t]);copy+=" Prefer a larger screen? Choose a complete upgrade kit below."}
 else links.push(["Questions About Your System?",U.c,1]);
 show(kit?"Replacement and upgrade options":"4-inch Sync 3 Lite replacement",copy,links);return true
}
function conversionYearMax(make,model){if(make!=="Ford")return 0;if(model==="F-150")return 2020;if(model==="Ranger")return 2023;if(model==="Mustang"||model==="F-250"||model==="F-350")return 2022;return 0}
var HKEY="smVehicleHandoffV1",HMAX=30*60*1000;
function clean(s){return (s||"").replace(/\s+/g," ").trim().toLowerCase()}
function remember(e){
 var link=e.target.closest(".sm-home-fit__actions a,.sm-fit__actions a");if(!link)return;var u=new URL(link.href,location.href);if(u.origin!==location.origin||!/^\/products\//.test(u.pathname))return;
 var home=!!link.closest(".sm-home-fit__actions"),p=home?"sm-home-fit-":"sm-fit-",b=document.getElementById(p+"brand"),m=document.getElementById(p+"model"),y=document.getElementById(p+"year"),s=document.getElementById(p+"system");if(!b||!m||!y||!s||!b.value||!m.value||!y.value||!s.value)return;
 var a=(F[b.value]||{})[m.value],v=+y.value,h={make:b.value,model:m.value,year:v,system:s.value,display:a?display(a,v):"",target:u.pathname.replace(/\/$/,""),created:Date.now()};try{sessionStorage.setItem(HKEY,JSON.stringify(h))}catch(x){}
}
function saved(){try{var h=JSON.parse(sessionStorage.getItem(HKEY)||"null");if(!h||Date.now()-h.created>HMAX){sessionStorage.removeItem(HKEY);return null}return h}catch(x){return null}}
function choose(row,test){var s=row.querySelector("select");if(!s)return false;var o=[].find.call(s.options,function(x){return x.value!=="Please choose"&&test(clean(x.textContent))});if(!o)return false;if(s.value!==o.value){s.value=o.value;s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}))}return true}
var prefillWait,lastPrefill;
function showPrefillNotice(h,box){if(box.querySelector(".sm-prefill-notice"))return;var old=document.querySelector(".sm-prefill-notice");if(old)old.remove();var n=document.createElement("div");n.className="sm-prefill-notice";n.setAttribute("role","status");n.innerHTML='<span class="sm-prefill-notice__copy"><strong>Vehicle details added</strong><span>'+h.year+" "+h.make+" "+h.model+". Please verify the selections before ordering.</span></span>";box.insertBefore(n,box.firstChild)}
function sync3Product(path){return /\/products\/ford-lincoln-sync-3-apim-replacement-with(?:out)?-navigation\/?$/.test(path)}
function applyPrefill(h,box){
 if(!box.isConnected||box.dataset.smPrefilled)return;var done=[];
 if(sync3Product(h.target)){
  var range=apimRanges[h.make+" "+h.model];
  if(range&&(h.year<range[0]||h.year>range[1])){try{sessionStorage.removeItem(HKEY)}catch(x){}return}
 }
 box.querySelectorAll(":scope > .details-product-option").forEach(function(row){var t=clean((row.querySelector(".details-product-option__title")||row.querySelector("label")||{}).textContent),wanted=clean(h.make+" "+h.model),ok=false;
  if(/^s4/.test(h.system)&&/^F-(250|350|450)$/.test(h.model))wanted=clean("Ford Super Duty "+h.model);
  if(/^(vehicle model|model|truck model)$/.test(t))ok=choose(row,function(x){var match=x===wanted||x.indexOf(wanted+" (")===0;if(!match)return false;return t!=="vehicle model"||!/^(standard|recessed)$/i.test(h.display)||x.indexOf(clean(h.display)+" display")!==-1});
  else if(t==="model year")ok=choose(row,function(x){return new RegExp("^"+h.year+"(?:\\s|\\(|$)").test(x)});
  else if(/choose your display/.test(t)&&h.display!=="Special")ok=choose(row,function(x){return x.indexOf(clean(h.display)+" 8.0")===0});
  else if(/choose your upgrade path/.test(t)){
   // The 4-inch finder does not ask for a navigation preference.
   if(h.system==="4"&&f450Kit(h.make,h.model,h.year)&&h.target===new URL(U.t).pathname)return;
   var p=h.system==="3"?'sync 3 (8")':h.system==="8"?'sync 2 (8")':h.system==="4"?'sync 3 (4")':"";if(p)ok=choose(row,function(x){return x.indexOf(p)===0})
  }
  if(ok)done.push(t)
 });
 // A year alone must never produce a successful APIM handoff notice.
 if(sync3Product(h.target)&&(!done.includes("model")||!done.includes("model year")))return;
 if(!done.length)return;box.dataset.smPrefilled="1";lastPrefill={make:h.make,model:h.model,year:h.year,system:h.system,display:h.display,target:h.target,appliedAt:Date.now()};try{sessionStorage.removeItem(HKEY)}catch(x){}showPrefillNotice(lastPrefill,box)
}
function prefill(){var path=location.pathname.replace(/\/$/,""),box=document.querySelector(".details-product-options");if(lastPrefill&&path===lastPrefill.target&&box){if(!box.dataset.smPrefilled&&Date.now()-lastPrefill.appliedAt<10000){applyPrefill(lastPrefill,box);return}showPrefillNotice(lastPrefill,box)}var h=saved();if(!h||path!==h.target||!box||box.dataset.smPrefilled)return;clearTimeout(prefillWait);prefillWait=setTimeout(function(){applyPrefill(h,box)},1000)}
if(!document.documentElement.dataset.smVehicleHandoff){document.documentElement.dataset.smVehicleHandoff="1";document.addEventListener("click",remember,true)}
function landing(){if(!/\/products\/sync-2-to-sync-3-upgrades\/?$/.test(location.pathname))return;var c=document.getElementById("sm-fit-checker");if(!c||c.previousElementSibling?.classList.contains("sku-banner"))return;var title="Let's Find Your System",copy="Our plug and play upgrade kits make it easy for you to upgrade your vehicle to the faster, more modern Sync 3 system, complete with Apple CarPlay and Android Auto. Just enter your vehicle's information below to find the right kit for your vehicle.",t=document.getElementById("sm-fit-title"),top=c.previousElementSibling,b=document.getElementById("sm-fit-brand"),l=b&&b.closest("label"),bl=l&&l.querySelector("span"),bt=l&&[].find.call(l.childNodes,function(x){return x.nodeType===3&&x.nodeValue.trim()}),bo=b&&b.querySelector('option[value=""]'),privacy=c.querySelector(".sm-fit__privacy");if(t&&t.textContent!==title)t.textContent=title;if(bl&&bl.textContent!=="Make")bl.textContent="Make";else if(!bl&&bt&&bt.nodeValue.trim()!=="Make")bt.nodeValue="Make";if(bo&&bo.textContent!=="Select make")bo.textContent="Select make";if(privacy)privacy.remove();if(top){var x=top.querySelector('[aria-label="Three steps to choose a Sync 3 conversion kit"]'),p=[].find.call(top.querySelectorAll("p"),function(z){return /Our plug and play upgrade kits/.test(z.textContent)}),benefits=top.querySelector(".sm-landing-benefits");if(x)x.remove();if(p&&p.textContent!==copy)p.textContent=copy;if(!benefits){benefits=document.createElement("div");benefits.className="sm-landing-benefits";benefits.setAttribute("aria-label","Sync 3 upgrade benefits");benefits.innerHTML='<span class="sm-landing-benefit"><span aria-hidden="true">✓</span> Fully Tested</span><span class="sm-landing-benefit"><span aria-hidden="true">✓</span> VIN Programmed</span><span class="sm-landing-benefit"><span aria-hidden="true">✓</span> Plug &amp; Play</span><span class="sm-landing-benefit"><span aria-hidden="true">✓</span> 1 Year Warranty</span>';var badges=[].find.call(top.querySelectorAll("p"),function(z){return z.querySelector('img[alt="Android Auto"]')&&z.querySelector('img[alt="Apple CarPlay"]')});if(badges)badges.insertAdjacentElement("afterend",benefits);else top.appendChild(benefits)}}}
function styleSecondaryFinder(){
 var card=document.getElementById("sm-fit-checker");
 if(!card||!card.closest(".ec-store__category-page--209633740,.ec-store__category-page--209663260,#tile-custom-code-VcnQE8"))return;
 var form=card.querySelector("#sm-fit-form");
 if(!form||form.dataset.smStyled)return;
 var year=form.querySelector("#sm-fit-year"),badge=card.querySelector(".sm-fit__icon");
 if(!year||!badge)return;
 card.classList.add("sm-fit--card");
 badge.innerHTML='<svg viewBox="0 0 24 24" focusable="false"><path d="M10.5 18H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v4M5.5 7.5h4"></path><circle cx="15.5" cy="14.5" r="4.25"></circle><path d="m18.6 17.6 3.4 3.4"></path></svg>';
 var label=year.closest("label")?.querySelector("span");
 if(label)label.textContent="Year";
 if(year.options[0]&&!year.options[0].value)year.options[0].textContent="Select year";
 if(card.closest("#tile-custom-code-VcnQE8")){
  var submit=form.querySelector('button[type="submit"]'),hint=card.querySelector(".sm-fit__heading p");
  if(submit)submit.textContent="Find My Upgrade";
  if(hint)hint.textContent="Choose your vehicle and current system to see the best match.";
 }
 form.dataset.smStyled="1";
}
function apimLanding(){
 if(!/\/products\/sync-3-apims\/?$/.test(location.pathname))return;var steps=document.querySelector('[aria-label*="steps"][aria-label*="APIM"]'),checker=document.getElementById("sm-fit-checker"),scope=(steps&&steps.parentElement)||(checker&&checker.parentElement);if(!scope)return;
 var copy="Replace a failed Sync 3 APIM with a genuine Ford or Lincoln module that is fully tested, updated, and programmed to your VIN. Enter your vehicle details below to find the correct replacement.",p=[].find.call(scope.querySelectorAll(":scope > p"),function(x){return /Replace a failed Sync 3 APIM/.test(x.textContent)});if(p&&p.textContent!==copy)p.textContent=copy;
 if(checker){if(steps)steps.remove();return}checker=document.createElement("section");checker.id="sm-fit-checker";checker.className="sm-fit sm-fit--apim";checker.setAttribute("aria-labelledby","sm-fit-title");checker.innerHTML='<div class="sm-fit__heading"><span class="sm-fit__icon" aria-hidden="true">&#10003;</span><div><h3 id="sm-fit-title">Find the Right APIM</h3><p>Choose your vehicle and current system to see the correct replacement path.</p></div></div><form id="sm-fit-form" class="sm-fit__form"><label class="sm-fit__field"><span>Make</span><select id="sm-fit-brand" required><option value="">Select make</option><option>Ford</option><option>Lincoln</option></select></label><label class="sm-fit__field"><span>Model</span><select id="sm-fit-model" required disabled><option value="">Select model</option></select></label><label class="sm-fit__field"><span>Model year</span><select id="sm-fit-year" required disabled><option value="">Select model year</option></select></label><label class="sm-fit__field"><span>Current system</span><select id="sm-fit-system" required disabled><option value="">Select system</option><option value="8">8&quot; Sync 2 (touch screen)</option><option value="3">8&quot; Sync 3 (touch screen)</option><option value="4">4&quot; Base Sync (non-touch screen)</option><option value="u">I&rsquo;m not sure</option></select></label><button class="sm-fit__submit" type="submit">Find My Replacement</button></form><div id="sm-fit-result" class="sm-fit__result" aria-live="polite" hidden></div>';
 if(steps)steps.replaceWith(checker)
}
function faq(){
 var box=document.querySelector(".ec-store__category-page--209633740 .sm-upgrade-single-column");if(!box||box.dataset.smFaq)return;box.querySelectorAll("li").forEach(function(x){x.textContent=x.textContent.replace(/^2013-2015 Ford F-(250|350|450)$/, "2013-2016 Ford F-$1")});box.dataset.smFaq="1";var wrap=box.parentElement,h=[].find.call(wrap.children,function(x){return x.tagName==="H3"}),p=[].find.call(wrap.children,function(x){return x.tagName==="P"}),b=document.createElement("button"),d=document.createElement("dialog");
 b.type="button";b.className="sm-faq-launcher";b.innerHTML='<span class="sm-faq-launcher__icon" aria-hidden="true">?</span><span>Frequently Asked Questions</span>';d.className="sm-faq-dialog";d.innerHTML='<div class="sm-faq-dialog__header"><h2>Frequently Asked Questions</h2><button type="button" class="sm-faq-dialog__close" aria-label="Close">&times;</button></div><div class="sm-faq-dialog__body"></div>';wrap.insertBefore(b,box);if(h)h.remove();if(p)p.remove();d.querySelector(".sm-faq-dialog__body").appendChild(box);document.body.appendChild(d);
 b.addEventListener("click",function(){document.documentElement.classList.add("sm-faq-modal-open");d.showModal()});d.querySelector(".sm-faq-dialog__close").addEventListener("click",function(){d.close()});d.addEventListener("click",function(e){if(e.target===d)d.close()});d.addEventListener("close",function(){document.documentElement.classList.remove("sm-faq-modal-open")});box.querySelectorAll("details").forEach(function(x){x.addEventListener("toggle",function(){if(x.open)box.querySelectorAll("details").forEach(function(z){if(z!==x)z.open=false})})});
}
function support(){
 var n=document.querySelector('.ec-store__category-page--209633740 [role="note"][aria-label="Vehicle upgrade eligibility"]');if(!n)return;var g=n.querySelector("a");if(g)g.href=U.e;var row=n.closest(".sm-support-row");if(row){row.parentNode.insertBefore(n,row);row.remove()}
 var holder=n.querySelector(":scope > span:last-child")||n,line=g&&g.parentElement!==holder?g.parentElement:holder,old=n.querySelector(".sm-eligibility-contact");if(old){if(old.tagName==="A")return;var a=old.querySelector("a");if(a){line.appendChild(document.createTextNode(" Questions? "));a.className="sm-eligibility-contact";a.href=U.c;a.textContent="Contact us";line.appendChild(a);old.remove()}return}
 line.appendChild(document.createTextNode(" Questions? "));var q=document.createElement("a");q.className="sm-eligibility-contact";q.href=U.c;q.textContent="Contact us";line.appendChild(q)
}
function fitmentAlert(){
 if(document.documentElement.dataset.smFitmentAlert)return;document.documentElement.dataset.smFitmentAlert="1";
 document.addEventListener("click",function(e){var b=e.target.closest(".sm-fitment-alert");if(!b)return;e.preventDefault();e.stopPropagation();var d=document.querySelector(".sm-fitment-dialog");if(!d){d=document.createElement("dialog");d.className="sm-po-dialog sm-fitment-dialog";document.body.appendChild(d);d.addEventListener("click",function(x){if(x.target===d)d.close()});d.addEventListener("close",function(){document.documentElement.classList.remove("sm-po-modal-open")})}d.innerHTML='<div class="sm-po-dialog__header"><h2 class="sm-po-dialog__title">Lincoln MKZ and MKC Screen Fitment</h2><button type="button" class="sm-po-dialog__close" aria-label="Close">&times;</button></div><div class="sm-po-dialog__body"><p>Due to a redesigned display, MKZ and MKC vehicles will require bracket modification to complete the installation, as described <a href="https://simplymichigan.co/support#article=104288-screen-fitment-and-converting-mkc-and-mkz-vehicles">here</a>. If we have brackets in stock, your conversion kit will include replacement brackets. Please verify with us before purchase to ensure that we have these brackets stocked if you\'re depending on them to complete your installation.</p></div>';document.documentElement.classList.add("sm-po-modal-open");if(!d.open)d.showModal()});
 document.addEventListener("click",function(e){var c=e.target.closest(".sm-fitment-dialog .sm-po-dialog__close");if(c){var d=c.closest("dialog");if(d.open)d.close()}})
}
function bannerPromo(text){
 // Accept code-first announcements and savings-first announcements.
 var codeFirst=text.match(/use code\s+([a-z0-9_-]+)\s+for\s+(\d+(?:\.\d+)?%)\s+off/i);
 if(codeFirst)return {code:codeFirst[1].toUpperCase(),amount:codeFirst[2]};
 var savingsFirst=text.match(/save\s+(\d+(?:\.\d+)?%)[^%]*?\b(?:with|use)\s+code\s+([a-z0-9_-]+)/i);
 return savingsFirst?{code:savingsFirst[2].toUpperCase(),amount:savingsFirst[1]}:null;
}
// Match the MITTEN product restrictions in Ecwid. A 12-inch module is not a kit.
var PRICE_PROMO_THEME="mitten";
var mittenTenSkus=new Set([
 "K48-F13", "K48-F15", "1617-APIM-BASE", "K48-FS17", "K48-F18", "K48-M15", "K48-M19",
 "K48-R19", "K48-SD20", "UPD-S3", "H48-13", "H48-15", "H48-18",
 "GLS-8", "AMP", "ADP-WL", "ACM", "REP-DIG", "ELM-USB",
 "K3-FT", "CAM-IN", "CAM-RET", "H48-EXT", "AP3-LITE", "AP3-NAV",
 "AP3-NON", "AP4-NON", "AP4-NAV", "AP4-12", "K3-NAV", "K3-NON", "NAV APIM PARTS", "KeyChain", "ADJ-HW",
 "ADJ-SHIP", "SM-STK", "CARE", "CARE-UPD", "Bottle", "ACC-S3",
 "HUB", "BRK3", "SCR3-R", "SCR3-S", "GPS-S3", "PRG-S3",
 "USBEX-A", "USBEX-B", "HUB-CW", "BRK4", "SCR4-K", "SCR42",
 "USBC", "SVC-REQ", "SVC-EXPRESS", "00001"
]);
function productCoupon(announcement,sku){
 if(!announcement || /^(BF26|BF26-12|HOLIDAY10|HOLIDAY5)$/.test(announcement.code))return null;
 if(announcement.code!=="MITTEN10" && announcement.code!=="MITTEN5")return announcement;
 if(announcement.amount!==(announcement.code==="MITTEN10"?"10%":"5%"))return null;
 if(sku==="K12" || sku==="K12E")return {code:"MITTEN5",amount:"5%"};
 return mittenTenSkus.has(sku)?{code:"MITTEN10",amount:"10%"}:null;
}
function pricePromoTheme(code){
 return PRICE_PROMO_THEME==="mitten" && /^(MITTEN10|MITTEN5)$/.test(code)?"mitten":"gray";
}
// Ecwid may detach a price box and reuse it later. Keep only our current ticket.
var currentPricePromo = null;
function pricePromo(){
 var box = document.querySelector(".product-details__product-price-row .product-details-module__content");
 if (currentPricePromo && (!box || currentPricePromo.parentElement !== box)) {
  currentPricePromo.remove();
  currentPricePromo = null;
 }
 if (!box) return;
 var announcement = null;
 [].some.call(document.querySelectorAll(".ins-tile__text"),function(x){announcement=bannerPromo(x.textContent);return !!announcement});
 var product = box.closest(".product-details");
 var sku = product && product.querySelector('.product-details__product-sku [itemprop="sku"]');
 var offer = productCoupon(announcement, sku && sku.textContent.trim());
 var promo = box.querySelector(":scope > .sm-price-promo");
 if (!offer) {
  if (promo) promo.remove();
  currentPricePromo = null;
  return;
 }
 var theme = pricePromoTheme(offer.code);
 if (!promo || promo.dataset.theme !== theme) {
  var next = createPricePromo(theme);
  if (promo) promo.replaceWith(next);
  else box.appendChild(next);
  promo = next;
 }
 currentPricePromo = promo;
 if (promo.dataset.code === offer.code && promo.dataset.amount === offer.amount) return;
 promo.dataset.code = offer.code;
 promo.dataset.amount = offer.amount;
 if (theme === "mitten") {
  promo.querySelector(".sm-price-promo__amount").textContent = offer.amount;
  promo.querySelector(".sm-price-promo__code").textContent = offer.code;
 } else {
  promo.querySelector(".sm-price-promo__text").textContent = "Extra "+offer.amount+" off with code "+offer.code;
 }
 var copy = promo.querySelector(".sm-price-promo__copy");
 copy.setAttribute("aria-label", "Copy coupon code "+offer.code);
 copy.textContent = "Copy";
 promo.querySelector(".sm-price-promo__status").textContent = "";
}
function createPricePromo(theme){
 var promo = document.createElement("div");
 promo.className = "sm-price-promo" + (theme === "mitten" ? " sm-price-promo--mitten" : "");
 promo.setAttribute("role", "note");
 promo.dataset.theme = theme;
  promo.innerHTML=theme==="mitten"?
   '<svg class="sm-price-promo__tag" width="29" height="29" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 4a1 1 0 0 1 1-1h8l9 9a1.6 1.6 0 0 1 0 2l-7 7a1.6 1.6 0 0 1-2 0l-9-9Z"/><circle cx="8" cy="8" r="1.5"/></svg>'+
   '<span class="sm-price-promo__terms"><span class="sm-price-promo__label"><span class="sm-price-promo__amount"></span> off at checkout</span>'+
   '<span class="sm-price-promo__code"></span></span><button class="sm-price-promo__copy" type="button">Copy</button>'+
   '<span class="sm-price-promo__status" role="status" aria-live="polite"></span>' :'<span class="sm-price-promo__text"></span><button class="sm-price-promo__copy" type="button">Copy</button><span class="sm-price-promo__status" role="status" aria-live="polite"></span>';
 var copy = promo.querySelector(".sm-price-promo__copy");
 var status = promo.querySelector(".sm-price-promo__status");
 function set(el, rules){
  if (el) Object.keys(rules).forEach(function(k){el.style.setProperty(k,rules[k],"important")});
 }
 set(promo,{"grid-area":"promotion",display:"flex",width:"100%","max-width":"100%","box-sizing":"border-box","align-items":"center","justify-content":"space-between",gap:"8px","justify-self":"stretch",margin:"0",padding:"7px 9px 7px 12px",color:"#222",background:"#f3f4f6",border:"1px solid #d7d9dd","border-radius":"10px","font-size":"13px","font-weight":"700","line-height":"1.25"});set(promo.querySelector(".sm-price-promo__text"),{"white-space":"normal","min-width":"0"});set(copy,{appearance:"none",flex:"0 0 auto","min-height":"28px",padding:"4px 9px",color:"#222",background:"#fff",border:"1px solid #b9bdc4","border-radius":"7px",font:"inherit","font-size":"12px","line-height":"1.2"});set(status,{position:"absolute",width:"1px",height:"1px",padding:"0",margin:"-1px",overflow:"hidden",clip:"rect(0, 0, 0, 0)","white-space":"nowrap",border:"0"});
 if(theme==="mitten"){
  set(promo,{"min-height":"70px",gap:"clamp(8px, 3.2%, 11px)",padding:"10px clamp(9px, 3.4%, 12px) 10px clamp(10px, 4.5%, 16px)",background:"#fff4eb",color:"#20252b",border:"1px solid #efb38e","border-radius":"11px"});
  set(copy,{"min-height":"44px","min-width":"var(--sm-copy-width, 76px)",padding:"8px 9px",background:"#a8350b",border:"0","border-radius":"9px",color:"#fff","font-size":"14px","font-weight":"650"});
 }
 return promo;
}
function lazyEmbeds(){
 document.querySelectorAll('iframe[src*="youtube.com/embed"],iframe[src*="youtube-nocookie.com/embed"]').forEach(function(frame){
  if(!frame.hasAttribute("loading"))frame.setAttribute("loading","lazy");
  if(!frame.hasAttribute("fetchpriority"))frame.setAttribute("fetchpriority","low")
 })
}
if(!document.documentElement.dataset.smPricePromoListener){document.documentElement.dataset.smPricePromoListener="1";document.addEventListener("click",function(e){var b=e.target.closest(".sm-price-promo__copy");if(!b)return;var promo=b.closest(".sm-price-promo"),code=promo.dataset.code,done=function(){if(!b.isConnected||promo.dataset.code!==code)return;b.textContent="Copied";promo.querySelector(".sm-price-promo__status").textContent="Code copied: "+code;setTimeout(function(){if(b.isConnected&&promo.dataset.code===code)b.textContent="Copy"},2200)};if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(code).then(done).catch(function(){});else{var x=document.createElement("textarea");x.value=code;x.setAttribute("readonly","");x.style.position="fixed";x.style.opacity="0";document.body.appendChild(x);x.select();try{document.execCommand("copy");done()}catch(z){}x.remove()}})}
var SYSTEM_IMAGE_ROOT="https://nickrams3y.github.io/smi-assets/images/system-selector/";
function visualSystemPicker(s){
 if(!s)return function(){};var old=s.parentElement&&s.parentElement.nextElementSibling;if(old&&old.classList.contains("sm-system-picker"))return old.smRefresh||function(){};
 var label=s.closest("label"),group=document.createElement("div"),dialog=document.createElement("dialog"),legacyChoices=[["8",'8" Sync 2',"Touch screen","sync-2.jpg"],["3",'8" Sync 3',"Touch screen","sync-3.jpg"],["4",'4" Base Sync',"Non-touch screen","base-sync.jpg"],["u","Not sure","We can help identify it","not-sure.jpg"]];
 var form=s.closest("form"),field=function(name){return form.querySelector('[id$="-'+name+'"]').value};
 var syncChoices=[["s4non",'8" Sync 4',"Without factory navigation","sync-4-8.jpg"],["s4nav",'8" Sync 4',"With factory navigation","sync-4-8-nav.jpg"],["s412",'12" Sync 4',"With factory navigation","sync-4-12.jpg"],["s412non",'12" Sync 4',"Without factory navigation","sync-4-12.jpg"]];
 syncChoices.forEach(function(choice){s.add(new Option(choice[1]+" "+choice[2],choice[0]))});
 var portrait=["3portrait",'10.1" Sync 3',"Portrait touchscreen",""];
 var baseAudio=["baseAudio",'8" Base radio',"Without Sync 3",""];
 [portrait,baseAudio].forEach(function(choice){s.add(new Option(choice[1]+" "+choice[2],choice[0]))});
 var sizes={};
 function screenChoice(size){
  if(!sizes[size])sizes[size]=["3",size+'" Sync 3',"Touch screen","sync-3.jpg"];
  return sizes[size]
 }
 function available(){
  var make=field("brand"),model=field("model"),year=+field("year");
  if(!year)return legacyChoices;
  var size=apimScreen(model,year);
  if(model==="Maverick")return [screenChoice(size),baseAudio,legacyChoices[3]];
  if(size)return [screenChoice(size),legacyChoices[3]];
  if(portraitExplorer(model,year))return [legacyChoices[1],portrait,legacyChoices[3]];
  var sync2=(D[make]||{})[model],eight=make==="Ford"&&sync4Fits(model,year,8),twelve=make==="Ford"&&sync4Fits(model,year,12);
  var current=[];
  if(sync2&&year>=sync2[0]&&year<=sync2[1])current.push(legacyChoices[0]);
  // Catalog coverage includes earlier conversions. Only some factory systems overlap Sync 4.
  var superDuty=year===2022&&/^F-(250|350|450)$/.test(model);
  if((!eight&&!twelve)||superDuty){
   current.push(legacyChoices[1],legacyChoices[2])
  }else if(L[model]&&year>=L[model][0]&&year<=L[model][1]){
   current.push(legacyChoices[2])
  }
  if(eight)current.push(syncChoices[0],syncChoices[1]);
  if(twelve)current.push(syncChoices[2],syncChoices[3]);
  return current.concat(legacyChoices.slice(-1))
 }
 var choices=[];
 function cards(){return choices.map(function(x){return '<button type="button" class="sm-system-card" data-system="'+x[0]+'" role="radio" aria-checked="false">'+(x[3]?'<img src="'+SYSTEM_IMAGE_ROOT+x[3]+'" '+(x[0].startsWith("s4")?'style="aspect-ratio:auto" ':'')+'alt="" loading="lazy" decoding="async">':'')+'<span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span></button>'}).join("")}
 s.required=false;s.classList.add("sm-system-native");if(label)label.classList.add("sm-system-field-native");group.className="sm-system-picker";group.innerHTML='<span class="sm-system-picker__label">Current system</span><button type="button" class="sm-system-picker__trigger" aria-haspopup="dialog" aria-expanded="false"><img class="sm-system-picker__thumb" alt="" hidden><span class="sm-system-picker__value"><strong>Select system</strong><small>Tap to view pictures</small></span><span class="sm-system-picker__chevron" aria-hidden="true"></span></button>';dialog.className="sm-system-dialog";dialog.setAttribute("aria-labelledby","sm-system-dialog-title");dialog.innerHTML='<div class="sm-system-dialog__panel"><div class="sm-system-dialog__header"><div><h3 id="sm-system-dialog-title">Select your current system</h3><p>Match your factory screen and navigation. If you’re unsure, choose “Not sure.”</p></div><button type="button" class="sm-system-dialog__close" aria-label="Close">&times;</button></div><div class="sm-system-picker__choices" role="radiogroup" aria-label="Current system"></div></div>';if(label)label.insertAdjacentElement("afterend",group);else s.insertAdjacentElement("afterend",group);document.body.appendChild(dialog);
 var trigger=group.querySelector(".sm-system-picker__trigger"),thumb=group.querySelector(".sm-system-picker__thumb"),value=group.querySelector(".sm-system-picker__value"),chevron=group.querySelector(".sm-system-picker__chevron"),homeField=s.id==="sm-home-fit-system",homeCard=s.closest(".sm-home-fit--card,.sm-fit--card");
 // Card layouts use responsive CSS for these properties.
 function set(el,k,v){
  if(homeCard && el===trigger && ["height","min-height","padding","border","border-radius","background","color"].includes(k))return;
  if(homeCard && el===value.querySelector("strong") && (k==="font-weight"||k==="color"))return;
  el.style.setProperty(k,v,"important")
 }
 set(group,"grid-column","auto");set(group,"min-width","0");[["display","flex"],["width","100%"],["min-width","0"],["height",homeField?"44px":"46px"],["min-height",homeField?"44px":"46px"],["grid-column","auto"],["justify-self","stretch"],["justify-content","flex-start"],["align-items","center"],["margin","0"],["padding",homeField?"0 32px 0 11px":"0 36px 0 12px"],["border",homeField?"1px solid #cfcfcf":"1px solid #b9c0c7"],["border-radius",homeField?"7px":"8px"],["background","#fff"],["color","#222"],["box-shadow","none"],["text-align","left"]].forEach(function(x){set(trigger,x[0],x[1])});set(thumb,"display","none");set(value,"white-space","nowrap");set(value,"overflow","hidden");set(value.querySelector("small"),"display","none");set(value.querySelector("strong"),"overflow","hidden");set(value.querySelector("strong"),"text-overflow","ellipsis");set(value.querySelector("strong"),"font-weight",homeField?"700":"400");chevron.textContent="▾";[["width","auto"],["height","auto"],["top","50%"],["right","14px"],["margin","-7px 0 0"],["border","0"],["transform","none"],["font-size","14px"],["line-height","1"]].forEach(function(x){set(chevron,x[0],x[1])});
 function close(){if(dialog.open)dialog.close();trigger.setAttribute("aria-expanded","false")}
 function refresh(){
  var next=available();
  if(next.length!==choices.length||next.some(function(x,i){return x!==choices[i]})){
   choices=next;dialog.querySelector(".sm-system-picker__choices").innerHTML=cards();
   Array.from(s.options).forEach(function(option){
    if(option.value==="3")option.textContent=(choices.find(function(x){return x[0]==="3"})||legacyChoices[1])[1]+" (touch screen)";
    if(option.value)option.hidden=option.disabled=!choices.some(function(x){return x[0]===option.value})
   });
  }
  if(s.value&&!choices.some(function(x){return x[0]===s.value}))s.value="";
  var off=s.disabled,selected=choices.find(function(x){return s.value===x[0]});group.classList.toggle("is-disabled",off);trigger.disabled=off;set(trigger,"background",off?"#f1f1f1":"#fff");set(trigger,"color",off?"#777":"#222");set(value.querySelector("strong"),"color",off?"#777":"#222");dialog.querySelectorAll(".sm-system-card").forEach(function(b){var on=s.value===b.dataset.system;b.classList.toggle("is-selected",on);b.setAttribute("aria-checked",on?"true":"false")});if(selected){if(selected[3])thumb.src=SYSTEM_IMAGE_ROOT+selected[3];else thumb.removeAttribute("src");thumb.hidden=!selected[3];value.querySelector("strong").textContent=selected[1]+(!selected[0].startsWith("s4")?"":selected[0]==="s4non"||selected[0]==="s412non"?" · No nav":" · Nav");value.querySelector("small").textContent=selected[2]}else{thumb.removeAttribute("src");thumb.hidden=true;value.querySelector("strong").textContent="Select system";value.querySelector("small").textContent=off?"Complete the fields above first":"Tap to view pictures"}}
 trigger.addEventListener("click",function(){if(trigger.disabled)return;trigger.setAttribute("aria-expanded","true");dialog.showModal()});dialog.addEventListener("click",function(e){var b=e.target.closest(".sm-system-card");if(b){s.value=b.dataset.system;s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}));refresh();close();return}if(e.target===dialog||e.target.closest(".sm-system-dialog__close"))close()});dialog.addEventListener("close",function(){trigger.setAttribute("aria-expanded","false")});s.addEventListener("change",function(){refresh();var result=document.getElementById(s.id.replace(/system$/,"result"));if(result)result.hidden=true});group.smRefresh=refresh;refresh();return refresh
}
function home(){
 var f=document.getElementById("sm-home-fit-form");if(!f||f.dataset.ready)return;f.dataset.ready="1";
 var b=document.getElementById("sm-home-fit-brand"),m=document.getElementById("sm-home-fit-model"),y=document.getElementById("sm-home-fit-year"),s=document.getElementById("sm-home-fit-system"),r=document.getElementById("sm-home-fit-result"),X={Ford:{"F-150":2020,"F-250":2022,"F-350":2022,Mustang:2022,Ranger:2023}},bl=b.closest("label").querySelector("span"),bo=b.querySelector('option[value=""]'),os=s.querySelector('option[value=""]'),o8=s.querySelector('option[value="8"]'),o3=s.querySelector('option[value="3"]');if(bl)bl.textContent="Make";if(bo)bo.textContent="Select make";if(os)os.textContent="Select system";if(o3)o3.textContent='8" Sync 3 (touch screen)';if(o8&&o3)s.insertBefore(o3,o8.nextSibling);var refreshSystem=visualSystemPicker(s);
 function base(){return (F[b.value]||{})[m.value]}
 function max(a){return Math.max((X[b.value]||{})[m.value]||0,a[1])}
 function system(){r.hidden=true;s.disabled=!(b.value&&m.value&&y.value);if(s.disabled)s.value="";refreshSystem()}
 function models(){m.innerHTML='<option value="">Select model</option>';years();Object.keys(F[b.value]||{}).sort(function(a,b){return a.localeCompare(b,"en",{ignorePunctuation:true})}).forEach(function(k){var o=document.createElement("option");o.value=o.textContent=k;m.appendChild(o)});m.disabled=!b.value}
 function years(){var a=base();y.innerHTML='<option value="">Select year</option>';y.disabled=!a;if(a)for(var i=a[0];i<=max(a);i++){var o=document.createElement("option");o.value=o.textContent=i;y.appendChild(o)}system()}
 function has12(k,v){return b.value==="Ford"&&((k==="F-150"&&v>=2015&&v<=2020)||((k==="F-250"||k==="F-350")&&v>=2017&&v<=2022))}
 function actions(a){return finderCards(a,true)}
 function show(t,p,a,n){r.className="sm-home-fit__result"+(n?" sm-home-fit__result--notice":"")+(t==="Your vehicle is eligible"||/^We have a complete kit for your /.test(t)?" sm-home-fit__result--eligible":"");r.innerHTML="<h3>"+t+"</h3><p>"+p+"</p>"+(a?actions(a):"")+finderOther(a,s.value,true,m.value,+y.value);r.hidden=false;finderHydrate(r)}
 // Honor a Make selection made before the delayed enhancer attached its listeners.
 b.addEventListener("change",models);m.addEventListener("change",years);y.addEventListener("change",system);if(b.value&&!m.value)models();else system();
 f.addEventListener("submit",function(e){e.preventDefault();var k=m.value,a=base(),v=+y.value,z=s.value;if(!b.value||!k||!a||!v||!z){show("Please complete all four fields","Select a make, model, year and current system.",0,1);return}
  if(apimResult(b.value,k,v,z,show)||sync4Result(b.value,k,v,z,show))return;
  if(f450Base(b.value,k,v,z,show)||z==="4"&&liteReplacement(b.value,k,v,show))return;
  if(z==="4"){
   var kit=conversionKit(b.value,k,v);if(kit){var links=[["View the "+kit.name+" Kit",kit.url]];if(kit.twelve)links.push(["12&quot; Upgrade Kit",U.t]);show("We have a complete kit for your "+kit.name,"This kit includes all of the hardware and programming needed to upgrade your factory 4&quot; system to Sync 3.",links);return}
   show("This vehicle may be convertible","A factory base Sync 4&quot; system needs additional hardware and programming. Review the conversion guide or contact us and we will help identify what you need.",[["Read the 4&quot; to 8&quot; Guide",U.g],["Contact Us",U.c]],1);return
  }
  if(z==="3"){var t=display(a,v),twelve=has12(k,v)?U.t:screenKit(b.value,k,v),q=replacements(t,twelve,!(b.value==="Lincoln"&&(k==="MKZ"||k==="MKC"))),p=twelve?'Your vehicle is eligible for our 12&quot; screen upgrade, which retains your existing Sync 3 system. We also offer VIN programmed APIM modules, replacement displays, and ACM replacements for your vehicle.':"We offer VIN programmed APIM modules, replacement displays, and ACM replacements for your vehicle.";show("Looking for replacement hardware?",p,q);return}
  if(z==="u"){show("We can identify it for you","Send us a clear dashboard photo and your model year, and we will identify your system.",[["Contact Us",U.c]],1);return}
  var sync2=(D[b.value]||{})[k];if(!sync2||v<sync2[0]||v>sync2[1]){show("Let’s verify this combination","That model year was not normally equipped with Sync 2. Contact us and we will confirm what is currently installed.",[["Contact Us",U.c]],1);return}
  var t=display(a,v);if(t==="Special"){show("Your vehicle is eligible","Your "+v+" "+b.value+" "+k+" uses our dedicated Fiesta/Transit Sync 3 upgrade kit. Alternatively, if you’re looking to resolve an audio issue, we also offer ACM (audio control module) replacements.",[["View the Correct Kit",U.s],["ACM Replacement",U.acm]]);return}
  var q=[["Sync 3 Upgrade with Factory Navigation",U.y],["Sync 3 Upgrade without Factory Navigation",U.n]],f150=b.value==="Ford"&&k==="F-150"&&v===2015,p=f150?'Your 2015 Ford F-150 requires the <strong>standard display</strong>. Choose your preferred navigation option; every kit includes Apple CarPlay and Android Auto. Your truck is also eligible for our 12&quot; screen upgrade, allowing you to complete both upgrades together. If you’re looking to resolve an audio issue, we also offer ACM replacements.':"Your "+v+" "+b.value+" "+k+" requires the <strong>"+t.toLowerCase()+" display</strong>. Choose your preferred navigation option; every kit includes Apple CarPlay and Android Auto. Alternatively, if you’re looking to resolve an audio issue, we also offer ACM (audio control module) replacements.";if(has12(k,v))q.push(['12&quot; Upgrade Kit',U.t]);q.push(["ACM Replacement",U.acm]);show("Your vehicle is eligible",p,q)
 });
}
// Keep native option indices intact for Ecwid and finder prefills.
function apimYears(select,range){
 var year=select.closest('.details-product-options').querySelector('select[aria-label="Model Year"]');
 if(!year)return;
 Array.from(year.options).forEach(function(o){
  var value=parseInt(o.value,10);
  var exclude=range&&/^\d{4}(?:\s|$)/.test(o.value)&&(value<range[0]||value>range[1]);
  if(exclude&&!o.disabled&&!o.hidden){
   o.dataset.smYearExcluded="1";o.disabled=true;o.hidden=true
  }else if(!exclude&&o.dataset.smYearExcluded){
   delete o.dataset.smYearExcluded;o.disabled=false;o.hidden=false
  }
 });
 if(year.selectedOptions[0]?.dataset.smYearExcluded){
  year.selectedIndex=0;
  year.dispatchEvent(new Event("input",{bubbles:true}));
  year.dispatchEvent(new Event("change",{bubbles:true}))
 }
}
document.addEventListener("change",function(e){
 if(!e.target.matches?.('.details-product-options select[aria-label="Model"],.details-product-options select[aria-label="Model Year"]'))return;
 apimModels(e.target)
},true);
// Keep Ecwid option values and event handlers intact when the product is re-rendered.
function apimModels(changed){
 var sync3=sync3Product(location.pathname);
 if(!sync3&&!location.pathname.includes("/ford-sync-4-apim-replacement-"))return;
 var select=document.querySelector('.details-product-options select[aria-label="Model"]');
 if(!select)return;
 if(sync3){
  var box=select.closest(".details-product-options");
  // Retire the finder confirmation after a manual correction, including a model switch.
  if(changed&&box.dataset.smPrefilled&&lastPrefill){
   var expected=changed===select?lastPrefill.make+" "+lastPrefill.model:String(lastPrefill.year);
   if(changed.value!==expected){
    lastPrefill=null;
    box.querySelector(".sm-prefill-notice")?.remove()
   }
  }
  apimYears(select,apimRanges[select.value]);
  return
 }
 var options=Array.from(select.options),selected=select.selectedIndex;
 var models=options.filter(function(o){return o.value.startsWith("Ford ")});
 var sorted=models.slice().sort(function(a,b){return a.text.localeCompare(b.text,"en",{ignorePunctuation:true})});
 var twelve=location.pathname.includes("-12-display");
 models.forEach(function(o){
  if(o.value!=="Ford Escape")return;
  if(twelve&&!o.disabled){o.dataset.smExcluded="1";o.disabled=true;o.hidden=true}
  else if(!twelve&&o.dataset.smExcluded){delete o.dataset.smExcluded;o.disabled=false;o.hidden=false}
 });
 var model=select.value.replace(/^Ford (?:Super Duty )?/,'');
 apimYears(select,sync4Ranges[twelve?12:8][model]);
 if(sorted.every(function(o,i){return o===models[i]}))return;
 var last=options[options.indexOf(models[models.length-1])+1]||null;
 sorted.forEach(function(o){select.insertBefore(o,last)});
 if(selected>=0)options[selected].selected=true
}
function init(){
 apimModels();
 lazyEmbeds();
 fitmentAlert();
 pricePromo();
 prefill();
 landing();
 apimLanding();
 styleSecondaryFinder();
 faq();
 support();
 home();
 var f=document.getElementById("sm-fit-form");if(!f||f.dataset.ready)return;f.dataset.ready=1;
 var b=document.getElementById("sm-fit-brand"),m=document.getElementById("sm-fit-model"),y=document.getElementById("sm-fit-year"),s=document.getElementById("sm-fit-system"),r=document.getElementById("sm-fit-result"),isApim=/\/products\/sync-3-apims\/?$/.test(location.pathname),V=isApim?A:F,bl=b.closest("label").querySelector("span"),bo=b.querySelector('option[value=""]');if(bl)bl.textContent="Make";if(bo)bo.textContent="Select make";if(m.tagName!=="SELECT"){var n=document.createElement("select");n.id=m.id;n.required=true;n.disabled=true;n.innerHTML='<option value="">Select model</option>';m.replaceWith(n);m=n;var d=document.getElementById("sm-fit-models");if(d)d.remove()}var o8=s.querySelector('option[value="8"]'),o3=s.querySelector('option[value="3"]'),o4=s.querySelector('option[value="4"]');if(o8)o8.textContent='8" Sync 2 (touch screen)';if(o3)o3.textContent='8" Sync 3 (touch screen)';if(o8&&o3)s.insertBefore(o3,o8.nextSibling);if(o4)o4.textContent='4" Base Sync (non-touch screen)';var refreshSystem=visualSystemPicker(s);
 function key(){return m.value}
 function system(){r.hidden=true;s.disabled=!(b.value&&m.value&&y.value);if(s.disabled)s.value="";refreshSystem()}
 function models(){m.innerHTML='<option value="">Select model</option>';years();Object.keys(V[b.value]||{}).sort(function(a,b){return a.localeCompare(b,"en",{ignorePunctuation:true})}).forEach(function(k){var o=document.createElement("option");o.value=o.textContent=k;m.appendChild(o)});m.disabled=!b.value}
 function years(){var k=key(),a=k&&V[b.value][k],end=a&&(isApim?a[1]:Math.max(a[1],conversionYearMax(b.value,k)));y.innerHTML='<option value="">Select year</option>';y.disabled=!a;if(a)for(var i=a[0];i<=end;i++){var o=document.createElement("option");o.value=o.textContent=i;y.appendChild(o)}system()}
 function buttons(a){return finderCards(a,false)}
 function show(t,p,a,n){r.className="sm-fit__result"+(n?" sm-fit__result--notice":"")+(t==="Your vehicle is eligible"||/^We have a complete kit for your /.test(t)?" sm-fit__result--eligible":"");r.innerHTML="<h4>"+t+"</h4><p>"+p+"</p>"+(a?buttons(a):"")+finderOther(a,s.value,false,m.value,+y.value);r.hidden=false;finderHydrate(r)}
 // Honor a Make selection made before the delayed enhancer attached its listeners.
 b.addEventListener("change",models);m.addEventListener("change",years);y.addEventListener("change",system);if(b.value&&!m.value)models();else system();
 f.addEventListener("submit",function(e){e.preventDefault();var k=key(),a=k&&V[b.value][k],v=+y.value,z=s.value;if(!b.value||!k||!a||!v||!z){show("Please complete all four fields","Select a make, model, year and current system.",0,1);return}
 if(apimResult(b.value,k,v,z,show)||sync4Result(b.value,k,v,z,show))return;
  if(f450Base(b.value,k,v,z,show,isApim)||z==="4"&&liteReplacement(b.value,k,v,show))return;
 if(isApim){
  if(z==="3"){
   var links=[["APIM with Factory Navigation",U.an],["APIM without Factory Navigation",U.ax]],upgrade=screenKit(b.value,k,v);
   if(upgrade)links.push(['12&quot; Upgrade Kit',upgrade]);
   show("Your vehicle uses Sync 3","Choose the replacement APIM you prefer. Both options are tested, fully updated, and programmed to your VIN before shipping.",links);return
  }
  if(z==="8"){var sync2=(D[b.value]||{})[k];if(!sync2||v<sync2[0]||v>sync2[1]){show("Let’s verify this combination","That model year was not normally equipped with Sync 2. Contact us and we will confirm what is currently installed.",[["Contact Us",U.c]],1);return}if(display(a,v)==="Special"){show("You currently have Sync 2","A replacement APIM alone will not upgrade a Sync 2 system. Your "+v+" "+b.value+" "+k+" uses our dedicated 6.5-inch Fiesta/Transit Sync 3 upgrade kit, available with or without factory navigation.",[["View the Correct Kit",U.s]],1);return}var screenNote=b.value==="Lincoln"&&k==="Navigator"&&v===2015?"Your 2015 Lincoln Navigator requires the <strong>standard display</strong>. ":"";show("You currently have Sync 2",screenNote+"A replacement APIM alone will not upgrade a Sync 2 system. Choose a complete Sync 3 upgrade kit instead; both options include Apple CarPlay and Android Auto.",[["Sync 3 Upgrade with Factory Navigation",U.y],["Sync 3 Upgrade without Factory Navigation",U.n]],1);return}
  if(z==="4"){var kit=conversionKit(b.value,k,v);if(kit){var links=[["View the "+kit.name+" Kit",kit.url]];if(kit.twelve)links.push(["12&quot; Upgrade Kit",U.t]);show("We have a complete kit for your "+kit.name,"A replacement APIM alone will not upgrade a factory 4&quot; base system. This complete kit includes the additional hardware and programming needed for the conversion.",links);return}show("You need a complete conversion kit","A replacement APIM alone will not upgrade a factory 4&quot; base system. Use our conversion guide to identify the additional hardware and programming your vehicle requires.",[["Find a Complete Upgrade",P+"sync-2-to-sync-3-upgrades"],["Read the 4&quot; to 8&quot; Guide",U.g]],1);return}
  show("We can identify it for you","Send us a clear dashboard photo along with your vehicle model and year, and we will identify your system.",[["Contact Us",U.c]],1);return
 }
 if(z==="4"){var kit=conversionKit(b.value,k,v);if(kit){var links=[["View the "+kit.name+" Kit",kit.url]];if(kit.twelve)links.push(["12&quot; Upgrade Kit",U.t]);show("We have a complete kit for your "+kit.name,"This kit includes all of the hardware and programming needed to upgrade your factory 4&quot; system to Sync 3.",links);return}show("This may be convertible","A factory 4&quot; base Sync system needs additional hardware and programming. Unfortunately we don't currently stock a complete kit for your vehicle, but we can definitely get you most of the way there. You would just need to source a few parts elsewhere. Review the conversion guide and contact us if you have any questions; we would be happy to help.",[["Read the 4&quot; to 8&quot; Guide",U.g],["Contact Us",U.c,1]],1);return}
 if(z==="3"){var t=display(a,v),twelve=b.value==="Ford"&&k==="F-150"&&v===2015?U.t:screenKit(b.value,k,v),q=replacements(t,twelve,!(b.value==="Lincoln"&&(k==="MKZ"||k==="MKC"))),p=twelve?'Your vehicle is eligible for our 12&quot; screen upgrade, which retains your existing Sync 3 system. We also offer VIN programmed APIM modules, replacement displays, and ACM replacements for your vehicle.':"We offer VIN programmed APIM modules, replacement displays, and ACM replacements for your vehicle.";show("Looking for replacement hardware?",p,q);return}
 if(z==="u"){show("We can identify it for you","Send us a clear dashboard photo and your model year, and we will identify your system.",[["Send Us Your Details",U.c]],1);return}
 var sync2=(D[b.value]||{})[k];if(!sync2||v<sync2[0]||v>sync2[1]){show("Let’s verify this combination","That model year was not normally equipped with Sync 2. Contact us and we will confirm what is currently installed.",[["Contact Us",U.c]],1);return}
 var t=display(a,v);if(t==="Special"){show("Your vehicle is eligible","Your "+v+" "+b.value+" "+k+" uses our dedicated 6.5-inch Fiesta/Transit Sync 3 upgrade kit. Alternatively, if you’re looking to resolve an audio issue, we also offer ACM (audio control module) replacements.",[["View the Correct Kit",U.s],["ACM Replacement",U.acm]]);return}
 var q=[["Sync 3 Upgrade with Factory Navigation",U.y],["Sync 3 Upgrade without Factory Navigation",U.n]],f150=b.value==="Ford"&&k==="F-150"&&v===2015,p=f150?'Your 2015 Ford F-150 requires the <strong>standard display</strong>. Choose your preferred navigation option; every kit includes Apple CarPlay and Android Auto. Your truck is also eligible for our 12&quot; screen upgrade, allowing you to complete both upgrades together. If you’re looking to resolve an audio issue, we also offer ACM replacements.':"Your "+v+" "+b.value+" "+k+" requires the <strong>"+t.toLowerCase()+" display</strong>. Choose your system with or without factory navigation; both kits include Apple CarPlay and Android Auto. Alternatively, if you’re looking to resolve an audio issue, we also offer ACM (audio control module) replacements.";if(f150)q.push(["12&quot; Upgrade Kit",U.t]);q.push(["ACM Replacement",U.acm]);show("Your vehicle is eligible",p,q)
 });
}
SMI_DOM_RUNNER.add(init);
})();

(function(){
 if(document.documentElement.dataset.smUpgradeDialogs)return;
 document.documentElement.dataset.smUpgradeDialogs="1";
 function close(dialog){
  if(!dialog)return;
  if(typeof dialog.close==="function"&&dialog.open)dialog.close();else dialog.removeAttribute("open");
  document.documentElement.classList.remove("sm-upgrade-modal-open")
 }
 document.addEventListener("click",function(event){
  var opener=event.target.closest("[data-sm-upgrade-open]");
  if(opener){
   event.preventDefault();
   var dialog=document.getElementById(opener.getAttribute("data-sm-upgrade-open"));
   if(!dialog)return;
   if(!dialog.dataset.smUpgradeBound){dialog.dataset.smUpgradeBound="1";dialog.addEventListener("close",function(){document.documentElement.classList.remove("sm-upgrade-modal-open")})}
   document.documentElement.classList.add("sm-upgrade-modal-open");
   if(typeof dialog.showModal==="function"){if(!dialog.open)dialog.showModal()}else dialog.setAttribute("open","");
   return
  }
  var closer=event.target.closest("[data-sm-upgrade-close]");
  if(closer){event.preventDefault();close(closer.closest("dialog"));return}
  if(event.target.matches&&event.target.matches("dialog.sm-upgrade-modal"))close(event.target)
 })
})();

/* Read processing estimates from the current product's full policy, never its preview. */
var SMI_PROCESSING_POLICY=(function(){
 function read(root){
  if(!root||!/^\/products\/(?:ford-sync-4-apim-replacement-(?:(?:with|without)-navigation-8|with-navigation-12)-display|ford-lincoln-sync-3-apim-(?:and-screen-complete-upgrade-kit|replacement)-(?:with|without)-navigation|ford-sync-3-apim-and-screen-complete-upgrade-kit-for-fiesta-transit|ford-sync-3-lite-apim-replacement-for-4-non-touchscreen-systems|ford-f-150-f-250-sync-3-8-to-12-screen-upgrade-kit|2018-2021-ford-expedition-sync-3-8-to-12-oem-style-screen-upgrade-kit|audio-control-module-acm-(?:receiver|reciever)|(?:2013-2014-f-150|2015-2017-f-150|2018-2020-f-150|2020-2022-f-250-350-super-duty|2017-2019-f-250-f-350-super-duty|2015-2018-mustang|2019-2022-mustang|2019-2023-ranger)-4-to-8-complete-sync-3-upgrade-kit)\/?$/.test(location.pathname))return null;
  var detail=Array.prototype.find.call(root.querySelectorAll('details'),function(item){
   var summary=item.querySelector(':scope > summary');if(!summary)return false;
   var title=summary.querySelector('.sm-disclosure-title');
   var text=title?title.textContent:Array.prototype.map.call(summary.childNodes,function(node){return node.nodeType===3?node.textContent:''}).join(' ');
   return /^Processing Time$/i.test(text.trim());
  });
  if(!detail)detail=Array.prototype.find.call(root.querySelectorAll('.sm-order-section'),function(section){var heading=section.querySelector(':scope > h3');return heading&&/^Processing time$/i.test(heading.textContent.trim())});
  if(!detail)return null;
  var copy=detail.cloneNode(true),heading=copy.querySelector(':scope > summary, :scope > h3');if(heading)heading.remove();
  var body=copy.textContent.replace(/\s+/g,' ').trim();
  var times=body.match(/\b\d+(?:\s*(?:[-–—]|to)\s*\d+)?\s+business days\b/gi);
  if(!times)return null;
  var estimate,preview;
  if(times.length===1){
   var time=times[0].replace(/\s*(?:[-–—]|\bto\b)\s*/g,'–');
   estimate=/–/.test(time)?'typically '+time:'usually within '+time;
   preview=/–/.test(time)?'Typical processing time is '+time+'.':'Most orders ship within '+time+'.';
  }else{
   // Fiesta/Transit has a usual estimate followed by an explicit longer allowance.
   var allowance=body.match(/Most orders ship within (\d+ business days); however, .*?additional processing and should ship within (\d+ business days)\./i);
   if(!allowance)return null; // Do not guess when a policy has multiple unexplained estimates.
   estimate='usually within '+allowance[1]+'; allow up to '+allowance[2];
   preview=allowance[0];
  }
  var caveat=/Certain configurations may take longer\./i.test(body)?' Certain configurations may take longer.':'';
  return{detail:detail,note:'Processing time: '+estimate+'.'+caveat,preview:preview+caveat};
 }
 return{read:read};
})();

/* Keep the wireless hub details consistent across both complete-kit popups. */
(function(){
 var hubNote='This hub replaces wired Apple CarPlay and Android Auto with a wireless connection for one phone at a time. The USB-C port supports 30W fast charging, and the USB-A port lets you play music from a flash drive or another compatible USB media device.';
 var photos=[
  {file:'usb-c-wireless-hub.jpg',alt:'USB-C and USB-A hub with built-in wireless Apple CarPlay and Android Auto'},
  {file:'oem-usb-c-upgrade.jpg',alt:'Ford OEM USB-C and USB-A hub with vehicle-specific bezels'},
  {file:'wireless-adapter.jpg',alt:'Wireless Apple CarPlay and Android Auto USB adapter'}
 ];
 document.addEventListener('click',function(event){
  var hubCard=event.target.closest('[data-sm-upgrade-open="sm-upgrade-nav-hub"], [data-sm-upgrade-open="sm-upgrade-non-nav-hub"]');
  if(hubCard){
   var body=document.getElementById(hubCard.dataset.smUpgradeOpen)?.querySelector('.sm-upgrade-modal__body');
   if(body&&!body.querySelector('.sm-wireless-hub-note')){
    var note=document.createElement('p');
    note.className='sm-wireless-hub-note';note.textContent=hubNote;
    body.querySelector('p')?.after(note);
   }
   return;
  }
  var help=event.target.closest('.sm-po-help-button[data-help="c"]');
  if(!help)return;
  // The existing help handler creates fresh paragraphs before this listener runs.
  var dialog=document.querySelector('.sm-po-dialog[open][data-help="c"]');
  if(!dialog)return;
  if(help.closest('.ec-store__product-page--438297220, .ec-store__product-page--438667764')){
   dialog.querySelector('.sm-po-copy:first-child span').textContent=hubNote+' No separate adapter is needed.';
  }
  var sources=document.querySelectorAll('.product-details .sm-upgrade-card__image img, .product-details .sm-upgrade-modal__image img');
  dialog.querySelectorAll('.sm-po-copy').forEach(function(paragraph,index){
   var photo=photos[index];if(!photo||paragraph.querySelector('img'))return;
   var source=Array.prototype.find.call(sources,function(img){return img.src.split('?')[0].endsWith('/'+photo.file)});
   var img=document.createElement('img');
   img.className='sm-po-connectivity-photo';img.width=160;img.height=140;
   img.alt=source?source.alt:photo.alt;img.decoding='async';
   // Some descriptions omit the OEM card; reuse its shared photo for the existing OEM explanation.
   img.src=source?source.src:'https://cdn.jsdelivr.net/gh/nickrams3y/smi-assets@main/images/product-upgrades/'+photo.file;
   img.addEventListener('error',function(){img.remove();paragraph.classList.remove('sm-po-copy--photo')},{once:true});
   paragraph.classList.add('sm-po-copy--photo');paragraph.prepend(img);
  });
  dialog.scrollTop=0;
 });
})();

/* Explain connectivity choices while preserving Ecwid's option values and pricing. */
(function(){
 var nextID=0;
 var copy={
  wired:{label:'Wired connection',features:['Apple CarPlay & Android Auto via USB cable','No connectivity upgrade charge'],note:'Plug your phone into the included compatible USB hub to use CarPlay or Android Auto.'},
  wireless:{label:'Wireless USB-C hub',features:['Wireless Apple CarPlay & Android Auto','USB-C and USB-A ports','Up to 30W fast charging','No separate adapter needed'],note:''},
  adapter:{label:'Wireless USB adapter',features:['Wireless Apple CarPlay & Android Auto','Plugs into a compatible USB port','No USB hub replacement needed'],note:'Adds wireless connectivity. It does not upgrade your USB ports or charging speed.'},
  standard:{label:'Dual USB-A hub',features:['Two USB-A ports','Wired Apple CarPlay & Android Auto'],note:'This hub does not add wireless connectivity. Connect your phone with a USB cable.'},
  standardBundle:{label:'USB-A hub + wireless adapter',features:['Dual USB-A hub','Wireless Apple CarPlay & Android Auto','Separate USB adapter included'],note:'The adapter provides wireless connectivity through the USB hub.'},
  oem:{label:'Ford OEM USB-C hub',features:['Authentic Ford USB-C and USB-A hub','Wired Apple CarPlay & Android Auto','Normal charging speed'],note:'This hub does not add wireless connectivity. Available for eligible vehicles only.'},
  bundle:{label:'OEM hub + wireless adapter',features:['Authentic Ford USB-C and USB-A hub','Wireless Apple CarPlay & Android Auto','Wireless connectivity through a separate USB adapter'],note:'Normal charging speed. The OEM USB-C hub is available for eligible vehicles only.'}
 };
 function kind(value){
  var s=value.toLowerCase();
  if(/no upgrade|^wired connection/.test(s))return 'wired';
  if(/standard usb hub|dual usb-a/.test(s))return /wireless/.test(s)?'standardBundle':'standard';
  if(/ford.*oem/.test(s)&&/wireless/.test(s))return 'bundle';
  if(/usb.c.*hub/.test(s)&&/built.in.*wireless|fast charging/.test(s))return 'wireless';
  if(/ford.*oem.*usb.c/.test(s))return 'oem';
  if(/wireless.*adapter/.test(s))return 'adapter';
  return '';
 }
 function refresh(row){
  if(!SMI_DOM_RUNNER.ready())return;
  var select=row.querySelector('select'),title=row.querySelector('.details-product-option__title');
  if(!select||!title||!/connectivity upgrade/i.test(title.textContent)||getComputedStyle(row).getPropertyValue('--sm-connectivity-card').trim()!=='1')return;
  var choices=Array.prototype.map.call(select.options,function(option){
   var key=kind(option.value),item=copy[key],match=option.textContent.match(/\s+\(([+-][^)]*)\)\s*$/),price=match?match[1]:'';
   var size=option.value.match(/- (Small|Large) version, (.+)$/i),name=item?item.label+(size?' — '+size[1].toLowerCase():''):'';
   return {key:key,item:item,price:price,name:name,size:size?size[1]+' hub: '+size[2]:''};
  });
  if(!choices.some(function(choice){return choice.item}))return;
  var intro=row.querySelector('.sm-connectivity-intro'),summary=row.querySelector('.sm-connectivity-summary');
  if(!intro){
   intro=document.createElement('div');intro.className='sm-connectivity-intro';
   var reassurance=document.createElement('p');
   if(!select.id)select.id='sm-connectivity-'+(++nextID);
   reassurance.textContent=/apim-and-screen|complete-sync-3-upgrade-kit/.test(location.pathname)?'Wired Apple CarPlay and Android Auto are already included with this kit. Upgrades are optional.':'Wired Apple CarPlay and Android Auto use a USB cable and a compatible USB hub. These upgrades are optional.';
   intro.append(reassurance);title.insertAdjacentElement('afterend',intro);
  }
  if(!summary){
   summary=document.createElement('div');summary.className='sm-connectivity-summary';summary.id=select.id+'-summary';summary.setAttribute('aria-live','polite');summary.setAttribute('aria-atomic','true');
   row.appendChild(summary);
   var described=(select.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);if(described.indexOf(summary.id)<0)described.push(summary.id);select.setAttribute('aria-describedby',described.join(' '));
  }
  row.classList.add('sm-connectivity-option');
  var selected=choices[select.selectedIndex],item=selected&&selected.item;
  // Ecwid owns all option names, selected labels, values, and prices; only add the explanation.
  var existingHub=item===copy.wired&&location.pathname.includes('ford-expedition-sync-3-8-to-12');
  var signature=item?selected.name+'|'+selected.price+'|'+selected.size+(existingHub?'|existing':''):'';
  if(summary.dataset.choice===signature)return;
  summary.dataset.choice=signature;summary.hidden=!item;summary.replaceChildren();if(!item)return;
  var head=document.createElement('div'),heading=document.createElement('strong'),price=document.createElement('span'),list=document.createElement('ul'),note=document.createElement('p');
  head.className='sm-connectivity-summary__head';heading.textContent=selected.name;price.className='sm-connectivity-summary__price';price.textContent=selected.price||(selected.key==='wired'?'Included':'Optional');head.append(heading,price);
  var features=item.features.concat(selected.size?[selected.size]:[]);
  features.forEach(function(text){var li=document.createElement('li'),check=document.createElement('span'),content=document.createElement('span');check.className='sm-connectivity-summary__check';check.setAttribute('aria-hidden','true');check.textContent='✓';content.textContent=text;li.append(check,content);list.appendChild(li)});
  summary.append(head,list);
  if(item.note){note.className='sm-connectivity-summary__note';note.textContent=existingHub?'Plug your phone into your existing USB hub to use CarPlay or Android Auto.':item.note;summary.append(note)}
 }
 function enhance(){document.querySelectorAll('.details-product-option').forEach(refresh)}
 SMI_DOM_RUNNER.add(enhance);
 document.addEventListener('change',function(event){if(!event.target.matches('.details-product-option select'))return;var row=event.target.closest('.details-product-option');requestAnimationFrame(function(){if(row.isConnected)refresh(row)})});
 document.addEventListener('load',function(event){if(event.target.tagName==='LINK')enhance()},true);
 window.addEventListener('load',enhance,{once:true});
})();

/* Stock wording follows Ecwid's rendered inventory state, including option changes. */
(function(){
 function enhanceStock(){
  document.querySelectorAll('.product-details .details-product-purchase__place').forEach(function(label){
   var text=label.querySelector(':scope > span:not(.sm-stock-icon)');
   if(!text)return;
   var processing=SMI_PROCESSING_POLICY.read(label.closest('.product-details').querySelector('.product-details__product-description'));
   var current=text.textContent.trim(),state='',wording=current;
   if(/^(?:In stock(?:, ready to ship)?|Available by special order)$/i.test(current)){
    state='available';
    wording=location.pathname.includes('/ford-sync-4-apim-replacement-')&&/\bspecial order\b/i.test(processing?.detail.textContent||'')?'Available by special order':'In stock, ready to ship'
   }
   else if(/^Out of stock, available for pre-order$/i.test(current)){state='preorder';wording='Out of stock, available for pre-order'}
   var icon=label.querySelector('.sm-stock-icon');
   var note=label.parentElement.querySelector(':scope > .sm-stock-processing');
   var noteCopy=state==='available'&&processing?processing.note:'';
   if(noteCopy){
    if(!note){note=document.createElement('div');note.className='sm-stock-processing';label.after(note)}
    if(note.textContent!==noteCopy)note.textContent=noteCopy;
   }else if(note)note.remove();
   label.classList.toggle('sm-stock-status--processing',!!noteCopy);
   label.classList.toggle('sm-stock-status',!!state);
   label.classList.toggle('sm-stock-status--available',state==='available');
   label.classList.toggle('sm-stock-status--preorder',state==='preorder');
   if(!state){if(icon)icon.remove();return}
   if(text.textContent!==wording)text.textContent=wording;
   if(!icon){icon=document.createElement('span');icon.className='sm-stock-icon';icon.setAttribute('aria-hidden','true');label.prepend(icon)}
   var mark=state==='available'?'✓':'×';if(icon.textContent!==mark)icon.textContent=mark;
  });
 }
 SMI_DOM_RUNNER.add(enhanceStock);
})();

/* A small mobile scroll bar reflects and controls Ecwid's existing product row. */
(function(){
 var state=null,mobile=window.matchMedia('(max-width: 767px)');
 function cleanup(){
  if(!state)return;
  state.row.removeEventListener('scroll',state.sync);state.resize.disconnect();
  state.row.classList.remove('sm-arrivals-dragging');state.bar.remove();state=null;
 }
 function enhance(){
  var tile=document.getElementById('tile-category-products-eqfZnr');
  var row=tile&&tile.querySelector('.ins-tile__body-inner');
  if(!mobile.matches||!row){cleanup();return}
  if(state&&state.row===row&&state.bar.isConnected){state.sync();return}
  cleanup();
  var bar=document.createElement('input');bar.type='range';bar.className='sm-arrivals-scroll';
  bar.min='0';bar.max='1000';bar.step='1';bar.value='0';bar.setAttribute('aria-label','Scroll through new arrivals');
  var dragging=false;
  function sync(){
   var max=row.scrollWidth-row.clientWidth;bar.hidden=max<=1;
   bar.style.setProperty('--sm-scroll-thumb',Math.max(32,bar.clientWidth*row.clientWidth/Math.max(1,row.scrollWidth))+'px');
   if(!dragging)bar.value=String(Math.round(Math.max(0,Math.min(1,row.scrollLeft/Math.max(1,max)))*1000));
   bar.setAttribute('aria-valuetext',Math.round(Number(bar.value)/10)+'% through new arrivals');
  }
  function finish(){dragging=false;row.classList.remove('sm-arrivals-dragging');sync()}
  bar.addEventListener('pointerdown',function(){dragging=true;row.classList.add('sm-arrivals-dragging')});
  bar.addEventListener('input',function(){
   row.classList.add('sm-arrivals-dragging');
   row.scrollLeft=Number(bar.value)/1000*(row.scrollWidth-row.clientWidth);sync();
  });
  bar.addEventListener('change',finish);bar.addEventListener('pointerup',finish);bar.addEventListener('pointercancel',finish);bar.addEventListener('blur',finish);
  row.closest('.ins-tile__slider').after(bar);
  row.addEventListener('scroll',sync,{passive:true});
  var resize=new ResizeObserver(sync);resize.observe(row);resize.observe(bar);
  state={row:row,bar:bar,sync:sync,resize:resize};sync();
 }
 SMI_DOM_RUNNER.add(enhance);mobile.addEventListener('change',enhance);
})();

/* The 12-inch fold-down center-seat kit is currently offered in silver only. */
(function(){
 var locked=new WeakMap(),syncing=false,noteID='sm-bench-seat-color-note';
 function release(select){
  var state=locked.get(select);if(!state)return;
  select.disabled=state.disabled;locked.delete(select);
  var described=(select.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(id){return id&&id!==noteID});
  if(described.length)select.setAttribute('aria-describedby',described.join(' '));else select.removeAttribute('aria-describedby');
 }
 function syncColor(){
  if(syncing)return;syncing=true;
  try{
   var active=/\/products\/ford-f-150-f-250-sync-3-8-to-12-screen-upgrade-kit\/?$/.test(location.pathname);
   var box=active&&document.querySelector('.details-product-options');
   var seat=box&&box.querySelector('select[aria-label="Do you have a center console or fold down center seat (bench seat)?"]');
   var color=box&&box.querySelector('select[aria-label="Bezel and Trim Color"]');
   var silver=color&&Array.from(color.options).find(function(option){return option.value==='Silver'});
   var limited=seat&&seat.value==='Fold down center seat (bench seat)'&&silver;
   document.querySelectorAll('.sm-bench-color-locked').forEach(function(row){
    if(limited&&row.contains(color))return;
    var old=row.querySelector('select');if(old)release(old);
    row.classList.remove('sm-bench-color-locked');var note=row.querySelector('.sm-bench-color-note');if(note)note.remove();
   });
   if(!limited)return;
   // Notify Ecwid before locking so its order selection, label and price all update.
   if(color.value!==silver.value){
    color.value=silver.value;
    color.dispatchEvent(new Event('input',{bubbles:true}));
    color.dispatchEvent(new Event('change',{bubbles:true}));
   }
   if(!locked.has(color))locked.set(color,{disabled:color.disabled});
   color.disabled=true;
   var row=color.closest('.details-product-option');row.classList.add('sm-bench-color-locked');
   var note=row.querySelector('.sm-bench-color-note');
   if(!note){note=document.createElement('p');note.id=noteID;note.className='sm-bench-color-note';note.setAttribute('role','status');note.textContent='The fold-down center seat version is currently available in silver only.';row.appendChild(note)}
   var described=(color.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
   if(described.indexOf(noteID)<0){described.push(noteID);color.setAttribute('aria-describedby',described.join(' '))}
  }finally{syncing=false}
 }
 SMI_DOM_RUNNER.add(syncColor);
 document.addEventListener('change',function(event){
  if(syncing||!event.target.matches('.details-product-options select'))return;
  syncColor();requestAnimationFrame(syncColor);
 });
})();

/* A declined USB-hub trade-in needs no further hub selection. */
(function(){
 var locked=new WeakMap(),syncing=false;
 function selectValue(select,value){
  if(select.value===value)return;
  select.value=value;
  select.dispatchEvent(new Event('input',{bubbles:true}));
  select.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function syncTradeIn(){
  if(syncing)return;syncing=true;
  try{
   var active=/\/products\/sync-3-usb-hub-with-built-in-wireless-apple-carplay-android-auto-and-pd-30w-fast-charging\/?$/.test(location.pathname);
   var box=active&&document.querySelector('.details-product-options');
   var trade=box&&box.querySelector('select[aria-label="Are you trading in a Sync 3 USB hub?"]');
   var hub=box&&box.querySelector('select[aria-label="Which USB hub are you trading in?"]');
   var none=hub&&Array.from(hub.options).find(function(option){return option.value==="I'm not trading in a USB Hub"});
   var declined=trade&&trade.value==='No thank you'&&none;
   document.querySelectorAll('.sm-hub-trade-locked').forEach(function(row){
    if(declined&&row.contains(hub))return;
    var select=row.querySelector('select'),state=select&&locked.get(select);
    if(state){
     select.disabled=state.disabled;locked.delete(select);
     if(select===hub&&select.value===none?.value)selectValue(select,state.value);
    }
    row.classList.remove('sm-hub-trade-locked');
   });
   if(!declined)return;
   if(!locked.has(hub))locked.set(hub,{disabled:hub.disabled,value:hub.value===none.value?hub.options[0].value:hub.value});
   // Let Ecwid record the option and update its visible label before disabling it.
   selectValue(hub,none.value);
   hub.disabled=true;
   hub.closest('.details-product-option').classList.add('sm-hub-trade-locked');
  }finally{syncing=false}
 }
 SMI_DOM_RUNNER.add(syncTradeIn);
 document.addEventListener('change',function(event){
  if(syncing||!event.target.matches('.details-product-options select'))return;
  syncTradeIn();requestAnimationFrame(syncTradeIn);
 });
})();

/* Keep Ecwid's live SKU beneath the product purchase controls. */
(function(){
 var mobile=window.matchMedia('(max-width: 767px)');
 function placeSKU(){
  document.querySelectorAll('.product-details__sidebar').forEach(function(sidebar){
   var sku=sidebar.querySelector(':scope > .product-details__product-sku');
   var purchase=sidebar.querySelector(':scope > .details-product-purchase');
   if(!sku||!purchase)return;
   if(purchase.nextElementSibling!==sku)purchase.after(sku);
   sku.style.marginTop='12px';
   sku.style.marginBottom=mobile.matches?'24px':'0';
  });
 }
 SMI_DOM_RUNNER.add(placeSKU);
 mobile.addEventListener('change',placeSKU);
})();

/* Load the unadvertised troubleshooting tool only on its own page. */
(function(){
 var task=null,retryAt=0,attempt=0,base='https://nickrams3y.github.io/smi-assets/troubleshoot/';
 function active(){return /^\/(?:en\/)?troubleshoot\/?$/.test(location.pathname)}
 function asset(tag,id,url){return new Promise(function(resolve,reject){
  var el=document.getElementById(id);
  if(el&&el.dataset.loaded==='true'){resolve();return}
  if(el)el.remove();el=document.createElement(tag);el.id=id;
  if(tag==='link'){el.rel='stylesheet';el.href=url}else{el.src=url;el.async=true}
  var timeout=setTimeout(function(){el.remove();reject(new Error('Troubleshooter asset timed out'))},15000);
  el.onload=function(){clearTimeout(timeout);el.dataset.loaded='true';resolve()};
  el.onerror=function(){clearTimeout(timeout);el.remove();reject(new Error('Troubleshooter asset unavailable'))};
  document.head.appendChild(el);
 })}
 function mount(){
  if(!active()){var old=document.getElementById('sm-troubleshoot');if(old)old.remove();return}
  var tile=document.getElementById('tile-text-ohZTvt');if(!tile)return;
  var root=document.getElementById('sm-troubleshoot');
  if(!root){root=document.createElement('section');root.id='sm-troubleshoot';root.setAttribute('aria-label','Infotainment troubleshooter');tile.after(root);root.innerHTML='<p style="text-align:center;padding:24px" role="status">Loading troubleshooting guide…</p>'}
  if(root.dataset.initialized)return;
  if(window.SMI_TROUBLESHOOT&&document.getElementById('sm-troubleshoot-css')?.dataset.loaded==='true'){window.SMI_TROUBLESHOOT.mount(root);return}
  if(task||Date.now()<retryAt)return;
  task=Promise.all([asset('link','sm-troubleshoot-css',base+'tool.css?v=20261031-review1'+(attempt?'&retry='+attempt:'')),asset('script','sm-troubleshoot-js',base+'tool.js?v=20261031-review1'+(attempt?'&retry='+attempt:''))]).then(function(){task=null;mount()}).catch(function(){
   task=null;attempt++;retryAt=Date.now()+30000;
   if(!root.isConnected)return;
   root.innerHTML='<p style="text-align:center;padding:24px" role="status">The guide could not load. <button type="button">Try again</button> or <a href="https://simplymichigan.co/contact-us">contact support</a>.</p>';
   root.querySelector('button').onclick=function(){retryAt=0;root.innerHTML='<p style="text-align:center;padding:24px" role="status">Loading troubleshooting guide…</p>';mount()};
  });
 }
 SMI_DOM_RUNNER.add(mount);
})();

/* The support library is fetched only on the dedicated support page. */
(function(){
 var task=null,failed=false,base='https://nickrams3y.github.io/smi-assets/support/';
 function active(){return /^\/(?:en\/)?support\/?$/.test(location.pathname)}
 function asset(tag,id,file){return new Promise(function(resolve,reject){
  var el=document.getElementById(id);if(el&&el.dataset.loaded==='true'){resolve();return}
  if(el)el.remove();el=document.createElement(tag);el.id=id;
  if(tag==='link'){el.rel='stylesheet';el.href=base+file}else{el.src=base+file;el.async=true}
  var timer=setTimeout(function(){el.remove();reject(new Error('Support asset timed out'))},15000);
  el.onload=function(){clearTimeout(timer);el.dataset.loaded='true';resolve()};
  el.onerror=function(){clearTimeout(timer);el.remove();reject(new Error('Support asset unavailable'))};document.head.appendChild(el);
 })}
 function mount(){
  var root=document.getElementById('sm-support'),tile=document.getElementById('tile-text-3SJuj7');
  if(!active()){if(root){if(window.SMI_SUPPORT)window.SMI_SUPPORT.unmount();root.remove()}if(tile)tile.hidden=false;return}
  if(document.querySelector('#sm-support[data-native]'))return;
  if(!tile)return;
  if(!root){root=document.createElement('section');root.id='sm-support';root.setAttribute('aria-label','Support library');root.style.minHeight='60vh';root.innerHTML='<p style="text-align:center;padding:32px" role="status">Loading support articles…</p>';tile.after(root)}
  if(root.dataset.initialized)return;
  if(window.SMI_SUPPORT&&document.getElementById('sm-support-css')?.dataset.loaded==='true'){tile.hidden=true;window.SMI_SUPPORT.mount(root);return}
  if(task||failed)return;
  task=Promise.all([asset('link','sm-support-css','hub.css?v=20261020c'),asset('script','sm-support-js','hub.js?v=20261020c')]).then(function(){task=null;mount()}).catch(function(){
   task=null;failed=true;if(!root.isConnected)return;
   root.innerHTML='<p style="text-align:center;padding:32px" role="status">The support library could not load. <button type="button">Try again</button> or <a href="https://simplymichigan.co/contact-us">contact us for help</a>.</p>';
   root.querySelector('button').onclick=function(){failed=false;mount()};
  });
 }
 SMI_DOM_RUNNER.add(mount);
})();

/* BEGIN checkout/review-note.js */
/* Informational Google review reminder. Bundled in site.js; no extra request. */
(function(){
 'use strict';
 var id='sm-checkout-review-note',styleId=id+'-style';
 function mount(){
  var payment=document.querySelector('.ec-cart-step--payment.ec-cart-step--current');
  var comments=payment&&payment.querySelector('.ec-form--comments');
  var section=comments&&comments.closest('.ec-cart-step__section');
  var note=document.getElementById(id);
  if(!section){if(note)note.remove();return}
  if(!document.getElementById(styleId)){
   var style=document.createElement('style');style.id=styleId;
   style.textContent='#sm-checkout-review-note{display:flex;align-items:flex-start;gap:13px;box-sizing:border-box;width:100%;margin:22px 0 0;padding:19px;border:1px solid #e2e2e2;border-radius:10px;background:#f5f5f4;color:#252525;font-family:inherit;text-align:left}'+
    '.ec-cart-step--payment .ec-cart-step__section:has(> #sm-checkout-review-note){padding-bottom:20px!important}'+
    '#sm-checkout-review-note{margin-bottom:0!important}'+
    '#sm-checkout-review-note .sm-review-icon{display:block;flex:0 0 23px;width:23px;height:23px;margin:2px 0 0;color:#646464}'+
    '#sm-checkout-review-note .sm-review-copy{min-width:0;flex:1}'+
    '#sm-checkout-review-note .sm-review-title{display:block;margin:0 0 8px;padding:0;font-family:inherit;font-size:16px;font-weight:700;line-height:1.4;color:#252525}'+
    '#sm-checkout-review-note p{margin:0;padding:0;font-family:inherit;font-size:14px!important;font-weight:400;line-height:1.6!important;color:#555}'+
    '#sm-checkout-review-note p.sm-review-thanks{margin-top:10px;font-size:13px!important;color:#696969}'+
    '@media(max-width:440px){#sm-checkout-review-note{padding:16px 14px;gap:10px}}';
   document.head.appendChild(style);
  }
  if(!note){
   note=document.createElement('aside');note.id=id;
   note.setAttribute('aria-labelledby',id+'-title');
   note.innerHTML='<svg class="sm-review-icon" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 15a3 3 0 0 1-3 3H7l-5 4V5a3 3 0 0 1 3-3h13a3 3 0 0 1 3 3z"/><path d="M12 14l-4-4a2.4 2.4 0 0 1 4-2.5A2.4 2.4 0 0 1 16 10z"/></svg>'+
    '<div class="sm-review-copy"><strong class="sm-review-title" id="'+id+'-title">A small favor for our small business</strong>'+
    '<p>After placing your order, please consider accepting Google’s invitation to receive a review survey after delivery. Your honest feedback helps Simply Michigan grow and helps other customers shop with confidence.</p>'+
    '<p class="sm-review-thanks">It’s completely optional, and we appreciate your support!</p></div>';
  }
  // Append after the comments section's native children. Inserting a sibling
  // before payment controls shifts Elm's child indexes and breaks checkout patches.
  if(note.parentElement!==section)section.appendChild(note);
 }
 SMI_DOM_RUNNER.add(mount);
})();
/* END checkout/review-note.js */

/* BEGIN checkout/processing-note.js */
/* Processing-time notice on the active shipping-method step. */
(function(){
 'use strict';
 var id='sm-checkout-processing-note',styleId=id+'-style';
 function mount(){
  var step=document.querySelector('.ec-cart-step--delivery.ec-cart-step--current');
  var title=step&&step.querySelector('.ec-cart-step__title');
  var host=title&&title.parentElement;
  var note=document.getElementById(id);
  document.querySelectorAll('.sm-processing-note-host').forEach(function(el){
   if(el!==host)el.classList.remove('sm-processing-note-host');
  });
  if(!host){if(note)note.remove();return}
  if(!document.getElementById(styleId)){
   var style=document.createElement('style');style.id=styleId;
   style.textContent='.sm-processing-note-host{display:flex;flex-direction:column}'+
    '#'+id+'{order:-1;display:flex;align-items:flex-start;gap:11px;box-sizing:border-box;width:100%;margin:0 0 25px;padding:15px 17px;border:0;border-radius:4px;background:#f4f4f3;color:#4b4b48;font-family:inherit;text-align:left}'+
    '#'+id+' .sm-processing-clock{flex:0 0 19px;width:19px;height:19px;margin-top:2px;color:inherit}'+
    '#'+id+' p{flex:1;min-width:0;margin:0;padding:0;font-family:inherit;font-size:14px!important;font-weight:400;line-height:1.55!important;color:#4b4b48}'+
    '#'+id+' strong{font-size:inherit;font-weight:700;color:#242424}';
   document.head.appendChild(style);
  }
  if(!note){
   note=document.createElement('aside');note.id=id;note.setAttribute('role','note');
   note.innerHTML='<svg class="sm-processing-clock" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'+
    '<p><strong>Processing time:</strong> Most items require <span class="sm-processing-highlight">5 business days</span> before shipping, unless otherwise noted in the product description.</p>';
  }
  host.classList.add('sm-processing-note-host');
  // Append after native children so Elm's child indexes stay intact.
  // CSS places the notice before the title without moving checkout controls.
  if(note.parentElement!==host)host.appendChild(note);
 }
 SMI_DOM_RUNNER.add(mount);
})();
/* END checkout/processing-note.js */

/* Shared soft-gray panels. Decoration only: never move Ecwid-owned controls. */
(function(){
 'use strict';
 function mark(box){
  var summary=box.tagName==='DETAILS'?box.querySelector(':scope > summary'):null;
  var head=summary||box;
  var title=(head.querySelector('strong,h2,h3,.sm-disclosure-title')||head).textContent.trim();
  var label=box.getAttribute('aria-label')||'';
  // Keep Nick's original policies, promos, kit contents and green benefit cards.
  var original=/^(Warranty|Processing Time|Shipping|Returns(?: and Cancellations)?|SimplyCare)/i.test(title)||
   /^(Kit contents|Military and first responder discounts|Vehicle upgrade eligibility|Audio Control Module replacement|Back in stock)$/i.test(label)||
   box.id==='sm-12-inch-upgrade-ad'||
   (parseFloat(box.style.borderTopWidth)>=3&&box.querySelector(':scope > [aria-hidden]'));
  if(original){
   box.classList.remove('sm-bubble','sm-bubble-benefit','sm-bubble-support');
   head.removeAttribute('data-sm-bubble-icon');
   box.querySelectorAll('.sm-bubble-old-icon').forEach(function(icon){icon.classList.remove('sm-bubble-old-icon')});
   return;
  }
  if(box.classList.contains('sm-bubble'))return;
  var icon=/questions|support|not sure/i.test(title)?'?':/discount/i.test(title)?'★':/warning|important|required|compatib|issue|intended/i.test(title)?'!':/return|cancel|trade/i.test(title)?'↩':/shipping|stock|contents/i.test(title)?'✓':/warranty|care|tested|programmed|play|updated/i.test(title)?'✓':'i';
  box.classList.add('sm-bubble');head.setAttribute('data-sm-bubble-icon',icon);
  if(/^Have a USB hub to trade in\?$/i.test(title)){box.classList.add('sm-hub-trade-in');head.removeAttribute('data-sm-bubble-icon')}
  if(/^(?:⚠\uFE0F?\s*)?Sync software version 3\.4 is required\.?$/i.test(title)){box.classList.add('sm-hub-software-note');head.removeAttribute('data-sm-bubble-icon')}
  // Reuse an existing decorative badge where present; photographs stay in place.
  var first=head.firstElementChild;
  if(first&&first.getAttribute('aria-hidden')==='true'&&!first.querySelector('img')&&first.textContent.trim().length<=2){
   first.classList.add('sm-bubble-old-icon');
  }
  if(box.getAttribute('aria-label')==='Simply Michigan support center')box.classList.add('sm-bubble-support');
  if(box.style.borderTopWidth==='3px'&&box.querySelector(':scope > [aria-hidden]'))box.classList.add('sm-bubble-benefit');
 }
 function decorate(){
  document.querySelectorAll('.ec-store__category-description, .grid__description, .ins-tile--custom-code, .ins-tile--text, #sm-support .sh-body').forEach(function(root){
   root.querySelectorAll('div[style],section[style],aside[style],details[style]').forEach(function(box){
    if(box.closest('dialog,.sm-upgrade-dialog')||box.matches('.sm-hub-mobile-scroll-hint'))return;
    var style=box.style;
    var notice=parseFloat(style.borderLeftWidth)>=3;
    var benefit=parseFloat(style.borderTopWidth)>=3&&box.querySelector(':scope > [aria-hidden]');
    var trade=box.querySelector(':scope > strong')&&/have a usb hub to trade/i.test(box.querySelector(':scope > strong').textContent);
    if(style.borderRadius&&(notice||benefit||trade||box.getAttribute('role')==='note'||box.getAttribute('aria-label')==='Kit contents'))mark(box);
   });
  });
  document.querySelectorAll('.details-product-options').forEach(function(options){
   // Adjacent backgrounds form a single section without wrappers that could
   // disturb Ecwid's DOM reconciliation, option handlers or validation.
   options.querySelectorAll(':scope > .sm-po-card').forEach(function(card){
    var next=card.nextElementSibling;
    var end=!next||next.classList.contains('sm-po-section-heading')||!next.matches('.sm-po-card');
    card.classList.toggle('sm-po-group-end',end);
   });
  });
 }
 SMI_DOM_RUNNER.add(decorate);
})();

/* Match the simplified Facebook heading's accessible label to its visible text. */
SMI_DOM_RUNNER.add(function(){
 var section=document.getElementById('smi-facebook-section');if(!section)return;
 var heading=section.querySelector('.smi-fb-eyebrow');if(!heading)return;
 var label=heading.querySelector('span:not(.smi-fb-mark)');
 if(label&&!label.querySelector('.smi-fb-heading-line')&&/^Simply Michigan Infotainment on Facebook$/i.test(label.textContent.trim())){
  label.replaceChildren();
  ['Simply Michigan','Infotainment on','Facebook'].forEach(function(text,i){
   if(i)label.appendChild(document.createTextNode(' '));
   var line=document.createElement('span');line.className='smi-fb-heading-line';line.textContent=text;label.appendChild(line);
  });
 }
 heading.id='smi-facebook-label';heading.setAttribute('role','heading');heading.setAttribute('aria-level','2');
 section.setAttribute('aria-labelledby',heading.id);
 var old=section.querySelector('#smi-facebook-title');
 if(old&&old.textContent.trim()==='A little more Simply Michigan.')old.remove();
});

/* Position the Ecwid-authored compatibility artwork for desktop and mobile. */
(function(){
 var mobile=window.matchMedia('(max-width:767px)');
 function arrange(){
  if(!SMI_DOM_RUNNER.ready())return;
  var description=document.querySelector('.product-details__product-description');if(!description)return;
  var product=description.closest('.product-details');if(!product)return;
  var gallery=product.querySelector('.product-details__gallery'),price=product.querySelector('.product-details__product-price-row');
  var android=description.querySelector('img[alt="Android Auto"]'),apple=description.querySelector('img[alt="Apple CarPlay"]');
  var source=android&&apple&&android.parentElement===apple.parentElement?android.parentElement:null;
  // A description refresh can restore the original artwork while the old row
  // still exists beside the price. Prefer the current source and remove stale rows.
  product.querySelectorAll('.sm-platform-logos').forEach(function(row){if(row!==source&&(source||row.smSourceAnchor&&!description.contains(row.smSourceAnchor)))row.remove()});
  var badges=source||product.querySelector('.sm-platform-logos');
  if(source){
   if(!source.smSourceAnchor||!description.contains(source.smSourceAnchor)){source.smSourceAnchor=document.createComment('Compatibility artwork source');source.before(source.smSourceAnchor)}
   source.classList.add('sm-platform-logos');source.setAttribute('aria-label','Apple CarPlay and Android Auto compatibility');
  }
  if(badges&&gallery&&price){
   if(mobile.matches){if(badges.parentElement!==gallery)gallery.appendChild(badges)}
   else if(price.nextElementSibling!==badges)price.after(badges);
  }

 }
 SMI_DOM_RUNNER.add(arrange);mobile.addEventListener('change',arrange);
})();

/* Interactions for content authored and saved in Ecwid product descriptions. */
(function(){
 function saved(element){var description=element.closest('.product-details__product-description');return description&&description.querySelector('[data-sm-content-version]')}
 document.addEventListener('toggle',function(event){
  var detail=event.target;if(!detail.matches||!detail.matches('details')||!saved(detail))return;
  var action=detail.querySelector(':scope > summary .sm-order-hint > span');
  if(action){action.textContent=detail.open?'Click or tap to close':'Click or tap to view all details';return}
  action=detail.querySelector(':scope > summary .sm-promo-action, :scope > summary .sm-disclosure-action');
  if(!action)return;
  var card=detail.matches('.sm-promo-card,.sm-care-disclosure');
  action.textContent=card?(detail.open?'Click or tap on the card to close':'Click or tap on the card to view more'):(detail.open?'Close':'Read More');
 },true);
 document.addEventListener('click',function(event){
  var button=event.target.closest('.sm-video-gallery__choice,.sm-video-gallery__poster');if(!button||!saved(button))return;
  var gallery=button.closest('.sm-video-gallery'),player=gallery.querySelector('.sm-video-gallery__player'),choices=Array.from(gallery.querySelectorAll('.sm-video-gallery__choice'));
  var choice=button.matches('.sm-video-gallery__choice')?button:choices.find(function(item){return item.getAttribute('aria-pressed')==='true'});
  if(!choice)return;
  var id=choice.dataset.videoId;if(!/^[a-zA-Z0-9_-]{11}$/.test(id))return;
  var copy=choice.querySelector('.sm-video-gallery__choice-copy'),title=copy.querySelector('strong').textContent,creator=copy.querySelector('span').textContent;
  if(button.matches('.sm-video-gallery__choice')){
   if(choice.getAttribute('aria-pressed')==='true')return;
   gallery.dataset.video=id;choices.forEach(function(item){item.setAttribute('aria-pressed',String(item===choice))});
   var details=gallery.querySelector('.sm-video-gallery__details');details.querySelector('strong').textContent=title;details.querySelector('span').textContent=creator;
   gallery.querySelector('.sm-video-gallery__external').href='https://www.youtube.com/watch?v='+id;
   var poster=document.createElement('button'),image=document.createElement('img'),play=document.createElement('span');poster.type='button';poster.className='sm-video-gallery__poster';poster.setAttribute('aria-label','Play '+title+' by '+creator);
   image.alt='';image.width=1280;image.height=720;image.decoding='async';image.src='https://i.ytimg.com/vi/'+id+'/maxresdefault.jpg';
   play.className='sm-video-gallery__play';play.setAttribute('aria-hidden','true');play.textContent='▶';poster.append(image,play);player.replaceChildren(poster);
  }else{
   var frame=document.createElement('iframe');frame.title=title+' — '+creator;frame.width=760;frame.height=428;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0';player.replaceChildren(frame);frame.focus();
  }
 });
 function recover(event){var image=event.target;if(!image.matches||!image.matches('.sm-video-gallery img')||!saved(image))return;var match=image.src.match(/\/vi\/([a-zA-Z0-9_-]{11})\/maxresdefault\.jpg/);if(match&&(event.type==='error'||image.naturalWidth<200))image.src='https://i.ytimg.com/vi/'+match[1]+'/hqdefault.jpg'}
 document.addEventListener('error',recover,true);document.addEventListener('load',recover,true);
})();

/* Keep homepage support suggestions clickable in Safari, including older Ecwid embeds. */
document.addEventListener('mousedown',function(event){
 if(event.button===0&&event.target.closest('#smi-home-support .smi-results a'))event.preventDefault();
});

/* Lazy AI chat interface; the Worker itself loads only when chat is opened. */
(function(){if(document.getElementById('smi-chat-widget-script'))return;var s=document.createElement('script');s.id='smi-chat-widget-script';s.src='https://nickrams3y.github.io/smi-assets/support/chat-widget.js?v=20261126-chat-toolbar-2';s.async=true;document.head.append(s)})();
/* Keep cart summaries consistent without moving Ecwid's managed option nodes. */
SMI_DOM_RUNNER.add(function(){
 document.querySelectorAll('.ec-cart-item__options').forEach(function(options){
  options.classList.add('sm-cart-options');
  options.querySelectorAll(':scope > .ec-cart-item__option').forEach(function(row){
   var key=row.querySelector('.ec-cart-option--key');
   var label=key?key.textContent.replace(/:\s*$/, '').replace(/\s+/g,' ').trim().toLowerCase():'';
   var order=/^(?:(?:vehicle|truck) )?model$/.test(label)?0:/^(?:(?:model|vehicle) year|vehicle model year)$/.test(label)?1:label==='vin'?2:/^(choose your )?display( type)?$/.test(label)?3:4;
   if(row.dataset.smCartOrder!==String(order))row.dataset.smCartOrder=String(order);
  });
 });
});

/* Style the native account flow and route each parcel using its own displayed number. */
(function () {
  const trackSection = '.ec-confirmation__section--track';
  const nativeLinks = new WeakMap();
  let accountRoot = null;
  const trackingChanges = new MutationObserver(records => {
    const sections = new Set(records.map(record => {
      const element = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      return element?.closest(trackSection);
    }));
    sections.forEach(section => { if (section) updateTracking(section); });
    // The shared runner handles replaced elements. Ecwid can also update text in place.
    const orders = new Set();
    for (const {target} of records) {
      const element = target.nodeType === 1 ? target : target.parentElement;
      if (element?.closest('.ec-confirmation__status, ' + trackSection)) {
        const order = element.closest('.ec-cart__order');
        if (order) orders.add(order);
      }
    }
    orders.forEach(updateOrderProgress);
  });

  function carrierFor(number) {
    if (number.startsWith('1Z')) return 'UPS';
    if (/^(?:9[2-5]\d{18}(?:\d{2})?|[A-Z]{2}\d{9}US)$/.test(number)) return 'USPS';
    return '';
  }

  function carrierHost(href) {
    try { return new URL(href).hostname; } catch { return ''; }
  }

  function updateTracking(section) {
    // Ecwid renders the number in the first row and the optional link in a separate button.
    const number = (section.querySelector(':scope > div:first-child > span')?.textContent || '')
      .toUpperCase().replace(/[\s-]/g, '');
    const carrier = carrierFor(number);
    const upsUrl = carrier === 'UPS' ? 'https://www.ups.com/track?tracknum=' + encodeURIComponent(number) : '';
    const native = section.querySelector('a:not(.sm-account-track)');
    let added = section.querySelector('.sm-account-track');
    if (added && (native || !carrier)) { added.remove(); added = null; }
    if (native) {
      let state = nativeLinks.get(native);
      const href = native.getAttribute('href');
      if (!state || href !== state.applied) {
        state = {original: href, applied: href, label: state?.label};
        nativeLinks.set(native, state);
      }
      // Preserve working postal links (including postal formats shared with other carriers).
      // Use the original Ecwid link for unrecognized or ambiguous numbers.
      let destination = state.original;
      if (carrier) {
        const originalHost = carrierHost(state.original);
        const postalLink = /(^|\.)usps\.com$/i.test(originalHost);
        const upsLink = /(^|\.)ups\.com$/i.test(originalHost);
        if (upsUrl) destination = upsUrl;
        else if (postalLink || upsLink || !state.original) destination = 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' + number;
      }
      state.applied = destination;
      if (destination !== href) {
        if (destination === null) native.removeAttribute('href');
        else native.setAttribute('href', destination);
      }
      const host = carrierHost(destination);
      const displayCarrier = carrier === 'UPS' ? 'UPS' : /(^|\.)usps\.com$/i.test(host) ? 'USPS' : '';
      const label = native.querySelector('.form-control__button-text') || native;
      if (!label.childElementCount && /^track (?:package|your package|with UPS|with USPS)$/i.test(label.textContent.trim())) {
        if (!state.label) state.label = label.textContent;
        const nextLabel = displayCarrier ? 'Track with ' + displayCarrier : state.label;
        if (label.textContent !== nextLabel) label.textContent = nextLabel;
      }
    } else if (carrier) {
      if (!added) {
        added = document.createElement('a');
        added.className = 'sm-account-track';
        added.target = '_blank';
        added.rel = 'noopener noreferrer';
        section.append(added);
      }
      const href = upsUrl || 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' + number;
      if (added.href !== href) added.href = href;
      if (added.textContent !== 'Track with ' + carrier) added.textContent = 'Track with ' + carrier;
    }
  }

  const milestones = [
    ['Received', '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8 7h8M8 11h6"/>'],
    ['Processing', '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="m6.5 9 3 3-3 3M13 15h4"/>'],
    ['Packing', '<path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M8 5l9 4"/>'],
    ['Shipped', '<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>'],
    ['Delivered', '<path d="m3 11 9-8 9 8M5 10v10h14V10m-10 4 2 2 4-4"/>']
  ];
  // Only recognized fulfillment labels advance the timeline. Payment is independent.
  const stages = new Map([
    ['awaiting processing', {step:0, title:'Order received', message:'We’ve received your order and will update its status as we prepare it.'}],
    ['processing', {step:1, title:'Processing your order', message:'We’re preparing your order for shipment. This usually takes <strong>about 5 business days</strong>, unless your product page lists a different processing time.'}],
    ['preparing programming', {step:1, title:'In the programming queue', message:'Your hardware is set aside for your vehicle.', timing:'Usually <strong>about 5 business days</strong>, unless your product page lists a different processing time.'}],
    ['preparing for shipment', {step:2, title:'Getting ready to ship', message:'We’re finishing your order. Watch for a separate email with tracking details.'}],
    ['shipped', {step:3, title:'Your order has shipped', message:'Watch for your shipping email with tracking details.', timing:'Allow up to <strong>24 hours</strong> for tracking to update.'}],
    ['delivered', {step:4, title:'Delivered', message:'Your package is marked as delivered.'}],
    ['on hold - pending instructions', {step:0, held:true, title:'Waiting for your reply', message:'We need a little more information. Please check your inbox and spam folder and reply to our email.'}],
    ['on hold - awaiting inventory', {step:0, held:true, title:'Waiting for inventory', message:'Once stock arrives, we’ll set aside your hardware and move your order into processing.'}]
  ]);

  function updateOrderProgress(order) {
    const existing = order.querySelector('.sm-order-progress');
    let state, row, key;
    for (const label of order.querySelectorAll('.ec-confirmation__status:not([class*="--custom-payment-status-"])')) {
      key = label.textContent.trim().toLowerCase().replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').replace(/^processing - /, '');
      state = stages.get(key);
      if (state) {
        row = label.closest('.ec-confirmation__section');
        break;
      }
    }
    if (!row) { existing?.remove(); return; }
    const hasTracking = state.step === 3 && !!order.querySelector(trackSection + ' a[href]');
    const version = key + (hasTracking ? '/tracking' : '');
    if (existing?.dataset.stage === version && row.nextElementSibling === existing) return;
    const panel = existing || document.createElement('section');
    panel.className = 'sm-order-progress';
    panel.dataset.stage = version;
    panel.classList.toggle('sm-order-progress--held', !!state.held);
    panel.setAttribute('aria-label', 'Order progress');
    const steps = milestones.map(([name, icon], index) => {
      const current = index === state.step;
      const marker = current && state.held ? '<path d="M8 5v14m8-14v14" stroke-width="3"/>' : icon;
      const status = current ? ' aria-current="step"' : index < state.step ? ' class="sm-step-done"' : '';
      return '<li' + status + '><span class="sm-step-icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + marker +
        '</svg></span><span class="sm-step-label">' + name + '</span></li>';
    }).join('');
    const message = hasTracking ? 'Use the carrier link in your shipping details to track your package.' : state.message;
    // The markup contains only our fixed milestone names, icons and copy.
    panel.innerHTML = '<ol role="list" aria-label="Fulfillment milestones">' + steps + '</ol><h3>' + state.title +
      '</h3><p>' + message + '</p>' + (state.timing ? '<p>' + state.timing + '</p>' : '');
    if (row.nextElementSibling !== panel) row.after(panel);
  }

  // Disable when shipping times are back to normal.
  const showBlackFridayShippingUpdate = false;
  function updateShippingNotice(root) {
    const column = root.querySelector('.ec-cart:not(.ec-cart--anonymous) .ec-cart__body-inner');
    let notice = root.querySelector('.sm-account-shipping-notice');
    if (!showBlackFridayShippingUpdate || !column || root.querySelector('.ec-signin-form')) {
      notice?.remove();
      return;
    }
    if (!notice) {
      notice = document.createElement('aside');
      notice.className = 'sm-account-shipping-notice';
      notice.setAttribute('aria-labelledby', 'sm-account-shipping-heading');
      notice.innerHTML = '<span class="sm-account-shipping-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M8 5l9 4"/></svg></span>' +
        '<div><strong id="sm-account-shipping-heading">Black Friday shipping update</strong>' +
        '<p>We’re working through a higher volume of orders from our Black Friday sale, so some orders may take a little longer than usual to ship. We’ll email you tracking details when your order ships. Thanks for your patience!</p></div>';
    }
    if (column.firstElementChild !== notice) column.prepend(notice);
  }

  function enhanceAccount() {
    const menuLink = document.querySelector('.ins-header__sidebar-menu-link-title[href="/products/account"]');
    const menuText = menuLink?.querySelector('.ins-header__sidebar-menu-link-text');
    if (menuText?.textContent.trim() === 'My account') menuText.textContent = 'My Account';
    if (menuLink?.title === 'My account') menuLink.title = 'My Account';
    const root = document.querySelector('.ec-store__account-page');
    if (accountRoot !== root) {
      trackingChanges.disconnect();
      accountRoot = root;
      if (root) trackingChanges.observe(root, {subtree:true, attributes:true, attributeFilter:['href'], characterData:true});
    }
    if (!root) return;
    updateShippingNotice(root);
    root.querySelectorAll(trackSection).forEach(updateTracking);
    root.querySelectorAll('.ec-cart__order').forEach(updateOrderProgress);
    const form = root.querySelector('.ec-cart--anonymous .ec-signin-form');
    if (form && !form.querySelector('.sm-account-intro')) {
      const intro = document.createElement('div');
      intro.className = 'sm-account-intro';
      intro.innerHTML = '<h2>Check your order</h2><p>Find your order details, shipping updates, and tracking in one place.</p>';
      form.append(intro);
    }
    const signIn = form?.querySelector('.ec-signin-form__content');
    if (signIn?.querySelector('input[type="email"]')) {
      const heading = signIn.querySelector('h2');
      const description = signIn.querySelector('.ec-signin-form__description');
      const label = signIn.querySelector('button .form-control__button-text');
      if (heading?.textContent.trim() === 'Join us or sign in') heading.textContent = 'Sign in by email';
      if (description?.textContent.trim().startsWith('For a sign-in,')) {
        description.textContent = 'Enter the email address you used at checkout. We’ll send you a one-time sign-in code. An account will be created if you don’t have one yet.';
      }
      if (label?.textContent.trim() === 'Continue') label.textContent = 'Send sign-in code';
    }
    const cart = root.querySelector('.ec-cart');
    if (!cart) return;
    let help = root.querySelector('.sm-account-help');
    if (!help) {
      help = document.createElement('aside');
      help.className = 'sm-account-help';
      help.innerHTML = '<strong>Need help with your order?</strong><a href="/contact-us">Contact Simply Michigan</a>';
    }
    if (cart.nextElementSibling !== help) cart.after(help);

    const promo = root.querySelector('.sm-account-ambassadors');
    if (cart.classList.contains('ec-cart--anonymous') || cart.querySelector('.ec-signin-form')) {
      promo?.remove();
    } else if (!promo) {
      const banner = document.createElement('a');
      banner.className = 'sm-account-ambassadors';
      banner.href = 'https://ambassadors.simplymichigan.co/';
      banner.innerHTML = '<strong>Show us<br>your upgrade<span class="sm-ambassador-dot">.</span></strong>' +
        '<span class="sm-ambassador-action">Become an Ambassador <span aria-hidden="true">→</span></span>';
      help.after(banner);
    }
  }
  SMI_DOM_RUNNER.add(enhanceAccount);
})();

/* Charcoal cart and checkout. Leave all Ecwid form controls and payment actions in place. */
(function () {
  const selector = '#ecwid-products :is(.ec-store__cart-page, .ec-store__checkout-page) .ec-cart:not(.ec-cart--empty)';
  const stages = ['email', 'address', 'delivery', 'payment', 'order-confirmation'];
  const labels = ['Email', 'Shipping', 'Payment', 'Done'];

  function progress(body) {
    const current = body.querySelector('.ec-cart-step--current');
    const step = stages.findIndex(name => current?.classList.contains('ec-cart-step--' + name));
    const index = [0, 1, 1, 2, 2][step];
    const old = body.querySelector(':scope > .sm-progress');
    if (index === undefined) {
      old?.remove();
      return;
    }
    if (old?.dataset.step === String(index)) return;
    const nav = document.createElement('div');
    nav.setAttribute('role', 'group');
    nav.setAttribute('aria-label', 'Checkout progress');
    nav.className = 'sm-progress';
    nav.hidden = true;
    nav.dataset.step = index;
    labels.forEach((label, i) => {
      if (i) nav.append(document.createElement('b'));
      const item = document.createElement('span');
      const badge = document.createElement('i');
      if (i < index) item.className = 'sm-done';
      if (i === index) item.setAttribute('aria-current', 'step');
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = i < index ? '✓' : String(i + 1);
      item.append(badge, label);
      nav.append(item);
    });
    // Append after native children so Ecwid can still update them by index.
    if (old) old.replaceWith(nav);
    else body.append(nav);
  }

  let watched = null;
  const priceObserver = new MutationObserver(refreshPrice);
  function refreshPrice() {
    const side = watched?.closest('.ec-cart__sidebar');
    if (!side) return;
    // Some themes repeat the same formatted amount in parentheses.
    const total = watched.textContent.trim().replace(/^(.+?)\s*\(\1\)$/, '$1');
    let toggle = side.querySelector(':scope > .sm-cart-toggle');
    let heading = side.querySelector(':scope > .sm-cart-heading');
    if (!total || !side.querySelector(':scope > .ec-cart__sidebar-inner')) {
      toggle?.remove();
      heading?.remove();
      return;
    }
    // Desktop has a static heading. Only the mobile button can collapse the summary.
    if (!heading) {
      heading = document.createElement('h2');
      heading.className = 'sm-cart-heading';
      heading.hidden = true;
      heading.append('Order summary', document.createElement('b'));
      side.append(heading);
    }
    if (heading.lastChild.textContent !== total) heading.lastChild.textContent = total;
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'sm-cart-toggle';
      toggle.hidden = true; // Only the matching mobile stylesheet reveals this button.
      toggle.setAttribute('aria-expanded', 'false');
      toggle.append('Order summary', document.createElement('b'));
      toggle.addEventListener('click', () => {
        toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
      });
      side.append(toggle);
    }
    if (toggle.lastChild.textContent !== total) toggle.lastChild.textContent = total;
    if (side.querySelector('[aria-invalid=true], .form-control--error')) toggle.setAttribute('aria-expanded', 'true');
  }

  SMI_DOM_RUNNER.add(function updateCheckout() {
    const cart = document.querySelector(selector);
    const side = cart?.querySelector('.ec-cart__sidebar');
    const price = side?.querySelector('.ec-cart-summary__row--total .ec-cart-summary__price') || null;
    if (watched !== price) {
      priceObserver.disconnect();
      watched = price;
      if (price) priceObserver.observe(price, {characterData: true, subtree: true});
    }
    if (!cart) return;
    if (price) refreshPrice();
    else {
      side?.querySelector(':scope > .sm-cart-toggle')?.remove();
      side?.querySelector(':scope > .sm-cart-heading')?.remove();
    }
    const body = cart.querySelector('.ec-cart__body-inner');
    if (body) progress(body);
  });
})();

/* Ecwid's return route can render an empty store shell without a page-loaded event.
   Leave delayed receipts, payment errors and review prompts entirely to Ecwid. */
(function () {
  const onResult = () => /^\/(?:en\/)?products\/checkoutResult\/?$/.test(location.pathname) &&
    !/^#(?:!|\/)/.test(location.hash);
  if (!onResult()) return;
  let timer, observer, card;

  function stop() {
    clearTimeout(timer);
    timer = null;
    observer?.disconnect();
    observer = null;
    card?.remove();
  }

  function check() {
    if (!onResult()) return stop();
    const host = document.getElementById('ecwid-products');
    const wrap = document.querySelector('#tile-product-details .ins-tile__wrap');
    if (!wrap) {
      card?.remove();
      return;
    }
    // No status can be inferred from this route. Never read order parameters,
    // refresh the handoff, move the storefront, or manufacture an order result.
    if (host?.innerText.trim() || Array.from(host?.querySelectorAll('iframe, img, input, button, video') || [])
      .some(el => el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility !== 'hidden')) {
      card?.remove();
      return;
    }
    if (card?.parentElement === wrap) return;
    if (!card) {
      card = document.createElement('section');
      card.id = 'sm-receipt-help';
      card.setAttribute('aria-labelledby', 'sm-receipt-title');
      card.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>' +
        '<div role="status"><h1 id="sm-receipt-title">Looking for your receipt?</h1>' +
        '<p>We couldn’t display your order details here. Check your email for a confirmation.</p></div>' +
        '<p>If you’re unsure whether your order went through, <a href="/contact-us" referrerpolicy="no-referrer">contact us</a> before paying again.</p>' +
        '<a href="/products" referrerpolicy="no-referrer">Return to store</a>';
    }
    wrap.append(card);
  }

  function start() {
    if (!onResult() || timer || observer) return;
    timer = setTimeout(function () {
      timer = null;
      if (!onResult()) return;
      observer = new MutationObserver(check);
      observer.observe(document.body, {childList:true, subtree:true, characterData:true,
        attributes:true, attributeFilter:['hidden', 'class', 'style']});
      check();
    }, 4000);
  }
  function resume() {
    if (!onResult()) stop();
    else if (observer) check();
    else start();
  }
  addEventListener('pagehide', stop);
  addEventListener('pageshow', resume);
  addEventListener('popstate', resume);
  addEventListener('hashchange', resume);
  start();
})();

/* Reserve inline space for the support and rating widgets on secondary finder pages. */
(function mountFinderTools(){
 const root=document.documentElement,media=matchMedia('(max-width:1199px)');
 let slot,ro,raf=0,watched=[],anchor;
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(layout)};
 const set=(key,n)=>{const v=Math.round(n)+'px';if(root.style.getPropertyValue('--'+key)!==v)root.style.setProperty('--'+key,v)};
 function layout(){
  raf=0;
  const finder=document.querySelector('#sm-fit-checker.sm-fit--card');
  const end=finder?.parentElement.querySelector('.sku-help')||finder;
  if(!media.matches||!end){
   root.classList.remove('sm-tools-ready');slot?.remove();slot=null;
   ro?.disconnect();watched=[];anchor=null;return;
  }
  if(!slot?.isConnected||anchor!==end){
   slot?.remove();slot=document.createElement('div');slot.className='sm-finder-tools';
   slot.setAttribute('aria-hidden','true');end.after(slot);anchor=end;
  }
  const google=document.getElementById('google-merchantwidget-iframe-wrapper');
  const contact=document.getElementById('tile-contacts-widget');
  const ai=document.querySelector('.smi-ai-launcher');
  const nodes=[document.body,document.getElementById('ec-instantsite'),end.parentElement,finder,end,google,contact,ai].filter(Boolean);
  if(!ro)ro=new ResizeObserver(schedule);
  if(nodes.length!==watched.length||nodes.some((n,i)=>n!==watched[i])){
   ro.disconnect();nodes.forEach(n=>ro.observe(n));watched=nodes;
  }
  const bounds=slot.getBoundingClientRect(),mid=bounds.left+scrollX+bounds.width/2;
  const w=Math.min(175,Math.floor((bounds.width-10)/2));
  const top=bounds.top+scrollY+16;
  set('tools-top',top);set('tools-left',mid-w-5);set('tools-width',w);
  set('tools-contact',mid+5);
  const height=Math.max(48,ai?.offsetHeight||0,contact?.querySelector('.ins-contacts-widget__button')?.offsetHeight||0);
  set('tools-rating',top+height+8);
  set('tools-height',16+height+8+84+4);
  const closed=google&&google.offsetHeight<=90;
  google?.classList.toggle('sm-rating-at-rest',!!closed);
  if(closed){
   // The native widget has an expanded label and a compact star-only width.
   const left=parseFloat(google.style.left)||0;
   const compact=parseFloat(google.style.width)<180;
   const center=compact ? (parseFloat(google.style.width)/2+5) : google.offsetHeight<=68 ? 139 : 162;
   const start=Math.max(0,Math.round(mid-center));
   set('rating-start',start);set('rating-inset',start-left);
  }
  root.classList.add('sm-tools-ready');
 }
 media.addEventListener('change',schedule);
 window.addEventListener('resize',schedule,{passive:true});
 document.fonts?.ready.then(schedule);
 SMI_DOM_RUNNER.add(layout);
})();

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
