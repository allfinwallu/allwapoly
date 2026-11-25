/* Allwapoly - WANO & ALLWA (co-op adventure 2 pemain, 20 tahap).
   Dua cara main:
   1) OFFLINE  : 2 pemain di 1 perangkat (data-wano="open"). Koin per tahap masuk ke GCH (sistem koin Allwapoly).
   2) ONLINE   : 2 perangkat lewat OGAME.open('wano') (online-game.js). Host = Wano, teman = Allwa. Seluruh 20 tahap.
   Game ada di wano-allwa.html (iframe). Pesan iframe -> induk : {src:'wao', k:'ready'|'net'|'coarse'|'status'|'clear'}
   Pesan induk -> iframe : {src:'wao-in', ev:'start'|'in'|'snap'|'cmd', d:...}
   Perubahan v81: tahap dikunci sampai dicapai (offline & online). Teman online hanya mencatat kenaikan satu tahap dari progres sendiri. Progres tertinggi disimpan per akun:
   localStorage 'aw_wano_max:<uid>' + tabel Supabase wano_progress (lihat supabase-wano-progress.sql). Tanpa login: 'aw_wano_max:tamu'.
   Perubahan v80: (a) tambalan sfx tidak lagi bergantung pada isi fungsi, (b) pelapor "clear" disuntik di
   offline & online, (c) payStage() -> GCH.rewardRank per tahap (sekali per akun / per ruang). */
