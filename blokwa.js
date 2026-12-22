/* ============================================================================
   BLOKWA - susun blok ala Block Blast, KERJA SAMA BERDUA  (terintegrasi Allwapoly)
   Mode:  Sendiri | Duo Gantian (satu HP berdua) | Duo Online (beda HP, lewat ruang online-game.js)
   Aturan duo: satu papan 8x8 & satu skor tim. Pasangan GANTIAN menaruh 1 blok dari 3 blok bersama.
     - baris/kolom penuh hancur. Hancurkan terus = KOMBO (tahan sampai 2 langkah tanpa hancur, langkah ke-3 memutus).
     - bila kalian BERGANTIAN menghancurkan baris = bonus 💞 DUO (makin panjang makin besar).
     - bukan giliranmu: ketuk papan = isyarat (ping) untuk pasangan, plus emoji semangat.
     - tamat bila tidak ada blok tersisa yang muat. Online: skor tim >= BLOK_R1 -> kedua pemain juara 1 (hadiah koin utama).
   Terhubung ke online-game.js lewat window.BLOKWA.og  = { init, show, apply, skip, stop, info }  (game id 'blok').
   ========================================================================== */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const clone=o=>JSON.parse(JSON.stringify(o));

/*ENGINE-BEGIN*/
const N=8,BLOK_R1=1500;                       /* BLOK_R1: skor tim minimal agar online dapat juara 1 (samakan dengan seatRank di online-game.js) */
const COLS=['#ff5d73','#ff9f3a','#ffd23f','#4fd36b','#38c6ea','#5b7cff','#b86bff','#bfe9ff','#2b2b3a'];   /* 1-7 blok biasa, 8 = es, 9 = bom */
const SH=[['#'],['##'],['###'],['####'],['#####'],['#','#'],['#','#','#'],['#','#','#','#'],['#','#','#','#','#'],
 ['##','##'],['###','###'],['##','##','##'],['###','###','###'],
 ['#.','##'],['.#','##'],['##','#.'],['##','.#'],
 ['#..','#..','###'],['..#','..#','###'],['###','#..','#..'],['###','..#','..#'],
 ['#.','#.','##'],['.#','.#','##'],['##','#.','#.'],['##','.#','.#'],
 ['###','#..'],['###','..#'],['#..','###'],['..#','###'],
 ['###','.#.'],['.#.','###'],['#.','##','#.'],['.#','##','.#'],
 ['.##','##.'],['##.','.##'],['#.','##','.#'],['.#','##','#.']];
const P=SH.map(rows=>{const c=[];rows.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(r[x]==='#')c.push([x,y])});return{c,w:Math.max(...rows.map(r=>r.length)),h:rows.length,n:c.length}});
const WT=P.map(p=>p.n===1?.5:p.n===2?1.1:p.n===3?1.5:p.n===4?1.5:p.n===5?.9:p.n===6?.8:.45);
const fits=(b,p,x,y)=>{if(x<0||y<0||x+p.w>N||y+p.h>N)return false;for(const[a,c]of p.c)if(b[(y+c)*N+x+a])return false;return true};
const anyFit=(b,p)=>{for(let y=0;y<=N-p.h;y++)for(let x=0;x<=N-p.w;x++)if(fits(b,p,x,y))return true;return false};
function fullLines(b){const r=[],c=[];
 for(let y=0;y<N;y++){let f=1;for(let x=0;x<N;x++)if(!b[y*N+x]){f=0;break}if(f)r.push(y)}
 for(let x=0;x<N;x++){let f=1;for(let y=0;y<N;y++)if(!b[y*N+x]){f=0;break}if(f)c.push(x)}
 return{r,c}}
function clearLines(b,L){L.r.forEach(y=>{for(let x=0;x<N;x++)b[y*N+x]=0});L.c.forEach(x=>{for(let y=0;y<N;y++)b[y*N+x]=0})}
/* apakah ketiga blok bisa ditaruh semuanya (urutan bebas)? dibatasi supaya tidak berat */
function solvable(b0,ids){let nodes=0;
 const rec=(b,rest)=>{if(!rest.length)return true;if(++nodes>4000)return true;
  for(let i=0;i<rest.length;i++){const p=P[rest[i]],nr=rest.filter((_,k)=>k!==i);
   for(let y=0;y<=N-p.h;y++)for(let x=0;x<=N-p.w;x++){if(!fits(b,p,x,y))continue;
    const nb=b.slice();for(const[a,c]of p.c)nb[(y+c)*N+x+a]=1;const L=fullLines(nb);clearLines(nb,L);if(rec(nb,nr))return true}}
  return false};
 return rec(b0,ids)}
function pickPiece(fill,rd){let tot=0;const rr_=Math.max(0,(rd||1)-1);const w=P.map((p,i)=>{let k=WT[i];
  if(fill>.45){const f=fill-.45;if(p.n<=3)k*=1+f*4;else if(p.n>=6)k*=Math.max(.2,1-f*1.6)}
  if(rr_){if(p.n>=5)k*=Math.min(2.2,1+.14*rr_);else if(p.n<=2)k*=Math.max(.3,1-.09*rr_)}   /* ronde tinggi: blok makin besar & rumit */
  tot+=k;return k});
 let r=Math.random()*tot;for(let i=0;i<w.length;i++){r-=w[i];if(r<=0)return i}return 0}
function genTray(S){const fill=S.bd.reduce((a,v)=>a+(v?1:0),0)/64;let best=null;
 for(let t=0;t<40;t++){const ids=[pickPiece(fill,S.rd),pickPiece(fill,S.rd),pickPiece(fill,S.rd)];if(!best)best=ids;if(solvable(S.bd,ids)){best=ids;break}}
 S.tr=best;S.cl=best.map(()=>1+Math.floor(Math.random()*7))}
/* RINTANGAN (ala Block Blast). Sel khusus disimpan di S.sp (64 angka) dan SELALU juga terisi di S.bd supaya blok tidak bisa menimpanya:
     sp 2 / 1 = 🧊 es utuh / retak : dihitung terisi untuk baris penuh, tapi tiap baris hancur hanya meretakkan (butuh 2x)
     sp 3     = 💎 permata        : hancurkan barisnya = +100; tiap 5 permata = MISI selesai (+300, +1 nyawa)
     sp 11-19 = 💣 bom            : angka = 10 + sisa langkah. Tiap blok yang ditaruh menghitung mundur. Hancurkan barisnya = +150,
                                    kalau habis meledak: nyawa tim -1 dan skor -150.
   Nyawa tim: mulai 3, maks 5, habis = tamat. */
const GEM_MISI=5;
/* ===== RONDE & TARGET =====
   Tiap ronde punya TARGET skor tim (kumulatif). Capai target = naik ronde (+1 nyawa) dan tantangan naik:
   bom meledak lebih cepat & lebih banyak, es lebih sering, kombo lebih mudah putus, blok lebih besar/rumit. */
const tgt=r=>500*r+100*r*(r+1);                      /* 700, 1600, 2700, 4000, 5500, 7200 ... */
function rdp(r){r=Math.max(1,r|0);return{cd:Math.max(4,8-r),mb:r>=6?3:r>=3?2:1,mi:Math.min(9,4+r),pi:Math.min(.2+.07*r,.75),pb:Math.min(.12+.06*r,.6),ti:Math.max(0,4-r),tb:Math.max(1,5-r),cl:r>=5?2:3}}
function seedBoard(S){                                   /* papan awal tidak kosong, seperti Block Blast */
 for(let k=0;k<3;k++){const ids=[];P.forEach((p,i)=>{if(p.n<=4)ids.push(i)});const p=P[ids[Math.random()*ids.length|0]],col=1+Math.random()*7|0,pos=[];
  for(let y=0;y<=N-p.h;y++)for(let x=0;x<=N-p.w;x++)if(fits(S.bd,p,x,y))pos.push([x,y]);
  if(!pos.length)continue;const[x,y]=pos[Math.random()*pos.length|0];for(const[a,c]of p.c)S.bd[(y+c)*N+x+a]=col}}
