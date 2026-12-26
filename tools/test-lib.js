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
