/* Allwapoly Online (Supabase). Pemain yang sedang giliran memegang permainan
   dan mengirim state tiap render; pemain lain menerima & menampilkannya. */
(()=>{
const CFG=window.AW_SUPABASE||{};
const configured=()=>/^https?:\/\//.test(CFG.url||'')&&(CFG.anonKey||'').length>30;
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
let CID=LS('aw_cid');if(!CID){CID=Math.random().toString(36).slice(2)+Date.now().toString(36);LS('aw_cid',CID)}
let sb=null,ch=null,poll=0,ON=null,tm=0,busyP=0,dirty=0;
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
function applyUser(u){USER=u||null;CID=USER?USER.id:CID_LOCAL}
const gName=()=>{const m=(USER&&USER.user_metadata)||{};return String(m.full_name||m.name||(USER&&USER.email||'').split('@')[0]||'').trim()};
const gPic=()=>{const m=(USER&&USER.user_metadata)||{};return m.avatar_url||m.picture||''};
async function syncUser(){await client();try{const {data}=await sb.auth.getSession();applyUser(data&&data.session&&data.session.user||null)}catch(e){applyUser(null)}return USER}
async function googleLogin(){
  try{await client();
    const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
    if(error)loginScreen('Gagal membuka Google: '+error.message)}
  catch(e){loginScreen(e.message)}}
async function logout(){
  try{if(ON)await ONL.leave()}catch(e){}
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
  menu()}

/* ---------- overlay ---------- */
function show(h){let e=$$('ol');if(!e){e=document.createElement('div');e.id='ol';document.body.appendChild(e)}e.innerHTML='<div id="oc">'+h+'</div>';e.hidden=false}
function hide(){const e=$$('ol');if(e)e.hidden=true}
const nm=()=>LS('aw_oname')||'';
function menu(msg){
  const sv=LS('aw_room');
  const pic=gPic(),dn=nm()||gName().slice(0,12);
  show(`<h3>🌐 Main Online</h3>
  ${USER?`<div class="acc">${pic?`<img src="${E(pic)}" alt="" referrerpolicy="no-referrer">`:'<span>👤</span>'}<div><b>${E(gName()||'Akun Google')}</b><small>${E(USER.email||'')}</small></div><a data-o="logout">Keluar</a></div>`:''}
  <p>Main bareng teman di perangkat berbeda. Maksimal 8 pemain.</p>
  <input id="on" maxlength="12" placeholder="Namamu" value="${E(dn)}">
  <button data-o="create">➕ Buat Ruang Baru</button>
  <div class="or">atau gabung dengan kode ruang</div>
  <input id="oco" maxlength="5" placeholder="KODE" value="${sv?E(sv.code):''}" style="text-transform:uppercase;letter-spacing:.2em">
  <button data-o="join">🚪 Gabung / Masuk Lagi</button>
  ${msg?`<div class="oerr">${E(msg)}</div>`:''}
  <button class="sec" data-o="close">Tutup</button>`)}
const getName=()=>{const v=($$('on')&&$$('on').value||'').trim();if(v)LS('aw_oname',v);return v||'Pemain'};
const getCode=()=>(($$('oco')&&$$('oco').value)||'').trim().toUpperCase();
const rc=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<5;i++)c+=a[Math.floor(Math.random()*a.length)];return c};

/* ---------- gambar token ---------- */
const myAv=()=>{const v=LS('aw_oav');return Number.isInteger(v)&&v>=0&&v<8?v:(typeof AVS!=='undefined'?AVS[0]:0)};
const freeAv=(pl,want)=>{const t=new Set((pl||[]).map(p=>p.av));if(!t.has(want))return want;let a=0;while(t.has(a))a++;return a};
const finAv=pl=>{const used=new Set(),out=[];pl.forEach(p=>{const a=p&&p.av;if(Number.isInteger(a)&&a>=0&&a<8&&!used.has(a)){used.add(a);out.push(a)}else out.push(-1)});for(let i=0;i<out.length;i++)if(out[i]<0){let a=0;while(used.has(a))a++;used.add(a);out[i]=a}return out};
const avSeat=k=>{const q=(S&&S.pl&&ON&&ON.inited&&S.pl[k])?S.pl[k].av:((ON&&ON.players&&ON.players[k])||{}).av;return q!=null?q:k};
const avTag=(p,k)=>{const a=p.av!=null?p.av:k;return p.id===CID?`<span data-o="av" class="avb" title="Ganti gambar token">${tkv(a)}</span>`:tkv(a)};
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

