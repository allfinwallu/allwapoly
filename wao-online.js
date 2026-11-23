/* ===== Wano & Allwa - mode ONLINE (2 perangkat) =====
   Cara kerja: HOST (kursi 0 = Wano) menjalankan seluruh fisika game seperti biasa.
   GUEST (kursi 1 = Allwa) hanya mengirim tombol yang ditekan (kiri/kanan/lompat) lalu
   menggambar hasil snapshot dari host. Jaringan ditangani halaman induk (wano.js + online-game.js),
   skrip ini hanya berbicara lewat postMessage. Kalau tidak ada pesan "start", game jalan offline biasa. */
(()=>{
'use strict';
const W=window,O={on:false,host:false,seat:0};
const R={l:0,r:0,j:0,pulse:0,t:0,n:-1};            /* input pemain jauh (dipakai di host) */
const S={t:0,n:-1,pl:null,fresh:true,mv:[false,false]};              /* snapshot terakhir (dipakai di guest) */
let evs=[],evId=0,snN=0,sendT=0,coarseT=0,coarseK='',waiting=false,waitT=0,acc2=0,lastIn='',inN=0,status='',started=false,restartFn=null,nextFn=null;
const now=()=>performance.now();
const post=m=>{try{parent.postMessage(Object.assign({src:'wao'},m),'*')}catch(e){}};
const net=(ev,d)=>post({k:'net',ev,d});
const stat=s=>{if(s!==status){status=s;post({k:'status',s,host:O.host})}};
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const qs=s=>document.querySelector(s);

/* ---------- API yang dipanggil kode game (lihat tambalan di update(), sfx(), frame()) ---------- */
const API=W.WAO={
  get on(){return O.on},
  get host(){return O.host},
  /* tombol untuk pahlawan i: pahlawan milikku = tombol lokal (WASD / panah / layar sentuh), satunya = input kiriman teman */
  inp(i){
    if(i===O.seat){const k=keys,t=touch;return [!!(k.KeyA||k.ArrowLeft||t.left),!!(k.KeyD||k.ArrowRight||t.right),!!(k.KeyW||k.ArrowUp||t.jump)]}
    if(now()-R.t>1500)return [false,false,false];       /* teman tak terdengar: berhenti, jangan lari terus */
    const j=!!(R.j||R.pulse);R.pulse=0;
    return [!!R.l,!!R.r,j]},
  ev(k){evs.push([++evId,k,now()]);if(evs.length>24)evs.shift()},   /* dikirim berulang ±0,8 dtk supaya paket yang hilang tidak membuat suara lenyap */                  /* efek suara yang terjadi di host, diputar juga di guest */
  step(dt){O.host?hostStep(dt):guestStep(dt)}
};

/* ---------- HOST ---------- */
function sendSnap(){
  const dyn=[];
  for(let i=0;i<blocks.length;i++){const b=blocks[i];if(b.type==='lift'||b.type==='moving'||b.type==='crumble')dyn.push([i,r1(b.x),r1(b.y),r2(b.t),r2(b.drop)])}
  net('snap',{n:++snN,st:stage,ss:r2(stageStart),el:r2(elapsed),ck:r2(clock),br:r2(bridge),
    g:+gate,la:+liftAuto,wo:+wallOpen,sw:[+switches[0],+switches[1]],ts:templeSteps,m:mode==='result'?1:0,
    pl:players.map(p=>[r1(p.x),r1(p.y),Math.round(p.vx),Math.round(p.vy),+p.ground,p.face,r2(Math.max(0,p.flash)),p.cp,p.cpY]),
    bl:dyn,po:plates.map(p=>+!!p.on),
    sq:[seqStep|0,r1(seqTimer),r2(seqFlash)],sh:[+!!shadowSolved,r1(shadowTimer),r2(shadowFlash)],
    tk:twinKeys.map(k=>[+!!k.carried,+!!k.secured,+!!k.unlocked]),ev:(evs=evs.filter(e=>now()-e[2]<800)).map(e=>[e[0],e[1]])})}
/* progres kasar (stage, checkpoint, gerbang) disimpan ke tabel rooms lewat halaman induk -> untuk masuk lagi & hadiah koin */
function coarse(){
  const c={stage,ss:r2(stageStart),cp:players.map(p=>p.cp),cpY:players.map(p=>p.cpY),gate:!!gate,liftAuto:!!liftAuto,wallOpen:!!wallOpen,
    sw:switches.map(Boolean),ts:templeSteps|0,
    ks:twinKeys.length?twinKeys.map(k=>!!k.secured):[false,false],kl:twinKeys.length?twinKeys.map(k=>!!k.unlocked):[false,false],sh:!!shadowSolved,
    over:(stage===LEVEL_LENGTHS.length-1&&ended)?1:0};
  if(c.over)c.el=Math.round(elapsed);
  const k=JSON.stringify(c);if(k===coarseK)return;coarseK=k;post({k:'coarse',st:c})}
function hostStep(dt){
  const t=now();
  if(waiting){if(t-waitT>8000)waiting=false;else{stat('wait');return}}   /* tunggu teman masuk (maks. 8 dtk) */
  acc2+=dt;
  while(acc2>=1/120){update(1/120);acc2-=1/120;if(mode!=='gameplay')break}
  if(mode!=='gameplay'){acc2=0;sendSnap();coarse();return}              /* layar hasil: kirim snapshot terakhir */
  if(t-sendT>=100){sendT=t;sendSnap()}                                  /* 10 snapshot per detik */
  if(t-coarseT>=500){coarseT=t;coarse()}}
function onIn(d){
  if(!d)return;
  if(d.n<R.n&&R.n-d.n<50)return;                                        /* pesan lama / datang terbalik */
  R.n=d.n;if(d.j&&!R.j)R.pulse=1;                                       /* "pulse" supaya ketukan lompat singkat tidak hilang */
  R.l=d.l;R.r=d.r;R.j=d.j;R.t=now();waiting=false}
function onCmd(d){
  if(!d)return;
  if(d.c==='restart'&&mode==='gameplay'&&restartFn)restartFn();
  else if(d.c==='next'&&mode==='result'&&nextFn)nextFn()}

/* ---------- GUEST ---------- */
function sendIn(q){net('in',{n:++inN,l:+q[0],r:+q[1],j:+q[2]})}
function onSnap(s){
  if(!s||!s.pl||!s.pl[0]||!s.pl[1])return;
  if(s.n<S.n&&S.n-s.n<100)return;
  const prev=S.pl;S.n=s.n;S.t=now();S.pl=s.pl;
  S.mv=[0,1].map(i=>!!prev&&Math.abs(s.pl[i][0]-prev[i][0])>.4);   /* ekstrapolasi hanya bila hero memang sedang bergerak */
  const rebuild=S.fresh||s.st!==stage;
  if(rebuild){
    S.fresh=false;
    saveState=Object.assign(fresh(s.st,s.ss),{gate:!!s.g,liftAuto:!!s.la,wallOpen:!!s.wo,switches:[!!s.sw[0],!!s.sw[1]],templeSteps:s.ts|0,
      keySaved:[0,1].map(i=>!!(s.tk&&s.tk[i]&&s.tk[i][1])),keyLocks:[0,1].map(i=>!!(s.tk&&s.tk[i]&&s.tk[i][2])),shadowSolved:!!(s.sh&&s.sh[0]),
      cp:[s.pl[0][7],s.pl[1][7]],cpY:[s.pl[0][8],s.pl[1][8]]});
    build();
    players.forEach((p,i)=>{p.x=s.pl[i][0];p.y=s.pl[i][1]});
    select(O.seat)}
  elapsed=s.el;stageStart=s.ss;bridge=s.br;gate=!!s.g;liftAuto=!!s.la;wallOpen=!!s.wo;
  switches=[!!s.sw[0],!!s.sw[1]];templeSteps=s.ts|0;
  if(s.sq){seqStep=s.sq[0]|0;seqTimer=+s.sq[1]||0;seqFlash=+s.sq[2]||0}
  if(s.sh){shadowSolved=!!s.sh[0];shadowTimer=+s.sh[1]||0;shadowFlash=+s.sh[2]||0}
  if(s.tk)twinKeys.forEach((k,i)=>{const d=s.tk[i];if(d){k.carried=!!d[0];k.secured=!!d[1];k.unlocked=!!d[2]}});
  if(Math.abs(clock-s.ck)>.3)clock=s.ck;
  plates.forEach((p,i)=>{p.on=!!(s.po&&s.po[i])});
  if(stage===0&&gate){const w=blocks.find(b=>b.x===380);if(w){w.y=430;w.h=70}}
  if(stage===1&&wallOpen){const w=blocks.find(b=>b.x===1990);if(w){w.y=430;w.h=70}}
  for(const d of s.bl||[]){
    const b=blocks[d[0]];if(!b)continue;
    b._tx=d[1];b._ty=d[2];b.t=d[3];b.drop=d[4];
    if(rebuild){b.x=d[1];b.y=d[2]}}
  if(s.ev){                                                            /* putar tiap suara sekali (berdasar nomor urut) */
    if(S.lastEv===undefined){S.lastEv=s.ev.reduce((m,e)=>Math.max(m,e[0]),0)}
    else for(const e of s.ev)if(e[0]>S.lastEv){S.lastEv=e[0];sfx(e[1])}}
  if(s.m&&mode!=='result'){
    ended=true;show('result');
    textChange('resultTitle',tr('shadow.transition'));textChange('resultText',tr('shadow.victory',{time:format(elapsed)}));textChange('next',tr('replay'));stopShadowMusic()}
  else if(!s.m&&mode==='result')show('gameplay')}
function guestStep(dt){
  const t=now();
  const q=API.inp(O.seat),k=q.join();if(k!==lastIn){lastIn=k;sendIn(q)}   /* kirim tombol begitu berubah */
  if(!S.pl){stat('wait');return}
  clock+=dt;
  const age=Math.min(.2,(t-S.t)/1000),f=Math.min(1,dt*20);
  for(let i=0;i<2;i++){
    const p=players[i],d=S.pl[i];if(!p||!d)continue;
    const tx=d[0]+(S.mv[i]?d[2]*age:0),ty=d[4]?d[1]:d[1]+d[3]*age;
    if(Math.abs(tx-p.x)>100||Math.abs(ty-p.y)>100){p.x=tx;p.y=ty}else{p.x+=(tx-p.x)*f;p.y+=(ty-p.y)*f}
    p.vx=d[2];p.vy=d[3];p.ground=!!d[4];p.face=d[5];p.flash=Math.max(0,d[6]-age);p.cp=d[7];p.cpY=d[8]}
  for(const b of blocks){
    if(b._tx!==undefined){b.x+=(b._tx-b.x)*f;b.y+=(b._ty-b.y)*f}
    if(b.drop>0)b.drop=Math.max(0,b.drop-dt)}
  if(stage===8){shadowBeat-=dt;if(shadowBeat<=0){shadowBeat=.25;syncShadowMusic()}      /* musik tahap bayangan ikut berjalan di guest */
    if(!shadowSolved&&shadowTimer>0)shadowTimer=Math.max(0,shadowTimer-dt);shadowFlash=Math.max(0,shadowFlash-dt)}
  if(stage===6){seqFlash=Math.max(0,seqFlash-dt);if(!gate&&seqStep>0)seqTimer=Math.max(0,seqTimer-dt)}
  followCamera(dt);updateHUD();
  stat(t-S.t>3000?'lost':'ok')}

/* ---------- mulai ---------- */
function tick(){
  const t=now();
  if(O.host){if(!waiting)stat(t-R.t>4000?'lost':'ok')}
  else sendIn(API.inp(O.seat))}                          /* detak jantung: host tahu kita masih ada */
function begin(cfg){
  if(started)return;started=true;
  const ld=qs('#loading');let n=0;
  const go=()=>{
    O.on=true;O.seat=cfg.seat|0;O.host=!!cfg.host;
    try{if(persist){persist.dispose();persist=null}}catch(e){}   /* progres online jangan menimpa simpanan mode offline (localStorage yang sama) */
    document.documentElement.classList.add('wao');
    const sel=W.select;W.select=function(){sel(O.seat)};   /* tiap perangkat hanya memegang 1 pahlawan */
    const st=cfg.state||{};
    saveState=Object.assign(fresh(st.stage|0,+st.ss||0),{
      gate:!!st.gate,liftAuto:!!st.liftAuto,wallOpen:!!st.wallOpen,
      switches:Array.isArray(st.sw)?[!!st.sw[0],!!st.sw[1]]:[false,false],templeSteps:st.ts|0,
      keySaved:Array.isArray(st.ks)?[!!st.ks[0],!!st.ks[1]]:[false,false],keyLocks:Array.isArray(st.kl)?[!!st.kl[0],!!st.kl[1]]:[false,false],shadowSolved:!!st.sh,
      cp:Array.isArray(st.cp)?[+st.cp[0]||70,+st.cp[1]||116]:[70,116],
      cpY:Array.isArray(st.cpY)?[st.cpY[0]===330?330:500,st.cpY[1]===330?330:500]:[500,500]});
    build();select(O.seat);
    restartFn=qs('#restart').onclick;nextFn=qs('#next').onclick;
    if(O.host){waiting=true;waitT=now();R.t=now()}
    else{qs('#restart').onclick=()=>net('cmd',{c:'restart'});qs('#next').onclick=()=>net('cmd',{c:'next'})}
    start();
    setInterval(tick,400);
    post({k:'status',s:'wait',host:O.host})};
  (function w(){if(!ld||ld.hidden||++n>300)go();else setTimeout(w,50)})()}

const css=document.createElement('style');
css.textContent='.wao #swap,.wao #help,.wao #pause{display:none!important}';
document.head.appendChild(css);

addEventListener('message',e=>{
  const m=e.data;if(!m||m.src!=='wao-in'||e.source!==parent)return;
  if(m.ev==='start')return begin(m.d||{});
  if(!O.on)return;
  if(m.ev==='in'&&O.host)onIn(m.d);
  else if(m.ev==='snap'&&!O.host)onSnap(m.d);
  else if(m.ev==='cmd'&&O.host)onCmd(m.d)});
post({k:'ready'});
})();
