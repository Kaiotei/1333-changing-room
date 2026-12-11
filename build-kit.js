/* 1333 SI build kit v1 - turns a form into a config file for apps that publish content
   (guestbook, site map, portfolio...). Visitors never run setup on those, so the owner's
   answers have to live in a file that gets uploaded with the app, not in a browser.
   Copied into each app folder.

   BuildKit.start({
     mount: document.getElementById('builder'),
     file: 'config.js', varName: 'APP_CONFIG',           // output: window.APP_CONFIG = {...};
     current: window.APP_CONFIG,                          // prefill from the config already loaded
     sections: [{ heading, hint, fields: [
       { id, type: 'text' | 'textarea' | 'check', label, hint, placeholder, max },
       { id, type: 'select', label, options: [[value, label], ...] },
       { id, type: 'list', label, item: 'page', max: 40, fields: [ ...text/textarea sub-fields ] }
     ] }],
     extras: [{ heading, hint, text }],                   // copyable blocks (e.g. database rules)
     fromConfig(cfg) -> values, toConfig(values) -> cfg, validate(values) -> '' or message
   });
   Every string is rendered with textContent. */
(function () {
  'use strict';

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function input(f, value, attr) {
    var el;
    if (f.type === 'check') {
      el = make('input');
      el.type = 'checkbox';
      el.checked = !!value;
    } else if (f.type === 'select') {
      el = make('select', 'bk-input');
      f.options.forEach(function (o) {
        var opt = make('option', null, o[1]);
        opt.value = o[0];
        el.appendChild(opt);
      });
      el.value = value != null && f.options.some(function (o) { return o[0] === value; }) ? value : f.options[0][0];
    } else {
      el = make(f.type === 'textarea' ? 'textarea' : 'input', 'bk-input');
      if (f.type !== 'textarea') el.type = 'text';
      else el.rows = f.rows || 3;
      if (f.placeholder) el.placeholder = f.placeholder;
      if (f.max) el.maxLength = f.max;
      el.value = value == null ? '' : String(value);
    }
    el.dataset[attr] = f.id;   // 'top' for page fields, 'field' inside list items
    return el;
  }

  function fieldRow(f, value, attr) {
    var row = make('div', 'bk-field');
    if (f.type === 'check') {
      var lab = make('label', 'bk-check');
      lab.appendChild(input(f, value, attr));
      lab.appendChild(document.createTextNode(' ' + f.label));
      row.appendChild(lab);
    } else {
      var l = make('label', 'bk-label', f.label);
      var el = input(f, value, attr);
      el.id = 'bk-' + Math.random().toString(36).slice(2);
      l.htmlFor = el.id;
      row.appendChild(l);
      row.appendChild(el);
    }
    if (f.hint) row.appendChild(make('p', 'bk-hint', f.hint));
    return row;
  }

  function listField(f, items) {
    var wrap = make('div', 'bk-field bk-list');
    wrap.dataset.list = f.id;
    wrap.appendChild(make('div', 'bk-label', f.label));
    if (f.hint) wrap.appendChild(make('p', 'bk-hint', f.hint));
    var box = make('div', 'bk-items');
    wrap.appendChild(box);
    var add = make('button', 'bk-btn bk-ghost', '+ Add ' + (f.item || 'item'));
    add.type = 'button';
    function sync() {
      add.hidden = box.children.length >= (f.max || 50);
      [].forEach.call(box.children, function (c, i) { c.querySelector('.bk-item-n').textContent = (f.item || 'Item') + ' ' + (i + 1); });
    }
    function item(v) {
      v = v || {};
      var card = make('div', 'bk-item');
      var head = make('div', 'bk-item-head');
      head.appendChild(make('strong', 'bk-item-n'));
      [['↑', 'Move up', -1], ['↓', 'Move down', 1]].forEach(function (b) {
        var btn = make('button', 'bk-mini', b[0]);
        btn.type = 'button';
        btn.setAttribute('aria-label', b[1]);
        btn.onclick = function () {
          var sib = b[2] < 0 ? card.previousElementSibling : card.nextElementSibling;
          if (sib) box.insertBefore(card, b[2] < 0 ? sib : sib.nextElementSibling);
          sync();
        };
        head.appendChild(btn);
      });
      var del = make('button', 'bk-mini', '✕');
      del.type = 'button';
      del.setAttribute('aria-label', 'Remove');
      del.onclick = function () { card.remove(); sync(); };
      head.appendChild(del);
      card.appendChild(head);
      f.fields.forEach(function (sf) { card.appendChild(fieldRow(sf, v[sf.id], 'field')); });
      box.appendChild(card);
      sync();
    }
    add.onclick = function () { item(null); box.lastChild.querySelector('input, textarea').focus(); };
    (items || []).forEach(item);
    wrap.appendChild(add);
    sync();
    return wrap;
  }

  function read(form, spec) {
    var out = {};
    spec.sections.forEach(function (s) {
      s.fields.forEach(function (f) {
        if (f.type === 'list') {
          var box = form.querySelector('[data-list="' + f.id + '"] .bk-items');
          out[f.id] = [].map.call(box.children, function (card) {
            var o = {};
            f.fields.forEach(function (sf) {
              var el = card.querySelector('[data-field="' + sf.id + '"]');
              o[sf.id] = sf.type === 'check' ? el.checked : el.value.trim();
            });
            return o;
          });
        } else {
          var el = form.querySelector('[data-top="' + f.id + '"]');
          out[f.id] = f.type === 'check' ? el.checked : el.value.trim();
        }
      });
    });
    return out;
  }

  function start(spec) {
    var values = spec.fromConfig ? spec.fromConfig(spec.current || {}) : (spec.current || {});
    var form = make('form', 'bk-form');
    form.noValidate = true;
    spec.sections.forEach(function (s) {
      var sec = make('section', 'bk-section');
      sec.appendChild(make('h2', 'bk-h', s.heading));
      if (s.hint) sec.appendChild(make('p', 'bk-hint', s.hint));
      s.fields.forEach(function (f) {
        sec.appendChild(f.type === 'list' ? listField(f, values[f.id]) : fieldRow(f, values[f.id], 'top'));
      });
      form.appendChild(sec);
    });

    var out = make('section', 'bk-section bk-out');
    out.appendChild(make('h2', 'bk-h', 'Save your ' + spec.file));
    out.appendChild(make('p', 'bk-hint', 'Download the file, put it in this app\'s folder in place of the old ' + spec.file +
      ', then upload the folder again. Nothing here is sent anywhere: the file is made in your browser.'));
    var err = make('p', 'bk-err');
    err.setAttribute('aria-live', 'polite');
    var row = make('div', 'bk-row');
    var dl = make('button', 'bk-btn bk-main', 'Download ' + spec.file);
    dl.type = 'submit';
    var cp = make('button', 'bk-btn bk-ghost', 'Copy instead');
    cp.type = 'button';
    row.appendChild(dl);
    row.appendChild(cp);
    out.appendChild(row);
    out.appendChild(err);
    form.appendChild(out);

    // Resolves to the file text, or null when the form needs fixing. spec.finalize (optional,
    // may return a Promise) gets the config last, e.g. to measure pictures.
    function build() {
      var v = read(form, spec);
      var msg = spec.validate ? spec.validate(v) : '';
      if (msg) { err.textContent = msg; return Promise.resolve(null); }
      err.textContent = spec.finalize ? 'Preparing...' : '';
      var cfg = spec.toConfig ? spec.toConfig(v) : v;
      return Promise.resolve(spec.finalize ? spec.finalize(cfg) : cfg).then(function (c) {
        err.textContent = '';
        return '/* Made with setup.html on ' + new Date().toISOString().slice(0, 10) + '. Re-open setup.html to change it. */\n' +
          'window.' + spec.varName + ' = ' + JSON.stringify(c, null, 2) + ';\n';
      });
    }
    form.onsubmit = function (e) {
      e.preventDefault();
      build().then(download);
    };
    function download(text) {
      if (!text) return;
      var a = make('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
      a.download = spec.file;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      err.textContent = 'Downloaded ' + spec.file + '. Replace the old one and upload again.';
    }
    cp.onclick = function () {
      build().then(function (text) {
        if (!text) return;
        navigator.clipboard.writeText(text).then(function () {
          err.textContent = 'Copied. Paste it into ' + spec.file + ', replacing everything in it.';
        }, function () { err.textContent = 'Copy was blocked by the browser. Use Download instead.'; });
      });
    };

    (spec.extras || []).forEach(function (x) {
      var sec = make('section', 'bk-section');
      sec.appendChild(make('h2', 'bk-h', x.heading));
      if (x.hint) sec.appendChild(make('p', 'bk-hint', x.hint));
      var pre = make('pre', 'bk-pre', x.text);
      var b = make('button', 'bk-btn bk-ghost', 'Copy');
      b.type = 'button';
      var note = make('span', 'bk-hint');
      b.onclick = function () {
        navigator.clipboard.writeText(x.text).then(function () { note.textContent = ' Copied.'; }, function () { note.textContent = ' Copy blocked: select the text and copy it.'; });
      };
      sec.appendChild(pre);
      sec.appendChild(b);
      sec.appendChild(note);
      form.appendChild(sec);
    });

    spec.mount.appendChild(form);
  }

  // Width / height of a picture or video in this folder (1 if it cannot be read). For 3D frames.
  function measure(src) {
    return new Promise(function (done) {
      var t = setTimeout(function () { finish(0, 0); }, 8000);
      function finish(w, h) { clearTimeout(t); done(w && h ? Math.round((w / h) * 1000) / 1000 : 1); }
      if (/\.(mp4|webm|mov)$/i.test(src)) {
        var v = document.createElement('video');
        v.preload = 'metadata';
        v.onloadedmetadata = function () { finish(v.videoWidth, v.videoHeight); };
        v.onerror = function () { finish(0, 0); };
        v.src = src;
      } else {
        var i = new Image();
        i.onload = function () { finish(i.naturalWidth, i.naturalHeight); };
        i.onerror = function () { finish(0, 0); };
        i.src = src;
      }
    });
  }

  window.BuildKit = { start: start, measure: measure };
})();
