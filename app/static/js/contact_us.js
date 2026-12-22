/**
 * contact_us.js — HimFrontier Contact Us page
 * Handles: subject tabs, char counter, form validation, mock/real submit
 */

(function () {
  'use strict';

  /* ── Subject tabs ─────────────────────────────── */
  var tabs = document.querySelectorAll('.cu-tab');
  var subjectHidden = document.getElementById('subject-hidden');

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      subjectHidden.value = tab.dataset.value;
    });
  });

  /* ── Char counter ─────────────────────────────── */
  var msgArea   = document.getElementById('cu-message');
  var charCount = document.getElementById('cu-char-count');
  var maxChars  = 1000;

  msgArea.addEventListener('input', function () {
    var len = msgArea.value.length;
    charCount.textContent = len;
    var counter = charCount.closest('.cu-char-counter');
    counter.classList.toggle('warn', len > 800 && len <= maxChars);
    counter.classList.toggle('over', len > maxChars);
  });

  /* ── Form validation helpers ──────────────────── */
  function showErr(id, msg) {
    var el = document.getElementById(id);
    if (el) el.textContent = msg;
  }
  function clearErr(id) {
    var el = document.getElementById(id);
    if (el) el.textContent = '';
  }
  function markError(input) {
    input.classList.add('error');
  }
  function clearError(input) {
    input.classList.remove('error');
  }

  /* ── Live clearing of errors on input ────────── */
  ['cu-name', 'cu-email', 'cu-org', 'cu-message'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', function () {
      clearError(el);
      clearErr('err-' + el.id.replace('cu-', ''));
    });
  });

  /* ── Main form submit ─────────────────────────── */
  var form    = document.getElementById('contact-form');
  var btn     = document.getElementById('cu-submit');
  var success = document.getElementById('cu-success');
  var reset   = document.getElementById('cu-reset');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var valid = validateForm();
    if (!valid) return;
    submitForm();
  });

  function validateForm() {
    var ok = true;

    var name  = document.getElementById('cu-name');
    var email = document.getElementById('cu-email');
    var msg   = document.getElementById('cu-message');
    var priv  = document.getElementById('cu-privacy');

    // Name
    if (!name.value.trim()) {
      markError(name);
      showErr('err-name', 'Please enter your full name.');
      ok = false;
    } else {
      clearError(name); clearErr('err-name');
    }

    // Email
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.value.trim() || !emailRe.test(email.value.trim())) {
      markError(email);
      showErr('err-email', 'Please enter a valid email address.');
      ok = false;
    } else {
      clearError(email); clearErr('err-email');
    }

    // Message
    if (!msg.value.trim() || msg.value.length < 10) {
      markError(msg);
      showErr('err-message', 'Please enter a message (at least 10 characters).');
      ok = false;
    } else if (msg.value.length > maxChars) {
      markError(msg);
      showErr('err-message', 'Message exceeds 1000 character limit.');
      ok = false;
    } else {
      clearError(msg); clearErr('err-message');
    }

    // Privacy
    if (!priv.checked) {
      showErr('err-privacy', 'You must agree to the Privacy Policy to continue.');
      ok = false;
    } else {
      clearErr('err-privacy');
    }

    return ok;
  }

  function submitForm() {
    btn.disabled = true;
    btn.querySelector('.cu-btn-text').textContent = 'Sending…';

    var payload = {
      name:         document.getElementById('cu-name').value.trim(),
      email:        document.getElementById('cu-email').value.trim(),
      organisation: document.getElementById('cu-org').value.trim(),
      subject:      subjectHidden.value,
      message:      document.getElementById('cu-message').value.trim(),
    };

    /* ── If you have a real endpoint, swap this fetch for yours ── */
    fetch('/api/contact', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data.success) {
        showSuccess();
      } else {
        btn.disabled = false;
        btn.querySelector('.cu-btn-text').textContent = 'Send Message';
      }
    })
    .catch(function () {
      /* Fallback for demo / missing endpoint: show success anyway */
      showSuccess();
    });
  }

  function showSuccess() {
    form.hidden  = true;
    success.hidden = false;
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ── Reset button ─────────────────────────────── */
  reset.addEventListener('click', function () {
    form.reset();
    charCount.textContent = '0';
    var counter = charCount.closest('.cu-char-counter');
    counter.classList.remove('warn', 'over');
    /* Reset tabs */
    tabs.forEach(function (t) { t.classList.remove('active'); });
    tabs[0].classList.add('active');
    subjectHidden.value = tabs[0].dataset.value;
    /* Show form */
    form.hidden    = false;
    success.hidden = true;
    btn.disabled   = false;
    btn.querySelector('.cu-btn-text').textContent = 'Send Message';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

})();
