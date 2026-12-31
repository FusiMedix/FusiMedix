/*
  FusiMedix app features: install button, bottom tab bar inside the installed app, offline notice.
  You should not need to edit this file.
*/
(function () {
  'use strict';
  var FM = window.FM, I = FM.icons, root = document.documentElement;
  var page = document.body.getAttribute('data-page');
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var deferred = null;
  /* Opened from the Play Store app: ebooks are read outside it, in Google Drive, so it does not link to them */
  if (FM.qs('play')) { try { sessionStorage.setItem('fm_play', '1'); } catch (e) {} }
  try { if (sessionStorage.getItem('fm_play')) root.classList.add('from-play'); } catch (e) {}

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  /* ---------- inside the installed app ---------- */
  if (installed) {
    root.classList.add('in-app');
    var home = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11 12 4l8 7v8.5h-5.5V14h-5v5.5H4z"/></svg>';
    var tabs = [['index.html', 'Home', home, page === 'home'], ['shop.html', 'Ebooks', I.book, page === 'shop' || page === 'book'],
      ['cart.html', 'Cart', I.cart, page === 'cart' || page === 'checkout'], ['downloads.html', 'My orders', I.check, page === 'confirmed']];
    var bar = document.createElement('nav');
    bar.className = 'tabbar';
    bar.setAttribute('aria-label', 'App');
    bar.innerHTML = tabs.map(function (t) {
      return '<a href="' + t[0] + '"' + (t[3] ? ' class="on" aria-current="page"' : '') + '>' + t[2] + '<span>' + t[1] + '</span>' +
        (t[0] === 'cart.html' ? '<span class="badge" data-cart-count></span>' : '') + '</a>';
    }).join('');
    document.body.appendChild(bar);
    FM.updateBadge();
  }

  /* ---------- offline notice ---------- */
  function net() {
    var n = document.querySelector('.offline-bar');
    if (navigator.onLine) { if (n) n.remove(); return; }
    if (n) return;
    n = document.createElement('div');
    n.className = 'offline-bar'; n.setAttribute('role', 'status');
    n.textContent = 'You are offline. You can browse saved pages, but ordering needs internet.';
    document.body.insertBefore(n, document.body.firstChild);
  }
  window.addEventListener('online', net); window.addEventListener('offline', net); net();

  /* ---------- install ---------- */
  function install() {
    if (!deferred) { location.href = 'app.html'; return; }
    var d = deferred; deferred = null;
    d.prompt();
    d.userChoice.then(function () { hideCard(); state(); });
  }
  function hideCard() { var c = document.querySelector('.install-card'); if (c) c.remove(); }
  function card() {
    if (installed || page !== 'home' && page !== 'shop' || document.querySelector('.install-card')) return;
    if (Date.now() - FM.store.get('fm_install_no', 0) < 14 * 864e5) return;
    var c = document.createElement('div');
    c.className = 'install-card';
    c.innerHTML = I.logo + '<p><b>Get our free app</b><span>Opens from your home screen</span></p>' +
      '<button type="button" class="btn sm gold" data-install>Install</button><button type="button" class="icon-btn" data-install-no aria-label="Not now">' + I.close + '</button>';
    document.body.appendChild(c);
  }
  /* The install page shows the button when the browser can install, otherwise the right steps first */
  function state() {
    var b = document.getElementById('installBox');
    if (!b) return;
    var social = /Instagram|FBAN|FBAV|FB_IAB/.test(ua);
    b.innerHTML = installed ? '<p class="alert ok">You are using the app now.</p>'
      : social ? '<p class="alert info">You opened this page inside Instagram or Facebook, which cannot install apps. Tap the menu (three dots) at the top and choose <b>Open in browser</b>.</p>'
      : deferred ? '<button type="button" class="btn gold" data-install>Install the app</button>'
      : '<p class="alert info">' + (ios ? 'Follow the iPhone steps below.' : 'If no install button appears here, follow the steps for your phone below.') + '</p>';
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; card(); state(); });
  window.addEventListener('appinstalled', function () {
    deferred = null; hideCard();
    var b = document.getElementById('installBox');
    if (b) b.innerHTML = '<p class="alert ok">Installed. Look for FusiMedix on your home screen.</p>';
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-install]')) install();
    if (e.target.closest('[data-install-no]')) { FM.store.set('fm_install_no', Date.now()); hideCard(); }
  });
  if (ios && !installed) card();
  state();
})();
