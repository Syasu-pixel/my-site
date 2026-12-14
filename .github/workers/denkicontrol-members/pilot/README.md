# 招待制の統合試験

2026-12-14。一般受付は停止。運営者専用の2枠と既存のDBは維持。変更先は Draft PR。確認版の管理画面は今の構成を維持する。

## 今回決めたこと

- この試験環境は内部確認専用。先行ユーザーへの招待配布は行わず、公開時は最初から一般受付とする。試験用の許可リストを外してそのまま公開しない。一般受付開始後の最初の1週間は毎日、メールのピーク、登録前後のブラウザ内記録の維持、未処理通報を確認する。記録の消失・他の人の記録の混入・権限の不一致が1件でもあれば新規受付を止める。
- 500人到達で費用を見直す。人数を自動課金の条件にしない。実際の各サービスの上限に近い時にだけ契約を検討する。契約は別途承認。会員サービス単体の送信試行がUTC日80通または月2400通で新規宛ての送信を保留。残りを既存会員に確保する。管理画面の送信成功数とは分けて扱う。提供元の他用途・集計期間を含む合計は別途確認する。
- 退会申請はログイン直後の10分以内、30日間は申請取消のみ可能。隔離試験では期限切れ後の消去を実装。実環境は未稼働。一般受付前に実際の削除・履歴・復旧と通知処理を別環境で検証する。

## 運営者向け実装と分ける手順

このフォルダーの schema.sql は新規の隔離された空のテストDB専用。既存DBに適用しない。元の migrations と組み合わせない。MODE=invitation と PILOT_ORIGIN=MEMBER_ORIGIN を専用の試験用 HTTPS ホストで使用。MEMBERS はその試験DB専用。認証鍵とメール設定は本番と分け、PILOT_INVITES に招待先をカンマ区切りで秘密設定する。リポジトリには保存しない。受付は初期停止。メール送信・認証の両方で新規招待先を再確認する。会員番号は最初の本人確認成功時に発行し、再ログインで再発行しない。

管理者認証は ../admin-members.md を参照。管理用Workerから接続する場合は専用試験DBを PILOT_MEMBERS にバインドし ADMIN_TARGET=invitation を明示する。ADMIN_WRITE_ENABLED=1 は試験環境での操作許可。既存運営者用DBは操作対象外。画像は試験用の手動審査待ち。外部AIへは送らない。公開プロフィール配信、警告の本人通知は未接続。警告は対応履歴のみ。確認用Pagesから管理APIへの実データ接続は不可。

## 保存と復旧

週次コピーは既定オフ。試験DB用の非公開保存先 PRIVATE_PILOT_BACKUPS、認証と別の保管鍵 PILOT_BACKUP_KEY（ランダム32バイトを小文字16進で設定）、PILOT_BACKUP_ENABLED=1、定期実行設定が必要。保存先側にも91日経過時の自動削除を設定する。小規模な検証専用で平文4MBまで。扱うのは写真を除くプロフィールのみ。認証DBの完全コピーではない。読み戻し・暗号の整合性を検証した後に成功を記録する。障害復旧時には削除済みIDを除いた最新の有効会員一覧を別途照合し、本番への一括書き戻しは行わない。規模拡大前に分割処理へ変更する。

ゲームの記録はブラウザ内のみ。登録時の選択欄なし。guest-import.mjs と restore-empty.mjs は旧案の単体試験のみで、接続しない。招待制では /save と /load を拒否。退会申請前の本人用 /export はログイン後10分以内のみ、セーブを含めない。端末移行の代行は原則提供しない。

## 次の公開条件

予備メールによる復旧とメール変更、各ゲームのブラウザ記録が登録前後で変わらないこと、画像審査の同意と外部処理、通報と異議申立ての本人通知、退会後の匿名化と消去、利用規約の適用日と委託先を確定する。公開前の本人確認画面で参照する規約案のURLを確定版へ変更する。実データでの受付はこのPRの範囲に含まない。

テストは親ディレクトリで node --test test.mjs admin-members-test.mjs pilot-test.mjs guest-import-test.mjs member-policy-test.mjs restore-empty-test.mjs international-test.mjs 。メール、外部認証、保存先はテスト用の代替処理を使用する。

