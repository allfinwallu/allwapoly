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
/* Supreme (Presiden, Suara Rakyat, Wakil Presiden, Ketua MK) & Divine Godly (Elite Global): TIDAK punya pity.
   Hanya bisa muncul lewat peluang murni (p di bawah). */
const SKILL_CD=3;               /* cooldown skill Presiden (kebal pajak), dalam giliran milik sendiri */
/* hadiah koin: lawan bot (offline) & online (>=2 pemain manusia) */
const RW={bot:{win:40,extra:10,cap:80,lose:10},on:{win:100,extra:20,cap:220,lose:30}};

/* peluang (p) dalam persen; total harus 100. cash = uang awal (satuan game; m() mengubah ke Rp) */
const TIERS={
  common:{n:'Common',c:'#8e8e93',dup:10},
  uncommon:{n:'Uncommon',c:'#2fa84f',dup:25},
  rare:{n:'Rare',c:'#2a7de1',dup:60},
  legend:{n:'Legend',c:'#f4a300',dup:150},
  supreme:{n:'Supreme',c:'#d4163c',dup:500},
  divine:{n:'Divine Godly',c:'#7b2ff7',dup:2500}
};
const CL=[
  {id:'warga',n:'Warga Biasa',e:'🧑',t:'common',p:27.07,cash:500,d:'Rakyat biasa dengan modal pas-pasan.',passiveSkill:{name:'Hemat Rakyat',description:'Sewa yang kamu bayar berkurang 10%.',type:'rentCut',value:0.1,cooldown:0,maxUses:0},activeSkill:{name:'Tabungan Darurat',description:'Langsung terima Rp500 rb (50) dari tabungan.',type:'cash',value:50,cooldown:5,maxUses:3}},
  {id:'pengemis',n:'Pengemis',e:'🙏',t:'common',p:17.5,cash:550,d:'Receh demi receh, pantang menyerah.',passiveSkill:{name:'Iba Hati',description:'Saat uangmu di bawah Rp1,2 jt, sewa yang kamu bayar dipotong 50%.',type:'poorRentCut',value:0.5,cooldown:0,maxUses:0,limit:120},activeSkill:{name:'Mengemis Massal',description:'Minta Rp80 rb (8) dari setiap pemain lain.',type:'stealAll',value:8,cooldown:5,maxUses:3}},
  {id:'kkn',n:'Mahasiswa KKN',e:'🎒',t:'common',p:14,cash:600,d:'Modal semangat dan uang saku dari rumah.',passiveSkill:{name:'Uang Saku',description:'Tiap melewati Mulai, dapat bonus Rp100 rb (10).',type:'startBonus',value:10,cooldown:0,maxUses:0},activeSkill:{name:'Proyek Desa',description:'Biaya upgrade lahan berikutnya diskon 50%.',type:'upgDisc',value:0.5,cooldown:6,maxUses:2}},
  {id:'preman',n:'Preman',e:'🕶️',t:'uncommon',p:11,cash:700,d:'Jago menagih uang keamanan.',passiveSkill:{name:'Uang Keamanan',description:'Sewa yang dibayar pemain lain kepadamu naik 10%.',type:'rentBoost',value:0.1,cooldown:0,maxUses:0},activeSkill:{name:'Palak',description:'Rebut Rp300 rb (30) dari pemain yang uangnya paling banyak.',type:'stealRich',value:30,cooldown:6,maxUses:3}},
  {id:'aktivis',n:'Aktivis',e:'📢',t:'uncommon',p:8,cash:800,d:'Suaranya lantang, solidaritasnya kuat.',passiveSkill:{name:'Solidaritas',description:'Pajak petak dan denda kartu yang kamu bayar berkurang 25%.',type:'taxCut',value:0.25,cooldown:0,maxUses:0},activeSkill:{name:'Mogok Massal',description:'Sewa berikutnya yang harus kamu bayar jadi gratis.',type:'shieldRent',value:1,cooldown:7,maxUses:2}},
  {id:'buzzer',n:'Buzzer',e:'📱',t:'uncommon',p:7,cash:900,d:'Pasukan jempol dengan bayaran lumayan.',passiveSkill:{name:'Endorse',description:'Kartu Kesempatan/Dana Umum yang memberi uang menambah 25%.',type:'cardBonus',value:0.25,cooldown:0,maxUses:0},activeSkill:{name:'Trending',description:'Dadu berikutnya bonus +4 langkah (pakai sebelum melempar dadu).',type:'dice',value:4,cooldown:5,maxUses:3}},
  {id:'pedagang',n:'Pedagang',e:'🛒',t:'rare',p:6,cash:1100,d:'Untung tipis, perputaran uang lancar.',passiveSkill:{name:'Untung Dagang',description:'Tiap membeli properti, dapat cashback 10% dari harganya.',type:'buyBack',value:0.1,cooldown:0,maxUses:0},activeSkill:{name:'Banting Harga',description:'Pembelian properti berikutnya diskon 35%.',type:'buyDisc',value:0.35,cooldown:6,maxUses:3}},
  {id:'buruh',n:'Buruh Kantoran',e:'💼',t:'rare',p:4,cash:1300,d:'Gaji tetap tiap bulan.',passiveSkill:{name:'Gaji Tetap',description:'Tiap melewati Mulai, dapat bonus Rp250 rb (25).',type:'startBonus',value:25,cooldown:0,maxUses:0},activeSkill:{name:'Cuti Bersama',description:'Bebas dari penjara; bila sedang tidak dipenjara, jadi kartu bebas penjara untuk kejadian berikutnya.',type:'jailKey',value:1,cooldown:8,maxUses:2}},
  {id:'dpr',n:'DPR',e:'🏛️',t:'legend',p:1.2,cash:1600,d:'Tunjangan dan fasilitas berlimpah.',passiveSkill:{name:'Tunjangan DPR',description:'Pajak petak yang kamu bayar -50%, dan kamu dapat 25% dari pajak petak yang dibayar pemain lain.',type:'taxLord',value:0.5,cooldown:0,maxUses:0,share:0.25},activeSkill:{name:'Studi Banding',description:'Langsung melaju ke Mulai dan terima gaji (tidak di penjara).',type:'tol',value:0,cooldown:8,maxUses:3}},
  {id:'bgn',n:'Kepala BGN',e:'🍱',t:'legend',p:.8,cash:2000,d:'Memegang anggaran dapur negara.',passiveSkill:{name:'Anggaran Dapur',description:'Biaya upgrade lahan milikmu diskon 20%.',type:'upgCut',value:0.2,cooldown:0,maxUses:0},activeSkill:{name:'Proyek Strategis',description:'Naikkan 1 level lahan milikmu secara gratis (lahan yang kamu pijak dulu, atau lahan termahal).',type:'freeUpgrade',value:1,cooldown:7,maxUses:3}},
  {id:'mbg',n:'Pemilik Dapur MBG',e:'👨‍🍳',t:'legend',p:.6,cash:2500,d:'Dapur raksasa, pesanan tak pernah sepi.',passiveSkill:{name:'Pesanan Tak Sepi',description:'Tiap melewati Mulai, dapat Rp50 rb (5) per properti milikmu (maks. Rp400 rb).',type:'startPerProp',value:5,cooldown:0,maxUses:0,limit:40},activeSkill:{name:'Pesanan Raksasa',description:'Terima Rp100 rb (10) per properti milikmu (maks. Rp1 jt).',type:'cashPerProp',value:10,cooldown:8,maxUses:3,limit:100}},
  /* --- Legend baru (pejabat & elite ekonomi) --- */
  {id:'gubernur',n:'Gubernur',e:'🗺️',t:'legend',p:.8,cash:1800,d:'Kepala daerah dengan dana transfer pusat.',passiveSkill:{name:'Otonomi Daerah',description:'Tiap melewati Mulai dapat Rp150 rb (15) dari dana transfer daerah, dan biaya upgrade lahanmu diskon 15%.',type:'combo',cooldown:0,maxUses:0,parts:[{name:'Dana Transfer Daerah',type:'startBonus',value:15},{name:'Otonomi Daerah',type:'upgCut',value:0.15}]},activeSkill:{name:'Pajak Daerah',description:'Pungut Rp120 rb (12) dari setiap pemain lain.',type:'stealAll',value:12,cooldown:7,maxUses:3}},
  {id:'menteri',n:'Menteri',e:'🗂️',t:'legend',p:.6,cash:2200,d:'Mengatur anggaran negara dari balik meja.',passiveSkill:{name:'Kebijakan Fiskal',description:'Pajak petak dan denda kartu yang kamu bayar berkurang 40%.',type:'taxCut',value:0.4,cooldown:0,maxUses:0},activeSkill:{name:'Realokasi Anggaran',description:'Terima Rp300 rb (30) dana segar dan pembelian properti berikutnya diskon 50%.',type:'combo',cooldown:7,maxUses:3,parts:[{type:'cash',value:30},{type:'buyDisc',value:0.5}]}},
  {id:'jenderal',n:'Jenderal',e:'🎖️',t:'legend',p:.5,cash:2200,d:'Bintang di pundak, tak ada yang berani menyentuh.',passiveSkill:{name:'Komando Lapangan',description:'Sewa yang dibayar pemain lain kepadamu naik 15%, dan kamu kebal penjara (cooldown 4 giliran).',type:'combo',cooldown:4,maxUses:0,parts:[{name:'Garda Depan',type:'rentBoost',value:0.15},{name:'Kebal Hukum',type:'jailImmune',value:1,cooldown:4}]},activeSkill:{name:'Operasi Gabungan',description:'Rebut Rp400 rb (40) dari pemain terkaya dan sewa berikutnya yang harus kamu bayar jadi gratis.',type:'combo',cooldown:8,maxUses:3,parts:[{type:'stealRich',value:40},{type:'shieldRent',value:1}]}},
  {id:'konglomerat',n:'Konglomerat',e:'💎',t:'legend',p:.4,cash:3000,d:'Taipan dengan kerajaan bisnis di mana-mana.',passiveSkill:{name:'Kerajaan Bisnis',description:'Sewa yang dibayar pemain lain kepadamu naik 15%, dan tiap membeli properti dapat cashback 10%.',type:'combo',cooldown:0,maxUses:0,parts:[{name:'Jaringan Usaha',type:'rentBoost',value:0.15},{name:'Diskon Pemasok',type:'buyBack',value:0.1}]},activeSkill:{name:'Suntik Modal',description:'Terima Rp1 jt (100) dan biaya upgrade lahan berikutnya diskon 40%.',type:'combo',cooldown:9,maxUses:2,parts:[{type:'cash',value:100},{type:'upgDisc',value:0.4}]}},
  {id:'presiden',n:'Presiden',e:'🇮🇩',t:'supreme',p:.15,cash:3500,d:'Pemimpin tertinggi negara. Kebal pajak dan bisa menasionalisasi properti lawan.',passiveSkill:{name:'Imunitas Negara',description:'Otomatis kebal pajak petak. Cooldown 3 giliran.',type:'taxImmune',value:1,cooldown:3,maxUses:0},activeSkill:{name:'Nasionalisasi',description:'Ambil alih properti lawan yang sedang kamu pijak dengan setengah harga ambil alih biasa.',type:'nationalize',value:0.5,cooldown:10,maxUses:2}},
  /* --- Supreme baru --- */
  {id:'suara',n:'Suara Rakyat',e:'🗳️',t:'supreme',p:.15,cash:3200,d:'Kedaulatan ada di tangan rakyat. Satu-satunya yang bisa menandingi Presiden.',passiveSkill:{name:'Kedaulatan Rakyat',description:'Menetralkan Imunitas Negara (kebal pajak) milik Presiden dan sejenisnya selama kamu masih bermain; propertimu kebal Nasionalisasi; sewa yang kamu bayar -10%; Hak Angket: sekali tiap 3 giliran sewa yang kamu bayar dipotong 50%.',type:'combo',cooldown:3,maxUses:0,parts:[{name:'Anti Imunitas',type:'antiImmune',value:1},{name:'Tameng Rakyat',type:'natShield',value:1},{name:'Suara Mayoritas',type:'rentCut',value:0.1},{name:'Hak Angket',type:'rentVeto',value:0.5,cooldown:3}]},activeSkill:{name:'Reformasi',description:'Lengserkan Presiden: pasifnya dicabut 3 giliran, skill aktifnya dikunci (cooldown penuh) dan Rp300 rb (30) disita. Ditambah donasi Rp50 rb (5) dari tiap lawan dan sewa berikutnya gratis (tetap bisa dipakai tanpa Presiden).',type:'combo',cooldown:10,maxUses:2,parts:[{name:'Lengserkan',type:'counterPres',value:3,take:30,opt:true},{name:'Donasi Rakyat',type:'stealAll',value:5},{name:'Perisai Rakyat',type:'shieldRent',value:1}]}},
  {id:'wapres',n:'Wakil Presiden',e:'🎩',t:'supreme',p:.1,cash:3000,d:'Orang nomor dua yang selalu siap menggantikan.',passiveSkill:{name:'Pendamping Negara',description:'Pajak petak dan denda kartu yang kamu bayar -60%, dapat Rp200 rb (20) tiap melewati Mulai, dan sewa yang kamu bayar -10%.',type:'combo',cooldown:0,maxUses:0,parts:[{name:'Anggaran Wapres',type:'taxCut',value:0.6},{name:'Tunjangan Jabatan',type:'startBonus',value:20},{name:'Fasilitas Negara',type:'rentCut',value:0.1}]},activeSkill:{name:'Kunjungan Kenegaraan',description:'Langsung melaju ke Mulai dan terima gaji, plus uang saku dinas Rp500 rb (50).',type:'combo',cooldown:9,maxUses:2,parts:[{type:'tol',value:0},{type:'cash',value:50}]}},
  {id:'ketuamk',n:'Ketua MK',e:'⚖️',t:'supreme',p:.1,cash:3000,d:'Ketua Mahkamah Konstitusi. Putusannya final dan mengikat, tak ada yang bisa membantah.',passiveSkill:{name:'Putusan Final',description:'Kebal penjara (cooldown 3 giliran), propertimu kebal Nasionalisasi, dan pajak petak & denda kartu yang kamu bayar -50%.',type:'combo',cooldown:3,maxUses:0,parts:[{name:'Kebal Hukum',type:'jailImmune',value:1,cooldown:3},{name:'Uji Materi',type:'natShield',value:1},{name:'Putusan Pajak',type:'taxCut',value:0.5}]},activeSkill:{name:'Putusan Sela',description:'Dua sewa berikutnya yang harus kamu bayar jadi gratis, dan bebas penjara / jadi kartu bebas penjara.',type:'combo',cooldown:10,maxUses:2,parts:[{type:'shieldRent',value:2},{type:'jailKey',value:1}]}},
  /* --- DIVINE GODLY: gabungan skill Common + Supreme. Peluang super kecil, tanpa pity. --- */
  {id:'elite',n:'Elite Global',e:'🌐',t:'divine',p:.03,cash:5000,d:'Penguasa bayangan di balik layar dunia. Uang, kuasa, dan segalanya dalam satu tangan.',passiveSkill:{name:'Tatanan Dunia Baru',description:'Gabungan: Imunitas Negara (kebal pajak, cooldown 3) + Tameng Rakyat (propertimu kebal Nasionalisasi) + Hemat Rakyat (sewa dibayar -10%) + Iba Hati (uang < Rp1,2 jt → sewa dibayar -50%) + Uang Saku (+Rp100 rb tiap melewati Mulai).',type:'combo',cooldown:3,maxUses:0,parts:[{name:'Imunitas Negara',type:'taxImmune',value:1,cooldown:3},{name:'Tameng Rakyat',type:'natShield',value:1},{name:'Hemat Rakyat',type:'rentCut',value:0.1},{name:'Iba Hati',type:'poorRentCut',value:0.5,limit:120},{name:'Uang Saku',type:'startBonus',value:10}]},activeSkill:{name:'Kuasa Global',description:'Gabungan: Tabungan Darurat (+Rp500 rb) + Mengemis Massal (Rp80 rb dari tiap lawan) + Proyek Desa (upgrade berikutnya diskon 50%) + Nasionalisasi (bila berdiri di properti lawan: ambil alih setengah harga).',type:'combo',cooldown:8,maxUses:3,parts:[{name:'Tabungan Darurat',type:'cash',value:50},{name:'Mengemis Massal',type:'stealAll',value:8},{name:'Proyek Desa',type:'upgDisc',value:0.5,opt:true},{name:'Nasionalisasi',type:'nationalize',value:0.5,opt:true}]}}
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
  /* v7.4: data misi harian (dm), streak (sk), statistik (st) dari harian.js. Diteruskan utuh supaya tidak hilang walau harian.js belum termuat; divalidasi harian.js saat dibaca. */
  ['dm','sk','st','bq'].forEach(k=>{try{if(o[k]&&typeof o[k]==='object'&&JSON.stringify(o[k]).length<3000)g[k]=JSON.parse(JSON.stringify(o[k]))}catch(e){}});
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
async function push(){
  try{if(!G||!O().gsave)return;
    if(O().gfresh)await O().gfresh();                       /* ambil metadata terbaru dari server dulu */
    const R=san(O().gmeta&&O().gmeta());if(R&&R.rev>=G.rev)return;
    const ok=await O().gsave(G);
    if(ok===false){clearTimeout(syncT);syncT=setTimeout(push,6000)}   /* gagal simpan ke akun: coba lagi */
  }catch(e){clearTimeout(syncT);syncT=setTimeout(push,6000)}}

/* ===== v7.5: beli kosmetik (papan & stik Walliard) =====
   buy(harga, fn): koin dipotong + fn(g) mengubah data akun + simpan, SEKALI jalan (tidak ada koin hilang tanpa barang).
   harga 0 = hanya menyimpan perubahan (mis. ganti stik yang dipakai). */
function buy(price,fn){
  const g=ld();if(!g)return{err:'login'};
  price=ni(price,0,1e7);if(g.coins<price)return{err:'coin',have:g.coins};
  const bak=JSON.stringify(g);
  try{g.coins-=price;fn(g)}catch(e){try{Object.keys(g).forEach(k=>delete g[k]);Object.assign(g,JSON.parse(bak))}catch(x){}return{err:'fail'}}
  save();coinsEvt(g);return{ok:1,coins:g.coins}}

/* ===== tarik gacha ===== */
function roll(g){
  /* pity Rare+/Legend hanya memilih dari Rare & Legend, jadi Supreme & Divine tidak pernah ikut pity */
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
    g.pull++;g.pr=(c.t==='rare'||c.t==='legend'||c.t==='supreme'||c.t==='divine')?0:g.pr+1;g.pl=(c.t==='legend'||c.t==='supreme'||c.t==='divine')?0:g.pl+1;
    res.push({c,isNew,refund})}
  g.coins=Math.min(1e7,g.coins+back);
  save();
  return{res,cost,back}}
