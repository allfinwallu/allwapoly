/* ===== WALLIARD — Bilyard Nusantara =====
   Aturan : 🎱 9-Ball  |  🏆 Tim 8-Ball (14 bola: Tim BESAR 1–7 vs Tim KECIL 9–15, bola 8 terakhir)
   Mode   : 🤖 Lawan Bot | 👥 1 HP bergantian | 🌐 Online (kode ruang / undangan teman, 2–4 pemain)
   Pukul  : TARIK stik ke belakang lalu LEPAS (tanpa tombol power / tombol pukul).
            Seret di tempat lain pada meja untuk membidik, ◀ ▶ untuk geser halus.
   Online : pemain yang sedang giliran menjalankan fisika, lalu mengirim (a) tembakan (sudut+kekuatan) agar semua
            layar menganimasikan bola yang sama, dan (b) hasil akhir (posisi bola + giliran) sebagai penentu.
            Chat & voice ditempel ke baris "dock" di bawah meja (tidak melayang di atas papan).
   Dipasang di index.html:
     <link rel="stylesheet" href="billiard.css"><script src="billiard.js"></script>
     <button data-bil="open" class="big gcard"><img src="logo-bilyard.webp"></button>
   Kontrak online-game.js (window.BIL.og): init(players) show(state,seat) apply(state) skip(state) stop() + info() dock()
*/
(function(){
'use strict';
const $=id=>document.getElementById(id);
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* catatan boleh memuat <b> dan <br> saja; selebihnya di-escape (aman dari kiriman pemain lain) */
const san=s=>esc(s).replace(/&#60;(\/?)b&#62;/g,'<$1b>').replace(/&#60;br&#62;/g,'<br>');
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const CFGK='aw_bil_cfg';

/* ---------- geometri meja (satuan logis; 0,0 = pojok kiri-atas area main) ---------- */
const K=900/1980,TW=900,TH=Math.round(1291*K),R=16,IW=2400*K,IH=1792*K,ML=211*K,MT=238*K;
const MAXV=2200,DEC=560,REST_W=.78,DT=1/300;
const POCK=[{x:-11.4,y:-17.7,r:36,m:72},{x:TW/2,y:-33.2,r:32,m:66},{x:TW+10.9,y:-17.7,r:36,m:72},{x:-14.1,y:TH+15.9,r:36,m:72},{x:TW/2,y:TH+31.4,r:32,m:66},{x:TW+14.1,y:TH+15.9,r:36,m:72}];
const HEAD=155,FOOT=630;
const BC=['#fbfbf4','#f4c20d','#1f5fbf','#d62828','#6a2fa0','#f07a1a','#1a8a3c','#8a4b1b','#111111','#f4c20d'];
const DIFF=['Mudah','Sedang','Mahir'];
const TEAMN=['Besar','Kecil'],TEAMC=['#ff9f1c','#38b6ff'];
const PULLV=105,STKL=470;            /* jarak tarik maksimum stik (visual) & panjang stik */
const MINPULL=.05;                   /* tarikan di bawah ini = batal, tidak memukul */

/* ---------- state ---------- */
let root=null,cv=null,cx=null,stage=null,sc=null,V={w:0,h:0,dpr:1,rot:false,s:1},G=null,CFG=null,TK=0,raf=0,last=0,acc=0,SPR={},SPRK=0,FX=[],lastClack=0,drag=null,rep=0,botBusy=false,nT=0;

const loadCfg=()=>{const c=Object.assign({mode:'bot',diff:1,variant:'nine',np:2},LS(CFGK)||{});
  if(c.variant!=='team')c.variant='nine';if(c.np!==4)c.np=2;if(!/^(bot|two|online)$/.test(c.mode))c.mode='bot';return c};
const saveCfg=()=>LS(CFGK,CFG);
const NP=()=>G.names.length;
const tmOf=s=>s%2;
const grp=t=>t===0?[1,2,3,4,5,6,7]:[9,10,11,12,13,14,15];
const tmOfBall=n=>n>=1&&n<=7?0:(n>=9?1:-1);
const isBot=()=>!!G&&!G.on&&CFG.mode==='bot'&&G.cur===1;
/* boleh dikendalikan perangkat ini? (online: hanya saat kursi sendiri; bot: hanya pemain 1; 1 HP: selalu) */
const ctl=()=>!!G&&!G.over&&(G.on?G.cur===G.my:(CFG.mode==='bot'?G.cur===0:true));

/* ---------- musik gamelan bersama (gamelan.js) ---------- */
const GMLL=cb=>{if(window.GML)return cb(window.GML);let s=document.querySelector('script[data-gml]');if(!s){s=document.createElement('script');s.src='gamelan.js';s.dataset.gml='1';document.head.appendChild(s)}s.addEventListener('load',()=>{if(window.GML)cb(window.GML)})};
const musOn=()=>{if(!(root&&!root.hidden))return;GMLL(g=>{if(g.theme()!=='gamelan')return;try{typeof mtStop==='function'&&mtStop()}catch(e){}g.start()})},musOff=()=>{if(window.GML)GML.stop()};

/* ---------- suara (synth index.html: tn & ns) ---------- */
const sndOn=()=>{try{return typeof SND==='undefined'||(SND&&EVOL>0)}catch(e){return true}};
const clack=v=>{const t=Date.now();if(t-lastClack<35||!sndOn())return;lastClack=t;try{if(typeof ns==='function'&&typeof tn==='function'){const a=Math.min(1,v/1300);ns(0,.025,.45*a+.1,3200+Math.random()*1500);tn(1050+Math.random()*260,0,.05,'triangle',.32*a+.05,480)}}catch(e){}};
const thump=v=>{if(!sndOn())return;try{if(typeof tn==='function')tn(125,0,.08,'sine',Math.min(.5,v/1400)+.08,68)}catch(e){}};
const plop=()=>{if(!sndOn())return;try{if(typeof tn==='function'&&typeof ns==='function'){tn(190,0,.2,'sine',.55,60);ns(0,.06,.4,900)}}catch(e){}};
const S_=n=>{try{if(typeof sfx==='function')sfx(n)}catch(e){}};

/* ================= KATALOG PAPAN & STIK (v7.5) =================
   p = harga koin (0 = bawaan, gratis untuk semua). Ubah harga / nama di sini saja.
   th = pengali ketebalan stik saat digambar di meja. Semua papan memakai posisi lubang yang SAMA dengan fisika game. */
const BOARDS=[
 {id:'nus',n:'Papan Nusantara',d:'Hijau tua · batik, mahkota & kapal',src:'board-nusantara.webp',p:0},
 {id:'cen',n:'Hijau Cenderawasih',d:'Cenderawasih, tifa & ukiran Dayak',src:'board-hijau.webp',p:5000},
 {id:'sag',n:'Merah Saga',d:'Mega mendung, rumah gadang & enggang',src:'board-merah.webp',p:10000},
 {id:'hit',n:'Hitam Emas Yogyakarta',d:'Tugu, andong, gunungan & wayang',src:'board-hitam.webp',p:15000},
 {id:'wyg',n:'Biru Hitam Gunungan',d:'Mega mendung, gunungan & kujang',src:'board-biru.webp',p:20000}];
const CUES=[
 {id:'nus',n:'Stik Nusantara',d:'Merah marun berhias emas',src:'cue-nusantara.webp',p:0,th:1},
 {id:'mgm',n:'Stik Batik Mega Mendung',d:'Biru batik & gunungan emas',src:'cue-batik-biru.webp',p:8000,th:1.3},
 {id:'kang_cukur',n:'Stik Kang Cukur',d:'Tiang barbershop, gunting & pisau cukur',src:'cue-kang-cukur.webp',p:8000,th:1},
 {id:'raja_kutukan',n:'Stik Raja Kutukan',d:'Merah api, anyaman marun & kutukan',src:'cue-raja-kutukan.webp',p:8000,th:1},
 {id:'mata_enam',n:'Stik Mata Enam',d:'Biru-ungu, aksara runik & mata bercahaya',src:'cue-mata-enam.webp',p:8000,th:1},
 {id:'shonen',n:'Stik Pahlawan Shonen',d:'Deretan jagoan anime dalam satu stik',src:'cue-shonen.webp',p:8000,th:1}];
const LIST=k=>k==='b'?BOARDS:CUES;
const cueId=x=>CUES.some(c=>c.id===x)?x:'nus';
const rp=n=>'🪙 '+Number(n).toLocaleString('id-ID');
/* ---- toko di SERVER (supabase-walliard-shop.sql): kepemilikan & harga diputuskan server; ini hanya salinan untuk tampilan ---- */
const myUid=()=>{try{return window.ONL&&ONL.uid?ONL.uid():null}catch(e){return null}};
const sbc=()=>{try{return window.ONL&&ONL.sb?ONL.sb():null}catch(e){return null}};
async function rpc(n,a){const sb=sbc();if(!sb)throw new Error('NO_SB');const r=await sb.rpc(n,a||{});if(r.error)throw r.error;return r.data}
const emsg=e=>String((e&&(e.message||e.details||e.code))||e||'');
const acct=()=>{try{return window.GCH&&GCH.ld?GCH.ld():null}catch(e){return null}};
let SV=null,SVERR='';
const svKey=u=>'aw_bil_sv_'+u;
function svSave(){try{if(SV)localStorage.setItem(svKey(SV.u),JSON.stringify(SV))}catch(e){}}
function svGet(){
 const u=myUid();if(!u){SV=null;return null}
 if(!SV||SV.u!==u){SV=null;try{const o=JSON.parse(localStorage.getItem(svKey(u))||'null');if(o&&o.u===u&&o.own&&o.eq)SV=o}catch(e){}}
 return SV;
}
const ids=(a,k)=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&LIST(k).some(i=>i.id===x)):[];
async function svRefresh(){
 const u=myUid();if(!u||!sbc()){SVERR='NO_LOGIN';return false}
 try{
  const d=await rpc('bil_state'),pr={b:{},c:{}};
  ['b','c'].forEach(k=>LIST(k).forEach(it=>{const v=d&&d.price&&d.price[k]&&d.price[k][it.id];if(Number.isFinite(+v)&&v!==null)pr[k][it.id]=+v}));
  const eq=(d&&d.eq)||{};
  SV={u,own:{b:ids(d&&d.own&&d.own.b,'b'),c:ids(d&&d.own&&d.own.c,'c')},eq:{b:typeof eq.b==='string'?eq.b:'nus',c:typeof eq.c==='string'?eq.c:'nus'},price:pr};
  svSave();SVERR='';useBoard();return true;
 }catch(e){SVERR=emsg(e);return false}
}
/* harga: dari server bila sudah dimuat, kalau belum pakai harga katalog di atas (hanya tampilan) */
const pr=(k,it)=>{const s=svGet(),v=s&&s.price&&s.price[k]&&s.price[k][it.id];return Number.isFinite(v)?v:it.p};
function owns(k,id){
 const it=LIST(k).find(i=>i.id===id);if(!it)return false;if(!pr(k,it))return true;
 const s=svGet();return !!(s&&s.own[k].includes(id));
}
function eqId(k){const s=svGet(),id=s&&s.eq?s.eq[k]:'nus';return owns(k,id)?id:'nus'}
const item=(k,id)=>LIST(k).find(i=>i.id===id)||LIST(k)[0];
const IMG={};
function img(src,cb){
 let i=IMG[src];
 if(!i){i=IMG[src]=new Image();i.onload=()=>{i._ok=1;if(i._cb){i._cb.forEach(f=>f());i._cb=null}};i.src=src}
 if(cb){if(i._ok)cb();else(i._cb=i._cb||[]).push(cb)}
 return i;
}
let ART=null,STK=null;
function useBoard(){const it=item('b',eqId('b'));ART=img(it.src);const me=ART;if(me._ok)layout();else img(it.src,()=>{if(ART===me)layout()})}
function loadArt(){useBoard();img(item('c',eqId('c')).src)}
/* verifikasi stik pemain lain (online): kunci 'uid:stik' -> true/false; selama belum terbukti dimiliki, tampil stik bawaan */
const VER={},UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function verifyCues(){
 if(!G||!G.on||!G.cues)return;
 const need=[];
 G.cues.forEach((c,i)=>{if(i===G.my)return;const it=item('c',cueId(c));if(!pr('c',it))return;
  const u=(G.uids&&G.uids[i])||'',k=u+':'+it.id;if(VER[k]!==undefined)return;
  if(!UUID.test(u)){VER[k]=false;return}VER[k]='?';need.push({k,u,c:it.id})});
 if(!need.length)return;
 rpc('bil_verify',{p_uids:need.map(n=>n.u),p_cues:need.map(n=>n.c)})
  .then(r=>need.forEach((n,i)=>{VER[n.k]=!!(r&&r[i])}))
  .catch(()=>need.forEach(n=>{VER[n.k]=false}));
}
function seatCue(seat){
 const it=item('c',cueId(G.cues&&G.cues[seat]));
 if(!pr('c',it))return it.id;
 if(seat===G.my)return eqId('c');
 return VER[((G.uids&&G.uids[seat])||'')+':'+it.id]===true?it.id:'nus';
}
/* stik milik penembak saat ini: online = stik pemain itu (terverifikasi); lawan bot: bot pakai stik bawaan */
function cueObj(){
 let id;
 if(G&&G.on&&G.cues)id=seatCue(G.cur);
 else if(G&&!G.on&&CFG&&CFG.mode==='bot'&&G.cur===1)id='nus';
 else id=eqId('c');
 const it=item('c',cueId(id));return{it,im:img(it.src)};
}

/* ================= TATA LETAK & KANVAS ================= */
function viewT(c){c.setTransform(V.dpr,0,0,V.dpr,0,0);c.translate(V.w/2,V.h/2);if(V.rot)c.rotate(-Math.PI/2);c.scale(V.s,V.s);c.translate(-IW/2+ML,-IH/2+MT)}
function layout(){
 if(!root||root.hidden||!stage)return;
 const r=stage.getBoundingClientRect();if(r.width<10||r.height<10)return;
 const w=r.width,h=r.height,s0=Math.min(w/IW,h/IH),s1=Math.min(w/IH,h/IW),rot=s1>s0*1.04;
 V={w,h,dpr:Math.min(2,window.devicePixelRatio||1),rot,s:rot?s1:s0};
 cv.width=Math.round(w*V.dpr);cv.height=Math.round(h*V.dpr);
 sc=document.createElement('canvas');sc.width=cv.width;sc.height=cv.height;
 const k=V.s*V.dpr;if(k!==SPRK){SPR={};SPRK=k}
 const c=sc.getContext('2d');viewT(c);
 if(ART&&ART._ok)c.drawImage(ART,-ML,-MT,IW,IH);
 else{c.fillStyle='#143d2c';c.fillRect(-24,-24,TW+48,TH+48);POCK.forEach(p=>{c.fillStyle='#000';c.beginPath();c.arc(p.x,p.y,p.r-6,0,7);c.fill()})}
}
/* bola 1-7 penuh (besar), 8 hitam, 9-15 belang (kecil: warna sama dgn n-8) */
function sprite(n){
 const k=SPRK||1,key=n;if(SPR[key])return SPR[key];
 const d=Math.ceil((2*R+4)*k),c=document.createElement('canvas');c.width=c.height=d;const g=c.getContext('2d');g.scale(k,k);
 const x=R+2,y=R+2,st=n>=9;g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();
 g.fillStyle=(st||n===0)?BC[0]:BC[n];g.fillRect(0,0,d,d);
 if(st){g.fillStyle=BC[n-8];g.fillRect(x-R,y-R*.52,2*R,R*1.04)}
 if(n>0){g.fillStyle='#fff';g.beginPath();g.arc(x,y,R*.5,0,7);g.fill();g.fillStyle='#111';g.font='bold '+(R*(n>9?.55:.68))+'px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),x,y+.6)}
 const sh=g.createRadialGradient(x-R*.35,y-R*.4,R*.1,x,y,R*1.05);sh.addColorStop(0,'rgba(255,255,255,.6)');sh.addColorStop(.35,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(0,0,0,.42)');
 g.fillStyle=sh;g.fillRect(0,0,d,d);g.restore();
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.beginPath();g.arc(x,y,R,0,7);g.stroke();
 return SPR[key]=c;
}

/* ================= BOLA & ATURAN ================= */
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function rack(v){
 const bs=[{n:0,x:HEAD,y:TH/2,vx:0,vy:0,out:false}];
 let rows;
 if(v==='team'){
  /* rak segitiga 15 bola: 8 di tengah, dua sudut belakang = satu besar + satu kecil, sisanya acak */
  const sol=shuf([1,2,3,4,5,6,7]),str=shuf([9,10,11,12,13,14,15]);
  const c1=sol.pop(),c2=str.pop(),cor=Math.random()<.5?[c1,c2]:[c2,c1],r=shuf(sol.concat(str));
  rows=[[r[0]],[r[1],r[2]],[r[3],8,r[4]],[r[5],r[6],r[7],r[8]],[cor[0],r[9],r[10],r[11],cor[1]]];
 }else{
  const rest=shuf([2,3,4,5,6,7,8]);
  rows=[[1],[rest[0],rest[1]],[rest[2],9,rest[3]],[rest[4],rest[5]],[rest[6]]];
 }
 const dx=(2*R+.6)*Math.sqrt(3)/2,sp=2*R+.6;
 rows.forEach((row,ri)=>row.forEach((n,i)=>bs.push({n,x:FOOT+ri*dx,y:TH/2+(i-(row.length-1)/2)*sp,vx:0,vy:0,out:false})));
 return bs;
}
const ball=n=>G.balls.find(b=>b.n===n);
const lowest=()=>{let m=99;G.balls.forEach(b=>{if(b.n>0&&!b.out&&b.n<m)m=b.n});return m===99?0:m};
/* nomor bola yang sah dikenai PERTAMA oleh bola putih */
function targets(){
 if(G.variant!=='team'){const l=lowest();return l?[l]:[]}
 const g=grp(tmOf(G.cur)).filter(n=>{const b=ball(n);return b&&!b.out});
 return g.length?g:[8];
}
const freeAt=(x,y,ign)=>G.balls.every(b=>b.out||b.n===ign||Math.hypot(b.x-x,b.y-y)>=2*R+.5);
function spotFree(x0,y0){
 if(freeAt(x0,y0,0))return{x:x0,y:y0};
 for(let r=8;r<400;r+=8)for(let a=0;a<12;a++){const x=x0+Math.cos(a*Math.PI/6)*r,y=y0+Math.sin(a*Math.PI/6)*r;if(x>R&&x<TW-R&&y>R&&y<TH-R&&freeAt(x,y,0))return{x,y}}
 return{x:x0,y:y0};
}
function respotN(n){const b=ball(n);let x=FOOT,y=TH/2;while(!freeAt(x,y,n)&&x<TW-R-2)x+=2*R+1;if(!freeAt(x,y,n)){const f=spotFree(FOOT,TH/2);x=f.x;y=f.y}b.out=false;b.x=x;b.y=y;b.vx=b.vy=0}
function aimDefault(){
 const cue=ball(0),ts=targets().map(ball).filter(b=>b&&!b.out);if(!cue||!ts.length)return;
 let b=ts[0],d=1e9;ts.forEach(t=>{const e=Math.hypot(t.x-cue.x,t.y-cue.y);if(e<d){d=e;b=t}});
 G.angle=Math.atan2(b.y-cue.y,b.x-cue.x);
}

function mkGame(v,names){
 return{variant:v,names,cur:0,phase:'place',bih:true,brk:true,balls:rack(v),angle:0,pull:0,over:false,shot:null,sh:null,note:'',
  win:-1,wt:-1,gid:Math.random().toString(36).slice(2,9),sn:0,on:0,my:-1,spec:0,stk:null,pend:null,endShown:0};
}
function newGame(){
 const v=CFG.variant;let names;
 if(CFG.mode==='bot')names=['Kamu','Bot'];
 else if(v==='team')names=CFG.np===4?['Besar 1','Kecil 1','Besar 2','Kecil 2']:['Besar','Kecil'];
 else names=['Pemain 1','Pemain 2'];
 G=mkGame(v,names);
 FX=[];acc=0;TK++;botBusy=false;startTurn();
}
function startTurn(){
 const cue=ball(0);
 if(G.bih){if(cue.out||G.brk){const f=G.brk?{x:HEAD,y:TH/2}:spotFree(HEAD,TH/2);cue.out=false;cue.x=f.x;cue.y=f.y;cue.vx=cue.vy=0}G.phase='place'}
 else G.phase='aim';
 aimDefault();G.pull=0;G.stk=null;
 ui();
 if(isBot())botTurn();
}

/* ================= FISIKA ================= */
function stepOnce(dt){
 const B=G.balls,S=G.shot;
 for(const b of B){if(b.out)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;
  const sp=Math.hypot(b.vx,b.vy);if(sp>0){const n=sp-DEC*dt;if(n<8){b.vx=b.vy=0}else{b.vx*=n/sp;b.vy*=n/sp}}
  if(!POCK.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<p.m)){
   let hit=0;
   if(b.x<R){b.x=R;if(b.vx<0){b.vx=-b.vx*REST_W;hit=1}}
   else if(b.x>TW-R){b.x=TW-R;if(b.vx>0){b.vx=-b.vx*REST_W;hit=1}}
   if(b.y<R){b.y=R;if(b.vy<0){b.vy=-b.vy*REST_W;hit=1}}
   else if(b.y>TH-R){b.y=TH-R;if(b.vy>0){b.vy=-b.vy*REST_W;hit=1}}
   if(hit){const v=Math.hypot(b.vx,b.vy);if(v>70)thump(v);if(S.first!==null)S.rail=true}
  }
 }
 for(let i=0;i<B.length;i++){const a=B[i];if(a.out)continue;
  for(let j=i+1;j<B.length;j++){const b=B[j];if(b.out)continue;
   const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,m=2*R;
   if(d2>=m*m||d2<1e-6)continue;
   const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,ov=(m-d)/2;
   a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
   const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
   if(vn<0){const j2=-vn*.98;a.vx-=j2*nx;a.vy-=j2*ny;b.vx+=j2*nx;b.vy+=j2*ny;clack(-vn)}
   if(S.first===null){if(a.n===0)S.first=b.n;else if(b.n===0)S.first=a.n}
  }}
 for(const b of B){if(b.out)continue;
  for(const p of POCK){if(Math.hypot(b.x-p.x,b.y-p.y)<p.r){
   b.out=true;b.vx=b.vy=0;FX.push({n:b.n,x:b.x,y:b.y,px:p.x,py:p.y,t:0});S.rail=true;plop();
   if(b.n===0)S.cuePocketed=true;else S.pocketed.push(b.n);
   break}}}
}
function moving(){return G.balls.some(b=>!b.out&&(b.vx||b.vy))}

/* ================= TEMBAKAN & ATURAN ================= */
function fire(angle,power){
 if(!G||G.phase!=='aim')return;
 const cue=ball(0),v=Math.max(MINPULL,Math.min(1,power))*MAXV;
 G.shot={first:null,rail:false,pocketed:[],cuePocketed:false,tg:targets()};
 G.sh={a:+(+angle).toFixed(4),v:+v.toFixed(1)};
 G.phase='roll';G.bih=false;G.spec=0;G.pull=0;G.stk=null;G.sn++;
 if(G.on)push(true);                    /* kirim tembakan (posisi bola SEBELUM bergulir) */
 cue.vx=Math.cos(angle)*v;cue.vy=Math.sin(angle)*v;
 acc=0;clack(v);ui();
}
/* penonton online: mulai bergulir dari snapshot 'roll' */
function startRoll(st){
 const sh=st.sh||{a:0,v:300},cue=ball(0);if(!cue)return;
 cue.vx=Math.cos(sh.a)*sh.v;cue.vy=Math.sin(sh.a)*sh.v;
 G.shot={first:null,rail:false,pocketed:[],cuePocketed:false,tg:targets()};
 G.sh=sh;G.spec=G.on&&G.cur!==G.my?1:0;G.phase='roll';acc=0;FX=[];clack(sh.v);
}
const grpName=t=>t===0?'besar (1–7)':'kecil (9–15)';
function resolve(){
 const s=G.shot;G.shot=null;
 const T=G.variant==='team',n=NP(),me=G.names[G.cur],nx=(G.cur+1)%n,nn=G.names[nx];
 let foul='';
 if(s.cuePocketed)foul='Bola putih masuk lubang';
 else if(s.first===null)foul='Bola putih tidak mengenai bola apa pun';
 else if(!s.tg.includes(s.first))foul=T?(s.tg.length===1&&s.tg[0]===8?'Harus mengenai bola 8 dulu':'Bola pertama harus bola '+grpName(tmOf(G.cur))):'Bola pertama harus nomor '+s.tg[0];
 else if(!s.rail&&!s.pocketed.length)foul='Tidak ada bola menyentuh bantalan';
 let m;
 if(!T){
  const nine=s.pocketed.includes(9);
  if(nine&&!foul){endGame(G.cur,'Bola 9 masuk lewat tembakan sah.');return}
  if(nine&&foul)respotN(9);
  const potted=s.pocketed.filter(x=>!(x===9&&foul)).length;
  if(foul){m='⚠️ <b>Foul!</b> '+foul+'. <b>'+nn+'</b> boleh taruh bola putih bebas.'+(nine?' Bola 9 dikembalikan.':'');G.cur=nx;G.bih=true}
  else if(potted){m='✅ <b>'+me+'</b> memasukkan bola '+s.pocketed.join(', ')+' — main lagi!';G.bih=false}
  else{m='<b>'+me+'</b> tidak memasukkan bola. Giliran <b>'+nn+'</b>.';G.cur=nx;G.bih=false}
 }else{
  const tm=tmOf(G.cur),eight=s.pocketed.includes(8),cleared=s.tg.length===1&&s.tg[0]===8;
  if(eight&&!G.brk){
   if(cleared&&!foul)endGame(tm,'Bola 8 masuk lewat tembakan sah.');
   else endGame(1-tm,cleared?'Tim '+TEAMN[tm]+' foul saat memasukkan bola 8.':'Tim '+TEAMN[tm]+' memasukkan bola 8 sebelum waktunya.');
   return}
  if(eight)respotN(8);                                   /* bola 8 masuk saat break: dikembalikan */
  const mine=s.pocketed.filter(x=>x!==8&&tmOfBall(x)===tm),opp=s.pocketed.filter(x=>x!==8&&tmOfBall(x)===1-tm);
  const left=grp(tm).filter(x=>{const b=ball(x);return b&&!b.out}).length;
  const tail=left===0?' <b>Tinggal bola 8!</b>':'';
  if(foul){m='⚠️ <b>Foul!</b> '+foul+'. <b>'+nn+'</b> boleh taruh bola putih bebas.'+(eight?' Bola 8 dikembalikan.':'');G.cur=nx;G.bih=true}
  else if(mine.length){m='✅ <b>'+me+'</b> memasukkan bola '+mine.join(', ')+' — main lagi!'+tail;G.bih=false}
  else{m='<b>'+me+'</b> '+(opp.length?'memasukkan bola lawan ('+opp.join(', ')+')':'tidak memasukkan bola')+'. Giliran <b>'+nn+'</b>.';G.cur=nx;G.bih=false}
 }
 G.brk=false;G.note=m;G.sn++;G.sh=null;
 startTurn();
 if(G.on)push(true);                                      /* hasil akhir = penentu bagi semua layar */
}
function endGame(w,why){
 G.over=true;G.phase='over';G.sh=null;G.shot=null;G.sn++;
 if(G.variant==='team'){G.wt=w;G.win=w}else{G.win=w;G.wt=-1}
 G.why=why||'';ui();
 if(G.on)push(true);
 finish();
}
const winTitle=()=>G.variant==='team'?'Tim '+TEAMN[G.wt]+' menang!':esc(G.names[G.win])+' menang!';
const winNames=()=>G.variant==='team'?G.names.filter((x,i)=>tmOf(i)===G.wt).map(esc).join(' & '):'';
async function finish(){
 if(!G||!G.over||G.endShown)return;G.endShown=1;
 S_('win');try{typeof celebrate==='function'&&celebrate()}catch(e){}
 /* hadiah koin offline: hanya lawan Bot (seperti game lain). Menang = juara 1, kalah = juara 2. Online ditangani online-game.js */
 let rw='';
 if(!G.on&&CFG&&CFG.mode==='bot'){
  const rank=(G.variant==='team'?G.wt===0:G.win===0)?1:2,id=('bl'+G.gid).slice(0,24);
  try{window.AWD&&AWD.rec({id,game:'bil',rank,n:2,online:0})}catch(e){}
  try{rw=(window.GCH&&GCH.rankHtml)?GCH.rankHtml({id,rank}):''}catch(e){}
 }
 if(!root)return;
 const tk=TK;await sl(900);if(tk!==TK||!G)return;
 const why=G.variant==='team'?'':'Bola 9 masuk lewat tembakan sah.';
 const body='<h3>🏆 '+winTitle()+'</h3>'+(winNames()?'<p style="text-align:center"><b>'+winNames()+'</b></p>':'')+'<p style="text-align:center">'+esc(G.why||why)+'</p>'+rw;
 const online=!!G.on;
 const x=await dlg(body,online?['Selesai']:['Menu','🎱 Main Lagi']);
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(online){try{OGX.exit()}catch(e){closeBil(true)}}
 else if(x===1)newGame();else hubUI();
}

/* ================= BIDIKAN (raycast) ================= */
function ray(x,y,dx,dy){
 let best=1e9,hit=null;const m=2*R;
 for(const b of G.balls){if(b.out||b.n===0)continue;
  const mx=b.x-x,my=b.y-y,pr=mx*dx+my*dy;if(pr<=0)continue;
  const d2=mx*mx+my*my-pr*pr;if(d2>=m*m)continue;
  const t=pr-Math.sqrt(m*m-d2);if(t<best){best=t;hit=b}}
 let tw=1e9;
 if(dx>1e-9)tw=Math.min(tw,(TW-R-x)/dx);else if(dx<-1e-9)tw=Math.min(tw,(R-x)/dx);
 if(dy>1e-9)tw=Math.min(tw,(TH-R-y)/dy);else if(dy<-1e-9)tw=Math.min(tw,(R-y)/dy);
 if(tw<best){best=tw;hit=null}
 return{t:Math.max(0,best),ball:hit};
}

/* ================= BOT ================= */
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/.5;
function segClear(x1,y1,x2,y2,ign,rad){
 const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
 for(const b of G.balls){if(b.out||ign.includes(b.n))continue;
  let t=((b.x-x1)*dx+(b.y-y1)*dy)/l2;t=Math.max(0,Math.min(1,t));
  if(Math.hypot(b.x-(x1+dx*t),b.y-(y1+dy*t))<rad)return false}
 return true;
}
const PT=POCK.map(p=>({x:p.x,y:p.y}));
function mouthOK(T,p){
 let dx=p.x-T.x,dy=p.y-T.y;const d=Math.hypot(dx,dy);if(d<1)return false;dx/=d;dy/=d;
 const chk=(c,v,lo,hi,isX)=>{if(Math.abs(v)<1e-9)return true;const t=(c-(isX?T.x:T.y))/v;if(t<=0||t>=d)return true;
  const px=T.x+dx*t,py=T.y+dy*t,o=isX?py:px;if(o<lo||o>hi)return true;return Math.hypot(px-p.x,py-p.y)<=p.m};
 return chk(R,dx,R,TH-R,true)&&chk(TW-R,dx,R,TH-R,true)&&chk(R,dy,R,TW-R,false)&&chk(TH-R,dy,R,TW-R,false);
}
function planShot(x,y){
 const Ts=targets().map(ball).filter(b=>b&&!b.out);if(!Ts.length)return null;
 const cand=[];
 for(const T of Ts)for(let pi=0;pi<PT.length;pi++){const p=PT[pi];
  if(!mouthOK(T,POCK[pi]))continue;
  let ox=p.x-T.x,oy=p.y-T.y;const od=Math.hypot(ox,oy);if(od<1)continue;ox/=od;oy/=od;
  const gx=T.x-ox*2*R,gy=T.y-oy*2*R;if(gx<R||gx>TW-R||gy<R||gy>TH-R)continue;
  let dx=gx-x,dy=gy-y;const cd=Math.hypot(dx,dy);if(cd<2)continue;dx/=cd;dy/=cd;
  const dot=dx*ox+dy*oy;if(dot<.3)continue;
  if(!segClear(x,y,gx,gy,[T.n,0],2*R-1.5))continue;
  if(!segClear(T.x,T.y,p.x,p.y,[T.n,0],2*R-3))continue;
  cand.push({score:dot*100-(cd+od)*.03,angle:Math.atan2(dy,dx),dist:cd+od});
 }
 if(!cand.length){
  let T=Ts[0],bd=1e9;Ts.forEach(t=>{const d=Math.hypot(t.x-x,t.y-y);if(d<bd){bd=d;T=t}});
  return{score:-1e3,angle:Math.atan2(T.y-y,T.x-x),dist:bd+300,fb:1}}
 cand.sort((a,b)=>b.score-a.score);
 return CFG.diff===0?cand[Math.random()*cand.length|0]:cand[0];
}
async function botTurn(){
 if(botBusy)return;botBusy=true;const tk=TK;
 try{
  await sl(850);if(tk!==TK||!G||G.over)return;
  const cue=ball(0);
  if(G.phase==='place'){
   let bx=cue.x,by=cue.y,bs=-1e9;
   if(G.brk){bx=HEAD;by=TH/2+(Math.random()-.5)*60}
   else for(let i=0;i<70;i++){
    const x=R+Math.random()*(TW-2*R),y=R+Math.random()*(TH-2*R);if(!freeAt(x,y,0))continue;
    const pl=planShot(x,y);const sco=pl?pl.score:-2e3;if(sco>bs){bs=sco;bx=x;by=y}}
   cue.x=bx;cue.y=by;await sl(600);if(tk!==TK||!G||G.over)return;G.phase='aim';ui();
  }
  const pl=planShot(cue.x,cue.y)||{angle:0,dist:500,fb:1};
  const nz=[.045,.018,.006][CFG.diff],pn=[.14,.07,.025][CFG.diff];
  const ta=pl.angle+gauss()*nz;
  let pw=G.brk?.9+Math.random()*.1:Math.min(1,Math.max(.22,Math.sqrt(2*DEC*pl.dist)*1.28/MAXV));
  if(pl.fb&&!G.brk)pw=Math.min(pw,.55);
  pw=Math.max(.12,Math.min(1,pw*(1+gauss()*pn)));
  let d=ta-G.angle;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  const a0=G.angle;
  for(let i=1;i<=14;i++){G.angle=a0+d*i/14;await sl(32);if(tk!==TK||!G||G.over)return}
  /* bot juga "menarik stik" pelan-pelan lalu melepas */
  for(let i=1;i<=10;i++){G.pull=pw*i/10;await sl(40);if(tk!==TK||!G||G.over)return}
  await sl(220);if(tk!==TK||!G||G.over)return;
  G.stk={from:pw,a:G.angle,pw,t:0};G.pull=0;
 }finally{if(tk===TK)botBusy=false}
}

/* ================= GAMBAR PER FRAME ================= */
function stick(c,x,y,a,pull,ci){
 const dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx,t0=R+4+pull,L=STKL;
 const sx=x-dx*t0,sy=y-dy*t0,ex=x-dx*(t0+L),ey=y-dy*(t0+L);
 c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.moveTo(sx+px*2+3,sy+py*2+5);c.lineTo(ex+px*7+3,ey+py*7+5);c.lineTo(ex-px*7+3,ey-py*7+5);c.lineTo(sx-px*2+3,sy-py*2+5);c.fill();
 if(ci&&ci.im&&ci.im._ok){const h=L*(ci.im.height/ci.im.width)*.62*(ci.it.th||1);c.save();c.translate(sx,sy);c.rotate(a);c.drawImage(ci.im,-L,-h/2,L,h);c.restore()}
 else{c.strokeStyle='#d9a24f';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();c.lineCap='butt'}
}
/* penanda "tarik di sini": dua panah menjauhi bola putih, berdenyut di sepanjang stik */
function gripHint(c,x,y,a,T){
 const dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx,base=R+4+6+120,k=(T*1.6)%1;
 for(let i=0;i<2;i++){const d=base+i*20+k*18,cxp=x-dx*d,cyp=y-dy*d;
  c.strokeStyle='rgba(255,215,94,'+(.95-i*.3)*(1-k*.5)+')';c.lineWidth=3.2;c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(cxp+dx*7+px*11,cyp+dy*7+py*11);c.lineTo(cxp-dx*5,cyp-dy*5);c.lineTo(cxp+dx*7-px*11,cyp+dy*7-py*11);c.stroke()}
 c.lineCap='butt';c.lineJoin='miter';
}
function drawGame(ts){
 const c=cx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
 if(sc)c.drawImage(sc,0,0);
 if(!G)return;
 viewT(c);
 const cue=ball(0),T=ts/1000;
 if(G.phase==='place'&&G.brk){c.fillStyle='rgba(255,255,255,.08)';c.fillRect(0,0,HEAD,TH)}
 c.fillStyle='rgba(0,0,0,.3)';
 for(const b of G.balls){if(b.out)continue;c.beginPath();c.arc(b.x+2.5,b.y+3.5,R,0,7);c.fill()}
 const dd=2*R+4;
 if(G.phase==='aim'&&!G.over){   /* lingkaran tipis di bola yang sah dikenai pertama */
  c.strokeStyle='rgba(255,215,94,.6)';c.lineWidth=2;
  for(const n of targets()){const b=ball(n);if(b&&!b.out){c.beginPath();c.arc(b.x,b.y,R+3.5+Math.sin(T*5)*.8,0,7);c.stroke()}}
 }
 for(const b of G.balls){if(b.out)continue;c.drawImage(sprite(b.n),b.x-R-2,b.y-R-2,dd,dd)}
 for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=1/60;const k=Math.min(1,f.t/.28);if(k>=1){FX.splice(i,1);continue}
  const x=f.x+(f.px-f.x)*k,y=f.y+(f.py-f.y)*k,s=1-k*.7;c.globalAlpha=1-k*.8;c.drawImage(sprite(f.n),x-(R+2)*s,y-(R+2)*s,dd*s,dd*s);c.globalAlpha=1}
 if(G.phase==='place'){
  c.strokeStyle='#ffd75e';c.lineWidth=2.5;c.setLineDash([5,5]);c.lineDashOffset=-T*14;c.beginPath();c.arc(cue.x,cue.y,R+6+Math.sin(T*6)*1.5,0,7);c.stroke();c.setLineDash([]);c.lineDashOffset=0;
 }
 if(G.phase==='aim'&&!cue.out){
  const dx=Math.cos(G.angle),dy=Math.sin(G.angle),r=ray(cue.x,cue.y,dx,dy);
  const ix=cue.x+dx*r.t,iy=cue.y+dy*r.t;
  c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2;c.setLineDash([7,6]);c.beginPath();c.moveTo(cue.x+dx*R,cue.y+dy*R);c.lineTo(ix,iy);c.stroke();c.setLineDash([]);
  c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.8;c.beginPath();c.arc(ix,iy,R,0,7);c.stroke();
  if(r.ball){const ox=r.ball.x-ix,oy=r.ball.y-iy,ol=Math.hypot(ox,oy)||1;
   c.strokeStyle='#ffd75e';c.lineWidth=2.4;c.beginPath();c.moveTo(r.ball.x,r.ball.y);c.lineTo(r.ball.x+ox/ol*70,r.ball.y+oy/ol*70);c.stroke()}
  let po=6+G.pull*PULLV;
  if(G.stk){const s=G.stk;s.t=Math.min(1,s.t);po=6+s.from*PULLV*(1-s.t*s.t)}
  stick(c,cue.x,cue.y,G.angle,po,cueObj());
  if(ctl()&&!G.stk&&!(drag&&drag.m==='pull'))gripHint(c,cue.x,cue.y,G.angle,T);
  if(G.pull>0.005&&!G.stk){   /* cincin kekuatan di sekeliling bola putih */
   const p=G.pull,col='hsl('+(120-p*120)+',90%,55%)';
   c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=6;c.beginPath();c.arc(cue.x,cue.y,R+11,0,7);c.stroke();
   c.strokeStyle=col;c.lineWidth=4.5;c.lineCap='round';c.beginPath();c.arc(cue.x,cue.y,R+11,-Math.PI/2,-Math.PI/2+p*Math.PI*2);c.stroke();c.lineCap='butt'}
 }
}
function loop(ts){
 raf=requestAnimationFrame(loop);
 if(!root||root.hidden)return;
 const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
 if(G&&G.stk&&G.phase==='aim'){G.stk.t+=dt/.09;if(G.stk.t>=1){const s=G.stk;G.stk=null;fire(s.a,s.pw)}}
 if(G&&G.phase==='roll'){
  acc+=dt;let n=0;while(acc>=DT&&n<24){stepOnce(DT);acc-=DT;n++}if(acc>DT*24)acc=0;
  if(G&&G.phase==='roll'){
   if(!moving()){
    if(G.spec){if(G.pend)doApply(G.pend)}      /* penonton: tunggu hasil resmi dari pemain yang menembak */
    else resolve();
   }else if(G.pend&&performance.now()-G.pendT>3000)doApply(G.pend);
  }
 }
 drawGame(ts);
}

/* ================= UI ================= */
let botKey='';
function ballsHTML(list,low){
 return list.map(n=>{const b=ball(n),o=b&&b.out;return '<i class="bl-bt'+(n>=9?' st':'')+(o?' out':'')+(n===low&&!o?' nx':'')+'" style="--c:'+BC[n>8?n-8:n]+'">'+n+'</i>'}).join('');
}
function trayHTML(){
 const n=NP();
 if(G.variant==='team'){
  return [0,1].map(t=>{
   const mem=G.names.map((nm,i)=>tmOf(i)===t?'<b class="mb'+(i===G.cur&&!G.over?' on':'')+'">'+esc(nm)+(G.on&&i===G.my?' •':'')+'</b>':'').join('');
   const left=grp(t).filter(x=>{const b=ball(x);return b&&!b.out}).length;
   const e8=ball(8),k8=e8&&e8.out?' out':(left===0?' nx':'');
   const turn=!G.over&&tmOf(G.cur)===t;
   return '<div class="bl-tm'+(turn?' on':'')+(G.over&&G.wt===t?' win':'')+'" style="--tc:'+TEAMC[t]+'"><div class="bl-tn"><em>'+TEAMN[t]+'</em>'+mem+'</div><div class="bl-bs">'+ballsHTML(grp(t))+'<i class="bl-bt k8'+k8+'" style="--c:#111">8</i></div></div>'}).join('');
 }
 const low=lowest();
 const bs=[1,2,3,4,5,6,7,8,9].map(x=>{const b=ball(x),o=b&&b.out;return '<i class="bl-bt'+(x===9?' st':'')+(o?' out':'')+(x===low&&!o?' nx':'')+'" style="--c:'+BC[x]+'">'+x+'</i>'}).join('');
 if(n===2)return '<div class="bl-pl'+(G.cur===0&&!G.over?' on':'')+'"><b>'+esc(G.names[0])+'</b></div><div class="bl-bs">'+bs+'</div><div class="bl-pl r'+(G.cur===1&&!G.over?' on':'')+'"><b>'+esc(G.names[1])+'</b></div>';
 return '<div class="bl-pl on"><b>'+esc(G.names[G.cur])+'</b></div><div class="bl-bs">'+bs+'</div><div class="bl-pl r">'+n+' pemain</div>';
}
function tgtText(){
 if(G.variant!=='team')return 'nomor <b>'+lowest()+'</b>';
 const t=targets();if(t.length===1&&t[0]===8)return '<b>bola 8</b>';
 return 'bola <b>'+grpName(tmOf(G.cur))+'</b>';
}
const HINT='Tarik stik ke belakang lalu <b>lepas</b> untuk memukul';
function pv(p){const h=$('bl-hint');if(!h)return;
 h.innerHTML=p>0?(p<MINPULL?'Tarik lebih jauh… (lepas = batal)':'💪 Kekuatan <b>'+Math.round(p*100)+'%</b> — lepas untuk memukul'):HINT}
function ui(){
 if(!root||!G)return;
 const m=$('bl-msg'),who=esc(G.names[G.cur]),mine=ctl();
 let t;
 if(G.over)t='🏆 <b>'+winTitle()+'</b>';
 else if(G.phase==='roll')t='Bola bergulir…';
 else if(G.phase==='place')t=(G.note?san(G.note)+'<br>':'')+(mine?'<b>'+who+'</b>: geser bola putih'+(G.brk?' (di belakang garis)':' ke mana saja')+', lalu ✔ Taruh.':'<b>'+who+'</b> menaruh bola putih…');
 else t=(G.note?san(G.note)+'<br>':'')+(mine?'🎱 Giliran <b>'+who+'</b> — kena '+tgtText()+' dulu':(isBot()?'<b>'+who+'</b> sedang membidik…':'👀 <b>'+who+'</b> sedang membidik…'));
 m.innerHTML='<span>'+t+'</span>';
 if(G.phase==='roll'||G.phase==='over')G.note='';
 const tr=$('bl-tray');tr.className='bl-tray'+(G.variant==='team'?' tm':'');tr.innerHTML=trayHTML();
 const key=G.phase+(mine?'h':'b')+G.cur+(G.over?'o':'');
 const bot=$('bl-bot');
 if(key!==botKey){botKey=key;
  if(!mine||G.phase==='roll'||G.phase==='over')bot.innerHTML='<span class="bl-hint">'+(G.phase==='roll'?'⏳ Tunggu bola berhenti':G.over?'':isBot()?'🤖 Giliran bot':'👀 Giliran <b>'+who+'</b>')+'</span>';
  else if(G.phase==='place')bot.innerHTML='<span class="bl-hint">Seret di meja untuk memindah bola putih</span><button class="bl-go" data-b="put">✔ Taruh</button>';
  else bot.innerHTML='<button class="bl-ab" data-b="al" aria-label="Putar kiri">◀</button><span class="bl-hint" id="bl-hint">'+HINT+'</span><button class="bl-ab" data-b="ar" aria-label="Putar kanan">▶</button>';
 }
}
function dlg(h,btns){
 return new Promise(res=>{const d=document.createElement('div');d.className='bl-dl';
  d.innerHTML='<div class="bl-dc">'+h+'<div class="bl-db">'+btns.map((b,i)=>'<button data-i="'+i+'">'+b+'</button>').join('')+'</div></div>';
  root.appendChild(d);d.onclick=e=>{const b=e.target.closest&&e.target.closest('button[data-i]');if(!b)return;d.remove();res(+b.dataset.i)}});
}
function help(){
 const team=(G?G.variant:CFG.variant)==='team';
 return dlg('<h3>🎱 Cara Main</h3><div class="bl-hp">'+
 '<p><b>Memukul:</b> <b>tarik stik ke belakang</b> (sentuh stik/panah kuning lalu seret menjauh dari bola putih), kekuatan tampil di cincin &amp; teks. <b>Lepaskan jari</b> untuk memukul. Lepas sebelum cincin terisi = batal.</p>'+
 '<p><b>Membidik:</b> seret jari di bagian meja mana saja. Garis putus-putus = arah bola putih, garis kuning = arah bola yang kena. Tombol <b>◀ ▶</b> menggeser halus.</p>'+
 (team?
 '<p><b>Tim 8-Ball (14 bola):</b> <b>Tim Besar</b> = bola penuh 1–7, <b>Tim Kecil</b> = bola belang 9–15. Pemain bergantian: kursi 1, 3 = Tim Besar; kursi 2, 4 = Tim Kecil.</p>'+
 '<p>Bola putih <b>harus kena bola timmu</b> lebih dulu (ditandai lingkaran kuning). Masuk bola timmu tanpa foul = <b>main lagi</b>. Setelah semua bola timmu masuk, masukkan <b>bola 8</b> untuk <b>MENANG</b>.</p>'+
 '<p><b>Kalah</b> bila bola 8 masuk sebelum waktunya, atau bola 8 masuk bersama foul. Bola 8 masuk saat break dikembalikan.</p>'
 :
 '<p><b>9-Ball:</b> bola putih harus kena bola bernomor <b>terkecil</b> lebih dulu. Boleh kombinasi. Bola 9 masuk lewat tembakan sah = <b>MENANG</b>. Ada bola masuk tanpa foul = main lagi.</p>')+
 '<p><b>Foul:</b> salah bola pertama, tidak kena apa pun, tidak ada bola menyentuh bantalan setelah kena, atau bola putih masuk lubang. Lawan boleh <b>menaruh bola putih di mana saja</b>.</p>'+
 '<p><b>Online:</b> pilih 🌐 Online, buat ruang lalu bagikan kode / undang teman. Tombol 💬 chat dan 🎤 voice ada di baris bawah meja.</p></div>',['Mengerti']);
}
function hubUI(){
 G=null;botKey='';TK++;botBusy=false;
 root.classList.remove('bl-net');
 const h=$('bl-hub');h.hidden=false;
 const tm=CFG.variant==='team',on=CFG.mode==='online';
 const ch=(a,v,cur,txt)=>'<button class="bl-ch'+(cur===v?' on':'')+'" data-b="'+a+'" data-v="'+v+'">'+txt+'</button>';
 h.innerHTML='<div class="bl-hc"><div class="bl-lg"><img class="bl-logo" src="logo-bilyard.webp" alt="Walliard"></div><div class="bl-sub">'+(tm?'TIM 8-BALL · 14 BOLA':'9-BALL')+' · '+esc(item('b',eqId('b')).n.toUpperCase())+'</div>'+
  '<div class="bl-row"><b>Aturan</b><div>'+ch('var','nine',CFG.variant,'🎱 9-Ball')+ch('var','team',CFG.variant,'🏆 Tim: Besar vs Kecil')+'</div></div>'+
  (tm?'<div class="bl-inf">14 bola + bola 8 · <b style="color:'+TEAMC[0]+'">Tim Besar</b> = bola penuh 1–7 · <b style="color:'+TEAMC[1]+'">Tim Kecil</b> = bola belang 9–15</div>':'')+
  '<div class="bl-row"><b>Mode</b><div>'+ch('mode','bot',CFG.mode,'🤖 Lawan Bot')+ch('mode','two',CFG.mode,'👥 1 HP')+ch('mode','online',CFG.mode,'🌐 Online')+'</div></div>'+
  '<div class="bl-row"><b>Tampilan</b><div><button class="bl-ch" data-b="shop">🎨 Papan &amp; Stik</button></div></div>'+
  (CFG.mode==='bot'?'<div class="bl-row"><b>Level Bot</b><div>'+DIFF.map((d,i)=>ch('diff',i,CFG.diff,d)).join('')+'</div></div>':'')+
  (CFG.mode==='two'&&tm?'<div class="bl-row"><b>Jumlah Pemain</b><div>'+ch('np',2,CFG.np,'2 (1 vs 1)')+ch('np',4,CFG.np,'4 (2 vs 2)')+'</div></div>':'')+
  (on?'<div class="bl-inf">Main bareng teman di HP berbeda: buat ruang lalu bagikan <b>kode</b> atau <b>undang teman</b>. '+(tm?'2–4 pemain, Tim Besar &amp; Tim Kecil bergantian.':'2–4 pemain bergiliran.')+'</div>':'')+
  '<button class="bl-go big" data-b="go">'+(on?'🌐 BUAT / GABUNG RUANG':'▶ MULAI MAIN')+'</button>'+
  '<div class="bl-hr"><button class="bl-ch" data-b="help">❔ Cara Main</button><button class="bl-ch" data-b="mu">🎵 Musik</button><button class="bl-ch" data-b="exit">✖ Keluar</button></div></div>';
 $('bl-tray').innerHTML='';$('bl-tray').className='bl-tray';$('bl-msg').innerHTML='<span>Pilih aturan &amp; mode, lalu mulai</span>';$('bl-bot').innerHTML='';
 drawGame(0);
}
/* ================= MENU PAPAN & STIK (beli dengan koin; semua transaksi lewat SQL di server) ================= */
let SH=null;
const shopErr=m=>/NO_COINS/.test(m)?'Koin tidak cukup.':/ALREADY_OWNED/.test(m)?'Kamu sudah memilikinya.':/NOT_LOGGED_IN|NO_LOGIN/.test(m)?'Masuk dengan akun Google dulu.':
 /NOT_OWNED/.test(m)?'Kamu belum memiliki ini.':/bil_|PGRST202|Could not find|schema cache|NO_SB/.test(m)?'Toko belum aktif di server. Jalankan supabase-walliard-shop.sql.':'Gagal terhubung ke server, coba lagi.';
async function openShop(){
 SH={k:'b',sel:eqId('b'),ask:0,busy:0,msg:svGet()?'':'Memuat toko…'};drawShop();
 const ok=await svRefresh();if(!SH)return;
 SH.msg=ok?'':shopErr(SVERR);SH.sel=eqId(SH.k);drawShop();
}
function closeShop(){const d=root&&root.querySelector('.bl-shop');if(d)d.remove();SH=null;useBoard();if(!G)hubUI()}
function drawShop(){
 if(!SH)return;
 let d=root.querySelector('.bl-shop');if(!d){d=document.createElement('div');d.className='bl-dl bl-shop';root.appendChild(d)}
 const k=SH.k,l=LIST(k),it=item(k,SH.sel),g=acct(),coins=g?g.coins:0,have=owns(k,it.id),on=eqId(k)===it.id,p=pr(k,it),sv=svGet();
 let act;
 if(SH.busy)act='<button class="bl-bt2 off" disabled>⏳ Memproses…</button>';
 else if(on)act='<button class="bl-bt2 off" disabled>✅ Sedang dipakai</button>';
 else if(have)act='<button class="bl-bt2" data-b="shu">Pakai</button>';
 else if(!g||!myUid())act='<button class="bl-bt2 off" disabled>🔐 Masuk Google dulu</button>';
 else if(!sv)act='<button class="bl-bt2 off" disabled>⚠️ Toko belum bisa dimuat</button>';
 else if(coins<p)act='<button class="bl-bt2 off" disabled>Koin kurang · butuh '+rp(p-coins)+' lagi</button>';
 else if(SH.ask)act='<div class="bl-ask">Beli <b>'+esc(it.n)+'</b> seharga <b>'+rp(p)+'</b>?<br><small>Saldo jadi '+rp(coins-p)+'</small></div><div class="bl-sh2"><button class="bl-bt2" data-b="shy">✅ Ya, beli</button><button class="bl-bt2 sec" data-b="shn">Batal</button></div>';
 else act='<button class="bl-bt2 buy" data-b="shb">🛒 Beli '+rp(p)+'</button>';
 const cards=l.map(x=>{const h=owns(k,x.id),e=eqId(k)===x.id,px=pr(k,x);
  return '<button class="bl-si'+(x.id===it.id?' on':'')+'" data-b="shs" data-v="'+x.id+'"><img src="'+x.src+'" alt=""><span class="t">'+esc(x.n)+'</span><span class="pr'+(h?' ok':'')+'">'+(e?'⭐ Dipakai':h?(px?'✓ Dimiliki':'Bawaan'):'🔒 '+rp(px))+'</span></button>'}).join('');
 d.innerHTML='<div class="bl-dc"><div class="bl-sh-top"><h3>🎨 Papan &amp; Stik</h3><span class="bl-sh-coin">'+(g?rp(coins):'🪙 —')+'</span></div>'+
  '<div class="bl-sh-tabs"><button class="bl-ch'+(k==='b'?' on':'')+'" data-b="sht" data-v="b">🎱 Papan</button><button class="bl-ch'+(k==='c'?' on':'')+'" data-b="sht" data-v="c">🏑 Stik</button></div>'+
  '<div class="bl-sp'+(k==='c'?' cue':'')+'"><img src="'+it.src+'" alt="'+esc(it.n)+'"></div>'+
  '<div class="bl-sn"><b>'+esc(it.n)+'</b><br><small>'+esc(it.d)+'</small></div>'+
  '<div class="bl-sg">'+cards+'</div>'+
  (SH.msg?'<div class="bl-sm">'+esc(SH.msg)+'</div>':'')+
  '<div class="bl-sa">'+act+'</div>'+
  '<p class="bl-sf">Pembelian diproses di server &amp; tersimpan di akun Googlemu. Saat main online, temanmu melihat stik pilihanmu.</p>'+
  '<div class="bl-db"><button data-b="shx">Tutup</button></div></div>';
}
async function shopAct(buying){
 const k=SH.k,it=item(k,SH.sel);
 SH.busy=1;SH.ask=0;SH.msg='';drawShop();
 try{
  if(buying){
   try{await GCH.sync()}catch(e){}                       /* kirim dulu koin yang belum tersimpan, supaya server memotong dari saldo terbaru */
   const r=await rpc('bil_buy',{p_kind:k,p_item:it.id});
   if(window.GCH&&GCH.adopt)GCH.adopt(r.coins,r.rev);
   const s=svGet();if(s){if(!s.own[k].includes(it.id))s.own[k].push(it.id);s.eq[k]=it.id;svSave()}
   SH.msg='✅ Berhasil dibeli & langsung dipakai!';
  }else{
   await rpc('bil_equip_set',{p_kind:k,p_item:it.id});
   const s=svGet();if(s){s.eq[k]=it.id;svSave()}
   SH.msg='✅ Dipakai.';
  }
  if(k==='b')useBoard();
  svRefresh().then(()=>{if(SH)drawShop()});
 }catch(e){SH.msg=shopErr(emsg(e));svRefresh().then(()=>{if(SH)drawShop()})}
 if(SH){SH.busy=0;drawShop()}
}
function shopDo(a,t){
 if(!SH||SH.busy)return;
 if(a==='sht'){SH.k=t.dataset.v==='c'?'c':'b';SH.sel=eqId(SH.k);SH.ask=0;SH.msg=''}
 else if(a==='shs'){SH.sel=t.dataset.v;SH.ask=0;SH.msg=''}
 else if(a==='shb'){SH.ask=1;SH.msg=''}
 else if(a==='shn'){SH.ask=0}
 else if(a==='shu'){shopAct(false);return}
 else if(a==='shy'){shopAct(!owns(SH.k,SH.sel));return}
 drawShop();
}
function startGame(){$('bl-hub').hidden=true;layout();newGame()}
function openBil(){
 if(!root)build();
 CFG=loadCfg();root.hidden=false;document.body.style.overflow='hidden';document.body.classList.add('lud-on','bl-on');
 useBoard();svRefresh();musOn();hubUI();
 requestAnimationFrame(()=>{layout();drawGame(0)});
 if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}
}
function closeBil(fromOG){
 TK++;botBusy=false;musOff();try{typeof menuMus==='function'&&menuMus()}catch(e){}
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 const wasOn=!!(G&&G.on);
 G=null;drag=null;if(root){root.hidden=true;root.classList.remove('bl-net');root.querySelectorAll('.bl-dl').forEach(d=>d.remove())}
 document.body.style.overflow='';document.body.classList.remove('lud-on','bl-on');
 if(raf){cancelAnimationFrame(raf);raf=0}
 try{window.gmUI&&window.gmUI()}catch(e){}
 if(!fromOG&&(wasOn||(window.OGX&&OGX.on))){try{OGX.exit()}catch(e){}}
}

/* ================= PASANG DOM & EVENT ================= */
function build(){
 loadArt();root=document.createElement('div');root.id='bl';root.hidden=true;
 root.innerHTML='<div class="bl-top"><button class="bl-ib" data-b="menu" aria-label="Menu">☰</button><div class="bl-msg" id="bl-msg"></div><button class="bl-ib" data-b="help" aria-label="Cara main">❔</button></div>'+
  '<div class="bl-tray" id="bl-tray"></div><div class="bl-stage" id="bl-stage"><canvas id="bl-cv"></canvas></div><div class="bl-bot" id="bl-bot"></div>'+
  '<div class="bl-chatrow" id="bl-chatrow"></div><div class="bl-soc" id="bl-soc"><div class="bl-sv" id="bl-soc-v"></div><div class="bl-sc" id="bl-soc-c"></div></div>'+
  '<div class="bl-hub" id="bl-hub" hidden></div>';
 document.body.appendChild(root);
 cv=$('bl-cv');cx=cv.getContext('2d');stage=$('bl-stage');
 root.addEventListener('click',onClick);
 cv.addEventListener('pointerdown',pDown);cv.addEventListener('pointermove',pMove);
 cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pCancel);
 root.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('[data-b="al"],[data-b="ar"]');if(!b||!G||G.phase!=='aim'||!ctl()||G.stk)return;
  const dir=b.dataset.b==='al'?-1:1,st=()=>{if(G&&G.phase==='aim'&&ctl()){G.angle+=dir*.0075;netAim()}};st();clearInterval(rep);rep=setInterval(st,45)});
 const stopRep=()=>clearInterval(rep);window.addEventListener('pointerup',stopRep);window.addEventListener('pointercancel',stopRep);
 let rz=0;const rs=()=>{clearTimeout(rz);rz=setTimeout(layout,120)};window.addEventListener('resize',rs);window.addEventListener('orientationchange',rs);
 if(window.ResizeObserver)new ResizeObserver(rs).observe(stage);
}
function ptr(e){
 const r=cv.getBoundingClientRect(),sx=e.clientX-r.left-r.width/2,sy=e.clientY-r.top-r.height/2;
 const lx=V.rot?-sy:sx,ly=V.rot?sx:sy;
 return{x:lx/V.s+IW/2-ML,y:ly/V.s+IH/2-MT};
}
/* area "pegangan" = badan stik di belakang bola putih (toleransi lebar supaya mudah disentuh jari) */
function inGrip(p,cue){
 const dx=Math.cos(G.angle),dy=Math.sin(G.angle),rx=p.x-cue.x,ry=p.y-cue.y;
 const al=-(rx*dx+ry*dy),pe=Math.abs(rx*dy-ry*dx),tol=Math.max(52,36/V.s);
 return al>R*.8&&al<STKL+R+130&&pe<tol;
}
const pullMax=()=>Math.max(150,95/V.s);
function netAim(force){
 if(!G||!G.on||!ctl()||!window.OGX||!OGX.net)return;
 const t=performance.now();if(!force&&t-nT<70)return;nT=t;
 try{OGX.net({k:'a',a:+G.angle.toFixed(3),p:+G.pull.toFixed(3)})}catch(e){}
}
function netCue(){
 if(!G||!G.on||!ctl()||!window.OGX||!OGX.net)return;
 const t=performance.now();if(t-nT<70)return;nT=t;const c=ball(0);
 try{OGX.net({k:'c',x:+c.x.toFixed(1),y:+c.y.toFixed(1)})}catch(e){}
}
function pDown(e){
 if(!G||!ctl()||G.stk)return;const p=ptr(e),cue=ball(0);
 try{cv.setPointerCapture(e.pointerId)}catch(x){}
 if(G.phase==='aim'){
  if(inGrip(p,cue)){drag={m:'pull',sx:p.x,sy:p.y,id:e.pointerId};G.pull=0;pv(0)}
  else{drag={m:'aim',id:e.pointerId};aimAt(p)}
 }else if(G.phase==='place'){drag={m:'place',sx:p.x,sy:p.y,cx:cue.x,cy:cue.y,id:e.pointerId}}
}
function pMove(e){
 if(!drag||!G||!ctl()||(drag.id!=null&&e.pointerId!==drag.id))return;const p=ptr(e);
 if(drag.m==='aim'&&G.phase==='aim')aimAt(p);
 else if(drag.m==='pull'&&G.phase==='aim'){
  const dx=Math.cos(G.angle),dy=Math.sin(G.angle),back=-((p.x-drag.sx)*dx+(p.y-drag.sy)*dy);
  G.pull=Math.max(0,Math.min(1,back/pullMax()));pv(G.pull);netAim();
 }else if(drag.m==='place'&&G.phase==='place'){
  const cue=ball(0),xm=G.brk?HEAD:TW-R;
  const x=Math.max(R,Math.min(xm,drag.cx+p.x-drag.sx)),y=Math.max(R,Math.min(TH-R,drag.cy+p.y-drag.sy));
  if(freeAt(x,y,0)){cue.x=x;cue.y=y}
  else if(freeAt(x,cue.y,0))cue.x=x;else if(freeAt(cue.x,y,0))cue.y=y;
  netCue();
 }
}
function pUp(e){
 const d=drag;drag=null;if(!d||!G)return;
 if(d.m==='pull'&&G.phase==='aim'&&ctl()){
  const p=G.pull;
  if(p>=MINPULL){G.stk={from:p,a:G.angle,pw:p,t:0};G.pull=0;pv(0)}   /* LEPAS = pukul */
  else{G.pull=0;pv(0);netAim(true)}
 }else if(d.m==='aim')netAim(true);
 else if(d.m==='place')netCue();
}
function pCancel(){const d=drag;drag=null;if(d&&d.m==='pull'&&G){G.pull=0;pv(0);netAim(true)}}
function aimAt(p){const cue=ball(0);if(Math.hypot(p.x-cue.x,p.y-cue.y)>8){G.angle=Math.atan2(p.y-cue.y,p.x-cue.x);netAim()}}
function leaveOnline(){
  /* keluar di tengah game: tidak dapat hadiah (dibaca payout() di online-game.js) */
  try{if(G&&G.gid&&!G.over)localStorage.setItem('aw_left',JSON.stringify(G.gid))}catch(e){}
  try{OGX.exit()}catch(e){closeBil(true)}
}
function onClick(e){
 const t=e.target.closest&&e.target.closest('[data-b]');if(!t)return;const a=t.dataset.b;
 if(a==='var'){CFG.variant=t.dataset.v;saveCfg();hubUI()}
 else if(a==='mode'){CFG.mode=t.dataset.v;saveCfg();hubUI()}
 else if(a==='diff'){CFG.diff=+t.dataset.v;saveCfg();hubUI()}
 else if(a==='np'){CFG.np=+t.dataset.v;saveCfg();hubUI()}
 else if(a==='go'){
  try{typeof ac==='function'&&ac()}catch(x){}
  if(CFG.mode==='online'){
   saveCfg();
   if(window.OGAME&&OGAME.open)OGAME.open('bil');
   else dlg('<h3>🌐 Online belum aktif</h3><p>File <b>online-game.js</b> belum termuat. Muat ulang halaman lalu coba lagi.</p>',['OK']);
  }else startGame();
 }
 else if(a==='shop')openShop();
 else if(a==='shx')closeShop();
 else if(/^sh[tsbnuy]$/.test(a))shopDo(a,t);
 else if(a==='help')help();
 else if(a==='exit')closeBil();
 else if(a==='mu'){GMLL(g=>{g.toggle();t.textContent=g.label?g.label():'🎵 Musik';if(!g.muted())g.start()})}
 else if(a==='menu'){
  if(!G||G.over){if(G&&G.on)leaveOnline();else hubUI();return}
  if(G.on)dlg('<h3>☰ Menu</h3><p>Keluar dari ruang di tengah permainan? Kamu tidak mendapat hadiah koin.</p>',['Lanjut Main','Keluar Ruang']).then(x=>{if(x===1)leaveOnline()});
  else dlg('<h3>☰ Menu</h3><p>Permainan sedang berjalan.</p>',['Lanjut Main','Menu Utama','Keluar']).then(x=>{if(x===1)hubUI();else if(x===2)closeBil()});
 }
 else if(a==='put'){if(ctl()&&G.phase==='place'){G.phase='aim';G.note='';G.pull=0;aimDefault();ui();if(G.on)push(true)}}
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-bil]')){try{typeof ac==='function'&&ac()}catch(x){}openBil()}});

