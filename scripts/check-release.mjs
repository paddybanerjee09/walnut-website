// Read-only checks for a Pages preview or the live deployment. Never submit a message.
import assert from 'node:assert/strict';

const origin = new URL(process.argv[2] || 'https://www.playwalnut.com').origin;
const canonical = new URL(process.env.PUBLIC_SITE_URL || 'https://www.playwalnut.com');

async function get(path, status) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, `${path} returned ${response.status}, expected ${status}`);
  console.log(`${status} ${response.url}`);
  return response;
}

for (const path of ['/', '/game/']) {
  const html = await (await get(path, 200)).text();
  assert.ok(html.includes(`rel="canonical" href="${new URL(path, canonical)}"`), 'Check the canonical URL');
  assert.ok(html.includes(`property="og:image" content="${new URL('/brand/share.png', canonical)}"`));
  assert.ok(html.includes(path === '/' ? 'action="/api/contact/"' : 'Walnut Game'));
}
const image = await get('/brand/share.png', 200);
assert.ok(image.headers.get('content-type')?.startsWith('image/png'));
const missing = await get('/missing-walnut-page/', 404);
assert.match(await missing.text(), /Page not found/);
const contact = await get('/api/contact/', 405);
assert.equal(contact.headers.get('allow'), 'POST');
assert.deepEqual(await contact.json(), { ok: false });
console.log('Pages routing looks good. Email delivery was not tested.');
