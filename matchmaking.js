/* Allwapoly - Cari Lawan Acak. Satu tombol di panel 👥 untuk SEMUA game online.
   Alur: cari ruang yang sedang menunggu -> bila ada, langsung masuk; bila tidak, buat ruang sendiri
   dan menunggu. Host memulai otomatis saat pemain cukup. Pencocokan dicek di server (supabase-matchmaking.sql).
   Butuh: online.js (ONL), online-game.js (OGAME), friends.js (FRD). */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const O=()=>window.ONL;
/* t = jumlah pemain yang ditunggu; bila sudah ada >=2 pemain dan tidak ada yang masuk selama GRACE, game dimulai */
const CFG={mono:{n:'Monopoli',e:'🎩',t:4},ludo:{n:'Ludo',e:'🎲',t:4},ut:{n:'Ular Tangga',e:'🐍',t:4},uno:{n:'WAUNO',e:'🦅',t:4},
  wano:{n:'Wano & Allwa',e:'🧭',t:2},catur:{n:'Cawatur',e:'♟️',t:2},cong:{n:'Congklawa',e:'🐚',t:2},nadawa:{n:'Nadawa',e:'🎵',t:2},bil:{n:'Walliard',e:'🎱',t:2},bnt:{n:'Bentengan',e:'🏰',t:4}};
const GRACE=15000,HB=6000,TICK=1000,JOIN_WAIT=60000;
let tok=0,active=0,game='',code='',phase='',t0=0,lastN=0,lastChange=0,hbAt=0,startAt=0,joinAt=0,timer=0,busy=0;

const rstate=()=>{try{const a=O().state&&O().state();if(a)return a}catch(e){}try{return(window.OGAME&&OGAME.state&&OGAME.state())||null}catch(e){return null}};
const hostRoom=g=>g==='mono'?O().hostQuick():OGAME.hostQuick(g);
const joinRoom=(g,c)=>g==='mono'?O().joinQuick(c):OGAME.joinQuick(g,c);
const startRoom=g=>g==='mono'?O().start():OGAME.start();
async function leave(){const s=rstate();if(!s)return;try{if(s.game==='mono')await O().out();else await OGAME.out()}catch(e){}}
const rpc=async(n,a)=>{const {data,error}=await O().sb().rpc(n,a||{});if(error)throw error;return data};
const ERRT=e=>{const m=String(e&&e.message||e||'');
  return /function|relation|schema cache|does not exist|mm_/.test(m)&&!/NOT_LOGGED_IN/.test(m)?'Fitur cari lawan belum disiapkan. Jalankan supabase-matchmaking.sql di Supabase.':(/NOT_LOGGED_IN/.test(m)?'Masuk dulu dengan Google.':m||'Terjadi kesalahan.')};

/* ---------- tampilan ---------- */
function css(){if($('awmmcss'))return;const s=document.createElement('style');s.id='awmmcss';s.textContent=`
#awmm{position:fixed;inset:0;z-index:2147483004;background:#000b;display:flex;align-items:center;justify-content:center;padding:16px}
#awmm[hidden]{display:none}
#awmm .c{background:var(--sf,#fff);color:var(--tx,#1d1d1f);border-radius:20px;width:min(340px,100%);padding:20px 18px;text-align:center;box-shadow:0 12px 40px #0009;font-size:14px}
#awmm .e{font-size:46px;line-height:1;animation:awmmb 1.2s ease-in-out infinite}
@keyframes awmmb{50%{transform:translateY(-8px) rotate(8deg)}}
#awmm h3{margin:10px 0 4px;font-size:19px}#awmm p{margin:6px 0;opacity:.85;line-height:1.4}#awmm small{opacity:.65}
#awmm .n{font-size:26px;letter-spacing:.15em;margin:8px 0}
#awmm button{font:inherit;cursor:pointer;border:0;border-radius:12px;padding:10px 14px;font-weight:700;background:#8884;color:inherit;width:100%;margin-top:10px}`;
  document.head.appendChild(s)}
function ov(){css();let o=$('awmm');if(o)return o;
  o=document.createElement('div');o.id='awmm';o.hidden=true;o.innerHTML='<div class="c"></div>';document.body.appendChild(o);
  o.addEventListener('click',e=>{if(e.target.closest('[data-m="x"]'))cancel()});return o}
