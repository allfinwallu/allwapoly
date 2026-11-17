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
  {id:'warga',n:'Warga Biasa',e:'🧑',t:'common',p:27.7,cash:500,d:'Rakyat biasa dengan modal pas-pasan.',passiveSkill:{name:'Hemat Rakyat',description:'Sewa yang kamu bayar berkurang 10%.',type:'rentCut',value:0.1,cooldown:0,maxUses:0},activeSkill:{name:'Tabungan Darurat',description:'Langsung terima Rp500 rb (50) dari tabungan.',type:'cash',value:50,cooldown:5,maxUses:3}},
  {id:'pengemis',n:'Pengemis',e:'🙏',t:'common',p:18,cash:550,d:'Receh demi receh, pantang menyerah.',passiveSkill:{name:'Iba Hati',description:'Saat uangmu di bawah Rp1,2 jt, sewa yang kamu bayar dipotong 50%.',type:'poorRentCut',value:0.5,cooldown:0,maxUses:0,limit:120},activeSkill:{name:'Mengemis Massal',description:'Minta Rp80 rb (8) dari setiap pemain lain.',type:'stealAll',value:8,cooldown:5,maxUses:3}},
  {id:'kkn',n:'Mahasiswa KKN',e:'🎒',t:'common',p:14,cash:600,d:'Modal semangat dan uang saku dari rumah.',passiveSkill:{name:'Uang Saku',description:'Tiap melewati Mulai, dapat bonus Rp100 rb (10).',type:'startBonus',value:10,cooldown:0,maxUses:0},activeSkill:{name:'Proyek Desa',description:'Biaya upgrade lahan berikutnya diskon 50%.',type:'upgDisc',value:0.5,cooldown:6,maxUses:2}},
  {id:'preman',n:'Preman',e:'🕶️',t:'uncommon',p:11,cash:700,d:'Jago menagih uang keamanan.',passiveSkill:{name:'Uang Keamanan',description:'Sewa yang dibayar pemain lain kepadamu naik 10%.',type:'rentBoost',value:0.1,cooldown:0,maxUses:0},activeSkill:{name:'Palak',description:'Rebut Rp300 rb (30) dari pemain yang uangnya paling banyak.',type:'stealRich',value:30,cooldown:6,maxUses:3}},
  {id:'aktivis',n:'Aktivis',e:'📢',t:'uncommon',p:8,cash:800,d:'Suaranya lantang, solidaritasnya kuat.',passiveSkill:{name:'Solidaritas',description:'Pajak petak dan denda kartu yang kamu bayar berkurang 25%.',type:'taxCut',value:0.25,cooldown:0,maxUses:0},activeSkill:{name:'Mogok Massal',description:'Sewa berikutnya yang harus kamu bayar jadi gratis.',type:'shieldRent',value:1,cooldown:7,maxUses:2}},
  {id:'buzzer',n:'Buzzer',e:'📱',t:'uncommon',p:7,cash:900,d:'Pasukan jempol dengan bayaran lumayan.',passiveSkill:{name:'Endorse',description:'Kartu Kesempatan/Dana Umum yang memberi uang menambah 25%.',type:'cardBonus',value:0.25,cooldown:0,maxUses:0},activeSkill:{name:'Trending',description:'Dadu berikutnya bonus +4 langkah (pakai sebelum melempar dadu).',type:'dice',value:4,cooldown:5,maxUses:3}},
  {id:'pedagang',n:'Pedagang',e:'🛒',t:'rare',p:6,cash:1100,d:'Untung tipis, perputaran uang lancar.',passiveSkill:{name:'Untung Dagang',description:'Tiap membeli properti, dapat cashback 10% dari harganya.',type:'buyBack',value:0.1,cooldown:0,maxUses:0},activeSkill:{name:'Banting Harga',description:'Pembelian properti berikutnya diskon 35%.',type:'buyDisc',value:0.35,cooldown:6,maxUses:3}},
  {id:'buruh',n:'Buruh Kantoran',e:'💼',t:'rare',p:4,cash:1300,d:'Gaji tetap tiap bulan.',passiveSkill:{name:'Gaji Tetap',description:'Tiap melewati Mulai, dapat bonus Rp250 rb (25).',type:'startBonus',value:25,cooldown:0,maxUses:0},activeSkill:{name:'Cuti Bersama',description:'Bebas dari penjara; bila sedang tidak dipenjara, jadi kartu bebas penjara untuk kejadian berikutnya.',type:'jailKey',value:1,cooldown:8,maxUses:2}},
  {id:'dpr',n:'DPR',e:'🏛️',t:'legend',p:2,cash:1600,d:'Tunjangan dan fasilitas berlimpah.',passiveSkill:{name:'Tunjangan DPR',description:'Pajak petak yang kamu bayar -50%, dan kamu dapat 25% dari pajak petak yang dibayar pemain lain.',type:'taxLord',value:0.5,cooldown:0,maxUses:0,share:0.25},activeSkill:{name:'Studi Banding',description:'Langsung melaju ke Mulai dan terima gaji (tidak di penjara).',type:'tol',value:0,cooldown:8,maxUses:3}},
  {id:'bgn',n:'Kepala BGN',e:'🍱',t:'legend',p:1.2,cash:2000,d:'Memegang anggaran dapur negara.',passiveSkill:{name:'Anggaran Dapur',description:'Biaya upgrade lahan milikmu diskon 20%.',type:'upgCut',value:0.2,cooldown:0,maxUses:0},activeSkill:{name:'Proyek Strategis',description:'Naikkan 1 level lahan milikmu secara gratis (lahan yang kamu pijak dulu, atau lahan termahal).',type:'freeUpgrade',value:1,cooldown:7,maxUses:3}},
  {id:'mbg',n:'Pemilik Dapur MBG',e:'👨‍🍳',t:'legend',p:.8,cash:2500,d:'Dapur raksasa, pesanan tak pernah sepi.',passiveSkill:{name:'Pesanan Tak Sepi',description:'Tiap melewati Mulai, dapat Rp50 rb (5) per properti milikmu (maks. Rp400 rb).',type:'startPerProp',value:5,cooldown:0,maxUses:0,limit:40},activeSkill:{name:'Pesanan Raksasa',description:'Terima Rp100 rb (10) per properti milikmu (maks. Rp1 jt).',type:'cashPerProp',value:10,cooldown:8,maxUses:3,limit:100}},
  {id:'presiden',n:'Presiden',e:'🇮🇩',t:'supreme',p:.3,cash:3500,d:'Pemimpin tertinggi negara. Kebal pajak dan bisa menasionalisasi properti lawan.',passiveSkill:{name:'Imunitas Negara',description:'Otomatis kebal pajak petak. Cooldown 3 giliran.',type:'taxImmune',value:1,cooldown:3,maxUses:0},activeSkill:{name:'Nasionalisasi',description:'Ambil alih properti lawan yang sedang kamu pijak dengan setengah harga ambil alih biasa.',type:'nationalize',value:0.5,cooldown:10,maxUses:2}}
];
const BY={};CL.forEach(c=>BY[c.id]=c);
const get=id=>BY[id]||null;
/* ===== deskripsi skill untuk UI (kartu hasil gacha, koleksi, lobi) =====
   full=true -> nama + penjelasan + cooldown/batas pakai; false -> hanya nama. */
