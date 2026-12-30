# 現場知識調査 第10回 — 個人技術ブログの比較と一次資料照合

記録日・確認日：2026-11-07。PR #1807 の追加調査。記事採用・公開の承認文書ではない。

既存の [サイト方針・台帳](../denkicontrol-site-strategy.md)（F-001〜F-060、PB-001〜PB-028等）を保存したまま追加する横断調査ノート。[参照メモの使い方](README.md)と[用語管理](../terminology/README.md)に従い、将来採用するときだけ対象slugの参照メモへ採否を追記する。

## 集計と読了の定義

| 区分 | 今回の数・範囲 |
|---|---|
| 予備調査した発信主体 | 21。記事本文の一部以上を実際に確認。個人経験者と断定できないサイトを含む |
| 重点対象 | 5主体、各3記事、計15記事の取得本文全体を比較 |
| 調査記事URL | 33。同一URL再取得は加算しない |
| 本文全体を確認 | 18記事 |
| 一部確認 | 15記事。調査完了・精読済みとは数えない |
| 知識・除外記録 | 24件：A 6、B 10、C 8 |
| 新しい独立した知識候補 | 13件：A 6、B 7。既存との重複B 3件と除外C 8件を除く |
| 技術的裏付けがある採用検討候補 | A 6件。一次資料で確認した命題の範囲のみ。実話の独立実証ではない |
| 一次資料台帳 | 10資料。必要箇所本文確認7、検索取得のみ1、目的箇所未取得2 |

「独立した知識」は重複しない論点の数であり、独立した証言者数ではない。異なる記事でも同じ著者は1主体。同じ規格を説明する複数メーカーも事故の複数証言にはならない。21主体をすべて優良ブログ・精査完了と報告しない。

本文全体＝公開ページから取得できた主本文の冒頭～結論を確認したもの。画像・図面・動画・埋込資料・コメント・有料範囲をすべて見た意味ではない。取得テキストの欠落可能性は残る。記事名は識別しやすい短縮形を含む。日付はページの表示値で、実際の修理日ではない。著者の経歴・資格は本人の記述以上には検証していない。

## 発信主体の予備調査と選定理由

| ID | サイト・著者単位 | 属性 | 判断・関連記事確認 |
|---|---|---|---|
| S01 | 電工君 | 電気工事の個人作業ブログ／経歴は自己申告 | **重点**：3記事。圧着ミスの再発を前回記事と比較できる。工具の好みと品質条件は別評価。 |
| S02 | ある電機屋のメモ帳 | 電気修理・制御の個人ブログ | **重点**：新しい仕事日記3記事。交換依頼・観測・推測のずれが具体的。既存PB群とはURLを分離。 |
| S03 | Brendan Casey’s hydraulics blog / HydraulicSupermarket | Brendan Casey／油圧専門家の商用ブログ | **重点**：3記事。読者相談から吸入条件を推論する過程と回路条件の説明が有用。診断結果の実証は別。 |
| S04 | ACC Automation | Garry／制御教育サイト、製品紹介あり | **重点**：3記事。問診からI/O仕様へ進む構成。数値と用語の混同は公式仕様表で訂正して利用。 |
| S05 | Ele-Lab | Nikola／設備エンジニアを名乗る個人ブログ | **重点**：3記事。夏季信号変動、盤設計と交換作業の関係が具体的。万能対策・保証断定は除外。 |
| S06 | Mugifa | 技術解説サイト／今回、著者の実務経歴は確認できず | **保留**：3記事の一部。Y表示や手動操作の二分法に過度な断定。優良サイトとして一括推薦しない。 |
| S07 | Yenqoo / Qiita yenqoo | 同一著者のPLC教育発信 | **保留**：本拠索引とQiita記事の一部。タイマ説明の適用範囲を要確認。同一著者2サイトと数えない。 |
| S08 | Qiita PLC_Designer | 個人投稿／経歴未確認 | **見送り**：一般的な故障分類。具体的な実体験の裏付けが薄く、既存記事との差が小さい。関連記事は未確認。 |
| S09 | 現役製造マンの設備保全ノート | note個人投稿／現役製造・保全学習の自己紹介 | **継続候補**：本文1記事。既存PB-004とは別URL。動作と確認信号、静的圧力と動作時条件を区別。 |
| S10 | あぬblog | 製造10年・保全2年との自己申告 | **保留**：学習法記事の一部。関連する保全記事リンクあり。習熟期間や計測器の混同は採用しない。 |
| S11 | PLC Gym | Graeme／教材サービス運営 | **対象外寄り**：本人が制御エンジニアではないと明記。実務経験者の証言として扱わない。関連教材あり。 |
| S12 | JoeGuardian Automation | 個人の制御学習・シミュレーションブログ | **継続候補**：索引にタンク・PLC/process等の関連記事。permissive記事の一部を確認、設備事例の実在は未確認。 |
| S13 | inviting.jp | 保全技術サイト／著者経歴未確認 | **保留**：給脂記事の一部。独断の給油穴追加を一般向け助言にしない。関連記事・著者確認は未了。 |
| S14 | Qiita fa_yoshinobu | FA設備開発経験の自己申告 | **継続候補**：PLC比較記事の一部。過去のPLC分解記事への導線あり。長期無保守の年数を保証と解釈しない。 |
| S15 | Prybisch Automation | David Prybisch／技術事業者の署名記事 | **継続候補**：PLC診断記事の一部。診断履歴と信号追跡に着目。関連章あり、別記事・経歴精査は未了。 |
| S16 | 電気の仕事 | 工具・資格解説サイト／個人実体験性未確認 | **重複**：既存PB-008と同URL。本文冒頭と公式への参照を再確認。今回全文再読はしていない。 |
| S17 | メカトロラボ | 生産技術20年以上・現役との自己申告 | **重複**：既存PB-006。検定盤購入の体験冒頭・著者紹介を再確認。今回全文再読はしていない。 |
| S18 | seigitech | 生産技術ハンドブック／執筆者経歴未確認 | **継続候補**：給脂記事の一部。基油と増ちょう剤、密封軸受の区別。メーカー引用主体で独立体験とは数えない。 |
| S19 | PLC Programming Blog | Abdallah Agmar署名／実務経歴未確認 | **保留**：計測診断記事の一部。型式別仕様確認は有用だが、割合・CAT一律化は根拠確認が必要。 |
| S20 | 電ラビブログ | 電気・計装資格と現場経験の自己申告 | **見送り**：技能試験記事本文確認。個別の現場失敗ではなく一般例。試験寸法・余長を実設備へ転用しない。関連記事はカテゴリ確認まで。 |
| S21 | 保全マンログ | 個人風保全サイト／経歴未確認 | **重複・保留**：既存PB-017と同URLを部分再確認。原因50/50の根拠は依然未確認。関連故障記事への導線あり。 |

重点5サイトは、文章全体の正しさを保証して選んだのではない。実務判断や初心者の誤認を比較でき、関連する3記事の本文を確認できたため選んだ。安全操作・数値・保証・頻度は命題ごとに判定する。

取得不可の別枠：Contact and Coil https://contactandcoil.com/ は取得不可。記事本文未確認のため21主体・33記事の集計外。Reddit・独立フォーラムは今回精査未実施。既存Zenn mono-tec、一歩ログ等は過去台帳の重複確認のみで今回の記事読了数に含めない。

## 原典記事台帳

