/* ===== CONGKLAWA — Congklak 3D (online & offline) =====
   Mode mandiri (overlay) seperti Ludo: 2 pemain, offline lawan Bot / 2 pemain 1 HP, dan online beda perangkat.
   Dipasang di index.html:
     <link rel="stylesheet" href="congklak.css">
     <script src="congklak.js"></script>
     tombol menu: <button data-cong="open" class="big gcard"><img src="logo-congklawa.webp"></button>
   Online memakai online-game.js (tabel rooms yang sama): window.CONG.og = {init,show,apply,skip,stop}.
   3D memakai CSS 3D (perspective + rotateX + translateZ) -> tanpa library, jalan offline/PWA.
   Skill: memakai kelas gacha (GCH) yang sama dengan Monopoli/Ludo; tabel skill Congklawa ada di DEF di bawah.

   PAPAN (indeks logis 0..15):  0-6 lubang pemain-0 | 7 lumbung pemain-0 | 8-14 lubang pemain-1 | 15 lumbung pemain-1
   Biji disebar berlawanan arah jarum jam (0→7→8→…→14→15→0), melewati lumbung lawan.
   Lubang seberang lubang i adalah 14-i.                                                                               */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const S_=n=>{try{if(typeof sfx==='function')sfx(n)}catch(e){}};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const CFGK='aw_cong_cfg',SVK='aw_cong_save';
