# TACHYON Field SDK プラグイン

Claude Code や Codex で、TACHYON Field の REST API を使うプログラムを書くためのプラグインです。`field-api` skill が、サインインで受け取るトークン、会社を指定するヘッダー、使う API の探し方、エラーやページ送りの決まり、Rust / TypeScript の SDK の使い方を案内します。

## Claude Code

このリポジトリのルートで起動すると、手元のプラグインを試せます。

```sh
claude --plugin-dir ./plugins/field-sdk
```

続けて使う場合は、Claude Code の入力欄から登録します。

```text
/plugin marketplace add quantum-box/field-sdk
/plugin install field-sdk@field-sdk
/reload-plugins
```

`/field-sdk:field-api 取引先の一覧を CSV に書き出す TypeScript のスクリプトを書いて` で動作を確かめられます。

## Codex

このリポジトリのルートでインストールします。

```sh
codex plugin marketplace add .
codex plugin add field-sdk@field-sdk
```

新しいチャットで「TACHYON Field の API で取引先の一覧を取得して」と依頼すると skill が使われます。

## できること

| 会話での依頼 | skill が案内すること |
| --- | --- |
| 「Field の請求書を毎朝取り込むバッチを Rust で書いて」 | SDK の入れ方、トークンの取り直し、会社のヘッダー、ページ送り |
| 「この 403 はなぜ？」 | トークン・会社 ID・権限のどれが原因かの切り分け |
| 「予約を作る API はどれ？」 | 業務ごとの API の地図と `openapi.yaml` の読み方 |
| 「SDK に載っていない API を呼びたい」 | 同じヘッダーで直接呼ぶ方法と、SDK の作り直し |
| 「発注書の作成を再試行しても二重にならないようにして」 | `Idempotency-Key` の使い方 |

API はサインインした本人の権限で動きます。書き込みは本番の会社のデータを変えるため、skill は実行前に対象の会社と内容を確かめるよう案内します。
