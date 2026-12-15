const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { loadApi, mockRes, mockFetch, jsonResponse } = require('./helpers');

const SITE = 'https://site.test';
const SCRIPT = 'https://script.test/exec';
const CLIENT_IP = '203.0.113.10';
const VALID = {
  name: 'Test User',
  email: 'tester@example.com',
  subject: 'Hello',
  message: 'First line\nSecond line'
};

function post(body, headers = {}) {
  return {
    method: 'POST',
    headers: { origin: SITE, host: 'site.test', 'x-forwarded-for': CLIENT_IP, ...headers },
    body
  };
}

describe('api/contact.js', () => {
  let originalFetch;
  let originalScript;
  let originalSecret;
  let handler;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    originalScript = process.env.CONTACT_SCRIPT_URL;
    originalSecret = process.env.CONTACT_SHARED_SECRET;
    process.env.CONTACT_SCRIPT_URL = SCRIPT;
    delete process.env.CONTACT_SHARED_SECRET;
    handler = loadApi('contact.js');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalScript === undefined) delete process.env.CONTACT_SCRIPT_URL;
    else process.env.CONTACT_SCRIPT_URL = originalScript;
    if (originalSecret === undefined) delete process.env.CONTACT_SHARED_SECRET;
    else process.env.CONTACT_SHARED_SECRET = originalSecret;
  });

  it('rejects non-POST requests with 405 and an Allow header', async () => {
    const res = mockRes();
    await handler({ method: 'GET', headers: { origin: SITE, host: 'site.test' }, body: {} }, res);
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'POST');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.deepEqual(res.body, { ok: false, error: 'method_not_allowed' });
  });

  it('rejects cross-origin POST requests with 403', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(post(VALID, { origin: 'https://evil.test' }), res);
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { ok: false, error: 'forbidden' });
    assert.equal(fetchMock.calls.length, 0);
  });

  it('rejects POST requests without an Origin header with 403', async () => {
    const res = mockRes();
    await handler(post(VALID, { origin: undefined }), res);
    assert.equal(res.statusCode, 403);
  });

  it('returns 503 without contacting upstream when CONTACT_SCRIPT_URL is missing', async () => {
    delete process.env.CONTACT_SCRIPT_URL;
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(post(VALID), res);
    assert.equal(res.statusCode, 503);
    assert.deepEqual(res.body, { ok: false, error: 'unavailable' });
    assert.equal(fetchMock.calls.length, 0);
  });

  for (const key of ['name', 'email', 'subject', 'message']) {
    it(`returns 400 missing_fields when ${key} is absent`, async () => {
      const body = { ...VALID };
      delete body[key];
      globalThis.fetch = mockFetch(() => jsonResponse({ ok: true }));
      const res = mockRes();
      await handler(post(body), res);
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, { ok: false, error: 'missing_fields' });
    });
  }

  it('returns 400 missing_fields when a field is not a string', async () => {
    const res = mockRes();
    await handler(post({ ...VALID, message: 42 }), res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { ok: false, error: 'missing_fields' });
  });

  it('returns 400 missing_fields when a field is blank after trimming', async () => {
    const res = mockRes();
    await handler(post({ ...VALID, name: '  \t  ' }), res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { ok: false, error: 'missing_fields' });
  });

  it('returns 400 field_too_long when a single-line field exceeds its limit', async () => {
    const res = mockRes();
    await handler(post({ ...VALID, name: 'a'.repeat(101) }), res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { ok: false, error: 'field_too_long' });
  });

  it('returns 400 field_too_long when the message exceeds 5000 characters', async () => {
    const res = mockRes();
    await handler(post({ ...VALID, message: 'a'.repeat(5001) }), res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { ok: false, error: 'field_too_long' });
  });

  for (const email of ['not-an-email', 'a@b', 'a b@example.com', 'user@example.c']) {
    it(`returns 400 bad_email for ${JSON.stringify(email)}`, async () => {
      const res = mockRes();
      await handler(post({ ...VALID, email }), res);
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, { ok: false, error: 'bad_email' });
    });
  }

  it('accepts a filled honeypot silently without forwarding', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(post({ ...VALID, _gotcha: 'bot' }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true });
    assert.equal(fetchMock.calls.length, 0);
  });

  it('forwards normalized single-line and multi-line fields to the script', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(post({ ...VALID, name: '  Test\nUser  ', message: 'Line one\r\nLine two' }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true, error: undefined, duplicate: false });
    assert.equal(fetchMock.calls.length, 1);
    const call = fetchMock.calls[0];
    assert.equal(call.url, SCRIPT);
    assert.equal(call.init.method, 'POST');
    assert.equal(call.init.body.get('name'), 'Test User');
    assert.equal(call.init.body.get('email'), VALID.email);
    assert.equal(call.init.body.get('message'), 'Line one\nLine two');
    assert.equal(call.init.body.has('token'), false);
  });

  it('adds the shared secret as token when one is configured', async () => {
    process.env.CONTACT_SHARED_SECRET = 'shared-value';
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    globalThis.fetch = fetchMock;
    await handler(post(VALID), mockRes());
    assert.equal(fetchMock.calls[0].init.body.get('token'), 'shared-value');
  });

  it('reports duplicate submissions from upstream', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({ ok: true, duplicate: true }));
    const res = mockRes();
    await handler(post(VALID), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.duplicate, true);
  });

  for (const error of ['slow_down', 'daily_limit']) {
    it(`maps upstream ${error} to 429`, async () => {
      globalThis.fetch = mockFetch(() => jsonResponse({ ok: false, error }));
      const res = mockRes();
      await handler(post(VALID), res);
      assert.equal(res.statusCode, 429);
      assert.deepEqual(res.body, { ok: false, error, duplicate: false });
    });
  }

  it('maps other upstream failures to 502 and keeps the upstream error', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({ ok: false, error: 'boom' }));
    const res = mockRes();
    await handler(post(VALID), res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { ok: false, error: 'boom', duplicate: false });
  });

  it('maps a network failure to 502 unavailable', async () => {
    globalThis.fetch = mockFetch(() => {
      throw new Error('socket closed');
    });
    const res = mockRes();
    await handler(post(VALID), res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { ok: false, error: 'unavailable' });
  });

  it('allows five submissions per client per hour and rejects the sixth with 429', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({ ok: true }));
    for (let i = 0; i < 5; i += 1) {
      const res = mockRes();
      await handler(post(VALID), res);
      assert.equal(res.statusCode, 200);
    }
    const limited = mockRes();
    await handler(post(VALID), limited);
    assert.equal(limited.statusCode, 429);
    assert.deepEqual(limited.body, { ok: false, error: 'too_many' });
  });

  it('keeps the rate limit separate for each client address', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({ ok: true }));
    for (let i = 0; i < 5; i += 1) await handler(post(VALID), mockRes());
    const other = mockRes();
    await handler(post(VALID, { 'x-forwarded-for': '203.0.113.99, 10.0.0.1' }), other);
    assert.equal(other.statusCode, 200);
  });
});
