const test = require('node:test');
const assert = require('node:assert');
const handler = require('../api/weather.js');

function call(query, extra) {
  return new Promise((resolve) => {
    const res = {
      code: 0,
      setHeader() {},
      status(c) { this.code = c; return this; },
      json(body) { resolve({ code: this.code, body }); }
    };
    handler(Object.assign({ method: 'GET', headers: {}, query }, extra), res);
  });
}

const invalid = [
  {},
  { me: '0' },
  { me: 'false' },
  { me: '1', place: 'Toronto' },
  { unknown: '1' },
  { place: ['Toronto'] },
  { place: '<script>' },
  { place: '' }
];

for (const query of invalid) {
  test('rejects ' + JSON.stringify(query), async () => {
    const out = await call(query);
    assert.strictEqual(out.code, 400);
  });
}

test('rejects other methods', async () => {
  const out = await call({}, { method: 'POST' });
  assert.strictEqual(out.code, 405);
});
