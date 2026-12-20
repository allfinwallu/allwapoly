/* Allwapoly - Online Game: Ludo & Ular Tangga Nusantara (beda perangkat)
   Memakai tabel `rooms` Supabase yang SAMA dengan Monopoli (tidak perlu SQL baru).
   Jenis game disimpan di players[0].g ('ludo' | 'ut'), jadi Monopoli mengabaikan ruang ini.

   Cara kerja: pemain yang sedang GILIRAN memegang permainan (menjalankan aturan + animasi),
   lalu mengirim snapshot state:
     - lewat Realtime broadcast  -> cepat, tiap langkah bidak (pemain lain melihat gerakannya)
     - lewat tabel rooms         -> tersimpan, dipakai untuk masuk lagi / pemain yang tertinggal
   Urutan snapshot ditentukan pasangan (ep, seq); snapshot lama otomatis diabaikan.
   Pemain yang tidak aktif bisa dilewati gilirannya oleh pemain lain (ep naik 1).

   Game (ludo.js / ular.js) cukup menyediakan: init(players) show(state,seat) apply(state) skip(state) stop()
   dan memanggil OGX.push(snapshot) saat state berubah. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const GM={
  ludo:{n:'Ludo',e:'🎲',max:6,mod:()=>window.LUDO&&window.LUDO.og},
  ut:{n:'Ular Tangga Nusantara',e:'🐍',max:8,mod:()=>window.UT&&window.UT.og},
  uno:{n:'WAUNO',e:'🦅',max:8,mod:()=>window.UNO&&window.UNO.og},
  wano:{n:'Wano & Allwa',e:'🧭',max:2,mod:()=>window.WANO&&window.WANO.og},
  catur:{n:'Cawatur',e:'♟️',max:2,mod:()=>window.CATUR&&window.CATUR.og},
  cong:{n:'Congklawa',e:'🐚',max:2,mod:()=>window.CONG&&window.CONG.og},
  nadawa:{n:'Nadawa',e:'🎵',max:2,mod:()=>window.NADAWA&&window.NADAWA.og},
  blok:{n:'Blokwa Duo',e:'🧩',max:2,mod:()=>window.BLOKWA&&window.BLOKWA.og},
  bil:{n:'Walliard',e:'🎱',max:4,mod:()=>window.BIL&&window.BIL.og},
  bnt:{n:'Bentengan',e:'🏰',max:8,mod:()=>window.BNT&&window.BNT.og}};
const IDLE_MS=30000;                     /* tombol "Lewati Giliran" muncul bila tak ada gerakan selama ini */
const O=()=>window.ONL;
const rc=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<5;i++)c+=a[Math.floor(Math.random()*a.length)];return c};
let ON=null,ch=null,poll=0,skT=0,GAME='ludo',WAH=null,PICKED=0;   /* PICKED: pemain sudah memilih sendiri (buka menu online / buat / gabung) -> autoRejoin tidak boleh menimpa */   /* WAH: penerima pesan real-time (Wano & Allwa) */
const MOD=()=>ON&&GM[ON.game]&&GM[ON.game].mod();
const SB=()=>O().sb();
const CID=()=>O().cid();
const key=st=>{const c=Object.assign({},st);delete c.ep;delete c.seq;return JSON.stringify(c)};
const newer=s=>!!s&&ON&&((s.ep|0)>ON.ep||((s.ep|0)===ON.ep&&(s.seq|0)>ON.seq));

/* ---------- tampilan overlay ---------- */
function css(){if($('ogcss'))return;const s=document.createElement('style');s.id='ogcss';s.textContent=`
#og{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(ellipse at 50% 40%,#2a120acc,#000d);overflow:auto;font-family:'Fredoka','Baloo 2',Nunito,system-ui,sans-serif;font-weight:600;color:#3b2314}
#og[hidden]{display:none}
#og *{box-sizing:border-box}
#og .ogc{width:min(100%,380px);max-height:94vh;overflow:auto;background:linear-gradient(#fff6dc,#f9e2b0);border:5px solid #3b2314;border-radius:24px;box-shadow:0 8px 0 #1e0f07,0 16px 30px #000a,inset 0 0 0 3px #f6b73c;padding:16px;text-align:center}
#og h3{display:inline-block;margin:2px 0 10px;padding:4px 16px;font:400 20px 'Lilita One','Fredoka',system-ui,sans-serif;color:#fff;background:linear-gradient(#5fd068,#1f8f3a 55%,#0f5f26);border:3px solid #3b2314;border-radius:14px;text-shadow:0 2px 0 #3b2314}
#og p{margin:0 0 10px;font-size:14px;color:#5a3a1a}
#og input{display:block;width:100%;margin:0 0 8px;font:600 15px 'Fredoka',system-ui,sans-serif;color:#3b2314;background:#fffdf5;border:3px solid #3b2314;border-radius:12px;padding:8px 10px;text-align:center}
#og button{display:block;width:100%;margin:8px 0 0;font:inherit;font-weight:700;cursor:pointer;color:#fff;text-shadow:0 2px 0 #3b231488;border:3px solid #3b2314;border-radius:14px;background:linear-gradient(#ffa02e,#e8651a 55%,#c0392b);box-shadow:0 4px 0 #3b2314,inset 0 2px 0 #fff6;padding:10px 14px}
#og button:active{transform:translateY(3px);box-shadow:0 1px 0 #3b2314,inset 0 2px 0 #fff6}
#og button:disabled{opacity:.5;filter:grayscale(.5)}
#og button.sec{background:linear-gradient(#b07a45,#7a5230)}
#og .or{margin:10px 0 6px;font-size:13px;color:#7a5230}
#og .code{font:400 34px 'Lilita One','Fredoka',system-ui,sans-serif;letter-spacing:.25em;color:#c0392b;background:#fffdf5;border:3px dashed #3b2314;border-radius:12px;padding:6px 0 6px .25em;margin:4px 0 6px}
#og .oerr{margin:8px 0 0;padding:6px 8px;border-radius:10px;background:#ffe3e0;color:#b3261e;font-size:13px}
#og .pls{margin:10px 0 2px;text-align:left}
#og .pls>div{display:flex;align-items:center;gap:8px;padding:5px 8px;margin:4px 0;background:#fffdf5;border:2px solid #3b2314;border-radius:12px;font-size:14px}
#og .pls .tkb{flex:none;width:32px;height:32px;border-radius:50%;overflow:hidden;border:2px solid #3b2314;background:#eee;display:flex;align-items:center;justify-content:center}
#og .pls .tkb img{width:100%;height:100%;object-fit:cover;display:block}
#og .pls .me{cursor:pointer;outline:3px solid #f6b73c}
#ogsk{position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:99998;display:flex;align-items:center;gap:8px;background:#fff6dc;color:#3b2314;border:3px solid #3b2314;border-radius:14px;padding:6px 8px 6px 12px;box-shadow:0 6px 20px #0006;font:600 13px 'Fredoka',system-ui,sans-serif;max-width:94vw}
#ogsk[hidden]{display:none}
#ogsk button{padding:7px 10px;font:700 13px 'Fredoka',system-ui,sans-serif;white-space:nowrap;background:#e8a317;color:#1d1d1f;border:2px solid #3b2314;border-radius:10px;cursor:pointer}`;
  document.head.appendChild(s)}
