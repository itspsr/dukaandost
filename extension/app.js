'use strict';
const $ = (id) => document.getElementById(id);
const num0 = (v) => Number(v) || 0;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let state = null;
const pro = () => DD.isProActive(state.license);
const TABS = ['orders', 'pending', 'khata', 'catalog', 'delivery', 'munafa', 'followup', 'customers', 'templates', 'settings'];
let munafaPeriod = 'today';

async function save() {
  try { await DD.saveState(state); }
  catch (e) {
    alert('⚠️ Data save nahi ho paya: ' + (e && e.message ? e.message : e) +
      '\nBackup export karke rakho aur storage khali karo — ye order abhi save nahi hua hai.');
    throw e;
  }
}
function requirePro(feature) {
  if (pro()) return true;
  $('orderMsg').textContent = `⭐ ${feature} Pro feature hai (₹999/year). Settings & Pro tab se upgrade karein.`;
  switchTab('settings');
  return false;
}
function switchTab(name) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  for (const n of TABS) $('tab-' + n).hidden = n !== name;
}
function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function qrModules(text) {
  const qr = qrcode(0, 'M'); // global from vendor/qrcode.js (MIT)
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}
async function copyText(text, msgEl) {
  try { await navigator.clipboard.writeText(text); if (msgEl) msgEl.textContent = '✅ Copy ho gaya — jahan chaho paste karke bhej do.'; return true; }
  catch (e) { if (msgEl) msgEl.textContent = text; return false; }
}
function openModal(html) { $('modalBody').innerHTML = html; $('modal').hidden = false; }
function closeModal() { $('modal').hidden = true; $('modalBody').innerHTML = ''; }

