/* Allwapoly Online (Supabase). Pemain yang sedang giliran memegang permainan
   dan mengirim state tiap render; pemain lain menerima & menampilkannya. */
(()=>{
const CFG=window.AW_SUPABASE||{};
const configured=()=>/^https?:\/\//.test(CFG.url||'')&&(CFG.anonKey||'').length>30;
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
let CID=LS('aw_cid');if(!CID){CID=Math.random().toString(36).slice(2)+Date.now().toString(36);LS('aw_cid',CID)}
let sb=null,ch=null,poll=0,ON=null,tm=0,busyP=0,dirty=0,GTOK=0;
const E=s=>(typeof esc==='function'?esc(s):String(s));
const $$=id=>document.getElementById(id);

function loadLib(){return new Promise((res,rej)=>{
  if(window.supabase&&window.supabase.createClient)return res();
  const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js';
  s.onload=()=>res();s.onerror=()=>rej(new Error('Tidak bisa memuat pustaka Supabase (cek koneksi internet).'));
  document.head.appendChild(s);setTimeout(()=>rej(new Error('Waktu habis memuat Supabase.')),12000)})}
async function client(){
  if(sb)return sb;await loadLib();
  sb=window.supabase.createClient(CFG.url,CFG.anonKey,{realtime:{params:{eventsPerSecond:10}},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'aw_auth'}});
  sb.auth.onAuthStateChange((ev,ss)=>{applyUser(ss&&ss.user||null)});
  return sb}

/* ---------- akun Google (satu sesi per perangkat/browser) ---------- */
const CID_LOCAL=CID;let USER=null;
let PFOPEN=0,PFROM='';
function applyUser(u){USER=u||null;CID=USER?USER.id:CID_LOCAL;try{renderChip()}catch(e){}}
const gName=()=>{const m=(USER&&USER.user_metadata)||{};return String(m.full_name||m.name||(USER&&USER.email||'').split('@')[0]||'').trim()};
const gPic=()=>{const m=(USER&&USER.user_metadata)||{};return m.avatar_url||m.picture||''};
/* ---------- foto profil: hanya alamat Google atau bucket avatars milik project ini yang dipercaya ---------- */
const OK_H=(()=>{try{return new URL(CFG.url).host}catch(e){return ''}})();
function okPh(u){
  if(typeof u!=='string'||u.length>400||!/^https:\/\/[^\s"'<>\\`]+$/.test(u))return '';
  try{const x=new URL(u);
    if(/(^|\.)googleusercontent\.com$/.test(x.hostname))return u;
    if(OK_H&&x.host===OK_H&&x.pathname.indexOf('/storage/v1/object/public/avatars/')===0)return u}catch(e){}
  return ''}
const meta=()=>(USER&&USER.user_metadata)||{};
const pMode=()=>{const m=meta().aw_mode;return m==='custom'||m==='token'?m:'google'};
const myPh=()=>{const m=pMode();if(m==='token')return '';if(m==='custom'){const c=okPh(meta().aw_photo);if(c)return c}return okPh(gPic())};
const phSeat=k=>{const p=((ON&&ON.players)||[])[k];return p?okPh(p.ph):''};
const mkMe=(name,av)=>{const o={id:CID,name,av},p=myPh();if(p)o.ph=p;try{const c=window.GCH&&GCH.cur();if(c)o.cls=c.id}catch(e){}return o};
function renderChip(){
  const host=$$('setup');if(!host)return;let b=$$('acct');
  if(!b){b=document.createElement('button');b.id='acct';host.insertBefore(b,host.firstChild)}
  if(!USER){
    if(!configured()){b.hidden=true;return}
    b.dataset.o='glogin';b.setAttribute('aria-label','Masuk dengan Google');
    b.innerHTML='<span>👤</span><div><b>Masuk</b><small>dengan Google</small></div>';b.hidden=false;return}
  b.dataset.o='hub';b.setAttribute('aria-label','Akun saya');
  const ph=myPh();let co=0;try{co=window.GCH?GCH.coins():0}catch(e){}
  b.innerHTML=(ph?`<img src="${E(ph)}" alt="" referrerpolicy="no-referrer">`:`<span>${tkv(myAv())}</span>`)+`<div><b>${E((nm()||gName()||'Akun').slice(0,12))}</b><small class="acoin">🪙 ${co}</small></div>`;
  b.hidden=false}
/* koin di chip akun: diperbarui saat ada perubahan saldo */
function chipCoins(){try{const e=document.querySelector('#acct .acoin');if(!e||!window.GCH)return;const t='🪙 '+GCH.coins();if(e.textContent!==t)e.textContent=t}catch(x){}}
window.addEventListener('aw:coins',chipCoins);setInterval(chipCoins,2500);
async function syncUser(){await client();try{const {data}=await sb.auth.getSession();applyUser(data&&data.session&&data.session.user||null)}catch(e){applyUser(null)}return USER}
async function googleLogin(){
  try{await client();
    if(window.AWNative&&AWNative.isNative){await AWNative.googleLogin(sb);return}
    const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
    if(error)loginScreen('Gagal membuka Google: '+error.message)}
  catch(e){loginScreen(e.message)}}
async function logout(){
  try{if(ON)await ONL.leave()}catch(e){}
  try{if(window.AWNative&&AWNative.beforeLogout)await AWNative.beforeLogout()}catch(e){}
  try{if(window.AWChat&&AWChat.beforeLogout)await AWChat.beforeLogout()}catch(e){}
  try{await sb.auth.signOut()}catch(e){}
  LS('aw_room',null);applyUser(null);loginScreen()}
function loginScreen(msg){
  show(`<h3>🔐 Masuk untuk Main Online</h3><p>Login dengan akun Google. Tiap perangkat memakai akunnya sendiri, dan akun yang sama bisa masuk lagi ke ruangmu dari perangkat lain.</p>
  <button class="gbtn" data-o="glogin"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg> Masuk dengan Google</button>
  ${msg?`<div class="oerr">${E(msg)}</div>`:''}
  <button class="sec" data-o="close">Batal</button>`)}
async function openOnline(){
  try{await syncUser()}catch(e){return loginScreen(e.message)}
  if(!USER)return loginScreen();
  if(window.FRD&&FRD.open)return FRD.open({game:'mono'});
  menu()}

/* ---------- overlay ---------- */
function show(h){let e=$$('ol');if(!e){e=document.createElement('div');e.id='ol';document.body.appendChild(e)}const lb=LBF;LBF=0;chStash();e.innerHTML='<div id="oc"><img class="oclogo" alt="Allwapoly">'+h+'</div>';const lg=$$('mlogo'),im=e.querySelector('.oclogo');if(im&&lg&&lg.src)im.src=lg.src;else if(im)im.remove();e.hidden=false;CH.lb=lb;chPlace()}
function hide(){PFOPEN=0;PFROM='';GTOK++;const e=$$('ol');if(e)e.hidden=true;CH.lb=0;chPlace()}
const nm=()=>LS('aw_oname')||'';
function menu(msg){
  PFOPEN=0;PFROM='menu';
  const sv=LS('aw_room');
  const pic=myPh(),dn=nm()||gName().slice(0,12);
  show(`<h3>🌐 Main Online</h3>
  ${USER?`<div class="acc" data-o="profile" style="cursor:pointer" title="Profil & foto">${pic?`<img src="${E(pic)}" alt="" referrerpolicy="no-referrer">`:'<span>👤</span>'}<div><b>${E(gName()||'Akun Google')}</b><small>${E(USER.email||'')}</small></div><a data-o="logout">Keluar</a></div>`:''}
  <p>Main bareng teman di perangkat berbeda. Maksimal 8 pemain.</p>
  <input id="on" maxlength="12" placeholder="Namamu" value="${E(dn)}">
  <button data-o="create">➕ Buat Ruang Baru</button>
  <div class="or">atau gabung dengan kode ruang</div>
  <input id="oco" maxlength="5" placeholder="KODE" value="${sv?E(sv.code):''}" style="text-transform:uppercase;letter-spacing:.2em">
  <button data-o="join">🚪 Gabung / Masuk Lagi</button>
  ${msg?`<div class="oerr">${E(msg)}</div>`:''}
  ${gachaBtn()}
  <button class="sec" data-o="profile">👤 Profil & Foto</button>
  <button class="sec" data-o="close">Tutup</button>`)}
const getName=()=>{const v=($$('on')&&$$('on').value||'').trim();if(v)LS('aw_oname',v);return v||'Pemain'};
const getCode=()=>(($$('oco')&&$$('oco').value)||'').trim().toUpperCase();
const rc=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<5;i++)c+=a[Math.floor(Math.random()*a.length)];return c};

/* ---------- gambar token ---------- */
const myAv=()=>{const v=LS('aw_oav');return Number.isInteger(v)&&v>=0&&v<8?v:(typeof AVS!=='undefined'?AVS[0]:0)};
const freeAv=(pl,want)=>{const t=new Set((pl||[]).map(p=>p.av));if(!t.has(want))return want;let a=0;while(t.has(a))a++;return a};
const finAv=pl=>{const used=new Set(),out=[];pl.forEach(p=>{const a=p&&p.av;if(Number.isInteger(a)&&a>=0&&a<8&&!used.has(a)){used.add(a);out.push(a)}else out.push(-1)});for(let i=0;i<out.length;i++)if(out[i]<0){let a=0;while(used.has(a))a++;used.add(a);out[i]=a}return out};
const avSeat=k=>{const q=(S&&S.pl&&ON&&ON.inited&&S.pl[k])?S.pl[k].av:((ON&&ON.players&&ON.players[k])||{}).av;return q!=null?q:k};
const avTag=(p,k)=>{const a=p.av!=null?p.av:k;return p.id===CID?`<span data-o="av" class="avb" title="Ganti gambar token">${tkv(a,'',okPh(p.ph))}</span>`:tkv(a,'',okPh(p.ph))};
async function changeAv(a){
  if(!ON||ON.started||!sb)return;
  try{for(let i=0;i<4;i++){
    const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||data.status!=='lobby')return;
    const pl=(data.players||[]).slice(),ix=pl.findIndex(p=>p.id===CID);if(ix<0)return;
    if(pl.some((p,k)=>k!==ix&&p.av===a)){lobby();return}
    pl[ix]=Object.assign({},pl[ix],{av:a});
    const {data:u}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;LS('aw_oav',a);lobby();return}}}
  catch(e){}}

