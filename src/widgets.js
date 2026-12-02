// -----------------------------------------------------------------------------
// Dashboard widgets: declarative content (`status`, `value`, `button`...) that
// the core renders with its own theme and translations. Each entry of WIDGETS
// is keyed by the widget `key` of the manifest and exposes `get` (content) and
// `action` (a tapped `button`).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { CLEAN_MODE_LABELS, MESSAGES, stateLabel } from './i18n.js';
import { FEATURE, DEVICE_TYPE } from './devices/robot.js';
import { ROBOT_STATES } from './robot.js';

const logger = createLogger({ name: 'widgets' });

export const ROBOT_STATUS_WIDGET = 'robot_status';
export const ROBOT_ACTIONS = { START: 'start', STOP: 'stop', PICKUP: 'pickup' };

const STATE_COLORS = {
  [ROBOT_STATES.CLEANING]: WIDGET_COLORS.SUCCESS,
  [ROBOT_STATES.INIT]: WIDGET_COLORS.INFO,
  [ROBOT_STATES.ERROR]: WIDGET_COLORS.DANGER,
  [ROBOT_STATES.HOLD_DELAY]: WIDGET_COLORS.WARNING,
  [ROBOT_STATES.HOLD_WEEKLY]: WIDGET_COLORS.WARNING,
  [ROBOT_STATES.PROGRAMMING]: WIDGET_COLORS.INFO,
  [ROBOT_STATES.OFF]: WIDGET_COLORS.NEUTRAL,
};

export const WIDGETS = {
  [ROBOT_STATUS_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${ROBOT_STATUS_WIDGET}`);
      const { robot, status } = service;
      if (!robot) {
        return {
          ttl_seconds: 60,
          components: [{ type: 'text', text: MESSAGES.notConfigured, variant: 'body' }],
        };
      }
      const items = [
        {
          label: { en: 'State', fr: 'État', de: 'Zustand', es: 'Estado' },
          icon: 'activity',
          value: status ? stateLabel(status.state) : stateLabel('unknown'),
          color: status ? STATE_COLORS[status.state] : WIDGET_COLORS.NEUTRAL,
        },
      ];
      if (status?.cleanMode) {
        items.push({
          label: { en: 'Mode', fr: 'Mode', de: 'Modus', es: 'Modo' },
          icon: 'sliders',
          value: CLEAN_MODE_LABELS[status.cleanMode],
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      if (status?.errorCode) {
        items.push({
          label: { en: 'Error code', fr: "Code d'erreur", de: 'Fehlercode', es: 'Código de error' },
          icon: 'alert-triangle',
          value: String(status.errorCode),
          color: WIDGET_COLORS.DANGER,
        });
      }
      const ids = gladys.externalIds(DEVICE_TYPE, robot.serial);
      return {
        // The status only changes when the poll sees it: index.js nudges the
        // widget then, the TTL is a safety net.
        ttl_seconds: 120,
        components: [
          { type: 'text', text: robot.name, variant: 'heading' },
          { type: 'status', items },
          // Live tile: follows the published state, no TTL involved.
          {
            type: 'value',
            label: { en: 'Time left', fr: 'Temps restant', de: 'Restzeit', es: 'Tiempo restante' },
            icon: 'clock',
            device_feature: ids.feature(FEATURE.TIME_LEFT),
          },
          {
            type: 'button',
            label: {
              en: 'Start cleaning',
              fr: 'Lancer le nettoyage',
              de: 'Reinigung starten',
              es: 'Iniciar limpieza',
            },
            icon: 'play',
            style: 'primary',
            action: { key: ROBOT_ACTIONS.START },
          },
          {
            type: 'button',
            label: { en: 'Stop', fr: 'Arrêter', de: 'Stoppen', es: 'Detener' },
            icon: 'square',
            style: 'secondary',
            action: { key: ROBOT_ACTIONS.STOP },
          },
          {
            type: 'button',
            label: { en: 'Pick-up', fr: 'Récupération', de: 'Abholen', es: 'Recogida' },
            icon: 'arrow-up',
            style: 'secondary',
            action: { key: ROBOT_ACTIONS.PICKUP },
          },
        ],
      };
    },

    async action(gladys, { actionKey, service }) {
      logger.info(`onWidgetAction <- ${ROBOT_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ROBOT_ACTIONS.START) {
        await service.start();
      } else if (actionKey === ROBOT_ACTIONS.STOP) {
        await service.stop();
      } else if (actionKey === ROBOT_ACTIONS.PICKUP) {
        await service.pickup();
      } else {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      return MESSAGES.orderSent;
    },
  },
};

/** Nudge the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
