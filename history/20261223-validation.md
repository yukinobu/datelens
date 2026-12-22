# DateLens 検証記録

## 省スペース表示の初回確認

- 検証日時は2026-12-23(水) 08:15 JST。DateLens のバージョンは未採番。
- 対象は `Merge branch 'fix/date-range-spacing'`（AuthorDate `2026-12-21T22:07:02+09:00`、補助情報 `e8e15d9`）に省スペース表示を追加した作業ツリー。
- 検証環境は Ubuntu 24.04.5 LTS、Node.js v26.15.1、ヘッドレス Chromium 158.0.8127.0。

`node --test` と `node --test --test-isolation=none` は成功。`node build.mjs` で生成した配布用 HTML の SHA-256 は `93b886baa2c0e6d48bbdf3402646791c18cae2f98c671502efa5421f26fe884d`。

Playwright で配布用 HTML をオフラインで開いた。タイトルと副題の間に Chromium が2つの改行を返し、1つを想定していた検証用スクリプトのアサーションが失敗した。表示内容を要素ごとに照合して再検証する。
