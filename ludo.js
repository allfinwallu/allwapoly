/* ===== ALLWAPOLY LUDO v3 (papan bintang kartun: jumlah lengan = jumlah pemain, markas segitiga) =====
   Mode mandiri (overlay) untuk 2-6 pemain, offline / lawan bot, di satu perangkat.
   Tidak memakai state Monopoly (S), hanya meminjam efek suara (sfx), celebrate() bila ada.
   Pasang: <link rel="stylesheet" href="ludo.css"> dan <script src="ludo.js"></script> + <script src="ludo-skill.js"></script> (skill kelas) di index.html. */
(function(){
'use strict';
/* musik gamelan bersama (gamelan.js); dimuat otomatis bila belum ada di index.html */
const GMLL=cb=>{if(window.GML)return cb(window.GML);let s=document.querySelector('script[data-gml]');if(!s){s=document.createElement('script');s.src='gamelan.js';s.dataset.gml='1';s.onerror=()=>console.warn('gamelan.js gagal dimuat: pastikan file ada di folder yang sama dengan ludo.js');document.head.appendChild(s)}s.addEventListener('load',()=>{if(window.GML)cb(window.GML)})};
/* musik menu utama (mtStop milik index.html) dimatikan agar tidak menimpa gamelan, sama seperti WAUNO */
const musOn=()=>{if(!(root&&!root.hidden))return;GMLL(g=>{if(g.theme()!=='gamelan')return;try{typeof mtStop==='function'&&mtStop()}catch(e){}g.start()})},musOff=()=>{if(window.GML)GML.stop()};

/* ---------- konstanta papan ---------- */
const COL=[
 {n:'Merah', c:'#ed1c24',c2:'#b3121a',l:'#ffc9cc'},
 {n:'Hijau', c:'#00a14b',c2:'#06703a',l:'#c6f0d6'},
 {n:'Kuning',c:'#ffe01b',c2:'#c9a800',l:'#fff6b0'},
 {n:'Biru',  c:'#25aaff',c2:'#1272c4',l:'#cdebff'},
 {n:'Ungu',  c:'#b52cff',c2:'#8316c4',l:'#ecd0ff'},
 {n:'Oranye',c:'#f7941d',c2:'#cc6a05',l:'#ffdcb3'}
];
/* warna bawaan per jumlah pemain */
const SEAT={2:[0,3],3:[0,1,3],4:[0,1,2,3],5:[0,1,2,3,4],6:[0,1,2,3,4,5]};
/* lengan papan yang dipakai tiap pemain (searah jarum jam dari kiri) */
const ARM={2:[0,2],3:[0,1,2],4:[0,1,2,3],5:[0,1,2,3,4],6:[0,1,2,3,4,5]};
const CX=500,CY=500,AP=13,BROWN='#3b2314';
/* diatur ulang oleh setGeo(): papan dengan lengan sebanyak pemain (3,4,5,6); 2 pemain memakai papan 4 lengan, duduk berhadapan */
let RING=52,RL=51,HOME=56,NA=4,U=62,D=93;
/* posisi relatif bidak: -1 markas | 0..RL-1 lintasan | RL..RL+4 jalur Home | HOME = masuk Home */
const PT=[0,[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];

/* ---------- util ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const S_=n=>{try{if(typeof sfx==='function')sfx(n)}catch(e){}};
const rad=a=>a*Math.PI/180;
const polar=(r,a)=>[CX+r*Math.cos(rad(a)),CY+r*Math.sin(rad(a))];
function setGeo(n){NA=n<3?4:n;RING=NA*AP;RL=RING-1;HOME=RL+5;U=56;D=1.5/Math.tan(Math.PI/NA)*U}
/* lengan 0 di kanan-bawah markas pemain 1, markas pemain 1 tepat di bawah, lalu searah jarum jam */
const th=a=>90-180/NA+a*360/NA;
/* titik di lengan a: ax = jarak ke arah luar dari pusat, lat = geser samping */
function armPt(a,ax,lat){const t=rad(th(a));return[CX+ax*Math.cos(t)-lat*Math.sin(t),CY+ax*Math.sin(t)+lat*Math.cos(t)]}
const cellPos=(a,j,l)=>armPt(a,D+(j+.5)*U,l*U);
/* 13 petak per lengan: 0-5 jalur keluar, 6 ujung, 7-12 jalur masuk; start = 8, bintang = 3 */
function ringXY(k){const a=Math.floor(k/AP),o=k%AP;return o<=5?cellPos(a,o,-1):o===6?cellPos(a,5,0):cellPos(a,12-o,1)}
const hcXY=(a,s)=>cellPos(a,5-s,0);
const hubXY=a=>armPt(a,.62*D,0);
/* segitiga markas pemain di lengan a: ujung dalam, dua sudut luar */
const yardTri=a=>[armPt(a,D,1.5*U),armPt(a,D+6*U,1.5*U),armPt(a+1,D+6*U,-1.5*U)];
/* 4 bidak markas: 1 di depan, 3 berjajar di dekat sisi luar (dihitung dari bentuk segitiga) */
function yardXY(a,i){const T=yardTri(a),M=[(T[1][0]+T[2][0])/2,(T[1][1]+T[2][1])/2],hw=[(T[2][0]-T[1][0])/2,(T[2][1]-T[1][1])/2];
 const H=Math.hypot(M[0]-T[0][0],M[1]-T[0][1]),q=(H<3.8*U?[[.62,-.66],[.62,-.22],[.62,.22],[.62,.66]]:[[.46,0],[.76,-.6],[.76,0],[.76,.6]])[i],t=q[0];
 return[T[0][0]+(M[0]-T[0][0])*t+hw[0]*q[1]*t,T[0][1]+(M[1]-T[0][1])*t+hw[1]*q[1]*t]}
const cellOf=(p,r)=>(AP*p.a+8+r)%RING;
const isSafe=k=>k%AP===8||k%AP===3;
const DSZ=()=>1.5*U;
let VB='0 0 1000 1000';
/* mata dadu (digambar di SVG); n=0 -> tanda tanya */
const pips=(n,s)=>!n?'<text y="3" font-size="'+(s*.6).toFixed(0)+'" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="#8a7a62">?</text>':
 (PT[n]||[]).map(j=>'<circle cx="'+((((j-1)%3)-1)*s*.27).toFixed(1)+'" cy="'+((Math.floor((j-1)/3)-1)*s*.27).toFixed(1)+'" r="'+(s*.075).toFixed(1)+'" fill="#222"/>').join('');
const hop=el=>{if(!el)return;el.classList.remove('hop');void el.getBoundingClientRect();el.classList.add('hop')};

/* ---------- state ---------- */
let L=null,TK=0,CFG=null,root=null;
/* ---------- ONLINE (online-game.js memasang window.OGX saat main online) ---------- */
const OX=()=>window.OGX&&window.OGX.on?window.OGX:null;
const mineL=()=>{const o=OX();return !o||(!!L&&o.mine(L.t))};
const snapL=()=>({g:'ludo',gid:L.gid||'',n:L.n,t:L.t,d:L.d|0,sixes:L.sixes|0,ph:L.ph,over:L.over?1:0,order:L.order.map(q=>L.pl.indexOf(q)),log:L.log.slice(-5),pl:L.pl.map(p=>({a:p.a,n:p.n,c:p.c,tok:p.tok,tp:p.tp,pcs:p.pcs.slice(),done:p.done?1:0,rank:p.rank|0,cls:p.cls||'',sk:p.sk||null})),fx:L.fx||null});
const sync=now=>{const o=OX();if(o&&L)o.push(snapL(),now)};
/* ---------- EFEK PESTA & SUARA KEMENANGAN (disintesis WebAudio, tanpa file tambahan) ----------
   LFX.piece(pi)  : satu bidak masuk Home  -> musik meriah + konfeti beberapa detik
   LFX.done(pi)   : semua bidak masuk Home -> fanfare besar + konfeti + suara "Selamat kamu berhasil..." */
const LFX=(()=>{
 let ac=null,mst=null,cv=null,raf=0,tmS=0,tmP=0,popEl=null;
 const getAC=()=>{try{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C()}if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}};
 const tone=(o,t,f,d,ty,v)=>{const a=o.ctx,os=a.createOscillator(),g=a.createGain();os.type=ty||'triangle';os.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+d);os.connect(g);g.connect(o.out);os.start(t);os.stop(t+d+.05)};
 let nb=null;
 const noise=(o,t,d,v,f,q)=>{const a=o.ctx;if(!nb){nb=a.createBuffer(1,a.sampleRate,a.sampleRate);const x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
  const s=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain();s.buffer=nb;s.loop=true;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q||1;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(bp);bp.connect(g);g.connect(o.out);s.start(t,Math.random()*.5);s.stop(t+d+.05)};
 const kick=(o,t)=>{const a=o.ctx,os=a.createOscillator(),g=a.createGain();os.frequency.setValueAtTime(150,t);os.frequency.exponentialRampToValueAtTime(45,t+.14);
  g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);os.connect(g);g.connect(o.out);os.start(t);os.stop(t+.25)};
 const mk=()=>{const a=getAC();if(!a)return null;stopSnd();const out=a.createGain();out.gain.value=.38;const cp=a.createDynamicsCompressor();out.connect(cp);cp.connect(a.destination);mst={ctx:a,out,cp};return mst};
 function stopSnd(){if(mst){try{mst.out.gain.cancelScheduledValues(0);mst.out.gain.value=0;const m=mst;setTimeout(()=>{try{m.out.disconnect();m.cp.disconnect()}catch(e){}},80)}catch(e){}mst=null}
  clearTimeout(tmS);try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
 /* musik meriah singkat (~3 dtk) saat 1 bidak masuk Home */
 function sndPiece(){const o=mk();if(!o)return;const t=o.ctx.currentTime+.03;
  [[523.25,0],[659.25,.12],[783.99,.24],[1046.5,.36],[783.99,.6],[1046.5,.72],[1318.5,.84]].forEach(([f,d])=>{tone(o,t+d,f,.22,'square',.16);tone(o,t+d,f/2,.22,'triangle',.2)});
  [[1568,1.08,1.5],[1318.5,1.08,1.5],[1046.5,1.08,1.5]].forEach(([f,d,l])=>tone(o,t+d,f,l,'triangle',.17));
  [0,.5,1,1.5,2,2.5].forEach(d=>{kick(o,t+d);noise(o,t+d+.25,.1,.5,1800,.8)});
  for(let i=0;i<14;i++)tone(o,t+1.1+Math.random()*1.8,1800+Math.random()*2400,.25,'sine',.06)}
 /* fanfare besar (~6 dtk) saat semua bidak sudah masuk Home */
 function sndDone(){const o=mk();if(!o)return;const t=o.ctx.currentTime+.03,C=523.25;
  const mel=[[1,0,.18],[1.26,.18,.18],[1.5,.36,.18],[2,.54,.5],[1.5,1.1,.18],[2,1.28,.18],[2.52,1.46,.18],[3,1.64,.9],
   [2.38,2.7,.2],[2.52,2.9,.2],[3,3.1,.2],[3.36,3.3,.2],[4,3.5,1.9]];
  mel.forEach(([m,d,l])=>{tone(o,t+d,C*m,l+.25,'sawtooth',.1);tone(o,t+d,C*m,l+.25,'square',.07);tone(o,t+d,C*m/2,l+.3,'triangle',.18)});
  [[1,1.26,1.5],[1.26,1.5,2],[1.5,2,3]].forEach(a=>a);
  [[2.7,[1,1.26,1.5]],[3.5,[2,2.52,3]]].forEach(([d,ch])=>ch.forEach(m=>tone(o,t+d,C*m,2,'sawtooth',.07)));
  for(let i=0;i<12;i++){kick(o,t+i*.5)}
  for(let i=0;i<24;i++)noise(o,t+i*.25+.12,.09,.35,2500,.9);
  noise(o,t+.2,4.8,.35,1400,.5);               /* sorak penonton */
  for(let i=0;i<70;i++)noise(o,t+.3+Math.random()*5,.05,.35,1200+Math.random()*3500,.7);   /* tepuk tangan */
  for(let i=0;i<30;i++)tone(o,t+1+Math.random()*4.5,2000+Math.random()*3000,.3,'sine',.05)}
 function say(txt){try{const s=window.speechSynthesis;if(!s)return;const u=new SpeechSynthesisUtterance(txt);u.lang='id-ID';u.rate=.95;u.pitch=1.15;u.volume=1;
  const v=s.getVoices().find(x=>/^id/i.test(x.lang));if(v)u.voice=v;s.cancel();s.speak(u)}catch(e){}}
 /* konfeti */
 const COLS=['#ff4d4d','#ffd43b','#4dabf7','#51cf66','#f06595','#ff922b','#b197fc'];
 function stopCf(){cancelAnimationFrame(raf);raf=0;if(cv){cv.remove();cv=null}}
 function confetti(ms,n,emo){stopCf();if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  cv=document.createElement('canvas');cv.className='lud-cf';document.body.appendChild(cv);
  const W=cv.width=innerWidth,H=cv.height=innerHeight,x=cv.getContext('2d'),ps=[];
  for(let i=0;i<n;i++){const left=i%2===0,e=emo&&i%7===0;
   ps.push({x:left?0:W,y:H*.9,vx:(left?1:-1)*(3+Math.random()*9),vy:-(9+Math.random()*(H/38)),g:.22+Math.random()*.12,s:6+Math.random()*7,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:COLS[i%COLS.length],e:e?emo[(i/7|0)%emo.length]:'',d:Math.random()*40|0})}
  /* hujan konfeti dari atas */
  for(let i=0;i<n*.6;i++)ps.push({x:Math.random()*W,y:-20-Math.random()*H*.6,vx:(Math.random()-.5)*2,vy:1.5+Math.random()*3,g:.02,s:6+Math.random()*6,r:Math.random()*6,vr:(Math.random()-.5)*.3,c:COLS[i%COLS.length],e:'',d:60+(Math.random()*ms/40|0)});
  const t0=performance.now();
  const f=now=>{const el=now-t0;x.clearRect(0,0,W,H);const fade=el>ms-700?Math.max(0,(ms-el)/700):1;x.globalAlpha=fade;
   ps.forEach(p=>{if(p.d>0){p.d--;return}p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.vx*=.992;p.r+=p.vr;
    if(p.e){x.save();x.translate(p.x,p.y);x.rotate(p.r);x.font=(p.s*3)+'px serif';x.textAlign='center';x.fillText(p.e,0,0);x.restore()}
    else{x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);x.restore()}});
   if(el<ms)raf=requestAnimationFrame(f);else stopCf()};
  raf=requestAnimationFrame(f)}
 /* kartu pop-up tengah layar */
 function pop(em,ttl,txt,col,ms){if(!popEl){popEl=document.createElement('div');popEl.className='lud-vic';document.body.appendChild(popEl)}
  popEl.style.setProperty('--pc',col||'#f6b73c');popEl.style.setProperty('--ms',ms+'ms');
  popEl.innerHTML='<div class="pe">'+em+'</div><div class="pt">'+esc(ttl)+'</div><div class="px">'+esc(txt)+'</div>';
  popEl.classList.remove('on');void popEl.offsetWidth;popEl.classList.add('on')}
 const isMe=pi=>{const o=OX();return o?!!o.mine(pi):!(L&&L.pl[pi]&&L.pl[pi].bot)};
 const nm=pi=>L&&L.pl[pi]?L.pl[pi].n:'';
 return{
  piece(pi){if(!L)return;const p=L.pl[pi];if(!p)return;const k=p.pcs.filter(x=>x===HOME).length;
   sndPiece();confetti(3200,110,['🎉','⭐','🎊']);pop('🏠🎉',k+'/4 bidak di Home!',nm(pi)+' berhasil memasukkan bidak!',COL[p.c]&&COL[p.c].c,3200)},
  done(pi){if(!L)return;const p=L.pl[pi];if(!p)return;sndDone();confetti(6500,240,['🎉','🎊','👑','⭐','🥳']);
   pop('👑','JUARA '+p.rank+'!',isMe(pi)?'Selamat! Kamu berhasil menyelesaikan game Ludowa ini!':'Selamat! '+nm(pi)+' berhasil menyelesaikan game Ludowa ini!',COL[p.c]&&COL[p.c].c,4600);
   clearTimeout(tmS);tmS=setTimeout(()=>say(isMe(pi)?'Selamat! Kamu berhasil menyelesaikan game Ludowa ini!':'Selamat! '+nm(pi)+' berhasil menyelesaikan game Ludowa ini!'),700)},
  stop(){stopSnd();stopCf();clearTimeout(tmP);if(popEl)popEl.classList.remove('on')}}})();
const sl=ms=>{const t=TK;return new Promise(r=>setTimeout(()=>r(t===TK),ms))};

function loadCfg(){
 let c=null;try{c=JSON.parse(localStorage.getItem('aw_ludo')||'null')}catch(e){}
 const n=c&&c.n>=2&&c.n<=6?c.n:4;
 const cfg={n,pl:[]};
 for(let k=0;k<6;k++){const o=c&&c.pl&&c.pl[k]||{};cfg.pl.push({name:String(o.name||'').slice(0,12),c:Number.isInteger(o.c)&&o.c>=0&&o.c<6?o.c:SEAT[6][k],bot:!!o.bot,tok:Number.isInteger(o.tok)&&o.tok>=0&&o.tok<8?o.tok:-1,tp:['p','n','b'].includes(o.tp)?o.tp:'b',cls:typeof o.cls==='string'&&o.cls!=='auto'?o.cls.slice(0,16):''})}
 seat(cfg,false);return cfg}
function saveCfg(){try{localStorage.setItem('aw_ludo',JSON.stringify(CFG))}catch(e){}}
/* beri warna bawaan sesuai jumlah pemain bila warna bentrok / baru ganti jumlah */
function seat(cfg,force){
 const s=SEAT[cfg.n],used=new Set();let bad=force;
 for(let k=0;k<cfg.n;k++){if(used.has(cfg.pl[k].c))bad=true;used.add(cfg.pl[k].c)}
 if(bad)for(let k=0;k<cfg.n;k++)cfg.pl[k].c=s[k]}

/* ---------- DOM ---------- */
function build(){
 if(root)return;
 root=document.createElement('div');root.id='lud';root.hidden=true;
 root.innerHTML=
 '<div class="lud-bw"><svg id="lud-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"></svg></div>'+
 '<button class="lud-menu" data-l="menu" aria-label="Menu">🏠</button>'+
 '<button class="lud-menu lud-mu" data-l="mu" aria-label="Musik">'+(window.GML?GML.label():'🔊')+'</button>'+
 '<div class="lud-sk" id="lud-sk" hidden></div>'+
 '<div class="lud-st" id="lud-st" hidden></div>';
 document.body.appendChild(root);
 const dl=document.createElement('div');dl.id='lud-dl';dl.className='lud-dl';dl.hidden=true;document.body.appendChild(dl);
 root.addEventListener('click',onClick);
 root.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.k!==undefined&&t.tagName==='INPUT'){CFG.pl[+t.dataset.k].name=t.value;saveCfg()}});
}

