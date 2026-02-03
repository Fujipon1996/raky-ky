# Codex 運用メモ（B方式）

## 進め方
- 3ステップ（Step1/2/3）構成を前提に更新
- 変更は 1ファイルずつ作成/更新し、コマンド提示 → y承認 の流れで進める

## ルーティング
- Hashルーティング（`#step1`/`#step2`/`#step3`）
- 戻る/進むで自然に移動できる

## 出力
- 印刷/PDF: `window.print()`
- PNG: HTMLを画像化して共有/保存（Web Share API優先）

## PWA
- localhost ではSW登録しない
- `?nosw=1` で明示的にSWを無効化可能