| ID | 主体 | 記事・原典URL | 表示日付 | 本文 | 確認したこと・限界 |
|---|---|---|---|---|---|
| R01 | S01 | [絶縁被服付圧着ペンチ 再度注意勧告](https://denkoukun.hatenablog.com/entry/2025/04/05/113317) | 2025-04-05 | 全体 | 工具を逆向きに使った再発例。2023年の記事と同じ教訓であり2知識に数えない。 |
| R02 | S01 | [絶縁被覆付端子用 圧着工具（圧着ペンチその5）](https://denkoukun.hatenablog.com/entry/2023/11/10/173357) | 2023-11-10 | 全体 | MH-032等の用途・呼称・向き。小型が便利という評価は個人の好み。 |
| R03 | S01 | [テスター](https://denkoukun.hatenablog.com/entry/2025/04/05/122840) | 2025-04-05 | 全体 | 使い勝手と機能選択の話。携帯性を安全仕様の代用にしない。 |
| R04 | S02 | [汎用インバータの交換と減速時エラー対処（回生過電圧）](https://elec-tech.info/nakaden-diary-49/) | 2026-01-22 | 全体 | 交換後にも減速時停止。操作者から旧運転条件を聞く。ベルト緩みの観察だけで原因確定しない。 |
| R05 | S02 | [溶接ポジショナーの電気故障修理：インバータLUが出る回路の直し方](https://elec-tech.info/nakaden-diary-28/) | 2026-01-31 | 全体 | 主電源を操作する回路から制御側へ変更した体験。LUの因果関係は著者の推定。 |
| R06 | S02 | [乾燥機のファンが動かない故障対応：複数モーター運用時の焼損保護](https://elec-tech.info/nakaden-diary-40/) | 2026-01-26 | 全体 | 新品だから正常という推測を見直す例。焼損原因のメーカー解析結果は確認できない。 |
| R07 | S03 | [The Anatomy of a Hydraulic Vane Pump Failure](https://www.hydraulicsupermarket.com/blog/all/hydraulic-vane-pump-failure/) | 2016-12-06 | 全体 | 読者の騒音相談。アクセスしにくいフィルタが未点検。著者の診断であり分解実証報告ではない。 |
| R08 | S03 | [Hydraulic System Cavitation and Many of its Causes](https://www.hydraulicsupermarket.com/blog/all/hydraulic-system-cavitation-and-many-of-its-causes/) | 2025-03-31 | 全体 | 吸入制限など原因候補の説明。列挙順を発生頻度と解釈しない。 |
| R09 | S03 | [How To Troubleshoot Hydraulic Cylinder Drift](https://www.hydraulicsupermarket.com/blog/all/how-to-troubleshoot-hydraulic-cylinder-drift/) | 2015-06-16 | 全体 | 沈下をピストンシールだけで説明しない。面積差・油の逃げ道・荷重条件を考える。 |
| R10 | S04 | [How to Troubleshoot a PLC](https://accautomation.ca/how-to-troubleshoot-a-plc/) | 2015-03-07／更新2023-02-20 | 全体 | 正常運転歴・外乱・期待動作を問診。ラダーの移動による実機試験は採用しない。 |
| R11 | S04 | [PLC Learning Series – What are Outputs?](https://accautomation.ca/plc-learning-series-what-are-outputs/) | 2021-10-04／更新2022-11-10 | 全体 | 負荷・COM・出力仕様の関係。BRXの1点とCOM合計を公式表で分離。 |
| R12 | S04 | [PLC Learning Series – What are Inputs?](https://accautomation.ca/plc-learning-series-what-are-inputs/) | 2021-09-20／更新2022-08-16 | 全体 | source/sinkを装置全体の一語で済ませない。配線色・グループ構成を一般化しない。 |
| R13 | S05 | [0-10Vアナログ信号がふらつく原因と対策](https://ele-lab.blog/post-1692/) | 2026-02-12／更新2026-06-21 | 全体 | 暑い時期・長距離で不安定だった著者の経験。制御調整前に信号の確かさを調べる視点。 |
| R14 | S05 | [インバータ・サーボアンプの設置間隔](https://ele-lab.blog/post-7582/) | 2026-08-18 | 全体 | 通風だけでなくファン交換・端子へのアクセスを見る。保証失効の一律断定は採らない。 |
| R15 | S05 | [M12コネクタとは？FA設備で使う種類と選定方法](https://ele-lab.blog/post-5934/) | 2026-06-09／更新2026-06-10 | 全体 | 同じM12でもコード・極数・定格が異なる。規格番号とAコード4Aの一律化は公式で反証。 |
| R16 | S06 | [電磁弁が動かない時の確認](https://mugifa.com/work-tips/solenoid-valve-not-working) | 不明 | 一部 | 冒頭～原因分類を分割確認。末尾未読。手動操作を最初の一般手順にしない。 |
| R17 | S06 | [PLC出力が出ない時の確認](https://mugifa.com/work-tips/plc-output-not-working) | 不明 | 一部 | 途中に未確認区間あり。Y表示だけでソフト正常と断定する説明を除外。 |
| R18 | S06 | [制御盤でのテスター使用](https://mugifa.com/work-tips/multimeter-panel-usage) | 不明 | 一部 | 未確認区間あり。基準点・並列経路の説明を要再読。活線操作は資料庫へ転記しない。 |
| R19 | S07 | [新人がPLCでやらかす代表的な3つのミスとその本質](https://qiita.com/yenqoo/items/9d1bd687ffbe1b0b2d24) | 2026-04-07 | 一部 | タイマ・スキャンの説明を途中まで。Yenqoo本拠の索引も確認。 |
| R20 | S08 | [工場保全がよく遭遇するPLCトラブル5選](https://qiita.com/PLC_Designer/items/459e67b3a08418e0cbd3) | 2026-03-11 | 全体 | 入力→ラダー→出力という一般整理。新しい具体事例としては不採用。 |
| R21 | S09 | [エアシリンダ不具合の切り分け（内容による識別名）](https://note.com/hot_sorrel2624/n/nf98e37b4778f) | 2026-08-20 | 全体 | 物理位置と確認入力、運転時圧力の違い。記事タイトルの完全転記は未確認。初回は本文確認できたが同日再取得は404。再利用前に原典の再確認が必要。 |
| R22 | S10 | [設備保全の仕事の覚え方](https://anuehappyblog.com/maintenance-work-learning-method/) | 2026-07-23 | 一部 | 本文前半と著者紹介。末尾を含む全体の整合性は未確認。 |
| R23 | S11 | [PLC troubleshooting](https://plcgym.com/blog/plc-troubleshooting) | 2026-11-03 | 一部 | 冒頭・著者の立場を確認。現役技術者の実話としては使わない。 |
| R24 | S12 | [Permissives vs. Interlocks: They Are Not the Same Thing](https://joeguardian.com/permissives-vs-interlocks-they-are-not-the-same-thing/) | 2026-10-24 | 一部 | 起動不可と故障の区別等。途中未読区間あり。用語は会社・制御思想依存として継続調査。 |
| R25 | S13 | [グリスアップの方法](https://inviting.jp/knowledge/inspection/grease-up-for-fa-parts/) | 2019-05-19 | 一部 | 給脂口の有無で作業を分ける説明。穴追加の推奨は見送り。 |
| R26 | S14 | [PLCとマイコン、どちらが優れているのか](https://qiita.com/fa_yoshinobu/items/187202d26a6c2e6fbcf1) | 2025-10-26／更新2026-05-11 | 一部 | 前半の現場運用・劣化の記述と関連分解記事の導線。年数の一般保証化禁止。 |
| R27 | S15 | [PLC Troubleshooting: Plant Is Down — What to Check First](https://prybisch-automation.eu/en/blog/plc-troubleshooting) | 2026-08-03 | 一部 | 署名・目次・冒頭。章の存在を読了と数えない。 |
| R28 | S16 | [電気工事士の腰道具は？](https://denki-shigoto.com/tools/koshidougu/) | 更新2026-10-11 | 一部 | PB-008の再確認。法令・型式の引用は今回追加検証していない。 |
| R29 | S17 | [シーケンス制御の検定盤を個人購入して分かったメリット・デメリット](https://mechatro-labo.com/sequence-plc-test-board-review/) | 2026-10-04 | 一部 | PB-006の再確認。自己紹介と購入経験冒頭、今回の全体再読は未了。 |
| R30 | S18 | [潤滑と給脂設計の基礎](https://seigitech.com/articles/lubrication-design-basics) | 2026-06-03 | 一部 | 前半の潤滑方式・メーカー参照を確認。著者と実例の裏付けは未確認。 |
| R31 | S19 | [PLC I/O Fault Diagnosis with a Multimeter](https://www.plcprogrammingblog.com/blog/plc-input-output-fault-diagnosis-multimeter) | 2026-07-14 | 一部 | 冒頭の必要情報・基準点。worked example本体は未読で実話に数えない。 |
| R32 | S20 | [第二種電気工事士｜ありがちな失敗パターンと回避のコツ](https://denrabiblog.com/miss/) | 2025-05-01／更新2026-04-18 | 全体 | 試験用一般例。著者資格は自己申告。現場事例として採らない。 |
| R33 | S21 | [エアシリンダの動作不良・スピード異常の原因と対処法](https://hozen-log.com/141-2/) | 2026-10-13 | 一部 | PB-017を部分再読。割合と負荷切離しの一般化を再び除外。 |

## メーカー・一次資料の照合台帳

いずれも確認日は2026-11-07。資料の取得・照合は必要命題に限定。メーカー名が一致しても、ブログの現場・型式・設定をメーカーが追認したと解釈しない。

| ID | 公式元 | 実際に確認できた範囲と制限 |
|---|---|---|
| O01 | [MARVEL MH-032製品情報](https://www.dourakukai.com/products/detail.php?product_id=11) | 本文確認：適合端子・サイズ、成形確認機構、使用前損傷点検、メーカー定期点検。左右の正確な向き・端子ごとの仕上がり基準は未確認。 |
| O02 | [三菱電機 FAQ 11665 エラー対策について](https://fa-faq.mitsubishielectric.co.jp/faq/show/11665) | 回答確認：OV3の回生エネルギーと減速時間・負荷条件。2012-02-27公開、2025-06-24更新。個別ブログの故障原因を実証した資料ではない。 |
| O03 | [三菱電機 FAQ 11010 複数モータ駆動](https://fa-faq.mitsubishielectric.co.jp/faq/show/11010) | 回答確認：総電流から個別電流を判別できず、各モータの保護が必要。2012-02-27公開。全種類のモータに並列運転を許す意味ではない。 |
| O04 | [AutomationDirect BRX BX-DM1E-18ED13仕様](https://cdn.automationdirect.com/static/specs/bxdm1e_18ed13.pdf) | PDFの仕様欄p.1確認：出力0.5A/点、2A/COM、4点/COM、表示はlogic side。全文12頁の精読・全図面検証は未実施。 |
| O05 | [HARTING 丸型コネクタのコーディング](https://www.harting.com/ja-JP/circular-coding) | 本文のコード別一覧確認：A/DとX、Lは規格番号が異なる。A定格は製品群で幅がある。ブログの単一定格説明をそのまま転用しない。 |
| O06 | [Phoenix Contact SAC-4P-M12FRL 1276561](https://www.phoenixcontact.com/ja-jp/products/sac-4p-m12frl-1276561) | 仕様の規格欄と特長確認：Lコード、IEC 61076-2-111。HARTINGとは別メーカーだが規格の実装例であり別の実体験ではない。 |
| O07 | [住友精密工業 油圧ポンプのトラブルシューティング](https://www.spp.co.jp/category/jigyou/yuki/shooting.html) | 油圧ポンプ節確認：騒音の候補に吸入詰まり・低油温高粘度・空気混入等。故障現象と原因候補の対応のみ利用。ブログのベーンポンプの診断確定は不可。 |
| O08 | [HIOKI 末永くお使いいただくために](https://www.hioki.co.jp/jp/service/guarant/) | 検索取得テキストでは機能・レンジ確認と使用条件に応じた校正周期。本文直接取得403。全文確認扱いにせずK04はB。後継URL https://www.hioki.com/jp-ja/support/warranty/performance も403。 |
| O09 | [JEMA インバータ資料](https://www.jema-net.or.jp/Japanese/pis/pdf/inverter_document.pdf) | 検索で所在確認、本文取得不可。設置間隔・運転方法の裏付けに使用していない。 |
| O10 | [OMRON インバータ共通注意事項](https://www.fa.omron.co.jp/product/cautions/9/133/) | ページ取得できたが目的の技術記述を抽出できず。検索抜粋だけで主電源開閉・配線分離を検証済みにしない。 |

## slug・技術用語から探す索引

| slug／対象 | ID | 技術用語 |
|---|---|---|
| `analog-input-basic` | FK10-010 | ふらつき |
| `control-panel-cooling-fan-basic` | FK10-011 | 離隔／ダクト |
| `crimping-tips` | FK10-001, FK10-002 | あっペン／ピンコネ用、かしめる |
| `crimping-tools` | FK10-001, FK10-002, FK10-003 | あっペン／ピンコネ用、かしめる |
| `inverter-basic` | FK10-005, FK10-006, FK10-007, FK10-023 | 回生過電圧、インチング／LU、サーマル、直入れ／再起動 |
| `npn-pnp-basic` | FK10-009 | sourcing／sinking |
| `plc-output-troubleshooting-basic` | FK10-008, FK10-015, FK10-017, FK10-020, FK10-023 | COM／コモン、新設／既設、手動ボタン／強制ON、Y ON、直入れ／再起動 |
| `sensor-2wire-3wire-basic` | FK10-012, FK10-021 | A-code／D-code／X-code／L-code、M12 |
| `solenoid-valve-troubleshooting-basic` | FK10-016, FK10-017, FK10-019 | 戻らない／戻り確認、手動ボタン／強制ON、シングルソレノイド |
| `tester` | FK10-004 | テスター |
| `thermal-relay-basic` | FK10-007 | サーマル |
| 油圧・搬送の適切な既存slugなし | FK10-013, 014, 018, 022, 024 | 吸入、cavitation、drift、給脂 |

<a id="cross-index"></a>
### 第13回追補：症状・現場用語・工具・判断方法の横断索引

2026-11-08追加。上のslug索引、第11回のslug/症状索引を保持し、この場所を4軸検索の入口とする。旧IDの判定・訂正履歴は各原記録が正本。[第13回台帳](field-knowledge-round13-2026-11-08.md)の各IDから原典URL・本文範囲・国内資料・採否へ進める。Cは掲載候補ではなく、重複先や不採用理由を調べるための参照。

2026-11-08第14回追補：[第14回台帳](field-knowledge-round14-2026-11-08.md)への行を既存の4表に追加。用語8項目は出典別の用法であり全国共通の俗称登録ではない。旧判定は保持。

2026-11-08第15回追補：[第15回台帳](field-knowledge-round15-2026-11-08.md)の新規8件・旧知識補足1件・B再検証6件へ接続。旧判定を保持し、未読原典を読了にしない。

2026-11-08第16回追補：[国際比較台帳](field-knowledge-round16-2026-11-08.md)の新規3論点・既存補足5件・B再検証5件へ接続。地域・言語・設備条件は同台帳の補助欄で確認し、別の索引を増設しない。

2026-11-08第17回追補：[世界の故障事例・旧B再検証](field-knowledge-round17-2026-11-08.md)。新規3、既存補足9、C8、旧B再検証9（追加本文との比較8・取得未達1）。地域・言語・設備条件は同台帳に保持。

2026-11-08第18回追補：[空圧・油圧・搬送同期・低速軸受と再発防止](field-knowledge-round18-2026-11-08.md)。新規4、補足9、C7、旧B再検証8（全件維持）。原典60URLの全体28・一部6・抜粋25・取得不可1を区別。

2026-11-08第19回追補：[B判定と型式別条件](field-knowledge-round19-2026-11-08.md)。現行B71件、集中15件はB維持。旧記録を変更せずメーカー資料との適用境界を追加。
2026-11-11週次追補：[FK10-001/004・FK14-014の追加検証](field-knowledge-weekly-2026-11-11.md)。3件B維持、個別型式・温度条件を別検証。
2026-11-18週次追補：[FK12-002・FK17-006・ワゴ／ワゴウ](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-18)。高優先度B2件維持、用語候補1と未処理新着を分けた。
2026-11-25週次追補：[FK17-008・FK18-004・H8PS・F1J](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-25)。旧B2件維持、新着2件は部分確認、未処理候補を管理。
2026-12-02週次追補：[FK12-004・FK14-010・FK15-008・サーマル整定](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-02)。旧B3件維持、優先度高25件に調査履歴、新着1件は重複。
2026-12-09週次追補：[FK12-001・FK16-007と新着2件](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-09)。中優先度B2件維持、RUN中書込みと漏電の出典・適用境界を追補。
2026-12-13臨時追補：[FK17-007／FK11-005／FK15-001と監視BW-010](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-13)。個別原因はB維持。公式資料で説明できる範囲と記事の差分を分離。
2026-12-16週次追補：[12/16週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-16)：FK12-010/011のB／JP-B維持、新着2件は補足・部分検証。異常出力と受信診断を区別。
2026-12-30週次追補：[12/30週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-30)。FK13-003・FK15-002のB維持、PLC専用AIは仕様・診断限界・データ管理の補足候補（ブログ原典再取得待ち）。

#### 症状索引

| 症状・検索語 | 知識IDと原典への入口 | 対象slug／適用境界 |
|---|---|---|
| 圧着不良／テスターの機能誤認／運転時のみ芯ずれ | [週次FK10-001/004・FK14-014](field-knowledge-weekly-2026-11-11.md#次回に引き継ぐ判断4軸対応) | `crimping-tools` / `tester` / 芯出し専用slug未割当。B維持 |
| 復元版不一致／交換後profile不足／コネクタ呼称 | [第2週調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-18) | `got-touch-panel-basic`・`terminal-block-basic`。型式・版の別照合が必要 |
| アナログ入力点滅／対策後の沈下改善／廃番機器 | [第3週調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-25) | analog-input-basic／equipment-maintenance-career／encoder-basic／plc-output-troubleshooting-basic。原因・置換可否は未確定 |
| 通信不良／地絡／センサバイアス復帰 | [第4週調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-02) | got-touch-panel-basic／three-phase-induction-motor-basic。振動センサ専用slug未割当。B維持 |
| 停電後の状態差／運転台数依存の漏電保護／RUN中書込み後の出力残留 | [第5週調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-09) | self-hold-circuit／inverter-basic／plc-output-troubleshooting-basic。型式・保持・回路条件を区別 |
| 原点表示が二通り／二度印字／指令が一定でも変動／送りずれ | [12/13臨時調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-13) | home-return-circuit-basic／photoelectric-sensor-basic／analog-output-basic／encoder-basic |
| もっともらしい表示／上限下限の異常出力／主軸取外し不可 | [12/16週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-16) | analog-input-basic／timing-pulley-basic案（未割当）。診断と設計条件を区別 |
| 治具の測定差／増速後軸受故障／品種参照違い／原点復帰不良 | [12/23週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-23) | inverter-basic／plc-basic／plc-xymd-device-basic／equipment-maintenance-career、芯出し専用slug未割当 |
| 振動の急速な悪化／位置検出系警報／AI診断の範囲 | [12/30週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-30) | equipment-maintenance-career／servo-motor-basic／plc-basic。旧B維持、AIは国内B候補 |
| 圧力表示の遅れ／残留ON／複数警報 | [FK18-005/006・FK16-001の再検証](field-knowledge-round19-2026-11-08.md#fk18-005-r19) | `analog-input-basic` / `plc-input-troubleshooting-basic` / `inverter-basic`。型式一致未了 |
| 芯が出ない／締結後に測定値が変わる | [FK13-001](field-knowledge-round13-2026-11-08.md#fk13-001)、F-045/047 | `three-phase-induction-motor-basic`：短い補足のみ |
| ダイヤルとレーザーの値が合わない | [FK13-002](field-knowledge-round13-2026-11-08.md#fk13-002) | 専用slug未特定 |
| 長期間正常だった振動が急増 | [FK13-003/004](field-knowledge-round13-2026-11-08.md#fk13-003)、FK11-008 | `equipment-maintenance-career`、給脂手順は別対象 |
| 再現しない短時間漏電 | [FK13-010](field-knowledge-round13-2026-11-08.md#fk13-010)、[FK12-007](overseas-field-knowledge-2026-11-07.md#fk12-007-イベント時系列の前に時計と採取周期) | `tester` |
| 主軸が弱くなって止まる | [FK13-009](field-knowledge-round13-2026-11-08.md#fk13-009) | `timer-relay-basic` |
| 回転がガクッとなる／キー破断 | [FK13-011](field-knowledge-round13-2026-11-08.md#fk13-011) | `equipment-maintenance-career`：判断例のみ |
| センサ表示とPLC／実機が一致しない | FK10-008、FK11-006、[FK12-011](overseas-field-knowledge-2026-11-07.md#fk12-011-もっともらしい値でも対象チャンネルは別確認) | `plc-output-troubleshooting-basic`／`analog-input-basic` |
| ベルト蛇行／部品交換後も不調 | FK11-002/004、F-050 | 搬送専用slugは旧記録の未特定を保持 |
| 交換しても軸受が再故障／電食 | [FK14-001](field-knowledge-round14-2026-11-08.md#fk14-001) | `three-phase-induction-motor-basic`、原典R14-01/22・V01 |
| 増速後に振動／特定速度だけ異常 | [FK14-002](field-knowledge-round14-2026-11-08.md#fk14-002)、[FK14-009](field-knowledge-round14-2026-11-08.md#fk14-009) | `inverter-basic`、試験した運転域を区別 |
| 地絡と機械接触／交換後に停止遅れ | [FK14-010](field-knowledge-round14-2026-11-08.md#fk14-010)、[FK14-011](field-knowledge-round14-2026-11-08.md#fk14-011) | `three-phase-induction-motor-basic`、故障連鎖と停止応答 |
| 予備機が動かない／油汚染・混油 | [FK14-007](field-knowledge-round14-2026-11-08.md#fk14-007)、[FK14-012](field-knowledge-round14-2026-11-08.md#fk14-012) | `equipment-maintenance-career`、環境・試料比較 |
| 運転時だけ芯ずれ／振れ表示が増加 | [FK14-008](field-knowledge-round14-2026-11-08.md#fk14-008)、[FK14-014](field-knowledge-round14-2026-11-08.md#fk14-014) | 専用slug未特定、計測方式と状態を照合 |
| 指令値は一定なのに実出力が揺れる | [FK15-001](field-knowledge-round15-2026-11-08.md#fk15-001)、FK10-020の補足 | `plc-output-troubleshooting-basic`、同じ出力への全書込み元 |
| 警報名から想定した部品が実構成と違う | [FK15-002](field-knowledge-round15-2026-11-08.md#fk15-002) | `servo-motor-basic`、当該検出器構成は未確認 |
| 手動と早送りで位置誤差が違う | [FK15-003](field-knowledge-round15-2026-11-08.md#fk15-003) | `servo-motor-basic`、速度・方向・温度を分ける |
| 指標は正常でも低周波の苦情が続く | [FK15-004](field-knowledge-round15-2026-11-08.md#fk15-004)、[FK15-005](field-knowledge-round15-2026-11-08.md#fk15-005) | 音響専用slug未特定、評価量と分解能 |
| 外側で振動が小さい／冷えると表示が戻る | [FK15-006](field-knowledge-round15-2026-11-08.md#fk15-006)、[FK15-008](field-knowledge-round15-2026-11-08.md#fk15-008) | 専用slug未特定、伝達経路とセンサ状態 |
| 図面と現物が合うのに動かない | [FK15-009](field-knowledge-round15-2026-11-08.md#fk15-009) | `plc-output-troubleshooting-basic`、メーカー端子機能との照合 |
| 複数の警報が同時に出る | [FK16-001](field-knowledge-round16-2026-11-08.md#fk16-001) | `inverter-basic`、警報間の観測依存／西語・ポンプ用ACH580 |
| 通信はあるが値が合わない／復元後も動かない | [FK16-002](field-knowledge-round16-2026-11-08.md#fk16-002)、[FK16-006](field-knowledge-round16-2026-11-08.md#fk16-006) | `got-touch-panel-basic`、独語・BHKW/OPC、尼語・PLC |
| 診断はOKなのに振動成分がある | [FK16-003](field-knowledge-round16-2026-11-08.md#fk16-003)、[RV16-01](field-knowledge-round16-2026-11-08.md#rv16-01) | `equipment-maintenance-career`、入力モデル・測定経路。旧知識補足 |
| 台数を増やすと保護動作／運転時だけ信号が変わる | [FK16-007](field-knowledge-round16-2026-11-08.md#fk16-007)、[FK16-008](field-knowledge-round16-2026-11-08.md#fk16-008) | `inverter-basic`、`analog-input-basic`、伊語フォーラムの終盤未確認 |
| 銘板と交換部品の寸法が合わない | [FK16-005](field-knowledge-round16-2026-11-08.md#fk16-005) | `three-phase-induction-motor-basic`、西語・複合品の識別 |
| 修理しても指標が高い／特定速度で振動 | [FK17-001](field-knowledge-round17-2026-11-08.md#fk17-001)、[FK17-004](field-knowledge-round17-2026-11-08.md#fk17-004) | `equipment-maintenance-career`、`inverter-basic`、指標の発生源と速度条件 |
| 表示と実状態が違う／原点がずれる | [FK17-002](field-knowledge-round17-2026-11-08.md#fk17-002)、[FK17-007](field-knowledge-round17-2026-11-08.md#fk17-007)、[FK17-008](field-knowledge-round17-2026-11-08.md#fk17-008) | `analog-input-basic`、`servo-motor-basic`、伝達経路・座標・状態表示 |
| 部品交換後に再発／復元できない | [FK17-006](field-knowledge-round17-2026-11-08.md#fk17-006)、[FK17-009](field-knowledge-round17-2026-11-08.md#fk17-009) | `got-touch-panel-basic`、`three-phase-induction-motor-basic`、ソフト層と組込み負荷 |
| シリンダの振動・沈下／弁交換後に発熱 | [FK18-001](field-knowledge-round18-2026-11-08.md#fk18-001)、[FK18-002](field-knowledge-round18-2026-11-08.md#fk18-002)、[FK18-004](field-knowledge-round18-2026-11-08.md#fk18-004) | 回路の参照圧力・実流路・力制限。油圧専用slug未特定 |
| 圧力表示が遅い／入力がONのまま／着座しない | [FK18-005](field-knowledge-round18-2026-11-08.md#fk18-005)、[FK18-006](field-knowledge-round18-2026-11-08.md#fk18-006)、[FK18-009](field-knowledge-round18-2026-11-08.md#fk18-009) | `analog-input-basic`、`plc-input-troubleshooting-basic`、`air-cylinder-troubleshooting-basic` |
| 低速軸受の小さい値／給脂後再上昇／受入で再現しない | [FK18-003](field-knowledge-round18-2026-11-08.md#fk18-003)、[FK18-011](field-knowledge-round18-2026-11-08.md#fk18-011)、[FK18-012](field-knowledge-round18-2026-11-08.md#fk18-012) | `equipment-maintenance-career`、測定方式・試験条件 |
| 弁排気から漏れる／速度調整が効かない | [FK18-008](field-knowledge-round18-2026-11-08.md#fk18-008) | `solenoid-valve-troubleshooting-basic`、`air-cylinder-troubleshooting-basic`、保持中と動作中を区別 |

#### 現場用語索引

以下10項目は使用例の索引で、正式な全国共通語10件を新規登録したものではない。短い語だけ引用し、外国語は日本の現場呼称と区別する。

| 用語 | 実使用例・関連ID | 文脈上の意味／正式概念と誤解の境界 | slug |
|---|---|---|---|
| 絶縁用あっペン／カードテスター／hot alignment | [週次FK10-001/004・FK14-014](field-knowledge-weekly-2026-11-11.md#次回に引き継ぐ判断4軸対応) | 原典の語・製品名・説明訳を区別。全国共通の用語登録ではない | `crimping-tools` / `tester` / 専用なし |
| ワゴ／ワゴウ | [W21-R03/M05](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-18) | 個人の使用例、WAGOはメーカー。差込形とレバー式を混同しない。全国共通の証拠なし | `terminal-block-basic` |
| カムポジ／カムポジショナ／チャネル状態 | [第3週調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-25) | 呼称例と正式名称・機種固有の診断意味を区別 | encoder-basic／analog-input-basic |
| 軸受メタル／IEPE／サーマル整定 | [第4週資料対照](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-02) | すべり軸受と転がり軸受、正式製品名と通称、設定値と運転電流を区別 | three-phase-induction-motor-basic／thermal-relay-basic |
| ラッチ／RUN中書込み・online edit／メガー・メガテスター | [第5週用語の境界](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-09) | 命令名と停電保持、メーカー固有の編集機能、絶縁抵抗計の呼称を区別 | self-hold-circuit／plc-basic／tester |
| 近点ドグ／マーカー／二度打ち／データエコー／空回り | [12/13用語の区別](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-13) | スイッチと原点、出力値と端子実測、軸回転と実送りは別 | home-return-circuit-basic／analog-output-basic／encoder-basic |
| バーンアウト／raw counts／live zero／ループ識別／タイミングプーリ | [12/16週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-16) | メーカー仕様、教育用訳、呼称例を区別。全国共通とはしない | analog-input-basic／新規slug案 |
| bar sag・ダレ／必要最小荷重／インデックス修飾／スライドブッシュ | [12/23週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-23) | 旧用語の補足・メーカー用語・説明訳を区別。全国共通の呼称とはしない | inverter-basic／plc-basic／equipment-maintenance-career／専用なし |
| 傾向管理／リニアスケール・リニアエンコーダ／ディープデバッグ | [12/30週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-30) | 測定・メーカー名称・製品機能を区別、全国共通の通称とはしない | equipment-maintenance-career／servo-motor-basic／plc-basic |
| パイロット／ダンプナ／残留ON | [第19回メーカー対照](field-knowledge-round19-2026-11-08.md#primary) | 原語の新規登録ではなく、参照圧・計器応答・入力保証条件の補足 | `solenoid-valve-troubleshooting-basic` / `tester` |
| 猫脚／ソフトフット | [FK13-001 / V01](field-knowledge-round13-2026-11-08.md#fk13-001) | 国内取扱企業が使用する脚とベースの接触不良等。芯ずれそのものと同義ではない。地域/会社全体の普及率未確認 | `three-phase-induction-motor-basic` |
| bolt bound | [FK13-001 / R13-04](field-knowledge-round13-2026-11-08.md#fk13-001) | ボルト穴等で横移動を制約される文脈。単なる締付トルク過大と訳さない。国内俗称未確認 | 専用なし |
| bar sag | [FK13-002 / R13-05/06](field-knowledge-round13-2026-11-08.md#fk13-002) | 芯出し治具の自重たわみ。測定対象軸の曲がりと混同しない。日本語は説明訳 | 専用なし |
| 手ルクレンチ | [FK13-006 / R13-13](field-knowledge-round13-2026-11-08.md#fk13-006) | 手加減の締付けを表す洒落。測定器名でも校正された締付け方法でもない | 専用なし |
| かじり | [FK13-008 / R13-14](field-knowledge-round13-2026-11-08.md#fk13-008) | ねじ摩擦部の凝着等を扱う文脈。単なる緩まない症状だけで機構を確定しない | 専用なし |
| 焼き付き | [FK13-008 / R13-14/15](field-knowledge-round13-2026-11-08.md#fk13-008) | ねじの固着を扱う原典。軸受・摺動部では別条件、火災や電気焼損と同一視しない | 専用なし |
| ガクッ | [FK13-011 / R13-21](field-knowledge-round13-2026-11-08.md#fk13-011) | 使用者の動作違和感。回転伝達不良は仮説で、擬音だけでは原因名にならない | `equipment-maintenance-career` |
| パラつき | [FK13-013 / R13-23](field-knowledge-round13-2026-11-08.md#fk13-013)、F-056 | 表示値のばらつき。ノイズ確定の意味にしない。工業分野すべての定義ではない | `analog-input-basic` |
| パルス抜け | [FK13-013 / R13-24](field-knowledge-round13-2026-11-08.md#fk13-013)、FK12-009 | 本来のパルスを認識・計数できないという文脈。機械的滑り・絶対位置通信と分ける | `plc-input-troubleshooting-basic` |
| スピコン | [FK13-018 / R13-22](field-knowledge-round13-2026-11-08.md#fk13-018)、PB-017 | 速度制御弁の呼称。メータイン/アウトを語の短縮だけで区別できない。既存語の再確認 | `air-cylinder-troubleshooting-basic` |
| 電食 | [FK14-001](field-knowledge-round14-2026-11-08.md#fk14-001) / R14-22・V01 | 軸受を通る電流による表面損傷。一般の水分腐食と混同しない。国内公式使用語 | `three-phase-induction-motor-basic` |
| 保持器ポケット | [FK14-005](field-knowledge-round14-2026-11-08.md#fk14-005) / V04・R14-17 | 転動体を保持する部分の呼称。軌道面だけでなく摩耗・破断を観察。地域的俗称ではない | 専用なし |
| ランナウト／Run-out | [FK14-008](field-knowledge-round14-2026-11-08.md#fk14-008) / R14-25・V05 | 国内公式表記はランナウト。渦電流計測では材質・磁気による成分もあり、機械の偏心だけと訳さない | 専用なし |
| 面開き／face | [FK14-014](field-knowledge-round14-2026-11-08.md#fk14-014)、[FK14-015](field-knowledge-round14-2026-11-08.md#fk14-015) / R14-31/33・V09 | カップリング面での読み値の文脈。測定直径・向き次第で角度表示と異なる | 専用なし |
| 惰行時間 | [FK14-011](field-knowledge-round14-2026-11-08.md#fk14-011) / V07 | 電源OFFからブレーキ動作開始まで。制動時間と同じではなくメーカーの呼称も確認 | `three-phase-induction-motor-basic` |
| スラッジ | [FK14-012](field-knowledge-round14-2026-11-08.md#fk14-012) / R14-39 | 油中の沈殿・粘着物の文脈。外観だけでOリングや混油由来と決めない | `equipment-maintenance-career` |
| ダレ | [FK14-020](field-knowledge-round14-2026-11-08.md#fk14-020) / R14-35 | 芯出し測定バーの自重たわみ。旧bar sagの国内追加使用例で、新規原則ではない | 専用なし |
| キシリ音 | [FK14-016](field-knowledge-round14-2026-11-08.md#fk14-016) / R14-36事例5 | 温度と共に増えた音の記述。擬音を単一故障名に置き換えない | 専用なし |
| backlash／バックラッシ | [FK15-003](field-knowledge-round15-2026-11-08.md#fk15-003) / R15-09 | 機械の失われる動きと制御補正量を分ける | `servo-motor-basic` |
| pulse coder | [FK15-002](field-knowledge-round15-2026-11-08.md#fk15-002) / R15-07 | 当該警報文脈の位置検出器。「パルスコーダ」は国内型式資料を再確認する説明訳 | `servo-motor-basic` |
| ghost voltage | [FK15-010](field-knowledge-round15-2026-11-08.md#fk15-010) / R15-20 | 高入力抵抗計器の表示に関する語。国内用例は今回未確認、無害と断定しない | `tester` |
| BOV／bias output voltage | [FK15-007](field-knowledge-round15-2026-11-08.md#fk15-007)、[FK15-008](field-knowledge-round15-2026-11-08.md#fk15-008) | センサのDC動作点。感度やAC振動量と別、国内通称未確認 | 専用なし |
| ski-slope | [FK15-007](field-knowledge-round15-2026-11-08.md#fk15-007) / R15-30 | スペクトル形状の英語表現。故障原因名ではなく国内用例未確認 | 専用なし |
| dead nuts | [RV15-03](field-knowledge-round15-2026-11-08.md#rv15-03) / R15-33 | 芯が合ったという英語口語。正確性保証でも国内俗称でもない | 専用なし |
| variateur／scatto differenziale／disturbi | [第16回の原語対照](field-knowledge-round16-2026-11-08.md)、[FK16-001](field-knowledge-round16-2026-11-08.md#fk16-001)、[FK16-007](field-knowledge-round16-2026-11-08.md#fk16-007)、[FK16-008](field-knowledge-round16-2026-11-08.md#fk16-008) | 仏語の駆動装置、伊語の保護動作/外乱。機器条件を伴う説明訳 | `inverter-basic`、`analog-input-basic` |
| meggeren／도란스 | [FK16-004](field-knowledge-round16-2026-11-08.md#fk16-004)、[FK16-011](field-knowledge-round16-2026-11-08.md#fk16-011) | 蘭語の絶縁測定、韓国語の変圧器系統。国内通称と断定しない | `tester` |
| top 0 vibratoire／motorreductor／跳電 | [第16回の原語対照](field-knowledge-round16-2026-11-08.md)、[FK16-005](field-knowledge-round16-2026-11-08.md#fk16-005) | 基準測定・ギヤモータ・保護動作の文脈、既存概念への用例追加 | `equipment-maintenance-career`、`three-phase-induction-motor-basic` |
| NSE／carpete／folga | [FK17-001](field-knowledge-round17-2026-11-08.md#fk17-001)、[FK17-005](field-knowledge-round17-2026-11-08.md#fk17-005) | 葡語原典の最大非同期ピーク・スペクトル床・緩み。国内標準量や通称として認定しない | `equipment-maintenance-career` |
| kedap-kedip／原點回歸／humming | [FK17-008](field-knowledge-round17-2026-11-08.md#fk17-008)、[FK17-007](field-knowledge-round17-2026-11-08.md#fk17-007)、[FK17-009](field-knowledge-round17-2026-11-08.md#fk17-009) | 点滅・原点復帰・うなり。状態語を原因名にしない | `analog-input-basic`、`servo-motor-basic`、`three-phase-induction-motor-basic` |
| creeping／shudder／スティックスリップ | [FK18-004](field-knowledge-round18-2026-11-08.md#fk18-004)、[FK18-001](field-knowledge-round18-2026-11-08.md#fk18-001) | 保持中移動・振動の文脈。V18-02の国内使用例と原因の未確定を分ける | 油圧専用slug未特定 |
| slow gauge／COND／HDENV／E_area | [FK18-005](field-knowledge-round18-2026-11-08.md#fk18-005)、[FK18-003](field-knowledge-round18-2026-11-08.md#fk18-003)、[FK18-011](field-knowledge-round18-2026-11-08.md#fk18-011) | 表示応答と機器固有指標。一般単位や新しい日本の通称ではない | `analog-input-basic`、`equipment-maintenance-career` |

#### 工具索引

| 工具・測定器 | 適合確認の論点／ID | メーカー資料と関連記事への入口 |
|---|---|---|
| MH-032／3244-60／レーザー芯出し | [週次3件の原典と公式資料](field-knowledge-weekly-2026-11-11.md#出典本文確認の範囲) | 工具方向の取説未取得／電流レンジのない3244-60／OEMの冷間目標が必要 |
| GOTバックアップ／module profile・EDS／差込コネクタ | [W21-M01〜05](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-18) | 保存対象・ソフト互換・適合電線を型式/版で確認。実機未検証 |
| 1746-NI8診断情報／H8PSの機能表／F1J旧取説 | [第3週資料対照](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-25) | 型式・入力レンジ・旧版の照合。F1J原本未取得 |
| GOT2000通信設定／ASPA-A-200／J7TC-01-10 | [第4週公式資料](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-02) | 対象型式の仕様・感度・設定範囲。元事例の原因は未確定 |
| FX5 CPU／Delta MS300／漏電遮断器・絶縁抵抗計 | [第5週公式資料](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-09) | CPU・FW・版と配線条件、保護器・測定対象を確認。異機種へ数値転用しない |
| Kinetix 350／MR-HTN／E3S-DB／1769-OF8C／RP-7400 | [12/13一次資料](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-13) | 方式、反射板、出力エコー、接触測長を機種別に区別。施工機の同定ではない |
| EJX430J／FX5-4AD／CA450／オーダープーリ | [12/16週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-16) | 出力コード、受信レンジ・診断方式、計器機能、個別設計条件を確認 |
| EVO・ダイヤルゲージ／NSK NU208ET例／CLICK CL238／THK・NBリニアブッシュ | [12/23週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-23) | 測定姿勢・治具・軸受計算の制限・命令対応・型式別荷重条件。事例への機種同定なし |
| SX-A1VA・K6CM-VBM／MELSERVO-J5・MPスケール／KV Intelligence | [12/30週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-30) | 計測条件・位置検出構成・AI対応範囲・版・クラウド条件。元設備の同定なし |
| AE診断器・ロガー・圧力計 | [第19回M04〜M12](field-knowledge-round19-2026-11-08.md#primary) | MK-560旧版、LR8431記録条件、FD流体条件。別型式へ数値転用しない |
| ダイヤルゲージ／レーザー芯出し | [FK13-002](field-knowledge-round13-2026-11-08.md#fk13-002)：測定系の再現性と正確さ、支持治具 | V07は姿勢注意のみ。専用slug未特定 |
| トルクレンチ／交換ヘッド | [FK13-006/007/008](field-knowledge-round13-2026-11-08.md#fk13-006)：有効長、力点、摩擦と軸力 | V02 KTC適用表、V03 KTC、V04 NBK。専用slug未特定 |
| クランプロガー／テスター | [FK13-010](field-knowledge-round13-2026-11-08.md#fk13-010)：記録周期と測定可能な変動 | V06 HIOKI（部分確認）、`tester` |
| プーラー／ベアリング引抜工具 | [FK13-019](field-knowledge-round13-2026-11-08.md#fk13-019)：爪側と押す側の荷重経路 | V09スーパーツール。専用slug未特定 |
| 圧着工具／フェルール | FK10-001/002、[FK12-008](overseas-field-knowledge-2026-11-07.md#fk12-008-フェルールのカラーと実接触) | 旧O01/JP05、`crimping-tools`／`crimping-tips` |
| 給脂工具 | [FK13-004](field-knowledge-round13-2026-11-08.md#fk13-004)、FK11-008 | V08はモータ型式別の排出構造の裏付けに不足。専用slug未特定 |
| 渦電流式変位センサ | [FK14-008](field-knowledge-round14-2026-11-08.md#fk14-008)：対象面の材質・磁気・低速成分 | V05/V06新川。専用slug未特定 |
| 固定振動監視／携帯解析器 | [FK14-003](field-knowledge-round14-2026-11-08.md#fk14-003)、[FK14-009](field-knowledge-round14-2026-11-08.md#fk14-009)：周波数・方向・取付・試験範囲 | V03荏原、V06新川。単なる同値比較不可 |
| 超音波給脂支援器／グリースガン | [FK14-004](field-knowledge-round14-2026-11-08.md#fk14-004)：給脂応答と傷・緩みを分離 | V02/V04は原理補助。型式別給脂量は未確認 |
| ダイヤルゲージ／レーザーの表示換算 | [FK14-014](field-knowledge-round14-2026-11-08.md#fk14-014)、[FK14-015](field-knowledge-round14-2026-11-08.md#fk14-015)：基準面・単位・符号・温度・停止後時間 | V09椿本。国内アプリ換算の追試未実施 |
| 騒音計／FFT解析器 | [FK15-004](field-knowledge-round15-2026-11-08.md#fk15-004)、[FK15-005](field-knowledge-round15-2026-11-08.md#fk15-005)：重み付け・帯域・観測時間 | V15-02小野測器・V15-03リオン。専用slug未特定 |
| 振動センサ／増幅器 | [FK15-006](field-knowledge-round15-2026-11-08.md#fk15-006)、[FK15-007](field-knowledge-round15-2026-11-08.md#fk15-007)、[FK15-008](field-knowledge-round15-2026-11-08.md#fk15-008)：取付経路・飽和・DCとAC | V15-04小野測器、個別事例は独立実証なし |
| ダイヤル／レーザー・クランプロガーの追加検証 | [RV15-03](field-knowledge-round15-2026-11-08.md#rv15-03)、[RV15-04](field-knowledge-round15-2026-11-08.md#rv15-04)、[RV15-06](field-knowledge-round15-2026-11-08.md#rv15-06) | 旧Bを維持。TIR本文は確認、ロガー仕様本文は未確認 |
| 絶縁抵抗計・PV用機能 | [FK16-004](field-knowledge-round16-2026-11-08.md#fk16-004) | `tester`、V16-02 HIOKI。自己発電の影響と対象機能 |
| 振動計・自動診断・超音波 | [FK16-003](field-knowledge-round16-2026-11-08.md#fk16-003)、[RV16-01](field-knowledge-round16-2026-11-08.md#rv16-01)、[FK16-012](field-knowledge-round16-2026-11-08.md#fk16-012) | V16-07/08 NSK・V16-04旭化成、モデル入力と測定経路、旧論点補足 |
| ノギス・圧力計・ロガー | [FK16-005](field-knowledge-round16-2026-11-08.md#fk16-005)、[第16回工具対照](field-knowledge-round16-2026-11-08.md)、[RV16-03](field-knowledge-round16-2026-11-08.md#rv16-03) | 測定姿勢/精度/応答は未確認。値だけで適合判定しない |
| 音波式張力計・たわみ荷重計・メジャー | [FK17-003](field-knowledge-round17-2026-11-08.md#fk17-003) | V17-12三ツ星。ベルト構造・スパン・質量で適合を確認、専用slug未特定 |
| FFT解析器・クランプロガー | [FK17-001](field-knowledge-round17-2026-11-08.md#fk17-001)、[FK17-012](field-knowledge-round17-2026-11-08.md#fk17-012) | `tester`、`equipment-maintenance-career`。V17-01 HIOKI、V17-02 A&D、元成分と時間条件 |
| 圧力計・流量計・回転計 | [FK18-005](field-knowledge-round18-2026-11-08.md#fk18-005)、[FK18-007](field-knowledge-round18-2026-11-08.md#fk18-007) | 導圧経路と速度側の整合性。V18-04、`tester` |
| AE/超音波/衝撃波計測・ロガー | [FK18-003](field-knowledge-round18-2026-11-08.md#fk18-003)、[FK18-011](field-knowledge-round18-2026-11-08.md#fk18-011) | 原波形・包絡線・測定器の版を分ける。R18-25/26、V18-08 |

#### 判断方法索引

| 判断の問い | ID／原典と理由への入口 | 再利用する範囲 |
|---|---|---|
| 工具の適合、テスター機能、冷間芯出しを一般化してよいか | [週次B判定追加照合](field-knowledge-weekly-2026-11-11.md#b判定別報告事実推定技術原理編集判断) | 個別端子・測定カテゴリ・熱変位記録の不足を残す。3件B維持 |
| バックアップと期待版一致／同品番とprofile／呼称から型式の誤認 | [第2週追補](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-18) | 旧RSView個別因果未確定、B維持。呼称だけで定格や結線条件を決めない |
| 点滅の原因断定／症状消失と保護維持／代替例と互換性 | [第3週四層評価](field-knowledge-weekly-2026-11-11.md#weekly-2026-11-25) | 旧B維持。安全機能・元設備条件・検証記録を別確認 |
| 片側交換と複合故障／地絡までの損傷連鎖／指標回復と健全性 | [第4週四層評価](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-02) | B維持、原典の報告・推測と独立した仕様確認を分離 |
| 通電中保持と停電保持／絶縁劣化と漏れ電流／出力命令削除と実端子状態 | [第5週四層評価](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-09) | B維持、保護を弱めず、原典と一次資料の支持範囲を区別 |
| 数値・表示・イベント・実動作のどこで差が生じたか | [12/13記事別照合](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-13) | 同時刻・同一基準点の記録で比較。修復結果や他機種の原理から真因を断定しない |
| 異常値の方向と故障位置／診断状態と保持値／正常レンジと対象の一致 | [12/16週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-16) | 元故障は未実証。旧B維持、特注設計の適合は未確認 |
| 再現性と真値／運転点と軸受適合／アドレス有効と品種有効／機械起因の原点不良 | [12/23週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-23) | 旧B維持。新着は要検証候補、原典報告と推定・一次資料・未確認を分ける |
| 整備予定と悪化速度／警報と実構成／AIの原因候補と実機の故障原因 | [12/30週次調査](field-knowledge-weekly-2026-11-11.md#weekly-2026-12-30) | 旧B維持、AIは公式資料の確認と原典未取得を区別。原因断定・運転継続・安全機能迂回は採らない |
| メーカーの原理確認と故障原因の実証を区別 | [第19回4層記録](field-knowledge-round19-2026-11-08.md#fk18-001-r19) | 原典観測→推定→公式条件→編集判断。全15件B維持 |
| 同じ値が何度も出れば正しいか | [FK13-002](field-knowledge-round13-2026-11-08.md#fk13-002) | 治具由来の系統誤差と繰返しを分ける |
| 交換計画があれば様子見してよいか | [FK13-003](field-knowledge-round13-2026-11-08.md#fk13-003) | 悪化傾向による対応予定の再評価。日数を一般基準にしない |
| 交換後に直ったら原因確定か | [FK13-012](field-knowledge-round13-2026-11-08.md#fk13-012)、FK12-004、PB-027 | 復旧と内部故障機構の実証を区別。新規件数にしない |
| 後継品なら差し替え可能か | [FK13-009](field-knowledge-round13-2026-11-08.md#fk13-009) | 無通電時の接点状態・内部接続の確認 |
| 小さい破損部品だけ交換すればよいか | [FK13-011](field-knowledge-round13-2026-11-08.md#fk13-011)、FK11-002 | 相手側部品の摩耗を含む修理範囲の検討 |
| 監視グラフにないから故障はないか | [FK13-010](field-knowledge-round13-2026-11-08.md#fk13-010)、FK12-007 | 測定方式、記録間隔、未検知範囲を明記 |
| 専用工具なら壊れないか | [FK13-019](field-knowledge-round13-2026-11-08.md#fk13-019) | 能力・掛かり・母材の状態を別確認 |
| 警報を消せれば復旧完了か | [FK13-015/018](field-knowledge-round13-2026-11-08.md#fk13-015) | 安全/品質条件未確認の設定変更や強制操作は不採用 |
| 既設の対策部品があるなら有効か | [FK14-001](field-knowledge-round14-2026-11-08.md#fk14-001) | 装着と接触・機能成立を別確認 |
| 給脂後に値が下がれば完治か | [FK14-004](field-knowledge-round14-2026-11-08.md#fk14-004) | 摩擦指標と残存損傷を分離 |
| 壊れた部品だけ捨ててよいか | [FK14-005](field-knowledge-round14-2026-11-08.md#fk14-005)、[FK14-012](field-knowledge-round14-2026-11-08.md#fk14-012) | 保持器・残留物・試料の情報価値を残す |
| 前回の修理は今回と無関係か | [FK14-006](field-knowledge-round14-2026-11-08.md#fk14-006) | 改造と負荷依存の発生時点を対応 |
| 使っていない予備機は健全か | [FK14-007](field-knowledge-round14-2026-11-08.md#fk14-007) | 停止期間の腐食環境を記録 |
| 止めて正常なら運転時も正常か | [FK14-014](field-knowledge-round14-2026-11-08.md#fk14-014) | 温度・配管圧力と測定時点の差 |
| 測定器を換えて同じ数字を入力できるか | [FK14-008](field-knowledge-round14-2026-11-08.md#fk14-008)、[FK14-015](field-knowledge-round14-2026-11-08.md#fk14-015) | 測定原理と表示量・基準の意味 |
| 一部速度で改善すれば全域合格か | [FK14-009](field-knowledge-round14-2026-11-08.md#fk14-009) | 実際の検証範囲だけを引き継ぐ |
| 保護動作が最初の原因か | [FK14-010](field-knowledge-round14-2026-11-08.md#fk14-010)、[FK14-013](field-knowledge-round14-2026-11-08.md#fk14-013)、[FK14-016](field-knowledge-round14-2026-11-08.md#fk14-016) | 損傷連鎖・流体系統まで遡る |
| 監視中の値が唯一の書込み元か | [FK15-001](field-knowledge-round15-2026-11-08.md#fk15-001) | FK10-020の追加原典。旧Cの再判定ではない |
| 警報名と実際の検出器は同じ構成か | [FK15-002](field-knowledge-round15-2026-11-08.md#fk15-002) | 実機の信号経路へ戻る |
| 手動と自動の測定条件は同じか | [FK15-003](field-knowledge-round15-2026-11-08.md#fk15-003) | 位置表示・実測・速度・方向を分ける |
| 一つの山なら一つの発生源か | [FK15-005](field-knowledge-round15-2026-11-08.md#fk15-005) | 分解能で見える成分が変わる |
| 低い値や正常表示で対象まで健全か | [FK15-004](field-knowledge-round15-2026-11-08.md#fk15-004)、[FK15-006](field-knowledge-round15-2026-11-08.md#fk15-006)、[FK15-007](field-knowledge-round15-2026-11-08.md#fk15-007)、[FK15-008](field-knowledge-round15-2026-11-08.md#fk15-008) | 評価量・伝達経路・飽和・一時復帰を区別 |
| 図面と現物の一致は独立した二つの証拠か | [FK15-009](field-knowledge-round15-2026-11-08.md#fk15-009) | 共通の設計誤りをメーカー端子仕様と照合 |
| 原典の数値同士が整合しているか | [RV15-05](field-knowledge-round15-2026-11-08.md#rv15-05) | FK14-003の周波数差と周期の留保を併読 |
| 既存Bは今回解決したか | [第15回の6件再検証](field-knowledge-round15-2026-11-08.md#rv15-01) | 追加で読めた資料と、元の故障原因の確認を分ける |
| 二つの警報は独立した証拠か | [FK16-001](field-knowledge-round16-2026-11-08.md#fk16-001) | 同じ内部計測部を共有し得るというB候補、警報番号は移植しない |
| 受信値の型と順序は両側で同じか | [FK16-002](field-knowledge-round16-2026-11-08.md#fk16-002) | 通信成立と解釈を区別、GOT文字列FAQとの直接同一視不可 |
| 診断OKの入力モデルは実物か | [FK16-003](field-knowledge-round16-2026-11-08.md#fk16-003) | 型番・回転速度・診断設定を保存。FK13-005の補足 |
| 銘板や復元版は何の部位/層を指すか | [FK16-005](field-knowledge-round16-2026-11-08.md#fk16-005)、[FK16-006](field-knowledge-round16-2026-11-08.md#fk16-006) | 既存FK12-006/002/004へ補足 |
| 別国の原典は同じ故障の転載ではないか | [FK16-012](field-knowledge-round16-2026-11-08.md#fk16-012)、[FK16-013](field-knowledge-round16-2026-11-08.md#fk16-013)、[FK16-014](field-knowledge-round16-2026-11-08.md#fk16-014) | 論点重複と同一事例を区別、FNCのホスト違いを二重計上しない |
| 旧Bの未確認条件は解消したか | [第16回B再検証5件](field-knowledge-round16-2026-11-08.md#rv16-01) | 全件B維持。別機種の類似例は元原因の追試ではない |
| 変化は介入前から始まっていなかったか | [FK17-005](field-knowledge-round17-2026-11-08.md#fk17-005) | 給脂前の低下と欠測も記録。旧FK14-004への補足 |
| 切離しで支持や負荷も変わっていないか | [FK17-010](field-knowledge-round17-2026-11-08.md#fk17-010)、[FK17-009](field-knowledge-round17-2026-11-08.md#fk17-009) | ベンチ合格・ソロ試験を全運転条件の保証にしない |
| 通信・記録の成功は内容の正しさか | [FK17-011](field-knowledge-round17-2026-11-08.md#fk17-011)、[FK17-012](field-knowledge-round17-2026-11-08.md#fk17-012) | 国内仕様の型/順序/記録条件を確認。旧B自体は維持 |
| 旧Bの不足証拠は今回埋まったか | [RV17-01〜09](field-knowledge-round17-2026-11-08.md#rv17-01) | 追加本文との比較8件と取得未達1件。独立した別事例と元原因の実証を分ける |
| 同じ設定でも測っている圧力点は同じか | [FK18-001](field-knowledge-round18-2026-11-08.md#fk18-001)、[FK18-002](field-knowledge-round18-2026-11-08.md#fk18-002) | 変更履歴、流路、シリンダ面積差。数値・配管操作の移植は不可 |
| 症状解消で元の機能を失っていないか | [FK18-004](field-knowledge-round18-2026-11-08.md#fk18-004)、[FK18-013](field-knowledge-round18-2026-11-08.md#fk18-013) | 力制限・冷却系統・長期再発を含む対策評価 |
| 単体合格と組込み条件は一致するか | [FK18-010](field-knowledge-round18-2026-11-08.md#fk18-010)、[FK18-012](field-knowledge-round18-2026-11-08.md#fk18-012) | ベンチ、現地、接続・負荷条件。`equipment-maintenance-career` |
| 旧Bの証拠不足は今回解消したか | [RV18-01〜08](field-knowledge-round18-2026-11-08.md#rv18-01) | 8件維持。元型式未達と別事例の補強を区別。FK10-013は旧A、FK10-016/13-005はCでB集計外 |

## 知識・判定記録

全レコードの記録日：2026-11-07。各R番号は上のブログ名・記事名・URL・表示日付・本文状態・著者属性を参照する正規化した出典キー。各O番号は公式URLと確認範囲を指す。Aは掲載の自動承認ではない。Bは追加検証が終わるまで断定しない。Cは採用見送り。安全注意は最低限の編集境界であり作業許可・安全手順ではない。

### FK10-001 圧着の向きはサイズ確認とは別

- 分野／判定：工具・施工 ／ **B** ／ 新規
- 原典：R01, R02
- 現場特有の言い回し：あっペン／ピンコネ用
- 故障・作業・判断の概要：適合サイズでも工具を逆に扱ったという再発談。
- 経験者の考え方／編集上の解釈：前回の注意が伝わらなかった点を教材化し、端子保持と導体接続の役割を混同しない。
- 技術的な裏付け・公式資料：O01は適合・点検のみ確認。向きそのものの型式別裏付け未了。
- 確認できなかった事項・一般化の限界：MH-032現行説明書、対象端子の正規圧着部・向き。
- 安全上の注意：写真の模写や左右を記憶で指示しない。引張り感覚だけで品質保証しない。
- 対応slug：`crimping-tips` / `crimping-tools`
- 採用・見送り理由／既存記事との関係：既存はサイズ・剥き長さ・位置・引張りを説明。非対称ダイスの方向を確認する理由が補足候補。
- 既存資料との重複：既存工具適合テーマに近いが向きの再発という新しい補足。2記事を1知識に統合。

### FK10-002 作業者の力加減より工具の状態・適合を管理する

- 分野／判定：工具・品質管理 ／ **A** ／ 新規
- 原典：R02
- 現場特有の言い回し：かしめる
- 故障・作業・判断の概要：使用感の紹介を、適合・成形確認・損傷点検の条件と比較した。
- 経験者の考え方／編集上の解釈：扱いやすさと接続品質を別の評価欄にするという編集上の推論。
- 技術的な裏付け・公式資料：O01本文。使用前点検とメーカー定期点検、サイズ適合を確認。
- 確認できなかった事項・一般化の限界：すべての工具へ同じ点検周期を適用できない。端子メーカーの試験条件は別途確認。
- 安全上の注意：活線圧着禁止。調整・改造を独断で行わない。
- 対応slug：`crimping-tools` / `crimping-tips`
- 採用・見送り理由／既存記事との関係：工具比較に品質管理・点検の視点を足す候補。
- 既存資料との重複：既存F群の適合性と関連。今回はMH-032の製品別点検指示を根拠として追加。

### FK10-003 通称は対象端子まで言い換えて記録する

- 分野／判定：現場用語・新人教育 ／ **B** ／ 新規
- 原典：R02
- 現場特有の言い回し：あっペン／ピンコネ用
- 故障・作業・判断の概要：一人の著者に複数の呼称が見られる。
- 経験者の考え方／編集上の解釈：通称から正式用途・型式へ戻して引継ぎ時の誤認を減らす。
- 技術的な裏付け・公式資料：O01で正式製品用途のみ確認。通称の普及範囲は未検証。
- 確認できなかった事項・一般化の限界：他地域・他社での意味、ピンコネが指す形状の幅。
- 安全上の注意：通称だけで工具や端子を発注・選定しない。
- 対応slug：`crimping-tools`
- 採用・見送り理由／既存記事との関係：正式な端子分類へ補助的に結びつける。
- 既存資料との重複：腰道具等の既存呼称とは別。一般辞書への自動登録はしない。

### FK10-004 携帯性と測定適合・校正管理を分ける

- 分野／判定：測定器 ／ **B** ／ 新規
- 原典：R03
- 現場特有の言い回し：テスター
- 故障・作業・判断の概要：小型器の使いやすさを語る記事を安全仕様・確度管理とは分けて扱う。
- 経験者の考え方／編集上の解釈：測定対象と機能・レンジの対応、測定結果を信頼できる管理を先に考える。
- 技術的な裏付け・公式資料：O08検索テキストのみ。本文403のため一次資料完全照合は未了。
- 確認できなかった事項・一般化の限界：個別型式のCAT・対地電圧・リード定格・校正履歴。
- 安全上の注意：カード型だから盤で安全とは判断しない。検電器・絶縁抵抗計の役割を混同しない。
- 対応slug：`tester`
- 採用・見送り理由／既存記事との関係：読者の携帯性重視の選択に条件の見方を補う候補。本文比較は下記M表参照。
- 既存資料との重複：既存工具適合と関連するが校正の管理視点を追加。

### FK10-005 交換後も減速停止するなら負荷と旧条件を照合する

- 分野／判定：モーター・インバータ・保全 ／ **A** ／ 新規
- 原典：R04
- 現場特有の言い回し：回生過電圧
- 故障・作業・判断の概要：新品交換後も減速時エラーが残ったという体験。
- 経験者の考え方／編集上の解釈：本体交換で原因が消えるという予断を離れ、停止時期・旧サイクル・負荷を比較する。
- 技術的な裏付け・公式資料：O02で回生と負荷に見合った減速条件を確認。体験の因果そのものは未実証。
- 確認できなかった事項・一般化の限界：旧パラメータ全体、制動仕様、ベルト緩みの因果、交換機互換性。
- 安全上の注意：減速時間は安全停止距離・工程に影響。保護解除や無断設定変更を勧めない。
- 対応slug：`inverter-basic`
- 採用・見送り理由／既存記事との関係：既存6節の加減速説明へ、交換後に同じ症状が残る時の比較項目を補える。
- 既存資料との重複：PB-026の思い込み排除と重なるが、回生・交換機条件という具体的な検証範囲が増分。

### FK10-006 運転指令と主電源の開閉を混同しない

- 分野／判定：インバータ・施工 ／ **B** ／ 新規
- 原典：R05
- 現場特有の言い回し：インチング／LU
- 故障・作業・判断の概要：足踏み操作と不足電圧表示の関係を著者が疑った事例。
- 経験者の考え方／編集上の解釈：部品故障を決める前に、操作がどの回路を変化させているかを図面から区別する。
- 技術的な裏付け・公式資料：O10は目的箇所未確認。一般原理と個別LU原因を区別し、機種説明書待ち。
- 確認できなかった事項・一般化の限界：富士の該当型式、主電源開閉許容条件、LU発生時の計測。
- 安全上の注意：回路改造や通電検査の手順は保存しない。停止機能の設計変更は別審査。
- 対応slug：`inverter-basic`
- 採用・見送り理由／既存記事との関係：既存の指令・入力区分に主電源の頻繁な入切との違いを補足する候補。
- 既存資料との重複：今回の新規URL。既存の単なるON/OFF比較と区別。

### FK10-007 複数モーターでは総電流と各負荷の保護が別

- 分野／判定：モーター・保護機器 ／ **A** ／ 新規
- 原典：R06
- 現場特有の言い回し：サーマル
- 故障・作業・判断の概要：複数ファン運転の修理記事から個々のモータ保護の有無へ着目。
- 経験者の考え方／編集上の解釈：ドライブが過負荷を見ていることと、各モータを守れることを分ける。
- 技術的な裏付け・公式資料：O03回答で個別電流を判別できない制約と外部保護の必要性を確認。
- 確認できなかった事項・一般化の限界：ブログの焼損原因・メーカー解析結果は不明。全モータ種類への適用不可。
- 安全上の注意：直入れ試験を模倣しない。保護設定を上げて止まらなくする対応は禁止。
- 対応slug：`thermal-relay-basic` / `inverter-basic`
- 採用・見送り理由／既存記事との関係：既存サーマル記事は単一負荷の説明中心。並列負荷の保護範囲が補足候補。
- 既存資料との重複：PB-027のリセット原因追跡とは別の保護範囲の知識。

### FK10-008 出力1点の定格とCOMグループ合計は別

- 分野／判定：PLC・制御機器 ／ **A** ／ 新規
- 原典：R11
- 現場特有の言い回し：COM／コモン
- 故障・作業・判断の概要：PLC出力の仕様を読む教材を公式表と照合。
- 経験者の考え方／編集上の解釈：接続可能な負荷を点単位だけで判断せず、共通端子の制限も別欄で見る。
- 技術的な裏付け・公式資料：O04 p.1のBX-DM1E-18ED13：0.5A/点、2A/COM、4点/COM。
- 確認できなかった事項・一般化の限界：他型式・突入負荷・増設ユニット・接続アダプタの制限は未確認。
- 安全上の注意：数値はこの型式の例に限定。接続や測定の実機手順は載せない。
- 対応slug：`plc-output-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：既存はLED・外部電源・COMを説明済み。電流定格2種類の読み分けが増分。
- 既存資料との重複：PB-001の共通故障とは違う、設計定格を読む観点。

### FK10-009 source/sinkは送受のどちらから呼ぶかを明記

- 分野／判定：PLC・現場用語 ／ **B** ／ 重複
- 原典：R12
- 現場特有の言い回し：sourcing／sinking
- 故障・作業・判断の概要：センサ側と入力側の呼称を同じ向きで覚えると混乱する。
- 経験者の考え方／編集上の解釈：端子図・電流方向・COM単位へ戻して説明する。
- 技術的な裏付け・公式資料：O04は特定BRX入力のsink/source対応のみ確認。全機種一般化は不可。
- 確認できなかった事項・一般化の限界：対象センサと入力ユニットの組合せ。ブログの全体一律表現の適用範囲。
- 安全上の注意：線色・呼称だけで結線しない。
- 対応slug：`npn-pnp-basic`
- 採用・見送り理由／既存記事との関係：既存NPN/PNP説明と重複。今回の独立した新知識に数えない。
- 既存資料との重複：既存記事・従前PLC入出力台帳へ統合する再確認用。

### FK10-010 夏場のアナログ変動は制御調整前に発生条件を記録

- 分野／判定：センサ・計装・保全 ／ **B** ／ 新規
- 原典：R13
- 現場特有の言い回し：ふらつき
- 故障・作業・判断の概要：暑い時期や長い経路で波形が不安定だった著者の体験。
- 経験者の考え方／編集上の解釈：温度・経路・動力側の運転状態を記録し、信号自体と制御結果を分ける。
- 技術的な裏付け・公式資料：O09/O10では目的の裏付け未取得。体験の存在と原因の確定は別。
- 確認できなかった事項・一般化の限界：温度とノイズの因果、計測帯域、シールド・接地、変換器の適合。
- 安全上の注意：電流伝送へ変えれば必ず直るとはしない。改造・PID変更の手順化は禁止。
- 対応slug：`analog-input-basic`
- 採用・見送り理由／既存記事との関係：既存はレンジ・配線・ノイズを説明済み。季節性と時間軸の記録が補足候補。
- 既存資料との重複：F-056前後のノイズテーマに近い。季節条件を伴う著者の観察が増分。

### FK10-011 盤内配置は通風と部品交換の両方で判断する

- 分野／判定：制御盤・保全設計 ／ **B** ／ 新規
- 原典：R14
- 現場特有の言い回し：離隔／ダクト
- 故障・作業・判断の概要：放熱だけでなく、ファン交換・端子カバー脱着に必要な空間を意識する体験。
- 経験者の考え方／編集上の解釈：本体外形の収まりと保守作業の成立を別々に確認する。
- 技術的な裏付け・公式資料：ブログが挙げるFR-A800詳細編2.3.4の原本は今回未確認。O09も取得不可。
- 確認できなかった事項・一般化の限界：該当型式・容量の離隔、メーカー文書の版、保証条件。
- 安全上の注意：納入先担当者の口頭了承だけでメーカー条件を省略できると解釈しない。
- 対応slug：`control-panel-cooling-fan-basic`
- 採用・見送り理由／既存記事との関係：既存は空気の流れ・ダクトを説明済み。交換のためのアクセスが追加候補。
- 既存資料との重複：既存盤内放熱テーマに対する保守性の増分。

### FK10-012 M12という呼びだけでは互換性は決まらない

- 分野／判定：センサ・施工・用語 ／ **A** ／ 新規
- 原典：R15
- 現場特有の言い回し：A-code／D-code／X-code／L-code
- 故障・作業・判断の概要：外観・サイズが似たコネクタのコードと定格を区別する。
- 経験者の考え方／編集上の解釈：名称一致から嵌合・電気適合を推定せず、両側のコード・極数・定格を対照する。
- 技術的な裏付け・公式資料：O05/O06でコード別規格とLの製品例を確認。
- 確認できなかった事項・一般化の限界：具体的センサ型式・ピン配列・耐油・締付け・防水成立条件。
- 安全上の注意：無理な嵌合や通電状態での交換を勧めない。
- 対応slug：`sensor-2wire-3wire-basic`
- 採用・見送り理由／既存記事との関係：既存は線数が主題。短い注意か別記事向き。主題をM12一覧へ拡張しない。
- 既存資料との重複：新しい部品識別の観点。規格・定格の訂正はK21と対で利用。

### FK10-013 油圧騒音で吸入条件と点検アクセスを見落とさない

- 分野／判定：油圧・保全設計 ／ **A** ／ 新規
- 原典：R07, R08
- 現場特有の言い回し：cavitation／吸入詰まり
- 故障・作業・判断の概要：読者相談では電流だけで判断せず、点検しにくい吸入フィルタが未確認だった。
- 経験者の考え方／編集上の解釈：騒音という観測と、低油温・高粘度・吸入制限という候補を分離する。
- 技術的な裏付け・公式資料：O07で騒音と吸入詰まり・低油温高粘度の候補関係を確認。点検アクセスの教訓は相談記事からの編集推論。
- 確認できなかった事項・一般化の限界：相談の実機原因は未確定。油圧ポンプ方式・吸入許容値は型式依存。
- 安全上の注意：停止・残圧・落下負荷等の管理が必要。フィルタ撤去を一般対策にしない。
- 対応slug：なし（適切な既存記事未確認）
- 採用・見送り理由／既存記事との関係：適切な油圧診断slug未確認。hydraulic-punchへ無理に対応付けない。
- 既存資料との重複：F-059の広い分類に、候補を見落とす点検アクセスの理由と公式症状対応を追加。2記事を1知識に統合。

### FK10-014 シリンダ沈下をピストンシールだけで断定しない

- 分野／判定：油圧・機械 ／ **B** ／ 新規
- 原典：R09
- 現場特有の言い回し：cylinder drift
- 故障・作業・判断の概要：著者は面積差、油の逃げ道、荷重方向などを分けている。
- 経験者の考え方／編集上の解釈：部品名の連想より回路の圧力・容積条件から仮説を組み立てる。
- 技術的な裏付け・公式資料：O07の一般的漏れ記載ではこの説明の証明にならない。該当回路の一次資料未確認。
- 確認できなかった事項・一般化の限界：片ロッド・両ロッド、保持弁・リリーフ・外部漏れなど回路全体。
- 安全上の注意：ポート閉塞試験・荷重を保持しない分解を再現しない。
- 対応slug：なし（適切な既存記事未確認）
- 採用・見送り理由／既存記事との関係：既存の適切な油圧slugなし。今は資料保管のみ。
- 既存資料との重複：既存油圧一般分類より具体的な新規候補。

### FK10-015 正常運転歴を聞いてから仮説を分ける

- 分野／判定：保全・新人教育 ／ **B** ／ 重複
- 原典：R10
- 現場特有の言い回し：新設／既設
- 故障・作業・判断の概要：新しい設備の未成立と、昨日まで動いていた設備の変化を区別する。
- 経験者の考え方／編集上の解釈：期待動作・観測・変更履歴を別々に記録するという著者の教育方針。
- 技術的な裏付け・公式資料：独立した原因確定の証拠ではない。公式仕様で普遍的な問診順を証明できるものでもない。
- 確認できなかった事項・一般化の限界：手順の効果や所要時間の統計。
- 安全上の注意：実機ラダーを移動して反応を見る試験は一般向け採用不可。
- 対応slug：`plc-output-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：既存の条件成立・信号順とPB-001/026に重複。
- 既存資料との重複：新知識に加算しない。補助出典として保持。

### FK10-016 停止時の圧力と動作時の圧力を区別する

- 分野／判定：空圧・設備保全 ／ **B** ／ 重複
- 原典：R21
- 現場特有の言い回し：戻らない／戻り確認
- 故障・作業・判断の概要：シリンダの位置と検出信号、他設備の空気使用条件を分ける。
- 経験者の考え方／編集上の解釈：静止時の計器値だけで供給正常と決めない。
- 技術的な裏付け・公式資料：SMC等の対象回路・流量条件の今回追加照合は未了。
- 確認できなかった事項・一般化の限界：供給能力・配管損失・測定位置と時間分解能。
- 安全上の注意：負荷切離しや手動操作の再現は禁止。
- 対応slug：`solenoid-valve-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：既存の空圧・電気・機械切分けと重複。
- 既存資料との重複：F群・PB-004/017と同主題。今回は新知識に加算しない。

### FK10-017 手動操作や強制出力を最初の共通診断にしない

- 分野／判定：空圧・PLC安全 ／ **C** ／ 除外
- 原典：R16, R17
- 現場特有の言い回し：手動ボタン／強制ON
- 故障・作業・判断の概要：一般向けの切分け操作としての記述。
- 経験者の考え方／編集上の解釈：安全条件を迂回する操作と、観察による分類を分ける。
- 技術的な裏付け・公式資料：一般的に推奨できる裏付けなし。
- 確認できなかった事項・一般化の限界：荷重保持・防護・残圧・動作範囲。
- 安全上の注意：具体操作を転載しない。
- 対応slug：`solenoid-valve-troubleshooting-basic` / `plc-output-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：採用しない。
- 既存資料との重複：既存PB-026等の安全除外と同じ基準を適用。

### FK10-018 吸入フィルタの一律撤去

- 分野／判定：油圧安全 ／ **C** ／ 除外
- 原典：R07
- 現場特有の言い回し：suction strainer
- 故障・作業・判断の概要：吸入抵抗問題からフィルタ撤去へ進める主張。
- 経験者の考え方／編集上の解釈：詰まりの原因候補と設計変更を区別。
- 技術的な裏付け・公式資料：O07は詰まりの点検・洗浄を挙げ、全設備の撤去を裏付けない。
- 確認できなかった事項・一般化の限界：清浄度要求・ポンプ保証・回路設計。
- 安全上の注意：撤去手順・普遍的メッシュ値を採用しない。
- 対応slug：なし（適切な既存記事未確認）
- 採用・見送り理由／既存記事との関係：採用しない。
- 既存資料との重複：K13の安全境界。別の有用知識として加算しない。

### FK10-019 単ソレノイドは必ず初期位置へ戻るという断定

- 分野／判定：空圧安全 ／ **C** ／ 除外
- 原典：R16
- 現場特有の言い回し：シングルソレノイド
- 故障・作業・判断の概要：電源断だけで安全な位置を保証するような一般化。
- 経験者の考え方／編集上の解釈：弁形式と機構・空圧・荷重の挙動は別。
- 技術的な裏付け・公式資料：対象弁・回路の裏付けなし。
- 確認できなかった事項・一般化の限界：供給圧・固着・残圧・荷重。
- 安全上の注意：安全位置の保証として引用しない。
- 対応slug：`solenoid-valve-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：採用しない。
- 既存資料との重複：K17と関連するが別の断定を除外した記録。

### FK10-020 YがONならプログラムは正しいという二分法

- 分野／判定：PLC ／ **C** ／ 除外
- 原典：R17
- 現場特有の言い回し：Y ON
- 故障・作業・判断の概要：出力状態だけで原因範囲を確定する表現。
- 経験者の考え方／編集上の解釈：指令があることと、その指令が仕様どおりかは別。
- 技術的な裏付け・公式資料：O04はLEDがlogic sideであることを確認するだけ。論理の正しさは証明しない。
- 確認できなかった事項・一般化の限界：多重書込み・タイミング・状態遷移。
- 安全上の注意：表示だけを根拠に強制運転しない。
- 対応slug：`plc-output-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：現行記事の慎重な表現を弱めない。
- 既存資料との重複：既存PLC台帳の「表示と実機の区別」を保持。

### FK10-021 M12の規格番号・Aコード定格を一律化する説明

- 分野／判定：センサ・施工 ／ **C** ／ 除外
- 原典：R15
- 現場特有の言い回し：M12
- 故障・作業・判断の概要：すべてIEC 61076-2-101、Aコード4Aと読む説明。
- 経験者の考え方／編集上の解釈：コード別・製品別の仕様確認へ戻す。
- 技術的な裏付け・公式資料：O05はXを-109、Lを-111と区別し、Aの定格に幅を示す。O06もLの-111を確認。
- 確認できなかった事項・一般化の限界：個別型式の適合。
- 安全上の注意：略表を選定保証に使わない。
- 対応slug：`sensor-2wire-3wire-basic`
- 採用・見送り理由／既存記事との関係：誤った表は転載しない。
- 既存資料との重複：K12の検証で見つかった不正確な部分。

### FK10-022 根拠のない故障割合・一律の原因順位

- 分野／判定：保全・機械 ／ **C** ／ 除外
- 原典：R33, R13, R31
- 現場特有の言い回し：5割／効く順
- 故障・作業・判断の概要：50/50や優先順位などの一般化に母数・条件がない。
- 経験者の考え方／編集上の解釈：候補一覧と確率・有効順序を区別する。
- 技術的な裏付け・公式資料：統計の原典未確認。
- 確認できなかった事項・一般化の限界：母集団・設備・期間・検証方法。
- 安全上の注意：順位で他原因を除外しない。
- 対応slug：なし（適切な既存記事未確認）
- 採用・見送り理由／既存記事との関係：割合・万能な優先順位は採用しない。
- 既存資料との重複：PB-017で既に除外済みの割合は再発見扱いにしない。

### FK10-023 通電直結試験・無条件の再起動を復旧手順にすること

- 分野／判定：モーター・PLC安全 ／ **C** ／ 除外
- 原典：R06, R20
- 現場特有の言い回し：直入れ／再起動
- 故障・作業・判断の概要：修理談・一般リストの操作をそのまま勧めること。
- 経験者の考え方／編集上の解釈：診断経過の記録と一般向け実施手順を区別する。
- 技術的な裏付け・公式資料：安全条件を満たす個別の根拠なし。
- 確認できなかった事項・一般化の限界：再起動時の動作・保持データ・保護協調。
- 安全上の注意：操作レシピは記録しない。
- 対応slug：`inverter-basic` / `plc-output-troubleshooting-basic`
- 採用・見送り理由／既存記事との関係：採用しない。
- 既存資料との重複：既存安全方針と同じ。

### FK10-024 給脂口を独断で追加する一般助言

- 分野／判定：搬送・機械要素 ／ **C** ／ 除外
- 原典：R25
- 現場特有の言い回し：給油孔
- 故障・作業・判断の概要：給脂口がない機械に穴追加を提案する説明。
- 経験者の考え方／編集上の解釈：給脂が必要な設計かどうかと施工を分ける。
- 技術的な裏付け・公式資料：機械・軸受メーカーによる適合確認なし。
- 確認できなかった事項・一般化の限界：密封構造・切粉・潤滑経路・強度・安全。
- 安全上の注意：改造手順を転載しない。
- 対応slug：なし（適切な既存記事未確認）
- 採用・見送り理由／既存記事との関係：適切な既存slugなし。
- 既存資料との重複：既存F群の指定潤滑を優先。

## 既存記事の本文照合記録

比較対象は作業ブランチの開始時点 `cfd6781be79fbc29d449f1f51dd03ccb5cf88cb8`。HTML本文をローカルでテキスト化して読み、機械的な語句検索だけで不足を判定していない。画像の図解内容・本番画面は今回検査対象外。全記事へ網羅的な不足判定をしたものではない。

| 記事 | 既存の説明 | 今回の扱い |
|---|---|---|
| crimping-tips / crimping-tools | サイズ・位置・剥き長さ・工具別用途、引張り確認 | 向き・品質管理は補足候補。既存の引張り確認だけで十分という誤解を強めない |
| inverter-basic | 指令・周波数・実出力・加減速・保護・放電 | 交換後の同症状、個別モータ保護を検討。基本説明は繰り返さない |
| thermal-relay-basic | 過負荷、原因確認後リセット、設定をむやみに上げない | 複数負荷の保護範囲が追加候補 |
| plc-output-troubleshooting-basic | ラダー・LED・端子・負荷・COM・測定基準点 | Yと実機の違いは説明済み。COM合計定格のみ増分候補 |
| analog-input-basic | レンジ・配線・スケーリング・ノイズの区別 | 季節・発生時刻・周辺運転条件の記録を検討 |
| control-panel-cooling-fan-basic | 吸気・循環・排気、フィルタ、ダクト・周囲温度 | 部品交換のアクセス確保という増分候補 |
| tester | 検電器と数値計測の用途、携帯型の選択 | 校正・個別測定適合の確認が不足する候補。K04はBのまま |
| npn-pnp-basic | センサ側と入力側でシンク/ソースの基準が異なると明示 | K09は説明済みで新知識に数えない |
| sensor-2wire-3wire-basic | 線数、漏れ電流、入力方式、型式照合 | M12は隣接論点。主題を広げすぎず別記事も検討 |
| solenoid-valve-troubleshooting-basic | 制御・コイル・空圧・負荷と発生条件、操作手順を扱わない方針 | K16は重複。既存の安全境界を維持 |

## 分野別の不足と次回の調査

| 分野 | 今回の到達点 | 残る課題 |
|---|---|---|
| 現場用語 | 圧着工具の通称、COM、M12のコードを記録 | 地域・会社差、permissive/interlockの用法を別著者・メーカーで照合 |
| 工具・測定器 | 圧着方向の経験とメーカー点検条件を分離 | MH-032取説、端子別圧着基準、テスター個別取説と校正 |
| PLC・ラダー | I/O定格の二重制限、既存設計資料との差を整理 | コメント・履歴・バックアップは既存PBを活用。タイミング・多重書込みの機種別検証 |
| センサ | M12識別、アナログ信号の条件記録 | ワーク材質・透明体・油煙・結露の実体験を優先 |
| モーター・インバータ | 回生と個別保護は命題限定で公式照合 | 主電源開閉とLU、交換前後の全設定・制動条件 |
| 空圧・油圧 | 油圧吸入条件、driftは保留。空圧は重複を整理 | 型式別保持回路、弁・シリンダ・排気条件を独立例で確認 |
| 搬送・機械要素 | 潤滑記事2サイトを予備調査、安全除外を記録 | 今回もっとも不足。チェーン伸び、蛇行、軸受、潤滑の実際の経過を読む |
| 制御盤・施工 | 工具適合、離隔と保守アクセス | 端子増締め・線番・接続方式の実例と正規仕様 |
| 保全 | 観測・推定・修理後結果を区別 | 再現しない故障、暫定/恒久対策、引継ぎを複数独立著者で深掘り |
| 新人教育 | 正常状態・呼称・仕様表の読み分け | 技能試験と現場条件を混同しない教材化。習熟年数・割合は一般化しない |

次回の優先順：搬送・軸受・潤滑の実例 → 空圧/油圧の型式別条件 → 未取得の工具・インバータ・計測器一次資料 → 海外フォーラム/Redditの独立事例。今回の一部確認15記事を読了とせず、選定理由に照らして再読する。

## 作業範囲・ルール適用と検査

- 最新main確認時：`5e1f0a516657b5905c463cde9212293c00931dd4`。PR #1807の開始head：`cfd6781be79fbc29d449f1f51dd03ccb5cf88cb8`。既存15コミット・4文書の変更を保持。無関係なmain更新を理由にリベースしない。
- 必須9文書（AGENTS、agent-runbook、ai-editorial-master-rules、ai-editorial-project-status、ai-governance、editorial-department-status、rules/README・index・conflicts）とcatalogを確認。条件付き文書の適用は資料調査・参照管理・用語・引用の範囲。
- denkicontrol-site-strategy、article-editing-playbook、reference-notes/README、terminology/README、ai-search-citation-rulesを確認。new-article-checklistは採用・更新・出典・禁止事項を中心に確認し、今回実施しない画像/新規HTML生成工程を適用しない。全条件付き文書の全文精読を完了したとの主張はしない。
- AI編集部の自動実行・API生成を再開しない。通常チャットでの調査と資料保存のみ。個人名は公開の著者識別に必要なペンネーム等に限定し、顧客・現場固有情報・写真・回路図を保存しない。
- HTML、画像、公開状態、SEO、ダッシュボード、停止記事、収益化、問い合わせ、CI/Workflowは変更しない。mainへのマージ禁止。
- 本文確認は取得範囲の記録であり現物実験ではない。実機での再現試験、資格・所属の第三者認証、全出典の相互引用関係調査、全外部リンク/アンカー巡回、全記事の画面QAは未実施。
- カタログ登録・索引再生成・台帳ID/出典/slug/集計・差分範囲・GitHub保存後の再取得は、実行結果を下欄へ記録する。

### 検査実行結果

- `python scripts/check-rule-catalog.py --write-index`：PASS。新規参照文書を登録し、索引を再生成。
- `python scripts/check-rule-catalog.py --report /tmp/field-rule-catalog-report.json`：structuralPass=true、errors=[]。140文書（mandatory 9 / conditional 99 / reference 32）。semanticReadingVerified=falseは構造検査が意味内容の精読を証明しないため。
- `python scripts/test-rule-catalog.py`：18テストPASS。
- 台帳検査：33原典URLの一意性、FK10-001〜024の一意性、R参照、実在する11slug、重点5主体各3記事、18/15・6/10/8・13/3/8の集計一致を確認。
- `git diff --check` と staged差分の同検査：PASS。変更範囲は資料・参照・カタログ・索引の5文書のみ。既存の不存在候補ファイル名3件は、検査器にリンクと誤認されない未確認slug表記へ修正。内容は保持。
- GitHub反映はhead一致を条件に行い、保存後に5文書を再取得して比較する。結果はPR本文と最終報告へ記載（自己参照コミットを避けるため本欄は保存前の実施記録）。
- 未実施：サイトのビルド・画面検査・実機検証・有料範囲・全外部リンク巡回。調査専用変更のため実施せず。GitHub CIは別途状態を確認し、手動の構造検査と混同しない。
- safe to merge: NO（依頼によりmainマージ禁止、Draft維持）。


<a id="final-research"></a>
## 第11回：最終集中調査・資料庫の利用判定（2026-11-07）

前節までの第10回記録は履歴としてそのまま保持する。本節の訂正・留保を優先して併読する。開始時の作業ブランチは `5f068abc23eaa789df5f0076b13e1bc5095c7ac5`、mainは `5e1f0a516657b5905c463cde9212293c00931dd4`。PR #1807はDraft・未マージ。mainに取り込む作業は行わない。

### 今回の集計と範囲

| 指標 | 結果 |
|---|---|
| 追加調査した掲載サイト | 8（ブログ/note 4、専門誌1、フォーラム/Reddit 2、専門Q&A 1） |
| 追加記事URL | 17（下表）。公式資料と前回URL再確認は別枠 |
| 取得主本文全体 | 11。画像・動画・添付・埋込みは未検査 |
| 一部確認 | 6（ページ途中3、検索取得本文のみ3）。精読完了に含めない |
| 新しい独立知識候補 | 10論点。証言者数ではなく既存台帳との差分 |
| 判定記録 | 16件：A2、B8、C6（Cの内訳：重複2、除外4） |
| 重点比較 | ヒライ商事3記事全体、ムラタ3記事全体、OKゆういち3記事（全体1・一部2）。専門誌は異なる署名2記事を比較 |
| 公式照合 | 5 URL：必要箇所本文3、検索取得本文のみ2。全資料を精読した意味ではない |

検索結果だけで候補発見した他URLは調査完了数へ入れない。同一企業・著者の記事は独立証言に加算しない。専門誌の異なる署名も、媒体が共通で症例の第三者再現はない。原典は自己申告であり、今回実機検証は0件。

### 追加原典と実際に読めた範囲

全行の確認日は2026-11-07。全体の定義は第10回と同じ。記事名は識別用短縮名を含む。初期推測・観測・結果は著者の報告であって調査者の実測ではない。

| ID | 発信主体・記事 | 日付 | 本文確認 | 属性 | 症状／初期推測／観測／判断／結果 |
|---|---|---|---|---|---|
| R11-01 | ヒライ商事：[ シーラーのコンベヤベルト蛇行の原因は軸受け・シャフトの摩耗でした ](https://www.hirai-machine.com/archives/8539) | 2026-08-16 | 全体 | 実務企業の修理報告 | 蛇行／当初は現地でベルト交換を想定／軸受・軸の摩耗と鉄粉／ベルト以外の支持部と分解不能リスクを評価／持帰り整備と運転確認を報告 |
| R11-02 | OKゆういち：[ 新品交換で逆に悪化するローラー劣化の罠 ](https://60you1.com/mesh-belt/) | 2026-06-28 | 全体 | 技術営業の個人ブログ・広告あり | 交換直後に片寄り／依頼側は新品不良を疑う／別新品でも再発、調整ロール硬化を観察／新旧の表面状態と周辺劣化の組合せを考察／一時的な摩擦変更で中央へ戻ったとの報告。恒久対策後の長期追跡なし |
| R11-03 | ムラタ社長ブログ：[ 時間周期で発生する振動音とモーター過負荷 ](https://murata5011.hatenablog.com/entry/2026/11/04/070000_1) | 表示2026-11-06（URLの日付と相違） | 全体 | 製袋機メーカー経営者の署名体験談 | 周期的異音／芯出しと張りを先に確認／低速でも負荷率が高い／時間周期と負荷を対応させ接触抵抗を疑う／受け板との摩擦対策後に異音と負荷が改善との報告 |
| R11-04 | 設計×現場ラボ：[ ベルトコンベヤの蛇行で2週間つぶした原因 ](https://note.com/sekkei_tech/n/nf8e6751c2681) | 2026-09-14 | 全体 | 設計20年との自己申告・note | 納入後の片寄り／プーリ平行度を疑う／取付・ジョイント・水平の差を報告／一変更ごとに結果を確認／修正後も長時間の片寄りを追ったという体験。公差・割合は独立確認なし |
| R11-05 | Stephen H. Shakeshaft / Machinery Lubrication：[ Roller Bearing Lubrication Failures Solved ](https://www.machinerylubrication.com/Read/1065/roller-bearing-lubrication) | 2007-07号 | 全体 | 保全コンサルタントの署名ケース報告 | ファン軸受の故障再発／高温と潤滑を調査／破損軸受、残留物の分析、欠落した整備履歴／熱流入と内部すきま、倉庫の仕様を合わせて検討／仕様・記録等を是正後、数年再発なしとの報告 |
| R11-06 | David Saylor / Machinery Lubrication：[ A Lesson in Bearing Lubrication ](https://www.machinerylubrication.com/Read/843/bearing-lubrication-lesson) | 2006-01号 | 全体 | 署名技術記事の故障調査報告 | モータ軸受破壊／不足または不適切な潤滑を疑う／給脂日誌はあるが指定と異なる油脂・量、漏れの処置記録／実施日時と作業仕様の適合を分ける／原因分析と教訓を提示、修理後追跡なし。編集注が混合可否の製品依存を補足 |
| R11-07 | ToshJW / PLCtalk：[ PLC Conveyor Assistance ](https://www.plctalk.net/forums/threads/plc-conveyor-assistance.128742/) | 2021-03-24 | 一部 | PLC Fiddle上の設計課題 | 接した小箱を大箱と判定する課題／実設備の故障ではない／投稿#1がシミュレータ使用を明記／経験談集計から除外／2頁目を含む結論未読 |
| R11-08 | kurt.brinkerほか / PLCtalk：[ Intermittent PLC ](https://www.plctalk.net/forums/threads/intermittent-plc.31390/) | 2007-06-11～13 | 全体 | 匿名フォーラム相談・返信の別経験 | PLCが時々再起動／UPSで改善せず／初回スキャンのカウンタで発生を記録／常時正常という観測と瞬間異常を分ける／相談者の解決報告なし。返信者の電源容量等の経験を本件の原因に移植しない |
| R11-09 | 投稿者未確定 / Reddit r/PLC：[ Intermittent line issue ](https://www.reddit.com/r/PLC/comments/zwvmdq) | 2022-12-28／追記2023-01-07 | 一部 | 匿名相談と後日報告（検索取得本文） | 時刻に偏る停止／入力・センサ不良を疑う／後日、機械ブレーキの不具合による微動と報告／信号が実際の動きを正しく拾った可能性／修理済みとの自己申告。直接open不可、全返信未読 |
| R11-10 | OKゆういち：[ グリースの種類と選び方ガイド ](https://60you1.com/grease-up/) | 2026-04-15 | 一部 | 体験風の導入を伴う一般解説・広告あり | 軸受ロックの相談／潤滑不足を疑う／給脂していなかったという導入／基油・増ちょう剤等を説明／冒頭～選定の一部のみ。故障割合の出典未確認、結末未読 |
| R11-11 | OKゆういち：[ ベアリング型式の読み方・見方 ](https://60you1.com/generalpurpose-bearing/) | 2026-07-05 | 一部 | 部品照会の体験風導入と一般解説 | 急ぎの部品依頼／片側刻印だけでは仕様が曖昧／両側刻印を確認したとの報告／末尾記号も照合／型式の導入～内径番号の途中のみ。刻印だけで全仕様を保証しない |
| R11-12 | ヒライ商事：[ 印字プリンター用センサーの改造 ](https://www.hirai-machine.com/archives/2879) | 公開2020-05-17／更新表示2024-12-07 | 全体 | 実務企業の施工報告・製品宣伝あり | 袋1枚に二度印字／初期推測の順序は未記載／透明・光沢袋の検出不安定を説明／検出イベント数と印字数を対応／交換を紹介、定量的な再発評価なし |
| R11-13 | ヒライ商事：[ 印字プリンターのモーターが動かない？ ](https://www.hirai-machine.com/archives/2856) | 公開2020-05-05／更新表示2024-12-07 | 全体 | 実務企業の過去修理報告 | 時々印字しない／最初の推測は未記載／動作確認で連結部不具合を発見との記述／駆動源と伝達先を分ける／短時間で修理との報告、測定値・再発期間なし |
| R11-14 | ムラタ社長ブログ：[ ゴムロール新規作成・換装の施工事例 ](https://murata5011.hatenablog.com/entry/2026/11/04/070000) | 表示2026-11-06（URLの日付と相違） | 全体 | メーカー署名の施工報告 | 送り寸法が安定しない／初期推測は未記載／ゴムロール摩耗と説明／既存品の再加工中停止と事前製作を比較／交換と翌日の試運転を報告。長期精度・独立評価なし |
| R11-15 | ムラタ社長ブログ：[ 標準装備の稼働時間計を活用した生産管理 ](https://murata5011.hatenablog.com/entry/2026/11/05/070000) | 2026-11-05 | 全体 | 自社機能の説明（故障経験談ではない） | 通電時間と稼働時間の区別／故障仮説なし／開始・停止の認識時点を説明／記録値の定義を揃える／紹介のみ、改善効果の実証なし |
| R11-16 | ジュンツウネット21：[ ファン軸受の異常振動 ](https://www.juntsu.co.jp/qa/qa2202.php) | 未確認 | 一部 | 専門Q&A・検索取得のみ | 軸受交換後の振動再発が検索本文にある／初期仮説・全観測・結論は未確認／直接取得タイムアウト／知識採用保留 |
| R11-17 | Machinery Lubrication（署名未確認）：[ Combating Bearing Failure ](https://www.machinerylubrication.com/Read/251/bearing-failure) | 未確認 | 一部 | 技術記事・検索取得のみ | 潤滑経路の詰まりと改修後の停止回数を検索本文で確認／調査過程・著者・条件未確認／直接取得不可／知識採用保留 |

**第三者検証**：R11-05は検査機関の残留物分析を著者が報告するが原報告書は未確認。R11-06の編集注は技術主張への補足であり症例の独立実証ではない。それ以外も独立した実機・故障解析の証明は確認できない。R11-07は実話の母数から除外、R11-15は自社機能説明、R11-16/17は採用判定保留。個別の適用範囲・安全・活用先・採否は次のFK11台帳へ結ぶ。R11-10/11はFK11-014、R11-16/17は未確認のため追加知識なし。

**選定評価**：ヒライ商事は「部品交換の依頼→周辺観察→修理範囲」の過程が3記事で比較できる。企業の営業記事なので効果保証はしない。ムラタは異音・修理計画・データ定義を横断できるが、数値の定義と長期評価が不足。OKゆういちは交換後悪化という仮説の教材性がある一方、関連記事の一般化・割合・型式断定に留保が必要で、サイト全体の推薦はしない。ShakeshaftとSaylorは保全記録の欠陥を異なる症例から比較でき、結論だけの要約では落ちる不確実性・編集注が重要だった。

### 公式照合と反証の範囲

| ID | 一次資料URL | 確認範囲・採用可能な命題 | 未確認・限界 |
|---|---|---|---|
| O11-01 | [MISUMI Vol.9-A](https://jp.misumi-ec.com/maker/misumi/mech/product/cvs/gv/useful_info/u9-a.html) | 本文の原因確認・張力注意・型式差。フレーム・支持部変形・プーリ付着など複数要因。蛇行に片寄りを含める説明 | 個別ブログの材質・硬化・摩耗原因は実証しない。機種固有の調整操作は転載しない。更新日未確認 |
| O11-02 | [NTN 機械の運転状態での点検](https://www.ntn.co.jp/japan/products/care/check/index.html) | 温度・音・振動・潤滑選定の該当節を再確認。発熱は油脂過不足・取付・すきま・荷重等。振動値は位置・使用条件で変化 | 既存F-045/047/048/049と同資料、新規ソースとして水増ししない。個別給脂量・すきま・合否温度は対象機器資料が必要。更新日未確認 |
| O11-03 | [オムロン E3S-R 定格/性能](https://www.fa.omron.co.jp/products/family/1157/specification/) | 仕様表と脚注を確認。透明体検知用でLED光源の機種が存在し、型式ごとに対象物・距離・応答時間等を指定 | R11-12で施工された型式と同一とは未確認。透明袋ならレーザーで解決という一般化は不可。更新日未確認 |
| O11-04 | [協同油脂 使用上の注意](https://www.kyodoyushi.co.jp/knowledge/grease/attention/) | 検索取得本文のみ：異物・温度・空気・異種混合への注意、混合表の記号の意味 | 直接取得502。全文確認とはしない。○を無条件の混合許可と読まない。更新日未確認 |
| O11-05 | [協同油脂 グリースのちょう度](https://www.kyodoyushi.co.jp/knowledge/grease/penetration/) | 検索取得本文のみ：硬さの物性とNLGI番号の分類 | 直接取得502。基油の粘度とちょう度を混同しない。型式選定の根拠には未使用。更新日未確認 |

### 知識・重複・除外の台帳

全件の記録日は2026-11-07。各原典R11番号は上表のURL・本文範囲・著者属性・日付を参照する。全件、実機の第三者再現は未確認。Aは一次資料で支えられる限定命題の採用検討であり、記事掲載・故障原因・作業方法の承認ではない。

#### FK11-001 蛇行修理で作業場所と周辺部品まで判断する

- 分野・用語：搬送・軸受／ガタ・鉄粉
- 原典：R11-01
- 判定：**B**／新規
- 判断の考え方・活用案：ベルト交換という依頼を、支持部の観察と現地で修理を完結できる条件へ分解する。
- 技術的裏付け：O11-01は周辺構造確認と整合。摩耗原因・修理場所の判断そのものは実証しない。
- 未確認・適用限界：軸の測定値、分解リスク評価、長期運転結果。
- 安全上の制約：現場での分解や運転中接触を勧めない。
- 対応slug：equipment-maintenance-career
- 採否理由・既存資料との重複：F-050の原因分類に対し、持帰り判断と同時点検の具体的な増分。キャリア記事では職務例に限定。

#### FK11-002 新品交換が周辺劣化を顕在化させる仮説

- 分野・用語：搬送／蛇行・片寄り
- 原典：R11-02
- 判定：**B**／新規
- 判断の考え方・活用案：新しい部品を原因と即断せず、交換前後で変わった接触条件と既存ロールの状態を分ける。
- 技術的裏付け：O11-01はプーリ表面・張力・構造条件の確認のみ。摩擦の相殺という説明は未検証。
- 未確認・適用限界：摩擦係数・硬度の実測、恒久対策、二つの新品が正常という証明。
- 安全上の制約：張力の強制増加、テープ巻きによる復旧を一般手順にしない。
- 対応slug：なし
- 採否理由・既存資料との重複：F-050と関連するが、新旧部品の組合せ比較が増分。

#### FK11-003 異音の周期と駆動負荷を同じ条件で照合する

- 分野・用語：搬送・保全／周期音・負荷率
- 原典：R11-03
- 判定：**B**／新規
- 判断の考え方・活用案：音だけで軸受を疑わず、周期・速度・負荷表示と接触部の変化を関連付ける。
- 技術的裏付け：O11-02は音・振動と運転条件の併記を支持。受け板摩擦の個別原因は未検証。
- 未確認・適用限界：負荷率の定義・正常比較値・測定系列。低速時の特定割合を異常基準にできない。
- 安全上の制約：動作中の接近・接触・潤滑追加・隙間調整を手順化しない。
- 対応slug：なし
- 採否理由・既存資料との重複：F-045/047の基準比較に対し、周期音と負荷を組み合わせた事例が増分。

#### FK11-004 蛇行の原因を複数に分け一変更ずつ評価する

- 分野・用語：搬送／平行度・ジョイント
- 原典：R11-04
- 判定：**C**／重複
- 判断の考え方・活用案：設計意図と施工結果のずれは教材候補だが、既存F-050の複数要因分類へ参照を追加するだけとする。
- 技術的裏付け：O11-01の構造確認と整合する範囲のみ。
- 未確認・適用限界：著者の公差・頻度・調整順序を一般化する根拠。
- 安全上の制約：固有公差や運転中調整は採らない。
- 対応slug：なし
- 採否理由・既存資料との重複：F-050へ統合参照。新しい独立知識には加算しない。

#### FK11-005 ワーク1個と検出イベント数を対応させる

- 分野・用語：搬送・センサ／二度打ち・チャタリング
- 原典：R11-12
- 判定：**B**／新規
- 判断の考え方・活用案：特定袋だけの印字異常を、ワーク数・検出の変化・印字動作の対応で記録する。
- 技術的裏付け：O11-03で透明体用のLED光源機種も確認。レーザーなら万能という解釈を反証。
- 未確認・適用限界：交換した型式、入力波形、速度、再発率。
- 安全上の制約：安全用検出への転用、無検証の遅延追加や信号無効化をしない。
- 対応slug：photoelectric-sensor-basic,plc-input-troubleshooting-basic
- 採否理由・既存資料との重複：F-033/034の環境要因は既存。イベント数と工程結果を対応させる説明が増分。

#### FK11-006 駆動表示と連結先の実動作は別

- 分野・用語：保全／時々印字しない
- 原典：R11-13
- 判定：**C**／重複
- 判断の考え方・活用案：連結部故障の具体例として既存台帳へ参照を付ける。一般原則は新規計上しない。
- 技術的裏付け：今回、対象プリンタの公式仕様なし。
- 未確認・適用限界：連結部の型式・測定内容。
- 安全上の制約：手で回転部を試す等の操作を補完しない。
- 対応slug：plc-io-troubleshooting-guide
- 採否理由・既存資料との重複：既存本文の出力と接続機器の区別、PB-024/026、FK10-020と重複。

#### FK11-007 予備品管理まで戻って交換仕様の変化を追う

- 分野・用語：軸受・潤滑・教育／内部すきま・予備品
- 原典：R11-05
- 判定：**A**／新規
- 判断の考え方・活用案：再発時は現在庫を正解と仮定せず、承認仕様・発注記録・実装品の差を確認するという判断候補。
- 技術的裏付け：O11-02で内部すきま過小・潤滑不適が発熱候補。Aは仕様照合の考え方に限る。
- 未確認・適用限界：過去に標準すきまへ変更された証拠は原典でも記録欠落。第三者による症例再現なし。
- 安全上の制約：C4指定・冷却停止・油脂変更を他機へ転用しない。
- 対応slug：equipment-maintenance-career
- 採否理由・既存資料との重複：F-049は原因分類。倉庫仕様と整備・教育の不整合まで遡る点が増分。詳細は専用記事候補。

#### FK11-008 給脂日誌の実施率と仕様適合を分ける

- 分野・用語：軸受・潤滑／給脂量・混合
- 原典：R11-06
- 判定：**A**／新規
- 判断の考え方・活用案：記録日時が揃っていても適合は保証されない。製品名・指定量・方式と、漏れなどの逸脱記録を併せて読む。
- 技術的裏付け：O11-02は不足だけでなく過多・不適も原因候補。O11-04は検索本文のみで補助。Aの根拠はNTN本文に限定。
- 未確認・適用限界：原典の機種、使用油脂名、量の独立実証・修理後経過。
- 安全上の制約：全機種共通の給脂量・排出まで注入する方法・漏れ封止を推奨しない。
- 対応slug：equipment-maintenance-career
- 採否理由・既存資料との重複：F-049の過多/不足に対し、実施記録と適合記録の相違が増分。

#### FK11-009 再起動回数の記録とUPS正常推定を分ける

- 分野・用語：再現しない故障／blink・first scan
- 原典：R11-08
- 判定：**B**／新規
- 判断の考え方・活用案：稀な再起動を発生記録へ変える発想。UPSがあることだけで電源系統を候補から外さない。
- 技術的裏付け：対象SLCの初回スキャン・保持条件とUPS仕様の一次資料照合は未実施。
- 未確認・適用限界：相談者の解決、カウンタ保持、RUN切替等の別要因。返信者の解決は別設備。
- 安全上の制約：診断ロジックの実装や仮設電源への切替を作業手順にしない。
- 対応slug：dc24v-power-troubleshooting-basic,plc-io-troubleshooting-guide
- 採否理由・既存資料との重複：F-032のイベント記録を、PLC再起動の観測限界へ具体化。電源容量一般論は重複。

#### FK11-010 不規則入力が機械の微動を正しく示す場合

- 分野・用語：再現しない故障／creep・ブレーキ
- 原典：R11-09
- 判定：**B**／新規
- 判断の考え方・活用案：入力が不規則でもセンサ故障と即断せず、位置・保持機構と信号の時間対応を残す。
- 技術的裏付け：当該駆動装置・ブレーキの公式照合なし。機種初期設定の主張は不採用。
- 未確認・適用限界：検索取得のみ。全返信、投稿者同一性、実機ログ、修理後追跡。
- 安全上の制約：負荷保持やブレーキ設定を変更する助言にしない。
- 対応slug：plc-input-troubleshooting-basic,plc-io-troubleshooting-guide
- 採否理由・既存資料との重複：既存PB-026の誤診一般論から、信号が真の微動を示す逆方向の仮説へ拡張。

#### FK11-011 稼働履歴の開始と終了の定義を保存する

- 分野・用語：設備保全／稼働時間・通電時間
- 原典：R11-15
- 判定：**B**／新規
- 判断の考え方・活用案：停止頻度や整備周期を比較する前に、稼働時間にどの工程状態を含めるか記録する。
- 技術的裏付け：メーカー自身の機能紹介だが、型式別取説と独立照合なし。
- 未確認・適用限界：対象機種、計数精度、計測定義の変更履歴。
- 安全上の制約：紹介されたカウント条件を他設備へ標準実装しない。
- 対応slug：equipment-maintenance-career
- 採否理由・既存資料との重複：PB-025の状態遷移とは関連するが、履歴の分母と定義の整合が増分。

#### FK11-012 部品再加工と事前製作を停止時間の観点で分ける

- 分野・用語：機械保全／巻き替え・換装
- 原典：R11-14
- 判定：**B**／新規
- 判断の考え方・活用案：交換作業だけでなく部品調達・試運転までを計画に含める。
- 技術的裏付け：対象機械の受入仕様・メーカー検証資料なし。
- 未確認・適用限界：寸法測定・交換品適合・試運転判定・長期結果。
- 安全上の制約：短期施工を品質や安全の保証としない。
- 対応slug：equipment-maintenance-career
- 採否理由・既存資料との重複：既存の予防保全一般論に対し、交換前準備と交換後評価を分離した事例が増分。

#### FK11-013 シミュレータ課題を現場故障に数えない

- 分野・用語：情報品質／PLC Fiddle
- 原典：R11-07
- 判定：**C**／除外
- 判断の考え方・活用案：公開Q&Aでも設計演習を実機の失敗として紹介しない。
- 技術的裏付け：原典#1でシミュレータと明記。
- 未確認・適用限界：実機経験は確認なし。
- 安全上の制約：演習の速度変更案を実設備へ転用しない。
- 対応slug：なし
- 採否理由・既存資料との重複：既存の架空デモ除外方針を適用した新しい除外対象。

#### FK11-014 故障割合と刻印だけによる仕様保証を採らない

- 分野・用語：情報品質／潤滑・型式
- 原典：R11-04, R11-10, R11-11
- 判定：**C**／除外
- 判断の考え方・活用案：出典不明の割合、刻印の一部だけで互換・性能を保証する解釈を除外。
- 技術的裏付け：O11-02は複数要因を列挙。割合の母集団なし。
- 未確認・適用限界：原統計、メーカー型式表、刻印規則。
- 安全上の制約：不適合部品への代替を案内しない。
- 対応slug：なし
- 採否理由・既存資料との重複：FK10-022の数値除外方針と同類。新知識に数えない。

#### FK11-015 応急処置を汎用復旧策へ昇格させない

- 分野・用語：安全／張力・冷却・電源・ブレーキ
- 原典：R11-02, R11-05, R11-08, R11-09
- 判定：**C**／除外
- 判断の考え方・活用案：原典の応急処置や機種設定を、読者が再現する手順として採用しない。
- 技術的裏付け：設備固有の安全設計・承認資料なし。
- 未確認・適用限界：機械強度、蓄積エネルギー、保護機能への影響。
- 安全上の制約：無理な張力、冷却停止、仮設電源、負荷保持の変更を具体操作化しない。
- 対応slug：なし
- 採否理由・既存資料との重複：FK10-017/018/023/024と共通の安全境界。新しい対象だけ記録。

#### FK11-016 増ちょう剤の名前だけで混合可否を断定しない

- 分野・用語：潤滑／混合適合
- 原典：R11-06
- 判定：**C**／除外
- 判断の考え方・活用案：本文の包括的な不適合表現を、末尾の編集注を落として引用しない。製品ごとの確認が必要。
- 技術的裏付け：原典編集注は製品依存を明記。O11-04も混合回避と性状変化を示す検索本文のみ確認。
- 未確認・適用限界：現行製品同士の適合試験・メーカー承認。
- 安全上の制約：新旧油脂の混合や置換方法を推奨しない。
- 対応slug：なし
- 採否理由・既存資料との重複：新しい反証記録。給脂記録の候補FK11-008とは分離。

### 訂正・再検証履歴（旧記録は消さない）

| 対象 | 今回の確認・現行の扱い |
|---|---|
| FK10-009/015/016 | 前回Bかつ重複だった3件。今回依頼の「重複はC」に合わせ、**再利用時はC（重複）**を優先する。技術内容が誤りと判定した意味ではない。旧集計は履歴として保持 |
| R21 / FK10-016 | 今回も直接取得404。前回の全体確認履歴18という値は変更せず、現在再取得できる記事と混同しない。原典再確認まで掲載に使わない |
| FK10-002/005/007/008/012/013 | 前回A6件の限定命題・O台帳・未確認事項を再点検。今回各メーカーURLの全再取得は未実施。A維持は前回確認範囲に限定し、新たな公式確認日を付け替えない |
| F-045/047/048/049 | NTN本文を再確認。音・温度だけの断定、共通温度閾値、一般給脂量の根拠にはしない |
| F-050 | MISUMIの別ページで原因分類と型式差を確認。ベルトの種類・駆動方式を問わない調整方向の一般化はしない |
| PB-022/023 | プログラム・設定・保持データを分ける既存論点を保持。KV固有の保存/転送範囲は未解決。今回新規計上しない |
| PB-024/025/026/027と第8回 | 同URL・同じ論点の再読である既存注記を維持。通算の独立知識に再加算しない |
| F群・PB群のA表記 | 過去の「有望な教育構成」「概念候補」は、今回の一次資料照合済み命題と同じ強度ではない。Aという文字だけで横断採用せず、命題・根拠・訂正を再判定する |
| 第10回のReddit未実施記述 | 第10回時点の履歴。今回はR11-09を部分確認したが全返信読了ではない |

第10回＋第11回のURL集合は50件（今回17は前回33と重複なし）。読了履歴は全体29・一部21。ただしR21は現在404。知識記録は40件、**現行優先判定はA8/B15/C17**。独立した追加論点は23（前回13＋今回10）。これはF/PB等の第1～9回を完全に重複排除した全資料庫の総数ではない。初期台帳にはIDなし・同URL再読・教育構成判定が混在するため、通算の独立知識総数は未確定とする。

### slug・症状から探す横断入口

今回の既存HTML照合は開始commitの主本文をテキスト化して実施。下表6slugの本文を確認し、画像・本番レンダリングの評価はしていない。前回11slugと合わせても全記事監査ではない。

| slug / 分野 | 既存本文との照合 | 参照ID・症状 | 再利用判断 |
|---|---|---|---|
| photoelectric-sensor-basic | 透明体・光沢・汚れ・光軸・PLC入力との区別は説明済み | FK11-005、F-033/034/035：二度打ち、チャタリング | ワーク数と検出回数の関係だけ増分候補。型式選定はB |
| plc-input-troubleshooting-basic | LED/モニタ/実信号と、たまに入る原因を説明済み | FK11-005/010、PB-026：不規則入力、微動 | センサが誤っているという仮説以外を示す候補。原典の全体再確認が必要 |
| dc24v-power-troubleshooting-basic | 同時動作・突入・末端電圧を説明済み | FK11-009、F-032：再起動、UPS | 電源容量の一般説明は追加不要。記録方法の限界を補足候補にする |
| plc-io-troubleshooting-guide | 入力・内部・出力・接続機器の分離を説明済み | FK11-006/009/010、PB-024/026、FK10-020 | 006は重複C。原理の反復より、時系列の観測と仮説の違いを検討 |
| three-phase-induction-motor-basic | 回転磁界・すべり・銘板が主題 | FK11-003/007/008：摩擦、軸受発熱、給脂 | 詳細診断を入れると主題が広がるため今回は対応候補に採用しない |
| equipment-maintenance-career | 点検・予防・故障・再発防止、履歴・予備品管理を説明済み | FK11-001/007/008/011/012：持帰り、予備品、給脂日誌、稼働時間、換装 | 職務・教育の短い例に限る。詳細技術は別テーマとして保留 |
| 搬送・軸受・潤滑の専用記事 | 適切な専用slugは今回の記事一覧・主題確認で見つからず | FK11-001～004/007/008/012、F-045～050 | 存在しないslugや公開停止ページへの誘導を作らない。将来企画時に再探索 |
| 工具・校正・空圧・油圧・盤・インバータ | 前回の本文照合と索引を引き継ぐ | FK10-001～014、PB-022/023、F-051～059 | 追加候補を水増しせず、型式・条件の未解決事項を維持 |

### 資料庫の完成度と一区切りの判断

| 評価軸 | 評価と限界 |
|---|---|
| 網羅性 | 優先3分野に複数の独立した発信元の体験・相談が揃った。搬送はヒライ・ゆういち・ムラタ・note、軸受はヒライ・Shakeshaft・Saylor、断続故障はヒライ・PLCtalk・Reddit。Redditは部分確認、PLCtalkは元相談未解決。トップチェーン・カーブ・ローラー搬送の実話は不足 |
| 独自性 | メーカー一般説明に、交換後悪化、作業場所、予備品仕様、記録内容、計数定義という判断材料を追加。ブログの文章・図版を転載せず独自要約に限定 |
| 信頼性 | 自己申告、観測、仮説、結果、公式で支える命題を分離。実機の第三者再現は0。Bと取得不可を残し、全件検証済みとはしない |
| 再利用性 | 旧F/PB・FK10を保持し、FK11から原典、公式、slug・症状・訂正へ辿れる。初期台帳まで含む一意な総数は未確定で、記事採用時の重複再点検が必要 |
| 安全性 | 固有公差・割合・給脂量・冷却停止・仮設電源・ブレーキ設定等の転用を除外。型式の安全資料がない操作は掲載不可 |

**判断：今回の横断的な集中収集は一区切りにしてよい。資料庫は記事刷新の候補抽出に使える状態であり、掲載原稿として完成した状態ではない。** 一般的なPLC切り分け、蛇行の原因列挙、温度だけで断定しない注意の追加収集は重複が多く、新規価値が小さい。以後は実際に選んだ記事の命題単位でBを検証する。

未完了として残す事項：トップチェーン/ローラー/カーブ搬送の移載・転倒・上流下流のタイミング、対象機器の給脂量と密封仕様、空圧・油圧の型式別条件、KV等の保持データ、圧着の個別工具方向と品質基準、計測器の校正条件、インバータ交換時の全パラメータ、盤内保守空間の型式値。今回、これらの追加一次資料照合は未実施。専門Q&Aと検索のみ2資料は本文取得からやり直す。R11-09の全返信も再確認が必要。

### 次のチャットで使う手順

1. 最新main・PRの採用状態とルール入口を読み、対象slugを決める。日付ガード・公開停止・検索データ事前確認は記事刷新の時点で実施する。
2. 本ノートのslug表と用語で検索し、旧F/PB、FK10、FK11および訂正履歴を一緒に読む。
3. 原典の該当本文と型式別公式資料を再取得する。Aでも範囲外の数値・操作へ拡張しない。Bは裏付けが揃うまで掲載しない。Cは原則見送る。
4. 現行本文との増分があるものだけ、対象slugの参照メモにID・出典・確認日・命題・適用条件・最終採否を記録する。
5. その後に別案件として記事編集・技術検査・通常のPreview承認へ進む。このPRから記事を自動変更・公開しない。

### 検査の範囲

実施結果は保存コミットのPR本文に記録する。ローカル構造検査・回帰検査、旧資料のbyte保持、ID・URL・判定件数、slug実在、索引リンク、変更範囲を確認する。保存後はGitHubから変更ファイルを再取得して内容一致とDraft・未マージを確認する。

未実施：本番HTML生成、全記事表示・画像・SEO回帰、実機検証、外部資料全リンクの網羅再確認、B全件解消、独立した別モデル/技術者のレビュー。今回の文書追記は公開表示を変えないため、全サイトブラウザ検査は実行しない。`safe to merge: NO`（管理者指定によりDraft維持・mainへのマージ禁止）。

### 今回のルール適用記録

確認日2026-11-07、対象は冒頭の開始commit、catalog version 1。作業は調査資料と参照導線の追記のみ。条件付き99件の存在・適用条件をcatalogで確認した。以下はパス別の適用判断であり、対象外文書の読了を意味しない。「全ルール確認済み」とは報告しない。新規Markdownは追加せず、既存登録済み3文書を更新する。

参照確認の共通境界：資料庫・用語・既存記事の関連本文を確認し、外部原典の取得範囲はR/O台帳に限定する。記事制作、画像、公開、管理画面、実機制御、検索データ取得、別AI運用は今回行わないため、その実行手順・設定の再帰確認は対象外。未確認の型式資料はBとして残す。既存conflictsと今回変更に直接関係する未解決矛盾は認められなかった。

| 文書 | 適用判断・理由 | 内容確認 | 参照先・残作業 |
|---|---|---|---|
| `.github/article-components/end/INTEGRATION.md` | 対象外：登録条件「採用済み記事部品の編集・統合・検査・公開経路を扱う。初版採用記録と現在の移行状態を区別する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `.github/article-components/sidebar/INTEGRATION.md` | 対象外：登録条件「採用済み記事部品の編集・統合・検査・公開経路を扱う。初版採用記録と現在の移行状態を区別する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `AGENTS.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/additional-page-shells.md` | 対象外：登録条件「トップ・相談・キャリア入口の共通枠、生成・比較・公開・採用基準を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/adopted-image-github-placement-rule.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/agent-runbook.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/agents/article-candidate-agent.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/agents/article-image-generator-agent.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/agents/article-orchestrator.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/agents/article-writer-agent.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/agents/github-link-agent.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-artifact-broker.md` | 対象外：登録条件「旧artifact転送経路を参照・変更・再利用しようとする場合。使用禁止・再利用条件を確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-artifact-writer.md` | 対象外：登録条件「旧artifact転送経路を参照・変更・再利用しようとする場合。使用禁止・再利用条件を確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-chibi-motion-rules.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-dashboard-v0.1.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-discussion-v0.1.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-image-quality-high.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-master-rules.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/ai-editorial-ogp-autonomous-gate.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-preview-auto-revise.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-preview-probe-content-validation.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-project-status.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/ai-editorial-stall-recovery.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-editorial-weekly-routine.md` | 対象外：登録条件「AI編集部の再評価・保守・再開判断、または通常チャットで曜日の役割を依頼された場合。必ず運用状態文書を先に読み、自動再開しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-fallback-attendance-v0.1.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-governance-v1-migration.md` | 対象外：登録条件「AI編集部の再評価・保守・再開判断、または通常チャットで曜日の役割を依頼された場合。必ず運用状態文書を先に読み、自動再開しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/ai-governance.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/ai-search-citation-rules.md` | 制作手順は対象外。採用境界・既存説明の参考 | 読了 | 今回の記事編集・公開・方針変更なし |
| `docs/ai-weekly-operation.md` | 対象外：登録条件「AI編集部の再評価・保守・再開判断、または通常チャットで曜日の役割を依頼された場合。必ず運用状態文書を先に読み、自動再開しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-audit-entrypoint.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-backlog.md` | 対象外：登録条件「新規記事候補や英語展開、既存候補との重複・公開済み状態を確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-components-integration.md` | 対象外：登録条件「採用済み記事部品の編集・統合・検査・公開経路を扱う。初版採用記録と現在の移行状態を区別する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-editing-playbook.md` | 制作手順は対象外。採用境界・既存説明の参考 | 読了 | 今回の記事編集・公開・方針変更なし |
| `docs/article-feedback-rules.md` | 対象外：登録条件「評価カード・投票処理・記事slug・集計・評価の配置を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-hero-templates.md` | 対象外：登録条件「記事ヒーローの共通枠・固有内容抽出・CSS・生成・比較検査・対象登録を扱う。プレビュー段階と公開承認を区別する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-refresh-log.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-search-data-precheck-override.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-type-templates.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-update-date-guard.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-workflow-v2-migration.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/article-workflow.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/chibi-production-integration.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/cloudflare-preview-builder-finalization.md` | 対象外：登録条件「Preview環境・生成・公開・公開通知を扱う。サービスの現行接続を別途実証し、旧サービス固定記述を実装済みと扱わない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/cloudflare-preview-migration.md` | 対象外：登録条件「Preview環境・生成・公開・公開通知を扱う。サービスの現行接続を別途実証し、旧サービス固定記述を実装済みと扱わない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/codex-update-rules.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/comic-character-sheet.md` | 対象外：登録条件「四コマ漫画・SNS漫画で先輩/後輩キャラクターを制作・更新・監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/comic-production-checklist.md` | 対象外：登録条件「四コマ漫画・SNS漫画の台本、画像生成、技術レビュー、採用、投稿準備を行う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/comic-style-guide.md` | 対象外：登録条件「四コマ漫画・SNS漫画の世界観、絵柄、構成、CTA、シリーズ統一を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/dashboard-progress-status-v066.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/decisions/README.md` | 制作手順は対象外。採用境界・既存説明の参考 | 読了 | 今回の記事編集・公開・方針変更なし |
| `docs/denkicontrol-site-strategy.md` | 適用：既存資料保持・記録・用語 | 読了 | 既存台帳・関連参照メモを確認。外部根拠は台帳の留保を優先 |
| `docs/denkicontrol-strategy-whitepaper.md` | 対象外：登録条件「サイト方針、企画、読者対象、収益化、言語展開を判断する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/editorial-department-status.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/en-article-backlog.md` | 対象外：登録条件「新規記事候補や英語展開、既存候補との重複・公開済み状態を確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/existing-article-improvement-backlog.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/external-challenger.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/fa-knowledge-plan.md` | 対象外：登録条件「サイト方針、企画、読者対象、収益化、言語展開を判断する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/image-generation-rules-v2-migration.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/image-generation-rules.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/image-quality-gate.md` | 対象外：登録条件「画像の制作・採用・配置・品質審査・キャラクター利用を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/integrations/online-estimate-sheet-setup.md` | 対象外：登録条件「管理画面から案件別の見積Google Sheetを作成・更新する連携、Apps Script、Cloudflare Worker設定を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/internal-reachability-audit-method-review.md` | 対象外：登録条件「内部リンク到達性・言語切替の監査方法を使う。旧監査の件数は現在値として流用しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/language-menu-audit-method-review.md` | 対象外：登録条件「内部リンク到達性・言語切替の監査方法を使う。旧監査の件数は現在値として流用しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/legacy-article-refresh-template.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/multi-ai-orchestrator-v0.1.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/multi-ai-runtime-v0.1.md` | 対象外：登録条件「停止中のAI編集部の当該機能を明示依頼に基づき保守・再評価する場合。存在は再開許可を意味しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/new-article-checklist-v2-migration.md` | 対象外：登録条件「記事の企画・制作・更新・導線整備。個別依頼に該当する工程を判定し、本文の優先順位・限定例外を適用する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/new-article-checklist.md` | 新規制作は対象外。依頼指定の確認文書 | 一部のみ（冒頭の採用・禁止範囲等） | 記事制作時には全文と制作参照先を再確認 |
| `docs/plc-ladder-editing-rules.md` | 対象外：登録条件「PLCラダー、改造見積、設備運転仕様、現地I/O資料を作成・編集する。Web記事の構造だけの作業には通常該当しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/plc-templates/estimate-template.md` | 対象外：登録条件「PLCラダー、改造見積、設備運転仕様、現地I/O資料を作成・編集する。Web記事の構造だけの作業には通常該当しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/plc-templates/io-removal-checklist-template.md` | 対象外：登録条件「PLCラダー、改造見積、設備運転仕様、現地I/O資料を作成・編集する。Web記事の構造だけの作業には通常該当しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/plc-templates/online-consultation-estimate-template.md` | 対象外：登録条件「GX Works2オンライン相談などWeb経由の初回取引で見積書を作成・編集する。標準の現地工事見積には通常適用しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/plc-templates/operation-spec-template.md` | 対象外：登録条件「PLCラダー、改造見積、設備運転仕様、現地I/O資料を作成・編集する。Web記事の構造だけの作業には通常該当しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/plc-templates/README.md` | 対象外：登録条件「PLCラダー、改造見積、設備運転仕様、現地I/O資料を作成・編集する。Web記事の構造だけの作業には通常該当しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/popular-articles-maintenance.md` | 対象外：登録条件「人気記事のランキング・週次更新を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/post-approval-publish-pipeline.md` | 対象外：登録条件「Preview環境・生成・公開・公開通知を扱う。サービスの現行接続を別途実証し、旧サービス固定記述を実装済みと扱わない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/preview-environment.md` | 対象外：登録条件「Preview環境・生成・公開・公開通知を扱う。サービスの現行接続を別途実証し、旧サービス固定記述を実装済みと扱わない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/air-cylinder-troubleshooting-basic.md` | 対象外：登録条件「articles/air-cylinder-troubleshooting-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/area-sensor-basic.md` | 対象外：登録条件「articles/area-sensor-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/earth-leakage-breaker-basic.md` | 対象外：登録条件「articles/earth-leakage-breaker-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/load-cell-basic.md` | 対象外：登録条件「articles/load-cell-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/magnetic-switch-basic.md` | 対象外：登録条件「articles/magnetic-switch-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/no-nc-basic.md` | 対象外：登録条件「articles/no-nc-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/npn-pnp-basic.md` | 対象外：登録条件「articles/npn-pnp-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/plc-basic.md` | 制作手順は対象外。採用境界・既存説明の参考 | 読了 | 今回の記事編集・公開・方針変更なし |
| `docs/reference-notes/README.md` | 適用：既存資料保持・記録・用語 | 読了 | 既存台帳・関連参照メモを確認。外部根拠は台帳の留保を優先 |
| `docs/reference-notes/reed-switch-basic.md` | 対象外：登録条件「articles/reed-switch-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/safety-control-basic.md` | 対象外：登録条件「articles/safety-control-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/self-hold-circuit.md` | 対象外：登録条件「articles/self-hold-circuit.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/sensor-basic.md` | 制作手順は対象外。採用境界・既存説明の参考 | 読了 | 今回の記事編集・公開・方針変更なし |
| `docs/reference-notes/servo-motor-basic.md` | 対象外：登録条件「articles/servo-motor-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/solenoid-valve-troubleshooting-basic.md` | 対象外：登録条件「articles/solenoid-valve-troubleshooting-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/start-stop-circuit-basic.md` | 対象外：登録条件「articles/start-stop-circuit-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/sto-basic.md` | 対象外：登録条件「articles/sto-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/reference-notes/while-pressed-circuit-basic.md` | 対象外：登録条件「articles/while-pressed-circuit-basic.html の技術内容・画像・公式資料・用語を更新または監査する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/rule-alignment-v1.md` | 対象外：登録条件「AI編集部の再評価・保守・再開判断、または通常チャットで曜日の役割を依頼された場合。必ず運用状態文書を先に読み、自動再開しない。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/rules/conflicts.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/rules/index.md` | 適用：全作業共通 | 一部のみ（長い一覧の表示省略あり。全条件はcatalogで別途確認） | 上記共通境界。公開・再開承認に拡張しない |
| `docs/rules/README.md` | 適用：全作業共通 | 読了 | 上記共通境界。公開・再開承認に拡張しない |
| `docs/search-console-content-improvement-log.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/search-data-acquisition-rules.md` | 対象外：登録条件「検索データ取得・保存・認証・検索に基づく企画改善を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/search-data-implementation-status.md` | 対象外：登録条件「検索データ取得・保存・認証・検索に基づく企画改善を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/search-data-oauth-setup.md` | 対象外：登録条件「検索データ取得・保存・認証・検索に基づく企画改善を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/site-shell-implementation.md` | 対象外：登録条件「採用済み記事部品の編集・統合・検査・公開経路を扱う。初版採用記録と現在の移行状態を区別する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/site-template-migration-status.md` | 対象外：登録条件「サイト構造・レイアウト・共通部品・記事制作・生成方式・移行状況を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/site-template-policy.md` | 対象外：登録条件「サイト構造・レイアウト・共通部品・記事制作・生成方式・移行状況を扱う。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |
| `docs/terminology/README.md` | 適用：既存資料保持・記録・用語 | 読了 | 既存台帳・関連参照メモを確認。外部根拠は台帳の留保を優先 |
| `docs/tool-article-improvement-template.md` | 対象外：登録条件「既存記事の監査・改善候補選定・内容更新・検索意図・SEOを扱う。日付ガードを先に確認する。」に該当する変更・実行をしない | 本文未読（条件確認） | 今回は参照不要。対象作業の開始時に確認 |

補助実装は `docs/rules/catalog.json`、`.github/workflows/rule-catalog.yml`、`scripts/check-rule-catalog.py`、`scripts/test-rule-catalog.py` の検査対象・実行条件を確認。checkerは参照抽出・解決・一覧生成箇所、回帰スクリプトはケース定義の一部を読んだ。全実装のコードレビューではない。構造検査の成功と内容読了を区別する。
