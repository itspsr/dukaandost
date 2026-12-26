// Real-Chrome smoke test. Usage: node smoke-test.mjs <chrome-binary>
// Requires puppeteer-core resolvable (run from .scratch with NODE_PATH or copy).
import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ext = path.join(root, 'extension');
const chromeBin = process.argv[2];
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };

const browser = await puppeteer.launch({
  executablePath: chromeBin, headless: true,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--no-sandbox'],
});
try {
  const sw = await browser.waitForTarget(t => t.type() === 'service_worker', { timeout: 15000 });
  const extId = new URL(sw.url()).host;
  check('extension loads, service worker up', !!extId, extId);

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`chrome-extension://${extId}/app.html`, { waitUntil: 'networkidle0' });
  check('dashboard loads', await page.$eval('h1', e => e.textContent) === 'DukaanDost');

  // demo seed
  await page.click('[data-tab="settings"]'); await page.click('#seedDemo');
  await page.click('[data-tab="orders"]');
  await new Promise(r => setTimeout(r, 300));
  let rows = await page.$$eval('#ordersTable tbody tr', els => els.length);
  check('demo seed adds 4 orders', rows === 4, `rows=${rows}`);
  const pendingTxt = await page.$eval('#cPending', e => e.textContent);
  check('pending total card (balance after partial)', pendingTxt.includes('1,899'), pendingTxt);

  // add order via form
  await page.type('#aCustomer', 'Priya Sharma'); await page.type('#aItem', 'Handbag');
  await page.type('#aRate', '650'); await page.click('#addForm button[type="submit"]');
  await new Promise(r => setTimeout(r, 300));
  rows = await page.$$eval('#ordersTable tbody tr', els => els.length);
  check('add order via form', rows === 5, `rows=${rows}`);

  // status change first row -> Paid
  await page.evaluate(() => {
    const sel = document.querySelector('#ordersTable [data-status]');
    sel.value = 'Paid'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await new Promise(r => setTimeout(r, 300));
  const pendRows = await page.evaluate(() => document.querySelectorAll('#pendingTable tbody tr').length);
  check('pending list updates after Paid', pendRows === 3, `pending=${pendRows}`);

  // CSV export gated on free
  await page.click('#exportCsv');
  await new Promise(r => setTimeout(r, 300));
  const gateMsg = await page.$eval('#orderMsg', e => e.textContent);
  check('CSV export Pro-gated (free)', /Pro/.test(gateMsg), gateMsg.slice(0, 60));

  // free limit: seed to 20 this month, 21st blocked
  await page.evaluate(async () => {
    const s = await chrome.storage.local.get('dd_orders');
    const orders = s.dd_orders || [];
    while (orders.length < 20) orders.push({ id: 'x' + orders.length, customer: 'Filler', item: 'Item', amount: 10, payment: 'COD', status: 'Pending', createdAt: new Date().toISOString() });
    await chrome.storage.local.set({ dd_orders: orders });
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.type('#aCustomer', 'Extra'); await page.type('#aItem', 'Thing'); await page.type('#aRate', '100');
  await page.click('#addForm button[type="submit"]');
  await new Promise(r => setTimeout(r, 300));
  const limitMsg = await page.$eval('#orderMsg', e => e.textContent);
  check('21st order blocked on free', /20 order/.test(limitMsg), limitMsg.slice(0, 60));

  // fake Pro license -> unlimited + CSV content
  await page.evaluate(async () => {
    await chrome.storage.local.set({ dd_license: { key: 'TEST', instanceId: 'test-inst', lastValidated: Date.now() } });
    window.__csv = null;
    const orig = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { blob.text().then(t => { window.__csv = t; }); return orig(blob); };
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    window.__csv = null;
    const orig = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { blob.text().then(t => { window.__csv = t; }); return orig(blob); };
  });
  check('Pro badge after fake license', (await page.$eval('#planBadge', e => e.textContent)).includes('Pro'));
  await page.type('#aCustomer', 'Extra'); await page.type('#aItem', 'Thing'); await page.type('#aRate', '100');
  await page.click('#addForm button[type="submit"]');
  await new Promise(r => setTimeout(r, 300));
  rows = await page.$$eval('#ordersTable tbody tr', els => els.length);
  check('21st order allowed on Pro', rows === 21, `rows=${rows}`);
  await page.click('#exportCsv');
  await new Promise(r => setTimeout(r, 500));
  const csv = await page.evaluate(() => window.__csv);
  check('CSV export content (header+rows; BOM unit-tested)', !!csv && csv.includes('Customer') && csv.includes('Priya Sharma'));

  // template edit
  await page.click('[data-tab="templates"]');
  await page.evaluate(() => {
    document.querySelector('[data-tpl-title="0"]').value = 'Meri price list';
    document.querySelector('[data-tpl-save="0"]').click();
  });
  await new Promise(r => setTimeout(r, 300));
  const tplMsg = await page.$eval('#templateMsg', e => e.textContent);
  check('template edit saves', /save/.test(tplMsg), tplMsg);

  // settings save (UPI)
  await page.click('[data-tab="settings"]');
  await page.evaluate(() => { document.querySelector('#sUpi').value = 'dukaan@okhdfc'; document.querySelector('#sShop').value = 'Sharma Store'; });
  await page.click('#saveSettings');
  await new Promise(r => setTimeout(r, 300));
  check('settings save', /save/.test(await page.$eval('#settingsMsg', e => e.textContent)));

  await page.click('[data-tab="orders"]');
  await page.screenshot({ path: path.join(root, 'store/ui-dashboard.png') });
  check('dashboard zero console errors', errors.length === 0, errors.join(' | ').slice(0, 200));


  // ---- v0.2 flows (still Pro) ----
  // settings: UPI + GST for bill/QR
  await page.click('[data-tab="settings"]');
  await page.evaluate(() => {
    document.querySelector('#sUpi').value = 'dukaan@okhdfc';
    document.querySelector('#sShop').value = 'Sharma Store';
    document.querySelector('#sGstin').value = '09ABCDE1234F1Z5';
    document.querySelector('#sGstRate').value = '5';
  });
  await page.click('#saveSettings');
  await new Promise(r => setTimeout(r, 300));

  // catalog: add product, quick-add order decrements stock
  await page.click('[data-tab="catalog"]');
  const prodBefore = await page.$$eval('#productsTable tbody tr', els => els.length);
  check('demo catalog seeded', prodBefore === 4, `products=${prodBefore}`);
  await page.type('#pName', 'Handbag'); await page.type('#pPrice', '650');
  await page.type('#pStock', '4');
  await page.click('#productForm button[type="submit"]');
  await new Promise(r => setTimeout(r, 300));
  const lowTxt = await page.$eval('#lowStockBanner', e => e.textContent);
  check('low-stock banner shows', /Low stock/.test(lowTxt), lowTxt.slice(0, 70));
  await page.click('[data-tab="orders"]');
  await page.evaluate(() => {
    const sel = document.querySelector('#aProduct');
    const opt = [...sel.options].find(o => o.textContent.includes('Handbag'));
    sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const filled = await page.evaluate(() => ({
    item: document.querySelector('#aItem').value,
    rate: document.querySelector('#aRate').value,
  }));
  check('catalog quick-add fills item+rate', filled.item === 'Handbag' && filled.rate === '650', JSON.stringify(filled));
  await page.type('#aCustomer', 'Catalog Buyer');
  await page.click('#addForm button[type="submit"]');
  await new Promise(r => setTimeout(r, 300));
  const stockAfter = await page.evaluate(async () => {
    const s = await chrome.storage.local.get('dd_products');
    return s.dd_products.find(p => p.name === 'Handbag').stock;
  });
  check('stock decremented on catalog order', stockAfter === 3, `stock=${stockAfter}`);

  // khata: Ramesh udhaar = 550 + 350 = 900; partial payment via modal
  await page.click('[data-tab="khata"]');
  await page.evaluate(() => {
    const sel = document.querySelector('#khataCustomer');
    sel.value = 'Ramesh Gupta'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await new Promise(r => setTimeout(r, 300));
  const udhaar = await page.$eval('#kUdhaar', e => e.textContent);
  check('khata udhaar total', udhaar.includes('900'), udhaar);
  await page.evaluate(() => document.querySelector('#khataOrders [data-pay]').click());
  await new Promise(r => setTimeout(r, 300));
  await page.evaluate(() => { document.querySelector('#payAmount').value = '350'; });
  await page.click('#paySave');
  await new Promise(r => setTimeout(r, 400));
  const udhaar2 = await page.$eval('#kUdhaar', e => e.textContent);
  check('partial payment updates khata balance', udhaar2.includes('550'), udhaar2);
  const histRows = await page.$$eval('#khataHistory tbody tr', els => els.length);
  check('payment history recorded', histRows === 2, `history=${histRows}`);

  await page.screenshot({ path: path.join(root, 'store/ui-khata.png') });
  await page.click('[data-tab="catalog"]');
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(root, 'store/ui-catalog.png') });
  // bill PDF (Pro) generated + parseable header
  await page.click('[data-tab="orders"]');
  await page.evaluate(() => document.querySelector('[data-bill]').click());
  await new Promise(r => setTimeout(r, 500));
  const billInfo = await page.evaluate(() => {
    const b = window.__lastBillPdf;
    if (!b) return null;
    return { len: b.length, head: String.fromCharCode(...b.slice(0, 8)) };
  });
  check('invoice PDF generated', !!billInfo && billInfo.head === '%PDF-1.4' && billInfo.len > 5000,
    JSON.stringify(billInfo));

  // QR modal renders canvas
  await page.evaluate(() => document.querySelector('[data-qr]').click());
  await new Promise(r => setTimeout(r, 400));
  const qrOk = await page.evaluate(() => {
    const cv = document.querySelector('#qrCanvas');
    if (!cv) return false;
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let dark = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 60) dark++;
    return dark > 1000;
  });
  check('UPI QR modal renders modules', qrOk);
  await page.click('#modalClose');

  // backup export -> wipe -> import round-trip
  const backupJson = await page.evaluate(async () => {
    const s = await chrome.storage.local.get(
      ['dd_orders','dd_payments','dd_products','dd_templates','dd_settings']);
    return JSON.stringify({ app: 'DukaanDost', version: 2,
      orders: s.dd_orders, payments: s.dd_payments, products: s.dd_products,
      templates: s.dd_templates, settings: s.dd_settings });
  });
  const ordersBefore = await page.$$eval('#ordersTable tbody tr', els => els.length);
  await page.evaluate(async () => {
    await chrome.storage.local.set({ dd_orders: [], dd_payments: [], dd_products: [] });
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.click('[data-tab="settings"]');
  page.on('dialog', d => d.accept());
  const fs = await import('fs');
  fs.writeFileSync('/tmp/dd-backup-test.json', backupJson);
  const fileInput = await page.$('#importBackupFile');
  await fileInput.uploadFile('/tmp/dd-backup-test.json');
  await new Promise(r => setTimeout(r, 600));
  const backupMsg = await page.$eval('#backupMsg', e => e.textContent);
  check('backup import restores', /Restore ho gaya/.test(backupMsg), backupMsg.slice(0, 70));
  await page.click('[data-tab="orders"]');
  const ordersAfter = await page.$$eval('#ordersTable tbody tr', els => els.length);
  check('orders restored count matches', ordersAfter === ordersBefore,
    `${ordersBefore} -> ${ordersAfter}`);

  // popup
  const pop = await browser.newPage();
  await pop.goto(`chrome-extension://${extId}/popup.html`, { waitUntil: 'networkidle0' });
  check('popup loads with stats', (await pop.$eval('#todaySale', e => e.textContent)).includes('₹'));

  // mock WhatsApp Web fixture via interception
  const wa = await browser.newPage();
  await wa.setViewport({ width: 1280, height: 900 });
  await wa.setRequestInterception(true);
  wa.on('request', req => {
    if (req.url().startsWith('https://web.whatsapp.com')) {
      req.respond({ status: 200, contentType: 'text/html', body: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
        <div id="main"><header style="background:#f0f2f5;padding:14px"><span title="Ramesh Gupta" dir="auto">Ramesh Gupta</span></header>
        <div style="height:60vh;background:#efeae2;padding:20px">chat area (mock)</div>
        <footer style="background:#f0f2f5;padding:12px;display:flex;gap:8px">
          <div contenteditable="true" data-tab="10" role="textbox" style="flex:1;background:#fff;padding:10px;border-radius:8px"></div>
          <button id="sendBtn" onclick="window.__sent=document.querySelector('[contenteditable]').textContent">Send</button>
        </footer></div></body></html>` });
    } else req.continue();
  });
  await wa.goto('https://web.whatsapp.com/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));
  const panelInfo = await wa.evaluate(() => {
    const host = document.getElementById('dukaandost-host');
    if (!host) return { found: false };
    host.shadowRoot.getElementById('dd-toggle').click();
    return { found: true };
  });
  check('content panel injects on WhatsApp Web (mock)', panelInfo.found);
  await new Promise(r => setTimeout(r, 600));
  const custTxt = await wa.evaluate(() =>
    document.getElementById('dukaandost-host').shadowRoot.getElementById('dd-customer').textContent);
  check('panel reads chat name + customer card', custTxt.includes('Ramesh Gupta'), custTxt.slice(0, 80));
  await wa.evaluate(() => {
    const root = document.getElementById('dukaandost-host').shadowRoot;
    root.querySelectorAll('.tpl')[1].click(); // UPI payment request template
  });
  await new Promise(r => setTimeout(r, 400));
  const compose = await wa.evaluate(() => document.querySelector('[contenteditable]').textContent);
  check('paylink inserted in template', compose.includes('upi://pay?pa=dukaan@okhdfc'), compose.slice(0, 120));
  // panel catalog quick-add
  const panelOrder = await wa.evaluate(async () => {
    const root = document.getElementById('dukaandost-host').shadowRoot;
    const sel = root.getElementById('dd-f-product');
    const opt = [...sel.options].find(o => o.textContent.includes('Dupatta'));
    if (!opt) return { ok: false, why: 'no catalog option: ' + sel.innerHTML.slice(0, 120) };
    sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
    const item = root.getElementById('dd-f-item').value;
    const rate = root.getElementById('dd-f-amount').value;
    root.getElementById('dd-add').click();
    await new Promise(r => setTimeout(r, 500));
    return { ok: item === 'Dupatta' && rate === '350', item, rate,
      msg: root.getElementById('dd-msg').textContent };
  });
  check('panel catalog quick-add order', panelOrder.ok && /save/.test(panelOrder.msg),
    JSON.stringify(panelOrder));
  const sent = await wa.evaluate(() => window.__sent);
  check('template inserts into compose box', compose.includes('Ramesh') && compose.includes('dukaan@okhdfc'), compose.slice(0, 90));
  check('template does NOT send', sent === undefined);
  await wa.screenshot({ path: path.join(root, 'store/ui-whatsapp-panel.png') });

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exitCode = fail ? 1 : 0;
} finally { await browser.close(); }
