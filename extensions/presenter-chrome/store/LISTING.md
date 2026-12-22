# Chrome ウェブストアの掲載内容

出す zip は `node scripts/package.mjs` で作る（`dist/` にできる）。前と同じ版は出せないので、`manifest.json` の `version` を上げてから作る。

## ストアの掲載情報

- 言語: 日本語 / カテゴリ: ワークフローと計画（Workflow & Planning）
- 名前と短い説明: `manifest.json` のものが使われる
- アイコン: `icons/icon-128.png` / 画像: `store/screenshot-1.png`（1280x800） / 小さい宣伝画像: `store/promo-440x280.png`
- 公式サイト: https://txfield.com

詳しい説明:

> TACHYON Field をお使いの方のための拡張機能です。
>
> Field の画面から資料やページを開くとき、同じウィンドウの新しいタブで開き、見終わったら元の画面に戻します。
>
> ・オンラインの商談や社内の会議で、ウィンドウを共有したまま次の資料を見せられます
> ・ふだん使っている Chrome で開くので、ログインしたまま社内の資料や Google スライドを見せられます
> ・次の資料は同じタブで切り替わるので、タブが増え続けません
>
> 動くのは TACHYON Field の画面だけです。ページの中身や閲覧履歴は読まず、外部にも何も送りません。
>
> ご利用には TACHYON Field のアカウントが必要です。

## プライバシーへの取り組み

- 単一用途: TACHYON Field の画面から頼まれたページを同じウィンドウのタブで開き、元の画面に戻す。
- `storage` を使う理由: Field のタブと、そのために開いたタブの番号の組を、Chrome を閉じるまで覚えておき、同じタブを使い回すため。
- ホスト権限（コンテンツ スクリプト）を使う理由: Field の画面（fieldv2.txcloud.app と app.txfield.com）から「このページを開く」という頼みを受け取るため。ほかのサイトでは動かない。
- リモートコード: 使っていない。
- データの使用: どの種類のデータも集めない。3 つの確認事項（販売しない、用途外に使わない、信用の判断に使わない）はすべて当てはまる。
- プライバシーポリシー: https://github.com/quantum-box/field-sdk/blob/main/extensions/presenter-chrome/PRIVACY.md

## 審査の人への説明

> This extension works only with TACHYON Field, a business web app that requires an account. A Field page
> asks it to open a document URL in the same window, and later to return to the Field tab. It has no UI of its own.
