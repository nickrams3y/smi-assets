// Run with node --test tests/price-promo-lifecycle.cjs (Playwright + Chrome/WebKit).
const { before, after, beforeEach, afterEach, describe, test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const root = path.join(__dirname, '..');
const mitten = 'Save 10% on most items with code MITTEN10.';
const gray = 'Use code SPRING for 12% off.';
const ticket = '.sm-price-promo';
const sku = '[itemprop=sku]';
const banner = '.ins-tile__text';
const box = '.product-details-module__content';
const discount = '.product-details__product-price-discount';
const paypal = '.ec-paypal-pay-later-message';
const pricing = `<div class="product-details-module__content">
  <div class="product-details__product-price" itemprop="price">$849.00</div>
  <div class="product-details__product-on-sale">
    <div class="product-details__label-container">On sale</div>
    <div class="details-product-price-compare__container">was <s>$1,099.00</s>
      <span class="product-details__product-price-discount">
        <span class="details-product-price-discount__text">Save</span>
        <span class="details-product-price-discount__value">23%</span>
      </span>
    </div>
  </div>
  <div class="ec-paypal-pay-later-message">Pay Later</div>
</div>`;
const markup = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>body{font:16px Arial;margin:20px}.product-details__product-price-row{max-width:358px}
  [itemprop=price]{font-size:24px;font-weight:bold}.product-details__label-container{background:#f90;color:white}</style>
  <div class="ins-tile__text"></div><main class="product-details"><div class="product-details__product-sku">
  <span itemprop="sku">K12</span></div><div class="product-details__product-price-row">${pricing}</div></main>`;

// Trigger the same Ecwid events the runner subscribes to, then wait for its scan.
async function navigate(page, edit, arg) {
  await page.evaluate(() => window.beginPage({ type: 'PRODUCT' }));
  if (edit) await page.evaluate(edit, arg);
  const count = await page.evaluate(() => { window.endPage(); return window.scans; });
  await page.waitForFunction(n => window.scans > n, count);
}
const announce = (p, message) => navigate(p, text => { document.querySelector('.ins-tile__text').textContent = text; }, message);
const selectSku = (p, value) => navigate(p, value => { document.querySelector('[itemprop=sku]').textContent = value; }, value);
const code = p => p.locator(ticket).getAttribute('data-code');
const css = (p, selector, prop) => p.locator(selector).evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), prop);

for (const engine of ['chromium', 'webkit']) {
  describe(engine, () => {
    let browser;
    before(async () => { browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' }); });
    after(async () => { await browser?.close(); });
    for (const width of [1440, 390, 320]) {
      describe(width + 'px', () => {
        let page;
        beforeEach(async () => {
          page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: width < 600 });
          page.setDefaultTimeout(4000);
          await page.route('**/*', route => route.fulfill(route.request().isNavigationRequest()
            ? { contentType: 'text/html', body: markup } : { contentType: 'application/javascript', body: '' }));
          await page.goto('https://store.test/products/fixture');
          await page.evaluate(() => {
            window.Ecwid = {
              OnPageLoad: { add(fn) { window.beginPage = fn; } },
              OnPageLoaded: { add(fn) { window.endPage = fn; fn(); } }
            };
            window.scans = 0;
          });
          await page.addStyleTag({ path: path.join(root, 'site.css') });
          await page.addScriptTag({ path: path.join(root, 'site.js') });
          await page.evaluate(() => SMI_DOM_RUNNER.add(() => window.scans++));
          await page.waitForFunction(() => window.scans > 0);
        });
        afterEach(async () => { await page?.context().close(); });

        test('eligible → unlisted → eligible releases native layout', async () => {
          const original = await css(page, box, 'display');
          await announce(page, mitten);
          await selectSku(page, 'UNLISTED');
          assert.equal(await page.locator(ticket).count(), 0);
          assert.equal(await page.locator(box).getAttribute('data-sm-price-promo-layout'), null);
          assert.equal(await css(page, box, 'display'), original);
          await selectSku(page, 'K3-NAV');
          assert.equal(await code(page), 'MITTEN10');
        });
        test('K12 and allowlisted SKU show the correct accessible offer and pricing', async () => {
          await announce(page, mitten);
          for (const [offer, amount] of [['MITTEN5', '5%'], ['MITTEN10', '10%']]) {
            if (offer === 'MITTEN10') await selectSku(page, 'K3-NON');
            assert.equal(await code(page), offer);
            assert.equal(await page.locator('.sm-price-promo__label').innerText(), amount + ' off at checkout');
            assert.equal(await page.locator('.sm-price-promo__code').innerText(), offer);
            assert.equal(await page.locator('.sm-price-promo__tag[aria-hidden=true]').count(), 1);
            assert.equal(await css(page, ticket, 'background-color'), 'rgb(255, 244, 235)');
            assert.equal(await css(page, ticket + ' button', 'background-color'), 'rgb(168, 53, 11)');
            assert.equal(await page.getByRole('button', { name: 'Copy coupon code ' + offer }).count(), 1);
            assert.equal(await css(page, box, 'display'), 'grid');
            assert.equal(await page.locator('[itemprop=price]').innerText(), '$849.00');
            assert.equal(await page.locator('s').innerText(), '$1,099.00');
            if (process.env.PROMO_SCREENSHOTS) {
              await page.locator('.product-details__product-price-row').screenshot({
                path: path.join(process.env.PROMO_SCREENSHOTS, engine + '-' + width + '-' + offer + '.png')
              });
            }
          }
        });
        test('both 12-inch kits get 5%, exclusions clear it and the module gets 10%', async () => {
          await announce(page, mitten);
          for (const [item, expected] of [['K12E','MITTEN5'], ['GIFT',null], ['AP4-12','MITTEN10'], ['K12','MITTEN5']]) {
            await selectSku(page, item);
            if (!expected) {
              assert.equal(await page.locator(ticket).count(), 0);
              continue;
            }
            assert.equal(await code(page), expected);
            const copy = page.getByRole('button', { name: 'Copy coupon code ' + expected });
            await copy.focus();
            assert.notEqual(await css(page, ticket + ' button', 'outline-style'), 'none');
            assert.equal(await page.locator(ticket).evaluate(el => el.scrollWidth <= el.clientWidth &&
              el.querySelector('button').offsetHeight >= 44 && el.offsetHeight < 90), true);
          }
          await announce(page, 'Save 10% with code HOLIDAY10.');
          assert.equal(await page.locator(ticket).count(), 0);
        });
        test('announcement removal and insertion via DOM observer', async () => {
          await announce(page, mitten);
          await page.locator(banner).evaluate(el => { window.savedBanner = el; el.remove(); });
          await page.locator(ticket).waitFor({ state: 'detached' });
          await page.evaluate(() => document.body.prepend(window.savedBanner));
          assert.equal(await code(page), 'MITTEN5');
        });
        test('gray matches a fresh gray ticket across theme transitions', async () => {
          const appearance = () => page.locator(ticket).evaluate(el =>
            ['display','gridTemplateColumns','overflow','backgroundColor','padding','color'].map(p => getComputedStyle(el)[p]));
          await announce(page, gray);
          const initial = await appearance();
          await announce(page, mitten);
          const brand = await appearance();
          await announce(page, gray);
          assert.deepEqual(await appearance(), initial);
          await announce(page, mitten);
          assert.deepEqual(await appearance(), brand);
        });
        test('discount is visible on an initially ineligible page', async () => {
          await selectSku(page, 'UNLISTED');
          await announce(page, mitten);
          assert.equal(await page.locator(discount).isVisible(), true);
          assert.equal(await page.locator('.details-product-price-discount__value').isVisible(), true);
        });
        test('native discount nodes and listeners survive activation', async () => {
          await page.locator(discount).evaluate(el => {
            window.nativeDiscount = el;
            el.addEventListener('click', () => { window.discountClicked = true; });
          });
          await announce(page, mitten);
          assert.equal(await page.locator(discount).isVisible(), false);
          assert.equal(await page.evaluate(() => window.nativeDiscount.isConnected), true);
          await announce(page, '');
          await page.locator(discount).click();
          assert.equal(await page.evaluate(() => window.discountClicked), true);
        });
        test('native inline declarations including priorities round-trip', async () => {
          await page.locator(box).evaluate(el => { el.style.cssText = 'display:flex;row-gap:19px!important;color:teal'; });
          await page.locator('s').evaluate(el => { el.parentElement.style.cssText = 'margin-left:7px!important;margin-top:2px'; });
          const styles = () => page.locator(box + ', .details-product-price-compare__container').evaluateAll(els => els.map(e => e.style.cssText));
          const initial = await styles();
          await announce(page, mitten);
          await announce(page, '');
          assert.deepEqual(await styles(), initial);
        });
        test('Ecwid style updates survive another scan and cleanup', async () => {
          await announce(page, mitten);
          await page.locator(box).evaluate(el => el.style.setProperty('column-gap','21px','important'));
          await navigate(page);
          await announce(page, '');
          assert.deepEqual(await page.locator(box).evaluate(el => [el.style.columnGap, el.style.getPropertyPriority('column-gap')]), ['21px','important']);
        });
        test('PayPal replacement and later reuse preserves native styling', async () => {
          await announce(page, mitten);
          await page.locator(paypal).evaluate(el => {
            window.oldPayPal = el;
            const other = document.createElement('div');
            other.className = el.className;
            other.style.setProperty('grid-area', 'native', 'important');
            el.replaceWith(other);
          });
          await navigate(page);
          assert.equal(await page.evaluate(() => window.oldPayPal.style.gridArea), '');
          await announce(page, '');
          assert.equal(await css(page, paypal, 'grid-area'), 'native');
          assert.equal(await page.locator(paypal).evaluate(el => el.style.getPropertyPriority('grid-area')), 'important');
          await page.locator(paypal).evaluate(el => el.replaceWith(window.oldPayPal));
          await announce(page, mitten);
          assert.equal(await css(page, paypal, 'grid-row-start'), 'paypal');
        });
        test('detached price container releases its ticket and can be reused', async () => {
          await announce(page, mitten);
          await navigate(page, () => { window.oldBox = document.querySelector('.product-details-module__content'); window.oldBox.remove(); });
          assert.equal(await page.evaluate(() => window.oldBox.querySelector('.sm-price-promo') === null), true);
          await navigate(page, () => document.querySelector('.product-details__product-price-row').append(window.oldBox));
          assert.equal(await code(page), 'MITTEN5');
        });
        test('direct replacement and repeated scans settle without coupon mutations', async () => {
          await announce(page, mitten);
          await navigate(page, html => { document.querySelector('.product-details__product-price-row').innerHTML = html; }, pricing);
          assert.equal(await code(page), 'MITTEN5');
          await page.locator(box).evaluate(el => {
            window.mutations = 0;
            new MutationObserver(records => { window.mutations += records.length; }).observe(el, { subtree:true, childList:true, attributes:true, characterData:true });
          });
          for (let i = 0; i < 3; i++) await navigate(page);
          const scans = await page.evaluate(() => window.scans);
          await page.waitForTimeout(600); // More than three observer debounce intervals.
          assert.equal(await page.evaluate(() => window.scans), scans);
          assert.equal(await page.evaluate(() => window.mutations), 0);
          assert.equal(await page.locator(ticket).count(), 1);
        });
        test('a pending copy from K12 cannot announce the previous offer on the new kit', async () => {
          await announce(page, mitten);
          await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
            value: { writeText() { return new Promise(resolve => { window.finishCopy = resolve; }); } }
          }));
          await page.getByRole('button', { name: 'Copy coupon code MITTEN5' }).click();
          await selectSku(page, 'K3-NAV');
          await page.evaluate(() => window.finishCopy());
          assert.equal(await page.locator(ticket + ' [role=status]').textContent(), '');
          assert.equal(await page.locator(ticket + ' button').innerText(), 'Copy');
        });
        test('Copy uses the current offer and announces success', async () => {
          await announce(page, mitten);
          await selectSku(page, 'ADP-WL');
          // Keep the OS clipboard untouched. Only the clipboard sink is substituted.
          await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: { async writeText(text) { window.copied = text; } } }));
          await page.getByRole('button', { name: 'Copy coupon code MITTEN10' }).click();
          assert.equal(await page.evaluate(() => window.copied), 'MITTEN10');
          assert.equal(await page.locator(ticket + ' [role=status]').textContent(), 'Code copied: MITTEN10');
        });
      });
    }
  });
}
