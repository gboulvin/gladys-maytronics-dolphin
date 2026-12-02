// -----------------------------------------------------------------------------
// The robot service: the one object that owns the cloud session, the last known
// status of the robot, and everything that reacts to a change of it (published
// states, scene triggers). index.js only wires the SDK handlers to it.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { CloudError, createCloudClient } from '../cloud.js';
import { normalizeConfig } from '../config.js';
import { MESSAGES } from '../i18n.js';
import {
  CLEAN_MODES,
  ROBOT_STATES,
  ledCommand,
  parseShadow,
  pickupCommand,
  startCommand,
  stopCommand,
} from '../robot.js';
import { DEVICE_TYPE, FEATURE, buildRobotDevice, publishStatus } from './robot.js';

const logger = createLogger({ name: 'robot' });

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const TRIGGERS = {
  STATE_CHANGED: 'robot_state_changed',
  CLEANING_FINISHED: 'cleaning_finished',
  ROBOT_ERROR: 'robot_error',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 120 s interval does not slip to 180 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ createClient?: typeof createCloudClient, now?: () => number }} [options]
 */
export function createRobotService(
  gladys,
  { createClient = createCloudClient, now = Date.now } = {},
) {
  let config = normalizeConfig();
  let client = null;
  let robot = null; // { serial, name, model }
  let status = null; // last parsed status
  let lastRead = null;
  let onChange = () => {};

  const ids = () => gladys.externalIds(DEVICE_TYPE, robot.serial);

  function requireRobot() {
    if (!client || !robot) {
      throw new Error(MESSAGES.robotNotFound.en);
    }
  }

  // Each trigger gets ONLY the keys it declares in the manifest (`fields` and
  // `variables`): the core silently drops the others.
  async function fireTriggers(previous, current) {
    const device = ids().device;
    if (previous && previous.state !== current.state) {
      await gladys.publishSceneEvent(TRIGGERS.STATE_CHANGED, {
        device,
        state: current.state,
        previous_state: previous.state,
        clean_mode: current.cleanMode,
      });
      // The robot went from cleaning to idle: a cycle ended. An error is
      // reported by its own trigger instead.
      if (
        previous.state === ROBOT_STATES.CLEANING &&
        (current.state === ROBOT_STATES.OFF || current.state === ROBOT_STATES.HOLD_WEEKLY)
      ) {
        await gladys.publishSceneEvent(TRIGGERS.CLEANING_FINISHED, {
          device,
          clean_mode: previous.cleanMode,
        });
      }
    }
    if (current.errorCode !== 0 && current.errorCode !== (previous?.errorCode ?? 0)) {
      await gladys.publishSceneEvent(TRIGGERS.ROBOT_ERROR, {
        device,
        error_code: current.errorCode,
      });
    }
  }

  async function withRelogin(call) {
    try {
      return await call();
    } catch (err) {
      if (!(err instanceof CloudError) || err.code !== 'invalid_credentials') {
        throw err;
      }
      // The API token expired: log in again once.
      await client.login();
      return call();
    }
  }

  const service = {
    /** Called when the widget (or anything else) should re-read the status. */
    setChangeListener(listener) {
      onChange = listener;
    },

    get config() {
      return config;
    },

    get robot() {
      return robot;
    },

    get status() {
      return status;
    },

    /**
     * (Re)connect with a configuration. Resolves `{ connected, message }`;
     * never throws on a cloud problem, the message says why.
     */
    async configure(rawConfig) {
      config = normalizeConfig(rawConfig);
      client = null;
      robot = null;
      status = null;
      lastRead = null;
      if (!config.email || !config.password) {
        return { connected: false, message: MESSAGES.notConfigured };
      }
      try {
        const candidate = createClient({ email: config.email, password: config.password });
        const { motorUnitSerial } = await candidate.login();
        const details = await candidate.getRobotDetails();
        client = candidate;
        robot = { serial: motorUnitSerial, name: details.name, model: details.model };
        return { connected: true, message: MESSAGES.connected };
      } catch (err) {
        // Never log the credentials: the message of a CloudError holds none.
        logger.error(`Connection to the Maytronics cloud failed: ${err.message}`);
        return {
          connected: false,
          message:
            err instanceof CloudError && err.code === 'invalid_credentials'
              ? MESSAGES.invalidCredentials
              : MESSAGES.cloudUnreachable,
        };
      }
    },

    /** Discovery payload: the robot, or nothing while not connected. */
    discoveredDevices() {
      return robot ? [buildRobotDevice(gladys, robot)] : [];
    },

    /** Does this Gladys device belong to the robot? */
    owns(device) {
      return robot !== null && device.external_id === ids().device;
    },

    /** Read the shadow, publish the states, fire the triggers. */
    async refresh() {
      requireRobot();
      const reported = await withRelogin(() => client.getShadow());
      const previous = status;
      status = parseShadow(reported, now());
      lastRead = now();
      await publishStatus(gladys, robot.serial, status);
      await fireTriggers(previous, status);
      if (!previous || previous.state !== status.state) {
        onChange(status);
      }
      return status;
    },

    /** Poll tick from Gladys: read at the user's interval, skip the others. */
    async poll() {
      if (!robot) {
        return false;
      }
      if (
        lastRead !== null &&
        now() - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      await service.refresh();
      return true;
    },

    async send(desired) {
      requireRobot();
      await withRelogin(() => client.sendDesired(desired));
    },

    /** Start a cleaning cycle; `modeKey` defaults to the configured mode. */
    async start(modeKey = config.clean_mode) {
      if (!(modeKey in CLEAN_MODES)) {
        throw new Error(`Unknown cleaning mode: ${modeKey}`);
      }
      await service.send(startCommand(modeKey));
    },

    async stop() {
      await service.send(stopCommand());
    },

    async pickup() {
      await service.send(pickupCommand());
    },

    async setLed(on) {
      requireRobot();
      await service.send(
        ledCommand(status ?? { ledOn: false, ledIntensity: null }, { ledEnable: on }),
      );
    },

    /** Handler of `onSetValue`: a user command on a controllable feature. */
    async setValue(feature, value) {
      requireRobot();
      if (feature.external_id === ids().feature(FEATURE.CLEANING)) {
        await (value === 1 ? service.start() : service.stop());
      } else if (feature.external_id === ids().feature(FEATURE.LED)) {
        await service.setLed(value === 1);
      } else {
        throw new Error(`The feature ${feature.external_id} cannot be controlled`);
      }
      // has_feedback: confirm with the state the robot will take.
      await gladys.publishState(feature.external_id, value);
    },
  };

  return service;
}
