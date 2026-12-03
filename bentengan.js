/* Allwapoly - BENTENGAN (Benteng-Bentengan 3D, 2-8 pemain, Tim Merah vs Tim Biru).
   Game ada di bentengan.html (iframe). Mode di dalam game:
   - LATIHAN vs BOT (offline, 1 perangkat)  -> hadiah koin Allwapoly bila menang.
   - RUANG P2P (online, WebRTC langsung antar perangkat; tukar kode undangan/jawaban) -> tanpa koin (tidak ada server yang memverifikasi hasil).
   Pesan iframe -> induk : {src:'bnt', k:'exit'} | {src:'bnt', k:'end', win:bool, online:bool, n:jumlahPemain}
   Tombol di menu: <button data-bnt="open"> . Ubah BNT_COIN=false untuk mematikan hadiah koin. */
(()=>{
const BNT_COIN=true;
const WIN_RANK=1;       /* juara berapa yang dibayar GCH.rewardRank saat menang (1 = 500 koin, 2 = 350, 3 = 250 ...) */
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
let ROOT=null,FR=null,TOAST_T=0;

const st=document.createElement('style');
st.textContent=`
#bnt{position:fixed;inset:0;z-index:80;background:#8dcbd1}
#bnt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
#bnt .bnl{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:#fff0cd;color:#203e43;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif;pointer-events:none;transition:opacity .3s}
#bnt .bnc{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:4;max-width:92%;padding:9px 16px;border-radius:16px;background:linear-gradient(#ffd75e,#f6b73c);color:#3b2314;border:3px solid #3b2314;box-shadow:0 4px 0 #1e0f07;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;text-align:center;pointer-events:none}
#bnt .bnc[hidden]{display:none}
`;
document.head.appendChild(st);

function toast(t){
  const b=ROOT&&ROOT.querySelector('.bnc');if(!b)return;
  b.textContent=t;b.hidden=false;clearTimeout(TOAST_T);TOAST_T=setTimeout(()=>{b.hidden=true},4800);
}
function open(){
  if(ROOT)return;
  const s=document.getElementById('setup');if(s)s.hidden=true;
  call('mtStop');                                   /* hentikan musik menu; game punya musik sendiri */
  ROOT=document.createElement('div');ROOT.id='bnt';
  ROOT.innerHTML='<iframe title="Bentengan" allow="autoplay; fullscreen" tabindex="0"></iframe><div class="bnl">Menyiapkan lapangan...</div><div class="bnc" hidden></div>';
  document.body.appendChild(ROOT);
  FR=ROOT.querySelector('iframe');
  const ld=ROOT.querySelector('.bnl');
  FR.addEventListener('load',()=>{ld.style.opacity='0';setTimeout(()=>{ld.hidden=true},320);try{FR.focus();FR.contentWindow.focus()}catch(e){}});
  FR.src='bentengan.html';
}
function exit(){
  if(ROOT){try{FR.src='about:blank'}catch(e){}ROOT.remove()}
  ROOT=null;FR=null;
  const s=document.getElementById('setup');if(s)s.hidden=false;
  call('menuMus');
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-bnt]');if(!t)return;
  call('ac');
  if(t.dataset.bnt==='open')open();else if(t.dataset.bnt==='exit')exit();
});

/* hadiah koin: hanya menang di mode Latihan vs Bot. id unik per laga -> anti ganda (g.done di gacha.js) */
function pay(m){
  if(!BNT_COIN||!m.win||m.online)return;
  try{
    if(!window.GCH||!GCH.rewardRank)return;
    const id=('bt'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36)).slice(0,24);
    const r=GCH.rewardRank({id,rank:WIN_RANK});
    if(r&&r.st==='ok')toast('🪙 +'+r.n+' koin · Tim kamu menang!');
    else if(r&&r.st==='nologin')toast('⚠️ Masuk dengan akun Google dulu agar koin tersimpan.');
  }catch(e){}
}
addEventListener('message',e=>{
  const m=e.data;
  if(!FR||!m||m.src!=='bnt'||e.source!==FR.contentWindow)return;
  if(m.k==='exit')exit();else if(m.k==='end')pay(m);
});
window.BNT={open,exit};
})();
