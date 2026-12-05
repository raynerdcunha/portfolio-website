/*
 * time-weather.js — home page "My side / Your side" panel.
 * Shows Rayner's local time + weather (Edmonton) next to the visitor's.
 * The visitor's city is guessed from their browser time zone (e.g. America/Toronto -> Toronto),
 * so no location permission prompt is ever shown. Weather comes from this site's own /api/weather,
 * which asks Open-Meteo server-side, so the visitor's IP address is never sent to a third party.
 * If anything fails, the clocks still work and weather shows a dash.
 */
(function () {
  'use strict';

  var panel = document.querySelector('.tz-panel');
  if (!panel) return;

  var ME = { tz: 'America/Edmonton', city: 'Edmonton, AB', lat: 53.5461, lon: -113.4938 };
  var visitorTz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || ME.tz;
  var US_TZ = /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Menominee)|^Pacific\/Honolulu/;

  var el = function (side, part) { return panel.querySelector('[data-side="' + side + '"] [data-part="' + part + '"]'); };

  /* ---------- Clocks ---------- */
  function fmtTime(tz) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).format(new Date());
  }
  function fmtDay(tz) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());
  }
  function offsetMinutes(tz) {
    try {
      var part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(new Date())
        .filter(function (p) { return p.type === 'timeZoneName'; })[0];
      var m = part && /GMT([+\-\u2212])(\d{1,2})(?::(\d{2}))?/.exec(part.value);
      if (m) return (m[1] === '+' ? 1 : -1) * (Number(m[2]) * 60 + Number(m[3] || 0));
      if (part && part.value === 'GMT') return 0;
    } catch (e) {}
    var now = new Date();
    var local = new Date(now.toLocaleString('en-US', { timeZone: tz }));
    var utc = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
    return Math.round((local - utc) / 60000);
  }
  function tick() {
    el('me', 'time').textContent = fmtTime(ME.tz);
    el('me', 'day').textContent = fmtDay(ME.tz);
    el('you', 'time').textContent = fmtTime(visitorTz);
    el('you', 'day').textContent = fmtDay(visitorTz);
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Time difference ---------- */
  var diff = offsetMinutes(visitorTz) - offsetMinutes(ME.tz);
  var gap = panel.querySelector('[data-part="gap"]');
  if (diff === 0) gap.textContent = 'Same time zone as me';
  else {
    var abs = Math.abs(diff), hrs = Math.floor(abs / 60), mins = abs % 60, bits = [];
    if (hrs) bits.push(hrs + (hrs === 1 ? ' hour' : ' hours'));
    if (mins) bits.push(mins + (mins === 1 ? ' minute' : ' minutes'));
    gap.textContent = 'You\'re ' + bits.join(' ') + (diff > 0 ? ' ahead' : ' behind');
  }

  /* ---------- Visitor city from time zone ---------- */
  var tzCity = visitorTz.indexOf('/') > -1 ? visitorTz.split('/').pop().replace(/_/g, ' ') : null;
  if (/^(UTC|GMT|Etc)/.test(visitorTz)) tzCity = null;
  el('you', 'city').textContent = tzCity || 'Your area';

  /* ---------- Weather ---------- */
  var ICONS = {
    sun: '<circle class="a2" cx="12" cy="12" r="4"/><path class="a2" d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    mostly: '<circle class="a2" cx="9" cy="8.5" r="3"/><path class="a2" d="M9 2.5v1.2M3 8.5h1.2M4.8 4.3l.9.9M13.2 4.3l-.9.9"/><path d="M9 19h8a3.4 3.4 0 0 0 .5-6.75A4.6 4.6 0 0 0 9.2 13 3 3 0 0 0 9 19z"/>',
    partly: '<circle class="a2" cx="8.5" cy="8" r="2.8"/><path class="a2" d="M8.5 2.6v1.1M3.1 8h1.1M4.7 4.2l.8.8"/><path d="M8.5 19h8.7a3.6 3.6 0 0 0 .5-7.15A5 5 0 0 0 8.7 12.6 3.2 3.2 0 0 0 8.5 19z"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z"/>',
    fog: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path class="a2" d="M5 17.5h14M8 21h8"/>',
    drizzle: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path class="a2" d="M9 17.5v1.5M13 17.5v1.5M17 17.5v1.5"/>',
    rain: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path class="a2" d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
    snow: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path class="a2" d="M8 17.5v.01M12 19v.01M16 17.5v.01M10 21v.01M14 21v.01"/>',
    storm: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path class="a2" d="M12.5 14.5l-2.5 3.5h3.5l-2 3.5"/>',
    none: '<path d="M12 3v12.5a3.5 3.5 0 1 1-3 0"/>'
  };
  function iconSvg(name) {
    return '<svg class="wx" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.none) + '</svg>';
  }
  var CODES = {
    0: ['sun', 'Clear'], 1: ['mostly', 'Mostly clear'], 2: ['partly', 'Partly cloudy'], 3: ['cloud', 'Overcast'],
    45: ['fog', 'Fog'], 48: ['fog', 'Fog'],
    51: ['drizzle', 'Drizzle'], 53: ['drizzle', 'Drizzle'], 55: ['drizzle', 'Drizzle'], 56: ['rain', 'Freezing drizzle'], 57: ['rain', 'Freezing drizzle'],
    61: ['rain', 'Light rain'], 63: ['rain', 'Rain'], 65: ['rain', 'Heavy rain'], 66: ['rain', 'Freezing rain'], 67: ['rain', 'Freezing rain'],
    71: ['snow', 'Light snow'], 73: ['snow', 'Snow'], 75: ['snow', 'Heavy snow'], 77: ['snow', 'Snow grains'],
    80: ['drizzle', 'Showers'], 81: ['drizzle', 'Showers'], 82: ['storm', 'Heavy showers'], 85: ['snow', 'Snow showers'], 86: ['snow', 'Snow showers'],
    95: ['storm', 'Thunderstorm'], 96: ['storm', 'Thunderstorm'], 99: ['storm', 'Thunderstorm']
  };

  function showWeather(side, data, useF) {
    var cur = data && data.current;
    if (!cur || typeof cur.temperature_2m !== 'number') return showNoWeather(side);
    var c = cur.temperature_2m;
    var info = CODES[cur.weather_code] || ['none', 'Current conditions'];
    var icon = info[0];
    if (cur.is_day === 0 && (cur.weather_code === 0 || cur.weather_code === 1)) icon = 'moon';
    var temp = useF ? Math.round(c * 9 / 5 + 32) + '°F' : Math.round(c) + '°C';
    el(side, 'icon').innerHTML = iconSvg(icon);
    el(side, 'temp').textContent = temp;
    el(side, 'cond').textContent = info[1];
  }
  function showNoWeather(side) {
    el(side, 'icon').innerHTML = iconSvg('none');
    el(side, 'temp').textContent = '—';
    el(side, 'cond').textContent = 'Weather unavailable';
  }
  function getJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function toDisplay(w) { return { temperature_2m: w.temp, weather_code: w.code, is_day: w.isDay }; }

  getJSON('/api/weather?me=1').then(function (d) { showWeather('me', { current: toDisplay(d) }, false); }).catch(function () { showNoWeather('me'); });

  if (visitorTz === ME.tz) {
    el('you', 'city').textContent = 'Edmonton area';
    getJSON('/api/weather?me=1').then(function (d) { showWeather('you', { current: toDisplay(d) }, false); }).catch(function () { showNoWeather('you'); });
  } else if (tzCity) {
    getJSON('/api/weather?place=' + encodeURIComponent(tzCity))
      .then(function (d) {
        el('you', 'city').textContent = d.name + (d.country ? ', ' + d.country : '');
        showWeather('you', { current: toDisplay(d) }, US_TZ.test(visitorTz));
      })
      .catch(function () { showNoWeather('you'); });
  } else {
    showNoWeather('you');
  }
})();
