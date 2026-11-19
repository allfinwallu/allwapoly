/* Allwapoly - Bot Takeover (online) + AI Bot. Dimuat SETELAH online.js. */
(()=>{
const GRACE=50000,IDLE=80000,TAG=/ \[BOT\]$/;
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

/* ---- bar bawah papan: tombol Bot manual + tombol Lewati Giliran (20 dtk) ---- */
function barCss(){if($$('botbar-css'))return;const s=document.createElement('style');s.id='botbar-css';
  s.textContent='#botbar{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:5;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;font-family:inherit}'+
  '#botbar[hidden]{display:none}.bw.hasbar{margin-bottom:var(--bbh,56px)!important}'+
  '#botbtn{font:700 13px system-ui,sans-serif;padding:6px 12px;border:3px solid #3b2314;border-radius:14px;background:linear-gradient(#fff6dc,#f9e2b0);color:#3b2314;box-shadow:0 3px 0 #3b2314;cursor:pointer;white-space:nowrap;touch-action:manipulation}'+
  '#botbtn:active{transform:translateY(2px);box-shadow:0 1px 0 #3b2314}#botbtn.on{background:linear-gradient(#7fd99a,#3fae66);color:#10331d}'+
  '#botbar #sk{position:static;transform:none;top:auto;padding:3px 4px 3px 10px;font-size:12px;border-radius:12px;box-shadow:0 3px 0 #3b2314;border-color:#3b2314}'+
  '#botbar #sk button{padding:6px 10px;font-size:12px}';document.head.appendChild(s)}
function ensureBar(){const bw=document.querySelector('.bw');if(!bw)return null;let b=$$('botbar');
  if(!b){barCss();b=document.createElement('div');b.id='botbar';b.hidden=true;
    b.innerHTML='<button type="button" id="botbtn" data-bot="on">🤖 Serahkan ke Bot</button>';bw.appendChild(b)}
  else if(b.parentNode!==bw)bw.appendChild(b);
  const sk=$$('sk');if(sk&&sk.parentNode!==b)b.appendChild(sk);return b}
let flashT=0;
function flash(msg){const bt=$$('botbtn');if(!bt)return;bt.textContent=msg;clearTimeout(flashT);flashT=setTimeout(()=>{flashT=0;barUpdate()},2200)}
function barUpdate(){const o=O(),bar=ensureBar();if(!bar)return;const bw=bar.parentNode;
  if(!o||S.over){bar.hidden=true;bw.classList.remove('hasbar');return}
  bar.hidden=false;bw.classList.add('hasbar');
  const bt=$$('botbtn'),on=!!o.bots[o.seat];bt.classList.toggle('on',on);
  bt.dataset.bot=on?'resume':'on';
  if(!flashT)bt.textContent=on?(WANT?'⏳ Meminta…':'🙋 Ambil Kembali'):'🤖 Serahkan ke Bot';
  bw.style.setProperty('--bbh',(bar.offsetHeight+14)+'px')}
new MutationObserver(()=>{if($$('sk')&&$$('botbar')&&$$('sk').parentNode!==$$('botbar'))$$('botbar').appendChild($$('sk'))}).observe(document.body,{childList:true});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bot="on"]');if(!b)return;
  e.stopImmediatePropagation();  /* jangan sampai terbaca sebagai klik 'Ambil Kembali' */
  const o=O();if(!o||S.over||o.bots[o.seat])return;
  if(nextHuman(o,o.seat)<0){flash('Tidak ada pemain lain online');return}
  mark(o,o.seat,'manual');WANT=0;setTimeout(barUpdate,350)},true);

function banner(on){let e=$$('botban');if(!on){if(e)e.hidden=true;return}
  if(!e){e=document.createElement('div');e.id='botban';
    e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:87;max-width:92vw;display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:14px;border:3px solid #3b2314;background:#fff6dc;color:#3b2314;font:700 13px system-ui;box-shadow:0 4px 0 #3b2314';
    e.innerHTML='<span>🤖 Bot memainkan giliranmu.</span><button data-bot="resume" style="padding:6px 10px;font-size:13px">Ambil Kembali</button>';document.body.appendChild(e)}
  e.hidden=false}
document.addEventListener('click',e=>{if(e.target.closest('[data-bot="resume"]')){const o=O();if(o){WANT=WANT||Date.now();send({req:o.seat})}}});

