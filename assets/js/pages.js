/*
  FusiMedix page logic: home, shop, product, cart, checkout, confirmation, contact.
  You should not need to edit this file.
*/
(function () {
  'use strict';
  var FM = window.FM, esc = FM.esc, money = FM.money, I = FM.icons;
  var page = document.body.getAttribute('data-page');
  var main = document.getElementById('main');

  FM.settings().then(function (s) {
    FM.layout(s);
    var run = { home: home, shop: shop, book: book, cart: cart, checkout: checkout, confirmed: confirmed, contact: contact }[page];
    if (run) run(s);
  }).catch(function () {
    FM.fail(main, 'Sorry, the store could not load. Please refresh the page. If this keeps happening, check that data/store-settings.json is valid.');
  });

  function loadBooks(target) {
    return FM.books().catch(function (e) {
      FM.fail(target, 'Sorry, the ebook list could not load right now. Please refresh the page or contact us on WhatsApp.');
      throw e;
    });
  }

  /* ================= HOME ================= */
  function home(s) {
    var cg = document.getElementById('homeCats');
    cg.innerHTML = (s.categories || []).map(function (c) {
      return '<a class="cat" href="' + esc(c.page) + '"><span class="ic">' + (FM.catIcons[c.slug] || I.book) + '</span>' +
        '<b>' + esc(c.name) + '</b><span>' + esc(c.blurb) + '</span></a>';
    }).join('');
    var fg = document.getElementById('featured');
    loadBooks(fg).then(function (books) {
      var list = books.filter(function (b) { return b.featured && b.inStock; });
      list = list.concat(books.filter(function (b) { return list.indexOf(b) < 0; }));
      list = list.slice(0, 8);
      fg.innerHTML = list.length ? list.map(function (b) { return FM.card(b, s); }).join('')
        : '<div class="empty">New ebooks are being added. Please check back soon or ask us on WhatsApp.</div>';
    });
    var f = document.getElementById('heroSearch');
    if (f) f.addEventListener('submit', FM.searchSubmit);
    var how = document.getElementById('howWa');
    if (how) how.href = FM.waLink(s, 'Hello ' + s.storeName + ', I would like to order an ebook.');
  }

  /* ================= SHOP / CATEGORY ================= */
  function shop(s) {
    var fixed = document.body.getAttribute('data-category') || '';
    var cats = s.categories || [];
    var st = { q: FM.qs('q'), cats: [], min: '', max: '', stock: false, sort: 'featured' };
    try { var sq = sessionStorage.getItem('fm_q'); if (sq !== null) { st.q = sq; sessionStorage.removeItem('fm_q'); } } catch (e) {}
    if (FM.qs('cat')) st.cats = [FM.qs('cat')];

    var fb = document.getElementById('filterBody');
    var catBlock = fixed
      ? '<div class="fgroup"><h4>Other categories</h4><div class="chips">' +
        '<a class="chip" href="shop.html">All books</a>' +
        cats.filter(function (c) { return c.slug !== fixed; }).map(function (c) { return '<a class="chip" href="' + esc(c.page) + '">' + esc(c.name) + '</a>'; }).join('') + '</div></div>'
      : '<div class="fgroup"><h4>Category</h4>' + cats.map(function (c) {
          return '<label class="check"><input type="checkbox" value="' + esc(c.slug) + '"' + (st.cats.indexOf(c.slug) > -1 ? ' checked' : '') + '> ' + esc(c.name) + '</label>';
        }).join('') + '</div>';
    fb.innerHTML = catBlock +
      '<div class="fgroup"><h4>Price</h4><div class="price-inputs">' +
      '<input id="pmin" type="number" inputmode="numeric" min="0" placeholder="Min ₹" aria-label="Minimum price">' +
      '<span class="muted">to</span>' +
      '<input id="pmax" type="number" inputmode="numeric" min="0" placeholder="Max ₹" aria-label="Maximum price"></div>' +
      '<div class="chips" id="pchips">' +
      [['', 500, 'Under ₹500'], [500, 1000, '₹500 to ₹1,000'], [1000, 2000, '₹1,000 to ₹2,000'], [2000, '', 'Above ₹2,000']].map(function (p) {
        return '<button type="button" class="chip" data-min="' + p[0] + '" data-max="' + p[1] + '">' + p[2] + '</button>';
      }).join('') + '</div></div>' +
      '<div class="fgroup"><label class="check"><input type="checkbox" id="instock"> Available only</label></div>' +
      '<div class="fgroup" style="padding-bottom:0"><button type="button" class="btn ghost sm block" id="clearF">Clear all filters</button></div>';

    var qEl = document.getElementById('q'), sortEl = document.getElementById('sort');
    var grid = document.getElementById('results'), countEl = document.getElementById('count');
    qEl.value = st.q;
    var books = [];

    function render() {
      var words = st.q.toLowerCase().split(/\s+/).filter(Boolean);
      var min = parseFloat(st.min), max = parseFloat(st.max);
      var list = books.filter(function (b) {
        if (fixed && b.categories.indexOf(fixed) < 0) return false;
        if (!fixed && st.cats.length && !st.cats.some(function (c) { return b.categories.indexOf(c) > -1; })) return false;
        if (isFinite(min) && b.price < min) return false;
        if (isFinite(max) && b.price > max) return false;
        if (st.stock && !b.inStock) return false;
        if (words.length) {
          var hay = (b.title + ' ' + b.author + ' ' + b.isbn + ' ' + b.publisher).toLowerCase();
          if (!words.every(function (w) { return hay.indexOf(w) > -1; })) return false;
        }
        return true;
      });
      var by = {
        featured: function (a, b) { return (b.featured - a.featured) || (b.inStock - a.inStock); },
        'price-asc': function (a, b) { return a.price - b.price; },
        'price-desc': function (a, b) { return b.price - a.price; },
        title: function (a, b) { return a.title.localeCompare(b.title); }
      }[st.sort];
      list = list.slice().sort(by);
      countEl.textContent = list.length === 1 ? '1 ebook' : list.length + ' ebooks';
      var none = fixed && !books.some(function (b) { return b.categories.indexOf(fixed) > -1; });
      if (none) {
        countEl.textContent = '';
        grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><p><b>New titles for this subject are on the way.</b></p><p>Tell us which topic you want next and we will let you know when it is out.</p>' +
          '<a class="btn wa" target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', please tell me when you publish an ebook for: ' + document.title.split(' | ')[0]) + '">' + I.wa + ' Notify me on WhatsApp</a> <a class="btn ghost" href="shop.html">See all ebooks</a></div>';
        return;
      }
      grid.innerHTML = list.length ? list.map(function (b) { return FM.card(b, s); }).join('')
        : '<div class="empty" style="grid-column:1/-1"><p><b>No ebooks match these filters.</b></p><p>Try a different spelling or clear the filters. Cannot find a title? Ask us on WhatsApp and we will try to source it.</p>' +
          '<a class="btn wa" target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', I am looking for this ebook: ' + st.q) + '">' + I.wa + ' Ask on WhatsApp</a></div>';
      document.querySelectorAll('#pchips .chip').forEach(function (c) {
        c.classList.toggle('on', c.getAttribute('data-min') === String(st.min) && c.getAttribute('data-max') === String(st.max));
      });
    }

    var t;
    qEl.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { st.q = qEl.value.trim(); render(); }, 150); });
    document.getElementById('shopSearch').addEventListener('submit', function (e) { e.preventDefault(); st.q = qEl.value.trim(); render(); });
    sortEl.addEventListener('change', function () { st.sort = sortEl.value; render(); });
    fb.addEventListener('change', function (e) {
      if (e.target.type === 'checkbox' && e.target.id !== 'instock') {
        st.cats = Array.prototype.map.call(fb.querySelectorAll('.check input[value]:checked'), function (x) { return x.value; });
      }
      if (e.target.id === 'instock') st.stock = e.target.checked;
      render();
    });
    fb.addEventListener('input', function (e) {
      if (e.target.id === 'pmin') st.min = e.target.value;
      if (e.target.id === 'pmax') st.max = e.target.value;
      if (e.target.id === 'pmin' || e.target.id === 'pmax') render();
    });
    fb.addEventListener('click', function (e) {
      var c = e.target.closest('#pchips .chip');
      if (c) {
        var same = c.classList.contains('on');
        st.min = same ? '' : c.getAttribute('data-min'); st.max = same ? '' : c.getAttribute('data-max');
        document.getElementById('pmin').value = st.min; document.getElementById('pmax').value = st.max;
        render();
      }
      if (e.target.id === 'clearF') {
        st = { q: '', cats: [], min: '', max: '', stock: false, sort: st.sort };
        qEl.value = ''; fb.querySelectorAll('input').forEach(function (i) { if (i.type === 'checkbox') i.checked = false; else i.value = ''; });
        render();
      }
    });
    var det = document.getElementById('filterDetails');
    if (det && window.matchMedia('(min-width: 901px)').matches) det.open = true;

    loadBooks(grid).then(function (b) { books = b; render(); });
  }

  /* ================= PRODUCT ================= */
  function book(s) {
    loadBooks(main).then(function (books) {
      function show() {
        var id = decodeURIComponent(location.hash.slice(1) || FM.qs('id'));
        var b = FM.findBook(books, id);
        if (!b) {
          main.innerHTML = '<div class="wrap prose"><h1>Ebook not found</h1><p>This ebook may have been removed or the link is incomplete.</p><a class="btn" href="shop.html">Browse all ebooks</a></div>';
          return;
        }
        document.title = b.title + ' | ' + s.storeName;
        var catLinks = b.categories.map(function (slug) {
          var c = (s.categories || []).filter(function (x) { return x.slug === slug; })[0];
          return c ? '<a href="' + esc(c.page) + '">' + esc(c.name) + '</a>' : '';
        }).filter(Boolean).join(', ');
        var specs = [['Author', b.author], ['Edition', b.edition], ['Publisher', b.publisher], ['Format', b.format + ' ebook'], ['Pages', b.pages], ['File size', b.fileSize], ['ISBN', b.isbn]]
          .filter(function (r) { return r[1]; })
          .map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') +
          (catLinks ? '<tr><th>Category</th><td>' + catLinks + '</td></tr>' : '');
        var related = books.filter(function (x) { return x.id !== b.id && x.categories.some(function (c) { return b.categories.indexOf(c) > -1; }); }).slice(0, 4);
        var c0 = (s.categories || []).filter(function (x) { return x.slug === b.categories[0]; })[0];
        var inCart = FM.cart.has(b.id);
        main.innerHTML =
          '<div class="wrap"><div class="crumbs" style="padding-top:20px"><a href="index.html">Home</a> / <a href="shop.html">Ebooks</a>' +
          (c0 ? ' / <a href="' + esc(c0.page) + '">' + esc(c0.name) + '</a>' : '') + '</div>' +
          '<div class="product"><div class="gallery">' + FM.cover(b, s) + '</div><div>' +
          (b.sample ? '<p class="alert info">This is a sample listing. Replace it with a real ebook in your catalogue sheet.</p>' : '') +
          '<span class="tag">' + esc(b.format) + ' ebook · shared to your Gmail</span>' +
          '<h1 style="margin-top:12px">' + esc(b.title) + '</h1><div class="by">by ' + esc(b.author || 'Unknown author') + '</div>' +
          '<div class="buy"><span class="price">' + money(b.price) + '</span>' +
          (b.mrp > b.price ? '<span class="mrp">' + money(b.mrp) + '</span><span class="tag">Save ' + money(b.mrp - b.price) + '</span>' : '') + '</div>' +
          (b.inStock
            ? '<div class="buy-row">' +
              '<button class="btn" data-add="' + esc(b.id) + '">' + (inCart ? 'In your cart' : 'Add to cart') + '</button>' +
              '<a class="btn gold" href="checkout.html" id="buyNow">Buy now</a></div>'
            : '<p class="alert err">This ebook is currently unavailable. Message us on WhatsApp and we will tell you when it is back.</p>') +
          '<a class="btn wa sm" target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', I have a question about the ebook: ' + b.title + (b.edition ? ' (' + b.edition + ')' : '') + ' by ' + b.author + '.') + '">' + I.wa + ' Ask on WhatsApp</a>' +
          (b.description ? '<h3 style="margin-top:28px">About this ebook</h3><p>' + esc(b.description).replace(/\n/g, '<br>') + '</p>' : '') +
          '<table class="specs">' + specs + '</table>' +
          '<ul class="notes"><li>Pay by UPI and send us the screenshot on WhatsApp. Once we confirm it, we share the ebook with your Gmail.</li>' +
          '<li>Read it in Google Drive on your phone, tablet or computer. It opens only for your Google account, and downloading and printing are switched off.</li>' +
          '<li>For your personal use only. See our <a href="refunds.html">refund policy</a> and <a href="terms.html">terms</a>.</li></ul>' +
          '</div></div>' +
          (related.length ? '<section class="band" style="padding-top:0"><div class="sec-head"><h2>You may also need</h2></div><div class="grid">' + related.map(function (x) { return FM.card(x, s); }).join('') + '</div></section>' : '') +
          '</div>';
        var bn = document.getElementById('buyNow');
        if (bn) bn.addEventListener('click', function () { FM.cart.add(b.id); });
        window.scrollTo(0, 0);
      }
      show();
      window.addEventListener('hashchange', show);
    });
  }

  /* ================= CART ================= */
  function lineHTML(l, s) {
    var b = l.book;
    return '<div class="line"><a href="book.html#' + encodeURIComponent(b.id) + '" tabindex="-1">' + FM.cover(b, s) + '</a>' +
      '<div><a class="t" href="book.html#' + encodeURIComponent(b.id) + '">' + esc(b.title) + '</a>' +
      '<div class="meta">' + esc(b.author) + ' · ' + esc(b.format) + ' ebook</div>' +
      (!b.inStock ? '<div class="meta" style="color:var(--danger)">No longer available. Please remove to continue.</div>' : '') +
      '<div class="act"><button class="link-btn" data-rm="' + esc(b.id) + '">Remove</button></div></div>' +
      '<div class="price">' + money(l.total) + '</div></div>';
  }
  function sumHTML(t, n) {
    return '<table class="sum"><tr><td>' + (n === 1 ? '1 ebook' : n + ' ebooks') + '</td><td>' + money(t.subtotal) + '</td></tr>' +
      '<tr><td>Delivery</td><td>Shared to your Gmail</td></tr>' +
      '<tr class="total"><td>Total</td><td>' + money(t.total) + '</td></tr></table>';
  }
  function orderText(lines, t) {
    return lines.map(function (l) { return '- ' + l.book.title + (l.book.edition ? ' (' + l.book.edition + ')' : '') + ': ' + money(l.total); }).join('\n') +
      '\nTotal: ' + money(t.total);
  }

  function cart(s) {
    var box = document.getElementById('cartBox');
    loadBooks(box).then(function (books) {
      function draw() {
        var lines = FM.cartLines(books);
        if (!lines.length) {
          box.innerHTML = '<div class="empty" style="margin:32px 0 64px"><h2>Your cart is empty</h2><p>Browse our categories to find the ebooks you need.</p><a class="btn" href="shop.html">Browse ebooks</a></div>';
          return;
        }
        var t = FM.totals(lines);
        var blocked = lines.some(function (l) { return !l.book.inStock; });
        box.innerHTML = '<div class="two"><div>' + lines.map(function (l) { return lineHTML(l, s); }).join('') +
          '<p style="margin-top:20px"><a href="shop.html">← Continue browsing</a></p></div>' +
          '<aside class="panel sticky"><h3>Order summary</h3>' + sumHTML(t, lines.length) +
          '<a class="btn block" style="margin-top:16px" href="checkout.html"' + (blocked ? ' aria-disabled="true" onclick="return false" ' : '') + '>Proceed to checkout</a>' +
          '<p class="small muted" style="margin-top:14px">Pay by UPI at checkout. We share your ebooks with your Gmail once we confirm payment.</p></aside></div>';
      }
      box.addEventListener('click', function (e) {
        var rm = e.target.closest('[data-rm]');
        if (rm) { FM.cart.remove(rm.getAttribute('data-rm')); draw(); }
      });
      draw();
    });
  }

  /* ================= CHECKOUT ================= */
  function orderId() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    var r = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'FMX-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + r;
  }
  function postNetlifyForm(name, data) {
    var body = new URLSearchParams(Object.assign({ 'form-name': name }, data)).toString();
    return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
      .then(function (r) { if (!r.ok) throw new Error('form ' + r.status); return r; });
  }
  function loadScript(src) {
    return new Promise(function (ok, no) {
      if (window.Razorpay) return ok();
      var el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el);
    });
  }
  function validate(form) {
    var okAll = true;
    var rules = {
      name: function (v) { return v.length >= 2; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); },
      phone: function (v) { return /^(\+?91[\s-]?)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, '')); }
    };
    Object.keys(rules).forEach(function (k) {
      var el = form.elements[k]; if (!el) return;
      var good = rules[k](el.value.trim());
      el.closest('.field').classList.toggle('invalid', !good);
      el.setAttribute('aria-invalid', !good);
      if (!good && okAll) { el.focus(); okAll = false; }
    });
    if (form.elements.agree && !form.elements.agree.checked) {
      form.elements.agree.closest('.field').classList.add('invalid');
      if (okAll) form.elements.agree.focus();
      okAll = false;
    }
    return okAll;
  }

  FM.saveOrder = function (order) {
    var all = FM.store.get('fm_orders', []).filter(function (o) { return o && o.id !== order.id; });
    all.unshift(order);
    FM.store.set('fm_orders', all.slice(0, 30));
  };

  /* ---- UPI block: ID + Copy + Pay with UPI ---- */
  function upiBlock(s, amount, note) {
    if (!s.upi || !s.upi.id) return '';
    var link = 'upi://pay?pa=' + encodeURIComponent(s.upi.id) + '&pn=' + encodeURIComponent(s.upi.name || s.storeName) +
      (amount ? '&am=' + encodeURIComponent(Number(amount).toFixed(2)) : '') + '&cu=INR&tn=' + encodeURIComponent(note || s.storeName);
    return '<div class="upi-box" style="margin-top:16px;padding:16px;border:1.5px solid var(--gold);border-radius:12px;background:var(--gold-pale)">' +
      '<div class="small muted">UPI ID</div>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0 12px"><b style="font-size:17px;word-break:break-all">' + esc(s.upi.id) + '</b>' +
      '<button type="button" class="btn sm ghost" data-copy="' + esc(s.upi.id) + '">Copy</button></div>' +
      '<a class="btn gold block" href="' + esc(link) + '">Pay with UPI</a>' +
      '<p class="small" style="margin:10px 0 0">Pay, then send the screenshot on WhatsApp' + (FM.tgOn(s) ? ' or Telegram' : '') + '.</p></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]');
    if (!b) return;
    var v = b.getAttribute('data-copy');
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { b.textContent = 'Copied'; }, function () { prompt('Copy this UPI ID:', v); });
  });

  function checkout(s) {
    var box = document.getElementById('checkoutBox');
    loadBooks(box).then(function (books) {
      var lines = FM.cartLines(books);
      if (!lines.length) {
        box.innerHTML = '<div class="empty" style="margin:32px 0 64px"><h2>Your cart is empty</h2><p>Add some ebooks before checking out.</p><a class="btn" href="shop.html">Browse ebooks</a></div>';
        return;
      }
      if (lines.some(function (l) { return !l.book.inStock; })) { location.href = 'cart.html'; return; }
      var p = s.payments || {};
      var saved = FM.store.get('fm_customer', {});
      var opts = [];
      if (p.online) opts.push(['online', 'Pay online and download now', 'UPI, cards, net banking or wallets through Razorpay. Your download links appear as soon as payment succeeds.']);
      if (p.whatsapp) opts.push(['whatsapp', 'Pay on WhatsApp', 'Pay by UPI, send us the screenshot, and we share your ebook to your Gmail. Only your Google account can open it.']);
      var errs = { name: 'Please enter your full name.', email: 'Enter the Gmail or Google email you use on your phone. We share your ebook to this address.', phone: 'Enter a valid 10-digit Indian mobile number.' };
      var F = function (name, label, type, extra) {
        return '<div class="field"><label for="f_' + name + '">' + label + '</label>' +
          '<input id="f_' + name + '" name="' + name + '" type="' + type + '" value="' + esc(saved[name] || '') + '" ' + (extra || '') + '>' +
          '<div class="err">' + (errs[name] || '') + '</div></div>';
      };
      box.innerHTML = '<form class="two" id="coForm" novalidate><div>' +
        '<div id="coMsg"></div>' +
        '<div class="panel"><h3>Your details</h3>' +
        F('name', 'Full name', 'text', 'autocomplete="name" required') +
        '<div class="row2">' + F('email', 'Gmail / Google account email', 'email', 'autocomplete="email" required') + F('phone', 'Mobile number (WhatsApp)', 'tel', 'autocomplete="tel" inputmode="tel" required') + '</div>' +
        '<div class="field"><label for="f_notes">College or course (optional)</label><input id="f_notes" name="notes" type="text" value="' + esc(saved.notes || '') + '"></div></div>' +
        '<div class="panel" style="margin-top:20px"><h3>Payment</h3><div class="pay-opts">' +
        (opts.length ? opts.map(function (o, i) {
          return '<label class="pay"><input type="radio" name="method" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + o[1] + '</b><span>' + o[2] + '</span></span></label>';
        }).join('') : '<p class="alert err">No payment methods are switched on. Please contact us.</p>') +
        '</div>' + (p.whatsapp ? upiBlock(s, FM.totals(lines).total, s.storeName + ' ebooks') : '') +
        '<div class="field" style="margin-top:16px"><label class="check" style="align-items:flex-start"><input type="checkbox" name="agree" style="margin-top:3px"> <span>I understand these are digital ebooks for my personal use, shared with my Google account, and I agree to the <a href="terms.html">terms</a> and <a href="refunds.html">refund policy</a>.</span></label><div class="err">Please tick to continue.</div></div>' +
        '</div></div><aside class="panel sticky"><h3>Your order</h3><div class="sum-items">' +
        lines.map(function (l) { return '<div><span>' + esc(l.book.title) + '</span><span>' + money(l.total) + '</span></div>'; }).join('') +
        '</div>' + sumHTML(FM.totals(lines), lines.length) +
        '<button class="btn block" type="submit" id="placeBtn" style="margin-top:16px">Place order</button>' +
        '<p class="small muted" style="margin-top:12px">' + I.shield.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px;color:var(--gold)"') + ' You pay in your own UPI app. We never see your UPI PIN or bank login.</p>' +
        '</aside></form>';

      var form = document.getElementById('coForm'), btn = document.getElementById('placeBtn'), msg = document.getElementById('coMsg');
      var t0 = FM.totals(lines);
      function method() { var m = form.querySelector('input[name=method]:checked'); return m ? m.value : ''; }
      function refresh() { btn.textContent = method() === 'online' ? 'Pay ' + money(t0.total) + ' securely' : 'Save order and continue on WhatsApp'; }
      form.addEventListener('change', function (e) { if (e.target.name === 'method') refresh(); if (e.target.name === 'agree') e.target.closest('.field').classList.remove('invalid'); });
      form.addEventListener('input', function (e) { var f = e.target.closest('.field'); if (f) f.classList.remove('invalid'); });
      refresh();

      function busy(on, label) { btn.disabled = on; if (on) btn.textContent = label || 'Please wait…'; else refresh(); }
      function showErr(text) {
        msg.innerHTML = '<div class="alert err">' + esc(text) + ' <a target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', I had trouble paying on the website. My order:\n' + orderText(lines, t0)) + '">Message us on WhatsApp.</a></div>';
        msg.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      function finish(order) {
        var record = {
          order_id: order.id, payment_method: order.methodLabel, payment_status: order.status,
          name: order.c.name, email: order.c.email, phone: order.c.phone, notes: order.c.notes,
          items: order.itemsText, total: order.t.total,
          razorpay_order_id: order.rzpOrder || '', razorpay_payment_id: order.rzpPayment || '',
          download_links: (order.downloads || []).filter(function (d) { return d.url; }).map(function (d) { return d.title + ': ' + location.origin + d.url; }).join('\n')
        };
        return postNetlifyForm('order', record).then(function () { return false; }).catch(function (err) {
          return true; // never block the customer: WhatsApp orders are confirmed on WhatsApp anyway, and online orders are already paid
          throw err;
        }).then(function (unsaved) {
          order.unsaved = unsaved;
          FM.saveOrder(order);
          FM.cart.clear();
          location.href = 'downloads.html#' + order.id;
        });
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        msg.innerHTML = '';
        if (!validate(form)) return;
        var m = method();
        if (!m) return showErr('Please choose a payment method.');
        var c = {};
        ['name', 'email', 'phone', 'notes'].forEach(function (k) { c[k] = (form.elements[k].value || '').trim(); });
        FM.store.set('fm_customer', c);
        var order = {
          id: orderId(), method: m, c: c, t: t0, at: new Date().toLocaleString('en-IN'),
          lines: lines.map(function (l) { return { id: l.book.id, title: l.book.title, edition: l.book.edition, format: l.book.format, price: l.book.price, total: l.total }; }),
          itemsText: lines.map(function (l) { return l.book.title + (l.book.edition ? ' (' + l.book.edition + ')' : '') + ' [' + l.book.id + '] @ ' + l.book.price; }).join('\n')
        };
        if (m === 'whatsapp') {
          order.methodLabel = 'Pay on WhatsApp'; order.status = 'Awaiting payment on WhatsApp';
          busy(true, 'Saving order…');
          finish(order).catch(function () { busy(false); showErr('Sorry, we could not save your order right now.'); });
        } else payOnline(order);
      });

      function demoPaid(order) {
        order.methodLabel = 'Paid online (preview)'; order.status = 'Preview only: no payment taken';
        order.demo = true;
        order.downloads = order.lines.map(function (l) { return { id: l.id, title: l.title, url: null }; });
        return finish(order);
      }

      function payOnline(order) {
        busy(true, 'Opening secure payment…');
        var c = order.c;
        loadScript('https://checkout.razorpay.com/v1/checkout.js').then(function () {
          return fetch('/.netlify/functions/create-order', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ receipt: order.id, items: order.lines.map(function (l) { return { id: l.id }; }), customer: { name: c.name, email: c.email, phone: c.phone } })
          }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var er = new Error(j.error || 'Payment could not start.'); er.server = !!j.error; throw er; } return j; });
          });
        }).then(function (rz) {
          order.t = rz.totals; order.rzpOrder = rz.orderId;
          var rp = new window.Razorpay({
            key: rz.keyId, amount: rz.amount, currency: rz.currency, order_id: rz.orderId,
            name: s.storeName, description: 'Ebook order ' + order.id,
            prefill: { name: c.name, email: c.email, contact: c.phone },
            notes: { order_ref: order.id },
            theme: { color: '#0e5c46' },
            handler: function (resp) {
              busy(true, 'Confirming payment…');
              order.rzpPayment = resp.razorpay_payment_id;
              order.methodLabel = 'Paid online (Razorpay)';
              fetch('/.netlify/functions/verify-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) })
                .then(function (r) { return r.json(); })
                .then(function (v) {
                  order.downloads = v.downloads || [];
                  order.expires = v.expires || '';
                  order.status = v.verified && order.downloads.length ? 'PAID ' + money(order.t.total) + ' (verified), links issued'
                    : 'Payment received, links pending: check Razorpay dashboard and send links manually';
                  return finish(order);
                })
                .catch(function () {
                  order.status = 'Payment received, links pending: check Razorpay dashboard and send links manually';
                  return finish(order);
                });
            },
            modal: { ondismiss: function () { busy(false); msg.innerHTML = '<div class="alert info">Payment was cancelled. Your cart is saved, so you can try again.</div>'; } }
          });
          rp.on('payment.failed', function (r) { busy(false); showErr('Payment failed: ' + ((r.error && r.error.description) || 'please try again') + '.'); });
          rp.open();
        }).catch(function (err) {
          if (s.demoMode && !err.server) {
            demoPaid(order).catch(function () { busy(false); });
            return;
          }
          busy(false);
          showErr(err.message || 'Online payment could not start.');
        });
      }
    });
  }

  /* ================= MY DOWNLOADS / CONFIRMATION ================= */
  function confirmed(s) {
    var orders = FM.store.get('fm_orders', []);
    var focus = decodeURIComponent(location.hash.slice(1));
    if (!orders.length) {
      main.innerHTML = head('My orders') + '<div class="wrap confirm center"><p>There are no ebook orders saved on this device.</p>' +
        '<p class="muted">Bought on another phone or browser, or cannot open your ebook? Message us with your order number and email and we will share it again.</p>' +
        '<p><a class="btn wa" target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', please share my ebook again. Order number: ') + '">' + I.wa + ' Ask on WhatsApp</a> <a class="btn ghost" href="shop.html">Browse ebooks</a></p></div>';
      return;
    }
    var o = orders.filter(function (x) { return x.id === focus; })[0];
    var fresh = !!o;
    if (!o) o = orders[0];
    var wa = 'Hello ' + s.storeName + ', my ebook order ' + o.id + ':\n' +
      o.lines.map(function (l) { return '- ' + l.title + (l.edition ? ' (' + l.edition + ')' : ''); }).join('\n') +
      '\nTotal: ' + money(o.t.total) + '\nName: ' + o.c.name + '\nEmail: ' + o.c.email;
    if (o.method === 'whatsapp') wa += '\nI have paid by UPI. Screenshot attached.';
    var exp = o.expires ? new Date(o.expires) : null;
    var expired = exp && exp < new Date();
    var dl = (o.downloads || []);
    var dlHTML = o.method === 'online'
      ? '<div class="panel"><h3>Your ebooks</h3>' +
        (o.demo ? '<p class="alert info">Preview store: no payment was taken. On the live store, a download button appears next to each ebook here.</p>' : '') +
        (expired ? '<p class="alert err">These links have expired. Message us with your order number and we will send fresh ones.</p>' : '') +
        (dl.length ? dl.map(function (d) {
          return '<div class="line" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="t">' + esc(d.title) + '</span></div>' +
            (d.url && !expired ? '<a class="btn sm" href="' + esc(d.url) + '" target="_blank" rel="noopener">Download</a>' : '<span class="muted small">' + (o.demo ? 'Download button here' : 'Link pending') + '</span>') + '</div>';
        }).join('') : '<p class="alert info">Your payment was received. Your download links are being prepared: we will send them to ' + esc(o.c.email) + ' and on WhatsApp shortly.</p>') +
        (exp && !expired ? '<p class="small muted" style="margin-top:14px">Links work until ' + esc(exp.toLocaleString('en-IN')) + '. Download now and save the files to your device.</p>' : '') +
        '</div>'
      : '<div class="panel"><h3>Pay ' + money(o.t.total) + '</h3>' + upiBlock(s, o.t.total, o.id) + '</div>' + driveBlock(o.c.email);
    main.innerHTML = '<div class="wrap confirm">' +
      '<div class="center"><div class="seal">' + I.check + '</div>' +
      '<h1>' + (fresh ? 'Thank you, ' + esc(o.c.name.split(' ')[0]) : 'My orders') + '</h1>' +
      '<p class="muted">Order number</p><p class="order-id">' + esc(o.id) + '</p></div>' +
      (o.unsaved && !o.demo && o.method !== 'whatsapp' ? '<div class="alert info">We could not save a copy of this order on our server. Please send it to us on WhatsApp below so nothing is missed.</div>' : '') +
      dlHTML +
      '<p class="center" style="margin:20px 0 28px"><a class="btn wa" target="_blank" rel="noopener" href="' + FM.waLink(s, wa) + '">' + I.wa + (o.method === 'whatsapp' ? ' Send screenshot on WhatsApp' : ' Need help? WhatsApp us') + '</a>' + (FM.tgOn(s) ? '<br><span style="display:inline-block;margin-top:10px">' + FM.tgBtn(s, wa, 'Or message on Telegram') + '</span>' : '') + '</p>' +
      '<div class="panel"><h3>Order summary</h3><div class="sum-items">' +
      o.lines.map(function (l) { return '<div><span>' + esc(l.title) + '</span><span>' + money(l.total) + '</span></div>'; }).join('') +
      '</div>' + sumHTML(o.t, o.lines.length) +
      '<table class="specs" style="margin-bottom:0"><tr><th>Payment</th><td>' + esc(o.methodLabel) + '</td></tr>' +
      '<tr><th>Status</th><td>' + esc(o.status) + '</td></tr>' +
      '<tr><th>Email</th><td>' + esc(o.c.email) + '</td></tr>' +
      '<tr><th>Placed</th><td>' + esc(o.at) + '</td></tr></table></div>' +
      (orders.length > 1 ? '<div class="panel" style="margin-top:20px"><h3>Earlier orders on this device</h3>' +
        orders.filter(function (x) { return x.id !== o.id; }).map(function (x) {
          return '<div class="sum-items" style="margin:0"><div><a href="downloads.html#' + encodeURIComponent(x.id) + '">' + esc(x.id) + '</a><span>' + esc(x.at) + ' · ' + money(x.t.total) + '</span></div></div>';
        }).join('') + '</div>' : '') +
      '<p class="center" style="margin-top:28px"><a class="btn ghost" href="shop.html">Continue browsing</a></p></div>';
    if (!window.__fmHash) { window.__fmHash = 1; window.addEventListener('hashchange', function () { confirmed(s); window.scrollTo(0, 0); }); }
  }
  function driveBlock(email) {
    return '<div class="panel" style="margin-top:20px"><h3>Read your ebooks</h3><p>After we confirm your payment, your ebooks appear in Google Drive under <b>Shared with me</b>. Sign in with ' + esc(email) + '.</p>' +
      '<a class="btn ghost drive-link" target="_blank" rel="noopener" href="https://drive.google.com/drive/shared-with-me">Open Google Drive</a></div>';
  }
  function head(title) {
    return '<section class="page-head"><div class="wrap"><h1>' + esc(title) + '</h1></div></section>';
  }

  /* ================= CONTACT ================= */
  function contact(s) {
    var list = document.getElementById('contactList');
    list.innerHTML =
      '<li>' + I.wa + '<div><b>WhatsApp</b><br><a target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', ') + '">' + esc(s.phoneDisplay) + '</a></div></li>' +
      (FM.tgOn(s) ? '<li>' + I.wa + '<div><b>Telegram</b><br><a target="_blank" rel="noopener" href="https://t.me/' + esc(String(s.telegramUsername).replace(/[^A-Za-z0-9_]/g, '')) + '">@' + esc(String(s.telegramUsername).replace(/[^A-Za-z0-9_]/g, '')) + '</a></div></li>' : '') +
      '<li>' + I.phone + '<div><b>Phone</b><br>' + esc(s.phoneDisplay) + '</div></li>' +
      '<li>' + I.mail + '<div><b>Email</b><br><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></div></li>' +
      (s.address ? '<li>' + I.pin + '<div><b>Address</b><br>' + esc(s.address) + '</div></li>' : '') +
      '<li>' + I.clock + '<div><b>Hours</b><br>' + esc(s.businessHours) + '</div></li>' +
      '<li>' + I.shield + '<div><b>' + (s.grievanceOfficer ? 'Grievance officer' : 'Complaints') + '</b><br>' + (s.grievanceOfficer ? esc(s.grievanceOfficer) + ', ' : '') + esc(s.email) + '</div></li>';
    var form = document.getElementById('contactForm'), out = document.getElementById('contactMsg');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      ['name', 'phone', 'email', 'message'].forEach(function (k) { data[k] = form.elements[k].value.trim(); });
      if (data.name.length < 2 || data.message.length < 5 || (!data.phone && !data.email)) {
        out.innerHTML = '<div class="alert err">Please add your name, a phone number or email, and your message.</div>';
        return;
      }
      var b = form.querySelector('button'); b.disabled = true;
      postNetlifyForm('contact', data).then(function () {
        form.reset(); out.innerHTML = '<div class="alert ok">Thank you. Your message has been sent and we will reply soon.</div>';
      }).catch(function () {
        out.innerHTML = '<div class="alert err">Your message could not be sent from here. Please <a target="_blank" rel="noopener" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', ' + data.message) + '">send it on WhatsApp</a> instead.</div>';
      }).then(function () { b.disabled = false; });
    });
  }
})();
