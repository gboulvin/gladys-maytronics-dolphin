// -----------------------------------------------------------------------------
// Device type: ROBOT. One Dolphin pool robot per MyDolphin Plus account.
//
// The external id is built from the motor unit serial (the unique id the
// Maytronics cloud gives the robot), never from its name: the user can rename
// the robot in the app, the Gladys device must stay the same.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'robot';

export const FEATURE = {
  CLEANING: 'cleaning',
  TIME_LEFT: 'time-left',
  ERROR_CODE: 'error-code',
  LED: 'led',
  WIFI: 'wifi-signal',
};

/** Discovery payload of the robot (see the rules on features in CLAUDE.md). */
export function buildRobotDevice(gladys, { serial, name }) {
  const ids = gladys.externalIds(DEVICE_TYPE, serial);
  return {
    name,
    external_id: ids.device,
    // Gladys polls the device once a minute at most; the user's own refresh
    // interval is applied by the poller (createPoller in ./index.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Cleaning',
        external_id: ids.feature(FEATURE.CLEANING),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        name: 'Time left',
        external_id: ids.feature(FEATURE.TIME_LEFT),
        category: DEVICE_FEATURE_CATEGORIES.DURATION,
        type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
        unit: DEVICE_FEATURE_UNITS.MINUTES,
        min: 0,
        max: 600,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
      {
        name: 'Error code',
        external_id: ids.feature(FEATURE.ERROR_CODE),
        category: DEVICE_FEATURE_CATEGORIES.RISK,
        type: DEVICE_FEATURE_TYPES.RISK.INTEGER,
        min: 0,
        max: 255,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'LED',
        external_id: ids.feature(FEATURE.LED),
        category: DEVICE_FEATURE_CATEGORIES.LIGHT,
        type: DEVICE_FEATURE_TYPES.LIGHT.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
      {
        name: 'Wi-Fi signal',
        external_id: ids.feature(FEATURE.WIFI),
        category: DEVICE_FEATURE_CATEGORIES.SIGNAL,
        type: DEVICE_FEATURE_TYPES.SIGNAL.QUALITY,
        min: -100,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
    ],
  };
}

/** Publish the status of the robot on its features. */
export async function publishStatus(gladys, serial, status) {
  const ids = gladys.externalIds(DEVICE_TYPE, serial);
  const states = [
    { device_feature_external_id: ids.feature(FEATURE.CLEANING), state: status.cleaning ? 1 : 0 },
    { device_feature_external_id: ids.feature(FEATURE.TIME_LEFT), state: status.minutesLeft },
    { device_feature_external_id: ids.feature(FEATURE.ERROR_CODE), state: status.errorCode },
    { device_feature_external_id: ids.feature(FEATURE.LED), state: status.ledOn ? 1 : 0 },
  ];
  if (status.wifiRssi !== null) {
    states.push({ device_feature_external_id: ids.feature(FEATURE.WIFI), state: status.wifiRssi });
  }
  await gladys.publishChangedStates(states);
}
