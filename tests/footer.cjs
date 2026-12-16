// Offline storefront footer checks. Run with node --test tests/footer.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const root = path.resolve(__dirname, '..');
const markup = `<!doctype html><style>
  body { margin:0 }
  .ins-tile__copyright { white-space:pre-wrap }
  .ins-tile__link::after { content:""; position:absolute; height:1px }
</style>
<main style="height:1500px"></main>
<section class="ins-tile--footer"><footer><div class="section__container"><div class="section__content">
  <div class="ins-tile__copyright"><p>Simply Michigan Infotainment</p></div>
  <div class="ins-tile__links">
    <a class="ins-tile__link" href="/terms" aria-label="Terms &amp; Conditions">Terms &amp; Conditions</a>
    <a class="ins-tile__link" href="/shipping" aria-label="Shipping &amp; Payment Info">Shipping &amp; Payment Info</a>
    <a class="ins-tile__link" href="/returns" aria-label="Return Policy">Return Policy</a>
    <a class="ins-tile__link" href="/report-abuse?lang=en" target="_blank">Report Abuse</a>
  </div>
</div></div></footer></section>`;

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' preserves policy links and restores mobile launchers', async t => {
    const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {});
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => route.fulfill(route.request().isNavigationRequest()
      ? {contentType:'text/html', body:markup} : {body:''}));
    await page.goto('https://store.test/');
    await page.evaluate(() => {
      window.nativeLinks = document.querySelector('.ins-tile__links');
      window.originalFooter = document.querySelector('footer').outerHTML;
    });
    await page.addStyleTag({path:path.join(root, 'site.css')});
    await page.addScriptTag({path:path.join(root, 'site.js')});
    const footer = page.locator('footer');
    const ambassador = footer.getByRole('link', {name:'Ambassador Program'});
    await ambassador.waitFor();
    assert.equal(await ambassador.getAttribute('href'), 'https://ambassadors.simplymichigan.co/');
    for (const width of [1440, 390, 320, 1200]) {
      await page.setViewportSize({width,height:800});
      await footer.scrollIntoViewIfNeeded();
      await page.waitForFunction(mobile =>
        document.documentElement.classList.contains('sm-footer-in-view') === mobile, width < 1200);
      assert.equal(await footer.getByRole('link').count(), 12);
      assert.ok(await footer.evaluate(el => el.scrollWidth === el.clientWidth && el.offsetHeight < 300));
      assert.equal(await footer.locator('.ins-tile__links').evaluate(el => el === window.nativeLinks), true);
      assert.equal(await footer.locator('.ins-tile__links a').last().getAttribute('target'), '_blank');
      await footer.getByRole('link', {name:'Facebook'}).focus();
      // macOS WebKit uses Option-Tab to include links in keyboard traversal.
      await page.keyboard.press(engine === webkit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
      assert.ok(await ambassador.evaluate(a => a === document.activeElement));
    }
    await page.setViewportSize({width:390,height:800});
    await page.evaluate(() => { document.querySelector('footer').outerHTML = window.originalFooter; });
    await ambassador.waitFor();
    await footer.scrollIntoViewIfNeeded();
    await page.waitForSelector('html.sm-footer-in-view');
    await page.evaluate(() => window.scrollTo(0,0));
    await page.waitForSelector('html.sm-footer-in-view', {state:'detached'});
    await page.evaluate(() => {
      document.querySelector('main').append(document.createElement('span'));
      window.changes = 0;
      new MutationObserver(() => window.changes++).observe(document.querySelector('footer'),
        {attributes:true,subtree:true,childList:true});
    });
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => window.changes), 0);
    assert.equal(await footer.locator('.sm-foot-top').count(), 1);
  });
}
