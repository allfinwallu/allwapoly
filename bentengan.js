/* Allwapoly - BENTENGAN (Benteng-Bentengan 3D, 2-8 pemain, Tim Merah vs Tim Biru).
   Game ada di bentengan.html (iframe). Dua cara main:
   1) OFFLINE : Latihan vs Bot (data-bnt="open"). Menang -> koin lewat GCH.rewardRank.
   2) ONLINE  : ruang Supabase lewat OGAME.open('bnt') (online-game.js, tabel `rooms` yang sama dengan game lain).
      Host = kursi 0 menjalankan simulasi; teman mengirim kontrol. Chat & suara dari online-game.js / voice.js.
      Koin online dibayar online-game.js (tim menang = juara 1, tim kalah = juara 2).
   Pesan iframe -> induk : {src:'bnt', k:'ready'|'net'|'coarse'|'exit'|'online'|'end'}
   Pesan induk -> iframe : {src:'bnt-in', k:'cfg'|'net', ...} */
(()=>{
const BNT_COIN=true,WIN_RANK=1;
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
let ROOT=null,FR=null,TOAST_T=0,ONL=false,CFG=null,CUR=null;

const st=document.createElement('style');
st.textContent=`
#bnt{position:fixed;inset:0;z-index:80;background:#8dcbd1}
#bnt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
#bnt .bnl{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:#fff0cd;color:#203e43;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif;pointer-events:none;transition:opacity .3s}
#bnt .bnc{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:4;max-width:92%;padding:9px 16px;border-radius:16px;background:linear-gradient(#ffd75e,#f6b73c);color:#3b2314;border:3px solid #3b2314;box-shadow:0 4px 0 #1e0f07;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;text-align:center;pointer-events:none}
#bnt .bnc[hidden]{display:none}
/* Chat & suara online: kolom kanan, di bawah tombol pengaturan/kamera game.
   Joystick (kiri-bawah), tombol Tangkap/Dash (kanan-bawah), skor & status benteng tetap bebas. */
body.bnt-on #ogcf{right:calc(10px + env(safe-area-inset-right,0px))!important;bottom:auto!important;top:calc(132px + env(safe-area-inset-top,0px))!important;width:42px!important;height:42px!important;font-size:19px!important}
body.bnt-on #ogcp{right:calc(10px + env(safe-area-inset-right,0px))!important;bottom:auto!important;top:calc(180px + env(safe-area-inset-top,0px))!important;height:min(36vh,260px)!important;width:min(calc(100vw - 20px),320px)!important}
body.bnt-on #ogbub{top:calc(132px + env(safe-area-inset-top,0px))!important;left:auto!important;right:60px!important;align-items:flex-end!important;max-width:min(60vw,260px)}
body.bnt-on #vc.fx.og{left:auto!important;bottom:auto!important;right:calc(58px + env(safe-area-inset-right,0px))!important;top:calc(132px + env(safe-area-inset-top,0px))!important;max-width:min(150px,calc(100vw - 150px))!important;min-width:0!important}
body.bnt-on #vc.og button{padding:6px 9px;font-size:13px}
body.bnt-on #vc.og .vb{justify-content:flex-end}
body.bnt-on #vc.og .vl{max-height:14vh;font-size:11px}

/* LANDSCAPE: chat + voice satu baris di pojok kiri-atas, panel chat jadi laci kiri, bubble & toast ke bawah-tengah. */
@media (orientation:landscape) and (max-height:520px){
#bnt .bnc{bottom:calc(98px + env(safe-area-inset-bottom,0px));font-size:15px;padding:6px 12px}
body.bnt-on #ogcf{left:calc(8px + env(safe-area-inset-left,0px))!important;right:auto!important;top:calc(8px + env(safe-area-inset-top,0px))!important;bottom:auto!important;width:38px!important;height:38px!important;font-size:17px!important}
body.bnt-on #ogcp{left:calc(8px + env(safe-area-inset-left,0px))!important;right:auto!important;top:calc(54px + env(safe-area-inset-top,0px))!important;bottom:calc(8px + env(safe-area-inset-bottom,0px))!important;height:auto!important;width:min(46vw,300px)!important}
body.bnt-on #ogbub{top:auto!important;bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;left:122px!important;right:212px!important;align-items:center!important;justify-content:flex-end;max-width:none}
body.bnt-on #ogbub .bb.me{align-self:center}
body.bnt-on #vc.fx.og{left:calc(54px + env(safe-area-inset-left,0px))!important;right:auto!important;top:calc(12px + env(safe-area-inset-top,0px))!important;bottom:auto!important;flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px;max-width:150px!important}
body.bnt-on #vc.og button{padding:4px 8px;font-size:13px;box-shadow:0 2px 0 #3b2314}
body.bnt-on #vc.og .vb{flex-wrap:nowrap;gap:4px}
body.bnt-on #vc.og .tx,body.bnt-on #vc.og .vt{display:none}
body.bnt-on #vc.og .vr{flex-wrap:nowrap;gap:2px;font-size:13px}
body.bnt-on #vc.og .vr input{width:44px;min-width:0;flex:none}
body.bnt-on #vc.og .vl{flex-basis:100%;flex-direction:row;gap:8px;max-height:22px;overflow:hidden;white-space:nowrap;padding:2px 8px;font-size:11px}
}
@media (orientation:landscape) and (max-height:520px) and (max-width:620px){body.bnt-on #vc.og .vr{display:none}}
`;
document.head.appendChild(st);

function toast(t){
  const b=ROOT&&ROOT.querySelector('.bnc');if(!b)return;
  b.textContent=t;b.hidden=false;clearTimeout(TOAST_T);TOAST_T=setTimeout(()=>{b.hidden=true},4800);
}
function mkRoot(src){
  ROOT=document.createElement('div');ROOT.id='bnt';
  ROOT.innerHTML='<iframe title="Bentengan" allow="autoplay; fullscreen" tabindex="0"></iframe><div class="bnl">Menyiapkan lapangan...</div><div class="bnc" hidden></div>';
  document.body.appendChild(ROOT);
  FR=ROOT.querySelector('iframe');
  const ld=ROOT.querySelector('.bnl');
  FR.addEventListener('load',()=>{ld.style.opacity='0';setTimeout(()=>{ld.hidden=true},320);try{FR.focus();FR.contentWindow.focus()}catch(e){}});
  FR.src=src;
}
function closeUI(full){
  if(ROOT){try{FR.src='about:blank'}catch(e){}ROOT.remove()}
  ROOT=null;FR=null;
  if(full){
    ONL=false;CFG=null;document.body.classList.remove('bnt-on');
    try{window.OGX&&window.OGX.sub&&window.OGX.sub(null)}catch(e){}
    const s=document.getElementById('setup');if(s)s.hidden=false;
    call('menuMus');
  }
}
function open(){
  if(ROOT)return;
  const s=document.getElementById('setup');if(s)s.hidden=true;
  call('mtStop');
  mkRoot('bentengan.html');
}
function exit(){
  if(ONL){
    if(window.OGAME&&window.OGAME.exit)window.OGAME.exit();   /* -> og.stop() di bawah */
    if(ROOT||ONL)closeUI(true);
    return;
  }
  closeUI(true);
}
function openOnline(){
  closeUI(true);
  if(window.OGAME&&window.OGAME.open)window.OGAME.open('bnt');
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-bnt]');if(!t)return;
  call('ac');
  if(t.dataset.bnt==='open')open();else if(t.dataset.bnt==='exit')exit();
});

