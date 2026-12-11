// Creates a Razorpay order for the cart. Runs on Netlify's servers.
// Needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Netlify > Project configuration > Environment variables.
import { loadStore, priceCart, json, razorpayAuth } from '../shared/store.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return json({ error: 'Online payment is not set up yet. Please choose Pay on WhatsApp.' }, 503);
  }
  let body;
  try { body = await req.json(); } catch { return json({ error: 'Invalid request.' }, 400); }

  try {
    const origin = new URL(req.url).origin;
    const { settings, books } = await loadStore(origin);
    if (!settings.payments || !settings.payments.online) return json({ error: 'Online payment is switched off.' }, 503);

    const { lines, totals } = priceCart(body.items, books, settings);
    const amount = Math.round(totals.total * 100); // Razorpay uses paise
    if (amount < 100) return json({ error: 'Order total is too small for online payment.' }, 400);

    // The ebook ids are stored on the Razorpay order itself, so after payment the
    // server knows exactly which ebooks were paid for (the browser cannot change this).
    const idList = lines.map(l => l.id).join(',');
    const notes = {
      order_ref: String(body.receipt || '').slice(0, 40),
      customer: String(body.customer?.name || '').slice(0, 100),
      email: String(body.customer?.email || '').slice(0, 120),
      phone: String(body.customer?.phone || '').slice(0, 20)
    };
    for (let i = 0; i * 250 < idList.length && i < 10; i++) notes[`ebooks_${i}`] = idList.slice(i * 250, (i + 1) * 250);

    const receipt = String(body.receipt || '').replace(/[^\w-]/g, '').slice(0, 40) || undefined;
    const rz = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: razorpayAuth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, currency: 'INR', receipt, notes })
    });
    const data = await rz.json();
    if (!rz.ok) {
      console.error('Razorpay order error', data);
      return json({ error: 'Payment could not start. Please try again or choose Pay on WhatsApp.' }, 502);
    }
    return json({ orderId: data.id, amount: data.amount, currency: data.currency, keyId: process.env.RAZORPAY_KEY_ID, totals, lines });
  } catch (err) {
    return json({ error: err.message || 'Something went wrong.' }, 400);
  }
};