/* dialog kecil */
function dlg(html,btns){
 return new Promise(res=>{const d=$('lud-dl');d.hidden=false;
  d.innerHTML='<div class="lud-card">'+html+btns.map((b,i)=>'<button class="lud-btn'+(i?' sec':'')+'" data-d="'+i+'">'+b+'</button>').join('')+'</div>';
  d.onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;d.hidden=true;d.onclick=null;res(+b.dataset.d)}})}

/* ---------- menu setup ---------- */
function openSetup(){
 build();CFG=CFG||loadCfg();TK++;L=null;try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 root.hidden=false;$('lud-st').hidden=false;document.body.style.overflow='hidden';document.body.classList.add('lud-on');setupUI();musOn()}
/* ---------- layar awal Ludo: pilih Offline atau Online ---------- */
function openHub(){
 build();CFG=CFG||loadCfg();TK++;L=null;try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 root.hidden=false;$('lud-st').hidden=false;document.body.style.overflow='hidden';document.body.classList.add('lud-on');hubUI();musOn()}
function hubUI(){
 const sv=!!loadSave();
 $('lud-st').innerHTML='<div class="lud-card"><img class="lud-logo" src="logo-ludo.webp" alt="Ludo"><p>Keluarkan 4 bidakmu dari markas dengan angka 6, lalu antar semuanya ke Home!</p>'+
 '<div class="lud-modes">'+
 '<button type="button" class="lud-mode" data-l="hoff"><i>🏠</i><span><b>Offline</b><small>'+(sv?'Ada permainan tersimpan · bisa dilanjutkan':'2-6 pemain, 1 perangkat · boleh lawan bot')+'</small></span></button>'+
 '<button type="button" class="lud-mode on" data-l="hon"><i>🌐</i><span><b>Online</b><small>Main bareng teman beda perangkat · buat atau gabung ruang</small></span></button>'+
 '</div>'+
 '<button class="lud-btn sec" data-l="help">❔ Aturan Main</button><button class="lud-btn sec" data-l="exit">← Kembali ke Menu</button></div>'}
