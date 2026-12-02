import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, createHash } from 'node:crypto';
import {
  API_BASE,
  AWS_IOT_HOST,
  CloudError,
  createCloudClient,
  encryptSerial,
  signAwsRequest,
} from '../src/cloud.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

// Scripted fetch: answers by URL suffix, records the calls.
function scriptedFetch(routes) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const key = Object.keys(routes).find((suffix) => url.includes(suffix));
    if (!key) {
      throw new Error(`unexpected request to ${url}`);
    }
    return routes[key](init);
  };
  return { fetchImpl, calls };
}

const LOGIN_OK = () => json({ Status: '1', Data: { token: 'api-token', Sernum: 'USER-SN' } });
const DETAILS_BY_SN = () => json({ Status: '1', Data: { eSERNUM: 'MU123456' } });
const DETAILS = () => json({ Status: '1', Data: { MyRobotName: 'Nemo', PARTNAME: 'M600' } });
const AWS = () =>
  json({
    Status: '1',
    Data: { Token: 'session', AccessKeyId: 'AKID', SecretAccessKey: 'secret' },
  });

test('encryptSerial is AES-128-CBC of the serial, keyed by the email', () => {
  const iv = Buffer.alloc(16, 7);
  const raw = Buffer.from(encryptSerial('MU123456', 'Me@example.com', iv), 'base64');
  assert.deepEqual(raw.subarray(0, 16), iv);
  const key = createHash('md5').update('meha').digest();
  const decipher = createDecipheriv('aes-128-cbc', key, iv);
  const clear = Buffer.concat([decipher.update(raw.subarray(16)), decipher.final()]);
  assert.equal(clear.toString(), 'MU123456');
});

test('signAwsRequest builds a SigV4 authorization for the IoT data API', () => {
  const headers = signAwsRequest({
    method: 'GET',
    path: '/things/MU1/shadow',
    credentials: { accessKeyId: 'AKID', secretAccessKey: 'secret', sessionToken: 'tok' },
    now: new Date('2026-06-01T12:00:00.000Z'),
  });
  assert.equal(headers['x-amz-date'], '20260601T120000Z');
  assert.equal(headers['x-amz-security-token'], 'tok');
  assert.match(
    headers.authorization,
    /^AWS4-HMAC-SHA256 Credential=AKID\/20260601\/eu-west-1\/iotdata\/aws4_request, SignedHeaders=host;x-amz-date;x-amz-security-token, Signature=[0-9a-f]{64}$/,
  );
});

test('login resolves the motor unit serial through the API', async () => {
  const { fetchImpl, calls } = scriptedFetch({
    'users/Login': LOGIN_OK,
    getrobotdetailsbyrobotsn: DETAILS_BY_SN,
  });
  const client = createCloudClient({ email: 'me@example.com', password: 'pw', fetch: fetchImpl });
  assert.deepEqual(await client.login(), { motorUnitSerial: 'MU123456' });
  assert.ok(calls[0].url.startsWith(API_BASE));
  assert.equal(new URLSearchParams(calls[0].init.body).get('Email'), 'me@example.com');
  assert.equal(calls[1].init.headers.token, 'api-token');
});

test('a refused login is reported as invalid credentials', async () => {
  const { fetchImpl } = scriptedFetch({
    'users/Login': () => json({ Status: '0', Data: 'wrong' }),
  });
  const client = createCloudClient({ email: 'me@example.com', password: 'bad', fetch: fetchImpl });
  await assert.rejects(
    client.login(),
    (err) => err instanceof CloudError && err.code === 'invalid_credentials',
  );
});

test('a network failure is a request_failed error without the credentials in it', async () => {
  const client = createCloudClient({
    email: 'me@example.com',
    password: 'secret-pw',
    fetch: async () => {
      throw new Error('offline');
    },
  });
  await assert.rejects(client.login(), (err) => {
    assert.equal(err.code, 'request_failed');
    assert.ok(!err.message.includes('secret-pw'));
    return true;
  });
});

test('the shadow is read with signed AWS credentials, and orders are posted as desired', async () => {
  const { fetchImpl, calls } = scriptedFetch({
    'users/Login': LOGIN_OK,
    getrobotdetailsbyrobotsn: DETAILS_BY_SN,
    getrobotdetailsbymusn: DETAILS,
    'IOT/getToken_DecryptSN': AWS,
    [AWS_IOT_HOST]: (init) =>
      init.method === 'GET'
        ? json({ state: { reported: { led: { ledEnable: true } } } })
        : json({}),
  });
  const client = createCloudClient({ email: 'me@example.com', password: 'pw', fetch: fetchImpl });
  await client.login();
  assert.equal((await client.getRobotDetails()).name, 'Nemo');
  assert.deepEqual(await client.getShadow(), { led: { ledEnable: true } });
  await client.sendDesired({ systemState: { pwsState: 'off' } });
  const post = calls.at(-1);
  assert.equal(post.url, `https://${AWS_IOT_HOST}/things/MU123456/shadow`);
  assert.deepEqual(JSON.parse(post.init.body), {
    state: { desired: { systemState: { pwsState: 'off' } } },
  });
  assert.match(post.init.headers.authorization, /^AWS4-HMAC-SHA256 /);
});