/* ---------- mode permainan (host memilih di lobi) ---------- */
async function setRoomMode(m){
  if(!ON||ON.started||!ON.host||!sb)return;m=m==='time'?'time':'n';
  try{for(let i=0;i<4;i++){
    const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||data.status!=='lobby')return;
    const pl=(data.players||[]).slice(),ix=pl.findIndex(p=>p.id===CID);if(ix<0)return;
    pl[ix]=Object.assign({},pl[ix],{mode:m});
    const {data:u}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;lobby();return}}}
  catch(e){}}

async function setRoomDur(v){
  if(!ON||ON.started||!ON.host||!sb)return;v=Math.round(+v);if(!(v>0))return;v=Math.min(180,Math.max(5,v));
  try{for(let i=0;i<4;i++){
    const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||data.status!=='lobby')return;
    const pl=(data.players||[]).slice(),ix=pl.findIndex(p=>p.id===CID);if(ix<0)return;
    pl[ix]=Object.assign({},pl[ix],{dur:v});
    const {data:u}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;lobby();return}}}
  catch(e){}}
const roomDur=pl=>{const d=Math.round(+(pl&&pl[0]&&pl[0].dur));return d>=5&&d<=180?d:30};

/* ---------- lobi ---------- */
function lobby(){
  if(!ON||ON.started)return;
  PFOPEN=0;LBF=1;
  const pl=ON.players||[],tk=(typeof TK!=='undefined'?TK:[]),md=(pl[0]&&pl[0].mode)==='time'?'time':'n';
  show(`<h3>🌐 Ruang Online</h3><p>Bagikan kode ini ke temanmu, atau undang langsung dari daftar teman:</p><div class="code">${ON.code}</div>
  <button class="sec" data-o="copy" style="width:auto;padding:6px 12px">📋 Salin kode</button> <button class="sec" data-o="finv" style="width:auto;padding:6px 12px">👥 Undang Teman</button>
  <div class="pls">${pl.map((p,k)=>`<div>${avTag(p,k)} ${E(p.name)}${gcl(p.cls)}${k==0?' (host)':''}${p.id===CID?' — kamu':''}</div>`).join('')}</div>
  ${ON.host?`<div class="gmo" style="display:flex;gap:6px;margin:6px 0"><button class="sec ${md=='n'?'on':''}" data-o="gmode" data-m="n" style="flex:1;${md=='n'?'outline:3px solid #d4163c':''}">🎲 Normal</button><button class="sec ${md=='time'?'on':''}" data-o="gmode" data-m="time" style="flex:1;${md=='time'?'outline:3px solid #d4163c':''}">⏱ Durasi ${roomDur(pl)} Menit</button></div>${md=='time'?`<div class="gdo" style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;align-items:center;margin:4px 0;font-size:13px"><span>Lama main (menit):</span>${[10,15,20,30,45,60,90].map(v=>`<button class="sec" data-o="gdur" data-v="${v}" style="width:auto;padding:5px 9px;${roomDur(pl)==v?'outline:3px solid #d4163c':''}">${v}</button>`).join('')}<label>Atur sendiri <input id="gdoi" type="number" min="5" max="180" step="1" inputmode="numeric" value="${roomDur(pl)}" style="width:60px;text-align:center"> menit</label></div>`:''}`:`<p>Mode: <b>${md=='time'?'⏱ Durasi '+roomDur(pl)+' Menit (aset terbanyak juara)':'🎲 Normal'}</b></p>`}
  ${ON.host?`<button data-o="start" ${pl.length<2?'disabled':''}>▶ Mulai Main (${pl.length} pemain)</button>`:'<p>Menunggu host memulai permainan…</p>'}
  <button class="sec" data-o="profile">📷 Foto & Profil</button>
  <button class="sec" data-o="out">Keluar Ruang</button>`)}

/* ---------- koneksi ---------- */
async function enter(code,seat,host,row){
  ON={code,seat,host,ver:row?row.ver:0,players:row?row.players:[],held:0,inited:0,ready:0,remote:null,started:0,applying:0,over:0};
  LS('aw_room',{code});
  ch=sb.channel('room-'+code,{config:{presence:{key:CID}}}).on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:'code=eq.'+code},p=>onRow(p.new)).on('presence',{event:'sync'},()=>{if(ON&&ON.code===code&&ch){try{ON.pres=new Set(Object.keys(ch.presenceState()))}catch(e){}}}).on('broadcast',{event:'skill'},msg=>{try{window.AWSK&&AWSK.notify(msg&&msg.payload)}catch(e){}}).on('broadcast',{event:'FREE_TRAVEL_MOVE'},msg=>onFT(msg&&msg.payload)).on('broadcast',{event:'BOT_STATUS'},msg=>{try{window.BOTAI&&BOTAI.recv(msg&&msg.payload)}catch(e){}}).subscribe(st=>{if(ON&&ON.code===code){ON.rt=(st==='SUBSCRIBED');if(st==='SUBSCRIBED'){try{ch.track({t:Date.now()})}catch(e){}}}});
  ON.sk=setInterval(skipCheck,1000);
  let tick=0;
  poll=setInterval(async()=>{if(document.hidden||!ON)return;tick++;
    try{
      if(!ON.rt){const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();if(data)onRow(data);chatPoll();return}
      if(tick%7)return; /* realtime aktif: cek ringan tiap ~21 detik */
      const {data:v}=await sb.from('rooms').select('ver').eq('code',ON.code).maybeSingle();
      if(v&&v.ver>ON.ver){const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();if(data)onRow(data)}
      chatPoll()}catch(e){}},3000);
  chatStart();
  if(row&&row.status==='lobby')setTimeout(syncPh,400);
  if(row&&row.status==='playing')startGame(row);else lobby()}
function onRow(r){
  if(!ON||!r)return;
  if(Array.isArray(r.players)){ON.players=r.players;const i=r.players.findIndex(p=>p.id===CID);if(i>=0)ON.seat=i}
  if(r.status==='playing'&&!ON.started){ON.ver=Math.max(ON.ver,r.ver);startGame(r);return}
  const newer=r.ver>ON.ver;if(newer){ON.ver=r.ver;ON.act=Date.now()}
  if(!ON.started){if(!PFOPEN)lobby();return}
  if(newer&&r.state&&r.by!==ON.seat){ON.remote=r.state;apply()}}
function startGame(r){
  ON.started=1;ON.act=Date.now();hide();ON.remote=r.state||null;LS('aw_room',{code:ON.code,playing:1});guardOn();
  const b=$$('onb');if(b){b.textContent='🌐 '+ON.code;b.hidden=false}
  const fresh=ON.host&&!r.state;
  begin(()=>{
    if(!ON)return;
    if(fresh){
      N=ON.players.length;names=ON.players.map(p=>p.name).concat(Array(8).fill('')).slice(0,8);bots=Array(8).fill(false);
      const fin=finAv(ON.players);ON.inited=1;ON.ready=1;const keepM=GMODE,keepD=TIME_MIN;GMODE=(ON.players[0]&&ON.players[0].mode)==='time'?'time':'n';TIME_MIN=roomDur(ON.players);try{start(fin,ON.players.map(p=>p&&p.cls))}finally{GMODE=keepM;TIME_MIN=keepD}}
    else{ON.ready=1;init()}})}
function init(){
  if(!ON||ON.inited||!ON.ready||!ON.remote)return;
  ON.inited=1;ON.applying=1;
  try{S=ON.remote;S.busy=0;S.rolling=0;try{window.AWSK&&AWSK.mark(S.fx)}catch(e){}ON.held=(S.t===ON.seat);N=S.pl.length;bots=Array(8).fill(false);GEN++;PC0=[];PLC='';OP=-1;
    $('tks').className=N>4?'many':'';$('tks').innerHTML=S.pl.map((p,k)=>`<div class="tkn" id="tk${k}" style="background:${PC[k]}">${tkh(k)}</div>`).join('');
    $('setup').hidden=true;$('game').hidden=false;$('hdr').hidden=false;render();auUI();bgPlay()}
  finally{ON.applying=0}
  if(S.over)over()}
