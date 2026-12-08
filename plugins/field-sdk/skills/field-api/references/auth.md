# アクセストークンの取り方

Field API は利用者本人のアクセストークン（Cognito のアクセストークン）で動く。トークンでできることは、その人が Field の画面でできることと同じ。

どの方法でも、秘密の値は環境変数から渡す。コマンド履歴に残したくなければ、シェルの設定で履歴から外すか、パスワード管理ツールから読み込む。

## A. Field にサインイン済みのブラウザから

ブラウザの開発者ツールで、Field の API へのリクエストの `Authorization: Bearer …` をコピーする。試しに呼ぶだけならこれが一番早い。

長く使うなら、ブラウザの `localStorage['tachyon.field.auth.refresh']` にあるリフレッシュトークンから取り直す。

```bash
export FIELD_API_TOKEN="$(FIELD_REFRESH_TOKEN='…' node scripts/login.mjs)"
```

## B. メールアドレスとパスワードで

```bash
export FIELD_API_TOKEN="$(FIELD_USERNAME=you@example.com FIELD_PASSWORD='…' node scripts/login.mjs)"
```

`scripts/login.mjs` は画面と同じサインイン処理を呼び、アクセストークンだけを出力する。パスワード変更や多要素認証などの追加手順を求められたら、先に画面でサインインを済ませて A を使う。

## C. Tachyon CLI でサインイン済みなら

```bash
P=~/Library/Application\ Support/tachyon/profiles/admin.json
export FIELD_API_TOKEN="$(jq -r .access_token "$P")"
export FIELD_OPERATOR_ID="$(jq -r .operator_id "$P")"
```

## 長く動かすプログラムでは

アクセストークンは短時間で切れる。サーバーや定期実行のプログラムでは、401 を受けたらリフレッシュトークンで取り直して 1 回だけ再試行する。`scripts/login.mjs` の `REFRESH_TOKEN_AUTH` の呼び方を参考にする。リフレッシュトークンはパスワードと同じ扱いで、秘密情報の置き場（シークレット管理）に入れる。

## うまくいかないとき

| 応答 | 原因 |
|------|------|
| 401 `UNAUTHORIZED` | トークンがない、切れた、または形式が違う。`Bearer ` を付け忘れていないか |
| 400 `x-operator-id header is required` など | 会社のヘッダーがない。SDK の補助関数を使う |
| 403 `PermissionDenied` | その人がその会社に入れない、またはその操作の権限がない |
