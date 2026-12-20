/* Allwapoly - Sistem Teman. Pemain berteman lewat username / ID, lalu "Ajak" teman untuk main.
   Ruang dibuat otomatis di belakang layar; kode ruang tidak perlu dibagikan manual.
   Butuh: supabase-friends.sql, online.js (ONL), online-game.js (OGAME). */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const O=()=>window.ONL;
const G={mono:{n:'Monopoli',e:'🎩'},ludo:{n:'Ludo',e:'🎲'},ut:{n:'Ular Tangga',e:'🐍'},uno:{n:'WAUNO',e:'🦅'},wano:{n:'Wano & Allwa',e:'🧭'},catur:{n:'Cawatur',e:'♟️'},cong:{n:'Congklawa',e:'🐚'},nadawa:{n:'Nadawa',e:'🎵'},blok:{n:'Blokwa Duo',e:'🧩'},bil:{n:'Walliard',e:'🎱'},bnt:{n:'Bentengan',e:'🏰'}};
const TTL=180000;                       /* undangan berlaku 3 menit */
let sb=null,uid=null,ME=null,FR=[],INV=[],PRES={},rch=null,pch=null;
let tab='f',game='mono',res=undefined,note='',lock=0,busy=0,booted='',lastSt='',lastProf='',isOpen=0,booting=0;
const DISM=new Set();

const rpc=async(n,a)=>{const {data,error}=await sb.rpc(n,a||{});if(error)throw error;return data};
const one=d=>Array.isArray(d)?(d[0]||null):d;
const ERR={USERNAME_TAKEN:'Username sudah dipakai, coba yang lain.',USERNAME_INVALID:'Username 3–16 karakter: huruf kecil, angka, atau _ .',
  NOT_FRIENDS:'Kalian belum berteman.',FRIEND_LIMIT:'Daftar teman penuh (maks. 200).',INVALID_TARGET:'Pemain tidak valid.',NOT_LOGGED_IN:'Masuk dulu dengan Google.'};
const msgOf=e=>{const m=String(e&&e.message||e||'');for(const k in ERR)if(m.indexOf(k)>=0)return ERR[k];
  return /function|relation|schema cache|does not exist/i.test(m)?'Fitur teman belum disiapkan. Jalankan supabase-friends.sql di Supabase SQL Editor.':m||'Terjadi kesalahan.'};

/* ---------- status ruang saat ini (Monopoli atau game lain) ---------- */
function rstate(){
  try{const a=O()&&O().state&&O().state();if(a)return a}catch(e){}
  try{return (window.OGAME&&OGAME.state&&OGAME.state())||null}catch(e){return null}}
async function leaveRoom(){const s=rstate();if(!s)return;try{if(s.game==='mono')await O().out();else await OGAME.out()}catch(e){}}
const hostGame=g=>g==='mono'?O().hostQuick():OGAME.hostQuick(g);
const joinGame=(g,c)=>g==='mono'?O().joinQuick(c):OGAME.joinQuick(g,c);

/* ---------- koneksi & data ---------- */
async function boot(){
  const o=O();if(!o||!o.configured())return false;
  if(booting)return false;booting=1;
  try{await o.client();await o.syncUser();
    const u=o.user();if(!u){uid=null;return false}
    sb=o.sb();if(booted===u.id&&uid===u.id)return true;
    uid=u.id;ME=one(await syncProf());booted=u.id;listen();await refresh();return true}
  catch(e){note=msgOf(e);return false}
  finally{booting=0}}
async function syncProf(){const m=O().me();lastProf=JSON.stringify([m.name,m.ph||'']);
  return rpc('ensure_profile',{p_name:m.name,p_photo:m.ph||null})}
function listen(){
  try{rch&&sb.removeChannel(rch)}catch(e){}try{pch&&sb.removeChannel(pch)}catch(e){}
  rch=sb.channel('frd-'+uid)
    .on('postgres_changes',{event:'*',schema:'public',table:'friendships'},()=>refresh())
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'invites',filter:'to_uid=eq.'+uid},()=>refresh())
    .subscribe();
  /* kehadiran: hanya status kasar (online / di lobi / main); kode ruang TIDAK ikut disiarkan */
  pch=sb.channel('aw-online',{config:{presence:{key:uid}}})
    .on('presence',{event:'sync'},()=>{try{PRES=pch.presenceState()}catch(e){}ui()})
    .subscribe(s=>{if(s==='SUBSCRIBED')track(true)})}
