(function () {
  'use strict';
  var links = [document.getElementById('favicon-svg'), document.getElementById('favicon-png')].filter(Boolean);
  if (!links.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var PALETTE = {
    dark: { bg: '#0c0e11', rim: 'rgba(255,255,255,.18)', dim: 'rgba(255,255,255,.3)', spark: '#ffffff', hole: '#0c0e11', stops: ['#ff7a3d', '#4d8dff', '#5eead4'], nodes: ['#ff7a3d', '#ff7a3d', '#4d8dff', '#5eead4', '#5eead4'] },
    light: { bg: '#f2faf5', rim: 'rgba(17,24,39,.16)', dim: 'rgba(17,24,39,.26)', spark: '#111827', hole: '#f2faf5', stops: ['#c2410c', '#1e4fd8', '#0f9d7a'], nodes: ['#c2410c', '#c2410c', '#1e4fd8', '#0f9d7a', '#0f9d7a'] }
  };
  var NODES = [[19, 51], [19, 14], [46, 25], [38, 36], [47, 51]];
  var ROUTE = [[19, 51], [19, 14], [37, 14], [46, 23], [46, 28], [38, 36], [47, 51]];
  var NODE_AT = [0, 1, 4, 5, 6];
  var STUB = [[38, 36], [19, 36]];

  var lens = [0];
  for (var i = 1; i < ROUTE.length; i++) {
    lens.push(lens[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
  }
  var TOTAL = lens[lens.length - 1];

  var canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, 2);

  var theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  var DRAW = 2200, HOLD = 1400, FADE = 500, CYCLE = DRAW + HOLD + FADE;
  var timer = null;

  function pointAt(d) {
    for (var k = 1; k < lens.length; k++) {
      if (d <= lens[k]) {
        var t = (d - lens[k - 1]) / (lens[k] - lens[k - 1]);
        return [ROUTE[k - 1][0] + (ROUTE[k][0] - ROUTE[k - 1][0]) * t, ROUTE[k - 1][1] + (ROUTE[k][1] - ROUTE[k - 1][1]) * t];
      }
    }
    return ROUTE[ROUTE.length - 1];
  }

  function trace(upTo) {
    ctx.beginPath();
    ctx.moveTo(ROUTE[0][0], ROUTE[0][1]);
    for (var k = 1; k < ROUTE.length; k++) {
      if (upTo >= lens[k]) { ctx.lineTo(ROUTE[k][0], ROUTE[k][1]); continue; }
      var p = pointAt(upTo);
      ctx.lineTo(p[0], p[1]);
      break;
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function frame(now) {
    var c = PALETTE[theme];
    var t = now % CYCLE;
    var progress = t < DRAW ? t / DRAW : 1;
    var eased = progress < 1 ? 1 - Math.pow(1 - progress, 1.6) : 1;
    var d = eased * TOTAL;
    var fade = t > DRAW + HOLD ? 1 - (t - DRAW - HOLD) / FADE : 1;
    var hold = t >= DRAW ? 1 : 0;

    ctx.clearRect(0, 0, 64, 64);
    roundRect(0, 0, 64, 64, 15);
    ctx.fillStyle = c.bg;
    ctx.fill();
    roundRect(1, 1, 62, 62, 14);
    ctx.strokeStyle = c.rim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = c.dim;
    trace(TOTAL);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(STUB[0][0], STUB[0][1]);
    ctx.lineTo(STUB[1][0], STUB[1][1]);
    ctx.stroke();

    var grad = ctx.createLinearGradient(19, 51, 47, 14);
    grad.addColorStop(0, c.stops[0]);
    grad.addColorStop(0.55, c.stops[1]);
    grad.addColorStop(1, c.stops[2]);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.strokeStyle = grad;
    trace(d);
    ctx.stroke();
    if (d >= lens[5] || hold) {
      ctx.beginPath();
      ctx.moveTo(STUB[0][0], STUB[0][1]);
      var sd = hold ? 1 : Math.min(1, (d - lens[5]) / 8);
      ctx.lineTo(STUB[0][0] + (STUB[1][0] - STUB[0][0]) * sd, STUB[0][1]);
      ctx.stroke();
    }
    ctx.restore();

    for (var n = 0; n < NODES.length; n++) {
      var lit = d >= lens[NODE_AT[n]] - 0.5;
      var since = d - lens[NODE_AT[n]];
      var pulse = hold ? 0.55 : Math.max(0, 1 - since / 14);
      var a = lit ? Math.max(0, fade) : 0;
      if (lit && a > 0) {
        ctx.save();
        ctx.globalAlpha = a * (0.35 + 0.65 * pulse);
        ctx.shadowColor = c.nodes[n];
        ctx.shadowBlur = 5 + 7 * pulse;
        ctx.fillStyle = c.nodes[n];
        ctx.beginPath();
        ctx.arc(NODES[n][0], NODES[n][1], 4.8 + 1.4 * pulse, 0, 6.2832);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = c.dim;
        ctx.beginPath();
        ctx.arc(NODES[n][0], NODES[n][1], 4.4, 0, 6.2832);
        ctx.fill();
      }
      ctx.fillStyle = c.hole;
      ctx.beginPath();
      ctx.arc(NODES[n][0], NODES[n][1], 1.8, 0, 6.2832);
      ctx.fill();
    }

    if (!hold && progress < 1) {
      var sp = pointAt(d);
      ctx.save();
      ctx.shadowColor = PALETTE[theme].spark;
      ctx.shadowBlur = 8;
      ctx.fillStyle = PALETTE[theme].spark;
      ctx.beginPath();
      ctx.arc(sp[0], sp[1], 3, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }
  }

  function push() {
    frame(performance.now());
    var url = canvas.toDataURL('image/png');
    for (var k = 0; k < links.length; k++) {
      links[k].setAttribute('type', 'image/png');
      links[k].setAttribute('href', url);
    }
  }

  function start() {
    if (timer) return;
    timer = setInterval(push, 100);
    push();
  }

  document.addEventListener('themechange', function (e) {
    theme = e.detail === 'light' ? 'light' : 'dark';
    push();
  });

  start();
})();
