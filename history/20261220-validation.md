# DateLens 検証記録

- 検証日時（日本時間） 2026/12/20(日) 12:05
- DateLens のバージョンは未採番
- 対象コミットの AuthorDate は `2026-12-20T12:05:29+09:00`
- 件名は `feat: [AI]オフラインで日付と営業日を確認できる DateLens を実装する`
- 対象コミットの補助情報は `0a91eab`
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js 26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node update-holidays.mjs` | 内閣府CSVから1955年～2027年の祝日・休日を取得し、JSONを生成 |
| `node --test` | 日付処理と祝日更新の2ファイルが成功 |
| `node --test --test-isolation=none` | 6件成功 |
| `TZ=America/New_York node --test --test-isolation=none` | 6件成功。日付や曜日の計算がタイムゾーンの変更でずれないことを確認 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| `git diff --check` | 問題なし |
| `sha256sum dist/datelens.html` | `42461c97708144f2d8124f4970c8a6ba7bb6e794f6bb3fd2959182f4a951566d` |

ビルドしたHTMLだけを別のディレクトリにコピーし、Playwrightを使ってオフラインのChromiumで直接開いた。PlaywrightとChromiumは検証用の一時ディレクトリに配置した。

- 単日と期間の強調表示、和暦への変換、年月の省略、4営業日の表示、開始月・終了月への移動を確認した。
- コピーした和暦の日付を入力欄に貼り付けられた。曜日が合わない入力に切り替えると、以前の結果が消えてコピーが無効になった。
- HTML内の組織設定を変更して再読み込みすると、休業日の `(休)`、営業日数、元日を臨時営業日にしたときの色と曜日に反映された。不正な設定はエラーになった。
- 画面幅390pxで横スクロールが生じないことを確認した。読み込みと操作中に外部へのリクエストは0件だった。

ブラウザー確認の初回は、検証スクリプトのChromium読み込み方法、検証環境に不足していた共有ライブラリ、サンドボックスの起動制限により失敗した。スクリプトの読み込みを修正し、共有ライブラリを一時ディレクトリに展開したうえで、起動を許可された環境で再実行して成功した。

Firefox、Safari、実機のモバイルブラウザーは未検証。

## 全書式の表示とカレンダーからの日付入力

- 検証日時（日本時間） 2026/12/20(日) 14:38
- DateLens のバージョンは未採番
- 対象コミットの AuthorDate は `2026-12-20T14:38:47+09:00`
- 件名は `feat: [AI]全書式の変換結果とカレンダーからの日付入力を追加する`（補助情報 `6621cd3`）
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js 26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test` と `node --test --test-isolation=none` | 2ファイル・6件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Playwrightで配布用HTMLだけをオフラインで開く | 各書式のコピーと再貼り付け、初期状態の `(祝)`・`(休)`、無効な入力時のコピー停止を確認 |
| 日付選択のブラウザー検証 | クリック、ドラッグ中の強調表示、逆方向、年越し、範囲外でのキャンセル、キーボード操作、タッチのエミュレーションを確認 |
| オフラインと画面幅の確認 | 外部リクエスト0件。画面幅390pxで横スクロールなし |
| `sha256sum dist/datelens.html` | `1c21429ff4dda5a5075ba326d4c6c5089687abc6b8869015846cb26b159bca51` |

Firefox、Safari、実機のモバイルブラウザーは未検証。

## 今日の日付と終了日の表し方の初期値

- 検証日時（日本時間） 2026/12/20(日) 14:43
- DateLens のバージョンは未採番
- 対象コミットの AuthorDate は `2026-12-20T14:43:32+09:00`
- 件名は `feat: [AI]起動時に今日の日付を入力し終了日の年月を省略する`（補助情報 `14f4d93`）
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js 26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test --test-isolation=none` | 6件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Chromiumで時刻を `2027-01-01T00:30:00Z` に固定してHTMLを開く | 東京では2027/01/01(金)、ロサンゼルスでは2026/12/31(木)が入力・選択され、3書式の結果が表示された |
| Chromiumで期間を入力する | 同じ年月の省略、年をまたぐ場合の年の表示、「年月日をすべて表示」への切り替えを確認 |
| `sha256sum dist/datelens.html` | `2145285b43aff62042fa85ee734af1eec436c875a67e6fb0101faaa555f86a97` |

Firefox、Safari、実機のモバイルブラウザーは未検証。

## 入力欄の高さ

- 検証日時（日本時間） 2026/12/20(日) 14:49
- DateLens のバージョンは未採番
- 対象コミットの AuthorDate は `2026-12-20T14:49:55+09:00`
- 件名は `feat: [AI]入力欄を内容に合わせて伸縮させる`（補助情報 `5ac47fb`）
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js 26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test --test-isolation=none` | 6件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| ChromiumでHTMLをオフラインで開き、複数行の入力、カレンダーからの単日入力、画面幅の変更を確認 | 1行分は47px。途中で改行した文章や折り返しに合わせて拡大し、単日入力や内容の消去で縮小した。長い入力は上限から欄内でスクロールした |
| `sha256sum dist/datelens.html` | `5168f9ab76db3b5840800ad0d09505e61a584d8fa291faef1853fa7be5b6d1af` |