const stNow=()=>{const s=rstate();return s?(s.started?'play':'lobby'):'idle'};
function track(force){if(!pch)return;const s=stNow();if(!force&&s===lastSt)return;lastSt=s;try{pch.track({st:s})}catch(e){}}
async function refresh(){
  if(!sb||!uid||busy)return;busy=1;
  try{
    const {data:rows}=await sb.from('friendships').select('*');
    const ids=[...new Set((rows||[]).map(r=>r.a===uid?r.b:r.a))],pf={};
    if(ids.length){const {data}=await sb.from('profiles').select('uid,username,friend_id,display_name,photo').in('uid',ids);(data||[]).forEach(p=>pf[p.uid]=p)}
    FR=(rows||[]).map(r=>{const o=r.a===uid?r.b:r.a;return{id:r.id,uid:o,st:r.status,mine:r.requester===uid,p:pf[o]||{display_name:'Pemain'}}});
    const {data:iv}=await sb.from('invites').select('*').eq('to_uid',uid).gt('created_at',new Date(Date.now()-TTL).toISOString()).order('created_at',{ascending:false});
    INV=iv||[]}
  catch(e){}
  finally{busy=0}
  ui()}
const presOf=u=>{const a=PRES[u];return a&&a[0]?a[0].st||'idle':null};
const photo=p=>{try{return O().okPh(p&&p.photo)||''}catch(e){return ''}};
const av=p=>{const u=photo(p);return u?`<img src="${E(u)}" alt="" referrerpolicy="no-referrer">`:'<span class="fa0">👤</span>'};

/* ---------- aksi ---------- */
async function invite(to){
  if(lock)return;lock=1;
  try{
    const s=rstate(),f=FR.find(x=>x.uid===to);
    if(s&&s.started){note='Kamu sedang dalam permainan.';return render()}
    let g=game,code;
    if(s){g=s.game;code=s.code}
    else{hideP();code=await hostGame(g)}      /* ruang dibuat otomatis; lobi tampil di belakang */
    await rpc('send_invite',{p_to:to,p_game:g,p_code:code});
    toast('📨 Undangan '+G[g].n+' dikirim ke '+((f&&f.p.display_name)||'teman')+'. Menunggu dia menerima…');
    if(isOpen){note='✅ Undangan terkirim ke '+((f&&f.p.display_name)||'teman');render()}}
  catch(e){note=msgOf(e);showP();render()}
  finally{lock=0}}
async function accept(iv){
  DISM.add(iv.id);INV=INV.filter(x=>x.id!==iv.id);ui();
  try{await sb.from('invites').delete().eq('id',iv.id)}catch(e){}
  const s=rstate();if(s&&s.started)return toast('Selesaikan permainanmu dulu sebelum bergabung.');
  if(s)await leaveRoom();
  hideP();
  try{await joinGame(iv.game,iv.code)}catch(e){toast(msgOf(e))}}
async function decline(iv){DISM.add(iv.id);INV=INV.filter(x=>x.id!==iv.id);ui();try{await sb.from('invites').delete().eq('id',iv.id)}catch(e){}}
async function find(){
  const q=(($('frq')||{}).value||'').trim();if(q.length<3){note='Ketik minimal 3 karakter.';res=undefined;return render()}
  try{res=one(await rpc('find_player',{q}));note=res?'':'Pemain tidak ditemukan. Cek username / ID-nya.'}
  catch(e){note=msgOf(e);res=undefined}
  render()}
async function act(fn,ok){try{await fn();note=ok||''}catch(e){note=msgOf(e)}await refresh();render()}

