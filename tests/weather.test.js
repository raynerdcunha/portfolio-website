const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { loadApi, mockRes, mockFetch, jsonResponse } = require('./helpers');

const GEOCODER = 'geocoding-api.open-meteo.com';
const FORECAST = 'api.open-meteo.com/v1/forecast';
const CACHE_OK = 'public, s-maxage=600, stale-while-revalidate=1800';

function getReq(query, headers = {}) {
  return {
    method: 'GET',
    query,
    headers: { 'x-forwarded-for': '198.51.100.7', ...headers }
  };
}

function forecastBody(temp = 12.5) {
  return jsonResponse({ current: { temperature_2m: temp, weather_code: 3, is_day: 1 } });
}

function routed(places = []) {
  return mockFetch((url) => {
    if (url.includes(GEOCODER)) return jsonResponse({ results: places });
    if (url.includes(FORECAST)) return forecastBody();
    throw new Error(`unexpected url ${url}`);
  });
}

describe('api/weather.js', () => {
  let originalFetch;
  let handler;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    handler = loadApi('weather.js');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('rejects non-GET requests with 405 and an Allow header', async () => {
    const res = mockRes();
    await handler({ method: 'POST', query: { me: '1' }, headers: {} }, res);
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'GET');
    assert.deepEqual(res.body, { error: 'Method not allowed' });
  });

  it('rejects cross-site requests with 403', async () => {
    const fetchMock = routed();
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(getReq({ me: '1' }, { 'sec-fetch-site': 'cross-site' }), res);
    assert.equal(res.statusCode, 403);
    assert.equal(fetchMock.calls.length, 0);
  });

  it('rejects unknown query keys so clients cannot supply coordinates', async () => {
    const fetchMock = routed();
    globalThis.fetch = fetchMock;
    for (const query of [{ lat: '1', lon: '2' }, { latitude: '1', longitude: '2' }, { me: '1', lat: '1' }]) {
      const res = mockRes();
      await handler(getReq(query), res);
      assert.equal(res.statusCode, 400, JSON.stringify(query));
      assert.deepEqual(res.body, { error: 'Invalid query' });
    }
    assert.equal(fetchMock.calls.length, 0);
  });

  it('requires exactly one of me or place', async () => {
    globalThis.fetch = routed();
    for (const query of [{}, { me: '1', place: 'Testville' }]) {
      const res = mockRes();
      await handler(getReq(query), res);
      assert.equal(res.statusCode, 400, JSON.stringify(query));
      assert.deepEqual(res.body, { error: 'Specify exactly one of me or place' });
    }
  });

  it('rejects an me value other than 1', async () => {
    globalThis.fetch = routed();
    const res = mockRes();
    await handler(getReq({ me: 'yes' }), res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { error: 'Invalid me parameter' });
  });

  for (const place of ['', '   ', 'Town 2', '<b>Town</b>', 'a'.repeat(61), 'Town;DROP']) {
    it(`rejects invalid place ${JSON.stringify(place)}`, async () => {
      globalThis.fetch = routed();
      const res = mockRes();
      await handler(getReq({ place }), res);
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, { error: 'Invalid place' });
    });
  }

  it('rejects a repeated place parameter', async () => {
    globalThis.fetch = routed();
    const res = mockRes();
    await handler(getReq({ place: ['Alpha', 'Beta'] }), res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { error: 'Invalid place' });
  });

  it('returns current conditions for me without exposing coordinates', async () => {
    const fetchMock = routed();
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(getReq({ me: '1' }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(Object.keys(res.body).sort(), ['code', 'country', 'isDay', 'name', 'temp']);
    assert.equal(res.body.temp, 12.5);
    assert.equal(res.body.code, 3);
    assert.equal(res.body.isDay, 1);
    assert.equal(res.headers['cache-control'], CACHE_OK);
    assert.equal(fetchMock.calls.length, 1);
    assert.ok(fetchMock.calls[0].url.includes(FORECAST));
    assert.ok(!fetchMock.calls[0].url.includes(GEOCODER));
  });

  it('serves a repeated me lookup from cache', async () => {
    const fetchMock = routed();
    globalThis.fetch = fetchMock;
    const first = mockRes();
    const second = mockRes();
    await handler(getReq({ me: '1' }), first);
    await handler(getReq({ me: '1' }), second);
    assert.equal(second.statusCode, 200);
    assert.deepEqual(second.body, first.body);
    assert.equal(fetchMock.calls.length, 1);
  });

  it('geocodes a place and forecasts from the geocoder result only', async () => {
    const fetchMock = routed([{ name: 'Testville', country_code: 'XX', latitude: 10.25, longitude: -20.5 }]);
    globalThis.fetch = fetchMock;
    const res = mockRes();
    await handler(getReq({ place: 'Testville' }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { name: 'Testville', country: 'XX', temp: 12.5, code: 3, isDay: 1 });
    assert.equal(fetchMock.calls.length, 2);
    assert.ok(fetchMock.calls[0].url.includes(GEOCODER));
    assert.ok(fetchMock.calls[0].url.includes('name=Testville'));
    assert.ok(fetchMock.calls[1].url.includes('latitude=10.25&longitude=-20.5'));
  });

  it('defaults the country to an empty string when the geocoder has none', async () => {
    globalThis.fetch = routed([{ name: 'Testville', latitude: 1, longitude: 2 }]);
    const res = mockRes();
    await handler(getReq({ place: 'Testville' }), res);
    assert.equal(res.body.country, '');
  });

  it('returns 404 when the geocoder finds no place', async () => {
    globalThis.fetch = routed([]);
    const res = mockRes();
    await handler(getReq({ place: 'Nowhereland' }), res);
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: 'Place not found' });
  });

  it('allows twenty place lookups per client in ten minutes and rejects the twenty-first', async () => {
    const fetchMock = routed([]);
    globalThis.fetch = fetchMock;
    const letters = 'ABCDEFGHIJKLMNOPQRST';
    for (let i = 0; i < 20; i += 1) {
      const res = mockRes();
      await handler(getReq({ place: `Town${letters[i]}` }), res);
      assert.equal(res.statusCode, 404);
    }
    const limited = mockRes();
    await handler(getReq({ place: 'TownU' }), limited);
    assert.equal(limited.statusCode, 429);
    assert.deepEqual(limited.body, { error: 'Too many requests' });
    assert.equal(fetchMock.calls.length, 20);
  });

  it('applies the place lookup limit per client address', async () => {
    globalThis.fetch = routed([]);
    for (let i = 0; i < 20; i += 1) {
      await handler(getReq({ place: `Town${'ABCDEFGHIJKLMNOPQRST'[i]}` }), mockRes());
    }
    const other = mockRes();
    await handler(getReq({ place: 'TownU' }, { 'x-forwarded-for': '198.51.100.80' }), other);
    assert.equal(other.statusCode, 404);
  });

  it('does not count me requests against the place lookup limit', async () => {
    globalThis.fetch = routed([]);
    for (let i = 0; i < 20; i += 1) {
      await handler(getReq({ place: `Town${'ABCDEFGHIJKLMNOPQRST'[i]}` }), mockRes());
    }
    const res = mockRes();
    await handler(getReq({ me: '1' }), res);
    assert.equal(res.statusCode, 200);
  });

  it('returns 502 with a short cache when the geocoder request fails', async () => {
    globalThis.fetch = mockFetch(() => {
      throw new Error('network down');
    });
    const res = mockRes();
    await handler(getReq({ place: 'Testville' }), res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'Weather unavailable' });
    assert.equal(res.headers['cache-control'], 'public, s-maxage=60');
  });

  it('returns 502 when the forecast responds with an error status', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({}, 500));
    const res = mockRes();
    await handler(getReq({ me: '1' }), res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'Weather unavailable' });
  });

  it('returns 502 when the forecast has no numeric temperature', async () => {
    globalThis.fetch = mockFetch(() => jsonResponse({ current: { temperature_2m: 'warm' } }));
    const res = mockRes();
    await handler(getReq({ me: '1' }), res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'Weather unavailable' });
  });
});
