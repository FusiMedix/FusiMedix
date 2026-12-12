/* FusiMedix access codes: private code -> unlock ebook download links.
   Links are stored ENCRYPTED (AES-GCM, key from the code via PBKDF2) in data/access-codes.json.
   Without the code the file reveals nothing useful. Runs fully in the browser. */
(function () {
  var ITER = 250000;
  var enc = new TextEncoder(), dec = new TextDecoder();
  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function norm(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function indexOf(code) { return crypto.subtle.digest('SHA-256', enc.encode('fm-idx:' + code)).then(function (h) { return hex(h).slice(0, 12); }); }
  function key(code, salt) {
    return crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function seal(code, books) {
    code = norm(code);
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return Promise.all([indexOf(code), key(code, salt)]).then(function (r) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, r[1], enc.encode(JSON.stringify({ v: 1, books: books }))).then(function (ct) {
        return { i: r[0], s: b64(salt), n: b64(iv), c: b64(ct) };
      });
    });
  }
  function open(code, entries) {
    code = norm(code);
    return indexOf(code).then(function (idx) {
      var e = entries.filter(function (x) { return x.i === idx; })[0];
      if (!e) return null;
      return key(code, unb64(e.s)).then(function (k) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.n) }, k, unb64(e.c));
      }).then(function (pt) { return JSON.parse(dec.decode(pt)).books; }, function () { return null; });
    });
  }
  function randomCode() {
    var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '', r = crypto.getRandomValues(new Uint8Array(16));
    for (var i = 0; i < 16; i++) { out += A[r[i] % A.length]; if (i % 4 === 3 && i < 15) out += '-'; }
    return 'FMX-' + out;
  }
  function direct(url) { var m = /\/d\/([\w-]{10,})|[?&]id=([\w-]{10,})/.exec(url || ''); return m ? 'https://drive.google.com/uc?export=download&id=' + (m[1] || m[2]) : url; }
  window.FMVault = { seal: seal, open: open, randomCode: randomCode, norm: norm };

  /* ---- buyer panel on downloads.html ---- */
  var host = document.getElementById('redeem');
  if (!host || !window.FM) return;
  var esc = FM.esc;
  host.innerHTML = '<div class="panel"><h3>Have an access code?</h3>' +
    '<p class="muted small">After you pay, we send you a private code on WhatsApp. Enter it here to get your ebook download.</p>' +
    '<form id="redeemForm" novalidate><div class="field"><label for="rcode">Access code</label>' +
    '<input id="rcode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="FMX-XXXX-XXXX-XXXX-XXXX"></div>' +
    '<button class="btn gold block" type="submit">Unlock my ebook</button></form><div id="redeemOut" style="margin-top:16px"></div></div>';
  var out = document.getElementById('redeemOut');
  document.getElementById('redeemForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var code = document.getElementById('rcode').value;
    if (norm(code).length < 12) { out.innerHTML = '<div class="alert err">Please enter the full code we sent you.</div>'; return; }
    out.innerHTML = '<div class="alert info">Checking your code…</div>';
    Promise.all([fetch('data/access-codes.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }), FM.books().catch(function () { return []; })])
      .then(function (r) { return open(code, r[0]).then(function (bk) { return { bk: bk, cat: r[1] }; }); })
      .then(function (x) {
        if (!x.bk || !x.bk.length) { out.innerHTML = '<div class="alert err">That code was not recognised. Check it for typing mistakes or message us on WhatsApp.</div>'; return; }
        out.innerHTML = '<div class="alert ok">Code accepted. Your ebooks:</div>' + x.bk.map(function (b) {
          var cb = x.cat.filter(function (c) { return c.id === b.id; })[0];
          return '<div class="line" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="t">' + esc(cb ? cb.title : b.id) + '</span></div>' +
            '<a class="btn sm" href="' + esc(direct(b.url)) + '" target="_blank" rel="noopener">Download</a></div>';
        }).join('') + '<p class="small muted">This code is for your own use. Please do not share it. Save the file to your phone after downloading.</p>';
      }).catch(function () { out.innerHTML = '<div class="alert err">Could not check the code right now. Please try again.</div>'; });
  });
})();
