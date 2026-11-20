/* Allwapoly - WAUNO (v2): game kartu bergilir ala Uno, offline 1 pemain + 1-7 bot (maks. 8).
   Dibuka dari kartu "WAUNO" di menu utama (data-uno="open").
   Hadiah koin: GCH.rewardRank({id,rank}) seperti Ludo/Ular Tangga offline. Ubah UNO_COIN=false untuk mematikan. */
(()=>{
const UNO_COIN=true;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
const COL={r:'Parang',y:'Songket',g:'Tenun',b:'Kawung'};
const SYM={s:'⊘',r:'⇄',d:'+2',w:'🦅',f:'🦅+4'};
const NM=['Si Kancil','Gatotkaca','Srikandi','Hanoman','Cut Nyak','Pattimura','Dewi Sri'];
const ONX=()=>window.OGX&&window.OGX.on?window.OGX:null;

/* ===== AUDIO: musik latar + efek suara (WebAudio sintetis, tanpa file tambahan) ===== */
let AC=null,MG=null,SG=null,NB=null;
function actx(){if(!AC){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();
MG=AC.createGain();MG.gain.value=.16;MG.connect(AC.destination);SG=AC.createGain();SG.gain.value=.9;SG.connect(AC.destination);
NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null;return null}}
if(AC.state==='suspended'){try{AC.resume()}catch(e){}}return AC}
function tn(f,t,d,ty,v,f2,dest){const o=AC.createOscillator(),g=AC.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||SG);o.start(t);o.stop(t+d+.05)}
function nz(t,d,f0,f1,v){const b=AC.createBufferSource();b.buffer=NB;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.Q.value=.8;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);
const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);b.connect(fl);fl.connect(g);g.connect(SG);b.start(t);b.stop(t+d+.05)}
const S=f=>{if(window.GML&&GML.muted())return;try{if(actx())f(AC.currentTime+.01)}catch(e){}};
/* ambil kartu: gesekan kartu */
const sDraw=t=>{nz(t,.14,1200,3600,.5);nz(t+.08,.1,2000,4600,.3)};
/* letakkan kartu: tepukan kartu di meja */
const sPlay=t=>{nz(t,.07,2600,900,.9);tn(180,t,.12,'sine',.55,70)};
/* kena +2 / +4: nada turun + kartu dibagikan n kali */
const sPen=(t,n)=>{for(let k=0;k<(n>2?4:2);k++)tn(392*Math.pow(.84,k),t+k*.11,.28,'square',.1,392*Math.pow(.84,k)*.6);
if(n>2)tn(110,t,.6,'sawtooth',.22,45);for(let k=0;k<n;k++)sDraw(t+.35+k*.15)};
/* musik: memakai gamelan.js bersama (sama dengan Ludo); dimuat otomatis bila belum ada di index.html */
const GMLL=cb=>{if(window.GML)return cb(window.GML);let s=document.querySelector('script[data-gml]');if(!s){s=document.createElement('script');s.src='gamelan.js';s.dataset.gml='1';document.head.appendChild(s)}s.addEventListener('load',()=>{if(window.GML)cb(window.GML)})};
const musStart=()=>GMLL(g=>{if(ROOT)g.start()});
const musStop=()=>{if(window.GML)GML.stop()};
const muLabel=()=>window.GML&&GML.muted()?'🔇':'🔊';
function muToggle(){GMLL(g=>{g.toggle();const b=ROOT&&ROOT.querySelector('[data-uno="mu"]');if(b)b.textContent=muLabel();if(!g.muted()&&ROOT)g.start()})}
document.addEventListener('visibilitychange',()=>{if(!AC)return;try{if(document.hidden)AC.suspend();else if(ROOT&&!(window.GML&&GML.muted()))AC.resume()}catch(e){}});

