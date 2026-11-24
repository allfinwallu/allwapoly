/* Allwapoly - 99 Malam di Gedung Angker (ALLWA & WANO: 99 Malam)
   Game 3D survival ada di folder malam/ dan dibuka dalam iframe layar penuh.
   - Offline : main sendiri langsung dari kartu logo di menu utama.
   - Online  : co-op lewat ruang Supabase yang sama dengan Ludo/Ular Tangga/WANO (OGAME.open('malam')),
               posisi pemain, jam siang/malam, api unggun & bahan disinkronkan lewat OGX.net/OGX.sub.
   Antarmuka ke game (malam/main.js): window.MALAM.bridge (diakses lewat window.parent). */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const SRC='malam/index.html';
let ov=null,fr=null,ST=null,onl=false,seat=-1,overFn=null;

function css(){if($('mlmcss'))return;const s=document.createElement('style');s.id='mlmcss';s.textContent=`
#mlm{position:fixed;inset:0;z-index:99970;background:#071411}
#mlm iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#071411}
#mlc{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(ellipse at 50% 40%,#12071acc,#000e);overflow:auto;font-family:'Fredoka','Baloo 2',Nunito,system-ui,sans-serif;font-weight:600;color:#3b2314}
#mlc[hidden]{display:none}#mlc *{box-sizing:border-box}
#mlc .c{width:min(100%,380px);background:linear-gradient(#fff6dc,#f9e2b0);border:5px solid #3b2314;border-radius:24px;box-shadow:0 8px 0 #1e0f07,0 16px 30px #000a,inset 0 0 0 3px #f6b73c;padding:16px;text-align:center}
#mlc img{display:block;width:min(100%,300px);margin:0 auto 6px}
#mlc p{margin:0 0 6px;font-size:14px;color:#5a3a1a}
#mlc button{display:block;width:100%;margin:10px 0 0;text-align:left;font:inherit;cursor:pointer;color:#3b2314;border:3px solid #3b2314;border-radius:16px;background:linear-gradient(#fffdf5,#ffe9b8);box-shadow:0 4px 0 #3b2314;padding:10px 12px}
#mlc button:active{transform:translateY(3px);box-shadow:0 1px 0 #3b2314}
#mlc button b{display:block;font-size:17px}#mlc button small{display:block;font-size:12px;color:#7a5230;font-weight:600}
#mlc button.on{background:linear-gradient(#7ee08a,#2fa04a);color:#fff;text-shadow:0 2px 0 #3b231488}#mlc button.on small{color:#eaffea}
#mlc button.sec{text-align:center;color:#fff;background:linear-gradient(#b07a45,#7a5230)}
body.mlm-on #vc.fx{left:auto!important;right:8px!important;bottom:auto!important;top:calc(190px + env(safe-area-inset-top,0px))!important;max-width:min(210px,calc(100vw - 16px))!important}
body.mlm-on #ogcf{bottom:auto!important;top:calc(130px + env(safe-area-inset-top,0px))!important}
body.mlm-on #ogcp{bottom:auto!important;top:calc(184px + env(safe-area-inset-top,0px))!important;height:min(40vh,300px)!important}
body.mlm-on #ogbub{top:calc(130px + env(safe-area-inset-top,0px))!important;right:64px!important}`;
  document.head.appendChild(s)}

/* ---------- pilih mode ---------- */
function chooser(){css();let e=$('mlc');
  if(!e){e=document.createElement('div');e.id='mlc';document.body.appendChild(e);
    e.addEventListener('click',ev=>{const b=ev.target.closest('[data-ml]');if(!b)return;const k=b.dataset.ml;
      if(k==='off'){e.hidden=true;launch(false)}
      else if(k==='on'){e.hidden=true;if(window.OGAME)OGAME.open('malam');else alert('Mode online belum dimuat. Muat ulang halaman.')}
      else e.hidden=true})}
  e.innerHTML=`<div class="c"><img src="logo-99malam.webp" alt="99 Malam di Gedung Angker">
  <p>Bertahan 99 malam. Jaga api unggun tetap menyala!</p>
  <button type="button" data-ml="off"><b>🏠 Main Sendiri</b><small>Offline · 1 pemain · progres tersimpan di perangkat</small></button>
  <button type="button" data-ml="on" class="on"><b>🌐 Main Online (Co-op)</b><small>Buat / gabung ruang · sampai 3 pemain · voice &amp; chat</small></button>
  <button type="button" class="sec" data-ml="x" style="text-align:center">← Kembali ke Menu</button></div>`;
  e.hidden=false}

/* ---------- buka / tutup game ---------- */
function launch(on,st,s){
  css();close(true);onl=!!on;ST=st||null;seat=s==null?-1:s;
  const su=$('setup');if(su)su.hidden=true;
  try{bgStop()}catch(e){}try{MT&&MT.pause()}catch(e){}try{window.GML&&GML.stop()}catch(e){}   /* hentikan musik menu Allwapoly */
  ov=document.createElement('div');ov.id='mlm';
  fr=document.createElement('iframe');fr.title='99 Malam di Gedung Angker';
  fr.setAttribute('allow','autoplay; fullscreen');fr.setAttribute('allowfullscreen','');
  fr.src=SRC+'?embed=1'+(onl?'&online=1':'');
  fr.addEventListener('load',()=>{try{fr.contentWindow.focus()}catch(e){}});
  ov.appendChild(fr);document.body.appendChild(ov);document.body.classList.add('mlm-on')}
function close(silent){
  if(ov){try{fr.src='about:blank'}catch(e){}ov.remove()}ov=fr=null;overFn=null;
  document.body.classList.remove('mlm-on');
  try{window.OGX&&OGX.sub(null)}catch(e){}
  if(!silent){ST=null;onl=false;const su=$('setup');if(su)su.hidden=false;
    try{menuMus()}catch(e){}try{setupUI()}catch(e){}}}

/* ---------- jembatan untuk iframe ---------- */
const bridge={
  get players(){return (ST&&ST.pl)||[]},
  get seat(){return seat},
  send(d){try{window.OGX&&OGX.net(d)}catch(e){}},
  sub(fn){try{window.OGX&&OGX.sub(fn)}catch(e){}},
  setOver(fn){overFn=fn},
  over(win){if(!onl||!ST||!window.OGX)return;try{OGX.push(Object.assign({},ST,{over:1,win:win?1:0}),true)}catch(e){}},
  exit(){if(onl&&window.OGAME)OGAME.exit();else close()}};

/* ---------- modul online (dipakai online-game.js) ---------- */
const og={
  init(pl){return {g:'malam',gid:Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),t:-1,over:0,win:0,
    pl:pl.map(p=>({id:p.id,name:String(p.name||'Pemain').slice(0,12)}))}},
  show(st,s){launch(true,st,s)},
  apply(st){ST=Object.assign({},ST||{},st);if(st&&st.over&&overFn){try{overFn(st)}catch(e){}}},
  skip(st){return Object.assign({},st)},
  stop(){close()}};

window.MALAM={og,bridge,open:chooser,close:()=>close()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-malam="open"]');if(!b)return;e.preventDefault();chooser()});
})();
