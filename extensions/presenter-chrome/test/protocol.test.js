'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = require('../protocol.js');

test('validateOpenUrl: http と https のアドレスは通す', () => {
  assert.equal(
    P.validateOpenUrl('https://docs.google.com/presentation/d/abc/edit'),
    'https://docs.google.com/presentation/d/abc/edit',
  );
  assert.equal(P.validateOpenUrl('http://intranet.example.com/a?b=1#c'), 'http://intranet.example.com/a?b=1#c');
  assert.equal(P.validateOpenUrl('HTTPS://Example.com'), 'https://example.com/');
});

test('validateOpenUrl: http/https 以外は通さない', () => {
  for (const url of [
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'chrome://settings',
    'chrome-extension://abc/page.html',
    'about:blank',
    'blob:https://example.com/uuid',
    'ftp://example.com/',
    'view-source:https://example.com',
  ]) {
    assert.equal(P.validateOpenUrl(url), null, url);
  }
});

test('validateOpenUrl: 形の崩れたもの・ユーザー名付き・長すぎるものは通さない', () => {
  assert.equal(P.validateOpenUrl(''), null);
  assert.equal(P.validateOpenUrl('not a url'), null);
  assert.equal(P.validateOpenUrl('/relative/path'), null);
  assert.equal(P.validateOpenUrl(undefined), null);
  assert.equal(P.validateOpenUrl(123), null);
  assert.equal(P.validateOpenUrl({ href: 'https://example.com' }), null);
  assert.equal(P.validateOpenUrl('https://user:pass@example.com/'), null);
  assert.equal(P.validateOpenUrl('https://user@example.com/'), null);
  const base = 'https://example.com/';
  const longest = base + 'a'.repeat(P.MAX_URL_LENGTH - base.length);
  assert.equal(P.validateOpenUrl(longest), longest);
  assert.equal(P.validateOpenUrl(longest + 'a'), null);
});

test('isFieldLocation: Field の画面だけを認める', () => {
  assert.ok(P.isFieldLocation('https:', 'fieldv2.txcloud.app'));
  assert.ok(P.isFieldLocation('https:', 'app.txfield.com'));
  assert.ok(P.isFieldLocation('https:', 'pr123--fieldv2.txcloud.app'));
  assert.ok(P.isFieldLocation('http:', 'localhost'));
  assert.ok(P.isFieldLocation('http:', '127.0.0.1'));

  assert.ok(!P.isFieldLocation('https:', 'other.txcloud.app'));
  assert.ok(!P.isFieldLocation('https:', 'prx--fieldv2.txcloud.app'));
  assert.ok(!P.isFieldLocation('https:', 'pr1--fieldv2.txcloud.app.evil.com'));
  assert.ok(!P.isFieldLocation('https:', 'evil-pr1--fieldv2.txcloud.app'));
  assert.ok(!P.isFieldLocation('http:', 'fieldv2.txcloud.app'));
  assert.ok(!P.isFieldLocation('https:', 'example.com'));
  assert.ok(!P.isFieldLocation('file:', ''));
});

test('isFieldPageUrl: Field の画面ならどれでも認め、ほかのサイトは認めない', () => {
  assert.ok(P.isFieldPageUrl('https://fieldv2.txcloud.app/v1beta/tn_x/deals/d_1/present'));
  assert.ok(P.isFieldPageUrl('http://localhost:5173/deals/1/present?x=1'));
  assert.ok(P.isFieldPageUrl('https://fieldv2.txcloud.app/v1beta/tn_x/deals/d_1'));
  assert.ok(P.isFieldPageUrl('https://app.txfield.com/'));
  assert.ok(!P.isFieldPageUrl('https://other.txcloud.app/present'));
  assert.ok(!P.isFieldPageUrl('https://example.com/present'));
  assert.ok(!P.isFieldPageUrl(undefined));
  assert.ok(!P.isFieldPageUrl('nope'));
});

const base = { channel: 'tachyon-field-presenter', direction: 'to-extension' };

