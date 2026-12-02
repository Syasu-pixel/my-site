# gx-works3-device-monitor-basic 公式参照メモ

## 参照した公式元・資料
- 三菱電機 [PID制御テクニックガイド](https://www.mitsubishielectric.co.jp/fa/document/techlib/plcr/l0810008/l0810008a.pdf) 第2.10節（p.42–44）：オンラインから開く一括モニタ、現在値表示の10進・16進、Dデバイスの参照例。PID設定は本稿に含めない。
- 三菱電機 [GX Works3 オペレーティングマニュアル公式一覧](https://www.mitsubishielectric.co.jp/fa/download/search.page?kisyu=%2Fplceng&mode=manual&q=SH-081214)：SH-081214、2026-10 登録改定 Ver.AU の存在と機種・ソフト版ごとの確認先。個別操作の根拠は上記ガイドの該当節。
- 三菱電機 [FAQ No.38727](https://fa-faq.mitsubishielectric.co.jp/faq/show/38727?site_domain=default)：FX5U、FX5UC、FX5UJでは、ラダーのバッファメモリ表示条件が一括モニタと異なる場合がある。表示オプションの変更手順は掲載しない。
- 三菱電機 [MELSEC iQ-F FX5ユーザーズマニュアル（応用編）](https://dl.mitsubishielectric.co.jp/dl/fa/members/document/manual/plcf/jy997d54301/jy997d54301ad.pdf) JY997D54301AD、デバイスの章：X/Y/M/Dの分類とDの1ワード16ビット。記号の意味、2ワードを読むときの幅の区別に用いる。現行版、機種、対象ユニット個別の番地は実設備の資料で確認する。
- 三菱電機 [FX5-4AD製品資料](https://www.mitsubishielectric.co.jp/fa/document/nproduct/plcf/l08519/l08591-c.pdf)：アナログ入力ユニットが生の変換値を持つことの製品例。本文で具体的な数値、番地、設定手順は断定しない。

## 確認日
- 2026-11-30 JST

## 範囲と判断
- 製品：GX Works3 と MELSEC iQ-F FX5を例にした読取専用の確認。強制、書込み、運転、設備アクセスは含めない。
- 100（10進）と0064（16進）の比較は教材例で、観察対象・時点・ビット幅が共通という条件を付けた。表示用Dとユニットの格納値は同じとは限らない。
- 既存の検索順序と関連記事は維持。ラダー全体のモニタの記事とは、番号を指定して状態および値の解釈を絞る用途で区別。現場ナレッジ PB-012 は隣接記事で扱う物理的な停止理由の一般論と重複するため、本稿への一次体験としての転用なし。
- 基本画面を確認後すぐ辿り着ける公開本文の説明、表示形式の数値例、バッファメモリの対象確認に限って加筆。検索実績の数値、エクスポート、運用上の秘密は本文・公開ログに入れない。
- 現行のHero/OGP、先輩・新人の会話、既存の本文概念図3枚を保全。表示の見当をつける手順と数値例は実機の画面や操作の再現ではなくHTMLテキストにした。
