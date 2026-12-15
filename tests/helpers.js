const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function loadApi(name) {
  const file = require.resolve(path.join(ROOT, 'api', name));
  delete require.cache[file];
  return require(file);
}

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      res.headers[name.toLowerCase()] = value;
    },
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(payload) {
      res.body = payload;
      return res;
    },
    send(payload) {
      res.body = payload;
      return res;
    }
  };
  return res;
}

function mockFetch(handler) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return handler(String(url), init);
  };
  fn.calls = calls;
  return fn;
}

function jsonResponse(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

module.exports = { ROOT, loadApi, mockRes, mockFetch, jsonResponse };