function render() {
  const t = DD.totals(state.orders, DD.todayISO(), state.payments);
  $('cToday').textContent = DD.formatINR(t.todaySale);
  $('cPending').textContent = DD.formatINR(t.pendingTotal);
  $('cPendingN').textContent = t.pendingCount ? `${t.pendingCount} order me udhaar baki` : '';
  $('cMonth').textContent = DD.formatINR(t.monthSale);
  $('cMonthN').textContent = pro() ? 'Pro: unlimited orders'
    : `Free: is mahine ${DD.countThisMonth(state.orders)}/${DD.FREE_ORDERS_PER_MONTH} order`;
  const grace = DD.overFreeLimit(state.orders, pro());
  $('graceBanner').hidden = !grace;
  if (grace) $('graceBanner').textContent =
    `⚠️ Free limit (${DD.FREE_ORDERS_PER_MONTH} order/mahina) paar ho gayi hai. Order ab bhi save honge — hisaab kabhi nahi rukega — lekin Bill PDF, QR, reminder aur export Pro me milenge. ⭐ Pro ₹999/year, Settings & Pro tab dekhein.`;
  $('cDelivery').textContent = t.deliveriesToday;
  $('shopLine').textContent = `${state.settings.shopName || 'Meri Dukaan'} · order book & hisaab — sab data isi computer par`;
  const badge = $('planBadge');
  badge.textContent = pro() ? '⭐ Pro plan' : 'Free plan';
  badge.classList.toggle('pro-on', pro());
  $('proActive').hidden = !DD.isProLicense(state.license);
  $('proBox').hidden = pro();
  $('backupBanner').hidden = !DD.backupDue(state.settings, state.orders);
  DD.storageBytes().then((bytes) => {
    const el = $('storageBanner');
    if (!el) return;
    const warn = bytes !== null && bytes > 8 * 1024 * 1024;
    el.hidden = !warn;
    if (warn) el.textContent = `⚠️ Storage ${(bytes / 1048576).toFixed(1)} MB / ~10 MB bhar gaya hai. Backup export karo, purane order archive karo — warna naye order save hona band ho sakte hain.`;
  });
  const low = DD.lowStock(state.products, state.settings.lowStockThreshold);
  $('lowStockBanner').hidden = !low.length;
  if (low.length) {
    $('lowStockBanner').textContent = `⚠️ Low stock: ${low.map((p) => `${p.name} (${p.stock} bache)`).join(', ')}`;
  }
  renderDaily();
  const due = DD.dueList(state.orders, state.payments, DD.todayISO(), state.settings.reminderDays);
  const overdue = due.filter((c) => c.state !== 'upcoming');
  if (overdue.length) {
    $('cPendingN').textContent += ` · 💸 ${overdue.length} customer ka udhaar due/overdue hai (Paisa Vasool tab)`;
  }
  renderOrders(); renderPending(); renderKhata(); renderCatalog();
  renderDelivery(); renderMunafa(); renderFollowup();
  renderCustomers(); renderTemplates(); renderSettings();
}
function renderDaily() {
  const d = DD.dailySummary(state.orders, state.payments, DD.todayISO());
  $('dOrders').textContent = d.ordersToday;
  $('dSales').textContent = DD.formatINR(d.salesToday);
  $('dCash').textContent = DD.formatINR(d.cashToday);
  $('dUpi').textContent = DD.formatINR(d.upiToday);
  $('dUdhaar').textContent = DD.formatINR(d.udhaarToday);
  $('dTop').textContent = d.topItem ? `${d.topItem.item} (${d.topItem.qty})` : '—';
}
function stageSelect(o) {
  return `<select data-stage="${o.id}" title="Order stage">` + DD.STAGES.map((s) =>
    `<option ${s === o.stage ? 'selected' : ''}>${s}</option>`).join('') + '</select>';
}
function statusSelect(o) {
  return `<select data-status="${o.id}">` + DD.STATUSES.map((s) =>
    `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('') + '</select>';
}
function orderRow(o) {
  return `<tr>
    <td>${(o.createdAt || '').slice(0, 10)}</td>
    <td><b>${esc(o.customer)}</b>${o.demo ? ' <small>(demo)</small>' : ''}${o.phone ? `<br><small>${esc(o.phone)}</small>` : ''}</td>
    <td>${esc(o.item)}${o.qty > 1 ? ` <small>× ${o.qty}</small>` : ''}${o.note ? `<br><small>${esc(o.note)}</small>` : ''}</td>
    <td>${DD.formatINR(o.amount)}</td>
    <td>${o.balance > 0 ? `<span class="low">${DD.formatINR(o.balance)}</span>` : '—'}</td>
    <td>${esc(o.payment)}</td>
    <td><span class="st st-${o.status}">${o.status}</span> ${statusSelect(o)}<br>${stageSelect(o)}</td>
    <td>${esc(o.deliveryDate || '—')}</td>
    <td><div class="rowbtns">
      <button data-bill="${o.id}" title="Bill PDF (Pro)">🧾 Bill</button>
      <button data-estimate="${o.id}" title="Quotation/Estimate PDF (Pro)">📄 Estimate</button>
      <button data-return="${o.id}" title="Return / exchange entry">↩️ Return</button>
      <button data-qr="${o.id}" title="UPI QR dikhao (Pro)">📲 QR</button>
      <button data-pay="${o.id}" title="Payment add karo (khata)">💰 Payment</button>
      <button data-repeat="${o.id}" title="Ye order dobara (ek tap)">🔁 Repeat</button>
      <button class="del" data-del="${o.id}" title="Hatao">🗑</button>
    </div></td></tr>`;
}
function renderOrders() {
  const q = $('search').value.trim().toLowerCase();
  const sf = $('statusFilter').value;
  const rows = [...state.orders].reverse()
    .map((o) => DD.withBalance(o, state.payments))
    .filter((o) => (!sf || o.status === sf) &&
      (!q || (o.customer + ' ' + o.item).toLowerCase().includes(q)));
  $('ordersTable').querySelector('tbody').innerHTML = rows.map(orderRow).join('');
  $('emptyOrders').hidden = state.orders.length > 0;
  // catalog quick-add options
  const sel = $('aProduct');
  const cur = sel.value;
  sel.innerHTML = '<option value="">🏷️ Catalog se…</option>' + state.products.map((p) =>
    `<option value="${p.id}">${esc(p.name)} — ${DD.formatINR(p.price)}${p.stock !== null && p.stock !== undefined && p.stock !== '' ? ` (stock ${p.stock})` : ''}</option>`).join('');
  sel.value = cur;
  bindOrderActions();
}
function renderPending() {
  const today = DD.todayISO();
  $('dueDaysNote').textContent = state.settings.reminderDays || 2;
  const due = DD.dueList(state.orders, state.payments, today, state.settings.reminderDays);
  $('dueTable').querySelector('tbody').innerHTML = due.map((c) => {
    const halat = c.state === 'overdue'
      ? `<span class="low">🔴 ${c.daysOverdue} din overdue</span>`
      : c.state === 'due-today' ? '🟠 Aaj due hai' : '🟢 Abhi samay hai';
    return `<tr><td><b>${esc(c.name)}</b><br><small>${c.orders} order</small></td>
      <td><span class="low">${DD.formatINR(c.pending)}</span></td>
      <td>${esc(c.dueDate || '—')}</td><td>${halat}</td>
      <td><button data-reminder="${esc(c.name)}">📋 Reminder copy karo</button></td></tr>`;
  }).join('');
  document.querySelectorAll('[data-reminder]').forEach((b) => b.onclick = () => {
    const c = due.find((x) => x.name === b.dataset.reminder);
    if (!c) return;
    const tpl = state.templates.find((t) => t.id === 't-reminder') || state.templates[0];
    const paylink = DD.buildUpiLink({ upi: state.settings.upi, shopName: state.settings.shopName,
      amount: c.pending, note: `Udhaar ${state.settings.shopName}` });
    const text = DD.renderTemplate(tpl ? tpl.text : '', {
      name: c.name, shop: state.settings.shopName, amount: c.pending,
      due: c.dueDate || '{due}', item: c.items[0] || '', upi: state.settings.upi || '{upi}',
      paylink: paylink || '{paylink}' });
    copyText(text, $('dueMsg'));
  });
  const rows = DD.pendingOrders(state.orders, today, state.payments);
  $('pendingTable').querySelector('tbody').innerHTML = rows.map((o) => `<tr>
    <td><b>${esc(o.customer)}</b></td><td>${esc(o.item)}</td>
    <td>${DD.formatINR(o.amount)}</td><td><span class="low">${DD.formatINR(o.balance)}</span></td>
    <td>${o.daysPending} din</td>
    <td><input type="date" data-due="${o.id}" value="${esc(o.dueDate || '')}"></td>
    <td>${statusSelect(o)}</td></tr>`).join('');
  $('emptyPending').hidden = rows.length > 0;
  document.querySelectorAll('[data-due]').forEach((inp) => inp.onchange = async () => {
    const o = state.orders.find((x) => x.id === inp.dataset.due);
    if (!o) return;
    o.dueDate = inp.value || '';
    await save(); render();
    $('dueMsg').textContent = inp.value ? `✅ Due date ${inp.value} set ho gayi.` : 'Due date hata di.';
  });
  bindOrderActions();
}
function renderKhata() {
  const custs = DD.customers(state.orders, state.payments);
  const sel = $('khataCustomer');
  const cur = sel.value;
  sel.innerHTML = '<option value="">👤 Customer chuno…</option>' +
    custs.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}${c.pending ? ` — udhaar ${DD.formatINR(c.pending)}` : ''}</option>`).join('');
  if (cur && custs.some((c) => c.name === cur)) sel.value = cur;
  const name = sel.value;
  $('khataBody').hidden = !name;
  $('emptyKhata').hidden = !!name;
  if (!name) { $('khataSummary').textContent = ''; return; }
  const k = DD.khataFor(state.orders, state.payments, name);
  $('kTotal').textContent = DD.formatINR(k.totalBought);
  $('kPaid').textContent = DD.formatINR(k.totalPaid);
  $('kUdhaar').textContent = DD.formatINR(k.totalUdhaar);
  $('khataSummary').textContent = k.totalUdhaar > 0
    ? `${name} ka ${DD.formatINR(k.totalUdhaar)} udhaar baki hai` : `${name} ka hisaab clear hai ✅`;
  $('khataOrders').querySelector('tbody').innerHTML = [...k.orders].reverse().map((o) => `<tr>
    <td>${(o.createdAt || '').slice(0, 10)}</td><td>${esc(o.item)}</td>
    <td>${DD.formatINR(o.amount)}</td><td>${DD.formatINR(o.paidAmount)}</td>
    <td>${o.balance > 0 ? `<span class="low">${DD.formatINR(o.balance)}</span>` : '—'}</td>
    <td><span class="st st-${o.status}">${o.status}</span></td>
    <td>${o.balance > 0 ? `<button data-pay="${o.id}">💰 Payment add karo</button>` : ''}</td></tr>`).join('');
  $('khataHistory').querySelector('tbody').innerHTML = k.history.map((p) => `<tr>
    <td>${esc((p.date || '').slice(0, 10))}</td><td>${DD.formatINR(p.amount)}</td>
    <td>${esc(p.mode || '')}</td><td>${esc(p.note || '')}</td></tr>`).join('');
  $('emptyKhataHistory').hidden = k.history.length > 0;
  bindOrderActions();
}
function renderCatalog() {
  const thr = Number(state.settings.lowStockThreshold) || 5;
  $('productsTable').querySelector('tbody').innerHTML = state.products.map((p) => {
    const hasStock = p.stock !== null && p.stock !== undefined && p.stock !== '';
    const pThr = p.lowStock !== null && p.lowStock !== undefined && p.lowStock !== '' ? Number(p.lowStock) : thr;
    const low = hasStock && Number(p.stock) <= pThr;
    return `<tr><td><b>${esc(p.name)}</b>${p.demo ? ' <small>(demo)</small>' : ''}</td>
      <td>${DD.formatINR(p.price)}${p.unit ? ` <small>/ ${esc(p.unit)}</small>` : ''}</td>
      <td>${num0(p.costRate) > 0 ? DD.formatINR(p.costRate) : '<small>nahi dala</small>'}</td>
      <td>${hasStock ? `<span class="${low ? 'low' : ''}">${p.stock}${low ? ' ⚠️ kam hai' : ''}</span>` : '—'}</td>
      <td>${p.lowStock !== null && p.lowStock !== undefined && p.lowStock !== '' ? p.lowStock : thr + ' (default)'}</td>
      <td><button class="del" data-del-product="${p.id}" title="Hatao">🗑</button></td></tr>`;
  }).join('');
  $('emptyProducts').hidden = state.products.length > 0;
  const lowList = DD.lowStockList(state.products, thr);
  $('kharidList').innerHTML = lowList.length ? lowList.map((p) =>
    `<div class="tpl"><b>${esc(p.name)}</b> — stock ${p.stock}${p.unit ? ' ' + esc(p.unit) : ''} bacha hai.
     Mangana hai: <input type="number" min="1" step="any" value="${p.suggestedQty}" data-kharid-qty="${p.id}" style="width:80px;display:inline-block"> ${esc(p.unit || '')}</div>`).join('')
    : '<p class="empty">Sab stock theek hai ✅</p>';
  document.querySelectorAll('[data-del-product]').forEach((b) => b.onclick = async () => {
    state.products = state.products.filter((x) => x.id !== b.dataset.delProduct);
    await save(); render();
  });
}
function renderCustomers() {
  const rows = DD.customers(state.orders, state.payments);
  $('customersTable').querySelector('tbody').innerHTML = rows.map((c) => {
    const m = DD.customerMetaFor(state.customerMeta, c.name);
    return `<tr>
    <td><b>${esc(c.name)}</b></td><td>${esc((c.phones || []).join(', ') || '—')}</td>
    <td><input data-meta-address="${esc(c.name)}" placeholder="Address" value="${esc(m.address)}" style="min-width:140px">
      <input data-meta-pincode="${esc(c.name)}" placeholder="Pincode" value="${esc(m.pincode)}" style="width:80px">
      <select data-meta-tag="${esc(c.name)}">
        <option value="" ${!m.tag ? 'selected' : ''}>Tag nahi</option>
        <option ${m.tag === 'Regular' ? 'selected' : ''}>Regular</option>
        <option ${m.tag === 'VIP' ? 'selected' : ''}>VIP</option>
      </select>
      <button data-meta-save="${esc(c.name)}">Save</button></td><td>${c.orders}</td><td>${DD.formatINR(c.total)}</td>
    <td>${DD.formatINR(c.paid)}</td>
    <td>${c.pending ? `<span class="low">${DD.formatINR(c.pending)}</span>` : '—'}</td>
    <td>${(c.lastAt || '').slice(0, 10)}</td>
    <td><button data-repeat-customer="${esc(c.name)}" title="Aakhri order dobara">🔁 Repeat</button></td></tr>`; }).join('');
  document.querySelectorAll('[data-meta-save]').forEach((b) => b.onclick = async () => {
    const name = b.dataset.metaSave;
    const key = name.trim().toLowerCase();
    state.customerMeta = state.customerMeta || {};
    state.customerMeta[key] = {
      address: document.querySelector(`[data-meta-address="${CSS.escape(name)}"]`).value.trim(),
      pincode: document.querySelector(`[data-meta-pincode="${CSS.escape(name)}"]`).value.trim(),
      tag: document.querySelector(`[data-meta-tag="${CSS.escape(name)}"]`).value,
    };
    await save(); render();
    $('mergeMsg').textContent = `✅ ${name} ka address/tag save ho gaya.`;
  });
  document.querySelectorAll('[data-repeat-customer]').forEach((b) => b.onclick = () => {
    const last = DD.lastOrderFor(state.orders, b.dataset.repeatCustomer);
    if (last) fillRepeatForm(last);
  });
  $('emptyCustomers').hidden = rows.length > 0;
  for (const [id, label] of [['mergeFrom', 'Purana naam chuno…'], ['mergeTo', 'Sahi naam chuno…']]) {
    const sel = $(id); if (!sel) continue;
    const cur = sel.value;
    sel.innerHTML = `<option value="">${label}</option>` +
      rows.map((c) => `<option value="${esc(c.name)}">${esc(c.name)} (${c.orders} order)</option>`).join('');
    if (cur && rows.some((c) => c.name === cur)) sel.value = cur;
  }
}

