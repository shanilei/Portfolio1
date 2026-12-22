// Landing page motion (styles at the end of site.css).
// The headline words rise in with CSS alone; this file adds the cursor lean on the hero haze
// and makes the hero tags interactive. Reduced motion keeps the tags working but nothing moves.
(function () {
  var intro = document.querySelector('.intro');
  if (!intro) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- Haze leans toward the cursor (mouse only, max ~40px) ----------
  (function () {
    if (reduce || !fine) return;
    var hazes = Array.prototype.map.call(intro.querySelectorAll('.haze'), function (el) {
      return { el: el, depth: el.classList.contains('apricot') ? -0.7 : 1, x: 0, y: 0 };
    });
    var tx = 0, ty = 0, running = false;
    function frame() {
      var moving = false;
      hazes.forEach(function (h) {
        var gx = tx * 40 * h.depth, gy = ty * 24 * h.depth;
        h.x += (gx - h.x) * 0.06; h.y += (gy - h.y) * 0.06;
        if (Math.abs(gx - h.x) > 0.1 || Math.abs(gy - h.y) > 0.1) moving = true;
        h.el.style.transform = 'translate3d(' + h.x.toFixed(2) + 'px,' + h.y.toFixed(2) + 'px,0)';
      });
      running = moving;
      if (moving) requestAnimationFrame(frame);
    }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || window.scrollY > intro.offsetHeight) return;
      tx = e.clientX / window.innerWidth * 2 - 1;
      ty = e.clientY / window.innerHeight * 2 - 1;
      if (!running) { running = true; requestAnimationFrame(frame); }
    }, { passive: true });
  })();

  // ---------- Tags: highlight matching projects, tint the hero, jump to the first match ----------
  var gallery = document.querySelector('.works .gallery');
  var tagList = intro.querySelector('.tags');
  if (!gallery || !tagList) return;
  // only turn the tags into buttons when the matching styles in site.css are loaded
  // (an old cached site.css would otherwise show bare, unstyled buttons)
  if (getComputedStyle(document.documentElement).getPropertyValue('--wow-css').trim() !== '4') return;
  var MAP = {
    'Product design': ['Product design'],
    'AI': ['AI'],
    'UX research': ['UX research'],
    'Interaction design': ['Mobile', 'UI', 'Complex UX']
  };
  var cards = Array.prototype.map.call(gallery.querySelectorAll('.card'), function (card) {
    return { el: card, tags: Array.prototype.map.call(card.querySelectorAll('.disciplines .tag'), function (t) { return t.textContent.trim(); }) };
  });
  gallery.classList.add('wow-ready');
  var active = null, clearTimer = null;

  function matches(name) {
    var want = MAP[name] || [name];
    return cards.filter(function (c) { return c.tags.some(function (t) { return want.indexOf(t) > -1; }); });
  }
  function setActive(tag) {
    clearTimeout(clearTimer);
    if (active === tag) return;
    if (active) active.li.classList.remove('is-active');
    active = tag;
    tag.li.classList.add('is-active');
    intro.setAttribute('data-tint', tag.color);
    gallery.classList.add('wow-filtering');
    cards.forEach(function (c) { c.el.classList.toggle('wow-match', tag.hits.indexOf(c) > -1); });
  }
  function clearActive(tag) {
    if (tag && active !== tag) return;
    if (active) active.li.classList.remove('is-active');
    active = null;
    intro.removeAttribute('data-tint');
    gallery.classList.remove('wow-filtering');
    cards.forEach(function (c) { c.el.classList.remove('wow-match'); });
  }
  function goTo(tag) {
    var first = tag.hits[0];
    if (!first) return;
    var behavior = reduce ? 'auto' : 'smooth';
    if (window.__wowPinTo && window.__wowPinTo(first.el, behavior)) { first.el.focus({ preventScroll: true }); return; }
    var li = first.el.closest('li');
    var row = getComputedStyle(gallery).overflowX === 'auto';
    if (row) gallery.scrollTo({ left: Math.max(0, li.offsetLeft - gallery.offsetLeft), behavior: behavior });
    var r = first.el.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top - Math.max(24, (window.innerHeight - r.height) / 2), behavior: behavior });
    first.el.focus({ preventScroll: true });
  }

  Array.prototype.forEach.call(tagList.querySelectorAll('.tag'), function (li) {
    var name = li.textContent.trim();
    var color = (li.className.match(/\bt-(pink|blue|orange|cream)\b/) || [])[1];
    var tag = { li: li, name: name, color: color, hits: matches(name) };
    var n = tag.hits.length;
    var count = n === cards.length ? 'All projects' : n + (n === 1 ? ' project' : ' projects');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-btn';
    btn.textContent = name;
    btn.setAttribute('aria-label', name + ': ' + count.toLowerCase() + ', go to ' + (n === 1 ? 'it' : 'the first one'));
    var pill = document.createElement('span');
    pill.className = 'tag-pill';
    pill.setAttribute('aria-hidden', 'true');
    pill.textContent = count + ' ↓';
    li.textContent = '';
    li.appendChild(btn);
    li.appendChild(pill);
    li.classList.add('wow-tag');

    var hovered = false, holding = false, lastPointer = 'mouse';
    btn.addEventListener('pointerenter', function (e) { lastPointer = e.pointerType; if (e.pointerType === 'mouse') { hovered = true; setActive(tag); } });
    btn.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      hovered = false;
      li.classList.remove('pulling');
      li.style.transform = '';
      if (document.activeElement !== btn) clearActive(tag);
    });
    btn.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType; });
    btn.addEventListener('focus', function () { setActive(tag); });
    btn.addEventListener('blur', function () { if (!hovered && !holding) clearActive(tag); });
    btn.addEventListener('click', function (e) {
      var byMouse = e.detail > 0 && lastPointer === 'mouse';
      setActive(tag);
      // touch and keyboard have no hover to end the highlight, so it stays a moment and then fades
      if (!byMouse) {
        holding = true;
        clearTimer = setTimeout(function () { holding = false; clearActive(tag); }, 2500);
      }
      goTo(tag);
    });

    // slight magnetic pull toward the cursor
    if (!reduce && fine) {
      var raf = 0, px = 0, py = 0;
      btn.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = li.getBoundingClientRect();
        px = Math.max(-6, Math.min(6, (e.clientX - (r.left + r.width / 2)) * 0.15));
        py = Math.max(-4, Math.min(4, (e.clientY - (r.top + r.height / 2)) * 0.2));
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          if (!hovered) return;
          li.classList.add('pulling');
          li.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
        });
      });
    }
  });
})();