/* ---------- tampilan ---------- */
function css(){if($('frcss'))return;const s=document.createElement('style');s.id='frcss';s.textContent=`
#fr{position:fixed;inset:0;z-index:2147483000;background:#000a;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:calc(14px + env(safe-area-inset-top,0px)) 12px calc(14px + env(safe-area-inset-bottom,0px))}
#fr[hidden]{display:none}
#frc{background:var(--sf,#fff);color:var(--tx,#1d1d1f);border-radius:18px;width:min(440px,100%);padding:16px;box-shadow:0 12px 40px #0009;font-size:14px}
#frc h3{margin:0 0 8px;font-size:19px}#frc small{opacity:.7}
#frc button{font:inherit;cursor:pointer;border:0;border-radius:12px;padding:10px 12px;font-weight:700;background:#d4163c;color:#fff}
#frc button.sec{background:#8884;color:inherit}#frc button:disabled{opacity:.45}
#frc button.sm{padding:7px 10px;font-size:13px;border-radius:10px}
#frc input{font:inherit;width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:2px solid #8886;background:transparent;color:inherit}
.frme{display:flex;align-items:center;gap:8px;background:#8882;border-radius:12px;padding:8px 10px;margin-bottom:8px;flex-wrap:wrap}.frme b{letter-spacing:.08em}
.frt{display:flex;gap:6px;margin:8px 0}.frt button{flex:1;background:#8884;color:inherit}.frt button.on{background:#d4163c;color:#fff}
.frg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.frg button{background:#8884;color:inherit;padding:6px 10px}.frg button.on{background:#1d6b3a;color:#fff}
.frl{display:flex;flex-direction:column;gap:6px;max-height:48vh;overflow:auto;margin:6px 0}
.frr{display:flex;align-items:center;gap:10px;background:#8881;border-radius:12px;padding:8px}
.frr .fi{flex:1;min-width:0;display:flex;flex-direction:column}.frr .fi b,.frr .fi small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.frr .fa{position:relative;width:40px;height:40px;flex:none}.frr .fa img,.fa0{width:40px;height:40px;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center;background:#8883;font-size:22px}
.frr .dot{position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;border:2px solid var(--sf,#fff);background:#9aa}.frr .dot.on{background:#2ecc5b}.frr .dot.pl{background:#f4a300}
.frr .ac{display:flex;gap:5px;flex:none}
.frn{margin:6px 0;font-size:13px;color:#c0392b}.frn.ok{color:#2d8a4e}
#frb{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:calc(12px + 150px);z-index:5;height:44px;min-width:44px;border-radius:22px;background:#0008;border:1px solid #fff4;color:#fff;font-size:20px;padding:0 12px;cursor:pointer}
#frb[hidden]{display:none}#frb i{position:absolute;top:-4px;right:-4px;background:#e53935;color:#fff;border-radius:10px;min-width:18px;height:18px;font:700 11px/18px sans-serif;text-align:center;font-style:normal;padding:0 4px}
#frt{position:fixed;left:50%;transform:translateX(-50%);top:calc(56px + env(safe-area-inset-top,0px));z-index:2147483001;display:flex;flex-direction:column;gap:6px;width:min(420px,94vw)}
#frt .tb{background:var(--sf,#fff);color:var(--tx,#1d1d1f);border:2px solid #e8a317;border-radius:14px;padding:10px 12px;box-shadow:0 6px 20px #0006;display:flex;align-items:center;gap:8px;font-size:14px}
#frt .tb span{flex:1}#frt button{font:inherit;border:0;border-radius:10px;padding:7px 10px;font-weight:700;cursor:pointer;background:#1d6b3a;color:#fff}#frt button.no{background:#8884;color:inherit}`;
  document.head.appendChild(s)}
function shell(){css();let o=$('fr');if(!o){o=document.createElement('div');o.id='fr';o.hidden=true;o.innerHTML='<div id="frc"></div>';document.body.appendChild(o);
  o.addEventListener('click',onClick);o.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='frq')find();if(e.key==='Enter'&&e.target.id==='frun')saveUser()})}return o}
function showP(){shell().hidden=false;isOpen=1}
function hideP(){const o=$('fr');if(o)o.hidden=true;isOpen=0}
function toast(t,html){css();let c=$('frt');if(!c){c=document.createElement('div');c.id='frt';document.body.appendChild(c)}
  const d=document.createElement('div');d.className='tb';d.innerHTML=html||`<span>${E(t)}</span>`;c.appendChild(d);
  if(!html)setTimeout(()=>d.remove(),4500);return d}
function body(h){const e=$('frc');if(e)e.innerHTML=h}
function loginView(){body(`<h3>👥 Teman</h3><p>Masuk dengan akun Google dulu untuk berteman dan main bareng.</p>
  <button data-f="google" style="width:100%">Masuk dengan Google</button>${note?`<div class="frn">${E(note)}</div>`:''}<button class="sec" data-f="close" style="width:100%;margin-top:8px">Tutup</button>`)}