const hx=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
function skillHtml(c,full){
  if(!c||!c.passiveSkill||!c.activeSkill)return '';
  const p=c.passiveSkill,a=c.activeSkill;
  const pm=p.cooldown?' · cooldown '+p.cooldown+' giliran':'';
  const am=' · cooldown '+a.cooldown+' giliran · maks. '+a.maxUses+'× per game';
  if(!full)return `<span class="gskill">🛡️ ${hx(p.name)} · ✨ ${hx(a.name)}</span>`;
  return `<span class="gskill sk-p">🛡️ <b>Pasif · ${hx(p.name)}</b><br>${hx(p.description)}${pm}</span>`+
         `<span class="gskill sk-a">✨ <b>Aktif · ${hx(a.name)}</b><br>${hx(a.description)}${am}</span>`}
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
      S.log.push((typeof esc==='function'?esc(p.n):p.n)+' bermain sebagai '+c.e+' '+c.n+' (modal '+f+(p.f>1?', harga ×'+fx(p.f):'')+')'+(c.passiveSkill&&c.activeSkill?' · pasif: '+c.passiveSkill.name+' · aktif: '+c.activeSkill.name:''))}})}

window.GCH={CL,T:TIERS,get,pf,fx,skillHtml,ld,pull,equip,finish,apply,sync:push,
  skillCd:SKILL_CD,cost:{one:PULL_COST,ten:PULL10_COST},pity:{rare:PITY_RARE,legend:PITY_LEGEND},base:BASE_CASH,
  cfg:o=>{try{if(o.priceK!=null)PRICE_K=+o.priceK;RW.bot.win=+o.botWin;RW.bot.extra=+o.botExtra;RW.bot.cap=+o.botCap;RW.bot.lose=+o.botLose;RW.on.win=+o.onWin;RW.on.extra=+o.onExtra;RW.on.cap=+o.onCap;RW.on.lose=+o.onLose}catch(e){}},
  cur:()=>{const g=ld();return g?get(g.cls):null},
  coins:()=>{const g=ld();return g?g.coins:0}};
})();
