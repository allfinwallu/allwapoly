/* ===== ALLWAPOLY LUDO v1 =====
   Mode mandiri (overlay) untuk 2-6 pemain, offline / lawan bot, di satu perangkat.
   Tidak memakai state Monopoly (S), hanya meminjam efek suara (sfx), celebrate() bila ada.
   Pasang: <link rel="stylesheet" href="ludo.css"> dan <script src="ludo.js"></script> di index.html. */
(function(){
'use strict';

/* ---------- konstanta papan ---------- */
const COL=[
 {n:'Merah', c:'#e63946',c2:'#b3202c',l:'#ffd6d9'},
 {n:'Hijau', c:'#2fa84f',c2:'#1d7a37',l:'#d3f2da'},
 {n:'Oranye',c:'#ff7a1a',c2:'#d4560a',l:'#ffdfc2'},
 {n:'Biru',  c:'#2a7de1',c2:'#1856aa',l:'#d2e6ff'},
 {n:'Kuning',c:'#f4b400',c2:'#c48a00',l:'#fff0b8'},
 {n:'Ungu',  c:'#9b59b6',c2:'#6f3a89',l:'#ecd9f5'}
];
const SEAT={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5]};
const CX=500,CY=500,RR=410,RING=48,PER=8,HOME=53,BROWN='#3b2314';
/* posisi relatif bidak: -1 markas | 0..47 lintasan (47 = petak sebelum garis start) | 48..52 jalur Home | 53 Home */
const PT=[0,[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];

/* ---------- util ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const S_=n=>{try{if(typeof sfx==='function')sfx(n)}catch(e){}};
const rad=a=>a*Math.PI/180;
const polar=(r,a)=>[CX+r*Math.cos(rad(a)),CY+r*Math.sin(rad(a))];
const cellAng=k=>-90+(((k%RING)+RING)%RING+.5)*(360/RING);
const cellXY=k=>polar(RR,cellAng(k));
const colXY=(c,j)=>polar(RR-52*j,cellAng(PER*c-1));
const hubXY=c=>polar(66,cellAng(PER*c-1));
const yardC=c=>polar(285,-90+60*c+22.5);
const yardXY=(c,i)=>{const o=yardC(c),d=[[-27,-27],[27,-27],[-27,27],[27,27]][i];return[o[0]+d[0],o[1]+d[1]]};
const cellOf=(p,r)=>(PER*p.c+r)%RING;
const isSafe=k=>k%4===0;
const face=n=>'<i></i>'.repeat(0)+[1,2,3,4,5,6,7,8,9].map(j=>'<i'+(PT[n]&&PT[n].includes(j)?' class="pp"':'')+'></i>').join('');

/* ---------- state ---------- */
let L=null,TK=0,CFG=null,root=null;
const sl=ms=>{const t=TK;return new Promise(r=>setTimeout(()=>r(t===TK),ms))};

function loadCfg(){
 let c=null;try{c=JSON.parse(localStorage.getItem('aw_ludo')||'null')}catch(e){}
 const n=c&&c.n>=2&&c.n<=6?c.n:4;
 const cfg={n,pl:[]};
 for(let k=0;k<6;k++){const o=c&&c.pl&&c.pl[k]||{};cfg.pl.push({name:String(o.name||'').slice(0,12),c:Number.isInteger(o.c)&&o.c>=0&&o.c<6?o.c:SEAT[6][k],bot:!!o.bot})}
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
 '<div class="lud-hd"><button data-l="menu">🏠 Menu</button><div class="lud-ti">LUDO</div><button data-l="help">❔</button></div>'+
 '<div class="lud-body"><div class="lud-bw"><svg id="lud-svg" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg"></svg></div>'+
 '<div class="lud-side"><div class="lud-ban" id="lud-ban"></div>'+
 '<div class="lud-ctl"><div class="lud-dice dim" id="lud-dice"></div><button class="lud-roll" id="lud-roll" data-l="roll">🎲 Lempar</button></div>'+
 '<div class="lud-mv" id="lud-mv"></div><div class="lud-pl" id="lud-pl"></div><div class="lud-lg" id="lud-lg"></div></div></div>'+
 '<div class="lud-st" id="lud-st" hidden></div><div class="lud-dl" id="lud-dl" hidden></div>';
 document.body.appendChild(root);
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
 root.hidden=false;$('lud-st').hidden=false;document.body.style.overflow='hidden';setupUI()}
function setupUI(){
 const n=CFG.n;
 $('lud-st').innerHTML='<div class="lud-card"><h3>🎲 Ludo</h3><p>Keluarkan 4 bidakmu dari markas dengan angka 6, lalu antar semuanya ke Home!</p>'+
 '<div class="lud-cnt"><button class="lud-btn" data-l="n" data-v="'+Math.max(2,n-1)+'" '+(n<=2?'disabled':'')+'>−</button><div><b>'+n+'</b> pemain</div><button class="lud-btn" data-l="n" data-v="'+Math.min(6,n+1)+'" '+(n>=6?'disabled':'')+'>+</button></div>'+
 CFG.pl.slice(0,n).map((p,k)=>'<div class="lud-row"><button class="lud-sw" data-l="col" data-k="'+k+'" style="--c:'+COL[p.c].c+'" aria-label="Ganti warna ('+COL[p.c].n+')" title="'+COL[p.c].n+'">.</button>'+
  '<input maxlength="12" data-k="'+k+'" value="'+esc(p.name)+'" placeholder="'+(p.bot?'Bot':'Pemain '+(k+1))+' ('+COL[p.c].n+')">'+
  '<button class="lud-bt'+(p.bot?' on':'')+'" data-l="bot" data-k="'+k+'" title="Jadikan bot">🤖</button></div>').join('')+
 '<button class="lud-btn lud-go" data-l="go">▶ Mulai Main</button><button class="lud-btn sec" data-l="help">❔ Aturan Main</button><button class="lud-btn sec" data-l="exit">Kembali ke Menu</button></div>'}

/* ---------- papan SVG ---------- */
function boardSvg(active){
 const act=new Set(active);let s='';
 s+='<circle cx="500" cy="500" r="492" fill="#3b2314"/><circle cx="500" cy="500" r="480" fill="#f6b73c"/><circle cx="500" cy="500" r="470" fill="#fff6dc"/>';
 for(let c=0;c<6;c++){
  const a0=-90+60*c-7.5,a1=a0+60,p0=polar(470,a0),p1=polar(470,a1),on=act.has(c);
  s+='<path d="M500 500L'+p0+'A470 470 0 0 1 '+p1+'Z" fill="'+(on?COL[c].l:'#eadfc4')+'" opacity="'+(on?.85:.5)+'" stroke="#3b2314" stroke-width="2"/>'}
 /* hub */
 s+='<circle cx="500" cy="500" r="104" fill="#3b2314"/>';
 for(let c=0;c<6;c++){const a=cellAng(PER*c-1),p0=polar(100,a-30),p1=polar(100,a+30);
  s+='<path d="M500 500L'+p0+'A100 100 0 0 1 '+p1+'Z" fill="'+(act.has(c)?COL[c].c:'#b9ad92')+'" stroke="#3b2314" stroke-width="3"/>'}
 s+='<circle cx="500" cy="500" r="26" fill="#fff6dc" stroke="#3b2314" stroke-width="4"/><text x="500" y="502" font-size="28" text-anchor="middle" dominant-baseline="central">🏠</text>';
 /* markas & jalur home */
 for(let c=0;c<6;c++){if(!act.has(c))continue;const y=yardC(c);
  s+='<circle cx="'+y[0]+'" cy="'+y[1]+'" r="76" fill="#3b2314"/><circle cx="'+y[0]+'" cy="'+y[1]+'" r="70" fill="'+COL[c].c+'"/><circle cx="'+y[0]+'" cy="'+y[1]+'" r="58" fill="'+COL[c].l+'"/>';
  for(let i=0;i<4;i++){const q=yardXY(c,i);s+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="25" fill="#fff" stroke="'+COL[c].c+'" stroke-width="4" stroke-dasharray="6 4"/>'}
  for(let j=1;j<=5;j++){const q=colXY(c,j);s+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="23" fill="'+(j==5?COL[c].c:COL[c].l)+'" stroke="'+BROWN+'" stroke-width="3.5"/>'+(j==5?'<text class="lc-star" x="'+q[0]+'" y="'+(q[1]+1)+'" fill="#fff">▶</text>':'')}}
 /* lintasan */
 for(let k=0;k<RING;k++){const q=cellXY(k),st=k%PER===0,c=k/PER,own=st&&act.has(c);
  s+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="24" fill="'+(own?COL[c].c:'#fffdf5')+'" stroke="'+BROWN+'" stroke-width="3.5"/>';
  if(isSafe(k))s+='<text class="lc-star" x="'+q[0]+'" y="'+(q[1]+1)+'" fill="'+(own?'#fff':'#f4a300')+'" stroke="'+BROWN+'" stroke-width="1.2">★</text>'}
 s+='<g id="lud-pcs"></g>';return s}

function pieceSvg(pi,i,col){
 return '<g class="lp nt" id="lp'+pi+'_'+i+'" data-p="'+pi+'" data-i="'+i+'"><circle class="ring" r="32"/><ellipse class="sh" cy="16" rx="18" ry="7"/>'+
 '<g class="bd"><circle r="24" fill="'+BROWN+'"/><circle r="20" fill="'+col.c+'" stroke="#fff" stroke-width="3"/><circle cx="-7" cy="-8" r="5" fill="#fff" opacity=".6"/><text class="tx" y="2">'+(i+1)+'</text></g>'+
 '<circle r="36" fill="transparent"/></g>'}

function baseXY(p,r,i){
 if(r<0)return yardXY(p.c,i);
 if(r<RING)return cellXY(cellOf(p,r));
 if(r<HOME)return colXY(p.c,r-47);
 return hubXY(p.c)}
function place(){
 if(!L)return;const g={};
 L.pl.forEach((p,pi)=>p.pcs.forEach((r,i)=>{const b=baseXY(p,r,i),k=r<0?'y'+pi+'_'+i:Math.round(b[0])+','+Math.round(b[1]);(g[k]=g[k]||[]).push([pi,i,b,r])}));
 Object.keys(g).forEach(k=>{const a=g[k],n=a.length;a.forEach((q,ix)=>{const el=$('lp'+q[0]+'_'+q[1]);if(!el)return;
  const hub=q[3]===HOME,o=(ix-(n-1)/2),dx=n>1?o*(hub?22:14):0,dy=n>1?o*(hub?6:-7):0;
  el.style.transform='translate('+(q[2][0]+dx).toFixed(1)+'px,'+(q[2][1]+dy).toFixed(1)+'px)'})})}

/* ---------- aturan ---------- */
function movesOf(p,d){
 const seen=new Set(),out=[];
 p.pcs.forEach((r,i)=>{if(r===HOME||seen.has(r))return;const ok=r===-1?d===6:r+d<=HOME;if(!ok)return;seen.add(r);out.push({i,from:r,to:r===-1?0:r+d})});
 return out}
function capAt(p,to){
 if(to<0||to>=RING)return false;const k=cellOf(p,to);if(isSafe(k))return false;
 return L.pl.some(q=>q!==p&&q.pcs.some(x=>x>=0&&x<RING&&cellOf(q,x)===k))}
function danger(p,k){
 return L.pl.some(q=>q!==p&&!q.done&&q.pcs.some(x=>{if(x<0||x>=RING)return false;const dd=(k-cellOf(q,x)+RING)%RING;return dd>=1&&dd<=6}))}
function botPick(p,mv){
 let best=null,bs=-1e9;
 mv.forEach(m=>{let s=m.to*.6+Math.random()*8;
  if(m.from===-1)s+=55;
  if(m.to===HOME)s+=95;else if(m.to>=RING)s+=45;
  if(capAt(p,m.to))s+=110;
  if(m.to<RING){const k=cellOf(p,m.to);if(isSafe(k))s+=25;else if(danger(p,k))s-=40}
  if(m.from>=0&&m.from<RING){const k0=cellOf(p,m.from);if(!isSafe(k0)&&danger(p,k0))s+=32}
  if(s>bs){bs=s;best=m}});
 return best}

/* ---------- jalannya permainan ---------- */
function startGame(){
 const cf=CFG.pl.slice(0,CFG.n);
 if(!cf.some(p=>!p.bot)){dlg('<h3>Minimal 1 manusia</h3><p>Matikan ikon 🤖 pada setidaknya satu pemain.</p>',['OK']);return}
 saveCfg();TK++;
 L={pl:cf.map((p,k)=>{return{n:p.name.trim()||(p.bot?'Bot '+(cf.slice(0,k+1).filter(x=>x.bot).length):'Pemain '+(k+1)),c:p.c,bot:p.bot,pcs:[-1,-1,-1,-1],done:0,rank:0}}),
    t:0,d:0,sixes:0,ph:'roll',busy:0,moves:null,order:[],log:[],over:0};
 $('lud-st').hidden=true;
 const svg=$('lud-svg');svg.innerHTML=boardSvg(L.pl.map(p=>p.c));
 $('lud-pcs').innerHTML=L.pl.map((p,pi)=>p.pcs.map((_,i)=>pieceSvg(pi,i,COL[p.c])).join('')).join('');
 place();requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('#lud .lp').forEach(e=>e.classList.remove('nt'))));
 $('lud-dice').innerHTML=face(1);say('Selamat bermain Ludo! Keluarkan bidak dengan angka 6.');
 turn(false)}

function say(t){if(!L)return;L.log.push(esc(t));const lg=$('lud-lg');if(lg)lg.innerHTML=L.log.slice(-4).reverse().map(x=>'<div>'+x+'</div>').join('')}
const cur=()=>L.pl[L.t];

function desc(m){
 const p=cur();
 if(m.to===HOME)return '🏠 Masuk Home';
 if(m.from===-1)return '🚀 Keluar markas';
 if(capAt(p,m.to))return '⚔️ Makan lawan!';
 if(m.to>=RING)return '🛤️ Jalur Home';
 if(isSafe(cellOf(p,m.to)))return '⭐ Petak aman';
 return '▶ Maju '+L.d}

function ui(){
 if(!L)return;const p=cur(),c=COL[p.c],human=!p.bot,canRoll=L.ph==='roll'&&!L.busy&&human&&!L.over;
 $('lud-ban').innerHTML='<i style="--c:'+c.c+'"></i><span>'+(p.bot?'🤖 ':'')+esc(p.n)+'</span><small>'+(L.ph==='move'?'Pilih bidak':L.ph==='roll'&&human?'Giliranmu':'…')+'</small>';
 const r=$('lud-roll');r.disabled=!canRoll;r.classList.toggle('pulse',canRoll);r.textContent=p.bot?'🤖 Bot bermain…':(L.sixes>0&&canRoll?'🎲 Lempar Lagi':'🎲 Lempar');
 $('lud-dice').classList.toggle('dim',!L.d||L.ph==='roll');
 $('lud-mv').innerHTML=(L.ph==='move'&&human&&L.moves&&!L.busy)?L.moves.map(m=>'<button class="lud-chip" style="--c:'+c.c+';--c2:'+c.c2+'" data-l="mv" data-i="'+m.i+'">Bidak '+(m.i+1)+'<br><small>'+desc(m)+'</small></button>').join(''):'';
 $('lud-pl').innerHTML=L.pl.map((q,k)=>{const h=q.pcs.filter(x=>x===HOME).length;
  return '<div class="lud-p'+(k===L.t&&!q.done?' on':'')+(q.done?' dn':'')+'" style="border-left-color:'+COL[q.c].c+';--c:'+COL[q.c].c+'"><b>'+(q.bot?'🤖 ':'')+esc(q.n)+(q.done?' 🏆#'+q.rank:'')+'</b><div class="lud-pp">'+[0,1,2,3].map(i=>'<i class="'+(i<h?'h':'')+'"></i>').join('')+'<small>'+h+'/4 Home</small></div></div>'}).join('')}

function mark(mv){
 document.querySelectorAll('#lud .lp.mv').forEach(e=>e.classList.remove('mv'));
 if(!mv)return;const p=cur(),froms=new Set(mv.map(m=>m.from));
 p.pcs.forEach((r,i)=>{if(froms.has(r)){const e=$('lp'+L.t+'_'+i);if(e)e.classList.add('mv')}})}

function turn(bonus){
 if(!L)return;L.ph='roll';L.busy=0;L.moves=null;mark(null);ui();
 if(cur().bot){const t=TK;setTimeout(()=>{if(t===TK&&L&&L.ph==='roll'&&!L.busy)doRoll()},bonus?650:900)}}
function nextTurn(){
 L.sixes=0;let g=0;do{L.t=(L.t+1)%L.pl.length;g++}while(cur().done&&g<20);turn(false)}

async function doRoll(){
 if(!L||L.ph!=='roll'||L.busy||L.over)return;
 L.busy=1;L.ph='rolling';const p=cur(),dv=$('lud-dice');ui();S_('dice');
 dv.classList.remove('dim');dv.classList.add('spin');
 for(let k=0;k<7;k++){dv.innerHTML=face(1+Math.floor(Math.random()*6));if(!await sl(90))return}
 dv.classList.remove('spin');
 const d=1+Math.floor(Math.random()*6);L.d=d;dv.innerHTML=face(d);S_('land');
 say(p.n+' melempar angka '+d+(d===6?' 🎉':''));
 if(d===6){L.sixes++;if(L.sixes>=3){say('Tiga angka 6 beruntun! Giliran '+p.n+' hangus.');S_('tax');if(!await sl(1200))return;nextTurn();return}}else L.sixes=0;
 const mv=movesOf(p,d);
 if(!mv.length){say('Tidak ada bidak yang bisa jalan.');if(!await sl(1000))return;nextTurn();return}
 L.moves=mv;
 if(mv.length===1){L.ph='anim';mark(mv);ui();if(!await sl(550))return;doMove(mv[0]);return}
 L.ph='move';L.busy=0;mark(p.bot?null:mv);ui();
 if(p.bot){L.busy=1;if(!await sl(850))return;doMove(botPick(p,mv))}}

async function doMove(m){
 if(!L||L.over)return;const p=cur(),pi=L.t;L.busy=1;L.ph='anim';L.moves=null;mark(null);ui();
 const el=$('lp'+pi+'_'+m.i);if(el)el.parentNode.appendChild(el);
 let cap=0,home=0;
 if(m.from===-1){p.pcs[m.i]=0;place();S_('land');if(!await sl(380))return;say(p.n+' mengeluarkan bidak '+(m.i+1))}
 else{for(let s=0;s<L.d;s++){p.pcs[m.i]++;place();S_('step');if(!await sl(210))return}}
 const r=p.pcs[m.i];
 if(r===HOME){home=1;S_('coin');say('🏠 '+p.n+' memasukkan bidak '+(m.i+1)+' ke Home!')}
 else if(r<RING){const k=cellOf(p,r);
  if(!isSafe(k))L.pl.forEach(q=>{if(q===p)return;q.pcs.forEach((x,j)=>{if(x>=0&&x<RING&&cellOf(q,x)===k){q.pcs[j]=-1;cap++}})});
  if(cap){S_('takeover');say('⚔️ '+p.n+' memakan '+cap+' bidak lawan! Kembali ke markas.')}}
 place();
 if(cap&&!await sl(450))return;
 if(!p.done&&p.pcs.every(x=>x===HOME)){p.done=1;L.order.push(p);p.rank=L.order.length;S_('upgrade');say('🏆 '+p.n+' finis di peringkat #'+p.rank+'!')}
 const left=L.pl.filter(q=>!q.done);
 if(left.length<=1){if(left[0]){left[0].done=1;L.order.push(left[0]);left[0].rank=L.order.length}ui();return endGame()}
 const bonus=!p.done&&(L.d===6||cap||home);
 if(bonus){say('🎲 '+p.n+' dapat lemparan bonus!');turn(true)}else nextTurn()}

async function endGame(){
 L.over=1;L.ph='over';mark(null);ui();S_('win');try{typeof celebrate==='function'&&celebrate()}catch(e){}
 const med=['🥇','🥈','🥉'];
 const a=await dlg('<h3>🏆 Permainan Selesai!</h3>'+L.order.map((q,i)=>'<div class="lud-rk" style="border-left-color:'+COL[q.c].c+'"><span>'+(med[i]||(i+1)+'.')+'</span><b>'+esc(q.n)+'</b></div>').join(''),['🔁 Main Lagi','Menu Utama']);
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(a===0)openSetup();else closeLudo()}

function closeLudo(){
 TK++;L=null;try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(root)root.hidden=true;document.body.style.overflow='';
 try{window.gmUI&&window.gmUI()}catch(e){}}

function help(){
 return dlg('<h3>❔ Aturan Ludo</h3><ol class="lud-rules">'+
 '<li>Tiap pemain punya <b>4 bidak</b> di markas (lingkaran warna).</li>'+
 '<li>Lempar dadu. Angka <b>6</b> mengeluarkan bidak dari markas ke petak start berwarna.</li>'+
 '<li>Angka <b>6 memberi lemparan bonus</b>. Tiga kali 6 berturut-turut = giliran hangus.</li>'+
 '<li>Bidak berjalan <b>searah jarum jam</b> satu putaran penuh, lalu masuk <b>jalur Home</b> warnamu.</li>'+
 '<li>Petak <b>⭐ bintang</b> dan petak start itu <b>aman</b>: bidak tidak bisa dimakan di sana.</li>'+
 '<li>Mendarat di petak lawan (bukan aman) = bidak lawan <b>dimakan</b> dan kembali ke markas. Kamu dapat lemparan bonus.</li>'+
 '<li>Masuk Home butuh angka <b>pas</b>. Bidak masuk Home juga memberi lemparan bonus.</li>'+
 '<li>Yang memasukkan 4 bidak lebih dulu juara 1. Permainan lanjut sampai tinggal satu pemain.</li>'+
 '<li>Hanya satu pilihan jalan? Bidak otomatis jalan. Ketuk bidak yang berkedip atau tombol di bawah dadu.</li></ol>',['Tutup'])}

/* ---------- event ---------- */
function onClick(e){
 const lp=e.target.closest&&e.target.closest('.lp.mv');
 if(lp&&L&&L.ph==='move'&&!L.busy&&!cur().bot){pickPiece(+lp.dataset.i);return}
 const t=e.target.closest('[data-l]');if(!t)return;const a=t.dataset.l;
 if(a==='n'){CFG.n=+t.dataset.v;seat(CFG,true);saveCfg();setupUI()}
 else if(a==='col'){const k=+t.dataset.k,u=new Set(CFG.pl.slice(0,CFG.n).map((p,j)=>j===k?-1:p.c));let c=CFG.pl[k].c;do{c=(c+1)%6}while(u.has(c));CFG.pl[k].c=c;saveCfg();setupUI()}
 else if(a==='bot'){CFG.pl[+t.dataset.k].bot=!CFG.pl[+t.dataset.k].bot;saveCfg();setupUI()}
 else if(a==='go')startGame();
 else if(a==='exit')closeLudo();
 else if(a==='help')help();
 else if(a==='roll'){if(L&&!cur().bot)doRoll()}
 else if(a==='mv'){if(L&&L.ph==='move'&&!L.busy&&!cur().bot)pickPiece(+t.dataset.i)}
 else if(a==='menu'){
  if(!L||L.over){openSetup();return}
  dlg('<h3>🏠 Keluar?</h3><p>Permainan Ludo yang sedang berjalan akan hilang.</p>',['Lanjut Main','Ya, ke Menu']).then(x=>{if(x===1)openSetup()})}}

function pickPiece(i){
 const p=cur(),from=p.pcs[i],m=L.moves&&L.moves.find(x=>x.from===from);if(m)doMove(m)}

/* ---------- pasang tombol di menu utama (di samping Normal & Durasi) ---------- */
function injectBtn(){
 const g=$('gm');if(!g||g.querySelector('[data-ludo]'))return;
 const b=document.createElement('button');b.type='button';b.dataset.ludo='open';
 b.innerHTML='🎲 Ludo<small>2-6 pemain · bidak &amp; jalur aman</small>';
 g.insertBefore(b,g.querySelector('.gdur')||null)}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ludo]')){try{typeof ac==='function'&&ac()}catch(x){}openSetup()}});
if(typeof window.gmUI==='function'){const o=window.gmUI;window.gmUI=function(){const r=o.apply(this,arguments);injectBtn();return r};window.gmUI()}
else{document.addEventListener('DOMContentLoaded',injectBtn);injectBtn()}

window.LUDO={open:openSetup,close:closeLudo};
})();