## 90日更新と告知の試験

新規の隔離試験DB専用。dc_session に signed_at と persistent を追加済み。既存DBの移行は行わない。認証時の device は personal または shared。個人用は会員機能の最終利用から90日、共有端末は最長12時間。運営者用は従来どおり。

会員画面の日英の案内は試験用Workerの設定で表示する。SIGN_OUT_AT を実施日時、SIGN_OUT_NOTICE_END を掲示終了日時としてタイムゾーン付きISO 8601形式で指定。SIGN_OUT_NOTICE=planned は実施前、実際の解除を確認して completed に手動変更すると実施時刻以後に完了表示。内容は定型で日本語は日本時間、英語はUTC。終了日時で非表示。設定が空の場合は表示しない。これは表示のみでセッション削除の予約や実行はしない。確認はログアウト状態でも可能。公開サイトへの配信と実際の一斉解除は別作業。

## 一般受付の隔離試験

node --test registration-test.mjs でメモリ内の新規SQLiteと模擬メールを使う。通常のWorkerの登録条件は変更しない。試験では createWorker にローカルの模擬メール関数を渡す。テスト用オリジン、ダミーの送信キー、.invalid 宛先だけを許可し、ネットワーク送信を禁止する。実サービスへの切替フラグは設けない。確認コードの二重利用、受付停止、既存会員の再ログイン、プロフィール・お気に入り、操作上限を試験する。管理者専用の本番環境へ試験設定を適用しない。

## マイページ接続試験（端末内限定）

確認済みの画面 #2231 の HTML、ヘッダー、スタイルとカタログを固定して使う。画面の処理は試験用の linked.mjs に差し替える。確認版や本番への配信設定は変更しない。local-server.mjs と linked.mjs をデプロイに含めない。確認コードを応答に含める処理はこの試験用アダプターだけで使う。

Node 24 と Git がある作業環境で、この Worker のディレクトリから実行する。

```sh
git fetch origin refs/pull/2231/head
git cat-file -e 854cb4d88fc2552751efbf31b853164c0ccaa764^{commit}
node --test pilot/linked-test.mjs
node pilot/local-server.mjs
```

固定コミットのあるリポジトリでは取得は不要。Git を使えない試験環境では同コミットの mypage/index.html、en/mypage/index.html を snapshot/ja.html、snapshot/en.html とし、mypage/ 内の desk.css、header.css、header.js、data.js、engineers.webp を snapshot/ に用意して DC_TRIAL_FIXTURES=1 で実行する。複製はコミットしない。

- 127.0.0.1 のみで待受。表示された /mypage/ と /en/mypage/ を使う。架空の .invalid 宛てのみ。メールはメモリ内で受信し、データベースは終了時に破棄。実名・実際の写真・会員情報を入力しない。
- 自動試験では画面関数から HTTP ハンドラーに直接渡し、実際の Worker の処理とメモリ上の SQLite を通す。日英の再ログイン、名前の競合と変更制限、保存画像の画素、お気に入り、ソフト登録を確認。ブラウザの Cookie 適用や画像描画は模擬。
- 実ブラウザで確認が残る項目は、ヘッダーからのログアウトの取消と確定、Enter と日本語変換、画像の切り抜きと再表示、別タブでの失効、端末幅ごとの表示。実メールのリンク、管理画面、ランキング、チュートリアルと一般受付はこの接続試験の範囲外。

## 退会と復旧候補の確認