/* ================= ONLINE (kontrak online-game.js) ================= */
function snapOf(g){
 return{g:'bil',v:g.variant,pl:g.names.map((n,i)=>{const o={n};if(g.cues&&g.cues[i]&&g.cues[i]!=='nus'){o.c=g.cues[i];if(g.uids&&g.uids[i])o.u=g.uids[i]}return o}),t:g.cur,ph:g.phase,bih:g.bih?1:0,brk:g.brk?1:0,
  b:g.balls.map(o=>[o.n,+o.x.toFixed(1),+o.y.toFixed(1),o.out?1:0]),a:+(+g.angle).toFixed(3),
  note:g.note||'',over:g.over?1:0,win:g.win,wt:g.wt,why:g.why||'',gid:g.gid,sn:g.sn,sh:g.phase==='roll'?(g.sh||0):0};
}
const push=now=>{if(G&&G.on&&window.OGX&&OGX.push){try{OGX.push(snapOf(G),!!now)}catch(e){}}};
function fromState(st){
 const g=mkGame(st.v==='team'?'team':'nine',(st.pl||[]).map(p=>String((p&&p.n)||'Pemain').slice(0,14)));
 if(g.names.length<2)g.names=['Pemain 1','Pemain 2'];
 g.cues=(st.pl||[]).map(p=>cueId(p&&p.c));g.uids=(st.pl||[]).map(p=>String((p&&p.u)||'').slice(0,40));
 g.cur=Math.max(0,Math.min(g.names.length-1,st.t|0));
 g.phase=/^(aim|place|roll|over)$/.test(st.ph)?st.ph:'aim';
 g.bih=!!st.bih;g.brk=!!st.brk;
 g.balls=(st.b||[]).map(a=>({n:a[0]|0,x:+a[1]||0,y:+a[2]||0,vx:0,vy:0,out:!!a[3]}));
 g.angle=+st.a||0;g.note=String(st.note||'').slice(0,400);g.over=!!st.over;
 g.win=st.win==null?-1:st.win|0;g.wt=st.wt==null?-1:st.wt|0;g.why=String(st.why||'').slice(0,160);
 g.gid=String(st.gid||'');g.sn=st.sn|0;g.sh=st.sh||null;
 return g;
}
function doApply(st){
 const on=G.on,my=G.my,es=G.endShown;
 G=fromState(st);G.on=on;G.my=my;G.endShown=es;drag=null;FX=[];verifyCues();
 if(G.phase==='roll'&&!G.over)startRoll(st);
 botKey='';ui();
 if(G.over)finish();
}
function onNet(d,s){
 if(!G||!G.on||!d||s!==G.cur||G.cur===G.my)return;
 if(d.k==='a'&&G.phase==='aim'){G.angle=+d.a||0;G.pull=Math.max(0,Math.min(1,+d.p||0))}
 else if(d.k==='c'&&G.phase==='place'){const c=ball(0);if(c){c.x=Math.max(R,Math.min(TW-R,+d.x||c.x));c.y=Math.max(R,Math.min(TH-R,+d.y||c.y))}}
}
const freeArr=(b,x,y)=>b.every(a=>a[3]||a[0]===0||Math.hypot(a[1]-x,a[2]-y)>=2*R+.5);
function spotArr(b,x0,y0){
 if(freeArr(b,x0,y0))return{x:x0,y:y0};
 for(let r=8;r<400;r+=8)for(let a=0;a<12;a++){const x=x0+Math.cos(a*Math.PI/6)*r,y=y0+Math.sin(a*Math.PI/6)*r;if(x>R&&x<TW-R&&y>R&&y<TH-R&&freeArr(b,x,y))return{x,y}}
 return{x:x0,y:y0};
}
/* lewati giliran pemain yang diam/terputus: giliran pindah ke kursi berikutnya + bola di tangan */
function skipState(st){
 const s=Object.assign({},st),n=(st.pl||[]).length||2,b=(st.b||[]).map(a=>a.slice()),cue=b.find(a=>a[0]===0);
 const nm=((st.pl||[])[st.t|0]||{}).n||'Pemain';
 s.t=((st.t|0)+1)%n;s.ph='place';s.bih=1;s.sh=0;s.sn=(st.sn|0)+1;s.note='⏭ Giliran '+nm+' dilewati.';
 if(cue&&(cue[3]||st.brk)){const f=spotArr(b,HEAD,TH/2);cue[1]=f.x;cue[2]=f.y;cue[3]=0}
 s.b=b;return s;
}
function showOnline(st,seat){
 if(!root)build();
 CFG=loadCfg();TK++;botBusy=false;drag=null;FX=[];acc=0;
 root.hidden=false;root.classList.add('bl-net');document.body.style.overflow='hidden';document.body.classList.add('lud-on','bl-on');
 $('bl-hub').hidden=true;root.querySelectorAll('.bl-dl').forEach(d=>d.remove());
 musOn();
 useBoard();G=fromState(st);G.on=1;G.my=seat|0;botKey='';verifyCues();
 try{OGX.sub(onNet)}catch(e){}
 try{OGX.redock()}catch(e){}
 requestAnimationFrame(()=>{layout();drawGame(0)});
 if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}
 layout();
 if(G.phase==='roll'&&!G.over)startRoll(st);
 ui();
 if(G.over)finish();
}
const OG={
 init(pl){
  const v=(pl&&pl[0]&&pl[0].v)==='team'?'team':'nine';
  const names=(pl||[]).map(p=>String((p&&p.name)||'Pemain').slice(0,14));
  const g0=mkGame(v,names);g0.cues=(pl||[]).map(p=>cueId(p&&p.cu));g0.uids=(pl||[]).map(p=>String((p&&p.u)||'').slice(0,40));
  return snapOf(g0);
 },
 show:showOnline,
 apply(st){
  if(!G||!G.on||!st)return;
  /* penonton masih menjalankan animasi tembakan: tunda hasil resmi sampai bola berhenti (maks. 3 dtk) agar bola tidak "loncat" */
  if(G.phase==='roll'&&G.spec&&st.ph!=='roll'&&moving()){G.pend=st;G.pendT=performance.now();return}
  doApply(st);
 },
 skip:skipState,
 stop(){closeBil(true)},
 /* baris tambahan di lobi ruang */
 info(pl){
  const v=(pl&&pl[0]&&pl[0].v)==='team';
  if(!v)return '🎱 <b>9-Ball</b> · '+(pl?pl.length:1)+' pemain bergiliran';
  const t=[0,1].map(k=>'<b style="color:'+TEAMC[k]+'">Tim '+TEAMN[k]+'</b>: '+((pl||[]).filter((p,i)=>i%2===k).map(p=>esc(p.name)).join(', ')||'—')).join('<br>');
  return '🏆 <b>Tim 8-Ball · 14 bola</b><br>'+t+'<br><small>Tim ditentukan urutan masuk ruang: kursi ganjil = Besar, genap = Kecil</small>';
 },
 /* tempat menempel chat & voice (di bawah meja, tidak menutupi papan) */
 dock(){
  if(!root||!G||!G.on)return null;
  return{v:$('bl-soc-v'),c:$('bl-soc-c'),p:$('bl-chatrow'),b:$('bl-soc')};
 }
};

window.BIL={open:openBil,close:closeBil,og:OG,variant:()=>(CFG||loadCfg()).variant,cue:()=>eqId('c'),
 _t:{get G(){return G},get CFG(){return CFG},setCfg:c=>{CFG=Object.assign(loadCfg(),c)},setG:g=>{G=g},mkGame,newGame,stepOnce,moving,resolve,planShot,fire,ball,lowest,targets,rack,respotN,snapOf,fromState,skipState,startRoll,doApply,TW,TH,R,ui:()=>{}}};
})();