function equip(id){const g=ld();if(!g||!g.own[id])return false;g.cls=id;save();return true}

/* ===== hadiah koin setelah permainan ===== */
function finish(S,winner){
  const g=ld();if(!S||!S.pl)return '';
  if(!g){const hb=!(O().on&&O().on())&&S.pl.some(p=>p.bot);return hb?'<p class="gwin">⚠️ Masuk dengan akun Google dulu agar koin hadiah tersimpan.</p>':''}
  const on=!!(O().on&&O().on());
  let seat=-1,bots=0,humans=0;
  if(on)return '';   /* online: hadiah ditangani GCH.podium (v7.2) */
  else{bots=S.pl.filter(p=>p.bot).length;if(bots<1)return '';seat=S.pl.findIndex(p=>!p.bot)}
  if(seat<0||seat>=S.pl.length)return '';
  const gid=S.gid||('x'+S.pl.length+'-'+Date.now().toString(36));
  if(g.done.indexOf(gid)>=0)return '';
  const won=S.pl.indexOf(winner)===seat;
  try{window.AWD&&AWD.rec({id:gid,game:'mono',rank:won?1:0,n:S.pl.length,online:0})}catch(e){}   /* v7.4: misi harian & statistik (peringkat tak diketahui bila kalah) */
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

/* ===== HADIAH PERTANDINGAN ONLINE (v7.2) =====
   Semua pemain yang bertahan sampai game selesai dapat koin menurut peringkat.
   Pemain yang sengaja keluar di tengah permainan (ONL.leave) TIDAK dapat.
   Besar hadiah dihitung ulang di server (fungsi SQL claim_match_reward). Angka MR di bawah
   HARUS sama dengan angka di supabase-setup.sql. Saldo tetap disimpan di metadata akun (ld()/save()). */
const MR={base:[150,100,70,50],win:30,lapEach:5,lapMax:50};   // juara 1,2,3, juara 4 dst. | bonus menang | bonus per putaran | batas bonus putaran
/* v7.3: mode durasi 30 menit: koin tetap menurut juara (aset terbanyak = juara 1). HARUS sama dengan fungsi SQL (supabase-mode-durasi.sql) */
const TM=[500,350,250,175,120,80,50,30];
function mrCalc(rank,laps,mode){      // rank mulai dari 1
  if(mode==='time'){const b=TM[Math.min(Math.max(1,rank|0),TM.length)-1];return{base:b,win:0,lap:0,total:b}}
  const base=MR.base[Math.min(rank,MR.base.length)-1];
  const win=rank===1?MR.win:0;
  const lap=Math.min(MR.lapMax,Math.max(0,laps|0)*MR.lapEach);
  return{base,win,lap,total:base+win+lap}}
/* kekayaan bersih = uang tunai + harga properti + nilai bangunan (rumus sama dengan papan peringkat di index.html) */
function netWorth(S,k){
  try{const p=S.pl[k];let v=p.c||0;
    B.forEach((x,i)=>{if(S.own[i]==k)v+=x.p+(S.lv[i]||0)*(x.t=='p'?bc(i):0)});
    return v}catch(e){return 0}}
/* urutan akhir: yang masih bertahan dulu (kekayaan terbesar di atas), lalu yang bangkrut paling akhir (S.pl[k].od = urutan bangkrut) */
function rankMatch(S){
  const rows=S.pl.map((p,k)=>({k,p,out:!!p.out,od:p.od||0,nw:netWorth(S,k),laps:p.laps||0}));
  rows.sort((a,b)=>(a.out-b.out)||(b.od-a.od)||(b.nw-a.nw)||(a.k-b.k));
  rows.forEach((r,i)=>r.rank=i+1);
  return rows}
const coinsEvt=g=>{try{document.querySelectorAll('.gcoin').forEach(e=>{e.textContent='🪙 '+g.coins+' koin'});
  window.dispatchEvent(new CustomEvent('aw:coins',{detail:{coins:g.coins}}))}catch(e){}};
/* klaim hadiah milik pemain ini saja. st: ok | dup | left | nologin | limit | err */
async function claimMatch(S,info,me){
  const g=ld();if(!g)return{st:'nologin'};
  if(info.off){                                          // v7.3: mode durasi offline / lawan bot -> koin langsung ke akun ini
    const res=mrCalc(me.rank,me.laps,S.mode);
    if(g.done.indexOf(S.gid)>=0)return{st:'dup',res};
    g.coins=Math.min(1e7,g.coins+res.total);g.done.push(S.gid);if(g.done.length>30)g.done.shift();save();coinsEvt(g);return{st:'ok',res}}
  let left=null;try{left=JSON.parse(localStorage.getItem('aw_left')||'null')}catch(e){}
  if(left===S.gid)return{st:'left'};                      // keluar di tengah game: tidak dapat hadiah
  if(g.done.indexOf(S.gid)>=0)return{st:'dup',res:mrCalc(me.rank,me.laps,S.mode)};   // sudah diklaim di perangkat ini
  const sb=O().sb&&O().sb();if(!sb)return{st:'err',msg:'Supabase belum siap.'};
  /* ambil ulang saldo SETELAH await (objek g lama bisa sudah diganti oleh ld()) lalu tambah koin & simpan */
  const credit=res=>{const g2=ld();if(!g2)return false;g2.coins=Math.min(1e7,g2.coins+res.total);g2.done.push(S.gid);if(g2.done.length>30)g2.done.shift();save();coinsEvt(g2);return true};
  const markDone=()=>{const g2=ld();if(!g2)return;if(g2.done.indexOf(S.gid)<0){g2.done.push(S.gid);if(g2.done.length>30)g2.done.shift();save()}};
  const noFn=er=>/PGRST202|42883|schema cache|could not find the function/i.test(((er&&er.message)||'')+' '+((er&&er.code)||''));
  try{
    const {data,error}=await sb.rpc('claim_match_reward',{p_match_id:info.code+'-'+S.gid,p_room:info.code,p_rank:me.rank,p_players:S.pl.length,p_laps:me.laps,p_mode:S.mode==='time'?'time':'normal'});
    if(error){
      /* fungsi SQL claim_match_reward belum dibuat di Supabase: hitung hadiah di perangkat (anti-ganda lewat g.done) */
      if(noFn(error)){const res=mrCalc(me.rank,me.laps,S.mode);return credit(res)?{st:'ok',res}:{st:'nologin'}}
      return{st:'err',msg:error.message}}
    const r=data||{};
    if(r.reason==='limit')return{st:'limit'};
    if(r.claimed){
      const res={base:+r.base||0,win:+r.win_bonus||0,lap:+r.lap_bonus||0,total:+r.total||0};
      if(!res.total)Object.assign(res,mrCalc(me.rank,me.laps,S.mode));   /* server tidak mengirim angka: pakai hitungan lokal */
      return credit(res)?{st:'ok',res}:{st:'nologin'}}
    if(r.reason==='duplicate'||r.reason==='already'){markDone();return{st:'dup',res:mrCalc(me.rank,me.laps,S.mode)}}
    return{st:'err',msg:'Server menolak klaim ('+(r.reason||'tanpa alasan')+')'}
  }catch(e){return{st:'err',msg:e&&e.message||String(e)}}}
/* ---------- tampilan podium ---------- */
function podCss(){if(document.getElementById('podcss'))return;const s=document.createElement('style');s.id='podcss';s.textContent=`
#pod{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 40%,#2a120acc,#000d);font-family:'Fredoka','Baloo 2',Nunito,system-ui,sans-serif;font-weight:600;overflow:auto}
#pod .pc{width:100%;max-width:420px;max-height:100%;overflow:auto;box-sizing:border-box;padding:16px 14px;text-align:center;color:#3b2314;background:linear-gradient(#fff6dc,#f9e2b0);border:5px solid #3b2314;border-radius:26px;box-shadow:0 8px 0 #1e0f07,0 16px 30px #000a,inset 0 0 0 3px #f6b73c;animation:podin .5s cubic-bezier(.3,1.5,.5,1)}
@keyframes podin{from{opacity:0;transform:scale(.8) translateY(20px)}}
#pod h3{margin:0 0 2px;font-size:22px}
#pod .ps{font-size:13px;opacity:.8;margin:0 0 8px}
#pod .pr{display:flex;align-items:center;gap:8px;text-align:left;background:#fffdf5;border:3px solid #3b2314;border-radius:14px;padding:6px 8px;margin:6px 0;animation:podrow .4s both}
#pod .pr.me{background:#fff1b8;border-color:#d4163c;box-shadow:0 0 0 2px #f6b73c}
#pod .pr.away{opacity:.55}
@keyframes podrow{from{opacity:0;transform:translateX(-18px)}}
#pod .pk{flex:none;width:34px;text-align:center;font-size:24px;line-height:1}
#pod .pn{flex:1;min-width:0}
#pod .pn b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
#pod .pn small{display:block;font-size:11px;opacity:.8;line-height:1.25}
#pod .pt{flex:none;text-align:right;font-size:18px;font-weight:700;color:#8a5a00;min-width:64px}
#pod .pt small{display:block;font-size:10px;font-weight:600;color:#3b2314;opacity:.7}
#pod .bal{margin:10px 0 4px;padding:8px;border:3px dashed #3b2314;border-radius:14px;background:#fff6c8;font-size:15px}
#pod .bal b{font-size:24px;color:#8a5a00}
#pod .pm{font-size:13px;margin:4px 0;min-height:18px}
#pod .pm.bad{color:#b3261e}
#pod button{display:block;width:100%;margin-top:8px;padding:10px;font-family:inherit;font-weight:700;font-size:16px;color:#3b2314;background:linear-gradient(#ffe08a,#f6b73c);border:3px solid #3b2314;border-radius:999px;box-shadow:0 4px 0 #3b2314}
#pod button:active{transform:translateY(3px);box-shadow:0 1px 0 #3b2314}
#pod button.sec{background:#fff;font-size:14px}
#pod button[hidden]{display:none}
@media(prefers-reduced-motion:reduce){#pod .pc,#pod .pr{animation:none}}`;document.head.appendChild(s)}
const medal=r=>r===1?'🥇':r===2?'🥈':r===3?'🥉':r+'.';
function countUp(el,from,to,ms,fmt){
  fmt=fmt||(v=>v);
  if(from===to||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)){el.textContent=fmt(to);return}
  const t0=performance.now();
  const f=now=>{const p=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=fmt(Math.round(from+(to-from)*e));if(p<1)requestAnimationFrame(f)};
  requestAnimationFrame(f)}