function show(h){css();let e=$('og');
  if(!e){e=document.createElement('div');e.id='og';document.body.appendChild(e);e.addEventListener('click',onClick)}
  e.innerHTML='<div class="ogc">'+h+'</div>';e.hidden=false}
function hide(){const e=$('og');if(e)e.hidden=true}

/* ---------- menu: masuk / buat / gabung ---------- */
async function open(game){
  if(!GM[game])return;GAME=game;PICKED=1;
  if(window.FRD&&FRD.open)return FRD.open({game});
  if(!O()||!O().configured||!O().configured())
    return show('<h3>🌐 Main Online belum aktif</h3><p>Isi <b>supabase-config.js</b> dengan Project URL dan anon key Supabase, lalu jalankan <b>supabase-setup.sql</b>. Panduan ada di PETUNJUK-ONLINE.md.</p><button class="sec" data-g="close">OK</button>');
  try{await O().syncUser()}catch(e){return loginScreen(e&&e.message)}
  if(!O().user())return loginScreen();
  menu(game)}
function loginScreen(msg){
  show(`<h3>🔐 Masuk untuk Main Online</h3><p>Login dengan akun Google dulu supaya temanmu bisa mengenali kamu di ruang.</p>
  <button data-g="login">Masuk dengan Google</button>${msg?`<div class="oerr">${E(msg)}</div>`:''}<button class="sec" data-g="close">Batal</button>`)}
function menu(game,msg){
  GAME=game;const g=GM[game],me=O().me(),sv=LS('aw_og');
  show(`<h3>${g.e} ${E(g.n)} Online</h3><p>Main bareng teman di perangkat berbeda. Maksimal ${g.max} pemain.</p>
  <input id="ogn" maxlength="12" placeholder="Namamu" value="${E(me.name||'')}">
  <button data-g="create">➕ Buat Ruang Baru</button>
  <div class="or">atau gabung dengan kode ruang</div>
  <input id="ogc" maxlength="5" placeholder="KODE" value="${sv&&sv.game===game?E(sv.code):''}" style="text-transform:uppercase;letter-spacing:.2em">
  <button data-g="join">🚪 Gabung / Masuk Lagi</button>
  ${msg?`<div class="oerr">${E(msg)}</div>`:''}<button class="sec" data-g="close">Batal</button>`)}
function mk(){const me=O().me(),v=(($('ogn')&&$('ogn').value)||'').trim();if(v)LS('aw_oname',v);
  const o={id:me.id,name:v||me.name||'Pemain',av:me.av};if(me.ph)o.ph=me.ph;if(me.cls)o.cls=me.cls;
  if(GAME==='bil'){try{o.v=window.BIL.variant()}catch(e){}try{o.cu=window.BIL.cue();o.u=O().uid()||''}catch(e){}}   /* Walliard: aturan yang dipilih host (nine | team) */
  return o}
const getCode=()=>(($('ogc')&&$('ogc').value)||'').trim().toUpperCase();
const kindOf=r=>{const g=r&&r.players&&r.players[0]&&r.players[0].g;return g||''};

async function create(){
  try{await O().client();const me=mk();me.g=GAME;let code,err=null;
    for(let i=0;i<6;i++){code=rc();const {error}=await SB().from('rooms').insert({code,status:'lobby',players:[me],ver:0});err=error;if(!error)break;if(error.code!=='23505')break}
    if(err)return menu(GAME,'Gagal membuat ruang: '+err.message+' (sudah menjalankan supabase-setup.sql?)');
    enter(code,0,true,{ver:0,status:'lobby',players:[me]})}
  catch(e){menu(GAME,e&&e.message)}}
async function join(){
  const code=getCode();if(code.length<4)return menu(GAME,'Masukkan kode ruang.');
  try{await O().client();const me=mk(),g=GM[GAME];
    for(let i=0;i<5;i++){
      const {data,error}=await SB().from('rooms').select('*').eq('code',code).maybeSingle();
      if(error)return menu(GAME,'Gagal: '+error.message);
      if(!data)return menu(GAME,'Ruang '+code+' tidak ditemukan.');
      const kd=kindOf(data);
      if(kd!==GAME)return menu(GAME,kd&&GM[kd]?'Kode ini ruang '+GM[kd].n+', bukan '+g.n+'.':'Kode ini ruang Monopoli. Gabung lewat tombol Main Online di menu utama.');
      let pl=data.players||[];const seat=pl.findIndex(p=>p.id===me.id);
      if(seat>=0)return enter(code,seat,seat===0,data);
      if(data.status!=='lobby')return menu(GAME,'Permainan di ruang ini sudah dimulai.');
      if(pl.length>=g.max)return menu(GAME,'Ruang penuh (maks. '+g.max+' pemain).');
      const used=new Set(pl.map(p=>p.av));let a=Number.isInteger(me.av)?me.av:0;if(used.has(a)){a=0;while(used.has(a))a++}me.av=a;
      pl=[...pl,me];
      const {data:u,error:e2}=await SB().from('rooms').update({players:pl,ver:data.ver+1}).eq('code',code).eq('ver',data.ver).select();
      if(e2)return menu(GAME,'Gagal: '+e2.message);
      if(u&&u.length)return enter(code,pl.length-1,false,u[0])}
    menu(GAME,'Ruang sedang ramai, coba lagi.')}
  catch(e){menu(GAME,e&&e.message)}}