function setupUI(){
 const n=CFG.n;
 $('lud-st').innerHTML='<div class="lud-card"><img class="lud-logo sm" src="logo-ludo.webp" alt="Ludo"><h3>🏠 Offline</h3><p>Atur jumlah pemain, warna, token, dan nama. Jadikan pemain sebagai bot dengan tombol 🤖.</p>'+
 '<div class="lud-cnt"><button class="lud-btn" data-l="n" data-v="'+Math.max(2,n-1)+'" '+(n<=2?'disabled':'')+'>−</button><div><b>'+n+'</b> pemain</div><button class="lud-btn" data-l="n" data-v="'+Math.min(6,n+1)+'" '+(n>=6?'disabled':'')+'>+</button></div>'+
 CFG.pl.slice(0,n).map((p,k)=>'<div class="lud-row"><button class="lud-sw" data-l="col" data-k="'+k+'" style="--c:'+COL[p.c].c+'" aria-label="Ganti warna ('+COL[p.c].n+')" title="'+COL[p.c].n+'">.</button>'+
  '<button class="lud-tk" data-l="tok" data-k="'+k+'" aria-label="Pilih token karakter" title="Token karakter">'+(p.tok>=0?'<img src="tk'+p.tok+'.webp" alt="">':'🙂')+'</button>'+
  '<input maxlength="12" data-k="'+k+'" value="'+esc(p.name)+'" placeholder="'+(p.bot?'Bot':'Pemain '+(k+1))+'">'+
  '<button class="lud-cb" data-l="cls" data-k="'+k+'" title="Gacha kelas &amp; skill">'+(clsEmoji(k)||'🎲')+'</button>'+
  '<button class="lud-bt'+(p.bot?' on':'')+'" data-l="bot" data-k="'+k+'" title="Jadikan bot">🤖</button></div>').join('')+
 (clsNeed()&&CFG.pl.slice(0,n).some((p,k)=>!resolveCls(CFG.pl.slice(0,n),k))?'<button class="lud-btn sec" data-l="gall">🎲 Gacha Kelas Semua Pemain</button>':'')+(loadSave()?'<button class="lud-btn lud-go" data-l="resume">⏯ Lanjutkan Permainan</button><button class="lud-btn sec" data-l="go">▶ Mulai Baru</button>':'<button class="lud-btn lud-go" data-l="go">▶ Mulai Main</button>')+'<button class="lud-btn sec" data-l="help">❔ Aturan Main</button><button class="lud-btn sec" data-l="hub">← Kembali</button></div>'}

/* ---------- kelas & skill (offline: tiap pemain wajib gacha kelas, semua kelas masuk undian) ---------- */
const curCls=()=>{try{const c=window.GCH&&GCH.cur();return c?c.id:''}catch(e){return ''}};
function resolveCls(cf,k){const c=cf[k].cls;return window.LSK&&LSK.has(c)?c:''}
function clsEmoji(k){try{const c=resolveCls(CFG.pl.slice(0,CFG.n),k),g=c&&window.GCH&&GCH.get(c);return g?g.e:''}catch(e){return ''}}
const clsPool=()=>{try{return window.GCH&&window.LSK&&GCH.CL?GCH.CL.filter(c=>LSK.has(c.id)):[]}catch(e){return []}};
const clsNeed=()=>clsPool().length>0;
const pname=k=>{const p=CFG.pl[k];return p.name.trim()||(p.bot?'Bot':'Pemain '+(k+1))};
/* gacha satu pemain; k = indeks. Tiap pemain hanya sekali per permainan. */
function gachaClass(k,done){
 const d=$('lud-dl'),p=CFG.pl[k],pool=clsPool(),G=window.GCH;
 if(!pool.length){d.hidden=false;d.innerHTML='<div class="lud-card"><h3>Kelas &amp; Skill</h3><p>Daftar kelas belum tersedia.</p><button class="lud-btn sec" data-x="no">Tutup</button></div>';d.onclick=e=>{if(e.target.closest('button')){d.hidden=true;d.onclick=null}};return}
 const show=(c,fin)=>{d.hidden=false;
  d.innerHTML='<div class="lud-card"><h3>🎲 Gacha Kelas</h3><p>'+esc(pname(k))+'</p><div style="font-size:64px;line-height:1.2">'+c.e+'</div><p><b>'+esc(c.n)+'</b></p>'+
   (fin?'<p>'+esc(LSK.brief(c.id))+'</p><button class="lud-btn lud-go" data-x="ok">OK</button>':'<p>…</p>')+'</div>'};
 if(CFG.pl[k].cls&&LSK.has(CFG.pl[k].cls)){const c=G.get(p.cls);if(c){show(c,true);d.onclick=e=>{if(e.target.closest('button')){d.hidden=true;d.onclick=null}};return}}
 const win=pool[Math.random()*pool.length|0];let i=0;d.onclick=null;
 const tm=setInterval(()=>{show(pool[Math.random()*pool.length|0],false);if(++i>=10){clearInterval(tm);p.cls=win.id;saveCfg();show(win,true);
  d.onclick=e=>{if(e.target.closest('button')){d.hidden=true;d.onclick=null;setupUI();if(done)done()}}}},90)}
function gachaAll(){const ks=[];for(let k=0;k<CFG.n;k++)if(!resolveCls(CFG.pl.slice(0,CFG.n),k))ks.push(k);
 const pool=clsPool();if(!pool.length)return;
 const lines=ks.map(k=>{const c=pool[Math.random()*pool.length|0];CFG.pl[k].cls=c.id;return c.e+' <b>'+esc(pname(k))+'</b> · '+esc(c.n)});
 saveCfg();const d=$('lud-dl');d.hidden=false;
 d.innerHTML='<div class="lud-card"><h3>🎲 Hasil Gacha</h3>'+(lines.length?'<p>'+lines.join('<br>')+'</p>':'<p>Semua pemain sudah punya kelas.</p>')+'<button class="lud-btn lud-go" data-x="ok">OK</button></div>';
 d.onclick=e=>{if(e.target.closest('button')){d.hidden=true;d.onclick=null;setupUI()}}}

/* ---------- pilih token karakter (gambar tk0..tk7.webp milik Monopoly) ---------- */
function pickToken(k){
 const d=$('lud-dl'),p=CFG.pl[k];let sel=p.tok,tp=p.tp;
 const taken=new Set(CFG.pl.slice(0,CFG.n).map((q,j)=>j===k?-9:q.tok));
 const draw=()=>{d.hidden=false;
  d.innerHTML='<div class="lud-card"><h3>Token Karakter</h3><p>Pilih gambar untuk '+esc(p.name.trim()||(p.bot?'Bot':'Pemain '+(k+1)))+', lalu tentukan di mana gambarnya tampil.</p>'+
  '<div class="lud-tg"><button data-t="-1" class="'+(sel<0?'sel':'')+'" aria-label="Tanpa gambar">🚫</button>'+
  [0,1,2,3,4,5,6,7].map(a=>'<button data-t="'+a+'" class="'+(sel===a?'sel':'')+'"'+(taken.has(a)?' disabled':'')+'><img src="tk'+a+'.webp" alt=""></button>').join('')+'</div>'+
  '<div class="lud-tp">'+[['p','🎯 Di bidak'],['n','🏷️ Samping nama'],['b','✨ Keduanya']].map(x=>'<button data-p="'+x[0]+'" class="'+(tp===x[0]?'sel':'')+'">'+x[1]+'</button>').join('')+'</div>'+
  '<button class="lud-btn" data-x="ok">✔ Simpan</button><button class="lud-btn sec" data-x="no">Batal</button></div>'};
 d.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.t!==undefined){sel=+b.dataset.t;draw()}
  else if(b.dataset.p){tp=b.dataset.p;draw()}
  else if(b.dataset.x){d.hidden=true;d.onclick=null;if(b.dataset.x==='ok'){p.tok=sel;p.tp=tp;saveCfg();setupUI()}}};
 draw()}

