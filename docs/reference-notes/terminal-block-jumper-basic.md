# terminal-block-jumper-basic 公式参照メモ

2026年12月14日（JST）確認。日本語版の改稿案。承認・公開前。

## 型式別の資料と確認範囲

- [オムロン：プッシュインPlusの渡り配線](https://faq.fa.omron.co.jp/tech/s/article/faq05534)：機種ごとの挿入口と短絡バーの違い。
- [東洋技研：ショートバーの形状（PDF）](https://www.togi.co.jp/pdf_file/terminalblock/series/DIN35-Shortbar.pdf)：Y形と適合シリーズ。
- [東洋技研：PCRYシリーズ（PDF・5ページ）](https://www.togi.co.jp/pdf_file/PCRY-Series.pdf#page=5)：ショートバーとコモンバーを併記した例。
- [東洋技研：JT-20](https://www.togi.co.jp/product/terminalblock/501/)：端子ねじとショートバーの接続位置。
- [フエニックス・コンタクト：FBS 1/3/5-8（英語）](https://www.phoenixcontact.com/en-us/products/jumper-fbs-135-8-3032389)：5位置のうち1・3・5にピンがあることと、使用する端子台で電流値が変わる旨の注記。
- [WAGO：レール取付端子台の使用例（英語）](https://www.wago.com/global/industries/building-technology/electrical-installers/helpful-tips/application-tips-rail-mount-terminal-blocks)：隣接する端子を連続してつなぐ例と、差し込み式ジャンパーバーの例。
- [三和電気計器：PM11取扱説明書（PDF・5-4）](https://www.sanwa-meter.co.jp/japan/pdf/manual/digital_multimeters/PM11_JP.pdf)：導通チェック時の電圧入力禁止とブザーの動作条件。

## 説明と図の適用範囲

- 「渡り」は役割、ジャンパー線は電線で橋渡しする例。メーカーによっては金属部品にもジャンパーの名称を使う。一般名称だけで部品を指定しない。PCRYは呼称の例で、他型式の端子台への互換性や共締め可否を示す資料ではない。
- 位置の比較は他の接続を省いた無通電の模式図。飛び越しはFBS 1/3/5-8のピン配置、連続は5か所すべてに接する別の構成例で、同じ部品を加工・切替できるとの説明ではない。端子台の番号・実物の施工図ではない。
- 入口側の負荷、電圧と電源系統の相違、導通音の別経路は回路に基づく説明。個人の作業事例としては扱わない。無電圧の確認と導通チェックを区別する。
- 現場知識資料庫・定期調査の照合では、本記事にそのまま採用できる直接事例なし。関連する[日本電気制御機器工業会の接続方式の資料](https://www.neca.or.jp/wiringincontrolpanel/)は、方式と器具の組み合わせの確認に限定。共締め可否の一般化の根拠としない。
- 原画のうちヒーロー・Y形と専用部品の比較図を維持。極の数・番号や相別識別の誤読につながる旧図は不採用。変更後の目視・共通ひな形の確認と正式な公開判断は別工程。
