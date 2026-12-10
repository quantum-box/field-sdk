// 発表画面とこの拡張機能のあいだで使うメッセージの決まりごと。
// 拡張機能の中（content.js と background.js）と Node のテストの両方から読む。
// ここには chrome.* を使わない関数だけを置く。
(function (root) {
  'use strict';

  const CHANNEL = 'tachyon-field-presenter';
  const MAX_URL_LENGTH = 2048;
  const MAX_REQUEST_ID_LENGTH = 200;
  const REQUEST_TYPES = ['ping', 'open-url', 'show-presenter', 'close-opened'];

  const ERRORS = {
    invalidUrl: '開けないアドレスです（http または https のアドレスだけ開けます）',
    notPresenter: '発表画面以外からは操作できません',
    unknown: 'うまく動きませんでした。もう一度お試しください',
    noTab: 'タブが見つかりません',
    extensionReloaded: '拡張機能が更新されました。ページを読み込み直してください',
  };

  // Field の画面かどうか。PR のプレビュー（pr123--fieldv2.txcloud.app）と手元の開発用も含む。
  function isFieldLocation(protocol, hostname) {
    if (protocol === 'https:') {
      return (
        hostname === 'fieldv2.txcloud.app' ||
        hostname === 'app.txfield.com' ||
        /^pr\d+--fieldv2\.txcloud\.app$/.test(hostname)
      );
    }
    if (protocol === 'http:') {
      return hostname === 'localhost' || hostname === '127.0.0.1';
    }
    return false;
  }

  // 発表画面のパスかどうか（発表画面のアドレスは /present で終わる）。
  function isPresenterPath(pathname) {
    return typeof pathname === 'string' && pathname.includes('/present');
  }

  // 文字列のアドレスが Field の発表画面かどうか。background.js が送り主を確かめるのに使う。
  function isPresenterPageUrl(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }
    return isFieldLocation(parsed.protocol, parsed.hostname) && isPresenterPath(parsed.pathname);
  }

  // 開いてよいアドレスなら正規化した文字列を、だめなら null を返す。
  function validateOpenUrl(url) {
    if (typeof url !== 'string' || url.length === 0 || url.length > MAX_URL_LENGTH) {
      return null;
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (parsed.username !== '' || parsed.password !== '') {
      return null;
    }
    const normalized = parsed.href;
    if (normalized.length > MAX_URL_LENGTH) {
      return null;
    }
    return normalized;
  }

  // 発表画面から来たメッセージを読む。
  // - この拡張機能あてでなければ null（黙って無視する）。
  // - 形は合っているが中身がだめなら { type, requestId, error }。
  // - 正しければ { type, requestId, url? }。
  function parsePageMessage(data) {
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return null;
    }
    if (data.channel !== CHANNEL || data.direction !== 'to-extension') {
      return null;
    }
    if (!REQUEST_TYPES.includes(data.type)) {
      return null;
    }
    if (
      typeof data.requestId !== 'string' ||
      data.requestId.length === 0 ||
      data.requestId.length > MAX_REQUEST_ID_LENGTH
    ) {
      return null;
    }
    if (data.type === 'open-url') {
      const url = validateOpenUrl(data.url);
      if (url === null) {
        return { type: data.type, requestId: data.requestId, error: ERRORS.invalidUrl };
      }
      return { type: data.type, requestId: data.requestId, url };
    }
    return { type: data.type, requestId: data.requestId };
  }

  function readyMessage(version, requestId) {
    const message = { channel: CHANNEL, direction: 'to-page', type: 'ready', version };
    if (typeof requestId === 'string') {
      message.requestId = requestId;
    }
    return message;
  }

  function resultMessage(version, requestId, ok, error) {
    const message = { channel: CHANNEL, direction: 'to-page', type: 'result', requestId, ok, version };
    if (!ok) {
      message.error = typeof error === 'string' && error !== '' ? error : ERRORS.unknown;
    }
    return message;
  }

  const api = Object.freeze({
    CHANNEL,
    MAX_URL_LENGTH,
    REQUEST_TYPES,
    ERRORS,
    isFieldLocation,
    isPresenterPath,
    isPresenterPageUrl,
    validateOpenUrl,
    parsePageMessage,
    readyMessage,
    resultMessage,
  });

  if (typeof module === 'object' && module !== null && module.exports) {
    module.exports = api;
  } else {
    root.TachyonFieldPresenter = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
