# RAKY リスクアセスメント KY 活動表（B方式）

施工前KYシートを入力し、A4縦の新レイアウトをHTML/CSSで組版して印刷(PDF)・PNG共有する静的Webアプリ。

## 使い方
1. Step1 入力（必須項目をすべて入力）
2. Step2 注意事項の同意（全項目「確認しました」）
3. Step3 プレビュー＆出力（印刷/PDF、PNG共有/保存）

## 出力
- 印刷(PDF)：`window.print()`
- PNG：Web Share API 優先、非対応端末はダウンロード

## 開発時の注意
- `?nosw=1` または `localhost` では Service Worker を登録しない
- PNG出力はSVG+foreignObject方式（フォント表示は端末依存）

## ローカル確認
- Node.js: `npx http-server . -p 8080`
- Python: `python -m http.server 8080`

## 保存
- リーダー姓/名、現場名は localStorage に保存