function onFT(pl){
  if(!ON||!ON.inited||!pl||pl.seat===ON.seat||!S||!S.pl||!S.pl[pl.seat])return;
  S.pl[pl.seat].pos=pl.to;S.ftm={k:pl.seat,to:pl.to,id:Date.now()};
  ON.applying=1;try{render()}finally{ON.applying=0}
  try{sfx('land')}catch(e){}
  bubble({seat:pl.seat,name:S.pl[pl.seat].n,msg:'🅿️ Parkir Bebas → '+(pl.name||'')},1)}
/* ---------- jalan per kotak di perangkat lain (anti-teleportasi) ---------- */
const WK={};let wkRun=0;
const wkSnap=()=>{Object.keys(WK).forEach(k=>{const p=S&&S.pl&&S.pl[k];if(p)p.pos=WK[k].tgt;delete WK[k]})};
function walkPlan(prev){if(!S||!S.pl)return;
  if(S.t===ON.seat){wkSnap();return}
  const pp=(prev&&prev.pl)||[];
  S.pl.forEach((p,k)=>{if(S.ftm&&S.ftm.k===k&&p.pos===S.ftm.to){delete WK[k];return}const w=WK[k],to=p.pos,from=w?w.cur:(pp[k]?pp[k].pos:to);
    if(from===to){delete WK[k];return}
    const d=(to-from+40)%40;
    if(d>24||p.out||(p.jail&&to===10)){delete WK[k];return}
    WK[k]={cur:from,tgt:to};p.pos=from});
  if(Object.keys(WK).length)walk()}
async function walk(){if(wkRun)return;wkRun=1;
  try{for(;;){let any=0,far=0;
    if(ON&&S&&S.t===ON.seat){wkSnap();break}
    for(const k of Object.keys(WK)){const w=WK[k],p=S&&S.pl&&S.pl[k];if(!p){delete WK[k];continue}
      if(w.cur===w.tgt){p.pos=w.tgt;delete WK[k];continue}
      if((w.tgt-w.cur+40)%40>12)far=1;
      w.cur=(w.cur+1)%40;p.pos=w.cur;any=1}
    if(!any)break;
    if(ON)ON.applying=1;try{render()}finally{if(ON)ON.applying=0}
    try{sfx('step')}catch(e){}
    Object.keys(WK).forEach(k=>{const e=$('tk'+k);if(e){e.classList.remove('hop');void e.offsetWidth;e.classList.add('hop')}});
    await new Promise(r=>setTimeout(r,far?110:300))}}
  finally{wkRun=0;if(ON&&S&&S.pl){ON.applying=1;try{render()}finally{ON.applying=0}}}}
function apply(){
  if(!ON)return;if(!ON.inited){init();return}
  const prev=S;ON.applying=1;const wasMine=!!(prev&&prev.pl&&prev.t===ON.seat);
  try{S=ON.remote;if(S.pl)S.pl.forEach(p=>p.bot=false);ON.held=(S.t===ON.seat);walkPlan(prev);
    if(wasMine&&S.t!==ON.seat&&!S.over){GEN++;const mm=$$('m');if(mm)mm.hidden=true;bubble({seat:-1,name:'⏭',msg:'Giliranmu dilewati karena terlalu lama.'},1)}
    try{if(S.rolling&&!(prev&&prev.rolling))sfx('dice');else if(prev&&prev.rolling&&!S.rolling)sfx('land')}catch(e){}
    render();try{window.AWSK&&S.fx&&AWSK.notify(S.fx)}catch(e){}}
  finally{ON.applying=0}
  if(S.over)over()}
function over(){
  if(ON.over)return;ON.over=1;bgStop();if(typeof celebrate==='function')celebrate();
  const al=S.pl.filter(p=>!p.out);
  /* v7.2: layar podium + hadiah koin untuk SEMUA pemain (lihat GCH.podium di gacha.js) */
  if(window.GCH&&GCH.podium){GCH.podium(S).then(a=>{goHome();afterEnd(a)});return}
  /* cadangan bila gacha.js gagal dimuat */
  modal(`<h3>🎉🏆 ${E(al[0]?al[0].n:'Seseorang')} menang!</h3><p>Selamat, dia menguasai Allwapoly!</p>`,['Menu Utama']).then(()=>goHome())}
/* tujuan setelah podium: 'gacha' -> layar gacha, 'again' -> menu Main Online, selain itu tetap di Menu Pemain */
function afterEnd(a){setTimeout(()=>{try{if(a==='gacha')gachaScreen();else if(a==='again')menu()}catch(e){}},60)}

/* ---------- kirim state ---------- */
const snap=()=>JSON.parse(JSON.stringify(Object.assign({},S,{log:S.log.slice(-20)})));
let lastJs='';
async function doPush(){
  if(!ON||!S)return;if(busyP){dirty=1;return}busyP=1;
  try{do{dirty=0;if(!ON)break;const v=++ON.ver,code=ON.code,seat=ON.seat;
    const st=snap(),js=JSON.stringify(st);if(js===lastJs&&!ON.force){ON.ver--;continue}ON.force=0;lastJs=js;
    const {data:ud,error}=await sb.from('rooms').update({state:st,ver:v,by:seat,status:'playing'}).eq('code',code).lt('ver',v).select('ver');
    if(error){if(typeof showErr==='function')showErr('Online: '+error.message)}
    else if(ud&&!ud.length&&ON&&ON.code===code){ON.ver=v-1;lastJs='';dirty=0;const {data:r}=await sb.from('rooms').select('*').eq('code',code).maybeSingle();if(r)onRow(r);break}}while(dirty)}
  catch(e){if(typeof showErr==='function')showErr('Online: '+(e&&e.message||e))}
  finally{busyP=0}}
function push(){if(!tm)tm=setTimeout(()=>{tm=0;doPush()},80)}

/* ---------- chat ---------- */
const CH={msgs:[],ids:new Set(),unread:0,open:0,last:0,ch:null,sent:0};
function chatCss(){if($$('chcss'))return;const s=document.createElement('style');s.id='chcss';s.textContent=`
#cp{display:flex;flex-direction:column;box-sizing:border-box;background:var(--sf);color:var(--tx);border:1px solid var(--bd);border-radius:12px;overflow:hidden;box-shadow:0 4px 14px #0004}
#cp[hidden],#cbn[hidden]{display:none!important}
#cl{flex:1;min-height:0;overflow:auto;padding:6px 10px;font-size:14px;overscroll-behavior:contain}#cl .cm{margin:3px 0;word-break:break-word}#cl .cm.me{text-align:right}#cl .ce{color:var(--mu);text-align:center;margin-top:14px;font-size:13px}
#cp .chq{display:flex;gap:4px;flex:none;padding:4px 8px;border-top:1px solid var(--bd);overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}#cp .chq::-webkit-scrollbar{display:none}
#cp .chq button{flex:none;padding:2px 8px;background:var(--bg);color:var(--tx);border:1px solid var(--bd);font-size:17px;line-height:1.3;border-radius:10px}
#cp .chi{display:flex;gap:6px;padding:6px 8px;border-top:1px solid var(--bd);flex:none}#cp .chi input{flex:1;min-width:0;font:inherit;font-size:16px;padding:7px 10px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--tx)}
/* HP: menempel tepat di bawah papan, selebar papan, selalu terbuka */
main>#cp{width:var(--w);max-width:100%;height:clamp(210px,31vh,270px);margin:0 auto 14px}
/* desktop & iPad lebar: di samping papan, di bawah panel pemain */
@media(min-width:900px){
main.hasch{--chh:min(290px,38vh);display:grid;grid-template-columns:auto minmax(300px,1fr);grid-template-rows:minmax(0,1fr) auto;gap:0 16px;align-items:start}
main.hasch>.bw{grid-column:1;grid-row:1/3}
main.hasch>.side{grid-column:2;grid-row:1;align-self:stretch;min-height:0;max-height:calc(var(--w) + 4px - var(--chh))}
main.hasch>#cp{grid-column:2;grid-row:2;width:auto;height:var(--chh);margin:8px 0 26px}}
/* tersembunyi di luar lobi & papan (mis. menu utama) */
#cp.off{display:none!important}
/* lobi: chat jadi bagian layar lobi, di bawah kartu (kartu mengecil & bisa digulir, tidak ada yang tertutup) */
#ol{--lbh:clamp(150px,25vh,210px)}
#ol.lb{flex-direction:column;gap:10px}
#ol.lb #oc{max-height:calc(100vh - var(--lbh) - 44px);max-height:calc(100dvh - var(--lbh) - 44px);flex:0 1 auto;min-height:0}
#cp.lbm{width:100%;max-width:380px;height:var(--lbh);flex:none;margin:0}`;document.head.appendChild(s)}
function chVis(){const p=$$('cp');if(!p||p.hidden)return false;const r=p.getBoundingClientRect();return r.width>0&&r.bottom>40&&r.top<innerHeight-40}
function chStash(){const c=$$('cp'),e=$$('ol');if(c&&e&&e.contains(c)){if(document.activeElement&&c.contains(document.activeElement))CH.fc=1;c.classList.add('off');document.body.appendChild(c)}}
function chPlace(){const p=$$('cp'),g=$$('game'),o=$$('ol');if(!p)return;
  const inG=!!(g&&!g.hidden),inL=!inG&&!!CH.lb&&!!o&&!o.hidden;
  if(inG){const sd=g.querySelector('.side');if(p.parentNode!==g||(sd&&p.nextElementSibling!==sd))g.insertBefore(p,sd||null);p.classList.remove('off','lbm');g.classList.add('hasch');if(o)o.classList.remove('lb')}
  else{if(g)g.classList.remove('hasch');
    if(inL){if(p.parentNode!==o)o.appendChild(p);p.classList.remove('off');p.classList.add('lbm');o.classList.add('lb')}
    else{if(p.parentNode===o)document.body.appendChild(p);p.classList.remove('lbm');p.classList.add('off');if(o)o.classList.remove('lb')}}
  chatDraw();
  if(CH.fc&&!p.classList.contains('off')){CH.fc=0;const i=$$('ci');if(i)try{i.focus({preventScroll:true})}catch(e){}}}
