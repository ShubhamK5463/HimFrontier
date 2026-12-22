/* ══════════════════════════════════════════════════
   EXPERT VOICES — fetches /api/expert-voices
══════════════════════════════════════════════════ */
(function() {
  var grid = document.getElementById('expertVoicesGrid');
  if (!grid) return;

  /* Skeleton while loading */
  var skel = '';
  for (var s = 0; s < 3; s++) {
    skel += '<div class="voice-card" style="pointer-events:none;">' +
      '<div style="height:11px;background:#eee;border-radius:3px;width:100%;margin-bottom:8px;"></div>' +
      '<div style="height:11px;background:#eee;border-radius:3px;width:82%;margin-bottom:8px;"></div>' +
      '<div style="height:11px;background:#eee;border-radius:3px;width:65%;margin-bottom:24px;"></div>' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
        '<div style="width:40px;height:40px;border-radius:50%;background:#e0e0e0;flex-shrink:0;"></div>' +
        '<div style="flex:1;">' +
          '<div style="height:11px;background:#eee;border-radius:3px;width:55%;margin-bottom:6px;"></div>' +
          '<div style="height:9px;background:#eee;border-radius:3px;width:78%;"></div>' +
        '</div>' +
      '</div></div>';
  }
  grid.innerHTML = skel;

  function getInitials(name) {
    var words = (name || 'EV').split(' ').filter(function(w){ return w && /^[A-Za-z]/.test(w); });
    return words.slice(-2).map(function(w){ return w[0]; }).join('').toUpperCase() || 'EV';
  }

  function renderVoices(voices) {
    if (!voices || !voices.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;padding:48px 0;text-align:center;color:var(--text-muted);font-size:14px;">No expert voices available at this time.</div>';
      return;
    }
    grid.innerHTML = voices.map(function(v) {
      var avatarHtml = v.img_url
        ? '<img src="'+v.img_url+'" style="width:100%;height:100%;object-fit:cover;" alt="'+v.name+'">'
        : getInitials(v.name);
      return '<div class="voice-card">' +
        '<div class="voice-quote-icon">\u201c</div>' +
        '<div class="voice-text">'+v.quote+'</div>' +
        '<div class="voice-author">' +
          '<div class="voice-avatar" style="'+(v.img_url?'padding:0;overflow:hidden;':'')+'">'+avatarHtml+'</div>' +
          '<div class="voice-author-info">' +
            '<div class="voice-name">'+v.name+'</div>' +
            '<div class="voice-role">'+v.role+'</div>' +
          '</div>' +
        '</div>' +
        (v.tag ? '<div class="voice-tag">'+v.tag+'</div>' : '') +
      '</div>';
    }).join('');
  }

  fetch('/api/expert-voices', { cache: 'no-store' })
    .then(function(r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function(data) { renderVoices(Array.isArray(data) ? data : []); })
    .catch(function() {
      grid.innerHTML = '<div style="grid-column:1/-1;padding:48px 0;text-align:center;color:var(--text-muted);font-size:14px;">Could not load expert voices.</div>';
    });
})();

(function () {
  'use strict';

  /* Clock & Date */
  function updateClock() {
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    var ss = String(now.getSeconds()).padStart(2, '0');
    var days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var clockEl = document.getElementById('clock');
    var dayEl   = document.getElementById('day-date');
    if (clockEl) clockEl.textContent = hh + ':' + mm + ':' + ss;
    if (dayEl)   dayEl.textContent   = days[now.getDay()] + ', ' + now.getDate() + ' ' + months[now.getMonth()] + ' ' + now.getFullYear();
  }
  updateClock();
  setInterval(updateClock, 1000);

  /* Mobile Nav */
  var hamburger     = document.getElementById('hamburger');
  var mobileNav     = document.getElementById('mobile-nav');
  var mobileOverlay = document.getElementById('mobile-overlay');
  var mobileClose   = document.getElementById('mobile-close');
  function openMobileNav()  { mobileNav.classList.add('open'); mobileOverlay.classList.add('show'); document.body.style.overflow = 'hidden'; }
  function closeMobileNav() { mobileNav.classList.remove('open'); mobileOverlay.classList.remove('show'); document.body.style.overflow = ''; }
  if (hamburger)     hamburger.addEventListener('click', openMobileNav);
  if (mobileClose)   mobileClose.addEventListener('click', closeMobileNav);
  if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobileNav);

  /* Mobile Search */
  var mobileSearchBtn     = document.getElementById('mobile-search-btn');
  var mobileSearchOverlay = document.getElementById('mobile-search-overlay');
  var mobileSearchClose   = document.getElementById('mobile-search-close');
  var mobileSearchInput   = document.getElementById('mobile-search-input');
  if (mobileSearchBtn) mobileSearchBtn.addEventListener('click', function () { mobileSearchOverlay.classList.add('open'); mobileSearchInput.focus(); });
  if (mobileSearchClose) mobileSearchClose.addEventListener('click', function () { mobileSearchOverlay.classList.remove('open'); });

  /* ── Ticker — dynamic from /api/top-news ── */
  (function() {
    var tickerWrap = document.querySelector('.ticker-wrap');
    var tickerText = document.getElementById('ticker-text');
    if (!tickerWrap || !tickerText) return;

    var speed = 0.4;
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
      return articles.map(function(a) {
        var cat = (a.category || a.tag || '').toUpperCase();
        var badge = cat ? '<span style="color:var(--accent);font-weight:700;margin-right:6px;">[' + cat + ']</span>' : '';
        var title = (a.title || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        var href = a.id ? '/article/' + a.id : '#';
        return '<a href="' + href + '" style="color:inherit;text-decoration:none;cursor:pointer;" onmouseover="this.style.color=\'var(--accent)\'" onmouseout="this.style.color=\'inherit\'">' + badge + title + '</a>';
      }).join('&nbsp;&nbsp;&nbsp;●&nbsp;&nbsp;&nbsp;');
    }

    fetch('/api/top-news?_=' + Date.now(), { cache: 'no-store' })
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var hero = data.hero || [];
        var grid = data.grid || [];
        var all  = hero.concat(grid);
        if (all.length) {
          var html = buildTickerContent(all);
          tickerText.innerHTML = html + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' + html;
        }
        startTicker();
      })
      .catch(function() {
        startTicker();
      });
  })();


  /* ── Shared helpers ── */
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var CAT_DISPLAY = { army:'Indian Army', navy:'Indian Navy', airforce:'Indian Air Force', drdo:'DRDO', cyber:'Cyber', world:'World' };
  var FALLBACK_IMG = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

  function safeImg(url) { return (url && url.trim()) ? url : FALLBACK_IMG; }

  function fmtDate(dateStr) {
    if (!dateStr) return { day: '--', mon: '---' };
    var d = new Date(dateStr);
    if (isNaN(d)) return { day: '--', mon: '---' };
    return { day: String(d.getDate()).padStart(2, '0'), mon: MONTHS[d.getMonth()] };
  }

  function fmtCatDate(cat, dateStr) {
    var label = CAT_DISPLAY[cat] || cat || 'Defence';
    if (!dateStr) return label;
    var d = new Date(dateStr);
    if (isNaN(d)) return label;
    return label + ' \u00b7 ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  /* ── tab helpers ── */
  function branchToTab(branch) {
    return { 'Indian Army':'army', 'Indian Navy':'navy', 'Indian Air Force':'airforce', 'DRDO':'drdo' }[branch] || 'latest';
  }
  function filterToTab(filter) {
    return { 'all':'latest', 'Indian Army':'army', 'Indian Navy':'navy', 'Indian Air Force':'airforce', 'DRDO':'drdo' }[filter] || 'latest';
  }

  /* ── skeleton helpers ── */
  function showGridSkeleton() {
    var g = document.getElementById('featured-grid');
    if (!g) return;
    var h = '<div class="mag-cell mag-cell-main" style="background:#e8e8e8;min-height:480px;"></div>';
    for (var i = 0; i < 4; i++) h += '<div class="mag-cell" style="background:#e0e0e0;min-height:220px;"></div>';
    g.innerHTML = h;
  }
  function showFeedSkeleton() {
    var f = document.getElementById('dispatch-feed');
    if (!f) return;
    var h = '';
    for (var i = 0; i < 5; i++) {
      h += '<div class="timeline-item" style="opacity:.35;">' +
        '<div class="tl-date-col"><div style="background:#e0e0e0;width:32px;height:32px;border-radius:4px;"></div><div style="background:#e0e0e0;width:24px;height:10px;border-radius:2px;margin-top:6px;"></div></div>' +
        '<div class="tl-body"><div style="background:#e0e0e0;height:11px;width:90px;border-radius:3px;margin-bottom:9px;"></div><div style="background:#e0e0e0;height:17px;width:100%;border-radius:3px;margin-bottom:6px;"></div><div style="background:#e0e0e0;height:11px;width:75%;border-radius:3px;"></div></div>' +
        '<div style="width:140px;height:100px;background:#e0e0e0;border-radius:3px;flex-shrink:0;"></div></div>';
    }
    f.innerHTML = h;
  }

  /* ══════════════════════════════════════════════════════
     CONTROLLER 1 — FEATURED COVERAGE (branch strip only)
     Branch pills → Featured grid. Completely independent.
  ══════════════════════════════════════════════════════ */
  (function () {
    var grid   = document.getElementById('featured-grid');
    var _cache = {};

    function renderGrid(data) {
      var items = (data.hero || []).slice(0, 5);
      if (!items.length) {
        grid.innerHTML = '<div style="grid-column:1/-1;padding:64px 48px;text-align:center;">' +
          '<div style="font-size:32px;margin-bottom:12px;">📌</div>' +
          '<div style="font-size:15px;font-weight:600;color:var(--text);margin-bottom:6px;">No featured articles pinned</div>' +
          '<div style="font-size:13px;color:var(--text-muted);">Mark articles as <strong>IndianDef Featured</strong> in the Admin panel to show them here.</div>' +
          '</div>';
        return;
      }
      grid.innerHTML = items.map(function(item, idx) {
        var catDate = fmtCatDate(item.category, item.pub_date);
        var meta    = item.author ? 'By ' + item.author : '';
        var href    = item.id ? '/article/' + item.id : '#';
        return '<a class="mag-cell' + (idx === 0 ? ' mag-cell-main' : '') + '" href="' + href + '" style="text-decoration:none;">' +
          '<img src="' + safeImg(item.image_url) + '" alt="" loading="lazy" onerror="this.src=\'' + FALLBACK_IMG + '\'">' +
          '<div class="mag-overlay">' +
            '<div class="mag-cat">' + catDate + '</div>' +
            '<div class="mag-title">' + (item.title || '') + '</div>' +
            (meta ? '<div class="mag-meta">' + meta + '</div>' : '') +
          '</div>' +
        '</a>';
      }).join('');
    }

    function loadGrid(tab) {
      if (_cache[tab]) { renderGrid(_cache[tab]); return; }
      showGridSkeleton();
      fetch('/api/indian-defence?tab=' + tab + '&_=' + Date.now(), { cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(data) { _cache[tab] = data; renderGrid(data); })
        .catch(function() {
          grid.innerHTML = '<div style="grid-column:1/-1;padding:48px;text-align:center;color:var(--text-muted);font-size:13px;">Could not load articles.</div>';
        });
    }

    /* Branch pill clicks → grid only, no dispatch touch */
    document.querySelectorAll('.branch-pill').forEach(function(pill) {
      pill.addEventListener('click', function() {
        document.querySelectorAll('.branch-pill').forEach(function(p) { p.classList.remove('active'); });
        pill.classList.add('active');
        loadGrid(branchToTab(pill.getAttribute('data-branch')));
      });
    });

    /* Initial load: active branch pill */
    var activePill = document.querySelector('.branch-pill.active');
    loadGrid(activePill ? branchToTab(activePill.getAttribute('data-branch')) : 'army');
  })();

  /* ══════════════════════════════════════════════════════
     CONTROLLER 2 — LATEST DISPATCHES (dispatch filters only)
     Filter buttons → feed + pagination. Completely independent.
  ══════════════════════════════════════════════════════ */
  (function () {
    var PER_PAGE    = 12;
    var currentPage = 1;
    var currentTab  = 'latest';
    var feedItems   = [];
    var _cache      = {};

    var feed         = document.getElementById('dispatch-feed');
    var prevBtn      = document.getElementById('dispatch-prev');
    var nextBtn      = document.getElementById('dispatch-next');
    var firstBtn     = document.getElementById('dispatch-first');
    var lastBtn      = document.getElementById('dispatch-last');
    var prevIconBtn  = document.getElementById('dispatch-prev-icon');
    var nextIconBtn  = document.getElementById('dispatch-next-icon');
    var firstIconBtn = document.getElementById('dispatch-first-icon');
    var lastIconBtn  = document.getElementById('dispatch-last-icon');
    var pagesDiv     = document.getElementById('dispatch-pages');

    function catLabel(cat) { return CAT_DISPLAY[cat] || cat || 'Defence'; }

    function renderFeed(page) {
      feed.classList.add('loading');
      currentPage = page;
      /* All tabs now use server-side pagination.
         serverTotal is the full DB count; feedItems is the current page slice. */
      var totalPages = Math.max(1, Math.ceil(serverTotal / PER_PAGE));
      if (currentPage > totalPages) currentPage = 1;
      var slice = feedItems; /* always the current server page */

      feed.innerHTML = slice.length ? slice.map(function(item) {
        var href = item.id ? '/article/' + item.id : '#';
        return '<a class="timeline-item" href="' + href + '" style="text-decoration:none;color:inherit;">' +
          '<div class="tl-date-col"><div class="tl-date-day">' + item.day + '</div><div class="tl-date-mon">' + item.mon + '</div><div class="tl-dot"></div></div>' +
          '<div class="tl-body"><div class="tl-cat">' + item.cat + '</div><div class="tl-title">' + item.title + '</div><div class="tl-excerpt">' + item.excerpt + '</div></div>' +
          '<img class="tl-img" src="' + item.img + '" alt="" loading="lazy" onerror="this.src=\'' + FALLBACK_IMG + '\'">' +
        '</a>';
      }).join('') : '<div style="padding:32px;text-align:center;color:var(--text-muted);font-size:13px;">No dispatches found.</div>';

      feed.scrollTop = 0; /* reset scroll to top on every page change */

      // Sliding window of 5
      pagesDiv.innerHTML = '';
      buildDispatchPageRange(currentPage, totalPages).forEach(function(p) {
        (function(p) {
          var b = document.createElement('button');
          b.className = 'dispatch-page-num' + (p === currentPage ? ' active' : '');
          b.textContent = p;
          b.addEventListener('click', function() {
            loadFeed(currentTab, p);   /* always fetch from server */
          });
          pagesDiv.appendChild(b);
        })(p);
      });

      // Update info line
      var infoEl = document.getElementById('dispatch-pagination-info');
      if (infoEl) {
        infoEl.innerHTML = 'Page <span>' + currentPage + '</span> of <span>' + totalPages + '</span>' +
          '  \u00b7  <span>' + serverTotal + '</span> total dispatches';
      }

      prevBtn.disabled     = currentPage === 1;
      nextBtn.disabled     = currentPage === totalPages;
      firstBtn.disabled    = currentPage === 1;
      lastBtn.disabled     = currentPage === totalPages;
      if (prevIconBtn)  prevIconBtn.disabled  = currentPage === 1;
      if (nextIconBtn)  nextIconBtn.disabled  = currentPage === totalPages;
      if (firstIconBtn) firstIconBtn.disabled = currentPage === 1;
      if (lastIconBtn)  lastIconBtn.disabled  = currentPage === totalPages;
      // Re-enable feed (fade back in)
      requestAnimationFrame(function() { feed.classList.remove('loading'); });
    }

    /* Sliding window of 5: centres current page, clamps at edges */
    function buildDispatchPageRange(current, total) {
      var WIN = 5, half = Math.floor(WIN / 2);
      var start = current - half;
      var end   = current + half;
      if (start < 1)   { start = 1;     end = Math.min(WIN, total); }
      if (end > total) { end = total;   start = Math.max(1, total - WIN + 1); }
      var pages = [];
      for (var i = start; i <= end; i++) pages.push(i);
      return pages;
    }

    /* Server page size for tab=latest — must match PER_PAGE so each server
       fetch returns exactly one display page worth of articles. */
    var SERVER_PAGE_SIZE = PER_PAGE;
    /* Total article count returned by the server (tab=latest only) */
    var serverTotal = 0;

    function loadFeed(tab, page) {
      page = page || 1;
      currentTab = tab;
      /* All tabs (latest + category) now fetch one page-worth from the server
         on every page change — no client-side slicing of a pre-loaded set. */
      var cacheKey = tab + ':' + page;

      if (_cache[cacheKey]) {
        feedItems   = _cache[cacheKey].items;
        serverTotal = _cache[cacheKey].total || feedItems.length;
        currentPage = page;
        renderFeed(page);
        return;
      }
      showFeedSkeleton();
      var url = '/api/indian-defence?tab=' + tab + '&page=' + page + '&page_size=' + SERVER_PAGE_SIZE + '&_=' + Date.now();
      fetch(url, { cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          /* Use only data.list for the dispatch feed — pure chronological order.
             data.hero is reserved for the Featured Coverage grid only. */
          var raw = (data.list || []);
          var items = raw.map(function(a) {
            var dt = fmtDate(a.pub_date);
            return { id:a.id, day:dt.day, mon:dt.mon, cat:catLabel(a.category), img:safeImg(a.image_url), title:a.title||'', excerpt:a.summary||'' };
          });
          /* All tabs now return total + page from the server */
          var total = data.total || items.length;
          _cache[cacheKey] = { items: items, total: total };
          feedItems   = items;
          serverTotal = total;
          currentPage = page;
          renderFeed(page);
        })
        .catch(function() {
          feed.innerHTML = '<div style="padding:32px;text-align:center;color:var(--text-muted);font-size:13px;">Could not load dispatches.</div>';
        });
    }

    function navigate(targetPage) {
      /* All tabs now fetch from the server on every page change — no client-side slicing. */
      loadFeed(currentTab, targetPage);
    }

    function totalPages() {
      return Math.max(1, Math.ceil(serverTotal / PER_PAGE));
    }

    firstBtn.addEventListener('click', function() {
      if (currentPage !== 1) { navigate(1); }
    });
    prevBtn.addEventListener('click', function() {
      if (currentPage > 1) { navigate(currentPage - 1); }
    });
    nextBtn.addEventListener('click', function() {
      if (currentPage < totalPages()) { navigate(currentPage + 1); }
    });
    lastBtn.addEventListener('click', function() {
      var tp = totalPages();
      if (currentPage !== tp) { navigate(tp); }
    });
    if (prevIconBtn) prevIconBtn.addEventListener('click', function() {
      if (currentPage > 1) { navigate(currentPage - 1); }
    });
    if (nextIconBtn) nextIconBtn.addEventListener('click', function() {
      if (currentPage < totalPages()) { navigate(currentPage + 1); }
    });
    if (firstIconBtn) firstIconBtn.addEventListener('click', function() {
      if (currentPage !== 1) { navigate(1); }
    });
    if (lastIconBtn) lastIconBtn.addEventListener('click', function() {
      var tp = totalPages();
      if (currentPage !== tp) { navigate(tp); }
    });

    /* Dispatch filter clicks → feed only, no branch-pill touch */
    document.querySelectorAll('.dispatch-filter').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.dispatch-filter').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        loadFeed(filterToTab(btn.getAttribute('data-filter')));
      });
    });

    /* Initial load: check for #filter=X deep-link from footer, else load all */
    (function () {
      function applyHash() {
        var hash = window.location.hash;
        if (hash && hash.indexOf('#filter=') === 0) {
          var filterVal = decodeURIComponent(hash.slice(8));
          var matched = false;
          document.querySelectorAll('.dispatch-filter').forEach(function(btn) {
            btn.classList.remove('active');
            if (btn.getAttribute('data-filter') === filterVal) {
              btn.classList.add('active');
              matched = true;
            }
          });
          loadFeed(filterToTab(matched ? filterVal : 'all'));
          setTimeout(function() {
            var section = document.getElementById('dispatches');
            if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 400);
        } else {
          // #top or no hash → reset to all
          document.querySelectorAll('.dispatch-filter').forEach(function(btn) {
            btn.classList.toggle('active', btn.getAttribute('data-filter') === 'all');
          });
          loadFeed('latest');
        }
      }
      applyHash();
      window.addEventListener('hashchange', applyHash);
    })();
  })();

  /* ══════════════════════════════════════════════════════
     CONTROLLER 3 — TRENDING NOW SIDEBAR
     Fetches /api/trending — no hardcoded fallback.
  ══════════════════════════════════════════════════════ */
  (function () {
    var list = document.getElementById('trending-list');
    if (!list) return;

    var CAT_LABEL = { army:'Indian Army', navy:'Indian Navy', airforce:'Air Force', drdo:'DRDO' };

    /* skeleton */
    var sk = '';
    for (var i = 0; i < 5; i++) {
      sk += '<div class="sb-skel"><div class="sb-skel-num"></div><div class="sb-skel-body"><div class="sb-skel-line wide"></div><div class="sb-skel-line mid"></div><div class="sb-skel-line short"></div></div></div>';
    }
    list.innerHTML = sk;

    fetch('/api/trending?limit=5&_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = Array.isArray(data) ? data : [];
        if (!items.length) {
          list.innerHTML = '<div style="padding:20px 16px;font-size:13px;color:var(--text-muted);">No trending articles found.</div>';
          return;
        }
        list.innerHTML = items.slice(0, 5).map(function (item, idx) {
          var href = item.id ? '/article/' + item.id : '#';
          var cat  = CAT_LABEL[item.category] || item.category || '';
          var meta = [cat, item.pub_date].filter(Boolean).join(' · ');
          return '<a class="sb-item" href="' + href + '" style="text-decoration:none;color:inherit;">' +
            '<div class="sb-item-num">' + String(idx + 1).padStart(2, '0') + '</div>' +
            '<div><div class="sb-item-title">' + (item.title || '') + '</div>' +
            (meta ? '<div class="sb-item-date">' + meta + '</div>' : '') + '</div>' +
          '</a>';
        }).join('');
      })
      .catch(function () {
        list.innerHTML = '<div style="padding:20px 16px;font-size:13px;color:var(--text-muted);">Could not load trending articles.</div>';
      });
  })();

})();