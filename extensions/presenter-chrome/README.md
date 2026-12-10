# TACHYON Field 発表画面ヘルパー（Chrome 拡張機能）

オンライン商談（Google Meet など）で TACHYON Field の「発表画面」を画面共有しているときに、
Field が次に見せる資料のページ（社内の資料、Google スライドなど）を、
**発表画面と同じウィンドウの新しいタブ**で開くための Chrome 拡張機能です。

- 同じウィンドウで開くので、画面共有（ウィンドウ共有）にそのまま映ります。
- 自分の Chrome で開くので、ふだんログインしている状態のまま資料を見せられます。
- 資料を見せ終わったら、Field の合図で発表画面のタブに戻ります。

ふつうの Web ページだけでは、ポップアップのブロックやタブの切り替えができないため、この拡張機能で補います。

## 入れ方

1. このフォルダ（`extensions/presenter-chrome`）を手元に用意します。
   リポジトリを `git clone` するか、GitHub の「Code → Download ZIP」で取ってきて展開します。
2. Chrome のアドレス欄に `chrome://extensions` と入れて開きます。
3. 右上の「デベロッパーモード」をオンにします。
4. 「パッケージ化されていない拡張機能を読み込む」を押し、`presenter-chrome` フォルダを選びます。
5. 一覧に「TACHYON Field 発表画面ヘルパー」が出れば完了です。

フォルダの中身を新しくしたときは、同じ画面で拡張機能の「更新」（くるっと回る矢印）を押し、
開いている Field のページを読み込み直してください。

## 使い方

1. Field で商談を開き、「発表画面」を開きます。
2. Google Meet などで画面を共有するときは、**「ウィンドウ」か「画面全体」**を選びます。
   「タブ」だけを共有すると、新しく開いたタブは相手に見えません。
3. 話を進めると、Field が選んだ資料が発表画面のすぐ右のタブで開きます。
   次の資料も同じタブの中で切り替わるので、タブが増え続けることはありません。
4. Field が発表画面に戻るよう合図すると、発表画面のタブに戻ります。

## できること・できないこと

できること

- Field の発表画面から送られた `http://` か `https://` のアドレスを、同じウィンドウの新しいタブで開く。
- そのタブを次の資料に切り替える、閉じる。
- 発表画面のタブに戻す。

できないこと・しないこと

- Field の画面（`fieldv2.txcloud.app`、`app.txfield.com`、PR の確認用 `prNNN--fieldv2.txcloud.app`、
  手元の `localhost` / `127.0.0.1`）以外では何もしません。Field の中でも、発表画面（アドレスが `/present` で終わる画面）からの合図しか受け付けません。
- `javascript:`、`data:`、`file:`、`chrome:` などのアドレスや、ユーザー名・パスワード入りのアドレス、2048 文字を超えるアドレスは開きません。
- ページの中身やタブのアドレス・タイトルは読みません。ほかのタブには触りません（自分で開いたタブと発表画面のタブだけを動かします）。
- 外部への通信、利用状況の記録、外から取ってきたプログラムの実行はしません。

求める権限は `storage` だけです。「発表画面のタブ」と「そのために開いたタブ」の組を、
Chrome を閉じるまでのあいだ覚えておくのに使います。

## 開発者向け: メッセージの決まりごと

発表画面のページと拡張機能は `window.postMessage` でやりとりします。
送るときの宛先（targetOrigin）はページ自身のオリジン（`location.origin`）にします。
どのメッセージにも `channel: 'tachyon-field-presenter'` が入ります。

### ページ → 拡張機能

```ts
{
  channel: 'tachyon-field-presenter',
  direction: 'to-extension',
  type: 'ping' | 'open-url' | 'show-presenter' | 'close-opened',
  requestId: string, // 1〜200 文字。返事にそのまま入って返ってくる
  url?: string,      // open-url のときだけ
}
```

| type | すること | 返事 |
|------|----------|------|
| `ping` | 拡張機能が入っているかを確かめる | `ready`（`requestId` つき） |
| `open-url` | `url` を発表画面のすぐ右のタブで開き、そのタブを前に出してウィンドウを手前にする。この発表画面のために前に開いたタブが同じウィンドウに残っていれば、新しく作らずにそのタブで `url` を開く | `result` |
| `show-presenter` | 発表画面のタブを前に出し、ウィンドウを手前にする | `result` |
| `close-opened` | この発表画面のために開いたタブがあれば閉じ、発表画面のタブを前に出す | `result` |

### 拡張機能 → ページ

```ts
{
  channel: 'tachyon-field-presenter',
  direction: 'to-page',
  type: 'ready' | 'result',
  requestId?: string, // ping と各操作への返事のとき
  ok?: boolean,       // result のとき
  error?: string,     // result で ok が false のとき。短い日本語
  version: string,    // 拡張機能の版（manifest.json の version）
}
```

- `ready` は、拡張機能がページに入ったときに 1 回（`requestId` なし）と、`ping` への返事（`requestId` あり）で送ります。
  ページの準備より先に送られて取りこぼすことがあるので、ページからは `ping` で確かめてください。
- 拡張機能が入っていないときは何も返ってきません。ページ側で待ち時間を決めて、返事がなければ「入っていない」と扱ってください。
- 受け付ける条件: `event.source === window`、`event.origin === location.origin`、形が上のとおり、`location.pathname` に `/present` を含む。
  どれかに外れたメッセージには返事をしません（`open-url` のアドレスだけがだめなときは `ok: false` を返します）。

### ページ側の例

```js
const CHANNEL = 'tachyon-field-presenter';

function request(type, extra = {}, timeoutMs = 1500) {
  const requestId = crypto.randomUUID();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      window.removeEventListener('message', onMessage);
      resolve(null); // 拡張機能が入っていない
    }, timeoutMs);
    function onMessage(event) {
      const data = event.data;
      if (event.source !== window || event.origin !== location.origin) return;
      if (!data || data.channel !== CHANNEL || data.direction !== 'to-page') return;
      if (data.requestId !== requestId) return;
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      resolve(data);
    }
    window.addEventListener('message', onMessage);
    window.postMessage({ channel: CHANNEL, direction: 'to-extension', type, requestId, ...extra }, location.origin);
  });
}

await request('ping');                                         // { type: 'ready', version, ... } か null
await request('open-url', { url: 'https://example.com/doc' }); // { type: 'result', ok: true, ... }
await request('show-presenter');
await request('close-opened');
```

### ファイル

| ファイル | 中身 |
|----------|------|
| `manifest.json` | 拡張機能の設定（Manifest V3） |
| `protocol.js` | アドレスの確かめ方とメッセージの読み方。`content.js`・`background.js`・テストで共通に使う |
| `content.js` | Field のページに入り、発表画面からのメッセージを `background.js` に取り次ぐ |
| `background.js` | タブを開く・切り替える・閉じる。メッセージの中のタブ番号は使わず、送ってきたタブを使う |
| `test/` | `node --test` で動くテスト |

ビルドはありません。テストはこのフォルダで `node --test` を実行します（Node.js 22 以上）。
