/* Allwapoly - Ular Tangga Nusantara (v4, offline + bot, token gambar, peta Allwapoly, tali tambang isu, dek Kesempatan & Dana Umum)
   Papan 100 petak: tangga = isu nasional yang menguntungkan, ular = isu nasional yang merugikan.
   Skill pasif + aktif diambil dari kelas gacha (GCH) milik pemain. Semua angka bisa diubah di bagian DATA.
   Dibuka dari tombol "Ular Tangga Nusantara" di menu utama (data-ut="open"). */
(()=>{
/* CATATAN: hadiah koin offline selalu aktif (lihat win() -> GCH.rankHtml). Konstanta UT_COIN lama dihapus karena tidak pernah dipakai. */
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rnd=n=>1+Math.floor(Math.random()*n);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
const S_=n=>call('sfx',n),V=t=>call('say',t);
const COL=['#e63946','#2a7de1','#2fa84f','#f4a300','#9b59b6','#1abc9c','#ff6b9d','#6c757d'];
const TKE=['🛵','🚗','🛺','🚲','🛴','🚌','🚁','⛵'];
const OX=[-2.4,0,2.4,-2.4,0,2.4,-1.2,1.2],OY=[-2.1,-2.1,-2.1,2.1,2.1,2.1,0,0];
const F=['','⚀','⚁','⚂','⚃','⚄','⚅'];
const RC=['#ffe9b0','#d8f0c8','#cfe8ff','#ffd9e4','#e6dcff','#fff1a8','#c9f2ea','#ffe0c2','#dbe8c0','#f3d9ff'];
const ISL=['Aceh','Sumatra','Banten','Jawa Barat','Jawa Tengah','Jawa Timur','Bali','Kalimantan','Sulawesi','Papua'];

/* ================= DATA ================= */
/* tangga: [dari, ke, nama isu, ikon] */
const LAD=[[4,25,'Bansos Tersalur','🎁'],[13,46,'Proyek Strategis Nasional','🏗️'],[27,53,'Insentif Program MBG','🍱'],[33,49,'Stimulus UMKM','🛍️'],[42,63,'Subsidi Energi','⚡'],[50,69,'Beasiswa KIP Kuliah','🎓'],[62,81,'Tol Trans-Jawa','🛣️'],[74,92,'Hilirisasi Nikel','🏭']];
/* ular: [kepala, ekor, nama isu, ikon, 1 = isu pajak/anggaran (kebal bagi DPR), gaya gambar (lihat SST)] */
const SNK=[[98,79,'Tarik Tambang Wapres','🪢',0,'tali'],[95,75,'Efisiensi Anggaran','📉',1,'grafik'],[91,71,'PPN Naik','🧾',1,'nota'],[87,24,'Karhutla','🔥',0,'api'],[83,52,'Korupsi Merajalela','💸',0,'uang'],[64,38,'Banjir Bandang','🌊',0,'air'],[56,37,'Studi Banding DPR','🤑',1,'uang'],[48,26,'Harga Beras Naik','🍚',0,'beras'],[16,6,'Macet Jakarta','🚗',0,'macet']];
const PARKT=[36,77];
/* dua tumpukan kartu seperti Allwapoly: Kesempatan dan Dana Umum. k: mv=maju/mundur, skip, cd, helpLast, swapLead; tax=1 isu pajak/anggaran */
const DECKS=[
{id:'ks',n:'Kesempatan',i:'❓',cells:[8,30,58,85],cards:[
{i:'🍱',t:'Program MBG berjalan lancar di daerahmu! Maju 3 petak.',k:'mv',v:3},
{i:'🚆',t:'Naik kereta cepat Whoosh! Maju 6 petak.',k:'mv',v:6},
{i:'🛣️',t:'Tol baru dibuka, perjalanan lancar! Maju 5 petak.',k:'mv',v:5},
{i:'🗳️',t:'Pemilu daerah! Tukar posisi dengan pemain terdepan.',k:'swapLead'},
{i:'🔥',t:'Karhutla! Asap pekat, mundur 3 petak.',k:'mv',v:-3},
{i:'🌊',t:'Banjir bandang! Mundur 3 petak.',k:'mv',v:-3},
{i:'📉',t:'Efisiensi anggaran! Mundur 2 petak.',k:'mv',v:-2,tax:1},
{i:'🎰',t:'Judi online merajalela, dompet jebol! Mundur 4 petak.',k:'mv',v:-4},
{i:'🏛️',t:'Isu pergantian wapres bikin pasar bergejolak. Lewati 1 giliran.',k:'skip',v:1}]},
{id:'du',n:'Dana Umum',i:'💰',cells:[19,44,72],cards:[
{i:'🎁',t:'Bansos tunai cair! Maju 4 petak.',k:'mv',v:4},
{i:'🎓',t:'Beasiswa KIP cair! Maju 5 petak.',k:'mv',v:5},
{i:'🏘️',t:'Dana desa cair untuk kampungmu! Maju 3 petak.',k:'mv',v:3},
{i:'🛍️',t:'Bantuan UMKM cair! Maju 2 petak dan lempar dadu lagi.',k:'mv',v:2,x:1},
{i:'⚡',t:'Subsidi energi cair! Cooldown skill berkurang 2 giliran.',k:'cd',v:2},
{i:'🤝',t:'Gotong royong! Pemain paling belakang maju 5 petak.',k:'helpLast',v:5},
{i:'🧾',t:'PPN naik, belanja makin mahal! Mundur 4 petak.',k:'mv',v:-4,tax:1},
{i:'🕵️',t:'Pungli oknum di jalan! Mundur 2 petak.',k:'mv',v:-2},
{i:'🚧',t:'Jalan rusak, perjalanan tertunda. Lewati 1 giliran.',k:'skip',v:1}]}];
const CARDT=[].concat(...DECKS.map(d=>d.cells));
const deckOf=n=>DECKS.find(d=>d.cells.includes(n));
const isBad=k=>(k.k==='mv'&&k.v<0)||k.k==='skip';
const deckList=D=>`<h3>${D.i} Kartu ${D.n}</h3><div class="utl"><p>Ada di petak ${D.cells.join(', ')}. Kartu diambil acak dari tumpukan ini (${D.cards.length} kartu).</p>`+D.cards.map(k=>`<div class="utsr" style="border-left-color:${isBad(k)?'#e03131':'#2f9e44'}"><b>${k.i} ${isBad(k)?'Rugi':'Untung'}</b><span>${E(k.t)}</span>${k.tax?'<em>Isu pajak/anggaran</em>':''}</div>`).join('')+'</div>';
/* skill per kelas gacha. p = pasif, a = aktif (cd = cooldown giliran, max = batas pakai per game) */
const SK={
warga:{pn:'Hemat Rakyat',pd:'Kebal gigitan ular 1× per game.',p:{t:'shield',v:1},an:'Dorongan Rakyat',ad:'Lemparan berikutnya +2 langkah.',a:{t:'bonus',v:2,cd:4,max:3}},
pengemis:{pn:'Iba Hati',pd:'Tertinggal 15 petak atau lebih dari pemain terdepan: tiap lemparan +2 langkah.',p:{t:'rubber',v:15},an:'Minta Perlindungan',ad:'Ular berikutnya dibatalkan.',a:{t:'cancelSnake',v:1,cd:5,max:3}},
kkn:{pn:'Semangat KKN',pd:'Setelah naik tangga, maju 2 petak lagi.',p:{t:'ladderBonus',v:2},an:'Proyek Desa',ad:'Lemparan berikutnya +3 langkah.',a:{t:'bonus',v:3,cd:5,max:3}},
preman:{pn:'Uang Keamanan',pd:'Mendarat di petak lawan: lawan mundur 3 petak.',p:{t:'bump',v:3},an:'Palak',ad:'Pemain terdepan mundur 6 petak.',a:{t:'push',v:6,cd:6,max:3}},
aktivis:{pn:'Solidaritas',pd:'Gigitan ular dipotong 50%.',p:{t:'snakeCut',v:.5},an:'Mogok Massal',ad:'Ular berikutnya dibatalkan.',a:{t:'cancelSnake',v:1,cd:7,max:2}},
buzzer:{pn:'Endorse',pd:'Melempar 5 atau 6 memberi giliran tambahan.',p:{t:'sixPlus',v:5},an:'Trending',ad:'Lemparan berikutnya +4 langkah.',a:{t:'bonus',v:4,cd:5,max:3}},
pedagang:{pn:'Untung Dagang',pd:'Gigitan ular dipotong 25%.',p:{t:'snakeCut',v:.25},an:'Banting Harga',ad:'Langsung ke tangga terdekat di depan dan menaikinya.',a:{t:'ladderNow',v:1,cd:6,max:3}},
buruh:{pn:'Gaji Tetap',pd:'Setelah naik tangga, maju 1 petak lagi.',p:{t:'ladderBonus',v:1},an:'Cuti Bersama',ad:'Pilih sendiri angka dadu berikutnya.',a:{t:'safe',v:1,cd:6,max:3}},
dpr:{pn:'Tunjangan DPR',pd:'Kebal ular dan kartu bertema pajak/anggaran (PPN, Efisiensi, Studi Banding).',p:{t:'taxImmune',v:1},an:'Studi Banding',ad:'Langsung maju 10 petak.',a:{t:'jump',v:10,cd:8,max:3}},
bgn:{pn:'Anggaran Dapur',pd:'Kartu isu buruk dibatalkan 1× per game.',p:{t:'cardShield',v:1},an:'Proyek Strategis',ad:'Langsung ke tangga terdekat di depan dan menaikinya.',a:{t:'ladderNow',v:1,cd:7,max:3}},
mbg:{pn:'Pesanan Tak Sepi',pd:'Setelah naik tangga, maju 3 petak lagi.',p:{t:'ladderBonus',v:3},an:'Pesanan Raksasa',ad:'Dapat giliran tambahan setelah giliran ini.',a:{t:'extraTurn',v:1,cd:8,max:3}},
presiden:{pn:'Imunitas Negara',pd:'Ular pertama tiap 3 giliran dibatalkan.',p:{t:'cycle',v:3},an:'Nasionalisasi',ad:'Tukar posisi dengan pemain terdepan.',a:{t:'swapLeader',v:1,cd:10,max:2}},
gubernur:{pn:'Otonomi Daerah',pd:'Setelah naik tangga, maju 4 petak lagi.',p:{t:'ladderBonus',v:4},an:'Pajak Daerah',ad:'Langsung ke tangga terdekat di depan dan menaikinya.',a:{t:'ladderNow',v:1,cd:6,max:3}},
menteri:{pn:'Kebijakan Fiskal',pd:'Gigitan ular dipotong 40%.',p:{t:'snakeCut',v:.4},an:'Realokasi Anggaran',ad:'Pilih sendiri angka dadu berikutnya.',a:{t:'safe',v:1,cd:6,max:3}},
jenderal:{pn:'Komando Lapangan',pd:'Mendarat di petak lawan: lawan mundur 4 petak.',p:{t:'bump',v:4},an:'Operasi Gabungan',ad:'Pemain terdepan mundur 8 petak.',a:{t:'push',v:8,cd:5,max:3}},
konglomerat:{pn:'Kerajaan Bisnis',pd:'Setelah naik tangga, maju 5 petak lagi.',p:{t:'ladderBonus',v:5},an:'Suntik Modal',ad:'Dapat giliran tambahan setelah giliran ini.',a:{t:'extraTurn',v:1,cd:7,max:3}},
suara:{pn:'Kedaulatan Rakyat',pd:'Kartu isu buruk dibatalkan 2× per game.',p:{t:'cardShield',v:2},an:'Reformasi',ad:'Ular berikutnya dibatalkan.',a:{t:'cancelSnake',v:1,cd:5,max:3}},
wapres:{pn:'Pendamping Negara',pd:'Gigitan ular dipotong 60%.',p:{t:'snakeCut',v:.6},an:'Kunjungan Kenegaraan',ad:'Langsung maju 12 petak.',a:{t:'jump',v:12,cd:7,max:3}},
ketuamk:{pn:'Putusan Final',pd:'Kebal ular dan kartu bertema pajak/anggaran (isu pajak).',p:{t:'taxImmune',v:1},an:'Putusan Sela',ad:'Ular berikutnya dibatalkan.',a:{t:'cancelSnake',v:1,cd:4,max:4}},
elite:{pn:'Tatanan Dunia Baru',pd:'Ular pertama tiap 2 giliran dibatalkan.',p:{t:'cycle',v:2},an:'Kuasa Global',ad:'Tukar posisi dengan pemain terdepan.',a:{t:'swapLeader',v:1,cd:8,max:3}}
};

/* gaya tubuh ular per isu: o = garis tepi, c = warna badan, c2 = corak, w = tebal, da = pola corak, pw = tebal corak, e = ikon di sepanjang badan, hc = warna kepala, fx = animasi */
const SST={
api:{o:'#5c1500',c:'#e8590c',c2:'#ffd43b',w:3.6,da:'2.6 1.4',pw:.55,e:['🔥','🔥','🌋'],hc:'#d9480f',fx:1,d:'Api karhutla menjalar dan menurunkanmu.'},
tali:{o:'#2e1d08',c:'#d6a95a',c2:'#6e4a1d',w:3,da:'.9 1.1',pw:1,e:['🪢'],hc:'#b07a35',d:'Tarik tambang politik menyeretmu turun.'},
uang:{o:'#0a3a1c',c:'#2f9e44',c2:'#d3f9d8',w:3.4,da:'4.2 1.1',pw:.7,e:['💵','💴','💶'],hc:'#2b8a3e',d:'Uang haram melilit dan menyeretmu turun.'},
air:{o:'#0b3a66',c:'#1c7ed6',c2:'#a5d8ff',w:3.4,da:'2 1.4',pw:.5,e:['🌊','🌊','💧'],hc:'#1864ab',fx:1,d:'Air bah menyapu dan menghanyutkanmu.'},
macet:{o:'#1a1d21',c:'#495057',c2:'#ffd43b',w:3.4,da:'1.8 1.2',pw:.14,e:['🚗','🚕','🚌','🛵'],hc:'#343a40',d:'Kemacetan panjang menahanmu dan memundurkanmu.'},
nota:{o:'#5b5b5b',c:'#ffffff',c2:'#adb5bd',w:3.2,da:'1.4 1',pw:.5,e:['🧾','💰'],hc:'#868e96',d:'Pajak membengkak, struk belanja menjeratmu.'},
grafik:{o:'#5c0d0d',c:'#e03131',c2:'#ffc9c9',w:3.2,da:'2.4 1.2',pw:.5,e:['📉','📉','🔻'],hc:'#c92a2a',d:'Anggaran dipangkas, grafik terjun bebas.'},
beras:{o:'#5a4310',c:'#e9c46a',c2:'#fff8e1',w:3.2,da:'.6 1.4',pw:.5,e:['🍚','🌾'],hc:'#c99a2e',d:'Harga beras merangkak naik.'}};
const LM={},SM={};
LAD.forEach(l=>LM[l[0]]={to:l[1],n:l[2],i:l[3]});SNK.forEach(s=>SM[s[0]]={to:s[1],n:s[2],i:s[3],tax:s[4],st:s[5]});

/* ================= STATE ================= */
let ROOT=null,U=null,GEN=0,BT=0,TT=0;
let CFG={n:2,pl:Array.from({length:8},(_,k)=>({name:'',bot:k>0,cls:null,av:null}))};
const PS=p=>SK[p.cls]&&SK[p.cls].p||null,AS=p=>SK[p.cls]&&SK[p.cls].a||null;
const cur=()=>U.pl[U.t];
/* ---------- ONLINE (online-game.js memasang window.OGX saat main online) ---------- */
const ONX=()=>window.OGX&&window.OGX.on?window.OGX:null;
let APPLY=0,HOLD=false,ENDED=0;
const mineU=()=>{const o=ONX();return !o||(!!U&&o.mine(U.t))};
const snapU=()=>({g:'ut',gid:U.gid,t:U.t,d:U.d,rolling:U.rolling?1:0,over:U.over?1:0,win:U.win==null?-1:U.win,chain:U.chain|0,dk:U.dk,log:U.log.slice(-14),pl:U.pl.map((p,k)=>({n:p.n,cls:p.cls,av:p.av,ph:(ONX()&&k===ONX().seat&&MYPH)||p.ph||'',pos:p.pos,skip:p.skip,sh:p.sh,cs:p.cs,free:p.free?1:0,sk:p.sk}))});
/* hanya pemain yang memegang giliran (atau yang baru menyerahkannya) yang mengirim */
function syncU(now){const o=ONX();if(!o||!U||APPLY)return;if(!HOLD&&!mineU())return;o.push(JSON.parse(JSON.stringify(snapU())),now);HOLD=mineU()}
const gname=id=>{try{const c=GCH.get(id);return c?c.e+' '+c.n:id}catch(e){return id}};
const owned=()=>{try{const g=GCH.ld();return g?Object.keys(g.own).filter(k=>SK[k]):['warga']}catch(e){return['warga']}};
const defCls=()=>{try{const c=GCH.cur();return c&&SK[c.id]?c.id:'warga'}catch(e){return'warga'}};
const sl=ms=>{const g=GEN,p=U&&U.pl&&U.pl[U.t],k=p&&p.bot?.6:1;return new Promise(r=>setTimeout(()=>{if(g===GEN)r()},ms*k))};
const log=x=>{if(U){U.log.push(x);syncU()}};
/* dadu 3D: sama persis dengan dadu monopoli Allwapoly (kubus, putaran 0,7 dtk) */
const UPT=[0,[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]],UOR=['','','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)','rotateY(90deg)','rotateY(180deg)'],UFT=['','','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)'];
const ucube=(n,sp)=>{let f='';for(let v=1;v<=6;v++)f+=`<div class="utfc" style="transform:${UFT[v]} translateZ(calc(var(--cs)/2))">`+[1,2,3,4,5,6,7,8,9].map(j=>`<i${UPT[v].includes(j)?' class="pp"':''}></i>`).join('')+'</div>';return `<div class="utcube${sp?' spin':''}" style="transform:${sp?'rotateX(-24deg) rotateY(28deg)':''} ${UOR[n]}">${f}</div>`};
/* gambar token = tk0..tk7.webp (sama dengan token Allwapoly); urutan awal mengikuti pilihan pemain di game utama (AVS) */
const tkA=k=>{try{if(typeof AVS!=='undefined'&&Array.isArray(AVS)&&AVS[k]!=null)return AVS[k]}catch(e){}return k};
/* foto profil online: hanya URL http(s) atau gambar data kecil; selain itu pakai token */
const okPh=u=>{u=String(u||'');return(/^https?:\/\//.test(u)&&u.length<=600)||(/^data:image\//.test(u)&&u.length<=3500)?u:''};
const TKI=(k,c)=>{const p=(U&&U.pl&&U.pl[k])||CFG.pl[k],a=p&&p.av!=null?p.av:k,ph=okPh(p&&p.ph);
return `<img class="tki${c?' '+c:''}" src="${ph?E(ph):'tk'+a+'.webp'}" alt="" draggable="false"${ph?` referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='tk${a}.webp'"`:''}>`};
/* foto profil saya (dari kotak profil di menu utama). Dikirim bersama snapshot supaya pemain lain melihatnya */
let MYPH='';
function stampMe(){const o=ONX();if(!o||!U||!MYPH)return;const p=U.pl[o.seat];if(p)p.ph=MYPH}
function initPh(){MYPH='';const im=document.querySelector('#acct>img');if(!im)return;const u=im.currentSrc||im.src||'';
if(okPh(u)){MYPH=u;return}
if(/^(data:image\/|blob:)/.test(u)){try{const g=new Image();g.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d'),m=Math.min(g.width,g.height);x.drawImage(g,(g.width-m)/2,(g.height-m)/2,m,m,0,0,40,40);const d=c.toDataURL('image/jpeg',.6);if(okPh(d)){MYPH=d;stampMe();if(U){render();syncU()}}}catch(e){}};g.src=u}catch(e){}}}

/* ================= TAMPILAN DASAR ================= */
function modal(h,btns,ai){return new Promise(res=>{const g=GEN,o=document.createElement('div');o.className='utmo';
o.innerHTML='<div class="utmc">'+h+'<div class="utmb"></div></div>';const b=o.querySelector('.utmb');
btns.forEach((t,i)=>{const e=document.createElement('button');e.textContent=t;e.onclick=()=>{o.remove();call('cancelSay');res(i)};b.appendChild(e)});
ROOT.appendChild(o);const p=U&&U.pl&&U.pl[U.t];
if(ai!==null&&p&&p.bot)setTimeout(()=>{if(g===GEN&&o.isConnected){const e=b.children[ai||0];if(e)e.click()}},1500)})}
function toast(h,sub){try{let e=$('utto');if(!e){e=document.createElement('div');e.id='utto';e.className='utto';ROOT.appendChild(e)}
e.innerHTML=h+(sub?'<small>'+sub+'</small>':'');void e.offsetWidth;e.classList.add('on');clearTimeout(TT);TT=setTimeout(()=>e.classList.remove('on'),3200)}catch(x){}}
const ctr=n=>{const i=n-1,r=Math.floor(i/10);let c=i%10;if(r%2)c=9-c;return[(c+.5)*10,(9-r+.5)*10]};
function boardHtml(){let h='';
for(let n=1;n<=100;n++){const i=n-1,r=Math.floor(i/10);let c=i%10;if(r%2)c=9-c;
let ic='',lb='',cls='';if(LM[n]){ic=LM[n].i;cls=' lad'}else if(SM[n]){ic=SM[n].i;cls=' snk'}else if(CARDT.includes(n)){const D=deckOf(n);ic=D.i;lb=D.n;cls=' crd '+D.id}else if(PARKT.includes(n)){ic='🅿️';cls=' prk'}else if(n===100){ic='🏁';cls=' fin'}
h+=`<div class="ut1${cls} ${(r+c)%2?'pa':'pb'}" data-n="${n}" style="grid-area:${10-r}/${c+1}"><s>${n}</s>${ic?`<em>${ic}</em>`:''}${lb?`<u class="lb">${lb}</u>`:n%10===1?`<u>${ISL[r]}</u>`:''}</div>`}
let s='';
SNK.forEach(([a,b,nm,ic,tx,st],i)=>{const S=SST[st]||SST.tali,[x1,y1]=ctr(a),[x2,y2]=ctr(b),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,w=Math.min(3.2,L*.1)*(i%2?-1:1);
const d=`M${x1} ${y1}C${x1+ux*L*.3+nx*w} ${y1+uy*L*.3+ny*w} ${x1+ux*L*.7-nx*w} ${y1+uy*L*.7-ny*w} ${x2} ${y2}`;
/* tali tambang tipis supaya kotak tetap terlihat */
s+=`<path d="${d}" fill="none" stroke="#2e1d08" stroke-width="1.9" stroke-linecap="round" opacity=".85"/><path d="${d}" fill="none" stroke="#e0b868" stroke-width="1.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#7a5326" stroke-width="1.4" stroke-dasharray=".5 .55"/>`;
/* simpul di ujung kepala (petak pemicu) dan cincin kecil di ujung ekor */
s+=`<circle cx="${x1}" cy="${y1}" r="1.5" fill="${S.hc}" stroke="#2e1d08" stroke-width=".5"/><circle cx="${x2}" cy="${y2}" r="1.1" fill="#e0b868" stroke="#2e1d08" stroke-width=".5"/>`});
LAD.forEach(([a,b])=>{const[x1,y1]=ctr(a),[x2,y2]=ctr(b),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy*1.2,ny=ux*1.2;
s+=`<line x1="${x1+nx}" y1="${y1+ny}" x2="${x2+nx}" y2="${y2+ny}" class="rl"/><line x1="${x1-nx}" y1="${y1-ny}" x2="${x2-nx}" y2="${y2-ny}" class="rl"/>`;
for(let t=2.4;t<L-1;t+=3.3){const px=x1+ux*t,py=y1+uy*t;s+=`<line x1="${px-nx}" y1="${py-ny}" x2="${px+nx}" y2="${py+ny}" class="rg"/>`}});
return{cells:h,svg:s}}

/* ================= MENU ================= */
/* layar awal: pilih Offline atau Online */
function showHub(){GEN++;U=null;clearTimeout(BT);call('celebrateStop');
ROOT.innerHTML=`<div class="utmenu"><div class="utcard"><img class="utlogo" src="logo-ulartangga.webp" alt="Ular Tangga"><p>Naik tangga lewat isu yang menguntungkan, hindari tali tambang isu yang merugikan. Sampai petak 100 duluan!</p>
<div class="utmodes"><button type="button" class="utmode" data-ut="hoff"><i>🏠</i><span><b>Offline</b><small>2-8 pemain, 1 perangkat · boleh lawan bot</small></span></button>
<button type="button" class="utmode on" data-ut="hon"><i>🌐</i><span><b>Online</b><small>Main bareng teman beda perangkat · buat atau gabung ruang</small></span></button></div>
<button class="uts2" data-ut="how">❔ Cara main</button><button class="uts2" data-ut="exit">⬅ Kembali ke menu utama</button></div></div>`}
function showMenu(){GEN++;U=null;clearTimeout(BT);call('celebrateStop');
const own=owned();
CFG.pl.forEach((p,k)=>{if(p.av==null)p.av=tkA(k);if(!p.cls||(!p.bot&&!own.includes(p.cls)))p.cls=k===0?defCls():'warga'});
const rows=Array.from({length:CFG.n},(_,k)=>{const p=CFG.pl[k];
return `<div class="utrow"><i data-ut="av" data-v="${k}" title="Ganti gambar token" style="background:${COL[k]}">${TKI(k)}</i><input maxlength="12" data-k="${k}" value="${E(p.name)}" placeholder="${p.bot?'Bot':'Pemain '+(k+1)}">`+
(p.bot?'<span class="utrn">kelas acak</span>':`<select data-c="${k}">${own.map(id=>`<option value="${id}"${p.cls===id?' selected':''}>${E(gname(id))}</option>`).join('')}</select>`)+
`<button class="utbt${p.bot?' on':''}" data-ut="bot" data-v="${k}" title="Jadikan bot">🤖</button></div>`}).join('');
ROOT.innerHTML=`<div class="utmenu"><div class="utcard"><img class="utlogo sm" src="logo-ulartangga.webp" alt="Ular Tangga"><h3>🏠 Offline</h3><p>Atur pemain dan bot. Ketuk gambar token untuk menggantinya.</p>
<div class="utn"><button data-ut="n" data-v="${Math.max(2,CFG.n-1)}"${CFG.n<=2?' disabled':''}>−</button><b>${CFG.n}</b> pemain<button data-ut="n" data-v="${Math.min(8,CFG.n+1)}"${CFG.n>=8?' disabled':''}>+</button></div>
${rows}<button class="utgo" data-ut="go">▶ Mulai Main</button><button class="uts2" data-ut="how">❔ Cara main</button><button class="uts2" data-ut="hub">← Kembali</button></div></div>`}
function how(){return modal('<h3>❔ Cara Main</h3><div class="utl"><p>🎲 Lempar dadu dan jalan. Harus pas di petak 100; kelebihan langkah memantul mundur.</p><p>🪜 <b>Tangga</b> = isu yang menguntungkan, naik ke atas.</p><p>🪢 <b>Tali tambang</b> = isu yang merugikan (karhutla, korupsi, banjir, dll.). Kamu ditarik turun ke ujung tali.</p><p>❓ <b>Kesempatan</b> dan 💰 <b>Dana Umum</b>: ambil kartu isu nasional (maju, mundur, lewati giliran, dll.). Ketuk kotak kartu atau tombol 🃏 Kartu untuk melihat isi semua kartu.</p><p>🅿️ <b>Parkir Bebas</b>: lemparan berikutnya kamu pilih angkanya.</p><p>🎲 Lempar 6 = giliran tambahan (maks. 3×).</p><p>✨ <b>Skill</b> mengikuti kelas gacha. Pasif jalan otomatis, aktif lewat tombol Gunakan Skill sebelum melempar dadu.</p></div>',['Tutup'],null)}

/* ================= MULAI GAME ================= */
function startGame(){
const own=owned(),cl=(()=>{try{return GCH.CL.map(c=>c.id).filter(id=>SK[id])}catch(e){return['warga']}})();
const pl=Array.from({length:CFG.n},(_,k)=>{const c=CFG.pl[k],cls=c.bot?pick(cl):(own.includes(c.cls)?c.cls:'warga'),P=SK[cls].p;
return{n:c.name.trim()||(c.bot?'Bot '+(1+CFG.pl.slice(0,k).filter(x=>x.bot).length):'Pemain '+(k+1)),bot:!!c.bot,cls,av:c.av!=null?c.av:k,pos:0,skip:0,sh:P.t==='shield'?P.v:0,cs:P.t==='cardShield'?P.v:0,free:0,sk:{u:0,cd:0,pcd:0,fresh:0,b:{}}}});
const sh=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),dk={};DECKS.forEach(D=>dk[D.id]={l:sh(D.cards),i:0});
U={gid:'ut'+Math.random().toString(36).slice(2,8),pl,t:0,busy:0,over:0,d:1,rolling:0,extra:0,chain:0,botAct:0,dk,di:0,log:['Selamat bermain Ular Tangga Nusantara!']};
mountU()}
function mountU(){const pl=U.pl,B=boardHtml();
ROOT.innerHTML=`<div class="utg"><div class="uth"><button data-ut="back">🏠 Menu</button><span><img class="utlg" src="logo-ulartangga.webp" alt="Ular Tangga"></span><button data-ut="cards">🃏 Kartu</button><button data-ut="info">ℹ️ Skill</button></div>
<div id="utp"></div>
<div class="utmain"><div class="utcol"><div class="utbw"><div class="utb" id="utb">${B.cells}</div><svg class="utsv" viewBox="0 0 100 100" preserveAspectRatio="none">${B.svg}</svg><div class="utsl">🏁 START</div><div id="utk">${pl.map((p,k)=>`<div class="utt" id="utk${k}" style="background:${COL[k]}">${TKI(k)}</div>`).join('')}</div></div>
<div id="utx"></div></div>
<div class="utside"><div class="utleg">🪜 tangga = isu untung · 🪢 tali tambang = isu rugi · ❓ Kesempatan · 💰 Dana Umum · 🅿️ pilih angka</div><div id="utlg"></div></div></div></div>`;
call('mtStop');call('bgPlay');
place(0);render()}

function place(ms){if(!U)return;U.pl.forEach((p,k)=>{const e=$('utk'+k);if(!e)return;const st=p.pos<1,[x,y]=st?[19+k*6.4,109]:ctr(p.pos);e.style.transitionDuration=ms+'ms';e.style.left=(x+(st?0:OX[k]))+'%';e.style.top=(y+(st?0:OY[k]))+'%'});syncU()}
function panel(){const el=$('utp');el.style.setProperty('--cols',Math.min(U.pl.length,4));el.innerHTML=U.pl.map((p,k)=>{const c=SK[p.cls],s=p.sk,a=c.a;
const st=[p.skip>0?'⛓️'+p.skip:'',p.sh>0?'🛡️×'+p.sh:'',p.free?'🅿️':'',s.b.bonus?'🎲+'+s.b.bonus:'',s.b.safe?'🎯':'',s.b.extra?'➕':''].filter(Boolean).join(' ');
const ss=s.u>=a.max?'habis':s.cd>0?'⏳'+s.cd:'siap';
return `<div class="utpl${k===U.t?' on':''}" style="border-bottom-color:${COL[k]}"><div class="utph"><i style="background:${COL[k]}">${TKI(k)}</i><b>${p.bot?'🤖':''}${E(p.n)}</b></div><div class="utps">📍${p.pos} · ✨${ss} ${st}</div></div>`}).join('')}
function ctl(){const p=cur(),c=can(p),a=AS(p),s=p.sk,lock=U.busy||p.bot||U.over||!mineU(),mine=!p.bot&&mineU()&&!U.over,pick=mine&&(p.free||s.b.safe);
let sb='';if(!p.bot&&mineU()){const left=a.max-s.u;const sub=left<=0?'habis':s.cd>0?'⏳ cooldown '+s.cd+' giliran':'siap · sisa '+left+'×';
sb=`<button class="utskill${c.ok?' rd':''}" data-ut="skill" ${c.ok?'':'disabled'} title="${E(a.ad)}">✨ ${E(SK[p.cls].an)}<small>${E(c.ok?sub:(c.why||sub))}</small></button>`}
$('utx').innerHTML=`<button type="button" class="utdiebtn${mine?'':' off'}${mine&&!lock?' go':''}" data-ut="roll" ${lock?'disabled':''} aria-label="Lempar dadu" style="--pc:${COL[U.t]}"><span class="utdice">${ucube(U.d,U.rolling)}</span>${pick?'<span class="utpk">🎯</span>':''}</button><div class="utsk">${sb}</div>`}
function render(){if(!U)return;panel();ctl();$('utlg').innerHTML=U.log.slice(-8).reverse().map(x=>'<div>'+x+'</div>').join('');
U.pl.forEach((p,k)=>{const e=$('utk'+k);if(e)e.classList.toggle('on',k===U.t)});botKick();syncU()}

/* ================= GERAK & PENDARATAN ================= */
async function walk(p,n){let dir=1;for(let i=0;i<n;i++){if(dir>0&&p.pos>=100)dir=-1;p.pos+=dir;place(250);S_('step');await sl(240)}}
async function slide(p,to,sound){p.pos=to;place(700);if(sound)S_(sound);await sl(750)}
const others=p=>U.pl.filter(q=>q!==p);
const leader=p=>others(p).sort((a,b)=>b.pos-a.pos)[0];
const nextLadder=pos=>{const a=LAD.map(l=>l[0]).filter(x=>x>pos).sort((x,y)=>x-y);return a.length?a[0]:-1};
async function land(p,d){const n=p.pos;if(n<1||n>=100)return;const P=PS(p);
if(LM[n]){const l=LM[n];S_('upgrade');V('Tangga! '+l.n);log(`🪜 ${E(p.n)} naik tangga ${E(l.n)} (${n} → ${l.to})`);
await modal(`<div class="utcd good"><div class="cdh">TANGGA · ISU UNTUNG</div><div class="cdi">${l.i}</div><p><b>${E(l.n)}</b><br>Naik dari petak ${n} ke ${l.to}!</p></div>`,['Naik!']);
await slide(p,l.to,'coin');
if(P&&P.t==='ladderBonus'&&d<2){const b=Math.min(P.v,99-p.pos);if(b>0){toast('✨ '+E(SK[p.cls].pn),'+'+b+' petak setelah tangga');log(`✨ ${E(p.n)} · ${E(SK[p.cls].pn)}: +${b} petak`);await walk(p,b);await land(p,d+1)}}
return}
if(SM[n]){const s=SM[n];let to=s.to,why='';
if(P&&P.t==='taxImmune'&&s.tax)why='👑 '+SK[p.cls].pn+': kebal isu pajak/anggaran!';
else if(p.sh>0){p.sh--;why='🛡️ Perisai menahan gigitan ular!'}
else if(P&&P.t==='cycle'&&!(p.sk.pcd>0)){p.sk.pcd=P.v+1;why='👑 '+SK[p.cls].pn+': ular dibatalkan!'}
else if(P&&P.t==='snakeCut'){to=n-Math.round((n-s.to)*(1-P.v));why='✨ '+SK[p.cls].pn+': gigitan dipotong, turun ke '+to}
S_(why&&to===s.to?'buy':'siren');V('Tali tambang! '+s.n);
await modal(`<div class="utcd bad"><div class="cdh">TALI TAMBANG · ISU RUGI</div><div class="cdi">${s.i}</div><p><b>${E(s.n)}</b><br>${why&&to===s.to?'Petak '+n+' (tali tidak menarik)':'Turun dari petak '+n+' ke '+to}</p>${why?`<p class="utsh">${E(why)}</p>`:''}</div>`,['OK']);
if(why&&to===s.to){log(`🛡️ ${E(p.n)} selamat dari ular ${E(s.n)}`);return}
log(`🐍 ${E(p.n)} digigit ular ${E(s.n)} (${n} → ${to})`);await slide(p,to,null);return}
if(CARDT.includes(n)){await drawCard(p,d,deckOf(n));return}
if(PARKT.includes(n)){p.free=1;S_('buy');V('Parkir bebas!');log(`🅿️ ${E(p.n)} dapat Parkir Bebas: lemparan berikutnya bebas pilih angka`);await modal('<div class="utcd good"><div class="cdh">PARKIR BEBAS</div><div class="cdi">🅿️</div><p>Lemparan berikutnya kamu boleh memilih angka dadu 1–6!</p></div>',['OK'])}}
async function drawCard(p,d,dc){const D=U.dk[dc.id],k=D.l[D.i++%D.l.length],bad=isBad(k),P=PS(p);let sh='';
if(bad){if(P&&P.t==='taxImmune'&&k.tax)sh='👑 '+SK[p.cls].pn+': kebal isu pajak!';else if(p.cs>0){p.cs--;sh='🍱 '+SK[p.cls].pn+': kartu buruk dibatalkan!'}}
S_('chance');V('Kartu '+dc.n+'! '+k.t);
await modal(`<div class="utcd ${bad?'bad':'good'}"><div class="cdh">${E(dc.n.toUpperCase())}</div><div class="cdi">${k.i}</div><p>${E(k.t)}</p>${sh?`<p class="utsh">${E(sh)}</p>`:''}</div>`,['OK']);
log(`${dc.i} ${E(p.n)}: ${E(k.t)}${sh?' ('+E(sh)+')':''}`);if(sh)return;
if(k.k==='mv'){if(k.v>0){await walk(p,Math.min(k.v,99-p.pos))}else{await slide(p,Math.max(1,p.pos+k.v),null)}if(k.x)U.extra=1;if(d<2)await land(p,d+1)}
else if(k.k==='skip')p.skip+=k.v;
else if(k.k==='cd')p.sk.cd=Math.max(0,p.sk.cd-k.v);
else if(k.k==='swapLead'){const l=leader(p);if(l&&l.pos>p.pos){[p.pos,l.pos]=[l.pos,p.pos];place(700);S_('takeover');await sl(750);log(`🔄 ${E(p.n)} bertukar posisi dengan ${E(l.n)}`);if(d<2)await land(p,d+1)}}
else if(k.k==='helpLast'){const z=others(p).sort((a,b)=>a.pos-b.pos)[0];if(z){await walk(z,Math.min(k.v,99-z.pos));log(`🤝 ${E(z.n)} dibantu maju ${k.v} petak`)}}}
async function bump(p){const P=PS(p);if(!P||P.t!=='bump'||p.pos<1||p.pos>=100)return;
for(const q of others(p))if(q.pos===p.pos){q.pos=Math.max(1,q.pos-P.v);place(600);S_('takeover');toast('✨ '+E(SK[p.cls].pn),E(q.n)+' mundur '+P.v+' petak');log(`✨ ${E(p.n)} · ${E(SK[p.cls].pn)}: ${E(q.n)} mundur ${P.v} petak`);await sl(650)}}

/* ================= GILIRAN ================= */
const finalPos=n=>LM[n]?LM[n].to:SM[n]?SM[n].to:n;
function bestPick(p){let b=1,bv=-1e9;for(let d=1;d<=6;d++){let n=p.pos+d;if(n>100)n=200-n;let v=finalPos(n);if(n===100)v=1000;if(v>bv){bv=v;b=d}}return b}
async function doRoll(){if(!U||U.busy||U.over)return;const p=cur();U.busy=1;
try{
if(p.skip>0){p.skip--;S_('nofund');log(`⏭️ ${E(p.n)} melewati giliran`);render();await modal('<div class="utcd bad"><div class="cdh">LEWATI GILIRAN</div><div class="cdi">⛓️</div><p>'+E(p.n)+' tidak bisa bergerak kali ini.</p></div>',['OK']);U.extra=0;await endTurn();return}
let d;const b=p.sk.b;
if(p.free||b.safe){const bot=p.bot;p.free=0;delete b.safe;render();
 d=bot?bestPick(p):1+await modal('<h3>🎯 Pilih angka dadu</h3><p>Pilih langkahmu.</p>',['1','2','3','4','5','6'],null)}
else{U.rolling=1;render();S_('dice');await sl(800);U.rolling=0;d=rnd(6);S_('land')}
U.d=d;let n=d;const P=PS(p);
if(b.bonus){n+=b.bonus;delete b.bonus}
if(P&&P.t==='rubber'){const l=leader(p);if(l&&l.pos-p.pos>=P.v){n+=2;toast('✨ '+E(SK[p.cls].pn),'+2 langkah')}}
log(`🎲 ${E(p.n)} melempar ${d}${n>d?' + '+(n-d)+' (skill)':''}`);render();
await walk(p,n);await land(p,0);await bump(p);
if(p.pos>=100&&p.pos===100){await win(p);return}
const six=d===6||(P&&P.t==='sixPlus'&&d===5);
let ex=U.extra;U.extra=0;if(b.extra){ex=1;delete b.extra}
if(six&&U.chain<2){ex=1;U.chain++;log(`🎉 ${E(p.n)} dapat giliran tambahan`)}
if(ex&&!(six&&U.chain>=2&&false)){U.busy=0;render();return}
await endTurn()
}catch(x){try{console.warn(x)}catch(y){}U.busy=0;U.rolling=0;render()}}
async function endTurn(){const p=cur(),s=p.sk;if(s.fresh)s.fresh=0;else if(s.cd>0)s.cd--;if(s.pcd>0)s.pcd--;
U.t=(U.t+1)%U.pl.length;U.chain=0;U.extra=0;U.busy=0;render()}
async function win(p){U.over=1;U.win=U.pl.indexOf(p);S_('win');call('bgStop');call('celebrate');V(p.n+' menang!');
let rw='';
/* hadiah koin offline: pemain manusia pertama (akun login), wajib ada lawan bot. Juara 1 = pemenang (500 koin), sisanya urut posisi petak. Online dibayar oleh online-game.js */
if(!ONX()&&U.pl.some(q=>q.bot)){const mi=U.pl.findIndex(q=>!q.bot);
 if(mi>=0){const w=U.pl.indexOf(p),rank=w===mi?1:1+U.pl.filter((q,k)=>k!==mi&&(k===w||q.pos>U.pl[mi].pos)).length;
  try{rw=window.GCH&&GCH.rankHtml?GCH.rankHtml({id:U.gid,rank}):''}catch(e){}
  try{window.AWD&&AWD.rec({id:U.gid,game:'ut',rank,n:U.pl.length,online:0})}catch(e){}}}   /* v7.4 */
U.busy=0;render();
const x=await modal(`<h3>🎉🏆 ${E(p.n)} menang!</h3><p>Dia sampai di petak 100, Jakarta!</p>${rw}`,ONX()?['🌐 Keluar Ruang']:['🔁 Main Lagi','🏠 Menu Utama'],null);
call('celebrateStop');if(ONX()){ONX().exit();return}if(x===0)showMenu();else exit()}

/* ================= SKILL AKTIF ================= */
function can(p){const a=AS(p);if(!a)return{ok:0,why:''};const s=p.sk,b=s.b,T=a.t;
if(U.over||p.out)return{ok:0,why:''};
if(s.u>=a.max)return{ok:0,why:'Skill habis ('+a.max+'×)'};
if(s.cd>0)return{ok:0,why:'Cooldown '+s.cd+' giliran'};
if(U.busy)return{ok:0,why:'Tunggu sebentar…'};
if(p.skip>0)return{ok:0,why:'Sedang melewati giliran'};
if((T==='bonus'&&b.bonus)||(T==='safe'&&(b.safe||p.free))||(T==='extraTurn'&&b.extra))return{ok:0,why:'Sudah aktif'};
if(T==='cancelSnake'&&p.sh>=3)return{ok:0,why:'Perisai sudah penuh'};
if(T==='ladderNow'&&nextLadder(p.pos)<0)return{ok:0,why:'Tidak ada tangga di depan'};
if(T==='jump'&&p.pos>=89)return{ok:0,why:'Terlalu dekat finis'};
if(T==='push'&&!others(p).some(q=>q.pos>1))return{ok:0,why:'Belum ada target'};
if(T==='swapLeader'){const l=leader(p);if(!l||l.pos<=p.pos)return{ok:0,why:'Kamu sudah terdepan'}}
return{ok:1,why:''}}
function spend(p,a,txt){const s=p.sk;s.u++;s.cd=a.cd;s.fresh=1;const n=SK[p.cls].an;log(`✨ ${E(p.n)} memakai ${E(n)}: ${E(txt)}`);toast('✨ '+E(n),E(txt));S_('upgrade')}
async function useSkill(p){if(!U||U.over||U.busy||!AS(p))return false;const c=can(p),a=AS(p);if(!c.ok){if(c.why)toast('✨ '+E(SK[p.cls].an),E(c.why));return false}
U.busy=1;render();const T=a.t,b=p.sk.b;let ok=true;
try{
if(T==='bonus'){b.bonus=a.v;spend(p,a,'lemparan berikutnya +'+a.v)}
else if(T==='safe'){b.safe=1;spend(p,a,'kamu bebas memilih angka dadu')}
else if(T==='extraTurn'){b.extra=1;spend(p,a,'giliran tambahan disiapkan')}
else if(T==='cancelSnake'){p.sh++;spend(p,a,'perisai ular +1')}
else if(T==='jump'){spend(p,a,'melaju '+a.v+' petak');await slide(p,Math.min(99,p.pos+a.v),null);await land(p,0)}
else if(T==='ladderNow'){const s=nextLadder(p.pos);spend(p,a,'langsung ke tangga di petak '+s);await slide(p,s,null);await land(p,0)}
else if(T==='push'){const l=leader(p);spend(p,a,E(l.n)+' mundur '+a.v+' petak');await slide(l,Math.max(1,l.pos-a.v),'takeover')}
else if(T==='swapLeader'){const l=leader(p);spend(p,a,'bertukar dengan '+E(l.n));[p.pos,l.pos]=[l.pos,p.pos];place(700);S_('takeover');await sl(750);await land(p,1)}
else ok=false;
if(p.pos===100){U.busy=0;await win(p);return true}
}catch(x){try{console.warn(x)}catch(y){}}
finally{U.busy=0;render()}
return ok}
async function botSkill(p){const a=AS(p),c=can(p);if(!a||!c.ok)return;const T=a.t,l=leader(p),ahead=(arr,r)=>arr.some(x=>x>p.pos&&x<=p.pos+r);let go=false;
if(T==='bonus')go=p.pos<90&&Math.random()<.6;
else if(T==='jump')go=p.pos<80;
else if(T==='cancelSnake')go=p.sh<1&&ahead(SNK.map(s=>s[0]),12);
else if(T==='ladderNow')go=nextLadder(p.pos)-p.pos<=28;
else if(T==='push')go=l&&l.pos>=30&&l.pos>=p.pos;
else if(T==='swapLeader')go=l&&l.pos-p.pos>=15;
else if(T==='extraTurn')go=Math.random()<.6;
else if(T==='safe')go=ahead(LAD.map(x=>x[0]),6)||ahead(SNK.map(s=>s[0]),6);
if(go)await useSkill(p)}
function botKick(){clearTimeout(BT);if(!U||U.over||U.busy||U.botAct||ONX())return;const p=cur();if(!p.bot)return;const g=GEN;
BT=setTimeout(async()=>{if(g!==GEN||!U||U.over||U.busy||U.botAct||cur()!==p)return;U.botAct=1;
try{await botSkill(p);if(g!==GEN)return;if(!U.over&&cur()===p)await doRoll()}finally{if(g===GEN&&U){U.botAct=0;if(!U.over)botKick()}}},900)}

/* ================= INFO & NAVIGASI ================= */
function skillInfo(){if(!U)return;const rows=U.pl.map((p,k)=>{const c=SK[p.cls],s=p.sk;return `<div class="utsr" style="border-left-color:${COL[k]}"><b>${TKI(k)} ${E(p.n)} · ${E(gname(p.cls))}</b><span>🛡️ <b>${E(c.pn)}</b>: ${E(c.pd)}</span><span>✨ <b>${E(c.an)}</b>: ${E(c.ad)}</span><em>Aktif: ${s.u>=c.a.max?'habis':s.cd>0?'cooldown '+s.cd:'siap'} · ${c.a.max-s.u}/${c.a.max}× tersisa · cooldown ${c.a.cd} giliran</em></div>`}).join('');
modal('<h3>✨ Skill Pemain</h3><div class="utl">'+rows+'</div>',['Tutup'],null)}
function cellInfo(n){if(!U||!$('utb'))return;let h='';
if(LM[n])h=`<div class="utcd good"><div class="cdi">${LM[n].i}</div><p><b>Tangga: ${E(LM[n].n)}</b><br>Petak ${n} naik ke ${LM[n].to}</p></div>`;
else if(SM[n])h=`<div class="utcd bad"><div class="cdi">${SM[n].i}</div><p><b>Ular: ${E(SM[n].n)}</b><br>Petak ${n} turun ke ${SM[n].to}${SM[n].tax?'<br><small>Isu pajak/anggaran</small>':''}<br><small>Tali tambang isu ini menarikmu turun</small></p></div>`;
else if(CARDT.includes(n)){modal(deckList(deckOf(n)),['Tutup'],null);return}
else if(PARKT.includes(n))h='<div class="utcd good"><div class="cdi">🅿️</div><p><b>Parkir Bebas</b><br>Lemparan berikutnya, pilih sendiri angka dadunya.</p></div>';
else if(n===100)h='<div class="utcd good"><div class="cdi">🏁</div><p><b>Finis: Jakarta</b><br>Harus pas di petak 100.</p></div>';
if(h)modal(h,['Tutup'],null)}
function exit(){OGE++;OGQ.length=0;OGB=0;GEN++;clearTimeout(BT);U=null;call('celebrateStop');call('cancelSay');call('bgStop');if(ROOT){ROOT.remove();ROOT=null}
const s=$('setup');if(s)s.hidden=false;call('menuMus');try{scrollTo(0,0)}catch(e){}}
function open(){if(ROOT)return;const s=$('setup');if(s)s.hidden=true;call('mtStop');
ROOT=document.createElement('div');ROOT.id='ut';document.body.appendChild(ROOT);showHub()}

document.addEventListener('click',e=>{
const c=e.target.closest&&e.target.closest('.ut1');if(c&&ROOT&&ROOT.contains(c)&&U){cellInfo(+c.dataset.n);return}
const t=e.target.closest&&e.target.closest('[data-ut]');if(!t)return;const a=t.dataset.ut,v=+t.dataset.v;
call('ac');
if(a==='open')open();
else if(!ROOT)return;
else if(a==='n'){CFG.n=v;showMenu()}
else if(a==='bot'){CFG.pl[v].bot=!CFG.pl[v].bot;if(CFG.pl.slice(0,CFG.n).every(x=>x.bot))CFG.pl[0].bot=false;showMenu()}
else if(a==='av'){if(U)return;const cu=CFG.pl[v].av;try{avPick(cu,[],x=>{const o=CFG.pl.findIndex((q,j)=>j!==v&&q.av===x);if(o>=0)CFG.pl[o].av=cu;CFG.pl[v].av=x;showMenu()})}catch(e){}}
else if(a==='go')startGame();
else if(a==='hub')showHub();
else if(a==='hoff')showMenu();
else if(a==='hon'||a==='online'){if(window.OGAME)OGAME.open('ut');else modal('<h3>Main Online belum siap</h3><p>File online-game.js belum dipasang.</p>',['OK'],null)}
else if(a==='how')how();
else if(a==='exit')exit();
else if(a==='back'){if(!U)return;if(ONX()){if(U.over)ONX().exit();else modal('<h3>🌐 Keluar dari ruang?</h3><p>Kamu meninggalkan permainan online. Pemain lain bisa melewati giliranmu.</p>',['Ya, Keluar','Lanjut Main'],null).then(x=>{if(x===0&&ONX())ONX().exit()});return}modal('<h3>🏠 Kembali ke menu?</h3><p>Permainan ini tidak disimpan.</p>',['Ya, ke Menu Ular Tangga','Lanjut Main'],null).then(x=>{if(x===0&&U)showMenu()})}
else if(a==='roll'){if(U&&!cur().bot&&mineU())doRoll()}
else if(a==='skill'){if(U&&!cur().bot&&mineU())useSkill(cur())}
else if(a==='cards'){if(U)modal(DECKS.map(deckList).join(''),['Tutup'],null)}
else if(a==='info')skillInfo()});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k!==undefined&&ROOT&&!U)CFG.pl[+k].name=e.target.value});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.c;if(k!==undefined&&ROOT&&!U)CFG.pl[+k].cls=e.target.value});
/* ================= ONLINE ================= */
/* state awal (host) dari daftar pemain di ruang */
function ogInit(pls){
const pl=pls.slice(0,8).map((c,k)=>{const cls=SK[c.cls]?c.cls:'warga',P=SK[cls].p;
return{n:String(c.name||'Pemain '+(k+1)).slice(0,12),bot:false,cls,av:Number.isInteger(c.av)&&c.av>=0&&c.av<8?c.av:k,ph:okPh(c.photo||c.avatar||c.pic||c.picture||c.img||c.ph),pos:0,skip:0,sh:P.t==='shield'?P.v:0,cs:P.t==='cardShield'?P.v:0,free:0,sk:{u:0,cd:0,pcd:0,fresh:0,b:{}}}});
const sh=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),dk={};DECKS.forEach(D=>dk[D.id]={l:sh(D.cards),i:0});
return{g:'ut',gid:'ut'+Math.random().toString(36).slice(2,8),t:0,d:1,rolling:0,over:0,win:-1,chain:0,dk,log:['Selamat bermain Ular Tangga Nusantara online!'],pl}}
function fromU(st){return{gid:st.gid,pl:st.pl.map(p=>Object.assign({bot:false},p,{free:p.free?1:0,sk:Object.assign({u:0,cd:0,pcd:0,fresh:0},p.sk,{b:Object.assign({},p.sk&&p.sk.b)})})),t:st.t,busy:0,over:st.over?1:0,d:st.d||1,rolling:st.rolling?1:0,extra:0,chain:st.chain|0,botAct:0,dk:st.dk,di:0,win:st.win==null?-1:st.win,log:(st.log||[]).slice()}}
function ogShow(st,seat){
OGE++;OGQ.length=0;OGB=0;
if(!ROOT){const s=$('setup');if(s)s.hidden=true;call('mtStop');ROOT=document.createElement('div');ROOT.id='ut';document.body.appendChild(ROOT)}
GEN++;clearTimeout(BT);ENDED=0;APPLY=0;initPh();U=fromU(st);stampMe();HOLD=U.t===seat;
if(HOLD)U.rolling=0;                         /* masuk lagi di tengah giliranku: bersihkan sisa animasi */
mountU();
if(st.over){ogEnd();return}
if(HOLD)syncU(1)}
/* ---- terima snapshot: diantrekan & dijalankan berurutan. Bila ada langkah yang terlewat, pion berjalan petak demi petak
   (tidak meluncur lurus / "teleport"). Ular, tangga, dan kartu tetap meluncur seperti biasa. ---- */
const OGQ=[];let OGB=0,OGE=0;
const ogWait=ms=>{const e=OGE;return new Promise(r=>setTimeout(()=>r(e===OGE),ms))};
function ogApply(st){OGQ.push(st);if(OGQ.length>6)OGQ.splice(0,OGQ.length-6);ogDrain()}
async function ogWalk(st){
if(!U)return true;const mv=[];
st.pl.forEach((p,k)=>{const q=U.pl[k];if(q&&p.pos>q.pos+1&&p.pos-q.pos<=12)mv.push(k)});
if(mv.length!==1)return true;
const k=mv[0],q=U.pl[k],to=st.pl[k].pos;
for(let n=q.pos+1;n<=to;n++)if(LM[n]||SM[n])return true;       /* ada ular/tangga di jalur: biarkan meluncur */
const gap=OGQ.length>1?80:220;APPLY=1;
try{for(let n=q.pos+1;n<to;n++){q.pos=n;place(gap);S_('step');if(!await ogWait(gap))return false}}
finally{APPLY=0}
return true}
async function ogDrain(){
if(OGB)return;OGB=1;const e=OGE;
try{while(OGQ.length&&U&&e===OGE){const st=OGQ.shift();let ok=true;try{ok=await ogWalk(st)}catch(x){}if(ok===false||!U||e!==OGE)continue;ogApplyNow(st)}}
finally{if(e===OGE)OGB=0}}
/* snapshot dari pemain lain */
function ogApplyNow(st){
if(!U)return;const o=ONX(),seat=o?o.seat:-1,wasMine=U.t===seat,oldPos=U.pl.map(p=>p.pos),oldRoll=U.rolling,oldLast=U.log[U.log.length-1];
APPLY=1;
try{
if(wasMine&&st.t!==seat){GEN++;if(ROOT)ROOT.querySelectorAll('.utmo').forEach(e=>e.remove())}   /* giliranku dilewati: hentikan animasi & popup */
U=fromU(st);stampMe();HOLD=U.t===seat;
place(300);render();
const moved=U.pl.some((p,k)=>oldPos[k]!==p.pos);
if(!oldRoll&&U.rolling)S_('dice');else if(oldRoll&&!U.rolling)S_('land');else if(moved)S_('step');
const last=U.log[U.log.length-1];
if(!wasMine&&U.t===seat&&!U.over){toast('🎲 Giliranmu!','Lempar dadumu');S_('chance')}
else if(last&&last!==oldLast)toast(last);
}finally{APPLY=0}
if(st.over)ogEnd()}
async function ogEnd(){
if(ENDED||!U)return;ENDED=1;const p=U.pl[U.win]||U.pl[0];
S_('win');call('bgStop');call('celebrate');
await modal(`<h3>🎉🏆 ${E(p.n)} menang!</h3><p>Dia sampai di petak 100, Jakarta!</p>`,['🌐 Keluar Ruang'],null);
call('celebrateStop');if(ONX())ONX().exit()}
/* giliran pemain yang macet dilewati */
function ogSkip(st){const s=JSON.parse(JSON.stringify(st));s.t=(s.t+1)%s.pl.length;s.chain=0;s.rolling=0;
s.log=(s.log||[]).concat('⏭️ Giliran '+E(st.pl[st.t].n)+' dilewati (tidak aktif)').slice(-14);return s}
function ogStop(){ENDED=0;HOLD=false;APPLY=0;exit()}

window.UT={open,exit,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:ogStop}};
})();
