/* Allwapoly - WANO & ALLWA (co-op adventure 2 pemain).
   Dua cara main:
   1) OFFLINE  : 2 pemain di 1 perangkat. Dibuka dari kartu "Wano & Allwa" di menu utama (data-wano="open").
   2) ONLINE   : 2 perangkat. Tombol "🌐 Online" di pojok kiri atas (atau data-wano="online" dari menu utama)
                 membuka lobi di online-game.js (OGAME.open('wano')). Host = Wano, teman yang gabung = Allwa.
   Game-nya ada di file terpisah wano-allwa.html dan ditampilkan di dalam bingkai (iframe) supaya kode game-nya
   tidak bentrok dengan kode Allwapoly. Jaringan (Supabase Realtime) ditangani online-game.js; file ini hanya
   meneruskan pesan antara iframe <-> OGX lewat postMessage:
     iframe -> induk : {src:'wao', k:'ready'|'net'|'coarse'|'status', ...}
     induk -> iframe : {src:'wao-in', ev:'start'|'in'|'snap'|'cmd', d:...}
   Layar lebar (landscape) didukung: bingkai memenuhi lebar layar bila rasio layar > 1,15 (sama dengan game).
   Modul untuk online-game.js tersedia di WANO.og (init / show / apply / skip / stop). */
