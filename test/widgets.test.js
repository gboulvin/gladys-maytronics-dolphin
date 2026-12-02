import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createRobotService } from '../src/devices/index.js';
import { ROBOT_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { cleaningShadow, createFakeClient } from './helpers.js';

const widget = WIDGETS[ROBOT_STATUS_WIDGET];

async function setup(shadow) {
  const gladys = createFakeGladys();
  const client = createFakeClient({ shadow });
  const service = createRobotService(gladys, { createClient: () => client });
  await service.configure({ email: 'me@example.com', password: 'pw' });
  return { gladys, client, service };
}

const getContent = ({ gladys, service }) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', service });

test('the robot_status content is rendered exactly as sent', async () => {
  const ctx = await setup(cleaningShadow(Date.now(), { robotError: { errorCode: 7 } }));
  await ctx.service.refresh();
  assert.deepEqual(validateWidgetContent(await getContent(ctx)), []);
});

test('before the first read, and without a robot, the content is still valid', async () => {
  const ctx = await setup();
  assert.deepEqual(validateWidgetContent(await getContent(ctx)), []);
  const empty = { gladys: createFakeGladys(), service: createRobotService(createFakeGladys()) };
  const content = await getContent(empty);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the live tile references a feature the integration publishes', async () => {
  const ctx = await setup();
  const featureIds = new Set(ctx.service.discoveredDevices()[0].features.map((f) => f.external_id));
  const tiles = (await getContent(ctx)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature));
  }
});

test('every button action is handled and answers a short toast', async () => {
  const ctx = await setup();
  const buttons = (await getContent(ctx)).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 3);
  for (const { action } of buttons) {
    const message = await widget.action(ctx.gladys, {
      actionKey: action.key,
      params: {},
      settings: {},
      service: ctx.service,
    });
    assert.ok(message.en && message.fr && message.de && message.es);
    assert.ok(message.en.length <= 200);
  }
  assert.equal(ctx.client.orders.length, 3);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const ctx = await setup();
  await assert.rejects(
    widget.action(ctx.gladys, {
      actionKey: 'unknown',
      params: {},
      settings: {},
      service: ctx.service,
    }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