/* hadiah koin offline: hanya menang di Latihan vs Bot. id unik per laga -> anti ganda */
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
  if(m.k==='ready'){
    if(ONL&&CFG)try{FR.contentWindow.postMessage({src:'bnt-in',k:'cfg',d:CFG},'*')}catch(x){}
  }else if(m.k==='net'){
    try{window.OGX&&window.OGX.net&&window.OGX.net(m.d)}catch(x){}
  }else if(m.k==='coarse'){
    /* hanya host: simpan tanda mulai/selesai ke tabel rooms (online-game.js membayar koin saat over=1) */
    if(!ONL||!CFG||!CFG.host||!window.OGX||!m.st)return;
    const s=Object.assign({g:'bnt',t:-1,gid:CUR&&CUR.gid,pl:(CUR&&CUR.pl)||[]},m.st);
    CUR=Object.assign({},CUR,m.st);
    try{window.OGX.push(s,!!m.st.over)}catch(x){}
  }else if(m.k==='online'){
    openOnline();
  }else if(m.k==='end'){
    pay(m);
  }else if(m.k==='exit'){
    exit();
  }
});

/* modul untuk online-game.js */
const og={
  init(pl){
    return {g:'bnt',t:-1,gid:'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),over:0,
      pl:(pl||[]).map(p=>({id:p.id,name:p.name,av:p.av}))};
  },
  show(state,seat){
    seat=seat|0;CUR=state||{};
    CFG={seat,host:seat===0,players:(CUR.pl||[]).map(p=>({id:p.id,name:p.name,av:p.av})),gid:CUR.gid||''};
    closeUI(false);
    const s=document.getElementById('setup');if(s)s.hidden=true;
    call('mtStop');
    ONL=true;document.body.classList.add('bnt-on');
    mkRoot('bentengan.html?online=1');
    if(window.OGX&&window.OGX.sub)window.OGX.sub((d,from)=>{
      if(FR&&FR.contentWindow&&d)try{FR.contentWindow.postMessage({src:'bnt-in',k:'net',s:from,d},'*')}catch(x){}
    });
  },
  apply(state){CUR=Object.assign({},CUR,state||{})},
  skip(state){return state},
  stop(){
    try{if(CUR&&!CUR.over&&CUR.gid)localStorage.setItem('aw_left',JSON.stringify(CUR.gid))}catch(e){}   /* keluar di tengah laga: tanpa hadiah */
    closeUI(true);CUR=null;
  }
};
window.BNT={open,exit,openOnline,og};
})();
