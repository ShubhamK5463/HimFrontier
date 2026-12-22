/**
 * privacy_policy.js
 * 1. Scrollspy: highlights the active TOC link as the user scrolls.
 * 2. Collapsible TOC on mobile (≤ 430px) — collapsed by default, toggle on header tap.
 */
(function () {
  'use strict';

  /* ── Scrollspy ──────────────────────────────────── */
  const tocLinks = Array.from(document.querySelectorAll('.pp-toc-list a'));
  const sections = tocLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  function onScroll() {
    let current = sections[0];
    sections.forEach(section => {
      if (window.scrollY + 120 >= section.offsetTop) {
        current = section;
      }
    });

    tocLinks.forEach(link => {
      link.classList.toggle(
        'active',
        link.getAttribute('href') === '#' + current.id
      );
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Collapsible TOC on mobile ──────────────────── */
  const tocCard   = document.querySelector('.pp-toc-card');
  const tocHeader = document.querySelector('.pp-toc-header');

  function isMobile() {
    return window.matchMedia('(max-width: 430px)').matches;
  }

  function toggleToc() {
    if (!tocCard) return;
    const isCollapsed = tocCard.classList.toggle('toc-collapsed');
    if (tocHeader) {
      tocHeader.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    }
  }

  function initMobileToc() {
    if (!tocCard || !tocHeader) return;

    if (isMobile()) {
      tocCard.classList.add('toc-collapsed');
      tocHeader.addEventListener('click', toggleToc);
      tocHeader.setAttribute('role', 'button');
      tocHeader.setAttribute('tabindex', '0');
      tocHeader.setAttribute('aria-expanded', 'false');

      tocHeader.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleToc();
        }
      });

      tocLinks.forEach(link => {
        link.addEventListener('click', function () {
          if (isMobile()) {
            tocCard.classList.add('toc-collapsed');
            tocHeader.setAttribute('aria-expanded', 'false');
          }
        });
      });
    } else {
      tocCard.classList.remove('toc-collapsed');
      tocHeader.removeEventListener('click', toggleToc);
      tocHeader.removeAttribute('role');
      tocHeader.removeAttribute('tabindex');
      tocHeader.removeAttribute('aria-expanded');
    }
  }

  initMobileToc();
  window.addEventListener('resize', initMobileToc, { passive: true });

})();
