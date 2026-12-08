---
name: field-api
description: Build apps, scripts and integrations on the TACHYON Field REST API with the field-sdk Rust and TypeScript clients. Use when code calls tachyon-field-api.txcloud.app, imports @tachyon-sdk/field or the field-sdk crate, or the user wants to read or write Field data (取引先・請求書・受注・在庫・予約・人事労務など) from their own program. Covers sign-in tokens, the x-operator-id / x-platform-id tenant headers, finding the right endpoint, errors, paging, idempotency and kind-tagged unions.
---

# TACHYON Field API で開発する

Field の REST API を自分のプログラムから呼ぶための手順。接続先は本番 `https://tachyon-field-api.txcloud.app` だけで、SDK もそこを既定にしている。書き込みは本物の会社のデータを変えるので、作成・更新・削除を実行する前に、どの会社の何を変えるかを利用者に確かめる。

## 1. SDK を入れる

| 言語 | 入れ方 |
|------|--------|
| Rust | `field-sdk = { git = "https://github.com/quantum-box/field-sdk" }`。再現性が要るなら `rev` か `tag` で固定する |
| TypeScript | npm にはまだ公開されていない（`npm view @tachyon-sdk/field` は 404）。このリポジトリを clone して `npm install <clone>/typescript` で入れる。`prepare` がビルドする |

SDK にない API は、同じヘッダーを付けて `fetch` / `reqwest` で直接呼ぶ（4 章）。

## 2. 認証：利用者本人のアクセストークン

すべての認証付きリクエストに `Authorization: Bearer <access token>` を付ける。トークンは Field の画面がサインインで受け取るものと同じで、短時間で切れる（`scripts/login.mjs` が有効な秒数を表示する）。401 が返り始めたら取り直す。

取り方は [references/auth.md](references/auth.md)。トークンやパスワードをコード・ログ・コミットに書かない。環境変数（`FIELD_API_TOKEN` など）から読む。

Field の画面で発行する API キーは、公開決済と顧客 Webhook の読み取りという 2 つの用途だけに使える。一般の読み書きには使えないので、API キーで作ろうとしない。

## 3. 会社（テナント）を指定する

Field は会社をヘッダーで受け取る。OpenAPI の定義には載っていないので、生成コードだけでは送られない。

- `x-operator-id`: 操作する会社の ID（`tn_` で始まる）
- `x-platform-id`: 本番は `tn_01hjjn348rn3t49zz6hvmfq67p`。SDK の既定値をそのまま使う

SDK の補助関数が両方を付ける。生成された `Configuration` を直接作らない。

```ts
import { VendorsApi, createFieldConfiguration } from '@tachyon-sdk/field'

const config = createFieldConfiguration({
  accessToken: process.env.FIELD_API_TOKEN!,
  operatorId: process.env.FIELD_OPERATOR_ID!,
})
const vendors = await new VendorsApi(config).listVendors({ limit: 50 })
```

```rust
use field_sdk::{apis::vendors_api, field};

let config = field::configuration(&token, &operator_id)?;
// status, search, limit, offset
let vendors = vendors_api::list_vendors(&config, None, None, Some(50), None).await?;
```

関数の引数は生成コードの `typescript/src/apis/*.ts`・`rust/src/apis/*.rs` を見て合わせる。上の例は形を示すだけ。

会社 ID が分からないときは、まず `GET /v1/erp/me` を呼ぶ。サインインした人が入れる会社の一覧（`tenants`）と既定の会社（`defaultTenantId`）が返る。`FIELD_TENANT_ID` 定数は Field を運営する会社自身の ID なので、利用者の会社の代わりに使わない。

トークンは正しいのに `403 PermissionDenied` になるときは、その人がその会社に入れないか、その操作の権限がない。会社 ID と、Field の画面で同じ操作ができるかを確かめる。

## 4. 使う API を探す

1. [references/endpoints.md](references/endpoints.md) で業務の分類（タグ）と代表的なパスを見る
2. このリポジトリの `openapi.yaml` で詳細を読む。`grep -n "^  /v1/erp/vendors" openapi.yaml` でパスを探し、`components.schemas` でリクエストとレスポンスの型を確かめる
3. 生成コードでは、タグごとに `XxxApi`（TypeScript）/ `xxx_api`（Rust）にまとまっている。関数名は `operationId` を言語の命名に直したもの

この SDK は契約の版 `openapi.yaml` の `info.version` 時点で生成されている。本番の API はそれより新しく、SDK にない API もある。必要な API が見つからなければ、ヘッダーを同じにして直接呼び、SDK の作り直し（`scripts/sync-spec.sh` → `scripts/generate.sh`）を依頼する。

```ts
const res = await fetch(`https://tachyon-field-api.txcloud.app${path}`, {
  headers: {
    Authorization: `Bearer ${token}`,
    'x-operator-id': operatorId,
    'x-platform-id': 'tn_01hjjn348rn3t49zz6hvmfq67p',
    'content-type': 'application/json',
  },
})
```

## 5. 書くときの決まり

エラー、ページ送り、二重登録の防ぎ方、`kind` で分かれる型は [references/conventions.md](references/conventions.md) にまとめた。要点：

- エラー本文は `{ code, message, requestId }`。500 の `message` は常に同じ文言なので解析しない。問い合わせには `requestId`（= `x-request-id` ヘッダー）を添える
- 一覧は多くが `limit` / `offset`。期間は `from` / `to`
- `Idempotency-Key` を受け付ける作成 API では、再試行に同じキーを付ける
- `kind` で分かれる型は、知らない `kind` が来ても落ちないように既定の分岐を必ず書く

## 6. 動作を確かめる

- 接続だけ確かめるなら `GET /v1/field/client-capabilities`。トークンと会社のヘッダーが正しければ 200、トークンがなければ 401 `UNAUTHORIZED`
- SDK 自体の確認：`cargo test --manifest-path rust/Cargo.toml --test smoke -- --ignored`、`cd typescript && npm run smoke`（`FIELD_API_TOKEN` があれば認証付きも試す）
- 書き込みを試すときは、本番の取引に混ざらない検証用の会社を使う
