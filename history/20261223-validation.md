# DateLens 検証記録

## 省スペース表示の初回確認

- 検証日時は2026-12-23(水) 08:15 JST。DateLens のバージョンは未採番。
- 対象は `Merge branch 'fix/date-range-spacing'`（AuthorDate `2026-12-21T22:07:02+09:00`、補助情報 `e8e15d9`）に省スペース表示を追加した作業ツリー。
- 検証環境は Ubuntu 24.04.5 LTS、Node.js v26.15.1、ヘッドレス Chromium 158.0.8127.0。

`node --test` と `node --test --test-isolation=none` は成功。`node build.mjs` で生成した配布用 HTML の SHA-256 は `93b886baa2c0e6d48bbdf3402646791c18cae2f98c671502efa5421f26fe884d`。

Playwright で配布用 HTML をオフラインで開いた。タイトルと副題の間に Chromium が2つの改行を返し、1つを想定していた検証用スクリプトのアサーションが失敗した。表示内容を要素ごとに照合して再検証する。

## 省スペース表示の再確認

- 検証日時は2026-12-23(水) 08:16 JST。DateLens のバージョンは未採番。
- 対象は `test: [AI]省スペース表示の初回検証で失敗した箇所を記録する`（AuthorDate `2026-12-23T08:15:42+09:00`、補助情報 `8f1cf1c`）に画面の変更を加えた作業ツリー。
- 検証環境は Ubuntu 24.04.5 LTS、Node.js v26.15.1、ヘッドレス Chromium 158.0.8127.0。

| 実行内容 | 結果 |
| --- | --- |
| `node --test` と `node --test --test-isolation=none` | 3ファイル・10件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成。SHA-256 は `c3558aa0ca4b8307aceb81de6ec11eeda2dd098fe541d6bce84789785b7fe85c` |
| Playwright で配布用 HTML をオフラインで開く | 幅320pxと1280pxで、タイトルと副題が3秒後に消えて画面が詰まることを確認。ドラッグ中に3秒経過したときは終了後に非表示になり、範囲を確定できた |
| 同じ画面で変換結果を確認する | 両方の幅で「変換結果」と「3営業日」が同じ行に並び、各行の書式説明は非表示。読み上げ用の名前で4書式を特定でき、各結果をコピーできた。祝日データ未登録と和暦の対応範囲外の表示も確認し、外部リクエストは0件 |

## 終了日の表し方の配置

- 検証日時は2026-12-23(水) 08:19 JST。DateLens のバージョンは未採番。
- 対象は `feat: [AI]タイトルと変換結果の表示を省スペースにする`（AuthorDate `2026-12-23T08:16:55+09:00`、補助情報 `c626cf1`）にドロップダウンの配置変更を加えた作業ツリー。
- 検証環境は Ubuntu 24.04.5 LTS、Node.js v26.15.1、ヘッドレス Chromium 158.0.8127.0。

| 実行内容 | 結果 |
| --- | --- |
| `node --test` と `node --test --test-isolation=none` | 3ファイル・10件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成。SHA-256 は `dd4b8fb81d7bf54706783838778905ce2dc77cbea57b69dd10fab24f3eba9dde` |
| Playwright で配布用 HTML をオフラインで開く | 幅320・781・1280pxでラベルとドロップダウンが横に並び、3つの選択肢で出力が更新された。単日では非表示。320pxでは行幅258pxに対し、全角文字を1文字14pxとして見積もった必要幅は約256px。外部リクエストは0件 |

## タブだけにタイトルを表示する変更の初回確認

- 検証日時は2026-12-23(水) 08:23 JST。DateLens のバージョンは未採番。
- 対象は `feat: [AI]終了日の表し方をドロップダウンと同じ行に置く`（AuthorDate `2026-12-23T08:20:05+09:00`、補助情報 `b0ef51d`）にタイトルの変更を加えた作業ツリー。
- 検証環境は Ubuntu 24.04.5 LTS、Node.js v26.15.1、ヘッドレス Chromium 158.0.8127.0。

`node --test` と `node --test --test-isolation=none` は成功。`node build.mjs` で生成した配布用 HTML の SHA-256 は `27c2d82a2a8a1203af8d458d07a96ca817f4f3b3173fd9bc0fe8ea3bd57f9b4a`。

Playwright で幅320pxの確認に成功。幅781pxでは、CSS の余白31.24pxと描画上の位置31.234375pxを厳密比較したアサーションが失敗した。サブピクセルの丸めを考慮して再検証する。
