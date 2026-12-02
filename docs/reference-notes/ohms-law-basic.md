# オームの法則 公式参照メモ

確認日：2026-12-01 JST。対象：articles/ohms-law-basic.html。初回PR #1255/#1256、統合刷新記録・backlogに未掲載。12/1依頼の範囲はローカル候補／最終プレビューまで。

| メーカー | 資料 | 使用範囲 | 断定しない範囲 |
|---|---|---|---|
| 三菱電機 | [電流・電圧・抵抗の関係](https://www.mitsubishielectric.co.jp/fa/ssl/learn/el/eln/course/fa_0227/cha_1/01030002.html) | 三つの式 V＝I×R、I＝V÷R、R＝V÷I。 | 0 Aで割る、異なる部品の値を混ぜる、実回路の点検手順への流用。 |
| パナソニック インダストリー | [オームの法則](https://industrial.panasonic.com/jp/ds/glossary/resistors/ohms-low) | Rを一定としたVとIの比例、V一定でRを2倍にした場合のI半減。 | 非線形負荷・温度で変化する抵抗への一般化。 |
| 同上 | [抵抗器とは](https://industrial.panasonic.com/jp/ds/ss/technical/b1) / [インピーダンス](https://industrial.panasonic.com/jp/ds/glossary/other/impedance) | 抵抗器の定格と、交流で抵抗だけでは扱えない区別。 | 選定や測定手順、接続の安全性を保証しない。 |

図の24 V・2.4 kΩ・10 mA、12 V・5 mA、および部品Aの10 Vは編集部の説明用例で、メーカーの特定機器の測定値ではない。検索データは別担当の選定情報に従い、生データは成果物に含めない。