(()=>{
const $=id=>document.getElementById(id);
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
let ROOT=null,FR=null,CFG=null,CUR=null,ONL=false;

/* gaya (disuntik sekali) */
const st=document.createElement('style');
st.textContent=`
#wano{position:fixed;inset:0;z-index:80;display:flex;justify-content:center;background:linear-gradient(#0006,#000a),url(bg-malam.jpg) center bottom/cover no-repeat #0d1424}
#wano .wnf{position:relative;height:100%;width:min(100vw,calc(100vh*.56));width:min(100vw,calc(100dvh*.56));background:#b8d5c1;overflow:hidden;box-shadow:0 0 0 3px #3b2314,0 0 40px #000c}
#wano iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
#wano .wnb{position:absolute;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));z-index:3;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;color:#3b2314;background:linear-gradient(#fff6dc,#f9e2b0);border:3px solid #3b2314;border-radius:12px;padding:7px 14px;box-shadow:0 3px 0 #3b2314,inset 0 0 0 2px #f6b73c;cursor:pointer;-webkit-tap-highlight-color:transparent}
#wano .wnb:active{transform:translateY(3px);box-shadow:0 0 0 #3b2314,inset 0 0 0 2px #f6b73c}
#wano .wno{top:max(8px,env(safe-area-inset-top));left:calc(max(8px,env(safe-area-inset-left)) + 112px)}
#wano .wnl{position:absolute;inset:0;display:grid;place-items:center;z-index:2;background:#fff0cd;color:#203e43;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif;pointer-events:none;transition:opacity .3s}
#wano .wnn{position:absolute;left:max(8px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 50px);z-index:3;max-width:calc(100% - 220px);text-align:left;font:600 13px/1.25 'Fredoka',system-ui,sans-serif;color:#3b2314;background:#fff6dc;border:3px solid #3b2314;border-radius:12px;padding:5px 10px;box-shadow:0 3px 0 #3b2314;pointer-events:none}
#wano .wnn[hidden]{display:none}
body.wano-on #vc.fx.og{left:auto!important;bottom:auto!important;right:calc(66px + env(safe-area-inset-right,0px))!important;top:calc(8px + env(safe-area-inset-top,0px))!important;max-width:150px!important}
body.wano-on #vc.og .vb{justify-content:flex-end}
body.wano-on #vc.og button{padding:6px 9px;font-size:13px}
body.wano-on #vc.og .vl{max-height:16vh}
body.wano-on #ogcf{top:calc(8px + env(safe-area-inset-top,0px))!important;bottom:auto!important}
body.wano-on #ogcp{top:calc(64px + env(safe-area-inset-top,0px))!important;bottom:auto!important;height:min(40vh,300px)!important}
@media (min-aspect-ratio:23/20){
#wano .wnf{width:100vw}
#wano .wnb{left:calc(50% - 112px);top:max(8px,env(safe-area-inset-top))}
#wano .wnb.wno{left:calc(50% + 4px);top:max(8px,env(safe-area-inset-top))}
#wano .wnn{left:50%;transform:translateX(-50%);max-width:60%;text-align:center}
}
`;
document.head.appendChild(st);

function mkRoot(onl){
  ROOT=document.createElement('div');ROOT.id='wano';
  ROOT.innerHTML='<div class="wnf"><iframe title="Wano &amp; Allwa" allow="autoplay" tabindex="0"></iframe><div class="wnl">Menyiapkan petualangan...</div>'+
    '<button class="wnb" type="button" data-wano="exit" aria-label="Kembali ke menu">🏠 Menu</button>'+
    (onl?'':'<button class="wnb wno" type="button" data-wano="online" aria-label="Main online">🌐 Online</button>')+
    '<div class="wnn" hidden></div></div>';
  document.body.appendChild(ROOT);
  FR=ROOT.querySelector('iframe');
  const ld=ROOT.querySelector('.wnl');
  FR.addEventListener('load',()=>{ld.style.opacity='0';setTimeout(()=>{ld.hidden=true},320);try{FR.focus();FR.contentWindow.focus()}catch(e){}});
}
function closeUI(full){
  if(ROOT){try{FR.src='about:blank'}catch(e){}ROOT.remove()}
  ROOT=null;FR=null;
  if(full){
    ONL=false;CFG=null;document.body.classList.remove('wano-on');
    try{window.OGX&&window.OGX.sub&&window.OGX.sub(null)}catch(e){}
    const s=$('setup');if(s)s.hidden=false;
    call('menuMus')}
}


/* ---------- pemasang tambalan online (supaya HTML dari Mable Studio tidak perlu diubah) ----------
   Mode online memuat wano-allwa.html apa adanya, memasang 3 tambalan kecil + wao-online.js, lalu menampilkannya.
   Bila HTML sudah bertambalan (ada id="wao-online"), dipakai langsung. Bila kode game berubah sehingga tambalan
   tidak cocok, mode online dimatikan dengan pesan jelas (mode offline tetap jalan). */
const PATCHES=[
  ["j=keys[i?'ArrowUp':'KeyW']||(selected===i&&touch.jump);if(j&&!p.held)p.buffer=.14;",
   "j=keys[i?'ArrowUp':'KeyW']||(selected===i&&touch.jump);if(window.WAO&&WAO.on){const q=WAO.inp(i);l=q[0];r=q[1];j=q[2]}if(j&&!p.held)p.buffer=.14;",'tombol'],
  ["function sfx(k){if(muted||!audio||!buffers[k]||sfxGate(k))return;",
   "function sfx(k){if(window.WAO&&WAO.on&&WAO.host)WAO.ev(k);if(muted||!audio||!buffers[k]||sfxGate(k))return;",'suara'],
  ["if(!document.hidden&&mode==='gameplay'){acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120;if(mode!=='gameplay')break}}",
   "if(!document.hidden&&mode==='gameplay'){if(window.WAO&&WAO.on)WAO.step(dt);else{acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120;if(mode!=='gameplay')break}}}",'loop']
];
const cnt=(s,x)=>s.split(x).length-1;
function patchHtml(h,wao){
  if(h.indexOf('id="wao-online"')>=0)return {html:h};
  let s=h;
  const SFX_OLD="function sfx(k){if(muted||!audio||!buffers[k]||clock-(recent[k]??-99)<(k==='fall'?.65:.07))return;";
  const list=PATCHES.map(p=>p[2]==='suara'&&cnt(h,p[0])===0&&cnt(h,SFX_OLD)===1?[SFX_OLD,"function sfx(k){if(window.WAO&&WAO.on&&WAO.host)WAO.ev(k);"+SFX_OLD.slice(16),'suara']:p);
  for(const [a,b,name] of list){
    if(cnt(s,a)!==1)return {err:'bagian "'+name+'" di game tidak cocok'};
    s=s.split(a).join(b);
  }
  if(cnt(s,'</body>')<1)return {err:'penutup halaman tidak ditemukan'};
  const i=s.indexOf('</body>');
  return {html:s.slice(0,i)+'<script id="wao-online">\n'+wao+'\n</script>'+s.slice(i)};
}
async function loadOnline(fr){
  try{
    const [h,w]=await Promise.all([
      fetch('wano-allwa.html',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()}),
      fetch('wao-online.js',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()})]);
    const o=patchHtml(h,w);
    if(o.err)return fail('Mode online belum cocok dengan versi game ini ('+o.err+'). Kirim HTML terbaru untuk disesuaikan.');
    if(fr===FR)fr.srcdoc=o.html;
  }catch(e){fail('Gagal memuat game untuk mode online. Periksa koneksi lalu coba lagi.')}
}
function fail(msg){
  const b=ROOT&&ROOT.querySelector('.wnn');
  if(b){b.textContent='⚠️ '+msg;b.style.maxWidth='88%';b.hidden=false}
  const l=ROOT&&ROOT.querySelector('.wnl');if(l)l.hidden=true;
}