function spawnObs(S){const rd=S.rd||1,q=rdp(rd),tn=Math.floor(S.n/3),mv=S.mv||(S.mv={sp:[],bm:[]});mv.sp=mv.sp||[];
 let gem=0,ice=0,bomb=0,free=0;for(let i=0;i<64;i++){const s=S.sp[i];if(s===3)gem++;else if(s===1||s===2)ice++;else if(s>=11)bomb++;if(!S.bd[i])free++}
 const put=(t,bd,sp)=>{if(free<18)return false;const e=[];for(let i=0;i<64;i++)if(!S.bd[i])e.push(i);if(!e.length)return false;const i=e[Math.random()*e.length|0];
  S.bd[i]=bd;S.sp[i]=sp;free--;mv.sp.push([i,t]);if(t==='gem')gem++;else if(t==='ice')ice++;else bomb++;return true};
 if(S.pr){S.pr=0;const ni=Math.min(1+rd,5);for(let k=0;k<ni&&ice<q.mi;k++)put('ice',8,2);if(rd>=3&&bomb<q.mb)put('bomb',9,10+q.cd)}   /* kejutan awal ronde */
 if(gem<3&&Math.random()<.5)put('gem',1+Math.random()*7|0,3);
 if(tn>=q.ti&&ice<q.mi&&Math.random()<Math.min(q.pi+.02*Math.max(0,tn-q.ti),.85)){put('ice',8,2);if(tn>=12&&ice<q.mi&&Math.random()<.4)put('ice',8,2)}
 if(tn>=q.tb&&bomb<q.mb&&Math.random()<Math.min(q.pb+.015*Math.max(0,tn-q.tb),.65))put('bomb',9,10+q.cd)}
function newState(np,names){const S={g:'blok',gid:Math.random().toString(36).slice(2,8),t:0,np,bd:new Array(64).fill(0),sp:new Array(64).fill(0),tr:[],cl:[],
  sc:0,cb:0,ms:0,dx:0,lc:-1,n:0,mv:null,ln:0,mx:0,lv:3,gc:0,gm:0,rd:1,tg:tgt(1),pr:0,sk:0,over:0,why:'',pl:names.map(n=>({n:String(n).slice(0,12)}))};seedBoard(S);genTray(S);return S}
const mig=s=>{if(!s.sp)s.sp=new Array(64).fill(0);if(s.lv==null)s.lv=3;s.gc|=0;s.gm|=0;if(s.rd==null){s.rd=1;while(s.sc>=tgt(s.rd))s.rd++}if(s.tg==null)s.tg=tgt(s.rd);if(s.sk==null)s.sk=0;return s};
/* menaruh blok tray[ti] di (x,y): papan, skor, kombo, rintangan. Belum mengganti giliran / tray (lihat endTurn). */
function applyMove(S,ti,x,y,seat){const p=P[S.tr[ti]],col=S.cl[ti];
 if(!fits(S.bd,p,x,y))throw new Error('tidak muat');
 for(const[a,c]of p.c)S.bd[(y+c)*N+x+a]=col;
 const L=fullLines(S.bd),k=L.r.length+L.c.length,cells=[],ev=[];
 const seen=new Set();L.r.forEach(yy=>{for(let xx=0;xx<N;xx++)seen.add(yy*N+xx)});L.c.forEach(xx=>{for(let yy=0;yy<N;yy++)seen.add(yy*N+xx)});
 let bonus=0;
 seen.forEach(i=>{const X=i%N,Y=(i/N)|0,s=S.sp[i];cells.push([X,Y,S.bd[i]]);
  if(s===2){S.sp[i]=1;ev.push([X,Y,'crack'])}
  else if(s===1){S.bd[i]=0;S.sp[i]=0;ev.push([X,Y,'shatter']);bonus+=30}
  else if(s>=11){S.bd[i]=0;S.sp[i]=0;ev.push([X,Y,'defuse']);bonus+=150}
  else{if(s===3){S.gc++;ev.push([X,Y,'gem']);bonus+=100}S.bd[i]=0;S.sp[i]=0}});
 let mission=0;while(S.gc>=(S.gm+1)*GEM_MISI){S.gm++;mission=1;bonus+=300;S.lv=Math.min(5,S.lv+1)}
 let pts=p.n+bonus;
 if(k){S.cb++;S.ms=0;S.dx=(S.lc>=0&&S.lc!==seat)?S.dx+1:0;S.lc=seat;S.ln+=k;
  pts+=Math.round(10*k*k*(1+(S.cb-1)*.5)*(1+S.dx*.5));if(S.cb>S.mx)S.mx=S.cb}
 else{S.ms++;if(S.ms>=rdp(S.rd).cl){S.cb=0;S.dx=0;S.lc=-1}}
 const perfect=k>0&&S.bd.every(v=>!v);if(perfect)pts+=500;
 S.sc+=pts;S.tr[ti]=-1;S.n++;
 let rup=0;if(S.sc>=S.tg){S.rd++;S.tg=tgt(S.rd);S.lv=Math.min(5,S.lv+1);S.pr=1;rup=1}   /* target tercapai: naik ronde */
 S.mv={s:seat,i:ti,x,y,r:L.r,c:L.c,pts,cb:S.cb,dx:S.dx,pf:perfect?1:0,n:S.n,sp:[],bm:[],rd:rup?S.rd:0};
 return{k,cells,pts,perfect,p,col,ev,mission,rup}}
function endTurn(S){const mv=S.mv||(S.mv={sp:[],bm:[]});mv.sp=[];mv.bm=[];
 for(let i=0;i<64;i++){const s=S.sp[i];if(s>=11){if(s-1<=10){S.bd[i]=0;S.sp[i]=0;S.lv--;S.sc=Math.max(0,S.sc-150);mv.bm.push([i%N,(i/N)|0])}else S.sp[i]=s-1}}   /* bom: hitung mundur / meledak */
 if(S.tr.every(v=>v<0)){spawnObs(S);genTray(S)}
 if(S.np>1)S.t=1-S.t;
 if(S.lv<=0){S.over=1;S.why='bom'}
 else if(!S.tr.some((v,i)=>v>=0&&anyFit(S.bd,P[v])))S.over=1}
/*ENGINE-END*/

/* ---------- state & mode ---------- */
let S=null,mode='solo',ME=0,root=null,cv=null,cx=null,raf=0,DP=1,W=0,H=0,bs=0,cell=0,bx=0,by=0,ty=0,trH=0;
let drag=null,disp=0,shake=0,AC=null,PH=0;
const FX={pt:[],tx:[],fl:[],pop:[],pg:[],em:[]};
const PC=['#4fc3ff','#ff7ab8'];
/* SKIN PAPAN: acak tiap game baru, selalu bergantian (tidak sama dua kali berturut-turut). g = kotak grid 8x8 di dalam gambar papan (px). Tambah skin baru = tambah satu baris. */
const SKINS=[{n:'Batik Biru',b:'blokwa-papan-biru.webp',s:'blokwa-slot-biru.webp',iw:616,ih:684,g:[51,119,512,512]},
             {n:'Kayu Ukir',b:'blokwa-papan-kayu.webp',s:'blokwa-slot-kayu.webp',iw:512,ih:513,g:[29,28,453,454]}];