function nameView(){body(`<h3>🆔 Pilih Username</h3><p>Teman akan mencarimu lewat username ini. Huruf kecil, angka, atau _ (3–16 karakter).</p>
  <input id="frun" maxlength="16" placeholder="contoh: budi_77" autocapitalize="none" autocomplete="off">
  ${note?`<div class="frn">${E(note)}</div>`:''}<button data-f="saveuser" style="width:100%;margin-top:8px">Simpan</button><button class="sec" data-f="close" style="width:100%;margin-top:8px">Nanti</button>`)}
async function saveUser(){const v=(($('frun')||{}).value||'').trim();
  try{ME=one(await rpc('set_username',{p_username:v}));note='';render()}catch(e){note=msgOf(e);nameView()}}

function row(f,kind){
  const p=f.p,pr=kind==='fr'?presOf(f.uid):null,dot=pr?(pr==='idle'?'on':'pl'):'',lbl=pr?({idle:'Online',lobby:'Di lobi',play:'Sedang main'}[pr]||'Online'):'Offline';
  const sub=kind==='fr'?lbl+(p.username?' · @'+E(p.username):''):(p.username?'@'+E(p.username):'ID '+E(p.friend_id||'-'));
  let ac='';
  if(kind==='fr')ac=`<button class="sm sec" data-f="chat" data-v="${f.uid}" data-n="${E(p.display_name||'Pemain')}" title="Chat">💬${(window.AWChat&&AWChat.unread(f.uid))?' <b>'+AWChat.unread(f.uid)+'</b>':''}</button><button class="sm" data-f="inv" data-v="${f.uid}">🎮 Ajak</button><button class="sm sec" data-f="rm" data-v="${f.id}" title="Hapus teman">✕</button>`;
  else if(kind==='in')ac=`<button class="sm" data-f="ok" data-v="${f.id}">Terima</button><button class="sm sec" data-f="no" data-v="${f.id}">Tolak</button>`;
  else ac=`<button class="sm sec" data-f="no" data-v="${f.id}">Batalkan</button>`;
  return `<div class="frr"><div class="fa">${av(p)}${kind==='fr'?`<i class="dot ${dot}"></i>`:''}</div><div class="fi"><b>${E(p.display_name||'Pemain')}</b><small>${sub}</small></div><div class="ac">${ac}</div></div>`}
function render(){
  if(!isOpen)return;
  if(!uid)return loginView();
  if(!ME||!ME.username)return nameView();
  const s=rstate(),inLobby=s&&!s.started;
  const fr=FR.filter(x=>x.st==='accepted').sort((a,b)=>(presOf(b.uid)?1:0)-(presOf(a.uid)?1:0)||String(a.p.display_name).localeCompare(String(b.p.display_name)));
  const inc=FR.filter(x=>x.st==='pending'&&!x.mine),out=FR.filter(x=>x.st==='pending'&&x.mine);
  const mm=inLobby?'':`<button data-f="mm" style="width:100%;margin-top:6px">🎲 Cari Lawan Acak — ${G[game].e} ${G[game].n}</button>`;
  const kode=inLobby?'':`<button class="sec" data-f="kode" style="width:100%;margin-top:6px">🔑 Buat / Gabung dengan Kode Ruang</button>`;
  const gsel=inLobby?`<p style="margin:4px 0">Mengundang ke ruang <b>${G[s.game].e} ${G[s.game].n}</b></p>`:
    `<div class="frg">${Object.keys(G).map(k=>`<button data-f="g" data-v="${k}" class="${game===k?'on':''}">${G[k].e} ${G[k].n}</button>`).join('')}</div>`;
  let c='';
  if(tab==='f')c=`${gsel}<div class="frl">${fr.length?fr.map(f=>row(f,'fr')).join(''):'<p style="text-align:center;opacity:.7">Belum ada teman. Buka tab ➕ Tambah dan cari username / ID temanmu.</p>'}</div>`;
  else if(tab==='r')c=`<div class="frl">${inc.map(f=>row(f,'in')).join('')}${out.length?'<small>Permintaan terkirim</small>'+out.map(f=>row(f,'out')).join(''):''}${inc.length||out.length?'':'<p style="text-align:center;opacity:.7">Tidak ada permintaan.</p>'}</div>`;
  else c=`<input id="frq" placeholder="Username atau ID teman" autocapitalize="none" autocomplete="off"><button data-f="find" style="width:100%;margin-top:8px">🔍 Cari</button>
    ${res?`<div class="frl"><div class="frr"><div class="fa">${av(res)}</div><div class="fi"><b>${E(res.display_name)}</b><small>@${E(res.username||'-')}</small></div><div class="ac">${
      res.rel==='none'?`<button class="sm" data-f="add" data-v="${res.uid}">➕ Tambah</button>`:`<small>${{friend:'Sudah berteman',sent:'Permintaan terkirim',incoming:'Dia sudah meminta'}[res.rel]}</small>`}</div></div></div>`:''}`;
  body(`<h3>👥 Teman</h3>
  <div class="frme"><span>ID kamu <b>${E(ME.friend_id)}</b></span><small>@${E(ME.username)}</small><button class="sm sec" data-f="copy" style="margin-left:auto">📋 Salin ID</button></div>
  <div class="frt"><button data-f="t" data-v="f" class="${tab==='f'?'on':''}">Teman (${fr.length})</button><button data-f="t" data-v="r" class="${tab==='r'?'on':''}">Permintaan${inc.length?' ('+inc.length+')':''}</button><button data-f="t" data-v="a" class="${tab==='a'?'on':''}">➕ Tambah</button></div>
  ${c}${tab==='f'?mm+kode:''}${note?`<div class="frn${/^✅/.test(note)?' ok':''}">${E(note)}</div>`:''}
  <button class="sec" data-f="close" style="width:100%;margin-top:6px">Tutup</button>`)}

