/*
  FusiMedix core: settings, catalogue, cart, shared header and footer.
  You should not need to edit this file. Store details live in data/store-settings.json
  and books live in your Google Sheet (or data/books.csv).
*/
(function () {
  'use strict';
  var FM = (window.FM = {});

  /* ---------- small helpers ---------- */
  FM.esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  FM.money = function (n) {
    return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  };
  FM.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  FM.qs = function (name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; }
  };

  /* ---------- icons ---------- */
  var I = (FM.icons = {
    logo: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="12" fill="#0a4a38"/><rect x="4" y="4" width="40" height="40" rx="9" fill="none" stroke="#d9bd7a" stroke-width="1"/><path d="M10 33c5-2.2 9.4-2.2 14 0V17c-4.6-2.2-9-2.2-14 0z" fill="#fff"/><path d="M38 33c-5-2.2-9.4-2.2-14 0V17c4.6-2.2 9-2.2 14 0z" fill="#f2ead3"/><path d="M24 17v16" stroke="#b8913c" stroke-width="1.4"/><path d="M24 7.5v7M20.5 11h7" stroke="#d9bd7a" stroke-width="2.4" stroke-linecap="round"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2A9.7 9.7 0 0 0 3.7 16.9L2.3 21.8l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.3z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5c3-1.3 6-1.3 9 0v14c-3-1.3-6-1.3-9 0zM21 5.5c-3-1.3-6-1.3-9 0v14c3-1.3 6-1.3 9 0z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h3.5l1.5 4.5-2.2 1.4a11 11 0 0 0 6.8 6.8L16 14l4.5 1.5V19a1.6 1.6 0 0 1-1.7 1.6A16.5 16.5 0 0 1 3.4 5.2 1.6 1.6 0 0 1 5 3.5z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
  });
  FM.catIcons = {
    'mbbs': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v2.5a4.5 4.5 0 0 0 9 0V13"/><circle cx="19" cy="11" r="2"/></svg>',
    'bams-ayurveda': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/></svg>',
    'bds': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.2C10 3.6 5 3 5 8.2c0 3 1.2 4.3 1.7 7 .4 2.2.6 5.3 2.2 5.3 1.9 0 1.2-5.5 3.1-5.5s1.2 5.5 3.1 5.5c1.6 0 1.8-3.1 2.2-5.3.5-2.7 1.7-4 1.7-7 0-5.2-5-4.6-7-3z"/></svg>',
    'anatomy-physiology': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/><path d="M4.5 12h4l1.5-3 2.5 6 1.5-3h5.5"/></svg>',
    'surgery-clinical': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4 20 10 9 21H5v-4z"/><path d="m12 6 6 6"/></svg>',
    'pharmacology-pathology': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/></svg>',
    'nursing-allied': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9c2.5-3 13.5-3 16 0l-2 4H6z"/><path d="M12 6.8v3.4M10.3 8.5h3.4"/><path d="M7 13v2a5 5 0 0 0 10 0v-2"/></svg>',
    'competitive-exams': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/></svg>'
  };

  /* ---------- settings and catalogue ---------- */
  var settingsP, booksP;
  FM.settings = function () {
    if (!settingsP) {
      settingsP = fetch('data/store-settings.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('settings'); return r.json(); });
    }
    return settingsP;
  };

  FM.parseCSV = function (text) {
    var rows = [], row = [], f = '', q = false, i, c;
    text = String(text).replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(f); rows.push(row); row = []; f = '';
      } else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase().replace(/\s+/g, '_'); });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, j) { o[h] = (r[j] || '').trim(); });
      return o;
    });
  };

  function num(v) { var n = parseFloat(String(v || '').replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }
  function yes(v) { return /^(yes|y|true|1|in stock|available)$/i.test(String(v || '').trim()); }

  FM.normBook = function (r) {
    var status = (r.status || 'live').toLowerCase();
    return {
      id: String(r.id || '').trim(),
      title: r.title || 'Untitled',
      author: r.author || '',
      edition: r.edition || '',
      publisher: r.publisher || '',
      isbn: r.isbn || '',
      categories: String(r.categories || r.category || '').split(/[|;]/).map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean),
      format: (r.format || 'PDF').toUpperCase(),
      pages: r.pages || '',
      fileSize: r.file_size || '',
      price: num(r.price),
      mrp: num(r.mrp),
      inStock: (function (v) { return v === undefined || v === '' ? true : yes(v); })(r.available !== undefined ? r.available : r.in_stock),
      image: r.image || '',
      description: r.description || '',
      featured: yes(r.featured),
      status: status,
      sample: status === 'sample'
    };
  };

  FM.books = function () {
    if (!booksP) {
      booksP = FM.settings().then(function (s) {
        var local = 'data/books.csv';
        var url = s.catalogueCsvUrl || local;
        var get = function (u) {
          return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('catalogue'); return r.text(); });
        };
        return get(url).catch(function () { return url === local ? Promise.reject(new Error('catalogue')) : get(local); });
      }).then(function (txt) {
        return FM.parseCSV(txt).map(FM.normBook).filter(function (b) {
          return b.id && b.status !== 'hidden' && b.status !== 'draft' && b.price > 0;
        });
      });
    }
    return booksP;
  };
  FM.findBook = function (books, id) {
    for (var i = 0; i < books.length; i++) if (books[i].id === id) return books[i];
    return null;
  };

  /* ---------- cart ---------- */
  var CART = 'fm_cart_v1';
  FM.cart = {
    items: function () { return FM.store.get(CART, []).filter(function (x) { return x && x.id; }).map(function (x) { return { id: x.id, qty: 1 }; }); },
    save: function (items) { FM.store.set(CART, items); FM.updateBadge(); },
    /* Ebooks: one copy of each title per order */
    has: function (id) { return FM.cart.items().some(function (x) { return x.id === id; }); },
    add: function (id) {
      var items = FM.cart.items();
      if (items.length >= 20) return false;
      if (!FM.cart.has(id)) items.push({ id: id, qty: 1 });
      FM.cart.save(items);
      return true;
    },
    remove: function (id) { FM.cart.save(FM.cart.items().filter(function (x) { return x.id !== id; })); },
    clear: function () { FM.cart.save([]); },
    count: function () { return FM.cart.items().reduce(function (a, x) { return a + x.qty; }, 0); }
  };
  FM.cartLines = function (books) {
    return FM.cart.items().map(function (x) {
      var b = FM.findBook(books, x.id);
      return b ? { book: b, qty: x.qty, total: b.price * x.qty } : null;
    }).filter(Boolean);
  };
  /* Same rule is used by the payment server function (netlify/shared/store.mjs). Ebooks have no shipping. */
  FM.totals = function (lines) {
    var total = lines.reduce(function (a, l) { return a + l.total; }, 0);
    return { subtotal: total, total: total };
  };

  /* ---------- rendering helpers ---------- */
  FM.catName = function (s, slug) {
    var c = (s.categories || []).filter(function (c) { return c.slug === slug; })[0];
    return c ? c.name : '';
  };
  FM.cover = function (b, s) {
    if (b.image) {
      return '<img src="' + FM.esc(b.image) + '" alt="Cover of ' + FM.esc(b.title) + '" loading="lazy">';
    }
    var alt = (b.id.length % 3 === 1) ? ' alt' : '';
    var title = b.title.replace(/^Sample Listing:\s*/i, '');
    return '<div class="cover' + alt + '" role="img" aria-label="' + FM.esc(b.title) + '">' +
      '<span class="cv-cat">' + FM.esc(FM.catName(s, b.categories[0]) || 'FusiMedix') + '</span>' +
      '<span class="cv-t">' + FM.esc(title) + '</span>' +
      '<span class="cv-a">' + FM.esc(b.author) + '</span></div>';
  };
  FM.card = function (b, s) {
    var href = 'book.html#' + encodeURIComponent(b.id);
    var tag = !b.inStock ? '<span class="tag out">Unavailable</span>' : '<span class="tag">' + FM.esc(b.format) + ' ebook' + (b.sample ? ' · sample' : '') + '</span>';
    return '<article class="card">' +
      '<a class="thumb" href="' + href + '" tabindex="-1" aria-hidden="true">' + FM.cover(b, s) + '</a>' +
      '<div class="body">' + tag +
      '<a class="t" href="' + href + '">' + FM.esc(b.title) + '</a>' +
      '<div class="a">' + FM.esc(b.author) + (b.edition ? ' · ' + FM.esc(b.edition) : '') + '</div>' +
      '<div class="p"><span class="price">' + FM.money(b.price) + '</span>' +
      (b.mrp > b.price ? '<span class="mrp">' + FM.money(b.mrp) + '</span>' : '') + '</div>' +
      (b.inStock
        ? '<button class="btn sm block" data-add="' + FM.esc(b.id) + '">Add to cart</button>'
        : '<button class="btn sm block ghost" disabled>Unavailable</button>') +
      '</div></article>';
  };

  FM.waLink = function (s, text) {
    var n = String(s.whatsappNumber || '').replace(/\D/g, '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  };

  /* Telegram: only shown once store-settings.json has telegramUsername (no @). Telegram cannot prefill text, so the message is copied first. */
  FM.tgOn = function (s) { return !!String(s.telegramUsername || '').replace(/[^A-Za-z0-9_]/g, ''); };
  FM.tgBtn = function (s, text, label, cls) {
    if (!FM.tgOn(s)) return '';
    var u = String(s.telegramUsername).replace(/[^A-Za-z0-9_]/g, '');
    return '<a class="btn ' + (cls || 'ghost') + '" target="_blank" rel="noopener" href="https://t.me/' + u + '" data-tg-copy="' + FM.esc(text || '') + '">' + (label || 'Message on Telegram') + '</a>';
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-tg-copy]');
    if (a && a.getAttribute('data-tg-copy') && navigator.clipboard) navigator.clipboard.writeText(a.getAttribute('data-tg-copy')).catch(function () {});
  });

  var toastT;
  FM.toast = function (html) {
    var t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 3200);
  };
  FM.updateBadge = function () {
    var n = FM.cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = n || ''; el.setAttribute('data-n', n); });
  };

  /* Add-to-cart buttons anywhere on the page */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-add]');
    if (!btn) return;
    e.preventDefault();
    var id = btn.getAttribute('data-add');
    if (FM.cart.has(id)) { FM.toast('Already in your cart <a href="cart.html">View cart</a>'); return; }
    if (!FM.cart.add(id)) { FM.toast('Your cart is full (20 ebooks). <a href="checkout.html">Check out</a>'); return; }
    FM.toast('Added to your cart <a href="cart.html">View cart</a>');
  });

  /* ---------- shared header and footer ---------- */
  FM.layout = function (s) {
    var page = document.body.getAttribute('data-page');
    var cat = document.body.getAttribute('data-category');
    var cats = s.categories || [];
    var hdr = document.getElementById('site-header');
    var ftr = document.getElementById('site-footer');
    var brand = '<a class="brand" href="index.html" aria-label="' + FM.esc(s.storeName) + ' home">' + I.logo +
      '<span><b>' + FM.esc(s.storeName) + '</b><small>A ' + FM.esc(s.parentBrand) + ' company</small></span></a>';
    var act = function (p) { return page === p ? ' class="active"' : ''; };
    if (hdr) {
      hdr.outerHTML =
        (s.demoMode ? '<div class="demo-bar">Preview store. Online payments are not switched on yet, so no real payments or downloads happen.</div>' : '') +
        '<header class="site-header"><div class="wrap"><div class="hdr">' + brand +
        '<nav class="nav" id="nav" aria-label="Main">' +
        '<a href="shop.html"' + (page === 'shop' && !cat ? ' class="active"' : '') + '>All ebooks</a>' +
        '<div class="dd"><button class="navlink" aria-haspopup="true">Categories</button><div class="dd-menu">' +
        cats.map(function (c) { return '<a href="' + FM.esc(c.page) + '"' + (cat === c.slug ? ' class="active"' : '') + '>' + FM.esc(c.name) + '</a>'; }).join('') +
        '</div></div>' +
        '<a href="downloads.html"' + act('confirmed') + '>My orders</a>' +
        '<a href="about.html"' + act('about') + '>About</a>' +
        '<a href="contact.html"' + act('contact') + '>Contact</a>' +
        '</nav>' +
        '<div class="hdr-actions">' +
        '<button class="icon-btn" id="searchToggle" aria-label="Search books" aria-expanded="false">' + I.search + '</button>' +
        '<a class="icon-btn" href="cart.html" aria-label="Cart">' + I.cart + '<span class="badge" data-cart-count></span></a>' +
        '<button class="icon-btn menu-btn" id="menuToggle" aria-label="Open menu" aria-expanded="false">' + I.menu + '</button>' +
        '</div></div>' +
        '<div class="hdr-search" id="hdrSearch"><form action="shop.html" role="search"><label class="sr" for="hq">Search books</label>' +
        '<input id="hq" name="q" type="search" placeholder="Search ebooks by title or author" autocomplete="off">' +
        '<button class="btn" type="submit">Search</button></form></div>' +
        '</div></header>';
      var nav = document.getElementById('nav'), mt = document.getElementById('menuToggle');
      mt.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        mt.setAttribute('aria-expanded', open); mt.innerHTML = open ? I.close : I.menu;
        document.body.style.overflow = open ? 'hidden' : '';
      });
      var st = document.getElementById('searchToggle'), hs = document.getElementById('hdrSearch');
      st.addEventListener('click', function () {
        var open = hs.classList.toggle('open'); st.setAttribute('aria-expanded', open);
        if (open) document.getElementById('hq').focus();
      });
      hs.querySelector('form').addEventListener('submit', FM.searchSubmit);
    }
    if (ftr) {
      var year = new Date().getFullYear();
      ftr.outerHTML =
        '<footer class="site-footer"><div class="wrap"><div class="ftr">' +
        '<div>' + brand + '<p style="margin-top:16px">' + FM.esc(s.tagline) + '</p>' +
        '<p class="small">Medical ebooks for MBBS, BAMS, BDS, nursing and allied health students and practitioners. Order on WhatsApp and pay by UPI.</p></div>' +
        '<div><h4>Shop</h4><a href="shop.html">All ebooks</a>' + cats.map(function (c) { return '<a href="' + FM.esc(c.page) + '">' + FM.esc(c.name) + '</a>'; }).join('') + '</div>' +
        '<div><h4>Help</h4><a href="app.html">Get the app</a><a href="downloads.html">My orders</a><a href="delivery.html">Ebook delivery</a><a href="refunds.html">Refund policy</a><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms of use</a><a href="contact.html">Contact us</a></div>' +
        '<div><h4>Talk to us</h4><a href="' + FM.waLink(s, 'Hello ' + s.storeName + ', I have a question about a book.') + '" target="_blank" rel="noopener">WhatsApp ' + FM.esc(s.phoneDisplay) + '</a>' +
        '<a href="mailto:' + FM.esc(s.email) + '">' + FM.esc(s.email) + '</a><span class="small" style="display:block;padding:4px 0">' + FM.esc(s.businessHours) + '</span></div>' +
        '</div><div class="ftr-bottom"><span>© ' + year + ' ' + FM.esc(s.storeName) + ', a ' + FM.esc(s.parentBrand) + ' company. All rights reserved.</span>' +
        '<span>Pay by UPI · Shared to your Gmail</span></div></div></footer>' +
        '<a class="wa-float" href="' + FM.waLink(s, 'Hello ' + s.storeName + ', I would like help finding a book.') + '" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">' + I.wa + '</a>';
    }
    document.querySelectorAll('[data-s]').forEach(function (el) {
      var v = el.getAttribute('data-s').split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, s);
      el.textContent = el.hasAttribute('data-money') ? FM.money(v) : (v == null ? '' : v);
    });
    FM.updateBadge();
  };
  FM.searchSubmit = function (e) {
    var q = (e.target.querySelector('input[name=q]') || {}).value || '';
    try { sessionStorage.setItem('fm_q', q); } catch (x) {}
  };

  FM.fail = function (el, msg) {
    if (el) el.innerHTML = '<div class="alert err">' + FM.esc(msg) + '</div>';
  };

  window.addEventListener('storage', function (e) { if (e.key === CART) FM.updateBadge(); });
})();
