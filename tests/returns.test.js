import test from 'node:test';
import assert from 'node:assert/strict';
import { estimated, comparable } from '../src/lib/compare.js';
test('Mandi estimates compare matching reports only and allow real zero transport cost', () => {
  const a = { price: 2300, crop: 'Wheat', quality: 'FAQ', day: '2026-02-09', market: 'A' };
  const b = { ...a, market: 'B', price: 2340 };
  assert.ok(comparable(a, b));
  for (const key of ['day', 'quality', 'crop']) assert.ok(!comparable(a, { ...b, [key]: 'other' }));
  assert.ok(!comparable(a, a));
  assert.equal(estimated(a, 10, ''), null);
  assert.equal(estimated(a, 10, -1), null);
  assert.equal(estimated(a, '2.5', 0), 575000);
  assert.ok(estimated(a, 10, 100) > estimated(b, 10, 700));
});
import { todaysTarget } from '../src/lib/compare.js';
test('Only matching, current and freshly fetched local quotes trigger the price target', () => {
  const day = '2026-02-12',
    local = [{ crop: 'Wheat', price: 2400, day }],
    feed = { source: 'agmarknet', local };
  assert.equal(todaysTarget(feed, 'Wheat', 2400, day).hit.price, 2400);
  assert.ok(!todaysTarget(feed, 'Wheat', 2401, day).hit);
  assert.ok(!todaysTarget(feed, 'Wheat', 2400, '2026-02-13').hit);
  assert.ok(!todaysTarget(feed, 'Rice', 2200, day).hit);
  assert.ok(!todaysTarget({ ...feed, saved: true }, 'Wheat', 2200, day).hit);
  assert.ok(!todaysTarget({ ...feed, source: 'stale' }, 'Wheat', 2200, day).hit);
});