/* ---- deteksi disconnect (Presence) / idle >20 dtk di gilirannya ---- */
function watch(){const o=O();if(!o||S.over){banner(0);try{barUpdate()}catch(e){}return}
  const now=Date.now();if(!t0)t0=now;wrapGCH();
  S.pl.forEach((p,k)=>{if(k===o.seat)return;if(pres(o,k))delete GS[k];else if(!GS[k])GS[k]=now});
  banner(0);try{sync()}catch(e){}try{barUpdate()}catch(e){}
  /* minta ambil kembali berulang tiap detik (pesan sekali kirim bisa hilang); bila tak ada manusia lain online, ambil sendiri */
  if(o.bots[o.seat]){if(WANT){send({req:o.seat});if(acting(o)<0||Date.now()-WANT>4000){restore(o,o.seat);WANT=0}}}else WANT=0;
  const ah=acting(o);if(ah<0||now-t0<8000)return;
  const mk=S.t===ah?nextHuman(o,ah):ah;   /* penanda idle: host; bila host sendiri yg idle, manusia berikutnya */
  S.pl.forEach((p,k)=>{if(p.out||k===o.seat)return;
    if(!o.bots[k]){
      if(ah===o.seat&&!pres(o,k)&&GS[k]&&now-GS[k]>GRACE)mark(o,k,'gone');
      else if(mk===o.seat&&k===S.t&&now-(o.act||now)>IDLE)mark(o,k,'idle')}
    else if(ah===o.seat&&((WHY[k]!=='idle'&&WHY[k]!=='manual'&&pres(o,k)&&!GS[k])||REQ[k])&&!(k===S.t&&(S.busy||!$$('m').hidden)))restore(o,k)})}
setInterval(watch,1000);

/* ---- AI bot (online & offline) ---- */
async function act(){
  await new Promise(r=>setTimeout(r,550));                       /* 950ms (botKick) + 550ms = jeda 1,5 dtk */
  if(!S||S.over||S.busy||!$$('m').hidden)return;const p=cur();if(!p||!p.bot||p.out)return;
  // Bot hanya berjalan/roll dadu, tidak menggunakan free travel atau skill
  stepOrig()}
const stepOrig=botStep;
botStep=function(){const n=Date.now();if(stepping&&n-stepping<20000)return;stepping=n;act().catch(()=>{}).finally(()=>{if(stepping===n)stepping=0})};

/* ---- keputusan bot di modal (beli / ambil alih / upgrade) ----
   OFFLINE (lawan bot di perangkat sendiri): pakai logika asli index.html -> bot boleh beli, ambil alih (klaim), dan upgrade lahan.
   ONLINE (bot pengganti pemain yang AFK/keluar): tidak membeli, tidak mengambil alih, tidak upgrade,
   supaya uang pemain yang digantikan tidak habis. Hanya bayar kewajiban (sewa dll). */
const _bp=botPick;
const onlineGame=()=>{try{return !!(window.ONL&&ONL.on&&ONL.on())}catch(e){return false}};
function pickOnline(h,b){
  if(b[0]==='Beli')return b.length>1?1:0;            /* Beli / Lewati -> Lewati */
  if(/Upgrade/.test(b[0]))return b.length>1?1:0;     /* Upgrade / Selesai -> Selesai */
  return 0}                                          /* bayar sewa, bayar denda, OK, dst. */
botPick=function(h,b){
  const k=onlineGame()?pickOnline(h,b):_bp(h,b);
  return k<b.length?k:0};                            /* jangan pernah memilih tombol yang tidak ada (bot bisa macet) */

/* ---- hadiah: pemain yang berakhir sebagai bot tidak dapat koin ---- */
function wrapGCH(){const G_=window.GCH;if(!G_||G_.__bw||!G_.podium)return;G_.__bw=1;const _p=G_.podium;
  G_.podium=function(St){const o=window.ONL&&ONL.raw&&ONL.raw();let f=false;
    try{f=!!(o&&((o.bots&&o.bots[o.seat])||(St&&St.pl&&St.pl[o.seat]&&St.pl[o.seat].isBot)))}catch(e){}
    if(f)return modal('<h3>🤖 Permainan selesai</h3><p>Kamu digantikan bot di akhir permainan, jadi tidak mendapat hadiah koin.</p>',['Menu Utama']).then(()=>'none');
    return _p.apply(this,arguments)}}
wrapGCH();

window.BOTAI={recv,sync,watch,runs:()=>{const o=O();return !!(o&&S.pl[S.t]&&S.pl[S.t].isBot&&acting(o)===o.seat)}};
})();
