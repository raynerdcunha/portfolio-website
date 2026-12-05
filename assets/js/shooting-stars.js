/*
 * shooting-stars.js — dark theme only.
 * An occasional streak crosses the sky behind the page. Off in the light
 * theme, paused when the tab is hidden, and skipped for reduced motion.
 */
(function () {
  'use strict';

  var space = document.querySelector('.space');
  if (!space || !window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  var canvas = document.createElement('canvas');
  canvas.className = 'shooting-stars';
  canvas.setAttribute('aria-hidden', 'true');
  space.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, stars = [], next = 0, running = false;

  function isLight() { return root.getAttribute('data-theme') === 'light'; }

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn() {
    var angle = Math.PI * (0.14 + Math.random() * 0.12);
    var speed = 9 + Math.random() * 6;
    stars.push({
      x: Math.random() * W * 0.8 + W * 0.1, y: Math.random() * H * 0.35,
      vx: Math.cos(angle) * speed * (Math.random() < 0.5 ? 1 : -1), vy: Math.sin(angle) * speed,
      len: 90 + Math.random() * 90, life: 0, max: 55 + Math.random() * 25,
      c: ['255,122,61', '77,141,255', '94,234,212'][Math.floor(Math.random() * 3)]
    });
  }

  function frame(t) {
    running = false;
    if (document.hidden || isLight()) { ctx.clearRect(0, 0, W, H); stars.length = 0; return; }
    ctx.clearRect(0, 0, W, H);
    if (t > next && stars.length < 2) { spawn(); next = t + 3500 + Math.random() * 6500; }
    for (var i = stars.length - 1; i >= 0; i--) {
      var s = stars[i];
      s.x += s.vx; s.y += s.vy; s.life++;
      var a = Math.sin(Math.PI * Math.min(1, s.life / s.max));
      var m = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
      var tx = s.x - s.vx / m * s.len, ty = s.y - s.vy / m * s.len;
      var g = ctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.95 * a).toFixed(3) + ')');
      g.addColorStop(0.25, 'rgba(' + s.c + ',' + (0.55 * a).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + s.c + ',0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, 1.5, 0, Math.PI * 2); ctx.fill();
      if (s.life >= s.max || s.x < -200 || s.x > W + 200 || s.y > H + 200) stars.splice(i, 1);
    }
    start();
  }

  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  document.addEventListener('themechange', start);
  resize();
  next = 1200;
  start();
})();
