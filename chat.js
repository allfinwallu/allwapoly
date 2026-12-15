/* Allwapoly - Chat Teman. Pemain yang sudah berteman bisa saling kirim pesan & ajakan main.
   Notifikasi saat aplikasi tertutup dikirim oleh Edge Function push-notify (lihat supabase-chat.sql).
   Butuh: supabase-chat.sql, online.js (ONL), friends.js (FRD). */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const O=()=>window.ONL;
const QUICK=['🎮 Ayo main!','Online sekarang?','Gas Monopoli 🎩','Siap! 👍'];
let sb=null,uid=null,ch=null,peer=null,pinfo={},msgs=[],UN={},seen=new Set(),booting=0,sending=0,isOpen=0;

const rpc=async(n,a)=>{const {data,error}=await sb.rpc(n,a||{});if(error)throw error;return data};
const ERR={NOT_FRIENDS:'Kalian belum berteman.',TOO_FAST:'Terlalu cepat, tunggu sebentar.',EMPTY:'Pesan kosong.',NOT_LOGGED_IN:'Masuk dulu dengan Google.'};
const msgOf=e=>{const m=String(e&&e.message||e||'');for(const k in ERR)if(m.indexOf(k)>=0)return ERR[k];
  return /function|relation|schema cache|does not exist/i.test(m)?'Chat belum disiapkan. Jalankan supabase-chat.sql di Supabase.':m||'Terjadi kesalahan.'};
const total=()=>Object.values(UN).reduce((a,b)=>a+b,0);
const who=u=>{try{const n=window.FRD&&FRD.nameOf&&FRD.nameOf(u);if(n)return n}catch(e){}return pinfo[u]||{name:'Teman'}};

/* ---------- koneksi ---------- */
async function boot(){
  const o=O();if(!o||!o.configured||!o.configured()||booting)return;
  const u=o.user&&o.user();
  if(!u){if(uid)reset();return}
  if(uid===u.id&&sb)return;
  booting=1;
  try{await o.client();sb=o.sb();uid=u.id;listen();await unread()}
  catch(e){uid=null}
  finally{booting=0}}