function deliveryRow(o) {
  const late = o.daysLate > 0 ? ` <span class="low">🔴 ${o.daysLate} din late</span>` : '';
  return `<div class="tpl"><b>${esc(o.customer)}</b> — ${esc(o.item)} × ${o.qty} · ${DD.formatINR(o.amount)}
    · delivery ${esc(o.deliveryDate)}${late} · stage ${stageSelect(o)}
    <button data-stage-msg="${o.id}">📋 Status message copy karo</button></div>`;
}
function renderDelivery() {
  const d = DD.deliveryList(state.orders, DD.todayISO());
  const empty = '<p class="empty">Koi nahi hai.</p>';
  $('deliveryLate').innerHTML = d.late.length ? d.late.map(deliveryRow).join('') : empty;
  $('deliveryToday').innerHTML = d.today.length ? d.today.map(deliveryRow).join('') : empty;
  $('deliveryUpcoming').innerHTML = d.upcoming.length ? d.upcoming.map(deliveryRow).join('') : empty;
  document.querySelectorAll('[data-stage-msg]').forEach((b) => b.onclick = () => {
    const o = state.orders.find((x) => x.id === b.dataset.stageMsg);
    if (o) copyText(DD.stageMessage(o, state.settings.shopName), $('deliveryMsg'));
  });
  bindOrderActions();
}
function renderMunafa() {
  const isPro = pro();
  $('munafaLocked').hidden = isPro;
  $('munafaBody').hidden = !isPro;
  if (!isPro) return;
  const today = DD.todayISO();
  const from = munafaPeriod === 'month' ? today.slice(0, 8) + '01' : today;
  const m = DD.munafaSummary(state.orders, state.products, state.expenses || [], from, today);
  $('munafaPeriod').textContent = munafaPeriod === 'month'
    ? `Mahina: ${from} se ${today}` : `Aaj: ${today}`;
  document.querySelectorAll('[data-munafa-period]').forEach((b) =>
    b.classList.toggle('primary', b.dataset.munafaPeriod === munafaPeriod));
  $('mSales').textContent = DD.formatINR(m.sales);
  $('mOrders').textContent = `${m.orderCount} order`;
  $('mCost').textContent = DD.formatINR(m.cost);
  $('mKharcha').textContent = DD.formatINR(m.kharcha);
  $('mKharchaN').textContent = m.expenseCount ? `${m.expenseCount} kharcha entry` : '';
  $('mMunafa').textContent = DD.formatINR(m.munafa);
  $('mMargin').textContent = m.sales > 0 ? `${m.marginPct}% margin` : '';
  $('munafaWarn').textContent = m.unknownCostOrders
    ? `⚠️ ${m.unknownCostOrders} order (${DD.formatINR(m.unknownCostSales)} bikri) ka kharid rate catalog me nahi hai — unki cost 0 mani gayi hai, asli munafa isse kam hoga. Catalog tab me kharid rate daal do.`
    : '✅ Sab order ki cost gin li gayi hai.';
  const rows = [...(state.expenses || [])].reverse();
  $('expensesTable').querySelector('tbody').innerHTML = rows.map((e) => `<tr>
    <td>${esc(e.date)}</td><td>${esc(e.category || '')}</td>
    <td>${DD.formatINR(e.amount)}</td><td>${esc(e.note || '')}</td>
    <td><button class="del" data-del-expense="${e.id}" title="Hatao">🗑</button></td></tr>`).join('');
  $('emptyExpenses').hidden = rows.length > 0;
  document.querySelectorAll('[data-del-expense]').forEach((b) => b.onclick = async () => {
    state.expenses = (state.expenses || []).filter((x) => x.id !== b.dataset.delExpense);
    await save(); render();
  });
}
function followRow(c, kind, extra) {
  return `<div class="tpl"><b>${esc(c.name)}</b>${c.tag ? ` <small>(${esc(c.tag)})</small>` : ''}
    · ${c.orders} order · kul ${DD.formatINR(c.total)}${extra || ''}
    <button data-follow="${esc(c.name)}" data-follow-kind="${kind}">📋 Follow-up message copy karo</button></div>`;
}
function renderFollowup() {
  const f = DD.followUpList(state.orders, state.payments, state.customerMeta || {},
    DD.todayISO(), state.settings.reminderDays);
  const empty = '<p class="empty">Koi nahi hai.</p>';
  const vipRows = [...f.vip.map((c) => followRow(c, 'vip')),
    ...f.regular.map((c) => followRow(c, 'regular'))];
  $('followVip').innerHTML = vipRows.length ? vipRows.join('') : empty;
  $('followInactive').innerHTML = f.inactive30.length
    ? f.inactive30.map((c) => followRow(c, 'inactive',
        ` · aakhri order ${c.daysSince} din pehle`)).join('') : empty;
  $('followRisky').innerHTML = f.risky.length
    ? f.risky.map((c) => followRow(c, 'risky',
        ` · <span class="low">${DD.formatINR(c.pending)} udhaar, ${c.overdueDays} din overdue</span>`)).join('') : empty;
  document.querySelectorAll('[data-follow]').forEach((b) => b.onclick = () => {
    const c = f.all.find((x) => x.name === b.dataset.follow);
    if (c) copyText(DD.followUpMessage(c, state.settings.shopName, b.dataset.followKind),
      $('followMsg'));
  });
}
function renderTemplates() {
  $('templateList').innerHTML = state.templates.map((t, i) => `<div class="tpl">
    <input data-tpl-title="${i}" value="${esc(t.title)}">
    <textarea data-tpl-text="${i}">${esc(t.text)}</textarea>
    <button data-tpl-save="${i}" class="primary">Save</button>
    <button data-tpl-del="${i}">Hatao</button></div>`).join('');
  document.querySelectorAll('[data-tpl-save]').forEach((b) => b.onclick = async () => {
    const i = Number(b.dataset.tplSave);
    state.templates[i].title = document.querySelector(`[data-tpl-title="${i}"]`).value.trim() || 'Template';
    state.templates[i].text = document.querySelector(`[data-tpl-text="${i}"]`).value;
    await save(); $('templateMsg').textContent = '✅ Template save ho gaya.';
  });
  document.querySelectorAll('[data-tpl-del]').forEach((b) => b.onclick = async () => {
    state.templates.splice(Number(b.dataset.tplDel), 1);
    await save(); renderTemplates();
  });
}
function renderSettings() {
  $('sShop').value = state.settings.shopName || '';
  $('sOwner').value = state.settings.ownerName || '';
  $('sUpi').value = state.settings.upi || '';
  $('sGstin').value = state.settings.gstin || '';
  $('sGstRate').value = String(state.settings.gstRate || 0);
  $('sBillPrefix').value = state.settings.billPrefix || '';
  $('sLowStock').value = state.settings.lowStockThreshold ?? 5;
  $('sReminderDays').value = state.settings.reminderDays || 2;
  $('lastBackup').textContent = 'Aakhri backup: ' +
    (state.settings.lastBackupAt ? state.settings.lastBackupAt.slice(0, 10) : 'kabhi nahi');
}

