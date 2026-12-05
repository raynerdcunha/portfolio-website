(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (root.classList.contains('is-loading')) {
    try { sessionStorage.setItem('rd-loader-seen', '1'); } catch (e) {}
    setTimeout(function () { root.classList.remove('is-loading'); }, 1950);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a || reduceMotion || window.gsap) return;
    if (a.target === '_blank' || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || /\.pdf$/i.test(url.pathname)) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(function () { location.href = a.href; }, 170);
  });
  window.addEventListener('pageshow', function () { document.body.classList.remove('is-leaving'); });

  document.addEventListener('pointermove', function (e) {
    var card = e.target.closest && e.target.closest('.glass--glow');
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  var seenPage = false;
  try { seenPage = sessionStorage.getItem('rd-seen:' + (location.pathname.replace(/(index)?\.html$/, '').replace(/(.)\/$/, '$1') || '/')) === '1'; } catch (e) {}
  if (seenPage) root.classList.add('is-seen');

  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduceMotion || seenPage || isNaN(target)) { el.textContent = target + suffix; return; }
    var start = null, dur = 1200;
    function tick(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  var revealEls = document.querySelectorAll(window.gsap ? '[data-count], [data-run]' : '.reveal, [data-count], [data-run]');
  function show(el) {
    el.classList.add('is-visible');
    if (el.hasAttribute('data-count')) countUp(el);
    if (el.hasAttribute('data-run')) el.classList.add('is-run');
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(show);
  }

  var typed = document.querySelector('[data-typed]');
  if (typed) {
    var words = typed.getAttribute('data-typed').split('|');
    if (reduceMotion) { typed.textContent = words[0]; }
    else {
      var w = 0, i = words[0].length, deleting = false;
      typed.textContent = words[0];
      var loop = function () {
        var word = words[w];
        if (!deleting && i === word.length) { deleting = true; return setTimeout(loop, 1800); }
        if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; return setTimeout(loop, 250); }
        i += deleting ? -1 : 1;
        typed.textContent = words[w].slice(0, i);
        setTimeout(loop, deleting ? 28 : 55);
      };
      setTimeout(loop, 1800);
    }
  }

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