let chMO=null,LBF=0;
function chatUI(){chatCss();
  if(!$$('cp')){
    const p=document.createElement('div');p.id='cp';p.hidden=true;
    p.innerHTML='<div id="cl"></div><div class="chq">'+['😂','😭','😜','😘','🤌🏻','✌🏻','👏','😡','💸','🔥','GG'].map(e=>`<button data-c="q" data-e="${e}">${e}</button>`).join('')+'</div><div class="chi"><input id="ci" maxlength="140" placeholder="Ketik pesan ke pemain lain…" autocomplete="off" enterkeyhint="send"><button data-c="send">Kirim</button></div>';
    document.body.appendChild(p)}
  $$('cp').hidden=false;chPlace();
  const g=$$('game');if(!chMO&&g&&window.MutationObserver){chMO=new MutationObserver(()=>{const p=$$('cp');if(p&&!p.hidden)chPlace()});chMO.observe(g,{attributes:true,attributeFilter:['hidden']})}}
function chatDraw(){const l=$$('cl');if(!l)return;const pc=(typeof PC!=='undefined'?PC:[]);
  l.innerHTML=CH.msgs.map(m=>`<div class="cm${ON&&m.seat===ON.seat?' me':''}">${m.seat>=0&&m.seat<8?tkv(avSeat(m.seat),'',phSeat(m.seat)):''} <b style="color:${pc[m.seat]||'inherit'}">${E(m.name)}</b> ${E(m.msg)}</div>`).join('')||'<div class="ce">Belum ada pesan. Sapa temanmu!</div>';
  l.scrollTop=l.scrollHeight;const n=$$('cbn');if(n){n.hidden=!CH.unread;n.textContent=CH.unread>9?'9+':CH.unread}}
function addMsg(m,quiet){if(!m||CH.ids.has(m.id))return;CH.ids.add(m.id);CH.msgs.push(m);if(CH.msgs.length>100)CH.msgs.shift();
  if(m.id>CH.last)CH.last=m.id;if(!quiet&&!chVis()&&ON&&m.seat!==ON.seat)CH.unread++;if(!quiet&&ON&&ON.started)bubble(m);chatDraw()}
async function chatStart(){
  chatUI();const code=ON.code;
  try{const {data,error}=await sb.from('chat').select('*').eq('room',code).order('id',{ascending:false}).limit(60);
    if(error){const l=$$('cl');if(l)l.innerHTML='<div class="ce">Chat belum aktif: jalankan SQL tabel chat di Supabase.</div>';}
    else(data||[]).reverse().forEach(m=>addMsg(m,true))}catch(e){}
  CH.ch=sb.channel('chat-'+code).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat',filter:'room=eq.'+code},p=>addMsg(p.new)).subscribe()}
async function chatPoll(){if(!ON||!sb)return;try{const {data}=await sb.from('chat').select('*').eq('room',ON.code).gt('id',CH.last).order('id',{ascending:true}).limit(50);(data||[]).forEach(m=>addMsg(m))}catch(e){}}
function chatStop(){try{CH.ch&&sb.removeChannel(CH.ch)}catch(e){}CH.ch=null;CH.msgs=[];CH.ids=new Set();CH.unread=0;CH.open=0;CH.last=0;const b=$$('cb'),p=$$('cp'),u=$$('bub'),k=$$('sk');if(b)b.hidden=true;if(p){p.hidden=true;p.classList.remove('lbm')}CH.lb=0;{const g=$$('game'),o=$$('ol');if(g)g.classList.remove('hasch');if(o)o.classList.remove('lb')}if(u)u.remove();if(k)k.hidden=true}
async function chatSend(t){t=(t||'').trim().slice(0,140);if(!t||!ON||!sb)return;const now=Date.now();if(now-CH.sent<700)return;CH.sent=now;
  const nmx=((ON.players||[])[ON.seat]||{}).name||'Pemain';
  try{const {data,error}=await sb.from('chat').insert({room:ON.code,seat:ON.seat,name:nmx,msg:t}).select();
    if(error){if(typeof showErr==='function')showErr('Chat: '+error.message)}else if(data&&data[0])addMsg(data[0])}catch(e){}}

/* ---------- bubble chat (muncul di layar lalu memudar) ---------- */
function extraCss(){if($$('excss'))return;const s=document.createElement('style');s.id='excss';s.textContent=`
html.onl,html.onl body{overscroll-behavior-y:contain}
#bub{position:fixed;left:8px;right:8px;top:calc(54px + env(safe-area-inset-top,0px));z-index:84;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
#bub .bb{max-width:min(78vw,300px);background:var(--sf);color:var(--tx);border:2px solid #1f6feb;border-radius:16px 16px 16px 4px;padding:6px 11px;font-size:14px;line-height:1.3;box-shadow:0 4px 14px #0004;word-break:break-word;opacity:1;transition:opacity 1.1s ease,transform 1.1s ease;animation:bbin .25s ease-out}
#bub .bb.me{align-self:flex-end;border-radius:16px 16px 4px 16px}
#bub .bb.out{opacity:0;transform:translateY(-8px)}
@keyframes bbin{from{opacity:0;transform:scale(.85) translateY(8px)}}
#sk{position:fixed;left:50%;transform:translateX(-50%);top:calc(50px + env(safe-area-inset-top,0px));z-index:86;display:flex;align-items:center;gap:8px;background:var(--sf);color:var(--tx);border:2px solid #e8a317;border-radius:14px;padding:6px 8px 6px 12px;box-shadow:0 6px 20px #0006;font-size:13px;max-width:94vw}
#sk[hidden]{display:none}#sk button{padding:7px 10px;font-size:13px;white-space:nowrap;background:#e8a317;color:#1d1d1f}`;document.head.appendChild(s)}
function bubble(m,force){if(chVis()&&!force)return;extraCss();
  let c=$$('bub');if(!c){c=document.createElement('div');c.id='bub';document.body.appendChild(c)}
  const pc=(typeof PC!=='undefined'?PC:[]),col=pc[m.seat]||'#1f6feb',d=document.createElement('div');
  d.className='bb'+(ON&&m.seat===ON.seat?' me':'');d.style.borderColor=col;
  d.innerHTML=`${m.seat>=0&&m.seat<8?tkv(avSeat(m.seat),'',phSeat(m.seat)):''} <b style="color:${col}">${E(m.name)}</b> ${E(m.msg)}`;
  c.appendChild(d);while(c.children.length>4)c.firstChild.remove();
  const life=Math.min(7000,3200+String(m.msg).length*45);
  setTimeout(()=>d.classList.add('out'),life);setTimeout(()=>d.remove(),life+1300)}

/* ---------- lewati giliran ---------- */
function skipCheck(){
  let b=$$('sk');
  if(!ON||!ON.started||!ON.inited||!S||!S.pl||S.over||S.t===ON.seat||(S.pl[S.t]&&S.pl[S.t].isBot)){if(b)b.hidden=true;return}
  const h=(ON.players||[])[S.t],away=!!(h&&ON.pres&&!ON.pres.has(h.id));
  const idle=Date.now()-(ON.act||Date.now()),need=20000;
  if(idle<need){if(b)b.hidden=true;return}
  extraCss();
  if(!b){b=document.createElement('div');b.id='sk';b.innerHTML='<span id="skt"></span><button data-k="skip">⏭ Lewati Giliran</button>';document.body.appendChild(b)}
  const who=S.pl[S.t]?S.pl[S.t].n:'Pemain',sec=Math.floor(idle/1000);
  $$('skt').innerHTML=(away?'📴 <b>':'😴 <b>')+E(who)+'</b> '+(away?'terputus':'belum jalan')+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  b.dataset.seat=S.t;b.hidden=false}
async function skipTurn(){
  if(!ON||!sb||ON.skipping)return;const b=$$('sk'),stuck=b?+b.dataset.seat:-1;if(stuck<0)return;
  ON.skipping=1;
  try{
    const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||!data.state)return;
    if(data.state.t!==stuck){onRow(data);return} /* sudah ada yang melewati / giliran sudah berpindah */
    const st=data.state,n=st.pl.length;let t=st.t,g=0;
    do{t=(t+1)%n;g++}while(st.pl[t].out&&g<=n);
    const who=st.pl[stuck].n;
    st.t=t;st.dbl=0;st.ph='roll';st.busy=0;st.rolling=0;
    st.log=(st.log||[]).concat('⏭ Giliran '+E(who)+' dilewati (tidak aktif)').slice(-20);
    const {data:u,error}=await sb.from('rooms').update({state:st,ver:data.ver+1,by:ON.seat,status:'playing'}).eq('code',ON.code).eq('ver',data.ver).select();
    if(error){if(typeof showErr==='function')showErr('Online: '+error.message);return}
    if(u&&u.length){ON.ver=u[0].ver;ON.act=Date.now();ON.remote=u[0].state;lastJs='';apply()}
    else{const {data:r}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();if(r)onRow(r)}
  }catch(e){if(typeof showErr==='function')showErr('Online: '+(e&&e.message||e))}
  finally{if(ON)ON.skipping=0;skipCheck()}}

