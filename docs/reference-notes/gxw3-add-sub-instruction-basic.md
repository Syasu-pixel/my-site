# GX Works3 ADD・SUBの根拠メモ（日本語既存記事の非公開プレビュー候補）
確認日：2026-11-30（JST）

- 現行編集元 `articles/gxw3-add-sub-instruction-basic.html` の main blob `41897bb751835c9647443d6099c1361118dc026a` は確認済みローカル元と一致。本番URLのH1・主要本文をWeb取得で照合。未確認の配信バイト同一性を主張しない。
- GitHubの統合更新台帳・改善バックログに同一slugの実質刷新記録なし。取得履歴で直近は2026-10-22の全体フッター生成と2026-09-19の共通広告開示。対応PRは初回記事 #656、公開導線 #659、英語ルーティング #1097。先行5候補・別記事の比較命令/MOVとは別URL。市場検索や検索クローラー結果はサイト固有実績ではない。確定版のGoogle/Bingの有無・期間は統合担当の検索メモを参照。
- [三菱電機 FAM-D-0102-A（日本語）](https://www.mitsubishielectric.co.jp/fa/document/technews/mxc/fam-d-0102/famd0102a.pdf#page=12) p.12 算術演算命令のFX5U欄：ADD/ADDPはBIN16ビット加算、SUB/SUBPは同減算。MX-F列やS/Tの命令をFX5用ラダーの根拠にしない。
- [三菱電機 FA eラーニングのパルス用語解説（日本語）](https://www.mitsubishielectric.co.jp/fa/ssl/learn/el/eln/course/term/contents/term_0002/0135.html)：末尾Pのパルス化命令は条件成立に対して1回。図は最初の条件OFF、周期実行、分岐・割込・別の格納先書込みなしに限定。初期ONや特殊なプログラム構成に一般化しない。
- [三菱電機の日本語マニュアル一覧](https://www.mitsubishielectric.co.jp/fa/download/search.page?kisyu=%2Fplcf&mode=manual)：2026-10版 FX5命令／汎用FUN／汎用FB編 JY997D54701-AC と対象CPUを確認。PDF本文にFAメンバーズログインが必要。アクセスしていないページ番号を日本語版のものとして記載していない。
- [同版の公開英語PDF JY997D55801-AC](https://dl.mitsubishielectric.com/dl/fa/document/manual/plcf/jy997d55801/jy997d55801ac.pdf)：印刷ページ216–217（ADD/ADDP）、222–223（SUB/SUBP）、算術演算索引p.58。3オペランドの順序、符号付き16ビットの範囲と、符号なし等との区別の補足資料。
- 数値例は当サイト作成。FX5実機・GX Works3実動作のキャプチャではない。入力条件を先にOFFとした6スキャンの各終了時の値は、10からのADD=10,11,12,13,13,14、同条件で別Dに対するADDP=10,11,11,11,11,12。SVGへ埋め込み、HTMLのaltに同じ情報を保持。実機に値を書き込む作業は対象外。
- 現行の先輩・後輩アバター、Hero、OGPは非ちびキャラを目視で確認。候補本文から旧技術説明画像を外し、元画像ファイルは削除しない。先輩・後輩を登場させる場合の画像は統合担当の共通キャラの差替え後に最終確認する。
