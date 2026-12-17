import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayStats, findCheapestWindow, priceLevel, tariffPrice } from '../src/pricing.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({
  losses_percent: 10,
  margin: 0.01,
  grid_access: 0.05,
  vat_percent: 23,
});

test('tariffPrice applies losses, margin, grid access and VAT', () => {
  // ((100 / 1000 * 1.10) + 0.01 + 0.05) * 1.23 = 0.20910
  assert.equal(tariffPrice(100, config), 0.2091);
});

test('tariffPrice can go below the fixed terms with a negative spot price', () => {
  assert.ok(tariffPrice(-50, config) < tariffPrice(0, config));
});

test('priceLevel compares to the thresholds', () => {
  const c = normalizeConfig({ cheap_threshold: 0.1, expensive_threshold: 0.2 });
  assert.equal(priceLevel(0.1, c), 'low');
  assert.equal(priceLevel(0.15, c), 'normal');
  assert.equal(priceLevel(0.2, c), 'high');
});

const HOUR = 3_600_000;
const slots = [100, 80, 20, 30, 90, 10].map((spotMWh, i) => ({
  start: i * HOUR,
  end: (i + 1) * HOUR,
  spotMWh,
}));

test('dayStats gives the minimum, maximum and average', () => {
  const stats = dayStats(slots, config);
  assert.equal(stats.min, tariffPrice(10, config));
  assert.equal(stats.max, tariffPrice(100, config));
});

test('findCheapestWindow picks the cheapest consecutive run', () => {
  const window = findCheapestWindow(slots, 0, 2, 24, config);
  assert.equal(window.start, 2 * HOUR);
  assert.equal(window.end, 4 * HOUR);
});

test('findCheapestWindow ignores the past and honours the search horizon', () => {
  assert.equal(findCheapestWindow(slots, 4 * HOUR + 1, 2, 24, config).start, 4 * HOUR);
  // Only slots starting within 1 h of now: the cheap run at 2 h is out of reach.
  assert.equal(findCheapestWindow(slots, 0, 1, 1, config).start, HOUR);
});

test('findCheapestWindow answers null when nothing fits', () => {
  assert.equal(findCheapestWindow(slots, 0, 12, 24, config), null);
  assert.equal(findCheapestWindow(slots, 10 * HOUR, 1, 24, config), null);
});
