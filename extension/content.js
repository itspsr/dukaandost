'use strict';
/* DukaanDost panel on WhatsApp Web.
   HARD RULES: templates only INSERT text into the compose box (seller presses
   send). No bulk, no auto-send, no auto-reply, no reading message contents,
   no contact scraping. Only the open chat's header name is read, to match
   the seller's own order book. */
(() => {
  if (window.__dukaandost) return;
  window.__dukaandost = true;

  const NAME_SELECTORS = [
    '#main header [data-testid="conversation-info-header-chat-title"] span[title]',
    '#main header span[title][dir="auto"]',
    'header [data-testid="conversation-header"] span[title]',
    '#main header span[title]',
    '#main header div[role="button"] span[dir="auto"]',
  ];
  const COMPOSE_SELECTORS = [
    'footer div[contenteditable="true"][data-tab="10"]',
    '#main footer div[contenteditable="true"][role="textbox"]',
    'footer div[contenteditable="true"]',
    'div[contenteditable="true"][data-lexical-editor="true"]',
  ];
  function chatName() {
    for (const sel of NAME_SELECTORS) {
      const el = document.querySelector(sel);
      const name = (el && (el.getAttribute('title') || el.textContent) || '').trim();
      if (name) return name;
    }
    return '';
  }
  function composeBox() {
    for (const sel of COMPOSE_SELECTORS) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }
  function insertIntoCompose(text) {
    const box = composeBox();
    if (!box) return false;
    box.focus();
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) {
      box.textContent = (box.textContent || '') + text;
      box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
    return true; // deliberately NO Enter key, NO send-button click
  }

  const host = document.createElement('div');
  host.id = 'dukaandost-host';
  host.style.cssText = 'position:fixed;top:0;right:0;z-index:2147483000;font-family:system-ui,sans-serif';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <style>
    .toggle{position:fixed;right:14px;bottom:88px;background:#128c7e;color:#fff;border:0;border-radius:24px;
      padding:10px 16px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}
    .panel{position:fixed;top:0;right:0;width:320px;max-width:92vw;height:100vh;background:#f4faf6;color:#12261c;
      box-shadow:-4px 0 18px rgba(0,0,0,.2);overflow-y:auto;padding:14px;box-sizing:border-box}
    .panel[hidden]{display:none}
    h2{font-size:17px;margin:0 0 2px}.sub{font-size:12px;color:#4c6b5a;margin-bottom:10px}
    .card{background:#fff;border:1px solid #d7eade;border-radius:10px;padding:10px;margin-bottom:10px}
    .card h3{margin:0 0 8px;font-size:13px;color:#075e54}
    .pending{color:#b3261e;font-weight:700}
    label{font-size:12px;color:#4c6b5a;display:block;margin:6px 0 2px}
    input,select,textarea{width:100%;box-sizing:border-box;padding:7px;border:1px solid #c4dccf;border-radius:8px;font-size:13px}
    .row{display:flex;gap:6px}.row>*{flex:1}
    button.act{background:#128c7e;color:#fff;border:0;border-radius:8px;padding:9px;width:100%;font-weight:600;cursor:pointer;margin-top:8px}
    button.tpl{display:block;width:100%;text-align:left;background:#e7f6f0;border:1px solid #bfe3d4;color:#075e54;
      border-radius:8px;padding:8px;margin:4px 0;cursor:pointer;font-size:13px}
    .msg{font-size:12px;margin-top:6px;color:#075e54;min-height:15px}
    .order{font-size:12px;border-top:1px dashed #d7eade;padding:5px 0}
    .close{float:right;background:none;border:0;font-size:17px;cursor:pointer;color:#4c6b5a}
  </style>
  <button class="toggle" id="dd-toggle">📒 DukaanDost</button>
  <aside class="panel" id="dd-panel" hidden>
    <button class="close" id="dd-close" aria-label="Band karo">✕</button>
    <h2>📒 DukaanDost</h2>
    <div class="sub">Order book &amp; hisaab — sab data isi computer par</div>
    <div class="card"><h3>Customer</h3>
      <div id="dd-customer"><b>Chat kholo</b></div>
      <div id="dd-cust-orders"></div>
    </div>
    <div class="card"><h3>Naya order likho</h3>
      <label>Customer ka naam</label><input id="dd-f-customer" placeholder="Naam">
      <label>Phone (optional)</label><input id="dd-f-phone" type="tel" placeholder="98765 43210">
      <label>Catalog se chuno (optional)</label><select id="dd-f-product"><option value="">🏷️ Catalog se…</option></select>
      <label>Item</label><input id="dd-f-item" placeholder="Jaise: Neeli saree">
      <div class="row"><div><label>Qty</label><input id="dd-f-qty" type="number" min="1" step="any" value="1"></div>
      <div><label>Rate ₹</label><input id="dd-f-amount" type="number" min="0" placeholder="850"></div></div>
      <label>Payment</label><select id="dd-f-payment"><option>COD</option><option>UPI</option><option>Paid</option></select>
      <label>Paid hai to paisa kaise mila?</label><select id="dd-f-paidmode"><option>UPI</option><option>Cash</option></select>
      <label>Order stage</label><select id="dd-f-stage"><option>New</option><option>Packed</option><option>Shipped</option><option>Delivered</option></select>
      <label>Delivery date</label><input id="dd-f-delivery" type="date">
      <label>Udhaar due date (optional)</label><input id="dd-f-due" type="date">
      <div class="msg" id="dd-rate-hint"></div>
      <label>Note (optional)</label><input id="dd-f-note" placeholder="Address / size / rang">
      <button class="act" id="dd-add">Order save karo</button>
      <div class="msg" id="dd-msg"></div>
    </div>
    <div class="card"><h3>💸 Paisa Vasool + 🔁 Repeat</h3>
      <div id="dd-due"></div>
      <button class="tpl" id="dd-reminder">💸 Udhaar reminder type karo (send aap dabayenge)</button>
      <button class="tpl" id="dd-repeat">🔁 Pichla order dobara bharo</button>
      <button class="tpl" id="dd-stage-msg">🚚 Delivery status type karo (send aap dabayenge)</button>
      <button class="tpl" id="dd-followup">👋 Follow-up message type karo (send aap dabayenge)</button>
      <div class="msg" id="dd-due-msg"></div>
    </div>
    <div class="card"><h3>Quick reply — click = type hoga, send aap dabayenge</h3>
      <div id="dd-templates"></div>
      <div class="msg" id="dd-tpl-msg"></div>
    </div>
  </aside>`;
  document.documentElement.appendChild(host);

  const $ = (id) => root.getElementById(id);
  let state = null;
  let lastName = '';

  async function refresh() {
    state = await DD.loadState();
    renderCustomer();
    renderCatalog();
    renderTemplates();
  }
  function renderCustomer() {
    const name = chatName();
    lastName = name;
    const box = $('dd-customer'), list = $('dd-cust-orders');
    if (!name) {
      box.innerHTML = '<b>Chat kholo</b> — customer yahan dikhega';
      list.innerHTML = '';
      $('dd-due').innerHTML = '';
      return;
    }
    const mine = (state.orders || []).filter((o) =>
      (o.customer || '').trim().toLowerCase() === name.trim().toLowerCase() && o.status !== 'Cancelled');
    const withBal = mine.map((o) => DD.withBalance(o, state.payments));
    const pending = withBal.reduce((s, o) => s + o.balance, 0);
    const warn = DD.looksLikePhone(name)
      ? '<div class="order">⚠️ Ye unsaved number hai — pehle contact save karo, warna naam save hone par hisaab do jagah bat jayega.</div>'
      : (DD.ambiguousCustomer(state.orders, name)
        ? '<div class="order">⚠️ Is naam ke ek se zyada number mile — galat customer ka hisaab dikh sakta hai. Template me amount khud check karo.</div>' : '');
    const meta = DD.customerMetaFor(state.customerMeta, name);
    box.innerHTML = `<b>${escapeHtml(name)}</b>${meta.tag ? ` (${escapeHtml(meta.tag)})` : ''} · ${mine.length} order` +
      (pending ? ` · <span class="pending">${DD.formatINR(pending)} udhaar baki</span>` : ' · hisaab clear ✅') +
      (meta.address || meta.pincode
        ? `<div class="order">📍 ${escapeHtml(meta.address)}${meta.pincode ? ' — ' + escapeHtml(meta.pincode) : ''}</div>` : '');
    list.innerHTML = warn + withBal.slice(-4).reverse().map((o) =>
      `<div class="order">${escapeHtml(o.item)} — ${DD.formatINR(o.amount)}${o.balance > 0 ? ` · baki ${DD.formatINR(o.balance)}` : ''} · ${o.status} · ${(o.createdAt || '').slice(0, 10)}</div>`).join('');
    const dueEntry = DD.dueList(state.orders, state.payments, DD.todayISO(), state.settings.reminderDays)
      .find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase());
    $('dd-due').innerHTML = dueEntry
      ? `<div class="order">${dueEntry.state === 'overdue' ? '🔴' : dueEntry.state === 'due-today' ? '🟠' : '🟢'} Udhaar <b>${DD.formatINR(dueEntry.pending)}</b> · due ${escapeHtml(dueEntry.dueDate || '—')}${dueEntry.daysOverdue ? ` (${dueEntry.daysOverdue} din overdue)` : ''}</div>`
      : '<div class="order">Udhaar baki nahi hai ✅</div>';
    if (!$('dd-f-customer').value) $('dd-f-customer').value = name;
    if (DD.looksLikePhone(name) && !$('dd-f-phone').value) $('dd-f-phone').value = name;
  }
  function renderCatalog() {
    const sel = $('dd-f-product');
    const cur = sel.value;
    sel.innerHTML = '<option value="">🏷️ Catalog se…</option>' + (state.products || []).map((p) =>
      `<option value="${p.id}">${escapeHtml(p.name)} — ${DD.formatINR(p.price)}</option>`).join('');
    sel.value = cur;
    sel.onchange = () => {
      const p = (state.products || []).find((x) => x.id === sel.value);
      if (!p) return;
      $('dd-f-item').value = p.name;
      const last = DD.lastRateFor(state.orders, chatName() || $('dd-f-customer').value.trim(), p.name);
      $('dd-f-amount').value = last ? last.rate : p.price;
      updateRateHint();
    };
  }
  function renderTemplates() {
    const wrap = $('dd-templates');
    wrap.innerHTML = '';
    for (const t of state.templates) {
      const b = document.createElement('button');
      b.className = 'tpl'; b.textContent = '✍️ ' + t.title;
      b.onclick = () => {
        const name = chatName() || $('dd-f-customer').value.trim();
        const latestRaw = [...(state.orders || [])].reverse()
          .find((o) => (o.customer || '').trim().toLowerCase() === name.trim().toLowerCase());
        const latest = latestRaw ? DD.withBalance(latestRaw, state.payments) : null;
        const ambiguous = DD.ambiguousCustomer(state.orders, name);
        const amt = ambiguous ? '{amount}'
          : latest ? (latest.balance > 0 ? latest.balance : latest.amount)
          : (Number($('dd-f-amount').value) * (Number($('dd-f-qty').value) || 1) || '{amount}');
        const paylink = DD.buildUpiLink({
          upi: state.settings.upi, shopName: state.settings.shopName,
          amount: typeof amt === 'number' ? amt : 0,
          note: latest ? latest.item : $('dd-f-item').value,
        });
        const dueEntry = DD.dueList(state.orders, state.payments, DD.todayISO(), state.settings.reminderDays)
          .find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase());
        const text = DD.renderTemplate(t.text, {
          name, shop: state.settings.shopName, upi: state.settings.upi || '{upi}',
          paylink: paylink || '{paylink}',
          item: latest ? latest.item : ($('dd-f-item').value || '{item}'),
          amount: t.id === 't-reminder' && dueEntry && !ambiguous ? dueEntry.pending : amt,
          due: dueEntry && dueEntry.dueDate ? dueEntry.dueDate : '{due}',
          payment: latest ? latest.payment : $('dd-f-payment').value,
          delivery: latest && latest.deliveryDate ? latest.deliveryDate : ($('dd-f-delivery').value || '{delivery}'),
        });
        $('dd-tpl-msg').textContent = insertIntoCompose(text)
          ? 'Message type ho gaya — check karke send aap dabaiye 👍'
          : 'Chat ka message box nahi mila. Pehle chat kholiye.';
      };
      wrap.appendChild(b);
    }
  }
  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function updateRateHint() {
    const customer = chatName() || $('dd-f-customer').value.trim();
    const item = $('dd-f-item').value.trim();
    const last = state ? DD.lastRateFor(state.orders, customer, item) : null;
    $('dd-rate-hint').textContent = last
      ? `💡 Pichla rate: ${customer} ko ${item} ${DD.formatINR(last.rate)} par diya tha (${last.date}).`
      : '';
  }
  $('dd-f-item').addEventListener('input', updateRateHint);
  $('dd-f-customer').addEventListener('input', updateRateHint);
  $('dd-reminder').onclick = async () => {
    state = await DD.loadState();
    const name = chatName() || $('dd-f-customer').value.trim();
    if (!name) { $('dd-due-msg').textContent = 'Pehle customer ki chat kholo.'; return; }
    if (DD.ambiguousCustomer(state.orders, name)) {
      $('dd-due-msg').textContent = '⚠️ Is naam ke ek se zyada number hain — amount galat ja sakta hai. Pehle dashboard me customer merge/check karo.';
      return;
    }
    const dueEntry = DD.dueList(state.orders, state.payments, DD.todayISO(), state.settings.reminderDays)
      .find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (!dueEntry) { $('dd-due-msg').textContent = 'Is customer ka udhaar baki nahi hai ✅'; return; }
    const tpl = state.templates.find((t) => t.id === 't-reminder') || state.templates[0];
    const paylink = DD.buildUpiLink({ upi: state.settings.upi, shopName: state.settings.shopName,
      amount: dueEntry.pending, note: `Udhaar ${state.settings.shopName}` });
    const text = DD.renderTemplate(tpl ? tpl.text : '', {
      name, shop: state.settings.shopName, amount: dueEntry.pending,
      due: dueEntry.dueDate || '{due}', item: dueEntry.items[0] || '',
      upi: state.settings.upi || '{upi}', paylink: paylink || '{paylink}' });
    $('dd-due-msg').textContent = insertIntoCompose(text)
      ? `Reminder type ho gaya (${DD.formatINR(dueEntry.pending)}) — check karke send aap dabaiye 👍`
      : 'Chat ka message box nahi mila. Pehle chat kholiye.';
  };
  $('dd-repeat').onclick = async () => {
    state = await DD.loadState();
    const name = chatName() || $('dd-f-customer').value.trim();
    const last = DD.lastOrderFor(state.orders, name);
    if (!last) { $('dd-due-msg').textContent = 'Is customer ka purana order nahi mila.'; return; }
    const d = DD.repeatOrderDraft(last);
    $('dd-f-customer').value = d.customer; $('dd-f-phone').value = d.phone;
    $('dd-f-item').value = d.item; $('dd-f-qty').value = d.qty;
    $('dd-f-amount').value = d.rate; $('dd-f-payment').value = d.payment;
    $('dd-f-note').value = d.note; $('dd-f-product').value = d.productId || '';
    $('dd-f-delivery').value = ''; $('dd-f-due').value = '';
    updateRateHint();
    $('dd-due-msg').textContent = `🔁 Pichla order bhar diya (${d.item} × ${d.qty} @ ${DD.formatINR(d.rate)}). Check karke "Order save karo" dabao.`;
  };
  $('dd-stage-msg').onclick = async () => {
    state = await DD.loadState();
    const name = chatName() || $('dd-f-customer').value.trim();
    const mine = (state.orders || []).map(DD.normalizeOrder).filter((o) =>
      (o.customer || '').trim().toLowerCase() === name.trim().toLowerCase() &&
      o.status !== 'Cancelled' && o.stage !== 'Delivered');
    const latest = mine.sort((a, b) =>
      String(a.createdAt || '').localeCompare(String(b.createdAt || ''))).pop();
    if (!latest) { $('dd-due-msg').textContent = 'Is customer ka chal raha (undelivered) order nahi mila.'; return; }
    $('dd-due-msg').textContent = insertIntoCompose(DD.stageMessage(latest, state.settings.shopName))
      ? `🚚 Status (${latest.stage}) type ho gaya — check karke send aap dabaiye 👍`
      : 'Chat ka message box nahi mila. Pehle chat kholiye.';
  };
  $('dd-followup').onclick = async () => {
    state = await DD.loadState();
    const name = chatName() || $('dd-f-customer').value.trim();
    if (!name) { $('dd-due-msg').textContent = 'Pehle customer ki chat kholo.'; return; }
    const f = DD.followUpList(state.orders, state.payments, state.customerMeta || {},
      DD.todayISO(), state.settings.reminderDays);
    const c = f.all.find((x) => x.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (!c) { $('dd-due-msg').textContent = 'Ye customer abhi order book me nahi hai.'; return; }
    const kind = c.risky ? 'risky' : c.isVip ? 'vip' : c.isRegular ? 'regular' : 'inactive';
    $('dd-due-msg').textContent = insertIntoCompose(
      DD.followUpMessage(c, state.settings.shopName, kind))
      ? '👋 Follow-up type ho gaya — check karke send aap dabaiye 👍'
      : 'Chat ka message box nahi mila. Pehle chat kholiye.';
  };
  $('dd-toggle').onclick = async () => {
    const p = $('dd-panel');
    p.hidden = !p.hidden;
    if (!p.hidden) await refresh();
  };
  $('dd-close').onclick = () => { $('dd-panel').hidden = true; };
  $('dd-add').onclick = async () => {
    const customer = $('dd-f-customer').value.trim();
    const item = $('dd-f-item').value.trim();
    const qty = Number($('dd-f-qty').value) || 1;
    const rate = Number($('dd-f-amount').value);
    const amount = Math.round(qty * rate * 100) / 100;
    if (!customer || !item || !(rate > 0)) {
      $('dd-msg').textContent = 'Naam, item aur rate bharna zaroori hai.';
      return;
    }
    state = await DD.loadState();
    // Grace mode (v0.3): order hamesha save hoga, free limit par bhi.
    const payment = $('dd-f-payment').value;
    const productId = $('dd-f-product').value || '';
    const order = {
      id: DD.uid(), customer, phone: DD.normalizePhone($('dd-f-phone').value) || '',
      item, qty, rate, amount, payment,
      status: payment === 'Paid' ? 'Paid' : 'Pending', stage: $('dd-f-stage').value || 'New',
      deliveryDate: $('dd-f-delivery').value || '', dueDate: $('dd-f-due').value || '', note: $('dd-f-note').value.trim(),
      productId, createdAt: new Date().toISOString(),
    };
    state.orders.push(order);
    if (productId) state.products = DD.decrementStock(state.products, productId, qty);
    if (payment === 'Paid') {
      state.payments.push({ id: DD.uid(), orderId: order.id, customer,
        amount, mode: $('dd-f-paidmode').value, date: DD.todayISO(), note: 'Order ke saath payment' });
    }
    try { await DD.saveState(state); }
    catch (e) {
      $('dd-msg').textContent = '⚠️ Order save nahi hua: ' + (e && e.message ? e.message : e) + ' — dashboard se backup lo.';
      return;
    }
    $('dd-msg').textContent = DD.overFreeLimit(state.orders, DD.isProActive(state.license))
      ? `✅ Order save ho gaya. Free limit (${DD.FREE_ORDERS_PER_MONTH}/mahina) paar hai — order hamesha save honge, Bill/QR Pro me milenge.`
      : '✅ Order save ho gaya.';
    $('dd-f-item').value = ''; $('dd-f-amount').value = ''; $('dd-f-note').value = '';
    $('dd-f-qty').value = 1; $('dd-f-product').value = ''; $('dd-f-due').value = ''; $('dd-rate-hint').textContent = '';
    renderCustomer(); renderCatalog(); renderTemplates();
  };

  let debounce = null;
  new MutationObserver(() => {
    if ($('dd-panel').hidden) return;
    clearTimeout(debounce);
    debounce = setTimeout(() => { if (chatName() !== lastName) renderCustomer(); }, 400);
  }).observe(document.documentElement, { childList: true, subtree: true });

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(() => { if (!$('dd-panel').hidden) refresh(); });
  }
})();