async function hostQuick(game){
  if(!GM[game])throw new Error('Game tidak dikenal');GAME=game;PICKED=1;
  await O().client();const me=mk();me.g=GAME;let code,err=null;
  for(let i=0;i<6;i++){code=rc();const {error}=await SB().from('rooms').insert({code,status:'lobby',players:[me],ver:0});err=error;if(!error)break;if(error.code!=='23505')break}
  if(err)throw err;
  enter(code,0,true,{ver:0,status:'lobby',players:[me]});return code}
async function joinQuick(game,code){
  if(!GM[game])throw new Error('Game tidak dikenal');GAME=game;PICKED=1;code=String(code||'').toUpperCase();
  await O().client();const me=mk(),g=GM[game];
  for(let i=0;i<5;i++){
    const {data,error}=await SB().from('rooms').select('*').eq('code',code).maybeSingle();
    if(error)throw error;
    if(!data)throw new Error('Ruang sudah ditutup.');
    if(kindOf(data)!==game)throw new Error('Undangan ini untuk game lain.');
    let pl=data.players||[];const seat=pl.findIndex(p=>p.id===me.id);
    if(seat>=0)return enter(code,seat,seat===0,data);
    if(data.status!=='lobby')throw new Error('Permainan di ruang ini sudah dimulai.');
    if(pl.length>=g.max)throw new Error('Ruang penuh (maks. '+g.max+' pemain).');
    const used=new Set(pl.map(p=>p.av));let a=Number.isInteger(me.av)?me.av:0;if(used.has(a)){a=0;while(used.has(a))a++}me.av=a;
    pl=[...pl,me];
    const {data:u,error:e2}=await SB().from('rooms').update({players:pl,ver:data.ver+1}).eq('code',code).eq('ver',data.ver).select();
    if(e2)throw e2;
    if(u&&u.length)return enter(code,pl.length-1,false,u[0])}
  throw new Error('Ruang sedang ramai, coba lagi.')}

/* ---------- koneksi ---------- */
function leaveNet(){
  chStop();WAH=null;
  try{if(ch&&SB())SB().removeChannel(ch)}catch(e){}ch=null;
  clearInterval(poll);poll=0;clearInterval(skT);skT=0;
  if(ON){clearTimeout(ON.tmD)}ON=null;
  const b=$('ogsk');if(b)b.hidden=true}
function enter(code,seat,host,row){
  leaveNet();
  ON={code,game:GAME,seat,host,ver:row.ver|0,players:row.players||[],started:0,ep:0,seq:0,lastJs:'',lastT:-1,act:Date.now(),pres:null,rt:0,cur:null,over:0,busyD:0,dirty:0,tmD:0};
  LS('aw_og',{code,game:GAME});
  const sbx=SB();
  ch=sbx.channel('og-'+code,{config:{presence:{key:CID()}}})
    .on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:'code=eq.'+code},p=>{
      if(p.eventType==='DELETE'){if(ON&&!ON.started){leaveNet();LS('aw_og',null);menu(GAME,'Host menutup ruang.')}return}
      onRow(p.new)})
    .on('presence',{event:'sync'},()=>{if(ON&&ON.code===code&&ch){try{ON.pres=new Set(Object.keys(ch.presenceState()))}catch(e){}}})
    .on('broadcast',{event:'gs'},m=>{const p=m&&m.payload;if(ON&&p&&p.s!==ON.seat)recv(p.st)})
    .on('broadcast',{event:'wa'},m=>{const p=m&&m.payload;if(ON&&p&&p.s!==ON.seat&&WAH){try{WAH(p.d,p.s)}catch(e){}}})   /* aliran cepat: tombol & snapshot Wano & Allwa (tidak masuk tabel) */
    .subscribe(st=>{if(ON&&ON.code===code){ON.rt=(st==='SUBSCRIBED');if(ON.rt){try{ch.track({t:Date.now()})}catch(e){}}}});
  skT=setInterval(skipCheck,1000);
  let tick=0;
  poll=setInterval(async()=>{if(document.hidden||!ON)return;tick++;
    try{
      if(!ON.rt){const {data}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();if(data)onRow(data);return}
      if(tick%7)return;                       /* realtime aktif: cek ringan tiap ~21 dtk */
      const {data:v}=await SB().from('rooms').select('ver').eq('code',ON.code).maybeSingle();
      if(v&&v.ver>ON.ver){const {data}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();if(data)onRow(data)}}
    catch(e){}},3000);
  chStart();
  if(row.status==='playing'&&row.state)begin(row);else lobby()}
function onRow(r){
  if(!ON||!r)return;
  if(Array.isArray(r.players)){ON.players=r.players;const i=r.players.findIndex(p=>p.id===CID());if(i>=0)ON.seat=i}
  if(r.ver>ON.ver)ON.ver=r.ver;
  if(!ON.started){if(r.status==='playing'&&r.state)begin(r);else lobby();return}
  if(r.state&&r.by!==ON.seat)recv(r.state)}

/* ---------- lobi ---------- */
const tk=(p,k)=>{const a=p.av!=null?p.av:k;
  if(typeof tkv==='function'){try{return tkv(a)}catch(e){}}
  return `<img src="tk${(a|0)%8}.webp" alt="">`};