/* ---------- papan SVG (petak-petak, gaya Ludo klasik) ---------- */
function boardSvg(pl){
 const by={};pl.forEach(p=>by[p.a]=COL[p.c]);
 const on=a=>!!by[a],cc=a=>on(a)?by[a].c:'#d9cfb4',cl=a=>on(a)?by[a].l:'#f1ead8',gcol=a=>on(a)&&by[a]===COL[2]?'#ff5a00':'#fff04d';
 const P=arr=>arr.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
 const sq=(q,rot,fill)=>{const tr='translate('+q[0].toFixed(1)+' '+q[1].toFixed(1)+') rotate('+rot+')';
  return '<rect x="'+(-U/2)+'" y="'+(-U/2)+'" width="'+U+'" height="'+U+'" rx="6" transform="'+tr+'" fill="'+fill+'" stroke="'+BROWN+'" stroke-width="2.4"/>'+
  (fill==='#fff'?'':'<rect x="'+(-U/2+4)+'" y="'+(-U/2+4)+'" width="'+(U-8)+'" height="'+((U-8)*.4).toFixed(1)+'" rx="4" transform="'+tr+'" fill="#fff" opacity=".3" pointer-events="none"/>')};
 const star=(x,y,R)=>{const p=[];for(let i=0;i<10;i++){const r=i%2?R*.45:R,a=rad(-90+i*36);p.push([x+r*Math.cos(a),y+r*Math.sin(a)])}
  return '<polygon points="'+P(p)+'" fill="#ffe27a" stroke="'+BROWN+'" stroke-width="2" stroke-linejoin="round"/>'};
 let s='',lst='';
 const ext=[];const dice=[];
 /* alas papan: bayangan kartun + papan krem berbingkai coklat & emas */
 {const ol=[],bt=.5*U;
  /* garis luar papan: ujung lengan + pelat markas, supaya bingkai kayu membungkus semuanya */
  for(let a=0;a<NA;a++){const T=yardTri(a),f=rad(th(a)+180/NA),dx=Math.cos(f),dy=Math.sin(f),mx=(T[1][0]+T[2][0])/2,my=(T[1][1]+T[2][1])/2;
   ol.push(T[1],[T[1][0]+dx*bt+(mx-T[1][0])*.07,T[1][1]+dy*bt+(my-T[1][1])*.07],[T[2][0]+dx*bt+(mx-T[2][0])*.07,T[2][1]+dy*bt+(my-T[2][1])*.07],T[2])}
  ol.forEach(q=>ext.push([q[0]-42,q[1]-42],[q[0]+42,q[1]+42+12]));
  const op=P(ol),sh=P(ol.map(q=>[q[0],q[1]+12]));
  /* paku emas di sepanjang bingkai */
  let nails='';
  for(let i=0;i<ol.length;i++){const p=ol[i],q=ol[(i+1)%ol.length],ex=q[0]-p[0],ey=q[1]-p[1],len=Math.hypot(ex,ey);if(len<60)continue;
   let nx=ey/len,ny=-ex/len;const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if(nx*(mx-CX)+ny*(my-CY)<0){nx=-nx;ny=-ny}
   const n=Math.max(1,Math.round(len/110));
   for(let k=0;k<n;k++){const t=(k+.5)/n,x=p[0]+ex*t+nx*14,y=p[1]+ey*t+ny*14;
    nails+='<circle cx="'+x.toFixed(1)+'" cy="'+(y+1.5).toFixed(1)+'" r="7.5" fill="#3b2314" opacity=".45"/><circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="7" fill="#ffd54a" stroke="'+BROWN+'" stroke-width="2.6"/><circle cx="'+(x-2).toFixed(1)+'" cy="'+(y-2.2).toFixed(1)+'" r="2.2" fill="#fff" opacity=".85"/>'}}
  s+='<defs><pattern id="lwd" width="120" height="52" patternUnits="userSpaceOnUse" patternTransform="rotate(-7)">'+
   '<rect width="120" height="52" fill="#d9964f"/><rect width="120" height="13" fill="#e6ab63"/><rect y="26" width="120" height="13" fill="#cf8844"/>'+
   '<path d="M0 13H120M0 26H120M0 39H120" stroke="#8a4f22" stroke-width="2.6"/>'+
   '<path d="M6 6Q30 2 54 6T102 6M0 20Q26 16 52 20T112 20M10 33Q40 29 70 33T120 33M0 46Q30 42 60 46T120 46" stroke="#a8652d" stroke-width="1.7" fill="none" opacity=".7"/>'+
   '<ellipse cx="84" cy="19" rx="7" ry="3.4" fill="none" stroke="#8a4f22" stroke-width="1.6" opacity=".8"/></pattern></defs>'+
   '<polygon points="'+sh+'" fill="#120904" opacity=".5" stroke="#120904" stroke-width="62" stroke-linejoin="round"/>'+
   '<polygon points="'+op+'" fill="none" stroke="'+BROWN+'" stroke-width="62" stroke-linejoin="round"/>'+
   '<polygon points="'+op+'" fill="none" stroke="url(#lwd)" stroke-width="54" stroke-linejoin="round"/>'+
   nails+
   '<polygon points="'+op+'" fill="#fff6dc" stroke="none"/>';
  /* list putih bergaris coklat, digambar paling akhir supaya rapi di atas petak & pelat */
  lst='<polygon points="'+op+'" fill="none" stroke="'+BROWN+'" stroke-width="17" stroke-linejoin="round" pointer-events="none"/>'+
   '<polygon points="'+op+'" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round" pointer-events="none"/>'}
 /* markas: segitiga berwarna + lantai putih, pelat warna di sisi luar */
 for(let a=0;a<NA;a++){
  const f=th(a)+180/NA,pi=pl.findIndex(p=>p.a===a),T=yardTri(a),ce=[(T[0][0]+T[1][0]+T[2][0])/3,(T[0][1]+T[1][1]+T[2][1])/3];
  let g='<g class="yd" '+(pi>=0?'id="yd'+pi+'"':'')+'>';
  g+='<polygon points="'+P(T)+'" fill="'+cc(a)+'" stroke="'+BROWN+'" stroke-width="3" stroke-linejoin="round"/>'+
   '<polygon points="'+P(T.map(q=>[ce[0]+(q[0]-ce[0])*.8,ce[1]+(q[1]-ce[1])*.8]))+'" fill="#fff" stroke="'+BROWN+'" stroke-width="2.4" stroke-linejoin="round"/>'+
   '<polygon class="gl" style="stroke:'+gcol(a)+'" points="'+P(T)+'" stroke-linejoin="round"/>';
  const mx=(T[1][0]+T[2][0])/2,my=(T[1][1]+T[2][1])/2,dx=Math.cos(rad(f)),dy=Math.sin(rad(f)),bt=.5*U;
  /* pelat nama di sisi luar markas (seperti papan referensi) */
  const Q1=[T[1][0]+dx*bt+(mx-T[1][0])*.07,T[1][1]+dy*bt+(my-T[1][1])*.07],Q2=[T[2][0]+dx*bt+(mx-T[2][0])*.07,T[2][1]+dy*bt+(my-T[2][1])*.07];
  g+='<polygon points="'+P([T[1],T[2],Q2,Q1])+'" fill="'+cc(a)+'" stroke="'+BROWN+'" stroke-width="3.5" stroke-linejoin="round"/>'+
   '<line x1="'+(T[1][0]+dx*bt*.3).toFixed(1)+'" y1="'+(T[1][1]+dy*bt*.3).toFixed(1)+'" x2="'+(T[2][0]+dx*bt*.3).toFixed(1)+'" y2="'+(T[2][1]+dy*bt*.3).toFixed(1)+'" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>';
  ext.push([Q1[0]-6,Q1[1]-6],[Q1[0]+6,Q1[1]+6],[Q2[0]-6,Q2[1]-6],[Q2[0]+6,Q2[1]+6]);
  if(pi>=0){const r=DSZ()/2+bt+16;dice.push([pi,mx+dx*r,my+dy*r])}
  if(on(a))for(let i=0;i<4;i++){const q=yardXY(a,i);g+='<circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="'+(.44*U).toFixed(1)+'" fill="'+cl(a)+'" stroke="'+by[a].c+'" stroke-width="3" stroke-dasharray="7 5"/>'}
  if(pi>=0){const bs=U;g+='<g class="rkb" id="rk'+pi+'" transform="translate('+ce[0].toFixed(1)+' '+ce[1].toFixed(1)+')" style="display:none"><g class="rki">'+
   '<ellipse cx="0" cy="'+(.08*bs).toFixed(1)+'" rx="'+(1.05*bs).toFixed(1)+'" ry="'+(1.05*bs).toFixed(1)+'" fill="#fff6dc" fill-opacity=".92" stroke="'+BROWN+'" stroke-width="3"/>'+
   '<text class="rkc" y="'+(-.62*bs).toFixed(1)+'" font-size="'+(.82*bs).toFixed(1)+'">👑</text>'+
   '<text class="rkm" y="'+(.12*bs).toFixed(1)+'" font-size="'+(.9*bs).toFixed(1)+'">🥇</text>'+
   '<text class="rkt" y="'+(.78*bs).toFixed(1)+'" style="font-size:'+(.34*bs).toFixed(1)+'px">JUARA 1</text></g></g>'}
  s+=g+'</g>'}
 /* lengan: 3 lajur x 6 petak */
 for(let a=0;a<NA;a++){const rot=th(a);
  for(let j=0;j<6;j++)for(let l=-1;l<=1;l++){
   let fill='#fff';
   if(l===0&&j<5)fill=cc(a);
   else if(l===1&&j===4&&on(a))fill=cc(a);
   s+=sq(cellPos(a,j,l),rot,fill)}
  const st=cellPos(a,3,-1);s+=star(st[0],st[1],.36*U);
  const t=cellPos(a,5,0),k=U;
  s+='<g transform="translate('+t[0].toFixed(1)+' '+t[1].toFixed(1)+') rotate('+(rot+180)+')"><path d="M'+(-.3*k)+' 0H'+.3*k+'M0 '+(-.24*k)+'L'+.3*k+' 0L0 '+.24*k+'" fill="none" stroke="'+(on(a)?by[a].c2:'#a89c80')+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>'}
 /* pusat: segitiga Home tiap warna */
 for(let a=0;a<NA;a++)s+='<polygon points="'+P([[CX,CY],armPt(a,D,-1.5*U),armPt(a,D,1.5*U)])+'" fill="'+cc(a)+'" stroke="'+BROWN+'" stroke-width="2.4" stroke-linejoin="round"/>';
 s+='<circle cx="500" cy="500" r="'+(.5*U).toFixed(1)+'" fill="#fff6dc" stroke="'+BROWN+'" stroke-width="3"/><text x="500" y="502" font-size="'+(.6*U).toFixed(0)+'" text-anchor="middle" dominant-baseline="central">🏠</text>'+lst;
 /* dadu tiap pemain, di samping markasnya */
 const ds=DSZ(),h=ds/2;
 dice.forEach(([pi,x,y])=>{const col=COL[pl[pi].c];ext.push([x-h-12,y-h-12],[x+h+12,y+h+12]);
  s+='<g class="dc dn" id="dc'+pi+'" data-pi="'+pi+'" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')">'+
   '<rect class="gl" style="stroke:'+(pl[pi].c===2?'#ff5a00':'#fff04d')+'" x="'+(-h-7)+'" y="'+(-h-7)+'" width="'+(ds+14)+'" height="'+(ds+14)+'" rx="'+(ds*.26).toFixed(1)+'"/>'+
   '<g class="db"><rect x="'+-h+'" y="'+-h+'" width="'+ds+'" height="'+ds+'" rx="'+(ds*.2).toFixed(1)+'" fill="'+col.c+'" stroke="'+BROWN+'" stroke-width="4"/>'+
   '<rect x="'+(-h+7)+'" y="'+(-h+7)+'" width="'+(ds-14)+'" height="'+(ds-14)+'" rx="'+(ds*.14).toFixed(1)+'" fill="#fff" stroke="'+BROWN+'" stroke-opacity=".5" stroke-width="2"/>'+
   '<g class="pp">'+pips(0,ds)+'</g></g>'+
   '<rect x="'+(-h-10)+'" y="'+(-h-10)+'" width="'+(ds+20)+'" height="'+(ds+20)+'" fill="transparent"/></g>';
  /* tombol skill kelas milik pemain ini, di samping dadunya (geser menyamping, menjauh dari nama) */
  if(window.LSK&&LSK.has(pl[pi].cls)){
   let rx=x-CX,ry=y-CY;const rl=Math.hypot(rx,ry)||1;rx/=rl;ry/=rl;
   let t0=-ry,t1=rx;const upN=y<CY-5;
   if(Math.abs(t1)>=Math.abs(t0)*.7){const sg=upN?1:-1;if(t1*sg<0){t0=-t0;t1=-t1}}else if(t0<0){t0=-t0;t1=-t1}
   const R=.62*U,off=h+R+12,bx=x+t0*off,by=y+t1*off,sf=.34*U;
   ext.push([bx-R-8,by-R-8],[bx+R+8,by+R+sf*1.6+8]);
   s+='<g class="sbt off" id="sb'+pi+'" data-l="skill" data-pi="'+pi+'" transform="translate('+bx.toFixed(1)+' '+by.toFixed(1)+')">'+
    '<circle class="sbc" r="'+R.toFixed(1)+'" fill="#7a4be8" stroke="'+BROWN+'" stroke-width="4"/>'+
    '<circle r="'+(R-6).toFixed(1)+'" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>'+
    '<text class="se" y="2" font-size="'+(R*1.1).toFixed(0)+'" text-anchor="middle" dominant-baseline="central">'+esc(LSK.emo(pl[pi]).trim()||'✨')+'</text>'+
    '<text class="ss" id="sbs'+pi+'" y="'+(R+sf*.95).toFixed(1)+'" style="font-size:'+sf.toFixed(1)+'px"></text>'+
    '<circle r="'+(R+8).toFixed(1)+'" fill="transparent"/></g>'}
  /* nama pemain kecil di dekat dadu (di atas bila dadu di sisi atas papan, selain itu di bawah); token karakter di sampingnya bila dipilih */
  const fs=.42*U,nm=(pl[pi].bot?'🤖 ':'')+(window.LSK?LSK.emo(pl[pi]):'')+(pl[pi].n.length>11?pl[pi].n.slice(0,10)+'…':pl[pi].n),up=y<CY-5,ty=up?y-h-15:y+h+15+fs*.75,tw=nm.length*fs*.6;
  const pp=pl[pi],hasT=pp.tok>=0&&pp.tp!=='p';let tx=x,anc='';
  if(hasT){const r=fs*.85,cy=ty-fs*.35,bw=2*r+8+tw,l=x-bw/2,ccx=l+r;tx=l+2*r+8;anc='text-anchor:start;';
   ext.push([l-4,cy-r-4],[l+bw+4,ty+8]);
   s+='<g class="ni" id="ni'+pi+'"><circle cx="'+ccx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+(r+2).toFixed(1)+'" fill="'+BROWN+'"/>'+
    '<clipPath id="nc'+pi+'"><circle cx="'+ccx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+r.toFixed(1)+'"/></clipPath>'+
    '<image href="tk'+pp.tok+'.webp" x="'+(ccx-r).toFixed(1)+'" y="'+(cy-r).toFixed(1)+'" width="'+(2*r).toFixed(1)+'" height="'+(2*r).toFixed(1)+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#nc'+pi+')"/>'+
    '<circle class="rg" cx="'+ccx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+r.toFixed(1)+'" fill="none" stroke="'+col.c+'" stroke-width="4"/></g>'}
  else ext.push([x-tw/2-4,ty-fs-4],[x+tw/2+4,ty+8]);
  s+='<text class="nm" id="nm'+pi+'" x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" style="'+anc+'font-size:'+fs.toFixed(1)+'px">'+esc(nm)+'</text>'});
 {let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;ext.forEach(q=>{x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])});
  const m=4;VB=[x0-m,y0-m,x1-x0+2*m,y1-y0+2*m].map(v=>v.toFixed(1)).join(' ')}
 s+='<g id="lud-pcs"></g>';return s}

