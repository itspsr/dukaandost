'use strict';
const assert = require('assert');
const DD = require('../extension/lib.js');

assert.strictEqual(DD.formatINR(850), '₹850');
assert.strictEqual(DD.formatINR(123456), '₹1,23,456');
assert.strictEqual(DD.daysBetween('2026-12-20', '2026-12-26'), 6);
assert.strictEqual(DD.daysBetween('2026-12-26', '2026-12-26'), 0);

const orders = [
  { customer: 'Ramesh', item: 'Saree, neeli', amount: 850, payment: 'COD', status: 'Pending', createdAt: '2026-12-20T10:00:00Z', deliveryDate: '2026-12-26' },
  { customer: 'Ramesh', item: 'Dupatta', amount: 350, payment: 'COD', status: 'Delivered', createdAt: '2026-12-22T10:00:00Z' },
  { customer: 'Sunita', item: 'Kurti', amount: 1400, payment: 'Paid', status: 'Paid', createdAt: '2026-12-26T09:00:00Z' },
  { customer: 'Aman', item: 'T-shirt "XL"', amount: 999, payment: 'UPI', status: 'Cancelled', createdAt: '2026-12-26T09:00:00Z' },
];
const pend = DD.pendingOrders(orders, '2026-12-26');
assert.strictEqual(pend.length, 2);
assert.strictEqual(pend[0].item, 'Saree, neeli');
assert.strictEqual(pend[0].daysPending, 6);
const t = DD.totals(orders, '2026-12-26');
assert.strictEqual(t.todaySale, 1400);
assert.strictEqual(t.pendingTotal, 1200);
assert.strictEqual(t.pendingCount, 2);
assert.strictEqual(t.deliveriesToday, 1);
assert.strictEqual(t.monthSale, 2600);

const cust = DD.customers(orders);
assert.strictEqual(cust[0].name, 'Sunita');
assert.strictEqual(cust.find((c) => c.name === 'Ramesh').pending, 1200);

assert.strictEqual(
  DD.renderTemplate('Namaste {name}, ₹{amount} {upi} {missing}', { name: 'Ramesh', amount: 850, upi: 'a@ok' }),
  'Namaste Ramesh, ₹850 a@ok {missing}');

const csv = DD.ordersToCSV(orders);
assert.ok(csv.charCodeAt(0) === 0xFEFF, 'BOM');
assert.ok(csv.includes('"Saree, neeli"'), 'comma quoted');
assert.ok(csv.includes('"T-shirt ""XL"""'), 'quotes escaped');
assert.ok(csv.split('\r\n').length >= 5);

const many = Array.from({ length: 20 }, () => ({ createdAt: '2026-12-10T00:00:00Z' }));
assert.strictEqual(DD.canAddOrder(many, false, '2026-12-26'), false, '21st blocked free');
assert.strictEqual(DD.canAddOrder(many, true, '2026-12-26'), true, 'pro unlimited');
assert.strictEqual(DD.canAddOrder(many.slice(0, 19), false, '2026-12-26'), true);
assert.strictEqual(DD.isProLicense(null), false);
assert.strictEqual(DD.isProLicense({ key: 'k', instanceId: 'i' }), true);
assert.strictEqual(DD.DODO.businessId, 'bus_0NuuxeDCGWsfmECke8VFd');
assert.strictEqual(DD.DODO.checkoutPro, 'https://checkout.dodopayments.com/buy/pdt_0NuwBRsyLn53tMveLrZmo?quantity=1');

// DEV feedback fixes 2026-12-27
const withCancelled = [...many.slice(0, 19),
  { createdAt: '2026-12-10T00:00:00Z', status: 'Cancelled' },
  { createdAt: '2026-12-10T00:00:00Z', status: 'Cancelled' }];
assert.strictEqual(DD.countThisMonth(withCancelled, '2026-12-26'), 19, 'cancelled not counted');
assert.strictEqual(DD.canAddOrder(withCancelled, false, '2026-12-26'), true);
const bkFix = DD.validateBackup({ app: 'DukaanDost',
  orders: [{ customer: 'A', item: 'x', billNo: 41 }],
  settings: { billNext: 5 } }, 60);
assert.strictEqual(bkFix.data.settings.billNext, 60, 'bill counter never backwards');
const bkFix2 = DD.validateBackup({ app: 'DukaanDost',
  orders: [{ customer: 'A', item: 'x', billNo: 41 }], settings: {} }, 1);
assert.strictEqual(bkFix2.data.settings.billNext, 42, 'counter above max bill');
assert.strictEqual(DD.looksLikePhone('+91 98765 43210'), true);
assert.strictEqual(DD.looksLikePhone('Ramesh Kumar'), false);
assert.strictEqual(DD.ambiguousCustomer(
  [{ customer: 'Ramesh', phone: '9811111111' }, { customer: 'ramesh', phone: '9822222222' }], 'Ramesh'), true);
