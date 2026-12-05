(function () {
  var root = document.documentElement;
  var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) return;
  var glyphs = '01{}[]<>/=+;:$#%&*ABCDEF789';

  function rgb(name) {
    var v = getComputedStyle(root).getPropertyValue(name).trim();
    return v || '255,255,255';
  }

  function start(host, opts) {
    var canvas = document.createElement('canvas');
    canvas.className = 'rain-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);
    var ctx = canvas.getContext('2d');
    var size = 18;
    var w = 0, h = 0, drops = [], speeds = [], tone = [];
    var running = true;
    var t0 = performance.now();

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.ceil(w / size);
      drops = [];
      speeds = [];
      tone = [];
      for (var i = 0; i < n; i++) {
        drops.push(-Math.random() * h / size);
        speeds.push(0.35 + Math.random() * 0.75);
        tone.push(Math.random() < 0.2 ? 1 : 0);
      }
      ctx.fillStyle = 'rgb(' + rgb('--bg-rgb') + ')';
      ctx.fillRect(0, 0, w, h);
    }

    function frame(now) {
      if (!running) return;
      var bg = rgb('--bg-rgb');
      var mint = rgb('--accent-3-rgb');
      var warm = rgb('--accent-rgb');
      ctx.fillStyle = 'rgba(' + bg + ',' + (opts.fade || 0.12) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      for (var i = 0; i < drops.length; i++) {
        var y = drops[i] * size;
        var ch = glyphs.charAt(Math.floor(Math.random() * glyphs.length));
        ctx.fillStyle = 'rgba(' + (tone[i] ? warm : mint) + ',' + (opts.alpha || 0.9) + ')';
        ctx.fillText(ch, i * size + size / 2, y);
        drops[i] += speeds[i];
        if (y > h && Math.random() > 0.975) drops[i] = 0;
      }
      if (opts.duration && now - t0 > opts.duration) {
        running = false;
        return;
      }
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        running = false;
      } else if (!running && !opts.duration) {
        running = true;
        requestAnimationFrame(frame);
      }
    });
    requestAnimationFrame(frame);
  }

  var loader = document.querySelector('.loader');
  if (loader && root.classList.contains('is-loading')) {
    start(loader, { duration: 1800, fade: 0.14, alpha: 0.95 });
  }

  var lost = document.querySelector('.lost');
  if (lost) {
    var wrap = document.createElement('div');
    wrap.className = 'rain-ambient';
    wrap.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(wrap, document.body.firstChild);
    start(wrap, { fade: 0.08, alpha: 0.55 });
  }
})();
