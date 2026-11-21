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
,
/* ===== kelas baru: Legend (strata pejabat & elite ekonomi) ===== */
gubernur:()=>fig({sk:S2,top:'#c9a35a',
  tor:P('M86 126L100 142L114 126Z','#a88338',3.5)+L(100,142,100,206,O,3)+C(100,160,3.5,'#ffd34d',2)+C(100,180,3.5,'#ffd34d',2)+R(114,152,20,12,3,'#fff6d6',3)+P('M60 134L76 126L80 140Z','#ffd34d',3)+P('M140 134L124 126L120 140Z','#ffd34d',3),
  arms:arm(62,148,52,178,'#c9a35a',S2)+arm(138,146,150,172,'#c9a35a',S2),
  hair:P('M52 80Q46 38 100 36Q154 38 148 80Q140 58 100 56Q60 58 52 80Z','#1f1a18')+P('M60 60Q100 44 140 60L138 66Q100 52 62 66Z','#b8892a',3.5),
  eyes:'n',mouth:'smirk',
  front:R(140,160,44,34,4,'#f2e4c8',4.5)+Pn('M148 172H176M148 180H168','#b98a54',3)+C(168,170,6,'#d62d20',3)+L(168,176,168,184,O,3)+star(34,128,6,'#ffe27a')+star(182,136,6,'#fff')}),
menteri:()=>fig({sk:S1,top:'#2b6e8f',
  tor:P('M86 126L100 144L114 126Z','#fff',3.5)+[[78,154],[122,154],[86,176],[114,176],[100,164]].map(p=>P(`M${p[0]} ${p[1]-6}l6 6l-6 6l-6 -6z`,'#f4c542',2.5)).join('')+P('M95 142H105L107 158L100 188L93 158Z','#d62d20',3.5),
  arms:arm(62,148,52,178,'#2b6e8f',S1)+arm(138,146,150,128,'#2b6e8f',S1),
  hair:P('M52 80Q46 38 100 36Q154 38 148 80Q140 60 108 56Q76 54 52 80Z','#8a8680'),
  eyes:'g',mouth:'smile',
  front:R(134,100,54,44,5,'#fff6d6',4.5)+L(144,134,144,118,'#2f9e8f',7)+L(156,134,156,110,'#e8651a',7)+L(168,134,168,122,'#f4c542',7)+Pn('M142 112L162 102L178 108','#d62d20',3)+R(24,170,40,28,5,'#5a3420',4.5)+Pn('M36 170V164Q36 160 40 160H48Q52 160 52 164V170',O,4)+R(40,180,8,7,2,'#ffd34d',2.5)}),
jenderal:()=>fig({sk:S3,top:'#4f6b3a',
  tor:P('M86 126L100 146L114 126Z','#3b5228',3.5)+R(76,152,18,10,2,'#d62d20',2.5)+R(96,152,18,10,2,'#f4c542',2.5)+R(116,152,18,10,2,'#2a7de1',2.5)+R(76,166,18,10,2,'#f4c542',2.5)+R(96,166,18,10,2,'#fff',2.5)+star(66,134,6,'#ffd34d')+star(78,130,5,'#ffd34d')+star(122,130,5,'#ffd34d')+star(134,134,6,'#ffd34d'),
  arms:arm(62,148,52,180,'#4f6b3a',S3)+arm(138,146,128,98,'#4f6b3a',S3),
  hair:P('M50 76Q52 34 100 32Q148 34 150 76L150 82Q100 64 50 82Z','#3b5228',4.5)+R(46,72,108,12,5,'#2b3a1c',4)+star(100,50,8,'#ffd34d'),
  eyes:'n',brow:'mad',mouth:'smirk',
  front:star(34,100,7,'#ffd34d')+star(170,178,6,'#fff')}),
