'use strict';
(async () => {
  const { orders, payments, products, settings } = await DD.loadState();
  const t = DD.totals(orders, DD.todayISO(), payments);
  const dueNow = DD.dueList(orders, payments, DD.todayISO(), settings.reminderDays)
    .filter((c) => c.state !== 'upcoming');
  if (dueNow.length) {
    const el = document.getElementById('dueNow');
    el.hidden = false;
    el.textContent = `💸 Paisa Vasool: ${dueNow.length} customer ka udhaar due hai (${DD.formatINR(dueNow.reduce((sum, c) => sum + c.pending, 0))})`;
  }
  const low = DD.lowStock(products, settings.lowStockThreshold);
  if (low.length) {
    const el = document.getElementById('lowStock');
    el.hidden = false;
    el.textContent = `⚠️ Low stock: ${low.length} product kam bache hain (${low.slice(0,3).map(p=>p.name).join(', ')})`;
  }
  document.getElementById('shopName').textContent = settings.shopName || 'Meri Dukaan';
  document.getElementById('todaySale').textContent = DD.formatINR(t.todaySale);
  document.getElementById('pending').textContent = DD.formatINR(t.pendingTotal);
  document.getElementById('pendingCount').textContent = t.pendingCount ? `${t.pendingCount} order` : '';
  document.getElementById('deliveries').textContent = t.deliveriesToday;
  document.getElementById('openDash').onclick = () =>
    chrome.tabs.create({ url: chrome.runtime.getURL('app.html') });
  document.getElementById('openWa').onclick = () =>
    chrome.tabs.create({ url: 'https://web.whatsapp.com/' });
})();
