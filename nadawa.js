/* ===== NADAWA — game ritme Allwapoly (Jalur ala Guitar Hero + Tuts ala Piano Tiles), solo & battle online =====
   Dipasang seperti Congklawa:  <link rel="stylesheet" href="nadawa.css">  <script src="nadawa.js"></script>
   Tombol menu: <button data-nadawa="open" class="big gcard"><img src="logo-nadawa.webp"></button>
   Online: window.NADAWA.og = {init,show,apply,skip,stop}  (didaftarkan di online-game.js dengan kunci 'nadawa').
   Battle: dua pemain main BERSAMAAN di lagu & chart yang sama; progres dikirim ~7x/dtk lewat OGX.net / OGX.sub.

   LAGU
   - Bawaan sintetis  : SONGS (syn:1) melodi dibuat dari seed -> chart identik di semua perangkat, tanpa file audio.
   - Bawaan mp3       : SONGS (src:'file.mp3') chart dibuat otomatis (deteksi ketukan). Host mengirim chart ke tamu lewat state ruang.
   - Upload sendiri   : tombol "Tambah lagu" (disimpan di IndexedDB perangkat, hanya untuk solo).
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
const DIFF={mudah:{gap:380,fall:2000,hp:.26,n:'Mudah'},sedang:{gap:260,fall:1600,hp:.30,n:'Sedang'},sulit:{gap:170,fall:1300,hp:.34,n:'Sulit'}};
const STY={jalur:{n:'Jalur',e:'🎸'},tuts:{n:'Tuts',e:'🎹'}};
const COL=['#e8473a','#f6b73c','#3fae5a','#3b7ddd'],WIN=[50,100,150],PTS=[300,200,100],JN=['PERFECT','GREAT','GOOD'];
const KEYS={d:0,f:1,j:2,k:3,a:0,s:1,l:2,';':3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};
let CF=Object.assign({sty:'jalur',dif:'sedang',song:'pd'},LS('aw_nd_cfg')||{}),CUS=[],root,cv,cx,oc,ox,AC=null,G=null,TK=0,raf=0,netT=0,waitT=0,D={W:0,H:0},busy=0,PT=new Map(),LW=0;
const BGI=new Image();BGI.src='bg-malam.jpg';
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
function spark(l,n,c){if(!G||!D.W)return;const lw=D.W/4,hy=D.H*.84,T=performance.now();
 for(let i=0;i<n;i++)G.pt.push({x:l*lw+lw/2+(Math.random()-.5)*lw*.5,y:hy,vx:(Math.random()-.5)*240,vy:-120-Math.random()*280,c:c||(G.sty==='tuts'?'#ffd75e':COL[l]),at:T,life:380+Math.random()*320});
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
async function prep(song,chs){await ac();
 if(song.syn){const g=synGen(song.seed,song.bpm);return{notes:g.ev.map(e=>[e.t,e.l]),syn:g}}
 const ab=song.blob?await song.blob.arrayBuffer():await(await fetch(song.src)).arrayBuffer();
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
 cv.addEventListener('pointerdown',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),l=Math.max(0,Math.min(3,Math.floor((e.clientX-r.left)/r.width*4)));PT.set(e.pointerId,l);try{cv.setPointerCapture(e.pointerId)}catch(x){}tap(l)});
 const up=e=>{const l=PT.get(e.pointerId);if(l!==undefined){PT.delete(e.pointerId);release(l)}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 addEventListener('keyup',e=>{if(!G||root.hidden)return;const l=KEYS[e.key]!==undefined?KEYS[e.key]:KEYS[e.key.toLowerCase()];if(l!==undefined)release(l)});
 addEventListener('blur',()=>{if(G)for(let l=0;l<4;l++)release(l)});
 addEventListener('keydown',e=>{if(!G||root.hidden||e.repeat)return;const l=KEYS[e.key]!==undefined?KEYS[e.key]:KEYS[e.key.toLowerCase()];if(l!==undefined){e.preventDefault();tap(l)}});
 if(window.ResizeObserver)new ResizeObserver(fit).observe(root);addEventListener('resize',fit)}
function fit(){if(!cv||root.hidden)return;const d=Math.min(2,window.devicePixelRatio||1);
 for(const[c,x]of[[cv,cx],[oc,ox]]){const r=c.getBoundingClientRect();if(!r.width)continue;c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);x.setTransform(d,0,0,d,0,0);if(c===cv){D.W=r.width;D.H=r.height}else{D.ow=r.width;D.oh=r.height}}}
const sc=h=>{const e=$('ndsc');if(h==null){e.hidden=true;e.innerHTML='';return}e.hidden=false;e.innerHTML='<div class="ndc2">'+h+'</div>'};

/* ---------- menu utama Nadawa ---------- */
async function openHub(){build();stopAll();root.hidden=false;root.classList.remove('ndbt','ndplay');quiet();
 CUS=(await idbAll()).map(r=>({id:r.id,n:r.n,e:'📁',custom:1,blob:r.blob,ch:r.ch}));hub()}
