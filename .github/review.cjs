'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const { execFileSync } = require('node:child_process');
const run = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit' });
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
for (const file of files) {
  if (/\.[cm]?js$/.test(file)) run('--check', '--', file);
  if (file.endsWith('.json')) JSON.parse(read(file));
}

const pending = new Set(['fiesta-transit', 'f150-2013', 'f150-2015', 'f150-2018', 'super-duty', 'mustang']);
const ids = new Set();
const guides = JSON.parse(read('instructions/guides.json'));
assert.ok(guides.length > 0);
for (const guide of guides) {
  assert.ok(guide.id && !ids.has(guide.id), 'Missing or duplicate guide ID');
  ids.add(guide.id);
  assert.ok(Array.isArray(guide.files) && (guide.files.length || pending.has(guide.id)), guide.id);
  for (const file of guide.files) {
    const url = new URL(file.url);
    assert.equal(url.origin, 'https://files.simplymichigan.co');
    assert.match(url.pathname, /^\/[a-z0-9-]+\.pdf$/);
  }
}

for (const test of [
  'tests/continue-cart.cjs', 'tests/cart-options.cjs', 'tests/product-options.cjs', 'tests/finder-mkx.cjs',
  'tests/finder-startup.cjs', 'tests/finder-super-duty.cjs', 'tests/price-promo.cjs', 'support/tests/catalog.cjs',
  'support/tests/search.cjs', 'troubleshoot/tests/routing.cjs',
]) run(test);