let PODG='';
/* tampilkan podium. Mengembalikan Promise berisi pilihan pemain: 'gacha' | 'again' | 'menu' */
function podium(S){
  if(!S||!S.pl||!S.gid)return Promise.resolve('menu');
  if(PODG===S.gid)return new Promise(()=>{});          // sudah tampil untuk pertandingan ini: jangan tampilkan / tutup dua kali
  PODG=S.gid;
  let info=O().info&&O().info();
  if(!info&&S.mode==='time'){const sx=S.pl.findIndex(p=>!p.bot);info={code:'',seat:sx<0?0:sx,off:1}}   // offline / lawan bot: koin untuk pemain manusia pertama (akun yang login)
  if(!info)return Promise.resolve('menu');
  const rows=rankMatch(S),me=rows.find(r=>r.k===info.seat);
  try{const onl=!!(O().on&&O().on());if(me&&(onl||S.pl.some(p=>p.bot)))window.AWD&&AWD.rec({id:'mp'+S.gid,game:'mono',rank:me.rank,n:S.pl.length,online:onl?1:0})}catch(e){}   /* v7.4 */
  /* pemain lain yang sudah tidak ada di room (keluar/terputus) ditandai & tidak ditampilkan dapat koin */
  rows.forEach(r=>{r.away=r.k!==info.seat&&!!(O().absent&&O().absent(r.k));r.rw=r.away?{base:0,win:0,lap:0,total:0}:mrCalc(r.rank,r.laps,S.mode)});
  const g=ld(),before=g?g.coins:0;
  podCss();
  let el=document.getElementById('pod');if(el)el.remove();
  el=document.createElement('div');el.id='pod';document.body.appendChild(el);
  const esc_=s=>typeof esc==='function'?esc(s):String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>typeof m==='function'?m(v):String(v);
  const win=rows[0],TMODE=S.mode==='time';
  const rwTxt=r=>TMODE?'Hadiah juara '+r.rank:('Peringkat '+r.rw.base+(r.rw.win?' · Menang +'+r.rw.win:'')+' · Putaran +'+r.rw.lap);
  const rowHtml=r=>{const c=r.p.cls&&get(r.p.cls);
    return `<div class="pr${r.k===info.seat?' me':''}${r.away?' away':''}" style="animation-delay:${(r.rank-1)*.12}s" data-k="${r.k}">
    <div class="pk">${medal(r.rank)}</div>
    <div class="pn"><b>${c?c.e+' ':''}${esc_(r.p.n)}${r.k===info.seat?' (kamu)':''}</b>
    <small>${r.out?'💥 Bangkrut':(TMODE?'💰 Aset ':'💰 ')+money(r.nw)} · 🔄 ${r.laps} putaran</small>
    <small class="pd">${r.away?'🚪 Keluar dari ruang · tanpa hadiah':rwTxt(r)}</small></div>
    <div class="pt"><span class="pv">${r.away?'0':'+0'}</span><small>🪙 koin</small></div></div>`};
  el.innerHTML=`<div class="pc"><h3>${S.tup?'⏱ Waktu habis! ':''}🏆 ${esc_(win.p.n)} juara!</h3><p class="ps">${TMODE?'Peringkat berdasarkan aset terbanyak':'Peringkat akhir'} &amp; hadiah koin</p>
  <div id="podl">${rows.map(rowHtml).join('')}</div>
  <div class="bal">Saldo koinmu: <b id="podb">🪙 ${before}</b></div>
  <div class="pm" id="podm">Menghitung hadiah…</div>
  <button id="podr" class="sec" hidden>🔄 Coba klaim lagi</button>
  <button id="podg" data-a="gacha">🎰 Ke Gacha</button>
  <button id="poda" class="sec" data-a="again">🔁 Main Lagi</button>
  <button id="podx" class="sec" data-a="menu">🏠 Menu Utama</button></div>`;
  return new Promise(res=>{
    const $p=id=>document.getElementById(id);
    el.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;el.remove();res(b.dataset.a)};
    /* animasi angka koin tiap baris, naik berurutan */
    const animRows=()=>rows.forEach(r=>{if(r.away)return;const pv=el.querySelector('.pr[data-k="'+r.k+'"] .pv');
      setTimeout(()=>{if(pv)countUp(pv,0,r.rw.total,900,v=>'+'+v)},350+(r.rank-1)*120)});
    const run=async()=>{
      $p('podr').hidden=true;$p('podm').className='pm';$p('podm').textContent='Menghitung hadiah…';
      const c=await claimMatch(S,info,me);
      const pm=$p('podm');
      if(c.st==='ok'||c.st==='dup'){
        if(c.res&&c.res.total){me.rw=c.res}                // pakai angka resmi dari server untuk barismu
        const pv=el.querySelector('.pr[data-k="'+me.k+'"] .pd');
        if(pv)pv.textContent=rwTxt(me);
        animRows();
        const g3=ld(),after=g3?g3.coins:before;
        setTimeout(()=>countUp($p('podb'),before,after,1300,v=>'🪙 '+v),900);
        pm.textContent=c.st==='ok'?`✅ +${me.rw.total} koin masuk ke akunmu!`:'ℹ️ Hadiah pertandingan ini sudah pernah diklaim.';
      }else{
        animRows();
        if(c.st==='left'){pm.className='pm bad';pm.textContent='🚪 Kamu keluar di tengah permainan, jadi tidak mendapat hadiah.'}
        else if(c.st==='nologin'){pm.className='pm bad';pm.textContent='Masuk dengan akun Google dulu agar koin tersimpan.'}
        else if(c.st==='limit'){pm.className='pm bad';pm.textContent='Batas klaim harian tercapai. Coba lagi besok.'}
        else{pm.className='pm bad';pm.textContent='Gagal klaim hadiah: '+(c.msg||'koneksi bermasalah')+'. Jangan tutup halaman ini.';$p('podr').hidden=false}
        if(c.st!=='err'){const pv=el.querySelector('.pr[data-k="'+me.k+'"] .pv');if(pv)pv.textContent='0'}
      }};
    $p('podr').onclick=run;
    run()})}

