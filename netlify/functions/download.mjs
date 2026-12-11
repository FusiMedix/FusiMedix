// Opens a purchased ebook. Checks the signed link, then sends the customer
// to the file's private location (from your private download-links sheet).
import { readToken, loadDownloadLinks, directLink } from '../shared/store.mjs';

const page = (title, text, status) => new Response(
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:0 20px;color:#10231c}h1{color:#06392b;font-family:Georgia,serif}a{color:#0e5c46}</style></head>
<body><h1>${title}</h1><p>${text}</p><p><a href="/downloads.html">Go to My downloads</a> · <a href="/contact.html">Contact us</a></p></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

export default async (req) => {
  const t = new URL(req.url).searchParams.get('t');
  const tok = readToken(t);
  if (!tok || !tok.b || !tok.e) return page('Link not valid', 'This download link is not valid. Please use the link from your order page, or contact us with your order number.', 403);
  if (Date.now() > tok.e) return page('Link expired', `This download link has expired. Message us with your order number (Razorpay order ${String(tok.o).replace(/[^\w-]/g, '')}) and we will send a fresh link.`, 410);
  let links;
  try { links = await loadDownloadLinks(); } catch (e) {
    console.error(e);
    return page('Download temporarily unavailable', 'We could not open this file right now. Please try again in a few minutes, or contact us and we will send it to you directly.', 503);
  }
  const link = links[tok.b];
  if (!link || !/^https:\/\//i.test(link)) return page('File not ready', 'This ebook file is not available yet. Please contact us with your order number and we will send it to you.', 404);
  return new Response(null, { status: 302, headers: { Location: directLink(link), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
};
