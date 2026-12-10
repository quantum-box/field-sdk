// 発表画面のタブから頼まれて、同じウィンドウの中でタブを開く・切り替える・閉じる。
// 「tabs」権限は使わない。自分で開いたタブと、頼んできたタブだけを動かす。
'use strict';

importScripts('protocol.js');

const P = globalThis.TachyonFieldPresenter;

// 発表画面のタブ ID → そのタブのために開いたタブ ID。
// サービスワーカーが止まっても消えないよう chrome.storage.session に置く。
const STORAGE_KEY = 'openedTabByPresenterTab';

async function loadMap() {
  const stored = await chrome.storage.session.get(STORAGE_KEY);
  return stored[STORAGE_KEY] || {};
}

async function saveMap(map) {
  await chrome.storage.session.set({ [STORAGE_KEY]: map });
}

// 読み書きが重ならないよう、頼まれごとは 1 つずつ順に片付ける。
let queue = Promise.resolve();
function serialize(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function getTab(tabId) {
  try {
    return await chrome.tabs.get(tabId);
  } catch {
    return null;
  }
}

async function focusWindow(windowId) {
  await chrome.windows.update(windowId, { focused: true });
}

async function openUrl(presenterTab, url) {
  const map = await loadMap();
  const key = String(presenterTab.id);
  const existingId = map[key];
  const existing = typeof existingId === 'number' ? await getTab(existingId) : null;

  let openedTab;
  if (existing && existing.windowId === presenterTab.windowId) {
    openedTab = await chrome.tabs.update(existing.id, { url, active: true });
  } else {
    openedTab = await chrome.tabs.create({
      url,
      windowId: presenterTab.windowId,
      index: presenterTab.index + 1,
      openerTabId: presenterTab.id,
      active: true,
    });
  }
  map[key] = openedTab.id;
  await saveMap(map);
  await focusWindow(presenterTab.windowId);
}

async function showPresenter(presenterTab) {
  await chrome.tabs.update(presenterTab.id, { active: true });
  await focusWindow(presenterTab.windowId);
}

async function closeOpened(presenterTab) {
  const map = await loadMap();
  const key = String(presenterTab.id);
  const openedId = map[key];
  if (typeof openedId === 'number') {
    delete map[key];
    await saveMap(map);
    if (await getTab(openedId)) {
      await chrome.tabs.remove(openedId);
    }
  }
  await showPresenter(presenterTab);
}

async function handle(message, presenterTab) {
  switch (message.type) {
    case 'open-url': {
      const url = P.validateOpenUrl(message.url);
      if (url === null) {
        return { ok: false, error: P.ERRORS.invalidUrl };
      }
      await openUrl(presenterTab, url);
      return { ok: true };
    }
    case 'show-presenter':
      await showPresenter(presenterTab);
      return { ok: true };
    case 'close-opened':
      await closeOpened(presenterTab);
      return { ok: true };
    default:
      return { ok: false, error: P.ERRORS.unknown };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 自分の content script から来たものだけを扱う。タブ ID はメッセージからではなく送り主から取る。
  if (sender.id !== chrome.runtime.id || !sender.tab || typeof sender.tab.id !== 'number') {
    return false;
  }
  if (!message || message.channel !== P.CHANNEL) {
    return false;
  }
  if (sender.frameId !== 0 || !P.isPresenterPageUrl(sender.url)) {
    sendResponse({ ok: false, error: P.ERRORS.notPresenter });
    return false;
  }
  const presenterTab = sender.tab;
  serialize(() => handle(message, presenterTab))
    .then(sendResponse)
    .catch(() => sendResponse({ ok: false, error: P.ERRORS.unknown }));
  return true;
});

// タブが閉じられたら対応表から外す。
chrome.tabs.onRemoved.addListener((tabId) => {
  serialize(async () => {
    const map = await loadMap();
    let changed = false;
    for (const [presenterId, openedId] of Object.entries(map)) {
      if (presenterId === String(tabId) || openedId === tabId) {
        delete map[presenterId];
        changed = true;
      }
    }
    if (changed) {
      await saveMap(map);
    }
  });
});