/* ===== HADIAH GAME ONLINE LAIN (Ludo & Ular Tangga) =====
   o:{id:id unik pertandingan (maks 24 huruf), won:true/false, humans:jumlah pemain}
   Angka mengikuti pengaturan admin (onWin/onExtra/onCap/onLose). Anti ganda lewat g.done. */
function rewardOG(o){
  const g=ld();if(!g||!o||!o.id)return{st:'nologin'};
  if(g.done.indexOf(o.id)>=0)return{st:'dup'};
  const r=RW.on,cnt=Math.max(0,(o.humans|0)-2);
  const n=o.won?Math.min(r.cap,r.win+r.extra*cnt):r.lose;
  g.coins=Math.min(1e7,g.coins+n);g.done.push(o.id);if(g.done.length>30)g.done.shift();
  save();coinsEvt(g);return{st:'ok',n,won:!!o.won}}

/* ===== HADIAH JUARA (Ludo & Ular Tangga, offline lawan bot + online) =====
   Juara 1 = 500 koin, juara 2 = 350, juara 3 = 250, dst. (tabel TM di atas, sama dengan mode durasi Allwapoly).
   o:{id:id unik pertandingan (maks 24 huruf), rank:peringkat mulai 1}
   Anti ganda lewat g.done. Mengembalikan {st:'ok',n,rank} | {st:'dup'} | {st:'nologin'} */
