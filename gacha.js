/* Allwapoly - Gacha Kelas
   Data & logika. Tampilan ada di online.js (menu Main Online -> Gacha Kelas).
   Semua angka bisa diubah di bagian KONFIGURASI di bawah. */
(()=>{
/* ===== KONFIGURASI ===== */
const BASE_CASH=500;            /* uang awal standar game (Rp5 jt) */
let PRICE_K=0.5;              /* seberapa kuat harga/sewa ikut naik dengan modal kelas (0 = harga sama semua, 1 = naik penuh sebanding modal) */
const PULL_COST=100,PULL10_COST=900;
const WELCOME_COINS=100;        /* koin gratis untuk akun baru */
const PITY_RARE=10;             /* tiap 10 tarikan tanpa Rare+, tarikan ke-10 pasti Rare/Legend */
const PITY_LEGEND=60;           /* tiap 60 tarikan tanpa Legend, tarikan ke-60 pasti Legend */
/* Supreme (Presiden): TIDAK punya pity. Hanya bisa muncul lewat peluang murni (p di bawah). */
const SKILL_CD=3;               /* cooldown skill Presiden (kebal pajak), dalam giliran milik sendiri */
/* hadiah koin: lawan bot (offline) & online (>=2 pemain manusia) */
const RW={bot:{win:40,extra:10,cap:80,lose:10},on:{win:100,extra:20,cap:220,lose:30}};

/* peluang (p) dalam persen; total harus 100. cash = uang awal (satuan game; m() mengubah ke Rp) */
const TIERS={
  common:{n:'Common',c:'#8e8e93',dup:10},
  uncommon:{n:'Uncommon',c:'#2fa84f',dup:25},
  rare:{n:'Rare',c:'#2a7de1',dup:60},
  legend:{n:'Legend',c:'#f4a300',dup:150},
  supreme:{n:'Supreme',c:'#d4163c',dup:500}
};
const CL=[
  {id:'warga',n:'Warga Biasa',e:'🧑',t:'common',p:27.7,cash:500,d:'Rakyat biasa dengan modal pas-pasan.'},
  {id:'pengemis',n:'Pengemis',e:'🙏',t:'common',p:18,cash:550,d:'Receh demi receh, pantang menyerah.'},
  {id:'kkn',n:'Mahasiswa KKN',e:'🎒',t:'common',p:14,cash:600,d:'Modal semangat dan uang saku dari rumah.'},
  {id:'preman',n:'Preman',e:'🕶️',t:'uncommon',p:11,cash:700,d:'Jago menagih uang keamanan.'},
  {id:'aktivis',n:'Aktivis',e:'📢',t:'uncommon',p:8,cash:800,d:'Suaranya lantang, solidaritasnya kuat.'},
  {id:'buzzer',n:'Buzzer',e:'📱',t:'uncommon',p:7,cash:900,d:'Pasukan jempol dengan bayaran lumayan.'},
  {id:'pedagang',n:'Pedagang',e:'🛒',t:'rare',p:6,cash:1100,d:'Untung tipis, perputaran uang lancar.'},
  {id:'buruh',n:'Buruh Kantoran',e:'💼',t:'rare',p:4,cash:1300,d:'Gaji tetap tiap bulan.'},
  {id:'dpr',n:'DPR',e:'🏛️',t:'legend',p:2,cash:1600,d:'Tunjangan dan fasilitas berlimpah.'},
  {id:'bgn',n:'Kepala BGN',e:'🍱',t:'legend',p:1.2,cash:2000,d:'Memegang anggaran dapur negara.'},
  {id:'mbg',n:'Pemilik Dapur MBG',e:'👨‍🍳',t:'legend',p:.8,cash:2500,d:'Dapur raksasa, pesanan tak pernah sepi.'},
  {id:'presiden',n:'Presiden',e:'🇮🇩',t:'supreme',p:.3,cash:3500,sk:'Kebal Pajak (cooldown '+SKILL_CD+' giliran)',d:'Pemimpin tertinggi negara. Tidak membayar pajak saat mendarat di petak pajak.'}
];
const BY={};CL.forEach(c=>BY[c.id]=c);
const get=id=>BY[id]||null;
/* pengali harga, sewa, biaya bangun, pajak & gaji untuk pemain berkelas c (Warga Biasa = 1) */
const pf=c=>c?Math.round((1+(c.cash/BASE_CASH-1)*PRICE_K)*100)/100:1;
const fx=f=>f.toLocaleString('id-ID',{maximumFractionDigits:2});

/* ===== penyimpanan (per akun) ===== */
const O=()=>window.ONL||{};
const uid=()=>{try{return O().uid?O().uid():null}catch(e){return null}};
const key=u=>'aw_g_'+u;
const ni=(v,lo,hi)=>{v=Math.floor(+v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):lo};
function fresh(){return{rev:0,coins:WELCOME_COINS,own:{warga:1},cls:'warga',pull:0,pr:0,pl:0,done:[]}}
function san(o){
  if(!o||typeof o!=='object')return null;
  const g={rev:ni(o.rev,0,1e9),coins:ni(o.coins,0,1e7),own:{},cls:'warga',pull:ni(o.pull,0,1e7),pr:ni(o.pr,0,1e4),pl:ni(o.pl,0,1e4),done:[]};
  if(o.own&&typeof o.own==='object')Object.keys(o.own).forEach(k=>{if(BY[k])g.own[k]=ni(o.own[k],1,9999)});
  if(!g.own.warga)g.own.warga=1;
  if(typeof o.cls==='string'&&g.own[o.cls])g.cls=o.cls;
  if(Array.isArray(o.done))g.done=o.done.filter(x=>typeof x==='string'&&x.length<=24).slice(-30);
  return g}
let G=null,GU=null,syncT=0;
function readLocal(u){try{return san(JSON.parse(localStorage.getItem(key(u))||'null'))}catch(e){return null}}
function ld(){
  const u=uid();
  if(!u){G=null;GU=null;return null}
  if(!G||GU!==u){G=readLocal(u);GU=u}
  let R=null;try{R=san(O().gmeta&&O().gmeta())}catch(e){}
  if(R&&(!G||R.rev>G.rev)){G=R;try{localStorage.setItem(key(u),JSON.stringify(G))}catch(e){}}
  if(!G){G=fresh();save()}
  return G}
function save(){
  if(!G||!GU)return;
  G.rev++;
  try{localStorage.setItem(key(GU),JSON.stringify(G))}catch(e){}
  clearTimeout(syncT);syncT=setTimeout(push,1500)}
function push(){try{if(!G||!O().gsave)return;const R=san(O().gmeta&&O().gmeta());if(R&&R.rev>=G.rev)return;O().gsave(G)}catch(e){}}

/* ===== tarik gacha ===== */
function roll(g){
  /* pity Rare+/Legend hanya memilih dari Rare & Legend, jadi Supreme tidak pernah ikut pity */
  let pool=CL;
  if(g.pl>=PITY_LEGEND-1)pool=CL.filter(c=>c.t==='legend');
  else if(g.pr>=PITY_RARE-1)pool=CL.filter(c=>c.t==='rare'||c.t==='legend');
  const tot=pool.reduce((a,c)=>a+c.p,0);let r=Math.random()*tot;
  for(const c of pool){r-=c.p;if(r<0)return c}
  return pool[pool.length-1]}
function pull(n){
  const g=ld();if(!g)return{err:'Masuk dulu dengan akun Google.'};
  n=n===10?10:1;const cost=n===10?PULL10_COST:PULL_COST;
  if(g.coins<cost)return{err:'Koin tidak cukup.'};
  g.coins-=cost;const res=[];let back=0;
  for(let i=0;i<n;i++){
    const c=roll(g),isNew=!g.own[c.id];
    g.own[c.id]=(g.own[c.id]||0)+1;
    const refund=isNew?0:TIERS[c.t].dup;back+=refund;
    g.pull++;g.pr=(c.t==='rare'||c.t==='legend'||c.t==='supreme')?0:g.pr+1;g.pl=(c.t==='legend'||c.t==='supreme')?0:g.pl+1;
    res.push({c,isNew,refund})}
  g.coins=Math.min(1e7,g.coins+back);
  save();
  return{res,cost,back}}
function equip(id){const g=ld();if(!g||!g.own[id])return false;g.cls=id;save();return true}

/* ===== hadiah koin setelah permainan ===== */
function finish(S,winner){
  const g=ld();if(!g||!S||!S.pl)return '';
  const on=!!(O().on&&O().on());
  let seat=-1,bots=0,humans=0;
  if(on){const i=O().info&&O().info();seat=i?i.seat:-1;humans=S.pl.length;if(humans<2)return ''}
  else{bots=S.pl.filter(p=>p.bot).length;if(bots<1)return '';seat=S.pl.findIndex(p=>!p.bot)}
  if(seat<0||seat>=S.pl.length)return '';
  const gid=S.gid||('x'+S.pl.length+'-'+Date.now().toString(36));
  if(g.done.indexOf(gid)>=0)return '';
  const won=S.pl.indexOf(winner)===seat;
  const r=on?RW.on:RW.bot,cnt=on?humans-2:bots-1;
  const n=won?Math.min(r.cap,r.win+r.extra*Math.max(0,cnt)):r.lose;
  g.coins=Math.min(1e7,g.coins+n);g.done.push(gid);if(g.done.length>30)g.done.shift();
  save();
  return `<p class="gwin">🪙 +${n} koin ${won?'· hadiah kemenangan!':'· hadiah ikut bermain'}</p>`}

/* ===== kelas -> uang awal ===== */
function apply(S,cl){
  if(!S||!S.pl)return;
  const g=ld();
  const mine=(!Array.isArray(cl)&&g&&S.pl.some(p=>p.bot))?S.pl.findIndex(p=>!p.bot):-1;
  S.pl.forEach((p,k)=>{
    const id=Array.isArray(cl)?cl[k]:(k===mine?g.cls:null);
    const c=get(id);if(!c)return;
    p.cls=c.id;p.c=c.cash;p.f=pf(c);
    if(c.cash!==BASE_CASH&&Array.isArray(S.log)){
      const f=typeof m==='function'?m(c.cash):c.cash;
      S.log.push((typeof esc==='function'?esc(p.n):p.n)+' bermain sebagai '+c.e+' '+c.n+' (modal '+f+(p.f>1?', harga ×'+fx(p.f):'')+')'+(c.sk?' · skill: '+c.sk:''))}})}

window.GCH={CL,T:TIERS,get,pf,fx,ld,pull,equip,finish,apply,sync:push,
  skillCd:SKILL_CD,cost:{one:PULL_COST,ten:PULL10_COST},pity:{rare:PITY_RARE,legend:PITY_LEGEND},base:BASE_CASH,
  cfg:o=>{try{if(o.priceK!=null)PRICE_K=+o.priceK;RW.bot.win=+o.botWin;RW.bot.extra=+o.botExtra;RW.bot.cap=+o.botCap;RW.bot.lose=+o.botLose;RW.on.win=+o.onWin;RW.on.extra=+o.onExtra;RW.on.cap=+o.onCap;RW.on.lose=+o.onLose}catch(e){}},
  cur:()=>{const g=ld();return g?get(g.cls):null},
  coins:()=>{const g=ld();return g?g.coins:0}};
})();