ブラウザーでの初回検証は、デスクトップ幅でも折り返す文字列に対して1行と判定していたため失敗した。幅1280pxでは1行、390pxでは2行になる文字列に差し替えて再実行し、両方を確認した。

Firefox、Safari、実機のモバイルブラウザーは未検証。

## 変換結果欄の高さ

- 検証日時（日本時間） 2026/12/20(日) 14:51
- DateLens のバージョンは未採番
- 対象コミットの AuthorDate は `2026-12-20T14:51:46+09:00`
- 件名は `feat: [AI]変換結果欄を内容に合わせて伸縮させる`（補助情報 `e824006`）
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js 26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test --test-isolation=none` | 6件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| ChromiumでHTMLをオフラインで開き、単日と営業日数付きの年越し期間を表示 | 単日は3書式とも47px。画面幅390pxで年越し期間を表示すると71pxになり、画面を広げるか入力を短くすると47pxに戻った |
| Chromiumで入出力を確認 | 折り返した3書式をそれぞれコピーして元の文字列を再入力できた。入力欄の伸縮も再確認した |
| `sha256sum dist/datelens.html` | `53b48aea779a408cfba1032c38095ae577ac25bd7f34b39d54088d3b247743ce` |

Firefox、Safari、実機のモバイルブラウザーは未検証。

## 組織設定の記入例

- 検証日時（日本時間） 2026/12/20(日) 15:09
- DateLens のバージョンは未採番
- 対象は `Merge branch 'feat/compact-date-input'`（AuthorDate `2026-12-20T14:56:58+09:00`、補助情報 `2bb83f7`）に組織設定の案内を追加した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4

| 実行内容 | 結果 |
| --- | --- |
| `node --test` | 日付処理と祝日更新の2ファイルが成功 |
| `node --test --experimental-test-isolation=none` | 6件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Node.js で生成済み HTML と README の設定を確認 | コメントは組織設定欄の直前にあり、初期設定と記入例を検証できた。HTML と README の例は一致し、23日は休業日、26日は営業日になった |
| `sha256sum dist/datelens.html` | `90edeb49ad7e5008bc88af6ec206c8c779290d4edcb13a9eff238aad0b93e457` |

ブラウザーでの手動確認は未実施。

## 配布用 HTML の外部参照を検査するテストの初回実行

- 検証日時（日本時間） 2026/12/20(日) 15:51
- DateLens のバージョンは未採番
- 対象は `Merge branch 'docs/organization-settings'`（AuthorDate `2026-12-20T15:37:54+09:00`、補助情報 `61a51fc`）に静的チェックを追加した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4

| 実行内容 | 結果 |
| --- | --- |
| `node --test` と `node --test --experimental-test-isolation=none` | 既存の6件は成功。新しいテストは、同期の子プロセス起動が `EPERM` になり HTML の検査前に失敗 |
| 一時ディレクトリで `node build.mjs` を実行 | 生成成功 |
| 生成した `dist/datelens.html` の SHA-256 | `90edeb49ad7e5008bc88af6ec206c8c779290d4edcb13a9eff238aad0b93e457` |

## 配布用 HTML の外部参照を検査するテストの再実行

- 検証日時（日本時間） 2026/12/20(日) 15:53
- DateLens のバージョンは未採番
- 対象は `test: [AI]配布用HTMLの静的検査と初回の失敗を記録する`（AuthorDate `2026-12-20T15:52:17+09:00`、補助情報 `d025734`）からビルドの起動を非同期にした作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4

| 実行内容 | 結果 |
| --- | --- |
| `node --test` と `node --test --experimental-test-isolation=none` | 3ファイル・7件すべて成功 |
| 一時ディレクトリで CSP を削除・緩和し、HTML のリソース参照・自動転送と CSS の `@import`・`url()` を個別に追加 | 8ケースすべてで意図した検査が失敗 |
| ページ内アンカーと、外部参照に似た文字列を含む組織設定で実行 | どちらも成功。テスト実行前後で既存の配布用 HTML は同一 |
| 一時ディレクトリで `node build.mjs` を実行 | 生成成功 |
| 生成した `dist/datelens.html` の SHA-256 | `90edeb49ad7e5008bc88af6ec206c8c779290d4edcb13a9eff238aad0b93e457` |

ブラウザーでの手動確認は未実施。

## 箇条書き番号付きの日付入力

- 検証日時（日本時間） 2026/12/20(日) 16:38
- DateLens のバージョンは未採番
- 対象は `test: [AI]箇条書き番号付きの日付の解析失敗を再現する`（AuthorDate `2026-12-20T16:37:07+09:00`、補助情報 `8443d95`）から解析処理を修正した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4

| 実行内容 | 結果 |
| --- | --- |
| 修正前に箇条書き番号の回帰テストを実行 | `①12月20日(日)` が `112月20日` と解釈され、形式エラーになることを再現 |
| 修正後に `node --test` と `node --test --experimental-test-isolation=none` を実行 | 3ファイル・8件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| 配布用 HTML に埋め込んだ日付処理を Node.js で実行 | 番号付きの単日と期間、全角の番号、曜日不一致、複数候補を確認。6ケースすべて成功 |
| `sha256sum dist/datelens.html` | `89a04ea6c9a99d8b3950fc78c71c2f6fdd38345c36f3fd967d5a325350e00157` |

ブラウザーでの手動確認は未実施。

## 行の途中や末尾にある箇条書き番号

- 検証日時（日本時間） 2026/12/20(日) 16:42
- DateLens のバージョンは未採番
- 対象は `test: [AI]行の途中や末尾にある箇条書き番号の解析失敗を再現する`（AuthorDate `2026-12-20T16:41:59+09:00`、補助情報 `233db20`）から解析処理を修正した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4

| 実行内容 | 結果 |
| --- | --- |
| 修正前に箇条書き番号の回帰テストを実行 | `　①12月20日(日) ②` で日付の候補が複数あるというエラーを再現 |
| 修正後に `node --test` と `node --test --experimental-test-isolation=none` を実行 | 3ファイル・8件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を再生成 |
| 配布用 HTML に埋め込んだ日付処理を Node.js で実行 | 行中と行末の番号付きの単日と期間、末尾にピリオドが付いた日付と時刻、複数候補を確認。6ケースすべて成功 |
| `sha256sum dist/datelens.html` | `5cc2ccbdd4ca46524f53e863cdd8ec786175d7357203278f483af9f9a4da83bd` |

ブラウザーでの手動確認は未実施。

## 区切りなしの日付書式

- 検証日時（日本時間） 2026/12/20(日) 16:46〜16:50
- DateLens のバージョンは未採番
- 実装の AuthorDate は `2026-12-20T16:50:19+09:00`、件名は `feat: [AI]区切りなしの日付書式の入出力に対応する`（補助情報 `35cf4a3`）
- 修正前のテストの AuthorDate は `2026-12-20T16:46:54+09:00`、件名は `test: [AI]区切りなしの日付書式の入出力テストを追加する`（補助情報 `9254409`）
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| 修正前に `node --test --experimental-test-isolation=none test/date.test.mjs` を実行 | 8件のうち区切りなしの単日、期間、出力を検証する3件が失敗 |
| 修正後に `node --test` と `node --test --experimental-test-isolation=none` を実行 | 3ファイル・10件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Chromium で配布用 HTML をオフラインで開く | 入力、4書式の出力、曜日と終了日の省略、営業日数、幅390pxでの表示、コピーと貼り戻し、無効な入力を確認。外部リクエストは0件 |
| `sha256sum dist/datelens.html` | `0ca8babe0c9cc6fe7109dffe45428db8b36a9bb022f4f38f4ece918327608525` |

Chromium は初回に実行環境の制限で起動できず、許可を得て再実行した。Chromium 以外のブラウザーと実機のモバイル表示は未検証。

## 区切りなしの出力の初期表示と期間表記

- 検証日時（日本時間） 2026/12/20(日) 16:52〜16:54
- DateLens のバージョンは未採番
- 実装の AuthorDate は `2026-12-20T16:54:13+09:00`、件名は `feat: [AI]区切りなしの日付を短い期間表記で出力する`（補助情報 `7063992`）
- 修正前のテストの AuthorDate は `2026-12-20T16:52:39+09:00`、件名は `test: [AI]区切りなしの期間をハイフンでつなぐケースを追加する`（補助情報 `c39a57b`）
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| 修正前に `node --test --experimental-test-isolation=none test/date.test.mjs` を実行 | 波ダッシュが出力されたため、日付テスト8件のうち期間表記の1件が失敗 |
| 修正後に `node --test` と `node --test --experimental-test-isolation=none` を実行 | 3ファイル・10件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Chromium で配布用 HTML をオフラインで開く | 初期表示と再読み込み、曜日の再チェック、祝日の置き換え、終了日の省略、曜日あり・なしの期間のコピーと貼り戻しを確認。外部リクエストは0件 |
| `sha256sum dist/datelens.html` | `4b890ccf5a6530f6edb26119ee9283b9229cff817304ea671f89ebc5fa1e4e6c` |

Chromium 以外のブラウザーとモバイル実機は未検証。

## カレンダーの今日の表示

- 検証日時（日本時間） 2026/12/20(日) 17:01
- DateLens のバージョンは未採番
- 対象は `Merge branch 'feat/compact-date-output'`（AuthorDate `2026-12-20T16:58:22+09:00`、補助情報 `b82c86f`）に今日の表示を追加した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v22.23.4、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test --experimental-test-isolation=none` | 10件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Playwright で配布用 HTML をオフラインで開く | 緑の「今日」ラベル、`aria-current`、祝日名と日付の赤字、別の日付・期間を選んだときの表示、前月・翌月への移動を確認。画面幅320pxで横スクロールはなく、外部リクエストは0件 |
| 同じ時刻に東京とロサンゼルスで開く | 東京では2027/01/01、ロサンゼルスでは2026/12/31に「今日」を表示 |
| `sha256sum dist/datelens.html` | `9fe2bfccd8839bbaeb3884ebb1004c2297dd0055693879a842eabe207c1ccae5` |

