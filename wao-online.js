/* ===== Wano & Allwa - mode ONLINE (2 perangkat), 20 tahap =====
   HOST (kursi 0 = Wano) menjalankan seluruh fisika. GUEST (kursi 1 = Allwa) mengirim tombol (kiri/kanan/lompat)
   dan perintah (pukul, tap QTE, lanjut intro/kredit), lalu menggambar hasil snapshot host.
   v80: tahap 11-20 ikut disinkronkan lewat "cermin" variabel (tabel MR) + delta blok; mode layar (intro/QTE/ending/kredit)
   ikut dicerminkan. Jaringan ditangani halaman induk (wano.js + online-game.js) lewat postMessage. */
(()=>{
'use strict';
const W=window,O={on:false,host:false,seat:0};
const R={l:0,r:0,j:0,pulse:0,t:0,n:-1};
const S={t:0,n:-1,pl:null,fresh:true,mv:[false,false],full:false,askT:0};
let evs=[],evId=0,snN=0,sendT=0,coarseT=0,coarseK='',waiting=false,waitT=0,acc2=0,lastIn='',inN=0,status='',started=false,restartFn=null,nextFn=null;
let lastMode='',lastX={},lastB=[],lastSt=-1,fullReq=false;
const D={pk:0,xv:0,wait:0,t0:0,el:null};                  /* indikator koneksi di layar teman */
function dbg(t){
  if(!D.el){D.el=document.createElement('div');D.el.id='waodbg';document.body.appendChild(D.el);D.t0=t}
  if(t-D.t0<1000)return;
  const sec=(t-D.t0)/1000,pps=Math.round(D.pk/sec),xps=Math.round(D.xv/sec);D.pk=0;D.xv=0;D.t0=t;
  const ago=Math.round((t-S.t)/100)/10;
  D.el.textContent='📶 data host '+pps+'/dtk · terakhir '+ago+' dtk'+(stage>=10?' · musuh '+xps+'/dtk'+(D.wait?' · MENUNGGU DATA LENGKAP':''):'');
}
const SM=new Set();                                   /* objek musuh/peluru yang posisinya dihaluskan di guest */
const now=()=>performance.now();
const post=m=>{try{parent.postMessage(Object.assign({src:'wao'},m),'*')}catch(e){}};
const net=(ev,d)=>post({k:'net',ev,d});
const stat=s=>{if(s!==status){status=s;post({k:'status',s,host:O.host})}};
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const qs=s=>document.querySelector(s);
const RND=(k,v)=>typeof v==='number'?Math.round(v*100)/100:v;
const MODES=['gameplay','intro','qte','ending','credits'];

/* ---------- cermin variabel tahap 11-20 (dibuat dari inventaris variabel global game) ---------- */
const MR=[['ciruasOpen',()=>ciruasOpen,v=>{ciruasOpen=v}],
  ['ciruasSeen',()=>ciruasSeen,v=>{ciruasSeen=v}],
  ['ciruasRoundEnded',()=>ciruasRoundEnded,v=>{ciruasRoundEnded=v}],
  ['ciruasDefeated',()=>ciruasDefeated,v=>{ciruasDefeated=v}],
  ['ciruasFlash',()=>ciruasFlash,v=>{ciruasFlash=v}],
  ['ciruasStep',()=>ciruasStep,v=>{ciruasStep=v}],
  ['ciruasTimer',()=>ciruasTimer,v=>{ciruasTimer=v}],
  ['pakOpen',()=>pakOpen,v=>{pakOpen=v}],
  ['pakSeen',()=>pakSeen,v=>{pakSeen=v}],
  ['pakRoundEnded',()=>pakRoundEnded,v=>{pakRoundEnded=v}],
  ['pakDefeated',()=>pakDefeated,v=>{pakDefeated=v}],
  ['pakFinalTimer',()=>pakFinalTimer,v=>{pakFinalTimer=v}],
  ['pakFlash',()=>pakFlash,v=>{pakFlash=v}],
  ['pakStep',()=>pakStep,v=>{pakStep=v}],
  ['pakTimer',()=>pakTimer,v=>{pakTimer=v}],
  ['serangSeen',()=>serangSeen,v=>{serangSeen=v}],
  ['serangEnded',()=>serangEnded,v=>{serangEnded=v}],
  ['serangDefeated',()=>serangDefeated,v=>{serangDefeated=v}],
  ['serangFlash',()=>serangFlash,v=>{serangFlash=v}],
  ['serangTimer',()=>serangTimer,v=>{serangTimer=v}],
  ['marketOpen',()=>marketOpen,v=>{marketOpen=v}],
  ['marketSeen',()=>marketSeen,v=>{marketSeen=v}],
  ['marketRoundEnded',()=>marketRoundEnded,v=>{marketRoundEnded=v}],
  ['marketDefeated',()=>marketDefeated,v=>{marketDefeated=v}],
  ['marketFlash',()=>marketFlash,v=>{marketFlash=v}],
  ['marketTimer',()=>marketTimer,v=>{marketTimer=v}],
  ['rauOpen',()=>rauOpen,v=>{rauOpen=v}],
  ['rauSeen',()=>rauSeen,v=>{rauSeen=v}],
  ['rauEnded',()=>rauEnded,v=>{rauEnded=v}],
  ['rauDefeated',()=>rauDefeated,v=>{rauDefeated=v}],
  ['rauFinalTimer',()=>rauFinalTimer,v=>{rauFinalTimer=v}],
  ['rauFlash',()=>rauFlash,v=>{rauFlash=v}],
  ['rauStep',()=>rauStep,v=>{rauStep=v}],
  ['rauTimer',()=>rauTimer,v=>{rauTimer=v}],
  ['kasOpen',()=>kasOpen,v=>{kasOpen=v}],
  ['kasSeen',()=>kasSeen,v=>{kasSeen=v}],
  ['kasEnded',()=>kasEnded,v=>{kasEnded=v}],
  ['kasDefeated',()=>kasDefeated,v=>{kasDefeated=v}],
  ['kasCooldown',()=>kasCooldown,v=>{kasCooldown=v}],
  ['kasFlash',()=>kasFlash,v=>{kasFlash=v}],
  ['kasStep',()=>kasStep,v=>{kasStep=v}],
  ['kasTimer',()=>kasTimer,v=>{kasTimer=v}],
  ['kaiOpen',()=>kaiOpen,v=>{kaiOpen=v}],
  ['kaiSeen',()=>kaiSeen,v=>{kaiSeen=v}],
  ['kaiEnded',()=>kaiEnded,v=>{kaiEnded=v}],
  ['kaiDefeated',()=>kaiDefeated,v=>{kaiDefeated=v}],
  ['kaiCooldown',()=>kaiCooldown,v=>{kaiCooldown=v}],
  ['kaiFlash',()=>kaiFlash,v=>{kaiFlash=v}],
  ['kaiStep',()=>kaiStep,v=>{kaiStep=v}],
  ['kaiTimer',()=>kaiTimer,v=>{kaiTimer=v}],
  ['speOpen',()=>speOpen,v=>{speOpen=v}],
  ['speSeen',()=>speSeen,v=>{speSeen=v}],
  ['speEnded',()=>speEnded,v=>{speEnded=v}],
  ['speDefeated',()=>speDefeated,v=>{speDefeated=v}],
  ['speCooldown',()=>speCooldown,v=>{speCooldown=v}],
  ['speFlash',()=>speFlash,v=>{speFlash=v}],
  ['speStep',()=>speStep,v=>{speStep=v}],
  ['speTimer',()=>speTimer,v=>{speTimer=v}],
  ['finSeen',()=>finSeen,v=>{finSeen=v}],
  ['finBossDead',()=>finBossDead,v=>{finBossDead=v}],
  ['finRoundEnded',()=>finRoundEnded,v=>{finRoundEnded=v}],
  ['finDefeated',()=>finDefeated,v=>{finDefeated=v}],
  ['finEndTime',()=>finEndTime,v=>{finEndTime=v}],
  ['finExpected',()=>finExpected,v=>{finExpected=v}],
  ['finNoticeTime',()=>finNoticeTime,v=>{finNoticeTime=v}],
  ['finQteTime',()=>finQteTime,v=>{finQteTime=v}],
  ['finShake',()=>finShake,v=>{finShake=v}],
  ['finSwing',()=>finSwing,v=>{finSwing=v}],
  ['finTaps',()=>finTaps,v=>{finTaps=v}],
  ['finNotice',()=>finNotice,v=>{finNotice=v}],
  ['windPhase',()=>windPhase,v=>{windPhase=v}],
  ['windPush',()=>windPush,v=>{windPush=v}],
  ['finChains',()=>finChains],
  ['finClubs',()=>finClubs],
  ['finHealth',()=>finHealth],
  ['finPatrols',()=>finPatrols],
  ['finShots',()=>finShots],
  ['finSolved',()=>finSolved],
  ['finSwings',()=>finSwings],
  ['finTraps',()=>finTraps],
  ['finBoss',()=>finBoss],
  ['kaiAnswers',()=>kaiAnswers],
  ['kaiPatrols',()=>kaiPatrols],
  ['kasAnswers',()=>kasAnswers],
  ['kasPatrols',()=>kasPatrols],
  ['marketDock',()=>marketDock],
  ['marketParcels',()=>marketParcels],
  ['marketPatrols',()=>marketPatrols],
  ['marketRailDone',()=>marketRailDone],
  ['marketRailTimers',()=>marketRailTimers],
  ['miniBadaks',()=>miniBadaks],
  ['rauPatrols',()=>rauPatrols],
  ['rauVegetables',()=>rauVegetables],
  ['serangPatrols',()=>serangPatrols],
  ['spePatrols',()=>spePatrols],
  ['speAnswers',()=>speAnswers],
  ['spikes',()=>spikes],
  ['terminalPatrols',()=>terminalPatrols]];
const MRM={};for(const e of MR)MRM[e[0]]=e;
/* sifat primitif sebuah blok (tanpa referensi objek). Blok bergerak (lift/moving/crumble) sudah punya jalur sendiri ('bl') */
const DYN={lift:1,moving:1,crumble:1};
function bsig(b){const o={},d=DYN[b.type];for(const k in b){const v=b[k],t=typeof v;if(t!=='number'&&t!=='boolean'&&t!=='string')continue;if(k==='dx'||k==='dy'||k[0]==='_')continue;if(d&&(k==='x'||k==='y'||k==='t'||k==='drop'))continue;o[k]=t==='number'?r2(v):v}return o}
/* gabungkan nilai kiriman ke objek lokal (di tempat, supaya referensi gambar/sprite pada objek tetap utuh) */
function mg(dst,src){
  if(Array.isArray(src)){if(!Array.isArray(dst))dst=[];if(dst.length!==src.length)dst.length=src.length;for(let i=0;i<src.length;i++)dst[i]=mgv(dst,i,src[i]);return dst}
  if(src&&typeof src==='object'){if(!dst||typeof dst!=='object'||Array.isArray(dst))dst={};for(const k in src)dst[k]=mgv(dst,k,src[k]);return dst}
  return src}
function mgv(o,k,v){
  if(typeof v==='number'&&(k==='x'||k==='y')){
    if(typeof o[k]==='number'&&Math.abs(v-o[k])<250){o['_t'+k]=v;SM.add(o);return o[k]}
    o['_t'+k]=v;SM.add(o);return v}                          /* loncatan jauh (objek baru muncul): langsung, dan target ikut diperbarui */
  return mg(o[k],v)}

/* ---------- API yang dipanggil kode game (lihat tambalan di update(), sfx(), frame()) ---------- */
const API=W.WAO={
  get on(){return O.on},
  get host(){return O.host},
  inp(i){
    if(i===O.seat){const k=keys,t=touch;return [!!(k.KeyA||k.ArrowLeft||t.left),!!(k.KeyD||k.ArrowRight||t.right),!!(k.KeyW||k.ArrowUp||t.jump)]}
    if(now()-R.t>1500)return [false,false,false];
    const j=!!(R.j||R.pulse);R.pulse=0;
    return [!!R.l,!!R.r,j]},
  ev(k){evs.push([++evId,k,now()]);if(evs.length>24)evs.shift()},
  step(dt){O.host?hostStep(dt):guestStep(dt)}
};

/* ---------- HOST ---------- */
function sendSnap(){
  const n=++snN;
  if(stage!==lastSt){lastSt=stage;lastX={};lastB=[]}
  const full=(n%10===1)||fullReq;if(full){lastX={};lastB=[];fullReq=false}
  const dyn=[];
  for(let i=0;i<blocks.length;i++){const b=blocks[i];if(b.type==='lift'||b.type==='moving'||b.type==='crumble')dyn.push([i,r1(b.x),r1(b.y),r2(b.t),r2(b.drop)])}
  let xv=0,bd=0;
  if(stage>=10){
    xv={};for(const e of MR){let v,j;try{v=e[1]();if(v===undefined||typeof v==='function')continue;j=JSON.stringify(v,RND)}catch(x){continue}
      if(lastX[e[0]]!==j){lastX[e[0]]=j;xv[e[0]]=j===undefined?null:JSON.parse(j)}}
    bd=[];for(let i=0;i<blocks.length;i++){const o=bsig(blocks[i]),j=JSON.stringify(o);if(lastB[i]!==j){lastB[i]=j;bd.push([i,o])}}}
  net('snap',{n,f:+full,st:stage,ss:r2(stageStart),el:r2(elapsed),ck:r2(clock),br:r2(bridge),md:mode,
    g:+gate,la:+liftAuto,wo:+wallOpen,sw:[+switches[0],+switches[1]],ts:templeSteps,m:mode==='result'?1:0,
    pl:players.map(p=>[r1(p.x),r1(p.y),Math.round(p.vx),Math.round(p.vy),+p.ground,p.face,r2(Math.max(0,p.flash)),p.cp,p.cpY]),
    bl:dyn,po:plates.map(p=>+!!p.on),xv,bd,
    sq:[seqStep|0,r1(seqTimer),r2(seqFlash)],sh:[+!!shadowSolved,r1(shadowTimer),r2(shadowFlash)],
    tk:twinKeys.map(k=>[+!!k.carried,+!!k.secured,+!!k.unlocked]),ed:+!!ended,
    b9:stage===9?{mz:[mazeRoute,+!!mazeOpen,+!!mazeSeals[0],+!!mazeSeals[1]],bh:bossHits,bc:r2(bantenCharge),bf:r2(bantenFlash),
      go:[r1(golem.x),r1(golem.y),golem.dir,golem.state,r2(golem.t),golem.cycle|0],
      bw:bantenWaves.map(w=>[+!!w.on,r1(w.x),w.dir,r2(w.t)]),br:bantenRocks.map(r=>[+!!r.on,r1(r.x),r1(r.y),Math.round(r.vy),r2(r.warn)])}:0,ev:(evs=evs.filter(e=>now()-e[2]<800)).map(e=>[e[0],e[1]])})}
/* progres kasar disimpan ke tabel rooms lewat halaman induk (masuk lagi & hadiah koin). gs = simpanan lengkap milik game */
function coarse(){
  let gs=null;try{gs=JSON.parse(JSON.stringify(saveState))}catch(e){}
  const c={stage,ss:r2(stageStart),cp:players.map(p=>p.cp),cpY:players.map(p=>p.cpY),gate:!!gate,liftAuto:!!liftAuto,wallOpen:!!wallOpen,
    sw:switches.map(Boolean),ts:templeSteps|0,
    mr:mazeRoute,ms:mazeSeals.map(Boolean),bh:bossHits|0,
    ks:twinKeys.length?twinKeys.map(k=>!!k.secured):[false,false],kl:twinKeys.length?twinKeys.map(k=>!!k.unlocked):[false,false],sh:!!shadowSolved,gs,
    over:(stage===LEVEL_LENGTHS.length-1&&ended)?1:0};
  if(c.over)c.el=Math.round(elapsed);
  const k=JSON.stringify(c);if(k===coarseK)return;coarseK=k;post({k:'coarse',st:c})}
function hostStep(dt){
  const t=now();
  if(waiting){if(t-waitT>8000)waiting=false;else{stat('wait');return}}
  let ch=mode!==lastMode;lastMode=mode;
  if(mode==='gameplay'){
    acc2+=dt;
    while(acc2>=1/120){update(1/120);acc2-=1/120;if(mode!=='gameplay')break}
    if(mode!==lastMode){ch=true;lastMode=mode}}
  else acc2=0;                                                          /* intro / QTE / hasil / ending / kredit: dunia diam, tetap kirim snapshot */
  if(ch||t-sendT>=100){sendT=t;sendSnap()}
  if(ch||t-coarseT>=500){coarseT=t;coarse()}}
function onIn(d){
  if(!d)return;
  if(d.n<R.n&&R.n-d.n<50)return;
  R.n=d.n;if(d.j&&!R.j)R.pulse=1;
  R.l=d.l;R.r=d.r;R.j=d.j;R.t=now();waiting=false}
function onCmd(d){
  if(!d)return;
  if(d.c==='restart'&&mode==='gameplay'&&restartFn)restartFn();
  else if(d.c==='next'&&mode==='result'&&nextFn&&!(stage>=9&&ended))nextFn();
  else if(d.c==='full')fullReq=true;
  else if(d.c==='dismiss'&&mode==='intro')dismissCiruas();
  else if(d.c==='credits'&&mode==='ending')finCredits();
  else if(d.c==='tap'&&mode==='qte')finTap(d.i?1:0);
  else if(d.c==='atk'&&mode==='gameplay'&&stage===19){const sv=selected;selected=1;try{finAttack()}finally{selected=sv}}}   /* pukulan Allwa dijalankan di host */

/* ---------- GUEST ---------- */
function sendIn(q){net('in',{n:++inN,l:+q[0],r:+q[1],j:+q[2]})}
function applyX(s){
  if(s.f){S.full=true}
  else if(!S.full){D.wait=1;if(now()-S.askT>1500){S.askT=now();net('cmd',{c:'full'})}return}
  D.wait=0;
  if(s.xv)for(const k in s.xv){D.xv++;const e=MRM[k];if(!e)continue;let cur;try{cur=e[1]()}catch(x){continue}
    const nv=mg(cur,s.xv[k]);if(e[2]&&nv!==cur){try{e[2](nv)}catch(x){}}else if(!e[2]&&nv!==cur){/* const: tak bisa diganti; sudah digabung di tempat */}}
  if(s.bd)for(const d of s.bd){const b=blocks[d[0]];if(b)Object.assign(b,d[1])}}
function onSnap(s){
  if(!s||!s.pl||!s.pl[0]||!s.pl[1])return;
  D.pk++;
  if(s.n<S.n&&S.n-s.n<100)return;
  if(S.n>0&&s.n-S.n>3&&now()-S.askT>800){S.askT=now();net('cmd',{c:'full'})}      /* ada snapshot terlewat: minta data lengkap supaya musuh/bos tidak tertinggal */
  const prev=S.pl;S.n=s.n;S.t=now();S.pl=s.pl;
  S.mv=[0,1].map(i=>!!prev&&Math.abs(s.pl[i][0]-prev[i][0])>.4);
  const rebuild=S.fresh||s.st!==stage;
  if(rebuild){
    S.fresh=false;S.full=false;SM.clear();
    saveState=Object.assign(fresh(s.st,s.ss),{gate:!!s.g,liftAuto:!!s.la,wallOpen:!!s.wo,switches:[!!s.sw[0],!!s.sw[1]],templeSteps:s.ts|0,
      keySaved:[0,1].map(i=>!!(s.tk&&s.tk[i]&&s.tk[i][1])),keyLocks:[0,1].map(i=>!!(s.tk&&s.tk[i]&&s.tk[i][2])),shadowSolved:!!(s.sh&&s.sh[0]),
      cp:[s.pl[0][7],s.pl[1][7]],cpY:[s.pl[0][8],s.pl[1][8]],
      mazeRoute:s.b9?s.b9.mz[0]:1,mazeSeals:s.b9?[!!s.b9.mz[2],!!s.b9.mz[3]]:[false,false],bossHits:s.b9?s.b9.bh|0:0});
    build();
    players.forEach((p,i)=>{p.x=s.pl[i][0];p.y=s.pl[i][1]});
    select(O.seat)}
  elapsed=s.el;stageStart=s.ss;bridge=s.br;gate=!!s.g;liftAuto=!!s.la;wallOpen=!!s.wo;
  switches=[!!s.sw[0],!!s.sw[1]];templeSteps=s.ts|0;
  if(s.sq){seqStep=s.sq[0]|0;seqTimer=+s.sq[1]||0;seqFlash=+s.sq[2]||0}
  if(s.sh){shadowSolved=!!s.sh[0];shadowTimer=+s.sh[1]||0;shadowFlash=+s.sh[2]||0}
  if(s.tk)twinKeys.forEach((k,i)=>{const d=s.tk[i];if(d){k.carried=!!d[0];k.secured=!!d[1];k.unlocked=!!d[2]}});
  ended=!!s.ed;
  if(s.b9){const b=s.b9;
    mazeRoute=b.mz[0];mazeOpen=!!b.mz[1];mazeSeals=[!!b.mz[2],!!b.mz[3]];bossHits=b.bh|0;bantenCharge=+b.bc||0;bantenFlash=+b.bf||0;
    S.go=b.go;if(rebuild||Math.abs(golem.x-b.go[0])>150){golem.x=b.go[0];golem.y=b.go[1]}
    golem.dir=b.go[2];golem.state=b.go[3];golem.t=+b.go[4]||0;golem.cycle=b.go[5]|0;
    b.bw.forEach((d,i)=>{const w=bantenWaves[i];if(w){w.on=!!d[0];w.x=d[1];w.dir=d[2];w.t=d[3]}});
    b.br.forEach((d,i)=>{const r=bantenRocks[i];if(r){r.on=!!d[0];r.x=d[1];r.y=d[2];r.vy=d[3];r.warn=d[4]}})}
  if(Math.abs(clock-s.ck)>.3)clock=s.ck;
  plates.forEach((p,i)=>{p.on=!!(s.po&&s.po[i])});
  if(stage===0&&gate){const w=blocks.find(b=>b.x===380);if(w){w.y=430;w.h=70}}
  if(stage===1&&wallOpen){const w=blocks.find(b=>b.x===1990);if(w){w.y=430;w.h=70}}
  for(const d of s.bl||[]){
    const b=blocks[d[0]];if(!b)continue;
    b._tx=d[1];b._ty=d[2];b.t=d[3];b.drop=d[4];
    if(rebuild){b.x=d[1];b.y=d[2]}}
  if(stage>=10)applyX(s);                                              /* tahap 11-20: variabel, musuh, bos, blok */
  if(s.ev){
    if(S.lastEv===undefined){S.lastEv=s.ev.reduce((m,e)=>Math.max(m,e[0]),0)}
    else for(const e of s.ev)if(e[0]>S.lastEv){S.lastEv=e[0];sfx(e[1])}}
  if(s.m&&mode!=='result'){
    show('result');stopShadowMusic();
    if(stage>=9){textChange('resultTitle',tr(ended?'avice.title':'shadow.transition'));textChange('resultText',tr(ended?'avice.ending':'avice.arrival',{time:format(elapsed)}));textChange('next',tr(ended?'avice.menu':'avice.continue'));if(ended)syncBantenMusic()}
    else{textChange('resultTitle',tr(stage===8?'shadow.transition':'result.title'));textChange('resultText',tr(stage===8?'shadow.victory':'pram.victory',{time:format(elapsed)}))}}
  else if(!s.m&&s.md&&s.md!==mode&&MODES.indexOf(s.md)>=0){            /* cerminkan layar: intro / QTE / ending / kredit / kembali ke permainan */
    if(s.md==='intro')ciruasIntro();
    else if(s.md==='ending'){show('ending');textChange('finEndingText',finEnding);textChange('finClearTime','Total waktu: '+format(elapsed));try{sfx('win');finSpeakEnding()}catch(e){}}
    else if(s.md==='qte'){show('qte');finQteUI()}
    else show(s.md)}
  else if(!s.m&&!s.md&&mode==='result')show('gameplay')}
function guestStep(dt){
  const t=now();
  const q=API.inp(O.seat),k=q.join();if(k!==lastIn){lastIn=k;sendIn(q)}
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
  for(const o of SM){if(o._tx!==undefined)o.x+=(o._tx-o.x)*f;if(o._ty!==undefined)o.y+=(o._ty-o.y)*f}   /* musuh, peluru, bos */
  if(stage===8){shadowBeat-=dt;if(shadowBeat<=0){shadowBeat=.25;syncShadowMusic()}
    if(!shadowSolved&&shadowTimer>0)shadowTimer=Math.max(0,shadowTimer-dt);shadowFlash=Math.max(0,shadowFlash-dt)}
  if(stage===6){seqFlash=Math.max(0,seqFlash-dt);if(!gate&&seqStep>0)seqTimer=Math.max(0,seqTimer-dt)}
  if(stage===9){bantenFlash=Math.max(0,bantenFlash-dt);bantenAudioBeat-=dt;if(bantenAudioBeat<=0){bantenAudioBeat=.3;syncBantenMusic()}
    if(S.go){golem.x+=(S.go[0]-golem.x)*f;golem.y+=(S.go[1]-golem.y)*f}}
  followCamera(dt);updateHUD();
  if(t-S.t>3000&&t-S.askT>2000){S.askT=t;net('cmd',{c:'full'})}
  dbg(t);
  stat(t-S.t>3000?'lost':'ok')}

/* ---------- mulai ---------- */
function tick(){
  const t=now();
  if(O.host){if(!waiting)stat(t-R.t>4000?'lost':'ok')}
  else sendIn(API.inp(O.seat))}
function begin(cfg){
  if(started)return;started=true;
  const ld=qs('#loading');let n=0;
  const go=()=>{
    O.on=true;O.seat=cfg.seat|0;O.host=!!cfg.host;
    try{if(persist){persist.dispose();persist=null}}catch(e){}
    document.documentElement.classList.add('wao');
    const sel=W.select;W.select=function(){sel(O.seat)};
    W.pauseGame=function(){};                              /* online tidak boleh jeda (dunia ada di host) */
    const st=cfg.state||{};
    const gs=(st.gs&&typeof st.gs==='object'&&(st.gs.stage|0)===(st.stage|0))?st.gs:null;
    saveState=gs?Object.assign(fresh(gs.stage|0,+gs.elapsed||0),gs):Object.assign(fresh(st.stage|0,+st.ss||0),{
      gate:!!st.gate,liftAuto:!!st.liftAuto,wallOpen:!!st.wallOpen,
      switches:Array.isArray(st.sw)?[!!st.sw[0],!!st.sw[1]]:[false,false],templeSteps:st.ts|0,
      keySaved:Array.isArray(st.ks)?[!!st.ks[0],!!st.ks[1]]:[false,false],keyLocks:Array.isArray(st.kl)?[!!st.kl[0],!!st.kl[1]]:[false,false],shadowSolved:!!st.sh,
      mazeRoute:st.mr===0?0:1,mazeSeals:Array.isArray(st.ms)?[!!st.ms[0],!!st.ms[1]]:[false,false],bossHits:Math.max(0,Math.min(3,st.bh|0)),
      cp:Array.isArray(st.cp)?[+st.cp[0]||70,+st.cp[1]||116]:[70,116],
      cpY:Array.isArray(st.cpY)?[st.cpY[0]===330?330:500,st.cpY[1]===330?330:500]:[500,500]});
    build();select(O.seat);
    restartFn=qs('#restart').onclick;nextFn=qs('#next').onclick;
    const bind=(id,fn)=>{const e=qs(id);if(e)e.onclick=fn};
    bind('#finMenu',()=>post({k:'exit'}));                  /* layar kredit: keluar lewat induk (OGAME.exit) */
    if(O.host){const nf=nextFn;nextFn=()=>{if(!(stage>=9&&ended))nf()};qs('#next').onclick=nextFn}
    if(O.host){waiting=true;waitT=now();R.t=now();lastMode=mode}
    else{
      qs('#restart').onclick=()=>net('cmd',{c:'restart'});qs('#next').onclick=()=>net('cmd',{c:'next'});
      bind('#ciruasGo',()=>net('cmd',{c:'dismiss'}));bind('#finCreditsGo',()=>net('cmd',{c:'credits'}));
      W.finTap=i=>net('cmd',{c:'tap',i:i|0});               /* tap QTE & pukul dikirim ke host; guest tidak memutuskan hasil */
      W.finAttack=()=>net('cmd',{c:'atk'});
      W.finResolve=()=>{}}
    start();
    setInterval(tick,400);
    post({k:'status',s:'wait',host:O.host})};
  (function w(){if(!ld||ld.hidden||++n>300)go();else setTimeout(w,50)})()}

const css=document.createElement('style');
css.textContent='.wao #swap,.wao #help,.wao #pause,.wao #finQtePause,.wao #finReplay{display:none!important}#waodbg{position:fixed;left:4px;bottom:calc(2px + env(safe-area-inset-bottom,0px));z-index:50;font:10px/1.3 monospace;color:#fff;background:rgba(0,0,0,.5);padding:1px 6px;border-radius:6px;pointer-events:none;max-width:96vw}';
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