- 新しい隔離試験DBでのみ使用。既存DBへ schema.sql を再適用しない。定期処理は初期状態で無効。MODE=invitation、PILOT_ORIGIN が MEMBER_ORIGIN と一致、PILOT_RETIRE_ENABLED=1、専用トリガーの存在が必要。定期実行1回につき30日経過済みの最大20件を処理。未処理件数と実行結果は実環境での監視が必要。
- 認証関連付け、セッション、プロフィール、名前予約、画像、関連審査、会員別の記録と検証資料を同一SQL文で消去。番号の再発行を防ぐため番号枠は残し、旧識別子とメール照合値を除去。対象番号の監査履歴は番号と理由を消し、操作と担当者と日時等は従来の保存期間で保持。ブラウザの記録にはアクセスしない。
- recoveryPreview は現在の試験DBで本人の関連付けがあり退会申請のない会員だけを復旧候補として読み出す。書き戻しは行わない。既存の暗号化コピーは最長91日のローテーション対象。保存先側の期限設定、実際の復旧訓練、通知は未完了。
- node --test retirement-test.mjs で期限境界、取消、処理中断、繰り返し、再登録、旧コピーからの除外を確認。linked-test.mjs は日本語で申請し英語で取り消す操作を含む。

## メール導線と会員管理の結合試験

- linked-test.mjs では模擬送信した本文と HTML のリンク先が一致することを確認。日英の /account-check/ に同じブラウザで戻るとコードを入力済みにし、本人が確認して送信する。別ブラウザでは元の画面に戻る案内を表示。旧 #code は手入力画面。試験用の応答に含まれる localLink と localCode は外部に配信しない。
- 運営画面は git fetch origin refs/pull/2249/head で固定版 f4eb4bb716557507cc0d24db45a54c081dc518ed を用意し、node --test pilot/dashboard-test.mjs で試験する。DC_TRIAL_FIXTURES=1 の場合は同版の admin/members.mjs を Worker ディレクトリ直下に dashboard.mjs として置く。複製は保存しない。
- 認証サービスと画面要素は模擬。運営者用と試験会員用のデータベースを分離し、画像承認、通報からの利用停止、セッション失効、対応履歴、退会申請中の審査除外を確認する。実際のメール配信、運営者ログイン、Cloudflare の接続設定、外部画像判定は行わない。

## 専用の確認環境で使うマイページ

従来の運営者画面や一般サイトには適用しない。招待対象の内部確認用で、一般受付用の設定は含まない。外部へのメール配送を伴うため、実際の配置は専用の検証ホストと試験用DBの確認後に行う。

1. Node 24 で Worker ディレクトリから git fetch origin refs/pull/2231/head を実行し、固定コミット 854cb4d88fc2552751efbf31b853164c0ccaa764 を利用可能にする。
2. DC_TRIAL_FIXTURES を解除し、node --test pilot/desk-worker-test.mjs を実行する。続けてクリーンな作業ディレクトリで node pilot/build-desk.mjs を実行する。生成物 pilot/desk-entry.generated.mjs は追跡せず、既存ファイルがある場合は上書きしない。
3. 確認用 Worker のエントリーだけを生成物に指定する。既存の招待環境の制約を維持し、専用の HTTPS オリジンと MODE=invitation、PILOT_DESK_ENABLED=1 がそろった場合にだけ新しい画面を返す。設定解除で旧画面に戻る。受付状態や許可リストを自動変更しない。
4. /mypage/ と /en/mypage/ から試験する。メールリンク先は同一オリジンの /account-check/ と /en/account-check/。メール画面にコードを埋め込む処理は local-server.mjs に限定し、通常の送信応答は受付結果だけを使う。端末内試験用のサーバーは配置対象外。
5. 実際の配送とリンク、Cookie の維持、スマホでの入力、規約案のリンク、ヘッダーでのログアウト、別タブでの失効は実機で要確認。試験用の規約案と外部遷移制限を一般公開に流用しない。

## 試験会員管理の実接続

対象は denkicontrol-members-pilot の /ops/members.html と denkicontrol-members-d1-pilot に限定する。本番の管理API、認証先、Pages の見本は変更しない。管理者はログインした Cloudflare の試験用 D1 コンソールで自分が開いた画面の照合値だけを承認する。第三者が送った値は使わない。新規受付の変更はこの画面では行えない。

