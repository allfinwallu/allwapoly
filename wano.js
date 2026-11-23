/* Allwapoly - WANO & ALLWA (co-op adventure 2 pemain di 1 perangkat).
   Dibuka dari kartu "Wano & Allwa" di menu utama (data-wano="open").
   Game-nya ada di file terpisah wano-allwa.html dan ditampilkan di dalam bingkai (iframe)
   supaya kode game-nya tidak bentrok dengan kode Allwapoly. Tombol "Menu" ada di pojok kiri atas. */
(()=>{
const $=id=>document.getElementById(id);
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
let ROOT=null;

/* gaya (disuntik sekali) */
const st=document.createElement('style');
st.textContent=`
#wano{position:fixed;inset:0;z-index:80;display:flex;justify-content:center;background:linear-gradient(#0006,#000a),url(bg-malam.jpg) center bottom/cover no-repeat #0d1424}
#wano .wnf{position:relative;height:100%;width:min(100vw,calc(100vh*.56));width:min(100vw,calc(100dvh*.56));background:#b8d5c1;overflow:hidden;box-shadow:0 0 0 3px #3b2314,0 0 40px #000c}
#wano iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
#wano .wnb{position:absolute;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));z-index:3;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;color:#3b2314;background:linear-gradient(#fff6dc,#f9e2b0);border:3px solid #3b2314;border-radius:12px;padding:7px 14px;box-shadow:0 3px 0 #3b2314,inset 0 0 0 2px #f6b73c;cursor:pointer;-webkit-tap-highlight-color:transparent}
#wano .wnb:active{transform:translateY(3px);box-shadow:0 0 0 #3b2314,inset 0 0 0 2px #f6b73c}
#wano .wnl{position:absolute;inset:0;display:grid;place-items:center;z-index:2;background:#fff0cd;color:#203e43;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif;pointer-events:none;transition:opacity .3s}
`;
document.head.appendChild(st);

function open(){
  if(ROOT)return;
  const s=$('setup');if(s)s.hidden=true;
  call('mtStop');
  ROOT=document.createElement('div');ROOT.id='wano';
  ROOT.innerHTML='<div class="wnf"><iframe title="Wano &amp; Allwa" allow="autoplay" tabindex="0"></iframe><div class="wnl">Menyiapkan petualangan...</div><button class="wnb" type="button" data-wano="exit" aria-label="Kembali ke menu">🏠 Menu</button></div>';
  document.body.appendChild(ROOT);
  const fr=ROOT.querySelector('iframe'),ld=ROOT.querySelector('.wnl');
  fr.addEventListener('load',()=>{ld.style.opacity='0';setTimeout(()=>{ld.hidden=true},320);try{fr.focus();fr.contentWindow.focus()}catch(e){}});
  fr.src='wano-allwa.html';
}
function exit(){
  if(ROOT){const f=ROOT.querySelector('iframe');try{f.src='about:blank'}catch(e){}ROOT.remove();ROOT=null}
  const s=$('setup');if(s)s.hidden=false;
  call('menuMus');
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-wano]');if(!t)return;
  call('ac');
  if(t.dataset.wano==='open')open();else if(t.dataset.wano==='exit')exit();
});
window.WANO={open,exit};
})();