function lobby(){
  if(!ON||ON.started)return;
  const g=GM[ON.game],pl=ON.players||[],me=CID();
  show(`<h3>${g.e} Ruang ${E(g.n)}</h3><p>Bagikan kode ini ke temanmu, atau undang langsung dari daftar teman:</p><div class="code">${E(ON.code)}</div>
  <button class="sec" data-g="copy" style="width:auto;display:inline-block;padding:6px 12px">📋 Salin kode</button> <button class="sec" data-g="finv" style="width:auto;display:inline-block;padding:6px 12px">👥 Undang Teman</button>
  <div class="pls">${pl.map((p,k)=>`<div><span class="tkb${p.id===me?' me':''}"${p.id===me?' data-g="av" title="Ganti gambar token"':''}>${tk(p,k)}</span><span>${E(p.name)}${k===0?' (host)':''}${p.id===me?' — kamu':''}</span></div>`).join('')}</div>
  ${lobInfo(pl)}<p style="font-size:12px;margin:6px 0 0">${pl.length}/${g.max} pemain · ketuk gambar tokenmu untuk menggantinya</p>
  ${ON.host?`<button data-g="start" ${pl.length<2?'disabled':''}>▶ Mulai Main (${pl.length} pemain)</button>`:'<p style="margin-top:10px">Menunggu host memulai permainan…</p>'}
  <button class="sec" data-g="out">Keluar Ruang</button>`)}
function lobInfo(pl){try{const m=MOD();return m&&m.info?'<p style="font-size:13px;margin:8px 0 0;line-height:1.4">'+m.info(pl)+'</p>':''}catch(e){return ''}}
async function changeAv(a){
  if(!ON||ON.started)return;
  try{for(let i=0;i<4;i++){
    const {data}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||data.status!=='lobby')return;
    const pl=(data.players||[]).slice(),ix=pl.findIndex(p=>p.id===CID());if(ix<0)return;
    if(pl.some((p,k)=>k!==ix&&p.av===a)){lobby();return}
    pl[ix]=Object.assign({},pl[ix],{av:a});
    const {data:u}=await SB().from('rooms').update({players:pl,ver:data.ver+1}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;try{localStorage.setItem('aw_oav',JSON.stringify(a))}catch(e){}lobby();return}}}
  catch(e){}}
async function startRoom(){
  if(!ON||!ON.host)return;const m=MOD();
  if(!m)return show('<h3>Game belum dimuat</h3><p>File game belum termuat. Muat ulang halaman lalu coba lagi.</p><button class="sec" data-g="out">Keluar Ruang</button>');
  try{for(let i=0;i<5;i++){
    const {data}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();if(!data)return;
    const pl=data.players||[];if(pl.length<2)return;
    const st=m.init(pl);st.ep=0;st.seq=0;
    const {data:u}=await SB().from('rooms').update({status:'playing',state:st,ver:data.ver+1,by:ON.seat}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;return begin(u[0])}}}
  catch(e){show('<h3>Gagal memulai</h3><p>'+E(e&&e.message||e)+'</p><button class="sec" data-g="out">Keluar Ruang</button>')}}
async function leaveLobby(){
  try{if(ON){const {data}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(data&&data.status==='lobby'){
      if(ON.host)await SB().from('rooms').delete().eq('code',ON.code);
      else await SB().from('rooms').update({players:(data.players||[]).filter(p=>p.id!==CID()),ver:data.ver+1}).eq('code',ON.code)}}}catch(e){}
  LS('aw_og',null);leaveNet();hide()}

/* ---------- mulai & jalan ---------- */
function begin(r){
  if(!ON||ON.started)return;const m=MOD();
  if(!m||!r.state)return;
  ON.started=1;const st=r.state;ON.ep=st.ep|0;ON.seq=st.seq|0;ON.lastT=st.t;ON.lastJs=key(st);ON.act=Date.now();
  if(st.over){ON.over=1;ON.fin=st}
  if(st.over)setTimeout(()=>payout(st),400);
  hide();OGX.on=true;OGX.seat=ON.seat;LS('aw_og',{code:ON.code,game:ON.game,playing:1});
  m.show(st,ON.seat)}

/* terima snapshot dari pemain lain (broadcast atau tabel) */
function recv(st){
  if(!ON||!ON.started||!newer(st))return;const m=MOD();if(!m)return;
  ON.ep=st.ep|0;ON.seq=st.seq|0;ON.act=Date.now();ON.lastT=st.t;ON.lastJs=key(st);
  if(st.over){ON.over=1;ON.fin=st}
  try{m.apply(st)}catch(e){try{console.warn('OG apply',e)}catch(x){}}
  if(st.over)setTimeout(()=>payout(st),1500);
  skipCheck()}

/* kirim snapshot (dipanggil game oleh pemain yang sedang giliran) */
function push(st,now){
  if(!ON||!ON.started||!st)return;
  const js=key(st);if(js===ON.lastJs)return;
  ON.lastJs=js;st.ep=ON.ep;st.seq=++ON.seq;ON.cur=st;ON.act=Date.now();
  const imp=!!now||st.t!==ON.lastT||!!st.over;ON.lastT=st.t;if(st.over){ON.over=1;ON.fin=st}
  try{if(ch&&ON.rt){const r=ch.send({type:'broadcast',event:'gs',payload:{s:ON.seat,st}});if(r&&r.catch)r.catch(()=>{})}}catch(e){}
  if(st.over)setTimeout(()=>payout(st),1500);
  clearTimeout(ON.tmD);ON.tmD=setTimeout(dbw,imp?0:300)}
