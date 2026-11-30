/* Allwapoly - CAWATUR (catur 3D bergaya Nusantara)
   Mode: Lawan Bot (4 level) · 2 Pemain 1 perangkat · Online (ruang Supabase yang sama dengan Ludo & Ular Tangga)
   Skill opsional: Langkah Ganda, Perisai, Beku, Tukar Posisi, Petunjuk.
   Butuh: catur-engine.js (aturan + AI), catur.css, aset papan catur-papan*.webp dan bidak <set>-<bidak>.webp (set: cj Jawa, cs Minang, bt Banten, lp Lampung, kl Kalimantan, pp Papua).
   Menu 🎨 Bidak & Papan: pilih set untuk putih & hitam + tema papan (disimpan di aw_cw_pref; online memakai pilihan host lewat G.ss / G.bd).
   Antarmuka online: window.CATUR.og = {init, show, apply, skip, stop} (dipanggil online-game.js). */
(()=>{
'use strict';
const ENG=window.CWENG;if(!ENG)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const LET='.PNBRQK';
const NM={P:'pion',N:'kuda',B:'menteri',R:'benteng',Q:'ratu',K:'raja'};
/* ---- set bidak & tema papan (bisa dipilih di menu 🎨 Bidak & Papan) ---- */
const SETS={cj:{n:'Jawa'},cs:{n:'Minang'},bt:{n:'Banten'},lp:{n:'Lampung'},kl:{n:'Kalimantan'},pp:{n:'Papua'}};
const SET_IDS=['cj','cs','bt','lp','kl','pp'];
const BDS={
 a:{n:'Ukiran Kayu',f:'catur-papan.webp',ba:.9625,gl:.0875,gt:.0814,gw:.824,gh:.8355},
 bt:{n:'Banten',f:'catur-papan-bt.webp',ba:1.024,gl:0.1225,gt:0.1214,gw:0.7617,gh:0.7565},
 lp:{n:'Lampung',f:'catur-papan-lp.webp',ba:0.956,gl:0.1014,gt:0.0846,gw:0.8052,gh:0.8303}};
const BD_IDS=['a','bt','lp'];
const SIDE=[{w:'putih'},{w:'hitam'}];
[0,1].forEach(i=>Object.defineProperties(SIDE[i],{p:{get:()=>look().ss[i]},n:{get:()=>SETS[look().ss[i]].n}}));
const PH={cj:{P:1.2,N:1.3,B:1.45,R:1.25,Q:1.5,K:1.55},cs:{P:1.15,N:1.3,B:1.4,R:1.0,Q:1.45,K:1.5},lp:{P:1.2,N:1.05,B:1.45,R:1.25,Q:1.5,K:1.55},bt:{P:1.2,N:1.27,B:1.45,R:1.21,Q:1.5,K:1.55},kl:{P:1.2,N:1.28,B:1.45,R:1.25,Q:1.5,K:1.55},pp:{P:1.2,N:1.3,B:1.45,R:1.2,Q:1.5,K:1.55}};   /* tinggi gambar (satuan lebar petak) */
const LV=[{n:'Mudah',e:'🙂',d:1,noise:140,ms:300},{n:'Sedang',e:'🤔',d:2,noise:20,ms:700},{n:'Sulit',e:'😎',d:3,noise:0,ms:1600},{n:'Master',e:'🧠',d:6,noise:0,ms:2800}];
const SK=[
 {k:'d',e:'⚡',n:'Langkah Ganda',d:'Jalan dua kali berturut-turut. Langkah pertama tidak boleh memberi skak.',max:1},
 {k:'s',e:'🛡️',n:'Perisai',d:'Satu bidakmu (bukan Raja) kebal dimakan selama giliran lawan berikutnya.',max:1},
 {k:'f',e:'❄️',n:'Beku',d:'Satu bidak lawan (bukan Raja) tidak bisa jalan pada giliran lawan berikutnya.',max:1},
 {k:'w',e:'🔀',n:'Tukar Posisi',d:'Tukar tempat dua bidakmu (bukan Raja). Memakai giliranmu.',max:1},
 {k:'h',e:'💡',n:'Petunjuk',d:'Minta saran langkah terbaik dari mesin catur.',max:3}];
const TILTS=[50,34,64];
const START='rnbqkbnrpppppppp'+'.'.repeat(32)+'PPPPPPPPRNBQKBNR';

/* ================= state permainan (G) =================
   G = {g:'catur',gid,b:64 huruf (HURUF BESAR=putih/Jawa, kecil=hitam/Minang),t:kursi yang jalan(0|1),cr,enp,hm,fm,last:[dari,ke],
        hs:[hash posisi],over,win(kursi|-1),why,pl:[{name,av,id}],cap:[captured oleh 0, oleh 1],lm:teks langkah,
        sk:{on,u:[{d,s,f,w,h},{...}],sh,shs,fz,fzs,su,ex}}
   Catatan: nama field "ep" & "seq" dipakai online-game.js, jadi en-passant memakai "enp". */
const dec=s=>{const b=new Int8Array(64);for(let i=0;i<64;i++){const c=s[i];if(c!=='.'){const k=LET.indexOf(c.toUpperCase());b[i]=c===c.toUpperCase()?k:-k}}return b};
const enc=b=>{let s='';for(let i=0;i<64;i++){const v=b[i];s+=v?(v>0?LET[v]:LET[-v].toLowerCase()):'.'}return s};
const col=ch=>ch===ch.toUpperCase()?0:1;                       /* huruf besar = kursi 0 */
const clone=o=>JSON.parse(JSON.stringify(o));
const sqn=i=>'abcdefgh'[i&7]+(8-(i>>3));
function hash(G){const k=G.b+'|'+G.t+'|'+G.cr+'|'+G.enp;let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const mkU=()=>({d:1,s:1,f:1,w:1,h:3});
function newG(pl,skOn,lk){
  lk=lk||prefLook();
  const G={g:'catur',gid:Math.random().toString(36).slice(2,8),b:START,t:0,cr:15,enp:-1,hm:0,fm:1,last:null,hs:[],over:0,win:-1,why:'',
    pl,ss:lk.ss.slice(),bd:lk.bd,cap:['',''],lm:'',sk:{on:skOn?1:0,u:[mkU(),mkU()],sh:-1,shs:-1,fz:-1,fzs:-1,su:0,ex:0}};
  G.hs.push(hash(G));return G}
const toE=G=>({b:dec(G.b),s:G.t,cr:G.cr,enp:G.enp,hm:G.hm,fm:G.fm});
function mods(G){const k=G.sk,m={sh:-1,fz:-1,ex:0};
  if(k.sh>=0&&k.shs!==G.t)m.sh=k.sh;if(k.fz>=0&&k.fzs!==G.t)m.fz=k.fz;if(k.ex)m.ex=1;return m}
const legal=G=>ENG.legalMoves(toE(G),mods(G));
const lcol=(b,i)=>b[i]>0?0:1;

function judge(G){                 /* tentukan menang / seri setelah giliran berpindah ke G.t */
  const e=toE(G),mv=mods(G);let ms=ENG.legalMoves(e,mv);
  if(!ms.length&&(mv.sh>=0||mv.fz>=0)){                    /* skill Beku/Perisai tidak boleh membuat pat */
    const m0=ENG.legalMoves(e,null);
    if(m0.length){if(mv.sh>=0)G.sk.sh=-1;if(mv.fz>=0)G.sk.fz=-1;ms=m0}}
  if(!ms.length){G.over=1;if(ENG.inCheck(e)){G.win=1-G.t;G.why='mat'}else{G.win=-1;G.why='pat'}return}
  if(G.hm>=100){G.over=1;G.win=-1;G.why='50';return}
  const h=G.hs[G.hs.length-1];if(G.hs.filter(x=>x===h).length>=3){G.over=1;G.win=-1;G.why='rep';return}
  if(ENG.insufficient(e.b)){G.over=1;G.win=-1;G.why='ins'}}
function passTurn(G,mover){
  G.t=1-mover;const k=G.sk;k.su=0;k.ex=0;
  if(k.sh>=0&&k.shs!==mover)k.sh=-1;
  if(k.fz>=0&&k.fzs!==mover)k.fz=-1;
  judge(G)}
function applyMove(G,m){
  const e=toE(G),mover=G.t,b0=e.b;
  const capv=b0[m.t]||((m.x&2)?b0[m.t+(mover?-8:8)]:0);
  const ne=ENG.make(e,m),G2=clone(G),k=G2.sk;
  G2.b=enc(ne.b);G2.cr=ne.cr;G2.enp=ne.enp;G2.hm=ne.hm;G2.fm=ne.fm;G2.last=[m.f,m.t];
  if(capv)G2.cap[mover]+=capv>0?LET[capv]:LET[-capv].toLowerCase();
  if(k.sh===m.f)k.sh=m.t;
  const pv=Math.abs(b0[m.f]);
  G2.lm=SIDE[mover].n+': '+NM[LET[pv]]+' '+sqn(m.f)+(capv?' ✕ ':' → ')+sqn(m.t)+(m.p?' ⇒ '+NM[LET[m.p]]:'')+((m.x&1)?' (rokade)':'');
  if(k.ex){                                                /* Langkah Ganda: giliran tetap di pemain yang sama */
    k.ex=0;G2.enp=-1;G2.hs.push(hash(G2));
    const g3=toE(G2);
    if(ENG.legalMoves(g3,{sh:-1,fz:-1,ex:0}).length)return G2;
    G2.hs.pop()}
  passTurn(G2,mover);G2.hs.push(hash(G2));
  if(!G2.over){const h=G2.hs[G2.hs.length-1];if(G2.hs.filter(x=>x===h).length>=3){G2.over=1;G2.win=-1;G2.why='rep'}}
  return G2}
function endG(G,win,why){const g=clone(G);g.over=1;g.win=win;g.why=why;g.sk.ex=0;return g}

/* ---------- skill ---------- */
function skCheck(G,k){
  if(!G.sk.on)return'Skill tidak aktif di permainan ini.';
  if(G.over)return'Permainan sudah selesai.';
  if(k!=='h'&&G.sk.su)return'Hanya boleh 1 skill per giliran.';
  if(!(G.sk.u[G.t][k]>0))return'Skill ini sudah habis.';return''}
function skDouble(G){
  const er=skCheck(G,'d');if(er)return{err:er};
  const G2=clone(G);G2.sk.u[G.t].d--;G2.sk.su=1;G2.sk.ex=1;
  if(!legal(G2).length)return{err:'Tidak ada langkah yang cocok untuk Langkah Ganda.'};
  return G2}
function skShield(G,sq){
  const er=skCheck(G,'s');if(er)return{err:er};
  const ch=G.b[sq];if(ch==='.'||col(ch)!==G.t||ch.toUpperCase()==='K')return{err:'Pilih bidakmu sendiri (selain Raja).'};
  const G2=clone(G);G2.sk.u[G.t].s--;G2.sk.su=1;G2.sk.sh=sq;G2.sk.shs=G.t;return G2}
function skFreeze(G,sq){
  const er=skCheck(G,'f');if(er)return{err:er};
  const ch=G.b[sq];if(ch==='.'||col(ch)===G.t||ch.toUpperCase()==='K')return{err:'Pilih bidak lawan (selain Raja).'};
  const G2=clone(G);G2.sk.u[G.t].f--;G2.sk.su=1;G2.sk.fz=sq;G2.sk.fzs=G.t;
  const e=toE(G2);e.s=1-G.t;e.enp=-1;
  if(!ENG.legalMoves(e,{sh:-1,fz:sq,ex:0}).length)return{err:'Lawan akan kehabisan langkah. Pilih bidak lain.'};
  return G2}
function fixCR(b,cr){
  if((cr&1)&&!(b[60]===6&&b[63]===4))cr&=~1;if((cr&2)&&!(b[60]===6&&b[56]===4))cr&=~2;
  if((cr&4)&&!(b[4]===-6&&b[7]===-4))cr&=~4;if((cr&8)&&!(b[4]===-6&&b[0]===-4))cr&=~8;return cr}
function skSwap(G,a,c){
  const er=skCheck(G,'w');if(er)return{err:er};
  const A=G.b[a],B=G.b[c];
  if(a===c||A==='.'||B==='.'||col(A)!==G.t||col(B)!==G.t||A.toUpperCase()==='K'||B.toUpperCase()==='K')return{err:'Pilih dua bidakmu (selain Raja).'};
  if(A===B)return{err:'Kedua bidak sama, pilih yang berbeda.'};
  const b=dec(G.b),t=b[a];b[a]=b[c];b[c]=t;
  for(const i of[a,c])if(Math.abs(b[i])===1&&((i>>3)===0||(i>>3)===7))return{err:'Pion tidak boleh mendarat di barisan ujung.'};
  const ks=ENG.kingSq(b,G.t);if(ks<0||ENG.attacked(b,ks,1-G.t))return{err:'Rajamu akan terkena skak.'};
  const G2=clone(G),mover=G.t;
  G2.sk.u[mover].w--;G2.b=enc(b);G2.cr=fixCR(b,G.cr);G2.enp=-1;G2.hm=G.hm+1;G2.last=[a,c];
  G2.lm=SIDE[mover].n+': 🔀 menukar '+NM[A.toUpperCase()==='P'?'P':A.toUpperCase()]+' & '+NM[B.toUpperCase()]+' ('+sqn(a)+' ↔ '+sqn(c)+')';
  G2.fm=G.fm+(mover?1:0);passTurn(G2,mover);G2.hs.push(hash(G2));return G2}

/* ================= suara ================= */
let AC=null,SND=LS('aw_cwsnd')!==0;
function ac(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}return AC}
function tone(f,d,ty,v,at){const a=ac();if(!a||!SND)return;try{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+(at||0);
  o.type=ty||'sine';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v||.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function snd(k){
  if(k==='mv'){tone(190,.07,'triangle',.18);tone(130,.09,'sine',.14,.04)}
  else if(k==='cp'){tone(110,.14,'square',.12);tone(70,.2,'triangle',.2,.03)}
  else if(k==='ck'){tone(660,.12,'square',.07);tone(880,.18,'square',.07,.12)}
  else if(k==='sk'){[520,660,880,1040].forEach((f,i)=>tone(f,.16,'sine',.1,i*.07))}
  else if(k==='sel')tone(420,.05,'sine',.06);
  else if(k==='win'){[523,659,784,1046].forEach((f,i)=>tone(f,.28,'triangle',.14,i*.14))}
  else if(k==='lose'){[392,330,262].forEach((f,i)=>tone(f,.3,'triangle',.14,i*.18))}
  else if(k==='dr'){[440,440].forEach((f,i)=>tone(f,.2,'sine',.1,i*.2))}}

/* ================= variabel UI ================= */
let G=null,M={mode:'bot',me:0,lv:1},LM=[],sel=-1,pick=null,hintM=null,hintT=0;
let flip=false,TL=LS('aw_cwtl')||TILTS[0],els={},sqs=[],hist=[],thinking=false,botT=0,tok=0,W=null,wid=0,wcb={},fin='',dragEnd=0;
const pref=Object.assign({lv:1,side:0,sk:0,ws:'cj',bs:'cs',bd:'a'},LS('aw_cw_pref')||{});
function fixLook(ws,bs,bd){if(!SETS[ws])ws='cj';if(!SETS[bs]||bs===ws)bs=ws==='cs'?'cj':'cs';if(!BDS[bd])bd='a';return{ss:[ws,bs],bd}}
const prefLook=()=>fixLook(pref.ws,pref.bs,pref.bd);                       /* pilihan di menu (dipakai saat membuat game baru) */
const look=()=>G?(G.ss?fixLook(G.ss[0],G.ss[1],G.bd):fixLook('cj','cs','a')):prefLook();           /* tampilan game yang sedang berjalan */
const savePref=()=>LS('aw_cw_pref',pref);
const imgOf=ch=>SIDE[col(ch)].p+'-'+NM[ch.toUpperCase()]+'.webp';
const OGX=()=>window.OGX;
const online=()=>M.mode==='online';
const canAct=()=>!!G&&!G.over&&(M.mode==='local'||G.t===M.me)&&!thinking&&(!online()||(OGX()&&OGX().mine(M.me)));

/* ================= menu ================= */
function menuEl(){let e=$('cwm');if(!e){e=document.createElement('div');e.id='cwm';e.hidden=true;document.body.appendChild(e);
  e.addEventListener('click',onMenu);e.addEventListener('pointerdown',()=>ac(),{once:true})}return e}
const saved=()=>{const s=LS('aw_cw_save');return s&&s.G&&!s.G.over?s:null};
function skToggle(){return`<div class="sgk rw cwsg"><div style="flex:1"><b>✨ Skill (opsional)</b>Bantuan spesial tiap pemain. Berlaku juga saat kamu jadi host online.</div><button data-c="sk" class="${pref.sk?'on':''}">${pref.sk?'AKTIF':'MATI'}</button></div>
  <button class="bk" data-c="skl" style="margin-top:7px;padding:6px;font-size:13px">📖 Lihat daftar skill</button>`}
function skList(){return`<div class="skd">${SK.map(s=>`<div><b>${s.e} ${s.n}</b> · ${s.max}× per pemain<br>${s.d}</div>`).join('')}</div><button class="bk" data-c="skx">Tutup daftar</button>`}
const lookSummary=()=>{const l=prefLook();return SETS[l.ss[0]].n+' vs '+SETS[l.ss[1]].n+' · Papan '+BDS[l.bd].n};
function lookView(){
  const l=prefLook();
  const row=(c,cur)=>SET_IDS.map(id=>`<button data-c="${c}" data-v="${id}" class="${cur===id?'on':''}"><img src="${id}-raja.webp" alt=""><small>${SETS[id].n}</small></button>`).join('');
  return `<h3>🎨 Bidak &amp; Papan</h3>
  <div class="rw"><span>⬜ Bidak Putih (jalan duluan)</span><div class="cwst">${row('ws',l.ss[0])}</div></div>
  <div class="rw"><span>⬛ Bidak Hitam</span><div class="cwst">${row('bs',l.ss[1])}</div></div>
  <div class="rw"><span>🪵 Tema Papan</span><div class="cwbt">${BD_IDS.map(id=>`<button data-c="bd" data-v="${id}" class="${l.bd===id?'on':''}"><i style="background-image:url(${BDS[id].f})"></i><small>${BDS[id].n}</small></button>`).join('')}</div></div>
  <div class="info">Memilih set yang sedang dipakai sisi lain akan menukar keduanya. Saat main online, pilihan <b>host</b> yang dipakai.</div>
  <button class="bk" data-c="lkx" style="margin-top:9px">✔ Selesai</button>`}
let lastView='main';          /* tampilan menu sebelum membuka daftar skill */
function menu(view){
  const e=menuEl();view=view||'main';if(view!=='skl'&&view!=='look')lastView=view;
  const lk0=prefLook();
  let h=`<div class="cwc"><img class="cwl" src="logo-cawatur.webp" alt="Cawatur">`;
  if(view==='main'){
    const sv=saved();
    h+=`<div class="mm">${sv?`<button class="mb gr" data-c="resume"><i>▶️</i><span><b>Lanjutkan</b><small>${sv.M.mode==='bot'?'Lawan Bot '+LV[sv.M.lv].n:'2 Pemain'} · langkah ke-${sv.G.fm}</small></span></button>`:''}
    <button class="mb" data-c="bot"><i>🤖</i><span><b>Lawan Bot</b><small>4 tingkat kesulitan · pilih sisi &amp; bidak</small></span></button>
    <button class="mb" data-c="local"><i>👥</i><span><b>2 Pemain</b><small>Gantian di satu perangkat</small></span></button>
    <button class="mb bl" data-c="online"><i>🌐</i><span><b>Online</b><small>Main bareng teman beda perangkat · buat atau gabung ruang</small></span></button>
    <button class="mb pu" data-c="look"><i>🎨</i><span><b>Bidak &amp; Papan</b><small>${lookSummary()}</small></span></button></div>
    ${skToggle()}<div class="info">Putih = Kerajaan ${SETS[lk0.ss[0]].n} · Hitam = Kerajaan ${SETS[lk0.ss[1]].n}</div>
    <button class="bk" data-c="close" style="margin-top:9px">← Kembali ke Menu</button>`}
  else if(view==='skl'){h+=`<h3>✨ Daftar Skill</h3>${skList()}`}
  else if(view==='look'){h+=lookView()}
  else{
    const bot=view==='setup-bot';
    h+=`<h3>${bot?'🤖 Lawan Bot':'👥 2 Pemain'}</h3>`;
    if(bot)h+=`<div class="rw"><span>Tingkat bot</span><div class="cwsg">${LV.map((l,i)=>`<button data-c="lv" data-v="${i}" class="${pref.lv===i?'on':''}">${l.e}<br>${l.n}</button>`).join('')}</div></div>
      <div class="rw"><span>Kamu main sebagai</span><div class="cwsg"><button data-c="sd" data-v="0" class="${pref.side===0?'on':''}"><img src="${lk0.ss[0]}-raja.webp" alt="">${SETS[lk0.ss[0]].n}</button><button data-c="sd" data-v="1" class="${pref.side===1?'on':''}"><img src="${lk0.ss[1]}-raja.webp" alt="">${SETS[lk0.ss[1]].n}</button><button data-c="sd" data-v="2" class="${pref.side===2?'on':''}">🎲<br>Acak</button></div></div>`;
    h+=skToggle()+`<div class="mm" style="margin-top:10px"><button class="mb gr" data-c="go" data-v="${bot?'bot':'local'}"><i>▶️</i><span><b>Mulai Main</b><small>Putih (${SETS[lk0.ss[0]].n}) jalan lebih dulu</small></span></button></div><button class="bk pu" data-c="look" style="margin-bottom:7px">🎨 Bidak &amp; Papan: ${lookSummary()}</button><button class="bk" data-c="main">← Kembali</button>`}
  e.innerHTML=h+'</div>';e.hidden=false}
function onMenu(ev){
  const b=ev.target.closest('[data-c]');if(!b){if(ev.target===$('cwm'))$('cwm').hidden=true;return}
  const c=b.dataset.c,v=b.dataset.v;ac();
  if(c==='close')$('cwm').hidden=true;
  else if(c==='main')menu('main');
  else if(c==='bot')menu('setup-bot');
  else if(c==='local')menu('setup-local');
  else if(c==='sk'){pref.sk=pref.sk?0:1;savePref();menu(lastView)}
  else if(c==='skl')menu('skl')
  else if(c==='skx'||c==='lkx')menu(lastView)
  else if(c==='look')menu('look')
  else if(c==='ws'||c==='bs'){const o=c==='ws'?'bs':'ws';if(pref[o]===v)pref[o]=pref[c];pref[c]=v;const l=prefLook();pref.ws=l.ss[0];pref.bs=l.ss[1];savePref();menu('look')}
  else if(c==='bd'){pref.bd=v;savePref();menu('look')}
  else if(c==='lv'){pref.lv=+v;savePref();menu('setup-bot')}
  else if(c==='sd'){pref.side=+v;savePref();menu('setup-bot')}
  else if(c==='go')startOff(v);
  else if(c==='resume')resume();
  else if(c==='online'){$('cwm').hidden=true;if(window.OGAME)OGAME.open('catur')}}

/* ================= mulai / lanjut ================= */
function myName(){try{const m=window.ONL&&ONL.me&&ONL.me();if(m&&m.name)return m.name}catch(e){}return LS('aw_oname')||'Kamu'}
function myAv(){try{const m=window.ONL&&ONL.me&&ONL.me();if(m&&Number.isInteger(m.av))return m.av}catch(e){}return 0}
function startOff(mode){
  $('cwm').hidden=true;
  let me=0,pl;
  if(mode==='bot'){me=pref.side===2?(Math.random()<.5?0:1):pref.side;
    pl=[0,1].map(i=>i===me?{name:myName(),av:myAv()}:{name:'Bot '+LV[pref.lv].n,av:(myAv()+3)%8,bot:1})}
  else{const lk=prefLook();pl=[{name:'Pemain '+SETS[lk.ss[0]].n,av:0},{name:'Pemain '+SETS[lk.ss[1]].n,av:1}]}
  G=newG(pl,pref.sk);M={mode,me,lv:pref.lv};hist=[];hintM=null;
  openGame(me===1&&mode==='bot');}
function resume(){const s=saved();if(!s){menu('main');return}
  $('cwm').hidden=true;G=s.G;M=s.M;hist=[];openGame(M.mode==='bot'&&M.me===1)}
const saveOff=()=>{if(online())return;if(!G||G.over)LS('aw_cw_save',null);else LS('aw_cw_save',{G,M})};

/* ================= layar permainan ================= */
function ui(){
  if($('cw'))return;
  const d=document.createElement('div');d.id='cw';d.hidden=true;
  d.innerHTML=`<div class="hud" id="cwh1"><div class="av"><img id="cwa1" alt=""></div><div class="nm"><b id="cwn1"></b><small id="cws1"></small><div class="cp" id="cwc1"></div></div><span class="chip no" id="cwp1"></span><button class="xb" data-w="exit" aria-label="Keluar">✕</button></div>
  <div class="scene" id="cwsc"><div class="cwbn" id="cwban" hidden><span id="cwbt"></span><button data-w="pcancel">Batal</button></div><div class="cwboard" id="cwbd"><div class="grid" id="cwgr"></div></div></div>
  <div class="hud me" id="cwh0"><div class="av"><img id="cwa0" alt=""></div><div class="nm"><b id="cwn0"></b><small id="cws0"></small><div class="cp" id="cwc0"></div></div><span class="chip no" id="cwp0"></span></div>
  <div class="act"><button data-w="undo" id="cwb-u">↩<small>Batal</small></button><button data-w="cam">📷<small>Sudut</small></button><button data-w="flip">🔄<small>Putar</small></button><button data-w="skill" class="sk" id="cwb-s">✨<small>Skill</small></button><button data-w="draw" class="rs">🤝<small>Seri</small></button><button data-w="resign" class="rs">🏳️<small>Menyerah</small></button><button data-w="snd" id="cwb-m">🔊<small>Suara</small></button></div>`;
  document.body.appendChild(d);
  const gr=$('cwgr');
  for(let i=0;i<64;i++){const s=document.createElement('div');s.className='sq';s.dataset.sq=i;gr.appendChild(s);sqs[i]=s}
  d.addEventListener('click',onGame);
  const sc=$('cwsc');let ds=null;
  sc.addEventListener('pointerdown',e=>{ds={y:e.clientY,t:TL,m:0}});
  sc.addEventListener('pointermove',e=>{if(!ds)return;const dy=e.clientY-ds.y;if(!ds.m&&Math.abs(dy)<12)return;ds.m=1;setTilt(ds.t-dy*.22,true)});
  const up=()=>{if(ds&&ds.m){dragEnd=Date.now();LS('aw_cwtl',Math.round(TL))}ds=null};
  sc.addEventListener('pointerup',up);sc.addEventListener('pointercancel',up);
  addEventListener('resize',()=>{if(!d.hidden)fit()});
  if(window.ResizeObserver)new ResizeObserver(()=>{if(!d.hidden)fit()}).observe(d);
}
function preload(){const lk=look();lk.ss.forEach(id=>['P','N','B','R','Q','K'].forEach(k=>{new Image().src=id+'-'+NM[k]+'.webp'}));new Image().src=BDS[lk.bd].f}
/* pasang tema papan (gambar + posisi kisi 8x8) sesuai pilihan */
function applyLook(){const d=$('cw');if(!d)return;const lk=look(),b=BDS[lk.bd],st=d.style;d.dataset.bd=lk.bd;
  st.setProperty('--bimg','url('+b.f+')');['ba','gl','gt','gw','gh'].forEach(k=>st.setProperty('--'+k,b[k]));preload()}
function setTilt(v,live){TL=Math.max(16,Math.min(70,v));$('cw').style.setProperty('--tl',TL+'deg');fit()}
const BA=()=>(BDS[look().bd]||BDS.a).ba;
function fit(){
  const sc=$('cwsc'),bd=$('cwbd'),d=$('cw');if(!sc||!bd||!d)return;
  const Wd=d.clientWidth,H=d.clientHeight-$('cwh1').offsetHeight-$('cwh0').offsetHeight-d.querySelector('.act').offsetHeight;
  if(!Wd||H<120)return;
  const t=TL*Math.PI/180,sn=Math.sin(t),cs=Math.cos(t),P=Math.max(900,Wd*3.2);
  let bw=Wd*.98,ph=0;
  for(let i=0;i<8;i++){
    const h2=BA()/2*bw,sNear=P/(P-h2*sn),sFar=P/(P+h2*sn);
    ph=h2*cs*(sNear+sFar);
    const w=Wd*.985/sNear,hh=(H-bw*.2)/(.4813*cs*(sNear+sFar));
    bw=Math.max(200,Math.min(bw,w,hh>0?hh:bw))}
  const h2=BA()/2*bw,sNear=P/(P-h2*sn),sFar=P/(P+h2*sn);ph=h2*cs*(sNear+sFar);
  sc.style.height=Math.min(H,ph+bw*.24)+'px';
  sc.style.perspective=P+'px';sc.style.perspectiveOrigin='50% 46%';
  bd.style.setProperty('--bw',bw+'px');d.style.setProperty('--tl',TL+'deg')}
function openGame(fl){
  ui();const d=$('cw');flip=!!fl;
  Object.keys(els).forEach(k=>els[k].el.remove());els={};sel=-1;pick=null;thinking=false;fin='';hintM=null;
  d.classList.toggle('onl',online());applyLook();
  d.hidden=false;document.body.classList.add('cwplay');fit();setTimeout(fit,120);setTimeout(fit,500);try{document.fonts&&document.fonts.ready.then(()=>{if(!d.hidden)fit()})}catch(e){}
  syncPieces(null);LM=canView()?legal(G):[];if(M.mode==='local'||(M.mode==='bot'&&G.t===M.me))snap();
  marks();hud();banner();
  if(!G.over)maybeBot()}
const canView=()=>!!G&&!G.over;
function closeGame(){
  clearTimeout(botT);tok++;thinking=false;if(W){try{W.terminate()}catch(e){}W=null;wcb={}}
  const d=$('cw');if(d)d.hidden=true;const t=$('cwd');if(t)t.hidden=true;document.body.classList.remove('cwplay');G=null}

/* ---------- gambar papan ---------- */
const vpos=i=>{const r=i>>3,c=i&7;return flip?[7-r,7-c]:[r,c]};
const lsq=(vr,vc)=>flip?(7-vr)*8+(7-vc):vr*8+vc;
function place(el,i){const[vr,vc]=vpos(i);if(el.classList.contains('pc')){el.style.setProperty('--x',vc);el.style.setProperty('--y',vr)}else{el.style.left=vc*12.5+'%';el.style.top=vr*12.5+'%'}}
function layoutSquares(){sqs.forEach((s,i)=>place(s,i))}
function mkPiece(ch,i,cls){
  const el=document.createElement('div');el.className='pc'+(cls?' '+cls:'');el.dataset.sq=i;
  const set=SIDE[col(ch)].p;el.style.setProperty('--ph',PH[set][ch.toUpperCase()]);
  el.innerHTML='<img alt="" draggable="false"><b class="bdg" hidden></b>';el.firstChild.src=imgOf(ch);place(el,i);
  $('cwgr').appendChild(el);return el}
function syncPieces(last){
  layoutSquares();
  const nb=G.b,old=els,nw={},used={};
  if(last===null){                                    /* gambar ulang dari nol (tanpa animasi) */
    Object.keys(old).forEach(k=>old[k].el.remove());
    for(let i=0;i<64;i++)if(nb[i]!=='.')nw[i]={el:mkPiece(nb[i],i),ch:nb[i]};
    els=nw;return}
  for(let i=0;i<64;i++){const ch=nb[i];if(ch!=='.'&&old[i]&&old[i].ch===ch){nw[i]=old[i];used[i]=1}}
  for(let i=0;i<64;i++){
    const ch=nb[i];if(ch==='.'||nw[i])continue;let src=-1;
    if(last&&last[1]===i&&old[last[0]]&&!used[last[0]]){const oc=old[last[0]].ch;if(oc===ch||(oc.toUpperCase()==='P'&&col(oc)===col(ch)))src=last[0]}
    if(src<0){let bd=99;Object.keys(old).forEach(j=>{j=+j;if(used[j]||old[j].ch!==ch||nb[j]===ch)return;const dd=Math.abs((j>>3)-(i>>3))+Math.abs((j&7)-(i&7));if(dd<bd){bd=dd;src=j}})}
    if(src>=0){const o=old[src];used[src]=1;nw[i]=o;o.el.dataset.sq=i;
      if(o.ch!==ch){o.ch=ch;o.el.firstChild.src=imgOf(ch);const set=SIDE[col(ch)].p;o.el.style.setProperty('--ph',PH[set][ch.toUpperCase()]);o.el.classList.add('nw');setTimeout(()=>o.el.classList.remove('nw'),500)}
      place(o.el,i);o.el.classList.remove('hop');void o.el.offsetWidth;o.el.classList.add('hop');setTimeout(()=>o.el.classList.remove('hop'),480)}
    else{nw[i]={el:mkPiece(ch,i,'nw'),ch};const el=nw[i].el;setTimeout(()=>el.classList.remove('nw'),500)}}
  Object.keys(old).forEach(j=>{if(!used[j]){const el=old[j].el;el.classList.add('dead');setTimeout(()=>el.remove(),520)}});
  els=nw}
function marks(){
  if(!G)return;
  const e=toE(G),ks=ENG.kingSq(e.b,G.t),ck=!G.over&&ks>=0&&ENG.attacked(e.b,ks,1-G.t);
  const tg={},cp={},pk={};
  if(sel>=0)LM.forEach(m=>{if(m.f===sel){if(G.b[m.t]!=='.'||(m.x&2))cp[m.t]=1;else tg[m.t]=1}});
  if(pick&&canAct()){
    for(let i=0;i<64;i++){const ch=G.b[i];if(ch==='.'||ch.toUpperCase()==='K'||i===pick.a)continue;
      const mine=col(ch)===G.t;if(pick.k==='f'?!mine:mine)pk[i]=1}}
  const sh=G.sk.sh,fz=G.sk.fz;
  for(let i=0;i<64;i++){
    let c='sq';
    if(G.last&&(G.last[0]===i||G.last[1]===i))c+=' lm';
    if(ck&&i===ks)c+=' ck';
    if(i===sel||(pick&&pick.a===i))c+=' sl';
    if(tg[i])c+=' tg';else if(cp[i])c+=' cp';
    if(pk[i])c+=' pk';
    if(hintM&&(hintM.f===i||hintM.t===i))c+=' hn';
    sqs[i].className=c;
    const o=els[i];if(o){const cl=o.el.classList;
      cl.toggle('sel',i===sel);cl.toggle('pkb',!!pk[i]);cl.toggle('sh',i===sh&&sh>=0);cl.toggle('fz',i===fz&&fz>=0);
      const bg=o.el.querySelector('.bdg');const t=(i===sh&&sh>=0)?'🛡️':(i===fz&&fz>=0)?'❄️':'';bg.textContent=t;bg.hidden=!t;cl.remove('dim')}}
  Object.keys(tg).forEach(t=>{const[vr,vc]=vpos(+t);if(vr>=7)return;const f=lsq(vr+1,vc),o=els[f];if(o&&!cp[f]&&f!==sel)o.el.classList.add('dim')})}

/* ---------- HUD ---------- */
function hud(){
  if(!G)return;
  const bot=(online()||M.mode==='bot')?M.me:(flip?1:0),top=1-bot;
  [[bot,0],[top,1]].forEach(([seat,n])=>{
    const p=G.pl[seat]||{},st=SIDE[seat];
    $('cwa'+n).src=st.p+'-raja.webp';
    $('cwn'+n).textContent=(p.name||'Pemain')+((M.mode!=='local'&&seat===M.me&&p.name!=='Kamu')?' (kamu)':'');
    $('cws'+n).textContent='Kerajaan '+st.n+' · '+st.w;
    const cp=G.cap[seat].split('').sort((a,b)=>ENG.VAL[LET.indexOf(b.toUpperCase())]-ENG.VAL[LET.indexOf(a.toUpperCase())]);
    $('cwc'+n).innerHTML=cp.map(ch=>`<img src="${imgOf(ch)}" alt="">`).join('');
    const h=$('cwh'+n),ch=$('cwp'+n),on=!G.over&&G.t===seat;
    h.classList.toggle('on',on);
    const e=toE(G),ks=ENG.kingSq(e.b,G.t),ck=on&&ks>=0&&ENG.attacked(e.b,ks,1-G.t);
    ch.className='chip'+(on?(ck?' ck':''):' no');
    ch.textContent=G.over?'Selesai':on?(ck?'⚠️ SKAK!':(thinking?'🤔 Berpikir…':(canAct()?'👆 Giliranmu':'⏳ Giliran'))):'Menunggu';
    if(on&&!ck&&!thinking&&M.mode==='local')ch.textContent='👆 Giliran'});
  const k=G.sk,u=k.u[M.mode==='local'?G.t:M.me];
  $('cwb-s').style.display=k.on?'':'none';
  $('cwb-s').classList.toggle('rd',!!(k.on&&canAct()&&!k.su&&u&&(u.d||u.s||u.f||u.w)));
  $('cwb-u').style.display=online()?'none':'';
  $('cwb-m').firstChild.textContent=SND?'🔊':'🔇'}
function banner(){
  const b=$('cwban');if(!b)return;
  if(pick){b.hidden=false;$('cwbt').textContent=({s:'🛡️ Pilih bidakmu yang ingin dilindungi',f:'❄️ Pilih bidak lawan yang ingin dibekukan',w:pick.a<0?'🔀 Pilih bidakmu yang pertama':'🔀 Sekarang pilih bidakmu yang kedua'})[pick.k]}
  else if(G&&G.sk.ex&&canAct()){b.hidden=false;$('cwbt').textContent='⚡ Langkah Ganda: jalan dua kali!';b.querySelector('button').style.display='none'}
  else{b.hidden=true;b.querySelector('button').style.display=''}}
let tt=0;
function toast(t,bad){let e=$('cwt');if(!e){e=document.createElement('div');e.id='cwt';document.body.appendChild(e)}
  e.className=bad?'bad':'';e.textContent=t;void e.offsetWidth;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2600)}

/* ---------- input ---------- */
function onGame(ev){
  const w=ev.target.closest('[data-w]');
  if(w){act(w.dataset.w);return}
  if(Date.now()-dragEnd<300)return;
  const s=ev.target.closest('.scene [data-sq]');if(!s)return;
  onSq(+s.dataset.sq)}
function onSq(sq){
  ac();if(!G||G.over)return;
  if(!canAct()){return}
  if(pick)return pickSq(sq);
  if(sel>=0){
    const ms=LM.filter(m=>m.f===sel&&m.t===sq);
    if(ms.length){if(ms.length>1&&ms[0].p)return promoAsk(ms);return doMove(ms[0])}}
  const ch=G.b[sq];
  if(ch!=='.'&&col(ch)===G.t&&sq!==sel){sel=sq;snd('sel')}else sel=-1;
  hintM=null;marks()}
function doMove(m){sel=-1;hintM=null;const G2=applyMove(G,m);commit(G2,{net:1,mv:m})}
function commit(G2,o){
  o=o||{};const old=G;G=G2;pick=null;sel=-1;
  const cp=G.cap[0].length+G.cap[1].length>old.cap[0].length+old.cap[1].length;
  syncPieces(G.last||0);
  LM=G.over?[]:legal(G);
  const e=toE(G),ks=ENG.kingSq(e.b,G.t);
  if(!G.over&&ks>=0&&ENG.attacked(e.b,ks,1-G.t))snd('ck');else if(cp)snd('cp');else if(G.last&&G.last!==old.last)snd('mv');
  noteSkills(old,G);
  marks();hud();banner();
  if(online()&&o.net&&OGX())OGX().push(G);
  if(M.mode==='local'||(M.mode==='bot'&&G.t===M.me&&!G.over))snap();
  saveOff();
  if(G.over){finish();return}
  maybeBot()}
const snap=()=>{hist.push(JSON.stringify(G));if(hist.length>90)hist.shift()};
function noteSkills(a,b){
  const who=(b.pl[a.t]&&b.pl[a.t].name)||SIDE[a.t].n;
  for(const k of SK){const x=a.sk.u[a.t][k.k],y=b.sk.u[a.t][k.k];
    if(y<x&&k.k!=='h'){snd('sk');toast(k.e+' '+who+' memakai '+k.n+'!');return}}}

/* ---------- promosi ---------- */
function promoAsk(ms){
  const set=SIDE[G.t].p;
  dlg(`<h3>👑 Naik Pangkat</h3><p>Pion sampai ujung! Pilih bidak pengganti:</p><div class="pp">${[5,4,3,2].map(p=>`<button data-d="pr" data-v="${p}"><img src="${set}-${NM[LET[p]]}.webp" alt=""><small>${NM[LET[p]]}</small></button>`).join('')}</div>`,
    (k,v)=>{if(k==='pr'){const m=ms.find(x=>x.p===+v);hideDlg();if(m)doMove(m)}})}

/* ---------- dialog ---------- */
let dcb=null;
function dlg(h,cb){let e=$('cwd');if(!e){e=document.createElement('div');e.id='cwd';document.body.appendChild(e);
  e.addEventListener('click',ev=>{const b=ev.target.closest('[data-d]');if(!b)return;ac();if(dcb)dcb(b.dataset.d,b.dataset.v)})}
  dcb=cb;e.innerHTML='<div class="cwc">'+h+'</div>';e.hidden=false}
function hideDlg(){const e=$('cwd');if(e)e.hidden=true;dcb=null}
const askYN=(txt,yes,cb)=>dlg(`<p style="font-size:16px;margin-top:4px">${txt}</p><button class="gr" data-d="y">${yes}</button><button class="sec" data-d="n">Batal</button>`,k=>{hideDlg();if(k==='y')cb()});

/* ---------- tombol aksi ---------- */
function act(a){
  ac();
  if(a==='exit')return exitAsk();
  if(a==='pcancel'){pick=null;marks();banner();return}
  if(a==='cam'){const i=(TILTS.indexOf(Math.round(TL))+1)%TILTS.length;setTilt(TILTS[i]);LS('aw_cwtl',TILTS[i]);return}
  if(a==='flip'){if(!G)return;flip=!flip;layoutSquares();Object.keys(els).forEach(i=>place(els[i].el,i));hud();marks();return}
  if(a==='snd'){SND=!SND;LS('aw_cwsnd',SND?1:0);hud();snd('sel');return}
  if(!G)return;
  if(a==='undo')return undo();
  if(a==='skill')return skillSheet();
  if(a==='resign')return resignAsk();
  if(a==='draw')return drawAsk()}
function exitAsk(){
  if(!G||G.over){if(online()&&OGX())OGX().exit();else leave();return}
  if(online())askYN('Keluar dari permainan online = menyerah dan <b>tanpa hadiah koin</b>. Yakin?','Ya, keluar',()=>{
    try{localStorage.setItem('aw_left',JSON.stringify(G.gid))}catch(e){}
    {const g=endG(G,1-M.me,'res');G=g;if(OGX())OGX().push(G,true)}
    setTimeout(()=>{if(OGX())OGX().exit()},700)});
  else askYN('Keluar ke menu? Permainan tersimpan dan bisa dilanjutkan.','Keluar',()=>{saveOff();leave()})}
function leave(){closeGame();if(!online())menu('main')}
function resignAsk(){
  if(!G||G.over)return;
  const who=M.mode==='local'?G.t:M.me;
  askYN(`${M.mode==='local'?'Pemain '+SIDE[who].n:'Kamu'} menyerah?`,'🏳️ Ya, menyerah',()=>{
    if(online()&&G.t!==M.me){if(OGX())OGX().net({k:'res'});const g=endG(G,1-M.me,'res');commitLocalOnly(g);return}
    commit(endG(G,1-who,'res'),{net:1})})}
function commitLocalOnly(g){G=g;marks();hud();finish()}
function drawAsk(){
  if(!G||G.over)return;
  if(M.mode==='bot'){
    askYN('Tawarkan seri ke bot?','🤝 Tawarkan',()=>{
      const bs=1-M.me,e=toE(G);e.s=bs;const sc=ENG.evalSide(e);
      if(sc<=-60){toast('🤖 Bot menerima seri.');commit(endG(G,-1,'agr'),{})}else toast('🤖 Bot menolak: masih mau lanjut!',true)})}
  else if(M.mode==='local')askYN('Kedua pemain sepakat seri?','🤝 Ya, seri',()=>commit(endG(G,-1,'agr'),{}));
  else askYN('Tawarkan seri ke lawan?','🤝 Tawarkan',()=>{if(OGX())OGX().net({k:'dro'});toast('Tawaran seri terkirim…')})}
function undo(){
  if(online()||!G||thinking||hist.length<2)return toast('Belum ada langkah untuk dibatalkan.',true);
  hist.pop();const p=hist[hist.length-1];G=JSON.parse(p);fin='';sel=-1;pick=null;hintM=null;hideDlg();
  syncPieces(G.last||0);LM=legal(G);marks();hud();banner();saveOff()}

/* ---------- menu skill ---------- */
function skillSheet(){
  if(!G||!G.sk.on)return;
  const seat=M.mode==='local'?G.t:M.me,u=G.sk.u[seat],ok=canAct()&&!pick;
  dlg(`<h3>✨ Skill ${M.mode==='local'?SIDE[seat].n:''}</h3><div class="sl">${SK.map(s=>{
      const n=u[s.k],dis=!ok||!(n>0)||(s.k!=='h'&&G.sk.su);
      return`<button data-d="sk" data-v="${s.k}" ${dis?'disabled':''}><i>${s.e}</i><span><b>${s.n}</b><small>${s.d}</small></span><em>${n}×</em></button>`}).join('')}</div>
    <p style="margin:8px 0 0;font-size:12px">${ok?(G.sk.su?'Skill giliran ini sudah terpakai.':'Pilih skill, lalu ikuti petunjuk di layar.'):'Skill hanya bisa dipakai saat giliranmu.'}</p><button class="sec" data-d="x">Tutup</button>`,
    (k,v)=>{hideDlg();if(k!=='sk')return;useSkill(v)})}
function useSkill(k){
  if(!canAct())return;
  if(k==='d'){const r=skDouble(G);if(r.err)return toast(r.err,true);snd('sk');commit(r,{net:1});toast('⚡ Langkah Ganda aktif! Jalan dua kali.');return}
  if(k==='h')return hint();
  pick={k,a:-1};sel=-1;hintM=null;marks();banner()}
function pickSq(sq){
  const ch=G.b[sq];let r;
  if(pick.k==='s')r=skShield(G,sq);
  else if(pick.k==='f')r=skFreeze(G,sq);
  else{
    if(pick.a<0){if(ch==='.'||col(ch)!==G.t||ch.toUpperCase()==='K')return toast('Pilih bidakmu (selain Raja).',true);pick.a=sq;snd('sel');marks();banner();return}
    r=skSwap(G,pick.a,sq)}
  if(r.err){toast(r.err,true);if(pick&&pick.k==='w'&&sq===pick.a){pick.a=-1;marks();banner()}return}
  snd('sk');commit(r,{net:1})}
function hint(){
  const G2=clone(G);G2.sk.u[G.t].h--;commit(G2,{net:1});
  thinking=true;hud();const my=tok;
  askEngine(toE(G),mods(G),LV[2],m=>{
    thinking=false;if(my!==tok||!G||G.over)return;
    if(!m){hud();return}
    hintM=m;marks();hud();toast('💡 Saran: '+NM[LET[Math.abs(dec(G.b)[m.f])]]+' '+sqn(m.f)+' → '+sqn(m.t));
    clearTimeout(hintT);hintT=setTimeout(()=>{hintM=null;if(G)marks()},6000)})}

/* ================= bot ================= */
function askEngine(e,mv,lv,cb){
  const id=++wid,st={b:Array.from(e.b),s:e.s,cr:e.cr,enp:e.enp,hm:e.hm,fm:e.fm};
  const run=()=>setTimeout(()=>{let m=null;try{m=ENG.best(e,mv,lv)}catch(x){}if(m)delete m.o;cb(m)},40);
  if(W===null&&window.Worker&&!askEngine.bad){try{W=new Worker('catur-engine.js');
    W.onmessage=ev=>{const f=wcb[ev.data.id];delete wcb[ev.data.id];if(f)f(ev.data.mv)};
    W.onerror=()=>{askEngine.bad=1;try{W.terminate()}catch(x){}W=null;const c=Object.values(wcb);wcb={};c.forEach(f=>f(undefined))}}catch(x){W=null;askEngine.bad=1}}
  if(!W)return run();
  wcb[id]=m=>{if(m===undefined){run();return}cb(m)};
  W.postMessage({id,st,mods:mv,lv})}
function maybeBot(){
  if(M.mode!=='bot'||!G||G.over||G.t===M.me)return;
  thinking=true;hud();clearTimeout(botT);const my=++tok;
  botT=setTimeout(()=>{if(my!==tok||!G||G.over)return;botTurn(my)},600)}
function botTurn(my){
  if(G.sk.on){const r=botSkill();if(r&&!r.err){commit(r,{});thinking=true;hud();botT=setTimeout(()=>{if(my===tok&&G&&!G.over)botGo(my)},900);return}}
  botGo(my)}
function botGo(my){
  askEngine(toE(G),mods(G),LV[M.lv],m=>{
    if(my!==tok||!G||G.over||G.t===M.me)return;
    thinking=false;
    if(!m){const L=legal(G);m=L[0]}
    if(!m){hud();return}
    if(m.p)m.p=5;                                           /* bot selalu promosi jadi ratu */
    const L=legal(G),ok=L.find(x=>x.f===m.f&&x.t===m.t&&x.p===m.p)||L.find(x=>x.f===m.f&&x.t===m.t);
    commit(applyMove(G,ok||L[0]),{})})}
function botSkill(){
  const k=G.sk,s=G.t,u=k.u[s];if(k.su)return null;
  const e=toE(G),b=e.b,en=1-s,V=ENG.VAL;
  if(u.s>0&&Math.random()<.75){
    let bs=-1,bv=0;
    for(let i=0;i<64;i++){const v=b[i];if(!v||(v>0?0:1)!==s)continue;const a=Math.abs(v);if(a===6||V[a]<300)continue;
      const att=ENG.lva(b,i,en);if(att&&(att<V[a]||!ENG.lva(b,i,s))&&V[a]>bv){bv=V[a];bs=i}}
    if(bs>=0){const r=skShield(G,bs);if(!r.err)return r}}
  if(u.f>0&&Math.random()<.6){
    const ee={b,s:en,cr:e.cr,enp:-1,hm:0,fm:e.fm},ms=ENG.gen(ee,null,true);let bst=null;
    for(const m of ms){const tv=Math.abs(b[m.t]),mv=Math.abs(b[m.f]);if(!tv||tv===6||mv===6)continue;
      const g=V[tv]-(ENG.lva(b,m.t,s)?V[mv]:0);if(g>=200&&(!bst||g>bst.g))bst={sq:m.f,g}}
    if(bst){const r=skFreeze(G,bst.sq);if(!r.err)return r}}
  if(u.d>0&&G.fm>8&&Math.random()<.12){const r=skDouble(G);if(!r.err)return r}
  return null}

/* ================= akhir permainan ================= */
const WHY={mat:'Skakmat!',pat:'Pat: tidak ada langkah legal (seri).','50':'Seri: aturan 50 langkah.',rep:'Seri: posisi berulang 3 kali.',ins:'Seri: bidak tidak cukup untuk skakmat.',agr:'Seri disepakati.'};
function finish(){
  if(!G||fin===G.gid)return;fin=G.gid;saveOff();
  const g=G;
  setTimeout(()=>{
    if(!G||G!==g&&G.gid!==g.gid)return;
    const w=g.win,dr=w<0;let tl,cls='',why=WHY[g.why]||'';
    if(g.why==='res')why=(M.mode==='local'?'Pemain '+SIDE[1-w].n+' menyerah.':(w===M.me?'Lawan menyerah.':'Kamu menyerah.'));
    if(dr){tl='🤝 Seri';cls='draw';snd('dr')}
    else if(M.mode==='local'){tl='🏆 '+SIDE[w].n+' menang!';snd('win')}
    else if(w===M.me){tl='🏆 Kamu Menang!';snd('win')}
    else{tl='😵 Kamu Kalah';cls='lose';snd('lose')}
    let extra='';
    if(M.mode==='bot'){
      let rank=dr?0:(w===M.me?1:2);
      try{if(window.AWD)AWD.rec({id:'cw'+g.gid,game:'catur',rank:rank||2,n:2,online:0})}catch(e){}
      if(w===M.me){
        if(M.lv>=1){try{if(window.GCH&&GCH.rankHtml)extra=GCH.rankHtml({id:'cw'+g.gid,rank:1})}catch(e){}}
        else extra='<p style="font-size:12.5px;color:#7a5230">Menang di level Mudah belum dapat koin. Coba level Sedang ke atas!</p>'}}
    else if(online())extra='<p style="font-size:12.5px;color:#7a5230">🪙 Hadiah koin dikirim otomatis (kalau sudah login Google).</p>';
    dlg(`<h3 class="${cls}">${tl}</h3><p>${E(why)}</p><p style="font-size:13px;color:#7a5230">${E(g.lm||'')}</p>${extra}
      ${online()?'<button data-d="out">🏠 Keluar</button>':'<button class="gr" data-d="again">🔁 Main Lagi</button><button data-d="see" class="sec">👀 Lihat Papan</button><button data-d="out" class="sec">🏠 Menu Cawatur</button>'}`,
      k=>{hideDlg();if(k==='out'){if(online()){if(OGX())OGX().exit()}else leave()}
        else if(k==='again'){const m=M.mode;if(m==='bot'||m==='local'){closeGame();startOff(m)}}})},900)}

/* ================= antarmuka online (dipanggil online-game.js) ================= */
function onNet(d,s){
  if(!G||!d||G.over)return;
  if(d.k==='res'){const g=endG(G,M.me,'res');commit(g,{net:1})}
  else if(d.k==='dro'){snd('dr');dlg(`<h3 class="draw">🤝 Tawaran Seri</h3><p>${E((G.pl[s]||{}).name||'Lawan')} menawarkan seri. Terima?</p><button class="gr" data-d="y">Terima Seri</button><button class="sec" data-d="n">Tolak</button>`,k=>{hideDlg();
      if(k==='y')commit(endG(G,-1,'agr'),{net:1});else if(OGX())OGX().net({k:'drn'})})}
  else if(d.k==='drn')toast('Lawan menolak tawaran seri.',true)}
const og={
  init(pl){
    const players=[0,1].map(i=>({name:(pl[i]&&pl[i].name)||'Pemain',av:pl[i]&&pl[i].av!=null?pl[i].av:i,id:pl[i]&&pl[i].id}));
    const g=newG(players,(LS('aw_cw_pref')||{}).sk);return g},
  show(st,seat){
    ui();$('cwm')&&($('cwm').hidden=true);
    G=clone(st);M={mode:'online',me:seat,lv:0};hist=[];
    if(OGX())OGX().sub(onNet);
    openGame(seat===1)},
  apply(st){
    if(!G){return og.show(st,M.me)}
    const old=G;G=clone(st);pick=null;sel=-1;hideDlg();
    const cp=G.cap[0].length+G.cap[1].length>old.cap[0].length+old.cap[1].length;
    syncPieces(G.last||0);LM=G.over?[]:legal(G);
    const e=toE(G),ks=ENG.kingSq(e.b,G.t);
    if(!G.over&&ks>=0&&ENG.attacked(e.b,ks,1-G.t))snd('ck');else if(cp)snd('cp');else if(G.last&&(!old.last||G.last[0]!==old.last[0]||G.last[1]!==old.last[1]))snd('mv');
    noteSkills(old,G);marks();hud();banner();
    if(G.over)finish()},
  skip(st){
    const g=clone(st),p=g.t;g.sk.ex=0;g.enp=-1;passTurn(g,p);g.hs.push(hash(g));return g},
  stop(){closeGame()}};

/* ================= pintu masuk dari menu utama ================= */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-catur]')){ac();lastView='main';menu('main')}});
window.CATUR={og,open:()=>menu('main'),_t:{newG,applyMove,legal,skShield,skFreeze,skSwap,skDouble,toE,judge}};
})();
