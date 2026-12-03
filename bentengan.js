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
let ROOT=null,FR=null,TOAST_T=0,ONL=false,CFG=null,CUR=null,TIP_T=0;
const TIPS=['Satu arena, dua tim, satu kemenangan.','Rebut Pos Kunci di tengah arena selama 3 detik.','Sentuh penjara lawan untuk membebaskan semua teman.','Kembali ke benteng sendiri untuk refresh status.','Tim pertama yang meraih 3 poin jadi juara!'];

const st=document.createElement('style');
st.textContent=`
#bnt{position:fixed;inset:0;z-index:80;background:#8dcbd1}
#bnt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
#bnt .bnl{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:#244e44;color:#fff7df;font:800 14px system-ui,-apple-system,sans-serif;pointer-events:none;transition:opacity .3s;overflow:hidden}
#bnt .bnl[hidden]{display:none}
#bnt .bnl-bg{position:absolute;inset:0;opacity:.65;background:radial-gradient(ellipse at 8% 95%,#152e26 0 13%,transparent 13.5%),radial-gradient(ellipse at 92% 95%,#152e26 0 13%,transparent 13.5%),radial-gradient(ellipse at 13% 100%,#244934 0 24%,transparent 24.5%),radial-gradient(ellipse at 87% 100%,#244934 0 24%,transparent 24.5%),repeating-linear-gradient(110deg,transparent 0 30px,#f5d79208 30px 31px,transparent 31px 60px)}
#bnt .bnl-bg:before,#bnt .bnl-bg:after{content:"";position:absolute;left:50%;top:50%;width:min(110vw,900px);aspect-ratio:1;border:1px solid #ffd88740;border-radius:50%;transform:translate(-50%,-50%)}
#bnt .bnl-bg:after{width:min(98vw,800px);border-style:dashed;opacity:.65}
#bnt .bnl-in{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;width:min(560px,90vw);padding:12px}
#bnt .bnl-k{display:flex;align-items:center;gap:10px;font-size:clamp(8px,1.3vw,12px);font-weight:900;letter-spacing:2.5px;color:#f9d98e}
#bnt .bnl-k span{width:24px;height:1px;background:#e3bc70}
#bnt .bnl-logo{display:block;width:100%;max-width:min(460px,70vw);max-height:min(36vh,230px);object-fit:contain;filter:drop-shadow(0 12px 16px #10251bba)}
#bnt .bnl-fb{font-size:clamp(32px,9vh,70px);letter-spacing:-1px;color:#ffe0a1;text-shadow:0 4px #67432c}
#bnt .bnl-tm{display:flex;align-items:center;gap:10px;color:#f7dfaf;font-size:11px;letter-spacing:2px;font-weight:900}
#bnt .bnl-tm i{width:22px;height:5px;border-radius:9px;background:#ee6554}#bnt .bnl-tm i:last-child{background:#76aaf7}
#bnt .bnl-tm em{font-style:normal;color:#ffcb60;font-size:15px}
#bnt .bnl-tr{height:9px;width:min(340px,80%);border-radius:8px;border:1px solid #ddbd7860;background:#122e25;overflow:hidden}
#bnt .bnl-tr i{display:block;width:35%;height:100%;border-radius:8px;background:linear-gradient(90deg,#edaa4c,#fff2ab,#e8b44d);box-shadow:0 0 14px #eec16688;animation:bntld 1.6s ease-in-out infinite}
@keyframes bntld{0%{transform:translateX(-100%)}100%{transform:translateX(390%)}}
#bnt .bnl-st{font-size:clamp(14px,2vw,18px);letter-spacing:.25px}
#bnt .bnl-dt{margin:-4px 0 0;font-size:12px;color:#d5d8b5;min-height:1.3em;font-weight:600}
#bnt .bnl-ft{position:absolute;bottom:max(12px,3vh);left:0;right:0;text-align:center;font-size:10px;letter-spacing:3px;font-weight:900;color:#ddbe7d;opacity:.8}
@media(orientation:landscape) and (max-height:480px){#bnt .bnl-in{gap:6px}#bnt .bnl-logo{max-height:34vh}#bnt .bnl-ft{display:none}}
@media(prefers-reduced-motion:reduce){#bnt .bnl-tr i{animation:none;transform:translateX(95%)}}
#bnt .bnc{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:4;max-width:92%;padding:9px 16px;border-radius:16px;background:linear-gradient(#ffd75e,#f6b73c);color:#3b2314;border:3px solid #3b2314;box-shadow:0 4px 0 #1e0f07;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;text-align:center;pointer-events:none}
#bnt .bnc[hidden]{display:none}
#fw{z-index:99980!important;pointer-events:none!important}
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
  ROOT.innerHTML='<iframe title="Bentengan" allow="autoplay; fullscreen" tabindex="0"></iframe><div class="bnl"><div class="bnl-bg"></div><div class="bnl-in"><div class="bnl-k"><span></span>PERMAINAN TRADISIONAL NUSANTARA<span></span></div><img class="bnl-logo" src="logo-bentengan.webp" alt="Bentengan" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\'"><b class="bnl-fb" style="display:none">BENTENGAN</b><div class="bnl-tm"><i></i><b>MERAH</b><em>◆</em><b>BIRU</b><i></i></div><div class="bnl-tr"><i></i></div><b class="bnl-st">Menyiapkan lapangan…</b><p class="bnl-dt">'+TIPS[0]+'</p></div><div class="bnl-ft">ALLWAPOLY &nbsp;·&nbsp; BENTENGAN</div></div><div class="bnc" hidden></div>';
  document.body.appendChild(ROOT);
  FR=ROOT.querySelector('iframe');
  const ld=ROOT.querySelector('.bnl'),dt=ROOT.querySelector('.bnl-dt');let ti=0;
  clearInterval(TIP_T);TIP_T=setInterval(()=>{ti=(ti+1)%TIPS.length;if(dt)dt.textContent=TIPS[ti]},2400);
  FR.addEventListener('load',()=>{clearInterval(TIP_T);ld.style.opacity='0';setTimeout(()=>{ld.hidden=true},320);try{FR.focus();FR.contentWindow.focus()}catch(e){}});
  FR.src=src;
}
function closeUI(full){
  clearInterval(TIP_T);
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

/* petasan kemenangan: memakai celebrate() global milik induk (sama seperti Monopoli) */
function fx(m){
  if(!m||!m.win)return;
  try{if(typeof celebrate==='function')celebrate()}catch(e){}
}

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
    fx(m);pay(m);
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
