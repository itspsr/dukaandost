# Chrome Web Store listing — DukaanDost v0.5.0 (update existing item ijmhacefdoggglkmmeicdimemmoejbfi; v0.3.0 live, v0.4.0 never submitted, v0.5.0 supersedes it)

- **Name:** DukaanDost — WhatsApp Order Book & Hisaab
- **Category:** Productivity / Tools
- **Language:** English (Hindi UI labels inside)
- **Summary (manifest):** WhatsApp Web order book for small sellers: munafa meter, udhaar due list, delivery pipeline, bill + estimate PDF, UPI QR, khata. No bulk, no auto-send. 100% local.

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

NEW in v0.5: Munafa Meter (Pro — product kharid/cost rate + dukaan kharcha
entries = din/mahine ka asli munafa, unknown-cost warning ke saath), order
pipeline New→Packed→Shipped→Delivered + late/aaj/aane-wali delivery list
with one-tap status message insert (Free), Quotation/Estimate PDF with UPI
QR clearly marked "not a tax invoice" (Pro), customer follow-up list —
VIP/regular, 30+ din inactive, udhaar-risky (Free, one-by-one insert/copy,
no bulk), return/exchange entry adjusting stock + khata + refund (Free),
and customer address book with pincode + Regular/VIP tag (Free).

NEW in v0.4: Paisa Vasool udhaar due-date/overdue list + one-tap insert-only
reminder, ek-tap repeat order, din ka hisaab summary, customer-wise last
rate memory, stock alert + kharid list (all Free; automatic daily
notification Pro).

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
udhaar khata, Paisa Vasool due list + manual reminder, din ka hisaab, repeat
order, purana rate, kharid list, order pipeline + delivery list, customer
follow-up list, return/exchange, address book, backup/restore, full dashboard.
Pro (₹999/year, optional, checkout live via Dodo Payments — UPI/card,
merchant name FormReadyIndia, license key by email): unlimited
orders/templates/products, Munafa Meter, Quotation/Estimate PDF, bill PDF,
UPI QR, automatic daily reminder notification, Excel (CSV) export and
print hisaab.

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
- Remote code: No. In-app purchases: Yes (optional Pro ₹999/year via Dodo Payments checkout (live), license key activation in extension).
- Mature content: No. Distribution: Public, all regions.
