# GitHub Pages セットアップ（B方式）

## 前提
- 静的サイト（ビルド不要）
- デプロイ対象はリポジトリのルート

## 手順
1. リポジトリ設定 → Pages を開く
2. Source を「GitHub Actions」に設定
3. Actions ワークフローでデプロイ実行

## 開発時の注意
- localhost では SW を登録しない（`?nosw=1` で明示無効も可）
- PNG出力はSVG+foreignObject方式のため、フォント表示が端末依存となる

## 更新が反映されない場合（PWAキャッシュ）
1. ブラウザのDevTools → Application → Service Workers で Unregister
2. Application → Storage → Clear site data を実行
3. 強制リロード（Windows: Ctrl+F5 / Mac: Cmd+Shift+R）
