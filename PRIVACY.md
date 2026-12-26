# DukaanDost — Privacy Policy

Last updated: 26 December 2026

DukaanDost is a local-only order book for small sellers. It collects nothing.

- **Your data stays on your computer.** Orders, customers, templates, settings
  and any license key are stored only in your browser's local extension
  storage (`chrome.storage.local`). There is no DukaanDost server, account,
  analytics, advertising or tracking.
- **WhatsApp messages are never read or stored.** On WhatsApp Web the
  extension reads only the open chat's header name, so it can show that
  customer's entry from *your own* order book. Message contents and contact
  lists are not read, scraped or stored.
- **No bulk messaging, no auto-send, no auto-reply.** Quick-reply templates
  only insert text into the message box. You review it and press send
  yourself, every time.
- **Network:** the free version makes no network calls. If you buy Pro, only
  your license key is sent to Dodo Payments (our payment provider) to
  activate/validate it. No orders, customers or messages are ever sent.
- **Permissions:** `storage` (your order book), `alarms` + `notifications`
  (payment/delivery reminders, Pro), content script on
  `web.whatsapp.com` (the side panel), host permission for
  `live.dodopayments.com` (license check only).
- **Deleting data:** remove orders in the dashboard, or uninstall the
  extension to delete everything it stored.

DukaanDost is not affiliated with, endorsed by, or connected to WhatsApp or
Meta. WhatsApp is a trademark of Meta Platforms, Inc.

Contact: sirpratik8826@gmail.com

## v0.2.0 additions

Catalog products, stock counts, khata payment entries, GSTIN/GST settings and
backup files are stored only in `chrome.storage.local` on your computer, like
everything else. Invoice PDFs and UPI QR codes are generated locally in your
browser; the UPI payment link/QR contains only the UPI ID, shop name and
amount you configured — it is shown to you/your customer, never sent to us.
Backup export is a file you download and keep; import reads only the file you
choose. No new network calls were added.
