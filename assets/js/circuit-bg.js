(function () {
  var root = document.documentElement;
  var space = document.querySelector('.space');
  if (!space || document.querySelector('.lost')) return;
  var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.createElement('canvas');
  canvas.id = 'circuit-bg';
  canvas.setAttribute('aria-hidden', 'true');
  space.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var cell = 40;
  var dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  var w = 0, h = 0, paths = [], pulses = [], base = null, raf = 0, last = 0;

  function rgb(name, fallback) {
    var v = getComputedStyle(root).getPropertyValue(name).trim();
    return v || fallback;
  }

  function isLight() {
    return root.getAttribute('data-theme') === 'light';
  }

  function buildPath() {
    var cols = Math.floor(w / cell);
    var rows = Math.floor(h / cell);
    var x = Math.floor(Math.random() * cols);
    var y = Math.floor(Math.random() * rows);
    var d = Math.floor(Math.random() * 4) * 2;
    var pts = [[x * cell, y * cell]];
    var segs = 3 + Math.floor(Math.random() * 5);
    for (var s = 0; s < segs; s++) {
      var diag = d % 2 === 1;
      var len = diag ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 5);
      x += dirs[d][0] * len;
      y += dirs[d][1] * len;
      if (x < 0 || y < 0 || x > cols || y > rows) break;
      pts.push([x * cell, y * cell]);
      var turn = Math.random();
      if (diag) d = (d + (Math.random() < 0.5 ? 1 : 7)) % 8;
      else if (turn < 0.7) d = (d + (Math.random() < 0.5 ? 1 : 7)) % 8;
    }
    return pts.length > 2 ? pts : null;
  }

  function lengths(pts) {
    var acc = [0];
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i][0] - pts[i - 1][0];
      var dy = pts[i][1] - pts[i - 1][1];
      acc.push(acc[i - 1] + Math.sqrt(dx * dx + dy * dy));
    }
    return acc;
  }

  function at(path, dist) {
    var acc = path.len;
    var i = 1;
    while (i < acc.length - 1 && acc[i] < dist) i++;
    var seg = acc[i] - acc[i - 1] || 1;
    var t = (dist - acc[i - 1]) / seg;
    var a = path.pts[i - 1];
    var b = path.pts[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  function layout() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paths = [];
    var target = Math.round((w * h) / 26000);
    var guard = 0;
    while (paths.length < target && guard++ < target * 6) {
      var p = buildPath();
      if (p) paths.push({ pts: p, len: lengths(p) });
    }
    pulses = [];
    if (!rm) {
      for (var i = 0; i < Math.min(14, paths.length); i++) {
        pulses.push({ path: paths[i], pos: Math.random() * paths[i].len[paths[i].len.length - 1], speed: 50 + Math.random() * 70, warm: Math.random() < 0.4 });
      }
    }
    drawBase();
  }

  function drawBase() {
    base = document.createElement('canvas');
    base.width = canvas.width;
    base.height = canvas.height;
    var b = base.getContext('2d');
    b.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    var line = rgb('--accent-rgb', '30,79,216');
    b.lineWidth = 1.4;
    b.lineJoin = 'round';
    b.strokeStyle = 'rgba(' + line + ',0.15)';
    b.fillStyle = 'rgba(' + line + ',0.26)';
    paths.forEach(function (p) {
      b.beginPath();
      b.moveTo(p.pts[0][0], p.pts[0][1]);
      for (var i = 1; i < p.pts.length; i++) b.lineTo(p.pts[i][0], p.pts[i][1]);
      b.stroke();
      var e = p.pts[p.pts.length - 1];
      var s = p.pts[0];
      b.beginPath();
      b.arc(e[0], e[1], 3.5, 0, Math.PI * 2);
      b.fill();
      b.beginPath();
      b.arc(s[0], s[1], 2.2, 0, Math.PI * 2);
      b.fill();
    });
  }

  function paint(dt) {
    ctx.clearRect(0, 0, w, h);
    if (base) ctx.drawImage(base, 0, 0, w, h);
    var cool = rgb('--accent-rgb', '30,79,216');
    var warm = rgb('--accent-2-rgb', '194,65,12');
    pulses.forEach(function (u) {
      var total = u.path.len[u.path.len.length - 1];
      u.pos += u.speed * dt;
      if (u.pos > total) {
        u.pos = 0;
        u.path = paths[Math.floor(Math.random() * paths.length)];
      }
      var pt = at(u.path, u.pos);
      var c = u.warm ? warm : cool;
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 2.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + c + ',0.95)';
      ctx.shadowColor = 'rgba(' + c + ',0.9)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function loop(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    paint(dt);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (raf) return;
    last = performance.now();
    if (rm || !pulses.length) {
      paint(0);
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function sync() {
    if (isLight()) {
      canvas.style.display = 'block';
      layout();
      start();
    } else {
      canvas.style.display = 'none';
      stop();
    }
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (isLight()) {
        stop();
        layout();
        start();
      }
    }, 200);
  });
  document.addEventListener('themechange', sync);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (isLight()) start();
  });
  sync();
})();