/* ---- bill / QR / payment actions ---- */
async function makeBill(orderId) {
  if (!requirePro('Bill / Invoice PDF')) return;
  const raw = state.orders.find((x) => x.id === orderId);
  if (!raw) return;
  const o = DD.withBalance(raw, state.payments);
  const s = state.settings;
  if (!raw.billNo) {
    raw.billNo = Number(s.billNext) || 1;
    s.billNext = raw.billNo + 1;
    await save();
  }
  const payAmt = o.balance > 0 ? o.balance : o.amount;
  const link = DD.buildUpiLink({
    upi: s.upi, shopName: s.shopName, amount: payAmt,
    note: `Bill ${DD.billLabel(s.billPrefix, raw.billNo)} ${s.shopName}`,
  });
  const pdf = DD.buildInvoicePdf({
    shopName: s.shopName, ownerName: s.ownerName, gstin: s.gstin, upi: s.upi,
    billNo: raw.billNo, billPrefix: s.billPrefix, date: DD.todayISO(), customer: o.customer,
    items: [{ name: o.item, qty: o.qty, rate: o.rate }],
    total: o.amount, gstRate: s.gstRate, paid: o.paidAmount, balance: o.balance,
    qrModules: link ? qrModules(link) : null,
  });
  window.__lastBillPdf = pdf; // smoke-test hook
  download(new Blob([pdf], { type: 'application/pdf' }),
    `bill-${DD.billLabel(s.billPrefix, raw.billNo)}-${o.customer.replace(/\s+/g, '-')}.pdf`);
  $('orderMsg').textContent = `🧾 Bill No. ${DD.billLabel(s.billPrefix, raw.billNo)} ban gaya — download ho raha hai.`;
}

