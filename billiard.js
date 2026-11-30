/* ===== WALLIARD — Bilyard 9-Ball Nusantara (offline: lawan Bot / 2 pemain 1 HP) =====
   Mode mandiri (overlay) seperti Congklawa/Ludo. Dipasang di index.html:
     <link rel="stylesheet" href="billiard.css">
     <script src="billiard.js"></script>
     tombol menu: <button data-bil="open" class="big gcard"><img src="logo-bilyard.webp"></button>

   Tanpa library: Canvas 2D tampak atas. Meja digambar sekali ke kanvas cadangan (tidak lag), tiap frame hanya bola + garis bidik.
   Di layar potret meja otomatis diputar 90° supaya sisi panjangnya memenuhi layar.

   ATURAN 9-BALL (ringkas):
   - Bola 1-9 dirak berlian: 1 di ujung depan, 9 di tengah, sisanya acak.
   - Setiap tembakan bola putih HARUS kena bola bernomor TERKECIL yang masih ada lebih dulu.
   - Setelah kena, harus ada bola masuk lubang atau ada bola menyentuh bantalan.
   - Bola 9 masuk lewat tembakan sah = MENANG (termasuk kombinasi).
   - Foul (salah bola pertama / tidak kena / tak ada bantalan / bola putih masuk): lawan dapat "bola di tangan" (taruh bola putih bebas).
   - Bola 9 masuk saat foul = bola 9 dikembalikan ke titik rak, permainan lanjut.
   - Ada bola masuk tanpa foul = main lagi.

   Papan & stik memakai gambar Nusantara: board-nusantara.webp (meja berukir batik/songket/siger) dan cue-nusantara.webp (stik).
   Geometri fisika dipetakan ke gambar papan (area main = bingkai emas kain, lubang = enam lubang hitam di gambar).      */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const CFGK='aw_bil_cfg';

/* ---------- geometri meja (satuan logis; titik 0,0 = pojok kiri-atas area main) ----------
   Gambar papan 2400x1792 px; area main (bingkai emas kain) = x 211..2191, y 238..1529 px. K = skala px gambar -> satuan logis. */
const K=900/1980,TW=900,TH=Math.round(1291*K),R=16,IW=2400*K,IH=1792*K,ML=211*K,MT=238*K;
const MAXV=2200,DEC=560,REST_W=.78,DT=1/300;
const POCK=[{x:-11.4,y:-17.7,r:36,m:72},{x:TW/2,y:-33.2,r:32,m:66},{x:TW+10.9,y:-17.7,r:36,m:72},{x:-14.1,y:TH+15.9,r:36,m:72},{x:TW/2,y:TH+31.4,r:32,m:66},{x:TW+14.1,y:TH+15.9,r:36,m:72}];
const HEAD=155,FOOT=630;
const BC=['#fbfbf4','#f4c20d','#1f5fbf','#d62828','#6a2fa0','#f07a1a','#1a8a3c','#8a4b1b','#111111','#f4c20d'];
const DIFF=['Mudah','Sedang','Mahir'];

/* ---------- state ---------- */
let root=null,cv=null,cx=null,stage=null,sc=null,V={w:0,h:0,dpr:1,rot:false,s:1},G=null,CFG=null,TK=0,raf=0,last=0,acc=0,SPR={},SPRK=0,FX=[],lastClack=0,drag=null,rep=0,botBusy=false;

const loadCfg=()=>Object.assign({mode:'bot',diff:1},LS(CFGK)||{});
const saveCfg=()=>LS(CFGK,CFG);
const isBot=()=>G&&CFG.mode==='bot'&&G.cur===1;
const human=()=>G&&!G.over&&!isBot();

/* ---------- musik gamelan bersama (gamelan.js), sama seperti Congklawa/Ludo ---------- */
const GMLL=cb=>{if(window.GML)return cb(window.GML);let s=document.querySelector('script[data-gml]');if(!s){s=document.createElement('script');s.src='gamelan.js';s.dataset.gml='1';document.head.appendChild(s)}s.addEventListener('load',()=>{if(window.GML)cb(window.GML)})};
const musOn=()=>{if(!(root&&!root.hidden))return;GMLL(g=>{if(g.theme()!=='gamelan')return;try{typeof mtStop==='function'&&mtStop()}catch(e){}g.start()})},musOff=()=>{if(window.GML)GML.stop()};

