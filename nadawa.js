/* ===== NADAWA — game ritme Allwapoly (Jalur ala Guitar Hero + Tuts ala Piano Tiles), solo & battle online =====
   Dipasang seperti Congklawa:  <link rel="stylesheet" href="nadawa.css">  <script src="nadawa.js"></script>
   Tombol menu: <button data-nadawa="open" class="big gcard"><img src="logo-nadawa.webp"></button>
   Online: window.NADAWA.og = {init,show,apply,skip,stop}  (didaftarkan di online-game.js dengan kunci 'nadawa').
   Battle: dua pemain main BERSAMAAN di lagu & chart yang sama; progres dikirim ~7x/dtk lewat OGX.net / OGX.sub.

   LAGU
   - Bawaan sintetis  : SONGS (syn:1) melodi dibuat dari seed -> chart identik di semua perangkat, tanpa file audio.
   - Bawaan mp3       : SONGS (src:'file.mp3') chart dibuat otomatis (deteksi ketukan). Host mengirim chart ke tamu lewat state ruang.
   - Upload sendiri   : tombol "Tambah lagu" (disimpan di IndexedDB perangkat; solo, atau battle: host membagikan lewat Supabase Storage bucket 'nadawa-lagu', lihat nadawa-lagu.sql).
   Tambah lagu bawaan baru = tambah 1 baris di SONGS.                                                                        */