/* ---------- cegah refresh / keluar tak sengaja ---------- */
const guarding=()=>!!(ON&&ON.started);
function guardOn(){extraCss();document.documentElement.classList.add('onl');
  if(!window.__awHist){window.__awHist=1;try{history.pushState({aw:1},'',location.href)}catch(e){}}}
function guardOff(){document.documentElement.classList.remove('onl')}
addEventListener('beforeunload',e=>{if(guarding()){e.preventDefault();e.returnValue=''}});
addEventListener('keydown',e=>{if(!guarding())return;const k=(e.key||'').toLowerCase();
  if(k==='f5'||((e.ctrlKey||e.metaKey)&&k==='r')){e.preventDefault();bubble({seat:-1,name:'🔒',msg:'Refresh dinonaktifkan saat main online.'},1)}},true);
addEventListener('popstate',()=>{if(!guarding())return;try{history.pushState({aw:1},'',location.href)}catch(e){}const h=$$('hm');if(h)h.hidden=false});

/* ---------- masuk lagi otomatis kalau halaman terpaksa dimuat ulang ---------- */
async function autoRejoin(){
  const sv=LS('aw_room');if(!sv||!sv.playing||!configured())return;
  try{await syncUser();if(!USER)return;
    const {data}=await sb.from('rooms').select('*').eq('code',sv.code).maybeSingle();
    if(!data||data.status!=='playing'){LS('aw_room',{code:sv.code});return}
    if(data.players&&data.players[0]&&data.players[0].g){LS('aw_room',null);return}
    const seat=(data.players||[]).findIndex(p=>p.id===CID);
    if(seat<0){LS('aw_room',null);return}
    await enter(sv.code,seat,seat===0,data)}catch(e){}}
/* kembali dari Google: selesaikan login lalu buka menu online */
const fromOAuth=/[?&]code=|access_token=|error_description=/.test(location.search+location.hash);
if(fromOAuth&&configured()){(async()=>{
  const em=(location.search+location.hash).match(/error_description=([^&]+)/);
  try{await syncUser();
    if(!USER)for(let i=0;i<15&&!USER;i++){await new Promise(r=>setTimeout(r,300));await syncUser()}
    try{history.replaceState(null,'',location.pathname)}catch(e){}
    if(USER)profile('✅ Berhasil masuk dengan Google. Pilih tampilan pemainmu, lalu mulai Main Online.');else loginScreen(em?decodeURIComponent(em[1].replace(/\+/g,' ')):'Login belum selesai, coba lagi.')}
  catch(e){loginScreen(e.message)}})()}
else setTimeout(autoRejoin,400);
if(!fromOAuth&&configured()){try{if(localStorage.getItem('aw_auth'))setTimeout(()=>{syncUser().catch(()=>{})},600)}catch(e){}}

/* aplikasi Android: login Google selesai lewat deep link */
window.addEventListener('aw:native-login',async ev=>{const er=ev.detail&&ev.detail.error;
  try{await syncUser();if(USER)profile('✅ Berhasil masuk dengan Google. Pilih tampilan pemainmu, lalu mulai Main Online.');else loginScreen(er||'Login belum selesai, coba lagi.')}catch(e){loginScreen(e.message)}});

window.ONL={
  on:()=>!!ON&&!!ON.started,
  info:()=>(ON&&ON.started)?{code:ON.code,seat:ON.seat,cid:CID,name:((ON.players||[])[ON.seat]||{}).name}:null,
  sb:()=>sb,
  hostQuick,joinQuick,out:()=>leaveLobby(),menu:m=>menu(m),
  state:()=>ON?{game:'mono',code:ON.code,started:!!ON.started,host:!!ON.host,n:(ON.players||[]).length}:null,
  start:()=>startRoom(),
  /* dipakai online-game.js (Ludo & Ular Tangga) */
  client:()=>client(),syncUser:()=>syncUser(),user:()=>USER,cid:()=>CID,configured:()=>configured(),google:()=>googleLogin(),
  me:()=>({id:CID,name:(nm()||gName()||'Pemain').slice(0,12),av:myAv(),ph:myPh(),cls:(()=>{try{const c=window.GCH&&GCH.cur();return c?c.id:undefined}catch(e){return undefined}})()}),
  uid:()=>USER?USER.id:null,
  gmeta:()=>meta().aw_g||null,
  async gsave(g){if(!sb||!USER)return false;try{const {error}=await sb.auth.updateUser({data:{aw_g:g}});return !error}catch(e){return false}},
  async gfresh(){if(!sb||!USER)return;try{const {data}=await sb.auth.getUser();if(data&&data.user)applyUser(data.user)}catch(e){}},
  ph:k=>phSeat(k),
  okPh:u=>okPh(u),
  mine:()=>!!(ON&&S&&S.pl&&S.t===ON.seat&&!(S.pl[ON.seat]&&S.pl[ON.seat].isBot)),
  raw:()=>ON,
  bcast(ev,pl){try{if(!ch||!ON||!ON.started)return;const r=ch.send({type:'broadcast',event:ev,payload:pl});if(r&&r.catch)r.catch(()=>{})}catch(e){}},
  hook(){if(!ON||!ON.inited||ON.applying||!S||!S.pl)return;const mine=window.ONL.mine(),run=!!(window.BOTAI&&BOTAI.runs());if(mine||run||ON.held)push();ON.held=mine||run},
  pushNow(){if(!ON||!ON.inited)return;clearTimeout(tm);tm=0;ON.force=1;doPush()},
  ftMove(pl){try{if(!ch||!ON||!ON.started)return;const r=ch.send({type:'broadcast',event:'FREE_TRAVEL_MOVE',payload:pl});if(r&&r.catch)r.catch(()=>{})}catch(e){}},
  skill(fx){try{if(!ch||!ON||!ON.started)return;const r=ch.send({type:'broadcast',event:'skill',payload:fx});if(r&&r.catch)r.catch(()=>{})}catch(e){}},
  /* absen: true bila pemain di kursi k sudah tidak ada di channel room (keluar / terputus) */
  absent:k=>{try{const h=ON&&(ON.players||[])[k];return !!(h&&ON.pres&&!ON.pres.has(h.id))}catch(e){return false}},
  after:a=>afterEnd(a),
  leave(){if(!ON)return;
    /* keluar sengaja sebelum game selesai: catat id pertandingan supaya hadiah koin tidak bisa diklaim (juga bila masuk lagi) */
    try{if(ON.started&&S&&S.pl&&!S.over&&S.gid)LS('aw_left',S.gid)}catch(e){}
    try{ch&&sb.removeChannel(ch)}catch(e){}ch=null;chatStop();lastJs='';clearInterval(poll);poll=0;clearTimeout(tm);tm=0;try{clearInterval(ON.sk)}catch(e){}ON=null;guardOff();const sv=LS('aw_room');if(sv&&sv.playing)LS('aw_room',{code:sv.code});const b=$$('onb');if(b)b.hidden=true}
};

/* ---------- menu akun: profil + foto sendiri ---------- */
const avImg=u=>`<img src="${E(u)}" alt="" referrerpolicy="no-referrer">`;
function profile(msg){
  if(!USER)return loginScreen();
  PFOPEN=1;
  const m=pMode(),g=okPh(gPic()),c=okPh(meta().aw_photo),cur=myPh(),inRoom=!!(ON&&!ON.started);
  const eff=m==='token'?'token':(m==='custom'&&c)?'custom':(g?'google':'token');
  const big=cur?`<img class="pfbig" src="${E(cur)}" alt="" referrerpolicy="no-referrer">`:`<div class="pfbig tk">${tkv(myAv())}</div>`;
  const opt=(k,dis,ic,lb)=>`<button data-o="pm" data-m="${k}" class="${eff===k?'on':''}" ${dis?'disabled':''}>${ic}<span>${lb}</span></button>`;
  const ok=msg&&/^✅/.test(msg);
  show(`<h3>👤 Akun Saya</h3>
  <div class="pfhead">${big}<b>${E(gName()||'Akun Google')}</b><small>${E(USER.email||'')}</small></div>
  <div class="pfl">Tampilan pemain di game</div>
  <div class="pfopt">${opt('google',!g,g?avImg(g):'<div class="ph0">👤</div>','Foto Google')}${opt('custom',!c,c?avImg(c):'<div class="ph0">📷</div>','Foto Saya')}${opt('token',0,tkv(myAv()),'Token')}</div>
  <input type="file" id="pfile" accept="image/*" hidden>
  <button data-o="pup">📷 ${c?'Ganti':'Unggah'} Foto Sendiri</button>
  ${c?'<button class="pfdel" data-o="pdel">🗑 Hapus foto saya</button>':''}
  <p style="font-size:12px;margin:8px 0 2px">Foto ini terlihat oleh pemain lain di ruangmu.</p>
  ${msg?`<div class="oerr"${ok?' style="color:#2d8a4e"':''}>${E(msg)}</div>`:''}
  ${window.FRD&&FRD.mini?FRD.mini():''}<button data-o="ffr">👥 Kelola Teman</button>
  ${inRoom?'':'<button data-o="goonline">🌐 Main Online</button>'}
  <button class="sec" data-o="pback">${inRoom?'Kembali ke Ruang':'Tutup'}</button>
  <button class="pfdel" data-o="logout">Keluar dari akun</button>`)}