konglomerat:()=>fig({sk:S2,top:'#17171c',
  tor:P('M82 126L100 150L118 126Z','#fff',3.5)+P('M72 134L88 128L96 188L74 188Z','#ffd34d',3.5)+P('M128 134L112 128L104 188L126 188Z','#ffd34d',3.5)+Pn('M78 138Q100 190 122 138','#ffd34d',5)+C(100,174,8,'#6ee7ff',3.5)+Pn('M96 174L100 170L104 174','#fff',2),
  arms:arm(62,148,52,178,'#17171c',S2)+arm(138,146,156,168,'#17171c',S2),
  hair:P('M52 82Q48 56 100 54Q152 56 148 82Q130 66 100 66Q70 66 52 82Z','#b8b8c0')+R(66,16,68,40,6,'#17171c',4.5)+E(100,56,56,9,'#17171c',4.5)+R(66,42,68,9,0,'#ffd34d',0)+L(66,42,134,42,O,2.5),
  eyes:'h',mouth:'grin',
  front:P('M148 168Q130 176 134 196Q140 208 164 208Q188 208 190 196Q192 176 172 168Q176 156 168 156Q160 160 156 156Q150 160 148 168Z','#2f9e5b',4.5)+Pn('M154 170H170',O,3.5)+C(160,188,8,'#ffd34d',3)+Pn('M160 183V193M156 186H164',O,2.5)+C(36,198,9,'#ffd34d',3.5)+C(52,200,9,'#ffd34d',3.5)+C(44,188,9,'#ffe27a',3.5)+star(30,150,6,'#fff')}),
/* ===== kelas baru: Supreme ===== */
suara:()=>fig({sk:S3,top:'#f4f4f8',
  back:Pn('M20 110Q10 60 40 36','#d62d20',6)+Pn('M180 110Q190 60 160 36','#fff',6)+star(100,16,8,'#ffd34d'),
  tor:P('M84 126L100 148L116 126Z','#d62d20',3.5)+Pn('M72 160H128','#d62d20',6)+Pn('M72 176H128','#d62d20',6)+star(100,196,6,'#ffd34d'),
  arms:arm(62,142,38,92,'#f4f4f8',S3,12)+arm(138,148,148,178,'#f4f4f8',S3),
  hair:P('M50 82Q42 36 100 34Q158 36 150 82Q140 58 100 56Q60 58 50 82Z','#17171c')+Pn('M52 66Q100 48 148 66','#d62d20',9)+Pn('M52 66Q100 48 148 66','#fff',3.5).replace('stroke-linecap="round"','stroke-linecap="butt" stroke-dasharray="9 9"'),
  eyes:'n',brow:'mad',mouth:'shout',
  front:C(38,86,7,'#6a3be0',3)+L(30,78,24,70,'#ffd34d',3.5)+L(46,74,50,64,'#ffd34d',3.5)+L(26,90,16,92,'#ffd34d',3.5)+R(124,164,60,44,6,'#d62d20',4.5)+R(144,170,20,5,2,O,0)+R(138,142,32,36,2,'#fff',3.5)+Pn('M144 160L151 168L164 150','#2e9e57',4)+star(182,134,6,'#fff')}),
wapres:()=>fig({sk:S2,top:'#1f2a44',
  tor:P('M72 134L90 128L98 160L80 192Z','#2c3a5e',3.5)+P('M128 134L110 128L102 160L120 192Z','#2c3a5e',3.5)+P('M84 126L100 156L116 126Z','#fff',4)+P('M95 142H105L108 160L100 192L92 160Z','#2a7de1',4)+star(80,152,6,'#ffd34d')+C(120,152,5,'#ffd34d',2.5),
  arms:arm(62,148,52,178,'#1f2a44',S2)+arm(138,146,150,126,'#1f2a44',S2,10),
  hair:P('M58 70Q58 38 100 36Q142 38 142 70Q100 58 58 70Z','#17171c',4.5)+R(58,56,84,12,4,'#17171c',4.5)+Pn('M60 62H140','#ffd34d',2.5)+star(100,48,5,'#ffd34d'),
  eyes:'n',mouth:'smile',
  front:L(172,208,172,120,O,6)+L(172,208,172,120,'#c9a24a',3)+P('M172 120L196 126L172 140Z','#d62d20',3.5)+P('M172 140L196 146L172 130Z','#fff',3.5)+star(30,110,6,'#ffe27a')+star(34,168,5,'#fff')}),
