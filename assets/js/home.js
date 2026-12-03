(function () {
  'use strict';

  // ---- Highlight the tab of the section in view ----
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[href^="#"]'));
  var sections = tabs
    .map(function (t) { return document.querySelector(t.getAttribute('href')); })
    .filter(Boolean);

  function setActive(id) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('href') === '#' + id;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
  }

  function update() {
    if (!sections.length) return;
    var bar = document.querySelector('.topbar');
    var line = window.scrollY + (bar ? bar.offsetHeight : 0) + window.innerHeight * 0.25;
    var current = sections[0].id;
    sections.forEach(function (s) { if (s.offsetTop <= line) current = s.id; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1].id;
    }
    setActive(current);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update);
  update();

  // ---- Light / dark toggle ----
  var root = document.documentElement;
  var toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var cur = root.getAttribute('data-theme');
      if (!cur) cur = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // ---- Abstract / BibTeX drawers (one open per paper) ----
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-toggle]');
    if (!btn) return;
    var pub = btn.closest('.pub');
    pub.querySelectorAll('[data-toggle]').forEach(function (b) {
      var drawer = pub.querySelector('[data-drawer="' + b.getAttribute('data-toggle') + '"]');
      var open = b === btn && b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (drawer) drawer.hidden = !open;
    });
  });

  // ---- Email links: the address is stored reversed in the markup ----
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.js-email');
    if (!a) return;
    var rev = function (s) { return (s || '').split('').reverse().join(''); };
    var user = rev(a.getAttribute('data-u'));
    var domain = rev(a.getAttribute('data-d'));
    if (user && domain) {
      e.preventDefault();
      window.location.href = 'mailto:' + user + '@' + domain;
    }
  });

  // ---- Fade the bottom of the news box until it is scrolled to the end ----
  var news = document.querySelector('.news-scroll');
  if (news) {
    var check = function () {
      news.classList.toggle('at-end', news.scrollTop + news.clientHeight >= news.scrollHeight - 4);
    };
    news.addEventListener('scroll', check, { passive: true });
    check();
  }
})();
