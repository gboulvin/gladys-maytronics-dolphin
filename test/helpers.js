// Shared test doubles: a scripted cloud client, so no test touches the network.

export const SERIAL = 'MU123456';

// A shadow `reported` document of a robot that is cleaning (start 10 minutes
// ago, 120 minutes cycle).
export function cleaningShadow(nowMs, overrides = {}) {
  return {
    systemState: { pwsState: 'on', robotState: 'scanning' },
    cycleInfo: { cycleTime: 120, cycleStartTimeUTC: Math.floor(nowMs / 1000) - 600 },
    cleaningMode: { mode: 'all' },
    led: { ledEnable: false, ledIntensity: 80, ledMode: '1' },
    debug: { WIFI_RSSI: -55 },
    robotError: { errorCode: 0 },
    pwsError: { errorCode: 0 },
    ...overrides,
  };
}

export const idleShadow = () => ({
  systemState: { pwsState: 'off', robotState: 'finished' },
  robotError: { errorCode: 0 },
  pwsError: { errorCode: 0 },
});

/** Scripted client: `shadow` is what getShadow resolves; orders are recorded. */
export function createFakeClient({ shadow = idleShadow(), loginError = null } = {}) {
  const client = {
    shadow,
    orders: [],
    logins: 0,
    async login() {
      client.logins += 1;
      if (loginError) {
        throw loginError;
      }
      return { motorUnitSerial: SERIAL };
    },
    async getRobotDetails() {
      return { name: 'Dolphin Pool', model: 'M600', family: null };
    },
    async getShadow() {
      return client.shadow;
    },
    async sendDesired(desired) {
      client.orders.push(desired);
    },
  };
  return client;
}
