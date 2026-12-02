import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CloudError } from '../src/cloud.js';
import { TRIGGERS, createRobotService } from '../src/devices/index.js';
import { FEATURE, DEVICE_TYPE } from '../src/devices/robot.js';
import { cleaningShadow, createFakeClient, idleShadow, SERIAL } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const CREDENTIALS = { email: 'me@example.com', password: 'pw' };

async function setup(clientOptions, serviceOptions = {}) {
  const gladys = createFakeGladys();
  const client = createFakeClient(clientOptions);
  const service = createRobotService(gladys, { createClient: () => client, ...serviceOptions });
  const result = await service.configure(CREDENTIALS);
  return { gladys, client, service, result };
}

test('without credentials the service is not connected and publishes no device', async () => {
  const gladys = createFakeGladys();
  const service = createRobotService(gladys, { createClient: () => assert.fail('no login') });
  const { connected, message } = await service.configure({});
  assert.equal(connected, false);
  assert.ok(message.en && message.fr && message.de && message.es);
  assert.deepEqual(service.discoveredDevices(), []);
});

test('refused credentials and an unreachable cloud give distinct messages', async () => {
  const gladys = createFakeGladys();
  const refuse = createFakeClient({ loginError: new CloudError('invalid_credentials', 'refused') });
  const refused = await createRobotService(gladys, { createClient: () => refuse }).configure(
    CREDENTIALS,
  );
  const down = createFakeClient({ loginError: new CloudError('request_failed', 'offline') });
  const unreachable = await createRobotService(gladys, { createClient: () => down }).configure(
    CREDENTIALS,
  );
  assert.equal(refused.connected, false);
  assert.equal(unreachable.connected, false);
  assert.notEqual(refused.message.en, unreachable.message.en);
});

test('Gladys accepts the discovery payload of the robot', async () => {
  const { gladys, service } = await setup();
  await gladys.publishDiscoveredDevices(service.discoveredDevices());
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(
    gladys.fake.discoveredDevices[0].external_id,
    gladys.externalIds(DEVICE_TYPE, SERIAL).device,
  );
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { service } = await setup();
  for (const feature of service.discoveredDevices()[0].features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
    }
    assert.ok(feature.min <= feature.max, `${feature.external_id}: min <= max`);
  }
});

test('refresh publishes the states of the robot', async () => {
  const { gladys, client, service } = await setup();
  client.shadow = cleaningShadow(Date.now());
  await service.refresh();
  const ids = gladys.externalIds(DEVICE_TYPE, SERIAL);
  const published = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s.state]),
  );
  assert.equal(published[ids.feature(FEATURE.CLEANING)], 1);
  assert.equal(published[ids.feature(FEATURE.TIME_LEFT)], 110);
  assert.equal(published[ids.feature(FEATURE.ERROR_CODE)], 0);
  assert.equal(published[ids.feature(FEATURE.WIFI)], -55);
});

test('the first read fires no trigger; a state change fires robot_state_changed', async () => {
  const { gladys, client, service } = await setup();
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0);
  client.shadow = cleaningShadow(Date.now());
  await service.refresh();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.STATE_CHANGED],
  );
  const { data } = gladys.fake.sceneEvents[0];
  assert.equal(data.state, 'cleaning');
  assert.equal(data.previous_state, 'off');
  assert.equal(data.device, gladys.externalIds(DEVICE_TYPE, SERIAL).device);
});

test('the end of a cycle fires cleaning_finished, once', async () => {
  const { gladys, client, service } = await setup({ shadow: cleaningShadow(Date.now()) });
  await service.refresh();
  client.shadow = idleShadow();
  await service.refresh();
  await service.refresh();
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys, [TRIGGERS.STATE_CHANGED, TRIGGERS.CLEANING_FINISHED]);
});

test('a new error code fires robot_error with the code', async () => {
  const { gladys, client, service } = await setup({ shadow: cleaningShadow(Date.now()) });
  await service.refresh();
  client.shadow = cleaningShadow(Date.now(), { robotError: { errorCode: 12 } });
  await service.refresh();
  const error = gladys.fake.sceneEvents.find((e) => e.key === TRIGGERS.ROBOT_ERROR);
  assert.equal(error.data.error_code, 12);
  assert.ok(!gladys.fake.sceneEvents.some((e) => e.key === TRIGGERS.CLEANING_FINISHED));
});

test('the scene event data only carries keys the triggers declare', async () => {
  const { gladys, client, service } = await setup({ shadow: cleaningShadow(Date.now()) });
  await service.refresh();
  client.shadow = cleaningShadow(Date.now(), { robotError: { errorCode: 3 } });
  await service.refresh();
  client.shadow = idleShadow();
  await service.refresh();
  assert.ok(gladys.fake.sceneEvents.length >= 3);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    // The core drops any key the trigger does not declare, silently.
    for (const [name, value] of Object.entries(data)) {
      if (!declared.includes(name)) {
        assert.ok(['device', 'state', 'previous_state', 'clean_mode', 'error_code'].includes(name));
        assert.fail(`${key}: data.${name} is not declared, the core would drop it`);
      }
      assert.ok(value === null || typeof value !== 'object');
    }
  }
});

test('the poll honours the refresh interval of the configuration', async () => {
  let clock = 1_000_000;
  const { service } = await setup({}, { now: () => clock });
  assert.equal(await service.poll(), true, 'first poll reads');
  clock += 60_000;
  assert.equal(await service.poll(), false, 'too early for a 120 s interval');
  clock += 60_000;
  assert.equal(await service.poll(), true, 'due');
});

test('switching the cleaning feature on starts the configured mode, off stops', async () => {
  const { gladys, client, service } = await setup();
  const feature = {
    external_id: gladys.externalIds(DEVICE_TYPE, SERIAL).feature(FEATURE.CLEANING),
  };
  await service.setValue(feature, 1);
  await service.setValue(feature, 0);
  assert.deepEqual(client.orders[0].cleaningMode, { mode: 'all' });
  assert.deepEqual(client.orders[1], { systemState: { pwsState: 'off' } });
  assert.equal(gladys.fake.states.at(-1).state, 0, 'the confirmed state is published');
});

test('the LED feature sends an LED order, a read-only feature is refused', async () => {
  const { gladys, client, service } = await setup();
  const ids = gladys.externalIds(DEVICE_TYPE, SERIAL);
  await service.setValue({ external_id: ids.feature(FEATURE.LED) }, 1);
  assert.equal(client.orders[0].led.ledEnable, true);
  await assert.rejects(
    service.setValue({ external_id: ids.feature(FEATURE.TIME_LEFT) }, 1),
    /cannot be controlled/,
  );
});

test('an expired API token triggers one new login, then the call goes through', async () => {
  const { client, service } = await setup();
  let attempts = 0;
  client.getShadow = async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new CloudError('invalid_credentials', 'expired');
    }
    return idleShadow();
  };
  await service.refresh();
  assert.equal(client.logins, 2);
});

test('a device of another integration is not owned', async () => {
  const { service } = await setup();
  assert.equal(service.owns({ external_id: 'ext:other:robot:X' }), false);
});
