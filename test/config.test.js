import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces form strings', () => {
  const config = normalizeConfig({ margin: '0.02', vat_percent: 6, poll_frequency: '600' });
  assert.equal(config.margin, 0.02);
  assert.equal(config.vat_percent, 6);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for garbage', () => {
  assert.equal(normalizeConfig({ margin: 'abc' }).margin, DEFAULT_CONFIG.margin);
});