const SKI=[];
function loadSkins(){if(SKI.length)return;SKINS.forEach((k,i)=>{const o={bi:new Image(),si:new Image()};o.bi.onload=()=>{if(root&&!root.hidden&&S)fit()};o.bi.src=k.b;o.si.src=k.s;SKI.push(o)})}
function skinNow(){const i=S?(S.sk|0)%SKINS.length:0,o=SKI[i];if(!o||!o.bi.complete||!o.bi.naturalWidth)return null;return Object.assign({},SKINS[i],{bi:o.bi,si:(o.si.complete&&o.si.naturalWidth)?o.si:null})}
function nextSkin(){const last=LS('aw_blok_skin');let k=0;if(SKINS.length>1){do{k=Math.random()*SKINS.length|0}while(k===last)}LS('aw_blok_skin',k);return k}           /* warna pemain 1 (biru) & 2 (pink) */
const OX=()=>window.OGX&&window.OGX.on?window.OGX:null;
const BEST=()=>Object.assign({solo:0,duo:0,on:0,rsolo:1,rduo:1,ron:1},LS('aw_blok_best')||{});
const NMS=()=>LS('aw_blok_nm')||['Kamu','Dia'];
const bkey=()=>mode==='solo'?'solo':mode==='duo'?'duo':'on';
const canMove=()=>!!S&&!S.over&&(mode!=='online'||S.t===ME);
const seatNow=()=>mode==='online'?ME:(S.np>1?S.t:0);

/* ---------- suara ---------- */
function snd(f,d,ty,v,t0){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(t0||0);
 o.type=ty||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.07,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const sPlace=()=>snd(260,.1,'triangle',.13);
const sBad=()=>snd(120,.14,'sawtooth',.09);
function nz(d,v,lp){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const n=Math.floor(AC.sampleRate*d),bf=AC.createBuffer(1,n,AC.sampleRate),a=bf.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
 const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=bf;f.type='lowpass';f.frequency.value=lp||900;g.gain.value=v||.3;s.connect(f);f.connect(g);g.connect(AC.destination);s.start()}catch(e){}}