(function(){'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const OX=()=>window.OGX&&window.OGX.on?window.OGX:null;
const SONGS=[
 {id:'pd',n:'Putar Dadumu (musik menu)',e:'🎵',src:'putar-dadumu.mp3'},
 {id:'dt',n:'Dadu & Tahta',e:'🎲',src:'dadu-dan-tahta.mp3'},
 {id:'gp',n:'Gamelan Pagi',e:'🥁',syn:1,seed:7,bpm:104},
 {id:'sn',n:'Senja Nusantara',e:'🌅',syn:1,seed:21,bpm:88},
 {id:'bn',n:'Banten Epic',e:'⚔️',src:'avice-banten-epic.mp3'}];
/* gap = jarak minimum antar nada (ms), fall = lama nada jatuh (ms, besar = lebih lambat), win = jendela PERFECT/GREAT/GOOD (ms, besar = lebih longgar) */
const DIFF={mudah:{gap:560,fall:2300,hp:.2,win:[75,140,210],n:'Mudah'},sedang:{gap:340,fall:1750,hp:.28,win:[55,105,155],n:'Sedang'},sulit:{gap:200,fall:1350,hp:.34,win:[45,90,130],n:'Sulit'}};
const STY={jalur:{n:'Jalur',e:'🎸'},tuts:{n:'Tuts',e:'🎹'}};
const COL=['#38c24a','#e8473a','#f6d33c','#3b8cff'],WIN=[50,100,150],PTS=[300,200,100],JN=['PERFECT','GREAT','GOOD'];
const KEYS={d:0,f:1,j:2,k:3,a:0,s:1,l:2,';':3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};
let CF=Object.assign({sty:'jalur',dif:'sedang',song:'pd'},LS('aw_nd_cfg')||{}),CUS=[],root,cv,cx,oc,ox,AC=null,G=null,TK=0,raf=0,netT=0,waitT=0,D={W:0,H:0},busy=0,PT=new Map(),LW=0;
let LQ=LS('aw_nd_lq')===1,OFS=+LS('aw_nd_ofs')||0,FE=16,LF=0;   /* LQ = Mode Ringan (HP lemah), OFS = kalibrasi waktu (ms), FE = rata-rata ms per frame */
let BM=null,OPPR=null,RDY=0;   /* BM = lagu host yang sudah diunggah untuk battle; OPPR/RDY = status lawan sebelum main */
const BMAX=12e6;
const BGI=new Image();BGI.src='bg-malam.jpg';
const BGP=new Image();BGP.src='papan-nadawa.webp';   /* papan gitar bergambar (batik, wayang, landmark); bila gagal dimuat, dipakai papan bawaan */
/*TUTS-BEGIN*/
/* Papan Tuts bergambar (papan-tuts.webp): lajur main = 4 kolom di antara 5 garis emas pada gambar; sisi kiri/kanan = hiasan.
   SIDE = lebar hiasan tiap sisi (pecahan lebar layar). .1676 = gambar utuh. Kecilkan (mis. .08) agar lajur lebih lebar, hiasan terpotong. */
const BGT=new Image();BGT.src='papan-tuts.webp';
const SIDE=.1676,IL=.1676,IR=.831;   /* IL/IR = posisi garis emas kiri/kanan pada gambar (jangan diubah kecuali gambarnya diganti) */
const TUI=()=>!!(G&&G.sty==='tuts'&&BGT.complete&&BGT.naturalWidth>0);
const AF=()=>TUI()?[SIDE,1-2*SIDE]:[0,1];
/* tekstur batik kawung (emas di atas hitam hangat) untuk tile, dibuat lewat kode: tanpa file tambahan */
/* tekstur tile: tile-batik.webp (buatan Gemini). TREP = lebar satu pengulangan gambar, dalam satuan lebar lajur (kecil = motif lebih besar). Bila file tidak ada, dipakai pola kawung buatan kode. */
const BGK=new Image();BGK.src='tile-batik.webp';const TREP=4.5;
let BAT=null,BATP=null,BATW=0,BATI=null;
function batik(lw){
 const im=BGK.complete&&BGK.naturalWidth>0?BGK:null;
 if(!im&&!BAT){BAT=document.createElement('canvas');BAT.width=BAT.height=128;const c=BAT.getContext('2d');
  c.fillStyle='#15100e';c.fillRect(0,0,128,128);c.strokeStyle='rgba(217,162,42,.62)';c.lineWidth=2;
  for(let gx=0;gx<=128;gx+=64)for(let gy=0;gy<=128;gy+=64){
   for(let q=0;q<4;q++){c.save();c.translate(gx,gy);c.rotate(q*Math.PI/2);c.beginPath();c.ellipse(0,-14,7,14,0,0,7);c.stroke();c.restore()}
   c.fillStyle='rgba(235,185,70,.85)';c.beginPath();c.arc(gx,gy,2.4,0,7);c.fill()}
  c.fillStyle='rgba(217,162,42,.5)';for(const[a,b]of[[32,32],[96,32],[32,96],[96,96]]){c.beginPath();c.arc(a,b,3,0,7);c.fill()}}
 if(!BATP||BATW!==lw||BATI!==im){BATP=cx.createPattern(im||BAT,'repeat');BATW=lw;BATI=im;try{BATP.setTransform(new DOMMatrix().scale(im?lw*TREP/im.naturalWidth:lw/128))}catch(e){}}
 return BATP}
/*TUTS-END*/
const BGJ=new Image();BGJ.src='center.jpg';   /* gambar sampul Allwapoly (sudah ada di repo) sebagai latar Jalur, digelapkan */   /* latar yang sama dengan menu awal Allwapoly */
/* musik menu utama (putar-dadumu.mp3 / tema Gamelan) & musik latar Monopoli dimatikan selama Nadawa terbuka */
function quiet(){try{typeof mtStop==='function'&&mtStop()}catch(e){}
 try{if(typeof MT!=='undefined'&&MT)MT.pause()}catch(e){}try{if(typeof LA!=='undefined'&&LA)LA.pause()}catch(e){}
 try{typeof bgStop==='function'&&bgStop()}catch(e){}try{window.GML&&GML.stop()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&root&&!root.hidden){setTimeout(quiet,0);setTimeout(quiet,400)}});
const songs=()=>SONGS.concat(CUS),byId=id=>songs().find(s=>s.id===id)||SONGS[0];
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const enc=n=>n.map(x=>x[0]+':'+x[1]).join(','),dec=s=>String(s||'').split(',').map(p=>p.split(':').map(Number)).filter(p=>p.length===2&&isFinite(p[0])&&p[1]>=0&&p[1]<4);
const CC=()=>LS('aw_nd_ch')||{},setCC=(id,ch)=>{const c=CC();c[id]=enc(ch);LS('aw_nd_ch',c)};
const filt=(ns,gap)=>{const o=[];let last=-1e9;for(const n of ns)if(n[0]-last>=gap){o.push(n);last=n[0]}return o};

/* ---------- IndexedDB: lagu upload ---------- */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('aw_nadawa',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const idbAll=async()=>{try{const db=await idb();return await new Promise(r=>{const q=db.transaction('s').objectStore('s').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}catch(e){return[]}};
const idbPut=async o=>{const db=await idb();return new Promise((res,rej)=>{const t=db.transaction('s','readwrite');t.objectStore('s').put(o);t.oncomplete=res;t.onerror=()=>rej(t.error)})};
const idbDel=async id=>{try{const db=await idb();db.transaction('s','readwrite').objectStore('s').delete(id)}catch(e){}};

/* ---------- audio ---------- */
const ac=async()=>{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')try{await Promise.race([AC.resume(),new Promise(r=>setTimeout(r,600))])}catch(e){}return AC};
const dAudio=ab=>new Promise((res,rej)=>{const p=AC.decodeAudioData(ab,res,rej);if(p&&p.catch)p.catch(rej)});
function synGen(seed,bpm){const r=rng(seed),sc=[262,294,330,392,440,523,587,659],b=60000/bpm,ev=[],bass=[];let d=3,t=b*2;
 for(let i=0;i<96;i++){const steps=r()<.45?2:1;
  for(let k=0;k<steps;k++){const q=r();d=Math.max(0,Math.min(7,d+(q<.35?-1:q<.7?1:q<.82?2:q<.94?-2:0)));ev.push({t:Math.round(t+k*b/steps),l:d%4,f:sc[d]})}
  if(i%4===0)bass.push({t:Math.round(t),f:i%8===0?131:196});t+=b}
 return{ev,bass,dur:t+b}}
function tone(t,f,len,vol,type){const o=AC.createOscillator(),g=AC.createGain();o.type=type||'triangle';o.frequency.value=f;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+len+.05);return o}
function blip(){if(!AC)return;const t=AC.currentTime;tone(t,1046,.06,.06,'sine')}
function pluck(t,f,len,vol){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(f*1.12,t);o.frequency.exponentialRampToValueAtTime(f,t+.06);
 fl.type='lowpass';fl.frequency.setValueAtTime(2600,t);fl.frequency.exponentialRampToValueAtTime(320,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+len);
 o.connect(fl);fl.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+len+.05)}
function noise(t,len,vol,fq){const n=Math.floor(AC.sampleRate*len),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
 const s=AC.createBufferSource(),g=AC.createGain(),fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=fq;g.gain.value=vol;s.buffer=b;s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start(t)}
/* meleset: Jalur = petikan senar sumbang + dengung fret; Tuts = tuts salah yang kotor/lencet */
function wrong(){if(!AC||!G)return;const T=performance.now();if(T-LW<70)return;LW=T;const t=AC.currentTime;
 try{if(G.sty==='tuts'){tone(t,233,.22,.10,'square');tone(t,247,.22,.10,'square');tone(t,110,.2,.18,'sawtooth');noise(t,.1,.12,700)}
 else{const f=[165,175,233,247][Math.floor(Math.random()*4)];pluck(t,f,.38,.16);pluck(t,f*1.414,.3,.10);noise(t,.07,.14,3200)}}catch(e){}}
/* nada panjang dibuat dari indeks nada (deterministik) -> sama persis di kedua perangkat saat battle */
function mkHold(ns,hp){for(let i=0;i<ns.length;i++){const n=ns[i],nx=ns[i+1],av=(nx?nx.t:n.t+3000)-n.t,h=(((i+1)*2654435761)>>>0)%1000/1000;
 if(av>=620&&h<(hp||.3))n.len=Math.min(1800,Math.round((av-170)/10)*10)}}
/* Tuts: pastikan setiap lagu punya tuts panjang (minimal ~10% nada, paling sedikit 5), deterministik -> sama di kedua perangkat saat battle */
function mkHoldMin(ns,sty){if(sty!=='tuts'||ns.length<6)return;let c=ns.filter(n=>n.len).length;const want=Math.max(5,Math.round(ns.length*.1));if(c>=want)return;
 for(let i=0;i<ns.length&&c<want;i++){const n=ns[i],nx=ns[i+1];if(n.len)continue;const av=(nx?nx.t:n.t+3000)-n.t;if(av>=430&&i%3===1){n.len=Math.min(1800,Math.round((av-150)/10)*10);c++}}
 /* chart rapat: jarangkan nada di belakang tuts terpilih (tiap ~8 nada) supaya tuts panjang benar-benar muat */
 for(let i=4;i<ns.length&&c<want;i+=8){const n=ns[i];if(n.len)continue;const end=n.t+800;
  while(ns[i+1]&&ns[i+1].t<end+170){if(ns[i+1].len)c--;ns.splice(i+1,1)}
  const nx=ns[i+1],av=(nx?nx.t:n.t+3000)-n.t;n.len=Math.min(1800,Math.round((av-170)/10)*10);c++}}
function spark(l,n,c,py){if(!G||!D.W)return;const af=AF(),ax=af[0]*D.W,lw=af[1]*D.W/4,hy=py!=null?py:D.H*.84,T=performance.now();
 for(let i=0;i<n;i++)G.pt.push({x:ax+l*lw+lw/2+(Math.random()-.5)*lw*.5,y:hy,vx:(Math.random()-.5)*240,vy:-120-Math.random()*280,c:c||(G.sty==='tuts'?'#ffd75e':COL[l]),at:T,life:380+Math.random()*320});
 if(G.pt.length>140)G.pt.splice(0,G.pt.length-140)}
/* deteksi ketukan: energi rendah & tinggi per 10 ms -> puncak fluks, lane dari dominasi bass/treble */
function analyze(buf,seed){const d=buf.getChannelData(0),sr=buf.sampleRate,H=Math.round(sr*.01),n=Math.floor(Math.min(d.length,sr*150)/H);
 const lo=new Float32Array(n),hi=new Float32Array(n),fl=new Float32Array(n);let lp=0;
 for(let i=0;i<n;i++){let a=0,b=0;for(let j=0;j<H;j++){const x=d[i*H+j];lp+=(x-lp)*.05;const h=x-lp;a+=lp*lp;b+=h*h}lo[i]=Math.sqrt(a/H);hi[i]=Math.sqrt(b/H)}
 for(let i=1;i<n;i++)fl[i]=Math.max(0,lo[i]-lo[i-1])+Math.max(0,hi[i]-hi[i-1])*1.5;
 const r=rng(seed||1),out=[];let last=-99,pl=-1,rep=0;
 for(let i=2;i<n-2;i++){let m=0,c=0;for(let j=Math.max(0,i-40);j<Math.min(n,i+40);j+=2){m+=fl[j];c++}m/=c;
  if(fl[i]>m*1.7+1e-4&&fl[i]>=fl[i-1]&&fl[i]>=fl[i+1]&&i-last>=12){last=i;
   const q=lo[i]/(lo[i]+hi[i]+1e-9);let l=q>.62?0:q>.48?1:q>.32?2:3;
   if(l===pl&&++rep>1){l=(l+1+Math.floor(r()*3))%4;rep=0}else if(l!==pl)rep=0;pl=l;out.push([i*10,l])}}
 return out}
const fetchAB=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('Lagu tidak bisa diunduh ('+r.status+').');return r.arrayBuffer()};
async function prep(song,chs){await ac();
 if(song.syn){const g=synGen(song.seed,song.bpm);return{notes:g.ev.map(e=>[e.t,e.l]),syn:g}}
 const ab=song.blob?await song.blob.arrayBuffer():await fetchAB(song.url||song.src);
 const buf=await dAudio(ab);let ch=chs?dec(chs):dec(song.ch||CC()[song.id]);
 if(!ch.length){ch=analyze(buf,song.id.length*97+buf.length%9973);if(song.custom){song.ch=enc(ch);idbPut({id:song.id,n:song.n,blob:song.blob,ch:song.ch})}else setCC(song.id,ch)}
 if(ch.length<8)throw new Error('Lagu terlalu sepi, chart tidak bisa dibuat.');
 return{notes:ch,buf}}

/* ---------- tampilan (DOM) ---------- */
function build(){if(root)return;
 if(!document.querySelector('link[href="nadawa.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='nadawa.css';document.head.appendChild(l)}
 root=document.createElement('div');root.id='nd';root.hidden=true;
 root.innerHTML='<button class="ndx" data-a="x" aria-label="Keluar">✕</button><div class="ndm"><div class="ndo" hidden><div class="ndon"><span id="ndon">Lawan</span><b id="ndos">0</b><small id="ndoc2"></small></div><div class="ndbar"><i id="ndbm"></i></div><canvas id="ndoc"></canvas></div><div class="ndf"><div class="ndh"><b id="nds">0</b><span id="ndcb"></span></div><canvas id="ndc"></canvas><i class="ndpg" id="ndpg"></i></div></div><div class="ndsc" id="ndsc" hidden></div>';
 document.body.appendChild(root);
 cv=$('ndc');cx=cv.getContext('2d');oc=$('ndoc');ox=oc.getContext('2d');
 root.addEventListener('click',onClick);
 cv.addEventListener('pointerdown',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),l=Math.max(0,Math.min(3,Math.floor(((e.clientX-r.left)/r.width-AF()[0])/AF()[1]*4)));PT.set(e.pointerId,l);try{cv.setPointerCapture(e.pointerId)}catch(x){}tap(l,e.clientY-r.top)});
 const up=e=>{const l=PT.get(e.pointerId);if(l!==undefined){PT.delete(e.pointerId);release(l)}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 addEventListener('keyup',e=>{if(!G||root.hidden)return;const l=KEYS[e.key]!==undefined?KEYS[e.key]:KEYS[e.key.toLowerCase()];if(l!==undefined)release(l)});
 addEventListener('blur',()=>{if(G)for(let l=0;l<4;l++)release(l)});
 addEventListener('keydown',e=>{if(!G||root.hidden||e.repeat)return;const l=KEYS[e.key]!==undefined?KEYS[e.key]:KEYS[e.key.toLowerCase()];if(l!==undefined){e.preventDefault();tap(l)}});
 if(window.ResizeObserver)new ResizeObserver(fit).observe(root);addEventListener('resize',fit)}
const DPR=()=>LQ?1:Math.min(2,window.devicePixelRatio||1);
/* Mode Ringan: kanvas resolusi 1x dan semua efek cahaya (shadowBlur, yang berat di HP) dimatikan */
function applyLQ(){for(const x of[cx,ox]){if(!x)continue;try{if(LQ)Object.defineProperty(x,'shadowBlur',{configurable:true,get:()=>0,set:()=>{}});else delete x.shadowBlur}catch(e){}}}
function fit(){if(!cv||root.hidden)return;applyLQ();const d=DPR();
 for(const[c,x]of[[cv,cx],[oc,ox]]){const r=c.getBoundingClientRect();if(!r.width)continue;c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);x.setTransform(d,0,0,d,0,0);if(c===cv){D.W=r.width;D.H=r.height}else{D.ow=r.width;D.oh=r.height}}}
const sc=h=>{const e=$('ndsc');if(h==null){e.hidden=true;e.innerHTML='';return}e.hidden=false;e.innerHTML='<div class="ndc2">'+h+'</div>'};

/* ---------- menu utama Nadawa ---------- */
async function openHub(){build();stopAll();root.hidden=false;root.classList.remove('ndbt','ndplay');quiet();
 CUS=(await idbAll()).map(r=>({id:r.id,n:r.n,e:'📁',custom:1,blob:r.blob,ch:r.ch}));hub();sweepOld()}
function hub(msg){const best=LS('aw_nd_best')||{};
 const row=s=>{const b=best[s.id+'|'+CF.sty+'|'+CF.dif];return'<div class="nds'+(CF.song===s.id?' on':'')+'" data-a="song" data-v="'+esc(s.id)+'"><i>'+s.e+'</i><span><b>'+esc(s.n)+'</b><small>'+(s.custom?'Lagumu · solo & battle (host)':s.syn?'Melodi bawaan':'Chart otomatis')+(b?' · terbaik '+b:'')+'</small></span>'+(s.custom?'<button data-a="del" data-v="'+esc(s.id)+'" aria-label="Hapus">🗑</button>':'')+'</div>'};
 sc('<h3>🎵 Nadawa</h3><p>Ketuk nada tepat waktu. Mode Tuts: ketuk tuts di bagian mana saja pada layar, tidak harus di garis bawah. Nada panjang: tahan sampai habis. Di komputer pakai tombol D F J K.</p><div class="ndg">'+Object.keys(STY).map(k=>'<button class="'+(CF.sty===k?'on':'')+'" data-a="sty" data-v="'+k+'">'+STY[k].e+' '+STY[k].n+'</button>').join('')+'</div><div class="ndg">'+Object.keys(DIFF).map(k=>'<button class="'+(CF.dif===k?'on':'')+'" data-a="dif" data-v="'+k+'">'+DIFF[k].n+'</button>').join('')+'</div><div class="ndg"><button data-a="ofs" data-v="-20">−</button><button class="on" data-a="ofs" data-v="reset">⏱ Kalibrasi '+OFS+' ms</button><button data-a="ofs" data-v="20">+</button></div><p style="font-size:12px;opacity:.8;margin:0 0 6px">Sering Telat/Miss padahal merasa sudah tepat? Tambah kalibrasi (+). Terlalu cepat? Kurangi (−).</p><div class="ndg"><button class="'+(LQ?'on':'')+'" data-a="lq">⚡ Mode Ringan (HP ngelag): '+(LQ?'ON':'OFF')+'</button></div><div class="ndl">'+songs().map(row).join('')+'</div><label class="ndadd">➕ Tambah lagu (mp3)<input type="file" id="ndfile" accept="audio/*" hidden></label><button data-a="solo">▶ Main Solo</button><button data-a="online">⚔️ Battle Online (2 pemain)</button><button class="sec" data-a="close">Tutup</button>'+(msg?'<div class="ndmsg">'+esc(msg)+'</div>':''));
 const f=$('ndfile');if(f)f.onchange=()=>addSong(f.files&&f.files[0])}
async function addSong(f){if(!f)return;if(f.size>25e6)return hub('File terlalu besar (maks 25 MB).');
 const s={id:'u'+Date.now().toString(36),n:f.name.replace(/\.[^.]+$/,'').slice(0,28),e:'📁',custom:1,blob:f};
 sc('<h3>⏳ Membuat chart…</h3><p>Menganalisis ketukan lagu. Tunggu sebentar.</p>');
 try{await ac();const buf=await dAudio(await f.arrayBuffer()),ch=analyze(buf,s.id.length*97+buf.length%9973);if(ch.length<8)throw new Error('Lagu terlalu sepi atau formatnya tidak didukung.');
  s.ch=enc(ch);await idbPut({id:s.id,n:s.n,blob:f,ch:s.ch});CUS.push(s);CF.song=s.id;LS('aw_nd_cfg',CF);hub('Lagu "'+s.n+'" ditambahkan ('+ch.length+' nada).')}
 catch(e){hub('Gagal: '+(e&&e.message||'file audio tidak bisa dibaca'))}}
function onClick(e){const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;e.stopPropagation();
 if(a==='sty'||a==='dif'){CF[a]=v;LS('aw_nd_cfg',CF);hub()}
 else if(a==='ofs'){OFS=v==='reset'?0:Math.max(-200,Math.min(300,OFS+(+v)));LS('aw_nd_ofs',OFS);hub()}
 else if(a==='lq'){LQ=!LQ;LS('aw_nd_lq',LQ?1:0);applyLQ();hub()}
 else if(a==='song'){CF.song=v;LS('aw_nd_cfg',CF);hub()}
 else if(a==='del'){idbDel(v);CUS=CUS.filter(s=>s.id!==v);if(CF.song===v)CF.song='pd';hub()}
 else if(a==='solo')play({song:byId(CF.song),sty:CF.sty,dif:CF.dif,mode:'solo'});
 else if(a==='online')goOnline();
 else if(a==='close')closeAll();
 else if(a==='hub')openHub();
 else if(a==='x')quit();
 else if(a==='again')play(G.o);
 else if(a==='out'){if(OX())window.OGX.exit();else openHub()}}
async function goOnline(){const s=byId(CF.song);
 if(!window.OGAME)return hub('Main Online belum siap (online-game.js belum dipasang).');
 if(s.custom){const O=window.ONL;
  if(s.blob&&s.blob.size>BMAX)return hub('Untuk battle online, ukuran lagu maksimal 12 MB supaya pemain lain cepat mengunduhnya.');
  if(!O||!O.configured||!O.configured())return hub('Main Online belum aktif (isi supabase-config.js).');
  try{await O.syncUser()}catch(e){}
  if(!O.user()){root.hidden=true;return window.OGAME.open('nadawa')}   /* belum masuk: layar login Google tampil; setelah masuk pilih lagu & Battle lagi */
  try{await shareSong(s)}catch(e){return hub('Gagal membagikan lagu: '+(e&&e.message||e)+' (sudah menjalankan nadawa-lagu.sql di Supabase?)')}}
 else if(!s.syn&&!CC()[s.id]){sc('<h3>⏳ Menyiapkan chart…</h3><p>Chart lagu dibuat sekali, lalu disimpan.</p>');try{await prep(s)}catch(e){return hub('Gagal menyiapkan lagu: '+(e&&e.message||e))}}
 root.hidden=true;window.OGAME.open('nadawa')}
/* host: unggah lagu dari perangkat ke Supabase Storage (bucket publik 'nadawa-lagu'); alamatnya dikirim ke tamu lewat state ruang */
async function shareSong(s){if(BM&&BM.id===s.id&&BM.url)return;await cleanBM();await sweepOld();
 sc('<h3>⏳ Membagikan lagu…</h3><p>Mengunggah “'+esc(s.n)+'” supaya lawan bisa ikut mendengarkan.</p>');
 const O=window.ONL,sbx=await O.client(),uid=O.uid();if(!uid)throw new Error('belum masuk akun');
 const path=uid+'/'+Date.now().toString(36)+'.mp3',B=sbx.storage.from('nadawa-lagu');
 const {error}=await B.upload(path,s.blob,{contentType:s.blob.type||'audio/mpeg',cacheControl:'3600',upsert:true});if(error)throw error;
 BM={id:s.id,n:s.n,url:B.getPublicUrl(path).data.publicUrl,path,blob:s.blob}}
async function cleanBM(){const b=BM;BM=null;if(!b||!b.path)return;try{const c=await window.ONL.client();await c.storage.from('nadawa-lagu').remove([b.path])}catch(e){}}
/* pembersih otomatis: hapus file lagu milik sendiri yang lebih dari 1 jam (sisa dari aplikasi yang ditutup di tengah battle). Dipanggil saat menu dibuka & sebelum membagikan lagu baru. */
async function sweepOld(){try{const O=window.ONL;if(!O||!O.user||!O.user())return;const c=await O.client(),uid=O.uid(),B=c.storage.from('nadawa-lagu'),{data}=await B.list(uid,{limit:100});
 const old=(data||[]).filter(f=>f&&f.name&&(!BM||uid+'/'+f.name!==BM.path)&&Date.now()-new Date(f.created_at||0)>36e5).map(f=>uid+'/'+f.name);if(old.length)await B.remove(old)}catch(e){}}
/* tamu hanya mau mengunduh dari bucket nadawa-lagu milik project Supabase yang sama */
const okUrl=u=>{try{const x=new URL(u),b=window.ONL&&ONL.sb&&ONL.sb();return x.protocol==='https:'&&!!b&&!!b.supabaseUrl&&x.host===new URL(b.supabaseUrl).host&&x.pathname.indexOf('/storage/v1/object/public/nadawa-lagu/')===0}catch(e){return false}};

/* ---------- permainan ---------- */
async function play(o){build();stopAll();quiet();const tk=++TK;root.hidden=false;root.classList.add('ndplay');root.classList.toggle('ndbt',o.mode==='online');$('ndsc').hidden=false;sc('<h3>'+(o.song.remote?'📡 Mengunduh lagu dari host…':'⏳ Menyiapkan lagu…')+'</h3><p>'+esc(o.song.n)+'</p>');
 OPPR=null;RDY=0;if(o.mode==='online'&&OX()&&window.OGX.sub)window.OGX.sub(d=>{if(!d)return;if(d.k==='r')RDY=1;else if(d.k==='p'){RDY=1;OPPR=Object.assign({},d,{rx:performance.now()});if(G)G.opp=OPPR}});
 let P;try{P=await prep(o.song,o.chs)}catch(e){if(tk!==TK)return;return sc('<h3>Gagal memuat lagu</h3><p>'+esc(e&&e.message||e)+'</p><button data-a="'+(o.mode==='online'?'out':'hub')+'">Kembali</button>')}
 if(tk!==TK)return;await ac();
 /* battle: tunggu lawan selesai menyiapkan lagu (host mungkin masih mengunggah / tamu masih mengunduh) supaya mulai hampir bersamaan */
 if(o.mode==='online'){sc('<h3>⏳ Menunggu lawan siap…</h3><p>'+esc(o.song.n)+'</p>');const w0=Date.now();
  while(tk===TK&&!RDY&&Date.now()-w0<45000){if(OX()&&window.OGX.net)window.OGX.net({k:'r'});await new Promise(r=>setTimeout(r,250))}
  if(tk!==TK)return}
 const df=DIFF[o.dif]||DIFF.sedang;WIN[0]=df.win[0];WIN[1]=df.win[1];WIN[2]=df.win[2];FE=16;LF=0;const notes=filt(P.notes,df.gap).map(n=>({t:n[0],l:n[1],s:0}));mkHold(notes,df.hp);mkHoldMin(notes,o.sty);
 G={o,mode:o.mode,sty:o.sty,fall:df.fall,notes,sc:0,cb:0,mx:0,cn:[0,0,0,0],pr:[0,0,0,0],hold:[null,null,null,null],pt:[],rg:[],brk:0,sa:0,fx:[],opp:OPPR,over:0,
  t0:AC.currentTime+2.8,p0:performance.now()+2800,src:[],hud:'',last:notes.reduce((m,n)=>Math.max(m,n.t+(n.len||0)),0),now(){return (AC.state==='running'?(AC.currentTime-(AC.outputLatency||AC.baseLatency||0)-this.t0)*1000:performance.now()-this.p0)-OFS}};
 G.max=notes.length;
 if(P.buf){const s=AC.createBufferSource();s.buffer=P.buf;s.connect(AC.destination);s.start(G.t0);G.src.push(s)}
 else{for(const e of P.syn.ev)G.src.push(tone(G.t0+e.t/1000,e.f,.5,.22));for(const e of P.syn.bass)G.src.push(tone(G.t0+e.t/1000,e.f,1.1,.2,'sine'))}
 sc(null);root.dataset.sty=o.sty;const op=document.querySelector('.ndo');op.hidden=o.mode!=='online';
 if(o.mode==='online'){$('ndon').textContent=o.opp||'Lawan';$('ndos').textContent='0';$('ndoc2').textContent='';$('ndbm').style.width='50%';
  netT=setInterval(()=>sendNet(0),140)}
 setTimeout(fit,0);fit();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function sendNet(fin){if(!G||!OX()||!window.OGX.net)return;window.OGX.net({k:'p',t:Math.round(G.now()),sc:G.sc,cb:G.cb,ac:acc(),fin:fin?1:0})}
const acc=()=>G&&G.max?Math.max(0,Math.round((G.cn[0]*100+G.cn[1]*80+G.cn[2]*50-G.brk*40)/G.max*10)/10):0;
function tap(l,py){if(!G||G.over||G.hold[l])return;const t=G.now();G.pr[l]=performance.now();
 if(t<-WIN[2])return;
 if(G.sty==='tuts')return tapTile(l,py,t);
 let best=null;
 for(const n of G.notes){if(n.t>t+WIN[2])break;if(n.s||n.l!==l)continue;if(Math.abs(n.t-t)<=WIN[2]&&(!best||Math.abs(n.t-t)<Math.abs(best.t-t)))best=n}
 if(best){const d=Math.abs(best.t-t);hit(best,l,d<=WIN[0]?0:d<=WIN[1]?1:2)}
 else{G.cb=0;fx(l,'✗','#ff7a6e');wrong()}}
function hit(n,l,j,py){n.s=1;n.j=j;G.cn[j]++;G.cb++;if(G.cb>G.mx)G.mx=G.cb;
 G.sc+=Math.round(PTS[j]*(1+Math.min(G.cb,50)/50));fx(l,JN[j],j===0?'#ffe27a':j===1?'#9be3a7':'#9cc6ff',py);blip();
 spark(l,j===0?12:7,null,py);if(j===0)perfectFx(l,py);else if(j===1){flame(l,8,0);if(G.sty==='tuts')zapBurst(l,1,py)}
 G.rg.push({l,at:performance.now(),y:py});if(G.cb%10===0)strike();if(n.len){G.hold[l]=n;try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}}}
/* Tuts ala Piano Tiles: ketuk tuts di MANA SAJA pada layar (atas/tengah/bawah). Ketukan tepat di garis = PERFECT/GREAT/GOOD menurut waktu;
   ketukan lebih awal dari jendela waktu (tuts masih di atas) tetap kena dan dihitung GREAT. Tanpa py (papan ketik) = tuts terbawah di lajur itu. */
function tapTile(l,py,t){const H=D.H,hy=H*.84,th=H*.25,tol=Math.max(14,th*.12);let best=null,bd=1e9;
 for(const n of G.notes){if(n.l!==l||n.s)continue;
  const L=n.len||0,y=hy*(1-(n.t-t)/G.fall),yt=L?hy*(1-(n.t+L-t)/G.fall):y,top=yt-th/2,bot=y+th/2;
  if(bot<-tol)break;if(top>H)continue;
  if(py==null){best=n;break}
  if(py>=top&&py<=bot){best=n;break}
  const d=py<top?top-py:py-bot;if(d<=tol&&d<bd){bd=d;best=n}}
 if(best){const dd=t-best.t,ad=Math.abs(dd);hit(best,l,ad<=WIN[0]?0:ad<=WIN[1]?1:dd<0?1:2,py)}
 else{G.cb=0;fx(l,'✗','#ff7a6e',py);wrong()}}
function release(l){if(!G||G.over)return;const n=G.hold[l];if(!n)return;const t=G.now();G.hold[l]=null;
 if(t>=n.t+n.len-140){n.done=1;holdDone(n)}else{n.br=1;G.cb=0;G.brk++;fx(l,'LEPAS','#ff7a6e');wrong()}}
function holdDone(n){G.sc+=Math.round(150*(1+Math.min(G.cb,50)/50));fx(n.l,'HOLD!','#ffe27a');spark(n.l,16);flame(n.l,18,1);zapBurst(n.l,3);G.rg.push({l:n.l,at:performance.now()})}
function fx(l,txt,c,y){G.fx.push({l,txt,c,y,at:performance.now()});if(G.fx.length>12)G.fx.shift()}
function loop(){raf=requestAnimationFrame(loop);if(!G)return;const t=G.now();
 const Tn=performance.now();if(LF&&!document.hidden)FE=FE*.97+Math.min(100,Tn-LF)*.03;LF=Tn;
 if(!LQ&&!G.over&&t>2500&&FE>26){LQ=true;LS('aw_nd_lq',1);fit()}   /* terlalu lambat (<~38 fps): otomatis ke Mode Ringan */
 if(!G.over){const late=G.sty==='tuts'?Math.max(40,G.fall*.0417+20):WIN[2];for(const n of G.notes){if(n.s)continue;if(n.t<t-late){n.s=2;G.cb=0;fx(n.l,'MISS','#ff7a6e');wrong()}else if(n.t>t)break}
  const T=performance.now(),dt=Math.min(100,T-(G.lt||T));G.lt=T;
  for(let l=0;l<4;l++){const n=G.hold[l];if(!n)continue;
   if(t>=n.t+n.len){G.hold[l]=null;n.done=1;holdDone(n)}
   else{G.pr[l]=T;G.sa+=(t>=n.t?dt:0)*.035*(1+Math.min(G.cb,50)/50);if(G.sa>=1){const k=Math.floor(G.sa);G.sc+=k;G.sa-=k}if(T-(G.sp||0)>60){G.sp=T;spark(l,2);flame(l,3,1)}}}
  if(t>G.last+1800)finish()}
 draw(t);hud();if(G.o.mode==='online')drawOpp()}
function hud(){const s=G.sc+'|'+G.cb;if(s!==G.hud){G.hud=s;$('nds').textContent=G.sc;$('ndcb').textContent=G.cb>=3?G.cb+' combo':''}
 const pg=Math.round(Math.max(0,Math.min(100,G.now()/(G.last+1800)*100))*5)/5;if(pg!==G.pg){G.pg=pg;$('ndpg').style.width=pg+'%'}}
/*FX-BEGIN*/
/* ===== EFEK COMBO: LISTRIK & NEON (Jalur dan Tuts) =====
   Combo 10 = garis rel/bingkai menyala neon cyan | 25 = neon magenta + listrik menjalar di rel & bingkai tuts + banner | 50 = neon pelangi, semua rel menyetrum, cahaya membara.
   Tiap kelipatan 10 combo = sambaran petir sepanjang semua rel + kilatan layar. PERFECT / HOLD = percikan listrik di titik ketukan. Jalur juga punya api di tombol.
   Ubah ambang lewat TIERS; teks/warna banner lewat TIERN / TIERC; warna neon lewat neonC. */
const TIERS=[0,10,25,50],TIERN=['','COMBO!','ROCK ON!','ON FIRE!'],TIERC=['','#7fd6ff','#ffe27a','#ff8a3a'];
const tierOf=cb=>cb>=TIERS[3]?3:cb>=TIERS[2]?2:cb>=TIERS[1]?1:0;
const neonC=(tier,now)=>tier<1?null:tier===1?'#35f0ff':tier===2?'#ff3df0':'hsl('+Math.round(now/5%360)+',100%,62%)';
let FSP=null;
function fsprite(){if(FSP)return FSP;
 FSP=[['255,252,225','255,200,70'],['255,170,60','255,60,20']].map(([a,b])=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba('+a+',1)');r.addColorStop(.35,'rgba('+b+',.85)');r.addColorStop(1,'rgba('+b+',0)');g.fillStyle=r;g.fillRect(0,0,64,64);return c});return FSP}
const bpos=(l,py)=>{const a=AF(),w=a[1]*D.W/4;return[a[0]*D.W+(l+.5)*w,py!=null?py:D.H*.84]};
/* posisi x garis ke-i (0..4) pada ketinggian y: Tuts = garis emas lurus; Jalur = rel perspektif */
function lx(i,y){const W=D.W,H=D.H;if(G.sty==='tuts'){const a=AF();return a[0]*W+i*a[1]*W/4}const sT=1/2.7,s=1-(1-y/(H*.84))*(1-sT);return W/2+(i*W/4-W/2)*s}
function flame(l,n,big){if(!G||G.sty!=='jalur'||!D.W)return;G.fl=G.fl||[];const p=bpos(l),k=D.H/800,lw=D.W/4,T=performance.now();
 for(let i=0;i<n;i++)G.fl.push({x:p[0]+(Math.random()-.5)*lw*.7,y:p[1]+(Math.random()-.3)*8*k,vx:(Math.random()-.5)*50*k,vy:-(140+Math.random()*(big?340:200))*k,at:T,life:(big?700:380)+Math.random()*(big?500:260),sz:(big?30:20)*k*(.7+Math.random()*.6),ph:Math.random()*6.28});
 {const cap=LQ?90:260;if(G.fl.length>cap)G.fl.splice(0,G.fl.length-cap)}}
function jag(x1,y1,x2,y2){const n=8,pts=[[x1,y1]],dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,amp=len*.1;
 for(let i=1;i<n;i++){const q=i/n,o=(Math.random()-.5)*2*amp;pts.push([x1+dx*q+nx*o,y1+dy*q+ny*o])}pts.push([x2,y2]);return pts}
function bolt(x1,y1,x2,y2,life,w){if(!G)return;G.bo=G.bo||[];const T=performance.now();G.bo.push({x1,y1,x2,y2,p:jag(x1,y1,x2,y2),at:T,jt:T,life,w:w||1});if(G.bo.length>(LQ?28:70))G.bo.shift()}
function zapBurst(l,n,py){if(!G||!D.W)return;const p=bpos(l,py),k=D.H/800;
 for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*2.3,d=(70+Math.random()*140)*k;bolt(p[0],p[1],p[0]+Math.cos(a)*d,p[1]+Math.sin(a)*d,700+Math.random()*450,1)}}
/* sambaran petir sepanjang semua rel + kilatan layar (tiap kelipatan 10 combo) */
function strike(){if(!G||!D.W)return;const H=D.H;for(let i=0;i<5;i++){const y1=H*Math.random()*.15,y2=H*(.72+Math.random()*.15);bolt(lx(i,y1),y1,lx(i,y2),y2,520+Math.random()*320,1.3)}
 G.fh=performance.now();if(AC)try{noise(AC.currentTime,.18,.12,3200)}catch(e){}}
function perfectFx(l,py){flame(l,20,1);zapBurst(l,G.sty==='tuts'&&!G.tier?2:5,py)}
function fxDraw(g){const{W,H,hy,now}=g;if(!G)return;
 const tuts=G.sty==='tuts',cb=G.cb,tier=tierOf(cb),nc=neonC(tier,now);
 if(tier!==(G.tier||0)){
  if(tier>(G.tier||0)){G.bn={txt:TIERN[tier],c:TIERC[tier],at:now};if(cb%10)strike();
   if(AC)try{const t=AC.currentTime;tone(t,tier*220+330,.3,.07,'sawtooth');tone(t+.08,tier*330+440,.25,.06,'square');noise(t,.22,.14,2600)}catch(e){}}
  G.tier=tier}
 /* listrik menjalar di rel & bingkai tuts, api terus-menerus (Jalur) */
 if(tier>=2&&now-(G.nb||0)>(tier>=3?45:85)){G.nb=now;const y1=H*(.22+Math.random()*.62),y2=y1-H*(.07+Math.random()*.12);
  if(tuts){const i=tier>=3?Math.floor(Math.random()*5):(Math.random()<.5?0:4),j=Math.random()<.45?Math.max(0,Math.min(4,i+(Math.random()<.5?-1:1))):i;
   bolt(lx(i,y1),y1,lx(j,y2),y2,260+Math.random()*200,.9);
   const V=G.vt;if(V&&V.length&&Math.random()<.65){const v=V[Math.floor(Math.random()*V.length)],ex=Math.random()<.5?v.x:v.x+v.w,h=v.bot-v.top,a=v.top+h*Math.random()*.5;bolt(ex,a,ex,a+h*(.3+Math.random()*.4),220+Math.random()*180,.7)}}
  else{const side=Math.random()<.5?0:4;bolt(lx(side,y1),y1,lx(side?3.3+Math.random()*.4:.3+Math.random()*.4,y2),y2,260+Math.random()*200,.9)}
  if(tier>=3&&Math.random()<.6)zapBurst(Math.floor(Math.random()*4),1)}
 if(tier>=3&&!tuts&&now-(G.nf||0)>50){G.nf=now;for(let l=0;l<4;l++)flame(l,1,0)}
 cx.save();cx.globalCompositeOperation='lighter';cx.lineJoin='round';cx.lineCap='round';
 /* NEON: garis rel/bingkai lajur + garis tekan */
 if(tier>=1){const pu=.72+.28*Math.sin(now/(tier>=3?55:95)),rails=[0,1,2,3,4].map(i=>[lx(i,0),lx(i,H)]);
  cx.shadowColor=nc;
  for(const[w,a,sb]of[[8+tier*4,.16,0],[3+tier,.6,14+tier*8],[1.4,.95,6]]){
   cx.strokeStyle=w<2?'#fff':nc;cx.globalAlpha=Math.min(1,a*pu);cx.lineWidth=w;cx.shadowBlur=sb;cx.beginPath();
   for(const[a0,a1]of rails){cx.moveTo(a0,0);cx.lineTo(a1,H)}
   cx.moveTo(lx(0,hy),hy);cx.lineTo(lx(4,hy),hy);cx.stroke()}
  cx.shadowBlur=0;
  if(!tuts){cx.strokeStyle=nc;cx.globalAlpha=.5*pu;cx.lineWidth=2;cx.beginPath();for(let i=0;i<4;i++){cx.moveTo(lx(i+.5,0),0);cx.lineTo(lx(i+.5,H),H)}cx.stroke()}   /* senar ikut menyala */
  cx.globalAlpha=1}
 if(tier>=3){const gl=cx.createLinearGradient(0,H,0,H*.55);
  if(tuts){gl.addColorStop(0,nc);gl.addColorStop(1,'rgba(0,0,0,0)');cx.globalAlpha=.22+.08*Math.sin(now/70)}
  else{gl.addColorStop(0,'rgba(255,130,40,'+(.3+.08*Math.sin(now/70))+')');gl.addColorStop(1,'rgba(255,130,40,0)')}
  cx.fillStyle=gl;cx.fillRect(0,H*.55,W,H*.45);cx.globalAlpha=1}
 /* listrik */
 if(G.bo){G.bo=G.bo.filter(b=>now-b.at<b.life);
  for(const b of G.bo){const k=(now-b.at)/b.life;if(now-b.jt>70){b.p=jag(b.x1,b.y1,b.x2,b.y2);b.jt=now}
   const a=Math.min(1,(1-k)*1.4)*(.55+.45*Math.random()),
    P=nc?[[nc,a*.45,8],[nc,a*.85,3.2],['#fff',a,1.3]]:[['rgb(70,150,255)',a*.4,8],['rgb(127,214,255)',a*.8,3.2],['#fff',a,1.3]];
   for(const[c,al,w]of P){cx.globalAlpha=Math.min(1,al);cx.strokeStyle=c;cx.lineWidth=w*b.w;cx.beginPath();cx.moveTo(b.p[0][0],b.p[0][1]);for(let i=1;i<b.p.length;i++)cx.lineTo(b.p[i][0],b.p[i][1]);cx.stroke()}
   cx.globalAlpha=1}}
 /* api */
 if(G.fl){G.fl=G.fl.filter(f=>now-f.at<f.life);const sp=fsprite();
  for(const f of G.fl){const k=(now-f.at)/f.life,q=(now-f.at)/1000,sz=f.sz*(1.05-k*.7);cx.globalAlpha=(1-k*k)*.7;
   cx.drawImage(sp[k<.4?0:1],f.x+f.vx*q+Math.sin(q*9+f.ph)*6-sz,f.y+f.vy*q-sz,sz*2,sz*2)}cx.globalAlpha=1}
 /* kilatan layar saat sambaran petir */
 if(G.fh){const k=(now-G.fh)/260;if(k>=1)G.fh=0;else{cx.globalAlpha=(1-k)*.32;cx.fillStyle=nc||'#bfe8ff';cx.fillRect(0,0,W,H);cx.globalAlpha=1}}
 cx.restore();
 /* banner tingkat streak */
 if(G.bn){const age=now-G.bn.at;if(age>1400)G.bn=null;else{const pop=1+Math.max(0,1-age/200)*.5;cx.save();cx.globalAlpha=age<1000?1:1-(age-1000)/400;
  cx.textAlign='center';cx.font="700 "+Math.round(W*.13*pop)+"px 'Lilita One','Fredoka',system-ui,sans-serif";cx.lineWidth=6;cx.strokeStyle='#000';cx.fillStyle=G.bn.c;cx.shadowColor=G.bn.c;cx.shadowBlur=22;
  cx.strokeText(G.bn.txt,W/2,H*.3);cx.fillText(G.bn.txt,W/2,H*.3);cx.restore()}}}
/*FX-END*/
/* latar + papan bergambar dilukis SEKALI ke kanvas cadangan, lalu tiap frame cukup satu drawImage (sebelumnya gambar besar diskalakan ulang 60x/detik) */
let BGC=null,BGK2='';
function paintBG(W,H,AX,lw,tiles){
 if(tiles){cx.fillStyle='#1b1030';cx.fillRect(0,0,W,H);
  if(BGI.complete&&BGI.naturalWidth){const k=Math.max(W/BGI.naturalWidth,H/BGI.naturalHeight),iw=BGI.naturalWidth*k,ih=BGI.naturalHeight*k;cx.drawImage(BGI,(W-iw)/2,H-ih,iw,ih)}
  const tg=cx.createLinearGradient(0,0,0,H);tg.addColorStop(0,'rgba(0,0,0,.35)');tg.addColorStop(.45,'rgba(0,0,0,.12)');tg.addColorStop(1,'rgba(0,0,0,.45)');cx.fillStyle=tg;cx.fillRect(0,0,W,H)}else{const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0d0a1c');g.addColorStop(1,'#2a1752');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  if(BGJ.complete&&BGJ.naturalWidth){const k=Math.max(W/BGJ.naturalWidth,H/BGJ.naturalHeight),iw=BGJ.naturalWidth*k,ih=BGJ.naturalHeight*k;cx.drawImage(BGJ,(W-iw)/2,(H-ih)/2,iw,ih);
   const dk=cx.createLinearGradient(0,0,0,H);dk.addColorStop(0,'rgba(8,5,24,.78)');dk.addColorStop(.6,'rgba(8,5,24,.70)');dk.addColorStop(1,'rgba(8,5,24,.84)');cx.fillStyle=dk;cx.fillRect(0,0,W,H)}}
 const IM=!tiles&&BGP.complete&&BGP.naturalWidth>0,TH=tiles&&TUI();
 if(TH){const dw=lw*4/(IR-IL);cx.drawImage(BGT,AX-IL*dw,0,dw,H)}else if(IM)cx.drawImage(BGP,0,0,W,H)}
function bgDraw(W,H,AX,lw,tiles){const d=DPR(),k=[tiles,W,H,d,BGI.complete,BGJ.complete,BGP.complete,BGT.complete].join('|');
 if(!BGC)BGC=document.createElement('canvas');
 if(k!==BGK2){BGK2=k;BGC.width=Math.round(W*d);BGC.height=Math.round(H*d);const sv=cx;cx=BGC.getContext('2d');cx.setTransform(d,0,0,d,0,0);try{paintBG(W,H,AX,lw,tiles)}finally{cx=sv}}
 cx.drawImage(BGC,0,0,W,H)}
function draw(t){const W=D.W,H=D.H;if(!W)return;const AX=AF()[0]*W,lw=AF()[1]*W/4,hy=H*.84,tiles=G.sty==='tuts',now=performance.now();cx.clearRect(0,0,W,H);G.vt=[];const TR=tiles?tierOf(G.cb):0,NC=neonC(TR,now);
 bgDraw(W,H,AX,lw,tiles);
 /* ===== LAJUR & NOTE =====
    Tuts  : ala Piano Tiles 2 -> tile hitam polos selebar jalur, tile yang sudah diketuk jadi abu-abu transparan berbingkai.
    Jalur : ala Guitar Hero 2 -> papan gitar perspektif, senar biru bercahaya, tombol oval berwarna, note bulat bercincin putih. */
 const IM=!tiles&&BGP.complete&&BGP.naturalWidth>0,r=IM?lw*.36:Math.min(lw*.36,32),th=tiles?H*.25:H*.2;
 const K=1.7,sT=1/(1+K),PS=tiles?(()=>1):(d=>1/(1+K*d)),PY=tiles?(d=>hy*(1-d)):(d=>hy*(1-(1-1/(1+K*d))/(1-sT)));
 const sy=y=>1-(1-y/hy)*(1-sT),bx=(l,y)=>W/2+(l*lw-W/2)*sy(y),LX=(l,s)=>W/2+((l+.5)*lw-W/2)*s;
 const ell=(x,y,rx,ry)=>{cx.beginPath();cx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,7)};
 if(tiles){
  const TH=TUI();
  for(let l=0;l<4;l++){const x=AX+l*lw;if(now-G.pr[l]<130){cx.fillStyle=TH?'rgba(255,214,120,.28)':'rgba(255,255,255,.18)';cx.fillRect(x,0,lw,H)}
   if(l&&!TH){cx.strokeStyle='rgba(255,255,255,.42)';cx.lineWidth=2;cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,H);cx.stroke()}}}
 else{
  if(IM){
   for(let l=0;l<4;l++)if(now-G.pr[l]<130){const x=LX(l,1);cx.fillStyle=COL[l]+'44';cx.beginPath();cx.moveTo(bx(l,0),0);cx.lineTo(bx(l+1,0),0);cx.lineTo(bx(l+1,H),H);cx.lineTo(bx(l,H),H);cx.closePath();cx.fill();
    cx.shadowColor=COL[l];cx.shadowBlur=26;ell(x,hy,lw*.40,H*.026);cx.fillStyle=COL[l];cx.globalAlpha=.75;cx.fill();cx.globalAlpha=1;cx.shadowBlur=0}
  }else{
  /* papan gitar */
  const hg=cx.createLinearGradient(0,0,0,H);hg.addColorStop(0,'rgba(18,12,14,.9)');hg.addColorStop(1,'rgba(44,27,20,.92)');
  cx.fillStyle=hg;cx.beginPath();cx.moveTo(bx(0,0),0);cx.lineTo(bx(4,0),0);cx.lineTo(bx(4,H),H);cx.lineTo(bx(0,H),H);cx.closePath();cx.fill();
  for(let l=1;l<4;l+=2){cx.fillStyle='rgba(255,255,255,.035)';cx.beginPath();cx.moveTo(bx(l,0),0);cx.lineTo(bx(l+1,0),0);cx.lineTo(bx(l+1,H),H);cx.lineTo(bx(l,H),H);cx.closePath();cx.fill()}
  for(let l=0;l<4;l++)if(now-G.pr[l]<130){cx.fillStyle=COL[l]+'44';cx.beginPath();cx.moveTo(bx(l,0),0);cx.lineTo(bx(l+1,0),0);cx.lineTo(bx(l+1,H),H);cx.lineTo(bx(l,H),H);cx.closePath();cx.fill()}
  /* garis ketukan (bergulir) */
  cx.lineWidth=1;for(let k=Math.ceil(t/500),c=0;c<40;k++,c++){const d=(k*500-t)/G.fall;if(d>1)break;if(d<0)continue;const y=PY(d);
   cx.strokeStyle='rgba(235,245,255,'+(.42*(1-d*.75))+')';cx.lineWidth=1+sy(y)*1.2;cx.beginPath();cx.moveTo(bx(0,y),y);cx.lineTo(bx(4,y),y);cx.stroke()}
  /* tepi papan */
  cx.shadowColor='#5fd0ff';cx.shadowBlur=10;cx.strokeStyle='#8fe3ff';cx.lineWidth=3;
  cx.beginPath();cx.moveTo(bx(0,0),0);cx.lineTo(bx(0,H),H);cx.moveTo(bx(4,0),0);cx.lineTo(bx(4,H),H);cx.stroke();cx.shadowBlur=0;
  /* senar */
  for(let l=0;l<4;l++){const on=now-G.pr[l]<130,xt=LX(l,sT),xb=LX(l,sy(H)),wt=1.2,wb=Math.max(3.5,lw*.045);
   cx.fillStyle=on?COL[l]:'#3fb2ff';cx.shadowColor=on?COL[l]:'#2a9bff';cx.shadowBlur=on?18:10;
   cx.beginPath();cx.moveTo(xt-wt,0);cx.lineTo(xt+wt,0);cx.lineTo(xb+wb,H);cx.lineTo(xb-wb,H);cx.closePath();cx.fill();cx.shadowBlur=0;
   cx.fillStyle='rgba(255,255,255,.78)';cx.beginPath();cx.moveTo(xt-wt*.35,0);cx.lineTo(xt+wt*.35,0);cx.lineTo(xb+wb*.35,H);cx.lineTo(xb-wb*.35,H);cx.closePath();cx.fill()}
  /* garis tekan */
  cx.strokeStyle='rgba(225,238,255,.6)';cx.lineWidth=2;cx.beginPath();cx.moveTo(bx(0,hy),hy);cx.lineTo(bx(4,hy),hy);cx.stroke();
  /* tombol oval */
  for(let l=0;l<4;l++){const on=now-G.pr[l]<130,x=LX(l,1),rx=r*1.2,ry=r*.66;
   ell(x,hy+3,rx+5,ry+5);cx.fillStyle='#07070b';cx.fill();
   if(on){cx.shadowColor=COL[l];cx.shadowBlur=26}ell(x,hy,rx,ry);cx.fillStyle=COL[l];cx.fill();cx.shadowBlur=0;
   ell(x,hy,rx*.66,ry*.6);cx.fillStyle=on?'#fff':'#12121a';cx.fill();
   cx.strokeStyle='rgba(255,255,255,.35)';cx.lineWidth=1.5;ell(x,hy,rx,ry);cx.stroke()}}}
 /* penanda TAHAN: sebelum diketuk = tulisan + panah di atas kepala; saat ditahan = cahaya besar, cincin sisa waktu, tulisan berdenyut */
 const holdFx=(n,held,nx,ny,rx,ry,c,now,t,hy,H)=>{cx.save();cx.textAlign='center';const fs=Math.round(Math.min(34,rx*.9));cx.font="700 "+fs+"px 'Lilita One','Fredoka',system-ui,sans-serif";cx.lineWidth=5;cx.strokeStyle='#000';
  if(!held){if(ny>H*.22&&ny<hy-ry){const bob=Math.sin(now/130)*5;cx.fillStyle='#fff';cx.strokeText('TAHAN ▼',nx,ny-ry-10+bob);cx.fillText('TAHAN ▼',nx,ny-ry-10+bob)}}
  else{const frac=Math.max(0,Math.min(1,1-(t-n.t)/n.len)),pu=1+.12*Math.sin(now/70);
   cx.globalCompositeOperation='lighter';const gr=cx.createRadialGradient(nx,hy,0,nx,hy,rx*3.2*pu);gr.addColorStop(0,'rgba(255,255,255,.85)');gr.addColorStop(.25,c);gr.addColorStop(1,'rgba(0,0,0,0)');cx.globalAlpha=.75;cx.fillStyle=gr;cx.fillRect(nx-rx*3.4,hy-rx*3.4,rx*6.8,rx*6.8);
   cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
   cx.lineCap='round';cx.lineWidth=10;cx.strokeStyle='rgba(0,0,0,.55)';cx.beginPath();cx.ellipse(nx,hy,rx+16,ry+16,0,0,7);cx.stroke();
   cx.lineWidth=7;cx.strokeStyle='#fff';cx.beginPath();cx.ellipse(nx,hy,rx+16,ry+16,0,-Math.PI/2,-Math.PI/2+Math.PI*2*frac);cx.stroke();   /* cincin sisa waktu tahan */
   cx.fillStyle='#fff';cx.font="700 "+Math.round(fs*1.25*pu)+"px 'Lilita One','Fredoka',system-ui,sans-serif";cx.lineWidth=6;cx.strokeText('TAHAN!',nx,hy-ry-26);cx.fillText('TAHAN!',nx,hy-ry-26)}
  cx.restore()};
 for(const n of G.notes){const L=n.len||0,dn=(n.t-t)/G.fall,y=PY(dn),dt=L?(n.t+L-t)/G.fall:dn,yt=L?PY(dt):y;if(y<-th||yt>H+th)continue;
  const held=G.hold[n.l]===n,end=n.t+L;
  if(!tiles&&(L?(n.s===1&&!held&&t-end>120):(n.s===1&&t-n.t>120)))continue;
  const x=AX+n.l*lw,cxm=x+lw/2;let a=1;if(!tiles&&n.s===1){if(!L)a=Math.max(0,1-(t-n.t)/120);else if(!held)a=Math.max(0,1-Math.max(0,t-end)/120)}
  cx.globalAlpha=n.s===2?.35:n.br?.45:a;const by=held?Math.min(y,hy):y;
  if(tiles){const top=(L?yt:y)-th/2,hgt=(L?by:y)+th/2-top,lit=held||n.done||(n.s===1&&!L),TH=TUI();
   if(lit){cx.globalAlpha=1;cx.fillStyle=TH?'rgba(255,214,120,.55)':'rgba(165,168,208,.6)';cx.fillRect(x+2,top+2,lw-4,hgt-4);cx.strokeStyle=TH?'#d9a22a':'#6b6f8d';cx.lineWidth=4;cx.strokeRect(x+2,top+2,lw-4,hgt-4)}
   else{const norm=n.s!==2&&!n.br;cx.fillStyle=n.s===2?'#e8473a':n.br?'#6a6585':TH?'#15100e':'#000';cx.fillRect(x,top,lw,hgt);
    if(TH&&norm){const pt=LQ?null:batik(lw);if(pt){cx.save();cx.translate(x,top);cx.fillStyle=pt;cx.fillRect(0,0,lw,hgt);cx.restore()}
     cx.strokeStyle='#d9a22a';cx.lineWidth=2;cx.strokeRect(x+1.5,top+1.5,lw-3,hgt-3);cx.strokeStyle='rgba(255,236,170,.35)';cx.lineWidth=1;cx.strokeRect(x+5,top+5,lw-10,hgt-10)}
    if(norm){const c=L?'#ff8a3a':'#fff1b8',bw=lw-8;   /* garis tepi tebal: tuts pendek = krem, tuts panjang = oranye + sekat kepala */
     cx.lineJoin='round';cx.strokeStyle='#000';cx.lineWidth=8;cx.strokeRect(x+4,top+4,bw,hgt-8);cx.strokeStyle=c;cx.lineWidth=4;cx.strokeRect(x+4,top+4,bw,hgt-8);
     if(L&&hgt>th+10){const sy2=top+hgt-th;cx.strokeStyle='#000';cx.lineWidth=7;cx.beginPath();cx.moveTo(x+4,sy2);cx.lineTo(x+lw-4,sy2);cx.stroke();cx.strokeStyle=c;cx.lineWidth=3;cx.stroke()}}
    if(norm){G.vt.push({x,w:lw,top,bot:top+hgt});if(NC){cx.save();cx.shadowColor=NC;cx.shadowBlur=10+TR*7;cx.strokeStyle=NC;cx.lineWidth=2+TR*.7;cx.strokeRect(x+1.5,top+1.5,lw-3,hgt-3);cx.restore()}}   /* bingkai tuts menyala neon saat combo */
    if(L){cx.fillStyle=TH?'rgba(255,214,120,.55)':'rgba(255,255,255,.3)';cx.fillRect(cxm-3,top+10,6,Math.max(0,hgt-20))}}}
  else{const c=n.br?'#6a6585':COL[n.l],s0=PS(dn),sh=held?1:s0,nx=LX(n.l,sh),ny=held?hy:y;
   if(L){const bw=Math.min(r*1.7,lw*.56),st=PS(dt),y2=held?hy:y,xs=held?1:s0,xt2=LX(n.l,st),xb2=LX(n.l,xs);   /* senar panjang: pita lebar, bergaris tepi, pita terang bergerak */
    const quad=k=>{cx.beginPath();cx.moveTo(xt2-bw*k/2*st,yt);cx.lineTo(xt2+bw*k/2*st,yt);cx.lineTo(xb2+bw*k/2*xs,y2);cx.lineTo(xb2-bw*k/2*xs,y2);cx.closePath()};
    const ga=cx.globalAlpha;cx.globalAlpha=ga*(held?1:.92);
    quad(1.3);cx.fillStyle=held?'#fff':'rgba(8,10,22,.88)';cx.fill();                                   /* garis tepi tebal (putih saat ditahan) */
    cx.fillStyle=c;if(held){cx.shadowColor=c;cx.shadowBlur=40}quad(1);cx.fill();cx.shadowBlur=0;
    cx.save();quad(1);cx.clip();cx.fillStyle='rgba(255,255,255,'+(held?.42:.22)+')';
    const gp=Math.max(34,H*.07),off=(now*(held?.5:.16))%gp;for(let yy=yt-gp+off;yy<y2+gp;yy+=gp)cx.fillRect(0,yy,W,gp*.38);   /* pita bergerak ke bawah = tanda "tahan" */
    cx.restore();
    quad(.26);cx.fillStyle='rgba(255,255,255,.75)';cx.fill();
    if(n.s!==2&&!n.br){const ey=yt,erx=bw*.62*st,ery=Math.max(4,erx*.38);                                  /* penanda ujung: lepas di sini */
     ell(xt2,ey,erx+4,ery+4);cx.fillStyle='#08091a';cx.fill();ell(xt2,ey,erx,ery);cx.fillStyle='#fff';cx.fill();ell(xt2,ey,erx*.55,ery*.55);cx.fillStyle=c;cx.fill()}
    cx.globalAlpha=ga;
    cx.globalAlpha=n.s===2?.35:n.br?.45:a}
   const rx=r*1.2*sh*(held?1.08+.05*Math.sin(now/60):1),ry=r*.66*sh*(held?1.08+.05*Math.sin(now/60):1);
   ell(nx,ny+ry*.3,rx,ry);cx.fillStyle='#161a28';cx.fill();                      /* sisi bawah (tebal) */
   if(held){cx.shadowColor=c;cx.shadowBlur=30}ell(nx,ny,rx,ry);cx.fillStyle='#f2f7ff';cx.fill();cx.shadowBlur=0;   /* cincin putih */
   ell(nx,ny,rx*.74,ry*.72);cx.fillStyle=c;cx.fill();                              /* badan berwarna */
   ell(nx,ny,rx*.34,ry*.32);cx.fillStyle='rgba(20,20,30,.55)';cx.fill();           /* lubang tengah */
   ell(nx-rx*.28,ny-ry*.3,rx*.22,ry*.16);cx.fillStyle='rgba(255,255,255,.6)';cx.fill();
   if(L&&n.s!==2&&!n.br)holdFx(n,held,nx,ny,rx,ry,c,now,t,hy,H)}
  cx.globalAlpha=1}
 fxDraw({W,H,hy,now});
 G.rg=G.rg.filter(g=>now-g.at<420);for(const g of G.rg){const k=(now-g.at)/420;cx.globalAlpha=(1-k)*.9;cx.strokeStyle=tiles?'#f6b73c':COL[g.l];cx.lineWidth=4*(1-k)+1;cx.beginPath();cx.arc(AX+g.l*lw+lw/2,g.y!=null?g.y:hy,r+k*lw*.45,0,7);cx.stroke();cx.globalAlpha=1}
 G.pt=G.pt.filter(p=>now-p.at<p.life);for(const p of G.pt){const k=(now-p.at)/p.life,q=(now-p.at)/1000;cx.globalAlpha=1-k;cx.fillStyle=p.c;cx.fillRect(p.x+p.vx*q-2,p.y+p.vy*q+520*q*q-2,4,4)}cx.globalAlpha=1
 cx.textAlign='center';cx.font='700 '+Math.round(Math.min(26,lw*.2))+"px 'Lilita One','Fredoka',system-ui,sans-serif";
 G.fx=G.fx.filter(f=>now-f.at<420);for(const f of G.fx){const k=(now-f.at)/420;cx.globalAlpha=1-k;cx.fillStyle=f.c;cx.strokeStyle='#000';cx.lineWidth=3;const fy=Math.max(30,f.y!=null?f.y-r-14:hy-r-14)-k*26;cx.strokeText(f.txt,AX+f.l*lw+lw/2,fy);cx.fillText(f.txt,AX+f.l*lw+lw/2,fy);cx.globalAlpha=1}
 if(t<0){cx.fillStyle='#fff';cx.font="700 "+Math.round(W*.28)+"px 'Lilita One',system-ui,sans-serif";cx.fillText(Math.ceil(-t/1000),W/2,H*.45)}}
