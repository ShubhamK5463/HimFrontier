(function () {
  'use strict';

  /* -- Inject shimmer keyframe if not already present -- */
  if (!document.getElementById('sk-shimmer-style')) {
    var sk = document.createElement('style');
    sk.id = 'sk-shimmer-style';
    sk.textContent = '@keyframes skshimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}';
    document.head.appendChild(sk);
  }

  /* ══════════════════════════════════════════════════════════
     WORLD NEWS — Server-side pagination with client-side cache.
     Each page is fetched from Flask exactly once, then cached.
     Navigating back to a visited page renders instantly.
  ══════════════════════════════════════════════════════════ */

  var FLASK_BASE  = '';
  var PER_PAGE    = 8;
  var currentPage = 1;
  var totalPages  = 1;
  var totalCount  = 0;

  /* Page cache: { [pageNumber]: { articles, total, total_pages } } */
  var PAGE_CACHE  = {};

  /* Sidebar / lead data — fetched once on boot */
  var HERO        = null;   // null = not yet loaded (newest published article)
  var TRENDING    = null;   // null = not yet loaded

  /* ── Helpers ──────────────────────────────────────────── */

  var FALLBACK_IMG = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';

  function safeImg(url) { return (url && url.trim()) ? url : FALLBACK_IMG; }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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
      el.onclick = function () { window.location.href = '/article/' + article.id + '?source=world_news'; };
    } else {
      el.style.cursor = '';
      el.onclick = null;
    }

    el.innerHTML =
      '<img src="' + safeImg(article.image_url) + '" alt="' + esc(article.title) + '" ' +
        'onerror="this.src=\'' + FALLBACK_IMG + '\'">' +
      '<div class="wn-lead-overlay"></div>' +
      '<div class="wn-lead-badge">LEAD STORY</div>' +
      '<div class="wn-lead-body">' +
        '<div class="wn-lead-region">' +
          '<svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>' +
          'World News' +
        '</div>' +
        '<h2 class="wn-lead-title">' + esc(article.title) + '</h2>' +
        '<p class="wn-lead-excerpt">' + esc(article.summary) + '</p>' +
        '<div class="wn-lead-meta">' +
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

    var top5 = articles.slice(0, 5);
    el.innerHTML = top5.map(function (item, i) {
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      var click = item.id
        ? ' onclick="window.location.href=\'/article/' + item.id + '?source=world_news\'" style="cursor:pointer"'
        : '';
      return (
        '<div class="trending-item"' + click + '>' +
          '<div class="trending-num">' + num + '</div>' +
          '<div class="trending-body">' +
            '<div class="trending-region">World News</div>' +
            '<div class="trending-title">' + esc(item.title) + '</div>' +
            '<div class="trending-time">' + esc(item.pub_date) + '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /* ── Articles Grid ────────────────────────────────────── */

  function renderArticles(articles, page, total) {
    var container = document.getElementById('articles-container');
    if (!container) return;

    if (!articles || !articles.length) {
      container.innerHTML = '<div style="padding:48px;text-align:center;color:#888;">No articles found.</div>';
      updateCount(0, 0, total);
      return;
    }

    var start = (page - 1) * PER_PAGE + 1;
    var end   = start + articles.length - 1;

    container.innerHTML = articles.map(function (a) {
      var click = a.id
        ? ' onclick="window.location.href=\'/article/' + a.id + '?source=world_news\'" style="cursor:pointer"'
        : '';
      return (
        '<div class="wn-article-item"' + click + '>' +
          '<div class="wn-article-img-wrap">' +
            '<img src="' + safeImg(a.image_url) + '" alt="' + esc(a.title) + '" loading="lazy" ' +
              'onerror="this.src=\'' + FALLBACK_IMG + '\'">' +
          '</div>' +
          '<div class="wn-article-body">' +
            '<div class="wn-article-top">' +
              '<div class="wn-article-tags">' +
                '<span class="wn-article-region-tag">World News</span>' +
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
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    updateCount(start, end, total);
  }

  function updateCount(from, to, total) {
    var el = document.getElementById('results-count');
    if (!el) return;
    el.innerHTML = 'Showing <span>' + from + '\u2013' + to + '</span> of <span>' + total + '</span> stories';
  }

  /* ── Pagination ───────────────────────────────────────── */

  function isMobile() { return window.innerWidth <= 480; }

  function buildPageRange(current, total) {
    var WIN = 5, half = Math.floor(WIN / 2);
    var start = current - half;
    var end   = current + half;
    if (start < 1)     { start = 1;     end = Math.min(WIN, total); }
    if (end > total)   { end = total;   start = Math.max(1, total - WIN + 1); }
    var pages = [];
    for (var i = start; i <= end; i++) pages.push(i);
    return pages;
  }

  function renderPagination(page, tPages, total) {
    var pag  = document.getElementById('pagination');
    var info = document.getElementById('pagination-info');
    if (!pag || !info) return;

    var html   = '';
    var mobile = isMobile();

    if (mobile) {
      html += '<button class=\"wn-page-btn wn-page-btn--icon\"' + (page === 1 ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(1)\" title=\"First page\">' +
        '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"><polyline points=\"11 18 5 12 11 6\"/><polyline points=\"18 18 12 12 18 6\"/></svg>' +
        '</button>';
      html += '<button class=\"wn-page-btn wn-page-btn--icon\"' + (page === 1 ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(' + (page - 1) + ')\" title=\"Previous page\">' +
        '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"><polyline points=\"15 18 9 12 15 6\"/></svg>' +
        '</button>';
      html += '<div class=\"wn-page-nums\">';
      buildPageRange(page, tPages).forEach(function (n) {
        html += '<button class=\"wn-page-num' + (n === page ? ' active' : '') +
          '\" onclick=\"wn_goToPage(' + n + ')\">' + n + '</button>';
      });
      html += '</div>';
      html += '<button class=\"wn-page-btn wn-page-btn--icon\"' + (page === tPages ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(' + (page + 1) + ')\" title=\"Next page\">' +
        '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"><polyline points=\"9 18 15 12 9 6\"/></svg>' +
        '</button>';
      html += '<button class=\"wn-page-btn wn-page-btn--icon\"' + (page === tPages ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(' + tPages + ')\" title=\"Last page\">' +
        '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"><polyline points=\"6 18 12 12 6 6\"/><polyline points=\"13 18 19 12 13 6\"/></svg>' +
        '</button>';
    } else {
      html += '<button class=\"wn-page-btn\"' + (page === 1 ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(1)\" title=\"First page\">' +
        '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polyline points=\"11 18 5 12 11 6\"/><polyline points=\"18 18 12 12 18 6\"/></svg>' +
        'First</button>';
      html += '<button class=\"wn-page-btn\"' + (page === 1 ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(' + (page - 1) + ')\" title=\"Previous page\">' +
        '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polyline points=\"15 18 9 12 15 6\"/></svg>' +
        'Prev</button>';
      html += '<div class=\"wn-page-nums\">';
      buildPageRange(page, tPages).forEach(function (n) {
        html += '<button class=\"wn-page-num' + (n === page ? ' active' : '') +
          '\" onclick=\"wn_goToPage(' + n + ')\">' + n + '</button>';
      });
      html += '</div>';
      html += '<button class=\"wn-page-btn\"' + (page === tPages ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(' + (page + 1) + ')\" title=\"Next page\">' +
        'Next<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polyline points=\"9 18 15 12 9 6\"/></svg>' +
        '</button>';
      html += '<button class=\"wn-page-btn\"' + (page === tPages ? ' disabled' : '') +
        ' onclick=\"wn_goToPage(' + tPages + ')\" title=\"Last page\">' +
        'Last<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polyline points=\"6 18 12 12 6 6\"/><polyline points=\"13 18 19 12 13 6\"/></svg>' +
        '</button>';
    }

    pag.innerHTML  = html;
    info.innerHTML = 'Page <span>' + page + '</span> of <span>' + tPages + '</span>' +
      '  \u00b7  <span>' + total + '</span> total stories';
  }

  /* ── Skeletons ────────────────────────────────────────── */

  function showArticlesSkeleton() {
    var container = document.getElementById('articles-container');
    if (!container) return;
    var h = '';
    for (var i = 0; i < PER_PAGE; i++) {
      h += '<div class="wn-article-item" style="pointer-events:none;">' +
        '<div class="wn-article-img-wrap" style="background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;"></div>' +
        '<div class="wn-article-body">' +
          '<div class="wn-article-top">' +
            '<div style="display:flex;gap:8px;margin-bottom:10px;"><div style="height:18px;width:80px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div></div>' +
            '<div style="height:16px;width:95%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:8px;"></div>' +
            '<div style="height:16px;width:75%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:10px;"></div>' +
            '<div style="height:11px;width:90%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:6px;"></div>' +
            '<div style="height:11px;width:60%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div>' +
          '</div>' +
          '<div class="wn-article-bottom" style="margin-top:14px;"><div style="height:10px;width:100px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div></div>' +
        '</div>' +
      '</div>';
    }
    container.innerHTML = h;
  }

  function showFullLoadingState() {
    var lead = document.getElementById('lead-story');
    if (lead) {
      lead.innerHTML =
        '<div style="position:relative;width:100%;min-height:340px;border-radius:8px;overflow:hidden;' +
        'background:linear-gradient(90deg,#ddd 25%,#e8e8e8 50%,#ddd 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;">' +
          '<div style="position:absolute;bottom:0;left:0;right:0;padding:28px 24px;">' +
            '<div style="height:12px;width:80px;background:rgba(255,255,255,0.3);border-radius:3px;margin-bottom:14px;"></div>' +
            '<div style="height:22px;width:85%;background:rgba(255,255,255,0.35);border-radius:4px;margin-bottom:10px;"></div>' +
            '<div style="height:22px;width:65%;background:rgba(255,255,255,0.25);border-radius:4px;margin-bottom:16px;"></div>' +
            '<div style="height:12px;width:120px;background:rgba(255,255,255,0.2);border-radius:3px;"></div>' +
          '</div>' +
        '</div>';
    }
    var sidebar = document.getElementById('sidebar-trending-list');
    if (sidebar) {
      var s = '';
      for (var i = 0; i < 5; i++) {
        s += '<div style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid #f0f0f0;">' +
          '<div style="width:28px;min-width:28px;height:28px;border-radius:4px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;"></div>' +
          '<div style="flex:1;">' +
            '<div style="height:10px;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;margin-bottom:7px;"></div>' +
            '<div style="height:10px;width:70%;background:linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%);background-size:200% 100%;animation:skshimmer 1.4s infinite;border-radius:3px;"></div>' +
          '</div>' +
        '</div>';
      }
      sidebar.innerHTML = s;
    }
    showArticlesSkeleton();
  }

  /* ── Core: display a page (from cache or server) ──────── */

  function showPage(page) {
    /* Already on this page — do nothing */
    if (page === currentPage && PAGE_CACHE[page]) return;

    currentPage = page;

    /* Cache hit — render instantly, no skeleton, no fetch */
    if (PAGE_CACHE[page]) {
      var cached = PAGE_CACHE[page];
      renderArticles(cached.articles, page, cached.total);
      renderPagination(page, cached.total_pages, cached.total);
      return;
    }

    /* Cache miss — show skeleton and fetch from server */
    showArticlesSkeleton();

    fetch(FLASK_BASE + '/api/world-news/page?page=' + page + '&per_page=' + PER_PAGE)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        /* Store in cache */
        PAGE_CACHE[data.page] = {
          articles:    data.articles,
          total:       data.total,
          total_pages: data.total_pages
        };
        totalPages = data.total_pages;
        totalCount = data.total;

        /* If this response is still for the page the user is on, render it */
        if (data.page === currentPage) {
          renderArticles(data.articles, data.page, data.total);
          renderPagination(data.page, data.total_pages, data.total);
        }
      })
      .catch(function (err) {
        console.error('World News page ' + page + ' error:', err);
        var container = document.getElementById('articles-container');
        if (container) container.innerHTML = '<div style="padding:48px;text-align:center;color:#c0392b;font-size:14px;">Could not load articles. Is Flask running?</div>';
      });
  }

  /* ── Boot: fetch page 1 + sidebar/lead (once only) ────── */

  function boot() {
    showFullLoadingState();

    fetch(FLASK_BASE + '/api/world-news/page?page=1&per_page=' + PER_PAGE)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        /* Cache page 1 and meta */
        PAGE_CACHE[1] = {
          articles:    data.articles,
          total:       data.total,
          total_pages: data.total_pages
        };
        totalPages = data.total_pages;
        totalCount = data.total;
        currentPage = 1;

        /* Lead + sidebar rendered once, never again */
        HERO     = data.hero     || [];
        TRENDING = data.trending || [];
        renderLead(HERO[0] || null);
        renderSidebarTrending(TRENDING);

        renderArticles(data.articles, 1, data.total);
        renderPagination(1, data.total_pages, data.total);
      })
      .catch(function (err) {
        console.error('World News boot error:', err);

        var lead = document.getElementById('lead-story');
        if (lead) lead.innerHTML = '<div style="padding:48px;text-align:center;color:#c0392b;font-size:14px;">Could not load lead story. Is Flask running?</div>';

        var sidebar = document.getElementById('sidebar-trending-list');
        if (sidebar) sidebar.innerHTML = '<div style="padding:24px 0;text-align:center;color:#c0392b;font-size:13px;">Could not load trending stories.</div>';

        var container = document.getElementById('articles-container');
        if (container) container.innerHTML = '<div style="padding:48px;text-align:center;color:#c0392b;font-size:14px;">Could not load articles. Is Flask running?</div>';
      });
  }

  /* ── Public: called by pagination buttons ─────────────── */

  window.wn_goToPage = function (page) {
    page = Math.max(1, Math.min(page, totalPages));

    /* Already on this page — ignore */
    if (page === currentPage) return;

    showPage(page);

    var c = document.getElementById('articles-container');
    if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ── Start ────────────────────────────────────────────── */
  boot();

})();