/* ---------- suara (memakai synth index.html: tn & ns) ---------- */
const sndOn=()=>{try{return typeof SND==='undefined'||(SND&&EVOL>0)}catch(e){return true}};
const clack=v=>{const t=Date.now();if(t-lastClack<35||!sndOn())return;lastClack=t;try{if(typeof ns==='function'&&typeof tn==='function'){const a=Math.min(1,v/1300);ns(0,.025,.45*a+.1,3200+Math.random()*1500);tn(1050+Math.random()*260,0,.05,'triangle',.32*a+.05,480)}}catch(e){}};
const thump=v=>{if(!sndOn())return;try{if(typeof tn==='function')tn(125,0,.08,'sine',Math.min(.5,v/1400)+.08,68)}catch(e){}};
const plop=()=>{if(!sndOn())return;try{if(typeof tn==='function'&&typeof ns==='function'){tn(190,0,.2,'sine',.55,60);ns(0,.06,.4,900)}}catch(e){}};
const S_=n=>{try{if(typeof sfx==='function')sfx(n)}catch(e){}};

/* ================= GAMBAR PAPAN & STIK ================= */
const ART=new Image(),STK=new Image();let ARTOK=0,STKOK=0;
function loadArt(){
 if(ART.src)return;
 ART.onload=()=>{ARTOK=1;layout()};STK.onload=()=>{STKOK=1};
 ART.src='board-nusantara.webp';STK.src='cue-nusantara.webp';
}