function hub(msg){const best=LS('aw_nd_best')||{};
 const row=s=>{const b=best[s.id+'|'+CF.sty+'|'+CF.dif];return'<div class="nds'+(CF.song===s.id?' on':'')+'" data-a="song" data-v="'+esc(s.id)+'"><i>'+s.e+'</i><span><b>'+esc(s.n)+'</b><small>'+(s.custom?'Lagumu · solo saja':s.syn?'Melodi bawaan':'Chart otomatis')+(b?' · terbaik '+b:'')+'</small></span>'+(s.custom?'<button data-a="del" data-v="'+esc(s.id)+'" aria-label="Hapus">🗑</button>':'')+'</div>'};
 sc('<h3>🎵 Nadawa</h3><p>Ketuk nada tepat waktu. Nada panjang: tahan sampai habis. Di komputer pakai tombol D F J K.</p><div class="ndg">'+Object.keys(STY).map(k=>'<button class="'+(CF.sty===k?'on':'')+'" data-a="sty" data-v="'+k+'">'+STY[k].e+' '+STY[k].n+'</button>').join('')+'</div><div class="ndg">'+Object.keys(DIFF).map(k=>'<button class="'+(CF.dif===k?'on':'')+'" data-a="dif" data-v="'+k+'">'+DIFF[k].n+'</button>').join('')+'</div><div class="ndl">'+songs().map(row).join('')+'</div><label class="ndadd">➕ Tambah lagu (mp3)<input type="file" id="ndfile" accept="audio/*" hidden></label><button data-a="solo">▶ Main Solo</button><button data-a="online">⚔️ Battle Online (2 pemain)</button><button class="sec" data-a="close">Tutup</button>'+(msg?'<div class="ndmsg">'+esc(msg)+'</div>':''));
 const f=$('ndfile');if(f)f.onchange=()=>addSong(f.files&&f.files[0])}
async function addSong(f){if(!f)return;if(f.size>25e6)return hub('File terlalu besar (maks 25 MB).');
 const s={id:'u'+Date.now().toString(36),n:f.name.replace(/\.[^.]+$/,'').slice(0,28),e:'📁',custom:1,blob:f};
 sc('<h3>⏳ Membuat chart…</h3><p>Menganalisis ketukan lagu. Tunggu sebentar.</p>');
 try{await ac();const buf=await dAudio(await f.arrayBuffer()),ch=analyze(buf,s.id.length*97+buf.length%9973);if(ch.length<8)throw new Error('Lagu terlalu sepi atau formatnya tidak didukung.');
  s.ch=enc(ch);await idbPut({id:s.id,n:s.n,blob:f,ch:s.ch});CUS.push(s);CF.song=s.id;LS('aw_nd_cfg',CF);hub('Lagu "'+s.n+'" ditambahkan ('+ch.length+' nada).')}
 catch(e){hub('Gagal: '+(e&&e.message||'file audio tidak bisa dibaca'))}}
