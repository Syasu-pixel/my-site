# PE・FG・SGの違い（2026-12-01候補）
- GitHub main記事 blob 13df6b691a795fa5fd7de1d146bf35eef4f8e5fa と隔離ローカル原本が一致。サイト公開・PR調査や検索計測は親側。ローカルdocsでslug更新台帳記載なし。浅い履歴でPR履歴の完了断定不可。
- オムロン制御盤設置技術解説: https://www.fa.omron.co.jp/guide/technicalguide/26/130/index.html 保護接地と機能接地の目的の区別。
- オムロン通信技術解説: https://www.fa.omron.co.jp/guide/technicalguide/52/158/index.html RS-232C表におけるFGとSG。SGを任意の制御電源0Vと同一視しない。
- Pro-face PS6000-MM01-JA_04 15型モデル、印刷頁39: https://www.proface.com/sites/default/files/2020/download/PS6000-MM01-JA_04.pdf#page=39 DCは機能接地で内部SG–FG、ACは保護接地で内部SG–PE。機器内部の仕様であり外部接続図ではない。
- 比較図は役割という概念に限って既存資産を保持。旧機種別図は架空端子・色・配線を描くため、旧確認図は端子に接触するように見えるため、図を差し替え。保護導体の切離し・置換を案内しない。
- GitHub・本番・検索申請・外部送信なし。
最終追補：既存役割比較図の役割の整理のみ継承し、色付き架空結線＋旧キャラの原図は資産として残すが本文参照しない。新図は承認済みOUT/SET/RSTと同一の先輩・後輩WebPをデータ埋込。
