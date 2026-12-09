# GX Works3 強制ON／OFF：公式資料と編集根拠

- 記事：gx-works3-force-on-off-basic
- メーカー：三菱電機。資料確認日：2026-12-01（JST）
- [FAQ 44288：外部入出力の強制ON/OFF機能について](https://fa-faq.mitsubishielectric.co.jp/faq/show/44288?site_domain=default)：GX Works3からの外部入出力X／Y、FX5U／FX5UC Ver.1.300以降・FX5UJ Ver.1.060以降・FX5S Ver.1.020以降。本文ではFX5U／FX5UCのみ例示。
- [三菱電機FA GX Works3 国内マニュアル一覧](https://www.mitsubishielectric.co.jp/fa/download/search.do?mode=keymanual&q=GX+Works3)：GX Works3 オペレーティングマニュアル。型式、版、入力・出力機能を照合するための入口。索引は公開、PDF取得は会員条件がある。
- [MELSEC iQ-F FX5ユーザーズマニュアル（応用編） JY997D54301-AB 第17章](https://dl.mitsubishielectric.co.jp/dl/fa/members/document/manual/plcf/jy997d54301/jy997d54301ab.pdf#page=144)：通常のモニタと登録する機能を別扱いにする根拠。現在版に全機種が同じ挙動を持つとは断言しない。

## 使用範囲と適用外
モニタ表示だけでは強制の有無や設備の停止を証明しない。強制登録と通常のモニタ、値書き込みを分ける。現場での操作手順、解除手順、通電試験、安全回路の無効化は掲載しない。配線、設備状態、CPU、変更権限が違うため、実機で検証したとは書かない。図は概念のみで、メーカー画面の再現ではない。

## 公開ベースラインと検索
- 検索意図の事前確認は別の非公開作業記録に保存。記事の技術的根拠にはメーカーの公開資料を使用。