/* bidak berbentuk pin (seperti Ludo klasik): alas warna + pin putih + bola warna bernomor */
function pieceSvg(pi,i,col,tk){
 const f=n=>(n*U).toFixed(1);
 const body='M0 '+f(.02)+'C'+f(-.14)+' '+f(-.18)+' '+f(-.42)+' '+f(-.38)+' '+f(-.42)+' '+f(-.72)+'A'+f(.42)+' '+f(.42)+' 0 0 1 '+f(.42)+' '+f(-.72)+'C'+f(.42)+' '+f(-.38)+' '+f(.14)+' '+f(-.18)+' 0 '+f(.02)+'Z';
 const head=tk>=0?
  '<circle cy="'+f(-.72)+'" r="'+(.34*U+2.5).toFixed(1)+'" fill="'+BROWN+'"/>'+
  '<clipPath id="tc'+pi+'_'+i+'"><circle cy="'+f(-.72)+'" r="'+f(.34)+'"/></clipPath>'+
  '<image href="tk'+tk+'.webp" x="'+f(-.34)+'" y="'+f(-1.06)+'" width="'+f(.68)+'" height="'+f(.68)+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#tc'+pi+'_'+i+')"/>'+
  '<circle cy="'+f(-.72)+'" r="'+f(.34)+'" fill="none" stroke="#fff" stroke-width="3"/>':
  '<circle cy="'+f(-.72)+'" r="'+f(.28)+'" fill="#fffdf5" stroke="'+BROWN+'" stroke-width="2.6"/>'+
  '<text class="tx" y="'+f(-.7)+'" style="font-size:'+f(.34)+'px;fill:'+col.c2+';stroke:#fffdf5;stroke-width:2.5">'+(i+1)+'</text>';
 return '<g class="lp nt" id="lp'+pi+'_'+i+'" data-p="'+pi+'" data-i="'+i+'">'+
 '<ellipse class="ring" cy="'+f(.05)+'" rx="'+f(.66)+'" ry="'+f(.42)+'"/>'+
 '<g class="bd">'+
 '<ellipse cy="'+f(.17)+'" rx="'+f(.46)+'" ry="'+f(.22)+'" fill="#120904" opacity=".35"/>'+
 '<ellipse cy="'+f(.1)+'" rx="'+f(.46)+'" ry="'+f(.26)+'" fill="'+col.c2+'" stroke="'+BROWN+'" stroke-width="3.2"/>'+
 '<ellipse cy="'+f(.05)+'" rx="'+f(.46)+'" ry="'+f(.22)+'" fill="'+col.c+'" stroke="'+BROWN+'" stroke-width="3.2"/>'+
 '<path d="'+body+'" fill="'+col.c+'" stroke="'+BROWN+'" stroke-width="3.6" stroke-linejoin="round"/>'+
 '<path d="M'+f(-.3)+' '+f(-.82)+'C'+f(-.34)+' '+f(-.55)+' '+f(-.2)+' '+f(-.34)+' '+f(-.1)+' '+f(-.2)+'" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="'+(.07*U).toFixed(1)+'" stroke-linecap="round"/>'+
 head+
 '<ellipse cx="'+f(-.14)+'" cy="'+f(-.93)+'" rx="'+f(.09)+'" ry="'+f(.05)+'" transform="rotate(-30 '+f(-.14)+' '+f(-.93)+')" fill="#fff" opacity=".85"/></g>'+
 '<circle cy="'+f(-.4)+'" r="'+f(.8)+'" fill="transparent"/></g>'}

function baseXY(p,r,i){
 if(r<0)return yardXY(p.a,i);
 if(r<RL)return ringXY(cellOf(p,r));
 if(r<HOME)return hcXY(p.a,r-RL+1);
 return hubXY(p.a)}
function place(){
 if(!L)return;const g={};
 L.pl.forEach((p,pi)=>p.pcs.forEach((r,i)=>{const b=baseXY(p,r,i),k=r<0?'y'+pi+'_'+i:Math.round(b[0])+','+Math.round(b[1]);(g[k]=g[k]||[]).push([pi,i,b,r])}));
 Object.keys(g).forEach(k=>{const a=g[k],n=a.length;a.forEach((q,ix)=>{const el=$('lp'+q[0]+'_'+q[1]);if(!el)return;
  const hub=q[3]===HOME,o=(ix-(n-1)/2),dx=n>1?o*(hub?.3:.36)*U:0,dy=.12*U;
  el.style.transform='translate('+(q[2][0]+dx).toFixed(1)+'px,'+(q[2][1]+dy).toFixed(1)+'px)'})})}

/* ---------- aturan ---------- */
function movesOf(p,d){
 const seen=new Set(),out=[];
 p.pcs.forEach((r,i)=>{if(r===HOME||seen.has(r))return;const ok=r===-1?(d===6||(window.LSK&&LSK.out(p,d))):r+d<=HOME;if(!ok)return;seen.add(r);out.push({i,from:r,to:r===-1?0:r+d})});
 return out}
function capAt(p,to){
 if(to<0||to>=RL)return false;const k=cellOf(p,to);if(isSafe(k))return false;
 return L.pl.some(q=>q!==p&&q.pcs.some(x=>x>=0&&x<RL&&cellOf(q,x)===k))}
function danger(p,k){
 return L.pl.some(q=>q!==p&&!q.done&&q.pcs.some(x=>{if(x<0||x>=RL)return false;const dd=(k-cellOf(q,x)+RING)%RING;return dd>=1&&dd<=6}))}
function botPick(p,mv){
 let best=null,bs=-1e9;
 mv.forEach(m=>{let s=m.to*.6+Math.random()*8;
  if(m.from===-1)s+=55;
  if(m.to===HOME)s+=95;else if(m.to>=RL)s+=45;
  if(capAt(p,m.to))s+=110;
  if(m.to<RL){const k=cellOf(p,m.to);if(isSafe(k))s+=25;else if(danger(p,k))s-=40}
  if(m.from>=0&&m.from<RL){const k0=cellOf(p,m.from);if(!isSafe(k0)&&danger(p,k0))s+=32}
  if(s>bs){bs=s;best=m}});
 return best}