/* ---------- menu akun (hub): foto, username, koin, gacha, kelas, keluar ---------- */
function hub(msg){
  if(!USER)return loginScreen();
  PFOPEN=0;PFROM='hub';
  const cur=myPh();let co=0,c=null;try{if(window.GCH){co=GCH.coins();c=GCH.cur()}}catch(e){}
  const big=cur?`<img class="pfbig" src="${E(cur)}" alt="" referrerpolicy="no-referrer">`:`<div class="pfbig tk">${tkv(myAv())}</div>`;
  const ok=msg&&/^✅/.test(msg);
  show(`<h3>👤 Akun Saya</h3>
  <div class="pfhead">${big}<b>${E(gName()||'Akun Google')}</b><small>${E(USER.email||'')}</small></div>
  <div><span class="gcoin">🪙 ${co} koin</span></div>
  <div class="pfl">Username pemain</div>
  <input id="hn" maxlength="12" placeholder="Username" value="${E(nm()||gName().slice(0,12))}">
  <button data-o="hname">💾 Simpan Username</button>
  <button data-o="profile">📷 Edit Foto Profil</button>
  ${window.FRD&&FRD.mini?FRD.mini():''}<button data-o="ffr">👥 Kelola Teman</button>
  ${gachaBtn()}
  ${c?`<button class="gachab" data-o="gcol">🎭 Pilih Kelas<small>Dipakai: ${c.e} ${E(c.n)}</small></button>`:''}
  ${msg?`<div class="oerr"${ok?' style="color:#2d8a4e"':''}>${E(msg)}</div>`:''}
  <button class="sec" data-o="close">Tutup</button>
  <button class="pfdel" data-o="logout">Keluar dari akun</button>`)}
function saveName(){
  const v=(($$('hn')&&$$('hn').value)||'').trim().slice(0,12);
  if(!v)return hub('Username tidak boleh kosong.');
  LS('aw_oname',v);try{renderChip()}catch(e){}hub('✅ Username disimpan.')}
function pBack(){if(ON&&!ON.started){PFOPEN=0;lobby()}else if(PFROM==='menu')menu();else if(PFROM==='hub')hub();else hide()}
/* mengirim foto terbaru ke baris ruang (hanya saat masih di lobi) */
async function syncPh(){
  if(!ON||ON.started||!sb||!USER)return;
  try{for(let i=0;i<4;i++){
    const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(!data||data.status!=='lobby')return;
    const pl=(data.players||[]).slice(),ix=pl.findIndex(p=>p.id===CID);if(ix<0)return;
    const ph=myPh();if((pl[ix].ph||'')===ph)return;
    const np=Object.assign({},pl[ix]);if(ph)np.ph=ph;else delete np.ph;pl[ix]=np;
    const {data:u}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;if(!PFOPEN)lobby();return}}}
  catch(e){}}
async function setMode(m){
  if(!USER||!sb)return;
  try{const {data,error}=await sb.auth.updateUser({data:{aw_mode:m}});
    if(error)throw error;applyUser(data.user);await syncPh();profile()}
  catch(e){profile('Gagal menyimpan: '+(e&&e.message||e))}}
async function delPhoto(){
  if(!USER||!sb)return;
  try{try{await sb.storage.from('avatars').remove([USER.id+'/foto.jpg'])}catch(e){}
    const {data,error}=await sb.auth.updateUser({data:{aw_photo:null,aw_mode:'google'}});
    if(error)throw error;applyUser(data.user);await syncPh();profile('✅ Foto dihapus.')}
  catch(e){profile('Gagal menghapus: '+(e&&e.message||e))}}

/* pemotong foto: geser + zoom, hasil 160x160 JPEG */
let CROP=null,DRAG=null;
function loadImg(f){return new Promise((res,rej)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>res({img:i,url:u});i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('x'))};i.src=u})}
function cropClose(){if(CROP&&CROP.url){try{URL.revokeObjectURL(CROP.url)}catch(e){}}CROP=null}
async function openCrop(f){
  if(!USER)return loginScreen();
  if(!/^image\//.test(f.type||''))return profile('File harus berupa gambar (JPG, PNG, atau WebP).');
  if(f.size>15*1024*1024)return profile('Gambar terlalu besar (maks. 15 MB).');
  let r;try{r=await loadImg(f)}catch(e){return profile('Gambar tidak bisa dibaca. Coba foto lain (JPG/PNG).')}
  cropClose();
  const w=r.img.naturalWidth||r.img.width,h=r.img.naturalHeight||r.img.height;
  if(!w||!h){try{URL.revokeObjectURL(r.url)}catch(e){}return profile('Gambar tidak valid.')}
  CROP={img:r.img,url:r.url,w,h,z:1,x:0,y:0};cropScreen()}
function cropScreen(msg){
  PFOPEN=1;
  show(`<h3>📷 Atur Foto</h3><p>Geser foto untuk memposisikan, lalu atur zoom dengan slider.</p>
  <canvas id="cv" width="240" height="240"></canvas>
  <input type="range" id="cz" min="1" max="3" step="0.01" value="${CROP?CROP.z:1}" aria-label="Zoom">
  ${msg?`<div class="oerr">${E(msg)}</div>`:''}
  <button data-o="csave">✅ Simpan & Pakai</button>
  <button class="sec" data-o="ccancel">Batal</button>`);
  cropDraw()}
function cropRender(c,size){
  const g=c.getContext('2d'),k=size/240,sc=Math.max(240/CROP.w,240/CROP.h)*CROP.z,dw=CROP.w*sc,dh=CROP.h*sc;
  g.fillStyle='#222';g.fillRect(0,0,size,size);
  g.drawImage(CROP.img,size/2+(CROP.x-dw/2)*k,size/2+(CROP.y-dh/2)*k,dw*k,dh*k)}
function cropDraw(){
  const c=$$('cv');if(!c||!CROP)return;
  const sc=Math.max(240/CROP.w,240/CROP.h)*CROP.z,mx=Math.max(0,(CROP.w*sc-240)/2),my=Math.max(0,(CROP.h*sc-240)/2);
  CROP.x=Math.min(mx,Math.max(-mx,CROP.x));CROP.y=Math.min(my,Math.max(-my,CROP.y));cropRender(c,240)}
async function cropSave(){
  if(!CROP||CROP.busy||!USER)return;CROP.busy=1;
  const bt=document.querySelector('[data-o="csave"]');if(bt){bt.disabled=true;bt.textContent='Mengunggah…'}
  try{await client();
    const out=document.createElement('canvas');out.width=out.height=160;cropRender(out,160);
    const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.85));
    if(!blob)throw new Error('Gagal memproses gambar.');
    const path=USER.id+'/foto.jpg';
    const {error}=await sb.storage.from('avatars').upload(path,blob,{upsert:true,contentType:'image/jpeg',cacheControl:'3600'});
    if(error)throw error;
    const {data:pu}=sb.storage.from('avatars').getPublicUrl(path);
    const url=pu.publicUrl+'?v='+Date.now();
    if(!okPh(url))throw new Error('Alamat foto tidak valid.');
    const {data:ud,error:e2}=await sb.auth.updateUser({data:{aw_photo:url,aw_mode:'custom'}});
    if(e2)throw e2;
    applyUser(ud.user);cropClose();await syncPh();profile('✅ Foto tersimpan dan dipakai.')}
  catch(e){
    const raw=String(e&&e.message||e);if(CROP)CROP.busy=0;
    cropScreen(/bucket|not found|row-level|policy|security/i.test(raw)?'Penyimpanan foto belum disiapkan di Supabase. Jalankan supabase-avatar.sql di SQL Editor, lalu coba lagi.':'Gagal mengunggah: '+raw)}}
document.addEventListener('pointerdown',e=>{
  const c=e.target&&e.target.closest&&e.target.closest('#cv');if(!c||!CROP)return;
  DRAG={x:e.clientX,y:e.clientY,ox:CROP.x,oy:CROP.y};try{c.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!DRAG||!CROP)return;CROP.x=DRAG.ox+(e.clientX-DRAG.x);CROP.y=DRAG.oy+(e.clientY-DRAG.y);cropDraw()});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{DRAG=null}));
document.addEventListener('input',e=>{if(e.target&&e.target.id==='cz'&&CROP){CROP.z=+e.target.value||1;cropDraw()}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='gdoi'){setRoomDur(e.target.value);return}if(e.target&&e.target.id==='pfile'){const f=e.target.files&&e.target.files[0];if(f)openCrop(f)}});


/* ---------- gacha kelas ---------- */
const Gm=n=>typeof m==='function'?m(n):n;
const gp=p=>(p<1?Math.round(p*100)/100:Math.round(p*10)/10)+'%';
const gcl=id=>{const c=window.GCH&&GCH.get(id);return c?` <small class="gch">${c.e} ${E(c.n)}</small>`:''};
function gachaBtn(){
  if(!USER||!window.GCH)return '';
  try{const c=GCH.cur();if(!c)return '';
    return `<button class="gachab" data-o="gacha">🎰 Gacha Kelas<small>${c.e} ${E(c.n)} · 🪙${GCH.coins()} koin</small></button>`}catch(e){return ''}}