(()=>{
const $=id=>document.getElementById(id);
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
let ROOT=null,FR=null,CFG=null,CUR=null,ONL=false;
const FINAL=19;                 /* tahap ke-20 */
const PAID_KEY='aw_wano_paid';
const ON_STAGE=75,ON_MILE=100;     /* koin online per tahap: biasa 75, kelipatan 5 (tahap 5/10/15) 100 */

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
#wano .wnc{position:absolute;left:50%;bottom:calc(90px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:4;max-width:92%;padding:9px 16px;border-radius:16px;background:linear-gradient(#ffd75e,#f6b73c);color:#3b2314;border:3px solid #3b2314;box-shadow:0 5px 0 #1e0f07;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;text-align:center;pointer-events:none}
#wano .wnc[hidden]{display:none}
#wano .wne{position:absolute;inset:0;z-index:5;display:grid;place-content:center;gap:10px;padding:24px;text-align:center;background:#102018ee;color:#fff6dc;font:400 22px/1.3 'Lilita One','Fredoka',system-ui,sans-serif}
#wano .wne small{display:block;font:600 14px/1.3 'Fredoka',system-ui,sans-serif;opacity:.9}
body.wano-on #vc.fx.og{left:auto!important;bottom:auto!important;right:calc(66px + env(safe-area-inset-right,0px))!important;top:calc(8px + env(safe-area-inset-top,0px))!important;max-width:min(150px,calc(100vw - 66px - 176px))!important}
body.wano-on #vc.og .vb{justify-content:flex-end}
body.wano-on #vc.og button{padding:6px 9px;font-size:13px}
body.wano-on #vc.og .vl{max-height:16vh}
body.wano-on #ogcf{top:calc(8px + env(safe-area-inset-top,0px))!important;bottom:auto!important}
body.wano-on #ogcp{top:calc(64px + env(safe-area-inset-top,0px))!important;bottom:auto!important;height:min(40vh,300px)!important}
#wano .wnb.wnk-b{top:max(8px,env(safe-area-inset-top));left:calc(max(8px,env(safe-area-inset-left)) + 224px);font-size:15px;padding:7px 11px}
body.wano-on #wano .wnb.wnk-b{left:calc(max(8px,env(safe-area-inset-left)) + 120px);padding:7px 10px}
body.wano-on #wano .wnk-l{display:none}
#wano .wnk{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:16px;background:#0009}
#wano .wnk-c{width:min(100%,360px);max-height:100%;overflow:auto;background:linear-gradient(#fff6dc,#f9e2b0);color:#3b2314;border:3px solid #3b2314;border-radius:16px;padding:14px 16px;box-shadow:0 5px 0 #1e0f07,inset 0 0 0 2px #f6b73c;font:600 14px/1.35 'Fredoka',system-ui,sans-serif}
#wano .wnk-c h3{margin:0 0 8px;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif;text-align:center}
#wano .wnk-s{margin:0 0 8px;padding:5px 9px;border-radius:10px;font-size:13px}
#wano .wnk-s.ok{background:#d7efc9}#wano .wnk-s.no{background:#ffd9c9}
#wano .wnk-t{margin:6px 0;padding:7px 10px;border:2px solid #3b231455;border-radius:12px;opacity:.75}
#wano .wnk-t.on{opacity:1;border-color:#3b2314;background:#fff9e8}
#wano .wnk-t ul{margin:4px 0;padding-left:18px}#wano .wnk-t i{font-style:normal;font-weight:700;color:#a35a00}
#wano .wnk-t small,#wano .wnk-n{display:block;font-size:12px;opacity:.85;margin:3px 0 0}
#wano .wnk-x{display:block;margin:10px auto 0;font:400 17px 'Lilita One','Fredoka',system-ui,sans-serif;color:#3b2314;background:linear-gradient(#ffd75e,#f6b73c);border:3px solid #3b2314;border-radius:12px;padding:6px 22px;box-shadow:0 3px 0 #3b2314;cursor:pointer}
@media (min-aspect-ratio:23/20){
#wano .wnf{width:100vw}
#wano .wnb{left:calc(50% - 112px);top:max(8px,env(safe-area-inset-top))}
#wano .wnb.wno{left:calc(50% + 4px);top:max(8px,env(safe-area-inset-top))}
#wano .wnb.wnk-b{left:calc(50% + 120px);top:max(8px,env(safe-area-inset-top))}
body.wano-on #wano .wnb.wnk-b{left:calc(50% + 4px)}
body.wano-on #wano .wnk-l{display:inline}
#wano .wnn{left:50%;transform:translateX(-50%);max-width:60%;text-align:center}
}
`;
document.head.appendChild(st);

function mkRoot(onl){
  ROOT=document.createElement('div');ROOT.id='wano';
  ROOT.innerHTML='<div class="wnf"><iframe title="Wano &amp; Allwa" allow="autoplay" tabindex="0"></iframe><div class="wnl">Menyiapkan petualangan...</div>'+
    '<button class="wnb" type="button" data-wano="exit" aria-label="Kembali ke menu">🏠 Menu</button>'+
    (onl?'':'<button class="wnb wno" type="button" data-wano="online" aria-label="Main online">🌐 Online</button>')+
    '<button class="wnb wnk-b" type="button" data-wano="coin" aria-label="Info hadiah koin">🪙<span class="wnk-l"> Koin</span></button>'+
    '<div class="wnn" hidden></div><div class="wnc" hidden></div></div>';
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

/* ---------- koin: 1 pembayaran per tahap ---------- */
/* PENTING: rank -> jumlah koin ditentukan GCH.rewardRank (gacha.js). Angka di bawah hanya pemetaan awal:
   tahap biasa = rank 3, tiap kelipatan 5 = rank 2, tamat 20 tahap = rank 1. Sesuaikan setelah cek tabel hadiah di gacha.js. */
const rankFor=(s,fin)=>fin?1:((s+1)%5===0?2:3);
const paidGet=()=>{try{return JSON.parse(localStorage.getItem(PAID_KEY)||'{}')||{}}catch(e){return {}}};
const paidSet=o=>{try{localStorage.setItem(PAID_KEY,JSON.stringify(o))}catch(e){}};
function coinToast(txt){
  const b=ROOT&&ROOT.querySelector('.wnc');if(!b)return;
  b.textContent=txt;b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>{b.hidden=true},4500);
}
function payStage(s,fin){
  try{
    if(!window.GCH||!GCH.rewardRank)return;
    const online=ONL&&CFG;
    /* kunci anti-dobel: online = per ruang (gid) + tahap; offline = per tahap, sekali seumur akun/perangkat */
    const key=online?('on:'+((CUR&&CUR.gid)||'')+':'+s):('off:'+s);
    const paid=paidGet();if(paid[key])return;
    if(online){
      /* ONLINE: koin tetap per tahap (bukan tabel juara). Tahap 1-19 = 1.500 koin; tahap 20 dibayar online-game.js
         sebagai juara 1 (500) -> total 2.000 per ruang. Anti-dobel lewat kunci 'on:<ruang>:<tahap>'. */
      const g=GCH.ld&&GCH.ld();
      if(!g){coinToast('⚠️ Masuk dengan akun Google dulu agar koin tersimpan.');return}
      const n=(s+1)%5===0?ON_MILE:ON_STAGE;
      GCH.addCoins(n);
      paid[key]=1;
      const ks=Object.keys(paid).filter(k=>k.indexOf('on:')===0);          /* batasi ukuran simpanan */
      if(ks.length>300)ks.slice(0,ks.length-300).forEach(k=>{delete paid[k]});
      paidSet(paid);
      coinToast('🪙 +'+n+' koin · Tahap '+(s+1)+' selesai');
      return;
    }
    const id=('wo'+s).slice(0,24);
    const rank=rankFor(s,fin);
    const r=GCH.rewardRank({id,rank});
    if(r&&r.st==='ok'){paid[key]=1;paidSet(paid);coinToast('🪙 +'+r.n+' koin · Tahap '+(s+1)+(fin?' · TAMAT!':' selesai'))}
    else if(r&&r.st==='nologin')coinToast('⚠️ Masuk dengan akun Google dulu agar koin tersimpan.');
  }catch(e){}
}

/* ---------- pemasang tambalan (HTML dari Mable Studio tidak perlu diubah) ----------
   Tambalan online mencari potongan kode yang unik; bila game berubah dan potongan tidak cocok, mode online
   dimatikan dengan pesan jelas (offline tetap jalan). Pelapor "clear" bersifat tambahan & tidak mengubah kode game. */
const PATCHES=[
  ["j=keys[i?'ArrowUp':'KeyW']||(selected===i&&touch.jump);if(j&&!p.held)p.buffer=.14;",
   "j=keys[i?'ArrowUp':'KeyW']||(selected===i&&touch.jump);if(window.WAO&&WAO.on){const q=WAO.inp(i);l=q[0];r=q[1];j=q[2]}if(j&&!p.held)p.buffer=.14;",'tombol'],
  ["function sfx(k){",
   "function sfx(k){if(window.WAO&&WAO.on&&WAO.host)WAO.ev(k);",'suara'],
  ["if(!document.hidden&&mode==='gameplay'){acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120;if(mode!=='gameplay')break}}",
   "if(window.WAO&&WAO.on){if(!document.hidden)WAO.step(dt)}else if(!document.hidden&&mode==='gameplay'){acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120;if(mode!=='gameplay')break}}",'loop']
];
/* pelapor: memberi tahu induk tiap tahap yang BARU selesai (stage naik). Baseline diambil dulu supaya
   memuat simpanan di tahap 7 tidak dianggap menamatkan tahap 1-6. */
const REPORT="(()=>{const P=m=>{try{parent.postMessage(Object.assign({src:'wao'},m),'*')}catch(e){}};let base=-1,t0=Date.now(),fin=0;"+
"setInterval(()=>{try{const W=window.WAO;if(!(W&&W.on)&&Date.now()-t0<1500)return;"+
"const s=stage;if(typeof s!=='number')return;"+
"if(base<0){base=s;return}"+
"if(s<base){base=s;if(s<"+FINAL+")fin=0}"+
"while(base<s){P({k:'clear',st:base,final:0});base++}"+
"if(s==="+FINAL+"&&ended&&!fin){fin=1;P({k:'clear',st:"+FINAL+",final:1})}"+
"}catch(e){}},500)})();";
/* pengunci tahap: tahap n baru bisa dipilih bila pemain sudah pernah sampai di tahap n (atau lebih jauh).
   Progres tertinggi disimpan di localStorage 'aw_wano_max' (0..19). Dipakai di mode offline maupun online
   (di online, tiap perangkat mencatat tahap yang pernah ia capai di ruang itu). Fungsi ini dijalankan DI DALAM iframe. */
const LOCKFN=function(KEY){
  var mem=0,LAST=19;
  function stored(){try{var v=parseInt(localStorage.getItem(KEY),10);return v>=0&&v<=LAST?v:0}catch(e){return 0}}
  function max(){var g=stored();if(g>mem)mem=g;return mem}
  /* teman online (bukan host): hanya boleh naik SATU tahap dari progresnya sendiri. Tahap yang jauh di depan
     (mis. ikut ruang host di tahap 12) tidak dibuka; tahap baru dicatat bila memang dilewati berurutan. */
  function guest(){try{return !!(window.WAO&&window.WAO.on&&!window.WAO.host)}catch(e){return false}}
  function reach(){
    try{
      if(typeof stage==='number'&&stage>=0&&stage<=LAST&&stage>max()&&(!guest()||stage<=max()+1)){
        mem=stage;try{localStorage.setItem(KEY,String(stage))}catch(e){}
        try{parent.postMessage({src:'wao',k:'max',v:stage},'*')}catch(e){}   /* induk menyimpan ke akun */
      }
    }catch(e){}
  }
  var css=document.createElement('style');
  css.textContent='.stage-choice.wl{opacity:.55;filter:grayscale(.85)}.stage-choice.wl strong,.stage-choice.wl span{pointer-events:none}';
  document.head.appendChild(css);
  function deco(){
    var m=max(),bs=document.querySelectorAll('.stage-choice');
    for(var i=0;i<bs.length;i++){
      var b=bs[i],n=parseInt(b.dataset.stage,10);
      if(b.hidden||isNaN(n))continue;
      var lock=n>m,a=b.querySelector('strong'),c=b.querySelector('span');
      b.classList.toggle('wl',lock);
      b.setAttribute('aria-disabled',lock?'true':'false');
      if(lock){b.disabled=true;if(a)a.textContent='🔒 TAHAP '+(n+1);if(c)c.textContent='Terkunci'}
    }
    var p=document.querySelector('.stage-picker p');
    if(p)p.textContent='Tahap terbuka: '+(m+1)+' / '+(LAST+1)+'. Capai tahap berikutnya untuk membukanya. Memilih tahap mengganti progres aktif.';
  }
  var r0=window.renderStageChoices;
  if(typeof r0==='function')window.renderStageChoices=function(){reach();var o=r0.apply(this,arguments);deco();return o};
  var c0=window.chooseStage;
  if(typeof c0==='function')window.chooseStage=function(n){reach();n=Number(n);if(!(n<=max()))return;return c0.apply(this,arguments)};
  setInterval(function(){reach();deco()},400);       /* jaring pengaman bila fungsi di atas tidak bisa dibungkus */
  reach();
};
/* ---------- progres tahap per akun ---------- */
const GUEST='aw_wano_max:tamu';
const uidNow=()=>{try{const O=window.ONL;return O&&O.uid?O.uid():null}catch(e){return null}};
const lkey=id=>id?('aw_wano_max:'+id):GUEST;
const lget=k=>{try{const v=parseInt(localStorage.getItem(k),10);return v>=0&&v<=FINAL?v:0}catch(e){return 0}};
const lset=(k,v)=>{try{if(v>lget(k))localStorage.setItem(k,String(v))}catch(e){}};
const lockCode=()=>'('+LOCKFN.toString()+')('+JSON.stringify(lkey(uidNow()))+');';
/* gabungkan simpanan perangkat + tamu + server (ambil yang tertinggi), lalu tulis balik ke keduanya */
async function doSync(){
  try{
    const O=window.ONL||{},id=O.uid&&O.uid();if(!id)return;
    const k=lkey(id);let m=Math.max(lget(k),lget(GUEST));
    const sb=O.sb&&O.sb();
    if(sb){
      const q=await sb.from('wano_progress').select('max_stage').eq('user_id',id).maybeSingle();
      if(!q.error){                                   /* error (mis. tabel belum dibuat) -> pakai data perangkat saja */
        const sv=q.data?(q.data.max_stage|0):0;
        m=Math.max(m,sv);
        if(m>sv)await sb.from('wano_progress').upsert({user_id:id,max_stage:m});
      }
    }
    lset(k,m);
  }catch(e){}
}
/* jangan tahan pemuatan game lebih dari 2,5 detik bila jaringan lambat (skrip kunci membaca ulang tiap 0,4 detik) */
const syncMax=()=>Promise.race([doSync(),new Promise(r=>setTimeout(r,2500))]);
async function pushMax(v){
  try{
    v=Math.min(FINAL,Math.max(0,v|0));
    const O=window.ONL||{},id=O.uid&&O.uid(),sb=O.sb&&O.sb();if(!id||!sb)return;
    lset(lkey(id),v);
    await sb.from('wano_progress').upsert({user_id:id,max_stage:v});   /* trigger SQL menjaga agar tidak turun */
  }catch(e){}                                                          /* gagal: doSync berikutnya menyusulkan */
}
const cnt=(s,x)=>s.split(x).length-1;
function inject(s,code,id){
  const i=s.lastIndexOf('</body>');
  return s.slice(0,i)+'<script id="'+id+'">\n'+code+'\n</script>'+s.slice(i);
}
function patchHtml(h,wao){
  if(h.indexOf('id="wao-online"')>=0)return {html:h};
  let s=h;
  for(const [a,b,name] of PATCHES){
    if(cnt(s,a)!==1)return {err:'bagian "'+name+'" di game tidak cocok'};
    s=s.split(a).join(b);
  }
  if(cnt(s,'</body>')<1)return {err:'penutup halaman tidak ditemukan'};
  s=inject(s,wao,'wao-online');
  s=inject(s,REPORT,'wao-report');
  return {html:inject(s,lockCode(),'wao-lock')};
}
async function loadOnline(fr){
  try{
    await syncMax();
    const [h,w]=await Promise.all([
      fetch('wano-allwa.html',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()}),
      fetch('wao-online.js',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()})]);
    const o=patchHtml(h,w);
    if(o.err)return fail('Mode online belum cocok dengan versi game ini ('+o.err+'). Kirim HTML terbaru untuk disesuaikan.');
    if(fr===FR)fr.srcdoc=o.html;
  }catch(e){fail('Gagal memuat game untuk mode online. Periksa koneksi lalu coba lagi.')}
}
/* offline: muat apa adanya + pelapor (tanpa tambalan online) */
async function loadOffline(fr){
  try{
    await syncMax();
    const h=await fetch('wano-allwa.html',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()});
    if(fr!==FR)return;
    if(cnt(h,'</body>')<1){fr.src='wano-allwa.html';return}
    let o=h;
    if(o.indexOf('id="wao-report"')<0)o=inject(o,REPORT,'wao-report');
    if(o.indexOf('id="wao-lock"')<0)o=inject(o,lockCode(),'wao-lock');
    fr.srcdoc=o;
  }catch(e){try{if(fr===FR)fr.src='wano-allwa.html'}catch(x){}}   /* gagal: tetap main, hanya tanpa koin */
}
function fail(msg){
  const b=ROOT&&ROOT.querySelector('.wnn');
  if(b){b.textContent='⚠️ '+msg;b.style.maxWidth='88%';b.hidden=false}
  const l=ROOT&&ROOT.querySelector('.wnl');if(l)l.hidden=true;
}

/* ---------- panel info hadiah koin ---------- */
function closeCoin(){
  const d=ROOT&&ROOT.querySelector('.wnk');if(d)d.remove();
  try{FR.focus();FR.contentWindow.focus()}catch(e){}
}
function coinPanel(){
  if(!ROOT)return;
  if(ROOT.querySelector('.wnk')){closeCoin();return}
  const T=(window.GCH&&GCH.rewardTable)||[500,350,250];        /* angka offline mengikuti tabel juara di gacha.js */
  const login=!!uidNow(),d=document.createElement('div');d.className='wnk';
  d.innerHTML='<div class="wnk-c"><h3>🪙 Hadiah Koin</h3>'+
    '<p class="wnk-s '+(login?'ok':'no')+'">'+(login?'✅ Sudah masuk. Koin tersimpan ke akunmu.':'⚠️ Belum masuk. Masuk dengan akun Google dulu agar koin tersimpan.')+'</p>'+
    '<div class="wnk-t'+(ONL?'':' on')+'"><b>📱 Offline (1 perangkat)</b><ul><li>Tahap biasa: <i>+'+T[2]+'</i></li><li>Tahap 5, 10, 15: <i>+'+T[1]+'</i></li><li>Tahap 20 (tamat): <i>+'+T[0]+'</i></li></ul><small>Sekali per tahap untuk tiap akun.</small></div>'+
    '<div class="wnk-t'+(ONL?' on':'')+'"><b>🌐 Online (2 perangkat)</b><ul><li>Tahap biasa: <i>+'+ON_STAGE+'</i></li><li>Tahap 5, 10, 15: <i>+'+ON_MILE+'</i></li><li>Tahap 20 (tamat): <i>+'+T[0]+'</i></li></ul><small>Total 2.000 per ruang. Sekali per tahap per ruang; host dan teman masing-masing dapat.</small></div>'+
    '<p class="wnk-n">🔒 Tahap baru terbuka setelah kamu mencapainya.</p>'+
    '<button type="button" class="wnk-x">Tutup</button></div>';
  d.addEventListener('click',e=>{if(e.target===d||(e.target.closest&&e.target.closest('.wnk-x')))closeCoin()});
  ROOT.querySelector('.wnf').appendChild(d);
}

/* ---------- OFFLINE (1 perangkat) ---------- */
function open(){
  if(ROOT)return;
  const s=$('setup');if(s)s.hidden=true;
  call('mtStop');
  mkRoot(false);
  loadOffline(FR);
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
  if(k==='open')open();else if(k==='exit')exit();else if(k==='online')openOnline();else if(k==='coin')coinPanel();
});

/* ---------- ONLINE ---------- */
function banner(s,host){
  const b=ROOT&&ROOT.querySelector('.wnn');if(!b)return;
  if(s==='ok'||!s){b.hidden=true;return}
  b.textContent=s==='lost'?'📡 Koneksi terputus… menunggu '+(host?'Allwa':'Wano'):'⏳ Menunggu '+(host?'Allwa terhubung…':'Wano memulai…');
  b.hidden=false;
}
/* tiap tahap yang selesai: koin untuk akun di perangkat ini. Tamat tahap 20 online dibayar online-game.js (juara 1, lewat tanda over) */
function onClear(s,fin){
  if(ONL&&fin)return;
  payStage(s,fin);
}
addEventListener('message',e=>{
  const m=e.data;
  if(!FR||!m||m.src!=='wao'||e.source!==FR.contentWindow)return;
  if(m.k==='ready'){
    if(ONL&&CFG)try{FR.contentWindow.postMessage({src:'wao-in',ev:'start',d:CFG},'*')}catch(x){}
  }else if(m.k==='net'){
    try{window.OGX&&window.OGX.net&&window.OGX.net({e:m.ev,d:m.d})}catch(x){}
  }else if(m.k==='exit'){
    exit();
  }else if(m.k==='max'){
    pushMax(m.v|0);
  }else if(m.k==='clear'){
    onClear(m.st|0,!!m.final);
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
window.WANO={open,exit,openOnline,og,patch:patchHtml,pay:payStage};
})();