async function dbw(){
  if(!ON)return;if(ON.busyD){ON.dirty=1;return}
  ON.busyD=1;const code=ON.code;let n=0;
  try{do{ON.dirty=0;if(!ON||ON.code!==code||!ON.cur)break;n++;
      const st=ON.cur,v=ON.ver+1;
      const {data,error}=await SB().from('rooms').update({state:st,ver:v,by:ON.seat,status:'playing'}).eq('code',code).lt('ver',v).select('ver');
      if(error){try{console.warn('OG db',error)}catch(e){}break}
      if(data&&data.length){ON.ver=v}
      else{ /* tabel sudah lebih baru (mis. giliranku dilewati, atau ver kami tertinggal) */
        const {data:r}=await SB().from('rooms').select('*').eq('code',code).maybeSingle();if(!r)break;
        if(r.ver>ON.ver)ON.ver=r.ver;
        if(r.state&&newer(r.state)){recv(r.state);break}
        ON.dirty=1}}
    while(ON&&ON.dirty&&n<5)}
  catch(e){}
  finally{if(ON)ON.busyD=0}}

/* ---------- hadiah koin saat game selesai ---------- */
/* mencari kursi pemenang dari snapshot (mendukung beberapa bentuk umum) */
function winSeat(st){
  const v=[st.win,st.winner,st.w,st.won,st.champ];
  for(const x of v){if(typeof x==='number'&&x>=0)return x;if(x&&typeof x==='object'&&typeof x.seat==='number')return x.seat}
  const L=st.rank||st.ranks||st.order||st.fin||st.finish;
  if(Array.isArray(L)&&L.length){const f=L[0];if(typeof f==='number')return f;if(f&&typeof f.seat==='number')return f.seat;if(f&&typeof f.k==='number')return f.k}
  return -1}
/* peringkat kursi k dari snapshot akhir: Ludo -> pl[k].rank (urutan finis); Ular Tangga -> pemenang juara 1, sisanya urut posisi petak */
function seatRank(st,k){
  try{
    const pl=st.pl||[];
    if(st.g==='ludo'){const r=pl[k]&&pl[k].rank|0;if(r>0)return r;
      const done=pl.filter(p=>(p.rank|0)>0).length;return Math.min(pl.length||1,done+1)}
    if(st.g==='ut'){const w=typeof st.win==='number'?st.win:winSeat(st);
      if(k===w)return 1;
      const me=pl[k]?pl[k].pos|0:0;
      return 1+pl.filter((p,i)=>i!==k&&(i===w||(p.pos|0)>me||((p.pos|0)===me&&i<k))).length}
    if(st.g==='bil'){if(st.v==='team'&&st.wt>=0)return (k%2)===st.wt?1:2;return st.win===k?1:2}   /* Walliard: tim pemenang sama-sama juara 1 */
    if(st.g==='catur')return st.win===k?1:2;   /* catur: pemenang juara 1, lawan juara 2, seri = keduanya juara 2 */
    if(st.g==='bnt'){const t=pl[k]?pl[k].team:-1;return t===st.wt?1:2}   /* Bentengan: tim menang = juara 1 */
    if(st.g==='wano')return 1;   /* co-op: selesai bersama = keduanya juara 1 */
    if(st.g==='blok')return (st.sc|0)>=1500?1:2;   /* Blokwa Duo (co-op): skor tim >= 1500 = keduanya juara 1 (samakan dengan BLOK_R1 di blokwa.js) */
    if(st.g==='uno'){const w=st.win,me=pl[k]?pl[k].h.length:99;if(k===w)return 1;
      return 1+pl.filter((p,i)=>i!==k&&(i===w||p.h.length<me||(p.h.length===me&&i<k))).length}
    return winSeat(st)===k?1:2}catch(e){return 2}}
function payout(st){
  try{
    if(!ON||!ON.started||ON.paid||!st||!st.over)return;
    if(!window.GCH||!GCH.rewardRank)return;
    /* keluar sengaja di tengah game: tidak dapat hadiah */
    try{if(st.gid&&JSON.parse(localStorage.getItem('aw_left')||'null')===st.gid){ON.paid=1;return}}catch(e){}
    ON.paid=1;
    const rank=seatRank(st,ON.seat);
    try{window.AWD&&AWD.rec({id:('og'+ON.code+(st.gid||'')).slice(0,24),game:st.g,rank,n:(st.pl||[]).length,online:1})}catch(e){}   /* v7.4 */
    const r=GCH.rewardRank({id:('og'+ON.code+(st.gid||'')).slice(0,24),rank});
    if(r.st==='ok')coinToast(r.n,rank===1,false,rank);
    else if(r.st==='nologin')coinToast(0,false,true)}catch(e){}}
function coinToast(n,won,nologin,rank){
  css();let b=$('ogcn');if(!b){b=document.createElement('div');b.id='ogcn';document.body.appendChild(b);
    b.style.cssText="position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:100003;max-width:92vw;padding:10px 18px;border-radius:16px;background:linear-gradient(#ffd75e,#f6b73c);color:#3b2314;border:3px solid #3b2314;box-shadow:0 5px 0 #1e0f07;font:700 15px 'Fredoka',system-ui,sans-serif;text-align:center"}
  b.textContent=nologin?'⚠️ Masuk dengan akun Google dulu agar koin hadiah tersimpan.':'🪙 +'+n+' koin · '+(rank?(rank===1?'🥇 juara 1 · hadiah utama!':(rank===2?'🥈 ':rank===3?'🥉 ':'')+'juara '+rank):(won?'hadiah kemenangan!':'hadiah ikut bermain'));
  b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>{b.hidden=true},7000)}

/* ---------- lewati giliran pemain yang tidak aktif ---------- */
function skipCheck(){
  let b=$('ogsk');
  const st=!!(ON&&ON.started&&!ON.over);
  const t=ON?ON.lastT:-1;
  if(!st||t<0||t===ON.seat){if(b)b.hidden=true;return}
  const idle=Date.now()-ON.act;if(idle<IDLE_MS){if(b)b.hidden=true;return}
  css();
  if(!b){b=document.createElement('div');b.id='ogsk';b.innerHTML='<span id="ogskt"></span><button data-k="skip">⏭ Lewati Giliran</button>';document.body.appendChild(b);b.addEventListener('click',e=>{if(e.target.closest('[data-k="skip"]'))skipTurn()})}
  const h=(ON.players||[])[t],away=!!(h&&ON.pres&&!ON.pres.has(h.id)),sec=Math.floor(idle/1000);
  $('ogskt').innerHTML=(away?'📴 <b>':'😴 <b>')+E(h?h.name:'Pemain')+'</b> '+(away?'terputus':'belum jalan')+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  b.dataset.seat=t;b.hidden=false}