/* ---------- jalannya permainan ---------- */
function startGame(){
 const cf=CFG.pl.slice(0,CFG.n);
 if(!cf.some(p=>!p.bot)){dlg('<h3>Minimal 1 manusia</h3><p>Matikan ikon 🤖 pada setidaknya satu pemain.</p>',['OK']);return}
 if(clsNeed()&&cf.some((p,k)=>!resolveCls(cf,k))){dlg('<h3>🎲 Gacha dulu</h3><p>Setiap pemain wajib gacha kelas sebelum main. Ketuk tombol 🎲 di samping nama, atau pakai Gacha Kelas Semua Pemain.</p>',['OK']);return}
 saveCfg();TK++;setGeo(CFG.n);
 L={pl:cf.map((p,k)=>{return{a:ARM[CFG.n][k],n:p.name.trim()||(p.bot?'Bot '+(cf.slice(0,k+1).filter(x=>x.bot).length):'Pemain '+(k+1)),c:p.c,bot:p.bot,tok:p.tok,tp:p.tp,cls:resolveCls(cf,k),sk:null,pcs:[-1,-1,-1,-1],done:0,rank:0}}),
    n:CFG.n,t:0,d:0,sixes:0,ph:'roll',busy:0,moves:null,order:[],log:[],over:0,gid:'ld'+Math.random().toString(36).slice(2,8)};
 CFG.pl.forEach(p=>{p.cls=''});saveCfg();/* tiap permainan baru wajib gacha ulang */
 mountBoard();
 say('Selamat bermain Ludo!');
 turn(false)}

function mountBoard(){
 $('lud-st').hidden=true;
 const svg=$('lud-svg');svg.innerHTML=boardSvg(L.pl);svg.setAttribute('viewBox',VB);svg.style.setProperty('--hp',(.62*U).toFixed(1)+'px');
 $('lud-pcs').innerHTML=L.pl.map((p,pi)=>p.pcs.map((_,i)=>pieceSvg(pi,i,COL[p.c],p.tok>=0&&p.tp!=='n'?p.tok:-1)).join('')).join('');
 place();requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('#lud .lp').forEach(e=>e.classList.remove('nt'))));
 }

/* ---------- simpan & lanjutkan permainan ---------- */
const SAVEK='aw_ludo_save';
function saveGame(){if(!L||L.over||OX())return;try{localStorage.setItem(SAVEK,JSON.stringify({v:1,n:L.n,t:L.t,d:L.d,sixes:L.sixes,order:L.order.map(q=>L.pl.indexOf(q)),pl:L.pl.map(p=>({a:p.a,n:p.n,c:p.c,bot:!!p.bot,tok:p.tok,tp:p.tp,cls:p.cls||'',sk:p.sk||null,pcs:p.pcs.slice(),done:p.done,rank:p.rank})),ts:Date.now()}))}catch(e){}}
function clearSave(){try{localStorage.removeItem(SAVEK)}catch(e){}}
function loadSave(){
 try{const s=JSON.parse(localStorage.getItem(SAVEK)||'null');
  if(!s||s.v!==1||!(s.n>=2&&s.n<=6)||!Array.isArray(s.pl)||s.pl.length!==s.n||!(s.t>=0&&s.t<s.n))return null;
  const na=s.n>4?6:4,home=na*AP-1+5;
  for(const p of s.pl){if(!Array.isArray(p.pcs)||p.pcs.length!==4||!p.pcs.every(r=>Number.isInteger(r)&&r>=-1&&r<=home)||!(p.c>=0&&p.c<6)||!(p.a>=0&&p.a<na))return null}
  return s}catch(e){return null}}
function resumeGame(){
 const sv=loadSave();if(!sv)return;TK++;setGeo(sv.n);
 L={n:sv.n,pl:sv.pl.map(p=>({a:p.a,n:String(p.n||'Pemain').slice(0,12),c:p.c,bot:!!p.bot,tok:Number.isInteger(p.tok)?p.tok:-1,tp:['p','n','b'].includes(p.tp)?p.tp:'b',cls:window.LSK&&LSK.has(p.cls)?p.cls:'',sk:window.LSK?LSK.san(p.sk):null,pcs:p.pcs.slice(),done:p.done?1:0,rank:p.rank|0})),
  t:sv.t,d:0,sixes:0,ph:'roll',busy:0,moves:null,order:[],log:[],over:0,gid:'ld'+Math.random().toString(36).slice(2,8)};
 L.order=(sv.order||[]).map(i=>L.pl[i]).filter(Boolean);
 mountBoard();say('Permainan dilanjutkan.');turn(false)}

function say(t){if(!L)return;L.log.push(esc(t));if(OX())ogToast(esc(t));const lg=$('lud-lg');if(lg)lg.innerHTML=L.log.slice(-4).reverse().map(x=>'<div>'+x+'</div>').join('')}
const cur=()=>L.pl[L.t];

function ui(){
 if(!L)return;const p=cur(),canRoll=L.ph==='roll'&&!L.busy&&!p.bot&&!L.over&&mineL();
 L.pl.forEach((q,k)=>{const on=k===L.t&&!q.done&&!L.over,dc=$('dc'+k),y=$('yd'+k);
  if(dc){dc.classList.toggle('on',on);dc.classList.toggle('dn',!on);dc.classList.toggle('can',on&&canRoll)}
  if(y)y.classList.toggle('on',on);const nm=$('nm'+k);if(nm)nm.classList.toggle('on',on);const ni=$('ni'+k);if(ni)ni.classList.toggle('on',on)});
 L.pl.forEach((q,k)=>{const b=$('rk'+k);if(!b)return;const sh=!!(q.done&&q.rank>0),was=b.style.display!=='none';
  if(sh){const mm=['🥇','🥈','🥉'][q.rank-1]||'🏅';b.querySelector('.rkm').textContent=mm;b.querySelector('.rkt').textContent='JUARA '+q.rank;b.style.display='';
   if(!was){b.classList.remove('sh');void b.getBoundingClientRect();b.classList.add('sh')}}
  else b.style.display='none'});
 if(window.LSK)LSK.ui()}

function mark(mv){
 document.querySelectorAll('#lud .lp.mv').forEach(e=>e.classList.remove('mv'));
 if(!mv)return;const p=cur(),froms=new Set(mv.map(m=>m.from));
 p.pcs.forEach((r,i)=>{if(froms.has(r)){const e=$('lp'+L.t+'_'+i);if(e)e.classList.add('mv')}})}

/* tandai bidak giliran ini (untuk memilih sasaran skill) */
function markIdx(list){document.querySelectorAll('#lud .lp.mv').forEach(e=>e.classList.remove('mv'));
 if(!list||!L)return;list.forEach(i=>{const e=$('lp'+L.t+'_'+i);if(e)e.classList.add('mv')})}

function turn(bonus){
 if(!L)return;L.ph='roll';L.busy=0;L.moves=null;mark(null);ui();saveGame();sync(1);
 if(cur().bot){const t=TK;setTimeout(async()=>{if(!(t===TK&&L&&L.ph==='roll'&&!L.busy))return;
  if(window.LSK){let r=false;try{r=await LSK.bot(cur())}catch(e){}if(r==='end')return}
  if(t===TK&&L&&L.ph==='roll'&&!L.busy)doRoll()},bonus?650:900)}}
function nextTurn(){
 if(window.LSK)LSK.tick(cur());
 L.sixes=0;
 for(let g=0;g<30;g++){L.t=(L.t+1)%L.pl.length;const q=cur();if(q.done)continue;
  if(window.LSK&&LSK.thaw(q)){say('❄️ '+q.n+' kena Mogok Massal! Giliran dilewati.');continue}break}
 turn(false)}

async function doRoll(){
 if(!L||L.ph!=='roll'||L.busy||L.over)return;
 L.busy=1;L.ph='rolling';const p=cur(),dc=$('dc'+L.t),pp=dc&&dc.querySelector('.pp'),ds=DSZ();ui();S_('dice');sync(1);
 if(dc)dc.classList.add('spin');
 for(let k=0;k<8;k++){if(pp)pp.innerHTML=pips(1+Math.floor(Math.random()*6),ds);if(!await sl(90))return}
 if(dc)dc.classList.remove('spin');
 let d=(window.LSK&&LSK.forced(p))||1+Math.floor(Math.random()*6);
 if(d===1&&window.LSK&&LSK.rr(p)){say('🔁 '+p.n+' dapat angka 1, dadu diulang otomatis!');d=1+Math.floor(Math.random()*6)}
 if(window.LSK)LSK.after(p,d);L.d=d;if(pp)pp.innerHTML=pips(d,ds);S_('land');
 say(p.n+' melempar angka '+d+(d===6?' 🎉':''));L.ph='anim';sync(1);
 if(d===6){L.sixes++;if(L.sixes>=3&&!(window.LSK&&LSK.six3(p))){say('Tiga angka 6 beruntun! Giliran '+p.n+' hangus.');S_('tax');if(!await sl(1200))return;nextTurn();return}}else L.sixes=0;
 const mv=movesOf(p,d);
 if(!mv.length){if(window.LSK&&!p.bot){const T0=TK,r=await LSK.offer(p);if(T0!==TK||!L)return;if(r){L.ph='roll';L.busy=0;doRoll();return}}
  say('Tidak ada bidak yang bisa jalan.');if(!await sl(1000))return;nextTurn();return}
 L.moves=mv;
 if(mv.length===1&&!(window.LSK&&!p.bot&&LSK.hold(p))){L.ph='anim';mark(mv);ui();if(!await sl(550))return;doMove(mv[0]);return}
 L.ph='move';L.busy=0;mark(p.bot?null:mv);ui();sync(1);
 if(p.bot){L.busy=1;if(!await sl(850))return;doMove(botPick(p,mv))}}

/* bidak termakan: berjalan mundur petak demi petak sampai start, lalu masuk ke kandang (markas) */
async function walkBack(q,pi,j,x){
 const el=$('lp'+pi+'_'+j);if(el){el.parentNode.appendChild(el);el.classList.remove('hit');void el.getBoundingClientRect();el.classList.add('hit')}
 if(!await sl(320))return false;
 const gap=Math.max(45,Math.min(90,1800/Math.max(1,x)));
 for(let s=x-1;s>=0;s--){q.pcs[j]=s;place();if(el)hop(el);S_('step');if(!await sl(gap))return false}
 q.pcs[j]=-1;place();if(el)hop(el);S_('land');
 return true}
