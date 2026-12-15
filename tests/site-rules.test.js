const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tests']);
const SKIP_FILES = new Set(['LICENSE']);
const BANNED = [/Rayner Dcunha/, /raynerdcunha\.com/i];

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (!SKIP_FILES.has(entry.name) && !entry.name.startsWith('.')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

test('no real name or personal domain in site files except LICENSE', () => {
  const offenders = [];
  for (const file of walk(ROOT, [])) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of BANNED) {
      if (pattern.test(text)) offenders.push(path.relative(ROOT, file) + ' matches ' + pattern);
    }
  }
  assert.deepEqual(offenders, []);
});

test('weather API has no hard-coded home coordinates or label', () => {
  const src = read('api/weather.js');
  assert.doesNotMatch(src, /53\.5461|113\.4938|Edmonton/);
});

test('weather API only accepts a place lookup', async () => {
  const handler = require(path.join(ROOT, 'api/weather.js'));
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  await handler({ method: 'GET', headers: {}, query: { me: '1' } }, res);
  assert.equal(res.statusCode, 400);
});

test('contact form does not hard-code the contact email', () => {
  assert.doesNotMatch(read('assets/js/contact-form.js'), /@ualberta\.ca/);
});

test('LeetCode fallback does not ship a static solved count', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /data-count="163"|problems solved\. Opens/);
  assert.doesNotMatch(html, /id="lc-solved"[^>]*>163</);
});