async function skipTurn(){
  if(!ON||ON.skipping)return;const b=$('ogsk'),stuck=b?+b.dataset.seat:-1;if(stuck<0)return;
  const m=MOD();if(!m)return;ON.skipping=1;
  try{
    const {data}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||!data.state)return;
    if(data.state.t!==stuck){onRow(data);return}         /* sudah dilewati / giliran sudah pindah */
    const ns=m.skip(data.state);ns.ep=(data.state.ep|0)+1;ns.seq=0;
    const {data:u,error}=await SB().from('rooms').update({state:ns,ver:data.ver+1,by:ON.seat,status:'playing'}).eq('code',ON.code).eq('ver',data.ver).select();
    if(error){try{console.warn('OG skip',error)}catch(e){}return}
    if(u&&u.length){ON.ver=u[0].ver;ON.act=Date.now();ON.cur=ns;recv(ns)}
    else{const {data:r}=await SB().from('rooms').select('*').eq('code',ON.code).maybeSingle();if(r)onRow(r)}}
  catch(e){}
  finally{if(ON)ON.skipping=0;skipCheck()}}

/* ---------- keluar & masuk lagi ---------- */
function exitGame(){
  try{if(ON&&ON.fin&&!ON.paid)payout(ON.fin)}catch(e){}   /* keluar cepat setelah menang: klaim hadiah dulu (sebelumnya tertunda 1,5 dtk lalu batal) */
  const m=MOD();LS('aw_og',null);OGX.on=false;OGX.seat=-1;
  leaveNet();
  try{m&&m.stop()}catch(e){}
  hide()}
/* sudah ada ruang aktif, atau layar menu/lobi online sedang terbuka = pemain sedang memilih sendiri -> jangan ditimpa */
const busyNow=()=>{const e=$('og');return !!PICKED||!!ON||!!(e&&!e.hidden)};
async function autoRejoin(){
  const sv=LS('aw_og');if(!sv||!sv.playing||busyNow()||!O()||!O().configured||!O().configured())return;
  try{await O().syncUser();if(busyNow()||!O().user())return;
    const {data}=await SB().from('rooms').select('*').eq('code',sv.code).maybeSingle();
    if(busyNow())return;   /* selama menunggu jaringan, pemain mungkin sudah membuat/masuk ruang baru */
    if(!data||data.status!=='playing'||!data.state||data.state.over||kindOf(data)!==sv.game){LS('aw_og',null);return}
    const seat=(data.players||[]).findIndex(p=>p.id===CID());if(seat<0){LS('aw_og',null);return}
    GAME=sv.game;enter(sv.code,seat,seat===0,data)}
  catch(e){}}

/* ---------- event ---------- */
async function onClick(e){
  const o=e.target.closest('[data-g]');if(!o)return;const k=o.dataset.g;
  if(k==='close')hide();
  else if(k==='login'){try{await O().google()}catch(x){loginScreen(x&&x.message)}}
  else if(k==='create')create();
  else if(k==='join')join();
  else if(k==='start')startRoom();
  else if(k==='out')leaveLobby();
  else if(k==='finv'){if(window.FRD)FRD.open({invite:1})}
  else if(k==='copy'){try{await navigator.clipboard.writeText(ON.code);o.textContent='✅ Tersalin'}catch(x){o.textContent='Kode: '+ON.code}}
  else if(k==='av'){
    if(!ON||typeof avPick!=='function')return;
    const ix=ON.players.findIndex(p=>p.id===CID()),taken=ON.players.filter((p,i)=>i!==ix&&p.av!=null).map(p=>p.av);
    try{avPick(ix>=0&&ON.players[ix].av!=null?ON.players[ix].av:ix,taken,changeAv)}catch(x){}}}
addEventListener('beforeunload',e=>{if(ON&&ON.started&&!ON.over){e.preventDefault();e.returnValue=''}});


/* ---------- petasan: kanvas #fw (index.html) hanya ber-z-index 10 sehingga tertutup layar Ludo/Ular Tangga ---------- */
(()=>{if(document.getElementById('ogfwcss'))return;const s=document.createElement('style');s.id='ogfwcss';
  s.textContent='#fw{z-index:99980!important;pointer-events:none!important}';document.head.appendChild(s)})();