function drawOpp(){const W=D.ow,H=D.oh;if(!W)return;const o=G.opp,t=o?o.t+(performance.now()-o.rx):-2000,hy=H*.85,lw=W/4;
 ox.clearRect(0,0,W,H);ox.fillStyle='#120d24';ox.fillRect(0,0,W,H);ox.strokeStyle='rgba(255,255,255,.12)';ox.lineWidth=1;
 for(let l=1;l<4;l++){ox.beginPath();ox.moveTo(l*lw,0);ox.lineTo(l*lw,H);ox.stroke()}
 ox.strokeStyle='#f6b73c';ox.beginPath();ox.moveTo(0,hy);ox.lineTo(W,hy);ox.stroke();
 for(const n of G.notes){const L=n.len||0,y=hy-(n.t-t)/G.fall*hy,yt=L?hy-(n.t+L-t)/G.fall*hy:y;if(y<-6||yt>hy+8)continue;const a0=Math.max(-3,yt-3),a1=Math.min(hy+6,y+3);if(a1>a0){ox.fillStyle=COL[n.l];ox.fillRect(n.l*lw+2,a0,lw-4,a1-a0)}}
 const m=G.sc,p=o?o.sc:0;$('ndbm').style.width=(m+p?Math.max(6,Math.min(94,m/(m+p)*100)):50)+'%';
 $('ndos').textContent=p;$('ndoc2').textContent=o?(o.fin?'selesai':(o.cb>=3?o.cb+' combo':'')):'menunggu…'}
