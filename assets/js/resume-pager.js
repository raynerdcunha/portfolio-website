(function () {
  var box = document.querySelector('.resume-pages');
  if (!box) return;
  var base = box.getAttribute('data-base') || '/assets/images/resume-page-';
  var ext = box.getAttribute('data-ext') || '.webp';
  var LIMIT = 40;
  var sheets = [];
  var i = 0;
  var prev, next, wrap, live;

  function finish() {
    if (!sheets.length) {
      box.innerHTML = '<p class="resume-empty">The preview is not available right now. Use the download button instead.</p>';
      return;
    }
    var total = sheets.length;
    sheets.forEach(function (fig, k) {
      fig.querySelector('img').alt = 'Rayner Dcunha\'s resume, page ' + (k + 1) + ' of ' + total;
      fig.querySelector('figcaption').textContent = 'Page ' + (k + 1) + ' / ' + total;
    });
    if (total > 1) build();
  }

  function addSheet(n) {
    if (n > LIMIT) { finish(); return; }
    var fig = document.createElement('figure');
    fig.className = 'resume-sheet';
    if (n > 1) fig.hidden = true;
    var img = new Image();
    img.alt = 'Rayner Dcunha\'s resume, page ' + n;
    img.decoding = 'async';
    img.onload = function () {
      img.width = img.naturalWidth;
      img.height = img.naturalHeight;
      var cap = document.createElement('figcaption');
      cap.textContent = 'Page ' + n;
      fig.appendChild(img);
      fig.appendChild(cap);
      box.appendChild(fig);
      sheets.push(fig);
      addSheet(n + 1);
    };
    img.onerror = finish;
    img.src = base + n + ext;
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
    if (!silent) live.textContent = 'Page ' + (i + 1) + ' of ' + sheets.length;
  }

  addSheet(1);
})();
