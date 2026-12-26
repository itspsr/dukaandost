# DukaanDost — WhatsApp Order Book & Hisaab

Chrome extension for small Indian sellers who sell on WhatsApp: an order book,
payment-pending list, follow-up reminders and daily hisaab — right beside
WhatsApp Web, with a full dashboard.

**Hard rules built in:** no bulk messaging, no auto-send, no auto-reply, no
contact scraping, no reading or storing message contents. Quick-reply
templates only *insert* text into the compose box; the seller always presses
send themselves. All data stays in `chrome.storage.local` on the seller's
computer. No server, no analytics.

## Features

- **WhatsApp Web side panel** — current chat's customer card (past orders,
  pending amount), quick add-order form, one-click quick-reply templates
  (price list, UPI request, delivery time, order confirmed, payment reminder).
- **Dashboard** — orders table with status labels (New / Paid / Pending /
  Delivered / Cancelled), search + status filter, payment-pending list sorted
  by age with days pending, today's sale / pending total / month total,
  customers aggregated by name, template editor, settings (shop name, UPI ID,
  reminder days), CSV export (Excel-openable) and print hisaab.
- **Reminders (Pro)** — daily alarm + notification for pending payments older
  than X days and deliveries due today.
- **Bill / Invoice PDF (Pro, v0.2)** — one click from any order: shop name,
  GSTIN, sequential bill number, qty × rate, GST split (CGST/SGST, amount is
  GST-inclusive), amount in words (Indian system), paid/balance, and a vector
  UPI QR code printed on the bill. Generated locally, no server.
- **UPI QR + payment link (Pro QR, v0.2)** — "QR dikhao" modal with the exact
  balance amount; `{paylink}` template variable inserts a `upi://pay` link
  into the compose box (insert only, seller sends).
- **Product catalog + stock (v0.2)** — save products once, quick-add orders
  from catalog in panel + dashboard with price auto-fill, stock decrement,
  low-stock alerts on dashboard + popup. Free: 10 products, Pro: unlimited.
- **Udhaar khata (Free, v0.2)** — partial payments ledger per order
  (date/amount/mode/note), balance everywhere (pending totals use balance,
  not full amount), auto status Pending → Partial → Paid, customer khata
  page with total udhaar + payment history.
- **Backup / restore (Free, v0.2)** — export all data as JSON, import with
  validation + confirm summary, reminder banner if last backup > 7 days.
- **Free vs Pro** — Free: 20 orders/month, 5 templates, 10 catalog products,
  khata, backup, dashboard. Pro ₹999/year: unlimited orders/templates/
  products, bill PDF, UPI QR, reminders, CSV/print export.
  License via Dodo Payments (config placeholder — checkout launching
  soon; no payment links are bundled yet).
- QR codes generated locally with the bundled MIT-licensed
  `qrcode-generator` (`extension/vendor/`, license included).
- Hindi + English (Hinglish) UI. Demo-data seed button in Settings.

## Install (developer mode)

1. From a git clone, first run `python3 tools/make_icons.py` (icons are generated, not committed).
2. `chrome://extensions` → Developer mode → Load unpacked → select `extension/`.
3. Open WhatsApp Web — the 📒 DukaanDost button appears bottom-right.
4. Click the extension icon → Dashboard.

## Privacy

See [PRIVACY.md](PRIVACY.md). Not affiliated with WhatsApp or Meta.

## Support

DukaanDost is free to use; Pro (₹999/year) unlocks bill PDF, UPI QR, unlimited orders/catalog, reminders and export. Voluntary support: [GitHub Sponsors](https://github.com/sponsors/itspsr) · [Ko-fi](https://ko-fi.com/bharatboxcloud) · [Buy Me a Coffee](https://buymeacoffee.com/Bharatboxcloud). MIT licensed — see [LICENSE](LICENSE).
