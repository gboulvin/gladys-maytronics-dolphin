import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults and empty credentials with no argument', () => {
  assert.deepEqual(normalizeConfig(), { email: '', password: '', ...DEFAULT_CONFIG });
});

test('normalizeConfig keeps the user values and trims the email', () => {
  const config = normalizeConfig({ email: ' me@example.com ', password: 'pw', clean_mode: 'fast' });
  assert.equal(config.email, 'me@example.com');
  assert.equal(config.password, 'pw');
  assert.equal(config.clean_mode, 'fast');
});

test('normalizeConfig coerces numeric strings and falls back on garbage', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(
    normalizeConfig({ poll_frequency: 'abc' }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});

test('an unknown cleaning mode falls back to the default one', () => {
  assert.equal(normalizeConfig({ clean_mode: 'turbo' }).clean_mode, DEFAULT_CONFIG.clean_mode);
});
