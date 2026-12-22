/* -- Shimmer keyframe for skeleton loaders -- */
(function(){
  if (!document.getElementById('sk-shimmer-style')) {
    var sk = document.createElement('style');
    sk.id = 'sk-shimmer-style';
    sk.textContent = '@keyframes skshimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}';
    document.head.appendChild(sk);
  }
})();

/* -- Global fallback image (shared by World News, Cyber News, and other top-level sections) -- */
var BLANK = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

(function () {
    'use strict';

    /* ── Clock & Date ──────────────────────────────────────────── */
    function updateClock() {
      const now    = new Date();
      const hh     = String(now.getHours()).padStart(2, '0');
      const mm     = String(now.getMinutes()).padStart(2, '0');
      const ss     = String(now.getSeconds()).padStart(2, '0');
      const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

      const clockEl = document.getElementById('clock');
      const dayEl   = document.getElementById('day-date');

      if (clockEl) clockEl.textContent = `${hh}:${mm}:${ss}`;
      if (dayEl)   dayEl.textContent   = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    }
    updateClock();
    setInterval(updateClock, 1000);

    /* ── Mobile Nav ────────────────────────────────────────────── */
    const hamburger     = document.getElementById('hamburger');
    const mobileNav     = document.getElementById('mobile-nav');
    const mobileOverlay = document.getElementById('mobile-overlay');
    const mobileClose   = document.getElementById('mobile-close');

    function openMobileNav()  {
      mobileNav.classList.add('open');
      mobileOverlay.classList.add('show');
      document.body.style.overflow = 'hidden';
    }
    function closeMobileNav() {
      mobileNav.classList.remove('open');
      mobileOverlay.classList.remove('show');
      document.body.style.overflow = '';
    }

    if (hamburger)     hamburger.addEventListener('click', openMobileNav);
    if (mobileClose)   mobileClose.addEventListener('click', closeMobileNav);
    if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobileNav);

    /* ── Close mobile nav when any link inside it is clicked ───── */
    if (mobileNav) {
      mobileNav.addEventListener('click', function (e) {
        var link = e.target.closest('a');
        if (!link) return;
        var href = link.getAttribute('href') || '';
        var currentPath = window.location.pathname;
        // Same-page link: has a hash and the path part matches current page (or is empty)
        var linkPath = href.split('#')[0];
        var isSamePage = linkPath === '' || linkPath === currentPath;
        if (isSamePage && href.indexOf('#') !== -1) {
          closeMobileNav();
        } else if (linkPath && linkPath !== currentPath) {
          // Different page — close nav immediately before navigation
          closeMobileNav();
        }
      });
    }

    /* ── Mobile Nav Accordion (Indian Defence) ─────────────────── */
    const mobCaretBtn      = document.querySelector('.mob-caret-btn');
    const mobAccordionBody = document.getElementById('mob-defence-body');
    if (mobCaretBtn && mobAccordionBody) {
      mobCaretBtn.addEventListener('click', function () {
        const isOpen = mobAccordionBody.classList.toggle('open');
        mobCaretBtn.classList.toggle('open', isOpen);
      });
    }

    /* ── Mobile Search ─────────────────────────────────────────── */
    const mobileSearchBtn     = document.getElementById('mobile-search-btn');
    const mobileSearchOverlay = document.getElementById('mobile-search-overlay');
    const mobileSearchClose   = document.getElementById('mobile-search-close');
    const mobileSearchInput   = document.getElementById('mobile-search-input');

    if (mobileSearchBtn) {
      mobileSearchBtn.addEventListener('click', function () {
        mobileSearchOverlay.classList.add('open');
        mobileSearchInput.focus();
      });
    }
    if (mobileSearchClose) {
      mobileSearchClose.addEventListener('click', function () {
        mobileSearchOverlay.classList.remove('open');
      });
    }

    /* Submit mobile search on Enter key */
    if (mobileSearchInput) {
      mobileSearchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var q = mobileSearchInput.value.trim();
          if (q) window.location.href = '/search?q=' + encodeURIComponent(q);
        }
      });
    }

    /* ── Search Autocomplete ───────────────────────────────────── */
    const searchInput   = document.getElementById('search-input');
    const suggestionBox = document.getElementById('suggestions');
    let debounceTimer;

    if (searchInput && suggestionBox) {
      searchInput.addEventListener('input', function () {
        clearTimeout(debounceTimer);
        const q = this.value.trim();

        if (q.length < 2) {
          suggestionBox.innerHTML = '';
          suggestionBox.classList.remove('show');
          return;
        }

        debounceTimer = setTimeout(async () => {
          try {
            const res  = await fetch(`/api/v1/search/suggest?q=${encodeURIComponent(q)}`);
            const data = await res.json();

            if (!data.length) { suggestionBox.classList.remove('show'); return; }

            suggestionBox.innerHTML = data
              .map(item => {
                const suffix = item.source === 'world_news' ? '?source=world_news' : '';
                return `<li><a href="/article/${item.id}${suffix}">${escapeHtml(item.title)}</a></li>`;
              })
              .join('');
            suggestionBox.classList.add('show');
          } catch (_) { /* silent */ }
        }, 250);
      });

      document.addEventListener('click', function (e) {
        if (!searchInput.contains(e.target) && !suggestionBox.contains(e.target)) {
          suggestionBox.classList.remove('show');
        }
      });
    }

    /* ── Active nav link highlight ─────────────────────────────── */
    const currentPath = window.location.pathname;
    document.querySelectorAll('.l3-nav a, .l1-nav a').forEach(link => {
      if (link.getAttribute('href') === currentPath) {
        link.style.fontWeight = '800';
        link.style.color      = 'var(--accent, #C0392B)';
      }
    });

    /* ── Utility: HTML escape ──────────────────────────────────── */
    function escapeHtml(str) {
      const map = { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' };
      return str.replace(/[&<>"']/g, m => map[m]);
    }


    /* ── Ticker — dynamic from /api/top-news ─────────────────── */
    (function() {
      var tickerWrap = document.querySelector('.ticker-wrap');
      var tickerText = document.getElementById('ticker-text');
      if (!tickerWrap || !tickerText) return;

      var speed = 0.5;
      var x = 0;
      var rafId = null;

      function startTicker() {
        x = tickerWrap.offsetWidth;
        if (rafId) cancelAnimationFrame(rafId);
        function run() {
          x -= speed;
          var textW = tickerText.offsetWidth;
          if (x < -textW) x = tickerWrap.offsetWidth;
          tickerText.style.transform = 'translateX(' + x + 'px) translateY(-50%)';
          rafId = requestAnimationFrame(run);
        }
        rafId = requestAnimationFrame(run);
      }

      function buildTickerContent(articles) {
        if (!articles || !articles.length) return null;
        // Build: TITLE  ●  TITLE  ●  TITLE ...
        return articles.map(function(a) {
          var cat = (a.category || a.tag || '').toUpperCase();
          var badge = cat ? '<span style="color:var(--accent);font-weight:700;margin-right:6px;">[' + cat + ']</span>' : '';
          var title = escapeHtml(a.title || '');
          var href = a.id ? '/article/' + a.id + (a.source === 'cyber_news' ? '?source=cyber_news' : a.source === 'world_news' ? '?source=world_news' : '') : '#';
          return '<a href="' + href + '" style="color:inherit;text-decoration:none;cursor:pointer;" onmouseover="this.style.color=\'var(--accent)\'" onmouseout="this.style.color=\'inherit\'">' + badge + title + '</a>';
        }).join('&nbsp;&nbsp;&nbsp;●&nbsp;&nbsp;&nbsp;');
      }

      // Fetch top-news and populate ticker
      fetch('/api/top-news?_=' + Date.now(), { cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          var hero = data.hero || [];
          var grid = data.grid || [];
          var all  = hero.concat(grid);
          if (all.length) {
            // Duplicate for seamless loop
            var html = buildTickerContent(all);
            tickerText.innerHTML = html + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' + html;
            var tw = document.getElementById('ticker-wrap'); if (tw) tw.style.visibility = 'visible';
          }
          startTicker();
        })
        .catch(function() {
          // Fallback: reveal and animate with empty content
          var tw = document.getElementById('ticker-wrap'); if (tw) tw.style.visibility = 'visible';
          // Fallback to default text and still animate
          startTicker();
        });
    })();
  })();

  /* ══════════ GLOBE FACTS — API-DRIVEN (Flask + Neon DB) ══════════
     The hardcoded FACTS object is removed.
     All facts are now fetched from:  GET /api/globe-facts?region=<region>&limit=5
  ════════════════════════════════════════════════════════════════ */

  /* Base URL of your Flask dev server. In production replace with '' (same origin). */
  var FLASK_BASE = '';

  /* ══════════ STATE ══════════ */
  var _mapState  = { india: true, world: true };
  var _activeTab = "india";

  /* renderFacts now calls the Flask API and is async */
  /* ── Globe Facts skeleton helper ── */
  var SK_SHIMMER = 'linear-gradient(90deg,rgba(255,255,255,.07) 25%,rgba(255,255,255,.13) 50%,rgba(255,255,255,.07) 75%)';
  var SK_SHIMMER_STYLE = 'background:' + SK_SHIMMER + ';background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;';

  function globeFactsSkeleton() {
    var html = '';
    for (var s = 0; s < 5; s++) {
      html +=
        '<div class="fact-card" style="pointer-events:none;">' +
          '<div class="fact-meta">' +
            '<span style="display:inline-block;width:56px;height:18px;' + SK_SHIMMER_STYLE + '"></span>' +
          '</div>' +
          '<div class="fact-title" style="margin-top:8px;">' +
            '<div style="height:11px;' + SK_SHIMMER_STYLE + 'margin-bottom:7px;"></div>' +
            '<div style="height:11px;' + SK_SHIMMER_STYLE + 'width:75%;"></div>' +
          '</div>' +
        '</div>';
    }
    return html;
  }

  function renderFacts(region) {
    var panel = document.getElementById("facts-panel");
    panel.innerHTML = globeFactsSkeleton();

    fetch(FLASK_BASE + "/api/globe-facts?region=" + region + "&limit=5")
      .then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function(facts) {
        if (!facts.length) {
          panel.innerHTML = "<div class='fact-card'>No facts found.</div>";
          return;
        }
        var html = "";
        for (var i = 0; i < facts.length; i++) {
          var f = facts[i];
          var label = f.tag === "defence" ? "Defence" : "Cyber";
          html += "<div class='fact-card'>";
          html += "<div class='fact-meta'><span class='fact-tag " + f.tag + "'>" + label + "</span></div>";
          html += "<div class='fact-title'>" + f.fact_text + "</div>";
          html += "</div>";
        }
        panel.innerHTML = html;
      })
      .catch(function(err) {
        panel.innerHTML = "<div class='fact-card' style='color:var(--accent);font-size:13px;'>Could not load facts. Make sure the Flask server is running.</div>";
        console.error("Globe facts API error:", err);
      });
  }

  function updateTabs() {
    var tabs = document.querySelectorAll(".region-tab");
    var both = _mapState.india && _mapState.world;
    for (var i = 0; i < tabs.length; i++) {
      var r = tabs[i].getAttribute("data-region");
      tabs[i].classList.remove("active-india", "active-world");
      if (both) {
        tabs[i].classList.add("active-" + r);
      } else if (r === _activeTab) {
        tabs[i].classList.add("active-" + _activeTab);
      }
    }
  }

  window.switchTab = function(region) {
    _activeTab = region;
    updateTabs();
    renderFacts(region);
  };

  function applyMapState() {
    var indiaG = document.getElementById("india-group");
    var worldG = document.getElementById("world-group");
    var pillI  = document.getElementById("pill-india");
    var pillW  = document.getElementById("pill-world");
    var tabsEl = document.getElementById("region-tabs");
    var s      = _mapState;

    indiaG.className.baseVal = s.india ? "selected" : "dimmed";
    worldG.className.baseVal = s.world ? "selected" : "dimmed";

    pillI.className = "map-pill" + (s.india ? " active-india" : "");
    pillW.className = "map-pill" + (s.world ? " active-world" : "");

    var soloLabel = document.getElementById("region-solo-label");
    if (s.india && s.world) {
      tabsEl.style.display = "flex";
      soloLabel.style.display = "none";
      renderFacts("both");
    } else if (s.india) {
      tabsEl.style.display = "none";
      soloLabel.style.display = "flex";
      soloLabel.innerHTML = "<div class=\"region-tab active-india\" data-region=\"india\">India</div>";
      _activeTab = "india";
      renderFacts("india");
    } else {
      tabsEl.style.display = "none";
      soloLabel.style.display = "flex";
      soloLabel.innerHTML = "<div class=\"region-tab active-world\" data-region=\"world\">World</div>";
      _activeTab = "world";
      renderFacts("world");
    }
    updateTabs();
  }

  window.toggleMap = function(target) {
    var s = _mapState;
    if (target === "india") {
      if (s.india && !s.world) return;
      s.india = !s.india;
    } else {
      if (s.world && !s.india) return;
      s.world = !s.world;
    }
    applyMapState();
  };

  /* Init */
  applyMapState();

  /* ══════════ VIEW ALL FACTS MODAL ══════════════════════════════ */
  (function initFactsModal() {
    var FACTS_PER_PAGE = 8;
    var _fmRegion   = 'both';
    var _fmPage     = 1;
    var _fmAllFacts = [];

    var overlay  = document.getElementById('facts-modal-overlay');
    var body     = document.getElementById('facts-modal-body');
    var prevBtn  = document.getElementById('fmp-prev');
    var nextBtn  = document.getElementById('fmp-next');
    var pagesEl  = document.getElementById('fmp-pages');
    var infoEl   = document.getElementById('fmp-info');
    var openBtn  = document.getElementById('facts-view-all-btn');
    var closeBtn = document.getElementById('facts-modal-close');

    function totalPages() {
      return Math.max(1, Math.ceil(_fmAllFacts.length / FACTS_PER_PAGE));
    }

    function renderModalFacts() {
      var start = (_fmPage - 1) * FACTS_PER_PAGE;
      var slice = _fmAllFacts.slice(start, start + FACTS_PER_PAGE);
      var html  = '';
      if (!slice.length) {
        html = '<div class="facts-modal-loading">No facts found for this filter.</div>';
      } else {
        for (var i = 0; i < slice.length; i++) {
          var f = slice[i];
          var tagLabel = f.tag === 'defence' ? 'Defence' : 'Cyber';
          var regionLabel = f.region === 'india' ? 'India' : 'World';
          html += '<div class="fm-fact-card">';
          html += '<div class="fm-fact-meta">';
          html += '<span class="fm-fact-region ' + f.region + '">' + regionLabel + '</span>';
          html += '<span class="fm-fact-tag ' + f.tag + '">' + tagLabel + '</span>';
          html += '</div>';
          html += '<div class="fm-fact-text">' + f.fact_text + '</div>';
          html += '</div>';
        }
      }
      body.innerHTML = html;
      body.scrollTop = 0;

      // Pagination info
      var total = _fmAllFacts.length;
      var tp    = totalPages();
      infoEl.textContent = total
        ? 'Showing ' + (start + 1) + '–' + Math.min(start + FACTS_PER_PAGE, total) + ' of ' + total + ' facts'
        : '';

      // Prev / Next buttons
      prevBtn.disabled = _fmPage <= 1;
      nextBtn.disabled = _fmPage >= tp;

      // Page dots
      var dotsHtml = '';
      var MAX_VISIBLE = 7;
      if (tp <= MAX_VISIBLE) {
        for (var p = 1; p <= tp; p++) {
          dotsHtml += '<button class="fmp-page-dot' + (p === _fmPage ? ' active' : '') + '" data-page="' + p + '">' + p + '</button>';
        }
      } else {
        // Always show first, last and neighbours of current
        var pages = [1];
        var lo = Math.max(2, _fmPage - 1);
        var hi = Math.min(tp - 1, _fmPage + 1);
        if (lo > 2) pages.push('...');
        for (var x = lo; x <= hi; x++) pages.push(x);
        if (hi < tp - 1) pages.push('...');
        pages.push(tp);
        for (var j = 0; j < pages.length; j++) {
          if (pages[j] === '...') {
            dotsHtml += '<span class="fmp-ellipsis">&hellip;</span>';
          } else {
            var pg = pages[j];
            dotsHtml += '<button class="fmp-page-dot' + (pg === _fmPage ? ' active' : '') + '" data-page="' + pg + '">' + pg + '</button>';
          }
        }
      }
      pagesEl.innerHTML = dotsHtml;

      // Attach page-dot click listeners
      var dots = pagesEl.querySelectorAll('.fmp-page-dot');
      for (var d = 0; d < dots.length; d++) {
        dots[d].addEventListener('click', function() {
          goToPage(parseInt(this.getAttribute('data-page')));
        });
      }
    }

    function goToPage(page) {
      _fmPage = Math.max(1, Math.min(page, totalPages()));
      renderModalFacts();
    }

    function loadAllFacts(region) {
      body.innerHTML = '<div class="facts-modal-loading">Loading facts&hellip;</div>';
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      pagesEl.innerHTML = '';
      infoEl.textContent = '';

      fetch(FLASK_BASE + '/api/globe-facts?region=' + region + '&limit=100')
        .then(function(res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function(facts) {
          _fmAllFacts = facts;
          _fmPage     = 1;
          renderModalFacts();
        })
        .catch(function() {
          body.innerHTML = '<div class="facts-modal-loading" style="color:var(--accent);">Could not load facts. Make sure the server is running.</div>';
        });
    }

    function openModal() {
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      loadAllFacts(_fmRegion);
    }

    function closeModal() {
      overlay.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    // Open button
    if (openBtn) {
      openBtn.addEventListener('click', function(e) {
        e.preventDefault();
        openModal();
      });
    }

    // Close button
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    // Click outside to close
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeModal();
    });

    // ESC to close
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeModal();
    });

    // Prev / Next
    prevBtn.addEventListener('click', function() { goToPage(_fmPage - 1); });
    nextBtn.addEventListener('click', function() { goToPage(_fmPage + 1); });

    // Region filter buttons
    var filterBtns = document.querySelectorAll('.fmf-btn');
    for (var fb = 0; fb < filterBtns.length; fb++) {
      filterBtns[fb].addEventListener('click', function() {
        for (var k = 0; k < filterBtns.length; k++) filterBtns[k].classList.remove('active');
        this.classList.add('active');
        _fmRegion = this.getAttribute('data-region');
        loadAllFacts(_fmRegion);
      });
    }
  })();

  /* ── Top News — Dynamic Fetch ──────────────────────────────── */
  (function loadTopNews() {
    var TN_FLASK = '';
    var BLANK = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

    var CAT_LABEL = {
      army: 'Army', navy: 'Navy', airforce: 'Air Force',
      drdo: 'DRDO', cyber: 'Cyber', world: 'World'
    };

    var TN_SK = 'background:linear-gradient(90deg,#d8d8d8 25%,#e8e8e8 50%,#d8d8d8 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;';
    var TN_SK_DARK = 'background:linear-gradient(90deg,rgba(255,255,255,.15) 25%,rgba(255,255,255,.25) 50%,rgba(255,255,255,.15) 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;';

    function showSkeletons() {
      // Hero placeholders — shimmer overlays
      var heroEl = document.getElementById('tn-hero');
      heroEl.style.display = '';
      heroEl.classList.remove('single-hero');
      ['tn-hero-1', 'tn-hero-2'].forEach(function(id) {
        var card = document.getElementById(id);
        card.style.display = '';
        card.style.cursor = 'default';
        card.style.background = '';
        card.onclick = null;
        var img = document.getElementById(id + '-img');
        img.src = BLANK;
        img.style.filter = 'brightness(0.4)';
        // Keep overlay so dark gradient remains
        var overlay = card.querySelector('.card-overlay');
        if (overlay) overlay.removeAttribute('style');
        // Remove any card-body override — use default CSS positioning
        var cardBody = card.querySelector('.card-body');
        if (cardBody) cardBody.removeAttribute('style');
        // Shimmer badge — dark shimmer visible on dark card
        var badge = document.getElementById(id + '-badge');
        badge.textContent = '';
        badge.style.cssText = 'display:inline-block;width:60px;height:16px;border-radius:3px;' + TN_SK_DARK;
        // Shimmer title lines — 3 lines, dark shimmer
        var titleEl = document.getElementById(id + '-title');
        titleEl.innerHTML =
          '<div style="height:14px;border-radius:3px;margin-bottom:8px;' + TN_SK_DARK + '"></div>' +
          '<div style="height:14px;border-radius:3px;width:85%;margin-bottom:8px;' + TN_SK_DARK + '"></div>' +
          '<div style="height:14px;border-radius:3px;width:65%;' + TN_SK_DARK + '"></div>';
        // Shimmer meta
        var metaEl = document.getElementById(id + '-meta');
        metaEl.innerHTML = '<div style="height:10px;border-radius:3px;width:45%;margin-top:10px;' + TN_SK_DARK + '"></div>';
      });
      // Grid placeholder — shimmer cards
      var grid = document.getElementById('top-news-grid');
      grid.innerHTML = '';
      grid.closest('.top-news-grid-wrap').style.display = '';
      for (var i = 0; i < 6; i++) {
        grid.innerHTML +=
          '<div class="news-card-small" style="pointer-events:none;">' +
            '<div style="height:120px;' + TN_SK + 'border-radius:4px 4px 0 0;"></div>' +
            '<div class="card-content">' +
              '<div style="height:11px;border-radius:3px;margin-bottom:7px;' + TN_SK + '"></div>' +
              '<div style="height:11px;border-radius:3px;width:75%;margin-bottom:7px;' + TN_SK + '"></div>' +
              '<div style="height:9px;border-radius:3px;width:45%;' + TN_SK + '"></div>' +
            '</div>' +
          '</div>';
      }
    }

    function clearHeroSkeleton(num) {
      var card = document.getElementById('tn-hero-' + num);
      if (card) {
        card.style.background = '';
        var overlay = card.querySelector('.card-overlay');
        if (overlay) overlay.removeAttribute('style');
        var cardBody = card.querySelector('.card-body');
        if (cardBody) cardBody.removeAttribute('style');
      }
      var img = document.getElementById('tn-hero-' + num + '-img');
      if (img) { img.removeAttribute('style'); }
      var badge = document.getElementById('tn-hero-' + num + '-badge');
      if (badge) { badge.textContent = ''; badge.removeAttribute('style'); }
      var titleEl = document.getElementById('tn-hero-' + num + '-title');
      if (titleEl) titleEl.textContent = '';
      var metaEl = document.getElementById('tn-hero-' + num + '-meta');
      if (metaEl) metaEl.textContent = '';
    }

    function fillHeroCard(num, article) {
      var card = document.getElementById('tn-hero-' + num);
      if (!article) { card.style.display = 'none'; return; }
      clearHeroSkeleton(num);  // reset shimmer styles before filling
      card.style.display = '';
      card.style.cursor = 'pointer';
      var articleUrl = '/article/' + article.id;
      if      (article.source === 'world_news') articleUrl += '?source=world_news';
      else if (article.source === 'cyber_news') articleUrl += '?source=cyber_news';
      card.onclick = function() { if (article.id) window.location.href = articleUrl; };
      document.getElementById('tn-hero-' + num + '-img').src = article.image_url || BLANK;
      document.getElementById('tn-hero-' + num + '-badge').textContent = CAT_LABEL[article.category] || article.tag || 'Defence';
      document.getElementById('tn-hero-' + num + '-title').textContent = article.title || '';
      document.getElementById('tn-hero-' + num + '-meta').textContent = article.pub_date || '';
    }

    function buildGridCard(article) {
      var div = document.createElement('div');
      div.className = 'news-card-small';
      if (article.id) div.style.cursor = 'pointer';
      // Route to correct article API based on source table
      var gridArticleUrl = '/article/' + article.id;
      if      (article.source === 'world_news')  gridArticleUrl += '?source=world_news';
      else if (article.source === 'cyber_news')  gridArticleUrl += '?source=cyber_news';
      div.onclick = function() { if (article.id) window.location.href = gridArticleUrl; };
      div.innerHTML =
        '<img class="card-img" src="' + (article.image_url || BLANK) + '" alt="">' +
        '<div class="card-content">' +
          '<div class="card-title">' + (article.title || '') + '</div>' +
          '<div class="card-meta">' + (article.pub_date || '') + '</div>' +
        '</div>';
      return div;
    }

    showSkeletons();

    fetch(TN_FLASK + '/api/top-news?_=' + Date.now(), { cache: 'no-store' })
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(data) {
        var hero = data.hero || [];
        var grid = data.grid || [];

        fillHeroCard(1, hero[0] || null);
        fillHeroCard(2, hero[1] || null);

        // Adjust hero grid columns based on how many hero cards we have
        var heroEl = document.getElementById('tn-hero');
        if (hero.length <= 1) {
          heroEl.classList.add('single-hero');
        } else {
          heroEl.classList.remove('single-hero');
        }

        var gridEl = document.getElementById('top-news-grid');
        gridEl.innerHTML = '';

        // Hide hero section entirely if no hero articles
        var heroEl = document.getElementById('tn-hero');
        if (hero.length === 0) {
          heroEl.style.display = 'none';
        } else {
          heroEl.style.display = '';
        }

        if (grid.length === 0 && hero.length === 0) {
          gridEl.closest('.top-news-grid-wrap').style.display = 'none';
          gridEl.innerHTML = '<div style="padding:24px;color:#999;font-size:14px;">No featured articles yet. Mark articles as featured in the admin panel.</div>';
          return;
        }

        // Hide scroll row if no grid articles
        if (grid.length === 0) {
          gridEl.closest('.top-news-grid-wrap').style.display = 'none';
          return;
        }
        gridEl.closest('.top-news-grid-wrap').style.display = '';
        grid.forEach(function(article) {
          gridEl.appendChild(buildGridCard(article));
        });

        // Re-run scroll button state after grid is filled
        if (typeof updateScrollBtns === 'function') updateScrollBtns();
      })
      .catch(function(err) {
        console.warn('Top News fetch failed:', err);
        // Hide skeleton hero cards on error
        document.getElementById('tn-hero-1').style.display = 'none';
        document.getElementById('tn-hero-2').style.display = 'none';
        document.getElementById('top-news-grid').innerHTML =
          '<div style="padding:24px;color:#c0392b;font-size:14px;">Could not load top news. Is Flask running?</div>';
      });
  })();

  /* ── Top News Grid Scroll ──────────────────────────────── */
  var grid = document.getElementById('top-news-grid');
  var btnPrev = document.getElementById('grid-prev');
  var btnNext = document.getElementById('grid-next');
  var scrollAmount = 280;

  function updateScrollBtns() {
    if (!grid) return;
    btnPrev.style.opacity = grid.scrollLeft <= 0 ? '0.3' : '1';
    btnPrev.style.pointerEvents = grid.scrollLeft <= 0 ? 'none' : 'auto';
    btnNext.style.opacity = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4 ? '0.3' : '1';
    btnNext.style.pointerEvents = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4 ? 'none' : 'auto';
  }

  if (grid && btnPrev && btnNext) {
    function getCardWidth() {
      var card = grid.querySelector('.news-card-small');
      if (!card) return 280;
      var style = window.getComputedStyle(grid);
      var gap = parseFloat(style.gap) || 16;
      return card.offsetWidth + gap;
    }

    btnPrev.addEventListener('click', function() {
      grid.scrollBy({ left: -getCardWidth(), behavior: 'smooth' });
    });
    btnNext.addEventListener('click', function() {
      grid.scrollBy({ left: getCardWidth(), behavior: 'smooth' });
    });
    grid.addEventListener('scroll', updateScrollBtns);
    updateScrollBtns();

    document.addEventListener('keydown', function(e) {
      var rect = grid.getBoundingClientRect();
      var inView = rect.top < window.innerHeight && rect.bottom > 0;
      if (!inView) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        grid.scrollBy({ left: getCardWidth(), behavior: 'smooth' });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        grid.scrollBy({ left: -getCardWidth(), behavior: 'smooth' });
      }
    });
  }

  /* ── Photo Strip — load from DB via Flask ───────────────── */
  (function loadPhotoStrip() {
    var FLASK = '';
    var track = document.getElementById('photoStripTrack');
    if (!track) return;

    // ── Show skeleton placeholders immediately ──
    var SKELETON_COUNT = 8;
    var BLANK_SVG = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22200%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23262626%22%2F%3E%3C%2Fsvg%3E';
    var skeletonHTML = '';
    for (var s = 0; s < SKELETON_COUNT; s++) {
      skeletonHTML +=
        '<div class="photo-strip-item">' +
          '<img src="' + BLANK_SVG + '" alt="" style="opacity:0.4;">' +
          '<div class="strip-hover-overlay" style="opacity:1;background:linear-gradient(to top,rgba(0,0,0,.5) 0%,transparent 100%);">' +
            '<div class="strip-hover-title" style="background:#333;border-radius:3px;color:transparent;width:80%;height:14px;margin-bottom:6px;">&nbsp;</div>' +
            '<div style="background:#333;border-radius:3px;width:40%;height:10px;">&nbsp;</div>' +
          '</div>' +
        '</div>';
    }
    // Duplicate for loop
    track.innerHTML = skeletonHTML + skeletonHTML;
    track.style.animationDuration = (SKELETON_COUNT * 2 * 4) + 's';

    function makeItem(item) {
      var div = document.createElement('div');
      div.className = 'photo-strip-item';
      div.dataset.title    = item.title;
      div.dataset.category = item.category;
      div.dataset.date     = item.pub_date;
      div.dataset.desc     = item.description;
      div.setAttribute('onclick', 'openStripModal(this)');
      div.innerHTML =
        '<img src="' + (item.image_url || BLANK_IMG) + '" alt="' + item.title + '" onerror="this.src=\'' + BLANK_IMG + '\'">' +
        '<div class="strip-hover-overlay">' +
          '<span class="strip-hover-badge">' + item.category + '</span>' +
          '<div class="strip-hover-title">' + item.title + '</div>' +
          '<div class="strip-hover-meta">' +
            '<span class="strip-hover-date">' + item.pub_date + '</span>' +
            '<span class="strip-hover-readmore">Read More →</span>' +
          '</div>' +
        '</div>';
      return div;
    }

    fetch(FLASK + '/api/photo-strip')
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(items) {
        if (!items || !items.length) return; // keep skeletons visible
        track.innerHTML = '';
        // Set 1
        items.forEach(function(item) { track.appendChild(makeItem(item)); });
        // Set 2 — duplicate for seamless infinite scroll loop
        items.forEach(function(item) { track.appendChild(makeItem(item)); });
        // Recalculate animation duration based on actual item count
        var totalItems = items.length * 2;
        var duration   = totalItems * 4; // ~4s per card
        track.style.animationDuration = duration + 's';
      })
      .catch(function(err) {
        console.warn('Photo strip: could not reach Flask server.', err);
        // Skeletons remain visible — strip still looks good
      });
  })();

  /* ── Photo Strip Modal ──────────────────────────────────── */
  window.openStripModal = function(el) {
    var overlay = document.getElementById('stripModalOverlay');
    document.getElementById('stripModalImg').src      = el.querySelector('img').src;
    document.getElementById('stripModalImg').alt      = el.dataset.title;
    document.getElementById('stripModalTitle').textContent    = el.dataset.title;
    document.getElementById('stripModalCategory').textContent = el.dataset.category;
    document.getElementById('stripModalDate').textContent     = el.dataset.date;
    document.getElementById('stripModalDesc').textContent     = el.dataset.desc;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  window.closeStripModal = function() {
    document.getElementById('stripModalOverlay').classList.remove('open');
    document.body.style.overflow = '';
  };

  /* ── All The News Tabs — live from Flask/DB ─────────────── */
  var ATN_FLASK = '';
  var ATN_CACHE = {};          // simple in-memory cache per tab
  var ATN_CURRENT_TAB = 'latest';

  var CAT_LABEL = {
    army: 'Indian Army', navy: 'Indian Navy',
    airforce: 'Indian Airforce', drdo: 'DRDO', cyber: 'Cyber', world: 'World'
  };

  var ATN_SK = 'background:linear-gradient(90deg,#d8d8d8 25%,#e8e8e8 50%,#d8d8d8 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;';
  var ATN_BLANK = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

  function atnSkeleton() {
    // Hero cards — shimmer overlays on image + text fields
    var heroEl = document.getElementById('atn-hero');
    heroEl.style.display = '';
    heroEl.querySelectorAll('.atn-hero-card').forEach(function(card) {
      card.style.display = '';
      card.style.cursor = 'default';
      card.onclick = null;
      var img = card.querySelector('img');
      img.src = ATN_BLANK;
      img.style.filter = 'brightness(0.5)';
      var dateEl = card.querySelector('.atn-date');
      dateEl.innerHTML = '<div style="height:10px;width:100px;border-radius:3px;' + ATN_SK + '"></div>';
      var titleEl = card.querySelector('.atn-hero-title');
      titleEl.innerHTML =
        '<div style="height:14px;border-radius:3px;margin-bottom:8px;' + ATN_SK + '"></div>' +
        '<div style="height:14px;border-radius:3px;width:85%;margin-bottom:8px;' + ATN_SK + '"></div>' +
        '<div style="height:14px;border-radius:3px;width:65%;' + ATN_SK + '"></div>';
      var bylineEl = card.querySelector('.atn-byline');
      bylineEl.innerHTML = '<div style="height:10px;width:120px;border-radius:3px;margin-top:8px;' + ATN_SK + '"></div>';
    });
    // List — shimmer rows (4 rows x 2 cards)
    var listSkel = '';
    for (var s = 0; s < 4; s++) {
      listSkel +=
        '<div class="atn-list-row">' +
          '<div class="atn-list-card" style="pointer-events:none;">' +
            '<div style="height:80px;' + ATN_SK + 'border-radius:4px 4px 0 0;"></div>' +
            '<div class="atn-list-body">' +
              '<div style="height:9px;width:70px;border-radius:3px;margin-bottom:7px;' + ATN_SK + '"></div>' +
              '<div style="height:11px;border-radius:3px;margin-bottom:6px;' + ATN_SK + '"></div>' +
              '<div style="height:11px;border-radius:3px;width:80%;margin-bottom:6px;' + ATN_SK + '"></div>' +
              '<div style="height:9px;width:60px;border-radius:3px;' + ATN_SK + '"></div>' +
            '</div>' +
          '</div>' +
          '<div class="atn-list-card" style="pointer-events:none;">' +
            '<div style="height:80px;' + ATN_SK + 'border-radius:4px 4px 0 0;"></div>' +
            '<div class="atn-list-body">' +
              '<div style="height:9px;width:70px;border-radius:3px;margin-bottom:7px;' + ATN_SK + '"></div>' +
              '<div style="height:11px;border-radius:3px;margin-bottom:6px;' + ATN_SK + '"></div>' +
              '<div style="height:11px;border-radius:3px;width:75%;margin-bottom:6px;' + ATN_SK + '"></div>' +
              '<div style="height:9px;width:60px;border-radius:3px;' + ATN_SK + '"></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }
    document.getElementById('atn-list').innerHTML = listSkel;
    document.getElementById('atn-view-all-wrap').style.display = 'none';
  }
  function renderATN(tab) {
    if (ATN_CACHE[tab]) { applyATN(ATN_CACHE[tab]); return; }
    atnSkeleton();
    var atnUrl = (tab === 'cyber')
      ? ATN_FLASK + '/api/cyber'
      : ATN_FLASK + '/api/indian-defence?tab=' + tab;
    fetch(atnUrl)
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(data) {
        ATN_CACHE[tab] = data;
        applyATN(data);
      })
      .catch(function(err) {
        console.warn('ATN fetch failed:', err);
        document.getElementById('atn-list').innerHTML =
          '<div style="padding:32px;text-align:center;color:#c0392b;font-size:14px;">Could not load articles. Is Flask running?</div>';
      });
  }

  var BLANK_IMG = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

  function clearHeroCard(card) {
    var img = card.querySelector('img');
    img.src = BLANK_IMG;
    img.style.filter = '';
    card.querySelector('.atn-date').textContent = '';
    card.querySelector('.atn-hero-title').textContent = '';
    card.querySelector('.atn-byline').innerHTML = '';
    card.style.display = 'none';
    card.style.cursor = '';
    card.onclick = null;
  }

  function fillHeroCard(card, article) {
    card.querySelector('img').src = article.image_url || BLANK_IMG;
    card.querySelector('img').style.filter = '';
    card.querySelector('.atn-date').textContent = article.pub_date || '';
    card.querySelector('.atn-hero-title').textContent = article.title || '';
    card.querySelector('.atn-byline').innerHTML = article.author ? 'By <strong>' + article.author + '</strong>' : '';
    card.style.display = '';
    if (article.id) {
      card.style.cursor = 'pointer';
      card.onclick = function() { window.location.href = '/article/' + article.id; };
    }
  }

  function applyATN(data) {
    var hero = data.hero || [];

    // Exclude hero articles from list so they don't repeat below the big cards
    var heroIds = {};
    hero.forEach(function(a) { if (a.id) heroIds[a.id] = true; });
    var list = (data.list || []).filter(function(a) { return !heroIds[a.id]; });

    // ── Hero cards — always reset both first, then fill what we have ──
    var heroEl = document.getElementById('atn-hero');
    var card1 = heroEl.querySelector('.atn-hero-card:first-child');
    var card2 = heroEl.querySelector('.atn-hero-card:last-child');
    clearHeroCard(card1);
    clearHeroCard(card2);

    if (hero.length === 0) {
      // No articles at all for this tab
      heroEl.style.display = 'none';
    } else {
      heroEl.style.display = '';
      fillHeroCard(card1, hero[0]);
      if (hero[1]) fillHeroCard(card2, hero[1]);
    }

    // ── List cards (show max 3 rows = 6 articles) ──
    var MAX_ROWS = 3;
    var visible = list.slice(0, MAX_ROWS * 2);   // 6 articles max
    var hasMore = list.length > MAX_ROWS * 2;

    var rows = '';
    for (var i = 0; i < visible.length; i += 2) {
      rows += '<div class="atn-list-row">';
      for (var j = i; j < Math.min(i + 2, visible.length); j++) {
        var a = visible[j];
        var catLabel = CAT_LABEL[a.category] || 'Defence';
        rows += '<div class="atn-list-card"' + (a.id ? ' onclick="window.location.href=\'/article/' + a.id + '\'" style="cursor:pointer"' : '') + '>';
        rows += '<img src="' + (a.image_url || BLANK_IMG) + '" onerror="this.src=\'' + BLANK_IMG + '\'" alt="">';
        rows += '<div class="atn-list-body">';
        rows += '<div class="atn-list-category">' + catLabel + '</div>';
        rows += '<div class="atn-list-title">' + a.title + '</div>';
        rows += '<div class="atn-list-date">' + (a.pub_date || '') + '</div>';
        rows += '</div></div>';
      }
      rows += '</div>';
    }
    if (!rows) rows = '<div style="padding:32px;text-align:center;color:#999;font-size:14px;">No articles found.</div>';
    document.getElementById('atn-list').innerHTML = rows;

    // ── View All button ── always visible on every tab
    var tab = ATN_CURRENT_TAB;
    var catSlug = tab === 'latest' ? 'indian-defence' : 'indian-defence/' + tab;
    var btn = document.getElementById('atn-view-all-btn');
    var wrap = document.getElementById('atn-view-all-wrap');
    btn.href = '/category/' + catSlug;
    wrap.style.display = 'block';
  }

  /* ══════════ VIDEO SECTION — YouTube via Flask Proxy ══════════
   *
   * Videos are loaded from your Flask backend (/api/videos),
   * which keeps your YouTube API key safely server-side.
   *
   * HOW TO CONFIGURE:
   *  1. Add  YOUTUBE_API_KEY=<your key>  to your .env
   *  2. Set YT_SOURCE and YT_ID below:
   *     • Channel uploads → YT_SOURCE = 'channel',  YT_ID = 'UCxxxxxx'
   *     • Playlist        → YT_SOURCE = 'playlist', YT_ID = 'PLxxxxxx'
   *  3. Optionally change VIDEO_COUNT (sidebar gets first 5, bottom row next 3)
   * ──────────────────────────────────────────────────────── */

  var YT_SOURCE   = 'channel';          // 'channel' | 'playlist'
  var YT_ID       = 'UCD61qQ9fo4kBqXqUTZYkfbA';  // ← replace with your channel or playlist ID
  var VIDEO_COUNT = 20;  // fetch up to 20; sidebar shows 10, bottom row = top-3 by views
  var HF_FLASK    = '';  // same as other sections

  /* ── helpers ── */
  var PLAY_ICON = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';

  /* ── fetch video list from Flask proxy ── */
  function fetchYTVideos(callback) {
    var url = HF_FLASK + '/api/videos'
      + '?source=' + encodeURIComponent(YT_SOURCE)
      + '&id='     + encodeURIComponent(YT_ID)
      + '&max='    + VIDEO_COUNT;

    fetch(url)
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (data.error) { console.warn('[HimFrontier] Video API error:', data.error); callback([]); return; }
        callback(Array.isArray(data) ? data : []);
      })
      .catch(function(err) {
        console.warn('[HimFrontier] Could not reach /api/videos:', err);
        callback([]);
      });
  }

  /* ── render functions ── */

  /* Update the featured player */
  function setFeatured(v, isFirst) {
    document.getElementById('main-video-frame').src =
      'https://www.youtube.com/embed/' + v.id
      + (isFirst ? '?rel=0&modestbranding=1' : '?autoplay=1&rel=0&modestbranding=1');
    document.getElementById('featured-title').textContent = v.title;
    document.getElementById('featured-desc').textContent  = v.desc.slice(0, 220) + (v.desc.length > 220 ? '…' : '');
    document.getElementById('featured-badge-text').textContent = v.badge;
  }

  /* Build sidebar playlist items (up to 10, scrollable) */
  function renderPlaylist(videos) {
    var container = document.getElementById('video-playlist-container');
    container.innerHTML = '';
    var sidebarVideos = videos.slice(0, 10);   /* up to 10 in sidebar */
    sidebarVideos.forEach(function(v, idx) {
      var item = document.createElement('div');
      item.className = 'video-playlist-item' + (idx === 0 ? ' active' : '');
      item.dataset.videoId = v.id;
      item.dataset.title   = v.title;
      item.dataset.desc    = v.desc;
      item.dataset.badge   = v.badge;
      item.dataset.duration = v.duration;
      item.onclick = function() { switchVideo(item); };
      item.innerHTML =
        '<div class="video-thumb-wrap">'
          + '<img src="' + v.thumb + '" alt="' + v.title.replace(/"/g,'') + '" loading="lazy">'
          + '<div class="video-thumb-play">' + PLAY_ICON + '</div>'
        + '</div>'
        + '<div class="video-item-info">'
          + '<div class="video-item-badge">' + v.badge + '</div>'
          + '<div class="video-item-title">' + v.title + '</div>'
          + '<div class="video-item-duration">' + (idx === 0 ? '▶ Playing now' : v.duration) + '</div>'
        + '</div>';
      container.appendChild(item);
    });
  }

  /* Build bottom row: top 3 videos by view count */
  function renderMoreRow(videos) {
    var row = document.getElementById('video-more-row');
    if (!row) return;
    /* Sort a copy by view_count descending, pick top 3 */
    var byViews = videos.slice().sort(function(a, b) {
      return (b.view_count || 0) - (a.view_count || 0);
    });
    var moreVideos = byViews.slice(0, 3);
    var label = document.getElementById('video-more-label');
    if (!moreVideos.length) { row.style.display = 'none'; if (label) label.style.display = 'none'; return; }
    if (label) label.style.display = 'flex';
    row.innerHTML = '';
    moreVideos.forEach(function(v, rank) {
      var card = document.createElement('div');
      card.className = 'video-more-card';
      card.dataset.videoId = v.id;
      card.dataset.title   = v.title;
      card.dataset.desc    = v.desc;
      card.dataset.badge   = v.badge;
      var viewStr = v.view_count ? formatViews(v.view_count) + ' views' : v.date;
      var rankLabels = ['🔥 #1 Most Viewed', '🔥 #2 Most Viewed', '🔥 #3 Most Viewed'];
      card.innerHTML =
        '<div class="video-more-thumb">'
          + '<img src="' + v.thumb + '" alt="" loading="lazy">'
          + '<div class="video-more-play">' + PLAY_ICON + '</div>'
          + '<div class="video-more-rank-badge">' + rankLabels[rank] + '</div>'
        + '</div>'
        + '<div class="video-more-body">'
          + '<div class="video-more-badge">' + v.badge + '</div>'
          + '<div class="video-more-title">' + v.title + '</div>'
          + '<div class="video-more-meta">'
            + '<span>' + v.duration + '</span>'
            + '<span class="video-more-dot">●</span>'
            + '<span>' + viewStr + '</span>'
          + '</div>'
        + '</div>';
      card.addEventListener('click', function() {
        switchVideoById(
          card.dataset.videoId,
          card.dataset.title,
          card.dataset.desc,
          card.dataset.badge
        );
      });
      row.appendChild(card);
    });
  }

  function formatViews(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000)    return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return n.toString();
  }

  /* ── init ── */
  function initVideoSection() {
    fetchYTVideos(onVideos);
  }

  function onVideos(videos) {
    if (!videos.length) {
      document.getElementById('video-playlist-container').innerHTML =
        '<div style="padding:24px;color:#999;font-size:13px;text-align:center;">Could not load videos.<br>Check your YOUTUBE_API_KEY &amp; YT_ID in .env / Final.html.</div>';
      return;
    }
    setFeatured(videos[0], true);
    renderPlaylist(videos);
    renderMoreRow(videos);
    // Sync sidebar height now that content is rendered
    setTimeout(syncSidebarHeight, 50);
  }

  /* ── public controls (same API as before) ── */
  window.switchVideo = function(item) {
    document.querySelectorAll('.video-playlist-item').forEach(function(el) {
      el.classList.remove('active');
      var dur = el.querySelector('.video-item-duration');
      if (dur && dur.textContent === '▶ Playing now')
        dur.textContent = el.dataset.duration || '–:––';
    });
    item.classList.add('active');
    var dur = item.querySelector('.video-item-duration');
    if (dur) dur.textContent = '▶ Playing now';
    setFeatured({ id: item.dataset.videoId, title: item.dataset.title,
                  desc: item.dataset.desc, badge: item.dataset.badge }, false);
  };

  window.switchVideoById = function(videoId, title, desc, badge) {
    setFeatured({ id: videoId, title: title, desc: desc, badge: badge }, false);
    document.querySelectorAll('.video-playlist-item').forEach(function(el) {
      el.classList.remove('active');
    });
    document.getElementById('video-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ── Sync sidebar height to featured column ── */
  function syncSidebarHeight() {
    var featured = document.querySelector('.video-featured');
    var sidebar  = document.querySelector('.video-sidebar');
    if (!featured || !sidebar) return;
    // Only apply on desktop — sidebar is a horizontal strip on mobile/tablet
    if (window.innerWidth > 900) {
      sidebar.style.height = featured.offsetHeight + 'px';
    } else {
      sidebar.style.height = '';  /* let CSS control height on mobile */
    }
  }
  window.addEventListener('resize', syncSidebarHeight);
  // Run after fonts/images settle
  window.addEventListener('load', syncSidebarHeight);

  /* kick off */
  if (YT_ID !== 'YOUR_CHANNEL_ID') {
    initVideoSection();
  } else {
    /* Dev notice if ID not yet configured */
    document.getElementById('video-playlist-container').innerHTML =
      '<div style="padding:20px 14px;color:#aaa;font-size:12px;line-height:1.6;">'
      + '⚙ Set <code>YT_ID</code> to your channel or playlist ID, '
      + 'and add <code>YOUTUBE_API_KEY</code> to your <code>.env</code> to load live videos.</div>';
  }

  /* ── World News Section ──────────────────────────────────── */
  /* ── World News — live from Flask/DB ────────────────────── */
  var WN_FLASK = '';
  var WN_TRENDING = [];
  var WN_LATEST   = [];
  var wnTrendPage = 0;
  var wnLatestPage = 0;
  var WN_TREND_PER_PAGE  = 2;
  var WN_LATEST_PER_PAGE = 5;

  var clockSVG = '<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm0 14.5a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13zm.75-10.25a.75.75 0 0 0-1.5 0v4c0 .199.079.39.22.53l2.5 2.5a.75.75 0 1 0 1.06-1.06L8.75 7.94V4.25z"/></svg>';

  function renderWNTrending() {
    var stack = document.getElementById('wn-trending-stack');
    if (!stack) return;
    if (!WN_TRENDING.length) {
      stack.innerHTML = '<div style="padding:32px;text-align:center;color:#999;font-size:14px;">No trending articles found.</div>';
      stack.classList.remove('wn-single');
      return;
    }
    var start = wnTrendPage * WN_TREND_PER_PAGE;
    var items = WN_TRENDING.slice(start, start + WN_TREND_PER_PAGE);

    // Toggle layout class: single = full-height, two = top + bottom row
    if (items.length === 1) {
      stack.classList.add('wn-single');
      stack.style.gridTemplateRows = '1fr';
    } else {
      stack.classList.remove('wn-single');
      stack.style.gridTemplateRows = '1fr 1fr';
    }

    stack.innerHTML = items.map(function(item) {
      var click = item.id ? ' onclick="window.location.href=\'/article/' + item.id + '?source=world_news\'" style="cursor:pointer"' : '';
      return '<div class="wn-trending-card"' + click + '>' +
        '<img src="' + (item.image_url || BLANK) + '" onerror="this.src=\'' + BLANK + '\'" alt="">' +
        '<div class="wn-trending-overlay"></div>' +
        '<div class="wn-trending-body">' +
          '<div class="wn-trending-date">' + clockSVG + (item.pub_date || '') + '</div>' +
          '<div class="wn-trending-title">' + item.title + '</div>' +
        '</div></div>';
    }).join('');
  }

  function renderWNLatest() {
    var list = document.getElementById('wn-latest-list');
    if (!list) return;
    list.style.cssText = '';
    if (!WN_LATEST.length) {
      list.innerHTML = '<div style="padding:32px;text-align:center;color:#999;font-size:14px;">No latest articles found.</div>';
      return;
    }
    var start = wnLatestPage * WN_LATEST_PER_PAGE;
    var items = WN_LATEST.slice(start, start + WN_LATEST_PER_PAGE);
    list.innerHTML = items.map(function(item) {
      var click = item.id ? ' onclick="window.location.href=\'/article/' + item.id + '?source=world_news\'" style="cursor:pointer"' : '';
      return '<div class="wn-latest-item"' + click + '>' +
        '<img class="wn-latest-img" src="' + (item.image_url || BLANK) + '" onerror="this.src=\'' + BLANK + '\'" alt="">' +
        '<div class="wn-latest-body">' +
          '<div class="wn-latest-date">' + clockSVG + (item.pub_date || '') + '</div>' +
          '<div class="wn-latest-title">' + item.title + '</div>' +
        '</div></div>';
    }).join('');
  }

  function updateWNPaginationBtns() {
    var wnTrendPages  = Math.ceil(WN_TRENDING.length / WN_TREND_PER_PAGE)  || 1;
    var wnLatestPages = Math.ceil(WN_LATEST.length   / WN_LATEST_PER_PAGE) || 1;

    var tPrev = document.getElementById('wn-trend-prev');
    var tNext = document.getElementById('wn-trend-next');
    var lPrev = document.getElementById('wn-latest-prev');
    var lNext = document.getElementById('wn-latest-next');

    function updateWNTrendBtns() {
      if (tPrev) { tPrev.disabled = wnTrendPage <= 0; tPrev.style.opacity = wnTrendPage <= 0 ? '0.3' : '1'; tPrev.style.cursor = wnTrendPage <= 0 ? 'default' : 'pointer'; }
      if (tNext) { tNext.disabled = wnTrendPage >= wnTrendPages - 1; tNext.style.opacity = wnTrendPage >= wnTrendPages - 1 ? '0.3' : '1'; tNext.style.cursor = wnTrendPage >= wnTrendPages - 1 ? 'default' : 'pointer'; }
    }
    function updateWNLatestBtns() {
      if (lPrev) { lPrev.disabled = wnLatestPage <= 0; lPrev.style.opacity = wnLatestPage <= 0 ? '0.3' : '1'; lPrev.style.cursor = wnLatestPage <= 0 ? 'default' : 'pointer'; }
      if (lNext) { lNext.disabled = wnLatestPage >= wnLatestPages - 1; lNext.style.opacity = wnLatestPage >= wnLatestPages - 1 ? '0.3' : '1'; lNext.style.cursor = wnLatestPage >= wnLatestPages - 1 ? 'default' : 'pointer'; }
    }

    if (tPrev) tPrev.onclick = function() {
      if (wnTrendPage > 0) { wnTrendPage--; renderWNTrending(); updateWNTrendBtns(); }
    };
    if (tNext) tNext.onclick = function() {
      if (wnTrendPage < wnTrendPages - 1) { wnTrendPage++; renderWNTrending(); updateWNTrendBtns(); }
    };
    if (lPrev) lPrev.onclick = function() {
      if (wnLatestPage > 0) { wnLatestPage--; renderWNLatest(); updateWNLatestBtns(); }
    };
    if (lNext) lNext.onclick = function() {
      if (wnLatestPage < wnLatestPages - 1) { wnLatestPage++; renderWNLatest(); updateWNLatestBtns(); }
    };

    // Hide prev/next if only 1 page, otherwise set initial button states
    if (wnTrendPages <= 1) {
      if (tPrev) tPrev.style.display = 'none';
      if (tNext) tNext.style.display = 'none';
    } else {
      updateWNTrendBtns();
    }
    if (wnLatestPages <= 1) {
      if (lPrev) lPrev.style.display = 'none';
      if (lNext) lNext.style.display = 'none';
    } else {
      updateWNLatestBtns();
    }
  }

  function loadWorldNews() {
    // Show skeleton while loading
    var stack = document.getElementById('wn-trending-stack');
    var list  = document.getElementById('wn-latest-list');
    var WN_SK = 'background:linear-gradient(90deg,#d8d8d8 25%,#e8e8e8 50%,#d8d8d8 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;';
    if (stack) {
      var tSkel = '';
      for (var t = 0; t < 2; t++) {
        tSkel += '<div style="background:#fff;border-radius:6px;overflow:hidden;margin-bottom:12px;display:flex;gap:0;border:1px solid #e0e0e0;">' +
          '<div style="width:90px;min-width:90px;height:80px;' + WN_SK + '"></div>' +
          '<div style="padding:10px 12px;flex:1;">' +
            '<div style="height:10px;' + WN_SK + 'border-radius:3px;margin-bottom:8px;"></div>' +
            '<div style="height:10px;' + WN_SK + 'border-radius:3px;width:75%;margin-bottom:8px;"></div>' +
            '<div style="height:8px;' + WN_SK + 'border-radius:3px;width:50%;"></div>' +
          '</div></div>';
      }
      stack.innerHTML = tSkel;
    }
    if (list) {
      var lSkel = '';
      for (var l = 0; l < 5; l++) {
        lSkel += '<div style="padding:16px 0;border-bottom:1px solid #e0e0e0;display:flex;gap:16px;align-items:flex-start;">' +
          '<div style="width:90px;min-width:90px;height:75px;' + WN_SK + 'border-radius:4px;flex-shrink:0;"></div>' +
          '<div style="flex:1;padding-top:4px;">' +
            '<div style="height:11px;' + WN_SK + 'border-radius:3px;margin-bottom:9px;"></div>' +
            '<div style="height:11px;' + WN_SK + 'border-radius:3px;width:80%;margin-bottom:9px;"></div>' +
            '<div style="height:9px;' + WN_SK + 'border-radius:3px;width:40%;"></div>' +
          '</div></div>';
      }
      list.style.cssText = 'height:545px;overflow:hidden;';
      list.innerHTML = lSkel;
    }

    fetch(WN_FLASK + '/api/world-news')
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(data) {
        WN_TRENDING  = data.trending || [];   // is_trending=TRUE → Trending column
        WN_LATEST    = data.latest   || [];   // all published → Latest column
        wnTrendPage  = 0;
        wnLatestPage = 0;
        renderWNTrending();
        renderWNLatest();
        updateWNPaginationBtns();
      })
      .catch(function(err) {
        console.warn('World News fetch failed:', err);
        if (stack) stack.innerHTML = '<div style="padding:32px;text-align:center;color:#c0392b;font-size:14px;">Could not load trending news. Is Flask running?</div>';
        if (list)  list.innerHTML  = '<div style="padding:32px;text-align:center;color:#c0392b;font-size:14px;">Could not load latest news. Is Flask running?</div>';
      });
  }

  loadWorldNews();


  document.querySelectorAll('.atn-tab').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.atn-tab').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      ATN_CURRENT_TAB = btn.dataset.tab;
      renderATN(btn.dataset.tab);
    });
  });

  // ── Initial load: fetch "latest" tab from DB on page load ──
  renderATN('latest');

  /* ── Cyber News — live from Flask/DB ────────────────────── */
  var CN_FLASK = '';
  var CN_CARD_ARTICLES = [];
  var cnPage = 0;
  var CN_PER_PAGE = 4;

  function cnRelTime(pubDate) {
    if (!pubDate) return '';
    var d = new Date(pubDate);
    if (isNaN(d)) return pubDate;
    var diff = Math.floor((Date.now() - d) / 1000);
    if (diff < 60)   return diff + ' seconds ago';
    if (diff < 3600) return Math.floor(diff / 60) + ' minutes ago';
    if (diff < 86400) return Math.floor(diff / 3600) + ' hours ago';
    if (diff < 86400 * 30) return Math.floor(diff / 86400) + ' days ago';
    if (diff < 86400 * 365) return Math.floor(diff / (86400 * 30)) + ' months ago';
    return Math.floor(diff / (86400 * 365)) + ' years ago';
  }

  function cnTotalPages() {
    return Math.max(1, Math.ceil(CN_CARD_ARTICLES.length / CN_PER_PAGE));
  }

  function renderCNCards() {
    var grid = document.getElementById('cn-cards-grid');
    if (!grid) return;
    var start = cnPage * CN_PER_PAGE;
    var page  = CN_CARD_ARTICLES.slice(start, start + CN_PER_PAGE);
    if (!page.length) {
      grid.innerHTML = '<div style="padding:32px;text-align:center;color:#999;font-size:14px;grid-column:1/-1;">No articles found.</div>';
      updateCNBtns();
      return;
    }
    grid.innerHTML = page.map(function(a) {
      var click = a.id ? ' onclick="window.location.href=\'/article/' + a.id + '?source=cyber_news\'" style="cursor:pointer"' : '';
      return '<div class="cn-card"' + click + '>' +
        '<div class="cn-card-img-wrap"><img src="' + (a.image_url || BLANK) + '" onerror="this.src=\'' + BLANK + '\'" alt=""></div>' +
        '<div class="cn-card-date">' + (a.pub_date || '') + '</div>' +
        '<div class="cn-card-title">' + (a.title || '') + '</div>' +
        (a.author ? '<div class="cn-card-byline">By <strong>' + a.author + '</strong></div>' : '') +
        '<div class="cn-card-time">' + cnRelTime(a.pub_date) + '</div>' +
      '</div>';
    }).join('');
    updateCNBtns();
  }

  function updateCNBtns() {
    var prev  = document.getElementById('cn-prev');
    var next  = document.getElementById('cn-next');
    var pages = cnTotalPages();
    if (prev) { prev.style.display = pages > 1 ? '' : 'none'; prev.style.opacity = cnPage === 0 ? '0.3' : '1'; prev.style.pointerEvents = cnPage === 0 ? 'none' : 'auto'; }
    if (next) { next.style.display = pages > 1 ? '' : 'none'; next.style.opacity = cnPage >= pages - 1 ? '0.3' : '1'; next.style.pointerEvents = cnPage >= pages - 1 ? 'none' : 'auto'; }
  }

  (function initCNBtns() {
    var prev = document.getElementById('cn-prev');
    var next = document.getElementById('cn-next');
    if (prev) prev.onclick = function() { if (cnPage > 0) { cnPage--; renderCNCards(); } };
    if (next) next.onclick = function() { if (cnPage < cnTotalPages() - 1) { cnPage++; renderCNCards(); } };
  })();

  function loadCyberNews() {
    var heroWrap = document.getElementById('cn-hero-wrap');
    var grid     = document.getElementById('cn-cards-grid');
    if (heroWrap) {
      heroWrap.style.display = '';
      heroWrap.style.opacity = '1';
      heroWrap.innerHTML = '<div style="width:100%;height:100%;min-height:260px;background:linear-gradient(90deg,#ddd 25%,#e8e8e8 50%,#ddd 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:6px;"></div>';
    }
    if (grid) {
      var cSkel = '';
      for (var c = 0; c < 4; c++) {
        cSkel += '<div style="background:#f7f7f7;border-radius:6px;overflow:hidden;border:1px solid #eee;">' +
          '<div style="height:120px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;"></div>' +
          '<div style="padding:12px;">' +
            '<div style="height:10px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:8px;"></div>' +
            '<div style="height:10px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;width:70%;"></div>' +
          '</div></div>';
      }
      grid.innerHTML = cSkel;
    }

    fetch(CN_FLASK + '/api/cyber?_=' + Date.now())
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(data) {
        var hero = data.hero || [];
        var list = data.list || [];

        var mainStory   = hero[0] || list[0] || null;
        var allArticles = hero.concat(list);
        var mainId      = mainStory ? String(mainStory.id) : null;
        CN_CARD_ARTICLES = mainStory
          ? allArticles.filter(function(a) { return String(a.id) !== mainId; })
          : allArticles;
        cnPage = 0;

        if (heroWrap) {
          heroWrap.style.opacity = '';
          heroWrap.innerHTML =
            '<img id="cn-hero-img" src="" alt="Cyber threat">' +
            '<div class="cn-hero-overlay"></div>' +
            '<div class="cn-hero-body">' +
              '<span class="cn-main-story-badge">Main Story</span>' +
              '<div class="cn-hero-title" id="cn-hero-title"></div>' +
              '<div class="cn-hero-desc" id="cn-hero-desc"></div>' +
              '<div class="cn-hero-byline" id="cn-hero-byline"></div>' +
            '</div>';
        }
        if (mainStory) {
          document.getElementById('cn-hero-img').src = mainStory.image_url || BLANK;
          document.getElementById('cn-hero-img').onerror = function(){ this.src = BLANK; };
          document.getElementById('cn-hero-title').textContent = mainStory.title     || '';
          document.getElementById('cn-hero-desc').textContent  = mainStory.summary   || '';
          var byline = mainStory.author ? 'By <strong>' + mainStory.author + '</strong>' : '';
          if (mainStory.pub_date) byline += (byline ? ' &nbsp;·&nbsp; ' : '') + mainStory.pub_date;
          document.getElementById('cn-hero-byline').innerHTML  = byline;
          if (heroWrap) {
            heroWrap.style.display = '';
            if (mainStory.id) {
              heroWrap.style.cursor = 'pointer';
              heroWrap.onclick = function() { window.location.href = '/article/' + mainStory.id + '?source=cyber_news'; };
            }
          }
        } else {
          if (heroWrap) heroWrap.style.display = 'none';
        }

        renderCNCards();
      })
      .catch(function(err) {
        console.warn('Cyber News fetch failed:', err);
        var grid = document.getElementById('cn-cards-grid');
        if (grid) grid.innerHTML = '<div style="padding:32px;text-align:center;color:#c0392b;font-size:14px;grid-column:1/-1;">Could not load articles. Is Flask running?</div>';
        var heroWrap = document.getElementById('cn-hero-wrap');
        if (heroWrap) { heroWrap.style.opacity = ''; heroWrap.style.display = 'none'; }
        updateCNBtns();
      });
  }

  loadCyberNews();


  // Hash-based section navigation from Article.html "Browse by Category"
  (function () {
    var HASH_MAP = {
      '#section-world':          { sectionId: 'section-world',          tab: null },
      '#section-cyber':          { sectionId: 'section-cyber',          tab: null },
      '#section-indian-defence': { sectionId: 'section-indian-defence', tab: 'latest' },
      '#section-army':           { sectionId: 'section-indian-defence', tab: 'army' },
      '#section-navy':           { sectionId: 'section-indian-defence', tab: 'navy' },
      '#section-airforce':       { sectionId: 'section-indian-defence', tab: 'airforce' },
    };

    function scrollToSection(sectionId) {
      var el = document.getElementById(sectionId);
      if (!el) return;
      var offset = 80;
      var top = el.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }

    function activateTab(tabName) {
      if (!tabName) return;
      var btn = document.querySelector('.atn-tab[data-tab="' + tabName + '"]');
      if (btn) btn.click();
    }

    function handleHash() {
      var hash = window.location.hash;
      if (!hash || !HASH_MAP[hash]) return;
      var cfg = HASH_MAP[hash];
      setTimeout(function () {
        activateTab(cfg.tab);
        scrollToSection(cfg.sectionId);
      }, 400);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', handleHash);
    } else {
      handleHash();
    }

    window.addEventListener('hashchange', handleHash);
  })();