function ui(err){
  const o=ov(),c=CFG[game]||{n:'',e:'🎲',t:2},s=rstate(),n=(s&&s.n)||1,sec=Math.floor((Date.now()-t0)/1000);
  let line;
  if(err)line=`<p style="color:#c0392b">${E(err)}</p>`;
  else if(phase==='joined')line='<p>✅ Lawan ditemukan! Menunggu game dimulai…</p>';
  else if(n>=2)line=`<p>✅ Lawan ditemukan! Game dimulai sebentar lagi…</p>`;
  else line=`<p>Menunggu pemain lain mencari ${E(c.n)}…</p><small>${sec} detik · Tidak ada lawan? Ajak teman lewat 👥</small>`;
  o.firstChild.innerHTML=`<div class="e">${c.e}</div><h3>Cari Lawan Acak</h3><small>${E(c.n)}</small>
  <div class="n">${'👤'.repeat(Math.min(n,c.t))}${'▫️'.repeat(Math.max(0,c.t-n))}</div>${line}<button data-m="x">${err?'Tutup':'Batal'}</button>`;
  o.hidden=false}
function hideUi(){const o=$('awmm');if(o)o.hidden=true}
function toast(t){try{window.FRD&&FRD.toast&&FRD.toast(t)}catch(e){}}

/* ---------- alur ---------- */
async function find(g){
  if(active||!CFG[g])return;
  const my=++tok;
  try{
    if(!O()||!O().configured||!O().configured())return toast('Main Online belum aktif.');
    await O().client();await O().syncUser();
    if(!O().user()){try{FRD.open({game:g})}catch(e){}return}
    const s=rstate();
    if(s&&s.started)return toast('Selesaikan permainanmu dulu.');
    if(s)await leave();
    active=my;game=g;code='';phase='seek';t0=Date.now();lastN=0;ui();
    await seek(my);
  }catch(e){if(active===my||!active){active=my;ui(ERRT(e));stopTimer();active=0;try{await rpc('mm_cancel')}catch(x){}try{await leave()}catch(x){}}}}
async function seek(my){
  stopTimer();
  for(let i=0;i<4&&active===my;i++){
    const c=await rpc('mm_take',{p_game:game});
    if(!c)break;
    try{await joinRoom(game,c);if(active!==my)return;phase='joined';joinAt=Date.now();lastChange=Date.now();ui();loop(my);return}
    catch(e){/* ruang penuh / sudah dimulai: ambil ruang lain */}}
  if(active!==my)return;
  code=await hostRoom(game);if(active!==my){await leave();return}
  phase='host';lastN=1;lastChange=Date.now();hbAt=0;startAt=0;ui();loop(my)}
function stopTimer(){clearInterval(timer);timer=0}
function loop(my){stopTimer();timer=setInterval(()=>tick(my),TICK)}
async function tick(my){
  if(active!==my||busy)return;busy=1;
  try{
    const s=rstate();
    if(!s){finish('Ruang ditutup. Coba cari lagi.');return}
    if(s.started){finish();return}
    const n=s.n||1,T=CFG[game].t,now=Date.now();
    if(n!==lastN){lastN=n;lastChange=now}
    ui();
    if(phase==='joined'){if(now-joinAt>JOIN_WAIT){await leave();finish('Host tidak merespons. Coba cari lagi.')}return}
    if(now-hbAt>=HB){hbAt=now;
      const go=await rpc('mm_wait',{p_game:game,p_code:code,p_slots:Math.max(0,T-n),p_alone:n<=1});
      if(active!==my)return;
      if(go){await leave();
        try{await joinRoom(game,go);if(active!==my)return;phase='joined';joinAt=Date.now();lastChange=Date.now();ui();return}
        catch(e){await seek(my);return}}}
    const ok=(n>=T&&now-lastChange>=2500)||(n>=2&&now-lastChange>=GRACE);
    if(ok&&n>=2&&now-startAt>=3000){startAt=now;try{await startRoom(game)}catch(e){}}
  }catch(e){}
  finally{busy=0}}
async function finish(msg){
  const was=active;stopTimer();active=0;phase='';
  try{if(was)await rpc('mm_cancel')}catch(e){}
  hideUi();if(msg)toast(msg)}
async function cancel(){
  const o=$('awmm');
  if(!active){hideUi();return}
  const was=active;stopTimer();active=0;phase='';
  try{await rpc('mm_cancel')}catch(e){}
  await leave();hideUi()}

window.AWMM={find,cancel,active:()=>!!active,games:CFG};
})();