// ---------- Selected Works, desktop: pin the section and turn vertical scroll into sideways movement ----------
// From 1024px up, in the row view, without reduced motion. As a card reaches the middle it straightens
// and grows a little, and the page glow takes its color. After the last card the page scrolls on as usual.
(function () {
  var works = document.querySelector('.works');
  var gallery = works && works.querySelector('.gallery');
  var head = works && works.querySelector('.works-head');
  if (!gallery || !head) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var wide = matchMedia('(min-width: 1024px)');

  // wrap the heading and the row: runway (tall, sets the scroll length) > pin (sticky)
  var runway = document.createElement('div'); runway.className = 'works-runway';
  var pin = document.createElement('div'); pin.className = 'works-pin';
  works.insertBefore(runway, head);
  runway.appendChild(pin); pin.appendChild(head); pin.appendChild(gallery);

  var cards = Array.prototype.slice.call(gallery.querySelectorAll('.card'));
  var COLORS = { 'checkout-agent.html': 'checkout', 'dream-journal.html': 'dream', 'accessibility-gaps.html': 'hotjar', 'tiny-cart.html': 'cart' };
  var glow = document.createElement('div'); glow.className = 'wow-glow'; glow.setAttribute('aria-hidden', 'true');
  ['checkout', 'dream', 'hotjar', 'cart'].forEach(function (g) { var i = document.createElement('i'); i.setAttribute('data-g', g); glow.appendChild(i); });
  document.body.insertBefore(glow, document.body.firstChild);

  var on = false, distance = 0, runTop = 0, ticking = false, current = null;
  function measure() {
    var should = wide.matches && works.getAttribute('data-view') === 'row';
    if (should) {
      works.classList.add('wow-pin');
      gallery.style.transform = '';
      // only pin when the heading and the row fit on the screen
      if (pin.offsetHeight > window.innerHeight) should = false;
    }
    if (!should) {
      on = false;
      works.classList.remove('wow-pin');
      runway.style.height = ''; gallery.style.transform = '';
      cards.forEach(function (c) { c.style.removeProperty('--c'); });
      setGlow(null);
      return;
    }
    on = true;
    gallery.scrollLeft = 0;
    // far enough that the last card ends up in the middle of the screen
    var last = gallery.querySelector('li:last-child');
    distance = Math.max(0, gallery.scrollWidth - gallery.clientWidth, last ? last.offsetLeft + last.offsetWidth / 2 - gallery.clientWidth / 2 : 0);
    runway.style.height = (pin.offsetHeight + distance) + 'px';
    runTop = runway.getBoundingClientRect().top + window.scrollY;
    update();
  }
  function setGlow(name) {
    if (name === current) return;
    current = name;
    Array.prototype.forEach.call(glow.children, function (i) { i.classList.toggle('on', i.getAttribute('data-g') === name); });
  }
  function update() {
    ticking = false;
    if (!on) return;
    var y = window.scrollY - runTop;
    var p = distance ? Math.min(1, Math.max(0, y / distance)) : 0;
    gallery.style.transform = 'translate3d(' + (-p * distance).toFixed(1) + 'px,0,0)';
    // read every card first, then write, so the browser lays out once
    var mid = window.innerWidth / 2, rects = cards.map(function (c) { return c.getBoundingClientRect(); });
    var best = null, bestC = 0;
    cards.forEach(function (c, i) {
      var r = rects[i];
      var k = Math.max(0, 1 - Math.abs(r.left + r.width / 2 - mid) / (r.width * 0.8));
      c.style.setProperty('--c', k.toFixed(3));
      if (k > bestC) { bestC = k; best = c; }
    });
    var inSection = y > -window.innerHeight * 0.5 && y < distance + pin.offsetHeight * 0.4;
    setGlow(inSection && best ? COLORS[best.getAttribute('href')] || null : null);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', function () { requestAnimationFrame(measure); });
  if (wide.addEventListener) wide.addEventListener('change', measure);
  new MutationObserver(measure).observe(works, { attributes: true, attributeFilter: ['data-view'] });

  // keyboard: tabbing to a card off to the side scrolls the page to the point where it sits in the middle
  window.__wowPinTo = function (card, behavior) {
    if (!on) return false;
    var li = card.closest('li');
    var x = Math.min(distance, Math.max(0, li.offsetLeft + li.offsetWidth / 2 - gallery.clientWidth / 2));
    window.scrollTo({ top: runTop + x, behavior: behavior || 'smooth' });
    return true;
  };
  gallery.addEventListener('focusin', function (e) {
    var card = e.target.closest && e.target.closest('.card');
    if (card && on) window.__wowPinTo(card, 'auto');
  });

  if (document.readyState === 'complete') measure(); else window.addEventListener('load', measure);
  measure();
})();
