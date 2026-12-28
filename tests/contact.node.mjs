import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/api/contact.js';

const form = { email: 'family+walnut@example.org', subject: 'A puzzle', body: 'Hello!\nA clue <3' };
const env = { RESEND_API_KEY: 'unit-test-only' };

async function check(status, fields = form, options = {}, bindings = env) {
  const request = new Request('https://playwalnut.com/api/contact/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8', Origin: 'https://playwalnut.com' },
    body: JSON.stringify(fields),
    ...options,
  });
  const response = await onRequest({ request, env: bindings });
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { ok: status === 200 });
}

test('delivers only to Walnut, with the visitor as the reply address', async t => {
  const sent = t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 'message-id' }));
  await check(200, { ...form, website: '', to: 'other@example.org', from: 'spoof@example.org' });
  assert.equal(sent.mock.callCount(), 1);
  const [url, options] = sent.mock.calls[0].arguments;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Authorization, 'Bearer unit-test-only');
  assert.deepEqual(JSON.parse(options.body), {
    from: 'Walnut Website <website@playwalnut.com>',
    to: ['team@playwalnut.com'],
    reply_to: form.email,
    subject: '[Walnut] A puzzle',
    text: 'From family+walnut@example.org\n\nHello!\nA clue <3',
  });
});

test('rejects invalid requests and missing configuration without sending', async t => {
  const sent = t.mock.method(globalThis, 'fetch', async () => Response.error());
  await check(405, form, { method: 'GET', body: undefined });
  await check(403, form, { headers: { Origin: 'https://other.example', 'Content-Type': 'application/json' } });
  await check(415, form, { headers: { 'Content-Type': 'text/plain' } });
  await check(413, form, { body: ' '.repeat(32769) });
  await check(400, form, { body: '{' });
  await check(400, null);
  for (const invalid of [
    { email: 'missing-at.example.org' }, { email: ['foo@example.org'] }, { email: 'a@b.ca,cc@b.ca' },
    { email: 'foo..bar@b.ca' }, { email: 'hello@team.ca@elsewhere.org' },
    { email: 'x'.repeat(250) + '@b.ca' }, { email: 'x@y.ca\r\nBcc: a@b.ca' },
    { subject: ' ' }, { subject: 'x'.repeat(151) }, { subject: 'Hello\nBcc: other@example.org' },
    { body: '' }, { body: ' '.repeat(8) }, { body: 'x'.repeat(5001) }, { website: 'spam' },
  ]) await check(400, { ...form, ...invalid });
  await check(503, form, {}, {});
  assert.equal(sent.mock.callCount(), 0);
});

test('reports upstream errors without exposing provider responses', async t => {
  const sent = t.mock.method(globalThis, 'fetch', async () => new Response('private error', { status: 429 }));
  await check(429);
  sent.mock.mockImplementation(async () => new Response('private error', { status: 401 }));
  await check(502);
  sent.mock.mockImplementation(async () => Response.json({}));
  await check(502);
  sent.mock.mockImplementation(async () => { throw new Error('unreachable'); });
  await check(502);
});
