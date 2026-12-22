(function () {
  'use strict';

  /* -- Inject shimmer keyframe if not already present -- */
  if (!document.getElementById('sk-shimmer-style')) {
    var sk = document.createElement('style');
    sk.id = 'sk-shimmer-style';
    sk.textContent = '@keyframes skshimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}';
    document.head.appendChild(sk);
  }

  var FLASK_BASE    = '';
  var HERO          = [];
  var PER_PAGE      = 8;
  var currentPage   = 1;
  var totalPages    = 1;
  var totalArticles = 0;

  var CACHE_KEY    = 'cyberNewsCache';
  var CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  /*
   * store shape:
   * {
   *   ts, currentPage, totalPages, totalArticles, heroCount,
   *   hero: [...],
   *   trending: [...],
   *   pages: { 1: [...articles], 2: [...articles], ... }
   * }
   * totalArticles = non-hero list count (from API `total`)
   * heroCount     = number of hero articles (HERO.length)
   * Grand total displayed = totalArticles + heroCount
   */
  var store = null;

  var FALLBACK_IMG = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

  function safeImg(url) { return (url && url.trim()) ? url : FALLBACK_IMG; }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ── Session cache ────────────────────────────────────── */

  function persistStore() {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function loadStore() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || !c.ts || (Date.now() - c.ts) > CACHE_TTL_MS) return null;
      return c;
    } catch (e) { return null; }
  }

  /* ── Lead Story ───────────────────────────────────────── */

  function renderLead(article) {
    var el = document.getElementById('lead-story');
    if (!el) return;
    if (!article) {
      el.innerHTML = '<div style="padding:32px;text-align:center;color:#888;font-size:14px;">No lead story available.</div>';
      return;
    }
    el.classList.add('wn-lead');
    el.style.marginBottom = '';
    if (article.id) {
      el.style.cursor = 'pointer';
      el.onclick = function () { window.location.href = '/article/' + article.id + '?source=cyber_news'; };
    } else {
      el.style.cursor = '';
      el.onclick = null;
    }
    el.innerHTML =
      '<img src="' + safeImg(article.image_url) + '" alt="' + esc(article.title) + '" onerror="this.src=\'' + FALLBACK_IMG + '\'">' +
      '<div class="wn-lead-overlay"></div>' +
      '<div class="wn-lead-badge">LEAD STORY</div>' +
      '<div class="wn-lead-body">' +
        '<div class="wn-lead-region">' +
          '<svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 4l5 2.18V11c0 3.5-2.33 6.79-5 7.93-2.67-1.14-5-4.43-5-7.93V7.18L12 5z"/></svg>' +
          'Cyber Security' +
        '</div>' +
        '<h2 class="wn-lead-title">' + esc(article.title) + '</h2>' +
        '<p class="wn-lead-excerpt">' + esc(article.summary) + '</p>' +
        '<div class="wn-lead-meta">' +
          (article.author ? '<span class="wn-lead-author">By <strong>' + esc(article.author) + '</strong></span>' : '') +
          '<span class="wn-lead-time">' + esc(article.pub_date) + '</span>' +
          '<span class="wn-lead-readmore">Read Full Story \u2192</span>' +
        '</div>' +
      '</div>';
  }

  /* ── Sidebar Trending List ────────────────────────────── */

  function renderSidebarTrending(articles) {
    var el = document.getElementById('sidebar-trending-list');
    if (!el) return;
    if (!articles || !articles.length) {
      el.innerHTML = '<div style="padding:24px 0;text-align:center;color:#888;font-size:13px;">No trending stories.</div>';
      return;
    }
    el.innerHTML = articles.slice(0, 5).map(function (item, i) {
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      var click = item.id ? ' onclick="window.location.href=\'/article/' + item.id + '?source=cyber_news\'" style="cursor:pointer"' : '';
      return '<div class="trending-item"' + click + '>' +
        '<div class="trending-num">' + num + '</div>' +
        '<div class="trending-body">' +
          '<div class="trending-region">Cyber Security</div>' +
          '<div class="trending-title">' + esc(item.title) + '</div>' +
          '<div class="trending-time">' + esc(item.pub_date) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ── Articles Grid ────────────────────────────────────── */

  function renderArticles(articles, page, total) {
    var container = document.getElementById('articles-container');
    if (!container) return;
    if (!articles || !articles.length) {
      container.innerHTML = '<div style="padding:48px;text-align:center;color:#888;">No articles found.</div>';
      updateCount(0, 0, 0);
      return;
    }
    // Hero is included in the list, so no offset needed
    var start = (page - 1) * PER_PAGE + 1;
    var end   = start + articles.length - 1;
    container.innerHTML = articles.map(function (a) {
      var click = a.id ? ' onclick="window.location.href=\'/article/' + a.id + '?source=cyber_news\'" style="cursor:pointer"' : '';
      return '<div class="wn-article-item"' + click + '>' +
        '<div class="wn-article-img-wrap">' +
          '<img src="' + safeImg(a.image_url) + '" alt="' + esc(a.title) + '" loading="lazy" onerror="this.src=\'' + FALLBACK_IMG + '\'">' +
        '</div>' +
        '<div class="wn-article-body">' +
          '<div class="wn-article-top">' +
            '<div class="wn-article-tags">' +
              '<span class="wn-article-region-tag">Cyber Security</span>' +
              (a.tag ? '<span class="wn-article-category-tag">' + esc(a.tag) + '</span>' : '') +
            '</div>' +
            '<div class="wn-article-title">' + esc(a.title) + '</div>' +
            '<div class="wn-article-excerpt">' + esc(a.summary) + '</div>' +
          '</div>' +
          '<div class="wn-article-bottom">' +
            '<span class="wn-article-time">' +
              '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/></svg>' +
              esc(a.pub_date) +
            '</span>' +
            (a.author ? '<span class="wn-article-author">By <strong>' + esc(a.author) + '</strong></span>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    updateCount(start, end, total);
  }

  function updateCount(from, to, total) {
    var el = document.getElementById('results-count');
    if (!el) return;
    // Hero is included in the list, so `total` from the API already counts it.
    if (!total) { el.innerHTML = ''; return; }
    el.innerHTML = 'Showing <span>' + from + '\u2013' + to + '</span> of <span>' + total + '</span> stories';
  }

  /* ── Pagination ───────────────────────────────────────── */

  function isMobile() { return window.innerWidth <= 480; }

  function buildPageRangeSliding(current, total) {
    var WIN = 5, half = Math.floor(WIN / 2);
    var start = current - half, end = current + half;
    if (start < 1)   { start = 1;    end = Math.min(WIN, total); }
    if (end > total) { end = total;  start = Math.max(1, total - WIN + 1); }
    var pages = [];
    for (var i = start; i <= end; i++) pages.push(i);
    return pages;
  }

  function renderPagination(page, totPages, totArticles) {
    var pag  = document.getElementById('pagination');
    var info = document.getElementById('pagination-info');
    if (!pag || !info) return;
    var html = '', mobile = isMobile();
    if (mobile) {
      /* First page — double-left icon */
      html += '<button class="wn-page-btn wn-page-btn--icon"' + (page === 1 ? ' disabled' : '') +
        ' title="First page" onclick="cn_goToPage(1)">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="11 18 5 12 11 6"/><polyline points="19 18 13 12 19 6"/></svg></button>';
      /* Prev */
      html += '<button class="wn-page-btn wn-page-btn--icon"' + (page === 1 ? ' disabled' : '') +
        ' onclick="cn_goToPage(' + (page - 1) + ')">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg></button>';
      html += '<div class="wn-page-nums">';
      buildPageRangeSliding(page, totPages).forEach(function (n) {
        html += '<button class="wn-page-num' + (n === page ? ' active' : '') + '" onclick="cn_goToPage(' + n + ')">' + n + '</button>';
      });
      html += '</div>';
      /* Next */
      html += '<button class="wn-page-btn wn-page-btn--icon"' + (page === totPages ? ' disabled' : '') +
        ' onclick="cn_goToPage(' + (page + 1) + ')">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg></button>';
      /* Last page — double-right icon */
      html += '<button class="wn-page-btn wn-page-btn--icon"' + (page === totPages ? ' disabled' : '') +
        ' title="Last page" onclick="cn_goToPage(' + totPages + ')">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="5 18 11 12 5 6"/><polyline points="13 18 19 12 13 6"/></svg></button>';
    } else {
      /* First page */
      html += '<button class="wn-page-btn"' + (page === 1 ? ' disabled' : '') +
        ' onclick="cn_goToPage(1)">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="11 18 5 12 11 6"/><polyline points="19 18 13 12 19 6"/></svg>First</button>';
      /* Prev */
      html += '<button class="wn-page-btn"' + (page === 1 ? ' disabled' : '') +
        ' onclick="cn_goToPage(' + (page - 1) + ')">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>Prev</button>';
      html += '<div class="wn-page-nums">';
      buildPageRangeSliding(page, totPages).forEach(function (n) {
        html += '<button class="wn-page-num' + (n === page ? ' active' : '') + '" onclick="cn_goToPage(' + n + ')">' + n + '</button>';
      });
      html += '</div>';
      /* Next */
      html += '<button class="wn-page-btn"' + (page === totPages ? ' disabled' : '') +
        ' onclick="cn_goToPage(' + (page + 1) + ')">' +
        'Next<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></button>';
      /* Last page */
      html += '<button class="wn-page-btn"' + (page === totPages ? ' disabled' : '') +
        ' onclick="cn_goToPage(' + totPages + ')">' +
        'Last<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="5 18 11 12 5 6"/><polyline points="13 18 19 12 13 6"/></svg></button>';
    }
    pag.innerHTML  = html;
    info.innerHTML = 'Page <span>' + page + '</span> of <span>' + totPages + '</span>\u00a0\u00b7\u00a0<span>' + totArticles + '</span> total stories';
  }

  /* ── Skeleton loaders ─────────────────────────────────── */

  function showArticlesLoading() {
    var container = document.getElementById('articles-container');
    if (!container) return;
    var h = '';
    for (var i = 0; i < PER_PAGE; i++) {
      h += '<div class="wn-article-item" style="pointer-events:none;">' +
        '<div class="wn-article-img-wrap" style="background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;"></div>' +
        '<div class="wn-article-body"><div class="wn-article-top">' +
          '<div style="display:flex;gap:8px;margin-bottom:10px;"><div style="height:18px;width:80px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div></div>' +
          '<div style="height:16px;width:95%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:8px;"></div>' +
          '<div style="height:16px;width:75%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:10px;"></div>' +
        '</div><div class="wn-article-bottom" style="margin-top:14px;"><div style="height:10px;width:100px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div></div></div></div>';
    }
    container.innerHTML = h;
  }

  function showLoadingState() {
    var lead = document.getElementById('lead-story');
    if (lead) {
      lead.innerHTML =
        '<div style="position:relative;width:100%;min-height:340px;border-radius:8px;overflow:hidden;background:linear-gradient(90deg,#ddd 25%,#e8e8e8 50%,#ddd 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;">' +
          '<div style="position:absolute;bottom:0;left:0;right:0;padding:28px 24px;">' +
            '<div style="height:12px;width:80px;background:rgba(255,255,255,0.3);border-radius:3px;margin-bottom:14px;"></div>' +
            '<div style="height:22px;width:85%;background:rgba(255,255,255,0.35);border-radius:4px;margin-bottom:10px;"></div>' +
            '<div style="height:22px;width:65%;background:rgba(255,255,255,0.25);border-radius:4px;margin-bottom:16px;"></div>' +
            '<div style="height:12px;width:120px;background:rgba(255,255,255,0.2);border-radius:3px;"></div>' +
          '</div></div>';
    }
    var sidebar = document.getElementById('sidebar-trending-list');
    if (sidebar) {
      var s = '';
      for (var i = 0; i < 5; i++) {
        s += '<div style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid #f0f0f0;">' +
          '<div style="width:28px;min-width:28px;height:28px;border-radius:4px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;"></div>' +
          '<div style="flex:1;"><div style="height:10px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:7px;"></div>' +
          '<div style="height:10px;width:70%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div></div></div>';
      }
      sidebar.innerHTML = s;
    }
    showArticlesLoading();
  }

  /* ── API helper ───────────────────────────────────────── */

  function fetchPage(page) {
    return fetch(FLASK_BASE + '/api/cyber?page=' + page + '&per_page=' + PER_PAGE)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      });
  }

  /* ── Navigate to a page — checks per-page cache first ── */

  window.cn_goToPage = function (page) {
    page = Math.max(1, Math.min(page, totalPages));
    if (page === currentPage) return;
    currentPage = page;

    /* Serve from cache if this page was already fetched */
    if (store && store.pages && store.pages[page]) {
      renderArticles(store.pages[page], currentPage, totalArticles);
      renderPagination(currentPage, totalPages, totalArticles);
      store.currentPage = currentPage;
      persistStore();
      var cc = document.getElementById('articles-container');
      if (cc) cc.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    /* Not cached yet — fetch from server */
    showArticlesLoading();
    fetchPage(page)
      .then(function (data) {
        totalPages    = data.total_pages || 1;
        totalArticles = data.total       || 0;
        var articles  = data.list || [];
        renderArticles(articles, currentPage, totalArticles);
        renderPagination(currentPage, totalPages, totalArticles);

        if (store) {
          store.pages[page]    = articles;
          store.currentPage    = currentPage;
          store.totalPages     = totalPages;
          store.totalArticles  = totalArticles;
          persistStore();
        }

        var c = document.getElementById('articles-container');
        if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (err) {
        console.error('Cyber News page fetch error:', err);
        var container = document.getElementById('articles-container');
        if (container) container.innerHTML = '<div style="padding:48px;text-align:center;color:#c0392b;font-size:14px;">Could not load articles. Please try again.</div>';
      });
  };

  /* ── Initial load — restore from cache or fetch fresh ── */

  function loadCyberNews() {
    var saved = loadStore();
    if (saved) {
      store         = saved;
      HERO          = store.hero          || [];
      totalPages    = store.totalPages    || 1;
      totalArticles = store.totalArticles || 0;
      currentPage   = store.currentPage   || 1;
      renderLead(HERO[0] || null);
      renderSidebarTrending(store.trending || []);
      renderArticles(store.pages[currentPage] || [], currentPage, totalArticles);
      renderPagination(currentPage, totalPages, totalArticles);
      return;
    }

    showLoadingState();
    Promise.all([
      fetchPage(1),
      fetch(FLASK_BASE + '/api/cyber/trending?limit=5').then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
    ])
      .then(function (results) {
        var data = results[0], trending = results[1];
        HERO          = data.hero        || [];
        totalPages    = data.total_pages || 1;
        totalArticles = data.total       || 0;
        currentPage   = 1;

        store = {
          ts:            Date.now(),
          currentPage:   1,
          totalPages:    totalPages,
          totalArticles: totalArticles,
          hero:          HERO,
          trending:      trending,
          pages:         { 1: data.list || [] }
        };
        persistStore();

        renderLead(HERO[0] || null);
        renderSidebarTrending(trending);
        renderArticles(data.list || [], currentPage, totalArticles);
        renderPagination(currentPage, totalPages, totalArticles);
      })
      .catch(function (err) {
        console.error('Cyber News API error:', err);
        var lead = document.getElementById('lead-story');
        if (lead) lead.innerHTML = '<div style="padding:48px;text-align:center;color:#c0392b;font-size:14px;">Could not load lead story. Is Flask running?</div>';
        var sidebar = document.getElementById('sidebar-trending-list');
        if (sidebar) sidebar.innerHTML = '<div style="padding:24px 0;text-align:center;color:#c0392b;font-size:13px;">Could not load trending stories.</div>';
        var container = document.getElementById('articles-container');
        if (container) container.innerHTML = '<div style="padding:48px;text-align:center;color:#c0392b;font-size:14px;">Could not load articles. Is Flask running?</div>';
      });
  }

  loadCyberNews();

})();