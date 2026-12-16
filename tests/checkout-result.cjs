// Synthetic storefront only. No order, payment or analytics requests.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '..');
const result = '/products/checkoutResult';
const shell = '<!doctype html><body id="ecwid_body"><header>Sample shop</header>' +
  '<main id="tile-product-details"><div class="ins-tile__wrap"><div id="ecwid-products">' +
  '<div class="ecwid-pb-placeholder"></div><div class="ec-store"></div></div></div></main><footer>Help</footer></body>';

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' shows neutral help only on an empty return page', async t => {
    const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {});
    t.after(() => browser.close());
    const page = await browser.newPage({viewport:{width:390,height:820}, serviceWorkers:'block'});
    page.setDefaultTimeout(4500);
    await page.clock.install();
    const requests = [], errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const r = route.request();
      if (r.isNavigationRequest() && r.frame() === page.mainFrame() && new URL(r.url()).origin === 'https://store.test')
        return route.fulfill({contentType:'text/html',body:shell});
      // Existing support launcher loads on all routes. Stub only that script.
      const url = new URL(r.url());
      if (r.method() === 'GET' && r.resourceType() === 'script' &&
          url.origin === 'https://nickrams3y.github.io' && url.pathname === '/smi-assets/support/chat-widget.js')
        return route.fulfill({contentType:'application/javascript',body:''});
      if (url.pathname !== '/favicon.ico') requests.push([r.method(), r.resourceType(), r.url()]);
      return route.abort();
    });
    const help = page.locator('#sm-receipt-help');
    const start = async (pathName, native = '') => {
      await page.goto('https://store.test' + pathName);
      await page.locator('.ec-store').evaluate((el, html) => el.innerHTML = html, native);
      await page.addStyleTag({path:path.join(root, 'site.css')});
      await page.addScriptTag({path:path.join(root, 'site.js')});
    };
    await start(result + '?id=fictional&tc=secret-example');
    await page.clock.fastForward(2000);
    assert.equal(await help.count(), 0);
    await page.clock.fastForward(2500);
    assert.equal(await help.count(), 1);
    assert.equal(await help.getByRole('status').count(), 1);
    assert.doesNotMatch(await help.innerHTML(), /fictional|secret-example|Payment confirmed|<form|paid successfully/i);
    assert.deepEqual(await help.locator('a').evaluateAll(nodes => nodes.map(a => [a.getAttribute('href'), a.referrerPolicy])),
      [['/contact-us','no-referrer'],['/products','no-referrer']]);
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width, height:840});
      const card = await help.boundingBox();
      assert.ok(card && card.x >= 0 && card.x + card.width <= width && card.width <= 491);
      assert.ok((await help.locator('a[href="/products"]').boundingBox()).height >= 44);
    }
    // A late native confirmation, including the original review prompt, wins.
    await page.evaluate(() => {
      const el = document.querySelector('.ec-store');
      el.innerHTML = '<h1>Your receipt</h1><button>Review invitation</button>';
      window.original = el.firstElementChild;
    });
    assert.equal(await help.count(), 0);
    assert.equal(await page.evaluate(() => window.original === document.querySelector('.ec-store h1')), true);
    assert.equal(await page.getByRole('button', {name:'Review invitation'}).count(), 1);
    await page.locator('.ec-store').evaluate(el => el.innerHTML = '<p>Payment declined</p>');
    await page.clock.fastForward(5000);
    assert.equal(await help.count(), 0);
    await page.locator('.ec-store').evaluate(el => el.innerHTML = '<div hidden>Hidden text</div>');
    assert.equal(await help.count(), 1);
    await page.locator('.ec-store div').evaluate(el => el.hidden = false);
    assert.equal(await help.count(), 0);
    await page.locator('.ec-store').evaluate(el => el.replaceChildren());
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    assert.equal(await help.count(), 0);
    await page.evaluate(() => dispatchEvent(new Event('pageshow')));
    await page.clock.fastForward(5000);
    assert.equal(await help.count(), 1);
    await page.evaluate(() => {history.pushState(null,'','/products');document.body.append('catalog')});
    assert.equal(await help.count(), 0);
    await start(result + '/', '<strong>Native confirmation</strong>');
    await page.clock.fastForward(12000);
    assert.equal(await help.count(), 0);
    for (const route of ['/products', '/products/cart','/products/checkout/payment', result+'Extra',result+'#!/cart']) {
      await start(route);
      await page.clock.fastForward(7000);
      assert.equal(await help.count(), 0, route);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
  });
}
