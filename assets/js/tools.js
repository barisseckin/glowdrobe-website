/* The free tools: form -> wardrobe-service (/v1/web-tools) -> answer. Words come from _src/tools/<lang>.json (#tool-i18n). */
(function () {
  'use strict';
  var root = document.querySelector('[data-tool]');
  if (!root) return;
  var id = root.dataset.tool;
  var form = root.querySelector('form');
  var lang = document.documentElement.lang || 'en';
  var words = JSON.parse(document.getElementById('tool-i18n').textContent);
  /** The text of a key, with its {placeholders} filled in. */
  function t(key, values) {
    return words[key].replace(/\{(\w+)\}/g, function (all, k) { return values && k in values ? values[k] : all; });
  }
  if (id === 'cost-per-wear') return costPerWear();

  var api = (window.GD_CONFIG || {}).toolsEndpoint;
  var msg = root.querySelector('[data-msg]');
  var left = root.querySelector('[data-left]');
  var out = root.querySelector('[data-out]');
  var button = form.querySelector('.t-btn');
  var label = button.textContent;
  var photos = {}; // drop name -> [{blob, url}]
  var MAX = 8, MIN = 2;

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function visitor() {
    try {
      var v = localStorage.getItem('gd-visitor');
      if (!v) { v = crypto.randomUUID(); localStorage.setItem('gd-visitor', v); }
      return v;
    } catch (e) { return null; }
  }
  function headers(extra) {
    var h = extra || {}, v = visitor();
    h['Accept-Language'] = lang; // the answer is in the language of the page, not of the browser
    if (v) h['X-Visitor-Id'] = v;
    return h;
  }
  function duration(seconds) {
    var hours = seconds >= 5400;
    return new Intl.NumberFormat(lang, { style: 'unit', unit: hours ? 'hour' : 'minute', unitDisplay: 'long' })
      .format(Math.max(2, Math.round(seconds / (hours ? 3600 : 60))));
  }
  function say(text) { msg.textContent = text || ''; }

  function refresh() {
    fetch(api, { headers: headers() }).then(function (r) { return r.ok ? r.json() : null; }).then(function (all) {
      var s = all && all[id];
      if (!s) return;
      form.hidden = !s.enabled;
      root.querySelector('[data-off]').hidden = s.enabled;
      left.textContent = s.enabled ? t('left', { remaining: s.remaining, limit: s.limit }) : '';
    }).catch(function () { /* the run itself reports a dead connection */ });
  }

  /* ---------- photos: smaller JPEGs, without the metadata of the original ---------- */
  function shrink(file, edge) {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bitmap) {
      var scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      var c = canvas.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      return new Promise(function (ok, no) {
        canvas.toBlob(function (blob) { blob ? ok({ blob: blob, url: URL.createObjectURL(blob) }) : no(new Error('toBlob')); }, 'image/jpeg', .88);
      });
    });
  }
  function addFiles(drop, files) {
    var name = drop.dataset.drop, many = drop.querySelector('input').multiple;
    var list = Array.prototype.filter.call(files, function (f) { return f.type.indexOf('image/') === 0 || /\.hei[cf]$/i.test(f.name); });
    if (!list.length) return;
    say('');
    var have = many ? (photos[name] || []) : [];
    if (have.length + list.length > MAX) say(t('too_many', { max: MAX }));
    list = list.slice(0, many ? MAX - have.length : 1);
    Promise.all(list.map(function (f) {
      return shrink(f, id === 'try-on' ? 1280 : 1024).catch(function () { say(t('unreadable', { file: f.name })); return null; });
    })).then(function (done) {
      done = done.filter(Boolean);
      if (!done.length) return;
      if (!many) (photos[name] || []).forEach(function (p) { URL.revokeObjectURL(p.url); });
      // Read the list again: another batch may have finished in the meantime.
      photos[name] = many ? (photos[name] || []).concat(done).slice(0, MAX) : done;
      many ? thumbs(name) : preview(drop, done[0].url);
    });
  }
  function preview(drop, url) {
    var img = el('img');
    img.src = url;
    img.alt = t('photo_alt');
    drop.querySelector('.drop-in').replaceChildren(img);
  }
  function thumbs(name) {
    var ul = root.querySelector('[data-thumbs]');
    ul.replaceChildren.apply(ul, photos[name].map(function (p, i) {
      var li = el('li'), img = el('img'), b = el('button');
      img.src = p.url;
      img.alt = t('photo_n', { n: i + 1 });
      b.type = 'button';
      b.setAttribute('aria-label', t('remove_n', { n: i + 1 }));
      b.appendChild(el('span', '', '×'));
      b.addEventListener('click', function () { photos[name].splice(i, 1); thumbs(name); });
      li.append(img, b);
      return li;
    }));
  }
  root.querySelectorAll('[data-drop]').forEach(function (drop) {
    var input = drop.querySelector('input');
    input.addEventListener('change', function () { addFiles(drop, input.files); input.value = ''; });
    ['dragover', 'dragenter'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); addFiles(drop, e.dataTransfer.files); });
  });

  /* ---------- answers ---------- */
  function rackItem(visual, name, owned) {
    var li = el('li'), g = el('div', 'g');
    if (typeof visual === 'string') g.innerHTML = visual; // our own drawing, colour checked in garments.js
    else g.appendChild(visual);
    li.append(g, el('span', '', name));
    if (owned) li.append(el('br'), el('span', 'own', t('own')));
    return li;
  }
  function lookBox(title, why, items) {
    var box = el('article', 'look'), rack = el('ul', 'rack');
    box.appendChild(el('h3', '', title || t('your_look')));
    if (why) box.appendChild(el('p', '', why));
    items.forEach(function (i) { rack.appendChild(i); });
    box.appendChild(rack);
    return box;
  }
  function drawnLooks(looks) {
    return looks.map(function (l) {
      return lookBox(l.title, l.why, l.pieces.map(function (p) { return rackItem(window.GD_GARMENT(p.shape, p.hex), p.name); }));
    });
  }
  function looksText(looks) {
    return looks.map(function (l) { return l.title + '\n' + l.pieces.map(function (p) { return '- ' + p.name; }).join('\n'); }).join('\n\n');
  }
  var RENDER = {
    'outfit-generator': function (d) { return { nodes: drawnLooks(d.looks), text: looksText(d.looks) }; },
    'today': function (d) {
      var c = d.temperatureC, line = d.place;
      if (c != null && words.weather[d.weather]) {
        var temp = Math.round(c) + '\u00a0°C';
        line = t('today_line', { place: d.place, weather: words.weather[d.weather], temp: lang === 'en' ? Math.round(c * 9 / 5 + 32) + '°F (' + Math.round(c) + '°C)' : temp });
      }
      return { nodes: [el('p', 't-top', line)].concat(drawnLooks(d.looks)), text: line + '\n\n' + looksText(d.looks) };
    },
    'from-my-clothes': function (d, sent) {
      var byId = {};
      d.pieces.forEach(function (p) { byId[p.id] = p; });
      return {
        nodes: d.looks.map(function (l) {
          var box = lookBox(l.title, l.why, l.pieces.map(function (i) {
            var img = el('img');
            img.src = sent[byId[i].photo - 1].url;
            img.alt = '';
            return rackItem(img, byId[i].name);
          }));
          if (l.missing) box.appendChild(el('p', 'miss', t('missing', { what: l.missing })));
          return box;
        }),
        text: d.looks.map(function (l) { return l.title + '\n' + l.pieces.map(function (i) { return '- ' + byId[i].name; }).join('\n'); }).join('\n\n')
      };
    },
    'capsule': function (d) {
      var groups = [], byName = {};
      d.pieces.forEach(function (p) {
        var g = words.groups[p.group] || p.group || words.groups.Extras;
        if (!byName[g]) { byName[g] = []; groups.push(g); }
        byName[g].push(p);
      });
      var nodes = [el('p', 't-top', t('pieces', { n: d.pieces.length }))].concat(groups.map(function (g) {
        return lookBox(g + ' (' + byName[g].length + ')', '', byName[g].map(function (p) { return rackItem(window.GD_GARMENT(p.shape, p.hex), p.name, p.owned); }));
      }));
      if (d.looks.length) {
        var box = el('article', 'look'), ul = el('ul', 'combos');
        box.appendChild(el('h3', '', t('from_capsule')));
        d.looks.forEach(function (l) {
          var li = el('li');
          li.append(el('strong', '', (l.title || t('your_look')) + ': '), l.pieces.map(function (i) { return d.pieces[i - 1].name; }).join(', '));
          ul.appendChild(li);
        });
        box.appendChild(ul);
        nodes.push(box);
      }
      return { nodes: nodes, text: groups.map(function (g) { return g + '\n' + byName[g].map(function (p) { return '- ' + p.name + (p.owned ? ' (' + t('own') + ')' : ''); }).join('\n'); }).join('\n\n') };
    },
    'try-on': function (d) {
      var fig = el('figure', 't-shot'), img = el('img');
      img.src = d.image;
      img.alt = t('result_alt');
      fig.appendChild(img);
      return { nodes: [fig], image: d.image };
    }
  };
  function show(data, sent) {
    var r = RENDER[id](data, sent), act = el('div', 't-act');
    if (data.tip) r.nodes.push(el('p', 't-tip', data.tip));
    if (r.text && navigator.clipboard) {
      var copy = el('button', '', t('copy'));
      copy.type = 'button';
      copy.addEventListener('click', function () {
        navigator.clipboard.writeText(r.text).then(function () { copy.textContent = t('copied'); setTimeout(function () { copy.textContent = t('copy'); }, 2000); });
      });
      act.appendChild(copy);
    }
    if (r.image) {
      var save = el('a', '', t('save'));
      save.href = r.image;
      save.download = 'glowdrobe-try-on.png';
      act.appendChild(save);
    }
    var app = el('a', '', t('app'));
    app.href = '#get';
    act.appendChild(app);
    r.nodes.push(act);
    out.replaceChildren.apply(out, r.nodes);
    out.hidden = false;
    out.focus({ preventScroll: true });
    out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- run ---------- */
  function request() {
    var data = new FormData(form);
    if (id === 'try-on') {
      if (!photos.person || !photos.garment) return t('need_both');
      if (!data.get('consent')) return t('need_consent');
      var two = new FormData();
      two.append('person', photos.person[0].blob, 'person.jpg');
      two.append('garment', photos.garment[0].blob, 'garment.jpg');
      return { body: two, headers: headers() };
    }
    if (id === 'from-my-clothes') {
      var list = photos.photos || [];
      if (list.length < MIN) return t('need_photos', { min: MIN });
      var body = new FormData();
      list.forEach(function (p, i) { body.append('photos', p.blob, i + '.jpg'); });
      body.append('occasion', data.get('occasion'));
      return { body: body, headers: headers(), sent: list.slice() };
    }
    var json = {};
    data.forEach(function (v, k) { if (String(v).trim()) json[k] = String(v).trim(); });
    if (json.size) json.size = Number(json.size);
    if (id === 'today' && !json.city) { form.elements.city.focus(); return t('need_city'); }
    return { body: JSON.stringify(json), headers: headers({ 'Content-Type': 'application/json' }) };
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (button.disabled) return;
    var req = request();
    if (typeof req === 'string') return say(req);
    say('');
    button.disabled = true;
    button.textContent = button.dataset.busy;
    form.classList.add('is-busy');
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 110000);
    fetch(api + '/' + id, { method: 'POST', body: req.body, headers: req.headers, signal: stop.signal })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.ok) return show(d, req.sent);
          say(t(words[d.code] ? d.code : 'FAILED', { wait: duration(d.retryAfterSeconds || 0) }));
          if (d.code === 'TOOL_OFF') refresh();
        });
      })
      .catch(function () { say(t('offline')); })
      .finally(function () {
        clearTimeout(timer);
        button.disabled = false;
        button.textContent = label;
        form.classList.remove('is-busy');
        refresh();
      });
  });
  refresh();

  /* ---------- cost per wear: no server ---------- */
  function costPerWear() {
    var cur = root.querySelector('#cpw-cur');
    function number(box, name) {
      var raw = box.querySelector('[name=' + name + ']').value.replace(/\s/g, '').replace(',', '.');
      return /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN;
    }
    function whole(v) { return new Intl.NumberFormat(lang).format(v); }
    function money(v) {
      var digits = { JPY: 0, KRW: 0, IDR: 0 }[cur.value];
      if (digits == null) digits = v >= 1000 || v === Math.round(v) ? 0 : 2;
      return new Intl.NumberFormat(lang, { style: 'currency', currency: cur.value, currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    }
    function calc(box) {
      var total = number(box, 'price') + number(box, 'care');
      var months = Math.min(12, number(box, 'months'));
      var wears = Math.round(number(box, 'wears') * months * number(box, 'years'));
      var p = box.querySelector('[data-result]');
      if (!isFinite(total) || !isFinite(wears) || wears < 1) { p.textContent = t('cpw_fill'); return null; }
      var each = total / wears;
      var one = Number(cur.selectedOptions[0].dataset.one); // an everyday amount in this currency
      p.replaceChildren(el('strong', '', money(each)), t('cpw_text', { wears: whole(wears), one: money(one), needed: whole(Math.max(1, Math.ceil(total / one))) }));
      return each;
    }
    function update() {
      var a = calc(root.querySelector('[data-item=a]')), b = calc(root.querySelector('[data-item=b]')), sum = root.querySelector('[data-sum]');
      if (a == null || b == null) sum.textContent = '';
      else if (money(a) === money(b)) sum.textContent = t('cpw_same');
      else {
        var low = Math.min(a, b), high = Math.max(a, b);
        var far = low > 0 && high / low >= 1.1;
        sum.textContent = t((a < b ? 'cpw_a' : 'cpw_b') + (far ? '_x' : ''), { x: far ? new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(high / low) : '' });
      }
    }
    form.addEventListener('input', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    update();
  }
})();
