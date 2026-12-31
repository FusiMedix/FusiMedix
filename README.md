# FusiMedix ebook store: owner guide

FusiMedix is a MedFusion company that sells medical ebooks. This folder is the complete website. This guide explains, in plain steps, how the store works, what it costs, and how to run, test, publish and look after it without any coding.

---

## 0. Your books, your store

FusiMedix sells **your own** ebooks: titles you have written or own the full rights to. Because you are the publisher, there are no distributor agreements to arrange. Two things to keep in mind:
- Do not include material copied from other textbooks (text, diagrams, tables or images) unless you have permission or it is properly licensed. Use your own diagrams or openly licensed ones, and credit sources.
- Put a copyright line on the first page of each PDF, for example `© 2026 FusiMedix (MedFusion). For the personal use of the purchaser only.` If you like, add the buyer's name when you send WhatsApp orders.

---

## Hosting on GitHub Pages (current choice)

The store is hosted free on **GitHub Pages** from the repository `fusimedix-store`. Pages serves static files only, so in this setup:
- Ordering is by **WhatsApp** (payments.online is `false`). Buyers send the order on WhatsApp, you share UPI details, then send the book's Drive link after payment.
- Orders are not saved in a dashboard: every order reaches you on WhatsApp.
- The `netlify/` folder is not used on Pages. To add instant Razorpay downloads later, the site needs a host that runs server functions (for example Cloudflare Pages or Vercel, both with free plans).

**Make the repository public and switch on Pages (phone):**
1. github.com > your `fusimedix-store` repository > **Settings** (in the ⋯ menu on mobile).
2. Scroll to **Danger Zone** > **Change visibility** > **Public** and confirm. The code has no secrets in it.
3. **Settings > Pages** > Source: **Deploy from a branch** > Branch: **main**, folder **/ (root)** > **Save**.
4. After 1 to 2 minutes the store is live at `https://YOUR-USERNAME.github.io/fusimedix-store/`.

To change anything (price, settings), edit the file on github.com with the pencil icon and **Commit changes**: the site updates in about a minute. GitHub Pages is free and has no credit limits for a site this size.

---

## 1. How the store works (architecture)

```
 Customer's phone or laptop
        │
        ▼
 ┌─────────────────────────────── Netlify (free hosting) ───────────────────────────────┐
 │  Website pages                                                                        │
 │   Home · All ebooks · 7 category pages · Ebook page · Cart · Checkout · My downloads   │
 │   About · Contact · Ebook delivery · Refunds · Privacy · Terms                         │
 │                                                                                       │
 │  Netlify Forms  ◄── every order (with its download links) and contact message is      │
 │                     saved here and emailed to you                                     │
 │                                                                                       │
 │  Netlify Functions (small server programs; your secrets live only here)               │
 │   create-order    → re-checks prices from your catalogue, asks Razorpay for an order   │
 │   verify-payment  → checks Razorpay's signature and that the order is fully paid,     │
 │                     then issues download links that expire                            │
 │   download        → checks the link, then sends the customer to the ebook file        │
 └───────────────────────────────────────────────────────────────────────────────────────┘
        │                        │                         │                        │
        ▼                        ▼                         ▼                        ▼
 Google Sheet 1:          Google Sheet 2 (private):   Razorpay                Google Drive
 public catalogue         book id → file link         (payments)              (your ebook files)
```

| Part | What it does | Where you change it |
|---|---|---|
| Ebook list | Titles, authors, prices, format, covers | Google Sheet 1 (public catalogue) |
| Ebook files | The PDF/EPUB files customers download | Google Drive folder |
| File links | Which file belongs to which ebook | Google Sheet 2 (private download links) |
| Store details | WhatsApp, email, link expiry, payment options | `data/store-settings.json` |
| Policy and About text | Delivery, refunds, privacy, terms, about | `delivery.html`, `refunds.html`, `privacy.html`, `terms.html`, `about.html` |
| Colours | Emerald, white and gold | top of `assets/css/style.css` |

**How an order works**

