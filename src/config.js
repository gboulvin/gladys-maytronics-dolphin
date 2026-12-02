// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user in Gladys from the `config_schema` of the manifest. The
// SDK fetches it (`gladys.getConfig()`) and notifies every change
// (`gladys.onConfigUpdated()`). This module only provides the defaults and
// normalizes the received object, so the rest of the code never has to deal
// with `undefined`.
// -----------------------------------------------------------------------------

import { CLEAN_MODES } from './robot.js';

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest. `email` and `password` have none.
export const DEFAULT_CONFIG = {
  // Cleaning mode used when the robot is switched on from Gladys.
  clean_mode: 'regular',
  // Seconds between two reads of the robot. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller
  // in src/devices/index.js).
  poll_frequency: 120,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    clean_mode: raw.clean_mode in CLEAN_MODES ? raw.clean_mode : DEFAULT_CONFIG.clean_mode,
    poll_frequency: Number.isFinite(poll) ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