ketuamk:()=>fig({sk:S1,top:'#1f1f26',
  tor:P('M88 126L100 154L112 126Z','#fff',3.5)+P('M92 134L100 160L108 134Z','#e8e8ee',2.5)+L(100,150,100,206,'#ffd34d',3.5)+P('M62 140L80 128L88 206H66Z','#2d2d36',3.5)+P('M138 140L120 128L112 206H134Z','#2d2d36',3.5),
  arms:arm(62,148,52,176,'#1f1f26',S1)+arm(138,146,150,120,'#1f1f26',S1,10),
  hair:P('M52 80Q46 38 100 36Q154 38 148 80Q140 62 100 60Q60 62 52 80Z','#c4c4cc'),
  eyes:'n',mouth:'smirk',
  front:C(80,92,15,'#ffffff40',4.5)+C(120,92,15,'#ffffff40',4.5)+L(95,92,105,92,O,4.5)+L(138,120,168,86,'#7a4a1e',6)+R(154,70,28,16,4,'#a8794f',4.5)+R(26,176,64,10,3,'#ffd34d',4)+L(58,176,58,146,O,5)+Pn('M30 150H86','#ffd34d',4)+Pn('M32 150L28 164H44Z','#ffd34d',3)+Pn('M84 150L80 164H96Z','#ffd34d',3)+star(180,150,6,'#fff')}),
/* ===== DIVINE GODLY ===== */
elite:()=>fig({sk:S2,top:'#101018',
  back:`<defs><linearGradient id="egd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5ea8"/><stop offset=".25" stop-color="#ffd34d"/><stop offset=".5" stop-color="#5dffb0"/><stop offset=".75" stop-color="#4ab3ff"/><stop offset="1" stop-color="#b06bff"/></linearGradient></defs>`+
    [0,30,60,90,120,150].map(a=>`<line x1="100" y1="100" x2="${(100+120*Math.cos(a*Math.PI/180)).toFixed(1)}" y2="${(100+120*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="url(#egd)" stroke-width="5" stroke-linecap="round" opacity=".55"/><line x1="100" y1="100" x2="${(100-120*Math.cos(a*Math.PI/180)).toFixed(1)}" y2="${(100-120*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="url(#egd)" stroke-width="5" stroke-linecap="round" opacity=".55"/>`).join('')+
    `<path d="M40 128Q22 170 34 210H166Q178 170 160 128Q130 150 100 150Q70 150 40 128Z" fill="#2a1c5a" ${sa(5)}/>`,
  tor:P('M72 134L90 128L98 160L80 192Z','#1b1b28',3.5)+P('M128 134L110 128L102 160L120 192Z','#1b1b28',3.5)+P('M84 126L100 156L116 126Z','#fff',4)+P('M95 142H105L108 160L100 192L92 160Z','url(#egd)',4)+star(80,152,6,'#ffd34d')+star(120,152,6,'#ffd34d')+C(100,172,6,'#6ee7ff',3),
  arms:arm(62,148,52,176,'#101018',S2)+arm(138,146,152,124,'#101018',S2,10),
  hair:P('M52 80Q44 34 100 30Q156 34 148 80Q140 58 100 54Q60 58 52 80Z','#f4f4ff')+Pn('M60 62Q100 40 140 62','#ffd34d',3),
  eyes:'s',mouth:'smirk',
  front:`<ellipse cx="100" cy="22" rx="42" ry="10" fill="none" stroke="url(#egd)" stroke-width="7"/><ellipse cx="100" cy="22" rx="42" ry="10" fill="none" stroke="${O}" stroke-width="2"/>`+
    P('M76 40L84 22L92 34L100 16L108 34L116 22L124 40Z','#ffd34d',3.5)+
    C(158,106,22,'#2a7de1',4.5)+P('M148 96Q158 90 164 98Q160 108 150 112Q142 106 148 96Z','#5fae5b',2.5)+P('M162 114Q172 112 174 120Q168 128 160 124Z','#5fae5b',2.5)+Pn('M136 106H180M158 84Q146 106 158 128M158 84Q170 106 158 128','#fff',1.8).replace('stroke="#fff"','stroke="#ffffffaa"')+
    E(158,106,32,8,'none',3).replace('fill="none"','fill="none" transform="rotate(-18 158 106)"')+
    star(30,120,7,'#fff')+star(40,176,6,'#ffd34d')+star(176,176,7,'#fff')+star(18,70,5,'#ffd34d')})

};

const NAMA={warga:'Warga Biasa',pengemis:'Pengemis',kkn:'Mahasiswa KKN',preman:'Preman',aktivis:'Aktivis',buzzer:'Buzzer',pedagang:'Pedagang',buruh:'Buruh Kantoran',dpr:'DPR',bgn:'Kepala BGN',mbg:'Pemilik Dapur MBG',presiden:'Presiden',gubernur:'Gubernur',menteri:'Menteri',jenderal:'Jenderal',konglomerat:'Konglomerat',suara:'Suara Rakyat',wapres:'Wakil Presiden',ketuamk:'Ketua MK',elite:'Elite Global'};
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
