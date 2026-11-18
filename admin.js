/* ALLWAPOLY: pengaturan game dari server + menu admin.
   Pengaturan dibaca semua pemain (tabel aw_settings). Menu admin hanya muncul untuk
   email yang terdaftar di tabel aw_admins, dan semua perubahan diperiksa ulang di server. */
(function(){
'use strict';
const CK='aw_cfg_v1';
const DEF={startBonus:0,salary:60,priceK:0.5,botWin:40,botExtra:10,botCap:80,botLose:10,onWin:100,onExtra:20,onCap:220,onLose:30,isuOn:true,announce:''};
const RNG={startBonus:[-300,5000],salary:[10,500],priceK:[0,1],botWin:[0,1000],botExtra:[0,500],botCap:[0,5000],botLose:[0,1000],onWin:[0,2000],onExtra:[0,1000],onCap:[0,10000],onLose:[0,2000]};
const FIELDS=[
 ['g','Ekonomi game'],
 ['startBonus','Tambahan uang awal semua pemain',1,'satuan'],
 ['salary','Gaji melewati Mulai',1,'satuan'],
 ['priceK','Kekuatan pengali harga class (0 = sama, 1 = penuh)',0.05,''],
 ['g','Hadiah koin gacha: lawan bot'],
 ['botWin','Menang (dasar)',1,''],['botExtra','Tambahan per bot ekstra',1,''],['botCap','Batas maksimum menang',1,''],['botLose','Kalah / ikut main',1,''],
 ['g','Hadiah koin gacha: online'],
 ['onWin','Menang (dasar)',1,''],['onExtra','Tambahan per pemain ekstra',1,''],['onCap','Batas maksimum menang',1,''],['onLose','Kalah / ikut main',1,'']
];
let C=Object.assign({},DEF);
function san(o){const r=Object.assign({},DEF);if(o&&typeof o==='object'){for(const k in RNG){const raw=o[k];if(raw===null||raw===''||raw===undefined)continue;const v=+raw;if(isFinite(v))r[k]=Math.min(RNG[k][1],Math.max(RNG[k][0],v))}
 if(typeof o.isuOn==='boolean')r.isuOn=o.isuOn;if(typeof o.announce==='string')r.announce=o.announce.slice(0,140)}return r}
try{C=san(JSON.parse(localStorage.getItem(CK)))}catch(e){}
function apply(){
 try{window.GCH&&GCH.cfg&&GCH.cfg(C)}catch(e){}
 try{window.AWS_APPLY&&window.AWS_APPLY()}catch(e){}
 const a=document.getElementById('ann');if(a){a.textContent=C.announce||'';a.hidden=!C.announce}
}
async function load(){
 const u=window.AW_SUPABASE;if(!u||!u.url)return;
 try{
  const r=await fetch(u.url+'/rest/v1/aw_settings?id=eq.1&select=data',{headers:{apikey:u.anonKey,Authorization:'Bearer '+u.anonKey},cache:'no-store'});
  if(!r.ok)return;const j=await r.json();
  if(j&&j[0]){C=san(j[0].data);try{localStorage.setItem(CK,JSON.stringify(j[0].data))}catch(e){}apply()}
 }catch(e){}
}
window.AWS={get:(k,d)=>(k in C?C[k]:d),all:()=>Object.assign({},C),reload:load};

/* ---------- admin ---------- */
let ADM=false,AU=undefined;
const $=id=>document.getElementById(id);
const rp=v=>'Rp'+Math.round(v*10000).toLocaleString('id-ID');
function sb(){try{return window.ONL&&ONL.sb&&ONL.sb()}catch(e){return null}}
function mkBtn(host,cls){
 if(!host||host.querySelector('.admb'))return;
 const b=document.createElement('button');b.className='admb '+cls;b.type='button';b.textContent='🛠️ Admin';b.addEventListener('click',openPanel);
 const help=host.querySelector('[data-a="help"]');help?host.insertBefore(b,help):host.appendChild(b)}
function showBtns(){
 document.querySelectorAll('.admb').forEach(b=>b.remove());
 if(!ADM)return;
 mkBtn($('hdr'),'ah');
 const s=$('setup');if(s){const b=document.createElement('button');b.className='admb as';b.type='button';b.textContent='🛠️ Admin';b.addEventListener('click',openPanel);s.appendChild(b)}
}
async function check(){
 const O=window.ONL;if(!O||!O.uid)return;
 let u=null;try{u=O.uid()}catch(e){}
 if(u===AU)return;
 const client=sb();if(u&&!client)return;           /* tunggu klien Supabase siap */
 AU=u;ADM=false;
 if(u&&client){try{const {data,error}=await client.rpc('aw_is_admin');ADM=!error&&data===true}catch(e){}}
 showBtns();
}
function row(f,val){
 const [k,l,st,un]=f;
 const w=document.createElement('label');w.className='adr';
 const s=document.createElement('span');s.textContent=l;
 const i=document.createElement('input');i.type='number';i.id='ad_'+k;i.step=st;i.min=RNG[k][0];i.max=RNG[k][1];i.value=val;i.inputMode='decimal';
 w.appendChild(s);w.appendChild(i);
 if(un==='satuan'){const p=document.createElement('em');p.id='adp_'+k;const up=()=>{p.textContent='= '+rp(+i.value||0)};i.addEventListener('input',up);up();w.appendChild(p)}
 return w}
function openPanel(){
 if(!ADM||$('adm'))return;
 const o=document.createElement('div');o.id='adm';
 const c=document.createElement('div');c.className='adc';
 c.innerHTML='<h3>🛠️ Menu Admin</h3><p class="adh">Perubahan berlaku untuk game baru di semua pemain.</p><div class="adb"></div><div class="adf"><button class="ads" type="button">💾 Simpan</button><button class="adx2" type="button">↩️ Isi default</button><button class="adx" type="button">Tutup</button></div>';
 const body=c.querySelector('.adb');
 FIELDS.forEach(f=>{if(f[0]==='g'){const h=document.createElement('h4');h.textContent=f[1];body.appendChild(h)}else body.appendChild(row(f,C[f[0]]))});
 const h1=document.createElement('h4');h1.textContent='Kartu & pengumuman';body.appendChild(h1);
 const cb=document.createElement('label');cb.className='adr';cb.innerHTML='<span>Kartu isu nasional aktif</span><input type="checkbox" id="ad_isuOn">';body.appendChild(cb);cb.querySelector('input').checked=!!C.isuOn;
 const an=document.createElement('label');an.className='adr col';an.innerHTML='<span>Pengumuman di menu awal (maks 140 huruf, kosongkan untuk menyembunyikan)</span><input type="text" id="ad_announce" maxlength="140">';body.appendChild(an);an.querySelector('input').value=C.announce||'';
 const h2=document.createElement('h4');h2.textContent='Tambah / kurangi koin gacha';body.appendChild(h2);
 const cn=document.createElement('div');cn.className='adr col';cn.innerHTML='<input type="email" id="ad_mail" placeholder="email akun (Google)" autocapitalize="off" autocomplete="off"><input type="number" id="ad_amt" placeholder="jumlah koin (negatif = kurangi)" inputmode="numeric"><button class="adc2" type="button">🪙 Proses koin</button>';body.appendChild(cn);
 const msg=document.createElement('div');msg.id='adm_msg';body.appendChild(msg);
 const say=(t,ok)=>{msg.textContent=t;msg.className=ok?'ok':'bad'};
 /* === KREDIT + PESAN GLOBAL === */
 let CR=[];
 const cs=document.createElement('div');cs.className='adcr';
 cs.innerHTML='<h4>Kelola Ungkapan Terima Kasih</h4><div class="adr col"><input id="cr_name" maxlength="60" placeholder="Nama"><input id="cr_role" maxlength="40" placeholder="Peran/Kategori (mis. Top Supporter)"><input id="cr_msg" maxlength="140" placeholder="Pesan singkat (opsional)"><button class="adc2" type="button" id="cr_add">➕ Tambah ke Credits</button></div><div id="cr_list"></div><h4>Pesan global (pop up pemain online)</h4><div class="adr col"><input id="bc_txt" maxlength="200" placeholder="Isi pesan"><button class="adc2" type="button" id="bc_send">📢 Kirim ke pemain online</button></div>';
 body.insertBefore(cs,msg);
 const crDraw=()=>{
  const L=cs.querySelector('#cr_list');L.innerHTML='';
  CR.forEach((r,i)=>{
   const d=document.createElement('div');d.className='adr col';
   d.innerHTML='<input class="n" maxlength="60"><input class="r" maxlength="40"><input class="m" maxlength="140"><div><button class="up" type="button">↑</button><button class="dn" type="button">↓</button><button class="sv" type="button">💾 Simpan</button><button class="rm" type="button">Hapus</button></div>';
   d.querySelector('.n').value=r.name;d.querySelector('.r').value=r.role||'';d.querySelector('.m').value=r.message||'';
   d.querySelector('.sv').onclick=async()=>{const cl=sb();if(!cl)return;
    const n=d.querySelector('.n').value.trim();if(!n){say('Nama wajib diisi.',false);return}
    const {error}=await cl.from('game_credits').update({name:n,role:d.querySelector('.r').value.trim(),message:d.querySelector('.m').value.trim()}).eq('id',r.id);
    error?say('Gagal: '+error.message,false):(say('Tersimpan.',true),crLoad())};
   d.querySelector('.rm').onclick=async()=>{if(!confirm('Hapus '+r.name+'?'))return;const cl=sb();if(!cl)return;
    const {error}=await cl.from('game_credits').delete().eq('id',r.id);
    error?say('Gagal: '+error.message,false):(say('Dihapus.',true),crLoad())};
   const mv=dx=>async()=>{const j=i+dx;if(j<0||j>=CR.length)return;const cl=sb();if(!cl)return;
    [CR[i],CR[j]]=[CR[j],CR[i]];
    await Promise.all(CR.map((x,k)=>cl.from('game_credits').update({sort_order:k}).eq('id',x.id)));crLoad()};
   d.querySelector('.up').onclick=mv(-1);d.querySelector('.dn').onclick=mv(1);
   L.appendChild(d)})};
 const crLoad=async()=>{const cl=sb();if(!cl)return;
  const {data,error}=await cl.from('game_credits').select('*').order('sort_order').order('created_at');
  if(error){say('Gagal memuat kredit: '+error.message,false);return}
  CR=data||[];crDraw()};
 cs.querySelector('#cr_add').onclick=async()=>{const cl=sb();if(!cl){say('Belum terhubung ke server.',false);return}
  const n=$('cr_name').value.trim();if(!n){say('Nama wajib diisi.',false);return}
  const {error}=await cl.from('game_credits').insert({name:n,role:$('cr_role').value.trim(),message:$('cr_msg').value.trim(),sort_order:CR.length});
  if(error){say('Gagal: '+error.message,false);return}
  $('cr_name').value=$('cr_role').value=$('cr_msg').value='';say('Ditambahkan.',true);crLoad()};
 cs.querySelector('#bc_send').onclick=async()=>{const cl=sb();if(!cl)return;
  const t=$('bc_txt').value.trim();if(!t){say('Isi pesan dulu.',false);return}
  const {error}=await cl.from('game_broadcast').insert({message:t.slice(0,200)});
  error?say('Gagal: '+error.message,false):(say('Pesan terkirim ke pemain online.',true),$('bc_txt').value='')};
 crLoad();
 c.querySelector('.adx').onclick=()=>o.remove();
 o.addEventListener('click',e=>{if(e.target===o)o.remove()});
 c.querySelector('.adx2').onclick=()=>{FIELDS.forEach(f=>{if(f[0]!=='g'){const i=$('ad_'+f[0]);if(i){i.value=DEF[f[0]];i.dispatchEvent(new Event('input'))}}});$('ad_isuOn').checked=DEF.isuOn;$('ad_announce').value='';say('Terisi nilai default. Tekan Simpan untuk menerapkan.',true)};
 c.querySelector('.ads').onclick=async()=>{
  const p={};FIELDS.forEach(f=>{if(f[0]!=='g'){const i=$('ad_'+f[0]);if(i&&i.value!=='')p[f[0]]=+i.value}});
  p.isuOn=$('ad_isuOn').checked;p.announce=String($('ad_announce').value||'').trim().slice(0,140);
  const clean=san(p);const cl=sb();if(!cl){say('Belum terhubung ke server.',false);return}
  say('Menyimpan...',true);
  try{const {error}=await cl.rpc('aw_save_settings',{p:clean});
   if(error){say('Gagal: '+(error.message||'ditolak server'),false);return}
   C=clean;try{localStorage.setItem(CK,JSON.stringify(clean))}catch(e){}apply();
   FIELDS.forEach(f=>{if(f[0]!=='g'){const i=$('ad_'+f[0]);if(i){i.value=clean[f[0]];i.dispatchEvent(new Event('input'))}}});
   say('Tersimpan. Berlaku untuk game baru.',true)}catch(e){say('Gagal menyimpan.',false)}};
 c.querySelector('.adc2').onclick=async()=>{
  const em=String($('ad_mail').value||'').trim(),n=parseInt($('ad_amt').value,10);
  if(!/^\S+@\S+\.\S+$/.test(em)){say('Isi email yang benar.',false);return}
  if(!n||Math.abs(n)>1000000){say('Jumlah koin harus 1 sampai 1.000.000 (boleh negatif).',false);return}
  const cl=sb();if(!cl){say('Belum terhubung ke server.',false);return}
  say('Memproses...',true);
  try{const {data,error}=await cl.rpc('aw_add_coins',{p_email:em,p_amount:n});
   if(error){say('Gagal: '+(error.message||'ditolak server'),false);return}
   say('Berhasil. Saldo koin '+em+' sekarang '+Number(data).toLocaleString('id-ID')+'. Pemain perlu keluar lalu login lagi.',true)}catch(e){say('Gagal memproses.',false)}};
 o.appendChild(c);document.body.appendChild(o)}

function init(){apply();load();check();setInterval(check,2500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
