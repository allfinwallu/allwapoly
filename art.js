/* ALLWAPOLY - gambar landmark per petak (SVG, digambar sendiri). Dikembangkan oleh ALLFIN AWALLUDIN */
(function(){
const W=(s1,s2,g1,g2,body,gy)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g2}"/></linearGradient></defs><rect width="100" height="100" fill="url(#s)"/>${body}</svg>`;
const gr=(y)=>`<rect y="${y||72}" width="100" height="${100-(y||72)}" fill="url(#g)"/>`;
const cloud=(x,y,s)=>`<g fill="#fff" opacity=".85" transform="translate(${x} ${y}) scale(${s||1})"><ellipse cx="0" cy="0" rx="9" ry="4"/><ellipse cx="6" cy="-3" rx="6" ry="4"/><ellipse cx="-6" cy="-2" rx="5" ry="3"/></g>`;
const sun=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c||'#fff2a8'}" opacity=".95"/>`;
const palm=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s||1})"><path d="M0 0 Q2 -14 -1 -26" stroke="#7a5230" stroke-width="2.2" fill="none"/><g fill="#2f8f3e"><path d="M-1 -26 q-10 -4 -14 4 q8 -4 14 -4z"/><path d="M-1 -26 q10 -4 14 4 q-8 -4 -14 -4z"/><path d="M-1 -26 q-6 -10 -14 -8 q8 2 14 8z"/><path d="M-1 -26 q6 -10 14 -8 q-8 2 -14 8z"/><path d="M-1 -26 q0 -9 0 -11 q3 5 1 11z"/></g></g>`;
const arch=(x,y,w,h,c)=>`<path d="M${x} ${y}v${-(h-w/2)}a${w/2} ${w/2} 0 0 1 ${w} 0v${h-w/2}z" fill="${c}"/>`;
const meru=(cx,base,n,w,c)=>{let s='';for(let k=0;k<n;k++){const y=base-k*4.4,ww=w*(1-k*.075);s+=`<path d="M${cx-ww/2} ${y}L${cx-ww/2+2} ${y-4}H${cx+ww/2-2}L${cx+ww/2} ${y}z" fill="${c}"/>`}return s+`<rect x="${cx-.8}" y="${base-n*4.4-5}" width="1.6" height="6" fill="#d4a017"/>`};