/* ---------- lobi ---------- */
function lobby(){
  if(!ON||ON.started)return;
  const pl=ON.players||[],tk=(typeof TK!=='undefined'?TK:[]);
  show(`<h3>🌐 Ruang Online</h3><p>Bagikan kode ini ke temanmu:</p><div class="code">${ON.code}</div>
  <button class="sec" data-o="copy" style="width:auto;padding:6px 12px">📋 Salin kode</button>
  <div class="pls">${pl.map((p,k)=>`<div>${avTag(p,k)} ${E(p.name)}${k==0?' (host)':''}${p.id===CID?' — kamu':''}</div>`).join('')}</div>
  ${ON.host?`<button data-o="start" ${pl.length<2?'disabled':''}>▶ Mulai Main (${pl.length} pemain)</button>`:'<p>Menunggu host memulai permainan…</p>'}
  <button class="sec" data-o="out">Keluar Ruang</button>`)}

/* ---------- koneksi ---------- */
async function enter(code,seat,host,row){
  ON={code,seat,host,ver:row?row.ver:0,players:row?row.players:[],held:0,inited:0,ready:0,remote:null,started:0,applying:0,over:0};
  LS('aw_room',{code});
  ch=sb.channel('room-'+code,{config:{presence:{key:CID}}}).on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:'code=eq.'+code},p=>onRow(p.new)).on('presence',{event:'sync'},()=>{if(ON&&ON.code===code&&ch){try{ON.pres=new Set(Object.keys(ch.presenceState()))}catch(e){}}}).subscribe(st=>{if(ON&&ON.code===code){ON.rt=(st==='SUBSCRIBED');if(st==='SUBSCRIBED'){try{ch.track({t:Date.now()})}catch(e){}}}});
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
  if(row&&row.status==='playing')startGame(row);else lobby()}
function onRow(r){
  if(!ON||!r)return;
  if(Array.isArray(r.players)){ON.players=r.players;const i=r.players.findIndex(p=>p.id===CID);if(i>=0)ON.seat=i}
  if(r.status==='playing'&&!ON.started){ON.ver=Math.max(ON.ver,r.ver);startGame(r);return}
  const newer=r.ver>ON.ver;if(newer){ON.ver=r.ver;ON.act=Date.now()}
  if(!ON.started){lobby();return}
  if(newer&&r.state&&r.by!==ON.seat){ON.remote=r.state;apply()}}
function startGame(r){
  ON.started=1;ON.act=Date.now();hide();ON.remote=r.state||null;LS('aw_room',{code:ON.code,playing:1});guardOn();
  const b=$$('onb');if(b){b.textContent='🌐 '+ON.code;b.hidden=false}
  const fresh=ON.host&&!r.state;
  begin(()=>{
    if(!ON)return;
    if(fresh){
      N=ON.players.length;names=ON.players.map(p=>p.name).concat(Array(8).fill('')).slice(0,8);bots=Array(8).fill(false);
      const fin=finAv(ON.players);ON.inited=1;ON.ready=1;start(fin)}
    else{ON.ready=1;init()}})}