/* mendarat: masuk Home / memakan bidak lawan (dipakai gerakan biasa & skill) */
async function landAt(p,pi,i,el){
 let cap=0,home=0;const caps=[],r=p.pcs[i];
 if(r===HOME){home=1;hop(el);S_('coin');say('🏠 '+p.n+' memasukkan bidak '+(i+1)+' ke Home!');if(!(p.pcs.every(x=>x===HOME)&&!p.done))LFX.piece(pi)}
 else if(r>=0&&r<RL){const k=cellOf(p,r);
  if(!isSafe(k))L.pl.forEach((q,qi)=>{if(q===p)return;q.pcs.forEach((x,j)=>{if(x>=0&&x<RL&&cellOf(q,x)===k){
   if(window.LSK&&LSK.guard(q,j))return;caps.push([q,qi,j,x]);q.pcs[j]=-1;cap++}})});
  if(cap){S_('takeover');say('⚔️ '+p.n+' memakan '+cap+' bidak lawan! Kembali ke markas.')}}
 if(!cap)place();
 sync(1);
 if(cap){caps.forEach(c=>{c[0].pcs[c[2]]=c[3]});place();
  const rs=await Promise.all(caps.map(c=>walkBack(c[0],c[1],c[2],c[3])));if(rs.some(v=>v===false))return null;
  if(!await sl(200))return null;
  if(window.LSK)LSK.onCap(p,cap)}
 return{cap,home}}
/* cek finis & akhir permainan; true bila permainan selesai */
function checkFin(p){
 if(!p.done&&p.pcs.every(x=>x===HOME)){p.done=1;L.order.push(p);p.rank=L.order.length;S_('upgrade');say('🏆 '+p.n+' finis di peringkat #'+p.rank+'!');ui();LFX.done(L.pl.indexOf(p))}
 const left=L.pl.filter(q=>!q.done);
 if(left.length<=1){if(left[0]){left[0].done=1;L.order.push(left[0]);left[0].rank=L.order.length}ui();endGame();return true}
 return false}
async function doMove(m){
 if(!L||L.over)return;const p=cur(),pi=L.t;L.busy=1;L.ph='anim';L.moves=null;mark(null);ui();
 const el=$('lp'+pi+'_'+m.i);if(el)el.parentNode.appendChild(el);
 if(m.from===-1){p.pcs[m.i]=0;place();sync();hop(el);S_('land');if(!await sl(380))return;say(p.n+' mengeluarkan bidak '+(m.i+1));
  const ex=window.LSK?LSK.outSteps(p):0;
  for(let s=0;s<ex&&p.pcs[m.i]<RL-1;s++){p.pcs[m.i]++;place();sync();hop(el);S_('step');if(!await sl(230))return}}
 else{for(let s=0;s<L.d;s++){p.pcs[m.i]++;place();sync();hop(el);S_('step');if(!await sl(230))return}}
 const R=await landAt(p,pi,m.i,el);if(!R)return;
 if(checkFin(p))return;
 const xt=window.LSK?LSK.xt(p):false,bonus=!p.done&&(L.d===6||R.cap||R.home||xt);
 if(bonus){say('🎲 '+p.n+' dapat lemparan bonus!');turn(true)}else nextTurn()}

async function endGame(rm){
 L.over=1;L.ph='over';clearSave();if(!rm)sync(1);mark(null);ui();S_('win');try{typeof celebrate==='function'&&celebrate()}catch(e){}
 const med=['🥇','🥈','🥉'];
 /* hadiah koin offline: pemain manusia pertama (akun login), wajib ada lawan bot; online dibayar oleh online-game.js */
 let rw='';
 if(!OX()&&L.gid&&L.pl.some(q=>q.bot)){const me=L.pl.find(q=>!q.bot);
  if(me&&me.rank>0){try{rw=window.GCH&&GCH.rankHtml?GCH.rankHtml({id:L.gid,rank:me.rank}):''}catch(e){}}
  if(me){try{window.AWD&&AWD.rec({id:L.gid,game:'ludo',rank:me.rank>0?me.rank:L.pl.length,n:L.pl.length,online:0})}catch(e){}}}   /* v7.4 */
 const a=await dlg('<h3>🏆 Permainan Selesai!</h3>'+L.order.map((q,i)=>'<div class="lud-rk" style="border-left-color:'+COL[q.c].c+'"><span>'+(med[i]||(i+1)+'.')+'</span><b>👑 '+esc(q.n)+'</b></div>').join('')+rw,OX()?['🌐 Keluar Ruang']:['🔁 Main Lagi','Menu Utama']);
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(OX()){OX().exit();return}
 if(a===0)openSetup();else closeLudo()}

function closeLudo(){
 LFX.stop();musOff();try{typeof menuMus==='function'&&menuMus()}catch(e){}TK++;L=null;if(window.LSK)LSK.ui();try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(root)root.hidden=true;document.body.style.overflow='';document.body.classList.remove('lud-on');{const d=$('lud-dl');if(d){d.hidden=true;d.onclick=null}}
 try{window.gmUI&&window.gmUI()}catch(e){}}

function help(){
 return dlg('<h3>❔ Aturan Ludo</h3><ol class="lud-rules">'+
 '<li>Tiap pemain punya <b>4 bidak</b> di markas (kotak berwarna di pojok papan).</li>'+
 '<li>Lempar dadu. Angka <b>6</b> mengeluarkan bidak dari markas ke petak start berwarna di lenganmu.</li>'+
 '<li>Angka <b>6 memberi lemparan bonus</b>. Tiga kali 6 berturut-turut = giliran hangus.</li>'+
 '<li>Bidak berjalan <b>searah jarum jam</b> mengelilingi papan, lalu belok masuk <b>jalur Home</b> warnamu (petak berwarna menuju pusat).</li>'+
 '<li>Petak <b>⭐ bintang</b> dan petak start berwarna itu <b>aman</b>: bidak tidak bisa dimakan di sana.</li>'+
 '<li>Mendarat di petak lawan (bukan aman) = bidak lawan <b>dimakan</b> dan kembali ke markas. Kamu dapat lemparan bonus.</li>'+
 '<li>Masuk Home butuh angka <b>pas</b>. Bidak masuk Home juga memberi lemparan bonus.</li>'+
 '<li>Yang memasukkan 4 bidak lebih dulu juara 1. Permainan lanjut sampai tinggal satu pemain.</li>'+
 '<li>Giliranmu: markas dan dadu warnamu menyala. <b>Ketuk dadu</b> untuk melempar, lalu <b>ketuk bidak</b> yang melompat-lompat untuk menjalankannya. Hanya satu pilihan? Bidak jalan sendiri.</li></ol>',['Tutup'])}

/* ---------- event ---------- */
function onClick(e){
 const dc=e.target.closest&&e.target.closest('.dc.can');
 if(dc&&L&&+dc.dataset.pi===L.t&&!cur().bot&&mineL()){doRoll();return}
 const lp=e.target.closest&&e.target.closest('.lp.mv');
 if(lp&&L&&L.pk&&window.LSK&&+lp.dataset.p===L.t){LSK.picked(+lp.dataset.i);return}
 if(lp&&L&&L.ph==='move'&&!L.busy&&!cur().bot&&mineL()){pickPiece(+lp.dataset.i);return}
 const t=e.target.closest('[data-l]');if(!t)return;const a=t.dataset.l;
 if(a==='n'){CFG.n=+t.dataset.v;seat(CFG,true);saveCfg();setupUI()}
 else if(a==='col'){const k=+t.dataset.k,u=new Set(CFG.pl.slice(0,CFG.n).map((p,j)=>j===k?-1:p.c));let c=CFG.pl[k].c;do{c=(c+1)%6}while(u.has(c));CFG.pl[k].c=c;saveCfg();setupUI()}
 else if(a==='bot'){CFG.pl[+t.dataset.k].bot=!CFG.pl[+t.dataset.k].bot;saveCfg();setupUI()}
 else if(a==='tok')pickToken(+t.dataset.k);
 else if(a==='cls')gachaClass(+t.dataset.k);
 else if(a==='gall')gachaAll();
 else if(a==='mu'){GMLL(g=>{g.toggle();t.textContent=g.label();if(!g.muted())g.start()})}
 else if(a==='skill'){if(window.LSK)LSK.use(t.dataset.pi)}
 else if(a==='skinfo'){if(window.LSK)LSK.info()}
 else if(a==='resume')resumeGame();
 else if(a==='go'){if(loadSave())dlg('<h3>Mulai baru?</h3><p>Permainan yang tersimpan akan dihapus.</p>',['Batal','Ya, Mulai Baru']).then(x=>{if(x===1){clearSave();startGame()}});else startGame()}
 else if(a==='exit')closeLudo();
 else if(a==='hub')openHub();
 else if(a==='hoff')openSetup();
 else if(a==='hon'){if(window.OGAME)OGAME.open('ludo');else dlg('<h3>Main Online belum siap</h3><p>File online-game.js belum dipasang.</p>',['OK'])}
 else if(a==='help')help();
 else if(a==='roll'){if(L&&!cur().bot&&mineL())doRoll()}
 else if(a==='mv'){if(L&&L.ph==='move'&&!L.busy&&!cur().bot&&mineL())pickPiece(+t.dataset.i)}
 else if(a==='online'){if(window.OGAME)OGAME.open('ludo');else dlg('<h3>Main Online belum siap</h3><p>File online-game.js belum dipasang.</p>',['OK'])}
 else if(a==='menu'){
  if(OX()){if(L&&!L.over)dlg('<h3>🌐 Keluar dari ruang?</h3><p>Kamu meninggalkan permainan online. Pemain lain bisa melewati giliranmu.</p>',['Lanjut Main','Ya, Keluar']).then(x=>{if(x===1&&OX())OX().exit()});else OX().exit();return}
  if(!L||L.over){openSetup();return}
  dlg('<h3>🏠 Keluar?</h3><p>Permainan tersimpan otomatis. Kamu bisa melanjutkannya lewat tombol Lanjutkan di menu Ludo.</p>',['Lanjut Main','Ya, ke Menu']).then(x=>{if(x===1)openSetup()})}}

function pickPiece(i){
 const p=cur(),from=p.pcs[i],m=L.moves&&L.moves.find(x=>x.from===from);if(m)doMove(m)}