function stopAudio(){if(G)for(const s of G.src){try{s.stop()}catch(e){}}}
function stopAll(){TK++;PT.clear();stopAudio();cancelAnimationFrame(raf);clearInterval(netT);clearInterval(waitT);G=null}

/* ---------- selesai & hasil ---------- */
function finish(){if(!G||G.over)return;G.over=1;stopAudio();G.fin={sc:G.sc,ac:acc(),mx:G.mx,cn:G.cn.slice(),ms:G.max-G.cn[0]-G.cn[1]-G.cn[2],brk:G.brk};G.finAt=Date.now();
 if(G.mode==='online'){sc('<h3>🏁 Selesai!</h3><p>Skormu '+G.sc+'. Menunggu lawan menyelesaikan lagu…</p>');
  clearInterval(netT);waitT=setInterval(()=>{if(!G)return;sendNet(1);if((G.opp&&G.opp.fin)||Date.now()-G.finAt>15000){clearInterval(waitT);showRes()}},500)}
 else showRes()}
function reward(gr,win){const base={S:20,A:12,B:6,C:2}[gr]||0,d=new Date().toISOString().slice(0,10),L=LS('aw_nd_day')||{},used=L.d===d?L.n|0:0;
 let n=Math.max(0,Math.min(base+(win?15:0),60-used));if(n&&window.GCH&&GCH.addCoins){GCH.addCoins(n);LS('aw_nd_day',{d,n:used+n})}else n=0;return n}
