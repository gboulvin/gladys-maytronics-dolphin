// -----------------------------------------------------------------------------
// MyDolphin Plus cloud client (Maytronics).
//
// Two services are involved, both reached over HTTPS with the built-in fetch:
//   1. the MyDolphin REST API (mbapp18.maytronics.com): login with the app
//      account, robot serial numbers, and a short-lived AWS credential set;
//   2. AWS IoT: the robot is a "thing" whose device shadow holds its state
//      (`reported`) and the orders sent to it (`desired`). The shadow is read
//      and written with the AWS IoT Data HTTPS API, signed with Signature V4.
//
// The protocol is not public: it follows the one reverse-engineered by the
// open-source Home Assistant integration "mydolphin_plus" (sh00t2kill/
// dolphin-robot). Accounts that only log in with a one-time password cannot
// be used (see docs): the app account needs a password.
//
// `fetch` is injected so the tests never touch the network.
// -----------------------------------------------------------------------------

import { createCipheriv, createHash, createHmac, randomBytes } from 'node:crypto';

export const API_BASE = 'https://mbapp18.maytronics.com/api';
export const AWS_REGION = 'eu-west-1';
export const AWS_IOT_HOST = `a12rqfdx55bdbv-ats.iot.${AWS_REGION}.amazonaws.com`;

// Public client key of the MyDolphin mobile API: not a secret of the user.
const APP_KEY = '346BDE92-53D1-4829-8A2E-B496014B586C';
const REQUEST_TIMEOUT_MS = 10_000;
const AES_BLOCK = 16;

export class CloudError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CloudError';
    // 'invalid_credentials' | 'request_failed' | 'bad_response'
    this.code = code;
  }
}

/**
 * Build the encrypted serial the token endpoint expects: AES-128-CBC of the
 * motor unit serial, PKCS#7 padded, key = md5(first two letters of the email
 * + "ha"), base64 of IV + ciphertext.
 */
