# DateLens 検証記録

## 前月・翌月の日付の初回確認

- 検証日時は2026-12-24(木) 09:41 JST。DateLens のバージョンは未採番。
- 対象は `Merge branch 'feat/embedded-favicon'`（AuthorDate `2026-12-23T21:06:45+09:00`、補助情報 `d2344c4`）に前月・翌月の日付表示と操作を加えた作業ツリー。
- 検証環境は Ubuntu 24.04.5 LTS、Node.js v26.15.1。

`node --test` と `node --test --test-isolation=none` は成功。`node build.mjs` で生成した配布用 HTML の SHA-256 は `0ce2ac7e5c970d596c35598d69a7cc63c9559aa9eff43cbd260a20fac50506f6`。

ブラウザー操作の検証では、実行環境の制限でヘッドレス Chromium が起動時に終了した。起動できる環境で再実行する。
