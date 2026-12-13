const plain={
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 turn:'M3 9v5h5M3 14a9 4.8 0 1 0 3-5.5M12 11V4m-3 3 3-3 3 3',
 fit:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M7 10l5-3 5 3v5l-5 3-5-3zm0 0 5 3 5-3m-5 3v5',
 settings:'M10 2h4l.6 2.4 2.1.9 2.1-1.2 2.9 3-1.2 2.1.8 2.1 2.1.6v3.7l-2.5.6-1 2 1.1 2.1-2.8 2.5-2-1-2 .7-.7 2.2H10l-.7-2.3-2.1-.9-2.1 1.2-2.7-2.9 1.1-2.2-.9-2-2.1-.6v-3.9l2.4-.6.9-2-1.1-2.1L5.5 4l2.1 1.2 2-.9z M15.7 13a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6',
 close:'M6 6l12 12M18 6 6 18',check:'m4 12 5 5L20 6',help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.2',
 save:'M4 3h13l4 4v14H3V3zm3 0v6h9V3m0 18v-7H8v7',
 flag:'M5 21V4m0 1c6-5 9 4 15-1v10c-6 5-9-4-15 1',
 eye:'M1.5 12Q12-4 22.5 12Q12 28 1.5 12Zm14 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 moon:'M21 14A9.5 9.5 0 0 1 10 3a9 9 0 1 0 11 11Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
 play:'M6 4v16l14-8z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
 exit:'M4 9V4h5M4 15v5h5M20 9V4h-5m5 11v5h-5',
 view:'M5 5h14v14H5zM2 8V2h6M2 16v6h6M22 8V2h-6m6 14v6h-6',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 1v5m0 12v5M1 12h5m12 0h5m-8 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 cash:'M3 7h18v13H3V5l14-2v4m4 4h-6v5h6',
}
const art={
 logo:'<path fill="#f7aa17" d="M3 41V21l12-7v8l13-8v8l5-2 1-14h7l2 35Z"/><path fill="#ffe565" d="M3 23v-4l12-8v5zm12 0v-4l13-8v5zM33 5h9v5h-9z"/><path d="M3 36h40v6H3z" fill="#e57618"/><path fill="#fffce2" d="M8 27h5v5H8zm10 0h5v5h-5zm10 0h5v5h-5z"/><path fill="white" d="M26 3c4 0 5 6 1 7H15c-3-2-1-5 2-5 1-5 6-5 9-2z"/>',
 coin:'<circle cx="24" cy="26" r="19" fill="#eb8716"/><circle cx="24" cy="22" r="19" fill="#ffc32a"/><circle cx="24" cy="22" r="14" fill="#ffdd46" stroke="#ed8d11"/><path d="m17 13 7 9 7-9m-13 9h12m-12 5h12m-6-5v10" fill="none" stroke="#ac5e10" stroke-width="3.4"/><path d="M11 15q3-6 10-7" stroke="#fff9b7" stroke-width="3" fill="none"/>',
 box:'<path d="m4 14 20-10 20 10-20 10z" fill="#ffdb84"/><path d="m4 14 20 10v21L4 34z" fill="#efa853"/><path d="m44 14-20 10v21l20-11z" fill="#c87532"/><path d="m13 9 20 10v9l5-3v-9L19 6z" fill="#fff2ca" stroke-width="1.6"/><path d="m9 26 9 5v5l-9-5z" fill="#fff3d5" stroke="none"/>',
 chart:'<rect x="4" y="28" width="10" height="15" rx="2" fill="#4ec4ff"/><rect x="19" y="21" width="10" height="22" rx="2" fill="#4addad"/><rect x="34" y="13" width="10" height="30" rx="2" fill="#ffba26"/><path d="m4 21 14-11 7 3 10-9" stroke="#90f4ab" stroke-width="4.5" fill="none"/>',
 build:'<path d="m6 35 23-22 7 7-22 23q-4 4-8 0t0-8z" fill="#c57942"/><path d="m7 36 19-19" stroke="#f6b171" stroke-width="3"/><path d="m11 14 9-9 16 4 8 8-10 11-8-9-2-5-10 4-9 10z" fill="#9ad1eb"/><path d="m29 23 11-11 5 6-10 11z" fill="#eafaff"/><path d="m8 32 6-6 9 9-6 6z" fill="#ffb321"/>',
 line:'<rect x="7" y="29" width="5" height="15" rx="1" fill="#c5d7ee"/><rect x="36" y="29" width="5" height="15" rx="1" fill="#c5d7ee"/><rect x="12" y="4" width="24" height="23" rx="3" fill="#ffb336"/><path d="M20 4h8v11h-8z" fill="#fff4d2"/><rect x="2" y="24" width="44" height="14" rx="7" fill="#58cde5"/><g fill="#ddf8ff"><circle cx="10" cy="31" r="4"/><circle cx="24" cy="31" r="4"/><circle cx="38" cy="31" r="4"/></g>',
 product:'<path fill="#8d9bed" d="M3 16 14 5h20l11 11v16L34 43H14L3 32z"/><path fill="#c2d6ff" d="M3 16 14 5h20l11 11-11 15H14z"/><path d="M3 16v16l11 11V31zm42 0v16L34 43V31z" fill="#7c8adf"/><ellipse fill="#38488b" cx="24" cy="18" rx="9" ry="7"/>',
 camera:'<path d="m15 12 3-6h12l4 6h8q4 0 4 4v22q0 4-4 4H6q-4 0-4-4V16q0-4 4-4z" fill="#d6e9fa"/><path d="M2 21h44v15H2z" fill="#6b8fad"/><circle cx="24" cy="26" r="12" fill="#fff"/><circle cx="24" cy="26" r="8" fill="#43b0ee"/><circle cx="21" cy="23" r="3" stroke="none" fill="white"/><circle cx="39" cy="17" r="2" fill="#ff5c39" stroke="none"/>',
 profit:'<path d="M4 39V26l11-10 9 8 12-14-6-5h15v16l-5-6-16 19-9-8z" fill="#69e4a4"/>'
}
export function icon(type){
 return art[type]?'<svg class="art" viewBox="0 0 48 48" stroke="#11243a" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[type]+'</svg>':'<svg viewBox="'+(type==='settings'?'-1 0 26 26':'0 0 24 24')+'" fill="'+(['play','pause','flag'].includes(type)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+plain[type]+'"/></svg>'
}