const GORD=['common','uncommon','rare','legend','supreme','divine'];
const gart=id=>window.GART?GART.svg(id):'';
const gRM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
function gFlash(){const f=document.createElement('div');f.className='gflash';document.body.appendChild(f);setTimeout(()=>f.remove(),1100)}
function gConfetti(n){
  const l=document.createElement('div');l.className='gconf';
  const cols=(n||70)>=160?['#ff5ea8','#ffd34d','#5dffb0','#4ab3ff','#b06bff','#ffffff']:['#ffd34d','#f4a300','#fff3b0','#e8651a','#ffffff','#ffe27a'];let h='';
  for(let i=0;i<(n||70);i++){const w=6+Math.random()*7;
    h+=`<i style="left:${(Math.random()*100).toFixed(1)}%;--w:${w.toFixed(1)}px;--h:${(w*1.6).toFixed(1)}px;--c:${cols[i%cols.length]};--t:${(2.2+Math.random()*1.8).toFixed(2)}s;--d:${(Math.random()*.6).toFixed(2)}s;--dx:${Math.round(Math.random()*160-80)}px;--r:${Math.round(Math.random()*900-450)}deg"></i>`}
  l.innerHTML=h;document.body.appendChild(l);setTimeout(()=>l.remove(),4800)}
/* kartu kolektor: punggung dulu, lalu flip menampilkan bingkai + karakter */
function gCard(r,i,big){
  const c=r.c,t=GCH.T[c.t];
  const art=gart(c.id)||`<span style="font-size:48px">${c.e}</span>`;
  const sp=(c.t==='legend'||c.t==='supreme'||c.t==='divine')?'<span class="gsp"></span>'.repeat(4):'';
  const bd=r.isNew?'<em class="gbadge">BARU!</em>':(r.refund?`<em class="gbadge dup">+${r.refund}🪙</em>`:'');
  return `<div class="gc${big?' big':''} t-${c.t}" data-t="${c.t}" style="--dl:${(i*0.07).toFixed(2)}s"><div class="gflipper">`+
  `<div class="gface gback"><span class="gq">?</span></div>`+
  `<div class="gface gfront"><div class="gframe"><u></u><u></u><u></u><u></u><div class="gin"><span class="gtag">${t.n}</span><div class="gart">${art}</div><div class="gplate"><b${c.n.length>11?' class="gl"':''}>${E(c.n)}</b><small>Uang awal ${Gm(c.cash)}</small></div></div><div class="gshine"></div>${sp}</div>${bd}</div></div></div>`}
function gachaScreen(msg){
  if(!USER||!window.GCH)return loginScreen();
  GTOK++;PFOPEN=0;GCH.sync();
  const g=GCH.ld(),cur=GCH.cur(),co=g.coins,t=GCH.T[cur.t];
  show(`<h3>🎰 Gacha Kelas</h3>
  <div><span class="gcoin">🪙 ${co} koin</span></div>
  <div class="gcur" style="--tc:${t.c}"><span class="gmini">${gart(cur.id)||cur.e}</span><div><b>${E(cur.n)}</b><small>${t.n} · Uang awal ${Gm(cur.cash)}<br>Harga & sewa ×${GCH.fx(GCH.pf(cur))}</small>${GCH.skillHtml(cur,true)}</div></div>
  <p class="gtip">Koin didapat dari menang atau ikut bermain melawan bot, dan dari mode online. Makin tinggi kelas, harga beli, sewa & biaya bangun yang kamu bayar ikut naik supaya tetap adil.</p>
  <button data-o="gp1" ${co<GCH.cost.one?'disabled':''}>🎰 Tarik 1× · 🪙${GCH.cost.one}</button>
  <button data-o="gp10" ${co<GCH.cost.ten?'disabled':''}>🎰 Tarik 10× · 🪙${GCH.cost.ten}</button>
  <p class="gpity">Rare+ pasti dalam ${GCH.pity.rare-g.pr} tarikan · Legend pasti dalam ${GCH.pity.legend-g.pl} tarikan · Supreme & Divine tanpa pity</p>
  ${msg?`<div class="oerr">${E(msg)}</div>`:''}
  <button class="sec" data-o="gcol">📖 Koleksi & Peluang</button>
  <button class="sec" data-o="gback">Kembali</button>`)}
function gachaPull(n){
  if(!USER||!window.GCH)return loginScreen();
  const r=GCH.pull(n);if(r.err)return gachaScreen(r.err);
  const tok=++GTOK;
  const bi=Math.max(...r.res.map(x=>GORD.indexOf(x.c.t)));   /* tingkat terbaik menentukan warna peti */
  let burst='';for(let i=0;i<14;i++){const a=i*Math.PI*2/14,d=90+(i%3)*22;burst+=`<span style="--i:${i};--x:${Math.round(Math.cos(a)*d)}px;--y:${Math.round(Math.sin(a)*d-40)}px"></span>`}
  show(`<h3>🎰 Gacha Kelas</h3><div class="gstage s-wood" id="gst"><div class="gglow"></div><div class="grays"></div><div class="gchest">${window.GART?GART.chest():'<div class="gbox">🎁</div>'}</div><div class="gburst">${burst}</div></div><p class="gsay" id="gsay">Peti diguncang…</p><button class="sec" id="gskip">Lewati ⏭</button>`);
  const st=$$('gst'),say=$$('gsay'),rm=gRM(),step=rm?200:480,T=[];let done=0;
  const go=()=>{if(done||tok!==GTOK)return;done=1;T.forEach(clearTimeout);gachaResult(r)};
  const at=(ms,f)=>T.push(setTimeout(()=>{if(tok===GTOK&&!done)f()},ms));
  const sk=$$('gskip');if(sk)sk.onclick=go;
  try{sfx('dice')}catch(e){}
  const say_=['Peti mulai bergetar…','Ada cahaya hijau…','Cahaya biru menyala!','Cahaya EMAS?!','Cahaya MERAH… SUPREME?!','Cahaya PELANGI… DIVINE?!?!'];
  for(let k=0;k<=bi;k++)at(450+k*step,()=>{st.className='gstage s-'+GORD[k]+' shake'+Math.min(k+1,4);say.textContent=say_[k]});
  const tOpen=450+(bi+1)*step+300;
  at(tOpen,()=>{st.classList.add('open');say.textContent=bi===5?'DIVINE GODLY!!!!!':bi===4?'SUPREME!!!':bi===3?'LEGEND!!':'Terbuka!';
    try{sfx(bi>=3?'buy':'coin')}catch(e){}
    if(bi>=3){gFlash();gConfetti(bi===5?180:bi===4?90:50)}});
  at(tOpen+(rm?250:1000),go)}
function gachaResult(r){
  const idx=x=>GCH.CL.indexOf(x.c);
  const best=r.res.reduce((a,x)=>idx(x)>idx(a)?x:a,r.res[0]),tier=best.c.t,one=r.res.length===1;
  const tok=GTOK;
  const cur=GCH.cur(),can=best.c.id!==cur.id&&GCH.CL.indexOf(best.c)>GCH.CL.indexOf(cur);
  show(`<h3${tier==='divine'?' class="gtitle-divine"':tier==='supreme'?' class="gtitle-supreme"':tier==='legend'?' class="gtitle-legend"':''}>${tier==='divine'?'🌐 DIVINE GODLY! 🌐':tier==='supreme'?'👑 SUPREME! 👑':tier==='legend'?'🌟 LEGEND! 🌟':'🎉 Hasil Gacha'}</h3>
  <div class="ggrid${one?' one':''}">${r.res.map((x,i)=>gCard(x,i,one)).join('')}</div>
  <div class="gsk2">${one?'':`<small>Kelas terbaik: <b>${best.c.e} ${E(best.c.n)}</b></small>`}${GCH.skillHtml(best.c,true)}</div>
  <p class="gtip">${one?'Ketuk kartu untuk membalik. ':''}${r.back?`Kelas ganda dikembalikan jadi 🪙${r.back}. `:''}Sisa 🪙${GCH.coins()} koin</p>
  ${can?`<button data-o="geq" data-id="${best.c.id}" data-f="r">👑 Pakai ${E(best.c.n)}</button>`:''}
  <button data-o="gacha">🎰 Tarik Lagi</button>
  <button class="sec" data-o="gback">Kembali</button>`);
  /* kartu terbalik satu per satu; ketuk kartu = balik sekarang */
  const rm=gRM(),base=rm?60:((tier==='legend'||tier==='supreme'||tier==='divine')&&one?900:550),gap=one?0:(rm?40:230);let fl=0;
  const flip=el=>{if(tok!==GTOK||el.classList.contains('flip'))return;el.classList.add('flip');
    const t=el.dataset.t;
    if(t==='legend'||t==='supreme'||t==='divine'){try{sfx('buy')}catch(e){}if(!fl){fl=1;gFlash()}gConfetti(t==='divine'?200:t==='supreme'?140:90)}
    else if(t==='rare'){try{sfx('coin')}catch(e){}}};
  [...document.querySelectorAll('#oc .gc')].forEach((el,i)=>{el.addEventListener('click',()=>flip(el));setTimeout(()=>flip(el),base+i*gap)})}
