// Field の画面に入り、発表画面からのメッセージを background.js に取り次ぐ。
// ページの中身は読まない。protocol.js を先に読み込んでおくこと（manifest.json の順番）。
(function () {
  'use strict';

  const P = globalThis.TachyonFieldPresenter;
  if (!P || !P.isFieldLocation(location.protocol, location.hostname)) {
    return;
  }

  const version = chrome.runtime.getManifest().version;
  const origin = location.origin;

  function post(message) {
    window.postMessage(message, origin);
  }

  async function forward(request) {
    try {
      const response = await chrome.runtime.sendMessage({
        channel: P.CHANNEL,
        type: request.type,
        url: request.url,
      });
      if (response && response.ok === true) {
        post(P.resultMessage(version, request.requestId, true));
      } else {
        post(P.resultMessage(version, request.requestId, false, response && response.error));
      }
    } catch {
      // 拡張機能を更新・再読み込みすると、古いページの中のこのスクリプトは background とつながらなくなる。
      post(P.resultMessage(version, request.requestId, false, P.ERRORS.extensionReloaded));
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.origin !== origin) {
      return;
    }
    if (!P.isPresenterPath(location.pathname)) {
      return;
    }
    const request = P.parsePageMessage(event.data);
    if (request === null) {
      return;
    }
    if (request.type === 'ping') {
      post(P.readyMessage(version, request.requestId));
      return;
    }
    if (request.error) {
      post(P.resultMessage(version, request.requestId, false, request.error));
      return;
    }
    forward(request);
  });

  post(P.readyMessage(version));
})();