/* musik latar (bronze_cascade.mp3, taruh satu folder dengan index.html). Tombol 🔊 di pojok kanan atas untuk mati/nyalakan. */
const MUS_SRC='bronze_cascade.mp3',MUS_VOL=.36;
let MA=null,MON=LS('aw_blok_mus')!==0;
function musStart(){if(!MON)return;try{if(!MA){MA=new Audio(MUS_SRC);MA.loop=true;MA.preload='auto'}MA.volume=MUS_VOL;const r=MA.play();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function musStop(){try{MA&&MA.pause()}catch(e){}}
function musUI(){const t=$('bkmu');if(t)t.textContent=MON?'🔊':'🔇'}
document.addEventListener('visibilitychange',()=>{if(document.hidden)musStop();else if(root&&!root.hidden&&!root.classList.contains('hub')&&S)musStart()});
function sClear(cb,k){const sc=[523,587,659,784,880,988,1047,1175,1319];for(let i=0;i<Math.min(3+k,6);i++)snd(sc[Math.min(8,i+Math.min(cb,4))],.18,'triangle',.13,i*.06)}

/* ---------- tampilan ---------- */
const CSS=`
#bkw{position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% -10%,#4a2a86,#1a0f38 55%,#0d0720);color:#fff;font:600 15px 'Fredoka','Baloo 2',Nunito,system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
#bkw[hidden]{display:none}#bkw *{box-sizing:border-box}
#bkw .bkh{display:flex;align-items:center;gap:10px;padding:8px 12px 2px}
#bkw .bkx{flex:none;width:40px;height:40px;border-radius:50%;border:3px solid #3b2314;background:linear-gradient(#ffa02e,#e8651a 55%,#c0392b);color:#fff;font:700 18px inherit;box-shadow:0 3px 0 #3b2314;cursor:pointer}
#bkw .bkx:active{transform:translateY(2px);box-shadow:0 1px 0 #3b2314}
#bkw .bks{flex:1;text-align:center;line-height:1}#bkw .bks small,#bkw .bkb small{display:block;font-size:11px;opacity:.75;letter-spacing:.08em}
#bkw .bks b{font:400 40px 'Lilita One','Fredoka',system-ui,sans-serif;text-shadow:0 3px 0 #0006;color:#ffe27a}
#bkw .bkb{flex:none;min-width:64px;text-align:right;line-height:1.1}#bkw .bkb b{font:400 20px 'Lilita One','Fredoka',system-ui,sans-serif}
#bkw .bkt{display:flex;justify-content:center;gap:8px;padding:2px 12px}
#bkw .chip{padding:3px 12px;border-radius:999px;font-size:14px;background:#ffffff14;border:2px solid #ffffff22;opacity:.65;transition:.2s}
#bkw .chip.on{opacity:1;transform:scale(1.07);color:#fff}
#bkw .chip.c0.on{background:#1e6e9a;border-color:#4fc3ff;box-shadow:0 0 14px #4fc3ff99}
#bkw .chip.c1.on{background:#9a1e63;border-color:#ff7ab8;box-shadow:0 0 14px #ff7ab899}
#bkw .bktg{display:flex;align-items:center;gap:8px;padding:2px 14px 0}
#bkw .bktgb{flex:1;height:12px;border-radius:8px;background:#ffffff1f;border:2px solid #ffffff3a;overflow:hidden}
#bkw .bktgb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7fffd4,#ffe27a);transition:width .45s}
#bkw .bktgt{font-size:12.5px;white-space:nowrap;color:#d9ffee}#bkw .bktgt b{color:#ffe27a}
#bkw .bkst{min-height:18px;text-align:center;font-size:13.5px;letter-spacing:.02em}#bkw .bkst b{color:#ff8a8a}
#bkw .bkcb{min-height:18px;text-align:center;font-size:13.5px;color:#ffd98a}#bkw .bkcb i{font-style:normal;opacity:.75;color:#fff}
#bkw .bkm{text-align:center;font-size:12.5px;color:#cfe}
#bkw .bkcv{position:relative;flex:1;min-height:0}#bkw canvas{position:absolute;left:0;top:0;touch-action:none}
#bkw .bke{display:flex;justify-content:center;gap:10px;padding:4px 10px 8px}
#bkw .bke button{width:46px;height:42px;border-radius:14px;border:2px solid #ffffff33;background:#ffffff14;font-size:22px;cursor:pointer}
#bkw .bke button:active{transform:scale(.9)}
#bkw .bkmd{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:14px;background:#0009;overflow:auto}
#bkw .bkmd[hidden]{display:none}
#bkw .bkc{width:min(100%,380px);max-height:96%;overflow:auto;background:linear-gradient(#fff6dc,#f9e2b0);border:5px solid #3b2314;border-radius:24px;box-shadow:0 8px 0 #1e0f07,0 16px 30px #000a,inset 0 0 0 3px #f6b73c;padding:16px;text-align:center;color:#3b2314}
#bkw .bkc h2{margin:0 0 4px;font:400 30px 'Lilita One','Fredoka',system-ui,sans-serif;color:#c0392b;text-shadow:0 2px 0 #fff8}
#bkw .bkc p{margin:0 0 10px;font-size:14px;color:#5a3a1a}
#bkw .bkc button{display:block;width:100%;margin:8px 0 0;font:inherit;font-weight:700;cursor:pointer;color:#fff;text-shadow:0 2px 0 #3b231488;border:3px solid #3b2314;border-radius:14px;background:linear-gradient(#ffa02e,#e8651a 55%,#c0392b);box-shadow:0 4px 0 #3b2314,inset 0 2px 0 #fff6;padding:10px 14px}
#bkw .bkc button:active{transform:translateY(3px);box-shadow:0 1px 0 #3b2314,inset 0 2px 0 #fff6}
#bkw .bkc button.sec{background:linear-gradient(#b07a45,#7a5230)}#bkw .bkc button.pk{background:linear-gradient(#ff8ac0,#e0408a 55%,#a82062)}
#bkw .bkc button.gr{background:linear-gradient(#5fd068,#1f8f3a 55%,#0f5f26)}
#bkw .bkc button small{display:block;font-weight:600;font-size:12px;opacity:.9}
#bkw .bkc .nm{display:flex;gap:6px;margin-top:8px}#bkw .bkc input{flex:1;min-width:0;font:600 14px inherit;color:#3b2314;background:#fffdf5;border:3px solid #3b2314;border-radius:12px;padding:6px 8px;text-align:center}
#bkw .bkc details{margin-top:10px;text-align:left;font-size:13px;color:#5a3a1a}#bkw .bkc summary{cursor:pointer;font-weight:700;text-align:center}#bkw .bkc li{margin:3px 0}
#bkw .big{font:400 54px 'Lilita One','Fredoka',system-ui,sans-serif;color:#c0392b;line-height:1.1}
#bkw.hub .bkh,#bkw.hub .bkt,#bkw.hub .bktg,#bkw.hub .bkst,#bkw.hub .bkcb,#bkw.hub .bkm,#bkw.hub .bkcv>canvas,#bkw.hub .bke{visibility:hidden}
`;
function build(){if(root)return;
 const st=document.createElement('style');st.id='bkcss';st.textContent=CSS;document.head.appendChild(st);
 root=document.createElement('div');root.id='bkw';root.hidden=true;
 root.innerHTML='<div class="bkh"><button class="bkx" data-b="x">✕</button><div class="bks"><small id="bkl">SKOR</small><b id="bksc">0</b></div><div class="bkb"><small>TERBAIK</small><b id="bkbs">0</b></div><button class="bkx" id="bkmu" data-b="mus" aria-label="Musik">🔊</button></div>'+
  '<div class="bktg"><div class="bktgb"><i id="bktgf"></i></div><span class="bktgt" id="bktgt"></span></div><div class="bkt" id="bktn"></div><div class="bkst" id="bkst"></div><div class="bkcb" id="bkcb"></div><div class="bkm" id="bkms"></div>'+
  '<div class="bkcv" id="bkcv"><canvas id="bkc"></canvas><div class="bkmd" id="bkmd" hidden></div></div>'+
  '<div class="bke" id="bke"></div>';
 document.body.appendChild(root);
 cv=$('bkc');cx=cv.getContext('2d');loadSkins();
 root.addEventListener('click',onClick);
 cv.addEventListener('pointerdown',pdown);cv.addEventListener('pointermove',pmove);cv.addEventListener('pointerup',pup);cv.addEventListener('pointercancel',()=>{drag=null});
 window.addEventListener('resize',()=>{if(root&&!root.hidden)fit()});
 window.addEventListener('orientationchange',()=>setTimeout(()=>{if(root&&!root.hidden)fit()},250))}
function fit(){const w=$('bkcv');if(!w||!cv)return;const r=w.getBoundingClientRect();if(r.width<10)return;
 W=r.width;H=r.height;DP=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*DP);cv.height=Math.round(H*DP);cv.style.width=W+'px';cv.style.height=H+'px';
 const k=skinNow(),m=k?{l:k.g[0]/k.g[2],t:k.g[1]/k.g[3],r:(k.iw-k.g[0]-k.g[2])/k.g[2],b:(k.ih-k.g[1]-k.g[3])/k.g[3]}:{l:.04,t:.04,r:.04,b:.04};
 bs=Math.min((W-10)/(1+m.l+m.r),(H-6)/(1+m.t+m.b+.41));cell=bs/8;trH=cell*3;
 const tot=bs*(1+m.t+m.b+.41),y0=Math.max(2,(H-tot)/2);by=y0+m.t*bs;bx=(W-bs*(1+m.l+m.r))/2+m.l*bs;ty=by+bs+m.b*bs+bs*.03}
const modal=h=>{const m=$('bkmd');if(!m)return;if(h==null){m.hidden=true;m.innerHTML=''}else{m.innerHTML='<div class="bkc">'+h+'</div>';m.hidden=false}};

/* ---------- menu ---------- */
function hub(msg){build();musStop();stopLoop();S=null;drag=null;root.hidden=false;root.classList.add('hub');fit();
 const b=BEST(),sv=LS('aw_blok_save'),nm=NMS();
 modal(`<h2>🧩 Blokwa</h2><p>Susun blok, penuhi baris &amp; kolom, bikin kombo — <b>berdua</b> dengan pasanganmu!</p>${msg?'<p style="color:#b3261e">'+E(msg)+'</p>':''}
  ${sv&&sv.S&&!sv.S.over?`<button class="gr" data-b="resume">▶ Lanjutkan <small>${sv.mode==='solo'?'Sendiri':'Duo Gantian'} · ronde ${sv.S.rd||1} · skor ${sv.S.sc}</small></button>`:''}
  <button data-b="online" class="pk">🌐 Duo Online <small>beda HP · skor tim · hadiah koin${b.on?' · terbaik '+b.on+' (ronde '+b.ron+')':''}</small></button>
  <button data-b="duo">💞 Duo Gantian <small>satu HP berdua${b.duo?' · terbaik '+b.duo+' (ronde '+b.rduo+')':''}</small></button>
  <div class="nm"><input id="bkn1" maxlength="12" value="${E(nm[0])}"><input id="bkn2" maxlength="12" value="${E(nm[1])}"></div>
  <button data-b="solo" class="sec">🎯 Main Sendiri <small>${b.solo?'terbaik '+b.solo+' (ronde '+b.rsolo+')':'latihan dulu'}</small></button>
  <details><summary>Cara main</summary><ul>
   <li>Seret blok ke papan 8×8. Baris atau kolom yang penuh akan hancur.</li>
   <li><b>Duo:</b> satu papan, satu skor. Kalian <b>gantian</b> menaruh 1 dari 3 blok bersama. Atur supaya pasanganmu bisa menghancurkan baris!</li>
   <li><b>Kombo:</b> terus hancurkan baris. Tahan sampai 2 langkah tanpa hancur; langkah ke-3 memutus kombo.</li>
   <li><b>💞 DUO:</b> kalau kalian bergantian menghancurkan baris, bonus skor makin besar.</li>
   <li><b>🧊 Es</b>: butuh <b>2x</b> hancur (baris pertama hanya meretakkan). <b>💎 Permata</b>: hancurkan barisnya +100, tiap 5 permata = misi selesai (+300 &amp; +1 nyawa).</li>
   <li><b>💣 Bom</b>: hitung mundur tiap blok yang ditaruh. Hancurkan barisnya sebelum 0 (+150), kalau meledak <b>nyawa tim -1 ❤️</b>. Nyawa habis = tamat.</li>
   <li><b>🎯 Ronde &amp; target:</b> capai target skor tim untuk naik ronde (+1 ❤️). Makin tinggi ronde, bom makin cepat &amp; banyak, es lebih sering, kombo lebih mudah putus, dan blok makin rumit. Rekor skor <i>dan</i> rekor ronde tersimpan.</li>
   <li>Bukan giliranmu? Ketuk papan untuk memberi isyarat tempat yang bagus, atau kirim emoji.</li>
   <li>Tamat bila tidak ada blok yang muat. Online: skor tim ${BLOK_R1}+ = juara 1 untuk berdua.</li></ul></details>
  <button class="sec" data-b="close">Tutup</button>`)}
function quiet(){try{typeof mtStop==='function'&&mtStop()}catch(e){}try{if(typeof MT!=='undefined'&&MT)MT.pause()}catch(e){}try{if(typeof LA!=='undefined'&&LA)LA.pause()}catch(e){}try{typeof bgStop==='function'&&bgStop()}catch(e){}try{window.GML&&GML.stop()}catch(e){}}
function closeAll(){musStop();stopLoop();S=null;drag=null;if(root){root.hidden=true;root.classList.remove('hub');modal(null)}try{typeof menuMus==='function'&&menuMus()}catch(e){}
 try{window.OGX&&window.OGX.sub&&window.OGX.sub(null)}catch(e){}}
function startLocal(m){const nm=[($('bkn1')&&$('bkn1').value.trim())||'Kamu',($('bkn2')&&$('bkn2').value.trim())||'Dia'];LS('aw_blok_nm',nm);
 mode=m;ME=0;S=newState(m==='solo'?1:2,nm);S.sk=nextSkin();save();enter()}
function resume(){const sv=LS('aw_blok_save');if(!sv||!sv.S)return hub();mode=sv.mode;ME=0;S=mig(sv.S);enter()}
const save=()=>{if(mode==='online')return;if(S&&!S.over)LS('aw_blok_save',{mode,S});else LS('aw_blok_save',null)};
function enter(){build();quiet();musUI();musStart();root.hidden=false;root.classList.remove('hub');modal(null);FX.pt=[];FX.tx=[];FX.fl=[];FX.pop=[];FX.pg=[];FX.em=[];drag=null;disp=S.sc;
 $('bke').innerHTML=mode==='online'?['❤️','👍','🤔','🙏','🎉'].map(e=>`<button data-e="${e}">${e}</button>`).join(''):'';
 $('bkl').textContent=S.np>1?'SKOR TIM':'SKOR';
 setTimeout(()=>{fit();hud()},0);fit();hud();startLoop();if(S.over)setTimeout(endScreen,300)}

function hud(){if(!S)return;
 const tn=$('bktn');
 tn.innerHTML=S.np>1?S.pl.map((p,i)=>`<span class="chip c${i}${S.t===i&&!S.over?' on':''}">${i?'💙':'❤️'} ${E(p.n)}${mode==='online'&&i===ME?' (kamu)':''}</span>`).join(''):'<span class="chip c0 on">🎯 Main sendiri</span>';
 $('bkcb').innerHTML=S.cb>=1?`🔥 KOMBO x${S.cb}${S.dx>=1?' · 💞 DUO x'+(S.dx+1):''} · <i>sisa ${rdp(S.rd).cl-S.ms} langkah</i>`:'<i>Hancurkan baris untuk memulai kombo</i>';
 let m='';if(!S.over){if(mode==='online')m=S.t===ME?'✨ Giliranmu! Seret blok ke papan':'⏳ Giliran '+E((S.pl[S.t]||{}).n)+' · ketuk papan untuk memberi isyarat';
  else if(S.np>1)m='👉 Giliran '+E(S.pl[S.t].n)+' — oper HP kalau sudah'}
 let bm=99;for(let i=0;i<64;i++)if(S.sp[i]>=11)bm=Math.min(bm,S.sp[i]-10);
 {const pv=S.rd>1?tgt(S.rd-1):0,pc=Math.max(0,Math.min(100,(S.sc-pv)/(S.tg-pv)*100));$('bktgf').style.width=pc+'%';
  $('bktgt').innerHTML='🎯 Ronde <b>'+S.rd+'</b> · target <b>'+S.tg+'</b> ('+Math.max(0,S.tg-S.sc)+' lagi)'}
 $('bkst').innerHTML='Nyawa tim '+'❤️'.repeat(Math.max(0,S.lv))+'🖤'.repeat(Math.max(0,3-S.lv))+' · 💎 '+(S.gc%GEM_MISI)+'/'+GEM_MISI+(bm<99?' · <b>💣 '+bm+' langkah!</b>':'');
 $('bkms').innerHTML=m;$('bkbs').textContent=Math.max(BEST()[bkey()]||0,S.sc)}

/* ---------- efek ---------- */
const cellXY=(x,y)=>[bx+x*cell,by+y*cell];
function playFx(info,mv){const T=performance.now();
 if(info.rup&&mv.rd)roundFx(mv.rd);
 if(info.ev&&info.ev.length||info.mission)evFx(info,T);
 for(const[a,c]of info.p.c)FX.pop.push({x:mv.x+a,y:mv.y+c,at:T,col:info.col});
 sPlace();
 const cx0=bx+bs/2,cy0=by+bs*.42;
 if(info.k){
  FX.fl.push({r:mv.r,c:mv.c,at:T});
  for(const[x,y,col]of info.cells){const[px,py]=cellXY(x,y);for(let i=0;i<3;i++)FX.pt.push({x:px+cell*(.2+Math.random()*.6),y:py+cell*(.2+Math.random()*.6),vx:(Math.random()-.5)*260,vy:-120-Math.random()*200,at:T,life:600+Math.random()*400,col:COLS[(col||1)-1],s:cell*(.1+Math.random()*.14)})}
  shake=T+260;
  let yy=cy0;const add=(txt,c,sz)=>{FX.tx.push({x:cx0,y:yy,txt,c,sz:cell*sz,at:T,life:1300});yy-=cell*sz*1.1};
  add('+'+info.pts,'#ffe27a',.75);
  if(mv.cb>=2)add('KOMBO x'+mv.cb,'#ff9f3a',.9);
  if(mv.dx>=1)add('💞 DUO x'+(mv.dx+1),'#ff7ab8',.9);
  if(info.perfect)add('✨ PAPAN BERSIH! ✨','#7fffd4',.8);
  sClear(mv.cb,info.k);if(mv.dx>=1)snd(1568,.25,'sine',.06,.18)}
 else{const[px,py]=cellXY(mv.x+info.p.w/2-.5,mv.y);FX.tx.push({x:px+cell*.5,y:py,txt:'+'+info.pts,c:'#fff',sz:cell*.5,at:T,life:700})}}
function rdInfo(r){const a=rdp(r-1),q=rdp(r),o=[];
 if(q.cd<a.cd)o.push('💣 Bom lebih cepat: '+q.cd+' langkah');
 if(q.mb>a.mb)o.push('💣 Hingga '+q.mb+' bom sekaligus');
 if(q.cl<a.cl)o.push('🔥 Kombo lebih mudah putus');
 o.push('🧊 Es & bom lebih sering');o.push('🧩 Blok lebih besar & rumit');return o}
function roundFx(r){const T=performance.now(),x=bx+bs/2,y=by+bs*.3;
 FX.tx.push({x,y,txt:'🎯 RONDE '+r,c:'#7fffd4',sz:cell*1.15,at:T,life:3000});
 FX.tx.push({x,y:y+cell*1.15,txt:'Target '+tgt(r),c:'#ffe27a',sz:cell*.62,at:T,life:3000});
 rdInfo(r).slice(0,3).forEach((t,i)=>FX.tx.push({x,y:y+cell*(1.95+i*.7),txt:t,c:'#fff',sz:cell*.4,at:T,life:3000}));
 shake=T+200;[523,659,784,1047,1319].forEach((f,i)=>snd(f,.28,'triangle',.22,i*.08))}
function evFx(info,T){let ice=0;
 for(const[x,y,t]of info.ev){const[px,py]=cellXY(x,y);
  if(t==='gem'){FX.tx.push({x:px+cell/2,y:py,txt:'+100 💎',c:'#7fe9ff',sz:cell*.55,at:T,life:1000});snd(1319,.32,'sine',.24);snd(1760,.28,'triangle',.16,.06);snd(2349,.2,'sine',.1,.12)}
  else if(t==='defuse'){FX.tx.push({x:px+cell/2,y:py,txt:'BOM AMAN! +150',c:'#7fffa0',sz:cell*.55,at:T,life:1200});snd(988,.25,'triangle',.26);snd(1319,.25,'triangle',.26,.1);snd(1760,.3,'sine',.16,.2)}
  else if(t==='shatter'){ice++;for(let i=0;i<8;i++)FX.pt.push({x:px+cell/2,y:py+cell/2,vx:(Math.random()-.5)*340,vy:-60-Math.random()*220,at:T,life:600+Math.random()*300,col:'#dff4ff',s:cell*.12});snd(1568,.14,'square',.16);snd(2093,.12,'triangle',.14,.03);nz(.18,.22,3500)}
  else if(t==='crack'){ice++;for(let i=0;i<4;i++)FX.pt.push({x:px+cell/2,y:py+cell/2,vx:(Math.random()-.5)*220,vy:-40-Math.random()*140,at:T,life:450,col:'#bfe9ff',s:cell*.1});snd(1175,.1,'square',.16);snd(880,.1,'sawtooth',.09,.02);nz(.08,.14,5000)}}
 if(info.mission){FX.tx.push({x:bx+bs/2,y:by+bs*.2,txt:'⭐ MISI SELESAI! +1 ❤️',c:'#ffe27a',sz:cell*.7,at:T,life:1800});[784,988,1175,1568].forEach((f,i)=>snd(f,.22,'triangle',.22,i*.09))}}
/* kemunculan rintangan baru & ledakan bom (dari state: bekerja sama di pemain lokal maupun pasangan online) */
function playSpawn(mv){if(!mv)return;const T=performance.now();
 for(const[i,t]of(mv.sp||[])){const[px,py]=cellXY(i%N,(i/N)|0);FX.pop.push({x:i%N,y:(i/N)|0,at:T,col:'#fff'});
  if(t==='bomb'){FX.tx.push({x:px+cell/2,y:py,txt:'💣 BOM!',c:'#ff7a7a',sz:cell*.6,at:T,life:1400});snd(220,.3,'sawtooth',.2);snd(165,.3,'square',.11,.12)}
  else if(t==='ice')FX.tx.push({x:px+cell/2,y:py,txt:'🧊',c:'#bfe9ff',sz:cell*.6,at:T,life:900})}
 for(const[x,y]of(mv.bm||[])){const[px,py]=cellXY(x,y);shake=T+520;
  for(let i=0;i<26;i++)FX.pt.push({x:px+cell/2,y:py+cell/2,vx:(Math.random()-.5)*620,vy:-300+Math.random()*420,at:T,life:700+Math.random()*500,col:i%2?'#ff9f3a':'#ff5d3a',s:cell*(.12+Math.random()*.2)});
  FX.tx.push({x:bx+bs/2,y:by+bs*.45,txt:'💥 BOOM! -1 ❤️',c:'#ff6b6b',sz:cell*.9,at:T,life:1800});snd(90,.7,'sawtooth',.4);snd(60,.8,'square',.3,.05);nz(.7,.45,700)}
 /* bom hampir meledak: detak peringatan */
 let cd=99;for(let i=0;i<64;i++)if(S&&S.sp[i]>=11)cd=Math.min(cd,S.sp[i]-10);
 if(cd<=2)snd(1000,.1,'square',.16,.15),snd(1000,.1,'square',.16,.3)}
function pingAdd(x,y,col){FX.pg.push({x,y,col,at:performance.now()});if(FX.pg.length>4)FX.pg.shift();snd(880,.12,'sine',.05)}
function emoAdd(e){FX.em.push({e,x:W*(.15+Math.random()*.7),at:performance.now()});if(FX.em.length>8)FX.em.shift();snd(660,.1,'triangle',.05)}

/* ---------- gambar ---------- */
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function blk(x,y,s,col,a){if(a!=null)cx.globalAlpha=a;
 cx.fillStyle=col;rr(x+1,y+1,s-2,s-2,s*.2);cx.fill();
 cx.fillStyle='rgba(255,255,255,.32)';rr(x+s*.1,y+s*.08,s*.8,s*.26,s*.12);cx.fill();
 cx.fillStyle='rgba(0,0,0,.22)';rr(x+s*.08,y+s*.72,s*.84,s*.2,s*.1);cx.fill();
 cx.strokeStyle='rgba(0,0,0,.4)';cx.lineWidth=Math.max(1,s*.05);rr(x+1,y+1,s-2,s-2,s*.2);cx.stroke();if(a!=null)cx.globalAlpha=1}
function cellDraw(px,py,v,sp,T){
 if(sp===1||sp===2){const s=cell;cx.fillStyle='#8fd0f0';rr(px+1,py+1,s-2,s-2,s*.2);cx.fill();cx.fillStyle='#dff4ff';rr(px+s*.1,py+s*.08,s*.8,s*.34,s*.14);cx.fill();
  cx.fillStyle='rgba(255,255,255,.55)';rr(px+s*.16,py+s*.14,s*.3,s*.1,s*.05);cx.fill();
  cx.strokeStyle='#3c7fa8';cx.lineWidth=Math.max(2,s*.07);rr(px+1,py+1,s-2,s-2,s*.2);cx.stroke();
  if(sp===1){cx.strokeStyle='#2b5f82';cx.lineWidth=Math.max(1.5,s*.05);cx.beginPath();cx.moveTo(px+s*.55,py+s*.08);cx.lineTo(px+s*.42,py+s*.38);cx.lineTo(px+s*.62,py+s*.52);cx.lineTo(px+s*.38,py+s*.9);cx.stroke()}
  else{cx.fillStyle='rgba(255,255,255,.7)';cx.font='700 '+Math.round(s*.34)+"px 'Lilita One',system-ui,sans-serif";cx.textAlign='center';cx.textBaseline='middle';cx.fillText('2',px+s*.5,py+s*.66)}
  return}
 if(sp>=11){const s=cell,cd=sp-10,hot=cd<=2,pu=hot?.5+.5*Math.sin(T/(cd===1?70:130)):0;
  cx.fillStyle=hot?'#5a1620':'#2b2b3a';rr(px+1,py+1,s-2,s-2,s*.2);cx.fill();
  if(hot){cx.fillStyle='rgba(255,70,70,'+(.25+.35*pu)+')';rr(px+1,py+1,s-2,s-2,s*.2);cx.fill()}
  cx.strokeStyle=hot?'#ff5a5a':'#0a0a14';cx.lineWidth=Math.max(2,s*.07);rr(px+1,py+1,s-2,s-2,s*.2);cx.stroke();
  cx.fillStyle='#14141f';cx.beginPath();cx.arc(px+s*.5,py+s*.56,s*.27,0,7);cx.fill();cx.fillStyle='rgba(255,255,255,.28)';cx.beginPath();cx.arc(px+s*.42,py+s*.46,s*.07,0,7);cx.fill();
  cx.strokeStyle='#caa46a';cx.lineWidth=Math.max(2,s*.05);cx.beginPath();cx.moveTo(px+s*.6,py+s*.34);cx.quadraticCurveTo(px+s*.7,py+s*.2,px+s*.78,py+s*.22);cx.stroke();
  cx.fillStyle=(T%240<120)?'#ffd23f':'#ff7a3a';cx.beginPath();cx.arc(px+s*.79,py+s*.2,s*.06,0,7);cx.fill();
  cx.fillStyle='#fff';cx.font='700 '+Math.round(s*.34)+"px 'Lilita One',system-ui,sans-serif";cx.textAlign='center';cx.textBaseline='middle';cx.fillText(cd,px+s*.5,py+s*.6);return}
 blk(px,py,cell,COLS[v-1]);
 if(sp===3){const s=cell,mx=px+s/2,my=py+s/2,sh=.9+.1*Math.sin(T/160);cx.save();cx.translate(mx,my);cx.scale(sh,sh);
  cx.fillStyle='#fff';cx.strokeStyle='#2a1608';cx.lineWidth=Math.max(1.5,s*.05);cx.beginPath();cx.moveTo(0,-s*.3);cx.lineTo(s*.27,-s*.06);cx.lineTo(0,s*.3);cx.lineTo(-s*.27,-s*.06);cx.closePath();cx.fill();cx.stroke();
  cx.fillStyle='#6fe3ff';cx.beginPath();cx.moveTo(0,-s*.22);cx.lineTo(s*.18,-s*.06);cx.lineTo(0,s*.2);cx.lineTo(-s*.18,-s*.06);cx.closePath();cx.fill();
  cx.fillStyle='rgba(255,255,255,.85)';cx.beginPath();cx.moveTo(-s*.06,-s*.14);cx.lineTo(0,-s*.2);cx.lineTo(s*.04,-s*.1);cx.closePath();cx.fill();cx.restore()}}
function trayGeom(i){const p=P[S.tr[i]],sx=bx+i*bs/3,sw=bs/3,tc=Math.min(cell*.62,(sw-12)/p.w,(trH-6)/p.h);
 return{p,tc,x:sx+(sw-p.w*tc)/2,y:ty+(trH-p.h*tc)/2,sx,sw}}
const dragPos=()=>{const p=P[S.tr[drag.i]],ox=drag.px-p.w*cell/2,oy=drag.py-cell*1.7-p.h*cell/2;return{p,ox,oy,gx:Math.round((ox-bx)/cell),gy:Math.round((oy-by)/cell)}};
function draw(T){if(!S||!cv||W<10)return;
 cx.setTransform(DP,0,0,DP,0,0);cx.clearRect(0,0,W,H);
 let sx=0,sy=0;if(shake>T){const k=(shake-T)/260;sx=(Math.random()-.5)*9*k;sy=(Math.random()-.5)*9*k}
 cx.save();cx.translate(sx,sy);
 const my=canMove(),act=S.np>1?PC[S.t]:'#f6b73c';
 const SKN=skinNow();
 if(SKN){const kx=bs/SKN.g[2],ky=bs/SKN.g[3];cx.drawImage(SKN.bi,bx-SKN.g[0]*kx,by-SKN.g[1]*ky,SKN.iw*kx,SKN.ih*ky);
  if(my){cx.lineWidth=3;cx.strokeStyle=act;cx.shadowColor=act;cx.shadowBlur=12+5*Math.sin(T/200);rr(bx-2,by-2,bs+4,bs+4,5);cx.stroke();cx.shadowBlur=0}}
 else{rr(bx-7,by-7,bs+14,bs+14,16);cx.fillStyle='#160d33';cx.fill();cx.lineWidth=5;cx.strokeStyle=my?act:'#3b2a6b';
  if(my){cx.shadowColor=act;cx.shadowBlur=14+6*Math.sin(T/200)}cx.stroke();cx.shadowBlur=0}
 let ghost=null,hl=null;
 if(drag){const d=dragPos();if(fits(S.bd,d.p,d.gx,d.gy)){ghost=d;const nb=S.bd.slice();for(const[a,c]of d.p.c)nb[(d.gy+c)*N+d.gx+a]=1;hl=fullLines(nb)}}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=S.bd[y*N+x],[px,py]=cellXY(x,y);
  if(v)cellDraw(px,py,v,S.sp[y*N+x]||0,T);else if(!SKN){cx.fillStyle=(x+y)%2?'#2a2152':'#241b48';rr(px+1.5,py+1.5,cell-3,cell-3,cell*.16);cx.fill()}}
 if(hl){cx.fillStyle='rgba(255,255,255,.22)';hl.r.forEach(y=>{rr(bx,by+y*cell,bs,cell,6);cx.fill()});hl.c.forEach(x=>{rr(bx+x*cell,by,cell,bs,6);cx.fill()})}
 if(ghost){const col=COLS[S.cl[drag.i]-1];for(const[a,c]of ghost.p.c){const[px,py]=cellXY(ghost.gx+a,ghost.gy+c);blk(px,py,cell,col,.5)}}
 /* kilatan penempatan & hancur */
 FX.pop=FX.pop.filter(o=>T-o.at<260);for(const o of FX.pop){const k=(T-o.at)/260,[px,py]=cellXY(o.x,o.y);cx.globalAlpha=(1-k)*.7;cx.fillStyle='#fff';rr(px+2,py+2,cell-4,cell-4,cell*.2);cx.fill();cx.globalAlpha=1}
 FX.fl=FX.fl.filter(o=>T-o.at<420);for(const o of FX.fl){const k=(T-o.at)/420;cx.globalAlpha=(1-k)*.85;cx.fillStyle='#fff';o.r.forEach(y=>{rr(bx,by+y*cell+2,bs,cell-4,8);cx.fill()});o.c.forEach(x=>{rr(bx+x*cell+2,by,cell-4,bs,8);cx.fill()});cx.globalAlpha=1}
 FX.pt=FX.pt.filter(p=>T-p.at<p.life);for(const p of FX.pt){const q=(T-p.at)/1000,k=(T-p.at)/p.life;cx.globalAlpha=1-k;cx.fillStyle=p.col;cx.fillRect(p.x+p.vx*q-p.s/2,p.y+p.vy*q+700*q*q-p.s/2,p.s,p.s)}cx.globalAlpha=1;
 /* isyarat pasangan */
 FX.pg=FX.pg.filter(o=>T-o.at<5000);for(const o of FX.pg){const[px,py]=cellXY(o.x,o.y);const k=((T-o.at)%900)/900;cx.globalAlpha=Math.min(1,(5000-(T-o.at))/800)*(1-k*.6);cx.strokeStyle=o.col;cx.lineWidth=4;cx.beginPath();cx.arc(px+cell/2,py+cell/2,cell*(.25+k*.55),0,7);cx.stroke();
  cx.fillStyle=o.col;cx.beginPath();cx.arc(px+cell/2,py+cell/2,cell*.14,0,7);cx.fill();cx.globalAlpha=1}
 cx.restore();
 /* tray bersama */
 for(let i=0;i<3;i++){const sxx=bx+i*bs/3;
  if(SKN&&SKN.si){const sz=Math.min(bs/3-8,trH);cx.globalAlpha=my?1:.8;cx.drawImage(SKN.si,i*128,0,128,128,sxx+(bs/3-sz)/2,ty+(trH-sz)/2,sz,sz);cx.globalAlpha=1}
  else{cx.fillStyle=my?'rgba(255,255,255,.08)':'rgba(255,255,255,.04)';rr(sxx+3,ty,bs/3-6,trH,14);cx.fill()}
  if(S.tr[i]<0)continue;const g=trayGeom(i),col=COLS[S.cl[i]-1],ok=anyFit(S.bd,g.p);
  if(drag&&drag.i===i){cx.globalAlpha=.2}else cx.globalAlpha=my?(ok?1:.45):.6;
  for(const[a,c]of g.p.c)blk(g.x+a*g.tc,g.y+c*g.tc,g.tc,col);cx.globalAlpha=1}
 if(drag){const d=dragPos(),col=COLS[S.cl[drag.i]-1];cx.shadowColor='#0008';cx.shadowBlur=10;for(const[a,c]of d.p.c)blk(d.ox+a*cell,d.oy+c*cell,cell,col,.95);cx.shadowBlur=0}
 /* teks melayang */
 FX.tx=FX.tx.filter(o=>T-o.at<o.life);cx.textAlign='center';cx.textBaseline='middle';
 for(const o of FX.tx){const k=(T-o.at)/o.life,pop=1+Math.max(0,1-k*6)*.4;cx.globalAlpha=k<.7?1:1-(k-.7)/.3;cx.font="400 "+Math.round(o.sz*pop)+"px 'Lilita One','Fredoka',system-ui,sans-serif";cx.lineWidth=Math.max(3,o.sz*.12);cx.strokeStyle='#1a0f38';cx.fillStyle=o.c;
  const yy=o.y-k*cell*1.1;cx.strokeText(o.txt,o.x,yy);cx.fillText(o.txt,o.x,yy);cx.globalAlpha=1}
 FX.em=FX.em.filter(o=>T-o.at<2200);for(const o of FX.em){const k=(T-o.at)/2200;cx.globalAlpha=1-k*k;cx.font=Math.round(cell*1.1)+"px system-ui";cx.fillText(o.e,o.x,by+bs*.8-k*bs*.7);cx.globalAlpha=1}}
