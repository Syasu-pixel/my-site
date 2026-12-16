# 日本語記事バックログ（中級・実務フェーズ）

既存記事の更新済み状態・件数は[統合更新台帳](article-refresh-log.md#統合更新台帳状態集計の正本)を参照。本書は新規企画・四コマ待ちを保持する。過去記録を現在の公開状態や更新件数として重複計上しない。

このファイルは、Denkicontrol / 電気と制御の実務メモの日本語記事について、テーマ別クラスターの現在地と次の判断を管理するバックログです。単純な記事本数や「あと何記事」を目標にはしません。

## 現在のフェーズ

- **初心者向け基礎層は完了**: `articles/safety-control-basic.html`（安全制御の全体像）までの公開をもって、いったん完成とする。
- 今後は **基礎 → 応用 → トラブル → 実務** の導線をテーマ別に強化する。
- 初心者向け記事を機械的に追加しない。検索需要、既存記事との重複、読者の次の疑問、内部リンク構造、テーマ別クラスターの不足を確認し、既存記事では埋められない場合だけ新規作成する。
- 安全制御基礎は当面、新規記事を量産する優先対象にしない。既存記事間の導線改善を先に検討する。

## 運用ルール

1. 候補へ着手する前に、`articles/*.html` の slug だけでなく title、見出し、扱う範囲を確認する。あわせて検索インデックス、サイトマップ、カテゴリ導線、過去の削除・差し替え履歴も必要に応じて確認する。
2. 候補は次の状態で管理する。
   - **優先**: クラスターの不足が明確で、検索意図と既存記事からの導線を確認して企画する。
   - **既存記事でカバー済み**: 原則として新規作成せず、必要なら既存記事を強化する。
   - **ハブ完成後に判断**: 先にハブと内部リンクを整え、独立記事が必要か再評価する。
   - **保留**: 現時点の優先クラスターより後に判断する。
3. 公開時は記事、画像、サイトマップ、検索インデックス、関連記事、カテゴリ導線、必要に応じた英語展開を一組として確認する。
4. 工具・比較系は原則として英語化対象外とする。

## 優先順位とクラスター監査

### 第一優先: PLC・入出力

#### 既存資産

- 基礎と信号の流れ: `plc-basic.html`、`input-output-basic.html`、`plc-xymd-device-basic.html`、`plc-scan-basic.html`
- I/O: `plc-io-allocation-basic.html`、`plc-io-unit-basic.html`
- トラブル: `plc-input-troubleshooting-basic.html`、`plc-output-troubleshooting-basic.html`、`plc-error-lamp-troubleshooting-basic.html`
- 電源・配線方式: `dc24v-power-supply-basic.html`、`dc24v-power-troubleshooting-basic.html`、`dc24v-common-basic.html`、`npn-pnp-basic.html`
- 実務ツール: `gx-works3-monitor-basic.html`、`gx-works3-device-monitor-basic.html`、`gx-works3-force-on-off-basic.html`、`gx-works3-cross-reference-basic.html`

#### 不足しているハブ（優先）

- [x] **PLC入出力トラブルシューティング系ハブ**
  - 公開済み: `articles/plc-io-troubleshooting-guide.html`
  - 仮題: 「PLC入出力トラブルシューティングの基本｜入力・出力・電源・COM・機器を切り分ける考え方」
  - 既存の入力／出力／DC24V／NPN・PNP／I/O記事を束ねることを主目的とし、個別記事の量産より先に企画する。

#### 個別候補

- **既存記事でカバー済み**: X、Y、M、Dの個別解説／スキャンタイム／I/O割付／入出力ユニット番号／COM／シンク・ソース入力／リレー・トランジスタ出力／PLCエラーランプ／デバイス値の確認／強制ON・OFF／クロスリファレンス。独立記事化せず上記既存記事の不足だけ強化する。
- **ハブ完成後に判断**: PLC入力はONしているのに出力が出ない、PLC出力はONしているのに機器が動かない、センサーは光っているのにPLC入力が入らない、現場で電源・入力・出力・機械を切り分ける基本。
- **優先候補**: PLCの停電保持、初期化処理、バッテリー、ワードとビット、アナログ値のスケーリング、PLCで小数を扱う考え方。
- **保留**: PLC通信（Ethernet・CC-Link・RS-485）、リモートI/O、PLCとタッチパネルの役割、GOTの画面部品、GOTでPLCデバイスを表示する考え方、GX Works3のコメント・デバイス検索・オンライン書込み・読出し／書込み、ラダー追跡手順。

### 第二優先: センサ・信号

#### 既存資産

- 共通基礎: `sensor-basic.html`、`npn-pnp-basic.html`、`sensor-2wire-3wire-basic.html`
- 個別機器: `proximity-sensor-basic.html`、`photoelectric-sensor-basic.html`、`pressure-switch-basic.html`、`flow-switch-basic.html`、`float-switch-basic.html`、`temperature-sensor-basic.html`、`encoder-basic.html`、`load-cell-basic.html`、`limit-switch-basic.html`、`reed-switch-basic.html`、`magnetic-switch-basic.html`、`area-sensor-basic.html`
- 接続・トラブル導線: `plc-input-troubleshooting-basic.html`、`limit-switch-troubleshooting-basic.html`

#### 候補の分類

- **既存記事でカバー済み**: 2線式／3線式、NPN／PNP、近接・光電・圧力・流量・フロート・温度・エンコーダ・ロードセル等の入口解説。センサーの茶・青・黒の配線色やNO／NCも、まず共通基礎記事内の扱いを確認して強化する。
- **優先候補**: センサー信号トラブルの横断ハブ、センサー入力のチャタリング、表示灯とPLC入力が一致しない時の切り分け、近接センサーが反応しない時、光電センサーが反応しない時、フロースイッチが反応しない時。
- **ハブ完成後に判断**: センサー表示灯、感度調整、透過型・回帰反射型・拡散反射型、投光器・受光器、圧力スイッチ設定値、リミットスイッチの種類・押し込み量、リードスイッチ位置調整、フロートスイッチのa／b接点、熱電対と測温抵抗体、エンコーダA／B／Z相、ロードセルのゼロ点・校正、センサーケーブルとシールド。
- **保留**: エリアセンサーとライトカーテンの違い、安全センサーと一般センサーの違い。安全制御基礎との重複を先に確認する。

### 第三優先: 制御盤・ノイズ

#### 既存資産

- ノイズ対策: `control-panel-grounding-basic.html`、`shielded-cable-basic.html`、`power-signal-wiring-separation-basic.html`、`noise-filter-basic.html`、`surge-protection-basic.html`
- アナログ信号: `analog-input-basic.html`、`analog-output-basic.html`
- 配線識別: `terminal-block-basic.html`、`terminal-block-jumper-basic.html`、`wire-number-marker-basic.html`、`control-panel-wire-color-basic.html`、`control-panel-label-basic.html`
- 盤内機器: `control-panel-cooling-fan-basic.html`、`panel-heater-basic.html`、`control-panel-outlet-basic.html`、`wiring-duct-basic.html`、`din-rail-basic.html`

#### 不足しているハブ（優先）

- [x] **制御盤ノイズ対策ハブ（Control Panel Noise Reduction Basics 相当）**
  - 公開済み: `articles/control-panel-noise-troubleshooting-guide.html`。接地・シールド・配線分離・フィルタ・サージ対策を、発生源→伝搬経路→影響を受ける機器の流れで束ねる。
  - 個別の「配線を離す理由」「電源線と信号線を分ける理由」は既存記事と重なるため、先にハブの検索意図と構成へ統合する。

#### 個別候補

- **既存記事でカバー済み**: 端子台の渡り配線・短絡バー・ジャンパ、線番の追い方、マークチューブ、配線色、盤アース、動力線／信号線の分離、シールド線、ノイズフィルタ、盤ファン、盤ヒータ、盤内コンセント、盤内ラベル。
- **優先候補**: ノイズらしい誤動作の切り分け、FG・SG・PE、4–20mA／0–10V信号のノイズ診断。
- **公開済み（2026-11-17）**: `articles/shield-grounding-one-end-both-ends.html`。片端／両端を一律に決めず、対象機器マニュアル・接続先・端末処理・設備側条件を照合する記事。Step 1 PR #1943、導線 PR #1945。本番本文・採用画像5枚・トップ新着・カテゴリ・検索・ルートsitemapを配信確認済み。新規公開として記事リフレッシュ記録に記載し、既存記事刷新件数には加算しない。
- **ハブ完成後に判断**: センサーケーブルの保護、センサーのシールド接続、盤内温度上昇、主回路と制御回路の電源分岐、AC100V・AC200V・DC24Vの使い分け、制御盤内コモン線、配線図と実物線番の照合、電線色と線番の優先順位。
- **保留**: ヒューズとブレーカー、サーキットプロテクタとNFB、ELBとNFB、トランス一次／二次、CT二次側開放、パイロットランプAC／DC、表示灯不点灯、タワーライトの色。

### 第四優先: 空圧

#### 既存ハブと資産

- **ハブ公開済み**: `air-pneumatic-troubleshooting-guide.html`。新規作成候補ではない。
- 基礎・トラブル: `air-cylinder-basic.html`、`air-cylinder-troubleshooting-basic.html`、`solenoid-valve-troubleshooting-basic.html`、`solenoid-valve-manual-override-basic.html`、`air-valve-basic.html`、`speed-controller-basic.html`
- 周辺機器: `air-filter-regulator-lubricator-basic.html`、`air-regulator-basic.html`、`air-tube-fitting-basic.html`、`pneumatic-silencer-basic.html`、`pressure-gauge-basic.html`、`vacuum-ejector-basic.html`、`vacuum-switch-basic.html`

#### 候補の分類

- **既存記事でカバー済み**: エアシリンダ／電磁弁の基本確認、電磁弁の手動操作、スピードコントローラ、FRL、レギュレータ、チューブ・継手、サイレンサ、真空エジェクタ／スイッチ。まず既存ハブからの導線と記事内容を強化する。
- **ハブ完成後に判断**: エア圧低下、エア漏れ、シリンダの途中停止・速度不安定、メータイン／メータアウト、5・3・2ポート、シングル／ダブルソレノイド、コイル焼損、チューブの折れ・抜け・つぶれ、継手の外し方、一次側／二次側、FRLドレン、サイレンサ詰まり、真空吸着、吸着パッド、エアブロー、シリンダクッション、残圧抜き、空圧回路図・記号、電気信号と空圧動作の追跡。
- 独立記事は、既存ハブ／個別記事で答えられない検索意図が確認できたものだけ追加する。

### 第五優先: リレー・制御回路

#### 既存資産

- 基礎: `relay-basic.html`、`relay-socket-basic.html`、`a-contact-b-contact-basic.html`、`no-nc-basic.html`
- 回路: `self-hold-circuit.html`、`interlock-basic.html`、`timer-circuit-basic.html`、`counter-circuit-basic.html`、`reset-circuit-basic.html`、`one-shot-circuit-basic.html`、`forward-reverse-circuit-basic.html`、`alarm-hold-circuit-basic.html`、`buzzer-circuit-basic.html`
- 運転・表示: `start-stop-circuit-basic.html`、`manual-auto-selector-circuit-basic.html`、`home-return-circuit-basic.html`、`upper-lower-limit-circuit-basic.html`、`lamp-indicator-circuit-basic.html`

#### 候補の分類

- **優先候補**: 基礎回路から「入らない／切れない／効かない」を診断する実務ハブ、READY条件・運転許可条件、ハード／ソフトインターロック。
- **ハブ完成後に判断**: 自己保持が入らない／切れない、インターロック・タイマ・カウンタが動かない、リセット回路のミス、ワンショット、正転逆転インターロック、ブザー停止、アラーム保持／リセット、手動／自動、原点復帰、上限／下限、RUN・STOP・ALARM表示、MCR、停電復帰時の不意な起動防止。
- **既存記事でカバー済み**: AND／OR、直列／並列、a／b接点、自己保持・インターロック・タイマ・カウンタ・リセット・ワンショット・正転逆転の基礎。初心者向けの分割記事は増やさない。

### 第六優先: モーター・駆動

#### 既存資産

- `three-phase-induction-motor-basic.html`、`motor-nameplate-basic.html`、`motor-breaker-basic.html`、`thermal-relay-basic.html`
- `inverter-basic.html`、`servo-motor-basic.html`、`dc-motor-control-basic.html`
- `forward-reverse-circuit-basic.html`、`star-delta-start-basic.html`、`sto-basic.html`

#### 候補の分類

- **ハブ完成後に判断**: モーター不回転・うなり、サーマルトリップ、モーターブレーカー設定、マグネット補助接点・チャタリング、正逆転と相順。
- **保留**: インバータRUN・周波数指令・0–10V／4–20mA・正逆転・アラームリセット・不動診断、サーボON・原点復帰・アラーム、ロボシリンダ原点復帰・位置決め完了、DCモーター正逆転、モータードライバ。
- STO入力OFFは `sto-basic.html` と安全制御基礎を先に強化し、重複記事を作らない。現時点ではPLC、センサ、ノイズより後順位とする。

### 安全制御: 当面完成

- 中心ハブ: `safety-control-basic.html`
- 既存資産: `emergency-stop-switch-basic.html`、`safety-relay-control-basic.html`、`safety-door-switch-interlock-basic.html`、`light-curtain-basic.html`、`sto-basic.html`
- 非常停止と停止ボタン、安全回路と制御回路、解除・復旧・手動操作時の注意などは、まず既存記事の範囲と導線を確認する。当面は量産対象にせず、明確な不足と検索意図が判明した場合だけ再開する。

## 横断的な中級・実務候補

### トラブルシュート（各ハブへ割り当ててから判断）

- [ ] 設備が起動しない時に見る順番
- [ ] 自動運転に入らない時に見る順番
- [ ] 手動では動くが自動で動かない時の考え方
- [ ] ランプは点くのに機械が動かない時の見方
- [ ] 電磁弁のランプは点くのにシリンダが動かない時
- [ ] シリンダは動くがリードスイッチが入らない時
- [ ] 押しボタンを押しても反応しない時
- [ ] 急にブレーカーが落ちる時／ヒューズが切れる時
- [ ] たまにしか出ない異常の追い方／アラーム履歴の見方
- [ ] 図面がない時に線を追う考え方
- [ ] 部品不良と配線不良の切り分け

`dc24v-power-troubleshooting-basic.html` があるため「DC24Vが落ちる時」は既存記事でカバー済み。テスターによるDC24V・導通確認は既存 `tester.html` の範囲を確認し、独立記事の必要性を判断する。

### 実務・保守（保留）

- 電気作業前の電源確認、検電と測定、活線作業を避ける考え方、盤を開ける前の確認
- 非常停止解除・手動操作・エア残圧・モーター／センサー／電磁弁交換前の確認
- PLC変更前のバックアップ、復旧後の試運転、I/Oチェック表、試運転立会い、設備移設・盤改造
- 写真・現場メモ・線番を残す方法、後から追いやすいラダー

安全情報は断片的な記事へ分散させず、既存の安全制御記事との役割分担と監修可能性を確認してから企画する。

### 入口・まとめ記事（原則保留）

「PLC初心者が最初に覚える用語」「制御盤部品一覧」「センサー／空圧／ラダー用語一覧」「入力・処理・出力」「信号の流れ」「NO/NC・NPN/PNP・a/b接点」「図面・ラダー・実配線」「PLCとリレー」「センサー・リレー・PLC・電磁弁」「各分野の記事を読む順番」などの旧候補は、初心者向け記事を増やす目的では作らない。カテゴリや優先ハブで導線を解決できない場合だけ再評価する。

### 工具系（保留）

- テスターのAC／DC・導通、クランプメーター、圧着端子（丸・Y・棒・フェルール・被覆付き）、圧着ミス
- ストリッパー／電工ナイフ／結束バンド、マークチューブとラベルライター
- 制御盤・I/Oチェック・盤改造・空圧配管・センサー交換の工具、保護具

既存工具記事との重複を確認し、テーマ別クラスターの中級・実務導線に必要な場合だけ企画する。

## 重複監査メモ

- **端子台**: `terminal-block-basic.html` と `terminal-block-jumper-basic.html` が存在する。渡り線・短絡バー・ジャンパ候補は新規作成前提にしない。
- **線番／マークチューブ**: `wire-number-marker-basic.html` が両方を扱う。線番追跡・マークチューブ候補は既存記事強化を優先する。
- **配線色**: `control-panel-wire-color-basic.html` が存在する。一般的な配線色候補はカバー済み。センサー線色は検索意図を分けられるか確認する。
- **PLC入出力**: 基礎、I/O割付、I/Oユニット、入力／出力トラブル記事に加え、横断ハブ `plc-io-troubleshooting-guide.html` を公開済み。
- **センサ**: 共通基礎、NPN／PNP、2線／3線、主要機種の記事が存在する。個別不具合は既存記事の範囲を確認する。
- **空圧**: `air-pneumatic-troubleshooting-guide.html` が既存ハブ。ハブ新設ではなく不足だけを追加する。
- **ノイズ**: 接地、シールド、配線分離、フィルタの記事は存在するが、横断ハブは未確認。
- **安全制御**: `safety-control-basic.html` と主要個別記事が存在し、基礎層は当面完成扱い。

## 英語展開との整合

- `en/articles/` には既に多数の記事が存在するため、「日本語完成後に英語サイトをゼロから作る」段階ではない。
- `docs/en-article-backlog.md` は、日本語版が存在して英語版と導線が未完の項目を管理している。日本語側の候補数をそのまま英訳件数にしない。
- 今後は **日本語側で基礎→応用→トラブル→実務の導線が強いテーマ** かつ **海外でも検索意図が成立しやすいテーマ** を選ぶ。優先ハブを日本語で検証した後、既存英語記事との重複、英語カテゴリ導線、検索意図を確認して展開する。
- 工具・一般比較系を原則対象外とする既存方針は維持する。

## 企画前チェック

- [ ] 実ファイルの title・見出し・本文まで検索し、同一または実質同一の記事がない
- [ ] 既存記事の追記や内部リンク改善だけでは検索意図を満たせない
- [ ] 読者が基礎記事の次に抱く疑問として位置付けられる
- [ ] 優先クラスターと、基礎→応用→トラブル→実務のどこを埋めるか説明できる
- [ ] ハブを先に作るべき候補ではない（またはハブ企画の一部である）
- [ ] 日本語側の企画と英語展開方針が矛盾しない


## 公開反映メモ

- [x] **四コマ追従完了** — `articles/no-fuse-breaker-basic.html`。2026-11-14管理者が画像採用・サイト公開承認。台本は `docs/comic-scripts/no-fuse-breaker-basic-yonkoma-01.md`。トップ本番13作品への追加・拡大リンクを確認。Instagramは2026-11-15 10:00 JSTに予約しPENDING/draft:falseを再取得確認（実投稿は未確認）。記事刷新PR #1812とは別の再利用コンテンツ。

- [x] **四コマ追従完了** — `articles/dc24v-common-basic.html`。2026-11-14管理者が画像採用・トップ公開・Instagram予約承認。台本は `docs/comic-scripts/dc24v-common-basic-yonkoma-01.md`。PR #1886で本番トップ14作品へ追加。Instagramは2026-11-16 10:00 JSTに予約しPENDING/draft:false/autoPublish:true/AI申告trueを再取得確認（実投稿未確認）。記事刷新PR #1825とは別の再利用コンテンツ。

- [ ] **四コマ制作待ち**: `articles/series-parallel-circuit-basic.html` — 2026-11-02 記事刷新・採用Hero/OGP/本文画像4枚を本番反映済み。記事に対応する4コマは正式採用・登録を未確認のため、**新たに生成・公開しない**。制作・目視採用後に、既存4コマ一覧／右カラム導線／Instagram連携を既存の4コマルールに従って更新する。既存の記事公開は維持する。



- [x] 四コマ追従: `articles/area-sensor-basic.html` — 2026-10-07 正式採用。画像は `assets/images/comics/area-sensor-basic/area-sensor-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/light-curtain-basic.html` — 2026-10-06 正式採用。画像は `assets/images/comics/light-curtain-basic/light-curtain-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/load-cell-basic.html` — 2026-10-06 正式採用。画像は `assets/images/comics/load-cell-basic/load-cell-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/earth-leakage-breaker-basic.html` — 2026-10-06 正式採用。画像は `assets/images/comics/earth-leakage-breaker-basic/earth-leakage-breaker-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/air-cylinder-troubleshooting-basic.html` — 2026-10-06 再制作版を正式採用。画像は `assets/images/comics/air-cylinder-troubleshooting-basic/air-cylinder-troubleshooting-basic-yonkoma-01.png`。旧JPG版は目崩れで採用解除済み。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/magnetic-switch-basic.html` — 2026-10-06 正式採用。画像は `assets/images/comics/magnetic-switch-basic/magnetic-switch-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/sto-basic.html` — 2026-10-06 正式採用。画像は `assets/images/comics/sto-basic/sto-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 四コマ追従: `articles/solenoid-valve-troubleshooting-basic.html` — 2026-10-06 正式採用。画像は `assets/images/comics/solenoid-valve-troubleshooting-basic/solenoid-valve-troubleshooting-basic-yonkoma-01.png`。トップページ4コマ導線・Instagram投稿予約まで追従対象。

- [x] 自己保持回路記事刷新: `articles/self-hold-circuit.html` — 本文を「定義→保持対象→リレー回路→PLCラダー→動作順→起動停止→トラブル確認→安全回路との違い」の流れへ全面刷新。採用済みOGP・専用Hero・本文画像4枚を反映し、スマホのPLC説明は横スクロール不要の構造へ変更。青マーカー・太字・注意強調・ダークモード・画像拡大を確認。公式参照正本は `docs/reference-notes/self-hold-circuit.md`。最終Previewで本番同等publication、WebP最適化、PC/スマホ×ライト/ダーク、Hero/OGP実体を確認して本番採用。Google Search Console再クロール対象: `https://denkicontrol.com/articles/self-hold-circuit.html`。

- [x] マグネットスイッチ記事刷新: `articles/magnetic-switch-basic.html` — 本文構成・OGP・専用Hero・本文画像3枚を刷新して公開（#1606）。続けて日本語メーカー公式資料（三菱電機FA／富士電機）で「電磁接触器」「電磁開閉器」「サーマルリレー」の正式な役割区分を再確認し、本文の用語説明・公式資料欄・最終内容更新日／公式資料確認日を追補して公開（#1614）。公式参照正本は `docs/reference-notes/magnetic-switch-basic.md`。Google Search ConsoleのURL検査から再クロール依頼対象。

- [x] PLC設備設計シリーズ 第3回: `articles/plc-drilling-line-design-project-03.html` — 搬送制御編の本文完成・本番公開・主要導線追加まで完了。


- [x] キャリア・転職 STEP 4: `articles/fa-engineer-career-service-comparison.html` — 転職サービス比較（メーカーズジョブ掲載）を公開。



### 2026-11-14 端子台4コマ
- `terminal-block-basic`を第15作品としてトップ追加。本人採用・公開予約承認済み。source PR #1890 / merge b2dce29ff5a6b8cf4127fc6d0305ac71fe25f57e。
- Instagram denkicontrolは2026-11-17 10:00 JST予約済み（427891476 / -6842433265755927097、PENDING）。実投稿完了とは区別。
- 台本・公式根拠・画面検証・転送ログは[端子台4コマ採用記録](comic-scripts/terminal-block-basic-yonkoma-01.md)。記事本文の再更新ではなく90日間隔はリセットしない。



### 2026-11-14 接触器・サーマル4コマ
- 本人採用別案02を第16作品としてトップ追加。source PR1895 / merge f71fb2f9。Instagram11/18 10:00 JST予約済（428043373、PENDING）。
- [台本・採用・検証記録](comic-scripts/electromagnetic-contactor-vs-switch-yonkoma-01.md)。記事本文の再更新ではなく90日間隔はリセットしない。


### 2026-11-14 DINレール4コマ
- 本人採用画像を第17作品としてトップ追加。source PR1901 / merge d10526a2。既存Hero自動循環を保全。
- Instagram11/19 10:00 JST予約済（428109456、PENDING）。実投稿完了とは区別。
- [台本・採用・検証記録](comic-scripts/din-rail-basic-yonkoma-01.md)。記事本文の再更新ではなく90日間隔はリセットしない。


## 2026-11-15 DC24V電源4コマ追従
採用第3案「これ、充電するんですか？」をPR1908でmain反映。18作品。Instagramは11/20 10:00 JST予約PENDING確認済み。本番18作品・採用画像・記事リンクを独立確認済み。実投稿は未確認。詳細は [採用記録](comic-scripts/dc24v-power-supply-basic-yonkoma-01.md)。記事本文の日付と90日ガードは変更しない。


## 2026-11-15 押しボタン4コマ追従
- 本人採用「押してないのに、光ってる？」。正式source PR #1912通常マージ済み、トップ19作品の本番配信・採用画像・記事リンクの独立確認済み。
- 採用原本のバイナリ転送・PC/狭幅Preview検査・Instagram 2026-11-21 10:00 JST予約（post428460902、PENDING）確認済み。予約と実投稿は区別。
- [採用記録](comic-scripts/push-button-switch-basic-yonkoma-01.md)。記事本文・更新日・90日ガードは変更しない。

## 2026-11-16 自己保持回路4コマ

画像正式採用・GitHub保存済み。Instagram 2026-12-03 10:00 JST予約済み（429565342）。トップ本番公開済み（PR #1935、Pages run 43805679907 success）。本番画像と元記事導線を確認し、四コマ追従完了。記事本文の刷新とは別管理。

## 2026-11-16 起動・停止回路4コマ

画像正式採用。Instagram 2026-12-04 10:00 JST予約済み（429636385）。トップ本番公開済み（PR #1937、Pages run 43819941811 success）。本番HTML29作品・元記事導線・配信画像を確認し、四コマ追従完了。本文更新とは別管理。Instagram実投稿は未確認。


### 押している間だけ動く回路 四コマ（2026-11-16）

画像正式採用・GitHub正本保存済み。トップ本番公開済み（PR #1939、Pages run 43841268201 success）。本番HTML30作品・通常/拡大表示・元記事導線・配信画像を確認し、四コマ追従完了。Instagram 2026-12-05 10:00 JST予約済み（429749472、PENDING/draft:false/autoPublish:true/AI申告true）。記事本文の刷新とは別管理。Instagram実投稿は未確認。台本は `docs/comic-scripts/while-pressed-circuit-basic-yonkoma-01.md`。


## 2026-11-17 PLC・安全機器4コマ追従

本人採用済み「PLCって、気が利く？」「安全機器があれば安心？」はPR #1948（merge `b64f8b35`）で本番公開。Pages run `44060919177`成功、本番33作品・両元記事リンク・配信WebPを確認し、四コマ追従完了。8種CIと個別8条件の通常/拡大表示・独立16枚目視合格。Instagramは12月7日・8日各10:00 JST予約済み（429844601 / 429855460、PENDING・draft:false）。予約重複作成なし。実投稿は未確認。本文・更新日・90日ガードは変更しない。詳細は各comic scriptを参照。

- 四コマ追従 — articles/control-panel-cooling-fan-basic.html。2026-12-02 正式採用・原本照合済み。Instagram 12月9日 10:00 JST予約済み。トップの公開・実表示の確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-cooling-fan-basic-yonkoma-01.md。

- 四コマ追従 — articles/forward-reverse-circuit-basic.html。2026-12-02 正式採用・原本照合済み。Instagram 12月10日 10:00 JST予約済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/forward-reverse-circuit-basic-yonkoma-01.md。

- 四コマ追従 — articles/flicker-circuit-basic.html。2026-12-02 正式採用・原本照合済み。Instagram 12月11日 10:00 JST予約済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/flicker-circuit-basic-yonkoma-01.md。

- 四コマ追従 — articles/iai-robocylinder-basic.html。2026-12-02 正式採用・原本照合済み。Instagram 12月12日 10:00 JST予約済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/iai-robocylinder-basic-yonkoma-01.md。

- 四コマ追従 — articles/encoder-basic.html。2026-12-02 修正版を正式採用・原本照合済み。トップ公開確認待ち。Instagram旧投稿は画像の置換不可。修正版の再投稿・旧版のアーカイブは本人確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/encoder-basic-yonkoma-01.md。

- 四コマ追従 — articles/mega.html。2026-12-02 正式採用・原本照合済み。Instagram 12月13日 10:00 JST予約済み（450517557）。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/mega-yonkoma-01.md。

- 四コマ追従 — articles/motor-breaker-basic.html。2026-12-02 正式採用・原本照合済み。Instagram 12月14日 10:00 JST予約済み（450557516）。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/motor-breaker-basic-yonkoma-01.md。

- 四コマ追従 — articles/thermal-relay-basic.html。2026-12-02 正式採用・原本照合済み。Instagram 12月15日 10:00 JST予約済み（450620452）。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/thermal-relay-basic-yonkoma-01.md。

- 四コマ追従 — articles/tool-belt.html。2026-12-02 正式採用・原本照合済み。Instagram 12月16日 10:00 JST予約済み（450669370）。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/tool-belt-yonkoma-01.md。

- 四コマ追従 — articles/crimping-tips.html。2026-12-02 正式採用・原本照合済み。Instagram 12月18日 10:00 JST予約済み（451072285）。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/crimping-tips-yonkoma-01.md。

- 四コマ追従 — articles/analog-output-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/analog-output-basic-yonkoma-01.md。
- 四コマ追従 — articles/limit-switch-troubleshooting-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/limit-switch-troubleshooting-basic-yonkoma-01.md。
- 四コマ追従 — articles/relay-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/relay-basic-yonkoma-01.md。
- 四コマ追従 — articles/timer-circuit-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/timer-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/jog-operation-circuit-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/jog-operation-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/relay-socket-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/relay-socket-basic-yonkoma-01.md。
- 四コマ追従 — articles/vacuum-switch-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/vacuum-switch-basic-yonkoma-01.md。

- 四コマ追従 — articles/dc24v-power-troubleshooting-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/dc24v-power-troubleshooting-basic-yonkoma-01.md。
- 四コマ追従 — articles/plc-io-allocation-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-io-allocation-basic-yonkoma-01.md。
- 四コマ追従 — articles/dc-motor-control-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/dc-motor-control-basic-yonkoma-01.md。
- 四コマ追従 — articles/flow-switch-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/flow-switch-basic-yonkoma-01.md。
- 四コマ追従 — articles/air-tube-fitting-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/air-tube-fitting-basic-yonkoma-01.md。
- 四コマ追従 — articles/inverter-basic.html。2026-12-03 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/inverter-basic-yonkoma-01.md。
- 四コマ追従 — articles/wiring-duct-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/wiring-duct-basic-yonkoma-01.md。
- 四コマ追従 — articles/sensor-2wire-3wire-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/sensor-2wire-3wire-basic-yonkoma-01.md。
- 四コマ追従 — articles/photoelectric-sensor-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/photoelectric-sensor-basic-yonkoma-01.md。
- 四コマ追従 — articles/timer-relay-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/timer-relay-basic-yonkoma-01.md。
- 四コマ追従 — articles/proximity-sensor-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/proximity-sensor-basic-yonkoma-01.md。
- 四コマ追従 — articles/analog-input-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/analog-input-basic-yonkoma-01.md。
- 四コマ追従 — articles/surge-protection-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/surge-protection-basic-yonkoma-01.md。
- 四コマ追従 — articles/manual-auto-selector-circuit-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/manual-auto-selector-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/limit-switch-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/limit-switch-basic-yonkoma-01.md。
- 四コマ追従 — articles/plc-output-troubleshooting-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-output-troubleshooting-basic-yonkoma-01.md。
- 四コマ追従 — articles/plc-input-troubleshooting-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-input-troubleshooting-basic-yonkoma-01.md。
- 四コマ追従 — articles/plc-scan-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-scan-basic-yonkoma-01.md。
- 四コマ追従 — articles/pipe-wiring-tips.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pipe-wiring-tips-yonkoma-01.md。
- 四コマ追従 — articles/float-switch-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/float-switch-basic-yonkoma-01.md。
- 四コマ追従 — articles/fuse-holder-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/fuse-holder-basic-yonkoma-01.md。
- 四コマ追従 — articles/panel-heater-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/panel-heater-basic-yonkoma-01.md。
- 四コマ追従 — articles/pneumatic-silencer-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pneumatic-silencer-basic-yonkoma-01.md。
- 四コマ追従 — articles/ssr-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ssr-basic-yonkoma-01.md。
- 四コマ追従 — articles/vacuum-ejector-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/vacuum-ejector-basic-yonkoma-01.md。
- 四コマ追従 — articles/circuit-protector-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/circuit-protector-basic-yonkoma-01.md。
- 四コマ追従 — articles/air-filter-regulator-lubricator-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/air-filter-regulator-lubricator-basic-yonkoma-01.md。
- 四コマ追従 — articles/buzzer-circuit-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/buzzer-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/current-transformer-basic.html。2026-12-04 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/current-transformer-basic-yonkoma-01.md。

- 四コマ追従 — articles/upper-lower-limit-circuit-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/upper-lower-limit-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/pressure-gauge-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pressure-gauge-basic-yonkoma-01.md。
- 四コマ追従 — articles/pressure-switch-vs-gauge-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pressure-switch-vs-gauge-basic-yonkoma-01.md。
- 四コマ追従 — articles/gx-works3-cross-reference-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gx-works3-cross-reference-basic-yonkoma-01.md。
- 四コマ追従 — articles/electrician-knife.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/electrician-knife-yonkoma-01.md。
- 四コマ追従 — articles/temperature-sensor-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/temperature-sensor-basic-yonkoma-01.md。
- 四コマ追従 — articles/control-panel-outlet-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-outlet-basic-yonkoma-01.md。
- 四コマ追従 — articles/wire-number-marker-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/wire-number-marker-basic-yonkoma-01.md。

- 四コマ追従 — articles/alarm-hold-circuit-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/alarm-hold-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/bandsaw.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/bandsaw-yonkoma-01.md。
- 四コマ追従 — articles/cable-cutter.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/cable-cutter-yonkoma-01.md。

- 四コマ追従 — articles/air-pneumatic-troubleshooting-guide.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/air-pneumatic-troubleshooting-guide-yonkoma-01.md。
- 四コマ追従 — articles/control-panel-label-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-label-basic-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-timer-ton-toff-retentive.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-timer-ton-toff-retentive-yonkoma-01.md。

- 四コマ追従 — articles/noise-filter-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/noise-filter-basic-yonkoma-01.md。
- 四コマ追従 — articles/reset-circuit-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/reset-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/control-panel-light-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-light-basic-yonkoma-01.md。
- 四コマ追従 — articles/delayed-start-circuit-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/delayed-start-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/got-touch-panel-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/got-touch-panel-basic-yonkoma-01.md。
- 四コマ追従 — articles/ladder-reading.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ladder-reading-yonkoma-01.md。
- 四コマ追従 — articles/ratchet-wrench.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ratchet-wrench-yonkoma-01.md。
- 四コマ追従 — articles/safety-door-switch-interlock-basic.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/safety-door-switch-interlock-basic-yonkoma-01.md。
- 四コマ追従 — articles/crimping-hydraulic-vs-electric.html。2026-12-05 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/crimping-hydraulic-vs-electric-yonkoma-01.md。

- 四コマ追従 — articles/driver.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/driver-yonkoma-01.md。
- 四コマ追従 — articles/gx-works3-monitor-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gx-works3-monitor-basic-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-comparison-instruction-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-comparison-instruction-basic-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-mul-div-instruction-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-mul-div-instruction-basic-yonkoma-01.md。
- 四コマ追従 — articles/safety-relay-control-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/safety-relay-control-basic-yonkoma-01.md。

- 四コマ追従 — articles/solenoid-valve-manual-override-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/solenoid-valve-manual-override-basic-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-mov-instruction-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-mov-instruction-basic-yonkoma-01.md。
- 四コマ追従 — articles/charging-tools-accessories.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/charging-tools-accessories-yonkoma-01.md。
- 四コマ追従 — articles/ladder-work-platform.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ladder-work-platform-yonkoma-01.md。
- 四コマ追従 — articles/air-breaker-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/air-breaker-basic-yonkoma-01.md。

- 四コマ追従 — articles/plc-error-lamp-troubleshooting-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-error-lamp-troubleshooting-basic-yonkoma-01.md。
- 四コマ追従 — articles/plc-tc-device-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-tc-device-basic-yonkoma-01.md。
- 四コマ追従 — articles/ac-dc-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ac-dc-basic-yonkoma-01.md。
- 四コマ追従 — articles/electrical-drawing-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/electrical-drawing-basic-yonkoma-01.md。
- 四コマ追従 — articles/gx-works3-device-monitor-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gx-works3-device-monitor-basic-yonkoma-01.md。

- 四コマ追従 — articles/gxw3-add-sub-instruction-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-add-sub-instruction-basic-yonkoma-01.md。
- 四コマ追従 — articles/hydraulic-punch.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/hydraulic-punch-yonkoma-01.md。
- 四コマ追従 — articles/ladder-and-or-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ladder-and-or-basic-yonkoma-01.md。
- 四コマ追従 — articles/lamp-indicator-circuit-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/lamp-indicator-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/pliers.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pliers-yonkoma-01.md。

- 四コマ追従 — articles/single-phase-three-phase-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/single-phase-three-phase-basic-yonkoma-01.md。
- 四コマ追従 — articles/voltage-current-resistance-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/voltage-current-resistance-basic-yonkoma-01.md。
- 四コマ追従 — articles/din-rail-cutter.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/din-rail-cutter-yonkoma-01.md。
- 四コマ追従 — articles/sequence-diagram-reading-basic.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/sequence-diagram-reading-basic-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-out-set-rst-coil-usage.html。2026-12-06 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-out-set-rst-coil-usage-yonkoma-01.md。

- 四コマ追従 — articles/electrical-symbol-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/electrical-symbol-basic-yonkoma-01.md。
- 四コマ追従 — articles/tepra-vs-lettertwin.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/tepra-vs-lettertwin-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-counter-up-down-reset.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-counter-up-down-reset-yonkoma-01.md。
- 四コマ追従 — articles/anchor-fixing.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/anchor-fixing-yonkoma-01.md。
- 四コマ追従 — articles/charging-tools.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/charging-tools-yonkoma-01.md。
- 四コマ追従 — articles/cutting-tools.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/cutting-tools-yonkoma-01.md。
- 四コマ追従 — articles/tajima-sef-boxes.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/tajima-sef-boxes-yonkoma-01.md。
- 四コマ追従 — articles/control-panel-noise-troubleshooting-guide.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-noise-troubleshooting-guide-yonkoma-01.md。
- 四コマ追従 — articles/equipment-maintenance-career.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/equipment-maintenance-career-yonkoma-01.md。
- 四コマ追従 — articles/gx-works3-force-on-off-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gx-works3-force-on-off-basic-yonkoma-01.md。
- 四コマ追従 — articles/motor-nameplate-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/motor-nameplate-basic-yonkoma-01.md。
- 四コマ追従 — articles/ohms-law-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/ohms-law-basic-yonkoma-01.md。
- 四コマ追従 — articles/pe-fg-sg-difference-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pe-fg-sg-difference-basic-yonkoma-01.md。
- 四コマ追従 — articles/plc-io-troubleshooting-guide.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-io-troubleshooting-guide-yonkoma-01.md。
- 四コマ追従 — articles/power-watt-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/power-watt-basic-yonkoma-01.md。
- 四コマ追従 — articles/short-ground-leakage-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/short-ground-leakage-basic-yonkoma-01.md。
- 四コマ追従 — articles/three-phase-induction-motor-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/three-phase-induction-motor-basic-yonkoma-01.md。
- 四コマ追従 — articles/fa-engineer-beginner-career.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/fa-engineer-beginner-career-yonkoma-01.md。
- 四コマ追従 — articles/fa-engineer-career-service-comparison.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/fa-engineer-career-service-comparison-yonkoma-01.md。
- 四コマ追従 — articles/fa-engineer-skill-map-career.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/fa-engineer-skill-map-career-yonkoma-01.md。
- 四コマ追従 — articles/plc-control-engineer-career.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/plc-control-engineer-career-yonkoma-01.md。
- 四コマ追従 — articles/production-engineering-career.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/production-engineering-career-yonkoma-01.md。
- 四コマ追従 — articles/tester.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/tester-yonkoma-01.md。
- 四コマ追従 — articles/alternate-operation-circuit-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/alternate-operation-circuit-basic-yonkoma-01.md。
- 四コマ追従 — articles/gxw3-one-shot-rise-fall-detection.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/gxw3-one-shot-rise-fall-detection-yonkoma-01.md。
- 四コマ追従 — articles/steel-wire.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/steel-wire-yonkoma-01.md。
- 四コマ追従 — articles/star-delta-start-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/star-delta-start-basic-yonkoma-01.md。
- 四コマ追従 — articles/control-panel-grounding-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-grounding-basic-yonkoma-01.md。
- 四コマ追従 — articles/shielded-cable-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/shielded-cable-basic-yonkoma-01.md。
- 四コマ追従 — articles/selector-switch-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/selector-switch-basic-yonkoma-01.md。
- 四コマ追従 — articles/terminal-block-jumper-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/terminal-block-jumper-basic-yonkoma-01.md。
- 四コマ追従 — articles/air-cylinder-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/air-cylinder-basic-yonkoma-01.md。
- 四コマ追従 — articles/pilot-lamp-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/pilot-lamp-basic-yonkoma-01.md。
- 四コマ追従 — articles/control-panel-wire-color-basic.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/control-panel-wire-color-basic-yonkoma-01.md。
- 四コマ追従 — articles/fa-engineer-career-service-comparison.html。2026-12-08 正式採用・原本照合済み。トップ公開確認待ち。本文刷新とは別管理。台本: docs/comic-scripts/fa-engineer-career-service-comparison-yonkoma-02.md。

- 四コマ追従 — https://denkicontrol.com/articles/a-contact-b-contact-basic.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/a-contact-b-contact-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/input-output-basic.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/input-output-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/fr-d700-fr-d800-replacement-basic.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/fr-d700-fr-d800-replacement-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/fx3gc-fx5uc-replacement-basic.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/fx3gc-fx5uc-replacement-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/plc-replacement-backup-basic.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/plc-replacement-backup-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/shield-grounding-one-end-both-ends.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/shield-grounding-one-end-both-ends-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/crimping-tools.html、2026-12-12 採用・掲載候補。記事本文の改稿とは別。台本: docs/comic-scripts/crimping-tools-yonkoma-01.md。

- 四コマ追従 — https://denkicontrol.com/articles/air-valve-basic.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/air-valve-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/home-return-circuit-basic.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/home-return-circuit-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/lan-checker.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/lan-checker-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/nipper.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/nipper-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/stripper.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/stripper-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/counter-circuit-basic.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/counter-circuit-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/plc-xymd-device-basic.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/plc-xymd-device-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/power-signal-wiring-separation-basic.html、2026-12-13 トップ掲載候補（正式採用済み）。記事本文の改稿とは別。台本: docs/comic-scripts/power-signal-wiring-separation-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/interlock-basic.html、2026-12-13 修正版正式採用。トップ掲載対象。記事本文の改稿とは別。台本: docs/comic-scripts/interlock-basic-yonkoma-01.md。
- 四コマ追従 — https://denkicontrol.com/articles/npn-pnp-basic.html、2026-12-13 修正版正式採用。トップ掲載対象。記事本文の改稿とは別。台本: docs/comic-scripts/npn-pnp-basic-yonkoma-01.md。

## 工具・測定｜新規記事
- [クランプメーターの選び方](https://denkicontrol.com/articles/clamp-meter.html) — 交流専用と直流対応の負荷電流計4機種。電圧測定・漏れ電流測定との混同を避け、波形と外径を比較する。四コマ未作成。