function rewardRank(o){
  const g=ld();if(!g||!o||!o.id)return{st:'nologin'};
  if(g.done.indexOf(o.id)>=0)return{st:'dup'};
  const rank=Math.min(Math.max(1,o.rank|0),TM.length),n=TM[rank-1];
  g.coins=Math.min(1e7,g.coins+n);g.done.push(o.id);if(g.done.length>30)g.done.shift();
  save();coinsEvt(g);return{st:'ok',n,rank}}
/* v7.4: tambah koin dari fitur lain (misi harian, streak). n boleh negatif. Mengembalikan saldo baru. */
function addCoins(n){const g=ld();if(!g)return 0;n=Math.floor(+n)||0;g.coins=Math.min(1e7,Math.max(0,g.coins+n));save();coinsEvt(g);return g.coins}
const medalTxt=r=>r===1?'🥇':r===2?'🥈':r===3?'🥉':r+'.';
/* HTML ringkas hadiah untuk dialog akhir permainan (offline) */
function rankHtml(o){
  const r=rewardRank(o);
  if(r.st==='ok')return `<p class="gwin">🪙 +${r.n} koin · ${medalTxt(r.rank)} juara ${r.rank}${r.rank===1?' · hadiah utama!':''}</p>`;
  if(r.st==='nologin')return '<p class="gwin">⚠️ Masuk dengan akun Google dulu agar koin hadiah tersimpan.</p>';
  return ''}

window.GCH={addCoins,buy,save:()=>save(),rewardOG,rewardRank,rankHtml,rewardTable:TM.slice(),CL,T:TIERS,get,pf,fx,skillHtml,ld,pull,equip,finish,apply,sync:push,podium,rankMatch,mrCalc,
  skillCd:SKILL_CD,cost:{one:PULL_COST,ten:PULL10_COST},pity:{rare:PITY_RARE,legend:PITY_LEGEND},base:BASE_CASH,
  cfg:o=>{try{if(o.priceK!=null)PRICE_K=+o.priceK;RW.bot.win=+o.botWin;RW.bot.extra=+o.botExtra;RW.bot.cap=+o.botCap;RW.bot.lose=+o.botLose;RW.on.win=+o.onWin;RW.on.extra=+o.onExtra;RW.on.cap=+o.onCap;RW.on.lose=+o.onLose}catch(e){}},
  cur:()=>{const g=ld();return g?get(g.cls):null},
  coins:()=>{const g=ld();return g?g.coins:0}};
})();