1. The customer adds ebooks to the cart (one copy of each title), enters name, email and mobile at checkout, and ticks that they accept the terms.
2. **Pay online:** Razorpay opens (UPI, cards, net banking, wallets). The server recalculates the price from your catalogue, so nobody can change the amount, and records which ebooks the order is for on the Razorpay order itself.
3. After payment the server checks Razorpay's signature and confirms with Razorpay that the order is fully paid. Only then does it create one download link per ebook, valid for 7 days (you can change this). The customer sees **Download** buttons immediately, and they stay under **My downloads** on that device.
4. **Pay on WhatsApp (optional):** the order is saved, the customer sends it to you on WhatsApp, you share your UPI details, and after payment you send the ebook files or Drive links yourself.
5. Every order, including its download links, is saved in **Netlify > Forms > order** and emailed to you, so you can resend links if a customer loses them.

**What is protected and what is not.** Your Razorpay secret and the address of your private file-links sheet are kept only in Netlify's settings, never in the website files. Download links are signed and expire, and a customer cannot edit a link to get a different book. However, once someone downloads a PDF they can share the file itself; no low-cost store can fully prevent that. A copyright notice on the first page of each PDF helps discourage sharing.

---

## 2. What costs money

| Service | Cost | Notes |
|---|---|---|
| Netlify hosting, forms and functions | **Free plan: ₹0** | 300 credits a month. Each publish uses 15 credits (about 20 publishes a month); visitors use a little. Editing your Google Sheets does **not** publish, so it uses no credits. Form submissions are free. Personal plan is $9 a month if you outgrow it. |
| Google Sheets and Google Drive | Free up to 15 GB | Medical PDFs can be large. Google One storage plans are paid if you need more space. |
| GitHub | Free | Stores your website files for Netlify. |
| WhatsApp Business app | Free | The paid WhatsApp Business API is not needed. |
| Razorpay | **No setup fee, no yearly fee.** About **2% per successful payment + 18% GST on that fee** | Check your exact rate at razorpay.com/pricing. |
| Domain name (e.g. fusimedix.in) | Paid, usually a few hundred to about ₹1,500 a year | Optional. |
| GST on ebook sales | Ask your CA | Printed books are GST-exempt but ebooks are a digital supply and are taxed differently. Confirm the rate and whether you must register before you start selling. |

---

## 3. Look at the store on your computer (optional)

**Simple preview (no payments)**
1. Install Python from python.org (tick "Add to PATH" on Windows).
2. Open a terminal in this folder and run: `python -m http.server 8000`
3. Open `http://localhost:8000`. (Do not double-click `index.html`; the ebook list will not load that way.)

In demo mode, "Pay online" without payments set up shows a preview order with placeholder download buttons.

**Full preview with Razorpay test payments and downloads**
1. Install Node.js (LTS) from nodejs.org.
2. Copy `.env.example` to `.env` and fill in your Razorpay **test** keys and your private links sheet address. Never upload `.env` anywhere.
3. Run `npx netlify-cli dev` and open the address it shows (usually `http://localhost:8888`).

---

## 4. Publish the website (about 20 minutes, free)

### Step 1: Put the files on GitHub
1. Create a free account at github.com.
2. Click **+** > **New repository**, name it `fusimedix-store`, choose **Private**, click **Create repository**.
3. Click **uploading an existing file**, select **everything inside this folder** (including the `assets`, `data`, `images` and `netlify` folders), drag it in, and click **Commit changes**.

### Step 2: Connect Netlify
1. Sign up at netlify.com with "Sign up with GitHub".
2. **Add new project > Import an existing project > GitHub**, pick `fusimedix-store`, leave settings as they are, click **Deploy**.
3. You get an address like `https://fusimedix-store.netlify.app`. Rename it under **Project configuration > Change project name**.

### Step 3: Save orders and get emails
1. In Netlify open **Forms** and click **Enable form detection**, then **Deploys > Trigger deploy > Deploy site**.
2. Two forms appear: `order` and `contact`.
3. **Project configuration > Notifications > Emails and webhooks > Form submission notifications > Add notification > Email notification**, choose **Any form**, enter your email.

### Quick alternative for a first look
Go to **app.netlify.com/drop** and drag this folder onto the page. You get a live link in a minute. Browsing, cart and WhatsApp orders work, but online payment and downloads need the GitHub method above.

