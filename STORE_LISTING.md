# Chrome Web Store listing draft — DukaanDost v0.3.0 (draft item exists, NOT submitted — Google 2/2 extension limit)

- **Name:** DukaanDost — WhatsApp Order Book & Hisaab
- **Category:** Productivity / Tools
- **Language:** English (Hindi UI labels inside)
- **Summary (manifest, 126 chars):** WhatsApp Web order book for small sellers: bill PDF, UPI QR, catalog, udhaar khata, hisaab. No bulk, no auto-send. 100% local.

## Detailed description

DukaanDost is an order book and hisaab (accounts) helper for small sellers who
take orders on WhatsApp.

Open WhatsApp Web and the DukaanDost panel shows the current customer's past
orders and pending amount. Write a new order in seconds (item, amount,
COD/UPI, delivery date), and insert ready-made quick replies — price list,
UPI payment request, delivery time, order confirmed, payment reminder —
with your shop name, UPI ID and order details filled in.

The dashboard shows today's sale, total payment pending, this month's sale,
a payment-pending list sorted by how long each payment has been waiting,
your customers, and every order with status labels (New / Paid / Pending /
Delivered / Cancelled).

IMPORTANT — what DukaanDost does NOT do:
• No bulk messaging
• No auto-send and no auto-reply — templates only type the message, YOU press send
• No reading or storing your WhatsApp messages or contacts
• No server — all data stays on your computer

NEW in v0.3: Grace mode — orders always save even past the free
20/month limit (only Pro features gate; cancelled orders don't count),
customer merge tool, optional phone field, bill device prefix (A-42),
license validate/deactivate with 7-day offline grace. Plus bill counter
never rolls back on restore and storage-full warnings.

NEW in v0.2: Bill/Invoice PDF with GST split and UPI QR printed on it,
UPI QR modal for exact-balance payment, product catalog with stock and
low-stock alerts, udhaar khata with partial payments (balance tracked per
customer), and full backup/restore — all generated locally.

Free: 20 orders/month (grace mode: orders keep saving past the limit), 5 quick-reply templates, 10 catalog products,
udhaar khata, backup/restore, full dashboard.
Pro (₹999/year): unlimited orders/templates/products, bill PDF, UPI QR,
payment/delivery reminders, Excel export.
Pro (₹999/year, optional): unlimited orders and templates, payment &
delivery reminders, Excel (CSV) export and print hisaab.

DukaanDost is not affiliated with, endorsed by, or connected to WhatsApp or
Meta.

## Privacy practices (draft answers)

- Single purpose: local order book/hisaab for sellers using WhatsApp Web.
- `storage`: orders/templates/settings/license, local only.
- `alarms` + `notifications`: Pro payment/delivery reminders.
- Content script on web.whatsapp.com: side panel; reads only open chat header
  name to match seller's own order book; inserts template text on click.
- Host permission live.dodopayments.com: Pro license activation/validation only.
- Data collected: none by developer. Only license key sent to Dodo if Pro.
- Remote code: No. In-app purchases: Yes (optional Pro ₹999/year via Dodo Payments checkout; checkout pending Dodo payment verification as of 26 Dec 2026, license key activation in extension).
- Mature content: No. Distribution: Public, all regions.
