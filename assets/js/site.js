(function () {
  var cfg = window.GD_CONFIG;
  var T = JSON.parse(document.getElementById('gd-i18n').textContent);
  var motion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  /* Reduced motion: the loop stays on its poster frame until the visitor plays it. */
  if (!motion) document.querySelectorAll('.reel video').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });

  document.querySelectorAll('[data-store-link]').forEach(function (a) { a.href = cfg.appStoreUrl; });
  document.querySelectorAll('[data-play-link]').forEach(function (a) { a.href = cfg.playStoreUrl; });

  /* The QR code opens /?get=1, which sends phones to their store. */
  var ua = navigator.userAgent;
  var android = /Android/i.test(ua);
  var apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (cfg.launch === 'live' && new URLSearchParams(location.search).get('get') === '1' && (android || apple)) {
    location.replace(android ? cfg.playStoreUrl : cfg.appStoreUrl);
  }
  /* Mobile dock: the markup has both badges; phones keep only their own store. */
  if (android || apple) {
    var keep = android ? 'android' : 'ios';
    document.querySelectorAll('.dock-stores [data-os]').forEach(function (a) {
      if (a.getAttribute('data-os') !== keep) a.remove();
    });
    var row = document.querySelector('.dock-stores');
    if (row) row.classList.add('is-one');
  }

  /* Notify form */
  function say(form, text, state) {
    var msg = form.querySelector('.notify-msg');
    msg.textContent = text;
    msg.dataset.state = state;
  }
  /* utm_source travels with the signup, so the admin list shows which ad brought it. */
  var utm = (new URLSearchParams(location.search).get('utm_source') || '').replace(/[^\w-]/g, '').slice(0, 20);
  function leadSource(form) {
    var place = form.dataset.source || 'site';
    return utm ? utm + ':' + place : place;
  }
  document.querySelectorAll('form.notify').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type=email]');
      var button = form.querySelector('button');
      var email = input.value.trim();
      if (!email || !input.checkValidity()) {
        say(form, T.err_email, 'error');
        input.focus();
        return;
      }
      if (!cfg.waitlistEndpoint) {
        location.href = 'mailto:contact@glowdrobe.ai?subject=' + encodeURIComponent(T.mail_subject) +
          '&body=' + encodeURIComponent(T.mail_body + ' ' + email);
        say(form, T.mail_opened, 'ok');
        return;
      }
      button.disabled = true;
      say(form, T.adding, 'busy');
      fetch(cfg.waitlistEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, source: leadSource(form), lang: document.documentElement.lang, website: form.querySelector('.hp').value })
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.classList.add('is-done');
        say(form, T.added, 'ok');
        document.dispatchEvent(new CustomEvent('gd:lead'));
      }).catch(function () {
        say(form, T.err_send, 'error');
      }).finally(function () { button.disabled = false; });
    });
  });

  /* Phone CTA: appears after the hero, steps aside at the closing CTA */
  var dock = document.querySelector('.dock');
  var hero = document.querySelector('[data-hero] .cta');
  var close = document.querySelector('[data-close]');
  if (dock && hero && 'IntersectionObserver' in window) {
    var heroGone = false, closeShown = false;
    var sync = function () { dock.classList.toggle('is-on', heroGone && !closeShown); };
    new IntersectionObserver(function (es) { heroGone = !es[0].isIntersecting; sync(); }).observe(hero);
    new IntersectionObserver(function (es) { closeShown = es[0].isIntersecting; sync(); }).observe(close);
  }

  /* Language menu closes when you click elsewhere */
  var langs = document.querySelector('.langs');
  document.addEventListener('click', function (e) { if (langs.open && !langs.contains(e.target)) langs.open = false; });

  /* Closet check demo: home page only */
  if (!document.querySelector('.scan')) return;
  var P = {
    dress: { img: 'red_dress', name: 'p_dress', head: 'similar_two', sim: [['red_gown', 'i_gown'], ['burgundy_dress', 'i_slip']], go: [['heels', 'i_heels'], ['evening_bag', 'i_evening'], ['grey_coat', 'i_coat']] },
    blazer: { img: 'camel_blazer', name: 'p_blazer', head: 'similar_two', sim: [['cream_jacket', 'i_cream'], ['suede_jacket', 'i_suede']], go: [['red_top', 'i_top'], ['blue_jeans', 'i_jeans'], ['heels', 'i_heels']] },
    sequin: { img: 'sequin_dress', name: 'p_sequin', head: 'similar_none', sim: [], go: [['grey_coat', 'i_coat'], ['heels', 'i_heels'], ['evening_bag', 'i_evening']] }
  };
  var SIZE = { red_dress: [453, 1100], camel_blazer: [735, 1100], sequin_dress: [472, 1100], red_gown: [112, 360], burgundy_dress: [150, 360], heels: [360, 233], evening_bag: [271, 360], cream_jacket: [297, 360], suede_jacket: [255, 360], red_top: [271, 360], blue_jeans: [127, 360], grey_coat: [183, 360] };
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-p]'));
  var box = document.querySelector('.scan');
  var cart = document.getElementById('cart-img');
  var head = document.getElementById('r-head');
  var sim = document.getElementById('r-similar');
  var go = document.getElementById('r-goes');
  var timer;
  var picked = false; /* the visitor chose a tab: the opening scan must not switch it back */

  function fill(row, list) {
    row.textContent = '';
    list.forEach(function (x) {
      var li = document.createElement('li');
      var name = document.createElement('span');
      var im = new Image(SIZE[x[0]][0], SIZE[x[0]][1]);
      name.textContent = T[x[1]];
      im.src = '/assets/items/' + x[0] + '.webp';
      im.alt = '';
      li.appendChild(name);
      li.appendChild(document.createElement('i'));
      li.appendChild(im);
      row.appendChild(li);
    });
    row.hidden = !list.length;
  }
  function run(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    var d = P[tab.dataset.p];
    cart.width = SIZE[d.img][0];
    cart.height = SIZE[d.img][1];
    cart.src = '/assets/items/' + d.img + '.webp';
    cart.alt = T[d.name];
    box.classList.remove('is-done');
    box.classList.add('is-scanning');
    clearTimeout(timer);
    timer = setTimeout(function () {
      head.textContent = T[d.head];
      fill(sim, d.sim);
      fill(go, d.go);
      box.classList.remove('is-scanning');
      box.classList.add('is-done');
    }, motion ? 950 : 0);
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.tabIndex = i ? -1 : 0;
    t.addEventListener('click', function () { picked = true; run(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) {
        if (document.documentElement.dir === 'rtl') d = -d;
        e.preventDefault();
        picked = true;
        run(tabs[(i + d + tabs.length) % tabs.length], true);
      }
    });
  });
  box.classList.add('is-done');
  /* The scan plays once, when the receipt's cart is actually on screen. */
  if (motion && 'IntersectionObserver' in window) {
    var once = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { once.disconnect(); setTimeout(function () { if (!picked) run(tabs[0]); }, 250); }
    }, { threshold: 0.6 });
    once.observe(document.getElementById('r-head'));
  }
})();
