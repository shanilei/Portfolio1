// "Ask me anything" chat. Content comes from ask-data.js (window.ASK_DATA).
// The round blue sticker at the bottom right opens the chat panel.

// The chat panel and its answers. A modal <dialog> that slides in from the right
// (a bottom sheet on phones). Answers come only from ask-data.js. Three suggested questions
// sit above the input. Each visitor gets a few questions
// per page load (data.limit); a typed question that matches nothing isn't counted.
(function () {
  var data = window.ASK_DATA;
  if (!data || typeof HTMLDialogElement !== 'function') return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LIMIT = data.limit || 3;
  var EMAIL = (document.querySelector('a[href^="mailto:"]') || {}).href || '';
  var CV = (document.querySelector('a[href$=".pdf"]') || {}).getAttribute ? document.querySelector('a[href$=".pdf"]').getAttribute('href') : '';
  var LINKEDIN = (document.querySelector('a[href*="linkedin.com"]') || {}).href || data.linkedin || '';


  var dlg = document.createElement('dialog');
  dlg.className = 'ask-panel';
  dlg.setAttribute('aria-labelledby', 'ask-title');
  dlg.innerHTML =
    '<div class="ask-inner">' +
      '<div class="ask-head">' +
        '<span class="ask-avatar" aria-hidden="true">S</span>' +
        '<div class="ask-titles"><h2 class="ask-title" id="ask-title">Ask Shani</h2><span class="ask-sr ask-left"></span></div>' +
        '<button type="button" class="ask-close" aria-label="Close the chat"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
      '</div>' +
      '<div class="ask-log" role="log" aria-live="polite" aria-label="Conversation"></div>' +
      '<div class="ask-foot">' +
        '<div class="ask-suggest" role="group" aria-label="Suggested questions"></div>' +
        '<form class="ask-form"><label class="ask-sr" for="ask-input">Your question</label>' +
          '<input class="ask-input" id="ask-input" type="text" autocomplete="off" maxlength="200" placeholder="Type your question\u2026">' +
          '<button type="submit" class="ask-send" aria-label="Send"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14V4M4.5 8.5L9 4l4.5 4.5"/></svg></button>' +
        '</form>' +
      '</div>' +
    '</div>';
  document.body.appendChild(dlg);

  var log = dlg.querySelector('.ask-log'), form = dlg.querySelector('.ask-form'), input = dlg.querySelector('.ask-input');
  var left = dlg.querySelector('.ask-left'), foot = dlg.querySelector('.ask-foot'), suggest = dlg.querySelector('.ask-suggest');
  var trigger = null, started = false, busy = false, asked = [], used = 0;   // starts again at every page load
  function renderCount() {
    var n = LIMIT - used;
    left.textContent = n + (n === 1 ? ' question left' : ' questions left');   // for screen readers only
  }

  // ---------- three suggested questions above the input ----------
  // They show questions not asked yet; the next one moves in after each answer.
  function renderSuggest() {
    suggest.innerHTML = '';
    notAsked(3).forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ask-q'; b.textContent = q.q;
      b.addEventListener('click', function () { if (busy) return; input.focus({ preventScroll: true }); ask(q, q.q); });
      suggest.appendChild(b);
    });
    suggest.hidden = !suggest.children.length;
  }

  // ---------- messages ----------
  function add(el) { el.classList.add('ask-in'); log.appendChild(el); log.scrollTo({ top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }); return el; }
  function bubble(who, text, link) {
    var m = document.createElement('div');
    m.className = 'ask-msg from-' + who;
    var p = document.createElement('p'); p.textContent = text; m.appendChild(p);
    if (link) { var a = document.createElement('a'); a.href = link.href; a.textContent = link.label; if (/\.pdf$/.test(link.href)) { a.target = '_blank'; a.rel = 'noopener'; } m.appendChild(a); }
    return add(m);
  }
  // Shani's messages type themselves out, letter by letter. Screen readers get the whole
  // sentence once (a hidden copy), not every letter.
  function typeOut(text, link, speed, done) {
    if (reduce) { var b = bubble('shani', text, link); if (done) done(b); return b; }
    var m = bubble('shani', '');
    var p = m.querySelector('p'), sr = document.createElement('span'), i = 0;
    p.setAttribute('aria-hidden', 'true');
    sr.className = 'ask-sr'; sr.textContent = text; m.insertBefore(sr, p);
    m.classList.add('is-typing');
    var t = setInterval(function () {
      i++; p.textContent = text.slice(0, i);
      log.scrollTop = log.scrollHeight;
      if (i >= text.length) {
        clearInterval(t);
        m.classList.remove('is-typing');
        if (link) {
          var a = document.createElement('a'); a.href = link.href; a.textContent = link.label;
          if (/\.pdf$/.test(link.href)) { a.target = '_blank'; a.rel = 'noopener'; }
          a.classList.add('ask-in'); m.appendChild(a); log.scrollTop = log.scrollHeight;
        }
        if (done) done(m);
      }
    }, speed);
    return m;
  }
  function notAsked(n) { return data.questions.filter(function (q) { return asked.indexOf(q.id) < 0; }).slice(0, n); }
  function typing(then) {
    var t = document.createElement('div');
    t.className = 'ask-typing';
    t.innerHTML = '<i></i><i></i><i></i><span class="ask-sr">Shani is typing</span>';
    add(t);
    setTimeout(function () { t.remove(); then(); }, 700);
  }

  // closest question by keywords: whole words count double, any keyword inside the text counts once
  function match(text) {
    var t = ' ' + text.toLowerCase().replace(/[^a-z0-9֐-׿\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var best = null, bestScore = 0;
    data.questions.forEach(function (q) {
      var score = 0;
      (q.keywords || []).forEach(function (k) {
        k = k.toLowerCase();
        if (t.indexOf(' ' + k + ' ') > -1) score += 2;
        else if (k.length > 3 && t.indexOf(k) > -1) score += 1;
      });
      if (score > bestScore) { bestScore = score; best = q; }
    });
    return best;
  }

  // the card that replaces the input once the questions are used up
  function outOfTokens() {
    Array.prototype.forEach.call(log.querySelectorAll('.ask-msg'), function (m) { m.classList.add('faded'); });
    foot.remove();
    var card = document.createElement('div');
    card.className = 'ask-out';
    var links = '';
    if (EMAIL) links += '<a class="ask-out-btn primary" href="' + EMAIL + '">Email Shani ↗</a>';
    if (LINKEDIN) links += '<a class="ask-out-btn" href="' + LINKEDIN + '" target="_blank" rel="noopener">LinkedIn</a>';
    if (CV) links += '<a class="ask-out-btn" href="' + CV + '" target="_blank" rel="noopener">CV</a>';
    card.innerHTML = '<p class="ask-out-title">I’m out of tokens. ☕</p><p class="ask-out-text">But the real Shani isn’t. Ask her anything else directly.</p><div class="ask-out-links">' + links + '</div>';
    add(card);
  }

  function ask(q, text) {
    if (busy || used >= LIMIT) return;
    busy = true;
    bubble('you', text);
    typing(function () {
      if (q) {
        asked.push(q.id);
        used++; renderCount();
        typeOut(q.a, q.link, 14, function () {
          busy = false;
          if (used >= LIMIT) { outOfTokens(); var first = log.querySelector('.ask-out a'); if (first) first.focus({ preventScroll: true }); return; }
          renderSuggest();
        });
      } else {
        typeOut('I only know a few things so far. Try one of the questions below.', null, 18, function () { busy = false; });
      }
    });
  }

  function start() {
    if (started) return;
    started = true;
    renderCount();
    if (reduce) { typeOut(data.intro); renderSuggest(); return; }
    // as soon as the panel has slid in, the greeting bubble opens and types itself out,
    // then the suggested questions rise from below
    suggest.hidden = true;
    setTimeout(function () {
      typeOut(data.intro, null, 22, function () {
        setTimeout(function () { renderSuggest(); suggest.classList.add('rise'); }, 150);
      });
    }, 400);
  }

  // ---------- open and close ----------
  function open(from) {
    if (dlg.open) return;
    trigger = from || document.activeElement;
    start();
    document.documentElement.classList.add('ask-locked');
    document.dispatchEvent(new Event('ask:opened'));
    dlg.showModal();
    // the input on desktop; on touch screens the close button, so the keyboard doesn't pop up
    var first = log.querySelector('.ask-out a') || (matchMedia('(pointer: coarse)').matches ? dlg.querySelector('.ask-close') : input);
    first.focus({ preventScroll: true });
    requestAnimationFrame(function () { requestAnimationFrame(function () { dlg.classList.add('is-open'); }); });
  }
  function close() {
    if (!dlg.open) return;
    dlg.classList.remove('is-open');
    var done = function () {
      dlg.close();
      document.documentElement.classList.remove('ask-locked');
      document.dispatchEvent(new Event('ask:closed'));
      if (trigger && trigger.focus) trigger.focus({ preventScroll: true });
    };
    if (reduce) done(); else setTimeout(done, 380);
  }
  document.addEventListener('ask:open', function (e) { open(e.detail && e.detail.trigger); });
  dlg.querySelector('.ask-close').addEventListener('click', close);
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });   // Esc
  dlg.addEventListener('click', function (e) {                                       // click on the dimmed page
    if (e.target !== dlg) return;
    var r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  // keep Tab inside the panel
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(dlg.querySelectorAll('button, input, a[href]'), function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (busy) return;
    if (!text) return;
    input.value = '';
    ask(match(text), text);
  });
})();