function init(){
  if(!ON||ON.inited||!ON.ready||!ON.remote)return;
  ON.inited=1;ON.applying=1;
  try{S=ON.remote;S.busy=0;S.rolling=0;ON.held=(S.t===ON.seat);N=S.pl.length;bots=Array(8).fill(false);GEN++;PC0=[];PLC='';OP=-1;
    $('tks').className=N>4?'many':'';$('tks').innerHTML=S.pl.map((p,k)=>`<div class="tkn" id="tk${k}" style="background:${PC[k]}">${tkh(k)}</div>`).join('');
    $('setup').hidden=true;$('game').hidden=false;$('hdr').hidden=false;render();auUI();bgPlay()}
  finally{ON.applying=0}
  if(S.over)over()}
/* ---------- jalan per kotak di perangkat lain (anti-teleportasi) ---------- */
const WK={};let wkRun=0;
const wkSnap=()=>{Object.keys(WK).forEach(k=>{const p=S&&S.pl&&S.pl[k];if(p)p.pos=WK[k].tgt;delete WK[k]})};
function walkPlan(prev){if(!S||!S.pl)return;
  if(S.t===ON.seat){wkSnap();return}
  const pp=(prev&&prev.pl)||[];
  S.pl.forEach((p,k)=>{const w=WK[k],to=p.pos,from=w?w.cur:(pp[k]?pp[k].pos:to);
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
    render()}
  finally{ON.applying=0}
  if(S.over)over()}
function over(){
  if(ON.over)return;ON.over=1;bgStop();if(typeof celebrate==='function')celebrate();
  const al=S.pl.filter(p=>!p.out);
  modal(`<h3>🎉🏆 ${E(al[0]?al[0].n:'Seseorang')} menang!</h3><p>Selamat, dia menguasai Allwapoly!</p>`,['Menu Utama']).then(()=>goHome())}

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
#cb{position:fixed;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:80;width:50px;height:50px;border-radius:50%;padding:0;font-size:22px;background:#1f6feb;box-shadow:0 4px 14px #0006}
#cb[hidden],#cp[hidden]{display:none}
#cbn{position:absolute;top:-4px;right:-4px;background:#e03131;color:#fff;border-radius:10px;font:700 11px/1 system-ui;padding:3px 6px;font-style:normal}
#cp{position:fixed;right:12px;bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:85;width:min(92vw,320px);height:min(60vh,360px);display:flex;flex-direction:column;background:var(--sf);color:var(--tx);border:1px solid var(--bd);border-radius:14px;box-shadow:0 8px 28px #0007;overflow:hidden}
#cp .chh{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-bottom:1px solid var(--bd)}
#cp .chh button{padding:2px 9px;background:#6b6b70}
#cl{flex:1;overflow:auto;padding:8px 10px;font-size:14px}#cl .cm{margin:3px 0;word-break:break-word}#cl .cm.me{text-align:right}#cl .ce{color:var(--mu);text-align:center;margin-top:20px;font-size:13px}
#cp .chq{display:flex;gap:4px;padding:4px 8px;flex-wrap:wrap}#cp .chq button{padding:4px 9px;background:var(--bg);color:var(--tx);border:1px solid var(--bd);font-size:16px}
#cp .chi{display:flex;gap:6px;padding:8px;border-top:1px solid var(--bd)}#cp .chi input{flex:1;min-width:0;font:inherit;padding:8px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--tx)}`;document.head.appendChild(s)}
function chatUI(){chatCss();
  if(!$$('cb')){
    const b=document.createElement('button');b.id='cb';b.dataset.c='toggle';b.setAttribute('aria-label','Chat');b.innerHTML='💬<i id="cbn" hidden></i>';document.body.appendChild(b);
    const p=document.createElement('div');p.id='cp';p.hidden=true;
    p.innerHTML='<div class="chh"><b>💬 Chat Ruang</b><button data-c="toggle">✕</button></div><div id="cl"></div><div class="chq">'+['😂','👏','😡','💸','🔥','GG'].map(e=>`<button data-c="q" data-e="${e}">${e}</button>`).join('')+'</div><div class="chi"><input id="ci" maxlength="140" placeholder="Ketik pesan…" autocomplete="off"><button data-c="send">Kirim</button></div>';
    document.body.appendChild(p)}
  $$('cb').hidden=false}
function chatDraw(){const l=$$('cl');if(!l)return;const pc=(typeof PC!=='undefined'?PC:[]);
  l.innerHTML=CH.msgs.map(m=>`<div class="cm${ON&&m.seat===ON.seat?' me':''}">${m.seat>=0&&m.seat<8?tkv(avSeat(m.seat)):''} <b style="color:${pc[m.seat]||'inherit'}">${E(m.name)}</b> ${E(m.msg)}</div>`).join('')||'<div class="ce">Belum ada pesan. Sapa temanmu!</div>';
  l.scrollTop=l.scrollHeight;const n=$$('cbn');if(n){n.hidden=!CH.unread;n.textContent=CH.unread>9?'9+':CH.unread}}
function addMsg(m,quiet){if(!m||CH.ids.has(m.id))return;CH.ids.add(m.id);CH.msgs.push(m);if(CH.msgs.length>100)CH.msgs.shift();
  if(m.id>CH.last)CH.last=m.id;if(!quiet&&!CH.open&&ON&&m.seat!==ON.seat)CH.unread++;if(!quiet&&ON&&ON.started)bubble(m);chatDraw()}
async function chatStart(){
  chatUI();const code=ON.code;
  try{const {data,error}=await sb.from('chat').select('*').eq('room',code).order('id',{ascending:false}).limit(60);
    if(error){const l=$$('cl');if(l)l.innerHTML='<div class="ce">Chat belum aktif: jalankan SQL tabel chat di Supabase.</div>';}
    else(data||[]).reverse().forEach(m=>addMsg(m,true))}catch(e){}
  CH.ch=sb.channel('chat-'+code).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat',filter:'room=eq.'+code},p=>addMsg(p.new)).subscribe()}
async function chatPoll(){if(!ON||!sb)return;try{const {data}=await sb.from('chat').select('*').eq('room',ON.code).gt('id',CH.last).order('id',{ascending:true}).limit(50);(data||[]).forEach(m=>addMsg(m))}catch(e){}}
function chatStop(){try{CH.ch&&sb.removeChannel(CH.ch)}catch(e){}CH.ch=null;CH.msgs=[];CH.ids=new Set();CH.unread=0;CH.open=0;CH.last=0;const b=$$('cb'),p=$$('cp'),u=$$('bub'),k=$$('sk');if(b)b.hidden=true;if(p)p.hidden=true;if(u)u.remove();if(k)k.hidden=true}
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
function bubble(m,force){if(CH.open&&!force)return;extraCss();
  let c=$$('bub');if(!c){c=document.createElement('div');c.id='bub';document.body.appendChild(c)}
  const pc=(typeof PC!=='undefined'?PC:[]),col=pc[m.seat]||'#1f6feb',d=document.createElement('div');
  d.className='bb'+(ON&&m.seat===ON.seat?' me':'');d.style.borderColor=col;
  d.innerHTML=`${m.seat>=0&&m.seat<8?tkv(avSeat(m.seat)):''} <b style="color:${col}">${E(m.name)}</b> ${E(m.msg)}`;
  c.appendChild(d);while(c.children.length>4)c.firstChild.remove();
  const life=Math.min(7000,3200+String(m.msg).length*45);
  setTimeout(()=>d.classList.add('out'),life);setTimeout(()=>d.remove(),life+1300)}

/* ---------- lewati giliran ---------- */
function skipCheck(){
  let b=$$('sk');
  if(!ON||!ON.started||!ON.inited||!S||!S.pl||S.over||S.t===ON.seat){if(b)b.hidden=true;return}
  const h=(ON.players||[])[S.t],away=!!(h&&ON.pres&&!ON.pres.has(h.id));
  const idle=Date.now()-(ON.act||Date.now()),need=away?20000:90000;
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
    if(USER)menu();else loginScreen(em?decodeURIComponent(em[1].replace(/\+/g,' ')):'Login belum selesai, coba lagi.')}
  catch(e){loginScreen(e.message)}})()}
