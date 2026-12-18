"use strict";
// One set of rules for the game bar, the workshop and the opening screen.
const rookieGuide = {
  purpose: [
    '4月に入社した新人電気工事士のあおいを1年間育て、3月の全国新人電工技能大会で優勝を目指そう。',
    'Guide Aoi through her first year as an electrician, from April to March. Aim to win the National Rookie Electricians’ Cup.'
  ],
  opening: [
    '新人電気工事士のあおいを4月から1年間育て、3月の大会で全国優勝を目指そう。',
    'Train Aoi through her first year as an electrician, from April to March, and aim for the national title.'
  ],
  firstMove: [
    'まずは「今月の目標」を開き、足りない力を「研修」で伸ばそう。',
    'Start with Monthly goal. Use Train to build the skills Aoi needs.'
  ],
  months: [
    ['4月','出会い','Apr','Rivals'],
    ['10月','地区予選','Oct','Regionals'],
    ['2月','最終選抜','Feb','Selection'],
    ['3月','全国大会','Mar','Nationals']
  ],
  steps: [
    [
      ['工房での一週間','A week in the workshop'],
      ['「研修」「現場」「休む」から週に2回選びます。月の4回目の行動を終えると会話が始まり、8回目の後は月末の仕事に挑みます。',
       'Choose Train, Jobs or Rest twice a week. A story choice follows your fourth action each month. Your eighth leads to the monthly job.']
    ],
    [
      ['ライバルと全国へ','The road to nationals'],
      ['4月末にライバルを選び、6月の社内テストと8月の合同練習を経て、10月の地区予選へ。12月は合宿です。2月は予選を通過していれば仕上げの練習へ。逃しても再選抜に挑めます。',
       'Choose a rival at the end of April. A June skills test and August practice lead to October’s regionals. After December camp, February brings final practice for qualifiers and a playoff for those who missed the cut.']
    ],
    [
      ['3月の大舞台と進路','The cup and your future'],
      ['全国大会は5種目の合計点で勝負。「自分で操作」「見守る」「最後だけ操作」から選べます。出場を逃しても物語は続き、育て方と選択で6つの結末に分かれます。',
       'Your total across five events decides the cup. Play all five, watch, or play just the last. Even if you miss nationals, training and choices lead to one of six career endings.']
    ]
  ],
  saves: [
    '分岐の前に「セーブ」で記録しよう。自動保存とは別に10枠あり、ロードしても見つけた結末や称号は残ります。',
    'Save before a choice. You have 10 slots in addition to autosave. Loading keeps your unlocked endings and titles.'
  ],
  replay: [
    '工房の歯車から「操作ガイド」をいつでも見直せます。',
    'Replay the controls guide anytime from the workshop’s gear icon.'
  ],
  label:['操作ガイド','Controls guide']
};
function mountGameHelp(root, lang) {
  const guide=root.querySelector('.game-help .guide-steps');
  const items=rookieGuide.steps.map(([heading, body])=>
    `<li><h3>${heading[lang]}</h3><p>${body[lang]}</p></li>`).join('');
  guide.insertAdjacentHTML('afterbegin',
    `<p><strong>${rookieGuide.purpose[lang]}</strong> ${rookieGuide.firstMove[lang]}</p>
    <ol>${items}</ol><p class="guide-tip">${rookieGuide.saves[lang]}<br>${rookieGuide.replay[lang]}</p>`);
}
