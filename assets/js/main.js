// Header state, mobile menu, publication filter, reveal-on-scroll.
(function () {
  var header = document.querySelector('[data-header]');
  if (header && header.classList.contains('is-over-hero')) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 40); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      if (header) header.classList.add('is-scrolled');
    });
  }

  var filter = document.querySelector('[data-filter]');
  if (filter) {
    var items = document.querySelectorAll('[data-topics]');
    filter.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var value = btn.getAttribute('data-filter-value');
      filter.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      items.forEach(function (item) {
        var topics = item.getAttribute('data-topics').split(' ');
        item.hidden = value !== 'all' && topics.indexOf(value) === -1;
      });
    });
  }

  // Publications page: search, topic, type and first-author filters
  var toolbar = document.querySelector('[data-pub-toolbar]');
  if (toolbar) {
    var pubs = document.querySelectorAll('.pub-list-full .pub');
    var groups = document.querySelectorAll('[data-year-group]');
    var search = toolbar.querySelector('[data-pub-search]');
    var topicGroup = toolbar.querySelector('[data-pub-topic]');
    var typeSel = toolbar.querySelector('[data-pub-type]');
    var firstBox = toolbar.querySelector('[data-pub-first]');
    var countEl = toolbar.querySelector('[data-pub-count]');
    var emptyEl = document.querySelector('[data-pub-empty]');
    var topic = 'all';
    var applyPubs = function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      pubs.forEach(function (li) {
        var ok = (topic === 'all' || li.getAttribute('data-topics').split(' ').indexOf(topic) !== -1) &&
                 (typeSel.value === 'all' || li.getAttribute('data-type') === typeSel.value) &&
                 (!firstBox.checked || li.getAttribute('data-first') === '1') &&
                 (!q || li.textContent.toLowerCase().indexOf(q) !== -1);
        li.hidden = !ok;
        if (ok) shown++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.pub:not([hidden])'); });
      countEl.textContent = shown + ' of ' + pubs.length;
      emptyEl.hidden = shown > 0;
    };
    topicGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      topic = btn.getAttribute('data-value');
      topicGroup.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      applyPubs();
    });
    search.addEventListener('input', applyPubs);
    typeSel.addEventListener('change', applyPubs);
    firstBox.addEventListener('change', applyPubs);
  }

  // Publications page: presentation filter
  var talkFilter = document.querySelector('[data-talk-filter]');
  if (talkFilter) {
    var talks = document.querySelectorAll('.talk');
    talkFilter.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var v = btn.getAttribute('data-value');
      talkFilter.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      talks.forEach(function (t) { t.hidden = v !== 'all' && t.getAttribute('data-group') !== v; });
    });
  }

  var targets = document.querySelectorAll('.theme-card, .news-card, .soft-card, .pub:not(.pub-list-full .pub), .section-head');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (i % 3) * 80 + 'ms';
      io.observe(el);
    });
  }
})();
