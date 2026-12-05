(function () {
  var box = document.querySelector('.resume-pages');
  if (!box) return;
  var base = box.getAttribute('data-base') || '/assets/images/resume-page-';
  var ext = box.getAttribute('data-ext') || '.png';
  var max = parseInt(box.getAttribute('data-max') || '12', 10);
  var loaded = [];
  var sheets = [];
  var i = 0;
  var prev, next, wrap;

  function probe(n) {
    if (n > max) return done();
    var img = new Image();
    img.onload = function () {
      loaded.push(img);
      probe(n + 1);
    };
    img.onerror = done;
    img.src = base + n + ext;
  }

  function done() {
    if (!loaded.length) {
      box.innerHTML = '<p class="resume-empty">The preview is not available right now. Use the download button instead.</p>';
      return;
    }
    var total = loaded.length;
    loaded.forEach(function (img, k) {
      var fig = document.createElement('figure');
      fig.className = 'resume-sheet';
      img.alt = 'Rayner Dcunha\'s résumé, page ' + (k + 1) + ' of ' + total;
      img.width = img.naturalWidth;
      img.height = img.naturalHeight;
      var cap = document.createElement('figcaption');
      cap.textContent = 'Page ' + (k + 1) + ' / ' + total;
      fig.appendChild(img);
      fig.appendChild(cap);
      box.appendChild(fig);
      sheets.push(fig);
    });
    if (total > 1) build();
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
    wrap = document.createElement('div');
    wrap.className = 'pager-wrap';
    box.parentNode.insertBefore(wrap, box);
    wrap.appendChild(prev);
    wrap.appendChild(box);
    wrap.appendChild(next);
    prev.addEventListener('click', function () { show(i - 1); });
    next.addEventListener('click', function () { show(i + 1); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });
    show(0);
  }

  function show(n) {
    i = Math.max(0, Math.min(sheets.length - 1, n));
    sheets.forEach(function (s, k) { s.hidden = k !== i; });
    prev.disabled = i === 0;
    next.disabled = i === sheets.length - 1;
  }

  probe(1);
})();