else setTimeout(autoRejoin,400);

window.ONL={
  on:()=>!!ON&&!!ON.started,
  info:()=>(ON&&ON.started)?{code:ON.code,seat:ON.seat,cid:CID,name:((ON.players||[])[ON.seat]||{}).name}:null,
  sb:()=>sb,
  mine:()=>!!(ON&&S&&S.pl&&S.t===ON.seat),
  hook(){if(!ON||!ON.inited||ON.applying||!S||!S.pl)return;const mine=S.t===ON.seat;if(mine||ON.held)push();ON.held=mine},
  pushNow(){if(!ON||!ON.inited)return;clearTimeout(tm);tm=0;ON.force=1;doPush()},
  leave(){if(!ON)return;try{ch&&sb.removeChannel(ch)}catch(e){}ch=null;chatStop();lastJs='';clearInterval(poll);poll=0;clearTimeout(tm);tm=0;try{clearInterval(ON.sk)}catch(e){}ON=null;guardOff();const sv=LS('aw_room');if(sv&&sv.playing)LS('aw_room',{code:sv.code});const b=$$('onb');if(b)b.hidden=true}
};

/* ---------- aksi di overlay ---------- */
async function createRoom(){
  if(!USER)return loginScreen();
  const name=getName();
  try{await client();let code,err=null;
    for(let i=0;i<6;i++){code=rc();const {error}=await sb.from('rooms').insert({code,status:'lobby',players:[{id:CID,name,av:myAv()}],ver:0});err=error;if(!error)break;if(error.code!=='23505')break}
    if(err)return menu('Gagal membuat ruang: '+err.message+' (sudah menjalankan supabase-setup.sql?)');
    await enter(code,0,true,{ver:0,players:[{id:CID,name,av:myAv()}],status:'lobby'})}
  catch(e){menu(e.message)}}
