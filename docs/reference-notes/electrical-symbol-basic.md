# electrical-symbol-basic 公式参照メモ

## 参照した公式元
- 三菱電機 [MS-Tシリーズ総合カタログ PDF 55ページ目](https://dl.mitsubishielectric.co.jp/dl/fa/document/catalog/lvsw/l02027/MS-TseriesG.pdf#page=55) の「S-T10(BC) — 非可逆式」「接続構成図」：[形名 S-T10 製品仕様](https://www.mitsubishielectric.co.jp/fa/products/faspec/detail.page?formNm=CONTACTOR_S-T10_4389&kisyu=%2Flvsw&popup=1)と照合。コイル A1・A2、標準1aの補助aは13・14、特殊1bの補助bは21・22。標準の1aと特殊の1bを同時内蔵と扱わない。型式・装着ユニットが異なる場合は当該仕様を確認する。
- オムロン [MY2 AC110/120 製品資料 05「端子配置/内部接続」](https://www.fa.omron.co.jp/product/item/MY2_AC110_120/ja/pdf/#page=5)：13・14はコイル両端。図版・本文では端子の物理位置・実配線・交流電圧の選定を扱わない。
- オムロン [一般リレー 用語解説「接点部」](https://www.fa.omron.co.jp/guide/technicalguide/36/67/)：a・b・c接点、カタログ表記とJIS表記の併記。図は理解用の断片であり、適用規格の網羅・図法規格完全準拠を主張しない。
- 補助確認：富士電機機器制御 [電磁接触器の端子番号 FAQ 5476](https://faq-fa.fujielectric.co.jp/faq/show/5476?category_id=444&site_domain=default) は当社機器の補助a 13・14／補助b 21・22の例。全リレーの共通規則にはしない。

## 確認日
- 2026-12-01（JST）。最終内容更新日表示は採用・公開工程で公開担当が確定。

## 記事で使う範囲
- 図記号（要素の働き）／機器の識別記号（図面でのどの機器か）／端子番号（その機器のどこか）を区別する。MC1とMC2は学習用の仮の機器タグ、S-T10はメーカー型式。線番・ページ位置参照は別。
- 同じ表示の読み違いを防ぐ教材例：S-T10の補助aとMY2 AC110/120のコイルを同じ端子番号で比較する。数字から機器型式や機能を推定するのではなく、図面・機器リスト・個別仕様を順に照合する。
- 既設設備の工事・測定手順は追加しない。本文の既存安全枠を維持。

## 断定しない範囲
- MC1の付番法、13・14やA1・A2の全機種共通、端子方向と取付位置、励磁状態や機器の安全機能の保証、正式規格の転載。
- 個別の現場体験談なし。対象を特定できる現場台帳出典は採用せず、実在メーカー仕様に基づく図面照合例として明示。

## 画像ルール
- 新規本文2枚は模式図。開いているa接点の間隙と、離れたコイルの両端を配線しない。メーカーのロゴや端子の実機写真は使用しない。
- 機器コード、端子番号、接点／コイルを文字と形の両方で区別。色だけに依存しない。先輩・後輩は既定のテンプレート。

## 追加の再点検
- 三菱電機 [標準・特殊の補助接点仕様表](https://dl.mitsubishielectric.co.jp/dl/fa/document/catalog/lvsw/l02031/L%28NA%2902031-K_19B.pdf#page=78) の「1a(1b)」は標準1a／特殊1bの別仕様。[接続構成図](https://dl.mitsubishielectric.co.jp/dl/fa/document/catalog/lvsw/l02027/MS-TseriesG.pdf#page=55)と照合。
- 三菱電機 [MELSEC iQ-Rラダー回路記号](https://dl.mitsubishielectric.co.jp/dl/fa/members/document/manual/plc/sh081225/sh081225r.pdf#page=47)：a／bはデバイス状態の論理条件。実配線の接点・端子番号、ON表示と現物動作の区別を明記。
- 旧2図は元図を目視で点検。どちらも開いたa接点と端子14側がつながっておらず、MY2コイル13・14の対照も正しいため保持し、標準1aの限定を代替テキスト・キャプションに明記。旧記事のOGP/Heroは本文改稿対象外。
- 追加SVGは、非励磁・復帰時の標準1aのS-T10を借りた二つの記号断片。MC1は仮の機器識別。二つの行を接続せず、端子の配置や配線、実際の通電・動作を表さない。