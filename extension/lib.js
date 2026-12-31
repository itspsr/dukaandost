'use strict';
/* DukaanDost shared logic — pure functions + storage helpers. No network except
   optional Dodo license check (Pro checkout live via Dodo Payments).
   v0.2.0: bill/invoice PDF, UPI QR+paylink, product catalog+stock,
   udhaar khata (partial payments ledger), backup/restore. All local.
   v0.3.0: grace mode (orders always record), customer merge, optional
   phone, bill device prefix, license validate/deactivate.
   v0.4.0: Paisa Vasool udhaar due list + reminder insert, ek-tap repeat
   order, din ka hisaab summary, customer-wise last rate, low-stock
   kharid list. Due list/manual reminder/daily summary/repeat/rate/
   kharid list are Free; automatic daily notification stays Pro.
   v0.5.0: Munafa Meter (Pro: product cost rate + kharcha entries),
   order pipeline stages + delivery list (Free), quotation/estimate
   PDF (Pro), customer follow-up list (Free), return/exchange +
   address book (Free). New fields optional; old data migrates. */
const DD = (() => {
  const FREE_ORDERS_PER_MONTH = 20;
  const FREE_TEMPLATES = 5;
  const FREE_PRODUCTS = 10;
  const STATUSES = ['New', 'Pending', 'Partial', 'Paid', 'Delivered', 'Cancelled'];
  // v0.5 fulfilment pipeline, separate from payment status so old data and
  // the khata deriveStatus logic keep working untouched.
  const STAGES = ['New', 'Packed', 'Shipped', 'Delivered'];
  const EXPENSE_CATEGORIES = ['Delivery', 'Packing', 'Rent', 'Bijli/Internet', 'Staff', 'Dusra kharcha'];
  const PAYMENTS = ['COD', 'UPI', 'Paid'];
  const GST_RATES = [0, 5, 12, 18, 28];
  // Dodo DukaanDost Pro ₹999/year (product pdt_0NuwBRsyLn53tMveLrZmo, license key, 2 activations).
  // Pro checkout live via Dodo Payments (approved 2026-12-30).
  const DODO = { apiBase: 'https://live.dodopayments.com', businessId: 'bus_0NuuxeDCGWsfmECke8VFd', checkoutPro: 'https://checkout.dodopayments.com/buy/pdt_0NuwBRsyLn53tMveLrZmo?quantity=1' };

  const DEFAULT_TEMPLATES = [
    { id: 't-price', title: 'Price list bhejo', text: 'Namaste {name} ji 🙏\n{shop} ki price list bhej raha hoon. Jo item chahiye, bata dijiye — order confirm kar dunga.' },
    { id: 't-upi', title: 'UPI payment request', text: 'Namaste {name} ji, aapke order ({item}) ka ₹{amount} baki hai.\nUPI se pay karein: {paylink}\nUPI ID: {upi}\nPayment ke baad screenshot bhej dijiyega 🙏' },
    { id: 't-delivery', title: 'Delivery time', text: '{name} ji, aapka order ({item}) taiyaar hai. Delivery {delivery} tak ho jayegi. Koi change ho to bata dijiye.' },
    { id: 't-confirmed', title: 'Order confirmed', text: 'Dhanyavaad {name} ji ✅\nAapka order confirm ho gaya hai: {item} — ₹{amount} ({payment}).\n— {shop}' },
    { id: 't-reminder', title: 'Payment reminder', text: 'Namaste {name} ji 🙏\nEk chhota sa reminder — aapka ₹{amount} hisaab baki hai (due: {due}). Samay mile to UPI kar dijiyega: {paylink}\nDhanyavaad!' },
  ];
  const DEFAULT_SETTINGS = {
    shopName: 'Meri Dukaan', ownerName: '', upi: '', reminderDays: 2,
    gstin: '', gstRate: 0, lowStockThreshold: 5, lastBackupAt: '', billNext: 1, billPrefix: '',
  };

  const num = (v) => Number(v) || 0;
  const round2 = (v) => Math.round(num(v) * 100) / 100;

  function formatINR(n) {
    const v = Math.round(num(n));
    return '₹' + v.toLocaleString('en-IN');
  }
  function todayISO(d = new Date()) {
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function monthKey(iso) { return String(iso || '').slice(0, 7); }
  function daysBetween(fromISO, toISO) {
    const a = Date.parse(fromISO + 'T00:00:00'), b = Date.parse(toISO + 'T00:00:00');
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.round((b - a) / 86400000);
  }

  /* ---- orders: qty/rate migration + khata (payments ledger) ---- */
  function normalizeOrder(o) {
    const out = { ...o };
    const hasReturns = Array.isArray(out.returns) && out.returns.length > 0;
    out.qty = num(out.qty) > 0 ? num(out.qty) : (hasReturns ? 0 : 1);
    out.rate = num(out.rate) > 0 ? num(out.rate)
      : (out.qty > 0 ? num(out.amount) / out.qty : 0);
    // Explicit amount 0 (full return) must stay 0, not recompute.
    out.amount = (out.amount !== undefined && out.amount !== null && out.amount !== '')
      ? num(out.amount) : round2(out.qty * out.rate);
    out.dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(out.dueDate || '')) ? out.dueDate : '';
    out.deliveryDate = /^\d{4}-\d{2}-\d{2}$/.test(String(out.deliveryDate || '')) ? out.deliveryDate : '';
    out.stage = STAGES.includes(out.stage) ? out.stage
      : (out.status === 'Delivered' ? 'Delivered' : 'New');
    out.returns = Array.isArray(out.returns) ? out.returns : [];
    return out;
  }
  function orderPayments(payments, orderId) {
    return (payments || []).filter((p) => p.orderId === orderId);
  }
  /* Paid so far: ledger sum if any entries exist; legacy orders marked Paid
     (no ledger) count as fully paid. */
  function paidAmount(order, payments) {
    const entries = orderPayments(payments, order.id);
    if (entries.length) return round2(entries.reduce((s, p) => s + num(p.amount), 0));
    if (order.status === 'Paid' || order.payment === 'Paid') return num(order.amount);
    return 0;
  }
  function balanceOf(order, payments) {
    if (!order || order.status === 'Cancelled') return 0;
    return Math.max(0, round2(num(order.amount) - paidAmount(order, payments)));
  }
  /* Auto payment status from ledger. New/Delivered (fulfilment) are kept
     while nothing is paid; Partial/Paid take over once money moves. */
  function deriveStatus(order, payments) {
    if (order.status === 'Cancelled') return 'Cancelled';
    const bal = balanceOf(order, payments);
    const paid = paidAmount(order, payments);
    if (bal <= 0 && num(order.amount) > 0) return 'Paid';
    if (paid > 0) return 'Partial';
    if (order.status === 'Paid' || order.status === 'Partial') return 'Pending';
    return order.status || 'Pending';
  }
  function withBalance(order, payments) {
    const o = normalizeOrder(order);
    o.paidAmount = paidAmount(o, payments);
    o.balance = balanceOf(o, payments);
    o.status = deriveStatus(o, payments);
    return o;
  }
  function isPending(o, payments) {
    if (!o || o.status === 'Cancelled') return false;
    if (payments) return balanceOf(o, payments) > 0;
    return o.status !== 'Paid' && o.payment !== 'Paid';
  }
  function pendingOrders(orders, today = todayISO(), payments = []) {
    return (orders || []).map((o) => withBalance(o, payments))
      .filter((o) => o.balance > 0)
      .map((o) => ({ ...o, daysPending: Math.max(0, daysBetween((o.createdAt || '').slice(0, 10), today)) }))
      .sort((a, b) => b.daysPending - a.daysPending);
  }
  function totals(orders, today = todayISO(), payments = []) {
    const list = (orders || []).map((o) => withBalance(o, payments))
      .filter((o) => o.status !== 'Cancelled');
    const sum = (arr, f = (o) => num(o.amount)) => arr.reduce((s, o) => s + f(o), 0);
    const pend = list.filter((o) => o.balance > 0);
    return {
      todaySale: sum(list.filter((o) => (o.createdAt || '').slice(0, 10) === today)),
      monthSale: sum(list.filter((o) => monthKey(o.createdAt) === monthKey(today))),
      pendingTotal: round2(sum(pend, (o) => o.balance)),
      pendingCount: pend.length,
      deliveriesToday: list.filter((o) => o.deliveryDate === today && o.status !== 'Delivered').length,
    };
  }
  function countThisMonth(orders, today = todayISO()) {
    // Cancelled orders never count toward the free cap (DEV feedback 2026-12-27);
    // deleted orders are gone from storage, so they don't count either.
    return (orders || []).filter((o) =>
      o.status !== 'Cancelled' && monthKey(o.createdAt) === monthKey(today)).length;
  }
  /* Same display name with >1 distinct phone = ambiguous identity.
     Panel must fail closed: warn and don't auto-fill amounts. */
  function ambiguousCustomer(orders, customerName) {
    const key = (customerName || '').trim().toLowerCase();
    const phones = new Set();
    for (const o of orders || []) {
      if ((o.customer || '').trim().toLowerCase() !== key) continue;
      const p = String(o.phone || '').replace(/\D/g, '');
      if (p) phones.add(p);
    }
    return phones.size > 1;
  }
  /* Unsaved contact: header shows a phone number, not a name. Orders saved
     under the number split from orders saved after the contact is named. */
  function looksLikePhone(name) {
    const t = String(name || '').trim();
    return /^[+\d][\d\s\-()]{6,}$/.test(t) && t.replace(/\D/g, '').length >= 10;
  }
  function canAddOrder(orders, pro, today = todayISO()) {
    return pro || countThisMonth(orders, today) < FREE_ORDERS_PER_MONTH;
  }
  /* v0.3 grace mode: recording an order is NEVER blocked. Past the free
     20/month the order still saves (a seller must not lose a day's order);
     only Pro-only actions (bill PDF, QR, reminders, export) stay gated,
     and viewing/khata/payments always work. */
  function overFreeLimit(orders, pro, today = todayISO()) {
    return !pro && countThisMonth(orders, today) >= FREE_ORDERS_PER_MONTH;
  }
  function normalizePhone(phone) {
    const d = String(phone || '').replace(/\D/g, '');
    return d.length >= 10 ? d.slice(-10) : d;
  }
  /* Merge customer `from` into `to`: rename matching orders + payments
     (case-insensitive). Pure — returns new arrays + counts. If the source
     has exactly one phone and target orders lack one, carry it over. */
  function mergeCustomers(state, from, to) {
    const fromKey = String(from || '').trim().toLowerCase();
    const toName = String(to || '').trim();
    const orders = (state && state.orders) || [];
    const payments = (state && state.payments) || [];
    if (!fromKey || !toName || fromKey === toName.toLowerCase()) {
      return { orders, payments, movedOrders: 0, movedPayments: 0 };
    }
    const srcPhones = [...new Set(orders
      .filter((o) => (o.customer || '').trim().toLowerCase() === fromKey)
      .map((o) => normalizePhone(o.phone)).filter((p) => p.length >= 10))];
    let movedOrders = 0, movedPayments = 0;
    const newOrders = orders.map((o) => {
      const key = (o.customer || '').trim().toLowerCase();
      if (key === fromKey) { movedOrders++; return { ...o, customer: toName }; }
      if (key === toName.toLowerCase() && !normalizePhone(o.phone) && srcPhones.length === 1) {
        return { ...o, phone: srcPhones[0] };
      }
      return o;
    });
    const newPayments = payments.map((p) => {
      if ((p.customer || '').trim().toLowerCase() === fromKey) {
        movedPayments++; return { ...p, customer: toName };
      }
      return p;
    });
    return { orders: newOrders, payments: newPayments, movedOrders, movedPayments };
  }
  /* Bill label with optional device prefix, e.g. "A-42" (second counter). */
  function billLabel(prefix, billNo) {
    const p = String(prefix || '').replace(/[^A-Za-z0-9\-/]/g, '').slice(0, 8);
    return p + String(billNo ?? '');
  }
  function customers(orders, payments = []) {
    const map = new Map();
    for (const raw of orders || []) {
      if (raw.status === 'Cancelled') continue;
      const o = withBalance(raw, payments);
      const key = (o.customer || '').trim().toLowerCase();
      if (!key) continue;
      const c = map.get(key) || { name: o.customer.trim(), orders: 0, total: 0, pending: 0, paid: 0, lastAt: '', phones: [] };
      c.orders++; c.total += num(o.amount); c.pending = round2(c.pending + o.balance);
      c.paid = round2(c.paid + o.paidAmount);
      if ((o.createdAt || '') > c.lastAt) c.lastAt = o.createdAt;
      const ph = normalizePhone(o.phone);
      if (ph.length >= 10 && !c.phones.includes(ph)) c.phones.push(ph);
      map.set(key, c);
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  }
  /* Khata for one customer: orders with balance + full payment history. */
  function khataFor(orders, payments, customerName) {
    const key = (customerName || '').trim().toLowerCase();
    const mine = (orders || []).filter((o) =>
      (o.customer || '').trim().toLowerCase() === key && o.status !== 'Cancelled')
      .map((o) => withBalance(o, payments));
    const ids = new Set(mine.map((o) => o.id));
    const history = (payments || []).filter((p) => ids.has(p.orderId))
      .slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return {
      name: customerName, orders: mine, history,
      totalUdhaar: round2(mine.reduce((s, o) => s + o.balance, 0)),
      totalPaid: round2(mine.reduce((s, o) => s + o.paidAmount, 0)),
      totalBought: round2(mine.reduce((s, o) => s + num(o.amount), 0)),
    };
  }

  /* ---- catalog / stock ---- */
  function canAddProduct(products, pro) {
    return pro || (products || []).length < FREE_PRODUCTS;
  }
  function decrementStock(products, productId, qty) {
    return (products || []).map((p) => {
      if (p.id !== productId || p.stock === null || p.stock === undefined || p.stock === '') return p;
      return { ...p, stock: Math.max(0, num(p.stock) - num(qty || 1)) };
    });
  }
  function lowStock(products, threshold = 5) {
    return (products || []).filter((p) => {
      if (p.stock === null || p.stock === undefined || p.stock === '') return false;
      const thr = p.lowStock !== null && p.lowStock !== undefined && p.lowStock !== ''
        ? num(p.lowStock) : num(threshold);
      return num(p.stock) <= thr;
    });
  }

  /* ---- UPI ---- */
  function isValidUpi(upi) {
    return /^[\w.\-]{2,}@[a-zA-Z][\w.\-]{1,}$/.test(String(upi || '').trim());
  }
  function buildUpiLink({ upi, shopName, amount, note } = {}) {
    if (!isValidUpi(upi)) return '';
    const enc = (s) => encodeURIComponent(s).replace(/%40/g, '@');
    const parts = ['pa=' + enc(String(upi).trim())];
    if (shopName) parts.push('pn=' + enc(String(shopName).slice(0, 50)));
    if (num(amount) > 0) parts.push('am=' + num(amount).toFixed(2));
    parts.push('cu=INR');
    if (note) parts.push('tn=' + enc(String(note).slice(0, 80)));
    return 'upi://pay?' + parts.join('&');
  }

  /* ---- GST (amount is GST-inclusive total) ---- */
  function gstSplit(total, rate) {
    const r = GST_RATES.includes(num(rate)) ? num(rate) : 0;
    const t = round2(total);
    if (!r) return { rate: 0, taxable: t, gst: 0, cgst: 0, sgst: 0, total: t };
    const taxable = round2(t / (1 + r / 100));
    const gst = round2(t - taxable);
    const cgst = round2(gst / 2);
    return { rate: r, taxable, gst, cgst, sgst: round2(gst - cgst), total: t };
  }

  /* ---- amount in words (Indian system) ---- */
  function amountInWords(n) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen',
      'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const two = (x) => x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
    const three = (x) => (Math.floor(x / 100) ? ones[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') +
      (x % 100 ? two(x % 100) : '');
    let v = Math.round(num(n));
    if (v === 0) return 'Zero Rupees Only';
    const parts = [];
    const crore = Math.floor(v / 10000000); v %= 10000000;
    const lakh = Math.floor(v / 100000); v %= 100000;
    const thousand = Math.floor(v / 1000); v %= 1000;
    if (crore) parts.push(three(crore) + ' Crore');
    if (lakh) parts.push(two(lakh) + ' Lakh');
    if (thousand) parts.push(two(thousand) + ' Thousand');
    if (v) parts.push(three(v));
    return parts.join(' ') + ' Rupees Only';
  }

  /* ---- invoice PDF (own minimal writer, Helvetica, vector QR) ---- */
  function pdfEscape(s) {
    return String(s ?? '').replace(/[^\x20-\x7E]/g, '?')
      .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }
  /* qrModules: optional 2D boolean array (from qrcode lib) drawn as rects. */
  function buildInvoicePdf(inv) {
    const W = 595.28, H = 841.89, M = 42;
    const lines = []; // {x,y,size,bold,text,align}
    const rects = []; // {x,y,w,h,fill}
    const add = (text, x, y, size = 11, bold = false, align = 'left') =>
      lines.push({ text: String(text ?? ''), x, y, size, bold, align });
    const rule = (y) => rects.push({ x: M, y, w: W - M * 2, h: 0.7, fill: '0.07 0.37 0.33' });

    let y = H - 52;
    add(inv.shopName || 'Meri Dukaan', M, y, 20, true);
    add(inv.docType === 'estimate' ? 'ESTIMATE / QUOTATION' : 'BILL / INVOICE', W - M, y, 13, true, 'right');
    y -= 16;
    if (inv.ownerName) { add(inv.ownerName, M, y, 10); }
    add(inv.docType === 'estimate' ? 'Ye tax invoice nahi hai'
      : `Bill No: ${billLabel(inv.billPrefix, inv.billNo)}`, W - M, y, 10, false, 'right');
    y -= 14;
    if (inv.gstin) { add(`GSTIN: ${inv.gstin}`, M, y, 10); }
    add(`Date: ${inv.date}`, W - M, y, 10, false, 'right');
    y -= 10; rule(y); y -= 22;
    add(`Customer: ${inv.customer || '-'}`, M, y, 12, true); y -= 16;
    if (inv.docType === 'estimate') {
      add(`Ye rate ${inv.validityDays || 7} din tak valid hai (valid till: ${inv.validTill || '-'}). Order confirm karne par bill alag se banega.`, M, y, 10);
      y -= 16;
    }
    y -= 8;

    // table header
    const colItem = M, colQty = W - M - 210, colRate = W - M - 140, colAmt = W - M;
    add('Item', colItem, y, 10, true);
    add('Qty', colQty, y, 10, true, 'right');
    add('Rate (Rs.)', colRate, y, 10, true, 'right');
    add('Amount (Rs.)', colAmt, y, 10, true, 'right');
    y -= 6; rule(y); y -= 16;
    for (const it of inv.items || []) {
      add(it.name, colItem, y, 11);
      add(String(it.qty), colQty, y, 11, false, 'right');
      add(num(it.rate).toFixed(2), colRate, y, 11, false, 'right');
      add((num(it.qty) * num(it.rate)).toFixed(2), colAmt, y, 11, false, 'right');
      y -= 16;
    }
    y -= 2; rule(y); y -= 18;
    const g = inv.docType === 'estimate' ? { rate: 0 } : gstSplit(inv.total, inv.gstRate);
    if (g.rate) {
      add(`Taxable amount`, colRate, y, 10, false, 'right');
      add(g.taxable.toFixed(2), colAmt, y, 10, false, 'right'); y -= 14;
      add(`CGST @ ${g.rate / 2}%`, colRate, y, 10, false, 'right');
      add(g.cgst.toFixed(2), colAmt, y, 10, false, 'right'); y -= 14;
      add(`SGST @ ${g.rate / 2}%`, colRate, y, 10, false, 'right');
      add(g.sgst.toFixed(2), colAmt, y, 10, false, 'right'); y -= 16;
    }
    add('TOTAL', colRate, y, 12, true, 'right');
    add(`Rs. ${num(inv.total).toFixed(2)}`, colAmt, y, 12, true, 'right'); y -= 16;
    if (inv.docType !== 'estimate' && num(inv.paid) > 0) {
      add('Paid', colRate, y, 10, false, 'right');
      add(num(inv.paid).toFixed(2), colAmt, y, 10, false, 'right'); y -= 14;
      add('Balance (udhaar)', colRate, y, 11, true, 'right');
      add(`Rs. ${num(inv.balance).toFixed(2)}`, colAmt, y, 11, true, 'right'); y -= 16;
    }
    y -= 8;
    add(`Amount in words: ${amountInWords(inv.total)}`, M, y, 10); y -= 26;

    if (inv.qrModules && inv.qrModules.length) {
      const n = inv.qrModules.length;
      const size = 120, cell = size / n;
      const qx = M, qy = y - size;
      rects.push({ x: qx - 6, y: qy - 6, w: size + 12, h: size + 12, fill: '1 1 1' });
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (inv.qrModules[r][c]) {
          rects.push({ x: qx + c * cell, y: qy + (n - 1 - r) * cell, w: cell + 0.4, h: cell + 0.4, fill: '0 0 0' });
        }
      }
      add('Scan karke UPI se pay karein', qx + size + 18, y - 24, 11, true);
      if (inv.upi) add(`UPI ID: ${inv.upi}`, qx + size + 18, y - 42, 10);
      add(`Amount: Rs. ${num(inv.balance > 0 ? inv.balance : inv.total).toFixed(2)}`, qx + size + 18, y - 58, 10);
      y = qy - 26;
    } else if (inv.upi) {
      add(`UPI se pay karein: ${inv.upi}`, M, y, 11, true); y -= 20;
    }
    y -= 6; rule(y); y -= 16;
    add(inv.docType === 'estimate'
      ? 'Rate pasand aaye to WhatsApp par confirm kar dijiye. Dhanyavaad!'
      : 'Dhanyavaad! Dobara aaiyega.', M, y, 10);
    add(`— ${inv.shopName || ''}`, W - M, y, 10, false, 'right');

    // serialize
    const enc = new TextEncoder();
    const chunks = []; const offsets = []; let pos = 0;
    const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); pos += b.length; };
    const obj = (n, body) => { offsets[n] = pos; push(`${n} 0 obj\n`); push(body); push('\nendobj\n'); };
    const content = [];
    for (const r of rects) {
      content.push(`${r.fill} rg ${r.x.toFixed(2)} ${r.y.toFixed(2)} ${r.w.toFixed(2)} ${r.h.toFixed(2)} re f`);
    }
    for (const l of lines) {
      const font = l.bold ? '/F2' : '/F1';
      // rough width estimate for right alignment (Helvetica avg ~0.52em)
      const wEst = l.text.length * l.size * 0.52;
      const x = l.align === 'right' ? l.x - wEst : l.x;
      content.push(`BT ${font} ${l.size} Tf 0.07 0.15 0.11 rg ${x.toFixed(2)} ${l.y.toFixed(2)} Td (${pdfEscape(l.text)}) Tj ET`);
    }
    const stream = content.join('\n');
    push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] ` +
      `/Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`);
    obj(4, `<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}\nendstream`);
    obj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const xrefPos = pos;
    push('xref\n0 7\n0000000000 65535 f \n');
    for (let i = 1; i <= 6; i++) push(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    push(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    const out = new Uint8Array(pos);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out;
  }


  /* ---- v0.4.0 Top 5 features ---- */
  function addDays(iso, n) {
    const d = new Date(String(iso || '').slice(0, 10) + 'T00:00:00');
    if (isNaN(d)) return '';
    d.setDate(d.getDate() + num(n));
    return todayISO(d);
  }
  /* Due date for one order: explicit dueDate wins; otherwise order date +
     reminderDays (settings, default 2). Old orders need no migration. */
  function orderDueDate(order, reminderDays = 2) {
    if (order && /^\d{4}-\d{2}-\d{2}$/.test(String(order.dueDate || ''))) return order.dueDate;
    const created = String((order && order.createdAt) || '').slice(0, 10);
    return created ? addDays(created, Math.max(0, num(reminderDays))) : '';
  }
  /* Paisa Vasool list: pending balance grouped per customer, earliest due
     date first (overdue on top), bigger amount first within same date. */
  function dueList(orders, payments = [], today = todayISO(), reminderDays = 2) {
    const map = new Map();
    for (const raw of orders || []) {
      if (!raw || raw.status === 'Cancelled') continue;
      const o = withBalance(raw, payments);
      if (o.balance <= 0) continue;
      const key = (o.customer || '').trim().toLowerCase();
      if (!key) continue;
      const due = orderDueDate(o, reminderDays);
      const c = map.get(key) || { name: o.customer.trim(), pending: 0, orders: 0,
        dueDate: due, oldestAt: (o.createdAt || '').slice(0, 10), items: [] };
      c.pending = round2(c.pending + o.balance); c.orders++;
      if (due && (!c.dueDate || due < c.dueDate)) c.dueDate = due;
      if ((o.createdAt || '').slice(0, 10) < c.oldestAt) c.oldestAt = (o.createdAt || '').slice(0, 10);
      c.items.push(o.item);
      map.set(key, c);
    }
    return [...map.values()].map((c) => {
      const days = c.dueDate ? daysBetween(c.dueDate, today) : 0; // >0 = overdue
      return { ...c, daysOverdue: Math.max(0, days),
        state: days > 0 ? 'overdue' : days === 0 ? 'due-today' : 'upcoming' };
    }).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)) || b.pending - a.pending);
  }
  /* Ek-tap repeat: draft clone of an order. No id/bill/dates carried over,
     payment reset to COD (new order is unpaid until seller says otherwise). */
  function repeatOrderDraft(order) {
    if (!order) return null;
    const o = normalizeOrder(order);
    return { customer: o.customer || '', phone: o.phone || '', item: o.item || '',
      qty: o.qty, rate: o.rate, amount: round2(o.qty * o.rate),
      payment: 'COD', status: 'Pending', deliveryDate: '', dueDate: '',
      note: o.note || '', productId: o.productId || '' };
  }
  function lastOrderFor(orders, customerName) {
    const key = String(customerName || '').trim().toLowerCase();
    const mine = (orders || []).filter((o) => o && o.status !== 'Cancelled' &&
      (o.customer || '').trim().toLowerCase() === key);
    if (!mine.length) return null;
    return mine.slice().sort((a, b) =>
      String(a.createdAt || '').localeCompare(String(b.createdAt || ''))).pop();
  }
  /* Customer-wise rate yaad: last rate this customer paid for this item. */
  function lastRateFor(orders, customerName, itemName) {
    const ck = String(customerName || '').trim().toLowerCase();
    const ik = String(itemName || '').trim().toLowerCase();
    if (!ck || !ik) return null;
    const mine = (orders || []).filter((o) => o && o.status !== 'Cancelled' &&
      (o.customer || '').trim().toLowerCase() === ck &&
      (o.item || '').trim().toLowerCase() === ik)
      .map(normalizeOrder).filter((o) => o.rate > 0);
    if (!mine.length) return null;
    const last = mine.slice().sort((a, b) =>
      String(a.createdAt || '').localeCompare(String(b.createdAt || ''))).pop();
    return { rate: last.rate, date: String(last.createdAt || '').slice(0, 10) };
  }
  /* Din ka hisaab. Cash/UPI split comes from today's payment-ledger
     entries (mode field); legacy Paid orders today with no ledger entry
     count under UPI and are flagged in `assumedUpi`. */
  function dailySummary(orders, payments = [], today = todayISO()) {
    const list = (orders || []).map((o) => withBalance(o, payments))
      .filter((o) => o.status !== 'Cancelled');
    const todays = list.filter((o) => (o.createdAt || '').slice(0, 10) === today);
    const paysToday = (payments || []).filter((p) => String(p.date || '').slice(0, 10) === today);
    let cash = 0, upi = 0, other = 0;
    for (const p of paysToday) {
      const mode = String(p.mode || '').toLowerCase();
      if (mode.includes('cash') || mode === 'cod') cash += num(p.amount);
      else if (mode.includes('upi')) upi += num(p.amount);
      else other += num(p.amount);
    }
    const ledgerOrderIds = new Set((payments || []).map((p) => p.orderId));
    let assumedUpi = 0;
    for (const o of todays) {
      if (!ledgerOrderIds.has(o.id) && o.paidAmount > 0) assumedUpi += o.paidAmount;
    }
    const itemMap = new Map();
    for (const o of todays) {
      const k = (o.item || '').trim(); if (!k) continue;
      const it = itemMap.get(k) || { item: k, qty: 0, amount: 0 };
      it.qty += num(o.qty); it.amount = round2(it.amount + num(o.amount));
      itemMap.set(k, it);
    }
    const topItem = [...itemMap.values()]
      .sort((a, b) => b.amount - a.amount || b.qty - a.qty)[0] || null;
    const pend = list.filter((o) => o.balance > 0);
    return {
      date: today, ordersToday: todays.length,
      salesToday: round2(todays.reduce((s, o) => s + num(o.amount), 0)),
      cashToday: round2(cash), upiToday: round2(upi + assumedUpi),
      otherToday: round2(other), assumedUpi: round2(assumedUpi),
      collectedToday: round2(cash + upi + other + assumedUpi),
      udhaarToday: round2(todays.reduce((s, o) => s + o.balance, 0)),
      pendingTotal: round2(pend.reduce((s, o) => s + o.balance, 0)),
      pendingCount: pend.length, topItem,
    };
  }
  function dailySummaryText(summary, shopName) {
    const s = summary || {};
    const lines = [`📒 ${shopName || 'Meri Dukaan'} — din ka hisaab (${s.date || ''})`,
      `Aaj ke order: ${s.ordersToday || 0}`,
      `Aaj ki bikri: ${formatINR(s.salesToday)}`,
      `Cash mila: ${formatINR(s.cashToday)} · UPI mila: ${formatINR(s.upiToday)}` +
        (s.otherToday ? ` · Dusra: ${formatINR(s.otherToday)}` : ''),
      `Aaj ka udhaar baki: ${formatINR(s.udhaarToday)}`,
      `Kul udhaar baki: ${formatINR(s.pendingTotal)} (${s.pendingCount || 0} order)`];
    if (s.topItem) lines.push(`Sabse zyada bika: ${s.topItem.item} (${s.topItem.qty} × , ${formatINR(s.topItem.amount)})`);
    return lines.join('\n');
  }
  /* Low stock with per-product threshold (product.lowStock) falling back
     to the global setting; suggested qty refills to ~2x threshold. */
  function lowStockList(products, globalThreshold = 5) {
    return (products || []).filter((p) =>
      p.stock !== null && p.stock !== undefined && p.stock !== '')
      .map((p) => {
        const thr = p.lowStock !== null && p.lowStock !== undefined && p.lowStock !== ''
          ? num(p.lowStock) : num(globalThreshold);
        return { ...p, threshold: thr,
          suggestedQty: Math.max(1, thr * 2 - num(p.stock)) };
      })
      .filter((p) => num(p.stock) <= p.threshold)
      .sort((a, b) => num(a.stock) - num(b.stock));
  }
  function purchaseListText(lowList, shopName, qtyOverrides = {}) {
    const lines = [`🛒 Kharid list — ${shopName || 'Meri Dukaan'} (${todayISO()})`];
    for (const p of lowList || []) {
      const qty = num(qtyOverrides[p.id]) > 0 ? num(qtyOverrides[p.id]) : p.suggestedQty;
      lines.push(`• ${p.name} — ${qty}${p.unit ? ' ' + p.unit : ''} (abhi stock: ${p.stock})`);
    }
    if ((lowList || []).length === 0) lines.push('Sab stock theek hai ✅');
    return lines.join('\n');
  }


  /* ---- v0.5.0 features ---- */
  /* Pipeline: stage moves forward only (seller can still pick any stage
     in the dropdown; this helper is for one-tap advance + tests). */
  function nextStage(stage) {
    const i = STAGES.indexOf(stage);
    return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : 'Delivered';
  }
  /* Delivery list: undelivered, non-cancelled orders with a delivery
     date, grouped late / today / upcoming. No date = not listed. */
  function deliveryList(orders, today = todayISO()) {
    const rows = (orders || []).map(normalizeOrder)
      .filter((o) => o.status !== 'Cancelled' && o.stage !== 'Delivered' && o.deliveryDate)
      .map((o) => ({ ...o, daysLate: daysBetween(o.deliveryDate, today) }))
      .sort((a, b) => String(a.deliveryDate).localeCompare(String(b.deliveryDate)));
    return {
      late: rows.filter((o) => o.daysLate > 0),
      today: rows.filter((o) => o.daysLate === 0),
      upcoming: rows.filter((o) => o.daysLate < 0),
    };
  }
  function stageMessage(order, shopName) {
    const o = normalizeOrder(order || {});
    const stageLine = {
      New: 'aapka order mil gaya hai, taiyaari chal rahi hai',
      Packed: 'aapka order pack ho gaya hai',
      Shipped: 'aapka order nikal gaya hai, jald pahunchega',
      Delivered: 'aapka order deliver ho gaya hai. Dhanyavaad!',
    }[o.stage] || 'aapke order par kaam chal raha hai';
    return `Namaste ${o.customer || ''} ji 🙏\n${shopName || 'Meri Dukaan'} se update — ${stageLine}: ${o.item || ''}` +
      (o.deliveryDate && o.stage !== 'Delivered' ? `\nDelivery date: ${o.deliveryDate}` : '');
  }
  /* Munafa Meter (Pro): sales - product cost - kharcha for a date range
     [fromISO, toISO] inclusive. Cost comes from product.costRate matched
     by productId, else item name (case-insensitive). Orders whose cost
     is unknown are counted separately so munafa is never overstated
     silently — UI must show the warning. */
  function munafaSummary(orders, products = [], expenses = [], fromISO, toISO) {
    const byId = new Map((products || []).map((p) => [p.id, p]));
    const byName = new Map((products || []).map((p) =>
      [(p.name || '').trim().toLowerCase(), p]));
    const inRange = (iso) => { const d = String(iso || '').slice(0, 10);
      return d && d >= fromISO && d <= toISO; };
    let sales = 0, cost = 0, orderCount = 0, unknownCostOrders = 0, unknownCostSales = 0;
    for (const raw of orders || []) {
      if (!raw || raw.status === 'Cancelled' || !inRange(raw.createdAt)) continue;
      const o = normalizeOrder(raw);
      sales += num(o.amount); orderCount++;
      const p = (o.productId && byId.get(o.productId)) ||
        byName.get((o.item || '').trim().toLowerCase());
      const costRate = p ? num(p.costRate) : 0;
      if (costRate > 0) cost += costRate * num(o.qty);
      else { unknownCostOrders++; unknownCostSales += num(o.amount); }
    }
    const kharchaList = (expenses || []).filter((e) => inRange(e.date));
    const kharcha = kharchaList.reduce((s, e) => s + num(e.amount), 0);
    const byCategory = {};
    for (const e of kharchaList) {
      const c = e.category || 'Dusra kharcha';
      byCategory[c] = round2((byCategory[c] || 0) + num(e.amount));
    }
    const munafa = round2(sales - cost - kharcha);
    return {
      from: fromISO, to: toISO, orderCount,
      sales: round2(sales), cost: round2(cost), kharcha: round2(kharcha),
      munafa, marginPct: sales > 0 ? round2((munafa / sales) * 100) : 0,
      unknownCostOrders, unknownCostSales: round2(unknownCostSales),
      expenseCount: kharchaList.length, byCategory,
    };
  }
  /* Customer meta (address book + tag), keyed by lowercase name. */
  function customerMetaFor(meta, customerName) {
    const key = String(customerName || '').trim().toLowerCase();
    const m = (meta && meta[key]) || {};
    return { address: m.address || '', pincode: m.pincode || '', tag: m.tag || '' };
  }
  /* Follow-up segmentation (Free): VIP (tag ya 5+ order), Regular
     (3+ order ya tag), 30+ din se order nahi, udhaar-risky (overdue
     due). One customer can be in several lists; UI messages one at a
     time, insert/copy only — never bulk. */
  function followUpList(orders, payments = [], meta = {}, today = todayISO(), reminderDays = 2) {
    const custs = customers(orders, payments);
    const due = new Map(dueList(orders, payments, today, reminderDays)
      .map((c) => [c.name.trim().toLowerCase(), c]));
    const rows = custs.map((c) => {
      const m = customerMetaFor(meta, c.name);
      const lastDate = String(c.lastAt || '').slice(0, 10);
      const daysSince = lastDate ? daysBetween(lastDate, today) : 0;
      const d = due.get(c.name.trim().toLowerCase());
      return { ...c, ...m, lastDate, daysSince,
        isVip: m.tag === 'VIP' || c.orders >= 5,
        isRegular: m.tag === 'Regular' || m.tag === 'VIP' || c.orders >= 3,
        inactive30: daysSince >= 30,
        risky: !!(d && d.state === 'overdue'),
        overdueDays: d ? d.daysOverdue : 0 };
    });
    return {
      vip: rows.filter((c) => c.isVip),
      regular: rows.filter((c) => c.isRegular && !c.isVip),
      inactive30: rows.filter((c) => c.inactive30)
        .sort((a, b) => b.daysSince - a.daysSince),
      risky: rows.filter((c) => c.risky)
        .sort((a, b) => b.overdueDays - a.overdueDays || b.pending - a.pending),
      all: rows,
    };
  }
  function followUpMessage(customer, shopName, kind) {
    const name = (customer && customer.name) || '';
    if (kind === 'risky') {
      return `Namaste ${name} ji 🙏\n${shopName || 'Meri Dukaan'} se ek chhota sa reminder — aapka ${formatINR(customer.pending)} hisaab baki hai. Samay mile to UPI kar dijiyega. Dhanyavaad!`;
    }
    if (kind === 'vip' || kind === 'regular') {
      return `Namaste ${name} ji 🙏\n${shopName || 'Meri Dukaan'} ke regular customer hain aap — naya stock aaya hai, kuch chahiye ho to bata dijiyega. Aapke liye khaas rate rakhenge.`;
    }
    return `Namaste ${name} ji 🙏\nKaafi din ho gaye, ${shopName || 'Meri Dukaan'} se order nahi aaya. Kuch chahiye ho to bata dijiyega — ghar baithe bhej denge.`;
  }
  /* Return/exchange (Free): pure adjustment. Reduces order amount by
     return value (qty x rate, capped at order amount), puts stock back
     when the order came from catalog, and if the customer had already
     paid more than the new amount, adds a negative refund payment so
     khata/balance stay correct everywhere. Exchange = return entry
     plus a fresh order for the new item (seller adds it normally). */
  function applyReturn(order, payments = [], products = [], ret = {}) {
    const o = normalizeOrder(order || {});
    const qty = Math.min(Math.max(0, num(ret.qty) || 0), num(o.qty));
    const value = Math.min(round2(qty * num(o.rate)), num(o.amount));
    if (!(qty > 0) || !(value > 0)) {
      return { ok: false, error: 'Return qty sahi bharo.', order: o, payments, products };
    }
    const entry = { id: ret.id || uid(), qty, value,
      date: ret.date || todayISO(), note: String(ret.note || ''),
      kind: ret.kind === 'exchange' ? 'exchange' : 'return' };
    const newOrder = { ...o, amount: round2(num(o.amount) - value),
      qty: Math.max(0, num(o.qty) - qty), returns: [...(o.returns || []), entry] };
    let newPayments = (payments || []).slice();
    const paid = paidAmount(o, payments);
    let refund = 0;
    if (paid > newOrder.amount) {
      refund = round2(paid - newOrder.amount);
      newPayments.push({ id: uid(), orderId: o.id, customer: o.customer,
        amount: -refund, mode: ret.refundMode || 'Cash', date: entry.date,
        note: `Return refund (${entry.kind})` });
    }
    newOrder.status = newOrder.amount <= 0 ? 'Cancelled' : deriveStatus(newOrder, newPayments);
    const newProducts = (products || []).map((p) => {
      if (!o.productId || p.id !== o.productId ||
          p.stock === null || p.stock === undefined || p.stock === '') return p;
      return { ...p, stock: num(p.stock) + qty };
    });
    return { ok: true, order: newOrder, payments: newPayments,
      products: newProducts, entry, refund,
      balance: balanceOf(newOrder, newPayments) };
  }

  /* ---- templates / CSV ---- */
  function renderTemplate(text, vars = {}) {
    return String(text || '').replace(/\{(\w+)\}/g, (m, k) =>
      vars[k] !== undefined && vars[k] !== '' ? String(vars[k]) : m);
  }
  function csvEscape(v) {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function ordersToCSV(orders, payments = []) {
    const head = ['Date', 'Customer', 'Item', 'Qty', 'Rate (INR)', 'Amount (INR)',
      'Paid (INR)', 'Balance (INR)', 'Payment', 'Status', 'Delivery Date', 'Note'];
    const rows = (orders || []).map((raw) => {
      const o = withBalance(raw, payments);
      return [(o.createdAt || '').slice(0, 10), o.customer || '', o.item || '', o.qty,
        o.rate, num(o.amount), o.paidAmount, o.balance,
        o.payment || '', o.status || '', o.deliveryDate || '', o.note || ''].map(csvEscape).join(',');
    });
    return '\uFEFF' + [head.join(','), ...rows].join('\r\n') + '\r\n';
  }

  /* ---- backup / restore ---- */
  function makeBackup(state) {
    return {
      app: 'DukaanDost', version: 2, exportedAt: new Date().toISOString(),
      orders: state.orders || [], payments: state.payments || [],
      products: state.products || [], templates: state.templates || [],
      expenses: state.expenses || [], customerMeta: state.customerMeta || {},
      settings: state.settings || {},
    };
  }
  function validateBackup(obj, currentBillNext) {
    if (!obj || typeof obj !== 'object') return { ok: false, error: 'File sahi nahi lag rahi.' };
    if (obj.app !== 'DukaanDost') return { ok: false, error: 'Ye DukaanDost backup file nahi hai.' };
    for (const k of ['orders', 'payments', 'products', 'templates', 'expenses']) {
      if (obj[k] !== undefined && !Array.isArray(obj[k]))
        return { ok: false, error: `Backup me ${k} kharab hai.` };
    }
    const orders = (obj.orders || []).filter((o) => o && o.customer && o.item);
    return {
      ok: true,
      counts: {
        orders: orders.length, payments: (obj.payments || []).length,
        products: (obj.products || []).length, templates: (obj.templates || []).length,
        expenses: (obj.expenses || []).length,
      },
      data: {
        orders: orders.map(normalizeOrder),
        payments: obj.payments || [], products: obj.products || [],
        expenses: obj.expenses || [],
        customerMeta: (obj.customerMeta && typeof obj.customerMeta === 'object') ? obj.customerMeta : {},
        templates: (obj.templates && obj.templates.length) ? obj.templates : structuredClone(DEFAULT_TEMPLATES),
        settings: (() => {
          const merged = { ...DEFAULT_SETTINGS, ...(obj.settings || {}) };
          // Bill counter must never move backwards on restore, or numbers
          // already given to customers get reused (DEV feedback 2026-12-27).
          const maxBill = orders.reduce((m, o) => Math.max(m, Number(o.billNo) || 0), 0);
          merged.billNext = Math.max(Number(merged.billNext) || 1,
            Number(currentBillNext) || 1, maxBill + 1);
          return merged;
        })(),
      },
    };
  }
  function backupDue(settings, orders, today = todayISO()) {
    if (!(orders || []).length) return false;
    const last = (settings && settings.lastBackupAt || '').slice(0, 10);
    if (!last) return true;
    return daysBetween(last, today) > 7;
  }

  function isProLicense(license) {
    return !!(license && license.key && license.instanceId);
  }
  /* Pro features active (data itself is never locked either way). A license
     that could not be re-validated for >7 days goes stale: Pro features
     pause until validation succeeds, orders/khata stay fully usable. */
  function isProActive(license) {
    return isProLicense(license) && !license.stale;
  }
  const LICENSE_VALIDATE_MS = 24 * 3600 * 1000;      // re-validate at most daily
  const LICENSE_GRACE_MS = 7 * 24 * 3600 * 1000;     // offline grace
  function shouldValidateLicense(license, now = Date.now()) {
    return isProLicense(license) &&
      now - (Number(license.lastValidated) || 0) > LICENSE_VALIDATE_MS;
  }
  /* result: 'valid' | 'invalid' | 'offline'. Returns the action to take:
     'keep' (update lastValidated), 'clear' (server said invalid),
     'grace' (offline, within 7 days — keep Pro), 'stale' (offline past
     grace — pause Pro features, never touch data). */
  function licenseDecision(license, now, result) {
    if (!isProLicense(license)) return 'none';
    if (result === 'valid') return 'keep';
    if (result === 'invalid') return 'clear';
    return now - (Number(license.lastValidated) || 0) > LICENSE_GRACE_MS ? 'stale' : 'grace';
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---- chrome.storage helpers (no-op safe outside extension) ---- */
  const hasChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  function get(keys) {
    if (!hasChrome) return Promise.resolve({});
    return chrome.storage.local.get(keys);
  }
  function set(obj) {
    if (!hasChrome) return Promise.resolve();
    // MV3 promise rejects on quota/write failure; also check lastError for
    // callback-style environments. A silently failed ledger write is the
    // worst failure mode, so callers must see the error.
    return Promise.resolve(chrome.storage.local.set(obj)).then(() => {
      const err = chrome.runtime && chrome.runtime.lastError;
      if (err) throw new Error(err.message || 'Storage write failed');
    });
  }
  async function storageBytes() {
    if (!hasChrome || !chrome.storage.local.getBytesInUse) return null;
    try { return await chrome.storage.local.getBytesInUse(null); }
    catch (e) { return null; }
  }
  async function loadState() {
    const s = await get(['dd_orders', 'dd_payments', 'dd_products',
      'dd_templates', 'dd_settings', 'dd_license', 'dd_expenses', 'dd_customer_meta']);
    return {
      orders: (Array.isArray(s.dd_orders) ? s.dd_orders : []).map(normalizeOrder),
      payments: Array.isArray(s.dd_payments) ? s.dd_payments : [],
      products: Array.isArray(s.dd_products) ? s.dd_products : [],
      templates: Array.isArray(s.dd_templates) && s.dd_templates.length ? s.dd_templates : structuredClone(DEFAULT_TEMPLATES),
      settings: { ...DEFAULT_SETTINGS, ...(s.dd_settings || {}) },
      license: s.dd_license || null,
      expenses: Array.isArray(s.dd_expenses) ? s.dd_expenses : [],
      customerMeta: (s.dd_customer_meta && typeof s.dd_customer_meta === 'object')
        ? s.dd_customer_meta : {},
    };
  }
  async function saveState(state) {
    await set({
      dd_orders: state.orders, dd_payments: state.payments || [],
      dd_products: state.products || [], dd_templates: state.templates,
      dd_settings: state.settings, dd_license: state.license,
      dd_expenses: state.expenses || [], dd_customer_meta: state.customerMeta || {},
    });
  }
  return {
    FREE_ORDERS_PER_MONTH, FREE_TEMPLATES, FREE_PRODUCTS, STATUSES, STAGES, EXPENSE_CATEGORIES, PAYMENTS,
    GST_RATES, DODO, DEFAULT_TEMPLATES, DEFAULT_SETTINGS,
    formatINR, todayISO, monthKey, daysBetween, normalizeOrder,
    orderPayments, paidAmount, balanceOf, deriveStatus, withBalance,
    isPending, pendingOrders, totals, countThisMonth, canAddOrder, overFreeLimit,
    normalizePhone, mergeCustomers, billLabel, ambiguousCustomer, looksLikePhone, storageBytes,
    customers, khataFor, canAddProduct, decrementStock, lowStock,
    addDays, orderDueDate, dueList, repeatOrderDraft, lastOrderFor, lastRateFor,
    dailySummary, dailySummaryText, lowStockList, purchaseListText,
    nextStage, deliveryList, stageMessage, munafaSummary,
    customerMetaFor, followUpList, followUpMessage, applyReturn,
    isValidUpi, buildUpiLink, gstSplit, amountInWords, buildInvoicePdf,
    renderTemplate, csvEscape, ordersToCSV, makeBackup, validateBackup,
    backupDue, isProLicense, isProActive, shouldValidateLicense, licenseDecision,
    LICENSE_VALIDATE_MS, LICENSE_GRACE_MS, uid, get, set, loadState, saveState,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DD;