function reset(){try{ch&&sb&&sb.removeChannel(ch)}catch(e){}ch=null;uid=null;UN={};msgs=[];peer=null;seen.clear();if(isOpen)close();badge()}
function listen(){
  try{ch&&sb.removeChannel(ch)}catch(e){}
  ch=sb.channel('awc-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'friend_messages',filter:'to_uid=eq.'+uid},p=>incoming(p.new)).subscribe()}
async function unread(){
  try{const r=await rpc('chat_unread');UN={};(r||[]).forEach(x=>UN[x.from_uid]=+x.n);badge()}catch(e){}}

/* ---------- pesan masuk ---------- */
function incoming(m){
  if(!m||seen.has(m.id))return;seen.add(m.id);
  if(isOpen&&peer===m.from_uid&&!document.hidden){msgs.push(m);paint();rpc('chat_mark_read',{p_from:peer}).catch(()=>{});return}
  UN[m.from_uid]=(UN[m.from_uid]||0)+1;badge();
  const w=who(m.from_uid);
  toast(`<span>💬 <b>${E(w.name)}</b>: ${E(String(m.body).slice(0,60))}</span><button data-a="y">Balas</button><button class="no" data-a="n">✕</button>`,d=>{
    d.querySelector('[data-a="y"]').onclick=()=>{d.remove();open(m.from_uid)};d.querySelector('[data-a="n"]').onclick=()=>d.remove()});
  try{navigator.vibrate&&navigator.vibrate(120)}catch(e){}}
function badge(){try{window.dispatchEvent(new Event('aw:chat-unread'))}catch(e){}}

/* ---------- tampilan ---------- */
function css(){if($('awccss'))return;const s=document.createElement('style');s.id='awccss';s.textContent=`
#awc{position:fixed;inset:0;z-index:2147483002;background:#000b;display:flex;align-items:flex-end;justify-content:center}
#awc[hidden]{display:none}
#awcc{background:var(--sf,#fff);color:var(--tx,#1d1d1f);width:min(480px,100%);height:min(88vh,100%);max-height:100%;display:flex;flex-direction:column;border-radius:18px 18px 0 0;box-shadow:0 -8px 30px #0008;padding-bottom:env(safe-area-inset-bottom,0px);font-size:14px}
#awc header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #8883}
#awc header b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}
#awc header img,#awc header .a0{width:34px;height:34px;border-radius:50%;object-fit:cover;background:#8883;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}
#awc button{font:inherit;cursor:pointer;border:0;border-radius:12px;padding:8px 12px;font-weight:700;background:#d4163c;color:#fff}
#awc button.sec{background:#8884;color:inherit}#awc button:disabled{opacity:.45}
#awl{flex:1;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:6px;-webkit-overflow-scrolling:touch}
.awm{max-width:80%;padding:8px 11px;border-radius:14px;line-height:1.35;word-break:break-word;white-space:pre-wrap}
.awm small{display:block;opacity:.65;font-size:10px;margin-top:2px;text-align:right}
.awm.me{align-self:flex-end;background:#d4163c;color:#fff;border-bottom-right-radius:4px}
.awm.th{align-self:flex-start;background:#8883;border-bottom-left-radius:4px}
.awe{margin:auto;text-align:center;opacity:.65;padding:20px}
#awq{display:flex;gap:6px;overflow-x:auto;padding:6px 12px 0}#awq button{flex:none;background:#8884;color:inherit;padding:6px 10px;font-size:13px;font-weight:600}
#awf{display:flex;gap:6px;padding:8px 12px}
#awi{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px 12px;border-radius:14px;border:2px solid #8886;background:transparent;color:inherit;box-sizing:border-box}
#awn{color:#c0392b;font-size:12px;padding:0 14px}
#awt{position:fixed;left:50%;transform:translateX(-50%);top:calc(56px + env(safe-area-inset-top,0px));z-index:2147483003;display:flex;flex-direction:column;gap:6px;width:min(420px,94vw)}
#awt .tb{background:var(--sf,#fff);color:var(--tx,#1d1d1f);border:2px solid #d4163c;border-radius:14px;padding:10px 12px;box-shadow:0 6px 20px #0006;display:flex;align-items:center;gap:8px;font-size:14px}
#awt .tb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}#awt button{font:inherit;border:0;border-radius:10px;padding:7px 10px;font-weight:700;cursor:pointer;background:#1d6b3a;color:#fff}#awt button.no{background:#8884;color:inherit}`;
  document.head.appendChild(s)}
function toast(html,fn){css();let c=$('awt');if(!c){c=document.createElement('div');c.id='awt';document.body.appendChild(c)}
  const d=document.createElement('div');d.className='tb';d.innerHTML=html;c.appendChild(d);fn&&fn(d);setTimeout(()=>d.remove(),7000)}
function shell(){css();let o=$('awc');if(o)return o;
  o=document.createElement('div');o.id='awc';o.hidden=true;
  o.innerHTML=`<div id="awcc"><header><button class="sec" data-c="back" aria-label="Kembali">←</button><span id="awa"></span><b id="awh"></b><button data-c="inv">🎮 Ajak</button></header>
  <div id="awl"></div><div id="awn"></div><div id="awq">${QUICK.map(q=>`<button data-c="q" data-v="${E(q)}">${E(q)}</button>`).join('')}</div>
  <div id="awf"><input id="awi" maxlength="500" placeholder="Tulis pesan…" autocomplete="off"><button data-c="send">Kirim</button></div></div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){const k=b.dataset.c;
    if(k==='back'){close();try{FRD.open()}catch(x){}}else if(k==='send')send();else if(k==='q')send(b.dataset.v);
    else if(k==='inv'){const p=peer;close();try{FRD.invite(p)}catch(x){}}}else if(e.target===o)close()});
  o.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='awi'){e.preventDefault();send()}});
  return o}
const hm=t=>{try{return new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
function paint(){
  const l=$('awl');if(!l)return;const bottom=l.scrollHeight-l.scrollTop-l.clientHeight<80||!l.children.length;
  l.innerHTML=msgs.length?msgs.map(m=>`<div class="awm ${m.from_uid===uid?'me':'th'}">${E(m.body)}<small>${hm(m.created_at)}</small></div>`).join(''):'<div class="awe">Belum ada pesan.<br>Sapa temanmu atau ajak main! 🎲</div>';
  if(bottom)l.scrollTop=l.scrollHeight}
function note(t){const n=$('awn');if(n)n.textContent=t||''}

/* ---------- aksi ---------- */
async function open(u,info){
  css();shell();
  if(info&&info.name)pinfo[u]={name:info.name,photo:info.photo||''};
  await boot();
  if(!uid){try{FRD.open()}catch(e){}return}
  peer=u;msgs=[];isOpen=1;$('awc').hidden=false;
  const w=who(u);$('awh').textContent=w.name;
  $('awa').innerHTML=w.photo?`<img src="${E(w.photo)}" alt="" referrerpolicy="no-referrer">`:'<span class="a0">👤</span>';
  note('');paint();
  try{try{window.FRD&&FRD.hide&&FRD.hide()}catch(e){}
    const {data,error}=await sb.from('friend_messages').select('*')
      .or(`and(from_uid.eq.${uid},to_uid.eq.${u}),and(from_uid.eq.${u},to_uid.eq.${uid})`).order('created_at',{ascending:false}).limit(60);
    if(error)throw error;
    msgs=(data||[]).reverse();msgs.forEach(m=>seen.add(m.id));paint();
    if(UN[u]){delete UN[u];badge();rpc('chat_mark_read',{p_from:u}).catch(()=>{})}}
  catch(e){note(msgOf(e))}
  setTimeout(()=>{const i=$('awi');i&&i.focus()},150)}
function close(){isOpen=0;peer=null;const o=$('awc');if(o)o.hidden=true}
async function send(text){
  if(sending||!peer)return;const i=$('awi');const t=String(text!=null?text:(i&&i.value)||'').trim();if(!t)return;
  sending=1;note('');
  try{const r=await rpc('send_friend_message',{p_to:peer,p_body:t.slice(0,500)});
    const m=Array.isArray(r)?r[0]:r;if(m&&m.id&&!seen.has(m.id)){seen.add(m.id);msgs.push(m);paint()}
    if(text==null&&i)i.value=''}
  catch(e){note(msgOf(e))}
  finally{sending=0}}
async function sync(){await boot();if(uid){await unread();if(isOpen&&peer){try{const {data}=await sb.from('friend_messages').select('*').or(`and(from_uid.eq.${uid},to_uid.eq.${peer}),and(from_uid.eq.${peer},to_uid.eq.${uid})`).order('created_at',{ascending:false}).limit(60);
    const fresh=(data||[]).reverse();if(fresh.length&&(fresh.length!==msgs.length||fresh[fresh.length-1].id!==(msgs[msgs.length-1]||{}).id)){msgs=fresh;fresh.forEach(m=>seen.add(m.id));paint();rpc('chat_mark_read',{p_from:peer}).catch(()=>{})}}catch(e){}}}}

setInterval(boot,3000);
setInterval(()=>{if(uid&&!document.hidden)unread()},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
window.AWChat={open,close,sync,ready:()=>!!uid,unread:u=>UN[u]||0,unreadTotal:total};
})();