/* ---------- chat ruang (memakai tabel `chat` yang SAMA dengan Monopoli: room, seat, name, msg) ---------- */
const CH={msgs:[],ids:new Set(),unread:0,last:0,ch:null,rt:0,sent:0,poll:0,tick:0};
const SEATC=['#e53935','#1e88e5','#43a047','#f9a825','#8e24aa','#fb8c00','#00acc1','#6d4c41'];
function chCss(){if($('ogchcss'))return;const s=document.createElement('style');s.id='ogchcss';s.textContent=`
#ogcf{position:fixed;right:10px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:100001;width:48px;height:48px;padding:0;border-radius:50%;border:3px solid #3b2314;background:linear-gradient(#ffa02e,#e8651a 55%,#c0392b);box-shadow:0 4px 0 #3b2314,0 6px 14px #0006;font-size:22px;line-height:1;color:#fff;cursor:pointer}
#ogcf:active{transform:translateY(3px);box-shadow:0 1px 0 #3b2314}
#ogcb{position:absolute;top:-7px;right:-7px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:#d4163c;color:#fff;border:2px solid #fff;font:700 12px/16px system-ui,sans-serif;text-align:center}
#ogcb[hidden],#ogcp[hidden]{display:none}
#ogcp{position:fixed;right:8px;bottom:calc(68px + env(safe-area-inset-bottom,0px));z-index:100002;width:min(calc(100vw - 16px),360px);height:min(46vh,320px);display:flex;flex-direction:column;box-sizing:border-box;background:linear-gradient(#fff6dc,#f9e2b0);color:#3b2314;border:4px solid #3b2314;border-radius:18px;box-shadow:0 6px 0 #1e0f07,0 12px 26px #000a;overflow:hidden;font:600 14px 'Fredoka',system-ui,sans-serif}
#ogcp .ogh{display:flex;align-items:center;justify-content:space-between;flex:none;padding:3px 4px 3px 12px;background:#3b2314;color:#fff6dc;font-weight:700}
#ogcp .ogh button{padding:2px 10px;font:inherit;font-size:16px;background:none;border:0;color:#fff6dc;cursor:pointer}
#ogcl{flex:1;min-height:0;overflow:auto;padding:6px 10px;overscroll-behavior:contain}
#ogcl .cm{margin:3px 0;word-break:break-word}#ogcl .cm.me{text-align:right}#ogcl .ce{color:#7a5230;text-align:center;margin-top:14px;font-size:13px}
.ogav{display:inline-block;width:22px;height:22px;border-radius:50%;overflow:hidden;vertical-align:middle;border:2px solid #3b2314;background:#eee;box-sizing:border-box}.ogav img{width:100%;height:100%;object-fit:cover;display:block}
#ogcp .chq{display:flex;gap:4px;flex:none;padding:4px 8px;border-top:2px solid #3b2314;overflow-x:auto;scrollbar-width:none}#ogcp .chq::-webkit-scrollbar{display:none}
#ogcp .chq button{flex:none;padding:2px 8px;font-size:17px;line-height:1.3;background:#fffdf5;border:2px solid #3b2314;border-radius:10px;cursor:pointer}
#ogcp .chi{display:flex;gap:6px;flex:none;padding:6px 8px;border-top:2px solid #3b2314}
#ogcp .chi input{flex:1;min-width:0;font:inherit;font-size:16px;padding:6px 10px;border-radius:10px;border:3px solid #3b2314;background:#fffdf5;color:#3b2314}
#ogcp .chi button{flex:none;padding:6px 14px;font:inherit;font-weight:700;color:#fff;background:linear-gradient(#5fd068,#1f8f3a);border:3px solid #3b2314;border-radius:12px;cursor:pointer}
#ogbub{position:fixed;left:8px;right:8px;top:calc(54px + env(safe-area-inset-top,0px));z-index:100001;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
#ogbub .bb{max-width:min(78vw,300px);background:#fff6dc;color:#3b2314;border:3px solid #1f6feb;border-radius:16px 16px 16px 4px;padding:5px 11px;font:600 14px/1.3 'Fredoka',system-ui,sans-serif;box-shadow:0 4px 14px #0004;word-break:break-word;transition:opacity 1.1s ease,transform 1.1s ease;animation:ogbbin .25s ease-out}
#ogbub .bb.me{align-self:flex-end;border-radius:16px 16px 4px 16px}
#ogbub .bb.out{opacity:0;transform:translateY(-8px)}
@keyframes ogbbin{from{opacity:0;transform:scale(.85) translateY(8px)}}
/* DOCK: game (mis. Walliard) menyediakan baris sendiri -> chat tidak melayang di atas papan */
#ogcf.dk{position:relative;right:auto;bottom:auto;z-index:auto;flex:none;width:42px;height:42px;font-size:20px;box-shadow:0 3px 0 #3b2314}
#ogcp.dk{position:static;width:auto;height:min(32vh,220px);margin:0 10px 6px;z-index:auto;box-shadow:0 3px 0 #1e0f07;border-radius:14px;border-width:3px}
#ogbub.dk{position:absolute;left:0;right:0;top:0;bottom:0;z-index:5;flex-direction:row;align-items:center;justify-content:center;gap:0;padding:0 58px 0 10px}
#ogbub.dk .bb{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;padding:4px 10px;border-radius:12px}
#ogbub.dk .bb:not(:last-child){display:none}
#ogbub.dk .bb.me{align-self:center}`;document.head.appendChild(s)}
/* pindahkan tombol chat, panel chat & bubble ke dock milik game yang sedang berjalan */
function redock(){const m=MOD(),d=m&&m.dock&&m.dock();if(!d)return;
  [['ogcf',d.c],['ogcp',d.p],['ogbub',d.b]].forEach(([id,host])=>{const e=$(id);if(e&&host){if(e.parentNode!==host)host.appendChild(e);e.classList.add('dk')}})}
const chVis=()=>{const p=$('ogcp');return !!p&&!p.hidden};
const chAv=s=>{const p=ON&&(ON.players||[])[s];return p&&s>=0&&s<8?`<span class="ogav">${tk(p,s)}</span>`:''};
function chUI(){chCss();if($('ogcf'))return;
  const b=document.createElement('button');b.id='ogcf';b.type='button';b.dataset.oc='tg';b.setAttribute('aria-label','Chat');b.innerHTML='💬<span id="ogcb" hidden></span>';document.body.appendChild(b);
  const p=document.createElement('div');p.id='ogcp';p.hidden=true;
  p.innerHTML='<div class="ogh"><span>💬 Chat Ruang</span><button type="button" data-oc="tg" aria-label="Tutup chat">✕</button></div><div id="ogcl"></div><div class="chq">'+
    ['😂','😭','😜','😘','🤌🏻','✌🏻','👏','😡','💸','🔥','GG'].map(e=>`<button type="button" data-oc="q" data-e="${e}">${e}</button>`).join('')+
    '</div><div class="chi"><input id="ogci" maxlength="140" placeholder="Ketik pesan ke pemain lain…" autocomplete="off" enterkeyhint="send"><button type="button" data-oc="send">Kirim</button></div>';
  document.body.appendChild(p);redock();chDraw()}
