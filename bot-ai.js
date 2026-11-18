/* Allwapoly - Bot Takeover (online) + AI Bot. Dimuat SETELAH online.js. */
(()=>{
const GRACE=5000,IDLE=80000,TAG=/ \[BOT\]$/;
const GS={},WHY={},REQ={};let t0=0,stepping=0,WANT=0;
const $$=id=>document.getElementById(id);
const O=()=>{try{const o=window.ONL&&ONL.raw&&ONL.raw();if(!o||!o.started||!o.inited||typeof S==='undefined'||!S||!S.pl)return null;
  if(!o.bots){o.bots={};S.pl.forEach((p,k)=>{o.bots[k]=!!p.isBot})}return o}catch(e){return null}};
const pres=(o,k)=>{const p=(o.players||[])[k];return k===o.seat||!o.pres||!p||o.pres.has(p.id)};
const alive=(o,k)=>pres(o,k)||(GS[k]&&Date.now()-GS[k]<GRACE);
const human=(o,k)=>{const p=S.pl[k];return !!(p&&!p.out&&!o.bots[k]&&alive(o,k))};
const acting=o=>{for(let k=0;k<S.pl.length;k++)if(human(o,k))return k;return -1};      /* host efektif = manusia aktif pertama */
const nextHuman=(o,a)=>{const n=S.pl.length;for(let i=1;i<n;i++){const k=(a+i)%n;if(human(o,k))return k}return -1};
const send=p=>{try{ONL.bcast('BOT_STATUS',p)}catch(e){}};

/* ---- sinkron status isBot -> state, badge [BOT], flag p.bot (hanya di host efektif) ---- */
function sync(){const o=O();if(!o)return;const ah=acting(o);
  S.pl.forEach((p,k)=>{const b=!!o.bots[k];p.isBot=b;
    if(b&&!TAG.test(p.n))p.n+=' [BOT]';else if(!b&&TAG.test(p.n))p.n=p.n.replace(TAG,'');
    p.bot=b&&ah===o.seat&&!p.out});
  o.host=(ah===o.seat)}
const _r=render;render=function(){try{sync()}catch(e){}return _r.apply(this,arguments)};

function setB(o,k,b,why){o.bots[k]=!!b;if(b)WHY[k]=why||'gone';else{delete WHY[k];delete REQ[k]}
  if(S.pl[k])S.pl[k].isBot=!!b;
  if(k===S.t){S.busy=0;S.rolling=0}
  if(k===o.seat&&b){GEN++;try{$$('m').hidden=true}catch(e){}}}
function mark(o,k,why){setB(o,k,1,why);o.act=Date.now();send({seat:k,b:1,why});try{render()}catch(e){}}
function restore(o,k){setB(o,k,0);send({seat:k,b:0});try{render()}catch(e){}}
function recv(x){const o=O();if(!o||!x)return;if(x.req!=null){REQ[x.req]=1;return}
  if(x.seat==null)return;setB(o,x.seat,!!x.b,x.why);try{render()}catch(e){}}

function banner(on){let e=$$('botban');if(!on){if(e)e.hidden=true;return}
  if(!e){e=document.createElement('div');e.id='botban';
    e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:87;max-width:92vw;display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:14px;border:3px solid #3b2314;background:#fff6dc;color:#3b2314;font:700 13px system-ui;box-shadow:0 4px 0 #3b2314';
    e.innerHTML='<span>🤖 Bot memainkan giliranmu.</span><button data-bot="resume" style="padding:6px 10px;font-size:13px">Ambil Kembali</button>';document.body.appendChild(e)}
  e.hidden=false}
document.addEventListener('click',e=>{if(e.target.closest('[data-bot="resume"]')){const o=O();if(o){WANT=WANT||Date.now();send({req:o.seat})}}});

/* ---- deteksi disconnect (Presence) / idle >20 dtk di gilirannya ---- */
function watch(){const o=O();if(!o||S.over){banner(0);return}
  const now=Date.now();if(!t0)t0=now;wrapGCH();
  S.pl.forEach((p,k)=>{if(k===o.seat)return;if(pres(o,k))delete GS[k];else if(!GS[k])GS[k]=now});
  banner(!!o.bots[o.seat]);try{sync()}catch(e){}
  /* minta ambil kembali berulang tiap detik (pesan sekali kirim bisa hilang); bila tak ada manusia lain online, ambil sendiri */
  if(o.bots[o.seat]){if(WANT){send({req:o.seat});if(acting(o)<0||Date.now()-WANT>4000){restore(o,o.seat);WANT=0}}}else WANT=0;
  {const rb=document.querySelector('[data-bot="resume"]');if(rb)rb.textContent=WANT?'Meminta…':'Ambil Kembali'}
  const ah=acting(o);if(ah<0||now-t0<8000)return;
  const mk=S.t===ah?nextHuman(o,ah):ah;   /* penanda idle: host; bila host sendiri yg idle, manusia berikutnya */
  S.pl.forEach((p,k)=>{if(p.out||k===o.seat)return;
    if(!o.bots[k]){
      if(ah===o.seat&&!pres(o,k)&&GS[k]&&now-GS[k]>GRACE)mark(o,k,'gone');
      else if(mk===o.seat&&k===S.t&&now-(o.act||now)>IDLE)mark(o,k,'idle')}
    else if(ah===o.seat&&((WHY[k]!=='idle'&&pres(o,k)&&!GS[k])||REQ[k])&&!(k===S.t&&(S.busy||!$$('m').hidden)))restore(o,k)})}
setInterval(watch,1000);

/* ---- AI bot (online & offline) ---- */
function pickTravel(p){const k=S.pl.indexOf(p);let best=-1,bs=0;
  B.forEach((s,i)=>{if(i===p.pos)return;let v=0;const o=S.own[i];
    if(['p','r','u'].includes(s.t)){
      if(o<0){const pr=window.AWSK?AWSK.price(p,s.p):s.p;if(p.c-pr<p.c*.3)return;v=10+s.p/10;
        if(s.t==='p'){const g=G[s.g],mn=g.filter(j=>j!=i&&S.own[j]==k).length;v+=mn*25+(mn===g.length-1?40:0)}else v+=8}
      else if(o===k){if(s.t==='p'&&S.lv[i]<5&&p.c>bc(i)*1.5)v=6+S.lv[i]}
      else return}                      /* hindari sewa lawan */
    else if(s.t==='c'||s.t==='d')v=3;
    if(v>bs){bs=v;best=i}});
  return best}
async function trySkill(p){try{const a=window.AWSK&&AWSK.AS(p);if(!a||!AWSK.can(p).ok)return;
  const want={cash:1,cashPerProp:1,stealAll:1,stealRich:1,shieldRent:1,freeUpgrade:1,jailKey:!!p.jail,buyDisc:p.c>=150,upgDisc:p.c>=250,dice:!p.jail,tol:p.pos>=20&&!p.jail}[a.type];
  if(want)await AWSK.useBot(p)}catch(e){}}
async function act(){
  await new Promise(r=>setTimeout(r,550));                       /* 950ms (botKick) + 550ms = jeda 1,5 dtk */
  if(!S||S.over||S.busy||!$$('m').hidden)return;const p=cur();if(!p||!p.bot||p.out)return;
  if(S.ph==='roll'){
    if(p.hasFreeTravel&&ftOn(true)){const i=pickTravel(p);if(i>=0){await freeTravel(i);return}p.hasFreeTravel=false}
    await trySkill(p);if(S.over||!p.bot)return}
  stepOrig()}
const stepOrig=botStep;
botStep=function(){const n=Date.now();if(stepping&&n-stepping<20000)return;stepping=n;act().catch(()=>{}).finally(()=>{if(stepping===n)stepping=0})};
const _bp=botPick;
botPick=function(h,b){if(b[0]==='Beli'){const p=actor(),s=B[p.pos],pr=window.AWSK?AWSK.price(p,s.p):s.p;return p.c-pr>=p.c*.3?0:1}return _bp(h,b)};

/* ---- hadiah: pemain yang berakhir sebagai bot tidak dapat koin ---- */
function wrapGCH(){const G_=window.GCH;if(!G_||G_.__bw||!G_.podium)return;G_.__bw=1;const _p=G_.podium;
  G_.podium=function(St){const o=window.ONL&&ONL.raw&&ONL.raw();let f=false;
    try{f=!!(o&&((o.bots&&o.bots[o.seat])||(St&&St.pl&&St.pl[o.seat]&&St.pl[o.seat].isBot)))}catch(e){}
    if(f)return modal('<h3>🤖 Permainan selesai</h3><p>Kamu digantikan bot di akhir permainan, jadi tidak mendapat hadiah koin.</p>',['Menu Utama']).then(()=>'none');
    return _p.apply(this,arguments)}}
wrapGCH();

window.BOTAI={recv,sync,watch,runs:()=>{const o=O();return !!(o&&S.pl[S.t]&&S.pl[S.t].isBot&&acting(o)===o.seat)}};
})();