- 試験用D1に operator.sql を一度適用。既存の会員テーブルは作り直さない。開始時に期限切れ行を整理する。承認は dc_pilot_operator に画面の digest と unixepoch()+1800 を登録する。ブラウザの HttpOnly Cookie と組になり、照合値単独では使えない。承認後に「最新の状態に更新」を押す。終了時はログアウトで無効化する。
- 表示は #2249 の f4eb4bb716557507cc0d24db45a54c081dc518ed の admin 配下から members.html、members.mjs、admin-shell.css、members.css の順で operatorUI に渡す。試験Workerで /ops/ のみ operatorRequest(request, bindings.MEMBERS, assets) に渡す。運営者用本番 Worker には組み込まない。
- node --test pilot/operator-test.mjs で無承認、期限、別サイトからの操作、審査、二重処理、受付操作の拒否、ログアウトを確認する。事前抽出時は上記4ファイルの文字列配列を snapshot/dashboard.json に置く。

## ランキング審査と復元演習

- 試験用 D1 の leaderboard.sql と evidence.sql 適用済み環境を使用する。/ops/scores は試験管理者の承認範囲内。仕分け名人の保留中の記録を古い順に20件まで表示する。受付の変更、会員停止、ゲームの新規記録送信はこの経路では行わない。再計算結果、入力時刻、得点推移を確認して理由を記入する。承認と却下は対応履歴に記録する。記録の採否はアカウント処分と分ける。
- node --test pilot/operator-test.mjs pilot/recovery-drill-test.mjs で審査と復元を確認する。復元テストは模擬バケットと独立したインメモリ SQLite を利用。復元先は毎回破棄し、現行データを上書きしない。保管先の実接続と定期実行は別途確認が必要。recovery-drill.mjs は Node 専用で Worker に同梱しない。

## 2026-12-15 実接続の範囲

- 試験 Worker に非公開の専用 R2 を PRIVATE_PILOT_BACKUPS として接続。/ops/storage-check は承認済みの試験管理者の POST 専用。合成1件だけを使い、毎回個別のランダムな検証鍵で synthetic-check/ 以下に保存し、直後に読み戻して検証する。鍵を保存せず、会員のバックアップ履歴に加えない。実測156バイトで照合済み。実データの週次処理、保管鍵、定期実行、保存先の期限設定は未有効化。旧版は13週目に12世代になったため、13世代保持・14週目に入れ替える。合成試験の定期実行は日曜18時UTC。実会員の保存とは分離し、合成データの直後照合に限定する。
- 既存の試験 D1 に game.sql を追加済み。初回は schema.sql、leaderboard.sql、evidence.sql、operator.sql、game.sql の順。試験ホストに限定し PILOT_GAME_ENABLED と PILOT_EVIDENCE_ENABLED の両方が 1 のときに利用する。仕分け名人の試験版は main 3c35dc81d763fd86b293e15f7a47b6b647214321 を固定。進行とローカル履歴はブラウザ、自己ベストは v2、旧配点は v1 として再計算。試験版のBGMは省略。60秒以上30分以内、1会員1試合、再開始すると古い開始券は無効。10入力が600ms未満に集中した場合は仮基準で保留し、会員は停止しない。実ゲーム側のランキングは変更しない。
- #2249 の共通メニューには手を加えない。Node で pilot/build-management.mjs を実行すると管理画面の確認用ファイルを新しい management-review ディレクトリに出力する。未反映。既存の管理認証と権限に加え ADMIN_SCORE_ENABLED と PILOT_EVIDENCE_ENABLED で審査を制限する。テストでは認証応答を模擬。実運用の認証との組み合わせは未確認。試験用の30分承認やR2検証ボタンは運営画面には含めない。
- 試験の確認は node --test pilot/native-test.mjs pilot/operator-test.mjs pilot-test.mjs などで行う。DC_TRIAL_FIXTURES=1 のローカル実行では固定済みゲームのテキスト資産を snapshot/game に置く。試験専用の入力を配信用に使わない。Miniflare と esbuild が利用可能な環境では別途 pilot/weekly-storage-test.mjs、pilot/integrated-test.mjs、d1-test.mjs を再検証する。
- この変更は一般登録、有料契約、本番反映を許可しない。一般向けメール・登録導線、管理権限、各ゲーム固有の採点、および運用鍵を使う復旧については公開前に個別に実環境と照合する。
