(function () {
  var box = document.querySelector('.resume-pages');
  if (!box) return;
  var src = box.getAttribute('data-src');
  var lib = window.pdfjsLib;
  var sheets = [];
  var pdf = null;
  var i = 0;
  var token = 0;
  var prev, next, wrap, live;

  function fail() {
    box.innerHTML = '<p class="resume-empty">The preview is not available right now. Use the download button instead.</p>';
  }

  function render(k) {
    var fig = sheets[k];
    var canvas = fig.querySelector('canvas');
    var width = fig.clientWidth || box.clientWidth;
    if (!width || canvas.getAttribute('data-w') === String(width)) return;
    var mine = ++token;
    pdf.getPage(k + 1).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var scale = (width / base.width) * ratio;
      var vp = page.getViewport({ scale: scale });
      var buffer = document.createElement('canvas');
      buffer.width = Math.floor(vp.width);
      buffer.height = Math.floor(vp.height);
      return page.render({ canvasContext: buffer.getContext('2d'), viewport: vp }).promise.then(function () {
        if (mine !== token && k !== i) return;
        canvas.width = buffer.width;
        canvas.height = buffer.height;
        canvas.getContext('2d').drawImage(buffer, 0, 0);
        canvas.setAttribute('data-w', String(width));
      });
    }).catch(function () {});
  }

  function start(doc) {
    pdf = doc;
    var total = doc.numPages;
    for (var n = 1; n <= total; n++) {
      var fig = document.createElement('figure');
      fig.className = 'resume-sheet';
      if (n > 1) fig.hidden = true;
      var canvas = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Portfolio owner\'s resume, page ' + n + ' of ' + total);
      var cap = document.createElement('figcaption');
      cap.textContent = 'Page ' + n + ' / ' + total;
      fig.appendChild(canvas);
      fig.appendChild(cap);
      box.appendChild(fig);
      sheets.push(fig);
    }
    if (total > 1) build();
    render(0);
    var timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { render(i); }, 150);
    });
  }

  function build() {
    box.classList.add('is-pager');
    prev = document.createElement('button');
    next = document.createElement('button');
    prev.type = next.type = 'button';
    prev.className = 'pager-btn pager-btn--prev';
    next.className = 'pager-btn pager-btn--next';
    prev.setAttribute('aria-label', 'Previous page');
    next.setAttribute('aria-label', 'Next page');
    prev.innerHTML = '<span aria-hidden="true">←</span>';
    next.innerHTML = '<span aria-hidden="true">→</span>';
    live = document.createElement('p');
    live.className = 'visually-hidden';
    live.setAttribute('aria-live', 'polite');
    wrap = document.createElement('div');
    wrap.className = 'pager-wrap';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Resume pages');
    box.parentNode.insertBefore(wrap, box);
    wrap.appendChild(prev);
    wrap.appendChild(box);
    wrap.appendChild(next);
    wrap.appendChild(live);
    prev.addEventListener('click', function () { show(i - 1); });
    next.addEventListener('click', function () { show(i + 1); });
    wrap.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); show(i - 1); }
      if (e.key === 'ArrowRight' && i < sheets.length - 1) { e.preventDefault(); show(i + 1); }
    });
    show(0, true);
  }

  function show(n, silent) {
    i = Math.max(0, Math.min(sheets.length - 1, n));
    sheets.forEach(function (s, k) { s.hidden = k !== i; });
    prev.disabled = i === 0;
    next.disabled = i === sheets.length - 1;
    render(i);
    if (!silent) live.textContent = 'Page ' + (i + 1) + ' of ' + sheets.length;
  }

  if (!lib || !src) { fail(); return; }
  lib.GlobalWorkerOptions.workerSrc = '/assets/vendor/pdf.worker.min.js';
  lib.getDocument({ url: src, isEvalSupported: false }).promise.then(start).catch(fail);
})();
