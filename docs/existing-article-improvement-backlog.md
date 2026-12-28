# 既存記事改善バックログ

更新済み記事の状態・件数の正本は[統合更新台帳](article-refresh-log.md#統合更新台帳状態集計の正本)。本書のチェック欄は週次機械評価向けの派生ビュー。過去の未公開記録だけで現在状態を決めず、正本と公開PRを照合する。

このファイルは、既存記事の**改善履歴・完了状態・未完了候補**を管理するためのバックログです。

このファイル内の並び順は、今後の更新優先順位を固定するものではありません。
次に改善する記事は、作業開始時点の最新検索データを使って都度再評価します。

## 運用ルール

- `[x]` は、技術内容・構造・画像・スマホ表示を確認し、必要な修正を main へ反映して「完成・凍結」と判断した記事。
- `[ ]` は、未完了または再評価対象になり得る既存記事。
- **この一覧を上から順番に消化しない。** 次の改善対象は、毎回 `docs/article-search-data-precheck-override.md` に従って最新の Google / Bing 検索データから選び直す。
- 優先度判断では、少なくとも impressions、clicks、CTR、average position、直近増減、Google/Bing差分を確認する。
- 曜日・日本の祝日・連休による検索需要の変動が明らかな期間は、単純な前期間比較だけで異常判定しない。
- 表示回数が多いのにCTRが低い記事、順位5〜15位付近で改善余地が大きい記事、直近で検索需要が伸びている記事を優先候補にする。
- 候補記事を選んだ後は、本文・title・metaだけでなくHero / OGPも監査し、古い・内容不一致・サムネイルとして弱い場合は刷新範囲に含める。
- HeroとOGPの兼用は必須にせず、用途ごとの見え方で専用OGPが必要か判断する。
- 元の候補抽出や過去監査（例: `docs/search-top-content-audit-2026-09-10.md`）は**履歴資料**として参照できるが、現在の優先順位の根拠にはしない。
- 完了済み記事は、明確な不具合・技術情報更新・検索データ上の大きな問題がない限り不用意に再編集しない。
- ただし、完了済みでも[日付ガード](article-update-date-guard.md)の90日待機を満たし、検索データ上で明確な悪化や大きな改善機会が継続して確認できた場合は、再評価候補へ戻してよい。安全・技術誤り等の例外は同正本に従う。
- Preview承認前に main へ入れない。
- 完了後は必要に応じて Google のインデックス状態確認と、既存 GitHub Actions の IndexNow 通知を確認する。

## 改善進捗

- [x] `articles/din-rail-cutter.html` — DINレールカッター。[PR #2083](https://github.com/Syasu-pixel/my-site/pull/2083)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46566752451)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認日とも2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200、Google登録リクエスト・検索反映は未確認。[統合更新台帳](article-refresh-log.md#統合更新台帳状態集計の正本)を正とする。
- [x] `articles/sequence-diagram-reading-basic.html` — シーケンス図の読み方。[PR #2085](https://github.com/Syasu-pixel/my-site/pull/2085)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46574178333)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/gxw3-out-set-rst-coil-usage.html` — GX Works3 OUT・SET・RST。[PR #2085](https://github.com/Syasu-pixel/my-site/pull/2085)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46574178333)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/electrical-symbol-basic.html` — 電気図面の図記号と文字記号。[PR #2085](https://github.com/Syasu-pixel/my-site/pull/2085)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46574178333)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/tepra-vs-lettertwin.html` — テプラとレタツイン。[PR #2085](https://github.com/Syasu-pixel/my-site/pull/2085)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46574178333)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/gxw3-counter-up-down-reset.html` — GX Works3 カウンタ。[PR #2087](https://github.com/Syasu-pixel/my-site/pull/2087)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46597303433)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/anchor-fixing.html` — アンカー固定。[PR #2087](https://github.com/Syasu-pixel/my-site/pull/2087)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46597303433)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/charging-tools.html` — 充電工具。[PR #2087](https://github.com/Syasu-pixel/my-site/pull/2087)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46597303433)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/cutting-tools.html` — 切断工具。[PR #2087](https://github.com/Syasu-pixel/my-site/pull/2087)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46597303433)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。
- [x] `articles/tajima-sef-boxes.html` — タジマのセフボックス。[PR #2087](https://github.com/Syasu-pixel/my-site/pull/2087)／[Pages](https://github.com/Syasu-pixel/my-site/actions/runs/46597303433)、2026-12-01 JST 本番確認。最終内容更新・公式資料確認は2026-12-01。完成・凍結、最短再評価2027-03-01。IndexNow HTTP 200。Google更新リクエスト・検索反映は未確認。[記事更新ログ](article-refresh-log.md#記事更新台帳状態集約の正本)を正本とする。

- [x] `articles/ladder-reading.html` — ラダー図の読み方。[PR #2048](https://github.com/Syasu-pixel/my-site/pull/2048)、2026-11-25本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/ratchet-wrench.html` — ラチェットレンチ。[PR #2048](https://github.com/Syasu-pixel/my-site/pull/2048)、2026-11-25本番確認済み。完成・凍結。最終内容更新2026-11-25、公式資料確認2026-11-24、90日基準の最短再評価2027-02-23。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/safety-door-switch-interlock-basic.html` — 安全ドアスイッチ。[PR #2048](https://github.com/Syasu-pixel/my-site/pull/2048)、2026-11-25本番確認済み。完成・凍結。最終内容更新2026-11-25、公式資料確認2026-11-24、90日基準の最短再評価2027-02-23。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/air-filter-regulator-lubricator-basic.html` — FRLユニット。[PR #2032](https://github.com/Syasu-pixel/my-site/pull/2032)、2026-11-22本番確認済み。完成・凍結。最終内容更新2026-11-22、公式資料確認2026-11-22、90日基準の最短再評価2027-02-20。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/air-valve-basic.html` — エアバルブ。[PR #2033](https://github.com/Syasu-pixel/my-site/pull/2033)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/buzzer-circuit-basic.html` — ブザー回路。[PR #2033](https://github.com/Syasu-pixel/my-site/pull/2033)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/control-panel-light-basic.html` — 盤内照明・作業灯。[PR #2035](https://github.com/Syasu-pixel/my-site/pull/2035)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/current-transformer-basic.html` — 変流器（CT）。[PR #2033](https://github.com/Syasu-pixel/my-site/pull/2033)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-22、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/delayed-start-circuit-basic.html` — 遅延起動回路。[PR #2035](https://github.com/Syasu-pixel/my-site/pull/2035)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/got-touch-panel-basic.html` — GOT・タッチパネル。[PR #2035](https://github.com/Syasu-pixel/my-site/pull/2035)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/noise-filter-basic.html` — ノイズフィルタ。[PR #2033](https://github.com/Syasu-pixel/my-site/pull/2033)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/reset-circuit-basic.html` — リセット回路。[PR #2033](https://github.com/Syasu-pixel/my-site/pull/2033)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/upper-lower-limit-circuit-basic.html` — 上限・下限リミット回路。[PR #2035](https://github.com/Syasu-pixel/my-site/pull/2035)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/jog-operation-circuit-basic.html` — ジョグ運転回路。[PR #2000](https://github.com/Syasu-pixel/my-site/pull/2000)で刷新、2026-11-19本番確認済み。完成・凍結、最短再評価2027-02-17。公式資料確認日2026-11-19（本文）。IndexNow HTTP200受付。Google登録リクエスト1回を約21:47 JSTに優先クロール待ちとして受付確認（GOOGLE_REQUESTED）。既存URLは登録済み表示、更新版の再クロール・検索反映は未確認。根拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。
- [x] `articles/timer-circuit-basic.html` — タイマー回路。[PR #2000](https://github.com/Syasu-pixel/my-site/pull/2000)で刷新、2026-11-19本番確認済み。完成・凍結、最短再評価2027-02-17。公式資料確認日2026-11-19（本文）。IndexNow HTTP200受付。Google登録リクエスト1回を約21:46 JSTに受付確認（GOOGLE_REQUESTED）。既存URLは登録済み表示、更新版の再クロール・検索反映は未確認。根拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/relay-basic.html` — リレー基礎。[PR #1998](https://github.com/Syasu-pixel/my-site/pull/1998)で刷新、2026-11-19本番確認済み。完成・凍結、最短再評価2027-02-17。公式資料確認日2026-11-19（本文）。IndexNow HTTP200受付。Google登録リクエスト1回、約19:40 JSTに受付を確認（GOOGLE_REQUESTED）。更新版の再クロール・検索反映完了は未確認。根拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/home-return-circuit-basic.html` — 原点復帰回路。[PR #1994](https://github.com/Syasu-pixel/my-site/pull/1994)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新日のHTML独立表示は未確認、公式資料確認日は2026-11-18（本文表記）。公開確認日起点90日、最短再評価2027-02-17。期間経過だけで再編集しない。IndexNow HTTP200受付。Googleの登録リクエストは2026-11-19の初回と18:55 JSTの再試行とも送信時にエラーとなり、受付未確認。次回は2026-11-20 10:30 JSTに同一URLの状態を確認し、未受付で送信可能なら1回のみ再試行する。更新版の再クロール・検索反映は未確認。根拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/analog-output-basic.html` — アナログ出力。[PR #1995](https://github.com/Syasu-pixel/my-site/pull/1995)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新・公式資料確認はいずれも2026-11-19（本文表記）。日付ガードの最短再評価2027-02-17、期間経過だけで再編集しない。IndexNow HTTP200受付。 助手によるGoogle登録リクエスト1回、17:40 JSTに受付確認済み（GOOGLE_REQUESTED）。今回更新版の再クロール・検索反映完了は未確認。根拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/crimping-tips.html` — 圧着のコツ。[PR #1993](https://github.com/Syasu-pixel/my-site/pull/1993)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新日のHTML独立表示は未確認、公式資料確認2026-11-18。公開確認日起点90日、最短再評価2027-02-17、期間経過だけで再編集しない。IndexNow HTTP200受付、Google登録リクエストは2026-11-19 JSTに受付確認済み。今回更新版の再クロール・検索反映完了は未確認。公開証拠・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/counter-circuit-basic.html` — カウンタ回路。[PR #1989](https://github.com/Syasu-pixel/my-site/pull/1989)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新日のHTML独立表示は未確認、公式資料確認2026-11-18。公開確認日起点90日、最短再評価2027-02-17、期間経過だけで再編集しない。IndexNow HTTP200受付済み、Google登録リクエストは2026-11-19 JSTに受付確認済み。今回更新版の再クロール・検索反映完了は未確認。公開証拠・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/tool-belt.html` — 腰袋。[PR #1985](https://github.com/Syasu-pixel/my-site/pull/1985)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新日のHTML独立表示は未確認、公式資料確認2026-11-18。公開確認日起点90日、最短再評価2027-02-17、期間経過だけで再編集しない。IndexNow HTTP200受付、Google登録リクエストは2026-11-19 JSTに受付確認済み。今回更新版の再クロール・検索反映完了は未確認。公開証拠・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/tester.html` — テスター。[PR #1985](https://github.com/Syasu-pixel/my-site/pull/1985)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新日のHTML独立表示は未確認、公式資料確認2026-11-18。公開確認日起点90日、最短再評価2027-02-17、期間経過だけで再編集しない。IndexNow HTTP200受付、Google登録リクエストは2026-11-19 JSTに受付確認済み。今回更新版の再クロール・検索反映完了は未確認。公開証拠・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/forward-reverse-circuit-basic.html` — 正転・逆転回路。[PR #1969](https://github.com/Syasu-pixel/my-site/pull/1969)で刷新・2026-11-18本番確認済み、完成・凍結。最終内容更新・公式資料確認2026-11-18。90日未満は通常改善候補から除外、最短再評価2027-02-16、期間経過だけで再編集しない。Google登録リクエストは受付確認済み、検索反映完了は未確認。公開証拠・通知状況・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/thermal-relay-basic.html` — サーマルリレー。[PR #1968](https://github.com/Syasu-pixel/my-site/pull/1968)で刷新・2026-11-18本番確認済み、完成・凍結。最終内容更新・公式資料確認2026-11-18。90日未満は通常改善候補から除外、最短再評価2027-02-16、期間経過だけで再編集しない。Google登録リクエストは2026-11-18に受付確認済み、検索反映完了は未確認。公開証拠・通知状況・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/flicker-circuit-basic.html` — フリッカ回路。[PR #1967](https://github.com/Syasu-pixel/my-site/pull/1967)で刷新・2026-11-18本番確認済み、完成・凍結。最終内容更新・公式資料確認2026-11-18。90日未満は通常改善候補から除外、最短再評価2027-02-16、期間経過だけで再編集しない。Google登録リクエストは2026-11-18に受付確認済み、検索反映完了は未確認。公開証拠・通知状況・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/mega.html` — メガー。[PR #1966](https://github.com/Syasu-pixel/my-site/pull/1966)で刷新・2026-11-18本番確認済み、完成・凍結。最終内容更新・公式資料確認2026-11-18。90日未満は通常改善候補から除外、最短再評価2027-02-16、期間経過だけで再編集しない。Google登録リクエストは2026-11-18に受付確認済み、検索反映完了は未確認。公開証拠・通知状況・検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/lan-checker.html` — LANチェッカー。[PR #1961](https://github.com/Syasu-pixel/my-site/pull/1961)で刷新・2026-11-18本番確認済み、完成・凍結。最終内容更新・公式資料確認2026-11-18。90日未満は通常改善候補から除外、最短再評価2027-02-16、期間経過だけで再編集しない。HTMLを含む配信ファイル30点の本番一致、PC実表示・2図開閉を確認。footer CI FAILは個別判定、本番4条件追加検査は未完了と区別。IndexNow HTTP200受理、Google登録リクエストは2026-11-18に本人提供画面で実施済みを確認・検索反映未確認。アフィリエイト保全と検証の詳細は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/motor-breaker-basic.html` — モーターブレーカ。[PR #1956](https://github.com/Syasu-pixel/my-site/pull/1956)で刷新・2026-11-18本番確認済み、完成・凍結。内容更新・公式資料確認2026-11-17（制作メモ記録、HTMLの独立した内容更新日表示なし）。90日未満は通常改善候補から除外、最短再評価2027-02-15。期間経過だけでは再編集しない。footer CIの文字輪郭差はFAILのまま個別REVIEW、他CI成功・正式QAと27本番配信ファイル一致。IndexNow HTTP200受理、Google登録リクエストは2026-11-18に本人実施申告・検索反映未確認。根拠と検証範囲は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/iai-robocylinder-basic.html` — IAIロボシリンダー。[PR #1954](https://github.com/Syasu-pixel/my-site/pull/1954)で刷新・2026-11-18本番確認済み、完成・凍結。最終内容更新日のHTML表示なし、公式資料確認2026-11-17。保守的に公開11-18から90日未満は通常改善候補から除外、最短再評価2027-02-16。期間経過だけでは再編集しない。IndexNow HTTP200受理、Google登録リクエストは11-18に本人実施申告・検索反映未確認。5画像・4条件検査・公開証拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/input-output-basic.html` — 入力と出力。[PR #1942](https://github.com/Syasu-pixel/my-site/pull/1942)で刷新・2026-11-17本番確認済み、完成・凍結。最終内容更新日のHTML表示はなし（11-15修正版採用）、公式資料確認日表記11-15。保守的に公開11-17から90日未満は通常改善候補から除外、最短再評価2027-02-15。期間経過だけでは再編集しない。IndexNow HTTP200、Google登録リクエストは11-17に本人実施申告。検索反映完了は未確認。公開証跡・画像・日付の区別は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。

- [x] `articles/encoder-basic.html` — エンコーダ。最終内容更新・公式資料確認2026-11-14。[PR #1892](https://github.com/Syasu-pixel/my-site/pull/1892)をmain `95756c1ffaa0258c9e07dd0efd23b4d3096d300e`へ反映、Pages成功・2026-11-14T12:31:08Zの本番HTML/6画像一致とPC Hero正常表示を確認。完成・凍結。90日未満は原則再改善候補から除外、最短再評価2027-02-12。期間経過だけでは再編集しない。IndexNow HTTP200受理、Google登録リクエストは2026-11-14に本人実施の申告あり、インデックス完了未確認。詳細は統合正本の個別履歴を参照。

- [x] `articles/speed-controller-basic.html` — スピードコントローラ。最終内容更新・公式資料確認日2026-11-12。[PR #1846](https://github.com/Syasu-pixel/my-site/pull/1846)で本文・採用画像5枚を公開し、2026-11-13 JSTにPages成功・本番反映を確認。完成・凍結、90日未満は原則再改善候補から除外。2027-02-10以降も期間経過だけで再編集せず日付ガードに従う。
- [x] `articles/electromagnetic-contactor-vs-switch.html` — 電磁接触器と電磁開閉器の違い。最終内容更新 2026-11-11、公式資料確認日 2026-11-11。本文・採用画像4枚を [PR #1832](https://github.com/Syasu-pixel/my-site/pull/1832) でmain反映（2026-11-12 JST）。2026-11-12 JSTにPages成功・本番の採用画像と表示を確認。完成・凍結、最終内容更新から90日間は原則再改善候補から除外。
- [x] `articles/star-delta-start-basic.html` — スターデルタ始動
- [x] `articles/pilot-lamp-basic.html` — パイロットランプ・表示灯
- [x] `articles/control-panel-grounding-basic.html` — 制御盤の接地
- [x] `articles/shielded-cable-basic.html` — シールド線
- [x] `articles/selector-switch-basic.html` — セレクタスイッチ
- [x] `articles/terminal-block-jumper-basic.html` — 端子台ジャンパ
- [x] `articles/air-cylinder-basic.html` — エアシリンダ
- [x] `articles/a-contact-b-contact-basic.html` — a接点・b接点
- [x] `articles/control-panel-wire-color-basic.html` — 制御盤の電線色
- [x] `articles/no-fuse-breaker-basic.html` — ノーヒューズブレーカ。最終内容更新 2026-11-08（JST、本文・採用画像5枚の本番反映 [PR #1812](https://github.com/Syasu-pixel/my-site/pull/1812)）。完成・凍結、日付ガードの90日間は原則再改善候補から除外。

- [x] `articles/dc24v-common-basic.html` — DC24Vコモン。2026-11-09刷新・本番反映確認（[PR #1825](https://github.com/Syasu-pixel/my-site/pull/1825)）。四コマの引き継ぎは [公開反映メモ](article-backlog.md#公開反映メモ) を参照。
- [x] `articles/no-nc-basic.html` — NO・NC
- [x] `articles/plc-io-unit-basic.html` — PLC I/Oユニット。最終内容更新・公式資料確認2026-11-13。本文・ちびキャラ画像6枚の最終Previewを管理者が採用・公開承認、[PR #1855](https://github.com/Syasu-pixel/my-site/pull/1855)をmain `612584cf3d6880dc701f7d512adf1ff035f1a14c`へ反映。Pages成功と2026-11-13 10:02 UTCの本番表示を確認。完成・凍結、最終内容更新から90日未満は原則再改善候補から除外。最短再評価2027-02-11、期間経過だけでは再編集しない。IndexNow HTTP200受理、Google登録リクエストは未実施。
- [x] `articles/plc-xymd-device-basic.html` — 最終内容更新・公式資料確認2026-11-14。[PR #1878](https://github.com/Syasu-pixel/my-site/pull/1878)はmain反映・本番確認済み。完成・凍結。90日未満は原則再改善候補から除外、最短再評価2027-02-12。Google登録リクエストは助手実施・受理済み（再インデックス完了は未確認）。詳細は統合正本の個別履歴を参照。 — PLC X/Y/M/Dデバイス
- [x] `articles/one-shot-circuit-basic.html` — ワンショット回路。最終内容更新・公式資料確認2026-11-13。PR #1852で採用本文・ちびキャラ画像4枚を公開し、Pages成功と本番表示を確認。完成・凍結、90日未満は原則再改善候補から除外。最短再評価2027-02-11、期間経過だけでは再編集しない。
- [x] `articles/terminal-block-basic.html` — 端子台。2026-11-11刷新・本番反映確認（[PR #1828](https://github.com/Syasu-pixel/my-site/pull/1828)、本文・採用画像6枚・共通ライトボックス幅修正）。完成・凍結、日付ガードの90日間は原則再改善候補から除外。
- [x] `articles/control-panel-cooling-fan-basic.html` — 制御盤冷却ファン。[PR #1949](https://github.com/Syasu-pixel/my-site/pull/1949)で刷新・2026-11-17本番確認済み、完成・凍結。最終内容更新/公式資料確認日表記11-15（11-17に一次資料再照合）。通常再改善候補は90日未満除外、最短再評価2027-02-13、期間経過だけで再編集しない。IndexNow HTTP200受理、Google登録リクエストは11-17に本人実施申告。検索反映は未確認。6画像/4条件検査/本番ハッシュは[統合更新台帳](article-refresh-log.md)の個別履歴を参照。
- [x] `articles/power-signal-wiring-separation-basic.html` — 動力線・信号線の分離。最終内容更新・公式資料確認日2026-11-14。[PR #1871](https://github.com/Syasu-pixel/my-site/pull/1871)で刷新し、本番反映を確認。完成・凍結、90日未満は原則再改善候補から除外。最短再評価2027-02-12、期間経過だけで再編集しない。
- [x] `articles/solenoid-valve-troubleshooting-basic.html` — 電磁弁トラブルシューティング — 2026-09-29 本番公開完了（PR #1621 / Hero・OGP・本文画像3枚刷新 / 公式資料監査済み / 本番同等Preview承認済み / GitHub Pages・IndexNow確認済み）
- [x] `articles/din-rail-basic.html` — DINレール。最終内容更新・公式資料確認日 2026-11-12。[PR #1841](https://github.com/Syasu-pixel/my-site/pull/1841) で公開し、Pages成功・本番表示を確認。完成・凍結、90日未満は原則再改善候補から除外。2027-02-10以降も期間経過だけで再編集せず、日付ガードの条件で再評価する。
- [x] `articles/alternate-operation-circuit-basic.html` — 交互運転回路。[PR #1469](https://github.com/Syasu-pixel/my-site/pull/1469)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/control-transformer-basic.html` — 制御トランス。最終内容更新・公式資料確認2026-11-13。本文・ちびキャラ6画像の最終Previewを管理者が採用・公開承認。[PR #1858](https://github.com/Syasu-pixel/my-site/pull/1858)をmain `4e698688dd161c4bd3ae104290fff7284f311ab5`へ反映、Pages成功と2026-11-13 11:06 UTCの本番表示を確認。完成・凍結、90日未満は原則再改善候補から除外。最短再評価2027-02-11、期間経過だけでは再編集しない。IndexNow HTTP200受理。Google手動リクエストは未依頼・未実施。
- [x] `articles/emergency-stop-switch-basic.html` — 非常停止スイッチ。最終内容更新・公式資料確認日2026-11-13。[PR #1848](https://github.com/Syasu-pixel/my-site/pull/1848)で本文・採用画像5枚を公開し、Pages成功と本番28資源の配信一致を確認。完成・凍結、90日未満は原則再改善候補から除外。2027-02-11以降も期間経過だけで再編集せず日付ガードに従う。
- [x] `articles/signal-tower-light-basic.html` — タワーライト。2026-11-13 PR #1861で刷新・本番確認完了、完成/凍結。最終内容更新・公式資料確認2026-11-13、90日未満は重複改善候補から除外（最短再評価2027-02-11）。IndexNow HTTP200受理、Google手動リクエスト未実施・インデックス未確認。詳細は記事リフレッシュ記録。
- [x] `articles/dc24v-power-supply-basic.html` — DC24V電源。最終内容更新・公式資料確認日2026-11-12。[PR #1843](https://github.com/Syasu-pixel/my-site/pull/1843)で本文・ちびキャラ画像5枚を公開し、2026-11-12 23:21 JSTにPages成功・本番30資源の配信一致を確認。完成・凍結、90日未満は原則再改善候補から除外。2027-02-10以降も期間経過だけで再編集せず日付ガードに従う。
- [x] `articles/limit-switch-troubleshooting-basic.html` — リミットスイッチトラブルシューティング。[PR #1995](https://github.com/Syasu-pixel/my-site/pull/1995)で刷新・2026-11-19本番確認済み、完成・凍結。最終内容更新・公式資料確認はいずれも2026-11-19（本文表記）。日付ガードの最短再評価2027-02-17、期間経過だけで再編集しない。IndexNow HTTP200受付。 助手によるGoogle登録リクエスト1回、17:41 JSTに受付確認済み（GOOGLE_REQUESTED）。今回更新版の再クロール・検索反映完了は未確認。根拠は[統合更新台帳](article-refresh-log.md)の個別履歴を参照。
- [x] `articles/load-cell-basic.html` — ロードセル — 2026-10-02 本番公開完了（PR #1650 / 画像6枚刷新 / 公式資料監査済み / 統合最終Preview承認済み / GitHub Pages・IndexNow確認済み / Google Search Console登録リクエスト実施済み）

- [x] `articles/air-regulator-basic.html` — エアレギュレータ。最終内容更新・公式資料確認2026-11-14。本文とちびキャラ画像6枚を承認後、[PR #1867](https://github.com/Syasu-pixel/my-site/pull/1867)をmainへ反映。Pages成功、2026-11-14 03:41 UTCに本番本文・6画像の一致を確認。完成・凍結、90日未満は原則再改善候補から除外、最短再評価2027-02-12。IndexNow HTTP200受理。Google登録リクエストは2026-11-14にユーザー本人から実施報告あり、検索インデックス完了は未確認。詳細は記事リフレッシュ記録。

## 次回の改善対象の決め方

固定の「現在位置」は持たない。
記事改善を開始するたびに、最新の直接API経路

`Google Search Console API / Bing Webmaster API -> GitHub Actions -> Supabase -> ChatGPT`

から取得できる最新データを確認し、全記事を再評価して候補を選ぶ。

候補選定後は、対象記事の検索queryとメーカー公式資料・一次情報を確認してから本文・meta・画像の刷新範囲を決定する。

改善進捗リストの最終手動更新: 2026-10-02

## 検索データの週次・自動評価（導入済み：2026-11-05 / PR #1798）

- `scripts/search_backlog_report.py` は既存のSupabase公式API保存データを読み、Google検索の直近28日と前28日を比較する。Bingのページ別値は週次スナップショットのため日次比較に合算しない。
- `.github/workflows/weekly-search-backlog.yml` は **毎週月曜日08:30 JST（GitHub Actionsのscheduleなので開始が遅れる場合あり）** に動く設定で、生成した提案は **Draft PR** にまとめる。PR作成権限が無い場合、確認用artifactと警告を残す。週次処理の実運用成功は実行履歴とPRで別途確認する（導入CI成功と初回定期実行成功を混同しない）。
- 元の改善進捗リスト、`[x]` 完成・凍結状態、記事HTML、SEO、公開導線は自動変更しない。候補は調査提案であり、採用・再編集・main反映は管理者判断を要する。
- Google確定データの欠損・遅延、公開sitemapが利用不能な場合には候補生成を停止する。公開sitemapに含まれる日本語記事を候補とする。内容更新日が不明な記事はGitHub/PR履歴で確認し、90日ガードを機械判定済みとして扱わない。
- クールダウン中の記事も異常を見落とさないため監視表示には残すが、90日未満は原則として通常の再改善候補から除外する。評価期間より新しい更新、更新日不明、完成・凍結も表示し、期間経過だけで再編集を許可しない。比較窓は直近28日対前28日のまま維持する。
- 公開GitHubのPR・本文にはサイトの検索生データ（クリック数・表示回数・順位）を出さない。詳細数値は非公開のSupabase側で確認する。
- **新しいチャット・記事刷新担当**は、ここに提案があるかだけで判断せず、最新mainの本書、`docs/article-update-date-guard.md`、`docs/article-search-data-precheck-override.md`、Supabaseのデータ鮮度・現在の検索状況、既存PRを確認する。機械評価は提案であって改善実行の許可ではない。

<!-- SEARCH_BACKLOG_AUTO_START -->
## 検索実績の機械評価（確認用・自動生成）

- Google直近28日：2026-11-28〜2026-12-25
- Google前28日：2026-10-31〜2026-11-27
- データ源：Google公式API → Supabase（確定日次データ、ページ別）。
- Bingのページ別データは週次スナップショットのため日次Googleと合算しない。 最終保存日：2026-12-25
- これは調査提案であり本文修正の指示ではない。内容更新日・GitHub/PR履歴・メーカー資料と照合する。
- 90日ガードは評価期間末日で判定。除外対象も監視表示には残す。完成・凍結や期間経過だけで再編集を許可しない。
- 公開GitHubに生のクリック数・表示回数・順位を掲載しない。チェックリストの完了状態は変更しない。

### 悪化・要確認（上位8件）

| 記事 | 検出理由 | 手動確認事項 |
|---|---|---|
| articles/shielded-cable-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/nipper.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/push-button-switch-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/no-nc-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結 |
| articles/limit-switch-troubleshooting-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/emergency-stop-switch-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/motor-breaker-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/input-output-basic.html | クリック減とCTR/順位の変化を精査 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |

### 改善余地（上位8件）

| 記事 | 検出理由 | 手動確認事項 |
|---|---|---|
| articles/series-parallel-circuit-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/pilot-lamp-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/no-fuse-breaker-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/voltage-current-resistance-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/magnetic-switch-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/ohms-law-basic.html | 露出に対するCTR・検索意図を確認 | バックログ未掲載・手動確認／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/iai-robocylinder-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/earth-leakage-breaker-basic.html | 露出に対するCTR・検索意図を確認 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |

### 伸長・監視（上位8件）

| 記事 | 検出理由 | 手動確認事項 |
|---|---|---|
| articles/a-contact-b-contact-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/forward-reverse-circuit-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/sensor-2wire-3wire-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/plc-xymd-device-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/control-panel-wire-color-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/dc24v-common-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/pressure-gauge-basic.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/stripper.html | 露出・クリックの増加が継続するか観察 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |

### データ不足（上位8件）

| 記事 | 検出理由 | 手動確認事項 |
|---|---|---|
| articles/current-transformer-basic.html | 前期間の露出が少なく変化判定不能 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/air-filter-regulator-lubricator-basic.html | 前期間の露出が少なく変化判定不能 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/dc24v-power-troubleshooting-basic.html | 前期間の露出が少なく変化判定不能 | 完成・凍結／更新日・PR履歴要確認・通常の再改善候補から除外（監視のみ） |
| articles/gxw3-mov-instruction-basic.html | 前期間の露出が少なく変化判定不能 | バックログ未掲載・手動確認／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/solenoid-valve-manual-override-basic.html | 前期間の露出が少なく変化判定不能 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/temperature-sensor-basic.html | 前期間の露出が少なく変化判定不能 | 完成・凍結／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/fr-d700-fr-d800-replacement-basic.html | 前期間の露出が少なく変化判定不能 | バックログ未掲載・手動確認／90日クールダウン・通常の再改善候補から除外（監視のみ） |
| articles/power-watt-basic.html | 前期間の露出が少なく変化判定不能 | バックログ未掲載・手動確認／90日クールダウン・通常の再改善候補から除外（監視のみ） |

※ 候補抽出用の暫定閾値。検索語構成・季節性・祝日などの影響は別途確認する。
<!-- SEARCH_BACKLOG_AUTO_END -->

## 2026-11-13 個別更新候補の進行記録

- [x] `articles/interlock-basic.html` — インターロック回路。刷新・本番公開完了（PR #1862）。最終内容更新・公式資料確認2026-11-13。90日ガード最短再評価2027-02-11、完成/凍結。期間経過だけで再編集しない。

## 2026-11-13 圧力スイッチ更新着手（未公開）

`articles/pressure-switch-basic.html` は「とは・仕組み」を中心に基礎記事として刷新し、設定/復帰・応差は補助説明とする。現在は本文・統一キャラ画像を含む最終プレビュー準備中。公開承認・本番反映は未完了。対象記事の履歴・変更前ベースライン・検索データ事前確認は作業開始時に確認。公開後の完了記録で追記する。

## 統合更新台帳からの完了状態同期（2026-11-14）

以下は[統合更新台帳](article-refresh-log.md#更新済み記事一覧)に根拠を集約した派生状態。日付不明は自動で再編集可能としない。

- [x] `articles/air-cylinder-troubleshooting-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/area-sensor-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/earth-leakage-breaker-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/light-curtain-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/magnetic-switch-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/npn-pnp-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/plc-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/pressure-switch-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/push-button-switch-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/reed-switch-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/safety-control-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/self-hold-circuit.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/sensor-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/series-parallel-circuit-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/servo-motor-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/start-stop-circuit-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/sto-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。
- [x] `articles/while-pressed-circuit-basic.html` — 刷新反映確認済み。公開・日付・検証範囲は統合更新台帳を参照。


- [x] `articles/pressure-gauge-basic.html` — 圧力計。[PR #2037](https://github.com/Syasu-pixel/my-site/pull/2037)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/pressure-switch-vs-gauge-basic.html` — 圧力スイッチと圧力計。[PR #2039](https://github.com/Syasu-pixel/my-site/pull/2039)、2026-11-23本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/electrician-knife.html` — 電工ナイフ。[PR #2041](https://github.com/Syasu-pixel/my-site/pull/2041)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/gx-works3-cross-reference-basic.html` — GX Works3 クロスリファレンス。[PR #2041](https://github.com/Syasu-pixel/my-site/pull/2041)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/temperature-sensor-basic.html` — 温度センサー。[PR #2041](https://github.com/Syasu-pixel/my-site/pull/2041)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-23、公式資料確認2026-11-23、90日基準の最短再評価2027-02-21。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/control-panel-outlet-basic.html` — 制御盤コンセント。[PR #2044](https://github.com/Syasu-pixel/my-site/pull/2044)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/gxw3-one-shot-rise-fall-detection.html` — GX Works3 ワンショット・立上り／立下り検出。[PR #2044](https://github.com/Syasu-pixel/my-site/pull/2044)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/wire-number-marker-basic.html` — 線番マーカー。[PR #2044](https://github.com/Syasu-pixel/my-site/pull/2044)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/air-pneumatic-troubleshooting-guide.html` — 空気圧トラブルガイド。[PR #2046](https://github.com/Syasu-pixel/my-site/pull/2046)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/control-panel-label-basic.html` — 制御盤ラベル。[PR #2046](https://github.com/Syasu-pixel/my-site/pull/2046)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

- [x] `articles/gxw3-timer-ton-toff-retentive.html` — GX Works3 タイマ。[PR #2046](https://github.com/Syasu-pixel/my-site/pull/2046)、2026-11-24本番確認済み。完成・凍結。最終内容更新2026-11-24、公式資料確認2026-11-24、90日基準の最短再評価2027-02-22。詳細は[統合更新台帳](article-refresh-log.md)。

## 2026-11-15 非常停止4コマ追従
- 本人採用「戻したら、動いちゃう？」を正式PR1915通常マージ。20作品。Pages成功後、本番20作品・採用画像・正しい記事リンクとHero/カテゴリ保全を独立確認済み。
- Instagram 2026-11-22 10:00 JST予約 post428486030、PENDING再取得確認。実投稿とは区別。
- [採用記録](comic-scripts/emergency-stop-switch-basic-yonkoma-01.md)。記事本文・更新日・90日ガードは変更しない。


## 2026-11-15 PLC入出力4コマ追従
- 本人採用「出力なのに、入力？」を正式PR1918通常マージ、21作品。本番21作品・採用画像・正しい記事リンク、Hero/カテゴリ保全を独立確認済み。
- Instagram 2026-11-23 10:00 JST予約 post428500781、PENDING再取得確認。実投稿とは区別。
- [採用記録](comic-scripts/plc-io-unit-basic-yonkoma-01.md)。記事本文・更新日・90日ガードは変更しない。

## 2026-11-28 日本語10記事の公開確認

- [x] `articles/alarm-hold-circuit-basic.html` — 異常保持回路。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/bandsaw.html` — バンドソー。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/cable-cutter.html` — ケーブルカッター。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/crimping-hydraulic-vs-electric.html` — 油圧・電動圧着工具。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/driver.html` — 電工ドライバー。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/gx-works3-monitor-basic.html` — GX Works3 ラダーモニター。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/gxw3-comparison-instruction-basic.html` — GX Works3 比較命令。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/gxw3-mul-div-instruction-basic.html` — GX Works3 乗算・除算。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/safety-relay-control-basic.html` — 安全リレー。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/solenoid-valve-manual-override-basic.html` — 電磁弁の手動操作。[PR #2067](https://github.com/Syasu-pixel/my-site/pull/2067)、2026-11-28本番確認。最短再評価2027-02-26。[統合更新台帳](article-refresh-log.md)。

## 2026-12-02 公開済み刷新記録を同期（42本）

交互運転回路1本は上の既存チェック欄を更新。以下の41本と合わせて、今の候補に未更新として再投入しないための派生記録です。今回の新規編集・公式資料の再確認・検索申請ではありません。最終内容更新日とは別に、公開記録日は統合更新台帳を正本とします。

- [x] `articles/ac-dc-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/air-tube-fitting-basic.html` — [PR #2011](https://github.com/Syasu-pixel/my-site/pull/2011)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/analog-input-basic.html` — [PR #2018](https://github.com/Syasu-pixel/my-site/pull/2018)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/circuit-protector-basic.html` — [PR #2030](https://github.com/Syasu-pixel/my-site/pull/2030)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/crimping-tools.html` — [PR #2028](https://github.com/Syasu-pixel/my-site/pull/2028)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/dc-motor-control-basic.html` — [PR #2009](https://github.com/Syasu-pixel/my-site/pull/2009)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/dc24v-power-troubleshooting-basic.html` — [PR #2005](https://github.com/Syasu-pixel/my-site/pull/2005)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/electrical-drawing-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/float-switch-basic.html` — [PR #2027](https://github.com/Syasu-pixel/my-site/pull/2027)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/flow-switch-basic.html` — [PR #2010](https://github.com/Syasu-pixel/my-site/pull/2010)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/fuse-holder-basic.html` — [PR #2027](https://github.com/Syasu-pixel/my-site/pull/2027)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/gx-works3-device-monitor-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/gxw3-add-sub-instruction-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/hydraulic-punch.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/inverter-basic.html` — [PR #2012](https://github.com/Syasu-pixel/my-site/pull/2012)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/ladder-and-or-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/lamp-indicator-circuit-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/limit-switch-basic.html` — [PR #2022](https://github.com/Syasu-pixel/my-site/pull/2022)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/manual-auto-selector-circuit-basic.html` — [PR #2021](https://github.com/Syasu-pixel/my-site/pull/2021)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/nipper.html` — [PR #2007](https://github.com/Syasu-pixel/my-site/pull/2007)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/panel-heater-basic.html` — [PR #2028](https://github.com/Syasu-pixel/my-site/pull/2028)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/photoelectric-sensor-basic.html` — [PR #2015](https://github.com/Syasu-pixel/my-site/pull/2015)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/pipe-wiring-tips.html` — [PR #2026](https://github.com/Syasu-pixel/my-site/pull/2026)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/plc-input-troubleshooting-basic.html` — [PR #2025](https://github.com/Syasu-pixel/my-site/pull/2025)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/plc-io-allocation-basic.html` — [PR #2006](https://github.com/Syasu-pixel/my-site/pull/2006)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/plc-output-troubleshooting-basic.html` — [PR #2023](https://github.com/Syasu-pixel/my-site/pull/2023)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/plc-scan-basic.html` — [PR #2025](https://github.com/Syasu-pixel/my-site/pull/2025)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/pliers.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/pneumatic-silencer-basic.html` — [PR #2028](https://github.com/Syasu-pixel/my-site/pull/2028)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/proximity-sensor-basic.html` — [PR #2017](https://github.com/Syasu-pixel/my-site/pull/2017)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/relay-socket-basic.html` — [PR #2001](https://github.com/Syasu-pixel/my-site/pull/2001)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/sensor-2wire-3wire-basic.html` — [PR #2014](https://github.com/Syasu-pixel/my-site/pull/2014)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/single-phase-three-phase-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/ssr-basic.html` — [PR #2028](https://github.com/Syasu-pixel/my-site/pull/2028)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/stripper.html` — [PR #2008](https://github.com/Syasu-pixel/my-site/pull/2008)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/surge-protection-basic.html` — [PR #2020](https://github.com/Syasu-pixel/my-site/pull/2020)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/timer-relay-basic.html` — [PR #2016](https://github.com/Syasu-pixel/my-site/pull/2016)／2026-11-21（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/vacuum-ejector-basic.html` — [PR #2030](https://github.com/Syasu-pixel/my-site/pull/2030)／2026-11-22（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/vacuum-switch-basic.html` — [PR #2005](https://github.com/Syasu-pixel/my-site/pull/2005)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/voltage-current-resistance-basic.html` — [PR #2080](https://github.com/Syasu-pixel/my-site/pull/2080)／2026-11-30（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。
- [x] `articles/wiring-duct-basic.html` — [PR #2013](https://github.com/Syasu-pixel/my-site/pull/2013)／2026-11-20（JST）。公開済みの本文刷新を記録補完。今回の再編集・再審査なし。[統合更新台帳](article-refresh-log.md)。

## 2026年12月13日｜Google・Bing検索パフォーマンス及びAI引用分析に基づく記事改善

### 第1優先：端子台の渡り線（改稿候補・未公開）

- 対象：[端子台の渡り線](https://denkicontrol.com/articles/terminal-block-jumper-basic.html)。2026年9月11日の実質更新から90日を経過しており、例外なし。既存の公開履歴・機械集計欄は維持。
- 比較期間：2026年10月17日～11月13日と11月14日～12月11日。補助確認は別期間とし、検索サービスごとに異なる集計を合算しない。更新前の実測値は非公開で保管。
- 理由：検索結果での問いと本文の答えを一致させ、電線・バーの呼称と、見た目の幅だけでは分からない接続範囲を区別する。サイト全体の動向を当該ページの原因と断定しない。
- 改稿案：タイトル、冒頭の比較表と既存比較図、ピン配置の模式図、現場の注意点・質問と回答、公式資料の導線、共有画像とサイト内検索を見直す。
- 公開日：未定。再評価予定：公開当日を除く28日分が確定してから。改善結果：未判定。