Chromium は実行環境の制限で起動できなかったため、許可を得て再実行した。Chromium 以外のブラウザーとモバイル実機は未検証。

## カレンダーの日付のフォント

- 検証日時（日本時間） 2026/12/20(日) 21:57〜21:58
- DateLens のバージョンは未採番
- 対象は `Merge branch 'feat/calendar-today'`（AuthorDate `2026-12-20T17:03:34+09:00`、補助情報 `5eae9fe`）に日付のフォント指定を追加した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test` と `node --test --test-isolation=none` | 3ファイル・10件すべて成功。配布用 HTML の CSP と外部参照も検査済み |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Playwright で配布用 HTML をオフラインで開く | Impact がない環境で日付が DejaVu Sans Bold で表示され、「今日」と祝日名は従来の書体を使用。幅320pxで横スクロールはなく、日付のクリックと月移動に成功。外部リクエストは0件 |
| `sha256sum dist/datelens.html` | `c183a9f5c4198c8674bd1bf77d499770080d38f7d6829bad0f28dac738b483f0` |

Chromium は実行環境の制限で起動できなかったため、許可を得て再実行した。Impact が入っている環境とモバイル実機は未検証。

## カレンダーの日付の文字サイズ

- 検証日時（日本時間） 2026/12/20(日) 22:00
- DateLens のバージョンは未採番
- 対象は `feat: [AI]カレンダーの日付にImpactを使う`（AuthorDate `2026-12-20T21:59:20+09:00`、補助情報 `50384c6`）の日付の文字サイズを変更した作業ツリー
- 検証環境は Ubuntu 24.04.5 LTS (x86_64)、Node.js v26.15.1、Chromium 158.0.8127.0 (ヘッドレス)

| 実行内容 | 結果 |
| --- | --- |
| `node --test --test-isolation=none` | 10件すべて成功 |
| `node build.mjs` | `dist/datelens.html` を生成 |
| Playwright で配布用 HTML をオフラインで開く | 幅320・390・781・1024pxで日付の数字が18〜20pxになり、2桁の日付、「今日」、祝日名がセル内で重ならずに表示された。横スクロールはなく、日付選択と月移動に成功。外部リクエストは0件 |
| `sha256sum dist/datelens.html` | `fe540620236f775d6049da5773f99a8d977fb81545b5685f67d17f4e519919d4` |

Impact が入っている環境とモバイル実機は未検証。
