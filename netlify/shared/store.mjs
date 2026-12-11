// Shared server-side helpers for the payment functions.
// Prices are always re-calculated here from the catalogue, so a customer
// cannot change the amount they pay by editing the page in their browser.

export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = String(text).replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  const clean = rows.filter(r => r.some(x => x.trim() !== ''));
  if (!clean.length) return [];
  const head = clean[0].map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return clean.slice(1).map(r => Object.fromEntries(head.map((h, j) => [h, (r[j] || '').trim()])));
}

const num = v => { const n = parseFloat(String(v || '').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : 0; };
const yes = v => /^(yes|y|true|1|in stock|available)$/i.test(String(v || '').trim());

export async function loadStore(origin) {
  const sRes = await fetch(`${origin}/data/store-settings.json`);
  if (!sRes.ok) throw new Error('Could not load store settings');
  const settings = await sRes.json();
  const local = `${origin}/data/books.csv`;
  const url = process.env.CATALOGUE_CSV_URL || settings.catalogueCsvUrl || local;
  let res = await fetch(url);
  if (!res.ok && url !== local) res = await fetch(local);
  if (!res.ok) throw new Error('Could not load catalogue');
  const books = parseCSV(await res.text()).map(r => ({
    id: String(r.id || '').trim(),
    title: r.title || '',
    price: num(r.price),
    inStock: (v => v === undefined || v === '' ? true : yes(v))(r.available !== undefined ? r.available : r.in_stock),
    status: (r.status || 'live').toLowerCase()
  })).filter(b => b.id && b.price > 0 && !['hidden', 'draft'].includes(b.status));
  return { settings, books };
}

// Ebooks: one copy per title, no shipping.
export function priceCart(items, books, settings) {
  if (!Array.isArray(items) || !items.length) throw new Error('Your cart is empty.');
  const ids = [...new Set(items.map(it => String(it && it.id)))];
  if (ids.length > 20) throw new Error('Please buy at most 20 ebooks in one order.');
  const lines = ids.map(id => {
    const b = books.find(x => x.id === id);
    if (!b) throw new Error('An ebook in your cart is no longer available. Please refresh your cart.');
    if (!b.inStock) throw new Error(`"${b.title}" is currently unavailable. Please remove it from your cart.`);
    if (b.status === 'sample' && !settings.demoMode) throw new Error('Sample listings cannot be bought.');
    return { id: b.id, title: b.title, price: b.price, total: b.price };
  });
  const total = lines.reduce((a, l) => a + l.total, 0);
  return { lines, totals: { subtotal: total, total } };
}

// ---- Download tokens -------------------------------------------------------
// A token says "order X may download ebook Y until time Z", signed with a key
// derived from your Razorpay secret, so it cannot be forged or edited.
import crypto from 'node:crypto';
const tokenKey = () => crypto.createHmac('sha256', process.env.DOWNLOAD_SECRET || process.env.RAZORPAY_KEY_SECRET || '').update('fusimedix-download-v1').digest();
const b64u = s => Buffer.from(s).toString('base64url');

export function makeToken(orderId, bookId, expiresAt) {
  const payload = b64u(JSON.stringify({ o: orderId, b: bookId, e: expiresAt }));
  const sig = crypto.createHmac('sha256', tokenKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function readToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const good = crypto.createHmac('sha256', tokenKey()).update(payload).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { return null; }
}

// Private list of id -> download link. Its address is kept only in the
// DOWNLOAD_LINKS_CSV_URL environment variable in Netlify, never in the website files.
export async function loadDownloadLinks() {
  const url = process.env.DOWNLOAD_LINKS_CSV_URL;
  if (!url) throw new Error('Download links are not set up yet.');
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load download links.');
  const map = {};
  for (const r of parseCSV(await res.text())) if (r.id && r.download_link) map[r.id.trim()] = r.download_link.trim();
  return map;
}

// Turns a normal Google Drive share link into a direct download link. Other links are used as they are.
export function directLink(link) {
  const m = String(link).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/);
  return m ? `https://drive.google.com/uc?export=download&id=${m[1]}` : link;
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const razorpayAuth = () =>
  'Basic ' + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