const LM={
'Banda Aceh':()=>W('#ffcf8a','#fff0d6','#d8c28a','#a98f55',sun(78,24,8,'#fff6c8')+cloud(22,22)+gr()+
`<rect x="18" y="54" width="64" height="18" fill="#f8f4ea" stroke="#8a7f6a" stroke-width=".7"/>`+
[24,34,44,54,64,72].map(x=>arch(x,72,6,9,'#6b5a3c')).join('')+
`<path d="M37 54a13 13 0 0 1 26 0z" fill="#222"/><circle cx="50" cy="39.5" r="1.8" fill="#d4a017"/><rect x="49.3" y="33" width="1.4" height="6" fill="#d4a017"/>`+
`<path d="M19 54a7 7 0 0 1 14 0z" fill="#222"/><path d="M67 54a7 7 0 0 1 14 0z" fill="#222"/><path d="M33 54a5 5 0 0 1 8 0z" fill="#333"/><path d="M59 54a5 5 0 0 1 8 0z" fill="#333"/>`+
`<rect x="8" y="32" width="6" height="40" fill="#f8f4ea" stroke="#8a7f6a" stroke-width=".7"/><path d="M7 32a4 4 0 0 1 8 0z" fill="#222"/><rect x="86" y="32" width="6" height="40" fill="#f8f4ea" stroke="#8a7f6a" stroke-width=".7"/><path d="M85 32a4 4 0 0 1 8 0z" fill="#222"/>`),
'Medan':()=>W('#bfe3f5','#eaf7ff','#6fb04f','#3f7d34',cloud(78,20)+gr()+
`<rect x="12" y="46" width="76" height="4" fill="#2e8b57"/><rect x="14" y="50" width="72" height="22" fill="#f6d34a"/>`+
`<rect x="38" y="30" width="24" height="22" fill="#f6d34a"/><path d="M36 30q14-22 28 0z" fill="#e4a11b"/><rect x="49.2" y="6" width="1.6" height="10" fill="#5a3f12"/><path d="M50 6l5 2-5 2z" fill="#c0392b"/>`+
`<path d="M12 46q7-11 14 0z" fill="#e4a11b"/><path d="M74 46q7-11 14 0z" fill="#e4a11b"/>`+
[18,28,64,74].map(x=>arch(x,72,7,12,'#7b4a12')).join('')+arch(45,72,10,16,'#5a3410')+`<g fill="#7b4a12">${arch(44,46,4,7,'#7b4a12')}${arch(52,46,4,7,'#7b4a12')}</g>`),
'Padang':()=>W('#ff9d5c','#ffe1b0','#e8d29a','#c9ad6a',sun(50,50,12,'#fff0b8')+`<rect y="54" width="100" height="26" fill="#2a86b3"/><path d="M0 62q8-3 16 0t16 0 16 0 16 0 16 0 16 0v4H0z" fill="#fff" opacity=".35"/>`+gr(78)+
`<path d="M70 52h12l-3 6h-6z" fill="#5b3a29"/><path d="M76 38v14l9-6z" fill="#fff"/><rect x="75.5" y="38" width="1" height="15" fill="#5b3a29"/>`+
`<path d="M22 80C20 64 28 56 36 54C34 46 38 40 45 42C50 44 50 50 48 54C58 56 68 64 70 80z" fill="#4a4f58"/><path d="M36 54C34 46 38 40 45 42C50 44 50 50 48 54z" fill="#5d6370"/><path d="M26 76C28 66 34 62 40 62" stroke="#3a3e46" stroke-width="1.5" fill="none"/><path d="M0 84q8-3 16 0t16 0 16 0 16 0 16 0 16 0 16 0v16H0z" fill="#fff" opacity=".3"/>`),
'Pekanbaru':()=>W('#a8d8f0','#e9f6ff','#7bb661','#4c8a3e',cloud(24,20)+gr()+
`<rect x="20" y="52" width="52" height="20" fill="#fff" stroke="#aab" stroke-width=".6"/>`+
`<path d="M30 52a16 16 0 0 1 32 0z" fill="#3b82c4" stroke="#d4a017" stroke-width="1"/><rect x="45.4" y="30" width="1.2" height="7" fill="#d4a017"/><circle cx="46" cy="29" r="1.6" fill="#d4a017"/>`+
`<path d="M20 52a5 5 0 0 1 10 0z" fill="#3b82c4"/><path d="M62 52a5 5 0 0 1 10 0z" fill="#3b82c4"/>`+
[24,34,44,54,64].map(x=>arch(x,72,6,10,'#3b82c4')).join('')+
`<rect x="78" y="22" width="6" height="50" fill="#f3f3f3" stroke="#aab" stroke-width=".6"/><path d="M77 22l4-10 4 10z" fill="#3b82c4"/><rect x="77" y="38" width="8" height="2" fill="#3b82c4"/><rect x="77" y="52" width="8" height="2" fill="#3b82c4"/>`),
'Palembang':()=>W('#ff9f6b','#ffe3bd','#3b86ad','#1f5a80',sun(50,42,10,'#fff0b8')+`<rect y="66" width="100" height="34" fill="url(#g)"/>`+
`<path d="M0 74q8-2 16 0t16 0 16 0 16 0 16 0 16 0v3H0z" fill="#fff" opacity=".25"/>`+
`<path d="M6 63Q28 42 28.5 34M28.5 34Q50 58 71.5 34M71.5 34Q82 44 94 63" stroke="#9c2d22" fill="none" stroke-width="1.2"/>`+
`<rect x="6" y="62" width="88" height="4" fill="#7a2018"/><rect x="25" y="30" width="7" height="34" fill="#c0392b"/><rect x="68" y="30" width="7" height="34" fill="#c0392b"/><rect x="23" y="30" width="11" height="3" fill="#8c231a"/><rect x="66" y="30" width="11" height="3" fill="#8c231a"/><rect x="24" y="44" width="9" height="2" fill="#8c231a"/><rect x="67" y="44" width="9" height="2" fill="#8c231a"/>`+
`<path d="M60 80h16l-3 5H63z" fill="#5b3a29"/>`),
'Bandung':()=>W('#9fd3f2','#e6f5ff','#86c06c','#4f9141',cloud(80,18)+gr()+
`<rect x="12" y="54" width="76" height="18" fill="#fbf7ee"/><rect x="38" y="40" width="24" height="32" fill="#fbf7ee"/><rect x="44" y="26" width="12" height="14" fill="#f3e3bf"/>`+
`<path d="M10 54h30l-4-6H14z" fill="#9a3b24"/><path d="M60 54h30l-4-6H64z" fill="#9a3b24"/><path d="M35 40h30l-4-7H39z" fill="#9a3b24"/><path d="M42 26h16l-3-6h-10z" fill="#9a3b24"/>`+
`<rect x="49.3" y="8" width="1.4" height="12" fill="#7a5a14"/>`+[10,14.5,19].map(y=>`<circle cx="50" cy="${y}" r="1.9" fill="#e0a417"/>`).join('')+
[16,24,32,64,72,80].map(x=>`<rect x="${x}" y="58" width="4" height="8" fill="#8aa6c0"/>`).join('')+[42,48,54].map(x=>`<rect x="${x}" y="46" width="3.5" height="9" fill="#8aa6c0"/>`).join('')+arch(47,72,6,9,'#7a5a3c')),
'Serang':()=>W('#ffd9a0','#fff3dc','#bda46b','#8d7745',sun(80,24,7,'#fff6c8')+gr()+
`<rect x="18" y="62" width="32" height="10" fill="#e9dfc9"/><path d="M14 62L34 48L54 62z" fill="#7a3b2e"/><path d="M20 52L34 40L48 52z" fill="#8f4636"/><path d="M26 43L34 32L42 43z" fill="#a4523f"/><rect x="33.3" y="24" width="1.4" height="9" fill="#d4a017"/>`+
`<rect x="64" y="34" width="12" height="38" fill="#f4efe3" stroke="#b9b09a" stroke-width=".6"/><rect x="62" y="30" width="16" height="5" fill="#d9cfb8"/><path d="M62 30q8-14 16 0z" fill="#7a3b2e"/><rect x="69" y="42" width="2" height="6" fill="#6b5a3c"/><rect x="69" y="54" width="2" height="6" fill="#6b5a3c"/>`+arch(24,72,5,8,'#6b5a3c')+arch(36,72,5,8,'#6b5a3c')),
'Semarang':()=>W('#ffd0a0','#fff0dc','#a2946f','#7a6e4e',sun(84,22,7,'#fff3c0')+gr()+
`<rect x="8" y="48" width="84" height="4" fill="#b5503a"/><rect x="10" y="52" width="80" height="20" fill="#f3e6c8"/><rect x="38" y="30" width="24" height="22" fill="#f3e6c8"/><path d="M36 30L50 12L64 30z" fill="#2f7f6e"/><rect x="49.2" y="6" width="1.6" height="8" fill="#6b4e16"/>`+
[12,20,28,36,64,72,80].map(x=>arch(x,72,6,11,'#5b4326')).join('')+arch(45,72,10,14,'#3d2a14')+[42,54].map(x=>arch(x,50,5,8,'#5b4326')).join('')),
'Yogyakarta':()=>W('#ffd2a6','#fff1de','#bfae80','#8f7f55',sun(24,24,8,'#fff6c8')+gr()+
`<rect x="6" y="52" width="26" height="20" fill="#b8683a"/><path d="M3 52L19 38L35 52z" fill="#7a3b1e"/><rect x="68" y="52" width="26" height="20" fill="#b8683a"/><path d="M65 52L81 38L97 52z" fill="#7a3b1e"/>`+
`<path d="M36 72L39 62H61L64 72z" fill="#efe9da" stroke="#b8ae94" stroke-width=".6"/><rect x="43" y="46" width="14" height="16" fill="#f7f3e8" stroke="#b8ae94" stroke-width=".6"/><path d="M44 46L47 26H53L56 46z" fill="#f7f3e8" stroke="#b8ae94" stroke-width=".6"/><circle cx="50" cy="22" r="4.4" fill="#d9a520"/><path d="M50 6L52.4 19H47.6z" fill="#d9a520"/>`),
'Solo':()=>W('#ffe3b8','#fff6e3','#dccaa0','#b39d6a',gr()+
`<rect x="10" y="66" width="80" height="6" fill="#efe3c6"/><path d="M8 48L50 26L92 48z" fill="#a04a2a"/><path d="M26 36L50 16L74 36z" fill="#c25d37"/><rect x="49.2" y="6" width="1.6" height="12" fill="#d4a017"/><circle cx="50" cy="7" r="2" fill="#d4a017"/><rect x="8" y="47" width="84" height="3" fill="#d4a017"/>`+
[16,28,40,52,64,76,86].map(x=>`<rect x="${x}" y="50" width="3.2" height="17" fill="#6e3f1c"/>`).join('')+
`<g fill="#d4a017">${[14,26,38,50,62,74].map(x=>`<path d="M${x} 71l3-2 3 2-3 2z"/>`).join('')}</g>`),
'Surabaya':()=>W('#ffcf9a','#fff0d8','#3a9bd0','#1e6aa0',sun(80,24,8,'#fff6c8')+`<rect y="58" width="100" height="42" fill="url(#g)"/>`+
`<path d="M6 66q8-3 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#fff" stroke-width="1.3" fill="none" opacity=".6"/>`+
`<path d="M10 56C18 40 38 36 52 44L62 38L60 52L52 50C40 58 22 60 10 56z" fill="#5c7fa0"/><path d="M28 42L34 28L40 41z" fill="#4b6b8a"/><path d="M10 56C22 60 40 58 52 50L50 53C38 62 20 62 10 56z" fill="#e6eef5"/><circle cx="48" cy="45" r="1.3" fill="#111"/>`+
`<path d="M92 76C82 82 62 80 50 72L42 75L44 68C58 64 78 66 92 70z" fill="#4e8a3a"/><path d="M50 72L42 75L44 68z" fill="#3c6f2d"/><circle cx="52" cy="68.5" r="1.3" fill="#fff"/><path d="M62 70l2-3 2 3M72 71l2-3 2 3M82 72l2-3 2 3" stroke="#3c6f2d" stroke-width="1.5" fill="none"/>`),
'Malang':()=>{let h='';const cs=['#ff7aa8','#ffd23f','#3ec9c0','#ff9f43','#9b6bff','#6bd16b','#ff6b6b','#4aa8ff'];for(let r=0;r<3;r++)for(let k=0;k<7;k++){const x=k*14.5+(r%2)*5-4,y=34+r*14,c=cs[(k*3+r*2)%8];h+=`<rect x="${x}" y="${y}" width="13" height="13" fill="${c}"/><rect x="${x+2.5}" y="${y+3}" width="3" height="4" fill="#fff" opacity=".85"/><rect x="${x+7.5}" y="${y+3}" width="3" height="4" fill="#fff" opacity=".85"/><path d="M${x-1} ${y}L${x+6.5} ${y-5}L${x+14} ${y}z" fill="#c9553a" opacity=".9"/>`}
return W('#bfe6ff','#f0faff','#4aa3c8','#2a74a0',`<path d="M0 36Q30 16 100 30V70H0z" fill="#6bbf5a"/>`+cloud(76,14)+h+`<rect y="76" width="100" height="24" fill="url(#g)"/><path d="M0 82q8-2 16 0t16 0 16 0 16 0 16 0 16 0v2H0z" fill="#fff" opacity=".35"/>`)},
'Denpasar':()=>W('#9fd8f5','#e8f7ff','#8bc56a','#4f9a3e',cloud(22,18)+gr()+palm(10,74,.9)+palm(92,74,.8)+
`<rect x="18" y="64" width="64" height="8" fill="#b7a58a"/><rect x="26" y="56" width="48" height="8" fill="#a8977c"/><rect x="38" y="42" width="24" height="14" fill="#a8977c"/>`+
`<rect x="46" y="64" width="8" height="8" fill="#6b5a44"/><path d="M34 42L50 30L66 42z" fill="#4a3b2b"/><path d="M40 33L50 22L60 33z" fill="#4a3b2b"/><rect x="49.2" y="10" width="1.6" height="13" fill="#d4a017"/><circle cx="50" cy="10" r="1.8" fill="#d4a017"/>`+
`<path d="M26 56L30 52H70L74 56z" fill="#c9b79a"/>`),
'Mataram':()=>W('#ffd9a0','#fff3de','#79b85f','#4a8a3a',sun(82,22,7,'#fff6c8')+gr()+
`<rect x="12" y="66" width="76" height="6" fill="#b5523b"/>`+meru(26,66,7,22,'#2b2622')+meru(50,66,9,26,'#2b2622')+meru(74,66,5,22,'#2b2622')+
`<rect x="20" y="60" width="12" height="6" fill="#c46a50"/><rect x="44" y="58" width="12" height="8" fill="#c46a50"/><rect x="68" y="60" width="12" height="6" fill="#c46a50"/>`),
'Balikpapan':()=>W('#bfe8b0','#effbe0','#4f9a3e','#2f6d28',
`<g fill="#2f8f3e">${[6,22,78,94].map(x=>`<ellipse cx="${x}" cy="40" rx="14" ry="22"/>`).join('')}</g><g fill="#237a34">${[14,86].map(x=>`<ellipse cx="${x}" cy="52" rx="12" ry="20"/>`).join('')}</g>`+gr(74)+
`<ellipse cx="50" cy="66" rx="22" ry="16" fill="#3a2a20"/><path d="M36 54Q50 72 64 54Q50 62 36 54z" fill="#f2c14e"/><path d="M33 56q-6 8-2 14l7-4z" fill="#3a2a20"/><path d="M67 56q6 8 2 14l-7-4z" fill="#3a2a20"/>`+
`<circle cx="50" cy="40" r="15" fill="#3a2a20"/><circle cx="37" cy="28" r="6" fill="#3a2a20"/><circle cx="63" cy="28" r="6" fill="#3a2a20"/><circle cx="37" cy="28" r="3" fill="#8a6a50"/><circle cx="63" cy="28" r="3" fill="#8a6a50"/>`+
`<ellipse cx="50" cy="46" rx="8" ry="6.5" fill="#d9b98a"/><ellipse cx="50" cy="43" rx="3" ry="2" fill="#111"/><circle cx="43" cy="37" r="2" fill="#fff"/><circle cx="57" cy="37" r="2" fill="#fff"/><circle cx="43" cy="37" r="1" fill="#111"/><circle cx="57" cy="37" r="1" fill="#111"/><path d="M47 48q3 2 6 0" stroke="#3a2a20" fill="none" stroke-width="1"/>`),
'Samarinda':()=>W('#ffd6a0','#fff0da','#5aa6bd','#2f7c9a',sun(78,26,8,'#fff6c8')+`<rect y="62" width="100" height="38" fill="url(#g)"/>`+
`<path d="M0 70q8-3 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#fff" stroke-width="1.3" fill="none" opacity=".6"/>`+
`<path d="M18 66C20 44 44 34 62 42C72 46 74 56 80 62C72 62 66 60 60 58C50 66 32 72 18 66z" fill="#8fa6b8"/><path d="M26 64C40 66 54 62 60 58C50 66 34 72 22 68z" fill="#d7e2ec"/>`+
`<path d="M46 40l7-9 3 11z" fill="#7a93a8"/><path d="M80 62l12-9-3 11 9 5-15 1z" fill="#7a93a8"/><circle cx="34" cy="50" r="1.5" fill="#111"/><path d="M62 78q4-8 8 0M72 80q4-8 8 0" stroke="#fff" fill="none" stroke-width="1.2" opacity=".8"/>`),
'Banjarmasin':()=>{const boat=(x,y,s,hat)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0q22 10 44 0l-4 7q-18 6-36 0z" fill="#6b3f1d"/><circle cx="-8" cy="-4" r="3.4" fill="#ff9f43"/><circle cx="-2" cy="-3" r="3.2" fill="#6bd16b"/><circle cx="3" cy="-4" r="3.4" fill="#ffd23f"/><rect x="9" y="-16" width="7" height="14" rx="2" fill="${hat}"/><circle cx="12.5" cy="-19" r="3" fill="#c98e63"/><path d="M5.5 -19L12.5 -27L19.5 -19z" fill="#e8c36a"/></g>`;
return W('#ffe0a8','#fff5dc','#7c8f5a','#4e6338',sun(20,22,8,'#fff6c8')+`<rect y="48" width="100" height="52" fill="#8a9a62"/><g fill="#7a5a30">${[8,30,60,88].map(x=>`<rect x="${x}" y="38" width="10" height="12"/><path d="M${x-2} 38L${x+5} 30L${x+12} 38z" fill="#a04a2a"/>`).join('')}</g>`+`<rect y="54" width="100" height="46" fill="url(#g)"/><path d="M0 62q8-2 16 0t16 0 16 0 16 0 16 0 16 0v2H0z" fill="#fff" opacity=".3"/>`+boat(32,70,1,'#c0392b')+boat(74,62,.8,'#2a7de1'))},
'Pontianak':()=>W('#bfe6ff','#f5fbff','#7bb661','#4c8a3e',cloud(20,18)+gr()+
`<path d="M0 80H100" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 3"/><path d="M0 79.5H100" stroke="#e03131" stroke-width=".8"/>`+
`<path d="M30 42L50 30L70 42z" fill="#7a4a21"/>`+[36,43,55.5,62].map((x,i)=>`<rect x="${x}" y="${i%3==1?44:42}" width="3.5" height="30" fill="#8a5a2c"/>`).join('')+
`<rect x="32" y="70" width="36" height="4" fill="#c9b79a"/><circle cx="50" cy="19" r="8" fill="none" stroke="#e03131" stroke-width="2.4"/><path d="M26 19H74M69 14L75 19L69 24" stroke="#e03131" stroke-width="2.4" fill="none" stroke-linejoin="round"/><rect x="49" y="26" width="2" height="6" fill="#7a4a21"/>`),
'Manado':()=>{let c='';const cols=['#ff7aa8','#ff9f43','#ffd23f','#b86bff','#ff6b6b'];for(let k=0;k<9;k++){const x=k*12.5+2,h=14+((k*7)%12),cl=cols[k%5];c+=`<path d="M${x} 100V${100-h}q-3-6 0-9M${x} ${100-h*.6}q5-4 7-9M${x} ${100-h*.4}q-5-3-6-8" stroke="${cl}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`}
return W('#4fd6ea','#0a4f8f','#d8c892','#a89462',`<path d="M20 0L40 100M50 0L56 100M78 0L66 100" stroke="#fff" opacity=".13" stroke-width="7"/>`+c+
`<g transform="translate(46 44)"><ellipse cx="0" cy="0" rx="15" ry="11" fill="#4e9a52"/><path d="M-9 -3H9M-9 3H9M0 -10V10" stroke="#2f6f36" stroke-width="1.3"/><circle cx="17" cy="-2" r="5" fill="#8fc16a"/><circle cx="19" cy="-3" r="1" fill="#111"/><ellipse cx="-4" cy="-12" rx="8" ry="3" fill="#6fb36a" transform="rotate(-25 -4 -12)"/><ellipse cx="-4" cy="12" rx="8" ry="3" fill="#6fb36a" transform="rotate(25 -4 12)"/><ellipse cx="-16" cy="4" rx="4" ry="2" fill="#6fb36a"/></g>`+
`<g transform="translate(18 28)"><ellipse rx="6" ry="3.4" fill="#ff9f43"/><path d="M5 0l6-4v8z" fill="#ff9f43"/><path d="M-1 -3v6M2 -3v6" stroke="#fff" stroke-width="1"/><circle cx="-3.5" cy="-.6" r=".9" fill="#111"/></g><g transform="translate(80 58) scale(-1 1)"><ellipse rx="5" ry="3" fill="#ffd23f"/><path d="M4 0l5-3.4v6.8z" fill="#ffd23f"/><circle cx="-2.8" cy="-.5" r=".8" fill="#111"/></g>`+
`<g fill="none" stroke="#fff" opacity=".6"><circle cx="30" cy="16" r="2"/><circle cx="34" cy="8" r="1.3"/><circle cx="70" cy="30" r="2"/></g>`)},
'Makassar':()=>W('#ff8f55','#ffdca0','#2a6d9c','#143f66',sun(50,56,13,'#fff0b8')+`<rect y="62" width="100" height="38" fill="url(#g)"/><path d="M38 66h24M42 70h16M45 74h10" stroke="#ffe7a8" stroke-width="1.5" opacity=".8"/>`+
`<path d="M0 74q8-3 16 0t16 0 16 0 16 0 16 0 16 0 16 0" stroke="#fff" stroke-width="1" fill="none" opacity=".35"/>`+
`<path d="M18 62H82L74 72H26z" fill="#5a3418"/><rect x="18" y="61" width="64" height="2.4" fill="#d4a017"/>`+
`<rect x="37.3" y="22" width="1.8" height="40" fill="#4a2c12"/><rect x="58.3" y="26" width="1.8" height="36" fill="#4a2c12"/>`+
`<path d="M37 24V46H20z" fill="#fff6e0"/><path d="M37 28V58H17z" fill="#fff" opacity=".0"/><path d="M39.5 24L58 46H39.5z" fill="#f2e6c6"/><path d="M39.5 48L60 58H39.5z" fill="#fff6e0"/><path d="M37 48V59H22z" fill="#f2e6c6"/><path d="M59.5 28V48H78z" fill="#fff6e0"/><path d="M59.5 50V59H80z" fill="#f2e6c6"/><path d="M38 22L18 60" stroke="#4a2c12" stroke-width=".8"/>`),
'Jayapura':()=>W('#c2eed0','#fff6d4','#3f9a45','#246a2e',
`<g fill="#2f9e44">${[4,24,70,92].map(x=>`<ellipse cx="${x}" cy="28" rx="12" ry="26"/>`).join('')}</g><g fill="#237a34">${[12,84].map(x=>`<ellipse cx="${x}" cy="44" rx="11" ry="20"/>`).join('')}</g>`+
`<path d="M8 52Q40 56 92 46" stroke="#7a5230" stroke-width="3" fill="none" stroke-linecap="round"/>`+
`<path d="M36 52C22 58 16 72 22 90" stroke="#f7b21a" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M40 52C34 64 34 76 42 92" stroke="#e8590c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M34 50C16 52 8 64 12 80" stroke="#ffd43b" stroke-width="2.4" fill="none" stroke-linecap="round"/>`+
`<ellipse cx="46" cy="44" rx="14" ry="8.5" fill="#f2a516" transform="rotate(-18 46 44)"/><path d="M38 44q8 8 20-2q-6 10-20 2z" fill="#e8590c"/><circle cx="60" cy="36" r="6" fill="#2f9e44"/><path d="M65 35l9 3-9 3z" fill="#3a3a3a"/><circle cx="61" cy="34.5" r="1.4" fill="#fff"/><circle cx="61.4" cy="34.5" r=".7" fill="#111"/><path d="M55 31q-2-6 1-8M58 30q0-6 4-8" stroke="#2f9e44" stroke-width="1.4" fill="none"/>`),
'Jakarta':()=>W('#9fd3f2','#e6f5ff','#7bb661','#4c8a3e',cloud(22,24)+cloud(80,14,.8)+gr()+
`<rect x="22" y="68" width="56" height="5" fill="#e9e6df"/><path d="M34 68L38 58H62L66 68z" fill="#f0ede6" stroke="#c7c2b6" stroke-width=".6"/><path d="M45 58L48 26H52L55 58z" fill="#f7f5ef" stroke="#c7c2b6" stroke-width=".6"/><rect x="43" y="24" width="14" height="3.4" fill="#dcd7c9" stroke="#c7c2b6" stroke-width=".5"/>`+
`<path d="M50 4C57 11 57 18 50 24C43 18 43 11 50 4z" fill="#f7b21a"/><path d="M50 10C54 14 54 19 50 22C46 19 46 14 50 10z" fill="#ffe27a"/>`+palm(14,74,.8)+palm(88,74,.8)),
/* ---- non-kota ---- */
'Stasiun Gambir':()=>W('#9fd3f2','#e6f5ff','#6b7078','#45494f',cloud(20,16)+`<rect y="70" width="100" height="30" fill="url(#g)"/><path d="M0 78H100M0 88H100" stroke="#999" stroke-width="1.4"/>`+
`<rect x="10" y="36" width="80" height="34" fill="#f3efe6"/><rect x="6" y="32" width="88" height="5" fill="#c0392b"/><circle cx="50" cy="26" r="9" fill="#fff" stroke="#c0392b" stroke-width="2"/><path d="M50 20V26L54 28" stroke="#222" stroke-width="1.4" fill="none"/>`+
[16,28,40,60,72,84].map(x=>`<rect x="${x-3}" y="44" width="6" height="12" fill="#7aa6c8"/>`).join('')+
`<g><rect x="26" y="58" width="48" height="16" rx="4" fill="#d8352a"/><rect x="26" y="66" width="48" height="3" fill="#fff"/><rect x="30" y="61" width="9" height="6" fill="#bfe3f5"/><rect x="45" y="61" width="9" height="6" fill="#bfe3f5"/><rect x="60" y="61" width="9" height="6" fill="#bfe3f5"/></g>`),
'Stasiun Tugu':()=>W('#ffd9a6','#fff1dc','#6b7078','#45494f',sun(82,22,7,'#fff6c8')+`<rect y="72" width="100" height="28" fill="url(#g)"/><path d="M0 80H100M0 90H100" stroke="#999" stroke-width="1.4"/>`+
`<rect x="14" y="40" width="72" height="32" fill="#efe0bd"/><path d="M10 40L50 20L90 40z" fill="#8f3b24"/><rect x="40" y="38" width="20" height="34" fill="#e4d2a8"/><circle cx="50" cy="32" r="5.4" fill="#fff" stroke="#6b4a1a" stroke-width="1"/><path d="M50 28.4V32L53 33.4" stroke="#222" stroke-width="1" fill="none"/>`+
[20,28,66,74].map(x=>arch(x,72,6,14,'#6b4a1a')).join('')+arch(45,72,10,18,'#4a3010')+`<rect x="14" y="40" width="72" height="2.4" fill="#c9a24a"/>`),
'Pelabuhan Merak':()=>W('#ff9d5c','#ffe2b0','#2a86b3','#143f66',sun(24,50,12,'#fff0b8')+`<rect y="62" width="100" height="38" fill="url(#g)"/><path d="M0 72q8-3 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#fff" stroke-width="1.2" fill="none" opacity=".4"/>`+
`<path d="M14 60H88L80 74H22z" fill="#1d4f91"/><rect x="14" y="58" width="74" height="3" fill="#e8590c"/><rect x="24" y="44" width="52" height="14" fill="#f8f8f8"/><rect x="34" y="34" width="30" height="10" fill="#fff"/><rect x="46" y="20" width="9" height="14" fill="#e8590c"/><rect x="46" y="20" width="9" height="3" fill="#222"/>`+
[28,36,44,52,60,68].map(x=>`<rect x="${x}" y="48" width="4" height="4" fill="#4aa8ff"/>`).join('')+[38,46,54].map(x=>`<rect x="${x}" y="37" width="4" height="3.4" fill="#4aa8ff"/>`).join('')),
'Bandara Soekarno-Hatta':()=>W('#4aa8ff','#cfeaff','#6b7078','#3f4349',cloud(22,24)+cloud(80,40,.9)+`<path d="M0 30Q50 10 100 24" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`+`<rect y="72" width="100" height="28" fill="url(#g)"/><path d="M6 86H20M30 86H44M54 86H68M78 86H92" stroke="#fff" stroke-width="2"/>`+
`<g transform="rotate(-14 50 48)"><path d="M14 48Q16 40 28 40H70Q90 40 92 48Q90 56 70 56H28Q16 56 14 48z" fill="#f8f8f8" stroke="#cfd6dd" stroke-width=".8"/><path d="M40 44L26 22L36 22L58 44z" fill="#dfe6ee"/><path d="M40 52L26 74L36 74L58 52z" fill="#cfd6dd"/><path d="M18 42L12 30L20 30L26 42z" fill="#c0392b"/><rect x="20" y="46" width="64" height="2.6" fill="#c0392b"/>${[34,42,50,58,66,74].map(x=>`<circle cx="${x}" cy="45" r="1.4" fill="#4a7aa8"/>`).join('')}</g>`),
'Griya Cukur Barbershop':()=>W('#8b5a3c','#4e3022','#3b2519','#24150e',`<rect x="12" y="10" width="76" height="48" rx="5" fill="#cfe9f5" stroke="#d4a017" stroke-width="3"/><path d="M20 50L40 14M34 54L60 14" stroke="#fff" opacity=".5" stroke-width="5"/>`+gr(66)+
`<g transform="translate(26 22)"><rect x="-6" y="-2" width="12" height="3" fill="#ccc"/><rect x="-6" y="46" width="12" height="3" fill="#ccc"/><clipPath id="p"><rect x="-5" y="0" width="10" height="46" rx="5"/></clipPath><g clip-path="url(#p)"><rect x="-5" y="0" width="10" height="46" fill="#fff"/><g fill="#e03131">${[-6,6,18,30,42].map(y=>`<path d="M-5 ${y}L5 ${y-8}V${y-2}L-5 ${y+6}z"/>`).join('')}</g><g fill="#2a7de1">${[0,12,24,36].map(y=>`<path d="M-5 ${y+4}L5 ${y-4}V${y-2}L-5 ${y+6}z" opacity=".0"/>`).join('')}</g></g><rect x="-5" y="0" width="10" height="46" rx="5" fill="none" stroke="#fff" stroke-width="1"/></g>`+
`<g transform="translate(62 34) rotate(-20)"><circle cx="-8" cy="12" r="5" fill="none" stroke="#f2c14e" stroke-width="2.4"/><circle cx="8" cy="12" r="5" fill="none" stroke="#f2c14e" stroke-width="2.4"/><path d="M-6 8L10 -16M6 8L-10 -16" stroke="#e8e8ee" stroke-width="3" stroke-linecap="round"/></g>`+
`<rect x="58" y="64" width="26" height="6" rx="2" fill="#222"/><path d="M60 64v-5M64 64v-5M68 64v-5M72 64v-5M76 64v-5M80 64v-5" stroke="#222" stroke-width="1.4"/>`),
'PLN Listrik':()=>W('#1b2a52','#3b5aa6','#222a3d','#10141f',`<g stroke="#9aa6c8" stroke-width="1.5" fill="none"><path d="M10 80L24 30L38 80M14 66H34M17 52H31M24 30V18M12 30H36"/><path d="M62 80L76 30L90 80M66 66H86M69 52H83M76 30V18M64 30H88"/><path d="M36 30Q50 40 64 30M12 30Q4 40 0 36M88 30Q96 40 100 36"/></g>`+
`<path d="M54 12L36 52H50L44 82L70 40H54L62 12z" fill="#ffd43b" stroke="#fff3b0" stroke-width="1.4" stroke-linejoin="round"/>`+gr(84)),
'Mulai':()=>W('#2fa84f','#1b7a37','#1b7a37','#115a28',`<g>${[0,1,2,3,4,5].flatMap(r=>[0,1,2,3,4,5].map(c=>(r+c)%2?'':`<rect x="${c*17}" y="${r*17}" width="17" height="17" fill="#fff" opacity=".12"/>`)).join('')}</g>`+
`<path d="M14 58H56V46L84 64L56 82V70H14z" fill="#fff" stroke="#0e4a22" stroke-width="2" stroke-linejoin="round"/><rect x="16" y="14" width="2" height="30" fill="#fff"/><path d="M18 14H40L36 22L40 30H18z" fill="#ffd43b"/>`),
'Penjara':()=>W('#a9b0ba','#5d636b','#4a4f57','#2b2e33',`<rect x="10" y="10" width="80" height="62" fill="#3a3f47"/>`+[18,28,38,48,58,68,78].map(x=>`<rect x="${x}" y="10" width="3.6" height="62" fill="#222" stroke="#6b717b" stroke-width=".6"/>`).join('')+`<rect x="10" y="34" width="80" height="3.6" fill="#222"/><rect x="10" y="10" width="80" height="4" fill="#222"/>`+gr(74)+`<circle cx="50" cy="52" r="0" fill="#fff"/>`),
'Parkir Bebas':()=>W('#6ab4f5','#1d4f91','#2b2f36','#16181c',`<rect x="20" y="12" width="60" height="56" rx="8" fill="#2a6fd0" stroke="#fff" stroke-width="4"/><text x="50" y="58" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="52" fill="#fff">P</text>`+gr(74)+`<path d="M8 90H92" stroke="#fff" stroke-dasharray="8 6" stroke-width="2"/>`),
'Masuk Penjara':()=>W('#1c2a4a','#0e1626','#2b2f36','#16181c',`<g opacity=".28"><path d="M50 40L0 4V76zM50 40L100 4V76z" fill="#e03131"/></g><rect x="30" y="56" width="40" height="12" rx="3" fill="#333"/><path d="M32 56a18 18 0 0 1 36 0z" fill="#e03131"/><path d="M50 56a18 18 0 0 1 18 0z" fill="#2a7de1"/><path d="M40 52a10 10 0 0 1 8-10" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"/>`+`<g stroke="#ffd43b" stroke-width="2.4" stroke-linecap="round"><path d="M16 22L26 30M84 22L74 30M50 6V16"/></g>`+gr(74)),
'Lampung':()=>W('#8fd0f0','#e8f7ff','#6fb04f','#3f7d34',cloud(20,18)+cloud(82,26,.8)+sun(84,14,6,'#fff6c8')+`<rect y="58" width="100" height="16" fill="#2a86b3"/><path d="M0 64q8-3 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#fff" stroke-width="1" fill="none" opacity=".5"/>`+gr(70)+palm(12,76,.9)+palm(90,76,.85)+
`<path d="M43 74L45 40H55L57 74z" fill="#fdfdf8" stroke="#9a9a8a" stroke-width=".8"/><rect x="44" y="58" width="12" height="3" fill="#d4a017"/><rect x="44.6" y="48" width="10.8" height="2.4" fill="#d4a017"/><path d="M47 74v-9a3 3 0 0 1 6 0v9z" fill="#8a6a2a"/>`+
`<path d="M30 42L33 24L38 33L42 16L46 29L50 10L54 29L58 16L62 33L67 24L70 42z" fill="#f2c14e" stroke="#b8860b" stroke-width="1.2" stroke-linejoin="round"/><path d="M33 42H67" stroke="#b8860b" stroke-width="1.4"/><g fill="#c0392b"><circle cx="50" cy="35" r="2"/><circle cx="41" cy="37" r="1.4"/><circle cx="59" cy="37" r="1.4"/></g>`),
'Kesempatan':()=>W('#ffb347','#e8590c','#e8590c','#c2410c',`<g fill="#fff" opacity=".18">${[[14,20],[80,16],[22,64],[84,60]].map(([x,y])=>`<path d="M${x} ${y-8}L${x+2} ${y-2}L${x+8} ${y}L${x+2} ${y+2}L${x} ${y+8}L${x-2} ${y+2}L${x-8} ${y}L${x-2} ${y-2}z"/>`).join('')}</g><circle cx="50" cy="40" r="26" fill="#fff" opacity=".22"/><text x="50" y="58" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="58" fill="#fff" stroke="#b9420a" stroke-width="2">?</text>`),
'Dana Umum':()=>W('#4cc2ff','#1c5fc4','#1c5fc4','#143f8a',`<g fill="#fff" opacity=".18"><circle cx="16" cy="18" r="5"/><circle cx="84" cy="22" r="4"/><circle cx="80" cy="60" r="5"/></g>`+
`<rect x="24" y="40" width="52" height="30" rx="3" fill="#a8672c" stroke="#5a3418" stroke-width="2"/><path d="M24 44Q24 20 50 20T76 44z" fill="#c07a34" stroke="#5a3418" stroke-width="2"/><rect x="24" y="42" width="52" height="5" fill="#f2c14e"/><rect x="44" y="40" width="12" height="14" rx="2" fill="#f2c14e" stroke="#5a3418" stroke-width="1.4"/><circle cx="50" cy="47" r="2" fill="#5a3418"/><g fill="#ffd43b" stroke="#c99a1a"><circle cx="34" cy="26" r="4"/><circle cx="66" cy="26" r="4"/><circle cx="50" cy="18" r="4"/></g>`),
'Pajak':(v)=>W(v?'#355c7d':'#4b3b5c','#1d2a3a','#1d2a3a','#10141f',
`<path d="M34 36Q50 20 66 36L74 76H26z" fill="#c8a24a" stroke="#fff3b0" stroke-width="2"/><rect x="40" y="30" width="20" height="8" rx="3" fill="#a9852f"/><text x="50" y="68" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="34" fill="#fff6c8">$</text>`+
`<g fill="#ffd43b" stroke="#c99a1a">${[[14,20],[84,14],[10,56],[88,52]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.5"/>`).join('')}</g><g fill="#c99a1a" font-family="Arial" font-size="7" font-weight="700" text-anchor="middle">${[[14,22.4],[84,16.4],[10,58.4],[88,54.4]].map(([x,y])=>`<text x="${x}" y="${y}">%</text>`).join('')}</g>`)
};

function famFor(s){
  const n=s.n;
  if(LM[n])return LM[n];
  if(s.t=='x')return()=>LM['Pajak'](n=='Pajak Studi Banding DPR'?1:0);
  if(s.t=='c')return LM['Kesempatan'];
  if(s.t=='d')return LM['Dana Umum'];
  if(s.t=='s')return LM['Mulai'];
  if(s.t=='j')return LM['Penjara'];
  if(s.t=='f')return LM['Parkir Bebas'];
  if(s.t=='gj')return LM['Masuk Penjara'];
  if(s.t=='u')return n[0]=='G'?LM['Griya Cukur Barbershop']:LM['PLN Listrik'];
  return null;
}
window.artSvg=function(s){const f=famFor(s);return f?f():W('#ddd','#bbb','#999','#777','')};
window.__ART_NAMES=Object.keys(LM);
})();