assert.strictEqual(DD.ambiguousCustomer([{ customer: 'Ramesh', phone: '9811111111' }], 'Ramesh'), false);

console.log('ALL UNIT TESTS PASS');

/* ---- v0.2.0 ---- */
// amount in words (Indian system)
assert.strictEqual(DD.amountInWords(0), 'Zero Rupees Only');
assert.strictEqual(DD.amountInWords(850), 'Eight Hundred Fifty Rupees Only');
assert.strictEqual(DD.amountInWords(123456),
  'One Lakh Twenty Three Thousand Four Hundred Fifty Six Rupees Only');
assert.strictEqual(DD.amountInWords(10000000), 'One Crore Rupees Only');
assert.strictEqual(DD.amountInWords(2100000), 'Twenty One Lakh Rupees Only');

// GST split (inclusive)
assert.deepStrictEqual(DD.gstSplit(1180, 18),
  { rate: 18, taxable: 1000, gst: 180, cgst: 90, sgst: 90, total: 1180 });
assert.deepStrictEqual(DD.gstSplit(850, 0),
  { rate: 0, taxable: 850, gst: 0, cgst: 0, sgst: 0, total: 850 });
const g5 = DD.gstSplit(850, 5);
assert.strictEqual(Math.round((g5.taxable + g5.cgst + g5.sgst) * 100) / 100, 850);
assert.strictEqual(DD.gstSplit(100, 7).rate, 0, 'unknown rate -> 0');

// UPI link + validation
assert.strictEqual(DD.isValidUpi('dukaan@okhdfc'), true);
assert.strictEqual(DD.isValidUpi('naam.surname@okicici'), true);
assert.strictEqual(DD.isValidUpi('not-upi'), false);
assert.strictEqual(DD.isValidUpi(''), false);
assert.strictEqual(
  DD.buildUpiLink({ upi: 'dukaan@okhdfc', shopName: 'Sharma Store', amount: 850, note: 'Bill 1' }),
  'upi://pay?pa=dukaan@okhdfc&pn=Sharma%20Store&am=850.00&cu=INR&tn=Bill%201');
assert.strictEqual(DD.buildUpiLink({ upi: 'bad', amount: 10 }), '');

// khata: partial payments, balance, auto status
const kOrders = [
  { id: 'o1', customer: 'Ramesh', item: 'Saree', qty: 1, rate: 850, amount: 850, payment: 'COD', status: 'Pending', createdAt: '2026-12-20T10:00:00Z' },
  { id: 'o2', customer: 'Ramesh', item: 'Dupatta', amount: 350, payment: 'COD', status: 'Delivered', createdAt: '2026-12-22T10:00:00Z' },
  { id: 'o3', customer: 'Sunita', item: 'Kurti', amount: 1400, payment: 'Paid', status: 'Paid', createdAt: '2026-12-26T09:00:00Z' },
];
const kPays = [{ id: 'p1', orderId: 'o1', customer: 'Ramesh', amount: 300, mode: 'UPI', date: '2026-12-24' }];
assert.strictEqual(DD.paidAmount(kOrders[0], kPays), 300);
assert.strictEqual(DD.balanceOf(kOrders[0], kPays), 550);
assert.strictEqual(DD.deriveStatus(kOrders[0], kPays), 'Partial');
assert.strictEqual(DD.balanceOf(kOrders[2], kPays), 0, 'legacy Paid = full');
assert.strictEqual(DD.deriveStatus(kOrders[1], kPays), 'Delivered', 'unpaid delivered kept');
const kPays2 = [...kPays, { id: 'p2', orderId: 'o1', amount: 550, mode: 'Cash', date: '2026-12-26' }];
assert.strictEqual(DD.balanceOf(kOrders[0], kPays2), 0);
assert.strictEqual(DD.deriveStatus(kOrders[0], kPays2), 'Paid');
const kt = DD.totals(kOrders, '2026-12-26', kPays);
assert.strictEqual(kt.pendingTotal, 900, 'pending = balance 550+350');
const kh = DD.khataFor(kOrders, kPays, 'ramesh');
assert.strictEqual(kh.totalUdhaar, 900);
assert.strictEqual(kh.totalPaid, 300);
assert.strictEqual(kh.history.length, 1);
// qty/rate migration
const mig = DD.normalizeOrder({ amount: 999 });
assert.strictEqual(mig.qty, 1); assert.strictEqual(mig.rate, 999);