function onClick(e){const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;e.stopPropagation();
 if(a==='sty'||a==='dif'){CF[a]=v;LS('aw_nd_cfg',CF);hub()}
 else if(a==='song'){CF.song=v;LS('aw_nd_cfg',CF);hub()}
 else if(a==='del'){idbDel(v);CUS=CUS.filter(s=>s.id!==v);if(CF.song===v)CF.song='pd';hub()}
 else if(a==='solo')play({song:byId(CF.song),sty:CF.sty,dif:CF.dif,mode:'solo'});
 else if(a==='online')goOnline();
 else if(a==='close')closeAll();
 else if(a==='hub')openHub();
 else if(a==='x')quit();
 else if(a==='again')play(G.o);
 else if(a==='out'){if(OX())window.OGX.exit();else openHub()}}
async function goOnline(){const s=byId(CF.song);if(s.custom)return hub('Lagu upload hanya untuk solo. Pilih lagu bawaan untuk battle online.');
 if(!window.OGAME)return hub('Main Online belum siap (online-game.js belum dipasang).');
 if(!s.syn&&!CC()[s.id]){sc('<h3>⏳ Menyiapkan chart…</h3><p>Chart lagu dibuat sekali, lalu disimpan.</p>');try{await prep(s)}catch(e){return hub('Gagal menyiapkan lagu: '+(e&&e.message||e))}}
 root.hidden=true;window.OGAME.open('nadawa')}

