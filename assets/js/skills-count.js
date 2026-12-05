(function () {
  'use strict';
  var data = window.RD_SKILLS;
  if (!data || !data.skills || !data.clusters) return;
  var skills = data.skills.length;
  var clusters = data.clusters.length;
  function fill(selector, value) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = String(value);
      if (nodes[i].hasAttribute('data-count')) nodes[i].setAttribute('data-count', String(value));
    }
  }
  fill('[data-skills-count]', skills);
  fill('[data-clusters-count]', clusters);
})();
