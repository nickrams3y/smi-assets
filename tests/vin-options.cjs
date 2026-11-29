// Real product forms in an isolated guest session; stop at the saved cart.
// By default only this browser loads the local site.js. LIVE=1 checks the published asset.
const assert = require('node:assert/strict');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium, webkit, errors } = require('playwright');

const store = 'https://simplymichigan.co/products/';
const valid = '1FTEX1CBXKKE00014'; // Synthetic example with an X check digit.
const editVin = '1FTEX1CB1KKE00001'; // Synthetic VIN ending in 1, which has the same numeric value as A in the checksum.
let browser;
before(async () => {
  browser = process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
});
after(async () => { await browser?.close(); });

async function visit(page, url) {
  const options = { waitUntil: 'commit' };
  try {
    await page.goto(url, options);
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    await page.goto(url, options);
  }
}

async function openProduct(t, slug, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  t.after(() => page.context().close());
  if (process.env.LIVE !== '1') {
    await page.route('https://nickrams3y.github.io/smi-assets/site.js*', route => route.fulfill({
      path: path.join(__dirname, '../site.js'), contentType: 'application/javascript',
      headers: { 'access-control-allow-origin': '*' },
    }));
  }
  await visit(page, store + slug);
  return page;
}

for (const kit of ['with', 'without']) {
  test(kit + ' navigation: invalid VIN blocks purchase; corrected VIN persists in the cart', async t => {
    const page = await openProduct(t, 'ford-lincoln-sync-3-apim-and-screen-complete-upgrade-kit-' + kit + '-navigation', kit === 'with' ? 390 : 1360);
    const box = page.locator('.details-product-options:visible').first();
    await box.locator('.sm-connectivity-summary').waitFor({ state: 'attached' });
    const vin = box.getByRole('textbox', { name: 'VIN', exact: true });
    const notice = box.locator('.sm-vin-notice:visible');
    const add = page.getByRole('button', { name: 'Add to Bag', exact: true });
    await box.getByRole('combobox', { name: 'Vehicle Model', exact: true }).selectOption(kit === 'with' ? 'Ford F-150 (2015-2020) Standard Display' : 'Ford F-150 (2015+) Standard Display');
    await box.getByRole('combobox', { name: 'Model Year', exact: true }).selectOption('2019');
    for (const [value, warning] of [
      ['', /enter your 17/i], ['1FT', /17 characters/], [valid + '0', /17 characters/],
      ...['I', 'O', 'Q', '-'].map(ch => [ch + valid.slice(1), /letters and numbers/]),
      ['1FTEX1CB0KKE00014', /check digit/],
    ]) {
      await vin.fill(value);
      await add.click();
      assert.match(await notice.innerText(), warning);
      assert.ok(await vin.evaluate(el => el === document.activeElement));
      assert.equal(await vin.getAttribute('aria-invalid'), 'true');
      const count = await page.evaluate(() => new Promise(resolve => Ecwid.Cart.get(cart => resolve(cart.productsQuantity))));
      assert.equal(count, 0);
    }
    await vin.press('Enter');
    assert.match(await notice.innerText(), /check digit/);
    await vin.fill('  ' + valid.toLowerCase() + '  ');
    assert.equal(await vin.inputValue(), valid);
    assert.equal(await notice.count(), 0);

    await vin.fill('');
    await vin.pressSequentially(editVin);
    await vin.press('Tab');
    await vin.focus();
    async function replaceLast(key) {
      await vin.evaluate(el => el.setSelectionRange(16, 17));
      await vin.press(key);
      assert.equal(await vin.inputValue(), editVin.slice(0, -1) + key);
    }
    for (const [key, reason] of [['5', /check digit/], ['A', /last four.*numbers/i]]) {
      await replaceLast(key);
      assert.match(await notice.innerText(), reason);
      await add.click();
      assert.equal(await page.evaluate(() => new Promise(resolve => Ecwid.Cart.get(c => resolve(c.productsQuantity)))), 0);
      await replaceLast('1');
      assert.equal(await notice.count(), 0, 'Correcting one character must clear the warning immediately');
      assert.equal(await vin.getAttribute('aria-invalid'), null);
    }
    // A browser can commit a composed edit without a further non-composing input.
    await replaceLast('5');
    await vin.evaluate((el, value) => {
      el.value = value;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
      el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    }, editVin);
    assert.equal(await notice.count(), 0);
    // Ecwid can restore a field's value as part of a redraw without an input event.
    await replaceLast('5');
    await vin.evaluate((el, value) => {
      el.value = value;
      el.after(document.createTextNode(''));
    }, editVin);
    await notice.waitFor({ state: 'hidden' });
    assert.equal(await vin.getAttribute('aria-invalid'), null);
    // Finish via a real keyboard edit so the cart observes the corrected value.
    await replaceLast('5');
    await replaceLast('1');
    await add.click();
    await page.getByRole('button', { name: 'Add More', exact: true }).waitFor();
    await visit(page, store + 'cart');
    const item = page.locator('.ec-cart-item:not(.ec-cart-item--summary)');
    await item.first().waitFor();
    assert.equal(await item.count(), 1);
    assert.ok((await item.locator('.ec-cart-item__option').filter({ hasText: /^VIN\s*:/i }).innerText()).includes(editVin));
  });
}

for (const [slug, label] of [
  ['sync-3-programming-returning-customers-only', 'New VIN'],
  ['warranty-service-form', 'VIN:'],
]) {
  test(label + ' field shows the notice on blur and clears after a valid numeric check digit', async t => {
    const page = await openProduct(t, slug);
    const field = page.getByRole('textbox', { name: label, exact: true });
    await field.fill('123');
    await field.press('Tab');
    const note = page.locator('.sm-vin-notice:visible');
    assert.match(await note.innerText(), /17 characters/);
    await field.fill('1FTEX1CB0KKE00006'); // Valid zero check digit.
    assert.equal(await note.count(), 0);
  });
}