export function encryptSerial(motorUnitSerial, email, iv = randomBytes(AES_BLOCK)) {
  const key = createHash('md5')
    .update(`${email.slice(0, 2)}ha`.toLowerCase())
    .digest();
  const cipher = createCipheriv('aes-128-cbc', key, iv);
  const encrypted = Buffer.concat([cipher.update(motorUnitSerial, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, encrypted]).toString('base64');
}

const sha256Hex = (data) => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();

/**
 * AWS Signature V4 headers for a request to the AWS IoT Data API.
 * @param {{ method: string, path: string, body?: string, credentials: object, now?: Date }} req
 */
export function signAwsRequest({ method, path, body = '', credentials, now = new Date() }) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = amzDate.slice(0, 8);
  const service = 'iotdata';
  const headers = {
    host: AWS_IOT_HOST,
    'x-amz-date': amzDate,
    'x-amz-security-token': credentials.sessionToken,
  };
  const names = Object.keys(headers).sort();
  const canonicalHeaders = names.map((name) => `${name}:${headers[name]}\n`).join('');
  const signedHeaders = names.join(';');
  const canonicalRequest = [
    method,
    path,
    '',
    canonicalHeaders,
    signedHeaders,
    sha256Hex(body),
  ].join('\n');
  const scope = `${date}/${AWS_REGION}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const signingKey = [date, AWS_REGION, service, 'aws4_request'].reduce(
    (key, part) => hmac(key, part),
    `AWS4${credentials.secretAccessKey}`,
  );
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  return {
    'x-amz-date': amzDate,
    'x-amz-security-token': credentials.sessionToken,
    authorization: `AWS4-HMAC-SHA256 Credential=${credentials.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

/**
 * Create a cloud client for ONE account.
 * @param {{ email: string, password: string, fetch?: typeof fetch, now?: () => Date }} options
 */
export function createCloudClient({
  email,
  password,
  fetch: fetchImpl = fetch,
  now = () => new Date(),
}) {
  let apiToken = null;
  let userSerial = null;
  let motorUnitSerial = null;
  let credentials = null;

  async function request(url, init) {
    let response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      throw new CloudError('request_failed', `Request failed: ${err.message}`);
    }
    if (response.status === 401 || response.status === 403) {
      throw new CloudError('invalid_credentials', `Refused by the service (${response.status})`);
    }
    if (!response.ok) {
      throw new CloudError('request_failed', `Service answered ${response.status}`);
    }
    const text = await response.text();
    if (text === '') {
      return {};
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new CloudError('bad_response', 'The service answered something that is not JSON');
    }
  }

  const form = (fields) => new URLSearchParams(fields).toString();

  const apiHeaders = () => ({
    appkey: APP_KEY,
    'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8',
    ...(apiToken ? { token: apiToken } : {}),
  });

  const postApi = (path, fields) =>
    request(`${API_BASE}/${path}/`, { method: 'POST', headers: apiHeaders(), body: form(fields) });

  // The API answers { Status: "1", Data: ... }; a failed login carries a
  // string (or nothing) in Data instead of an object.
  const dataOf = (payload) => {
    if (payload?.Data && typeof payload.Data === 'object') {
      return payload.Data;
    }
    throw new CloudError('bad_response', 'The service answered without data');
  };

  return {
    /** Log in, then resolve the motor unit serial of the account's robot. */
    async login() {
      apiToken = null;
      const payload = await postApi('users/Login', { Email: email, Password: password });
      if (!payload?.Data || typeof payload.Data !== 'object') {
        throw new CloudError('invalid_credentials', 'Login refused: check the email and password');
      }
      apiToken = payload.Data.token;
      userSerial = payload.Data.Sernum;
      if (!apiToken || !userSerial) {
        throw new CloudError('bad_response', 'The login answer has no token or serial');
      }
      const details = dataOf(
        await postApi('serialnumbers/getrobotdetailsbyrobotsn', { Sernum: userSerial }),
      );
      motorUnitSerial = details.eSERNUM;
      if (!motorUnitSerial) {
        throw new CloudError('bad_response', 'No robot is registered on this account');
      }
      return { motorUnitSerial };
    },

    /** Name and model of the robot, from the registration. */
    async getRobotDetails() {
      const data = dataOf(
        await postApi('serialnumbers/getrobotdetailsbymusn', { Sernum: motorUnitSerial }),
      );
      return {
        name: data.MyRobotName || data.PARTNAME || 'Dolphin',
        model: data.PARTNAME ?? null,
        family: data.RobotFamily ?? null,
      };
    },

    /** Fetch the temporary AWS credentials allowed to read the robot shadow. */
    async refreshCredentials() {
      const payload = await postApi('IOT/getToken_DecryptSN', {
        Sernum: encryptSerial(motorUnitSerial, email),
      });
      if (payload?.Status !== '1') {
        throw new CloudError('bad_response', 'The service refused to issue AWS credentials');
      }
      const data = dataOf(payload);
      credentials = {
        sessionToken: data.Token,
        accessKeyId: data.AccessKeyId,
        secretAccessKey: data.SecretAccessKey,
      };
      if (!credentials.sessionToken || !credentials.accessKeyId || !credentials.secretAccessKey) {
        credentials = null;
        throw new CloudError('bad_response', 'Incomplete AWS credentials');
      }
    },

    /** Read the robot shadow: the `state.reported` document. */
    async getShadow() {
      if (!credentials) {
        await this.refreshCredentials();
      }
      const path = `/things/${motorUnitSerial}/shadow`;
      try {
        const payload = await request(`https://${AWS_IOT_HOST}${path}`, {
          method: 'GET',
          headers: signAwsRequest({ method: 'GET', path, credentials, now: now() }),
        });
        return payload?.state?.reported ?? {};
      } catch (err) {
        // The credentials are short-lived: ask for new ones at the next call.
        credentials = null;
        throw err;
      }
    },

    /** Send an order: merged into the shadow `desired` section. */
    async sendDesired(desired) {
      if (!credentials) {
        await this.refreshCredentials();
      }
      const path = `/things/${motorUnitSerial}/shadow`;
      const body = JSON.stringify({ state: { desired } });
      try {
        await request(`https://${AWS_IOT_HOST}${path}`, {
          method: 'POST',
          headers: {
            ...signAwsRequest({ method: 'POST', path, body, credentials, now: now() }),
            'Content-Type': 'application/json',
          },
          body,
        });
      } catch (err) {
        credentials = null;
        throw err;
      }
    },

    get motorUnitSerial() {
      return motorUnitSerial;
    },
  };
}
