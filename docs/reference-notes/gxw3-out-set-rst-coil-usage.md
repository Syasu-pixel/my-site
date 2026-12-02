# GX Works3：OUT・SET・RSTの違い

確認日：2026-12-01（JST）。教材はMELSEC iQ-Fの通常の内部ビットMへの書込み。現地での強制操作・実機書込み、配線、運転許可・安全機能との組合せは対象外。

| メーカー一次資料 | 照合範囲 |
| --- | --- |
| [三菱電機『はじめてのシーケンサ 入門編』JY997D41501-E](https://www.mitsubishielectric.co.jp/fa/service-support/global/satellite/pdf/jy997d41501e.pdf#page=86) | 公開日本語、印刷p.4-8 §4.1.7。条件に追従する通常コイル、SETでONを書き込み条件OFF後も保持、RSTで対象をOFF。FX3G向け例のY、エディタ操作、機種固有事項は転用していない。 |
| [三菱電機『MELSEC iQ-F Series Basic Course for GX Works3』JY997D69701-A](https://dl.mitsubishielectric.com/dl/fa/document/manual/plcf/jy997d69701/jy997d69701a.pdf#page=86) | 公開英語、印刷p.4-11 §4.3.2。iQ-FでもOUT・SET・RSTの役割、普通のコイルと命令欄の図示を照合。印刷p.4-10の複数OUT例も、評価結果がスキャン中の実行順に依存する点の照合に使用。 |
| [三菱電機『マイクロシーケンサ基礎（GX Works3版）』JY997D68101-E](https://dl.mitsubishielectric.co.jp/dl/fa/members/document/manual/school_text/jy997d68101/jy997d68101e.pdf#page=87) | 公開検索索引で該当節 §4.3.2 と命令一覧を確認。直接PDFはFAメンバーズのログイン要求、全文・図は見られないため、詳細は上記公開2資料を利用。 |

## 図・教材の前提

- 共通の学習条件 M0：a接点から通常コイルM100（OUT）、別段のa接点からSET M101。解除の学習条件M1はa接点でRST M101。RSTはSETと同じM101へ、OUTのM100には書かない。
- 全段を上から順に毎スキャン実行する、段の途中でM0/M1を更新しない、ほかに行先Mを変更する処理はない、開始時OFFの設定。図は外部配線でなく、スキャン完了時点の模式図。
- 通常シーケンス：M0 ON→M0 OFF→M1 ONで (M100,M101)=(1,1)→(0,1)→(0,0)。同時成立はこの段順だけで(1,0)、次にM1だけOFFなら(1,1)。RSTを一般に優先する仕様とは説明しない。
- 日常の学習例は読取りエラーの現状態と記録確認待ちの区別。ビット一つに日時・件数は記憶されない。条件OFF後の保持と電源断後のラッチは別。
- 旧文のOUT/SET/RST、MとYの役割、クロスリファレンス、重複書込み・解除忘れの説明を保持。旧3説明図と本文に再掲したOGPは、役割が違う学習図2点に整理。本文内図だけ新規、表紙は統合者所管。
