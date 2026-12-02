import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLEAN_MODES,
  ROBOT_STATES,
  ledCommand,
  parseShadow,
  pickupCommand,
  startCommand,
  stopCommand,
} from '../src/robot.js';
import { cleaningShadow, idleShadow } from './helpers.js';

const NOW = Date.UTC(2026, 5, 1, 12, 0, 0);

test('a robot scanning with the power on is cleaning, with the minutes left', () => {
  const status = parseShadow(cleaningShadow(NOW), NOW);
  assert.equal(status.state, ROBOT_STATES.CLEANING);
  assert.equal(status.cleaning, true);
  assert.equal(status.cleanMode, 'regular');
  assert.equal(status.minutesLeft, 110);
  assert.equal(status.wifiRssi, -55);
});

test('an idle robot is off with nothing left to do', () => {
  const status = parseShadow(idleShadow(), NOW);
  assert.equal(status.state, ROBOT_STATES.OFF);
  assert.equal(status.cleaning, false);
  assert.equal(status.minutesLeft, 0);
  assert.equal(status.errorCode, 0);
});

test('the delayed and weekly holds, programming and init are told apart', () => {
  const state = (systemState) => parseShadow({ systemState }, NOW).state;
  assert.equal(state({ pwsState: 'holdDelay' }), ROBOT_STATES.HOLD_DELAY);
  assert.equal(state({ pwsState: 'holdWeekly' }), ROBOT_STATES.HOLD_WEEKLY);
  assert.equal(state({ pwsState: 'programming' }), ROBOT_STATES.PROGRAMMING);
  assert.equal(state({ pwsState: 'on', robotState: 'init' }), ROBOT_STATES.INIT);
});

test('an error code, or a fault state, is an error; 0 and 255 are not', () => {
  const withCode = parseShadow(cleaningShadow(NOW, { robotError: { errorCode: 12 } }), NOW);
  assert.equal(withCode.state, ROBOT_STATES.ERROR);
  assert.equal(withCode.errorCode, 12);
  assert.equal(
    parseShadow({ systemState: { robotState: 'fault' } }, NOW).state,
    ROBOT_STATES.ERROR,
  );
  assert.equal(parseShadow({ robotError: { errorCode: 255 } }, NOW).state, ROBOT_STATES.OFF);
});

test('an empty shadow does not throw', () => {
  assert.equal(parseShadow().state, ROBOT_STATES.OFF);
});

test('the orders are the shadow documents the robot expects', () => {
  assert.deepEqual(startCommand('fast'), {
    cleaningMode: { mode: 'short' },
    cycleInfo: { cycleTime: CLEAN_MODES.fast.cycleMinutes },
  });
  assert.deepEqual(stopCommand(), { systemState: { pwsState: 'off' } });
  assert.deepEqual(pickupCommand(), { cleaningMode: { mode: 'pickup' } });
  assert.throws(() => startCommand('turbo'), /Unknown cleaning mode/);
});

test('an LED order keeps the other LED settings', () => {
  const current = { ledOn: false, ledIntensity: 40 };
  assert.deepEqual(ledCommand(current, { ledEnable: true }).led, {
    ledEnable: true,
    ledIntensity: 40,
    ledMode: '1',
  });
});
