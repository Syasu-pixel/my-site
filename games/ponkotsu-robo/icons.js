'use strict';
const drawings={
 shield:'<path fill="#38ceff" d="M24 3Q34 10 43 10v12q0 15-19 23Q5 37 5 22V10Q14 10 24 3Z"/><path stroke="none" fill="#1077d6" d="M24 8q7 5 14 6v9q0 9-14 17Z"/><path fill="#fff" d="m14 24 7 7 14-14" stroke="#fff" stroke-width="5"/>',
 repair:'<path fill="#2bc89a" d="M24 43 7 26C-6 10 14 0 24 14 34 0 54 10 41 26Z"/><path stroke="white" stroke-width="5" d="M24 17v14m-7-7h14"/>',
 star:'<path fill="#ffce14" d="M24 3l6.5 13.5L46 19 35 29.5 37 45 24 37.5 11 45 13 29.5 2 19l15-2.5z"/><path d="M24 11l-4 9-8 1.5" stroke="#fff6a4"/>',
 bolt:'<path fill="#ffd521" d="M21 3H40L27 20h12L10 46l8-19H7Z"/>',
 nut:'<path fill="#ee8b14" d="M4 16l10-11 19 1 11 11v15L34 44H14L4 32Z"/><path fill="#ffdb3e" d="M4 16L14 4h20l10 12v9L34 38H14L4 25Z"/><path d="M10 16l7-8h14" stroke="#fff7b8"/><circle cx="24" cy="21" r="9" fill="#c26b09"/><path d="M17 25q7-10 14 0" fill="#172841"/>',
 map:'<path fill="#f7e5ab" d="M4 12l13-6 14 6 13-6v30l-13 6-14-6-13 6Z"/><path fill="#78d888" d="M5 27l12-6 14 9 12-4v9l-12 6-14-6-12 6Z" stroke="none"/><path d="M17 8v26m14-20v26" stroke-width="2"/><path d="M10 33q0-13 12-8t12 7" stroke-width="2.3" stroke-dasharray="3 4"/><path d="M31 29Q11 5 31 3q20 2 0 26" fill="#ff5541"/><circle cx="31" cy="13" r="4" fill="#fff"/>',
 garage:'<path d="M9 24V9h7l3-5h10l3 5h7v16" fill="#ffbd1a"/><path d="M14 5H5v13h9m21-13h8v13h-8" fill="#697f94"/><rect x="5" y="14" width="38" height="28" rx="8" fill="#f9f7ea"/><rect x="10" y="20" width="28" height="16" rx="5" fill="#182943"/><path d="M18 25v5m12-5v5" stroke="#27f3ff" stroke-width="4"/>',
 book:'<path d="M4 9q10-4 20 3 10-7 20-3v31q-10-4-20 3-10-7-20-3Z" fill="#3d9fee"/><path d="M7 5q10-2 17 4 9-6 17-4v29q-9-1-17 5-8-6-17-5Z" fill="#fff4d4"/><path d="M24 9v30M11 15l8 2m-8 5 8 2m10-7 8-2m-8 9 8-2" stroke-width="2.5"/><path d="M29 8v12l4-4 4 2V6" fill="#ff6d50" stroke-width="2"/>',
 cup:'<path d="M12 11H3q0 15 14 15m19-15h9q0 15-14 15" stroke-width="4"/><path d="M10 5h28q0 21-11 24v8h6v6H15v-6h6v-8Q10 26 10 5Z" fill="#ffc010"/><path d="M23 10l3 5 6 .5-4 4 1 5-5-3-5 3 1-5-4-4 5-.5Z" stroke="none" fill="#fff8b0"/><path d="M14 44h20" stroke-width="4"/>',
 gear:'<path d="M20 4h8l2 6 4 2 6-1 4 7-4 5v4l4 5-4 6-6-1-5 3-1 5h-8l-2-6-5-3-5 2-4-7 4-5v-4l-4-5 4-7 6 2 4-2Z" fill="#adc6de"/><circle cx="24" cy="24" r="7" fill="#fff"/>',
 sound:'<path fill="#61c9ff" d="M5 17h9L26 7v34L14 31H5Z"/><path d="M32 16q7 8 0 16m5-23q14 15 0 30" stroke-width="4"/>',
 mute:'<path fill="#c6d1e4" d="M5 17h9L26 7v34L14 31H5Z"/><path d="M33 19l11 11m0-11L33 30" stroke-width="4"/>',
 play:'<path d="M11 5L42 24 11 43Z" fill="currentColor"/>',
 pause:'<path d="M10 7h9v34h-9zm19 0h9v34h-9z" fill="currentColor"/>',
 close:'<path d="M11 11l26 26m0-26L11 37" stroke-width="7"/>',
 help:'<path d="M13 16a11 11 0 1 1 16 9q-5 2-5 6M24 39v.1" stroke-width="6"/>',
 lock:'<path d="M13 22v-7a11 11 0 1 1 22 0v7" stroke-width="5"/><rect x="7" y="21" width="34" height="23" rx="5" fill="#aabed7"/><path d="M24 30v5" stroke-width="5"/>',
 full:'<path d="M6 17V6h11m14 0h11v11m0 14v11H31m-14 0H6V31" stroke-width="5"/>',
 base:'<path d="M4 43V18l12 6 1-18h8l1 16 17-7v28Z" fill="#69ccff"/><path d="M12 43V32h10v11m10-12h4"/>',
 burst:'<path d="M24 1l5 13 13-8-7 15 12 5-14 4 6 13-15-8-8 12-1-14-14 4 10-13L1 13l16 3Z" fill="#ff623f"/><path d="M24 11l2 11 9 1-12 4-1 9-3-10-7-2 9-3Z" fill="#fff581" stroke="none"/>'
};
const icon=(id,cls='')=>'<svg class="ico '+cls+'" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+drawings[id]+'</svg>';