// Floating "Ask me anything" sticker, bottom right. It stays in the corner while the page scrolls,
// and steps aside while the panel is open or the footer sticker is in view.
(function () {
  if (!window.ASK_DATA || typeof HTMLDialogElement !== 'function') return;
  var fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'ask-fab';
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.setAttribute('aria-label', 'Ask me anything: open the chat');
  fab.innerHTML =
    '<svg class="ask-ring" viewBox="0 0 116 116" aria-hidden="true">' +
      '<defs><path id="ask-ring-path" d="M58 58 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1 -86 0"/></defs>' +
      '<text><textPath href="#ask-ring-path" textLength="268" lengthAdjust="spacing">ASK ME ANYTHING \u2726 KNOW ME BETTER \u2726</textPath></text>' +
    '</svg>' +
    '<svg class="ask-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 16.9 7.1 12.6 1.5 12 7.1 11.4 11.4 7.1 12 1.5z"/></svg>';
  document.body.appendChild(fab);
  document.body.classList.add('has-ask-fab');
  fab.addEventListener('click', function () { document.dispatchEvent(new CustomEvent('ask:open', { detail: { trigger: fab } })); });

  var sealInView = false, panelOpen = false;
  function update() { fab.classList.toggle('show', !sealInView && !panelOpen); }
  document.addEventListener('ask:opened', function () { panelOpen = true; update(); });
  document.addEventListener('ask:closed', function () { panelOpen = false; update(); });
  if ('IntersectionObserver' in window) {
    var seal = document.querySelector('.seal');
    if (seal) new IntersectionObserver(function (e) { sealInView = e[0].isIntersecting; update(); }).observe(seal);
  }
  update();
})();
