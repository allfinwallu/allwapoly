/* ===== ALLWAPOLY LUDO - SKILL KELAS (pasif + aktif) =====
   Dipasang SESUDAH ludo.js (dan gacha.js):
     <script src="ludo.js"></script>
     <script src="ludo-skill.js"></script>
   Kelas diambil dari gacha.js (GCH). Data skill Ludo ada di tabel DEF di bawah (kunci = id kelas),
   jadi semua angka bisa diubah di sini tanpa menyentuh gacha.js / skills.js (milik Monopoly).

   Status skill tiap pemain disimpan di p.sk = {u:terpakai, cd:cooldown aktif, pcd:cooldown pasif,
   fresh, miss, arm, frz, b:{sh,dice,xt}} -> ikut tersimpan (offline) & ikut terkirim ke semua pemain (online).

   JENIS SKILL AKTIF (t):  exit, exitAll, leap, capture, warp, shield, freeze, setDice, extraTurn, sendBack, reroll
   JENIS SKILL PASIF (t):  pity, exitOn5, luckyOut, reroll1, sixPlus, homeStretch, armor, armorCd, capCd        */
(function(){
'use strict';
const K=()=>window.LUDO&&window.LUDO.k;
const hx=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* ---------- DATA SKILL (v = nilai, cd = cooldown dalam giliran sendiri, max = batas pakai per game) ---------- */
const DEF={
 warga:{
  P:{name:'Semangat Warga',t:'pity',v:3,desc:'Gagal keluar markas 3 giliran beruntun → lemparan berikutnya pasti angka 6.'},
  A:{name:'Panggilan Darurat',t:'exit',v:1,cd:5,max:3,desc:'Langsung keluarkan 1 bidak dari markas tanpa perlu angka 6.'}},
 pengemis:{
  P:{name:'Iba Hati',t:'pity',v:2,desc:'Gagal keluar markas 2 giliran beruntun → lemparan berikutnya pasti angka 6.'},
  A:{name:'Minta Tumpangan',t:'leap',v:3,cd:5,max:3,desc:'Pilih 1 bidakmu, langsung maju 3 langkah (sebelum melempar dadu).'}},
 kkn:{
  P:{name:'Pos Aman',t:'homeStretch',v:6,desc:'Bidak di 6 petak terakhir sebelum jalur Home tidak bisa dimakan.'},
  A:{name:'Proyek Desa',t:'shield',v:2,cd:6,max:2,desc:'Semua bidakmu kebal dimakan selama 2 putaran giliran.'}},
 preman:{
  P:{name:'Uang Keamanan',t:'capCd',v:2,desc:'Tiap memakan bidak lawan, cooldown skill aktifmu berkurang 2 giliran.'},
  A:{name:'Terkam',t:'capture',v:12,cd:6,max:3,desc:'Satu bidakmu langsung melompat memakan bidak lawan terdekat di depannya (maks. 12 petak).'}},
 aktivis:{
  P:{name:'Solidaritas',t:'armor',v:1,desc:'1× per game: saat bidakmu akan dimakan, bidak itu selamat.'},
  A:{name:'Mogok Massal',t:'freeze',v:1,cd:7,max:2,desc:'Pemain giliran berikutnya hangus 1 giliran (tidak bisa melempar dadu).'}},
 buzzer:{
  P:{name:'Endorse',t:'reroll1',v:1,desc:'Dapat angka 1? Dadu otomatis dilempar ulang.'},
  A:{name:'Trending',t:'setDice',v:1,cd:5,max:3,desc:'Pilih sendiri angka dadu pada lemparanmu berikutnya (1–6).'}},
 pedagang:{
  P:{name:'Untung Dagang',t:'luckyOut',v:2,desc:'Bidak yang keluar dari markas langsung maju 2 langkah ekstra.'},
  A:{name:'Banting Harga',t:'reroll',v:1,cd:6,max:3,desc:'Setelah melempar dadu, buang hasilnya dan lempar ulang.'}},
 buruh:{
  P:{name:'Gaji Tetap',t:'exitOn5',v:1,desc:'Angka 5 juga bisa mengeluarkan bidak dari markas (selain angka 6).'},
  A:{name:'Cuti Bersama',t:'extraTurn',v:1,cd:8,max:2,desc:'Dapat lemparan bonus setelah gerakan di giliran ini.'}},
 dpr:{
  P:{name:'Kebal Hangus',t:'sixPlus',v:1,desc:'Tiga angka 6 beruntun tidak membuat gilirannya hangus.'},
  A:{name:'Studi Banding',t:'warp',v:1,cd:8,max:3,desc:'Pilih 1 bidak: langsung pindah ke petak aman (⭐ / start) terdekat di depannya.'}},
 bgn:{
  P:{name:'Anggaran Cadangan',t:'armor',v:2,desc:'2× per game: saat bidakmu akan dimakan, bidak itu selamat.'},
  A:{name:'Proyek Strategis',t:'leap',v:6,cd:7,max:3,desc:'Pilih 1 bidakmu, langsung maju 6 langkah (sebelum melempar dadu).'}},
 mbg:{
  P:{name:'Pesanan Tak Sepi',t:'luckyOut',v:3,desc:'Bidak yang keluar dari markas langsung maju 3 langkah ekstra.'},
  A:{name:'Pesanan Raksasa',t:'exitAll',v:2,cd:8,max:3,desc:'Keluarkan hingga 2 bidak dari markas sekaligus.'}},
 presiden:{
  P:{name:'Imunitas Negara',t:'armorCd',v:1,cd:3,desc:'Tiap 3 giliran, satu bidakmu yang akan dimakan otomatis selamat.'},
  A:{name:'Nasionalisasi',t:'sendBack',v:1,cd:10,max:2,desc:'Bidak lawan yang paling jauh di lintasan (bukan di petak aman) dikembalikan ke markas.'}},
 gubernur:{
  P:{name:'Otonomi Daerah',t:'homeStretch',v:8,desc:'Bidak di 8 petak terakhir sebelum jalur Home tidak bisa dimakan.'},
  A:{name:'Pajak Daerah',t:'leap',v:5,cd:6,max:3,desc:'Pilih 1 bidakmu, langsung maju 5 langkah (sebelum melempar dadu).'}},
 menteri:{
  P:{name:'Kebijakan Fiskal',t:'reroll1',v:1,desc:'Dapat angka 1? Dadu otomatis dilempar ulang.'},
  A:{name:'Realokasi Anggaran',t:'extraTurn',v:1,cd:6,max:3,desc:'Dapat lemparan bonus setelah gerakan di giliran ini.'}},
 jenderal:{
  P:{name:'Komando Lapangan',t:'armor',v:2,desc:'2× per game: saat bidakmu akan dimakan, bidak itu selamat.'},
  A:{name:'Operasi Gabungan',t:'capture',v:18,cd:5,max:3,desc:'Satu bidakmu langsung melompat memakan bidak lawan terdekat di depannya (maks. 18 petak).'}},
 konglomerat:{
  P:{name:'Kerajaan Bisnis',t:'luckyOut',v:4,desc:'Bidak yang keluar dari markas langsung maju 4 langkah ekstra.'},
  A:{name:'Suntik Modal',t:'exitAll',v:3,cd:7,max:3,desc:'Keluarkan hingga 3 bidak dari markas sekaligus.'}},
 suara:{
  P:{name:'Kedaulatan Rakyat',t:'armorCd',v:1,cd:2,desc:'Tiap 2 giliran, satu bidakmu yang akan dimakan otomatis selamat.'},
  A:{name:'Reformasi',t:'freeze',v:1,cd:5,max:3,desc:'Pemain giliran berikutnya hangus 1 giliran (tidak bisa melempar dadu).'}},
 wapres:{
  P:{name:'Pendamping Negara',t:'exitOn5',v:1,desc:'Angka 5 juga bisa mengeluarkan bidak dari markas (selain angka 6).'},
  A:{name:'Kunjungan Kenegaraan',t:'warp',v:1,cd:5,max:4,desc:'Pilih 1 bidak: langsung pindah ke petak aman (⭐ / start) terdekat di depannya.'}},
 ketuamk:{
  P:{name:'Putusan Final',t:'armor',v:3,desc:'3× per game: saat bidakmu akan dimakan, bidak itu selamat.'},
  A:{name:'Putusan Sela',t:'shield',v:3,cd:6,max:3,desc:'Semua bidakmu kebal dimakan selama 3 putaran giliran.'}},
 elite:{
  P:{name:'Tatanan Dunia Baru',t:'armorCd',v:1,cd:2,desc:'Tiap 2 giliran, satu bidakmu yang akan dimakan otomatis selamat.'},
  A:{name:'Kuasa Global',t:'sendBack',v:1,cd:6,max:4,desc:'Bidak lawan yang paling jauh di lintasan (bukan di petak aman) dikembalikan ke markas.'}}
};

/* ---------- util status ---------- */
const def=p=>{const d=p&&p.cls&&DEF[p.cls];return d||null};
const ginfo=p=>{try{return p&&p.cls&&window.GCH?GCH.get(p.cls):null}catch(e){return null}};
const ST=p=>{if(!p.sk||typeof p.sk!=='object')p.sk={};const s=p.sk;s.u=s.u|0;s.cd=s.cd|0;s.pcd=s.pcd|0;s.fresh=s.fresh|0;s.miss=s.miss|0;s.arm=s.arm|0;s.frz=s.frz?1:0;
 if(!s.b||typeof s.b!=='object')s.b={};return s};
/* bersihkan data dari jaringan / penyimpanan */
function san(o){if(!o||typeof o!=='object')return null;const n=x=>Math.max(0,Math.min(99,x|0)),b={};
 if(o.b&&typeof o.b==='object')['sh','dice','xt'].forEach(k=>{if(o.b[k])b[k]=n(o.b[k])});
 return{u:n(o.u),cd:n(o.cd),pcd:n(o.pcd),fresh:o.fresh?1:0,miss:n(o.miss),arm:n(o.arm),frz:o.frz?1:0,b}}
const P_=p=>{const d=def(p);return d?d.P:null};

/* ---------- POP UP SKILL (tampil di semua pemain; online lewat L.fx di snapshot) ---------- */
let PQ=[],PB=0;
function popNext(){const fx=PQ.shift();if(!fx){PB=0;return}PB=1;
 let e=document.getElementById('lud-pop');if(!e){e=document.createElement('div');e.id='lud-pop';e.className='lud-pop';document.body.appendChild(e)}
 const k=K(),pl=k&&k.L&&k.L.pl[fx.i],col=pl&&k.COL[pl.c]?k.COL[pl.c].c:'#f6b73c',pas=fx.k==='p';
 e.className='lud-pop'+(pas?' p':'');e.style.setProperty('--pc',col);
 e.innerHTML='<div class="pe">'+hx(fx.e)+'</div><div class="pn">'+hx(fx.pn)+(pas?' · skill pasif':' memakai skill')+'</div><div class="pt">'+hx(fx.n)+'</div><div class="px">'+hx(fx.t)+'</div>';
 void e.offsetWidth;e.classList.add('on');
 setTimeout(()=>{e.classList.remove('on');setTimeout(popNext,120)},2000)}
function pop(fx){try{if(!fx||typeof document==='undefined')return;
 const c={id:String(fx.id||'').slice(0,8),i:fx.i|0,k:fx.k==='p'?'p':'a',n:String(fx.n||'').slice(0,30),t:String(fx.t||'').slice(0,90),e:String(fx.e||'✨').slice(0,8),pn:String(fx.pn||'').slice(0,14)};
 PQ.push(c);if(PQ.length>3)PQ.shift();if(!PB)popNext()}catch(e){}}
/* umumkan skill: log, pop up lokal, dan simpan di L.fx agar ikut terkirim ke pemain lain */
function announce(p,kind,name,txt){const k=K(),L=k.L,g=ginfo(p);
 const fx={id:Math.random().toString(36).slice(2,8),i:L.pl.indexOf(p),k:kind,n:name,t:txt,e:g?g.e:'✨',pn:p.n};
 if(L.log)L.log.push(hx((kind==='p'?'🛡️ ':'✨ ')+p.n+' · '+name+': '+txt));
 L.fx=fx;L.fxSeen=fx.id;pop(fx)}

/* ---------- SKILL PASIF (hook dari ludo.js) ---------- */
/* angka dadu yang dipaksa: skill 'Trending' atau 'Semangat Warga' (pity). 0 = tidak ada */
function forced(p){const d=def(p);if(!d)return 0;const st=ST(p),b=st.b;
 if(b.dice>0){const v=b.dice;delete b.dice;return v}
 if(d.P.t==='pity'&&st.miss>=d.P.v){st.miss=0;announce(p,'p',d.P.name,'Dadu pasti angka 6!');return 6}
 return 0}
const out=(p,d)=>{const P=P_(p);return !!P&&P.t==='exitOn5'&&d===5};
function after(p,d){const P=P_(p);if(!P||P.t!=='pity')return;const st=ST(p);
 if(p.pcs.every(x=>x===-1)&&!(d===6||out(p,d)))st.miss++;else st.miss=0}
const rr=p=>{const P=P_(p);return !!P&&P.t==='reroll1'};
const six3=p=>{const P=P_(p);return !!P&&P.t==='sixPlus'};
const outSteps=p=>{const P=P_(p);return P&&P.t==='luckyOut'?P.v:0};
/* lemparan bonus dari 'Cuti Bersama' (dikonsumsi sekali) */
function xt(p){const b=p.sk&&p.sk.b;if(b&&b.xt){delete b.xt;return true}return false}
/* apakah bidak q[x] sedang dilindungi (tanpa memakai jatah) */
function protNow(q,x){const d=def(q);if(!d)return false;const st=ST(q);
 if(st.b.sh>0)return true;
 return d.P.t==='homeStretch'&&x>=K().RL-d.P.v}
/* dipanggil saat bidak q[j] akan dimakan; true = serangan dibatalkan */
function guard(q,j){const d=def(q);if(!d)return false;const st=ST(q),k=K(),x=q.pcs[j],P=d.P;
 if(st.b.sh>0){announce(q,'p',d.A.name,'Bidak kebal dimakan!');return true}
 if(P.t==='homeStretch'&&x>=k.RL-P.v){announce(q,'p',P.name,'Bidak aman dari serangan!');return true}
 if(P.t==='armor'&&st.arm<P.v){st.arm++;announce(q,'p',P.name,'Bidak selamat dari serangan!');return true}
 if(P.t==='armorCd'&&st.pcd<=0){st.pcd=P.cd;announce(q,'p',P.name,'Bidak selamat dari serangan!');return true}
 return false}
function onCap(p,n){const P=P_(p);if(!P||P.t!=='capCd'||!n)return;const st=ST(p);
 if(st.cd>0){const was=st.cd;st.cd=Math.max(0,st.cd-P.v);announce(p,'p',P.name,'Cooldown skill -'+(was-st.cd)+' giliran')}}
/* akhir giliran p: cooldown berkurang */
function tick(p){if(!p||!p.sk)return;const s=p.sk,b=s.b||(s.b={});
 if(s.fresh)s.fresh=0;
 else{if(s.cd>0)s.cd--;if(b.sh>0){b.sh--;if(b.sh<=0)delete b.sh}}
 if(s.pcd>0)s.pcd--;delete b.xt}
/* pemain yang dibekukan 'Mogok Massal': true = giliran ini dilewati (sekali) */
function thaw(q){if(q&&q.sk&&q.sk.frz){q.sk.frz=0;tick(q);return true}return false}

/* ---------- bantu skill aktif ---------- */
const alive=()=>K().L.pl.filter(q=>!q.done);
function enemyAt(p,kk){const k=K();return k.L.pl.some(q=>q!==p&&q.pcs.some(x=>x>=0&&x<k.RL&&k.cellOf(q,x)===kk&&!protNow(q,x)))}
function capTarget(p,i,rng){const k=K(),r=p.pcs[i];if(r<0||r>=k.RL)return -1;
 for(let s=1;s<=rng;s++){const rel=r+s;if(rel>=k.RL)break;const kk=k.cellOf(p,rel);if(k.isSafe(kk))continue;if(enemyAt(p,kk))return rel}
 return -1}
function warpTarget(p,i){const k=K(),r=p.pcs[i];if(r<0||r>=k.RL)return -1;
 for(let rel=r+1;rel<k.RL;rel++)if(k.isSafe(k.cellOf(p,rel)))return rel;return -1}
const idxs=(p,f)=>p.pcs.map((r,i)=>f(r,i)?i:-1).filter(i=>i>=0);
const leapList=p=>idxs(p,r=>r>=0&&r<K().HOME);
const capList=(p,A)=>idxs(p,(r,i)=>capTarget(p,i,A.v)>0);
const warpList=p=>idxs(p,(r,i)=>warpTarget(p,i)>0);
function sbTarget(p){const k=K();let best=null;
 k.L.pl.forEach((q,qi)=>{if(q===p||q.done)return;q.pcs.forEach((x,j)=>{if(x<0||x>=k.RL||k.isSafe(k.cellOf(q,x))||protNow(q,x))return;if(!best||x>best[2])best=[qi,j,x,q]})});
 return best}
function exposed(p){const k=K();return p.pcs.some(r=>{if(r<0||r>=k.RL)return false;const kk=k.cellOf(p,r);if(k.isSafe(kk))return false;
 return k.L.pl.some(q=>q!==p&&!q.done&&q.pcs.some(x=>{if(x<0||x>=k.RL)return false;const dd=(kk-k.cellOf(q,x)+k.RING)%k.RING;return dd>=1&&dd<=6}))})}
const bestPiece=(p,list)=>list.reduce((a,i)=>p.pcs[i]>p.pcs[a]?i:a,list[0]);

/* ---------- boleh dipakai? ---------- */
function can(p){const k=K(),L=k&&k.L,d=def(p);
 if(!L||!d)return{ok:0,why:'Kelas ini belum punya skill Ludo'};
 const A=d.A,st=ST(p),b=st.b,t=A.t;
 if(L.over||p.done)return{ok:0,why:''};
 if(st.u>=A.max)return{ok:0,why:'Skill habis dipakai ('+A.max+'×)'};
 if(st.cd>0)return{ok:0,why:'Cooldown '+st.cd+' giliran'};
 if(L.busy||L.pk)return{ok:0,why:'Tunggu sebentar…'};
 if(t==='reroll')return L.ph==='move'?{ok:1,why:''}:{ok:0,why:'Pakai setelah melempar dadu'};
 if(L.ph!=='roll')return{ok:0,why:'Pakai sebelum melempar dadu'};
 if((t==='exit'||t==='exitAll')&&!p.pcs.includes(-1))return{ok:0,why:'Tidak ada bidak di markas'};
 if(t==='leap'&&!leapList(p).length)return{ok:0,why:'Belum ada bidak di papan'};
 if(t==='capture'&&!capList(p,A).length)return{ok:0,why:'Tidak ada lawan dalam jangkauan'};
 if(t==='warp'&&!warpList(p).length)return{ok:0,why:'Tidak ada petak aman di depan'};
 if(t==='shield'&&b.sh>0)return{ok:0,why:'Sudah aktif'};
 if(t==='setDice'&&b.dice>0)return{ok:0,why:'Sudah aktif'};
 if(t==='extraTurn'&&b.xt)return{ok:0,why:'Sudah aktif'};
 if(t==='freeze'&&alive().filter(q=>q!==p).length<1)return{ok:0,why:'Tidak ada lawan'};
 if(t==='sendBack'&&!sbTarget(p))return{ok:0,why:'Tidak ada bidak lawan yang bisa disasar'};
 return{ok:1,why:''}}

/* catat pemakaian */
function spend(p,A,txt){const st=ST(p),k=K();st.u++;st.cd=A.cd;st.fresh=1;
 k.sfx('upgrade');announce(p,'a',A.name,txt);return true}

/* pilih bidak sendiri (ketuk bidak yang berkedip) */
function choose(list,msg){const k=K(),L=k.L;if(list.length===1)return Promise.resolve(list[0]);
 return new Promise(res=>{L.pk={list,res};k.markIdx(list);k.toast('✨ '+hx(msg)+'<small>Ketuk tombol skill lagi untuk batal</small>');k.ui()})}
function picked(i){const k=K(),L=k&&k.L,pk=L&&L.pk;if(!pk||!pk.list.includes(i))return;L.pk=null;k.markIdx(null);pk.res(i)}

/* ---------- efek skill aktif ---------- */
async function effect(p,A,bot){
 const k=K(),L=k.L,pi=L.t,t=A.t,st=ST(p),b=st.b,el=i=>k.$('lp'+pi+'_'+i),front=e=>{if(e)e.parentNode.appendChild(e)};
 if(t==='exit'||t==='exitAll'){let n=0;const cnt=t==='exitAll'?A.v:1;
  for(let c=0;c<cnt;c++){const i=p.pcs.indexOf(-1);if(i<0)break;p.pcs[i]=0;n++;front(el(i));k.place();k.hop(el(i));k.sfx('land');k.sync();if(!await k.sl(380))return false}
  if(!n)return false;return spend(p,A,n+' bidak keluar dari markas');}
 if(t==='leap'){const list=leapList(p);if(!list.length)return false;
  const i=bot?bestPiece(p,list):await choose(list,'Ketuk bidak yang mau dimajukan');if(i<0||k.L!==L)return false;
  const steps=Math.min(A.v,k.HOME-p.pcs[i]),e=el(i);front(e);spend(p,A,'bidak '+(i+1)+' maju '+steps+' langkah');
  for(let s=0;s<steps;s++){p.pcs[i]++;k.place();k.sync();k.hop(e);k.sfx('step');if(!await k.sl(230))return false}
  const R=await k.landAt(p,pi,i,e);if(!R)return false;k.checkFin(p);return true}
 if(t==='capture'){const list=capList(p,A);if(!list.length)return false;
  const i=bot?bestPiece(p,list):await choose(list,'Ketuk bidak yang akan menerkam');if(i<0||k.L!==L)return false;
  const rel=capTarget(p,i,A.v);if(rel<0)return false;const e=el(i);front(e);spend(p,A,'bidak '+(i+1)+' menerkam lawan!');
  k.sfx('takeover');p.pcs[i]=rel;k.place();k.sync();k.hop(e);if(!await k.sl(420))return false;
  const R=await k.landAt(p,pi,i,e);if(!R)return false;k.checkFin(p);return true}
 if(t==='warp'){const list=warpList(p);if(!list.length)return false;
  const i=bot?bestPiece(p,list):await choose(list,'Ketuk bidak yang mau dipindahkan');if(i<0||k.L!==L)return false;
  const rel=warpTarget(p,i);if(rel<0)return false;const e=el(i);front(e);spend(p,A,'bidak '+(i+1)+' pindah ke petak aman');
  p.pcs[i]=rel;k.place();k.sync();k.hop(e);k.sfx('land');if(!await k.sl(420))return false;
  const R=await k.landAt(p,pi,i,e);if(!R)return false;k.checkFin(p);return true}
 if(t==='shield'){b.sh=A.v;k.sfx('buy');return spend(p,A,'semua bidak kebal dimakan '+A.v+' putaran')}
 if(t==='freeze'){let q=null,ix=L.t;for(let g=0;g<L.pl.length;g++){ix=(ix+1)%L.pl.length;const c=L.pl[ix];if(c!==p&&!c.done){q=c;break}}
  if(!q)return false;ST(q).frz=1;k.sfx('tax');return spend(p,A,q.n+' hangus 1 giliran')}
 if(t==='setDice'){let v=6;
  if(!bot){const x=await k.dlg('<h3>🎯 Pilih Angka Dadu</h3><p>Angka ini keluar di lemparanmu berikutnya.</p>',['1','2','3','4','5','6','Batal']);
   if(k.L!==L||x>5)return false;v=x+1}
  b.dice=v;k.sfx('buy');return spend(p,A,'dadu berikutnya pasti angka '+v)}
 if(t==='extraTurn'){b.xt=1;k.sfx('buy');return spend(p,A,'dapat lemparan bonus setelah bergerak')}
 if(t==='sendBack'){const tg=sbTarget(p);if(!tg)return false;const [qi,j,x,q]=tg;
  spend(p,A,'bidak '+q.n+' dikembalikan ke markas');k.sfx('takeover');
  q.pcs[j]=-1;k.sync(1);q.pcs[j]=x;k.place();
  const ok=await k.walkBack(q,qi,j,x);return ok!==false}
 if(t==='reroll'){if(L.d===6&&L.sixes>0)L.sixes--;k.markIdx(null);L.moves=null;L.ph='roll';
  spend(p,A,'lemparan diulang');L.busy=0;k.doRoll();return 'roll'}
 return false}

/* ---------- dipakai dari tombol ---------- */
async function use(pi){
 const k=K(),L=k&&k.L;if(!L||L.over)return;const p=L.pl[L.t];if(!p||p.bot||!def(p)||!k.mine())return;
 if(pi!==undefined&&pi!==null&&+pi!==L.t){k.toast('✨ Bukan giliranmu');return}
 if(L.pk){const pk=L.pk;L.pk=null;k.markIdx(null);pk.res(-1);return}
 if(!k.$('lud-dl').hidden)return;
 const A=def(p).A,c=can(p);if(!c.ok){if(c.why)k.toast('✨ '+hx(A.name)+'<small>'+hx(c.why)+'</small>');return}
 L.busy=1;k.ui();let r=false;
 try{r=await effect(p,A,false)}catch(e){try{console.warn('LSK',e)}catch(x){}}
 if(k.L!==L)return;
 if(r==='roll'){k.ui();return}
 L.busy=0;
 if(L.over)return;
 if(r){if(p.done){k.next();return}k.sync(1);k.save()}
 k.ui()}

/* untuk dadu yang tidak punya langkah: tawarkan lempar ulang (Banting Harga) */
const hold=p=>{const d=def(p);if(!d||d.A.t!=='reroll')return false;const st=ST(p);return st.u<d.A.max&&st.cd<=0};
async function offer(p){if(!hold(p))return false;const d=def(p),k=K(),L=k.L,T=k.TK;
 const x=await k.dlg('<h3>🎲 Tidak ada langkah</h3><p>Tidak ada bidak yang bisa jalan dengan angka '+L.d+'. Pakai <b>'+hx(d.A.name)+'</b> untuk melempar ulang?</p>',['Pakai Skill','Lewati']);
 if(T!==k.TK||k.L!==L||x!==0)return false;
 if(L.d===6&&L.sixes>0)L.sixes--;spend(p,d.A,'lemparan diulang');return true}

/* ---------- bot ---------- */
async function bot(p){const d=def(p);if(!d)return false;const k=K(),L=k.L,c=can(p);if(!c.ok)return false;
 const A=d.A,t=A.t,yard=p.pcs.filter(x=>x===-1).length,on=p.pcs.filter(x=>x>=0&&x<k.HOME).length;let use=false;
 if(t==='exit')use=yard>0&&on===0;
 else if(t==='exitAll')use=yard>=2||(yard>0&&on===0);
 else if(t==='capture'||t==='sendBack')use=true;
 else if(t==='leap')use=on>0&&Math.random()<.6;
 else if(t==='warp')use=on>0&&Math.random()<.5;
 else if(t==='shield')use=on>0&&exposed(p);
 else if(t==='freeze')use=Math.random()<.5;
 else if(t==='setDice')use=yard>0||Math.random()<.4;
 else if(t==='extraTurn')use=on>0&&Math.random()<.6;
 if(!use)return false;
 L.busy=1;k.ui();let r=false;
 try{r=await effect(p,A,true)}catch(e){try{console.warn('LSK',e)}catch(x){}}
 if(k.L!==L||L.over)return 'end';
 L.busy=0;
 if(r&&p.done){k.next();return 'end'}
 if(r){k.sync(1);k.save()}
 k.ui();return r?true:false}

/* ---------- tampilan ---------- */
function ui(){const k=K(),box=k&&k.$('lud-sk');if(!box)return;const L=k.L;
 if(!L||L.over||!L.pl.some(def)){box.hidden=true;box.innerHTML='';return}
 const mine=k.mine();
 L.pl.forEach((p,pi)=>{const b=document.getElementById('sb'+pi),s=document.getElementById('sbs'+pi);if(!b||!def(p))return;
  const A=def(p).A,st=ST(p),left=A.max-st.u,cur=pi===L.t&&!p.bot&&!p.done&&mine;
  const c=cur?can(p):{ok:false};let txt;
  if(cur&&L.pk)txt='✖ Batal';else if(left<=0)txt='habis';else if(st.cd>0)txt='⏳'+st.cd;else if(c.ok)txt='siap';else txt='×'+left;
  b.setAttribute('class','sbt'+(c.ok||(cur&&L.pk)?' rd':'')+(cur?'':' off'));
  if(s)s.textContent=txt});
 let h='<button class="lud-skb ski" data-l="skinfo" title="Skill semua pemain">ℹ️</button>';
 box.innerHTML=h;box.hidden=false}

function pstat(p,d){const st=ST(p),P=d.P;
 if(P.t==='armor')return' <em>(sisa '+Math.max(0,P.v-st.arm)+'×)</em>';
 if(P.t==='armorCd')return st.pcd>0?' <em>(cooldown '+st.pcd+')</em>':' <em>(siap)</em>';
 if(P.t==='pity')return st.miss>0?' <em>(gagal '+st.miss+'×)</em>':'';
 return''}
function info(){const k=K(),L=k&&k.L;if(!L||!k.$('lud-dl').hidden)return;
 const rows=L.pl.map(p=>{const d=def(p),g=ginfo(p);if(!d||!g)return'';const st=ST(p),left=d.A.max-st.u,
   stt=left<=0?'habis':st.cd>0?'cooldown '+st.cd+' giliran':'siap';
  return'<div class="lud-skr" style="border-left-color:'+k.COL[p.c].c+'"><b>'+g.e+' '+hx(p.n)+' · '+hx(g.n)+(p.done?' (finis)':'')+'</b>'+
   '<span>🛡️ <b>'+hx(d.P.name)+'</b> — '+hx(d.P.desc)+pstat(p,d)+'</span>'+
   '<span>✨ <b>'+hx(d.A.name)+'</b> — '+hx(d.A.desc)+'</span>'+
   '<em>Skill aktif: '+stt+' · sisa '+left+'/'+d.A.max+'×'+(st.b.sh>0?' · 🛡️ kebal '+st.b.sh+' putaran':'')+'</em></div>'}).join('');
 if(!rows)return;k.dlg('<h3>✨ Skill Pemain</h3><div class="lud-skl">'+rows+'</div>',['Tutup'])}

const emo=p=>{const g=ginfo(p);return g&&def(p)?g.e+' ':''};
const brief=id=>{const d=DEF[id];return d?'🛡️ '+d.P.name+' · ✨ '+d.A.name:''};
const has=id=>!!DEF[id];

window.LSK={DEF,pop,san,forced,after,out,outSteps,rr,six3,xt,guard,onCap,tick,thaw,can,use,bot,offer,hold,picked,ui,info,emo,brief,has};
})();