/* ---------- permainan ---------- */
async function play(o){build();stopAll();quiet();const tk=++TK;root.hidden=false;root.classList.add('ndplay');root.classList.toggle('ndbt',o.mode==='online');$('ndsc').hidden=false;sc('<h3>⏳ Menyiapkan lagu…</h3><p>'+esc(o.song.n)+'</p>');
 let P;try{P=await prep(o.song,o.chs)}catch(e){if(tk!==TK)return;return sc('<h3>Gagal memuat lagu</h3><p>'+esc(e&&e.message||e)+'</p><button data-a="'+(o.mode==='online'?'out':'hub')+'">Kembali</button>')}
 if(tk!==TK)return;await ac();
 const df=DIFF[o.dif]||DIFF.sedang,notes=filt(P.notes,df.gap).map(n=>({t:n[0],l:n[1],s:0}));mkHold(notes,df.hp);
 G={o,mode:o.mode,sty:o.sty,fall:df.fall,notes,sc:0,cb:0,mx:0,cn:[0,0,0,0],pr:[0,0,0,0],hold:[null,null,null,null],pt:[],rg:[],brk:0,sa:0,fx:[],opp:null,over:0,
  t0:AC.currentTime+2.8,p0:performance.now()+2800,src:[],hud:'',last:notes.reduce((m,n)=>Math.max(m,n.t+(n.len||0)),0),now(){return AC.state==='running'?(AC.currentTime-this.t0)*1000:performance.now()-this.p0}};
 G.max=notes.length;
 if(P.buf){const s=AC.createBufferSource();s.buffer=P.buf;s.connect(AC.destination);s.start(G.t0);G.src.push(s)}
 else{for(const e of P.syn.ev)G.src.push(tone(G.t0+e.t/1000,e.f,.5,.22));for(const e of P.syn.bass)G.src.push(tone(G.t0+e.t/1000,e.f,1.1,.2,'sine'))}
 sc(null);root.dataset.sty=o.sty;const op=document.querySelector('.ndo');op.hidden=o.mode!=='online';
 if(o.mode==='online'){$('ndon').textContent=o.opp||'Lawan';$('ndos').textContent='0';$('ndoc2').textContent='';$('ndbm').style.width='50%';
  if(OX()&&window.OGX.sub)window.OGX.sub(d=>{if(G&&d&&d.k==='p')G.opp=Object.assign({},d,{rx:performance.now()})});
  netT=setInterval(()=>sendNet(0),140)}
 setTimeout(fit,0);fit();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function sendNet(fin){if(!G||!OX()||!window.OGX.net)return;window.OGX.net({k:'p',t:Math.round(G.now()),sc:G.sc,cb:G.cb,ac:acc(),fin:fin?1:0})}
const acc=()=>G&&G.max?Math.max(0,Math.round((G.cn[0]*100+G.cn[1]*80+G.cn[2]*50-G.brk*40)/G.max*10)/10):0;
function tap(l){if(!G||G.over||G.hold[l])return;const t=G.now();G.pr[l]=performance.now();
 if(t<-WIN[2])return;let best=null;
 for(const n of G.notes){if(n.t>t+WIN[2])break;if(n.s||n.l!==l)continue;if(Math.abs(n.t-t)<=WIN[2]&&(!best||Math.abs(n.t-t)<Math.abs(best.t-t)))best=n}
 if(best){const d=Math.abs(best.t-t),j=d<=WIN[0]?0:d<=WIN[1]?1:2;best.s=1;best.j=j;G.cn[j]++;G.cb++;if(G.cb>G.mx)G.mx=G.cb;
  G.sc+=Math.round(PTS[j]*(1+Math.min(G.cb,50)/50));fx(l,JN[j],j===0?'#ffe27a':j===1?'#9be3a7':'#9cc6ff');blip();
  spark(l,j===0?12:7);G.rg.push({l,at:performance.now()});if(best.len)G.hold[l]=best}
 else{G.cb=0;fx(l,'✗','#ff7a6e');wrong()}}
function release(l){if(!G||G.over)return;const n=G.hold[l];if(!n)return;const t=G.now();G.hold[l]=null;
 if(t>=n.t+n.len-140){n.done=1;holdDone(n)}else{n.br=1;G.cb=0;G.brk++;fx(l,'LEPAS','#ff7a6e');wrong()}}
function holdDone(n){G.sc+=Math.round(150*(1+Math.min(G.cb,50)/50));fx(n.l,'HOLD!','#ffe27a');spark(n.l,16);G.rg.push({l:n.l,at:performance.now()})}
function fx(l,txt,c){G.fx.push({l,txt,c,at:performance.now()});if(G.fx.length>12)G.fx.shift()}
function loop(){raf=requestAnimationFrame(loop);if(!G)return;const t=G.now();
 if(!G.over){for(const n of G.notes){if(n.s)continue;if(n.t<t-WIN[2]){n.s=2;G.cb=0;fx(n.l,'MISS','#ff7a6e');wrong()}else if(n.t>t)break}
  const T=performance.now(),dt=Math.min(100,T-(G.lt||T));G.lt=T;
  for(let l=0;l<4;l++){const n=G.hold[l];if(!n)continue;
   if(t>=n.t+n.len){G.hold[l]=null;n.done=1;holdDone(n)}
   else{G.pr[l]=T;G.sa+=dt*.035*(1+Math.min(G.cb,50)/50);if(G.sa>=1){const k=Math.floor(G.sa);G.sc+=k;G.sa-=k}if(T-(G.sp||0)>60){G.sp=T;spark(l,2)}}}
  if(t>G.last+1800)finish()}
 draw(t);hud();if(G.o.mode==='online')drawOpp()}
function hud(){const s=G.sc+'|'+G.cb;if(s!==G.hud){G.hud=s;$('nds').textContent=G.sc;$('ndcb').textContent=G.cb>=3?G.cb+' combo':''}
 $('ndpg').style.width=Math.max(0,Math.min(100,G.now()/(G.last+1800)*100))+'%'}
function draw(t){const W=D.W,H=D.H;if(!W)return;const lw=W/4,hy=H*.84,tiles=G.sty==='tuts',now=performance.now();cx.clearRect(0,0,W,H);
 if(tiles){cx.fillStyle='#1b1030';cx.fillRect(0,0,W,H);
  if(BGI.complete&&BGI.naturalWidth){const k=Math.max(W/BGI.naturalWidth,H/BGI.naturalHeight),iw=BGI.naturalWidth*k,ih=BGI.naturalHeight*k;cx.drawImage(BGI,(W-iw)/2,H-ih,iw,ih)}
  const tg=cx.createLinearGradient(0,0,0,H);tg.addColorStop(0,'rgba(0,0,0,.35)');tg.addColorStop(.45,'rgba(0,0,0,.12)');tg.addColorStop(1,'rgba(0,0,0,.45)');cx.fillStyle=tg;cx.fillRect(0,0,W,H)}else{const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0d0a1c');g.addColorStop(1,'#2a1752');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  if(BGJ.complete&&BGJ.naturalWidth){const k=Math.max(W/BGJ.naturalWidth,H/BGJ.naturalHeight),iw=BGJ.naturalWidth*k,ih=BGJ.naturalHeight*k;cx.drawImage(BGJ,(W-iw)/2,(H-ih)/2,iw,ih);
   const dk=cx.createLinearGradient(0,0,0,H);dk.addColorStop(0,'rgba(8,5,24,.78)');dk.addColorStop(.6,'rgba(8,5,24,.70)');dk.addColorStop(1,'rgba(8,5,24,.84)');cx.fillStyle=dk;cx.fillRect(0,0,W,H)}}
 for(let l=0;l<4;l++){const x=l*lw;if(tiles){cx.fillStyle=l%2?'rgba(255,246,220,.10)':'rgba(255,246,220,.18)';cx.fillRect(x,0,lw,H)}if(now-G.pr[l]<130){cx.fillStyle=tiles?'rgba(246,183,60,.35)':COL[l]+'55';cx.fillRect(x,0,lw,H)}
  cx.strokeStyle=tiles?'rgba(255,246,220,.45)':'rgba(255,255,255,.26)';cx.lineWidth=1;cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,H);cx.stroke()}
 cx.strokeStyle='#f6b73c';cx.lineWidth=3;cx.beginPath();cx.moveTo(0,hy);cx.lineTo(W,hy);cx.stroke();
 const r=Math.min(lw*.36,32),th=H*.2;
 if(!tiles)for(let l=0;l<4;l++){cx.strokeStyle=COL[l];cx.lineWidth=3;cx.beginPath();cx.arc(l*lw+lw/2,hy,r+3,0,7);cx.stroke()}
 for(const n of G.notes){const L=n.len||0,y=hy-(n.t-t)/G.fall*hy,yt=L?hy-(n.t+L-t)/G.fall*hy:y;if(y<-th||yt>H+th)continue;
  const held=G.hold[n.l]===n,end=n.t+L;
  if(L?(n.s===1&&!held&&t-end>120):(n.s===1&&t-n.t>120))continue;
  const x=n.l*lw,cxm=x+lw/2;let a=1;if(n.s===1){if(!L)a=Math.max(0,1-(t-n.t)/120);else if(!held)a=Math.max(0,1-Math.max(0,t-end)/120)}
  cx.globalAlpha=n.s===2?.35:n.br?.45:a;const by=held?Math.min(y,hy):y;
  if(tiles){const top=(L?yt:y)-th/2,hgt=(L?by:y)+th/2-top,lit=held||n.done||(n.s===1&&!L);
   cx.fillStyle=lit?'#f6b73c':n.s===2?'#e8473a':n.br?'#6a6585':'#1c1640';if(held){cx.shadowColor='#ffd75e';cx.shadowBlur=26}
   cx.fillRect(x+3,top,lw-6,hgt);cx.shadowBlur=0;cx.strokeStyle='#fff6dc';cx.lineWidth=2;cx.strokeRect(x+4,top+1,lw-8,hgt-2);
   cx.fillStyle='rgba(255,255,255,.14)';cx.fillRect(x+4,top+1,lw-8,5);
   if(L&&!held&&!lit){cx.fillStyle='rgba(246,183,60,.6)';cx.fillRect(cxm-3,top+10,6,Math.max(0,hgt-20))}
   if(held){cx.fillStyle='rgba(255,255,255,.4)';cx.fillRect(cxm-5,top,10,hgt)}}
  else{const c=n.br?'#6a6585':COL[n.l];
   if(L){const bw=Math.min(r*1.1,lw*.32);cx.fillStyle=c;if(held){cx.shadowColor=c;cx.shadowBlur=26}
    cx.globalAlpha*=held?1:.85;cx.fillRect(cxm-bw/2,yt,bw,Math.max(0,by-yt));cx.shadowBlur=0;
    cx.fillStyle='rgba(255,255,255,.55)';cx.fillRect(cxm-bw*.14,yt,bw*.28,Math.max(0,by-yt));cx.fillStyle=c;cx.beginPath();cx.arc(cxm,yt,bw/2,0,7);cx.fill()}
   const hyy=held?hy:y,rr=held?r*(1.12+.06*Math.sin(now/60)):r;cx.fillStyle=c;if(held){cx.shadowColor=c;cx.shadowBlur=30}
   cx.beginPath();cx.arc(cxm,hyy,rr,0,7);cx.fill();cx.shadowBlur=0;cx.strokeStyle='#fff';cx.lineWidth=3;cx.stroke()}
  cx.globalAlpha=1}
 G.rg=G.rg.filter(g=>now-g.at<420);for(const g of G.rg){const k=(now-g.at)/420;cx.globalAlpha=(1-k)*.9;cx.strokeStyle=tiles?'#f6b73c':COL[g.l];cx.lineWidth=4*(1-k)+1;cx.beginPath();cx.arc(g.l*lw+lw/2,hy,r+k*lw*.45,0,7);cx.stroke();cx.globalAlpha=1}
 G.pt=G.pt.filter(p=>now-p.at<p.life);for(const p of G.pt){const k=(now-p.at)/p.life,q=(now-p.at)/1000;cx.globalAlpha=1-k;cx.fillStyle=p.c;cx.fillRect(p.x+p.vx*q-2,p.y+p.vy*q+520*q*q-2,4,4)}cx.globalAlpha=1
 cx.textAlign='center';cx.font='700 '+Math.round(Math.min(26,lw*.2))+"px 'Lilita One','Fredoka',system-ui,sans-serif";
 G.fx=G.fx.filter(f=>now-f.at<420);for(const f of G.fx){const k=(now-f.at)/420;cx.globalAlpha=1-k;cx.fillStyle=f.c;cx.strokeStyle='#000';cx.lineWidth=3;cx.strokeText(f.txt,f.l*lw+lw/2,hy-r-14-k*26);cx.fillText(f.txt,f.l*lw+lw/2,hy-r-14-k*26);cx.globalAlpha=1}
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
function closeAll(){stopAll();if(root)root.hidden=true;try{typeof menuMus==='function'&&menuMus()}catch(e){}try{window.OGX&&window.OGX.sub&&window.OGX.sub(null)}catch(e){}}

/* ---------- online (online-game.js) ---------- */
function ogInit(pls){const s=byId(CF.song),bi=SONGS.find(x=>x.id===s.id)||SONGS[0];
 return{t:-1,song:bi.id,sty:CF.sty,dif:CF.dif,ch:bi.syn?'':(CC()[bi.id]||''),pl:pls.slice(0,2).map(p=>({n:String(p.name||'Pemain').slice(0,12)}))}}
function ogShow(st,seat){build();const pl=st.pl||[];play({song:byId(st.song),sty:STY[st.sty]?st.sty:'jalur',dif:DIFF[st.dif]?st.dif:'sedang',chs:st.ch||'',mode:'online',seat,opp:(pl[1-seat]||{}).n||'Lawan'})}
window.NADAWA={open:openHub,close:closeAll,og:{init:ogInit,show:ogShow,apply:()=>{},skip:st=>st,stop:closeAll}};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-nadawa]')){try{typeof window.ac==='function'&&window.ac()}catch(x){}openHub()}});
})();
