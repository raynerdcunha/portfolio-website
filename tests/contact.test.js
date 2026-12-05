const test = require('node:test');
const assert = require('node:assert');

process.env.CONTACT_SCRIPT_URL = 'http://127.0.0.1:9/unreachable';
const handler = require('../api/contact.js');

let counter = 0;
function post(body) {
  counter += 1;
  return new Promise((resolve) => {
    const res = {
      code: 0,
      setHeader() {},
      status(c) { this.code = c; return this; },
      json(out) { resolve({ code: this.code, body: out }); }
    };
    handler({
      method: 'POST',
      headers: { origin: 'https://example.test', host: 'example.test', 'x-forwarded-for': '10.0.0.' + counter },
      body
    }, res);
  });
}

const good = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };

test('rejects over-long fields instead of truncating', async () => {
  const out = await post(Object.assign({}, good, { name: 'x'.repeat(101) }));
  assert.strictEqual(out.code, 400);
  assert.strictEqual(out.body.error, 'field_too_long');
});

test('rejects missing and blank fields', async () => {
  assert.strictEqual((await post(Object.assign({}, good, { subject: '   ' }))).body.error, 'missing_fields');
  assert.strictEqual((await post({ name: 'Ada' })).body.error, 'missing_fields');
});

test('rejects a malformed email', async () => {
  const out = await post(Object.assign({}, good, { email: 'nope' }));
  assert.strictEqual(out.body.error, 'bad_email');
});

test('rejects cross-origin posts', async () => {
  const out = await new Promise((resolve) => {
    const res = { setHeader() {}, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    handler({ method: 'POST', headers: { origin: 'https://evil.test', host: 'example.test' }, body: good }, res);
  });
  assert.strictEqual(out.code, 403);
});
