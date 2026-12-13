# npn-pnp-basic 四コマ漫画 01

更新日: 2026-10-02  
状態: **正式採用済み**

## 1. 元記事
- `articles/npn-pnp-basic.html`
- https://denkicontrol.com/articles/npn-pnp-basic.html

## 2. 採用テーマ
**NPNとPNPって、どう違うの？**

## 3. 採用版の構成
- 2×2四コマ、青基調、先輩・後輩の固定キャラクター
- KDSロゴなし
- 1コマ目: 後輩がNPN/PNPの違いを質問
- 2コマ目: N=ネガティブ、P=ポジティブという文字だけで覚えようとする
- 3コマ目: ON時の出力方向を入口として、NPNは0V側へ引き込む、PNPは+24V側から出すことを簡潔に提示
- 4コマ目: 「NとPの暗記テストじゃなかったんですね！」をオチにし、実配線では接続先の入力仕様確認を促す
- CTA: 「NPN・PNPセンサとは？」の記事へ誘導
- フッター: 「NPNとPNPは、センサの出力方式の違いです。機器の入力仕様に合わせて、正しく選びましょう。」

## 4. 技術ガード
- NPN/PNPを文字の意味だけで判断させない
- 四コマでは入口理解に留め、詳細な配線・端子・メーカー差は記事側で説明する
- 実際の選定・配線では接続先機器の入力仕様を確認する
- 採用版3コマ目のPNP補足文は簡略表現を含むため、将来再編集時は「ON時に出力から+24V側を供給する」等の表現を優先する

## 5. 正本
2026-10-02 の会話でユーザーが最終表示画像を目視確認し正式採用。
画像生成ID: `539b0b53-aed3-41f2-8ba9-75bf9e4cfe75`
生成ファイル名: `a_colorful_japanese_manga_style_infographic_comic.png`
想定GitHub配置先: `assets/images/comics/npn-pnp-basic/npn-pnp-basic-yonkoma-01.png`

**別生成画像への置換は禁止。採用対象は上記生成IDの最終版。**

## 7. 2026-12-13 採用修正版（現行正本）

上記は初版当時の記録。初版から③を負荷電流の経路に修正。NPNは＋24V → 負荷 → OUT → 0V、PNPは＋24V → OUT → 負荷 → 0V の例。その他のコマは変更なし。独立技術監査と管理者の確認を経て、以下の修正版をトップ掲載・予約用として正式採用。

- 画像: `assets/images/comics/npn-pnp-basic/npn-pnp-basic-yonkoma-01.png`
- SHA-256: `d292437bcfcea7cc852e92a482bff89c352088194efdbeffbc182780f3ae020a`