/* ================= TATA LETAK & KANVAS ================= */
function viewT(c){c.setTransform(V.dpr,0,0,V.dpr,0,0);c.translate(V.w/2,V.h/2);if(V.rot)c.rotate(-Math.PI/2);c.scale(V.s,V.s);c.translate(-IW/2+ML,-IH/2+MT)}
function layout(){
 if(!root||root.hidden||!stage)return;
 const r=stage.getBoundingClientRect();if(r.width<10||r.height<10)return;
 const w=r.width,h=r.height,s0=Math.min(w/IW,h/IH),s1=Math.min(w/IH,h/IW),rot=s1>s0*1.04;
 V={w,h,dpr:Math.min(2,window.devicePixelRatio||1),rot,s:rot?s1:s0};
 cv.width=Math.round(w*V.dpr);cv.height=Math.round(h*V.dpr);
 sc=document.createElement('canvas');sc.width=cv.width;sc.height=cv.height;
 const k=V.s*V.dpr;if(k!==SPRK){SPR={};SPRK=k}
 const c=sc.getContext('2d');viewT(c);
 if(ARTOK)c.drawImage(ART,-ML,-MT,IW,IH);
 else{c.fillStyle='#143d2c';c.fillRect(-24,-24,TW+48,TH+48);POCK.forEach(p=>{c.fillStyle='#000';c.beginPath();c.arc(p.x,p.y,p.r-6,0,7);c.fill()})}
}
function sprite(n){
 const k=SPRK||1,key=n;if(SPR[key])return SPR[key];
 const d=Math.ceil((2*R+4)*k),c=document.createElement('canvas');c.width=c.height=d;const g=c.getContext('2d');g.scale(k,k);
 const x=R+2,y=R+2;g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();
 g.fillStyle=(n===9||n===0)?BC[0]:BC[n];g.fillRect(0,0,d,d);
 if(n===9){g.fillStyle=BC[9];g.fillRect(x-R,y-R*.52,2*R,R*1.04)}
 if(n>0){g.fillStyle='#fff';g.beginPath();g.arc(x,y,R*.5,0,7);g.fill();g.fillStyle='#111';g.font='bold '+(R*.68)+'px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),x,y+.6)}
 const sh=g.createRadialGradient(x-R*.35,y-R*.4,R*.1,x,y,R*1.05);sh.addColorStop(0,'rgba(255,255,255,.6)');sh.addColorStop(.35,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(0,0,0,.42)');
 g.fillStyle=sh;g.fillRect(0,0,d,d);g.restore();
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.beginPath();g.arc(x,y,R,0,7);g.stroke();
 return SPR[key]=c;
}

/* ================= BOLA & ATURAN ================= */
function rack(){
 const bs=[{n:0,x:HEAD,y:TH/2,vx:0,vy:0,out:false}];
 const rest=[2,3,4,5,6,7,8];for(let i=rest.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[rest[i],rest[j]]=[rest[j],rest[i]]}
 const rows=[[1],[rest[0],rest[1]],[rest[2],9,rest[3]],[rest[4],rest[5]],[rest[6]]],dx=(2*R+.6)*Math.sqrt(3)/2,sp=2*R+.6;
 rows.forEach((row,ri)=>row.forEach((n,i)=>bs.push({n,x:FOOT+ri*dx,y:TH/2+(i-(row.length-1)/2)*sp,vx:0,vy:0,out:false})));
 return bs;
}
const ball=n=>G.balls.find(b=>b.n===n);
const lowest=()=>{let m=99;G.balls.forEach(b=>{if(b.n>0&&!b.out&&b.n<m)m=b.n});return m===99?0:m};
const freeAt=(x,y,ign)=>G.balls.every(b=>b.out||b.n===ign||Math.hypot(b.x-x,b.y-y)>=2*R+.5);
function spotFree(x0,y0){
 if(freeAt(x0,y0,0))return{x:x0,y:y0};
 for(let r=8;r<400;r+=8)for(let a=0;a<12;a++){const x=x0+Math.cos(a*Math.PI/6)*r,y=y0+Math.sin(a*Math.PI/6)*r;if(x>R&&x<TW-R&&y>R&&y<TH-R&&freeAt(x,y,0))return{x,y}}
 return{x:x0,y:y0};
}
function respot9(){const b=ball(9);let x=FOOT,y=TH/2;while(!freeAt(x,y,9)&&x<TW-R-2)x+=2*R+1;if(!freeAt(x,y,9)){const f=spotFree(FOOT,TH/2);x=f.x;y=f.y}b.out=false;b.x=x;b.y=y;b.vx=b.vy=0}

function newGame(){
 const names=CFG.mode==='bot'?['Kamu','Bot']:['Pemain 1','Pemain 2'];
 G={names,cur:0,phase:'place',bih:true,brk:true,balls:rack(),angle:0,power:.6,over:false,shot:null,msg:''};
 FX=[];acc=0;TK++;botBusy=false;startTurn();
}
function startTurn(){
 const cue=ball(0);
 if(G.bih){if(cue.out||G.brk){const f=G.brk?{x:HEAD,y:TH/2}:spotFree(HEAD,TH/2);cue.out=false;cue.x=f.x;cue.y=f.y;cue.vx=cue.vy=0}G.phase='place'}
 else G.phase='aim';
 // arahkan bidikan awal ke bola terkecil
 const t=ball(lowest());if(t)G.angle=Math.atan2(t.y-cue.y,t.x-cue.x);
 ui();
 if(isBot())botTurn();
}
function stepOnce(dt){
 const B=G.balls,S=G.shot;
 for(const b of B){if(b.out)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;
  const sp=Math.hypot(b.vx,b.vy);if(sp>0){const n=sp-DEC*dt;if(n<8){b.vx=b.vy=0}else{b.vx*=n/sp;b.vy*=n/sp}}
  // bantalan (kecuali di mulut lubang)
  if(!POCK.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<p.m)){
   let hit=0;
   if(b.x<R){b.x=R;if(b.vx<0){b.vx=-b.vx*REST_W;hit=1}}
   else if(b.x>TW-R){b.x=TW-R;if(b.vx>0){b.vx=-b.vx*REST_W;hit=1}}
   if(b.y<R){b.y=R;if(b.vy<0){b.vy=-b.vy*REST_W;hit=1}}
   else if(b.y>TH-R){b.y=TH-R;if(b.vy>0){b.vy=-b.vy*REST_W;hit=1}}
   if(hit){const v=Math.hypot(b.vx,b.vy);if(v>70)thump(v);if(S.first!==null)S.rail=true}
  }
 }
 for(let i=0;i<B.length;i++){const a=B[i];if(a.out)continue;
  for(let j=i+1;j<B.length;j++){const b=B[j];if(b.out)continue;
   const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,m=2*R;
   if(d2>=m*m||d2<1e-6)continue;
   const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,ov=(m-d)/2;
   a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
   const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
   if(vn<0){const j2=-vn*.98;a.vx-=j2*nx;a.vy-=j2*ny;b.vx+=j2*nx;b.vy+=j2*ny;clack(-vn)}
   if(S.first===null){if(a.n===0)S.first=b.n;else if(b.n===0)S.first=a.n}
  }}
 for(const b of B){if(b.out)continue;
  for(const p of POCK){if(Math.hypot(b.x-p.x,b.y-p.y)<p.r){
   b.out=true;b.vx=b.vy=0;FX.push({n:b.n,x:b.x,y:b.y,px:p.x,py:p.y,t:0});S.rail=true;plop();
   if(b.n===0)S.cuePocketed=true;else S.pocketed.push(b.n);
   break}}}
}
function moving(){return G.balls.some(b=>!b.out&&(b.vx||b.vy))}
function fire(angle,power){
 if(!G||G.phase!=='aim')return;
 const cue=ball(0),v=Math.max(.05,Math.min(1,power))*MAXV;
 cue.vx=Math.cos(angle)*v;cue.vy=Math.sin(angle)*v;
 G.shot={first:null,rail:false,pocketed:[],cuePocketed:false,low:lowest()};
 G.phase='roll';G.bih=false;acc=0;clack(v);ui();
}
function resolve(){
 const s=G.shot,me=G.names[G.cur];let foul='';
 if(s.cuePocketed)foul='Bola putih masuk lubang';
 else if(s.first===null)foul='Bola putih tidak mengenai bola apa pun';
 else if(s.first!==s.low)foul='Bola pertama harus nomor '+s.low;
 else if(!s.rail&&!s.pocketed.length)foul='Tidak ada bola menyentuh bantalan';
 const nine=s.pocketed.includes(9);
 G.shot=null;
 if(nine&&!foul){endGame(G.cur);return}
 if(nine&&foul){respot9()}
 const potted=s.pocketed.filter(n=>!(n===9&&foul)).length;
 let m;
 if(foul){m='⚠️ <b>Foul!</b> '+foul+'. <b>'+G.names[1-G.cur]+'</b> boleh taruh bola putih bebas.'+(nine?' Bola 9 dikembalikan.':'');G.cur=1-G.cur;G.bih=true}
 else if(potted){m='✅ <b>'+me+'</b> memasukkan bola '+s.pocketed.join(', ')+' — main lagi!';G.bih=false}
 else{m='<b>'+me+'</b> tidak memasukkan bola. Giliran <b>'+G.names[1-G.cur]+'</b>.';G.cur=1-G.cur;G.bih=false}
 G.brk=false;G.note=m;startTurn();
}
async function endGame(w){
 G.over=true;G.phase='over';G.win=w;ui();S_('win');try{typeof celebrate==='function'&&celebrate()}catch(e){}
 const tk=TK;await sl(900);if(tk!==TK||!G)return;
 const x=await dlg('<h3>🏆 '+G.names[w]+' menang!</h3><p>Bola 9 masuk lewat tembakan sah.</p>',['Menu','🎱 Main Lagi']);
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 if(x===1)newGame();else hubUI();
}

/* ================= BIDIKAN (raycast) ================= */
function ray(x,y,dx,dy){
 let best=1e9,hit=null;const m=2*R;
 for(const b of G.balls){if(b.out||b.n===0)continue;
  const mx=b.x-x,my=b.y-y,pr=mx*dx+my*dy;if(pr<=0)continue;
  const d2=mx*mx+my*my-pr*pr;if(d2>=m*m)continue;
  const t=pr-Math.sqrt(m*m-d2);if(t<best){best=t;hit=b}}
 let tw=1e9;
 if(dx>1e-9)tw=Math.min(tw,(TW-R-x)/dx);else if(dx<-1e-9)tw=Math.min(tw,(R-x)/dx);
 if(dy>1e-9)tw=Math.min(tw,(TH-R-y)/dy);else if(dy<-1e-9)tw=Math.min(tw,(R-y)/dy);
 if(tw<best){best=tw;hit=null}
 return{t:Math.max(0,best),ball:hit};
}

/* ================= BOT ================= */
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/.5;
function segClear(x1,y1,x2,y2,ign,rad){
 const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
 for(const b of G.balls){if(b.out||ign.includes(b.n))continue;
  let t=((b.x-x1)*dx+(b.y-y1)*dy)/l2;t=Math.max(0,Math.min(1,t));
  if(Math.hypot(b.x-(x1+dx*t),b.y-(y1+dy*t))<rad)return false}
 return true;
}
const PT=POCK.map(p=>({x:p.x,y:p.y}));
/* jalur bola ke lubang hanya sah kalau titik pertama menyentuh bantalan masih di dalam "mulut lubang" (zona m) */
function mouthOK(T,p){
 let dx=p.x-T.x,dy=p.y-T.y;const d=Math.hypot(dx,dy);if(d<1)return false;dx/=d;dy/=d;
 const chk=(c,v,lo,hi,isX)=>{if(Math.abs(v)<1e-9)return true;const t=(c-(isX?T.x:T.y))/v;if(t<=0||t>=d)return true;
  const px=T.x+dx*t,py=T.y+dy*t,o=isX?py:px;if(o<lo||o>hi)return true;return Math.hypot(px-p.x,py-p.y)<=p.m};
 return chk(R,dx,R,TH-R,true)&&chk(TW-R,dx,R,TH-R,true)&&chk(R,dy,R,TW-R,false)&&chk(TH-R,dy,R,TW-R,false);
}
function planShot(x,y){
 const T=ball(lowest());if(!T)return null;
 const cand=[];
 for(let pi=0;pi<PT.length;pi++){const p=PT[pi];
  if(!mouthOK(T,POCK[pi]))continue;
  let ox=p.x-T.x,oy=p.y-T.y;const od=Math.hypot(ox,oy);if(od<1)continue;ox/=od;oy/=od;
  const gx=T.x-ox*2*R,gy=T.y-oy*2*R;if(gx<R||gx>TW-R||gy<R||gy>TH-R)continue;
  let dx=gx-x,dy=gy-y;const cd=Math.hypot(dx,dy);if(cd<2)continue;dx/=cd;dy/=cd;
  const dot=dx*ox+dy*oy;if(dot<.3)continue;
  if(!segClear(x,y,gx,gy,[T.n,0],2*R-1.5))continue;
  if(!segClear(T.x,T.y,p.x,p.y,[T.n,0],2*R-3))continue;
  cand.push({score:dot*100-(cd+od)*.03,angle:Math.atan2(dy,dx),dist:cd+od});
 }
 if(!cand.length){const a=Math.atan2(T.y-y,T.x-x),d=Math.hypot(T.x-x,T.y-y);return{score:-1e3,angle:a,dist:d+300,fb:1}}
 cand.sort((a,b)=>b.score-a.score);
 return CFG.diff===0?cand[Math.random()*cand.length|0]:cand[0];
}
async function botTurn(){
 if(botBusy)return;botBusy=true;const tk=TK;
 try{
  await sl(850);if(tk!==TK||!G||G.over)return;
  const cue=ball(0);
  if(G.phase==='place'){
   let bx=cue.x,by=cue.y,bs=-1e9;
   if(G.brk){bx=HEAD;by=TH/2+(Math.random()-.5)*60}
   else for(let i=0;i<70;i++){
    const x=R+Math.random()*(TW-2*R),y=R+Math.random()*(TH-2*R);if(!freeAt(x,y,0))continue;
    const pl=planShot(x,y);const sco=pl?pl.score:-2e3;if(sco>bs){bs=sco;bx=x;by=y}}
   cue.x=bx;cue.y=by;await sl(600);if(tk!==TK||!G||G.over)return;G.phase='aim';ui();
  }
  const pl=planShot(cue.x,cue.y)||{angle:0,dist:500,fb:1};
  const nz=[.045,.018,.006][CFG.diff],pn=[.14,.07,.025][CFG.diff];
  const ta=pl.angle+gauss()*nz;
  let pw=G.brk?.9+Math.random()*.1:Math.min(1,Math.max(.22,Math.sqrt(2*DEC*pl.dist)*1.28/MAXV));
  if(pl.fb&&!G.brk)pw=Math.min(pw,.55);
  pw=Math.max(.12,Math.min(1,pw*(1+gauss()*pn)));
  let d=ta-G.angle;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  const a0=G.angle;
  for(let i=1;i<=14;i++){G.angle=a0+d*i/14;await sl(32);if(tk!==TK||!G||G.over)return}
  G.power=pw;ui();await sl(450);if(tk!==TK||!G||G.over)return;
  fire(G.angle,G.power);
 }finally{if(tk===TK)botBusy=false}
}

/* ================= GAMBAR PER FRAME ================= */
function stick(c,x,y,a,pull){
 const dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx,t0=R+4+pull,L=470;
 const sx=x-dx*t0,sy=y-dy*t0,ex=x-dx*(t0+L),ey=y-dy*(t0+L);
 c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.moveTo(sx+px*2+3,sy+py*2+5);c.lineTo(ex+px*7+3,ey+py*7+5);c.lineTo(ex-px*7+3,ey-py*7+5);c.lineTo(sx-px*2+3,sy-py*2+5);c.fill();
 if(STKOK){const h=L*(STK.height/STK.width)*.62;c.save();c.translate(sx,sy);c.rotate(a);c.drawImage(STK,-L,-h/2,L,h);c.restore()}
 else{c.strokeStyle='#d9a24f';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();c.lineCap='butt'}
}
function drawGame(ts){
 const c=cx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
 if(sc)c.drawImage(sc,0,0);
 if(!G)return;
 viewT(c);
 const cue=ball(0),T=ts/1000;
 if(G.phase==='place'&&G.brk){c.fillStyle='rgba(255,255,255,.08)';c.fillRect(0,0,HEAD,TH)}
 // bayangan
 c.fillStyle='rgba(0,0,0,.3)';
 for(const b of G.balls){if(b.out)continue;c.beginPath();c.arc(b.x+2.5,b.y+3.5,R,0,7);c.fill()}
 const dd=2*R+4;
 for(const b of G.balls){if(b.out)continue;c.drawImage(sprite(b.n),b.x-R-2,b.y-R-2,dd,dd)}
 // bola jatuh ke lubang
 for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=1/60;const k=Math.min(1,f.t/.28);if(k>=1){FX.splice(i,1);continue}
  const x=f.x+(f.px-f.x)*k,y=f.y+(f.py-f.y)*k,s=1-k*.7;c.globalAlpha=1-k*.8;c.drawImage(sprite(f.n),x-(R+2)*s,y-(R+2)*s,dd*s,dd*s);c.globalAlpha=1}
 if(G.phase==='place'){
  c.strokeStyle='#ffd75e';c.lineWidth=2.5;c.setLineDash([5,5]);c.lineDashOffset=-T*14;c.beginPath();c.arc(cue.x,cue.y,R+6+Math.sin(T*6)*1.5,0,7);c.stroke();c.setLineDash([]);c.lineDashOffset=0;
 }
 if(G.phase==='aim'&&!cue.out){
  const dx=Math.cos(G.angle),dy=Math.sin(G.angle),r=ray(cue.x,cue.y,dx,dy);
  const ix=cue.x+dx*r.t,iy=cue.y+dy*r.t;
  c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2;c.setLineDash([7,6]);c.beginPath();c.moveTo(cue.x+dx*R,cue.y+dy*R);c.lineTo(ix,iy);c.stroke();c.setLineDash([]);
  c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.8;c.beginPath();c.arc(ix,iy,R,0,7);c.stroke();
  if(r.ball){const ox=r.ball.x-ix,oy=r.ball.y-iy,ol=Math.hypot(ox,oy)||1;
   c.strokeStyle='#ffd75e';c.lineWidth=2.4;c.beginPath();c.moveTo(r.ball.x,r.ball.y);c.lineTo(r.ball.x+ox/ol*70,r.ball.y+oy/ol*70);c.stroke()}
  stick(c,cue.x,cue.y,G.angle,6+G.power*72);
 }
}
function loop(ts){
 raf=requestAnimationFrame(loop);
 if(!root||root.hidden)return;
 const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
 if(G&&G.phase==='roll'){
  acc+=dt;let n=0;while(acc>=DT&&n<24){stepOnce(DT);acc-=DT;n++}if(acc>DT*24)acc=0;
  if(G&&G.phase==='roll'&&!moving()){resolve()}
 }
 drawGame(ts);
}