const OX=()=>window.OGX&&window.OGX.on?window.OGX:null;
const okPh=u=>{u=String(u||'');return(/^https?:\/\//.test(u)&&u.length<=600)||(/^data:image\//.test(u)&&u.length<=3500)?u:''};
const cl=st=>Object.assign({},st,{b:st.b.slice(),pl:st.pl.map(p=>Object.assign({},p,{sk:Object.assign({},p.sk)})),log:(st.log||[]).slice()});

/* musik gamelan bersama (gamelan.js), sama seperti Ludo */
const GMLL=cb=>{if(window.GML)return cb(window.GML);let s=document.querySelector('script[data-gml]');if(!s){s=document.createElement('script');s.src='gamelan.js';s.dataset.gml='1';document.head.appendChild(s)}s.addEventListener('load',()=>{if(window.GML)cb(window.GML)})};
const musOn=()=>{if(!(root&&!root.hidden))return;GMLL(g=>{if(g.theme()!=='gamelan')return;try{typeof mtStop==='function'&&mtStop()}catch(e){}g.start()})},musOff=()=>{if(window.GML)GML.stop()};

/* ================= SKILL KELAS =================
   P = pasif (otomatis), A = aktif (tombol). cd = cooldown (giliran sendiri), max = batas pakai per game.
   Jenis pasif: cons stipend capPlus guard armor startPlus
   Jenis aktif: boost steal extra shield freeze snipe refill dbl                                                        */
const PD={
 cons:v=>`Biji terakhir jatuh di lubangmu yang kosong tapi lubang seberang kosong? Kamu tetap dapat +${v} biji ke lumbung.`,
 stipend:v=>`Tiap giliranmu dimulai, +${v} biji masuk lumbungmu.`,
 capPlus:v=>`Setiap kali menembak, dapat bonus +${v} biji.`,
 guard:v=>`Saat lawan menembak lubangmu, ${v} biji tetap tersisa (tidak ikut diambil).`,
 armor:v=>`${v}× per game: tembakan lawan ke lubangmu dibatalkan.`,
 startPlus:v=>`4× per game: saat mengambil biji untuk disebar, jumlahnya bertambah +${v} biji.`};
const AD={
 boost:v=>`Tambah +${v} biji langsung ke lumbungmu.`,
 steal:v=>`Rebut hingga ${v} biji dari lumbung lawan.`,
 extra:()=>`Setelah langkah berikutnya selesai, kamu main sekali lagi.`,
 shield:v=>`Semua lubangmu kebal tembak selama ${v} giliran lawan.`,
 freeze:()=>`Giliran lawan berikutnya hangus (kamu main lagi).`,
 snipe:v=>v>=99?`Pilih 1 lubang lawan: seluruh isinya pindah ke lumbungmu.`:`Pilih 1 lubang lawan: ambil hingga ${v} biji darinya ke lumbungmu.`,
 refill:v=>`Pilih 1 lubangmu yang kosong, isi dengan ${v} biji.`,
 dbl:v=>`Tembakan berikutnya mendapat bonus +${v} biji.`};
/* [id, emoji, nama kelas, pasif(nama,jenis,nilai), aktif(nama,jenis,nilai,cooldown,maks)] */
const TB=[
 ['warga','🧑','Warga Biasa',['Semangat Warga','cons',1],['Tabungan Darurat','boost',3,4,3]],
 ['pengemis','🙏','Pengemis',['Iba Hati','cons',2],['Minta Tumpangan','refill',3,5,3]],
 ['kkn','🎒','Mahasiswa KKN',['Uang Saku','stipend',1],['Proyek Desa','shield',2,6,2]],
 ['preman','🕶️','Preman',['Uang Keamanan','capPlus',1],['Palak','steal',4,5,3]],
 ['aktivis','📢','Aktivis',['Solidaritas','armor',1],['Mogok Massal','freeze',1,7,2]],
 ['buzzer','📱','Buzzer',['Endorse','startPlus',1],['Trending','extra',1,6,2]],
 ['pedagang','🛒','Pedagang',['Untung Dagang','capPlus',2],['Banting Harga','dbl',3,5,3]],
 ['buruh','💼','Buruh Kantoran',['Gaji Tetap','stipend',2],['Cuti Bersama','extra',1,7,2]],
 ['dpr','🏛️','DPR',['Tunjangan DPR','stipend',2],['Studi Banding','boost',8,6,3]],
 ['bgn','🍱','Kepala BGN',['Anggaran Dapur','startPlus',2],['Proyek Strategis','refill',5,6,3]],
 ['mbg','👨‍🍳','Pemilik Dapur MBG',['Pesanan Tak Sepi','stipend',2],['Pesanan Raksasa','boost',10,8,3]],
 ['gubernur','🗺️','Gubernur',['Otonomi Daerah','guard',2],['Dana Transfer','steal',6,6,3]],
 ['menteri','🗂️','Menteri',['Kebijakan Fiskal','capPlus',2],['Reshuffle','snipe',8,7,2]],
 ['jenderal','🎖️','Jenderal',['Komando Lapangan','guard',3],['Serangan Fajar','snipe',10,7,3]],
 ['konglomerat','💎','Konglomerat',['Kerajaan Bisnis','stipend',3],['Akuisisi','steal',8,7,3]],
 ['presiden','🇮🇩','Presiden',['Imunitas Negara','armor',2],['Nasionalisasi','snipe',99,10,2]],
 ['suara','🗳️','Suara Rakyat',['Kedaulatan Rakyat','guard',4],['Suara Rakyat','shield',3,8,3]],
 ['wapres','🎩','Wakil Presiden',['Pendamping Negara','startPlus',3],['Estafet Kuasa','extra',1,6,3]],
 ['ketuamk','⚖️','Ketua MK',['Putusan Final','armor',3],['Uji Materi','freeze',1,6,3]],
 ['elite','🌐','Elite Global',['Tatanan Dunia Baru','stipend',3],['Kuasa Global','snipe',99,6,4]]];
const DEF={};
TB.forEach(r=>{DEF[r[0]]={id:r[0],e:r[1],n:r[2],
 P:{name:r[3][0],t:r[3][1],v:r[3][2],desc:PD[r[3][1]](r[3][2])},
 A:{name:r[4][0],t:r[4][1],v:r[4][2],cd:r[4][3],max:r[4][4],desc:AD[r[4][1]](r[4][2])}}});
const DF=id=>DEF[id]||null;
const has=id=>!!DEF[id];
const gName=id=>{try{const c=window.GCH&&GCH.get(id);return c&&c.n?c.n:DEF[id].n}catch(e){return DEF[id]?DEF[id].n:''}};
const gEmo=id=>{try{const c=window.GCH&&GCH.get(id);return c&&c.e?c.e:DEF[id].e}catch(e){return DEF[id]?DEF[id].e:'✨'}};
const curCls=()=>{try{const c=window.GCH&&GCH.cur();return c&&has(c.id)?c.id:''}catch(e){return ''}};
const newSk=()=>({u:0,cd:0,sh:0,frz:0,xt:0,dbl:0,pu:0});

/* ================= ATURAN (murni, tanpa DOM — dipakai host, penerima online, dan Bot) ================= */
const row=(b,k)=>{let t=0;for(let j=0;j<7;j++)t+=b[k*8+j];return t};
function sweep(st){const b=st.b;for(let k=0;k<2;k++){b[k*8+7]+=row(b,k);for(let j=0;j<7;j++)b[k*8+j]=0}
 st.over=1;st.f='over';st.win=b[7]>b[15]?0:b[15]>b[7]?1:-1}
function checkOver(st){if(!st.over&&row(st.b,st.t)===0)sweep(st)}
/* st dimodifikasi. s = kursi yang jalan, h = lubang awal (indeks logis). Mengembalikan daftar event untuk animasi. */
function sim(st,s,h,noev){
 const ev=noev?null:[],P=x=>{if(ev)ev.push(x)};
 const b=st.b,me=st.pl[s],op=st.pl[1-s],md=DF(me.cls),od=DF(op.cls);
 const o0=s*8,store=o0+7,ostore=(1-s)*8+7;
 let n=b[h]|0;if(n<=0||h<o0||h>=o0+7)return ev||[];
 b[h]=0;let sp=0;if(md&&md.P.t==='startPlus'&&(me.sk.pu|0)<4){sp=md.P.v;me.sk.pu=(me.sk.pu|0)+1}n+=sp;P({k:'pick',i:h,n,x:sp});
 let i=h,safe=4000,ex=0;
 for(;;){
  while(n>0){i=(i+1)%16;if(i===ostore)continue;b[i]++;n--;P({k:'drop',i})}
  if(i===store){ex=1;P({k:'last',i});break}                       /* biji terakhir di lumbung sendiri: main lagi */
  if(b[i]>1){n=b[i];b[i]=0;P({k:'pick',i,n,x:0});if(--safe<0)break;continue}   /* jatuh di lubang berisi: ambil & lanjut */
  if(i>=o0&&i<o0+7){const o=14-i;                                     /* jatuh di lubang kosong milik sendiri */
   if(b[o]>0){
    if(op.sk.sh>0)P({k:'block',o,w:'sh'});
    else if(od&&od.P.t==='armor'&&(op.sk.pu|0)<od.P.v){op.sk.pu=(op.sk.pu|0)+1;P({k:'block',o,w:'ar'})}
    else{let take=b[o];if(od&&od.P.t==='guard')take=Math.max(0,take-od.P.v);
     if(take>0){let g=take+1;if(md&&md.P.t==='capPlus')g+=md.P.v;if(me.sk.dbl>0){g+=me.sk.dbl;me.sk.dbl=0}
      b[o]-=take;b[i]=0;b[store]+=g;P({k:'cap',i,o,n:take,g})}}
   }else if(md&&md.P.t==='cons'){b[store]+=md.P.v;P({k:'cons',v:md.P.v})}
  }
  break}
 let nt=ex?s:1-s;
 if(me.sk.xt>0&&!ex){me.sk.xt=0;ex=1;nt=s;P({k:'xt'})}
 if(nt!==s&&op.sk.frz>0){op.sk.frz=0;nt=s;P({k:'frz'})}
 if(nt!==s){
  if(op.sk.sh>0)op.sk.sh--;
  op.sk.cd=Math.max(0,op.sk.cd-1);
  if(od&&od.P.t==='stipend'){b[(1-s)*8+7]+=od.P.v;P({k:'stip',v:od.P.v,s:1-s})}}
 st.t=nt;st.f='pick';
 if(row(b,nt)===0||(st.mvn|0)>=300){sweep(st);P({k:'sweep'})}      /* pengaman: game tidak pernah menggantung */
 return ev||[]}
function skillState(st,s){const p=st.pl[s],d=p&&DF(p.cls);
 if(!d)return{ok:0,why:'Kelas ini belum punya skill Congklawa'};
 if(st.over||st.t!==s||st.f!=='pick')return{ok:0,why:'Skill dipakai saat giliranmu, sebelum memilih lubang'};
 if(p.sk.cd>0)return{ok:0,why:'Cooldown: '+p.sk.cd+' giliranmu lagi'};
 if(p.sk.u>=d.A.max)return{ok:0,why:'Skill sudah dipakai '+d.A.max+'× di game ini'};
 return{ok:1,d}}
function useSkill(st,s,tgt){
 const c=skillState(st,s);if(!c.ok)return c;
 const A=c.d.A,p=st.pl[s],q=st.pl[1-s],b=st.b,store=s*8+7,os=(1-s)*8+7;let msg='';
 switch(A.t){
  case 'boost':b[store]+=A.v;msg='+'+A.v+' biji ke lumbung';break;
  case 'steal':{const x=Math.min(A.v,b[os]);if(x<=0)return{ok:0,why:'Lumbung lawan masih kosong'};b[os]-=x;b[store]+=x;msg='merebut '+x+' biji dari lumbung lawan';break}
  case 'extra':p.sk.xt=1;msg='langkah berikutnya diikuti giliran tambahan';break;
  case 'shield':p.sk.sh=A.v;msg='semua lubang kebal tembak '+A.v+' giliran lawan';break;
  case 'freeze':q.sk.frz=1;msg='giliran '+q.n+' berikutnya hangus';break;
  case 'dbl':p.sk.dbl=A.v;msg='tembakan berikutnya +'+A.v+' biji';break;
  case 'snipe':{if(tgt==null)return{ok:0,need:'snipe'};
   if(!(tgt>=(1-s)*8&&tgt<(1-s)*8+7)||b[tgt]<=0)return{ok:0,why:'Pilih lubang lawan yang berisi'};
   const x=Math.min(A.v,b[tgt]);b[tgt]-=x;b[store]+=x;msg='merebut '+x+' biji dari lubang lawan';break}
  case 'refill':{if(tgt==null)return{ok:0,need:'refill'};
   if(!(tgt>=s*8&&tgt<s*8+7)||b[tgt]>0)return{ok:0,why:'Pilih lubangmu yang kosong'};b[tgt]+=A.v;msg='mengisi lubang dengan '+A.v+' biji';break}
  default:return{ok:0,why:'Skill tidak dikenal'}}
 p.sk.u++;p.sk.cd=A.cd+1;
 st.fx={id:Date.now().toString(36)+s+(st.mvn|0),s,e:c.d.e,n:A.name,t:msg};
 st.log=(st.log||[]).concat(p.n+': '+A.name+'! '+msg).slice(-5);
 checkOver(st);return{ok:1,msg}}
/* ringkasan 1 langkah untuk log/toast */
function sumLog(st,s,ev){const n=esc(st.pl[s].n);let t=n+' main',c=ev.find(e=>e.k==='cap');
 if(c)t=n+' menembak '+c.n+' biji! 💥';else if(ev.find(e=>e.k==='last'))t=n+' berhenti di lumbung → main lagi!';
 else if(ev.find(e=>e.k==='block'))t=n+': tembakan diblokir 🛡️';else if(ev.find(e=>e.k==='frz'))t=n+' main lagi (lawan hangus)';
 return t}

/* ---------- Bot ---------- */
const evalSt=(st,me)=>{const b=st.b,o=1-me;
 if(st.over)return(b[me*8+7]-b[o*8+7])*4+(st.win===me?500:st.win===-1?0:-500);
 return(b[me*8+7]-b[o*8+7])*4+(row(b,me)-row(b,o))*.6};
function search(st,d,me){if(st.over||d<=0)return evalSt(st,me);
 const s=st.t;let best=s===me?-1e9:1e9,any=0;
 for(let j=0;j<7;j++){const h=s*8+j;if(st.b[h]<=0)continue;any=1;
  const c=cl(st);sim(c,s,h,true);const v=search(c,d-1,me)+(c.t===s&&s===me?5:0);
  if(s===me){if(v>best)best=v}else if(v<best)best=v}
 return any?best:evalSt(st,me)}
function botPick(st,diff){const s=st.t,mv=[];for(let j=0;j<7;j++)if(st.b[s*8+j]>0)mv.push(s*8+j);
 if(!mv.length)return -1;
 if(diff==='easy'&&Math.random()<.45)return mv[Math.random()*mv.length|0];
 const depth=diff==='easy'?1:diff==='hard'?5:3;let bh=mv[0],bv=-1e9;
 for(const h of mv){const c=cl(st);sim(c,s,h,true);const v=search(c,depth-1,s)+(c.t===s?6:0)+Math.random()*.4;if(v>bv){bv=v;bh=h}}
 return bh}

/* ================= STATE ================= */
const mkPl=(p,k)=>({n:String(p.n||p.name||'Pemain '+(k+1)).slice(0,12),tok:Number.isInteger(p.tok)&&p.tok>=0&&p.tok<8?p.tok:-1,ph:okPh(p.ph),cls:has(p.cls)?p.cls:'',bot:p.bot?1:0,sk:newSk()});
/* Pemain yang jalan duluan punya keuntungan besar (bisa menyambung giliran dari lubang ke-7 biji). Hasil uji simulasi:
   pemain kedua diberi KOMI 8 biji di lumbung supaya peluang menang seimbang. Siapa yang jalan duluan diundi. */
const KOMI=8;
const newGame=pls=>{const f=Math.random()<.5?0:1,b=[7,7,7,7,7,7,7,0,7,7,7,7,7,7,7,0];b[(1-f)*8+7]=KOMI;
 return{g:'cong',gid:'cg'+Math.random().toString(36).slice(2,8),t:f,f:'pick',over:0,win:-1,
 b,pl:pls.slice(0,2).map(mkPl),log:['Selamat bermain Congklawa! 🐚'],mv:null,mvn:0,fx:null,first:f}};
function san(st){const o=cl(st);
 o.g='cong';o.t=st.t===1?1:0;o.f=st.f==='sow'?'sow':st.over?'over':'pick';o.over=st.over?1:0;o.win=Number.isInteger(st.win)?st.win:-1;
 o.b=Array.from({length:16},(_,i)=>Math.max(0,Math.min(999,st.b&&st.b[i]|0)));
 o.pl=(st.pl||[]).slice(0,2).map((p,k)=>{const q=mkPl(p,k);const s=p.sk||{};q.sk={u:s.u|0,cd:s.cd|0,sh:s.sh|0,frz:s.frz|0,xt:s.xt|0,dbl:s.dbl|0,pu:s.pu|0};return q});
 while(o.pl.length<2)o.pl.push(mkPl({n:'Bot',bot:1},o.pl.length));
 o.mvn=st.mvn|0;o.mv=st.mv&&typeof st.mv==='object'?{n:st.mv.n|0,s:st.mv.s===1?1:0,h:st.mv.h|0}:null;o.fx=st.fx||null;o.log=(st.log||[]).slice(-5).map(x=>String(x).slice(0,120));
 return o}
const snap=st=>{const o={g:'cong',gid:st.gid||'',t:st.t,f:st.f,b:st.b.slice(),
 pl:st.pl.map(p=>({n:p.n,tok:p.tok,ph:p.ph,cls:p.cls,bot:p.bot?1:0,sk:Object.assign({},p.sk)})),
 log:(st.log||[]).slice(-5),over:st.over?1:0,mv:st.mv||null,mvn:st.mvn|0,fx:st.fx||null};
 if(st.over)o.win=st.win;return o};

/* ================= TAMPILAN 3D ================= */
let root=null,plane=null,t3=null,L=null,CFG=null,TK=0,GEO=null,MT=0,PT=0;
const HE={},ST={};                         /* elemen lubang & lumbung per indeks logis */
const rel=i=>(i-8*L.view+16)%16;           /* indeks logis -> indeks relatif tampilan (0-6 lubangku, 7 lumbungku, 8-14 lawan, 15 lumbung lawan) */
const isStore=i=>i===7||i===15;
const U={pad:.5,p:1.25,pw:2,sh:1.6,gap:.25};

/* ---------- GAMBAR PAPAN (papan-congklak.png) ----------
   Gambar asli (latar putih, mendatar) dipotong, latar putihnya dibuat transparan, lalu diputar untuk HP tegak.
   Semua angka posisi di bawah ini dalam piksel gambar ASLI berukuran acuan ref (2215x1660); otomatis diskalakan
   bila gambarmu beda ukuran asal perbandingannya sama. Kalau lubang di layar terlihat geser, ubah angka di sini:
     x0,y0,w,h = bagian gambar yang dipakai | hd = garis tengah 1 lubang | hx0,hp = x lubang pertama & jarak antar lubang
     rt,rb = y baris atas & bawah | sl,sr = pusat lumbung kiri (gajah) & kanan (badak) | sd = garis tengah lumbung */
const ART='papan-congklak.png';
const AR={ref:[2320,755],x0:0,y0:0,w:2320,h:755,hd:130,hx0:710,hp:151,rt:269,rb:465,sl:[432,369],sr:[1894,369],sd:260};
let BI=null;                                   /* BI.ok=1 bila gambar berhasil dimuat & diproses; kalau gagal, papan kayu bawaan dipakai */
const IMGON=()=>!!(BI&&BI.ok);
const TL=o=>IMGON()?(o==='v'?22:32):(o==='v'?30:40);
function loadArt(){
 if(BI)return;BI={ok:0};
 const im=new Image();
 im.onerror=()=>{BI.ok=0};
 im.onload=()=>{try{
  const k=im.naturalWidth/AR.ref[0],sx=AR.x0*k,sy=AR.y0*k,sw=AR.w*k,sh=AR.h*k;
  const ow=Math.min(1600,Math.round(sw)),oh=Math.round(ow*sh/sw);
  const c=document.createElement('canvas');c.width=ow;c.height=oh;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,sx,sy,sw,sh,0,0,ow,oh);
  const d=g.getImageData(0,0,ow,oh),px=d.data,N=ow*oh,seen=new Uint8Array(N),st=new Int32Array(N);let sp=0;
  const white=i=>{const o=i*4;return Math.min(px[o],px[o+1],px[o+2])>232};
  const push=i=>{if(!seen[i]&&white(i)){seen[i]=1;st[sp++]=i}};
  /* hapus latar putih yang tersambung ke tepi gambar (putih di dalam gambar, mis. gading, tetap aman) */
  for(let x=0;x<ow;x++){push(x);push(N-ow+x)}
  for(let y=0;y<oh;y++){push(y*ow);push(y*ow+ow-1)}
  while(sp){const i=st[--sp],x=i%ow;px[i*4+3]=0;if(x>0)push(i-1);if(x<ow-1)push(i+1);if(i>=ow)push(i-ow);if(i<N-ow)push(i+ow)}
  /* haluskan tepi: piksel yang bersebelahan dengan latar dibuat semi-transparan menurut terangnya */
  for(let i=0;i<N;i++){if(seen[i])continue;const x=i%ow;
   if((x>0&&seen[i-1])||(x<ow-1&&seen[i+1])||(i>=ow&&seen[i-ow])||(i<N-ow&&seen[i+ow])){const o=i*4,m=Math.min(px[o],px[o+1],px[o+2]);px[o+3]=Math.max(0,Math.min(255,Math.round((236-m)/46*255)))}}
  g.putImageData(d,0,0);
  /* versi tegak: putar 90° searah jarum jam (gajah di atas, badak di bawah) */
  const r=document.createElement('canvas');r.width=oh;r.height=ow;const rg=r.getContext('2d');rg.translate(oh,0);rg.rotate(Math.PI/2);rg.drawImage(c,0,0);
  c.toBlob(b=>{BI.uh=URL.createObjectURL(b);r.toBlob(b2=>{BI.uv=URL.createObjectURL(b2);BI.ok=1;
   if(root&&!root.hidden){fit();if(L){paint();ui()}}},'image/png')},'image/png')
 }catch(e){BI.ok=0}};
 im.src=ART}
/* pasang gambar papan sesuai arah (tegak/mendatar) */
function applyArt(){
 if(!root||!t3)return;const on=IMGON();root.classList.toggle('img',on);
 let a=t3.querySelector('.cg-art');
 if(!on){if(a)a.remove();return}
 if(!a){a=document.createElement('img');a.className='cg-art';a.alt='';a.draggable=false;t3.insertBefore(a,t3.firstChild)}
 const u=GEO&&GEO.o==='h'?BI.uh:BI.uv;if(a.getAttribute('src')!==u)a.src=u}
function geomImg(o,hs){
 const k=hs/AR.hd,C={},S={};
 const T=(x,y)=>{x-=AR.x0;y-=AR.y0;return o==='v'?{x:(AR.h-y)*k,y:x*k}:{x:x*k,y:y*k}};
 for(let j=0;j<7;j++){C[j]=T(AR.hx0+AR.hp*j,AR.rb);C[8+j]=T(AR.hx0+AR.hp*(6-j),AR.rt)}
 const st=c=>{const p=T(c[0],c[1]),d=AR.sd*k;return{x:p.x-d/2,y:p.y-d/2,w:d,h:d}};
 S[7]=st(AR.sr);S[15]=st(AR.sl);
 return{o,hs,img:1,W:(o==='v'?AR.h:AR.w)*k,H:(o==='v'?AR.w:AR.h)*k,C,S}}

function build(){
 if(root)return;
 loadArt();root=document.createElement('div');root.id='cg';root.hidden=true;
 root.innerHTML='<div class="cg-top"><button class="cg-ib" data-c="menu" aria-label="Menu">🏠</button><div class="cg-msg" id="cg-msg"><span></span></div><button class="cg-ib" data-c="mu" aria-label="Musik">🔊</button></div>'+
  '<div class="cg-stage" id="cg-stage"></div><div class="cg-bot" id="cg-bot"></div>';
 document.body.appendChild(root);
 const st=document.createElement('div');st.id='cg-st';st.hidden=true;document.body.appendChild(st);
 const dl=document.createElement('div');dl.id='cg-dl';dl.hidden=true;document.body.appendChild(dl);
 root.addEventListener('click',onClick);st.addEventListener('click',onClick);
 st.addEventListener('input',e=>{const t=e.target;if(t.tagName==='INPUT'&&t.dataset.k){CFG[t.dataset.k]=t.value;saveCfg()}});
 let rz=0;const re=()=>{clearTimeout(rz);rz=setTimeout(()=>{fit()},60)};
 window.addEventListener('resize',re);window.addEventListener('orientationchange',re);
 if(window.ResizeObserver)new ResizeObserver(re).observe($('cg-stage'));
 buildBoard()}
function buildBoard(){
 const sg=$('cg-stage');sg.innerHTML='';
 plane=document.createElement('div');plane.className='cg-plane';
 const cols=['#6b3d10','#5e340d','#522d0b','#46270a','#3a2008'];
 let h='<div class="cg-shadow"></div>'+cols.map((c,k)=>'<div class="cg-lay" style="background:'+c+';transform:translateZ(-'+((k+1)*3.4)+'px)"></div>').join('')+'<div class="cg-top3d" id="cg-t3">';
 for(let i=0;i<16;i++){
  if(isStore(i))h+='<div class="cg-st" data-i="'+i+'" id="cgS'+i+'"><div class="cg-bg"></div><div class="cg-sa"></div><div class="cg-pl"><div class="cg-av"></div><div class="cg-nm"></div></div><div class="cg-ct">0</div></div>';
  else h+='<div class="cg-h" data-i="'+i+'" id="cgH'+i+'"><div class="cg-bg"></div><div class="cg-sa"></div><div class="cg-nb">7</div></div>'}
 h+='</div><div class="cg-hand" id="cg-hand" hidden></div><div class="cg-pop" id="cg-pop"></div>';
 plane.innerHTML=h;sg.appendChild(plane);
 t3=$('cg-t3');
 for(let i=0;i<16;i++){const e=$(isStore(i)?'cgS'+i:'cgH'+i);if(isStore(i))ST[i]=e;else HE[i]=e}
 /* gelembung efek skill ada di panggung (bukan di dalam bidang miring) agar tetap tegak */
 const pop=$('cg-pop');sg.appendChild(pop);const hd=$('cg-hand');t3.appendChild(hd)}

/* geometri papan dalam satuan hs (diameter lubang); portrait = papan tegak (panjang ke arah layar bawah), landscape = papan mendatar */
function dims(o){if(IMGON())return o==='v'?{W:AR.h/AR.hd,H:AR.w/AR.hd}:{W:AR.w/AR.hd,H:AR.h/AR.hd};const pad=U.pad,p=U.p,pw=U.pw,sh=U.sh,gap=U.gap;
 return o==='v'?{W:2*pad+1+pw,H:2*pad+2*sh+2*gap+6*p+1}:{W:2*pad+2*sh+2*gap+6*p+1,H:2*pad+1+pw}}
function geom(o,hs){if(IMGON())return geomImg(o,hs);const pad=U.pad*hs,p=U.p*hs,pw=U.pw*hs,sh=U.sh*hs,gap=U.gap*hs,d=dims(o),W=d.W*hs,H=d.H*hs,C={},S={};
 if(o==='v'){const cx0=pad+hs/2,cx1=cx0+pw,cy0=pad+sh+gap+hs/2;
  for(let j=0;j<7;j++){C[j]={x:cx0,y:cy0+j*p};C[8+j]={x:cx1,y:cy0+(6-j)*p}}
  S[7]={x:pad,y:H-pad-sh,w:W-2*pad,h:sh};S[15]={x:pad,y:pad,w:W-2*pad,h:sh}}
 else{const cx0=pad+sh+gap+hs/2,ry0=pad+hs/2,ry1=ry0+pw;
  for(let j=0;j<7;j++){C[j]={x:cx0+j*p,y:ry1};C[8+j]={x:cx0+(6-j)*p,y:ry0}}
  S[7]={x:W-pad-sh,y:pad,w:sh,h:H-2*pad};S[15]={x:pad,y:pad,w:sh,h:H-2*pad}}
 return{o,hs,W,H,C,S}}
function fit(){
 if(!root||root.hidden||!plane)return;
 const sg=$('cg-stage'),w=sg.clientWidth,h=sg.clientHeight;if(w<60||h<60)return;
 const onl=!!OX(),aw=Math.max(80,w-(onl?112:16));
 const best=o=>{const d=dims(o),t=TL(o)*Math.PI/180;return Math.min(aw*.88/d.W,h*.84/(d.H*Math.cos(t)+.3))};
 const o=best('v')>=best('h')?'v':'h',hs=Math.max(18,Math.floor(best(o)));
 const g=GEO=geom(o,hs),tilt=TL(o);g.tilt=tilt;applyArt();
 plane.style.width=g.W+'px';plane.style.height=g.H+'px';
 plane.style.setProperty('--hs',hs+'px');plane.style.setProperty('--sd',Math.round(hs*(g.img?0.3:0.25))+'px');plane.style.setProperty('--tilt',tilt+'deg');plane.style.setProperty('--rad',(hs*.9)+'px');
 plane.style.setProperty('--grain',o==='v'?'0deg':'90deg');
 place();reseed()}
function place(){
 if(!GEO||!L)return;const g=GEO,hs=g.hs;
 for(let i=0;i<16;i++){const r=rel(i);
  if(isStore(i)){const s=g.S[r===7?7:15],e=ST[i];
   e.style.cssText='left:'+s.x+'px;top:'+s.y+'px;width:'+s.w+'px;height:'+s.h+'px';
   const pl=e.querySelector('.cg-pl'),ct=e.querySelector('.cg-ct');
   if(g.img){pl.style.cssText='left:'+((s.w-.8*hs)/2)+'px;top:'+(.2*hs)+'px;width:'+(.8*hs)+'px';ct.style.cssText='left:'+((s.w-.95*hs)/2)+'px;top:'+(1.12*hs)+'px;width:'+(.95*hs)+'px;height:'+(.7*hs)+'px'}
   else if(g.o==='v'){pl.style.cssText='left:'+(.14*hs)+'px;top:'+(.12*hs)+'px';ct.style.cssText='right:'+(.14*hs)+'px;top:'+(.3*hs)+'px;width:'+(.95*hs)+'px;height:'+(.7*hs)+'px'}
   else{pl.style.cssText='left:'+((s.w-.96*hs)/2)+'px;top:'+(.12*hs)+'px';ct.style.cssText='left:'+((s.w-.95*hs)/2)+'px;bottom:'+(.14*hs)+'px;width:'+(.95*hs)+'px;height:'+(.7*hs)+'px'}}
  else{const c=g.C[r],e=HE[i];e.style.cssText='left:'+(c.x-hs/2)+'px;top:'+(c.y-hs/2)+'px;width:'+hs+'px;height:'+hs+'px'}}}
/* posisi biji tetap per nomor-urut (biji ke-k selalu di tempat yang sama) supaya tidak "bergoyang" saat jumlah berubah */
const frac=x=>x-Math.floor(x);
const kind=(i,k)=>{const m=(k*5+i*3)%14;return m<5?0:m<8?5:1+((m-8)%4)};   /* 0 cangkang, 5 kacang, 1-4 kelereng warna */
function seedXY(i,k){const hs=GEO.hs;
 if(isStore(i)){const s=GEO.S[rel(i)===7?7:15];if(GEO.img){const a=k*2.39996,r=s.w*(.1+.3*Math.sqrt(k/60));return{x:s.w/2+Math.cos(a)*r,y:s.h/2+Math.sin(a)*r}}return{x:s.w*.1+frac((k+1)*.6180339887)*s.w*.8,y:s.h*.1+frac((k+1)*.7548776662)*s.h*.8}}
 const a=k*2.39996,r=hs*.36/Math.sqrt(21)*Math.sqrt(k+.5)*1.02;return{x:hs/2+Math.cos(a)*r,y:hs/2+Math.sin(a)*r}}
const CAP=i=>isStore(i)?60:21;
function setSeeds(i,n){const sa=(isStore(i)?ST[i]:HE[i]).querySelector('.cg-sa'),want=Math.min(n,CAP(i));
 while(sa.children.length>want)sa.lastChild.remove();
 for(let k=sa.children.length;k<want;k++){const d=document.createElement('i');d.className='cg-sd k'+kind(i,k);const p=seedXY(i,k);d.style.left=p.x+'px';d.style.top=p.y+'px';sa.appendChild(d)}}
function reseed(){if(!GEO||!L)return;for(let i=0;i<16;i++){const sa=(isStore(i)?ST[i]:HE[i]).querySelector('.cg-sa');[...sa.children].forEach((d,k)=>{const p=seedXY(i,k);d.style.left=p.x+'px';d.style.top=p.y+'px'})}}
function paint(){
 if(!L||!GEO)return;const V=L.V;
 for(let i=0;i<16;i++){const n=V[i]|0;setSeeds(i,n);
  if(isStore(i)){const c=ST[i].querySelector('.cg-ct');if(c.textContent!==String(n)){c.textContent=n;c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump')}}
  else{const nb=HE[i].querySelector('.cg-nb');nb.textContent=n;nb.classList.toggle('z',n===0)}}}
/* foto pemain: foto (Google/unggahan) -> token karakter -> emoji */
function avInner(p){const fb=p.tok>=0?'<img src="tk'+p.tok+'.webp" alt="">':(p.bot?'🤖':(p.cls&&has(p.cls)?gEmo(p.cls):'🙂'));
 const ph=okPh(p.ph);return fb+(ph?'<img src="'+esc(ph)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':'')}
function setPlayers(){if(!L)return;
 for(let k=0;k<2;k++){const e=ST[7+8*k],p=L.st.pl[k];
  e.querySelector('.cg-av').innerHTML=avInner(p);e.querySelector('.cg-nm').textContent=(p.cls&&has(p.cls)?gEmo(p.cls)+' ':'')+p.n}}

/* ---------- pesan atas ---------- */
function msg(h){const m=$('cg-msg');if(m)m.innerHTML='<span>'+h+'</span>'}
function say(h,ms){if(!L)return;L.say=h;clearTimeout(MT);msg(h);MT=setTimeout(()=>{if(L){L.say='';ui()}},ms||2400)}
const mySeat=()=>L.mode==='online'?L.seat:(L.mode==='local'?L.st.t:0);
const isBotT=()=>L.st.pl[L.st.t].bot;
function mine(){if(!L||L.st.over)return false;const o=OX();
 if(L.mode==='online')return !!o&&(o.mine(L.st.t)||(isBotT()&&o.mine(0)));
 return !isBotT()}
function ui(){
 if(!L)return;const st=L.st;
 for(let k=0;k<2;k++)ST[7+8*k].classList.toggle('turn',!st.over&&st.t===k);
 for(const i in HE){const mn=Math.floor(+i/8)===L.view;HE[i].classList.toggle('mine',mn)}
 mark();
 if(!L.say){
  if(st.over)msg('🏁 <b>Permainan selesai</b>');
  else if(L.busy)msg(esc(st.pl[st.t].n)+' sedang menyebar biji…');
  else if(L.sel)msg('👆 '+(L.sel.t==='snipe'?'Ketuk <b>lubang lawan</b> yang mau direbut':'Ketuk <b>lubangmu yang kosong</b>'));
  else if(mine())msg('<b>Giliranmu!</b> '+(L.mode==='local'?esc(st.pl[st.t].n)+' · ':'')+'Ketuk salah satu lubang di sisimu');
  else if(isBotT())msg('🤖 Bot berpikir…');
  else msg('Menunggu <b>'+esc(st.pl[st.t].n)+'</b>…')}
 botUI()}
function mark(){if(!L)return;const st=L.st,can=mine()&&!L.busy&&st.f==='pick'&&!L.sel;
 for(const i in HE){const e=HE[i],idx=+i,own=Math.floor(idx/8)===st.t;
  e.classList.toggle('can',can&&own&&st.b[idx]>0&&Math.floor(idx/8)===mySeat());
  let t=0;if(L.sel&&mine()){const s=L.sel.s;t=L.sel.t==='snipe'?(Math.floor(idx/8)===1-s&&st.b[idx]>0):(Math.floor(idx/8)===s&&st.b[idx]===0)}
  e.classList.toggle('tgt',!!t)}}
function botUI(){const bar=$('cg-bot');if(!bar||!L)return;
 const s=mySeat(),p=L.st.pl[s],d=p&&DF(p.cls);let h='';
 if(d){const sk=p.sk,c=skillState(L.st,s),rem=d.A.max-sk.u,usable=mine()&&!L.busy&&c.ok;
  const sub=sk.u>=d.A.max?'habis':sk.cd>0?'cooldown '+sk.cd:'siap · sisa '+rem+'×';
  h+='<button class="cg-sk'+(L.sel?' on':'')+'" data-c="skill"'+(usable||L.sel?'':' disabled')+'><span style="font-size:24px">'+d.e+'</span><span>'+(L.sel?'Batal pilih':esc(d.A.name))+'<small>'+(L.sel?'ketuk lagi untuk batal':sub)+'</small></span></button>'}
 else h+='<div class="cg-hint">Belum ada skill untuk kelas ini. Tarik/pilih kelas lain lewat menu Kelas.</div>';
 h+='<button class="cg-ib" data-c="skinfo" aria-label="Info skill">ℹ️</button>';
 bar.innerHTML=h}
function popFx(fx){if(!fx)return;const e=$('cg-pop');if(!e)return;
 e.innerHTML='<i>'+esc(fx.e||'✨')+'</i><b>'+esc(fx.n||'Skill')+'</b><br>'+esc(fx.t||'');
 e.classList.remove('on');void e.offsetWidth;e.classList.add('on');S_('buy')}

/* ---------- animasi sebar biji ---------- */
function cpos(i){const r=rel(i);if(isStore(i)){const s=GEO.S[r===7?7:15];return{x:s.x+s.w/2,y:s.y+s.h/2}}return GEO.C[r]}
function fly(a,b,dur,lift,k){return new Promise(res=>{
 if(!GEO||!t3){res();return}
 const A=cpos(a),B=cpos(b),e=document.createElement('i');e.className='cg-fly k'+(k==null?0:k);t3.appendChild(e);
 const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,z=lift||70;
 let an;try{an=e.animate([{transform:'translate3d('+A.x+'px,'+A.y+'px,8px) scale(1)'},{transform:'translate3d('+mx+'px,'+my+'px,'+z+'px) scale(1.25)',offset:.5},{transform:'translate3d('+B.x+'px,'+B.y+'px,8px) scale(1)'}],{duration:dur,easing:'ease-in-out',fill:'forwards'})}catch(x){e.remove();res();return}
 an.onfinish=()=>{e.remove();res()};an.oncancel=()=>{e.remove();res()}})}
function hand(i,n){const e=$('cg-hand');if(!e||!GEO)return;
 if(n==null||n<=0){e.hidden=true;return}
 const p=cpos(i);e.hidden=false;e.textContent='✋ '+n;
 e.style.transform='translate3d('+p.x+'px,'+p.y+'px,34px) rotateX(-'+GEO.tilt+'deg) translate(-50%,-115%)'}
async function animateMove(pre,ev,post,s){
 const tk=TK;L.V=pre.b.slice();paint();
 const drops=ev.filter(e=>e.k==='drop').length,dd=drops>45?95:drops>28?135:drops>14?175:215;
 let hn=0,pos=-1;const store=s*8+7;
 for(const e of ev){if(tk!==TK||!L)return false;
  if(e.k==='pick'){L.V[e.i]=0;hn=e.n;pos=e.i;paint();hand(pos,hn);S_('dice');
   if(e.x)say('✨ +'+e.x+' biji tambahan dari skill!',1400);await sl(pos===undefined?200:260)}
  else if(e.k==='drop'){await fly(pos,e.i,dd,64,kind(pos,hn));if(tk!==TK||!L)return false;
   L.V[e.i]++;hn--;pos=e.i;paint();hand(pos,hn);S_(e.i===store||e.i===(1-s)*8+7?'coin':'step');await sl(18)}
  else if(e.k==='last'){hand(0,0);say('🎉 Berhenti di lumbung! Main lagi',1800);S_('coin');await sl(500)}
  else if(e.k==='cap'){hand(0,0);S_('takeover');
   HE[e.i].classList.add('hit');HE[e.o].classList.add('hit');say('💥 Tembak! +'+e.g+' biji ke lumbung',2200);
   const nf=Math.min(8,e.n+1),fs=[];for(let q=0;q<nf;q++){fs.push(fly(q%2?e.i:e.o,store,420,90,q%6));await sl(55)}
   await Promise.all(fs);L.V[e.o]-=e.n;L.V[e.i]=0;L.V[store]+=e.g;paint();HE[e.i].classList.remove('hit');HE[e.o].classList.remove('hit');await sl(250)}
  else if(e.k==='cons'){L.V[store]+=e.v;paint();say('🍀 Hiburan +'+e.v+' biji',1500);await sl(300)}
  else if(e.k==='block'){hand(0,0);S_('land');say(e.w==='sh'?'🛡️ Tembakan diblokir perisai!':'🛡️ Tembakan dibatalkan skill pasif!',2000);await sl(550)}
  else if(e.k==='xt'){say('✨ Giliran tambahan dari skill!',1600);await sl(350)}
  else if(e.k==='frz'){say('🧊 Giliran lawan hangus!',1600);await sl(350)}
  else if(e.k==='stip'){L.V[e.s*8+7]+=e.v;paint();await sl(120)}
  else if(e.k==='sweep'){hand(0,0);say('🏁 Biji sisa masuk ke lumbung pemiliknya',2200);S_('coin');await sl(400)}}
 hand(0,0);L.V=post.b.slice();paint();return true}

/* ================= JALANNYA GAME ================= */
const logPush=(st,t)=>{st.log=(st.log||[]).concat(t).slice(-5)};
async function doMove(h){
 if(!L||L.busy||L.st.over)return;L.busy=1;L.sel=null;const tk=TK;
 const pre=cl(L.st),s=pre.t,post=cl(L.st);post.mvn=(pre.mvn|0)+1;post.mv={n:post.mvn,s,h};
 const ev=sim(post,s,h);logPush(post,sumLog(post,s,ev));
 if(OX()){const sw=cl(pre);sw.f='sow';sw.mv=post.mv;OX().push(snap(sw),1)}
 ui();
 const ok=await animateMove(pre,ev,post,s);
 if(tk!==TK||!L||!ok)return;
 L.st=post;L.V=post.b.slice();L.busy=0;setPlayers();paint();
 if(OX())OX().push(snap(L.st),1);else save();
 await after(pre.t,ev)}
async function after(prevT,ev){
 if(!L)return;const st=L.st;ui();
 if(st.over){endGame();return}
 if(L.mode==='local'&&st.t!==L.view){await sl(650);if(!L)return;L.view=st.t;place();reseed();ui();say('📱 Oper HP ke <b>'+esc(st.pl[st.t].n)+'</b>',2200);return}
 if(L.mode==='bot'||(L.mode==='online'&&isBotT()&&OX()&&OX().mine(0)))botTurn()}
function botTurn(){if(!L)return;const tk=TK;
 setTimeout(()=>{if(tk!==TK||!L||L.busy||L.st.over||!isBotT())return;const h=botPick(L.st,L.diff||'mid');if(h<0)return;doMove(h)},800)}
function onHole(i){
 if(!L||L.busy||L.st.over||!mine())return;const st=L.st;
 if(L.sel){const s=L.sel.s,t=L.sel.t;
  const okT=t==='snipe'?(Math.floor(i/8)===1-s&&st.b[i]>0):(Math.floor(i/8)===s&&st.b[i]===0);
  if(!okT){say(t==='snipe'?'Pilih lubang lawan yang berisi biji':'Pilih lubangmu yang kosong',1600);return}
  applySkill(s,i);return}
 if(st.f!=='pick'||Math.floor(i/8)!==st.t||i%8>6)return;
 if(st.b[i]<=0){say('Lubang itu kosong. Pilih lubang yang ada bijinya',1600);return}
 if(L.mode!=='local'&&Math.floor(i/8)!==mySeat())return;
 S_('dice');doMove(i)}
async function onSkill(){
 if(!L||L.busy)return;if(L.sel){L.sel=null;ui();return}
 if(!mine())return;const s=mySeat(),c=skillState(L.st,s);
 if(!c.ok){say(c.why,2600);return}
 const A=c.d.A,sk=L.st.pl[s].sk;
 const a=await dlg('<h3>'+c.d.e+' '+esc(A.name)+'</h3><p>'+esc(A.desc)+'</p><p style="font-size:12px">Cooldown '+A.cd+' giliran · sisa pakai '+(A.max-sk.u)+'×</p>',['Batal','✨ Pakai Skill']);
 if(a!==1||!L||L.busy||!mine())return;
 if(A.t==='snipe'||A.t==='refill'){
  const ok=A.t==='snipe'?L.st.b.slice((1-s)*8,(1-s)*8+7).some(x=>x>0):L.st.b.slice(s*8,s*8+7).some(x=>x===0);
  if(!ok){say(A.t==='snipe'?'Semua lubang lawan kosong':'Tidak ada lubangmu yang kosong',2200);return}
  L.sel={t:A.t,s};ui();return}
 applySkill(s,null)}
function applySkill(s,tgt){
 const w=cl(L.st),r=useSkill(w,s,tgt);if(!r.ok){say(r.why||'Skill gagal',2200);return}
 L.sel=null;L.st=w;L.fxSeen=w.fx.id;L.V=w.b.slice();setPlayers();paint();popFx(w.fx);ui();
 if(OX())OX().push(snap(w),1);else save();
 if(w.over)endGame()}

/* ================= SIMPAN (offline) ================= */
const save=()=>{if(L&&L.mode!=='online'&&!L.st.over)LS(SVK,{mode:L.mode,diff:L.diff,st:L.st})};
const loadSave=()=>{const s=LS(SVK);return s&&s.st&&s.st.b&&s.st.b.length===16?s:null};

/* ================= LAYAR: menu, atur, bantuan, dialog ================= */
function dlg(html,btns,pri){if(pri==null)pri=btns.length-1;return new Promise(res=>{const d=$('cg-dl');d.hidden=false;
 d.innerHTML='<div class="cg-card">'+html+btns.map((b,i)=>'<button class="cg-btn'+(btns.length===1?'':i===pri?' go':' sec')+'" data-d="'+i+'">'+b+'</button>').join('')+'</div>';
 d.onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;d.hidden=true;d.onclick=null;res(+b.dataset.d)}})}
const dlgInfo=(html,btn)=>dlg(html,[btn||'OK']);
function stShow(h){const s=$('cg-st');s.hidden=false;s.innerHTML='<div class="cg-card">'+h+'</div>'}
const stHide=()=>{const s=$('cg-st');if(s)s.hidden=true};
const loadCfg=()=>Object.assign({mode:'bot',diff:'mid',n1:'',n2:'',c2:''},LS(CFGK)||{});
const saveCfg=()=>LS(CFGK,CFG);
const meInfo=()=>{try{return window.ONL&&ONL.me?ONL.me():null}catch(e){return null}};
function myPl(){const m=meInfo()||{};return{n:(CFG.n1||m.name||'Kamu').trim().slice(0,12)||'Kamu',tok:Number.isInteger(m.av)&&m.av>=0&&m.av<8?m.av:0,ph:m.ph||'',cls:curCls()}}
const pool=()=>TB.map(r=>r[0]);

function openHub(){
 build();CFG=CFG||loadCfg();TK++;L=null;
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 root.hidden=false;document.body.style.overflow='hidden';document.body.classList.add('lud-on','cg-on');root.classList.remove('onl');
 $('cg-msg').innerHTML='<span><b>CONGKLAWA</b> · congklak 3D</span>';$('cg-bot').innerHTML='';$('cg-stage').style.visibility='hidden';
 hubUI();musOn()}
function hubUI(){const sv=!!loadSave();
 stShow('<img class="cg-logo" src="logo-congklawa.webp" alt="Congklawa Online &amp; Offline">'+
 '<p>Sebar biji ke lubang-lubang papan kayu, “tembak” biji lawan, dan kumpulkan paling banyak di lumbungmu!</p>'+
 '<div class="cg-modes">'+
 '<button type="button" class="cg-mode" data-c="hoff"><i>🏠</i><span><b>Offline</b><small>'+(sv?'Ada permainan tersimpan · bisa dilanjutkan':'Lawan Bot atau 2 pemain di 1 HP')+'</small></span></button>'+
 '<button type="button" class="cg-mode on" data-c="hon"><i>🌐</i><span><b>Online</b><small>Main bareng teman beda perangkat · foto profilmu ikut tampil</small></span></button></div>'+
 '<button class="cg-btn sec" data-c="help">❔ Aturan Main</button><button class="cg-btn sec" data-c="exit">← Kembali ke Menu</button>')}
function setupUI(){
 const m=myPl(),bot=CFG.mode==='bot';
 if(!bot&&!CFG.c2)CFG.c2=pool()[Math.random()*pool().length|0];
 const mc=m.cls&&DF(m.cls);
 stShow('<img class="cg-logo sm" src="logo-congklawa.webp" alt="Congklawa"><h3>🏠 Offline</h3>'+
 '<div class="cg-seg"><button data-c="mode" data-v="bot" class="'+(bot?'on':'')+'">🤖 Lawan Bot</button><button data-c="mode" data-v="local" class="'+(!bot?'on':'')+'">👥 2 Pemain</button></div>'+
 (bot?'<div class="cg-lab">Kekuatan Bot</div><div class="cg-seg">'+[['easy','Mudah'],['mid','Sedang'],['hard','Sulit']].map(x=>'<button data-c="diff" data-v="'+x[0]+'" class="'+(CFG.diff===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>':'')+
 '<div class="cg-lab">Pemain 1</div><div class="cg-row"><div class="cg-av2">'+avInner(m)+'</div><input maxlength="12" data-k="n1" value="'+esc(CFG.n1||m.n)+'" placeholder="Nama"></div>'+
 '<div class="cg-skc">'+(mc?'<b>'+gEmo(m.cls)+' '+esc(gName(m.cls))+'</b><br>Pasif: '+esc(mc.P.name)+' · Aktif: '+esc(mc.A.name)+'<br><small>Ganti kelas lewat menu Kelas/Gacha di menu utama.</small>':'Belum ada kelas aktif, jadi main tanpa skill. Tarik gacha untuk dapat kelas.')+'</div>'+
 '<div class="cg-lab">Pemain 2</div><div class="cg-row"><div class="cg-av2">'+(bot?'🤖':'🙂')+'</div><input maxlength="12" data-k="n2" value="'+esc(CFG.n2)+'" placeholder="'+(bot?'Bot':'Pemain 2')+'"></div>'+
 (!bot?'<div class="cg-skc"><b>'+gEmo(CFG.c2)+' '+esc(gName(CFG.c2))+'</b> · Pasif: '+esc(DEF[CFG.c2].P.name)+' · Aktif: '+esc(DEF[CFG.c2].A.name)+'<button class="cg-btn sec" data-c="re2" style="margin-top:6px">🎲 Acak Kelas Pemain 2</button></div>':'<div class="cg-skc">Bot bermain tanpa skill.</div>')+
 (loadSave()?'<button class="cg-btn go" data-c="resume">⏯ Lanjutkan Permainan</button><button class="cg-btn sec" data-c="go">▶ Mulai Baru</button>':'<button class="cg-btn go" data-c="go">▶ Mulai Main</button>')+
 '<button class="cg-btn sec" data-c="hub">← Kembali</button>')}
function help(){return dlg('<h3>❔ Aturan Congklawa</h3><ol class="cg-rules">'+
 '<li>Tiap pemain punya <b>7 lubang</b> berisi 7 biji dan 1 <b>lumbung</b> besar (tempat menyimpan biji). Kamu memilih lubang di sisimu.</li>'+
 '<li>Ambil semua biji dari satu lubang, lalu <b>sebarkan satu-satu</b> berlawanan arah jarum jam: lubangmu → lumbungmu → lubang lawan. Lumbung lawan dilewati.</li>'+
 '<li>Biji terakhir jatuh di <b>lumbungmu</b> → kamu <b>main lagi</b>.</li>'+
 '<li>Biji terakhir jatuh di lubang yang <b>sudah berisi</b> → ambil semua isinya dan lanjut menyebar.</li>'+
 '<li>Biji terakhir jatuh di <b>lubangmu yang kosong</b> dan lubang di seberangnya berisi → kamu <b>menembak</b>: biji seberang + biji terakhirmu masuk lumbung.</li>'+
 '<li>Jatuh di lubang kosong milik lawan → giliran berpindah.</li>'+
 '<li>Yang jalan duluan diundi. Karena jalan duluan lebih untung, pemain kedua mendapat <b>bonus 8 biji</b> di lumbungnya sejak awal.</li>'+
 '<li>Game berakhir saat pemain yang giliran tidak punya biji lagi. Biji sisa masuk lumbung pemiliknya. <b>Lumbung terbanyak menang!</b></li>'+
 '<li><b>Skill kelas</b>: pasif jalan otomatis, aktif dipakai lewat tombol ungu di bawah <i>sebelum</i> memilih lubang. Ketuk ℹ️ untuk detailnya.</li></ol>',['Mengerti'])}
async function skillInfo(){
 if(!L)return;
 const card=(p,k)=>{const d=p&&DF(p.cls);if(!d)return '<div class="cg-skc"><b>'+esc(p.n)+'</b><br>Tanpa skill.</div>';const sk=p.sk;
  return '<div class="cg-skc"><b>'+d.e+' '+esc(p.n)+' · '+esc(gName(p.cls))+'</b><br>🟢 <b>'+esc(d.P.name)+'</b> (pasif): '+esc(d.P.desc)+'<br>🟣 <b>'+esc(d.A.name)+'</b> (aktif): '+esc(d.A.desc)+'<br><small>Cooldown '+d.A.cd+' giliran · sisa '+(d.A.max-sk.u)+'×'+(sk.cd>0?' · sedang cooldown '+sk.cd:'')+'</small></div>'};
 const s=mySeat();await dlg('<h3>✨ Skill</h3>'+card(L.st.pl[s],s)+card(L.st.pl[1-s],1-s),['Tutup'])}

/* ---------- mulai / selesai ---------- */
function startGame(resume){
 stHide();build();TK++;
 const sv=resume?loadSave():null;
 if(sv){L={mode:sv.mode,diff:sv.diff,st:san(sv.st),view:0,busy:0,sel:null,say:'',fxSeen:''};if(L.mode==='local')L.view=L.st.t}
 else{const a=myPl(),bot=CFG.mode==='bot';
  const b=bot?{n:(CFG.n2||'Bot').trim().slice(0,12),tok:-1,bot:1,cls:''}:{n:(CFG.n2||'Pemain 2').trim().slice(0,12),tok:1,cls:CFG.c2};
  LS(SVK,null);L={mode:CFG.mode,diff:CFG.diff,st:newGame([a,b]),view:0,busy:0,sel:null,say:'',fxSeen:''}}
 L.V=L.st.b.slice();enter();
 if(L.mode==='bot'&&isBotT())botTurn()}
function enter(){
 root.hidden=false;$('cg-stage').style.visibility='';document.body.style.overflow='hidden';document.body.classList.add('lud-on','cg-on');root.classList.toggle('onl',L.mode==='online');
 setPlayers();GEO=null;fit();place();reseed();paint();ui();musOn();
 requestAnimationFrame(()=>{fit();paint()})}
async function endGame(rm){
 if(!L||L.ended)return;L.ended=1;const st=L.st;hand(0,0);S_('win');try{typeof celebrate==='function'&&celebrate()}catch(e){}
 LS(SVK,null);
 const w=st.win,me=L.mode==='online'?L.seat:0;
 const sc=[st.b[7],st.b[15]];
 const rkHtml=[0,1].sort((a,b)=>sc[b]-sc[a]).map(k=>{const p=st.pl[k];return '<div class="cg-rk"><span>'+(w===k?'🥇':w===-1?'🤝':'🥈')+'</span><div class="cg-av2">'+avInner(p)+'</div><b>'+esc(p.n)+'</b><em>'+sc[k]+'</em></div>'}).join('');
 let rw='';
 if(L.mode==='bot'&&L.st.gid){const rank=w===0||w===-1?1:2;
  try{rw=window.GCH&&GCH.rankHtml?GCH.rankHtml({id:L.st.gid,rank}):''}catch(e){}
  try{window.AWD&&AWD.rec({id:L.st.gid,game:'cong',rank,n:2,online:0})}catch(e){}}
 const title=w===-1?'🤝 Seri!':(w===me&&L.mode!=='local'?'🏆 Kamu Menang!':(L.mode==='local'?'🏆 '+esc(st.pl[w].n)+' Menang!':'😅 '+esc(st.pl[w].n)+' Menang'));
 const a=await dlg('<h3>'+title+'</h3>'+rkHtml+rw,L.mode==='online'?['🌐 Keluar Ruang']:['🔁 Main Lagi','Menu Congklawa'],0);
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(L&&L.mode==='online'){if(OX())OX().exit();return}
 if(a===0){CFG.mode=L.mode;CFG.diff=L.diff||CFG.diff;saveCfg();startGame(false)}else openHub()}
function closeCong(){
 TK++;musOff();try{typeof menuMus==='function'&&menuMus()}catch(e){}L=null;
 if(root)root.hidden=true;stHide();const d=$('cg-dl');if(d){d.hidden=true;d.onclick=null}
 document.body.style.overflow='';document.body.classList.remove('lud-on','cg-on');
 try{window.gmUI&&window.gmUI()}catch(e){}}

/* ---------- klik ---------- */
function onClick(e){
 const h=e.target.closest&&e.target.closest('.cg-h');
 if(h&&root.contains(h)){onHole(+h.dataset.i);return}
 const t=e.target.closest&&e.target.closest('[data-c]');if(!t)return;const a=t.dataset.c;
 if(a==='mode'){CFG.mode=t.dataset.v;saveCfg();setupUI()}
 else if(a==='diff'){CFG.diff=t.dataset.v;saveCfg();setupUI()}
 else if(a==='re2'){CFG.c2=pool()[Math.random()*pool().length|0];saveCfg();setupUI()}
 else if(a==='hoff'){CFG=CFG||loadCfg();setupUI()}
 else if(a==='hub')hubUI();
 else if(a==='hon'){if(window.OGAME)OGAME.open('cong');else dlgInfo('<h3>Main Online belum siap</h3><p>File online-game.js belum dipasang.</p>')}
 else if(a==='help')help();
 else if(a==='exit')closeCong();
 else if(a==='go'){if(loadSave())dlg('<h3>Mulai baru?</h3><p>Permainan yang tersimpan akan dihapus.</p>',['Batal','Ya, Mulai Baru']).then(x=>{if(x===1){LS(SVK,null);startGame(false)}});else startGame(false)}
 else if(a==='resume')startGame(true);
 else if(a==='skill')onSkill();
 else if(a==='skinfo')skillInfo();
 else if(a==='mu'){GMLL(g=>{g.toggle();t.textContent=g.label();if(!g.muted())g.start()})}
 else if(a==='menu'){
  if(OX()){if(L&&!L.st.over)dlg('<h3>🌐 Keluar dari ruang?</h3><p>Kamu meninggalkan permainan online. Pemain lain bisa melewati giliranmu.</p>',['Lanjut Main','Ya, Keluar']).then(x=>{if(x===1&&OX())OX().exit()});else if(OX())OX().exit();return}
  if(!L||L.st.over){openHub();return}
  dlg('<h3>🏠 Keluar?</h3><p>Permainan tersimpan otomatis. Lanjutkan lewat menu Offline.</p>',['Lanjut Main','Ya, ke Menu']).then(x=>{if(x===1){save();openHub()}})}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-cong]')){try{typeof ac==='function'&&ac()}catch(x){}openHub()}});

/* ================= ONLINE (dipanggil online-game.js) ================= */
function ogInit(pls){
 pls=pls.slice(0,2).map(p=>({n:p.name,tok:p.av,ph:p.ph,cls:p.cls}));
 while(pls.length<2)pls.push({n:'Bot',tok:-1,bot:1});
 return newGame(pls)}
function ogShow(st,seat){
 build();TK++;Q.length=0;QB=0;CFG=CFG||loadCfg();stHide();
 const s=san(st);
 L={mode:'online',seat,view:seat,st:s,V:s.b.slice(),busy:0,sel:null,say:'',fxSeen:st.fx&&st.fx.id||'',diff:'mid'};
 let rep=null;
 if(s.f==='sow'&&s.mv){if(s.mv.s===seat)rep='mine';else{rep='theirs'}}
 enter();
 if(s.over){L.st=s;endGame(true);return}
 if(rep==='mine'){s.f='pick';setTimeout(()=>{if(L&&L.st.t===seat)doMove(s.mv.h)},500)}
 else if(rep==='theirs'){const sn=st;L.st.f='pick';L.st.mv=null;ogApply(sn)}
 else if(isBotT()&&OX()&&OX().mine(0))botTurn();
 else if(s.t===seat){say('🎲 Giliranmu!',2000);S_('buy')}}
const Q=[];let QB=0;
function ogApply(sn){Q.push(sn);if(Q.length>8)Q.splice(0,Q.length-8);drain()}
async function drain(){if(QB)return;QB=1;
 try{while(Q.length&&L){const sn=Q.shift();try{await proc(sn)}catch(e){try{console.warn('cong apply',e)}catch(x){}}}}
 finally{QB=0}}
function adopt(sn){
 if(!L)return;const oldT=L.st.t,s=san(sn);
 L.st=s;L.V=s.b.slice();L.busy=0;L.sel=null;setPlayers();paint();
 if(sn.fx&&sn.fx.id&&sn.fx.id!==L.fxSeen){L.fxSeen=sn.fx.id;popFx(sn.fx)}
 ui();
 if(s.over&&!L.ended){endGame(true);return}
 if(!s.over&&oldT!==s.t&&mine()){say('🎲 Giliranmu!',2000);S_('buy')}
 if(!s.over&&isBotT()&&OX()&&OX().mine(0))botTurn()}
async function proc(sn){
 const cur=L.st,mv=sn.mv;
 if(mv&&(mv.n|0)===(cur.mvn|0)+1&&mv.s===cur.t&&(cur.b[mv.h]|0)>0&&!L.busy){
  const pre=cl(cur),post=cl(cur);post.mvn=mv.n|0;post.mv={n:mv.n|0,s:mv.s,h:mv.h|0};
  const ev=sim(post,mv.s,mv.h);logPush(post,sumLog(post,mv.s,ev));
  L.busy=1;ui();const ok=await animateMove(pre,ev,post,mv.s);if(!L||!ok)return;
  L.busy=0;L.st=post;L.V=post.b.slice();setPlayers();paint();
  if(sn.f!=='sow'){adopt(sn);return}
  ui();if(post.over&&!L.ended)endGame(true);return}
 adopt(sn)}
function ogSkip(st){const s=cl(st);s.t=1-s.t;s.f='pick';s.fx=null;logPush(s,'⏭ Giliran '+esc(st.pl[st.t].n)+' dilewati (tidak aktif)');return s}
function ogStop(){TK++;Q.length=0;QB=0;closeCong()}

window.CONG={open:openHub,close:closeCong,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:ogStop},
 k:{sim,useSkill,botPick,newGame,san,snap,DEF,row,skillState}};
})();
