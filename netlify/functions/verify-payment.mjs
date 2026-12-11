// After payment: checks Razorpay's signature with your secret key, confirms with
// Razorpay that the order is fully paid, then issues time-limited download links
// for exactly the ebooks on that order. The secret never leaves Netlify.
import crypto from 'node:crypto';
import { json, razorpayAuth, makeToken, loadStore } from '../shared/store.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return json({ verified: false, error: 'Not configured' }, 503);

  let b;
  try { b = await req.json(); } catch { return json({ verified: false }, 400); }
  const orderId = String(b.razorpay_order_id || '');
  const paymentId = String(b.razorpay_payment_id || '');
  const signature = String(b.razorpay_signature || '');
  if (!orderId || !paymentId || !/^[a-f0-9]{64}$/i.test(signature)) return json({ verified: false }, 400);

  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'))) return json({ verified: false }, 400);

  // Ask Razorpay for the order: it must be fully paid, and it tells us which ebooks it was for.
  const r = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, { headers: { Authorization: razorpayAuth() } });
  if (!r.ok) return json({ verified: true, downloads: [], error: 'Could not confirm order details yet.' });
  const order = await r.json();
  if (order.status !== 'paid' || order.amount_paid < order.amount) {
    return json({ verified: true, downloads: [], error: 'Payment not fully captured yet.' });
  }
  const ids = Object.keys(order.notes || {}).filter(k => k.startsWith('ebooks_')).sort()
    .map(k => order.notes[k]).join('').split(',').filter(Boolean);

  let settings = {}, titles = {};
  try {
    const store = await loadStore(new URL(req.url).origin);
    settings = store.settings;
    for (const bk of store.books) titles[bk.id] = bk.title;
  } catch { /* titles are a nicety */ }
  const days = Math.min(30, Math.max(1, Number(settings.downloads?.linkValidDays) || 7));
  const expires = Date.now() + days * 86400000;

  const downloads = ids.map(id => ({
    id, title: titles[id] || id,
    url: `/.netlify/functions/download?t=${encodeURIComponent(makeToken(orderId, id, expires))}`
  }));
  return json({ verified: true, orderId, paymentId, downloads, expires: new Date(expires).toISOString() });
};
