# 業務ごとの API の地図

`openapi.yaml`（契約の版 0.1.25）の分類（タグ）を業務ごとにまとめた。数は操作の数。SDK では、分類ごとに `XxxApi`（TypeScript）・`xxx_api`（Rust）になる。

詳細は `openapi.yaml` で読む。

```bash
grep -n "^  /v1/erp/vendors" openapi.yaml            # パスを探す
grep -n "    VendorResponse:" -A40 openapi.yaml       # 型を読む
awk '/^  \/[^ ]*:$/{p=$1} /^      - Vendors$/{print p}' openapi.yaml | sort -u   # 分類に入っているパス
```

## 会社・ユーザー・権限

| 分類 | 数 | 主なパス |
|------|----|----------|
| TACHYON field - Identity | 3 | `/v1/erp/me`（入れる会社の一覧）, `/v1/field/client-capabilities`, `/v1/feature-flags/evaluate` |
| TACHYON field - IAM | 5 | `/v1/field/iam` |
| TACHYON field - API Keys | 5 | `/v1/field/api-keys`（公開決済・顧客 Webhook 用の鍵だけ） |
| Approvals | 7 | `/api/approvals`, `/v1/erp/approval-flows` |
| Custom Fields | 6 | `/v1/erp/custom-fields` |
| ERP Masters | 3 | `/v1/erp/masters` |

## 顧客・営業

| 分類 | 数 | 主なパス |
|------|----|----------|
| Customers / TACHYON field - CRM Customers | 1 + 2 | `/v1/erp/customers` |
| Customer Contacts | 6 | `/v1/erp/customer-contacts` |
| Consumer | 4 | `/v1/erp/customers/{customer_id}/consents` |
| TACHYON field - CRM Clients | 2 | `/v1/erp/clients` |
| Deals | 4 | `/v1/erp/deals` |
| TACHYON field - Sales Activities | 3 | `/v1/erp/sales-activities` |
| TACHYON field - Sales Tasks | 4 | `/v1/erp/sales-tasks` |
| TACHYON field - Sales Forecast | 3 | `/v1/erp/sales-forecast` |
| Membership | 26 | `/v1/erp/membership` |

## 見積・受注・請求・入金

| 分類 | 数 | 主なパス |
|------|----|----------|
| Quotations | 7 | `/v1/erp/quotations` |
| Orders / TACHYON field - Orders | 5 + 1 | `/v1/erp/orders`, `/v1/field/orders` |
| Order Products / Order entry points | 6 + 6 | `/v1/order/products`, `/v1/field/order-entry-points` |
| Returns | 9 | `/v1/erp/return-requests` |
| Invoices | 12 | `/v1/invoices`, `/v1/invoice-reconciliations` |
| Invoice Schedules | 4 | `/v1/erp/invoice-schedules` |
| Sales Contract Signing | 8 | `/v1/erp/sales-contract-signing-requests`, `/v1/erp/sales-contracts` |
| SaaS Subscriptions | 7 | `/v1/erp/saas-subscriptions` |
| Payment Links | 1 | `/v1/payment-links` |
| TACHYON field - Stripe Connect | 3 | `/v1/erp/payments` |
| TACHYON field - Billing Accounts | 7 | `/v1/field/billing-accounts` |
| DocumentPdfSettings | 2 | `/v1/field/document-pdf-settings` |
| Agent Documents | 8 | `/api/agent/invoices`, `/api/agent/quotations` |

## 仕入・経費・在庫

| 分類 | 数 | 主なパス |
|------|----|----------|
| Vendors | 4 | `/v1/erp/vendors` |
| Purchase Orders | 4 | `/v1/erp/purchase-orders` |
| Expenses | 10 | `/v1/erp/expenses`, `/v1/erp/expense-categories` |
| Inventory | 22 | `/v1/field/inventory` |

## 人事労務・予約

| 分類 | 数 | 主なパス |
|------|----|----------|
| HRM | 44 | `/v1/erp/hrm`, `/v1/erp/staff` |
| Reservations | 81 | `/v1/erp/reservations`, `/v1/erp/reservation-resources` |
| Golf Course / Golf Course Extension | 43 + 1 | `/v1/erp/extensions/golf-course` |

## ネットショップ

| 分類 | 数 | 主なパス |
|------|----|----------|
| StoreKit | 49 | `/v1/storekit/carts`, `/v1/storekit/orders`, `/v1/storekit/webhook-endpoints` |
| StorefrontProfile | 2 | `/v1/field/storefront-profile` |

## 集計・データ連携

| 分類 | 数 | 主なパス |
|------|----|----------|
| TACHYON field - Analytics | 2 | `/v1/erp/analytics` |
| TACHYON field - Reports | 2 | `/v1/field/reports` |
| TACHYON Field Bridge | 10 | `/v1/bridge/definitions`, `/v1/bridge/runs`, `/v1/bridge/actions` |
| TACHYON Field Bridge Export | 4 | `/v1/bridge/exports` |

## サインインなしで呼ぶ公開 API

お客さま向けの画面（注文・支払い・申込み）から呼ぶもの。会社の ID や公開用の URL の値がパスに入る。

| 分類 | 数 | 主なパス |
|------|----|----------|
| Public storefront | 23 | `/v1/public/storefront/{tenant_id}` |
| Public ordering | 8 | `/v1/public/order-entry-points`, `/v1/public/order-sessions` |
| Public Invoices | 10 | `/v1/public/invoices` |
| Public Membership | 2 | `/v1/public/membership` |
| Public Sales Contract Signing | 2 | `/v1/public/sales-contract-signing` |

`openapi.yaml` を更新したら、この表も作り直す。
