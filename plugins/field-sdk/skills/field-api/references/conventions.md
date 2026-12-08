# API の決まり

## エラー

失敗したときの本文は共通で `ErrorResponse` の形。

```json
{ "code": "NOT_FOUND", "message": "…", "requestId": "…" }
```

- `code` で分岐する（`BAD_REQUEST`、`UNAUTHORIZED`、`NOT_FOUND` など）。`message` の文言で分岐しない
- 500 の `message` は常に `Internal server error`。詳細はサーバー側の記録にしかない
- `requestId` は応答ヘッダー `x-request-id` と同じ値。不具合を問い合わせるときに添える
- 一部の API は独自のエラー型を返す（例：請求書の取り消しの `InvoiceVoidErrorResponse`）。`openapi.yaml` の各 API の `responses` を確かめる

| 状態 | 意味 | 対応 |
|------|------|------|
| 400 | 入力が正しくない、または会社のヘッダーがない | 入力を直す。再試行しても同じ |
| 401 | トークンがない・切れた | トークンを取り直して 1 回だけ再試行 |
| 403 | その会社・その操作の権限がない | 会社 ID と、画面で同じ操作ができるかを確かめる |
| 404 | ない、または見えない | ID と会社の組み合わせを確かめる |
| 409 | 状態が合わない、または二重登録 | 最新の状態を読み直してから判断する |
| 5xx | サーバー側の失敗 | 書き込みは、反映されていないかを読んで確かめてから再試行する |

## 一覧とページ送り

形は API ごとに違うので、`openapi.yaml` の応答の型を見て合わせる。

- 多くは `limit` / `offset` で区切り、応答は `{ items: [...] }` だけ。返ってきた件数が `limit` より少なければ最後のページ
- `hasMore`（`has_more`）、`nextCursor`、`totalCount` を返す API もある。あればそれに従う
- 期間で絞る API は `from` / `to`。両端を含むかは API の説明を見る

## 書き込みと二重登録

- `Idempotency-Key` ヘッダーを受け付ける API がある（例：発注書の作成、予約の取り消し）。再試行には最初と同じキーと同じ内容を送る。同じキーで内容が違えば 409
- 受け付けない API の再試行は、先に一覧や詳細を読み、前の呼び出しが反映されていないことを確かめてから行う
- 状態は専用の API で進める。例：発注書は下書きで作り、承認は `/api/approvals` で行う。作成時に状態を指定すると 400

## 値の形

- 項目名は `camelCase`（一部の古い API は `snake_case`）
- ID は種類ごとの接頭辞付きの文字列（会社は `tn_…`）。数値として扱わない
- 金額は多くが円単位の整数（`int64`）だが、10 進数の文字列や `number` の項目もある。項目ごとに型を見て、浮動小数で合計しない
- 日付は `YYYY-MM-DD`（日本時間の日付として扱う API が多い）
- 値がないことは `null` で表す。生成コードでは `T | null`（TypeScript）、`Option<Option<T>>` になる項目がある（Rust）

## `kind` で分かれる型

請求先など、`kind` の値で中身の形が変わる型がある（`InvoiceBillToResponse`、`ReservationBillTo` など）。Field は新しい `kind` を予告なしに足すことがあるので、知らない `kind` でも落ちないように書く。

```ts
import { variantKind } from '@tachyon-sdk/field'

switch (invoice.billTo?.kind) {
  case 'customer':
    return invoice.billTo.customerId
  default:
    console.warn(`unknown billTo kind: ${variantKind(invoice.billTo)}`)
    return null
}
```

```rust
match invoice.bill_to.flatten().as_deref() {
    Some(InvoiceBillToResponse::Customer(c)) => Some(c.customer_id.clone()),
    Some(InvoiceBillToResponse::Unknown(raw)) => {
        tracing::warn!(kind = %raw["kind"], "billTo variant this SDK predates");
        None
    }
    _ => None,
}
```