---

## 5. Your ebook catalogue (Google Sheet 1, public)

1. At sheets.google.com create a sheet named **FusiMedix catalogue**.
2. **File > Import > Upload** `data/books.csv`, choose **Replace current sheet**. The 12 sample rows show the format.
3. **File > Share > Publish to web** > choose the sheet tab > **Comma-separated values (.csv)** > **Publish**. Copy the link.
4. On GitHub open `data/store-settings.json`, click the pencil, paste the link between the quotes of `"catalogueCsvUrl": ""`, and **Commit changes**.

From then on, edit the sheet and the site updates within about 5 minutes. This sheet is public, so **never put file links in it**.

| Column | What to type | Example of the format |
|---|---|---|
| `id` | Short unique code, never reused | `eb-0001` |
| `title`, `author`, `edition`, `publisher`, `isbn` | Your book's details. Publisher: `FusiMedix`. ISBN optional. | |
| `categories` | One or more codes, separated by `\|` | `mbbs\|anatomy-physiology` |
| `format` | `PDF` or `EPUB` | `PDF` |
| `pages` | Number of pages (optional) | |
| `file_size` | Optional | `48 MB` |
| `price` | Your selling price in rupees, numbers only | |
| `mrp` | Optional list price, shown crossed out if higher | |
| `available` | `yes` or `no` | `yes` |
| `image` | Cover image link or file in `images/books/`; empty = automatic emerald cover | `images/books/eb-0001.jpg` |
| `description` | Two or three sentences | |
| `featured` | `yes` to show on the home page | |
| `status` | `live`, `hidden`, or `sample` | `live` |

**Category codes:** `mbbs`, `bams-ayurveda`, `anatomy-physiology`, `surgery-clinical`, `pharmacology-pathology`, `nursing-allied`, `competitive-exams`

Design covers in Canva (free) at 1600 × 2133 pixels (portrait, 3:4), or leave `image` empty to use the automatic emerald cover.

---

## 6. Your ebook files (Google Drive + Google Sheet 2, private)

1. In Google Drive create a folder **FusiMedix ebook files** and upload each ebook file.
2. For each file: right-click > **Share > Share** > under General access choose **Anyone with the link** (Viewer) > **Copy link**.
3. Create a **second, separate** Google Sheet named **FusiMedix download links** with two columns, `id` and `download_link` (see `download-links-TEMPLATE.csv`). Paste the ebook's id from Sheet 1 and its Drive link.
4. **File > Share > Publish to web** > that tab > **CSV** > **Publish**, and copy the link. Do not put this link on the website, in Sheet 1, or in messages.
5. In Netlify: **Project configuration > Environment variables > Add a variable**: name `DOWNLOAD_LINKS_CSV_URL`, value = that link, tick **Contains secret values**. Then **Deploys > Trigger deploy**.

The store turns normal Drive share links into direct downloads automatically. Adding a new ebook = upload the file, add a row in Sheet 2, add a row in Sheet 1. No publishing needed.

If a link ever leaks, in Drive set that file's sharing back to **Restricted**, upload a fresh copy, and put its new link in Sheet 2.

---

## 7. Store settings (`data/store-settings.json`)

Edit on GitHub with the pencil icon. Change only text inside quotes, or numbers; keep the commas and quotes.

| Setting | Meaning |
|---|---|
| `demoMode` | `true` while testing, `false` when you go live |
| `whatsappNumber` | Country code + number, digits only, e.g. `919876543210` |
| `phoneDisplay`, `email`, `address`, `businessHours` | Shown on Contact page and footer |
| `grievanceOfficer` | Person handling complaints (required by Indian e-commerce rules) |
| `catalogueCsvUrl` | Your published Sheet 1 link |
| `downloads.linkValidDays` | How many days download links work (1 to 30) |
| `payments.online` / `payments.whatsapp` | `true` to offer, `false` to hide |

If the site shows "the store could not load" after an edit, a comma or quote is missing: open the file's **History** on GitHub and restore the previous version.

---

## 8. Turn on online payments (Razorpay)

