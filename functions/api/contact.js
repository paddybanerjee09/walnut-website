const maxBytes = 32 * 1024;

function validEmail(email) {
  if (typeof email !== 'string' || email.length > 254) return false;
  const [local, domain, extra] = email.split('@');
  if (!domain?.includes('.') || local.length > 64 || extra !== undefined) return false;
  return local.split('.').every(part => /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/i.test(part)) &&
    domain.split('.').every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part));
}

function result(status) {
  const headers = { 'Cache-Control': 'no-store' };
  if (status === 405) headers.Allow = 'POST';
  return Response.json({ ok: status === 200 }, { status, headers });
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return result(405);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return result(403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return result(415);
  }

  let fields;
  try {
    // Bound the request even when a client omits Content-Length.
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let json = '';
    for await (const chunk of request.body) {
      size += chunk.byteLength;
      if (size > maxBytes) return result(413);
      json += decoder.decode(chunk, { stream: true });
    }
    fields = JSON.parse(json + decoder.decode());
  } catch {
    return result(400);
  }

  const { email, subject, body, website = '' } = fields ?? {};
  if (website !== '' || !validEmail(email) ||
      typeof subject !== 'string' || !subject.trim() || subject.length > 150 ||
      /[\p{Cc}\u2028\u2029]/u.test(subject) ||
      typeof body !== 'string' || !body.trim() || body.length > 5000) {
    return result(400);
  }

  if (!env.RESEND_API_KEY) return result(503);
  try {
    // Only the reply address is user-supplied. Never relay to an arbitrary recipient.
    const delivery = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Walnut Website <website@playwalnut.com>',
        to: ['team@playwalnut.com'],
        reply_to: email,
        subject: '[Walnut] ' + subject.trim(),
        text: `From ${email}\n\n${body.trim()}`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (delivery.status === 429) return result(429);
    if (!delivery.ok || !(await delivery.json()).id) return result(502);
    return result(200);
  } catch {
    return result(502);
  }
}
