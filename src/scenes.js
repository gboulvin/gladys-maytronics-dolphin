// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene, declared in the
// manifest `scene_actions` and handled here by the same `key`.
//
// Rules: `fields` arrive resolved; resolve an object of the declared `outputs`;
// throwing fails THIS action only. Never fire a scene event as a consequence of
// an action received (a scene bound to it would loop): the triggers are fired
// by the status changes the poll observes, see src/devices/index.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { CLEAN_MODES } from './robot.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async start_cleaning(service, { fields }) {
    const mode = fields.mode || service.config.clean_mode;
    logger.info(`Scene action start_cleaning <- ${mode}`);
    if (!(mode in CLEAN_MODES)) {
      throw new Error(`Unknown cleaning mode: ${mode}`);
    }
    await service.start(mode);
    return { started: true };
  },

  async stop_cleaning(service) {
    logger.info('Scene action stop_cleaning');
    await service.stop();
    return { stopped: true };
  },

  async pickup_robot(service) {
    logger.info('Scene action pickup_robot');
    await service.pickup();
    return { requested: true };
  },

  async refresh_status(service) {
    logger.info('Scene action refresh_status');
    const status = await service.refresh();
    return { state: status.state, cleaning: status.cleaning, minutes_left: status.minutesLeft };
  },
};
