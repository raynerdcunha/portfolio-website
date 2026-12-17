const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { loadApi, mockRes, mockFetch, jsonResponse } = require('./helpers');

const ENDPOINT = 'https://leetcode.com/graphql';
const ROWS = [
  { difficulty: 'All', count: 120 },
  { difficulty: 'Easy', count: 50 },
  { difficulty: 'Medium', count: 55 },
  { difficulty: 'Hard', count: 15 }
];

function graphqlBody(rows) {
  return jsonResponse({ data: { matchedUser: { submitStatsGlobal: { acSubmissionNum: rows } } } });
}

describe('api/leetcode.js', () => {
  let originalFetch;
  let handler;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    handler = loadApi('leetcode.js');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('rejects non-GET requests with 405 and an Allow header', async () => {
    const res = mockRes();
    await handler({ method: 'POST', query: {}, headers: {} }, res);
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'GET');
    assert.deepEqual(res.body, { error: 'Method not allowed' });
  });

  it('rejects any query parameter with 400 without calling upstream', async () => {
    const fetchMock = mockFetch(() => graphqlBody(ROWS));
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler({ method: 'GET', query: { user: 'someone' }, headers: {} }, res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { error: 'Invalid query' });
    assert.equal(fetchMock.calls.length, 0);
  });

  it('returns solved, easy, medium and hard counts with a shape of exactly four numbers', async () => {
    globalThis.fetch = mockFetch(() => graphqlBody(ROWS));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { solved: 120, easy: 50, medium: 55, hard: 15 });
    assert.equal(res.headers['cache-control'], 'public, s-maxage=180, stale-while-revalidate=600');
  });

  it('treats a missing req.query as an empty query', async () => {
    globalThis.fetch = mockFetch(() => graphqlBody(ROWS));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
  });

  it('sends a GraphQL POST to the LeetCode endpoint with a username variable', async () => {
    const fetchMock = mockFetch(() => graphqlBody(ROWS));
    globalThis.fetch = fetchMock;
    await handler({ method: 'GET', headers: {} }, mockRes());
    assert.equal(fetchMock.calls.length, 1);
    const { url, init } = fetchMock.calls[0];
    assert.equal(url, ENDPOINT);
    assert.equal(init.method, 'POST');
    assert.equal(init.headers['Content-Type'], 'application/json');
    const payload = JSON.parse(init.body);
    assert.match(payload.query, /matchedUser/);
    assert.equal(typeof payload.variables.username, 'string');
    assert.ok(payload.variables.username.length > 0);
  });

  it('returns 502 with a short cache when LeetCode responds with an error status', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({}, 503));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'LeetCode stats unavailable' });
    assert.equal(res.headers['cache-control'], 'public, s-maxage=30');
  });

  it('returns 502 when the network request fails', async () => {
    globalThis.fetch = mockFetch(() => {
      throw new Error('timeout');
    });
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'LeetCode stats unavailable' });
  });

  it('returns 502 when the user is not found in the response', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({ data: { matchedUser: null } }));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'LeetCode stats unavailable' });
  });

  it('returns 502 when the submission rows are not an array', async () => {
    globalThis.fetch = mockFetch(() => graphqlBody({ All: 1 }));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'LeetCode stats unavailable' });
  });

  it('returns 502 when a difficulty row is missing', async () => {
    globalThis.fetch = mockFetch(() => graphqlBody(ROWS.filter((r) => r.difficulty !== 'Hard')));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'LeetCode stats unavailable' });
  });

  it('returns 502 when a count is not a number', async () => {
    globalThis.fetch = mockFetch(() => graphqlBody(ROWS.map((r) => (r.difficulty === 'Easy' ? { ...r, count: '50' } : r))));
    const res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'LeetCode stats unavailable' });
  });
});
