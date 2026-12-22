/* ══════════════════════════════════════════════════
   TERMS OF USE — terms_of_use.js
   Sticky TOC active-section highlighting, identical
   pattern to privacy_policy.js.
   ══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var tocLinks = document.querySelectorAll('.pp-toc-list a');
  if (!tocLinks.length) return;

  var sections = [];
  tocLinks.forEach(function (link) {
    var id = link.getAttribute('href').replace('#', '');
    var el = document.getElementById(id);
    if (el) sections.push({ id: id, el: el, link: link });
  });

  function onScroll() {
    var scrollY = window.scrollY + 120;
    var active = null;

    sections.forEach(function (s) {
      if (s.el.offsetTop <= scrollY) active = s;
    });

    tocLinks.forEach(function (l) { l.classList.remove('active'); });
    if (active) active.link.classList.add('active');
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}());