async function makeEstimate(orderId) {
  if (!requirePro('Quotation / Estimate PDF')) return;
  const raw = state.orders.find((x) => x.id === orderId);
  if (!raw) return;
  const o = DD.withBalance(raw, state.payments);
  const s = state.settings;
  const link = DD.buildUpiLink({
    upi: s.upi, shopName: s.shopName, amount: o.amount,
    note: `Estimate ${s.shopName}`,
  });
  const pdf = DD.buildInvoicePdf({
    docType: 'estimate', validityDays: 7,
    validTill: DD.addDays(DD.todayISO(), 7),
    shopName: s.shopName, ownerName: s.ownerName, gstin: s.gstin, upi: s.upi,
    date: DD.todayISO(), customer: o.customer,
    items: [{ name: o.item, qty: o.qty, rate: o.rate }],
    total: o.amount, gstRate: s.gstRate,
    qrModules: link ? qrModules(link) : null,
  });
  window.__lastEstimatePdf = pdf; // smoke-test hook
  download(new Blob([pdf], { type: 'application/pdf' }),
    `estimate-${o.customer.replace(/\s+/g, '-')}.pdf`);
  $('orderMsg').textContent = '📄 Estimate PDF ban gaya (7 din valid, tax invoice nahi hai) — download ho raha hai.';
}
function returnModal(orderId) {
  const raw = state.orders.find((x) => x.id === orderId);
  if (!raw) return;
  const o = DD.withBalance(raw, state.payments);
  openModal(`<h3>↩️ Return / Exchange</h3>
    <p><b>${esc(o.customer)}</b> · ${esc(o.item)} × ${o.qty} @ ${DD.formatINR(o.rate)}<br>
    Kul ${DD.formatINR(o.amount)} · Mila ${DD.formatINR(o.paidAmount)} · Baki ${DD.formatINR(o.balance)}</p>
    <label>Kitni qty wapas aayi?</label><input id="retQty" type="number" min="1" step="any" max="${o.qty}" value="1">
    <label>Type</label><select id="retKind"><option value="return">Return (paisa/hisaab adjust)</option><option value="exchange">Exchange (naya item alag order me add karo)</option></select>
    <label>Refund mode (agar paisa wapas dena pada)</label><select id="retMode"><option>Cash</option><option>UPI</option><option>Bank</option></select>
    <label>Note (optional)</label><input id="retNote" placeholder="Jaise: size galat tha">
    <button id="retSave" class="primary">Return save karo</button>
    <p id="retMsg" class="msg"></p>`);
  $('retSave').onclick = async () => {
    const res = DD.applyReturn(raw, state.payments, state.products, {
      qty: Number($('retQty').value), kind: $('retKind').value,
      refundMode: $('retMode').value, note: $('retNote').value.trim(),
    });
    if (!res.ok) { $('retMsg').textContent = res.error; return; }
    const idx = state.orders.findIndex((x) => x.id === orderId);
    state.orders[idx] = res.order;
    state.payments = res.payments;
    state.products = res.products;
    await save(); closeModal(); render();
    $('orderMsg').textContent = res.refund > 0
      ? `↩️ Return save ho gaya. Customer ko ${DD.formatINR(res.refund)} refund dena hai (khata me entry ho gayi), stock wapas badh gaya.`
      : `↩️ Return save ho gaya. Ab is order ka baki ${DD.formatINR(res.balance)} hai, stock wapas badh gaya.`;
  };
}
function showQr(orderId) {
  if (!requirePro('UPI QR')) return;
  const raw = state.orders.find((x) => x.id === orderId);
  if (!raw) return;
  const o = DD.withBalance(raw, state.payments);
  const s = state.settings;
  const payAmt = o.balance > 0 ? o.balance : o.amount;
  const link = DD.buildUpiLink({
    upi: s.upi, shopName: s.shopName, amount: payAmt,
    note: `${o.item} ${s.shopName}`,
  });
  if (!link) {
    openModal(`<h3>📲 UPI QR</h3><p>Pehle Settings me sahi UPI ID daalo (jaise naam@okhdfcbank), tab QR banega.</p>`);
    return;
  }
  openModal(`<h3>📲 Scan karke pay karein</h3>
    <p><b>${esc(o.customer)}</b> · ${esc(o.item)}<br>
    Amount: <b>${DD.formatINR(payAmt)}</b>${o.balance > 0 && o.paidAmount > 0 ? ' (baki udhaar)' : ''}</p>
    <canvas id="qrCanvas" width="240" height="240"></canvas>
    <p class="hint">UPI ID: ${esc(s.upi)}<br><small>${esc(link)}</small></p>`);
  const mods = qrModules(link);
  const cv = $('qrCanvas'), ctx = cv.getContext('2d');
  const n = mods.length, cell = cv.width / n;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#000';
  mods.forEach((row, r) => row.forEach((dark, c) => {
    if (dark) ctx.fillRect(c * cell, r * cell, cell + 0.5, cell + 0.5);
  }));
}
function paymentModal(orderId) {
  const raw = state.orders.find((x) => x.id === orderId);
  if (!raw) return;
  const o = DD.withBalance(raw, state.payments);
  openModal(`<h3>💰 Payment add karo</h3>
    <p><b>${esc(o.customer)}</b> · ${esc(o.item)}<br>
    Kul ${DD.formatINR(o.amount)} · Mila ${DD.formatINR(o.paidAmount)} ·
    Baki <b>${DD.formatINR(o.balance)}</b></p>
    <label>Amount ₹</label><input id="payAmount" type="number" min="1" step="any" value="${o.balance || ''}">
    <label>Mode</label><select id="payMode"><option>UPI</option><option>Cash</option><option>COD</option><option>Bank</option></select>
    <label>Date</label><input id="payDate" type="date" value="${DD.todayISO()}">
    <label>Note (optional)</label><input id="payNote" placeholder="Jaise: aadha payment">
    <button id="paySave" class="primary">Payment save karo</button>
    <p id="payMsg" class="msg"></p>`);
  $('paySave').onclick = async () => {
    const amount = Number($('payAmount').value);
    if (!(amount > 0)) { $('payMsg').textContent = 'Amount bharna zaroori hai.'; return; }
    state.payments.push({
      id: DD.uid(), orderId, customer: o.customer, amount,
      mode: $('payMode').value, date: $('payDate').value || DD.todayISO(),
      note: $('payNote').value.trim(),
    });
    const updated = DD.withBalance(raw, state.payments);
    raw.status = updated.status;
    if (updated.balance <= 0) raw.payment = 'Paid';
    await save(); closeModal(); render();
    $('orderMsg').textContent = updated.balance > 0
      ? `✅ Payment mil gaya. Ab ${DD.formatINR(updated.balance)} udhaar baki hai.`
      : '✅ Poora payment mil gaya. Hisaab clear!';
  };
}
function fillRepeatForm(order) {
  const d = DD.repeatOrderDraft(order);
  if (!d) return;
  switchTab('orders');
  $('aCustomer').value = d.customer; $('aPhone').value = d.phone;
  $('aItem').value = d.item; $('aQty').value = d.qty; $('aRate').value = d.rate;
  $('aPayment').value = d.payment; $('aNote').value = d.note;
  $('aProduct').value = d.productId || '';
  $('aDelivery').value = ''; $('aDue').value = '';
  updateRateHint();
  $('orderMsg').textContent = `🔁 ${d.customer} ka pichla order bhar diya (${d.item} × ${d.qty} @ ${DD.formatINR(d.rate)}). Check karke "+ Order add karo" dabao.`;
  $('aItem').focus();
}
function updateRateHint() {
  const customer = $('aCustomer').value.trim(), item = $('aItem').value.trim();
  const last = DD.lastRateFor(state.orders, customer, item);
  $('aRateHint').textContent = last
    ? `💡 Pichla rate: ${customer} ko ${item} ${DD.formatINR(last.rate)} par diya tha (${last.date}). Rate badalna hai to upar badal do.`
    : '';
  return last;
}
function bindOrderActions() {
  document.querySelectorAll('[data-status]').forEach((sel) => {
    sel.onchange = async () => {
      const o = state.orders.find((x) => x.id === sel.dataset.status);
      if (!o) return;
      o.status = sel.value;
      if (sel.value === 'Paid') {
        o.payment = 'Paid';
        const bal = DD.balanceOf(o, state.payments);
        if (bal > 0) {
          state.payments.push({ id: DD.uid(), orderId: o.id, customer: o.customer,
            amount: bal, mode: 'UPI', date: DD.todayISO(), note: 'Poora payment (status se)' });
        }
      }
      await save(); render();
    };
  });
  document.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = async () => {
      state.orders = state.orders.filter((x) => x.id !== b.dataset.del);
      state.payments = state.payments.filter((p) => p.orderId !== b.dataset.del);
      await save(); render();
    };
  });
  document.querySelectorAll('[data-stage]').forEach((sel) => {
    sel.onchange = async () => {
      const o = state.orders.find((x) => x.id === sel.dataset.stage);
      if (!o) return;
      o.stage = sel.value;
      if (sel.value === 'Delivered' && o.status !== 'Paid' && o.status !== 'Partial') o.status = 'Delivered';
      await save(); render();
    };
  });
  document.querySelectorAll('[data-bill]').forEach((b) => b.onclick = () => makeBill(b.dataset.bill));
  document.querySelectorAll('[data-estimate]').forEach((b) => b.onclick = () => makeEstimate(b.dataset.estimate));
  document.querySelectorAll('[data-return]').forEach((b) => b.onclick = () => returnModal(b.dataset.return));
  document.querySelectorAll('[data-qr]').forEach((b) => b.onclick = () => showQr(b.dataset.qr));
  document.querySelectorAll('[data-pay]').forEach((b) => b.onclick = () => paymentModal(b.dataset.pay));
  document.querySelectorAll('[data-repeat]').forEach((b) => b.onclick = () => {
    const o = state.orders.find((x) => x.id === b.dataset.repeat);
    if (o) fillRepeatForm(o);
  });
}