// catalog stock
const prods = [
  { id: 'a', name: 'Saree', price: 850, stock: 12 },
  { id: 'b', name: 'Kurti', price: 700, stock: 3 },
  { id: 'c', name: 'Tee', price: 333, stock: null },
];
assert.strictEqual(DD.decrementStock(prods, 'a', 2)[0].stock, 10);
assert.strictEqual(DD.decrementStock(prods, 'c', 5)[2].stock, null);
assert.strictEqual(DD.decrementStock(prods, 'b', 99)[1].stock, 0, 'never negative');
assert.deepStrictEqual(DD.lowStock(prods, 5).map((p) => p.id), ['b']);
assert.strictEqual(DD.canAddProduct(Array(10).fill({}), false), false);
assert.strictEqual(DD.canAddProduct(Array(10).fill({}), true), true);

// backup round-trip
const state = { orders: kOrders, payments: kPays, products: prods,
  templates: DD.DEFAULT_TEMPLATES, settings: { ...DD.DEFAULT_SETTINGS, shopName: 'Sharma' } };
const bk = DD.makeBackup(state);
const val = DD.validateBackup(JSON.parse(JSON.stringify(bk)));
assert.strictEqual(val.ok, true);
assert.strictEqual(val.counts.orders, 3);
assert.strictEqual(val.counts.payments, 1);
assert.strictEqual(val.data.settings.shopName, 'Sharma');
assert.strictEqual(val.data.orders[1].qty, 1, 'migration on restore');
assert.strictEqual(DD.validateBackup({ app: 'Other' }).ok, false);
assert.strictEqual(DD.validateBackup(null).ok, false);
assert.strictEqual(DD.backupDue({ lastBackupAt: '' }, kOrders, '2026-12-26'), true);
assert.strictEqual(DD.backupDue({ lastBackupAt: '2026-12-25T10:00:00Z' }, kOrders, '2026-12-26'), false);
assert.strictEqual(DD.backupDue({ lastBackupAt: '' }, [], '2026-12-26'), false, 'no orders no nag');