async function onClick(e){
  const b=e.target.closest('[data-f]');if(!b)return;const k=b.dataset.f,v=b.dataset.v;
  if(k==='close')hideP();
  else if(k==='google'){try{await O().google()}catch(x){note=msgOf(x);loginView()}}
  else if(k==='saveuser')saveUser();
  else if(k==='kode'){hideP();try{game==='mono'?O().menu():OGAME.menu(game)}catch(x){toast('Menu kode ruang tidak tersedia.')}}
  else if(k==='mm'){hideP();if(window.AWMM)AWMM.find(game);else toast('Fitur cari lawan belum tersedia.')}
  else if(k==='retry'){booted='';open({game})}
  else if(k==='t'){tab=v;note='';res=undefined;render()}
  else if(k==='g'){game=v;try{localStorage.setItem('aw_fgame',v)}catch(x){}render()}
  else if(k==='find')find();
  else if(k==='add')act(()=>rpc('friend_request',{target:v}),'✅ Permintaan pertemanan terkirim.').then(()=>{if(res)res.rel='sent';render()});
  else if(k==='ok')act(()=>rpc('friend_respond',{fid:+v,accept:true}),'✅ Kalian sekarang berteman.');
  else if(k==='no')act(()=>rpc('friend_respond',{fid:+v,accept:false}),'');
  else if(k==='rm'){if(confirm('Hapus dari daftar teman?'))act(async()=>{const {error}=await sb.from('friendships').delete().eq('id',+v);if(error)throw error},'')}
  else if(k==='inv')invite(v);
  else if(k==='chat'){hideP();if(window.AWChat)AWChat.open(v,{name:b.dataset.n});else toast('Chat belum tersedia.')}
  else if(k==='copy'){try{await navigator.clipboard.writeText(ME.friend_id);b.textContent='✅ Tersalin'}catch(x){b.textContent=ME.friend_id}}}

/* ---------- lencana + notifikasi undangan ---------- */
function ui(){
  css();
  const host=$('setup'),logged=!!uid;let b=$('frb');
  if(host&&logged&&!b){b=document.createElement('button');b.id='frb';b.type='button';b.setAttribute('aria-label','Teman');b.textContent='👥';b.onclick=()=>open();document.body.appendChild(b)}
  if(b){const vis=logged&&host&&!host.hidden;b.hidden=!vis;const ac=$('acct');if(ac&&!ac.hidden)b.style.left=Math.round(ac.getBoundingClientRect().right+8)+'px';
    const n=FR.filter(x=>x.st==='pending'&&!x.mine).length+INV.filter(x=>!DISM.has(x.id)).length+(window.AWChat?AWChat.unreadTotal():0),i=b.querySelector('i');
    if(n){if(!i)b.insertAdjacentHTML('beforeend',`<i>${n}</i>`);else i.textContent=n}else if(i)i.remove()}
  const live=INV.filter(x=>!DISM.has(x.id)&&Date.now()-new Date(x.created_at).getTime()<TTL);
  const c=$('frt');
  live.forEach(iv=>{if(c&&c.querySelector('[data-iv="'+iv.id+'"]'))return;
    const g=G[iv.game]||{n:iv.game,e:'🎮'};
    const d=toast('',`<span>${g.e} <b>${E(iv.from_name)}</b> mengajak main <b>${E(g.n)}</b></span><button data-a="y">Terima</button><button class="no" data-a="n">Tolak</button>`);
    d.dataset.iv=iv.id;
    d.querySelector('[data-a="y"]').onclick=()=>{d.remove();accept(iv)};
    d.querySelector('[data-a="n"]').onclick=()=>{d.remove();decline(iv)};
    setTimeout(()=>{d.remove();DISM.add(iv.id)},Math.max(1000,TTL-(Date.now()-new Date(iv.created_at).getTime())))});
  if(isOpen&&!(document.activeElement&&document.activeElement.tagName==='INPUT'))render()}

