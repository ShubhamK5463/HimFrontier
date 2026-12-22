/* ── Constants ── */
  var CAT_LABEL = {
    army: 'Indian Army', navy: 'Indian Navy',
    airforce: 'Indian Airforce', drdo: 'DRDO',
    cyber: 'Cyber Security', world: 'World'
  };
  var CAT_CLASS = {
    army: 'cat-army', navy: 'cat-navy',
    airforce: 'cat-airforce', drdo: 'cat-drdo',
    cyber: 'cat-cyber', world: 'cat-world'
  };
  var BLANK = 'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%22600%22 height%3D%22400%22 viewBox%3D%220 0 600 400%22%3E%3Crect width%3D%22600%22 height%3D%22400%22 fill%3D%22%23d0d0d0%22%2F%3E%3Cg opacity%3D%22.45%22%3E%3Crect x%3D%22263%22 y%3D%22163%22 width%3D%2274%22 height%3D%2254%22 rx%3D%226%22 fill%3D%22%23888%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%2213%22 fill%3D%22%23d0d0d0%22%2F%3E%3Ccircle cx%3D%22300%22 cy%3D%22193%22 r%3D%228%22 fill%3D%22%23888%22%2F%3E%3Crect x%3D%22275%22 y%3D%22158%22 width%3D%2214%22 height%3D%228%22 rx%3D%222%22 fill%3D%22%23888%22%2F%3E%3C%2Fg%3E%3Ctext x%3D%22300%22 y%3D%22248%22 font-family%3D%22sans-serif%22 font-size%3D%2213%22 fill%3D%22%23999%22 text-anchor%3D%22middle%22%3ENo image provided%3C%2Ftext%3E%3C%2Fsvg%3E';
  var FALLBACK_IMG = BLANK;

  /* ── Helpers ── */
  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function getArticleId() {
    var parts = window.location.pathname.split('/');
    var id = parts[parts.length - 1] || parts[parts.length - 2];
    return parseInt(id, 10) || null;
  }

  function initials(name) {
    if (!name || name.trim() === '') return 'HF';
    var parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /* ── Clock ── */
  function updateClock() {
    var now = new Date();
    var h = String(now.getHours()).padStart(2,'0');
    var m = String(now.getMinutes()).padStart(2,'0');
    var s = String(now.getSeconds()).padStart(2,'0');
    var el = document.getElementById('clock');
    if (el) el.textContent = h + ':' + m + ':' + s;
    var days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var dd = document.getElementById('day-date');
    if (dd) dd.textContent = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate() + ' ' + now.getFullYear();
  }
  setInterval(updateClock, 1000);
  updateClock();

  /* ── Ticker — dynamic from /api/top-news ── */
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
      return articles.map(function(a) {
        var cat = (a.category || a.tag || '').toUpperCase();
        var badge = cat ? '<span style="color:var(--accent);font-weight:700;margin-right:6px;">[' + cat + ']</span>' : '';
        var title = (a.title || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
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
          var html = buildTickerContent(all);
          tickerText.innerHTML = html + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' + html;
        }
        startTicker();
      })
      .catch(function() {
        startTicker();
      });
  })();

  /* ── Mobile nav ── */
  var hamburger = document.getElementById('hamburger');
  var mobileNav = document.getElementById('mobile-nav');
  var mobileOverlay = document.getElementById('mobile-overlay');
  var mobileClose = document.getElementById('mobile-close');
  function openMobileNav() { mobileNav.classList.add('open'); mobileOverlay.classList.add('show'); }
  function closeMobileNav() { mobileNav.classList.remove('open'); mobileOverlay.classList.remove('show'); }
  if (hamburger) hamburger.addEventListener('click', openMobileNav);
  if (mobileClose) mobileClose.addEventListener('click', closeMobileNav);
  if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobileNav);

  /* Mobile search */
  var mobileSearchBtn = document.getElementById('mobile-search-btn');
  var mobileSearchBar = document.getElementById('mobile-search-overlay');
  var mobileSearchClose = document.getElementById('mobile-search-close');
  if (mobileSearchBtn) mobileSearchBtn.addEventListener('click', function() { mobileSearchBar.classList.add('open'); document.getElementById('mobile-search-input').focus(); });
  if (mobileSearchClose) mobileSearchClose.addEventListener('click', function() { mobileSearchBar.classList.remove('open'); });

  /* ── Reading Progress ── */
  window.addEventListener('scroll', function() {
    var el = document.getElementById('read-progress');
    if (!el) return;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? (window.scrollY / docH) * 100 : 0;
    el.style.width = Math.min(pct, 100) + '%';
  });

  /* ── Share functions ── */
  function shareTwitter() {
    var url = encodeURIComponent(window.location.href);
    var title = encodeURIComponent(document.getElementById('art-title').textContent || 'HimFrontier');
    window.open('https://twitter.com/intent/tweet?url=' + url + '&text=' + title, '_blank', 'width=600,height=400');
  }
  function shareFacebook() {
    var url = encodeURIComponent(window.location.href);
    window.open('https://www.facebook.com/sharer/sharer.php?u=' + url, '_blank', 'width=600,height=400');
  }
  function copyLink() {
    navigator.clipboard.writeText(window.location.href).then(function() {
      var toast = document.getElementById('copy-toast');
      toast.classList.add('show');
      setTimeout(function() { toast.classList.remove('show'); }, 2200);
    }).catch(function() {
      prompt('Copy this link:', window.location.href);
    });
  }

  /* ── Render article ── */
  function renderArticle(a) {
    document.title = (a.title || 'Article') + ' — HimFrontier';

    /* breadcrumb */
    var catLabel = CAT_LABEL[a.category] || 'Defence';
    document.getElementById('bc-category').textContent = catLabel;
    document.getElementById('bc-title').textContent = a.title || '';

    /* badge */
    var badge = document.getElementById('art-badge');
    badge.textContent = catLabel;
    badge.className = 'article-cat-badge ' + (CAT_CLASS[a.category] || '');

    /* headline + summary */
    document.getElementById('art-title').textContent = a.title || '';
    document.getElementById('art-summary').textContent = a.summary || '';
    if (!a.summary) document.getElementById('art-summary').style.display = 'none';

    /* meta */
    var author = (a.author || '').trim();
    document.getElementById('art-author').textContent = author || 'HimFrontier Staff';
    document.getElementById('art-avatar').textContent = initials(author || 'HimFrontier');
    document.getElementById('art-date').textContent = a.pub_date || '';

    /* hero image */
    var img = document.getElementById('art-img');
    img.src = (a.image_url && a.image_url.trim()) ? a.image_url : BLANK;
    img.alt = a.title || '';
    img.onerror = function() { this.src = BLANK; };

    /* body */
    var bodyEl = document.getElementById('art-body');
    if (a.body && a.body.trim()) {
      // Render body: support basic markdown-style paragraphs
      var raw = a.body.trim();
      // Split on double newlines for paragraphs
      var paragraphs = raw.split(/\n{2,}/);
      var html = paragraphs.map(function(p) {
        p = p.trim();
        if (!p) return '';
        // headings
        if (p.startsWith('### ')) return '<h3>' + escapeHtml(p.slice(4)) + '</h3>';
        if (p.startsWith('## ')) return '<h2>' + escapeHtml(p.slice(3)) + '</h2>';
        // blockquote
        if (p.startsWith('> ')) return '<blockquote>' + escapeHtml(p.slice(2)) + '</blockquote>';
        // bold inline
        var line = escapeHtml(p).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return '<p>' + line + '</p>';
      }).join('');
      bodyEl.innerHTML = html || '<p>' + escapeHtml(raw) + '</p>';
    } else {
      // No body — show a clear, informative notice instead of blank space
      var hint = a.category === 'world_news'
        ? 'World news articles show a summary only. Add a body in the admin panel to show the full story here.'
        : 'This article was published with a summary only. A full body has not been added yet.';
      bodyEl.innerHTML =
        '<div class="no-body-placeholder">' +
          '<span class="no-body-icon">📰</span>' +
          '<strong>Full article body not available</strong>' +
          escapeHtml(hint) +
          '<span class="no-body-hint">Editors: add body content via the admin panel to populate this section.</span>' +
        '</div>';
    }

    /* tags */
    if (a.tag) {
      var tagsEl = document.getElementById('art-tags');
      tagsEl.style.display = 'flex';
      var pill = document.createElement('span');
      pill.className = 'tag-pill';
      pill.textContent = '#' + a.tag;
      tagsEl.appendChild(pill);
      if (a.category) {
        var pill2 = document.createElement('span');
        pill2.className = 'tag-pill';
        pill2.textContent = '#' + (CAT_LABEL[a.category] || a.category).replace(/\s+/g, '').toLowerCase();
        tagsEl.appendChild(pill2);
      }
    }

    /* show */
    document.getElementById('article-loading').style.display = 'none';
    document.getElementById('article-content').style.display = '';
  }

  /* ── Render related articles ── */
  function renderRelated(articles, currentId) {
    var list = document.getElementById('related-list');
    var items = articles.filter(function(a) { return a.id !== currentId; }).slice(0, 5);
    if (!items.length) {
      list.innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">No related articles found.</div>';
      return;
    }
    list.innerHTML = items.map(function(a) {
      var catLabel = CAT_LABEL[a.category] || 'Defence';
      return '<div class="related-item" onclick="location.href=\'/article/' + a.id + '\'">' +
        '<img class="related-item-img" src="' + escapeHtml(a.image_url || BLANK) + '" alt="" onerror="this.src=\'' + BLANK + '\'">' +
        '<div class="related-item-body">' +
          '<div class="related-item-cat">' + escapeHtml(catLabel) + '</div>' +
          '<div class="related-item-title">' + escapeHtml(a.title || '') + '</div>' +
          '<div class="related-item-date">' + escapeHtml(a.pub_date || '') + '</div>' +
        '</div></div>';
    }).join('');
  }

  /* ── Load article ── */
  async function loadArticle() {
    var articleId = getArticleId();
    if (!articleId) {
      document.getElementById('article-loading').style.display = 'none';
      document.getElementById('article-error').style.display = '';
      document.getElementById('article-error-msg').textContent = 'Invalid article URL.';
      return;
    }

    // Detect source and preview flag from URL query params
    var urlParams = new URLSearchParams(window.location.search);
    var source  = urlParams.get('source')  || '';
    var preview = urlParams.get('preview') || '';

    try {
      // Fetch the specific article — route to correct API based on source table
      var apiUrl;
      if (source === 'cyber_news') {
        // Cyber articles live in cyber_news table, served by /api/cyber/article/<id>
        apiUrl = '/api/cyber/article/' + articleId;
        if (preview) apiUrl += '?preview=' + encodeURIComponent(preview);
      } else {
        apiUrl = '/api/article/' + articleId;
        var qparts = [];
        if (source)  qparts.push('source='  + encodeURIComponent(source));
        if (preview) qparts.push('preview=' + encodeURIComponent(preview));
        if (qparts.length) apiUrl += '?' + qparts.join('&');
      }
      var res = await fetch(apiUrl);
      if (!res.ok) {
        throw new Error('Article not found (HTTP ' + res.status + ')');
      }
      var article = await res.json();
      if (article.error) throw new Error(article.error);

      renderArticle(article);

      // Fetch related articles — routed by source table
      try {
        if (source === 'world_news') {
          var wnRes = await fetch('/api/world-news');
          if (wnRes.ok) {
            var wnData = await wnRes.json();
            var wnAll = (wnData.trending || []).concat(wnData.latest || []);
            renderRelated(wnAll, article.id);
          } else {
            throw new Error('no related');
          }
        } else if (source === 'cyber_news') {
          var cnRes = await fetch('/api/cyber');
          if (cnRes.ok) {
            var cnData = await cnRes.json();
            var cnAll = (cnData.hero || []).concat(cnData.list || []);
            renderRelated(cnAll, article.id);
          } else {
            throw new Error('no related');
          }
        } else {
          var tab = article.category === 'world' ? 'world' : (article.category || 'latest');
          var relRes = await fetch('/api/indian-defence?tab=' + encodeURIComponent(tab));
          if (relRes.ok) {
            var relData = await relRes.json();
            var all = (relData.hero || []).concat(relData.list || []);
            renderRelated(all, article.id);
          } else {
            throw new Error('no related');
          }
        }
      } catch(e) {
        // fallback: fetch latest from appropriate source
        try {
          if (source === 'world_news') {
            var wnFb = await fetch('/api/world-news');
            if (wnFb.ok) {
              var wnFbData = await wnFb.json();
              renderRelated((wnFbData.trending || []).concat(wnFbData.latest || []), article.id);
            } else {
              document.getElementById('related-list').innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Could not load related articles.</div>';
            }
          } else if (source === 'cyber_news') {
            var cnFb = await fetch('/api/cyber');
            if (cnFb.ok) {
              var cnFbData = await cnFb.json();
              renderRelated((cnFbData.hero || []).concat(cnFbData.list || []), article.id);
            } else {
              document.getElementById('related-list').innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Could not load related articles.</div>';
            }
          } else {
            var latestRes = await fetch('/api/indian-defence?tab=latest');
            if (latestRes.ok) {
              var latestData = await latestRes.json();
              var allLatest = (latestData.hero || []).concat(latestData.list || []);
              renderRelated(allLatest, article.id);
            } else {
              document.getElementById('related-list').innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Could not load related articles.</div>';
            }
          }
        } catch(e2) {
          document.getElementById('related-list').innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Could not load related articles.</div>';
        }
      }

    } catch (err) {
      document.getElementById('article-loading').style.display = 'none';
      document.getElementById('article-error').style.display = '';
      document.getElementById('article-error-msg').textContent = err.message || 'Could not load article.';
    }
  }

  loadArticle();