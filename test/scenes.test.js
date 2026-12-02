import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createRobotService } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { cleaningShadow, createFakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declaration = (key) => manifest.scene_actions.find((action) => action.key === key);

async function setup() {
  const gladys = createFakeGladys();
  const client = createFakeClient({ shadow: cleaningShadow(Date.now()) });
  const service = createRobotService(gladys, { createClient: () => client });
  await service.configure({ email: 'me@example.com', password: 'pw' });
  return { client, service };
}

function assertDeclaredOutputs(key, outputs) {
  const declared = declaration(key).outputs.map((o) => o.key);
  for (const name of Object.keys(outputs)) {
    assert.ok(declared.includes(name), `output "${name}" of ${key} is not declared`);
  }
}

test('start_cleaning sends the chosen mode, or the configured one', async () => {
  const { client, service } = await setup();
  const outputs = await SCENE_ACTIONS.start_cleaning(service, { fields: { mode: 'ultra' } });
  assert.deepEqual(outputs, { started: true });
  assertDeclaredOutputs('start_cleaning', outputs);
  assert.equal(client.orders[0].cleaningMode.mode, 'ultra');
  await SCENE_ACTIONS.start_cleaning(service, { fields: {} });
  assert.equal(client.orders[1].cleaningMode.mode, 'all');
});

test('start_cleaning fails on an unknown mode', async () => {
  const { service } = await setup();
  await assert.rejects(SCENE_ACTIONS.start_cleaning(service, { fields: { mode: 'x' } }), /Unknown/);
});

test('stop_cleaning and pickup_robot send their orders', async () => {
  const { client, service } = await setup();
  const stopped = await SCENE_ACTIONS.stop_cleaning(service, { fields: {} });
  const picked = await SCENE_ACTIONS.pickup_robot(service, { fields: {} });
  assertDeclaredOutputs('stop_cleaning', stopped);
  assertDeclaredOutputs('pickup_robot', picked);
  assert.deepEqual(client.orders[0], { systemState: { pwsState: 'off' } });
  assert.deepEqual(client.orders[1], { cleaningMode: { mode: 'pickup' } });
});

test('refresh_status returns the declared outputs', async () => {
  const { service } = await setup();
  const outputs = await SCENE_ACTIONS.refresh_status(service, { fields: {} });
  assert.equal(outputs.state, 'cleaning');
  assert.equal(outputs.cleaning, true);
  assertDeclaredOutputs('refresh_status', outputs);
});

test('an action fails while no robot is known', async () => {
  const service = createRobotService(createFakeGladys());
  await assert.rejects(SCENE_ACTIONS.stop_cleaning(service, { fields: {} }), /No robot/);
});