async function joinRoom(){
  if(!USER)return loginScreen();
  const name=getName(),code=getCode();if(code.length<4)return menu('Masukkan kode ruang.');
  try{await client();
    for(let i=0;i<5;i++){
      const {data,error}=await sb.from('rooms').select('*').eq('code',code).maybeSingle();
      if(error)return menu('Gagal: '+error.message);
      if(!data)return menu('Ruang '+code+' tidak ditemukan.');
      let pl=data.players||[];let seat=pl.findIndex(p=>p.id===CID);
      if(seat>=0)return enter(code,seat,seat===0,data);
      if(data.status!=='lobby')return menu('Permainan di ruang ini sudah dimulai.');
      if(pl.length>=8)return menu('Ruang penuh (maks. 8 pemain).');
      pl=[...pl,{id:CID,name,av:freeAv(pl,myAv())}];
      const {data:u,error:e2}=await sb.from('rooms').update({players:pl,ver:data.ver+1}).eq('code',code).eq('ver',data.ver).select();
      if(e2)return menu('Gagal: '+e2.message);
      if(u&&u.length)return enter(code,pl.length-1,false,u[0])}
    menu('Ruang sedang ramai, coba lagi.')}
  catch(e){menu(e.message)}}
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
    if(k==='toggle'){CH.open=!CH.open;const p=$$('cp');p.hidden=!CH.open;if(CH.open){CH.unread=0;chatDraw();const i=$$('ci');if(i)i.focus()}else chatDraw()}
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
  else if(k=='create')createRoom();
  else if(k=='join')joinRoom();
  else if(k=='start')startRoom();
  else if(k=='out')leaveLobby();
  else if(k=='av'){const ix=ON.players.findIndex(p=>p.id===CID),tk2=ON.players.filter((p,i)=>i!==ix&&p.av!=null).map(p=>p.av);avPick(ix>=0&&ON.players[ix].av!=null?ON.players[ix].av:ix,tk2,changeAv)}
  else if(k=='copy'){try{await navigator.clipboard.writeText(ON.code);o.textContent='✅ Tersalin'}catch(x){o.textContent='Kode: '+ON.code}}
});
})();