/* ================= UI ================= */
let botKey='';
function trayHTML(){
 const low=lowest();
 return '<div class="bl-pl'+(G.cur===0&&!G.over?' on':'')+'"><b>'+G.names[0]+'</b></div><div class="bl-bs">'+
  [1,2,3,4,5,6,7,8,9].map(n=>{const b=ball(n),o=b&&b.out&&!(n===9&&false);return '<i class="bl-bt'+(n===9?' st':'')+(o?' out':'')+(n===low&&!o?' nx':'')+'" style="--c:'+BC[n]+'">'+n+'</i>'}).join('')+
  '</div><div class="bl-pl r'+(G.cur===1&&!G.over?' on':'')+'"><b>'+G.names[1]+'</b></div>';
}
function ui(){
 if(!root||!G)return;
 const m=$('bl-msg'),low=lowest(),who=G.names[G.cur];
 let t;
 if(G.over)t='🏆 <b>'+G.names[G.win]+'</b> menang!';
 else if(G.phase==='roll')t='Bola bergulir…';
 else if(G.phase==='place')t=(G.note?G.note+'<br>':'')+(isBot()?'<b>'+who+'</b> menaruh bola putih…':'<b>'+who+'</b>: geser bola putih'+(G.brk?' (di belakang garis)':' ke mana saja')+', lalu ✔ Taruh.');
 else t=(G.note?G.note+'<br>':'')+(isBot()?'<b>'+who+'</b> sedang membidik…':'🎱 Giliran <b>'+who+'</b> — kena bola <b>'+low+'</b> dulu');
 m.innerHTML='<span>'+t+'</span>';
 if(G.phase==='roll'||G.phase==='over')G.note='';
 $('bl-tray').innerHTML=trayHTML();
 const key=G.phase+(human()?'h':'b');
 const bot=$('bl-bot');
 if(key!==botKey){botKey=key;
  if(!human()||G.phase==='roll'||G.phase==='over')bot.innerHTML='<span class="bl-hint">'+(G.phase==='roll'?'⏳ Tunggu bola berhenti':G.over?'':isBot()?'🤖 Giliran bot':'')+'</span>';
  else if(G.phase==='place')bot.innerHTML='<span class="bl-hint">Seret di meja untuk memindah bola putih</span><button class="bl-go" data-b="put">✔ Taruh</button>';
  else bot.innerHTML='<button class="bl-ab" data-b="al" aria-label="Putar kiri">◀</button><div class="bl-pw"><span>💪</span><input id="bl-pw" type="range" min="5" max="100" aria-label="Kekuatan"><b id="bl-pv"></b></div><button class="bl-ab" data-b="ar" aria-label="Putar kanan">▶</button><button class="bl-go" data-b="shoot">🎱 TEMBAK</button>';
 }
 const pw=$('bl-pw');if(pw){pw.value=Math.round(G.power*100);$('bl-pv').textContent=Math.round(G.power*100)+'%'}
}
function dlg(h,btns){
 return new Promise(res=>{const d=document.createElement('div');d.className='bl-dl';
  d.innerHTML='<div class="bl-dc">'+h+'<div class="bl-db">'+btns.map((b,i)=>'<button data-i="'+i+'">'+b+'</button>').join('')+'</div></div>';
  root.appendChild(d);d.onclick=e=>{const b=e.target.closest&&e.target.closest('button[data-i]');if(!b)return;d.remove();res(+b.dataset.i)}});
}
function help(){
 return dlg('<h3>🎱 Cara Main 9-Ball</h3><div class="bl-hp">'+
 '<p><b>Tujuan:</b> masukkan <b>bola 9</b> ke lubang secara sah.</p>'+
 '<p><b>1.</b> Seret jari di meja untuk membidik (garis putus-putus = arah bola putih, garis kuning = arah bola yang kena). Tombol <b>◀ ▶</b> untuk menggeser halus.</p>'+
 '<p><b>2.</b> Atur <b>kekuatan 💪</b> lalu tekan <b>🎱 TEMBAK</b>.</p>'+
 '<p><b>3.</b> Bola putih <b>harus kena bola bernomor terkecil</b> yang masih ada lebih dulu (ditandai kuning di atas meja). Boleh masuk lewat bola lain (kombinasi).</p>'+
 '<p><b>4.</b> Ada bola masuk dan tidak foul = <b>main lagi</b>. Kalau tidak, giliran lawan.</p>'+
 '<p><b>Foul:</b> salah bola pertama, tidak kena apa pun, tidak ada bola menyentuh bantalan setelah kena, atau bola putih masuk lubang. Lawan boleh <b>menaruh bola putih di mana saja</b>.</p>'+
 '<p>Bola 9 masuk saat foul dikembalikan ke titik rak. Bola 9 masuk lewat tembakan sah = <b>MENANG</b>.</p>'+
 '<p><b>Papan:</b> bermotif batik, songket, dan ukiran Nusantara.</p></div>',['Mengerti']);
}
function hubUI(){
 G=null;botKey='';TK++;botBusy=false;
 const h=$('bl-hub');h.hidden=false;
 const ch=(a,v,cur,txt)=>'<button class="bl-ch'+(cur===v?' on':'')+'" data-b="'+a+'" data-v="'+v+'">'+txt+'</button>';
 h.innerHTML='<div class="bl-hc"><div class="bl-lg"><img class="bl-logo" src="logo-bilyard.webp" alt="Walliard"></div><div class="bl-sub">9-BALL · PAPAN NUSANTARA</div>'+
  '<div class="bl-row"><b>Mode</b><div>'+ch('mode','bot',CFG.mode,'🤖 Lawan Bot')+ch('mode','two',CFG.mode,'👥 2 Pemain')+'</div></div>'+
  (CFG.mode==='bot'?'<div class="bl-row"><b>Level Bot</b><div>'+DIFF.map((d,i)=>ch('diff',i,CFG.diff,d)).join('')+'</div></div>':'')+
  '<button class="bl-go big" data-b="go">▶ MULAI MAIN</button>'+
  '<div class="bl-hr"><button class="bl-ch" data-b="help">❔ Cara Main</button><button class="bl-ch" data-b="mu">🎵 Musik</button><button class="bl-ch" data-b="exit">✖ Keluar</button></div></div>';
 $('bl-tray').innerHTML='';$('bl-msg').innerHTML='<span>Pilih mode &amp; papan, lalu mulai</span>';$('bl-bot').innerHTML='';
 drawGame(0);
}
function startGame(){$('bl-hub').hidden=true;layout();newGame()}
function openBil(){
 if(!root)build();
 CFG=loadCfg();root.hidden=false;document.body.style.overflow='hidden';document.body.classList.add('lud-on','bl-on');
 musOn();hubUI();
 requestAnimationFrame(()=>{layout();drawGame(0)});
 if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}
}
function closeBil(){
 TK++;botBusy=false;musOff();try{typeof menuMus==='function'&&menuMus()}catch(e){}
 try{typeof celebrateStop==='function'&&celebrateStop()}catch(e){}
 G=null;if(root){root.hidden=true;root.querySelectorAll('.bl-dl').forEach(d=>d.remove())}
 document.body.style.overflow='';document.body.classList.remove('lud-on','bl-on');
 if(raf){cancelAnimationFrame(raf);raf=0}
 try{window.gmUI&&window.gmUI()}catch(e){}
}

