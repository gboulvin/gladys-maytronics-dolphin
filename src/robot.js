// -----------------------------------------------------------------------------
// The robot model: turn the raw device shadow into the values Gladys shows, and
// the user orders into shadow `desired` documents. Pure functions, no I/O: the
// cloud client (src/cloud.js) does the talking.
// -----------------------------------------------------------------------------

// Cleaning modes: the `value` is what the robot's shadow expects.
export const CLEAN_MODES = {
  regular: { value: 'all', cycleMinutes: 120 },
  fast: { value: 'short', cycleMinutes: 60 },
  floor: { value: 'floor', cycleMinutes: 120 },
  water: { value: 'water', cycleMinutes: 120 },
  ultra: { value: 'ultra', cycleMinutes: 120 },
};
export const PICKUP_MODE = 'pickup';

// What the robot is doing, reduced to the states a scene cares about.
export const ROBOT_STATES = {
  OFF: 'off',
  INIT: 'init',
  CLEANING: 'cleaning',
  HOLD_DELAY: 'hold_delay',
  HOLD_WEEKLY: 'hold_weekly',
  PROGRAMMING: 'programming',
  ERROR: 'error',
};

export const LED_MODES = { blinking: '1', always_on: '2', disco: '3' };

// The robot reports 0 (and 255 on some models) when there is no error.
const NO_ERROR_CODES = [0, 255];

const isError = (code) => typeof code === 'number' && !NO_ERROR_CODES.includes(code);

/**
 * Reduce a `reported` shadow to the robot status.
 * @param {object} reported shadow `state.reported`
 * @param {number} [nowMs] current time, for the remaining minutes
 */
export function parseShadow(reported = {}, nowMs = Date.now()) {
  const system = reported.systemState ?? {};
  const cycle = reported.cycleInfo ?? {};
  const led = reported.led ?? {};
  const robotError = reported.robotError?.errorCode;
  const pwsError = reported.pwsError?.errorCode;

  const hasError =
    isError(robotError) ||
    isError(pwsError) ||
    system.robotState === 'fault' ||
    system.pwsState === 'error';

  let state = ROBOT_STATES.OFF;
  if (hasError) {
    state = ROBOT_STATES.ERROR;
  } else if (system.pwsState === 'holdDelay') {
    state = ROBOT_STATES.HOLD_DELAY;
  } else if (system.pwsState === 'holdWeekly') {
    state = ROBOT_STATES.HOLD_WEEKLY;
  } else if (system.pwsState === 'programming' || system.robotState === 'programming') {
    state = ROBOT_STATES.PROGRAMMING;
  } else if (system.pwsState === 'on' && system.robotState === 'init') {
    state = ROBOT_STATES.INIT;
  } else if (system.pwsState === 'on' && system.robotState === 'scanning') {
    state = ROBOT_STATES.CLEANING;
  }

  const cycleMinutes = Number.isFinite(cycle.cycleTime) ? cycle.cycleTime : null;
  let minutesLeft = 0;
  if (state === ROBOT_STATES.CLEANING && cycleMinutes !== null && cycle.cycleStartTimeUTC) {
    const endMs = cycle.cycleStartTimeUTC * 1000 + cycleMinutes * 60_000;
    minutesLeft = Math.max(0, Math.ceil((endMs - nowMs) / 60_000));
  }

  const mode = Object.entries(CLEAN_MODES).find(
    ([, { value }]) => value === reported.cleaningMode?.mode,
  );

  return {
    state,
    cleaning: state === ROBOT_STATES.CLEANING || state === ROBOT_STATES.INIT,
    cleanMode: mode ? mode[0] : null,
    cycleMinutes,
    minutesLeft,
    errorCode: isError(robotError) ? robotError : isError(pwsError) ? pwsError : 0,
    ledOn: led.ledEnable === true,
    ledIntensity: Number.isFinite(led.ledIntensity) ? led.ledIntensity : null,
    wifiRssi: Number.isFinite(reported.debug?.WIFI_RSSI) ? reported.debug.WIFI_RSSI : null,
    network: reported.wifi?.netName ?? null,
  };
}

/** Order: start a cleaning cycle in the given mode (key of CLEAN_MODES). */
export function startCommand(modeKey) {
  const mode = CLEAN_MODES[modeKey];
  if (!mode) {
    throw new Error(`Unknown cleaning mode: ${modeKey}`);
  }
  return {
    cleaningMode: { mode: mode.value },
    cycleInfo: { cycleTime: mode.cycleMinutes },
  };
}

/** Order: stop the robot (cut the power supply). */
export function stopCommand() {
  return { systemState: { pwsState: 'off' } };
}

/** Order: bring the robot to the pool edge so it can be lifted out. */
export function pickupCommand() {
  return { cleaningMode: { mode: PICKUP_MODE } };
}

/** Order: change the LED settings, keeping the other ones (a PATCH). */
export function ledCommand(current, changes) {
  return {
    led: {
      ledEnable: current.ledOn,
      ledIntensity: current.ledIntensity ?? 80,
      ledMode: LED_MODES.blinking,
      ...changes,
    },
  };
}