function chDraw(){const l=$('ogcl');if(!l)return;
  l.innerHTML=CH.msgs.map(m=>`<div class="cm${ON&&m.seat===ON.seat?' me':''}">${chAv(m.seat)} <b style="color:${SEATC[m.seat]||'inherit'}">${E(m.name)}</b> ${E(m.msg)}</div>`).join('')||'<div class="ce">Belum ada pesan. Sapa temanmu!</div>';
  l.scrollTop=l.scrollHeight;const n=$('ogcb');if(n){n.hidden=!CH.unread;n.textContent=CH.unread>9?'9+':CH.unread}}
function chToggle(){const p=$('ogcp');if(!p)return;p.hidden=!p.hidden;
  if(!p.hidden){CH.unread=0;const u=$('ogbub');if(u)u.innerHTML='';chDraw();
    const i=$('ogci');if(i&&!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))try{i.focus({preventScroll:true})}catch(e){}}
  else chDraw()}
/* bubble chat: muncul di atas layar lalu memudar (saat panel chat tertutup) */
function chBub(m){let c=$('ogbub');if(!c){c=document.createElement('div');c.id='ogbub';document.body.appendChild(c);redock()}
  const col=SEATC[m.seat]||'#1f6feb',d=document.createElement('div');d.className='bb'+(ON&&m.seat===ON.seat?' me':'');d.style.borderColor=col;
  d.innerHTML=`${chAv(m.seat)} <b style="color:${col}">${E(m.name)}</b> ${E(m.msg)}`;
  c.appendChild(d);while(c.children.length>4)c.firstChild.remove();
  const life=Math.min(7000,3200+String(m.msg).length*45);
  setTimeout(()=>d.classList.add('out'),life);setTimeout(()=>d.remove(),life+1300)}
function chAdd(m,quiet){if(!m||CH.ids.has(m.id))return;CH.ids.add(m.id);CH.msgs.push(m);if(CH.msgs.length>100)CH.msgs.shift();
  if(m.id>CH.last)CH.last=m.id;
  if(!quiet&&!chVis()){if(ON&&m.seat!==ON.seat)CH.unread++;chBub(m)}
  chDraw()}
async function chStart(){
  if(!ON)return;chUI();const code=ON.code,sbx=SB();
  try{const {data,error}=await sbx.from('chat').select('*').eq('room',code).order('id',{ascending:false}).limit(60);
    if(!ON||ON.code!==code)return;
    if(error){const l=$('ogcl');if(l)l.innerHTML='<div class="ce">Chat belum aktif: jalankan SQL tabel chat di Supabase.</div>'}
    else(data||[]).reverse().forEach(m=>chAdd(m,true))}catch(e){}
  if(!ON||ON.code!==code)return;
  CH.ch=sbx.channel('ogchat-'+code).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat',filter:'room=eq.'+code},p=>chAdd(p.new)).subscribe(s=>{CH.rt=(s==='SUBSCRIBED')?1:0});
  clearInterval(CH.poll);CH.poll=setInterval(chPoll,4000)}
async function chPoll(){if(!ON||document.hidden)return;CH.tick++;if(CH.rt&&CH.tick%4)return;   /* realtime aktif: cek ringan tiap ~16 dtk */
  try{const {data}=await SB().from('chat').select('*').eq('room',ON.code).gt('id',CH.last).order('id',{ascending:true}).limit(50);(data||[]).forEach(m=>chAdd(m))}catch(e){}}
function chStop(){clearInterval(CH.poll);CH.poll=0;
  try{if(CH.ch&&SB())SB().removeChannel(CH.ch)}catch(e){}
  CH.ch=null;CH.rt=0;CH.msgs=[];CH.ids=new Set();CH.unread=0;CH.last=0;
  ['ogcf','ogcp','ogbub'].forEach(i=>{const e=$(i);if(e)e.remove()})}
async function chSend(t){t=(t||'').trim().slice(0,140);if(!t||!ON)return;const now=Date.now();if(now-CH.sent<700)return;CH.sent=now;
  const nm=((ON.players||[])[ON.seat]||{}).name||'Pemain';
  try{const {data,error}=await SB().from('chat').insert({room:ON.code,seat:ON.seat,name:nm,msg:t}).select();
    if(error){if(typeof showErr==='function')showErr('Chat: '+error.message)}else if(data&&data[0])chAdd(data[0])}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-oc]');if(!b)return;const k=b.dataset.oc;
  if(k==='tg')chToggle();
  else if(k==='send'){const i=$('ogci');if(i){chSend(i.value);i.value='';i.focus()}}
  else if(k==='q')chSend(b.dataset.e)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='ogci'){chSend(e.target.value);e.target.value=''}});

const OGX=window.OGX={on:false,seat:-1,
  mine:k=>!!(ON&&ON.started&&k===ON.seat),
  /* dipakai voice.js (bentuknya sama dengan ONL.info milik Monopoli) */
  info:()=>(ON&&ON.started)?{code:ON.code,seat:ON.seat,cid:CID(),name:((ON.players||[])[ON.seat]||{}).name}:null,
  sb:()=>SB(),
  /* Wano & Allwa: kirim/terima pesan real-time lewat channel ruang yang sama (hanya broadcast, tanpa tulis tabel) */
  net:d=>{try{if(ch&&ON&&ON.rt){const r=ch.send({type:'broadcast',event:'wa',payload:{s:ON.seat,d}});if(r&&r.catch)r.catch(()=>{})}}catch(e){}},
  sub:fn=>{WAH=typeof fn==='function'?fn:null},
  dock:()=>{try{const m=MOD();return m&&m.dock?m.dock():null}catch(e){return null}},redock,
  push,exit:exitGame};
window.OGAME={open,exit:exitGame,hostQuick,joinQuick,out:()=>leaveLobby(),menu:g=>menu(g),
  state:()=>ON?{game:ON.game,code:ON.code,started:!!ON.started,host:!!ON.host,n:(ON.players||[]).length}:null,
  start:()=>startRoom()};
setTimeout(autoRejoin,1200);
})();