test('parsePageMessage: 正しいメッセージを読む', () => {
  assert.deepEqual(P.parsePageMessage({ ...base, type: 'ping', requestId: 'r1' }), {
    type: 'ping',
    requestId: 'r1',
  });
  assert.deepEqual(P.parsePageMessage({ ...base, type: 'show-presenter', requestId: 'r2' }), {
    type: 'show-presenter',
    requestId: 'r2',
  });
  assert.deepEqual(P.parsePageMessage({ ...base, type: 'close-opened', requestId: 'r3' }), {
    type: 'close-opened',
    requestId: 'r3',
  });
  assert.deepEqual(
    P.parsePageMessage({ ...base, type: 'open-url', requestId: 'r4', url: 'https://example.com/doc' }),
    { type: 'open-url', requestId: 'r4', url: 'https://example.com/doc' },
  );
});

test('parsePageMessage: open-url のアドレスがだめなら理由つきで返す', () => {
  const parsed = P.parsePageMessage({ ...base, type: 'open-url', requestId: 'r5', url: 'javascript:alert(1)' });
  assert.equal(parsed.requestId, 'r5');
  assert.equal(parsed.url, undefined);
  assert.equal(parsed.error, P.ERRORS.invalidUrl);
  assert.equal(P.parsePageMessage({ ...base, type: 'open-url', requestId: 'r6' }).error, P.ERRORS.invalidUrl);
});

test('parsePageMessage: この拡張機能あてでないものは無視する', () => {
  for (const data of [
    null,
    undefined,
    'string',
    42,
    [],
    {},
    { ...base, channel: 'other', type: 'ping', requestId: 'r' },
    { ...base, direction: 'to-page', type: 'ready', requestId: 'r' },
    { ...base, type: 'unknown', requestId: 'r' },
    { ...base, type: 'ping' },
    { ...base, type: 'ping', requestId: '' },
    { ...base, type: 'ping', requestId: 1 },
    { ...base, type: 'ping', requestId: 'x'.repeat(201) },
  ]) {
    assert.equal(P.parsePageMessage(data), null, JSON.stringify(data));
  }
});

test('readyMessage / resultMessage: 返すメッセージの形', () => {
  const head = { channel: 'tachyon-field-presenter', direction: 'to-page' };
  assert.deepEqual(P.readyMessage('0.1.0'), { ...head, type: 'ready', version: '0.1.0' });
  assert.deepEqual(P.readyMessage('0.1.0', 'r1'), { ...head, type: 'ready', version: '0.1.0', requestId: 'r1' });
  assert.deepEqual(P.resultMessage('0.1.0', 'r2', true), {
    ...head,
    type: 'result',
    requestId: 'r2',
    ok: true,
    version: '0.1.0',
  });
  assert.deepEqual(P.resultMessage('0.1.0', 'r3', false, 'だめ'), {
    ...head,
    type: 'result',
    requestId: 'r3',
    ok: false,
    error: 'だめ',
    version: '0.1.0',
  });
  assert.equal(P.resultMessage('0.1.0', 'r4', false).error, P.ERRORS.unknown);
});

test('manifest.json: Manifest V3 で、権限は storage だけ', () => {
  const dir = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.optional_permissions, undefined);
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.deepEqual(manifest.content_scripts[0].js, ['protocol.js', 'content.js']);
  for (const file of ['background.js', 'content.js', 'protocol.js']) {
    assert.ok(fs.existsSync(path.join(dir, file)), file);
  }
});

test('ストア用の manifest.json は本番の Field だけで動き、アイコンがそろっている', async () => {
  const { storeManifest } = await import('../scripts/package.mjs');
  const dir = path.join(__dirname, '..');
  const source = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const store = storeManifest(source);
  assert.deepEqual(store.content_scripts[0].matches, [
    'https://fieldv2.txcloud.app/*',
    'https://app.txfield.com/*',
  ]);
  assert.equal(store.version, source.version);
  assert.ok(source.content_scripts[0].matches.includes('http://localhost/*'), '元の設定は変えない');
  assert.ok([...store.description].length <= 132);
  for (const [size, file] of Object.entries(store.icons)) {
    const png = fs.readFileSync(path.join(dir, file));
    assert.equal(png.readUInt32BE(16), Number(size), file);
    assert.equal(png.readUInt32BE(20), Number(size), file);
  }
});