/* ===== Petasan kemenangan (milik WAUNO sendiri, hanya hidup di dalam #uno, otomatis berhenti) ===== */
let FX=null,FR=0;
function fxStop(){cancelAnimationFrame(FR);FR=0;if(FX){FX.remove();FX=null}}
function fxGo(){fxStop();if(!ROOT)return;const cv=document.createElement('canvas'),dpr=Math.min(2,window.devicePixelRatio||1);
cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;
ROOT.appendChild(cv);FX=cv;const g=cv.getContext('2d');g.scale(dpr,dpr);
const ps=[],cs=['#b5242b','#e8b44a','#2f7d4f','#1f4f8f','#ffffff'],t0=performance.now();let last=0;
const burst=()=>{const x=innerWidth*(.15+Math.random()*.7),y=innerHeight*(.15+Math.random()*.4),c=cs[Math.random()*cs.length|0];
for(let i=0;i<36;i++){const a=Math.PI*2*i/36,v=2+Math.random()*3;ps.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c})}};
const loop=now=>{if(FX!==cv)return;const el=now-t0;if(el<3500&&now-last>450){burst();last=now}
g.clearRect(0,0,innerWidth,innerHeight);
for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.985;p.l-=.014;if(p.l<=0){ps.splice(i,1);continue}
g.globalAlpha=p.l;g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,2.2,0,7);g.fill()}
if(el>3500&&!ps.length){fxStop();return}FR=requestAnimationFrame(loop)};FR=requestAnimationFrame(loop)}
/* ===== ONLINE (online-game.js memanggil UNO.og). Pemain yang sedang giliran menjalankan aturan lalu mengirim snapshot. ===== */
const snap=()=>({g:'uno',gid:GID,t:cur,dir,col,dr:drawnId==null?-1:drawnId,over:over?1:0,win:W,msg:LM,deck,disc,pl:P.map(p=>({n:p.n,h:p.h,ph:p.ph||'',av:p.av==null?-1:p.av}))});
function sync(now,force){const o=ONX();if(!o||!P||(cur!==ME&&!over&&!force))return;o.push(JSON.parse(JSON.stringify(snap())),now)}
function load(st){P=st.pl.map(p=>({n:p.n,h:p.h,bot:false,ph:p.ph||'',av:(p.av==null||p.av<0)?null:p.av}));deck=st.deck;disc=st.disc;cur=st.t;dir=st.dir;col=st.col;drawnId=st.dr<0?null:st.dr;over=!!st.over;W=st.win;GID=st.gid;busy=false;LM=st.msg||''}
function ogInit(pls){const p=pls.slice(0,8).map((c,k)=>({n:String(c.name||'Pemain '+(k+1)).slice(0,12),h:[],ph:safeUrl(c.ph),av:Number.isInteger(c.av)?c.av:k}));
const d=mkDeck(),dc=[];p.forEach(x=>{for(let i=0;i<7;i++)x.h.push(d.pop())});let f;do{f=d.pop();if(!/\d/.test(f.v))d.unshift(f)}while(!/\d/.test(f.v));dc.push(f);
return{g:'uno',gid:'un'+Math.random().toString(36).slice(2,8),t:0,dir:1,col:f.c,dr:-1,over:0,win:-1,msg:'Selamat bermain WAUNO online!',deck:d,disc:dc,pl:p}}
function ogShow(st,seat){if(!ROOT){const s=$('setup');if(s)s.hidden=true;call('mtStop');ROOT=document.createElement('div');ROOT.id='uno';ROOT.style.setProperty('--uz',UZ);document.body.appendChild(ROOT)}
ROOT.classList.add('onl');musStart();ME=seat;ENDED=0;load(st);ui();msg(LM||'Selamat bermain!');render();if(over)showEnd(W)}
function ogApply(st){if(!ROOT||!P)return ogShow(st,ONX()?ONX().seat:ME);const pk=$('unop2');if(pk)pk.style.display='none';const pt=disc&&disc.length?top().id:-1,pd=deck?deck.length:0;load(st);
if(disc.length&&top().id!==pt){const tc=top();S(sPlay);if(tc.v==='d')S(t=>sPen(t+.18,2));else if(tc.v==='f')S(t=>sPen(t+.18,4))}else if(deck.length<pd)S(sDraw);
msg(LM);render();if(over)showEnd(W)}
function ogSkip(st){const s=JSON.parse(JSON.stringify(st)),n=s.pl.length;s.t=((s.t+s.dir)%n+n)%n;s.dr=-1;s.msg='⏭️ Giliran '+s.pl[st.t].n+' dilewati (tidak aktif)';return s}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-uno]');if(!t)return;const a=t.dataset.uno;call('ac');
if(a==='open')open();else if(!ROOT)return;
else if(a==='exit')exit();else if(a==='online'){if(window.OGAME)OGAME.open('uno')}
else if(a==='menu'){if(ONX()){if(over||confirm('Keluar dari ruang? Pemain lain bisa melewati giliranmu.'))ONX().exit()}else menu()}else if(a==='n'){bots=+t.dataset.v;menu()}
else if(a==='mu')muToggle();else if(a==='zm')setZ(-.15);else if(a==='zp')setZ(.15);
else if(a==='go')start();else if(a==='draw')draw();else if(a==='pass'){drawnId=null;advance(1)}});
window.UNO={open,exit,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:exit}};
})();
