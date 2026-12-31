<div align="center">

# 🏪 DukaanDost — WhatsApp Order Book, GST Bill PDF & Udhaar Khata for Indian Sellers

**The free, open-source Chrome extension that turns WhatsApp Web into your dukaan's order book, billing counter and hisaab register.**

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-%E2%99%A5%20GitHub%20Sponsors-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/itspsr)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20Development-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/bharatboxcloud)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/Bharatboxcloud)

[![License: MIT](https://img.shields.io/github/license/itspsr/dukaandost?style=flat-square&color=green)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/itspsr/dukaandost?style=flat-square&color=yellow)](https://github.com/itspsr/dukaandost/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/itspsr/dukaandost?style=flat-square)](https://github.com/itspsr/dukaandost/commits/main)
[![Version](https://img.shields.io/badge/version-0.5.0-blue?style=flat-square)](extension/manifest.json)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension%20(MV3)-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](extension/manifest.json)
[![100% Local](https://img.shields.io/badge/data-100%25%20local-success?style=flat-square)](PRIVACY.md)
[![Made in India](https://img.shields.io/badge/made%20in-India-FF9933?style=flat-square)](#)

*WhatsApp order management • GST invoice generator • UPI QR billing • udhaar khata • product catalog & stock • payment reminders • daily hisaab*

⬇️ **Add to Chrome — free:** [Chrome Web Store](https://chromewebstore.google.com/detail/ijmhacefdoggglkmmeicdimemmoejbfi)

🌐 **Website:** [itspsr.github.io/dukaandost](https://itspsr.github.io/dukaandost/) · [Privacy](https://itspsr.github.io/dukaandost/privacy.html) · [Terms](https://itspsr.github.io/dukaandost/terms.html) · [Refund](https://itspsr.github.io/dukaandost/refund.html)

</div>

---

## What is DukaanDost?

Millions of small Indian sellers — kirana stores, clothing boutiques, home bakers, cosmetics resellers, coaching institutes, repair shops — take orders on **WhatsApp**. The order arrives in chat, payment stays pending, the follow-up is forgotten, and the month-end hisaab lives in a paper notebook.

**DukaanDost** is a free, open-source **WhatsApp Web order management Chrome extension** built for exactly this. Open any customer chat on WhatsApp Web and a side panel shows that customer's card: past orders, pending amount and udhaar balance. Add an order in seconds, generate a **GST bill PDF with a UPI QR code printed on it**, track **partial payments in a digital udhaar khata**, manage your **product catalog and stock**, and see today's sale, pending payments and monthly hisaab in one dashboard.

Everything runs **100% locally** in your browser. No server, no account, no analytics — your customer data never leaves your computer.

> **Hard rules built in:** ❌ no bulk messaging · ❌ no auto-send · ❌ no auto-reply · ❌ no contact scraping · ❌ no reading or storing message contents. Quick-reply templates only *insert* text into the compose box — the seller always presses send themselves. This keeps your WhatsApp number safe from bans.

## 🆕 What's new in v0.5.0 — Munafa, delivery pipeline, estimate, follow-up, return
- **💰 Munafa Meter (Pro)**: catalog me har product ka **kharid rate** daalo, dukaan ka kharcha (delivery, packing, rent…) likho — dashboard din/mahine ka sales, product cost, kharcha aur **asli munafa** dikhata hai. Jis product ka kharid rate nahi dala, uske order alag gin kar warning aati hai — munafa kabhi zyada nahi dikhaya jata. Free plan me locked teaser dikhta hai.
- **🚚 Order pipeline + delivery list (Free)**: har order ka stage — New → Packed → Shipped → Delivered (payment status se alag, purana data safe). Delivery tab me late / aaj ki / aane wali delivery alag-alag; status message ek tap me copy, WhatsApp panel se chat me *type* hota hai — send seller dabata hai.
- **📄 Quotation / Estimate PDF (Pro)**: order se ek click me estimate PDF — items qty × rate, total, 7 din validity, UPI QR. Upar saaf likha hota hai **"Ye tax invoice nahi hai"** — GST bill se alag.
- **👋 Customer follow-up list (Free)**: VIP/regular customer (tag ya order count se), 30+ din se order na karne wale, aur udhaar-risky (overdue) customer — ek-ek ko Hinglish follow-up message copy/insert karo. Bulk/auto-send bilkul nahi.
- **↩️ Return/Exchange + 📍 Address book (Free)**: return entry se stock wapas, order amount aur khata balance apne aap adjust; zyada payment mila tha to refund entry khata me ban jati hai. Customer ka address, pincode aur Regular/VIP tag Customers tab me save hota hai aur WhatsApp panel me dikhta hai.
- v0.4.0 ke saare features (Paisa Vasool, repeat order, din ka hisaab, purana rate, kharid list) isme shaamil hain. Purana data safe, koi nayi permission nahi.

## What's new in v0.4.0 — Top 5 seller features
- **💸 Paisa Vasool (udhaar due list)**: har udhaar ki due date (order par set karo, warna default din Settings se), overdue customer sabse upar, WhatsApp panel se ek tap me polite Hinglish reminder chat me *type* hota hai (exact baki amount + due date ke saath) — send hamesha seller dabata hai. Due list + manual reminder **Free**; roz ki automatic notification **Pro**.
- **🔁 Ek-tap repeat order**: customer ka pichla order ek tap me naya draft ban jata hai (item/qty/rate ready), save se pehle edit kar sakte ho. **Free.**
- **🌙 Din ka hisaab**: aaj ke order, bikri, cash vs UPI mila, aaj ka udhaar, sabse zyada bika item — ek screen, ek tap me copy karke khud/partner ko bhejo. **Free.**
- **💡 Customer-wise rate yaad**: order banate time "pichla rate ₹X" hint aur rate auto-fill — har customer ka apna rate yaad rehta hai. **Free.**
- **🛒 Stock alert + kharid list**: har product ka apna low-stock alert, supplier ko bhejne wali copy-ready kharid list (qty edit kar sakte ho). **Free.**
- Purana data bilkul safe: naye fields optional hain, purane order ki due date apne aap calculate hoti hai. Koi nayi permission nahi.

## What's new in v0.3.0
- **Grace mode**: free limit (20 orders/month) paar hone par bhi order hamesha save hota hai — hisaab kabhi nahi rukta; sirf Pro features (bill PDF, QR, reminders, export) gate hote hain. Cancelled orders limit me nahi ginte.
- **Customer merge tool**: ek customer do naam se save ho gaya to Customers tab se merge karo — orders + payments ek naam par.
- **Optional phone field** on orders (dashboard + panel), ambiguous-name safety ke liye.
- **Bill device prefix** (jaise `A-42`) dusre counter/computer ke liye.
- **License validate/deactivate**: roz ek baar check, 7 din offline grace, data kabhi lock nahi; device deactivate button.
- Fixes: bill counter restore par kabhi peeche nahi, storage-full warning + save-failure alert, unsaved-number chat warning.

## ✨ Features

### 📒 WhatsApp Web side panel — order book beside every chat
- **Customer card** for the open chat: past orders, total pending, udhaar balance
- **Quick add-order form**: item, quantity × rate, amount, COD / UPI / Paid, delivery date, note
- **Catalog quick-add**: pick a saved product, price auto-fills, stock decrements
- **5 Hinglish quick-reply templates** (price list, UPI payment request, delivery time, order confirmed, payment reminder) with variables `{name}`, `{item}`, `{amount}`, `{upi}`, `{shop}`, `{delivery}`, `{paylink}` — click to insert, you press send

### 🧾 GST bill / invoice PDF generator (Pro)
- One click from any order: shop name, owner, **GSTIN**, sequential bill number
- Quantity × rate, **CGST/SGST split** (0/5/12/18/28%, GST-inclusive), paid amount and balance
- **Amount in words** in the Indian system (lakh / crore)
- **Vector UPI QR code printed on the bill** — customer scans and pays the exact balance
- Generated locally, no server, no watermark

### 📲 UPI QR code & payment link (Pro)
- "QR dikhao" modal with the **exact balance amount** as a scannable UPI QR
- `{paylink}` template variable inserts a `upi://pay` payment link into the chat (insert only)
- QR codes generated offline with the bundled MIT-licensed `qrcode-generator`

### 📦 Product catalog & stock management
- Save products once: name, price, unit, optional stock count
- Quick-add orders from catalog in both panel and dashboard
- Automatic **stock decrement** on every order, **low-stock alerts** on dashboard + popup
- Free: 10 products · Pro: unlimited

### 📖 Udhaar khata — partial payment ledger (Free)
- Per-order payment ledger: date, amount, mode (UPI/Cash/COD), note
- Balance everywhere — pending totals show the **actual balance**, not the full amount
- Auto status: **Pending → Partial → Paid**
- Customer-wise khata page: total udhaar, amount received, full payment history

### 📊 Hisaab dashboard, reminders & export
- Today's sale, pending total, month sale, deliveries due today
- Orders table with status labels (New / Paid / Pending / Delivered / Cancelled), search + filters
- **Payment-pending list sorted by age** — see who owes you since how many days
- **Paisa Vasool due list (Free)**: overdue udhaar sabse upar; **automatic daily reminder notification (Pro)** for due/overdue udhaar and today's deliveries
- **CSV export (Pro)** that opens cleanly in Excel, plus print-ready hisaab
- **Backup / restore (Free)**: export all data as JSON, import with validation, reminder if your last backup is over 7 days old

## 🆓 Free vs ⭐ Pro

| Feature | Free | Pro ₹999/year |
|---|:---:|:---:|
| Orders | 20 / month | Unlimited |
| Quick-reply templates | 5 | Unlimited |
| Product catalog | 10 products | Unlimited |
| Udhaar khata + partial payments | ✅ | ✅ |
| Backup / restore | ✅ | ✅ |
| Hisaab dashboard | ✅ | ✅ |
| GST bill / invoice PDF | — | ✅ |
| UPI QR modal + bill QR | — | ✅ |
| Paisa Vasool due list + manual reminder | ✅ | ✅ |
| Din ka hisaab + repeat order + purana rate + kharid list | ✅ | ✅ |
| Order pipeline + delivery list | ✅ | ✅ |
| Customer follow-up list + return/exchange + address book | ✅ | ✅ |
| 💰 Munafa Meter (asli munafa) | — | ✅ |
| 📄 Quotation / Estimate PDF | — | ✅ |
| Automatic daily reminder notification | — | ✅ |
| CSV / print export | — | ✅ |

Pro license is verified via Dodo Payments: [DukaanDost Pro checkout — ₹999/year](https://checkout.dodopayments.com/buy/pdt_0NuwBRsyLn53tMveLrZmo?quantity=1). Checkout is live — pay by UPI/card via Dodo Payments (merchant name on checkout: **FormReadyIndia**) and the license key arrives by email.

## 🚀 Install

**Easiest:** [Add to Chrome — free on the Chrome Web Store](https://chromewebstore.google.com/detail/ijmhacefdoggglkmmeicdimemmoejbfi)

Or install from source (developer mode):

1. Clone this repo: `git clone https://github.com/itspsr/dukaandost.git`
2. Generate icons (PNGs are not committed): `python3 tools/make_icons.py`
3. Open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select the `extension/` folder
4. Open [WhatsApp Web](https://web.whatsapp.com) — the 📒 DukaanDost button appears at the bottom-right
5. Click the extension icon → **Dashboard** for hisaab, catalog, khata and settings
6. In Settings, add your shop name and UPI ID — then add your first order

## 🔐 Privacy first

- All orders, customers, products and payments stay in `chrome.storage.local` on **your** computer
- No server, no account, no analytics, no tracking, no ads
- The extension does **not** read, store or send your WhatsApp messages, and does not scrape contacts
- The only network call is Pro license verification with Dodo Payments (license key only)
- Full details: [PRIVACY.md](PRIVACY.md)

DukaanDost is **not affiliated with WhatsApp or Meta**.

## ❓ Frequently asked questions

**Is DukaanDost a WhatsApp bulk message sender?**
No — deliberately. Bulk sending, auto-send and auto-reply get numbers banned and extensions removed. DukaanDost only inserts template text into the compose box; you always press send yourself.

**Can I make a GST bill with a UPI QR code?**
Yes (Pro). One click generates a bill PDF with your GSTIN, CGST/SGST split, amount in words, paid/balance, and a scannable UPI QR for the exact balance amount.

**How does the udhaar khata work?**
Every order can have multiple payments recorded against it. If a customer owes ₹900 and pays ₹350, the khata shows ₹550 balance, and the status moves from Pending to Partial to Paid automatically.

**Does my data go to any server?**
No. Everything is stored locally in your browser. Use the free backup export to keep a JSON copy of your data.

**Who is DukaanDost for?**
Any small Indian seller taking orders on WhatsApp: kirana and general stores, clothing and saree sellers, home bakers and cloud kitchens, cosmetics and jewellery resellers, coaching institutes, salons, repair and service shops, and Instagram/Meesho sellers who close orders on WhatsApp.

**Is it really free?**
Yes — order book, khata, catalog (10 products), dashboard and backup are free. Pro (₹999/year) adds bill PDF, UPI QR, unlimited everything, automatic reminder notifications and export. Paisa Vasool due list, din ka hisaab, repeat order, purana rate, kharid list, delivery pipeline, follow-up list, return/exchange aur address book Free me bhi hain. Munafa Meter aur Estimate PDF Pro me hain.

## 🛠️ Tech stack

- Chrome Extension **Manifest V3** — vanilla JavaScript, no build step, no framework
- Shadow-DOM side panel injected into WhatsApp Web (chat header name only)
- Hand-written minimal PDF writer for invoice generation (fully offline)
- [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) (MIT, bundled in `extension/vendor/` with license)
- `chrome.storage.local`, `chrome.alarms`, `chrome.notifications`
- Tests: `node tools/test-lib.js` (unit) and `tools/smoke-test.mjs` (real-Chrome smoke test)

## 🗺️ Roadmap

- [ ] Chrome Web Store launch
- [x] Dodo Payments Pro checkout live (UPI/card, license key by email)
- [x] Profit report (Munafa Meter, v0.5.0)
- [ ] Top product / top customer charts
- [ ] GST summary export for CA / Tally
- [ ] Catalog PDF / price-list sharing
- [ ] Hindi (Devanagari) invoice names

## 🤝 Contributing

Issues and pull requests are welcome — especially from sellers using DukaanDost in a real dukaan. If WhatsApp Web changes its layout and the panel stops detecting the chat name, please open an issue with a screenshot.

## ♥ Support DukaanDost

DukaanDost is free, open source, and built independently in India for small sellers. If it saves you time or helps you recover pending payments, consider supporting its development — every contribution keeps it free, private and improving.

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor%20on-GitHub%20Sponsors-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/itspsr)
[![Ko-fi](https://img.shields.io/badge/Support%20on-Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/bharatboxcloud)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/Bharatboxcloud)

⭐ **Star this repo** if DukaanDost is useful for your dukaan — it helps other sellers discover it.

## 📄 License

[MIT](LICENSE) © 2026 Pratik Kumar

---

<div align="center">

**Keywords:** WhatsApp order management · WhatsApp Web CRM for small business · GST invoice generator India · UPI QR bill · udhaar khata app · digital khata book · product catalog & stock management · payment reminder · dukaan hisaab · kirana store software · Chrome extension for WhatsApp sellers · open source billing software India

Made with ♥ in India by [Pratik Kumar](https://github.com/itspsr)

</div>