function showRes(){if(!G)return;const f=G.fin,a=f.ac,gr=a>=95?'S':a>=85?'A':a>=70?'B':'C',on=G.mode==='online',o=G.opp,os=o?o.sc:0,done=!!(o&&o.fin);
 const win=on&&f.sc>os&&done,draw_=on&&done&&f.sc===os;
 const key=G.o.song.id+'|'+G.o.sty+'|'+G.o.dif,bs=LS('aw_nd_best')||{};let nb='';if(f.sc>0&&(!bs[key]||f.sc>bs[key])){bs[key]=f.sc;LS('aw_nd_best',bs);nb=' · rekor baru!'}
 const coins=reward(gr,win);
 sc('<h3>'+(on?(!done?'Lawan belum selesai':win?'🏆 Kamu menang!':draw_?'🤝 Seri':'Kamu kalah'):'🎉 Selesai!')+'</h3><div class="ndgr">'+gr+'</div>'+
  (on?'<div class="ndvs"><span><small>Kamu</small><b>'+f.sc+'</b></span><span><small>'+esc(G.o.opp||'Lawan')+(done?'':' (belum selesai)')+'</small><b>'+os+'</b></span></div>':'<div class="ndvs"><span><small>Skor</small><b>'+f.sc+'</b></span></div>')+
  '<p>Akurasi '+a+'% · combo maks '+f.mx+nb+'</p><p class="ndj">Perfect '+f.cn[0]+' · Great '+f.cn[1]+' · Good '+f.cn[2]+' · Miss '+f.ms+(f.brk?' · Putus '+f.brk:'')+'</p>'+(coins?'<p>🪙 +'+coins+' koin</p>':'')+
  (on?'<button data-a="out">Keluar Ruang</button>':'<button data-a="again">↻ Main Lagi</button><button class="sec" data-a="hub">Menu Nadawa</button>'))}
