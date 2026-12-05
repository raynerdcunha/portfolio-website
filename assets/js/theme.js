(function () {
  'use strict';
  var KEY = 'rd-theme';
  var COLORS = { dark: '#0c0e11', light: '#f2faf5' };
  var root = document.documentElement;
  var query = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

  function stored() {
    try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : null; } catch (e) { return null; }
  }

  function systemTheme() {
    return query && query.matches ? 'light' : 'dark';
  }

  function apply(theme, save) {
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', COLORS[theme]);
    var iconSvg = document.getElementById('favicon-svg');
    if (iconSvg) iconSvg.setAttribute('href', '/assets/images/favicon-' + theme + '.svg');
    var iconPng = document.getElementById('favicon-png');
    if (iconPng) iconPng.setAttribute('href', '/assets/images/favicon-32-' + theme + '.png');
    var button = document.getElementById('theme-toggle');
    if (button) button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (save) {
      try { localStorage.setItem(KEY, theme); } catch (e) {}
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }

  apply(stored() || systemTheme(), false);

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('theme-toggle');
    apply(root.getAttribute('data-theme'), false);
    if (!button) return;
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.classList.add('theme-switching');
      apply(next, true);
      window.setTimeout(function () { root.classList.remove('theme-switching'); }, 450);
    });
  });

  if (query) {
    var follow = function () { if (!stored()) apply(systemTheme(), false); };
    if (query.addEventListener) query.addEventListener('change', follow);
    else if (query.addListener) query.addListener(follow);
  }
})();