function frame(T){raf=requestAnimationFrame(frame);if(!S||!root||root.hidden||root.classList.contains('hub'))return;
 if(Math.abs(disp-S.sc)>.5){disp+=(S.sc-disp)*.18;if(Math.abs(disp-S.sc)<1)disp=S.sc}else disp=S.sc;
 const t=String(Math.round(disp)),e=$('bksc');if(e&&e.textContent!==t)e.textContent=t;
 draw(T)}
const startLoop=()=>{if(!raf)raf=requestAnimationFrame(frame)};
const stopLoop=()=>{if(raf)cancelAnimationFrame(raf);raf=0};

/* ---------- input ---------- */
function pos(e){const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function pdown(e){if(!S||S.over)return;e.preventDefault();const[x,y]=pos(e);
 if(canMove()){
  for(let i=0;i<3;i++){if(S.tr[i]<0)continue;const sx=bx+i*bs/3;
   if(x>=sx&&x<=sx+bs/3&&y>=ty-cell*.3&&y<=ty+trH+cell*.3){drag={i,px:x,py:y,id:e.pointerId};try{cv.setPointerCapture(e.pointerId)}catch(_){}return}}}
 else if(mode==='online'){const gx=Math.floor((x-bx)/cell),gy=Math.floor((y-by)/cell);
  if(gx>=0&&gy>=0&&gx<N&&gy<N){pingAdd(gx,gy,PC[ME]);if(OX())OX().net({k:'pg',x:gx,y:gy})}}}
function pmove(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const[x,y]=pos(e);drag.px=x;drag.py=y}
function pup(e){if(!drag||e.pointerId!==drag.id)return;const d=dragPos(),i=drag.i;drag=null;
 if(canMove()&&S.tr[i]>=0&&fits(S.bd,d.p,d.gx,d.gy))commit(i,d.gx,d.gy);else if(d.oy<by+bs+cell)sBad()}
function commit(i,gx,gy){const seat=seatNow(),info=applyMove(S,i,gx,gy,seat),mv=S.mv;endTurn(S);playFx(info,mv);playSpawn(mv);hud();
 if(mode==='online'){if(OX())OX().push(clone(S),true)}else save();
 if(S.over)gameOver()}
function netIn(d){if(!d||!S)return;if(d.k==='pg'&&d.x>=0&&d.x<N&&d.y>=0&&d.y<N)pingAdd(d.x|0,d.y|0,PC[1-ME]||PC[1]);
 else if(d.k==='em'&&typeof d.e==='string')emoAdd(d.e.slice(0,4))}
function onClick(e){const b=e.target.closest&&e.target.closest('[data-b],[data-e]');if(!b)return;
 if(b.dataset.e){if(OX()){OX().net({k:'em',e:b.dataset.e});emoAdd(b.dataset.e)}return}
 const a=b.dataset.b;
 if(a==='solo')startLocal('solo');else if(a==='duo')startLocal('duo');else if(a==='resume')resume();
 else if(a==='close')closeAll();
 else if(a==='online'){if(!window.OGAME){hub('Main Online belum siap (online-game.js belum dimuat).');return}closeAll();window.OGAME.open('blok')}
 else if(a==='x'){if(!S||S.over){mode==='online'&&OX()?OX().exit():hub();return}
  modal(`<h2>Keluar?</h2><p>${mode==='online'?'Pasanganmu akan ditinggal di tengah permainan.':'Permainan disimpan, bisa dilanjutkan nanti.'}</p><button class="gr" data-b="stay">Lanjut main</button><button class="sec" data-b="leave">Keluar</button>`)}
 else if(a==='stay')modal(null);
 else if(a==='leave'){modal(null);if(mode==='online'&&OX())OX().exit();else{save();hub()}}
 else if(a==='mus'){MON=!MON;LS('aw_blok_mus',MON?1:0);musUI();if(MON)musStart();else musStop()}
 else if(a==='again')startLocal(mode);
 else if(a==='menu')hub();
 else if(a==='oexit'){if(OX())OX().exit();else hub()}}

/* ---------- tamat ---------- */
function gameOver(){const b=BEST(),k=bkey();let rec=0;if(S.rd>(b['r'+k]||1)){b['r'+k]=S.rd;LS('aw_blok_best',b)}if(S.sc>(b[k]||0)){b[k]=S.sc;LS('aw_blok_best',b);rec=1}S._rec=rec;LS('aw_blok_save',null);setTimeout(endScreen,1000)}
function endScreen(){if(!S||!S.over)return;const b=BEST(),k=bkey();let rec=S._rec;if(rec==null){rec=S.sc>0&&S.sc>=(b[k]||0)?1:0;if(S.sc>(b[k]||0)){b[k]=S.sc;LS('aw_blok_best',b)}}
 const on=mode==='online',team=S.np>1,win=on&&S.sc>=BLOK_R1;
 if(S.rd>(b['r'+k]||1)){b['r'+k]=S.rd;LS('aw_blok_best',b)}
 modal(`<h2>${rec?'🏆 Rekor Baru!':'🎉 Tamat!'}</h2><p>${team?'Skor tim kalian':'Skormu'}</p><div class="big">${S.sc}</div>
  <p>${S.why==='bom'?'💥 Nyawa tim habis kena bom!':'Tidak ada blok yang muat lagi.'}</p><p>🎯 Sampai <b>Ronde ${S.rd}</b> (rekor ronde ${b['r'+k]||S.rd}) · target berikutnya ${S.tg}</p><p>Kombo terbaik <b>x${S.mx}</b> · ${S.ln} baris hancur · ${S.n} blok</p>
  ${on?`<p>${win?'🥇 Kalian juara 1 berdua! Hadiah koin utama.':'Capai '+BLOK_R1+'+ untuk juara 1 berdua. Coba lagi dengan ruang baru!'}</p><button data-b="oexit">Selesai</button>`
   :`<button class="gr" data-b="again">🔁 Main Lagi</button><button class="sec" data-b="menu">Menu</button>`}`)}

/* ---------- kontrak online-game.js ---------- */
function ogInit(pls){const nm=pls.slice(0,2).map(p=>String(p.name||'Pemain').slice(0,12));const s=newState(2,nm);s.t=0;s.sk=nextSkin();return s}
function ogShow(st,seat){build();mode='online';ME=seat;S=mig(clone(st));
 try{if(window.OGX&&window.OGX.sub)window.OGX.sub(netIn)}catch(e){}
 enter()}
function ogApply(st){if(mode!=='online'||!S)return;const old=S;S=mig(clone(st));
 if(st.mv&&st.n===old.n+1&&old.tr[st.mv.i]>=0){try{const tmp=clone(old);const info=applyMove(tmp,st.mv.i,st.mv.x,st.mv.y,st.mv.s);playFx(info,st.mv)}catch(e){}try{playSpawn(st.mv)}catch(e){}}
 hud();if(S.over){S._rec=null;setTimeout(endScreen,1100)}}
function ogSkip(st){const n=clone(st);if(n.np>1)n.t=1-n.t;n.sk=(n.sk|0)+1;return n}
const ogInfo=()=>'💞 <b>Kerja sama!</b> Satu papan &amp; satu skor, gantian menaruh blok. Bergantian menghancurkan baris = bonus DUO. Skor tim '+BLOK_R1+'+ = juara 1 berdua.';
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-blokwa]')){try{typeof window.ac==='function'&&window.ac()}catch(x){}hub()}});
window.BLOKWA={open:()=>hub(),close:closeAll,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:closeAll,info:ogInfo}};
window.BLOKWA._engine={P,newState,applyMove,endTurn,genTray,fits,anyFit,fullLines,solvable,spawnObs,seedBoard,mig,tgt,rdp};   /* untuk uji */
})();