1. Sign up at razorpay.com and complete KYC, describing your business as selling ebooks / digital goods. Razorpay reviews your website for prices, contact details, and refund, privacy and terms pages: they are included, so fill in the highlighted parts first.
2. In the Razorpay dashboard: **Test mode** > **Account & Settings > API keys > Generate key**.
3. In Netlify > Environment variables add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (tick "Contains secret values" for the secret). Trigger a deploy.
4. Keep Razorpay's **automatic capture** on (the default). Download links are only issued once a payment is captured.
5. Test a purchase with **Pay online**. In test mode, for UPI enter `success@razorpay`. Check that the Download buttons work, the order appears in Netlify Forms with status "PAID ... links issued", and the payment shows in Razorpay.
6. After Razorpay activates your account, create **Live** keys, replace both variables in Netlify, and deploy again.

Never paste the Key Secret into any file, sheet, WhatsApp or email. If it leaks, regenerate it in Razorpay and update Netlify. Old download links stop working when the secret changes; resend from your order emails if needed.

---

## 9. Everyday tasks

- **New ebook:** upload to Drive, add a row to Sheet 2 (id + link), add a row to Sheet 1.
- **Price change / pause a title:** edit `price` or set `available` to `no` in Sheet 1.
- **Customer lost their link or it expired:** find their order in Netlify Forms or your email and send the file or Drive link on WhatsApp or email.
- **WhatsApp order:** check the UPI payment has arrived in your bank app before sending the ebook.

---

## 10. Launch checklist

- [ ] Each PDF has your copyright line on the first page and contains no copied material
- [ ] Sample rows deleted from Sheet 1, `demoMode` set to `false`
- [ ] WhatsApp number, email, grievance officer and address filled in
- [ ] Every highlighted "Owner" note in About and policy pages replaced, and policies reviewed by your adviser
- [ ] Test purchase on phone and computer: download works, order email arrives
- [ ] Cancelled payment keeps the cart; a WhatsApp order opens WhatsApp with the full order
- [ ] Contact form message arrives

---

## 11. Files in this folder

```
index.html                     Home
shop.html                      All ebooks (search + filters)
mbbs.html … competitive-exams.html   7 category pages
book.html                      Single ebook page (book.html#ebook-id)
cart.html, checkout.html
downloads.html                 Order confirmation and My downloads
app.html                       Get the app: install steps (share this link)
manifest.webmanifest, sw.js    App name, icon and offline copy
assets/js/app.js               Install button and bottom tabs in the app
about.html, contact.html, delivery.html, refunds.html, privacy.html, terms.html, 404.html
assets/css/style.css           Design
assets/js/core.js              Catalogue, cart, header and footer
assets/js/pages.js             Shop, ebook page, cart, checkout and downloads logic
data/store-settings.json       Your store settings
data/books.csv                 Catalogue template / backup
download-links-TEMPLATE.csv    Format for your private Sheet 2 (keep real links out of this folder)
images/books/                  Optional cover photos
netlify/functions/             create-order, verify-payment, download (server side)
netlify/shared/store.mjs       Prices, download tokens, Drive link handling
netlify.toml                   Netlify settings
```

Share a single ebook on WhatsApp or Instagram by copying its page address, e.g. `https://your-site/book.html#eb-0001`.

## Delivering ebooks privately (Google Drive)

Every PDF in Drive must be **Restricted** (not "Anyone with the link"). After a buyer pays, share that one PDF to the buyer's Gmail as **Viewer** with download, print and copy turned off. Steps are in the owner guide chat. Never put Drive links on this site.

## The FusiMedix app

The store is also an app that buyers add to their phone from the website. There is no app store and no fee. Share `app.html` as the "get the app" link. Prices, books and settings are the same as the website: edit them once and both change.

### Play Store version

`android/` holds the Android app that opens this store (package `com.fusimedix.app`). Because it shows the live store, book and price changes need no new upload. The upload key is private and is never kept in this repository. To build: set `ANDROID_HOME`, point `FUSIMEDIX_KEYS` at the private `keystore.properties`, raise `versionCode` in `android/app/build.gradle`, then run `gradle bundleRelease` inside `android/`.