/* ---------- OFFLINE (1 perangkat) ---------- */
function open(){
  if(ROOT)return;
  const s=$('setup');if(s)s.hidden=true;
  call('mtStop');
  mkRoot(false);
  FR.src='wano-allwa.html';
}
function exit(){
  if(ONL){
    /* online: keluar lewat OGAME.exit() -> online-game.js menutup koneksi lalu memanggil og.stop() di bawah */
    if(CUR&&!CUR.over&&!confirm('Keluar dari permainan online? Temanmu akan ditinggal.'))return;
    if(window.OGAME&&window.OGAME.exit)window.OGAME.exit();
    if(ROOT||ONL)closeUI(true);                        /* jaga-jaga bila koneksi sudah putus */
    return;
  }
  closeUI(true);
}
function openOnline(){
  if(!window.OGAME||!window.OGAME.open)return;
  window.OGAME.open('wano');
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-wano]');if(!t)return;
  call('ac');
  const k=t.dataset.wano;
  if(k==='open')open();else if(k==='exit')exit();else if(k==='online')openOnline();
});

/* ---------- ONLINE ---------- */
function banner(s,host){
  const b=ROOT&&ROOT.querySelector('.wnn');if(!b)return;
  if(s==='ok'||!s){b.hidden=true;return}
  b.textContent=s==='lost'?'📡 Koneksi terputus… menunggu '+(host?'Allwa':'Wano'):'⏳ Menunggu '+(host?'Allwa terhubung…':'Wano memulai…');
  b.hidden=false;
}
addEventListener('message',e=>{
  const m=e.data;
  if(!FR||!m||m.src!=='wao'||e.source!==FR.contentWindow)return;
  if(m.k==='ready'){
    if(ONL&&CFG)try{FR.contentWindow.postMessage({src:'wao-in',ev:'start',d:CFG},'*')}catch(x){}
  }else if(m.k==='net'){
    try{window.OGX&&window.OGX.net&&window.OGX.net({e:m.ev,d:m.d})}catch(x){}
  }else if(m.k==='coarse'){
    /* hanya host yang menyimpan progres ke tabel rooms (lewat OGX.push) */
    if(!ONL||!CFG||!CFG.host||!window.OGX)return;
    const base={g:'wano',t:-1,gid:CUR&&CUR.gid,pl:(CUR&&CUR.pl)||[{},{}]};
    const s=Object.assign(base,m.st);
    CUR=Object.assign({},CUR,m.st);
    try{window.OGX.push(s,!!m.st.over)}catch(x){}
  }else if(m.k==='status'){
    banner(m.s,m.host);
  }
});

/* modul untuk online-game.js */
const og={
  /* host menekan "Mulai Main": bentuk state awal yang disimpan ke tabel rooms */
  init(pl){
    return {g:'wano',t:-1,gid:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
      stage:0,ss:0,cp:[70,116],cpY:[500,500],gate:false,liftAuto:false,wallOpen:false,sw:[false,false],ts:0,over:0,
      pl:(pl||[]).map(p=>({id:p.id,name:p.name}))};
  },
  /* kedua perangkat membuka game (juga saat masuk lagi ke ruang yang sedang berjalan) */
  show(state,seat){
    seat=seat|0;
    CUR=state||{};CFG={seat,host:seat===0,state:CUR};
    closeUI(false);                                     /* tutup versi offline bila sedang terbuka */
    const s=$('setup');if(s)s.hidden=true;
    call('mtStop');
    ONL=true;document.body.classList.add('wano-on');
    mkRoot(true);
    if(window.OGX&&window.OGX.sub)window.OGX.sub(d=>{    /* pesan dari teman -> iframe */
      if(FR&&FR.contentWindow&&d&&d.e)try{FR.contentWindow.postMessage({src:'wao-in',ev:d.e,d:d.d},'*')}catch(x){}
    });
    loadOnline(FR);                                      /* memuat game + memasang tambalan online */
  },
  /* snapshot kasar dari tabel/broadcast (progres + tanda selesai); gerakan harian lewat OGX.net */
  apply(state){CUR=Object.assign({},CUR,state||{})},
  skip(state){return state},                            /* tidak dipakai (t = -1), cukup ada */
  stop(){
    try{if(CUR&&!CUR.over&&CUR.gid)localStorage.setItem('aw_left',JSON.stringify(CUR.gid))}catch(e){}   /* keluar di tengah game: tanpa hadiah */
    closeUI(true);CUR=null;
  }
};
window.WANO={open,exit,openOnline,og,patch:patchHtml};
})();