function gachaCol(){
  if(!USER||!window.GCH)return loginScreen();
  const g=GCH.ld(),T=GCH.T;
  const tot=Object.keys(T).map(k=>T[k].n+' '+gp(GCH.CL.filter(c=>c.t===k).reduce((a,c)=>a+c.p,0))).join(' · ');
  const rows=GCH.CL.map(c=>{const t=T[c.t],own=g.own[c.id],on=g.cls===c.id;
    return `<div class="grow t-${c.t} ${own?'':'lock'}" style="--tc:${t.c}"><span class="gmini">${gart(c.id)||(own?c.e:'🔒')}</span><div class="gi"><b>${E(c.n)}</b><small>${t.n} · ${gp(c.p)} · Uang awal ${Gm(c.cash)} · Harga ×${GCH.fx(GCH.pf(c))}</small>${GCH.skillHtml(c,true)}</div>${own?`<button data-o="geq" data-id="${c.id}" ${on?'disabled':''}>${on?'Dipakai':'Pakai'}</button>`:''}</div>`}).join('');
  show(`<h3>📖 Koleksi Kelas</h3>
  <p class="gtip">${GCH.CL.filter(c=>g.own[c.id]).length}/${GCH.CL.length} terkumpul<br>Peluang: ${tot}</p>
  <div class="glist">${rows}</div>
  <button class="sec" data-o="gacha">Kembali</button>`)}

/* ---------- aksi di overlay ---------- */
async function createRoom(){
  if(!USER)return loginScreen();
  const name=getName();
  try{await client();let code,err=null;
    for(let i=0;i<6;i++){code=rc();const {error}=await sb.from('rooms').insert({code,status:'lobby',players:[mkMe(name,myAv())],ver:0});err=error;if(!error)break;if(error.code!=='23505')break}
    if(err)return menu('Gagal membuat ruang: '+err.message+' (sudah menjalankan supabase-setup.sql?)');
    await enter(code,0,true,{ver:0,players:[mkMe(name,myAv())],status:'lobby'})}
  catch(e){menu(e.message)}}
async function joinRoom(){
  if(!USER)return loginScreen();
  const name=getName(),code=getCode();if(code.length<4)return menu('Masukkan kode ruang.');
  try{await client();
    for(let i=0;i<5;i++){
      const {data,error}=await sb.from('rooms').select('*').eq('code',code).maybeSingle();
      if(error)return menu('Gagal: '+error.message);
      if(!data)return menu('Ruang '+code+' tidak ditemukan.');
      if(data.players&&data.players[0]&&data.players[0].g)return menu('Kode ini ruang '+({ludo:'Ludo',ut:'Ular Tangga',uno:'WAUNO',wano:'Wano & Allwa',catur:'Cawatur',cong:'Congklawa',nadawa:'Nadawa',blok:'Blokwa Duo',bil:'Walliard',bnt:'Bentengan'}[data.players[0].g]||'game lain')+'. Gabung lewat menu game itu (tombol 🌐 Main Online).');
      let pl=data.players||[];let seat=pl.findIndex(p=>p.id===CID);
      if(seat>=0)return enter(code,seat,seat===0,data);
      if(data.status!=='lobby')return menu('Permainan di ruang ini sudah dimulai.');
      if(pl.length>=8)return menu('Ruang penuh (maks. 8 pemain).');
      pl=[...pl,mkMe(name,freeAv(pl,myAv()))];
      const {data:u,error:e2}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',code).eq('ver',data.ver).select();
      if(e2)return menu('Gagal: '+e2.message);
      if(u&&u.length)return enter(code,pl.length-1,false,u[0])}
    menu('Ruang sedang ramai, coba lagi.')}
  catch(e){menu(e.message)}}
async function hostQuick(){
  if(!USER)throw new Error('Masuk dulu dengan Google.');
  const name=(nm()||gName()||'Pemain').slice(0,12);
  await client();let code,err=null;
  for(let i=0;i<6;i++){code=rc();const {error}=await sb.from('rooms').insert({code,status:'lobby',players:[mkMe(name,myAv())],ver:0});err=error;if(!error)break;if(error.code!=='23505')break}
  if(err)throw err;
  await enter(code,0,true,{ver:0,players:[mkMe(name,myAv())],status:'lobby'});return code}
async function joinQuick(code){
  if(!USER)throw new Error('Masuk dulu dengan Google.');
  const name=(nm()||gName()||'Pemain').slice(0,12);code=String(code||'').toUpperCase();
  await client();
  for(let i=0;i<5;i++){
    const {data,error}=await sb.from('rooms').select('*').eq('code',code).maybeSingle();
    if(error)throw error;
    if(!data)throw new Error('Ruang sudah ditutup.');
    if(data.players&&data.players[0]&&data.players[0].g)throw new Error('Undangan ini untuk game lain.');
    let pl=data.players||[];const seat=pl.findIndex(p=>p.id===CID);
    if(seat>=0){await enter(code,seat,seat===0,data);return}
    if(data.status!=='lobby')throw new Error('Permainan di ruang ini sudah dimulai.');
    if(pl.length>=8)throw new Error('Ruang penuh (maks. 8 pemain).');
    pl=[...pl,mkMe(name,freeAv(pl,myAv()))];
    const {data:u,error:e2}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',code).eq('ver',data.ver).select();
    if(e2)throw e2;
    if(u&&u.length){await enter(code,pl.length-1,false,u[0]);return}}
  throw new Error('Ruang sedang ramai, coba lagi.')}
async function startRoom(){
  if(!ON||!ON.host)return;
  try{for(let i=0;i<5;i++){
    const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();if(!data)return;
    if((data.players||[]).length<2)return;
    const {data:u}=await sb.from('rooms').update({status:'playing',ver:data.ver+1}).eq('code',ON.code).eq('ver',data.ver).select();
    if(u&&u.length){ON.players=u[0].players;ON.ver=u[0].ver;return startGame({players:u[0].players,state:null,ver:u[0].ver})}}}
  catch(e){showErr&&showErr('Online: '+e.message)}}
async function leaveLobby(){
  try{if(ON&&sb){const {data}=await sb.from('rooms').select('*').eq('code',ON.code).maybeSingle();
    if(data&&data.status==='lobby'){
      if(ON.host)await sb.from('rooms').delete().eq('code',ON.code);
      else await sb.from('rooms').update({players:(data.players||[]).filter(p=>p.id!==CID),ver:data.ver+1}).eq('code',ON.code)}}}catch(e){}
  LS('aw_room',null);window.ONL.leave();hide()}

document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='ci'){chatSend(e.target.value);e.target.value=''}});
document.addEventListener('click',async e=>{
  if(e.target.closest('[data-k="skip"]')){skipTurn();return}
  const c=e.target.closest('[data-c]');
  if(c){const k=c.dataset.c;
    if(k==='toggle')return;
    else if(k==='send'){const i=$$('ci');chatSend(i.value);i.value='';i.focus()}
    else if(k==='q')chatSend(c.dataset.e);
    return}
  const o=e.target.closest('[data-o]'),a=e.target.closest('[data-a="online"]');
  if(a){
    if(!configured()){return modal('<h3>🌐 Main Online belum aktif</h3><p>Isi <b>supabase-config.js</b> dengan Project URL dan anon key Supabase, lalu jalankan <b>supabase-setup.sql</b> di SQL Editor. Panduan lengkap ada di PETUNJUK-ONLINE.md.</p>',['OK'])}
    return openOnline()}
  if(!o)return;
  const k=o.dataset.o;
  if(k=='close')hide();
  else if(k=='glogin')googleLogin();
  else if(k=='logout')logout();
  else if(k=='profile')profile();
  else if(k=='hub')hub();
  else if(k=='hname')saveName();
  else if(k=='pm')setMode(o.dataset.m);
  else if(k=='pup'){const f=$$('pfile');if(f){f.value='';f.click()}}
  else if(k=='pdel')delPhoto();
  else if(k=='pback')pBack();
  else if(k=='goonline')menu();
  else if(k=='gacha')gachaScreen();
  else if(k=='gp1')gachaPull(1);
  else if(k=='gp10')gachaPull(10);
  else if(k=='gcol')gachaCol();
  else if(k=='gback'){if(PFROM==='hub')hub();else menu()}
  else if(k=='geq'){if(window.GCH)GCH.equip(o.dataset.id);if(o.dataset.f==='r')gachaScreen();else gachaCol()}
  else if(k=='csave')cropSave();
  else if(k=='ccancel'){cropClose();profile()}
  else if(k=='create')createRoom();
  else if(k=='join')joinRoom();
  else if(k=='gmode')setRoomMode(o.dataset.m);
  else if(k=='gdur')setRoomDur(o.dataset.v);
  else if(k=='start')startRoom();
  else if(k=='out')leaveLobby();
  else if(k=='av'){const ix=ON.players.findIndex(p=>p.id===CID),tk2=ON.players.filter((p,i)=>i!==ix&&p.av!=null).map(p=>p.av);avPick(ix>=0&&ON.players[ix].av!=null?ON.players[ix].av:ix,tk2,changeAv)}
  else if(k=='ffr'){if(window.FRD)FRD.open({game:'mono'})}
  else if(k=='finv'){if(window.FRD)FRD.open({invite:1})}
  else if(k=='copy'){try{await navigator.clipboard.writeText(ON.code);o.textContent='✅ Tersalin'}catch(x){o.textContent='Kode: '+ON.code}}
});
})();