/* ================= PASANG DOM & EVENT ================= */
function build(){
 loadArt();root=document.createElement('div');root.id='bl';root.hidden=true;
 root.innerHTML='<div class="bl-top"><button class="bl-ib" data-b="menu" aria-label="Menu">☰</button><div class="bl-msg" id="bl-msg"></div><button class="bl-ib" data-b="help" aria-label="Cara main">❔</button></div>'+
  '<div class="bl-tray" id="bl-tray"></div><div class="bl-stage" id="bl-stage"><canvas id="bl-cv"></canvas></div><div class="bl-bot" id="bl-bot"></div><div class="bl-hub" id="bl-hub" hidden></div>';
 document.body.appendChild(root);
 cv=$('bl-cv');cx=cv.getContext('2d');stage=$('bl-stage');
 root.addEventListener('click',onClick);
 cv.addEventListener('pointerdown',pDown);cv.addEventListener('pointermove',pMove);
 const up=()=>{drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 root.addEventListener('input',e=>{if(e.target.id==='bl-pw'&&G){G.power=e.target.value/100;$('bl-pv').textContent=e.target.value+'%'}});
 root.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('[data-b="al"],[data-b="ar"]');if(!b||!G||G.phase!=='aim')return;
  const dir=b.dataset.b==='al'?-1:1,st=()=>{if(G&&G.phase==='aim')G.angle+=dir*.0075};st();clearInterval(rep);rep=setInterval(st,45)});
 const stopRep=()=>clearInterval(rep);window.addEventListener('pointerup',stopRep);window.addEventListener('pointercancel',stopRep);
 let rz=0;const rs=()=>{clearTimeout(rz);rz=setTimeout(layout,120)};window.addEventListener('resize',rs);window.addEventListener('orientationchange',rs);
 if(window.ResizeObserver)new ResizeObserver(rs).observe(stage);
}
function ptr(e){
 const r=cv.getBoundingClientRect(),sx=e.clientX-r.left-r.width/2,sy=e.clientY-r.top-r.height/2;
 const lx=V.rot?-sy:sx,ly=V.rot?sx:sy;
 return{x:lx/V.s+IW/2-ML,y:ly/V.s+IH/2-MT};
}
function pDown(e){
 if(!G||!human())return;const p=ptr(e),cue=ball(0);
 try{cv.setPointerCapture(e.pointerId)}catch(x){}
 if(G.phase==='aim'){drag={m:'aim'};aimAt(p)}
 else if(G.phase==='place'){drag={m:'place',sx:p.x,sy:p.y,cx:cue.x,cy:cue.y}}
}
function pMove(e){
 if(!drag||!G||!human())return;const p=ptr(e);
 if(drag.m==='aim'&&G.phase==='aim')aimAt(p);
 else if(drag.m==='place'&&G.phase==='place'){
  const cue=ball(0),xm=G.brk?HEAD:TW-R;
  const x=Math.max(R,Math.min(xm,drag.cx+p.x-drag.sx)),y=Math.max(R,Math.min(TH-R,drag.cy+p.y-drag.sy));
  if(freeAt(x,y,0)){cue.x=x;cue.y=y}
  else if(freeAt(x,cue.y,0))cue.x=x;else if(freeAt(cue.x,y,0))cue.y=y;
 }
}
function aimAt(p){const cue=ball(0);if(Math.hypot(p.x-cue.x,p.y-cue.y)>8)G.angle=Math.atan2(p.y-cue.y,p.x-cue.x)}
function onClick(e){
 const t=e.target.closest&&e.target.closest('[data-b]');if(!t)return;const a=t.dataset.b;
 if(a==='mode'){CFG.mode=t.dataset.v;saveCfg();hubUI()}
 else if(a==='diff'){CFG.diff=+t.dataset.v;saveCfg();hubUI()}
 else if(a==='go'){try{typeof ac==='function'&&ac()}catch(x){}startGame()}
 else if(a==='help')help();
 else if(a==='exit')closeBil();
 else if(a==='mu'){GMLL(g=>{g.toggle();t.textContent=g.label?g.label():'🎵 Musik';if(!g.muted())g.start()})}
 else if(a==='menu'){
  if(!G||G.over){hubUI();return}
  dlg('<h3>☰ Menu</h3><p>Permainan sedang berjalan.</p>',['Lanjut Main','Menu Utama','Keluar']).then(x=>{if(x===1)hubUI();else if(x===2)closeBil()});
 }
 else if(a==='shoot'){if(human()&&G.phase==='aim')fire(G.angle,G.power)}
 else if(a==='put'){if(human()&&G.phase==='place'){G.phase='aim';G.note='';const c=ball(0),t2=ball(lowest());if(t2)G.angle=Math.atan2(t2.y-c.y,t2.x-c.x);ui()}}
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-bil]')){try{typeof ac==='function'&&ac()}catch(x){}openBil()}});

window.BIL={open:openBil,close:closeBil,
 _t:{get G(){return G},get CFG(){return CFG},setCfg:c=>{CFG=Object.assign(loadCfg(),c)},newGame,stepOnce,moving,resolve,planShot,fire,ball,lowest,rack,respot9,TW,TH,R,ui:()=>{}}};
})();
