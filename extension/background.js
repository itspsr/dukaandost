'use strict';
importScripts('lib.js');

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('dd-daily-check', { periodInMinutes: 24 * 60, delayInMinutes: 1 });
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create('dd-daily-check', { periodInMinutes: 24 * 60, delayInMinutes: 1 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'dd-daily-check') return;
  const { orders, payments, settings, license } = await DD.loadState();
  if (!DD.isProLicense(license)) return; // reminders are a Pro feature
  const today = DD.todayISO();
  const stale = DD.pendingOrders(orders, today, payments)
    .filter((o) => o.daysPending >= (Number(settings.reminderDays) || 2));
  const dueToday = orders.filter((o) =>
    o.deliveryDate === today && o.status !== 'Delivered' && o.status !== 'Cancelled');
  if (stale.length) {
    const total = stale.reduce((s, o) => s + (Number(o.balance) || 0), 0);
    chrome.notifications.create('dd-pending', {
      type: 'basic', iconUrl: 'icons/icon128.png',
      title: `DukaanDost: ${stale.length} payment pending`,
      message: `${DD.formatINR(total)} pending hai. Sabse purana: ${stale[0].customer} (${stale[0].daysPending} din). Dashboard kholiye.`,
    });
  }
  if (dueToday.length) {
    chrome.notifications.create('dd-delivery', {
      type: 'basic', iconUrl: 'icons/icon128.png',
      title: `DukaanDost: aaj ${dueToday.length} delivery hai`,
      message: dueToday.slice(0, 3).map((o) => `${o.customer} — ${o.item}`).join('\n'),
    });
  }
});

chrome.notifications.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('app.html') });
});