async function open(o){
  o=o||{};
  if(o.game&&G[o.game])game=o.game;else{try{const g=localStorage.getItem('aw_fgame');if(G[g])game=g}catch(e){}}
  tab='f';res=undefined;note='';shell();showP();
  if(!O()||!O().configured()){body('<h3>👥 Teman belum aktif</h3><p>Isi <b>supabase-config.js</b> dan jalankan <b>supabase-friends.sql</b>.</p><button class="sec" data-f="close" style="width:100%">OK</button>');return}
  body('<h3>👥 Teman</h3><p>Memuat…</p>');
  for(let i=0;i<50&&booting;i++)await new Promise(r=>setTimeout(r,100));
  const ok=await boot();if(!isOpen)return;
  if(!ok){if(O().user()){body(`<h3>👥 Teman</h3><div class="frn">${E(note||'Gagal memuat data teman.')}</div><button data-f="retry" style="width:100%;margin-top:8px">🔄 Coba Lagi</button><button class="sec" data-f="close" style="width:100%;margin-top:8px">Tutup</button>`);return}uid=null;return render()}
  await refresh();render()}

/* ---------- jaga tetap sinkron ---------- */
setInterval(()=>{
  try{
    if(!uid&&O()&&O().user&&O().user()&&!booting)boot();
    if(uid&&O()&&!O().user()){uid=null;booted='';ME=null;FR=[];INV=[];PRES={};try{rch&&sb.removeChannel(rch);pch&&sb.removeChannel(pch)}catch(e){}rch=pch=null;ui()}
    if(uid){track();const m=O().me();if(JSON.stringify([m.name,m.ph||''])!==lastProf)syncProf().then(r=>{ME=one(r)}).catch(()=>{})}}
  catch(e){}},3000);
setInterval(()=>{if(uid&&!document.hidden)refresh()},15000);
setInterval(()=>{if(uid)ui()},4000);
/* daftar teman ringkas untuk menu profil */
function mini(){
  css();if(!uid){boot().catch(()=>{});return ''}
  const fr=FR.filter(x=>x.st==='accepted').sort((a,b)=>(presOf(b.uid)?1:0)-(presOf(a.uid)?1:0)),inc=FR.filter(x=>x.st==='pending'&&!x.mine).length;
  const r=fr.slice(0,6).map(f=>{const pr=presOf(f.uid),dot=pr?(pr==='idle'?'on':'pl'):'',lbl=pr?({idle:'Online',lobby:'Di lobi',play:'Sedang main'}[pr]||'Online'):'Offline';
    return `<div class="frr"><div class="fa">${av(f.p)}<i class="dot ${dot}"></i></div><div class="fi"><b>${E(f.p.display_name||'Pemain')}</b><small>${lbl}${f.p.username?' · @'+E(f.p.username):''}</small></div></div>`}).join('');
  return `<div class="pfl">Teman (${fr.length})${inc?` · ${inc} permintaan baru`:''}</div><div class="frl" style="max-height:170px;color:inherit">${r||'<small>Belum ada teman.</small>'}${fr.length>6?`<small>+${fr.length-6} lainnya</small>`:''}</div>`}
window.addEventListener('aw:chat-unread',()=>{try{ui()}catch(e){}});
window.FRD={open,ready:true,refresh,mini,invite,hide:hideP,toast:t=>toast(t),nameOf:u=>{const f=FR.find(x=>x.uid===u);return f?{name:f.p.display_name||'Teman',photo:photo(f.p)}:null}};
})();