async function doBackup() {
  const backup = DD.makeBackup(state);
  download(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
    `dukaandost-backup-${DD.todayISO()}.json`);
  state.settings.lastBackupAt = new Date().toISOString();
  await save(); render();
  $('backupMsg').textContent = '✅ Backup download ho gaya. File sambhal ke rakho.';
}

async function init() {
  state = await DD.loadState();
  $('statusFilter').innerHTML = '<option value="">Sab status</option>' +
    DD.STATUSES.map((s) => `<option>${s}</option>`).join('');
  document.querySelectorAll('.tab').forEach((b) => b.onclick = () => switchTab(b.dataset.tab));
  $('search').oninput = renderOrders;
  $('statusFilter').onchange = renderOrders;
  $('khataCustomer').onchange = renderKhata;
  $('modalClose').onclick = closeModal;
  $('modal').onclick = (e) => { if (e.target === $('modal')) closeModal(); };
  $('copyDaily').onclick = () => copyText(
    DD.dailySummaryText(DD.dailySummary(state.orders, state.payments, DD.todayISO()), state.settings.shopName),
    $('dailyMsg'));
  $('copyKharid').onclick = () => {
    const overrides = {};
    document.querySelectorAll('[data-kharid-qty]').forEach((i) => { overrides[i.dataset.kharidQty] = Number(i.value); });
    copyText(DD.purchaseListText(
      DD.lowStockList(state.products, state.settings.lowStockThreshold),
      state.settings.shopName, overrides), $('kharidMsg'));
  };
  for (const id of ['aCustomer', 'aItem']) $(id).addEventListener('input', updateRateHint);
  $('bannerBackup').onclick = () => { switchTab('settings'); doBackup(); };
  $('eCategory').innerHTML = DD.EXPENSE_CATEGORIES.map((c) => `<option>${c}</option>`).join('');
  $('eDate').value = DD.todayISO();
  document.querySelectorAll('[data-munafa-period]').forEach((b) => b.onclick = () => {
    munafaPeriod = b.dataset.munafaPeriod; renderMunafa();
  });
  $('munafaGoPro').onclick = () => switchTab('settings');
  $('expenseForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!pro()) { requirePro('Munafa Meter'); return; }
    const amount = Number($('eAmount').value);
    if (!(amount > 0)) { $('expenseMsg').textContent = 'Amount bharna zaroori hai.'; return; }
    state.expenses = state.expenses || [];
    state.expenses.push({ id: DD.uid(), date: $('eDate').value || DD.todayISO(),
      category: $('eCategory').value, amount, note: $('eNote').value.trim() });
    await save();
    $('expenseMsg').textContent = '✅ Kharcha add ho gaya — munafa update ho gaya.';
    e.target.reset(); $('eDate').value = DD.todayISO(); render();
  };

  $('aProduct').onchange = () => {
    const p = state.products.find((x) => x.id === $('aProduct').value);
    if (!p) return;
    $('aItem').value = p.name;
    const last = DD.lastRateFor(state.orders, $('aCustomer').value.trim(), p.name);
    $('aRate').value = last ? last.rate : p.price;
    updateRateHint();
  };
  $('addForm').onsubmit = async (e) => {
    e.preventDefault();
    // Grace mode (v0.3): order hamesha save hoga, free limit par bhi.
    const payment = $('aPayment').value;
    const qty = Number($('aQty').value) || 1;
    const rate = Number($('aRate').value) || 0;
    const productId = $('aProduct').value || '';
    const order = {
      id: DD.uid(), customer: $('aCustomer').value.trim(),
      phone: DD.normalizePhone($('aPhone').value) || '',
      item: $('aItem').value.trim(),
      qty, rate, amount: Math.round(qty * rate * 100) / 100, payment,
      status: payment === 'Paid' ? 'Paid' : 'Pending', stage: $('aStage').value || 'New',
      deliveryDate: $('aDelivery').value || '', dueDate: $('aDue').value || '', note: $('aNote').value.trim(),
      productId, createdAt: new Date().toISOString(),
    };
    state.orders.push(order);
    if (productId) state.products = DD.decrementStock(state.products, productId, qty);
    if (payment === 'Paid') {
      state.payments.push({ id: DD.uid(), orderId: order.id, customer: order.customer,
        amount: order.amount, mode: $('aPaidMode').value, date: DD.todayISO(), note: 'Order ke saath payment' });
    }
    await save();
    $('orderMsg').textContent = DD.overFreeLimit(state.orders, pro())
      ? `✅ Order save ho gaya. Free limit (${DD.FREE_ORDERS_PER_MONTH}/mahina) paar hai — order hamesha save honge, Bill/QR/export Pro me milenge.`
      : '✅ Order add ho gaya.';
    e.target.reset(); $('aQty').value = 1; $('aRateHint').textContent = ''; render();
  };

  $('productForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!DD.canAddProduct(state.products, pro())) {
      $('productMsg').textContent = `Free plan me ${DD.FREE_PRODUCTS} product hain. ⭐ Pro me unlimited catalog.`;
      return;
    }
    const stockVal = $('pStock').value;
    state.products.push({
      id: DD.uid(), name: $('pName').value.trim(),
      price: Number($('pPrice').value) || 0,
      stock: stockVal === '' ? null : Number(stockVal),
      unit: $('pUnit').value.trim(),
      lowStock: $('pLowStock').value === '' ? null : Number($('pLowStock').value),
      costRate: $('pCost').value === '' ? null : Number($('pCost').value),
    });
    await save();
    $('productMsg').textContent = '✅ Product catalog me add ho gaya.';
    e.target.reset(); render();
  };

  $('exportCsv').onclick = () => {
    if (!requirePro('Excel (CSV) export')) return;
    download(new Blob([DD.ordersToCSV(state.orders, state.payments)],
      { type: 'text/csv;charset=utf-8' }), `dukaandost-hisaab-${DD.todayISO()}.csv`);
  };
  $('printHisaab').onclick = () => { if (requirePro('Hisaab print')) window.print(); };

  $('addTemplate').onclick = async () => {
    if (!pro() && state.templates.length >= DD.FREE_TEMPLATES) {
      $('templateMsg').textContent = `Free plan me ${DD.FREE_TEMPLATES} template hain. ⭐ Pro me unlimited.`;
      return;
    }
    state.templates.push({ id: DD.uid(), title: 'Naya template', text: 'Namaste {name} ji 🙏' });
    await save(); renderTemplates();
  };

  $('saveSettings').onclick = async () => {
    const upi = $('sUpi').value.trim();
    state.settings = {
      ...state.settings,
      shopName: $('sShop').value.trim() || 'Meri Dukaan',
      ownerName: $('sOwner').value.trim(), upi,
      gstin: $('sGstin').value.trim().toUpperCase(),
      gstRate: Number($('sGstRate').value) || 0,
      billPrefix: $('sBillPrefix').value.trim().slice(0, 8),
      lowStockThreshold: Math.max(0, Number($('sLowStock').value) || 0),
      reminderDays: Math.max(1, Number($('sReminderDays').value) || 2),
    };
    await save(); render();
    $('settingsMsg').textContent = upi && !DD.isValidUpi(upi)
      ? '⚠️ Settings save ho gayi, lekin UPI ID sahi nahi lag rahi (jaise naam@okhdfcbank hona chahiye).'
      : '✅ Settings save ho gayi.';
  };

  $('exportBackup').onclick = doBackup;
  $('importBackupFile').onchange = async () => {
    const file = $('importBackupFile').files[0];
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      const res = DD.validateBackup(obj, state.settings && state.settings.billNext);
      if (!res.ok) { $('backupMsg').textContent = '⚠️ ' + res.error; return; }
      const c = res.counts;
      const ok = confirm(
        `Backup me hai: ${c.orders} order, ${c.payments} payment, ${c.products} product, ${c.templates} template.\n` +
        'Restore karne se abhi ka data badal jayega. Pakka karein?');
      if (!ok) { $('backupMsg').textContent = 'Restore cancel kar diya.'; return; }
      state.orders = res.data.orders;
      state.payments = res.data.payments;
      state.products = res.data.products;
      state.expenses = res.data.expenses || [];
      state.customerMeta = res.data.customerMeta || {};
      state.templates = res.data.templates;
      state.settings = res.data.settings;
      await save(); render();
      $('backupMsg').textContent = `✅ Restore ho gaya: ${c.orders} order, ${c.products} product wapas aa gaye.`;
    } catch (e) {
      $('backupMsg').textContent = '⚠️ File padh nahi paye. Sahi backup JSON chuno.';
    }
    $('importBackupFile').value = '';
  };

  $('buyPro').onclick = () => {
    if (!DD.DODO.checkoutPro) {
      $('licenseMsg').textContent = 'Checkout abhi available nahi hai — abhi Free plan chal raha hai.';
      return;
    }
    $('licenseMsg').textContent = 'Checkout page khul raha hai — UPI/card se pay karo, license key email par aayegi.';
    window.open(DD.DODO.checkoutPro, '_blank');
  };
  async function dodoPost(path, body) {
    const r = await fetch(DD.DODO.apiBase + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  }
  $('activate').onclick = async () => {
    const key = $('licenseKey').value.trim();
    if (!key) { $('licenseMsg').textContent = 'License key daaliye.'; return; }
    if (!DD.DODO.businessId) {
      $('licenseMsg').textContent = 'License activation abhi available nahi hai.';
      return;
    }
    $('licenseMsg').textContent = 'Check ho raha hai…';
    try {
      const r = await dodoPost('/licenses/activate',
        { license_key: key, name: 'DukaanDost ' + (navigator.platform || 'browser') });
      const data = r.data;
      const instId = data.id || (data.license_key_instance || {}).id || (data.instance || {}).id;
      if (!r.ok || !instId) throw new Error('invalid');
      if (data.business_id && data.business_id !== DD.DODO.businessId) throw new Error('wrong business');
      state.license = { key, instanceId: instId, activatedAt: Date.now(), lastValidated: Date.now() };
      await save(); render();
      $('licenseMsg').textContent = '✅ Pro active ho gaya!';
    } catch (e) {
      $('licenseMsg').textContent = 'License key sahi nahi lagi. Dobara check karke daaliye.';
    }
  };

  $('deactivate').onclick = async () => {
    if (!DD.isProLicense(state.license)) return;
    if (!confirm('Is device se Pro deactivate karein? Data bilkul safe rahega, license dusre device par use ho sakegi.')) return;
    try {
      await dodoPost('/licenses/deactivate', {
        license_key: state.license.key,
        license_key_instance_id: state.license.instanceId,
      });
    } catch (e) { /* offline: local clear phir bhi */ }
    state.license = null;
    await save(); render();
    $('licenseMsg').textContent = 'Is device se Pro deactivate ho gaya. License key dusre device par activate ho sakti hai.';
  };

  $('mergeBtn').onclick = async () => {
    const from = $('mergeFrom').value, to = $('mergeTo').value;
    if (!from || !to) { $('mergeMsg').textContent = 'Dono naam chuno.'; return; }
    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      $('mergeMsg').textContent = 'Dono naam ek hi hain.'; return;
    }
    const preview = DD.mergeCustomers(state, from, to);
    const ok = confirm(
      `"${from}" ke ${preview.movedOrders} order aur ${preview.movedPayments} payment "${to}" me merge ho jayenge.\n` +
      'Ye wapas nahi hoga (chaaho to pehle backup le lo). Pakka karein?');
    if (!ok) { $('mergeMsg').textContent = 'Merge cancel kar diya.'; return; }
    state.orders = preview.orders;
    state.payments = preview.payments;
    await save(); render();
    $('mergeMsg').textContent =
      `✅ Merge ho gaya: ${preview.movedOrders} order, ${preview.movedPayments} payment ab "${to}" ke naam par hain.`;
  };

  $('seedDemo').onclick = async () => {
    const today = new Date(); const iso = (d) => d.toISOString();
    const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };
    const demoProducts = [
      { name: 'Neeli saree', price: 850, costRate: 550, stock: 12, unit: 'piece' },
      { name: 'Kurti set', price: 700, costRate: 450, stock: 3, unit: 'piece' },
      { name: 'Dupatta', price: 350, costRate: 200, stock: 25, unit: 'piece' },
      { name: 'T-shirt', price: 333, costRate: 180, stock: null, unit: 'piece' },
    ].map((p) => ({ ...p, id: DD.uid(), demo: true }));
    const demo = [
      { customer: 'Ramesh Gupta', item: 'Neeli saree', qty: 1, rate: 850, amount: 850, payment: 'COD', status: 'Partial', deliveryDate: DD.todayISO(), dueDate: DD.todayISO(daysAgoDate(1)), note: 'Demo', createdAt: daysAgo(4) },
      { customer: 'Sunita Devi', item: 'Kurti set', qty: 2, rate: 700, amount: 1400, payment: 'Paid', status: 'Paid', deliveryDate: '', note: 'Demo', createdAt: daysAgo(1) },
      { customer: 'Ramesh Gupta', item: 'Dupatta', qty: 1, rate: 350, amount: 350, payment: 'COD', status: 'Delivered', deliveryDate: '', note: 'Demo', createdAt: daysAgo(6) },
      { customer: 'Aman Khan', item: 'T-shirt', qty: 3, rate: 333, amount: 999, payment: 'UPI', status: 'New', deliveryDate: DD.todayISO(), note: 'Demo', createdAt: iso(today) },
    ].map((o) => ({ ...o, id: DD.uid(), demo: true }));
    const demoPayments = [
      { orderId: demo[0].id, customer: 'Ramesh Gupta', amount: 300, mode: 'UPI', date: DD.todayISO(daysAgoDate(2)), note: 'Demo: aadha payment' },
      { orderId: demo[1].id, customer: 'Sunita Devi', amount: 1400, mode: 'UPI', date: DD.todayISO(daysAgoDate(1)), note: 'Demo' },
    ].map((p) => ({ ...p, id: DD.uid(), demo: true }));
    function daysAgoDate(n) { const d = new Date(today); d.setDate(d.getDate() - n); return d; }
    demo[0].stage = 'Packed'; demo[2].stage = 'Delivered'; demo[3].stage = 'New';
    state.products.push(...demoProducts);
    state.orders.push(...demo);
    state.payments.push(...demoPayments);
    state.expenses = state.expenses || [];
    state.expenses.push({ id: DD.uid(), date: DD.todayISO(), category: 'Delivery',
      amount: 120, note: 'Demo kharcha', demo: true });
    state.customerMeta = state.customerMeta || {};
    state.customerMeta['ramesh gupta'] = { address: 'Demo: 12, MG Road', pincode: '110001', tag: 'Regular' };
    await save(); render();
    $('demoMsg').textContent = 'Demo data daal diya (4 order, 4 product, 1 partial payment).';
  };
  $('clearDemo').onclick = async () => {
    state.orders = state.orders.filter((o) => !o.demo);
    state.payments = state.payments.filter((p) => !p.demo);
    state.products = state.products.filter((p) => !p.demo);
    state.expenses = (state.expenses || []).filter((e) => !e.demo);
    await save(); render();
    $('demoMsg').textContent = 'Demo data hata diya.';
  };

  render();
  // License re-validate (max 1x/day). Offline grace 7 din; data kabhi lock nahi.
  if (DD.shouldValidateLicense(state.license)) {
    try {
      const r = await dodoPost('/licenses/validate', {
        license_key: state.license.key,
        license_key_instance_id: state.license.instanceId,
      });
      const result = r.ok ? (r.data.valid === false ? 'invalid' : 'valid') : 'offline';
      const decision = DD.licenseDecision(state.license, Date.now(), result);
      if (decision === 'keep') {
        state.license.lastValidated = Date.now();
        delete state.license.stale;
        await save(); render();
      } else if (decision === 'clear') {
        state.license = null;
        await save(); render();
        $('licenseMsg').textContent = 'License ab valid nahi hai — Pro band ho gaya, lekin aapka saara data bilkul safe hai.';
      } else if (decision === 'stale') {
        state.license.stale = true;
        await save(); render();
        $('licenseMsg').textContent = '7 din se license verify nahi ho paya (internet?). Pro features ruke hain, data bilkul safe hai — internet aate hi dashboard kholo, Pro wapas chalu ho jayega.';
      }
    } catch (e) {
      if (DD.licenseDecision(state.license, Date.now(), 'offline') === 'stale') {
        state.license.stale = true;
        await save(); render();
      }
    }
  }
}
init();
