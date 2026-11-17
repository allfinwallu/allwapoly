/* Allwapoly - Ilustrasi karakter Gacha Kelas (SVG vektor, digambar sendiri)
   Garis tebal cokelat tua + warna hangat senada logo. Tajam di layar apa pun.
   API: GART.svg(idKelas) -> string <svg> | GART.chest() -> peti gacha | GART.ids */
(function(){
const O='#3b2314';
const sa=w=>`stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const P=(d,f,w=5)=>`<path d="${d}" fill="${f}" ${w?sa(w):''}/>`;
const Pn=(d,c,w=5)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const E=(cx,cy,rx,ry,f,w=5)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${w?sa(w):''}/>`;
const C=(cx,cy,r,f,w=5)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${w?sa(w):''}/>`;
const R=(x,y,w,h,r,f,sw=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${sw?sa(sw):''}/>`;
const L=(x1,y1,x2,y2,c=O,w=5)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const arm=(x1,y1,x2,y2,col,sk,hr=9)=>L(x1,y1,x2,y2,O,25)+L(x1,y1,x2,y2,col,15)+C(x2,y2,hr,sk,4.5);
const star=(x,y,r,f)=>`<path d="M${x} ${y-r}L${x+r*.3} ${y-r*.3}L${x+r} ${y}L${x+r*.3} ${y+r*.3}L${x} ${y+r}L${x-r*.3} ${y+r*.3}L${x-r} ${y}L${x-r*.3} ${y-r*.3}Z" fill="${f}" ${sa(2.5)}/>`;
const heart=(x,y,s,f)=>`<path d="M${x} ${y+s}C${x-2*s} ${y-.6*s} ${x-.8*s} ${y-1.6*s} ${x} ${y-.6*s}C${x+.8*s} ${y-1.6*s} ${x+2*s} ${y-.6*s} ${x} ${y+s}Z" fill="${f}" ${sa(3)}/>`;
const steam=(x,y)=>{const d=`M${x} ${y}Q${x-9} ${y-10} ${x} ${y-20}Q${x+9} ${y-30} ${x} ${y-40}`;return Pn(d,O,10)+Pn(d,'#fff',5)};

const S1='#ffd5a8',S2='#f0b27a',S3='#d28b57';
const FEET=E(80,207,17,8,'#6b3b1c',4.5)+E(120,207,17,8,'#6b3b1c',4.5);
const TOR=c=>P('M58 206V160Q58 124 100 124Q142 124 142 160V206Z',c)+Pn('M68 152Q68 140 80 136','#fff',5).replace('stroke-width="5"','stroke-width="5" stroke-opacity=".35"');
const HD=sk=>C(51,92,9,sk,4.5)+C(149,92,9,sk,4.5)+E(100,86,50,46,sk);
const CH='<ellipse cx="66" cy="108" rx="9" ry="5.5" fill="#ff7e5f" opacity=".5"/><ellipse cx="134" cy="108" rx="9" ry="5.5" fill="#ff7e5f" opacity=".5"/>';
const EYES={
  n:`<ellipse cx="80" cy="92" rx="6.5" ry="8.5" fill="${O}"/><ellipse cx="120" cy="92" rx="6.5" ry="8.5" fill="${O}"/><circle cx="82.5" cy="89" r="2.7" fill="#fff"/><circle cx="122.5" cy="89" r="2.7" fill="#fff"/>`,
  h:Pn('M70 96Q80 83 90 96',O,5.5)+Pn('M110 96Q120 83 130 96',O,5.5),
  s:R(65,83,30,20,8,'#1f1612',4.5)+R(105,83,30,20,8,'#1f1612',4.5)+L(95,92,105,92,O,4.5)+L(71,89,78,89,'#fff',3.5)+L(111,89,118,89,'#fff',3.5),
  g:C(80,92,15,'#ffffff80',4.5)+C(120,92,15,'#ffffff80',4.5)+L(95,92,105,92,O,4.5)+`<ellipse cx="80" cy="93" rx="5.5" ry="7" fill="${O}"/><ellipse cx="120" cy="93" rx="5.5" ry="7" fill="${O}"/><circle cx="82" cy="90" r="2.3" fill="#fff"/><circle cx="122" cy="90" r="2.3" fill="#fff"/>`
};
const BROW={mad:L(66,74,92,83,O,5.5)+L(134,74,108,83,O,5.5),sad:L(66,84,90,75,O,5)+L(134,84,110,75,O,5)};
const MOUTH={
  smile:Pn('M87 109Q100 122 113 109',O,4.8),
  grin:P('M84 107Q100 130 116 107Z','#7a2a1a',4.5)+'<path d="M92 118Q100 125 108 118Q100 113 92 118Z" fill="#ff7a7a"/>',
  sad:Pn('M89 118Q100 106 111 118',O,4.8),
  smirk:Pn('M89 112Q102 118 113 104',O,4.8),
  shout:P('M85 106Q100 134 115 106Z','#7a2a1a',4.5)+'<path d="M91 120Q100 127 109 120Q100 114 91 120Z" fill="#ff7a7a"/>'
};
const fig=o=>(o.back||'')+FEET+TOR(o.top)+(o.tor||'')+(o.arms||'')+HD(o.sk)+(o.hair||'')+CH+EYES[o.eyes||'n']+(o.brow?BROW[o.brow]:'')+MOUTH[o.mouth||'smile']+(o.front||'');

const ART={
warga:()=>fig({sk:S2,top:'#f08a24',
  tor:P('M86 127L100 146L114 127Z',S2,4)+R(108,160,18,16,4,'#f9b25a',3.5),
  arms:arm(62,148,50,178,'#f08a24',S2)+arm(138,146,160,120,'#f08a24',S2),
  hair:P('M51 84Q44 36 100 38Q156 36 149 84Q140 62 122 64Q108 50 90 62Q66 58 51 84Z','#5a3420'),
  front:C(170,104,14,'#ffd34d',4.5)+C(170,104,7,'none',3)+star(186,86,7,'#fff')}),
pengemis:()=>fig({sk:S3,top:'#b98a54',
  tor:R(70,140,18,16,3,'#e0b27a',3)+Pn('M74 148H84','#7a5230',2.5)+R(112,158,20,18,3,'#8a5a3a',3)+Pn('M62 200L70 192L78 202L86 192L94 202L102 192L110 202L118 192L126 202L134 192L140 200','#7a5230',3.5),
  arms:arm(60,148,74,176,'#b98a54',S3)+arm(140,148,126,176,'#b98a54',S3),
  hair:P('M52 82Q42 44 78 40Q86 28 108 38Q150 36 148 82Q138 66 122 70Q112 58 96 68Q70 62 52 82Z','#8a8680')+[[88,126],[96,129],[104,129],[112,126],[100,134]].map(p=>C(p[0],p[1],1.6,O,0)).join(''),
  eyes:'n',brow:'sad',mouth:'sad',
  front:P('M66 172Q100 214 134 172Z','#f2e4c8',4.5)+E(100,172,34,7,'#d9c39a',4.5)+C(88,167,6,'#ffd34d',3)+C(104,164,6,'#ffd34d',3)+C(117,168,6,'#ffd34d',3)+star(152,150,7,'#fff')}),
kkn:()=>fig({sk:S2,top:'#b3342a',
  back:R(120,116,56,72,20,'#3d8fd6',5)+R(132,150,32,22,8,'#2a6db0',4),
  tor:P('M86 126L100 150L114 126Z','#fff',4)+L(100,150,100,206,O,3.5)+R(114,152,20,12,3,'#fff6d6',3)+C(100,172,3.5,'#ffd34d',2)+C(100,188,3.5,'#ffd34d',2),
  arms:arm(62,148,52,178,'#b3342a',S2)+arm(138,146,166,114,'#b3342a',S2),
  hair:P('M51 84Q42 38 100 36Q158 38 149 84Q142 60 118 62Q100 50 82 62Q60 62 51 84Z','#2a1a12')+Pn('M96 40Q92 24 108 26','#2a1a12',5),
  eyes:'g',mouth:'grin'}),
preman:()=>fig({sk:S3,top:'#2b2b2b',
  tor:P('M78 127Q100 156 122 127Z',S3,4)+Pn('M80 132Q100 164 120 132','#ffd34d',6.5)+C(100,157,7,'#ffd34d',3.5),
  arms:arm(60,146,112,168,S3,S3,10)+arm(140,146,88,172,S3,S3,10),
  hair:P('M50 76Q100 30 150 76L150 84Q100 54 50 84Z','#d62d20',4.5)+C(152,80,8,'#d62d20',4)+P('M156 84L172 98L160 102Z','#d62d20',3.5)+[[70,66],[86,58],[104,56],[122,60],[136,68]].map(p=>C(p[0],p[1],2,'#fff',0)).join(''),
  eyes:'s',brow:'mad',mouth:'smirk',
  front:L(121,106,134,122,'#c94a3a',3.5)+L(108,113,132,104,'#e8d18a',3.5)}),
aktivis:()=>fig({sk:S2,top:'#e8651a',
  back:P('M144 66Q188 66 178 122Q170 100 148 98Z','#2a1a12',4.5),
  tor:star(100,162,13,'#ffe27a'),
  arms:arm(62,142,40,98,'#e8651a',S2,12)+arm(138,146,152,128,'#e8651a',S2),
  hair:P('M50 84Q40 38 100 36Q160 38 150 84Q140 56 112 58Q84 52 50 84Z','#2a1a12')+P('M50 70Q100 48 150 70L150 80Q100 58 50 80Z','#c0392b',4.5),
  eyes:'n',brow:'mad',mouth:'shout',
  front:P('M148 114L176 98L176 140L148 130Z','#f4c542',4.5)+R(138,118,14,16,4,'#d9962a',4)+Pn('M183 108Q191 119 183 130','#e8651a',4)+Pn('M189 100Q200 119 189 138','#e8651a',4)}),
buzzer:()=>fig({sk:S1,top:'#2f9e8f',
  back:E(100,130,54,22,'#25806f',5),
  tor:L(90,134,88,162,'#fff',3.5)+L(110,134,112,162,'#fff',3.5)+P('M72 188Q100 178 128 188V206H72Z','#25806f',4),
  arms:arm(62,148,56,178,'#2f9e8f',S1)+arm(138,146,126,166,'#2f9e8f',S1),
  hair:P('M50 84Q42 36 100 36Q158 36 150 84Q140 60 118 62Q92 70 50 84Z','#3a2216')+Pn('M52 86Q50 30 100 30Q150 30 148 86',O,13)+Pn('M52 86Q50 30 100 30Q150 30 148 86','#ff6b3d',7)+E(48,96,10,15,'#ff6b3d',4.5)+E(152,96,10,15,'#ff6b3d',4.5),
  eyes:'n',mouth:'smirk',
  front:R(112,152,28,44,6,'#2d2d33',4.5)+R(116,158,20,32,3,'#ffe9a8',0)+heart(126,172,4,'#e03a2a')+heart(158,128,8,'#ff4d6d')+heart(176,104,6,'#ff4d6d')+star(180,142,6,'#fff')}),
pedagang:()=>fig({sk:S2,top:'#fff0cc',
  tor:P('M74 140H126V206H74Z','#e8651a',4.5)+R(86,176,28,20,4,'#f59b4a',3.5)+L(76,140,70,128,'#e8651a',4)+L(124,140,130,128,'#e8651a',4),
  arms:arm(62,148,56,178,'#fff0cc',S2)+arm(138,146,160,126,'#fff0cc',S2),
  hair:P('M36 76Q100 6 164 76Q100 62 36 76Z','#e8c05a',4.5)+Pn('M64 64Q74 46 86 38','#b98a30',3)+Pn('M100 60V32','#b98a30',3)+Pn('M136 64Q126 46 114 38','#b98a30',3),
  eyes:'h',mouth:'grin',
  front:P('M28 174H84L78 206H34Z','#b9803a',4.5)+C(44,170,10,'#e03a2a',4)+C(62,168,10,'#ff9a2a',4)+C(76,172,8,'#6bbf3a',4)+L(34,190,80,190,'#7a5120',3)+P('M148 120Q146 100 160 98Q174 100 172 120Q178 138 160 140Q142 138 148 120Z','#d9b26a',4.5)+L(152,102,168,102,'#8a5a1a',4.5)+C(160,122,7,'#ffd34d',3)}),
buruh:()=>fig({sk:S1,top:'#ffffff',
  tor:P('M94 136H106L110 152L100 186L90 152Z','#c0392b',4)+P('M92 130H108L106 140H94Z','#a82a20',3.5)+P('M82 124L98 134L88 148Z','#fff',3.5)+P('M118 124L102 134L112 148Z','#fff',3.5)+L(120,130,124,170,'#f4c542',4)+R(113,168,24,28,3,'#fff6d6',3.5)+C(125,179,4.5,S1,2),
  arms:arm(62,148,56,176,'#fff',S1)+arm(138,148,150,178,'#fff',S1),
  hair:P('M51 82Q44 36 100 36Q156 36 149 82Q142 56 100 56Q58 56 51 82Z','#2a1a12')+Pn('M78 52Q84 44 96 44','#5a3420',3),
  eyes:'n',mouth:'smile',
  front:R(136,176,50,32,6,'#8a4f22',4.5)+Pn('M150 176V168Q150 164 154 164H168Q172 164 172 168V176',O,4.5)+R(156,186,10,8,2,'#ffd34d',2.5)+P('M40 162H62L59 188H43Z','#fff',4)+R(41,171,20,9,2,'#e8651a',3)+Pn('M47 154Q43 146 49 140','#c9b79a',3.5)+Pn('M56 156Q52 148 58 142','#c9b79a',3.5)}),
dpr:()=>fig({sk:S2,top:'#34261f',
  tor:P('M72 134L90 128L98 160L80 192Z','#4a3830',3.5)+P('M128 134L110 128L102 160L120 192Z','#4a3830',3.5)+P('M84 126L100 156L116 126Z','#fff',4)+P('M95 140H105L108 158L100 192L92 158Z','#f4b400',4)+star(80,152,6,'#ffd34d'),
  arms:arm(62,148,52,178,'#34261f',S2)+arm(138,146,152,170,'#34261f',S2,10),
  hair:P('M54 76L58 40Q100 26 142 40L146 76Q100 60 54 76Z','#1f1a18',4.5)+Pn('M56 70Q100 56 144 70','#f4b400',4.5)+star(100,46,6,'#ffd34d'),
  eyes:'h',mouth:'grin',
  front:R(138,164,42,28,4,'#5fae5b',4.5)+R(153,164,12,28,0,'#f2e4c8',3)+C(159,178,4,'#5fae5b',2)+C(178,150,8,'#ffd34d',3.5)+star(186,126,7,'#fff')+star(34,120,6,'#ffe27a')}),
bgn:()=>fig({sk:S2,top:'#9a5a22',
  tor:P('M86 126L100 142L114 126Z','#7a4418',3.5)+[[76,150],[124,150],[88,172],[112,172],[100,160]].map(p=>P(`M${p[0]} ${p[1]-7}l7 7l-7 7l-7 -7z`,'#f4c542',2.5)).join('')+L(86,128,92,150,'#2f9e8f',4)+L(114,128,108,150,'#2f9e8f',4)+R(90,150,20,26,3,'#fff',3.5)+C(100,160,4.5,'#2f9e8f',2),
  arms:arm(60,148,62,178,'#9a5a22',S2)+arm(140,148,138,178,'#9a5a22',S2),
  hair:P('M51 82Q44 36 100 36Q156 36 149 82Q140 60 108 58Q76 56 51 82Z','#1f1a18'),
  eyes:'h',mouth:'smile',
  front:P('M86 104Q94 98 100 103Q106 98 114 104Q106 110 100 106Q94 110 86 104Z','#1f1a18',3)+P('M46 172H154L146 202H54Z','#cfd3da',4.5)+L(56,180,144,180,'#aab0ba',3)+E(74,189,14,7,'#fff',3.5)+E(100,190,11,6,'#6bbf3a',3.5)+E(126,189,13,7,'#e8651a',3.5)+star(164,150,7,'#fff')}),
mbg:()=>fig({sk:S3,top:'#fff6e0',
  tor:P('M82 126L100 142L118 126Z','#d62d20',4)+C(88,156,4,'#e8651a',2)+C(88,174,4,'#e8651a',2),
  arms:arm(62,148,50,172,'#fff6e0',S3)+arm(138,146,156,118,'#fff6e0',S3),
  hair:C(72,44,20,'#fff',4.5)+C(128,44,20,'#fff',4.5)+C(100,32,24,'#fff',4.5)+R(60,56,80,22,7,'#fff',4.5)+Pn('M72 66H128','#e6d9bd',3),
  eyes:'h',mouth:'grin',
  front:P('M80 100Q92 90 100 98Q108 90 120 100Q108 109 100 102Q92 109 80 100Z','#2a1a12',3.5)+L(156,118,176,66,O,9)+L(156,118,176,66,'#c9ced6',4.5)+C(180,54,14,'#c9ced6',4.5)+C(180,56,8,'#e8651a',0)+R(52,168,96,38,10,'#4a4a52',5)+R(46,162,108,14,7,'#6b6b75',4.5)+R(32,178,16,10,5,'#4a4a52',4)+R(152,178,16,10,5,'#4a4a52',4)+Pn('M62 190Q64 184 72 182','#fff',3.5).replace('stroke-width="3.5"','stroke-width="3.5" stroke-opacity=".45"')+steam(82,158)+steam(112,158)}),
presiden:()=>fig({sk:S2,top:'#23232b',
  tor:P('M72 134L90 128L98 160L80 192Z','#2f2f3a',3.5)+P('M128 134L110 128L102 160L120 192Z','#2f2f3a',3.5)+P('M84 126L100 158L116 126Z','#fff',4)+P('M95 142H105L108 160L100 192L92 160Z','#d62d20',4)+P('M64 138L74 126L138 184L128 196Z','#d62d20',3.5)+L(72,134,132,190,'#fff',3)+C(100,172,8,'#ffd34d',3.5)+star(100,172,4,'#fff')+star(80,152,6,'#ffd34d'),
  arms:arm(62,148,44,174,'#23232b',S2)+arm(138,146,158,112,'#23232b',S2,10),
  hair:P('M54 72Q54 36 100 32Q146 36 146 72Q100 60 54 72Z','#17171c',4.5)+Pn('M56 67Q100 55 144 67','#ffd34d',3.5)+star(100,46,6,'#ffd34d'),
  eyes:'n',mouth:'smile',
  front:L(40,208,40,136,O,7)+L(40,208,40,136,'#c9a24a',3.5)+R(40,136,40,12,2,'#d62d20',4)+R(40,148,40,12,2,'#fff',4)+star(30,100,6,'#ffe27a')+star(176,150,7,'#fff')+star(168,84,5,'#ffd34d')})
};

const NAMA={warga:'Warga Biasa',pengemis:'Pengemis',kkn:'Mahasiswa KKN',preman:'Preman',aktivis:'Aktivis',buzzer:'Buzzer',pedagang:'Pedagang',buruh:'Buruh Kantoran',dpr:'DPR',bgn:'Kepala BGN',mbg:'Pemilik Dapur MBG',presiden:'Presiden'};
function svg(id){
  const f=ART[id];if(!f)return '';
  return `<svg class="gsvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" role="img" aria-label="${NAMA[id]||id}" preserveAspectRatio="xMidYMid meet">${f()}</svg>`}

/* peti gacha: warna badan lewat CSS (--cb badan, --cs ikat, --cg kunci) supaya bisa berubah per tingkat */
function chest(){
  return `<svg class="gchsvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 170" aria-hidden="true">
  <ellipse cx="100" cy="160" rx="84" ry="9" fill="#000" opacity=".28"/>
  <path class="cb" d="M24 78H176V146Q176 156 166 156H34Q24 156 24 146Z" ${sa(5)}/>
  <rect class="cs" x="40" y="78" width="16" height="78" ${sa(4.5)}/><rect class="cs" x="144" y="78" width="16" height="78" ${sa(4.5)}/>
  <ellipse class="cin" cx="100" cy="80" rx="74" ry="9" fill="#fff6c8"/>
  <g class="lid"><path class="cb" d="M24 80V58Q24 30 100 30Q176 30 176 58V80Z" ${sa(5)}/>
  <path class="cs" d="M40 80V40Q48 36 56 35V80Z" ${sa(4.5)}/><path class="cs" d="M144 80V35Q152 36 160 40V80Z" ${sa(4.5)}/>
  <path d="M36 56Q40 42 58 38" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/></g>
  <rect class="cg" x="86" y="70" width="28" height="34" rx="7" ${sa(4.5)}/><circle cx="100" cy="84" r="4.5" fill="${O}"/><path d="M100 86V94" stroke="${O}" stroke-width="4" stroke-linecap="round"/>
  </svg>`}

window.GART={svg,chest,ids:Object.keys(ART)};
})();