/* ---------- tombol Ludo ada di menu utama (index.html, atribut data-ludo) ---------- */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ludo]')){try{typeof ac==='function'&&ac()}catch(x){}openHub()}});

/* ================= ONLINE ================= */
function ogCss(){if($('lud-ogcss'))return;const s=document.createElement('style');s.id='lud-ogcss';s.textContent=".lud-tt{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translate(-50%,-30px);z-index:99990;max-width:92vw;padding:8px 14px;border-radius:14px;background:#3b2314ee;color:#fff;font:600 14px/1.3 'Fredoka',system-ui,sans-serif;border:2px solid #f6b73c;box-shadow:0 5px 0 #1e0f07,0 10px 24px #0008;opacity:0;transition:transform .3s cubic-bezier(.2,1.4,.4,1),opacity .3s;pointer-events:none;text-align:center}.lud-tt.on{opacity:1;transform:translate(-50%,0)}";document.head.appendChild(s)}
let TTM=0;
function ogToast(h){try{ogCss();let e=$('lud-tt');if(!e){e=document.createElement('div');e.id='lud-tt';e.className='lud-tt';document.body.appendChild(e)}
 e.innerHTML=h;void e.offsetWidth;e.classList.add('on');clearTimeout(TTM);TTM=setTimeout(()=>e.classList.remove('on'),2600)}catch(x){}}
let DI=0;
/* dadu pemain yang sedang giliran: berputar saat 'rolling', selain itu menampilkan angka terakhir */
function ogDie(){clearInterval(DI);if(!L)return;
 L.pl.forEach((q,k)=>{const dc=$('dc'+k);if(!dc)return;if(k!==L.t){dc.classList.remove('spin');return}
  const pp=dc.querySelector('.pp'),ds=DSZ(),spin=L.ph==='rolling';dc.classList.toggle('spin',spin);
  if(pp)pp.innerHTML=pips(spin?1+Math.floor(Math.random()*6):(L.ph==='roll'?0:L.d),ds);
  if(spin&&pp)DI=setInterval(()=>{if(!L||L.ph!=='rolling'){clearInterval(DI);return}pp.innerHTML=pips(1+Math.floor(Math.random()*6),ds)},90)})}
/* state awal (host): pemain ke-k = lengan & warna ke-k sesuai jumlah pemain */
function ogInit(pls){
 pls=pls.slice(0,6);const n=Math.max(2,pls.length);
 return{g:'ludo',gid:'ld'+Math.random().toString(36).slice(2,8),n,t:0,d:0,sixes:0,ph:'roll',over:0,order:[],log:['Selamat bermain Ludo online!'],
  pl:pls.map((p,k)=>({a:ARM[n][k],n:String(p.name||'Pemain '+(k+1)).slice(0,12),c:SEAT[n][k],tok:Number.isInteger(p.av)&&p.av>=0&&p.av<8?p.av:-1,tp:'b',cls:window.LSK&&LSK.has(p.cls)?p.cls:'',sk:null,pcs:[-1,-1,-1,-1],done:0,rank:0}))}}
function ogShow(st,seat){OGQ.length=0;OGB=0;
 build();TK++;CFG=CFG||loadCfg();setGeo(st.n);
 L={n:st.n,pl:st.pl.map(p=>({a:p.a,n:p.n,c:p.c,bot:false,tok:p.tok,tp:p.tp,cls:window.LSK&&LSK.has(p.cls)?p.cls:'',sk:window.LSK?LSK.san(p.sk):null,pcs:p.pcs.slice(),done:p.done?1:0,rank:p.rank|0})),t:st.t,d:st.d|0,sixes:st.sixes|0,ph:st.ph,busy:0,moves:null,order:[],log:(st.log||[]).slice(),over:0,gid:st.gid||''};
 L.order=(st.order||[]).map(i=>L.pl[i]).filter(Boolean);L.lastLog=L.log[L.log.length-1]||'';L.fx=st.fx||null;L.fxSeen=st.fx&&st.fx.id||'';
 root.hidden=false;$('lud-st').hidden=true;document.body.style.overflow='hidden';document.body.classList.add('lud-on');musOn();
 mountBoard();
 if(st.over){L.over=1;L.ph='over';ui();endGame(true);return}
 /* masuk lagi di tengah giliranku: pulihkan fase dari lemparan terakhir */
 if(L.t===seat&&L.ph!=='roll'){
  const mid=(L.ph==='move'||L.ph==='anim')&&L.d>0,mv=mid?movesOf(cur(),L.d):[];
  if(mv.length){L.moves=mv;L.ph='move';mark(mv);ui();sync(1);return}
  if(mid){nextTurn();return}
  L.ph='roll';ui();sync(1);return}
 ogDie();ui()}
/* ---- terima snapshot: diantrekan & dijalankan berurutan. Bila ada langkah yang terlewat (jaringan lambat / snapshot menumpuk / tab di latar),
   bidak dijalankan petak demi petak, tidak lagi meluncur lurus melintasi papan ("teleport"). ---- */
const OGQ=[];let OGB=0;
function ogApply(st){OGQ.push(st);if(OGQ.length>6)OGQ.splice(0,OGQ.length-6);ogDrain()}
async function ogWalk(st){
 if(!L)return true;const mv=[],cp=[];
 st.pl.forEach((p,pi)=>{const q=L.pl[pi];if(!q)return;p.pcs.forEach((r,i)=>{const o=q.pcs[i];if(o>=0&&r>o+1&&r<=HOME)mv.push([pi,i,o,r]);else if(o>=0&&o<RL&&r<0)cp.push([pi,i,o])})});
 if(mv.length>1||(!mv.length&&!cp.length))return true;
 if(mv.length===1){
  const [pi,i,o,r]=mv[0],q=L.pl[pi],el=$('lp'+pi+'_'+i),gap=OGQ.length>1?90:230;
  if(el)el.parentNode.appendChild(el);
  for(let s=o+1;s<r;s++){q.pcs[i]=s;place();hop(el);S_('step');if(!await sl(gap))return false}}
 if(cp.length&&cp.length<=3){
  /* bidak yang dimakan: kembali petak demi petak (hanya bila tidak ada antrean menumpuk) */
  if(OGQ.length>1)return true;
  S_('takeover');
  const rs=await Promise.all(cp.map(c=>walkBack(L.pl[c[0]],c[0],c[1],c[2])));if(rs.some(v=>v===false))return false}
 return true}
async function ogDrain(){
 if(OGB)return;OGB=1;
 try{while(OGQ.length&&L){const st=OGQ.shift();let ok=true;try{ok=await ogWalk(st)}catch(e){}if(ok===false||!L)continue;ogApplyNow(st)}}
 finally{OGB=0}}
/* snapshot dari pemain lain */
function ogApplyNow(st){
 if(!L)return;TK++;
 const old=L.pl.map(p=>p.pcs.slice()),oldDone=L.pl.map(p=>!!p.done),oph=L.ph,wasT=L.t;
 L.t=st.t;L.d=st.d|0;L.sixes=st.sixes|0;L.ph=st.ph;L.busy=0;L.moves=null;if(st.gid)L.gid=st.gid;
 st.pl.forEach((p,k)=>{const q=L.pl[k];if(q){q.pcs=p.pcs.slice();q.done=p.done?1:0;q.rank=p.rank|0;q.sk=window.LSK?LSK.san(p.sk):null}});
 L.order=(st.order||[]).map(i=>L.pl[i]).filter(Boolean);
 const lg=(st.log||[]).slice(),last=lg[lg.length-1]||'',fresh=last&&last!==L.lastLog;L.lastLog=last;L.log=lg;
 place();
 let stp=0,hit=0,home=0;
 L.pl.forEach((q,pi)=>q.pcs.forEach((r,i)=>{const o=old[pi]&&old[pi][i];if(o===r)return;const el=$('lp'+pi+'_'+i);
  if(r<0){hit++;if(el){el.classList.remove('hit');void el.getBoundingClientRect();el.classList.add('hit')}}
  else{if(el){el.parentNode.appendChild(el);hop(el)}if(r===HOME)home++;else stp++}}));
 if(hit)S_('takeover');else if(home)S_('coin');else if(stp)S_('step');
 {let nd=-1,hp=-1;L.pl.forEach((q,pi)=>{if(q.done&&!oldDone[pi]&&q.rank>0)nd=pi;});
  if(nd<0)L.pl.forEach((q,pi)=>{const o=old[pi];if(o&&q.pcs.some((r,i)=>r===HOME&&o[i]!==HOME))hp=pi});
  if(nd>=0)LFX.done(nd);else if(hp>=0)LFX.piece(hp)}
 if(oph!=='rolling'&&L.ph==='rolling')S_('dice');else if(oph==='rolling'&&L.ph!=='rolling')S_('land');
 mark(null);ogDie();ui();
 const nfx=!!(st.fx&&st.fx.id&&st.fx.id!==L.fxSeen);if(st.fx)L.fx=st.fx;
 if(nfx){L.fxSeen=st.fx.id;if(window.LSK)LSK.pop(st.fx)}
 if(!st.over&&wasT!==L.t&&mineL()){ogToast('🎲 Giliranmu! Ketuk dadumu.');S_('buy')}
 else if(fresh&&!nfx)ogToast(last);
 if(st.over&&!L.over){L.over=1;L.ph='over';ui();endGame(true)}}
/* giliran pemain yang macet dilewati */
function ogSkip(st){const s=JSON.parse(JSON.stringify(st));let g=0;
 do{s.t=(s.t+1)%s.pl.length;g++}while(s.pl[s.t].done&&g<20);
 s.ph='roll';s.sixes=0;s.d=0;s.log=(s.log||[]).concat('⏭ Giliran '+esc(st.pl[st.t].n)+' dilewati (tidak aktif)').slice(-5);return s}
function ogStop(){OGQ.length=0;OGB=0;clearInterval(DI);closeLudo()}

window.LUDO={open:openHub,close:closeLudo,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:ogStop},
 /* API internal untuk ludo-skill.js */
 k:{get L(){return L},get RL(){return RL},get HOME(){return HOME},get RING(){return RING},get TK(){return TK},COL,$,esc,dlg,sfx:S_,say,ui,sync,place,hop,sl,walkBack,landAt,checkFin,
  next:nextTurn,cellOf,isSafe,toast:ogToast,mine:mineL,save:saveGame,markIdx,doRoll}};
})();