// invoice PDF structure
const qrcode = require('../extension/vendor/qrcode.js');
const qr = qrcode(0, 'M');
qr.addData(DD.buildUpiLink({ upi: 'dukaan@okhdfc', amount: 550 }));
qr.make();
const n = qr.getModuleCount();
const mods = Array.from({ length: n }, (_, r) =>
  Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
const pdf = DD.buildInvoicePdf({
  shopName: 'Sharma Store', ownerName: 'Pratik', gstin: '09ABCDE1234F1Z5',
  upi: 'dukaan@okhdfc', billNo: 7, date: '2026-12-26', customer: 'Ramesh Gupta',
  items: [{ name: 'Neeli saree', qty: 1, rate: 850 }],
  total: 850, gstRate: 5, paid: 300, balance: 550, qrModules: mods,
});
const pdfText = Buffer.from(pdf).toString('latin1');
assert.ok(pdfText.startsWith('%PDF-1.4'));
assert.ok(pdfText.includes('Bill No: 7'));
assert.ok(pdfText.includes('Eight Hundred Fifty Rupees Only'));
assert.ok(pdfText.includes('CGST'));
assert.ok(pdfText.includes('%%EOF'));
assert.ok(pdf.length > 5000, 'QR rects present, bytes=' + pdf.length);
console.log('V0.2 UNIT TESTS PASS');

// ---- v0.3.0 ----
// grace mode: over limit flag, recording never blocked by lib contract
assert.strictEqual(DD.overFreeLimit(many, false, '2026-12-26'), true, '20 = over free limit');
assert.strictEqual(DD.overFreeLimit(many.slice(0, 19), false, '2026-12-26'), false);
assert.strictEqual(DD.overFreeLimit(many, true, '2026-12-26'), false, 'pro never over');
assert.strictEqual(DD.overFreeLimit(withCancelled, false, '2026-12-26'), false, 'cancelled excluded');
// phone normalize
assert.strictEqual(DD.normalizePhone('+91 98765-43210'), '9876543210');
assert.strictEqual(DD.normalizePhone(''), '');
assert.strictEqual(DD.normalizePhone('123'), '123');
// merge customers
const mState = {
  orders: [
    { id: '1', customer: '9876543210', phone: '9876543210', item: 'Saree', amount: 850, status: 'Pending', createdAt: '2026-12-20T00:00:00Z' },
    { id: '2', customer: 'Ramesh', item: 'Kurti', amount: 700, status: 'Pending', createdAt: '2026-12-21T00:00:00Z' },
    { id: '3', customer: 'ramesh', item: 'Dupatta', amount: 350, status: 'Paid', createdAt: '2026-12-22T00:00:00Z' },
    { id: '4', customer: 'Sunita', item: 'Tee', amount: 333, status: 'Paid', createdAt: '2026-12-22T00:00:00Z' },
  ],
  payments: [
    { id: 'p1', orderId: '1', customer: '9876543210', amount: 300 },
    { id: 'p2', orderId: '2', customer: 'Ramesh', amount: 700 },
  ],
};
const merged = DD.mergeCustomers(mState, '9876543210', 'Ramesh');
assert.strictEqual(merged.movedOrders, 1);
assert.strictEqual(merged.movedPayments, 1);
assert.strictEqual(merged.orders[0].customer, 'Ramesh');
assert.strictEqual(merged.orders[1].phone, '9876543210', 'phone carried to target');
assert.strictEqual(merged.orders[3].customer, 'Sunita', 'others untouched');
assert.strictEqual(mState.orders[0].customer, '9876543210', 'pure: input unchanged');
assert.strictEqual(DD.mergeCustomers(mState, 'Ramesh', 'ramesh').movedOrders, 0, 'same name no-op');
assert.strictEqual(DD.mergeCustomers(mState, '', 'Ramesh').movedOrders, 0);
const custAfter = DD.customers(merged.orders, merged.payments);
assert.deepStrictEqual(custAfter.find((c) => c.name === 'Ramesh').phones, ['9876543210']);
// bill prefix
assert.strictEqual(DD.billLabel('A-', 42), 'A-42');
assert.strictEqual(DD.billLabel('', 7), '7');
assert.strictEqual(DD.billLabel('A B!', 7), 'AB7', 'prefix sanitized');
const pdf2 = DD.buildInvoicePdf({ shopName: 'S', billNo: 42, billPrefix: 'A-',
  date: '2026-12-27', customer: 'Ramesh', items: [{ name: 'Saree', qty: 1, rate: 850 }],
  total: 850, gstRate: 0, paid: 0, balance: 850 });
assert.ok(Buffer.from(pdf2).toString('latin1').includes('Bill No: A-42'), 'prefix on bill PDF');
// license helpers
const lic = { key: 'K', instanceId: 'i1', lastValidated: 1000000 };
assert.strictEqual(DD.isProActive(lic), true);
assert.strictEqual(DD.isProActive({ ...lic, stale: true }), false);
assert.strictEqual(DD.shouldValidateLicense(lic, 1000000 + 25 * 3600 * 1000), true);
assert.strictEqual(DD.shouldValidateLicense(lic, 1000000 + 3600 * 1000), false, 'throttled daily');
assert.strictEqual(DD.shouldValidateLicense(null, Date.now()), false);
assert.strictEqual(DD.licenseDecision(lic, 1000000, 'valid'), 'keep');
assert.strictEqual(DD.licenseDecision(lic, 1000000, 'invalid'), 'clear');
assert.strictEqual(DD.licenseDecision(lic, 1000000 + 3 * 86400000, 'offline'), 'grace');
assert.strictEqual(DD.licenseDecision(lic, 1000000 + 8 * 86400000, 'offline'), 'stale');
assert.strictEqual(DD.licenseDecision(null, 0, 'valid'), 'none');
console.log('V0.3 UNIT TESTS PASS');

/* ---- v0.4.0 Top 5 ---- */
// 1. Paisa Vasool due list
assert.strictEqual(DD.addDays('2026-12-30', 2), '2027-01-01');
assert.strictEqual(DD.orderDueDate({ createdAt: '2026-12-20T10:00:00Z' }, 2), '2026-12-22', 'default due = order+reminderDays');
assert.strictEqual(DD.orderDueDate({ createdAt: '2026-12-20T10:00:00Z', dueDate: '2026-12-25' }, 2), '2026-12-25', 'explicit due wins');
assert.strictEqual(DD.normalizeOrder({ amount: 10, dueDate: 'garbage' }).dueDate, '', 'bad dueDate dropped');
const dueOrders = [
  { id: 'd1', customer: 'Ramesh', item: 'Saree', qty: 1, rate: 850, amount: 850, status: 'Partial', createdAt: '2026-12-20T10:00:00Z', dueDate: '2026-12-25' },
  { id: 'd2', customer: 'Ramesh', item: 'Dupatta', qty: 1, rate: 350, amount: 350, status: 'Pending', createdAt: '2026-12-28T10:00:00Z', dueDate: '2026-12-30' },
  { id: 'd3', customer: 'Sunita', item: 'Kurti', qty: 1, rate: 700, amount: 700, status: 'Pending', createdAt: '2026-12-29T10:00:00Z', dueDate: '2027-01-05' },
  { id: 'd4', customer: 'Aman', item: 'Tee', qty: 1, rate: 999, amount: 999, status: 'Cancelled', createdAt: '2026-12-01T10:00:00Z', dueDate: '2026-12-02' },
  { id: 'd5', customer: 'Meena', item: 'Suit', qty: 1, rate: 500, amount: 500, payment: 'Paid', status: 'Paid', createdAt: '2026-12-01T10:00:00Z' },
];
const duePays = [{ id: 'dp1', orderId: 'd1', customer: 'Ramesh', amount: 300, mode: 'UPI', date: '2026-12-24' }];
const dl = DD.dueList(dueOrders, duePays, '2026-12-30', 2);
assert.strictEqual(dl.length, 2, 'cancelled/paid excluded');
assert.strictEqual(dl[0].name, 'Ramesh', 'overdue first');
assert.strictEqual(dl[0].pending, 900, '550+350 grouped');
assert.strictEqual(dl[0].dueDate, '2026-12-25', 'earliest due');
assert.strictEqual(dl[0].state, 'overdue');
assert.strictEqual(dl[0].daysOverdue, 5);
assert.strictEqual(dl[1].state, 'upcoming');
assert.strictEqual(DD.dueList(dueOrders, duePays, '2026-12-25', 2)[0].state, 'due-today');
assert.ok(DD.renderTemplate(DD.DEFAULT_TEMPLATES.find((t) => t.id === 't-reminder').text,
  { name: 'Ramesh', amount: 900, due: '2026-12-25', paylink: 'upi://x' }).includes('₹900'));
assert.ok(DD.renderTemplate(DD.DEFAULT_TEMPLATES.find((t) => t.id === 't-reminder').text,
  { name: 'Ramesh', amount: 900, due: '2026-12-25', paylink: 'upi://x' }).includes('2026-12-25'));

// 2. Ek-tap repeat order
const draft = DD.repeatOrderDraft({ id: 'x', customer: 'Ramesh', phone: '9876543210', item: 'Saree', qty: 2, rate: 850, amount: 1700, payment: 'Paid', status: 'Paid', billNo: 9, createdAt: '2026-12-20T10:00:00Z', deliveryDate: '2026-12-22', productId: 'p1' });
assert.strictEqual(draft.amount, 1700);
assert.strictEqual(draft.payment, 'COD', 'repeat starts unpaid');
assert.strictEqual(draft.status, 'Pending');
assert.ok(!('id' in draft) && !('billNo' in draft) && !('createdAt' in draft), 'no id/bill carried');
assert.strictEqual(draft.deliveryDate, '');
assert.strictEqual(DD.repeatOrderDraft(null), null);
assert.strictEqual(DD.lastOrderFor(dueOrders, 'ramesh').id, 'd2');
assert.strictEqual(DD.lastOrderFor(dueOrders, 'Nobody'), null);

// 3. Din ka hisaab
const dayOrders = [
  { id: 'a1', customer: 'Ramesh', item: 'Saree', qty: 2, rate: 850, amount: 1700, status: 'Partial', createdAt: '2026-12-30T09:00:00Z' },
  { id: 'a2', customer: 'Sunita', item: 'Kurti', qty: 1, rate: 700, amount: 700, status: 'Pending', createdAt: '2026-12-30T10:00:00Z' },
  { id: 'a3', customer: 'Aman', item: 'Saree', qty: 1, rate: 800, amount: 800, status: 'Cancelled', createdAt: '2026-12-30T11:00:00Z' },
  { id: 'a4', customer: 'Meena', item: 'Suit', qty: 1, rate: 500, amount: 500, payment: 'Paid', status: 'Paid', createdAt: '2026-12-30T12:00:00Z' },
  { id: 'a5', customer: 'Old', item: 'Dupatta', qty: 1, rate: 350, amount: 350, status: 'Pending', createdAt: '2026-12-20T10:00:00Z' },
];
const dayPays = [
  { id: 'q1', orderId: 'a1', amount: 1000, mode: 'Cash', date: '2026-12-30' },
  { id: 'q2', orderId: 'a1', amount: 200, mode: 'UPI', date: '2026-12-30' },
  { id: 'q3', orderId: 'a5', amount: 350, mode: 'UPI', date: '2026-12-29' },
];
const ds = DD.dailySummary(dayOrders, dayPays, '2026-12-30');
assert.strictEqual(ds.ordersToday, 3, 'cancelled excluded');
assert.strictEqual(ds.salesToday, 2900);
assert.strictEqual(ds.cashToday, 1000);
assert.strictEqual(ds.upiToday, 700, '200 ledger + 500 legacy Paid assumed UPI');
assert.strictEqual(ds.assumedUpi, 500);
assert.strictEqual(ds.udhaarToday, 1200, '500 (a1) + 700 (a2)');
assert.strictEqual(ds.pendingTotal, 1200, 'a5 settled by ledger');
assert.strictEqual(ds.topItem.item, 'Saree');
assert.strictEqual(ds.topItem.qty, 2);
const dsText = DD.dailySummaryText(ds, 'Sharma Store');
assert.ok(dsText.includes('Sharma Store') && dsText.includes('₹2,900') && dsText.includes('Saree'));
assert.strictEqual(DD.dailySummary([], [], '2026-12-30').topItem, null);

// 4. Customer-wise last rate
const rateOrders = [
  { customer: 'Ramesh', item: 'Saree', qty: 1, rate: 850, amount: 850, status: 'Paid', createdAt: '2026-12-10T10:00:00Z' },
  { customer: 'Ramesh', item: 'saree', qty: 1, rate: 800, amount: 800, status: 'Paid', createdAt: '2026-12-20T10:00:00Z' },
  { customer: 'Sunita', item: 'Saree', qty: 1, rate: 950, amount: 950, status: 'Paid', createdAt: '2026-12-25T10:00:00Z' },
  { customer: 'Ramesh', item: 'Saree', qty: 1, rate: 1, amount: 1, status: 'Cancelled', createdAt: '2026-12-28T10:00:00Z' },
];
assert.strictEqual(DD.lastRateFor(rateOrders, 'ramesh', 'Saree').rate, 800, 'latest non-cancelled, case-insensitive');
assert.strictEqual(DD.lastRateFor(rateOrders, 'Ramesh', 'Kurti'), null);
assert.strictEqual(DD.lastRateFor(rateOrders, '', 'Saree'), null);

// 5. Low stock + kharid list (per-product threshold)
const stockProds = [
  { id: 's1', name: 'Atta', price: 450, stock: 2, unit: 'packet' },
  { id: 's2', name: 'Cheeni', price: 45, stock: 8, unit: 'kg', lowStock: 10 },
  { id: 's3', name: 'Chawal', price: 60, stock: 50, unit: 'kg' },
  { id: 's4', name: 'Namak', price: 20, stock: null },
];
const low = DD.lowStockList(stockProds, 5);
assert.deepStrictEqual(low.map((p) => p.id), ['s1', 's2'], 'per-product threshold honoured, null stock skipped');
assert.strictEqual(low[0].suggestedQty, 8, 'refill to 2x threshold: 10-2');
assert.strictEqual(low[1].suggestedQty, 12, '20-8');
assert.deepStrictEqual(DD.lowStock(stockProds, 5).map((p) => p.id), ['s1', 's2']);
const kharid = DD.purchaseListText(low, 'Sharma Store', { s1: 20 });
assert.ok(kharid.includes('Atta — 20 packet'), 'override qty used');
assert.ok(kharid.includes('Cheeni — 12 kg'));
assert.ok(DD.purchaseListText([], 'X').includes('Sab stock theek hai'));

// migration safety: old backup (no dueDate/lowStock) restores unchanged
const oldBk = DD.validateBackup({ app: 'DukaanDost',
  orders: [{ customer: 'Ramesh', item: 'Saree', amount: 850, status: 'Pending', createdAt: '2026-12-20T10:00:00Z' }],
  products: [{ id: 'p', name: 'Atta', price: 450, stock: 2 }], settings: { billNext: 3 } }, 3);
assert.strictEqual(oldBk.ok, true);
assert.strictEqual(oldBk.data.orders[0].dueDate, '');
assert.strictEqual(DD.dueList(oldBk.data.orders, [], '2026-12-30', 2)[0].state, 'overdue', 'old orders get computed due');
console.log('V0.4 UNIT TESTS PASS');

// ---------- v0.5.0: Munafa, pipeline, estimate, follow-up, return ----------
const prods5 = [
  { id: 'p1', name: 'Saree', price: 850, costRate: 550, stock: 10 },
  { id: 'p2', name: 'Kurti', price: 700, stock: 5 }, // cost nahi dala
];
const orders5 = [
  { id: 'o1', customer: 'Ramesh', item: 'Saree', qty: 2, rate: 850, amount: 1700, productId: 'p1', status: 'Paid', createdAt: '2026-12-31T10:00:00Z' },
  { id: 'o2', customer: 'Sunita', item: 'kurti', qty: 1, rate: 700, amount: 700, status: 'Pending', createdAt: '2026-12-31T11:00:00Z' },
  { id: 'o3', customer: 'Aman', item: 'Saree', qty: 1, rate: 850, amount: 850, productId: 'p1', status: 'Cancelled', createdAt: '2026-12-31T12:00:00Z' },
  { id: 'o4', customer: 'Meena', item: 'Saree', qty: 1, rate: 850, amount: 850, productId: 'p1', status: 'Paid', createdAt: '2026-12-15T10:00:00Z' },
];
const exp5 = [
  { id: 'e1', date: '2026-12-31', category: 'Delivery', amount: 200 },
  { id: 'e2', date: '2026-12-31', category: 'Packing', amount: 100 },
  { id: 'e3', date: '2026-12-10', category: 'Rent', amount: 5000 },
];
const mun = DD.munafaSummary(orders5, prods5, exp5, '2026-12-31', '2026-12-31');
assert.strictEqual(mun.sales, 2400, 'cancelled + purana din bahar');
assert.strictEqual(mun.cost, 1100, '2 x 550, kurti cost unknown');
assert.strictEqual(mun.kharcha, 300);
assert.strictEqual(mun.munafa, 1000, '2400-1100-300');
assert.strictEqual(mun.unknownCostOrders, 1);
assert.strictEqual(mun.unknownCostSales, 700);
assert.strictEqual(mun.byCategory.Delivery, 200);
const munMonth = DD.munafaSummary(orders5, prods5, exp5, '2026-12-01', '2026-12-31');
assert.strictEqual(munMonth.sales, 3250);
assert.strictEqual(munMonth.kharcha, 5300);
assert.strictEqual(munMonth.munafa, 3250 - 1650 - 5300, 'mahine ka munafa negative bhi sahi');
assert.strictEqual(DD.munafaSummary([], [], [], '2026-12-31', '2026-12-31').munafa, 0);

// pipeline + delivery
assert.strictEqual(DD.nextStage('New'), 'Packed');
assert.strictEqual(DD.nextStage('Shipped'), 'Delivered');
assert.strictEqual(DD.nextStage('Delivered'), 'Delivered');
assert.strictEqual(DD.normalizeOrder({ status: 'Delivered', amount: 100 }).stage, 'Delivered', 'purana Delivered stage ban gaya');
assert.strictEqual(DD.normalizeOrder({ status: 'Pending', amount: 100 }).stage, 'New');
assert.strictEqual(DD.normalizeOrder({ status: 'Pending', stage: 'Packed', amount: 100 }).stage, 'Packed');
const del = DD.deliveryList([
  { id: 'd1', customer: 'A', item: 'Saree', amount: 850, status: 'Pending', stage: 'Packed', deliveryDate: '2026-12-29' },
  { id: 'd2', customer: 'B', item: 'Kurti', amount: 700, status: 'Pending', stage: 'New', deliveryDate: '2026-12-31' },
  { id: 'd3', customer: 'C', item: 'Suit', amount: 900, status: 'Pending', stage: 'New', deliveryDate: '2027-01-02' },
  { id: 'd4', customer: 'D', item: 'Suit', amount: 900, status: 'Paid', stage: 'Delivered', deliveryDate: '2026-12-30' },
  { id: 'd5', customer: 'E', item: 'Suit', amount: 900, status: 'Cancelled', stage: 'New', deliveryDate: '2026-12-30' },
  { id: 'd6', customer: 'F', item: 'Suit', amount: 900, status: 'Pending', stage: 'New', deliveryDate: '' },
], '2026-12-31');
assert.deepStrictEqual(del.late.map((o) => o.id), ['d1']);
assert.strictEqual(del.late[0].daysLate, 2);
assert.deepStrictEqual(del.today.map((o) => o.id), ['d2']);
assert.deepStrictEqual(del.upcoming.map((o) => o.id), ['d3']);
const stageMsg = DD.stageMessage({ customer: 'Ramesh', item: 'Saree', stage: 'Shipped', deliveryDate: '2027-01-01', amount: 850 }, 'Sharma Store');
assert.ok(stageMsg.includes('Ramesh') && stageMsg.includes('nikal gaya') && stageMsg.includes('2027-01-01'));

// estimate PDF: tax invoice nahi, validity hai
const estPdf = DD.buildInvoicePdf({
  docType: 'estimate', validityDays: 7, validTill: '2027-01-07',
  shopName: 'Sharma Store', date: '2026-12-31', customer: 'Ramesh',
  items: [{ name: 'Saree', qty: 2, rate: 850 }], total: 1700, gstRate: 5,
  upi: 'sharma@okhdfcbank', qrModules: null,
});
const estText = Buffer.from(estPdf).toString('latin1');
assert.ok(estText.startsWith('%PDF'), 'estimate PDF banta hai');
assert.ok(estText.includes('ESTIMATE / QUOTATION'));
assert.ok(estText.includes('tax invoice nahi'));
assert.ok(estText.includes('2027-01-07'));
assert.ok(!estText.includes('CGST'), 'estimate me GST breakup nahi');

// follow-up segmentation
const fuOrders = [
  ...Array.from({ length: 5 }, (_, i) => ({ id: 'v' + i, customer: 'VipWala', item: 'Saree', qty: 1, rate: 850, amount: 850, status: 'Paid', payment: 'Paid', createdAt: '2026-12-2' + i + 'T10:00:00Z' })),
  { id: 'i1', customer: 'Purana', item: 'Kurti', qty: 1, rate: 700, amount: 700, status: 'Paid', payment: 'Paid', createdAt: '2026-11-15T10:00:00Z' },
  { id: 'r1', customer: 'Risky', item: 'Suit', qty: 1, rate: 2000, amount: 2000, status: 'Pending', dueDate: '2026-12-20', createdAt: '2026-12-10T10:00:00Z' },
  { id: 'n1', customer: 'Naya', item: 'T-shirt', qty: 1, rate: 333, amount: 333, status: 'Paid', payment: 'Paid', createdAt: '2026-12-30T10:00:00Z' },
];
const fu = DD.followUpList(fuOrders, [], { purana: { tag: 'VIP', address: 'MG Road', pincode: '110001' } }, '2026-12-31', 2);
assert.ok(fu.vip.some((c) => c.name === 'VipWala'), '5 order = VIP');
assert.ok(fu.vip.some((c) => c.name === 'Purana'), 'tag VIP');
assert.ok(fu.inactive30.some((c) => c.name === 'Purana' && c.daysSince === 46));
assert.ok(fu.risky.some((c) => c.name === 'Risky' && c.overdueDays === 11 && c.pending === 2000));
assert.ok(!fu.inactive30.some((c) => c.name === 'Naya'));
assert.strictEqual(DD.customerMetaFor({ purana: { address: 'MG Road', pincode: '110001', tag: 'VIP' } }, 'Purana').pincode, '110001');
assert.ok(DD.followUpMessage({ name: 'Risky', pending: 2000 }, 'Sharma Store', 'risky').includes('₹2,000'));
assert.ok(DD.followUpMessage({ name: 'Purana' }, 'Sharma Store', 'inactive').includes('Purana'));

// return/exchange: stock + hisaab + refund
const retOrder = { id: 'x1', customer: 'Ramesh', item: 'Saree', qty: 2, rate: 850, amount: 1700, productId: 'p1', status: 'Partial', createdAt: '2026-12-30T10:00:00Z' };
const retPays = [{ id: 'rp1', orderId: 'x1', customer: 'Ramesh', amount: 1000, mode: 'UPI', date: '2026-12-30' }];
const ret1 = DD.applyReturn(retOrder, retPays, prods5, { qty: 1, date: '2026-12-31' });
assert.strictEqual(ret1.ok, true);
assert.strictEqual(ret1.order.amount, 850);
assert.strictEqual(ret1.order.qty, 1);
assert.strictEqual(ret1.balance, 0, '1000 mila, 850 ka order, 150 refund ke baad clear');
assert.strictEqual(ret1.refund, 150);
assert.strictEqual(ret1.products.find((p) => p.id === 'p1').stock, 11, 'stock wapas');
assert.strictEqual(DD.paidAmount(ret1.order, ret1.payments), 850, 'khata net sahi');
const ret2 = DD.applyReturn(retOrder, [], prods5, { qty: 1, date: '2026-12-31' });
assert.strictEqual(ret2.balance, 850, 'bina payment return: baki aadha');
assert.strictEqual(ret2.refund, 0);
const retFull = DD.applyReturn(retOrder, retPays, prods5, { qty: 5, date: '2026-12-31' });
assert.strictEqual(retFull.order.qty, 0, 'qty order se zyada nahi');
assert.strictEqual(retFull.order.amount, 0);
assert.strictEqual(retFull.refund, 1000);
assert.strictEqual(DD.normalizeOrder(retFull.order).amount, 0, 'full return reload par amount wapas nahi banta');
assert.strictEqual(DD.applyReturn(retOrder, [], prods5, { qty: 0 }).ok, false);

// backup v0.5 fields + purana backup migration
const bk5 = DD.makeBackup({ orders: [], payments: [], products: [], templates: [],
  expenses: exp5, customerMeta: { ramesh: { address: 'MG Road', pincode: '110001', tag: 'VIP' } }, settings: {} });
assert.strictEqual(bk5.expenses.length, 3);
const bk5v = DD.validateBackup(bk5, 1);
assert.strictEqual(bk5v.ok, true);
assert.strictEqual(bk5v.data.expenses.length, 3);
assert.strictEqual(bk5v.data.customerMeta.ramesh.tag, 'VIP');
const bkOld = DD.validateBackup({ app: 'DukaanDost', orders: [], settings: {} }, 1);
assert.strictEqual(bkOld.ok, true, 'purana backup (bina expenses) restore hota hai');
assert.deepStrictEqual(bkOld.data.expenses, []);
assert.deepStrictEqual(bkOld.data.customerMeta, {});
console.log('V0.5 UNIT TESTS PASS');
