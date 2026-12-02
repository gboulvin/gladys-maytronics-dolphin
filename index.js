// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration "Maytronics Dolphin".
//
// SDK wiring only: the handlers are registered BEFORE connect(), and delegate
// to the robot service (src/devices/index.js), which owns the cloud session.
//
// Environment variables provided by the Gladys supervisor (read by the SDK):
// GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createRobotService } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createRobotService(gladys);

// A new robot state shows on the dashboard without waiting for the TTL.
service.setChangeListener(() => refreshWidgets(gladys));

// Connect to the cloud with a configuration, publish the robot and report the
// application-level status shown in the Configuration screen.
async function applyConfig(rawConfig) {
  const { connected, message } = await service.configure(rawConfig);
  await gladys.publishDiscoveredDevices(service.discoveredDevices());
  await gladys.setConnectionStatus(connected, connected ? undefined : message);
  if (connected) {
    await service.refresh().catch((err) => logger.error('First read failed', err));
  }
  refreshWidgets(gladys);
  return { connected, message };
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(service.discoveredDevices());
});

// --- Command: the user acts on a controllable feature ------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  if (!service.owns(device)) {
    // Throw: the SDK sends a success:false acknowledgement to Gladys.
    throw new Error(`Unknown device ${device.external_id}`);
  }
  await service.setValue(feature, value);
});

// --- Polling: Gladys asks to refresh a device (once a minute at most) --------
gladys.onPoll(async (device) => {
  if (!service.owns(device) || !(await service.poll())) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// --- Manifest action: button of the Configuration screen ---------------------
gladys.onAction('test_connection', async () => {
  const { message } = await applyConfig(await gladys.getConfig());
  return message;
});

// --- Scene actions (manifest `scene_actions`) --------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(service, { fields }));
}

// --- Dashboard widgets (manifest `widgets`) ----------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, service }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  await applyConfig(newConfig);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    await applyConfig(await gladys.getConfig());
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'Falló la inicialización, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Maytronics Dolphin integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