function quit(){if(OX()&&((G&&G.mode==='online')||root.classList.contains('ndbt'))){window.OGX.exit();return}stopAll();openHub()}
function closeAll(){stopAll();cleanBM();if(root)root.hidden=true;try{typeof menuMus==='function'&&menuMus()}catch(e){}try{window.OGX&&window.OGX.sub&&window.OGX.sub(null)}catch(e){}}

/* ---------- online (online-game.js) ---------- */
function ogInit(pls){const s=byId(CF.song),pl=pls.slice(0,2).map(p=>({n:String(p.name||'Pemain').slice(0,12)}));
 /* lagu dari perangkat host: alamat file di Storage + chart dikirim lewat state ruang; tamu mengunduh & ikut mendengarkan */
 if(s.custom&&BM&&BM.id===s.id)return{t:-1,song:'up',up:{u:BM.url,n:BM.n},sty:CF.sty,dif:CF.dif,ch:s.ch||'',pl};
 const bi=SONGS.find(x=>x.id===s.id)||SONGS[0];
 return{t:-1,song:bi.id,sty:CF.sty,dif:CF.dif,ch:bi.syn?'':(CC()[bi.id]||''),pl}}
function ogShow(st,seat){build();const pl=st.pl||[];let song;
 if(st.song==='up'&&st.up&&okUrl(st.up.u)){song={id:'up'+String(st.up.u).split('/').pop().replace(/\W/g,'').slice(-10),n:String(st.up.n||'Lagu host').slice(0,28),e:'📡',remote:1,url:st.up.u};if(BM&&BM.url===st.up.u)song.blob=BM.blob}
 else song=byId(st.song==='up'?'pd':st.song);
 play({song,sty:STY[st.sty]?st.sty:'jalur',dif:DIFF[st.dif]?st.dif:'sedang',chs:st.ch||'',mode:'online',seat,opp:(pl[1-seat]||{}).n||'Lawan'})}
function ogInfo(pl){const h=pl&&pl[0],me=window.ONL&&ONL.cid&&ONL.cid(),s=byId(CF.song);
 if(h&&me&&h.id===me)return s.custom&&BM&&BM.id===s.id?'🎵 Lagu dari perangkatmu: <b>'+esc(BM.n)+'</b> · pemain lain ikut mendengarkan.':'🎵 Lagu: <b>'+esc(s.n)+'</b>';
 return '🎵 Lagu mengikuti pilihan host.'}
window.NADAWA={open:openHub,close:closeAll,og:{init:ogInit,show:ogShow,info:ogInfo,apply:()=>{},skip:st=>st,stop:closeAll}};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-nadawa]')){try{typeof window.ac==='function'&&window.ac()}catch(x){}openHub()}});
})();
