/* Allwapoly - Misi Harian, Streak Login & Statistik (v7.4)
   Data disimpan di objek gacha milik akun (GCH.ld()): g.dm = misi hari ini, g.sk = streak, g.st = statistik.
   Ikut tersimpan ke akun Google lewat mekanisme yang sama dengan koin. Butuh login (sama seperti koin).
   Hasil pertandingan dicatat lewat AWD.rec({id,game,rank,n,online}) yang dipanggil game saat selesai,
   dengan syarat yang sama seperti hadiah koin: ada lawan bot atau main online.
   Semua angka hadiah ada di bagian KONFIGURASI. */
(()=>{
'use strict';
/* ===== KONFIGURASI ===== */
const RW_TIER={easy:40,medium:60,hard:100};       /* koin per misi */
const RW_ALL=60;                                  /* bonus bila ketiga misi sudah diklaim */
const STREAK_RW=[30,40,50,60,80,100,200];         /* hadiah login hari ke-1..7, lalu mengulang */
const TIERS=['easy','medium','hard'];
const TIER_ICON={easy:'🟢',medium:'🟡',hard:'🔴'};
const GAMES={mono:{n:'Allwapoly',e:'🏙️'},ludo:{n:'Ludo',e:'🎲'},ut:{n:'Ular Tangga',e:'🐍'},uno:{n:'WAUNO',e:'🦅'},cong:{n:'Congklawa',e:'🐚'}};
const GK=Object.keys(GAMES);
/* ty: play = selesaikan | win = juara 1 | top2 = finis 2 besar (min. 3 pemain) | online | onwin | dist = game berbeda; g = khusus satu game */
const POOL={
 easy:[
  {k:'play1',t:'Selesaikan 1 pertandingan game apa saja',ty:'play',goal:1},
  {k:'mono1',t:'Selesaikan 1 pertandingan Allwapoly',ty:'play',g:'mono',goal:1},
  {k:'ludo1',t:'Selesaikan 1 pertandingan Ludo',ty:'play',g:'ludo',goal:1},
  {k:'ut1',t:'Selesaikan 1 pertandingan Ular Tangga',ty:'play',g:'ut',goal:1},
  {k:'uno1',t:'Selesaikan 1 pertandingan WAUNO',ty:'play',g:'uno',goal:1}],
 medium:[
  {k:'play3',t:'Selesaikan 3 pertandingan',ty:'play',goal:3},
  {k:'dist2',t:'Main 2 game yang berbeda',ty:'dist',goal:2},
  {k:'top2',t:'Finis 2 besar di 1 pertandingan (min. 3 pemain)',ty:'top2',goal:1},
  {k:'onl1',t:'Selesaikan 1 pertandingan online',ty:'online',goal:1}],
 hard:[
  {k:'win1',t:'Menangkan 1 pertandingan',ty:'win',goal:1},
  {k:'win2',t:'Menangkan 2 pertandingan',ty:'win',goal:2},
  {k:'dist3',t:'Main 3 game yang berbeda',ty:'dist',goal:3},
  {k:'onwin',t:'Menangkan 1 pertandingan online',ty:'onwin',goal:1},
  {k:'wmono',t:'Menangkan 1 pertandingan Allwapoly',ty:'win',g:'mono',goal:1},
  {k:'wludo',t:'Menangkan 1 pertandingan Ludo',ty:'win',g:'ludo',goal:1},
  {k:'wut',t:'Menangkan 1 pertandingan Ular Tangga',ty:'win',g:'ut',goal:1},
  {k:'wuno',t:'Menangkan 1 pertandingan WAUNO',ty:'win',g:'uno',goal:1}]};

/* ===== util ===== */
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const int=(v,lo,hi)=>{v=Math.floor(+v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):lo};
const pad=n=>(n<10?'0':'')+n;
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>fmt(new Date());
const RE=/^\d{4}-\d{2}-\d{2}$/;
function yday(T){const [y,m,d]=T.split('-').map(Number);return fmt(new Date(y,m-1,d-1))}
function seedFrom(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const uid=()=>{try{return(window.ONL&&ONL.uid&&ONL.uid())||'anon'}catch(e){return 'anon'}};
const G=()=>{try{return window.GCH&&GCH.ld?GCH.ld():null}catch(e){return null}};
const persist=()=>{try{GCH.save()}catch(e){}};

/* ===== statistik ===== */
function stats(g){
 const o=g.st&&typeof g.st==='object'?g.st:{};
 const st={p:int(o.p,0,1e7),w:int(o.w,0,1e7),on:int(o.on,0,1e7),mc:int(o.mc,0,1e7),dc:int(o.dc,0,1e7),g:{},ids:[]};
 GK.forEach(k=>{const x=(o.g&&o.g[k])||{};st.g[k]={p:int(x.p,0,1e7),w:int(x.w,0,1e7)}});
 if(Array.isArray(o.ids))st.ids=o.ids.filter(x=>typeof x==='string').map(x=>x.slice(0,40)).slice(-20);
 g.st=st;return st}

/* ===== misi hari ini ===== */
function pickDef(u,T,i,r,avoid){
 const arr=POOL[TIERS[i]],R=rng(seedFrom(u+'|'+T+'|'+i+'|'+r));
 let d=arr[Math.floor(R()*arr.length)];
 if(avoid&&d.k===avoid)d=arr[(arr.indexOf(d)+1+Math.floor(R()*(arr.length-1)))%arr.length];
 return d}
function keyOf(u,T,i,r){let prev=null;for(let x=0;x<=r;x++)prev=pickDef(u,T,i,x,prev&&prev.k);return prev}
function day(g){   /* normalisasi di tempat (objek yang sama), supaya referensi q[i] tetap valid */
 const T=today();let o=g.dm;
 if(!o||typeof o!=='object'||o.d!==T||!Array.isArray(o.q)||o.q.length!==3){o=g.dm={d:T,q:[0,1,2].map(()=>({p:0,c:0,r:0,s:[]})),rr:0,b:0};return o}
 o.rr=o.rr?1:0;o.b=o.b?1:0;
 o.q.forEach((x,i)=>{if(!x||typeof x!=='object')x=o.q[i]={};x.p=int(x.p,0,99);x.c=x.c?1:0;x.r=x.r?1:0;x.s=Array.isArray(x.s)?x.s.filter(k=>GAMES[k]).slice(0,4):[]});
 return o}
const prog=(m,d)=>d.ty==='dist'?Math.min(m.s.length,d.goal):Math.min(m.p,d.goal);
function list(g){const d=day(g),u=uid();return d.q.map((m,i)=>{const def=keyOf(u,d.d,i,m.r);return{i,m,def,tier:TIERS[i],rw:RW_TIER[TIERS[i]],p:prog(m,def)}})}

/* ===== streak ===== */
function streak(g){
 const T=today(),s=g.sk&&typeof g.sk==='object'?g.sk:{};
 const last=RE.test(s.last)?s.last:'',n=int(s.n,0,9999),best=Math.max(int(s.best,0,9999),n);
 if(last===T)return{claimed:1,n,best,next:n,last};
 const alive=last&&last===yday(T);
 return{claimed:0,n:alive?n:0,best,next:alive?n+1:1,last,broke:!!last&&!alive&&n>0}}
const sRw=n=>STREAK_RW[(n-1)%STREAK_RW.length];

/* ===== pencatatan hasil pertandingan ===== */
function rec(ev){try{
 const g=G();if(!g||!ev||!GAMES[ev.game]||!ev.id)return;
 const st=stats(g),id=String(ev.id).slice(0,40);
 if(st.ids.indexOf(id)>=0)return;
 st.ids.push(id);if(st.ids.length>20)st.ids.shift();
 const rank=int(ev.rank,0,99),n=int(ev.n,2,99),online=ev.online?1:0,gm=ev.game;
 st.p++;st.g[gm].p++;if(online)st.on++;
 if(rank===1){st.w++;st.g[gm].w++}
 const L=list(g);let said=null;
 L.forEach(x=>{
  const d=x.def,m=x.m;if(m.c||x.p>=d.goal)return;
  if(d.g&&d.g!==gm)return;
  switch(d.ty){
   case 'play':m.p++;break;
   case 'win':if(rank===1)m.p++;break;
   case 'top2':if(n>=3&&rank>=1&&rank<=2)m.p++;break;
   case 'online':if(online)m.p++;break;
   case 'onwin':if(online&&rank===1)m.p++;break;
   case 'dist':if(m.s.indexOf(gm)<0)m.s.push(gm);break}
  const np=prog(m,d);if(np!==x.p&&(!said||np>=d.goal))said={t:d.t,p:np,goal:d.goal}});
 persist();badge();
 if(said)toast(said.p>=said.goal?'📅 Misi selesai: '+said.t+'! Ambil hadiahnya di Misi Harian.':'📅 '+said.t+' ('+said.p+'/'+said.goal+')');
 if(box&&!box.hidden)draw()
}catch(e){try{console.warn(e)}catch(x){}}}

/* ===== klaim ===== */
function claimMission(i){const g=G();if(!g)return;const x=list(g)[i];if(!x||x.m.c||x.p<x.def.goal)return;
 x.m.c=1;stats(g).mc++;const b=GCH.addCoins(x.rw);msg('🪙 +'+x.rw+' koin dari misi! Saldo '+b)}
function claimBonus(){const g=G();if(!g)return;const d=day(g);if(d.b||!d.q.every(q=>q.c))return;
 d.b=1;const b=GCH.addCoins(RW_ALL);msg('🎁 Bonus semua misi: +'+RW_ALL+' koin! Saldo '+b)}
function reroll(i){const g=G();if(!g)return;const d=day(g);if(d.rr)return;const q=d.q[i];if(!q||q.c||q.r)return;
 const L=list(g)[i];if(L.p>=L.def.goal)return;
 q.r=1;q.p=0;q.s=[];d.rr=1;persist();msg('↻ Misi diganti. Penggantian hanya 1× per hari.')}
function claimStreak(){const g=G();if(!g)return;const s=streak(g);if(s.claimed)return;
 const rw=sRw(s.next);g.sk={n:s.next,last:today(),best:Math.max(s.best,s.next)};stats(g).dc++;
 const b=GCH.addCoins(rw);msg('🔥 Streak hari ke-'+s.next+': +'+rw+' koin! Saldo '+b)}

/* ===== UI ===== */
let box=null,tab='misi',note='',tmr=0,tt=0;
const left=()=>{const n=new Date(),e=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),m=Math.max(0,e-n)/6e4|0;return Math.floor(m/60)+'j '+(m%60)+'m'};
function css(){if($('hrcss'))return;const s=document.createElement('style');s.id='hrcss';s.textContent=`
#hrb{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;border-radius:20px;background:linear-gradient(#7a5230,#4a2f14);border:3px solid #3b2314;box-shadow:0 3px 0 #1e0f07;color:#fff;font:600 14px 'Fredoka',system-ui,sans-serif;cursor:pointer}
#hrb:active{transform:translateY(2px);box-shadow:0 1px 0 #1e0f07}#hrb span{font-size:18px;line-height:1}#hrb b{font-weight:600;color:#ffd75e}
#hrb i{position:absolute;top:-6px;right:-4px;width:16px;height:16px;border-radius:50%;background:#e63946;border:2px solid #fff;box-shadow:0 0 0 2px #3b2314}#hrb i[hidden]{display:none}
#hrm{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(ellipse at 50% 40%,#2a120acc,#000d)}#hrm[hidden]{display:none}
#hrm .hrc{width:min(100%,380px);max-height:92vh;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px;border:4px solid #3b2314;border-radius:22px;background:linear-gradient(#fff6dc,#f9e2b0);color:#3b2314;box-shadow:0 8px 0 #1e0f07,0 16px 30px #000;font-family:'Fredoka',system-ui,sans-serif}
#hrm h3{margin:0 0 6px;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif}
#hrm .hcn{display:inline-block;margin:0 0 8px;padding:2px 12px;border:3px solid #3b2314;border-radius:999px;background:linear-gradient(#ffe08a,#f6b73c);font:400 16px 'Lilita One','Fredoka',system-ui,sans-serif}
#hrm .htabs{display:flex;gap:4px;margin:0 0 10px}
#hrm .htabs button{flex:1;padding:6px 2px;font-size:13px;background:linear-gradient(#b07a45,#7a5230)}
#hrm .htabs button.on{background:linear-gradient(#ffa02e,#e8651a 55%,#c0392b)}
#hrm button{font:700 13px 'Fredoka',system-ui,sans-serif;color:#fff;text-shadow:0 1px 0 #3b231488;border:3px solid #3b2314;border-radius:12px;background:linear-gradient(#ffa02e,#e8651a 55%,#c0392b);box-shadow:0 3px 0 #3b2314;padding:5px 10px;cursor:pointer}
#hrm button:active{transform:translateY(2px);box-shadow:0 1px 0 #3b2314}
#hrm button.hx{display:block;width:100%;margin-top:10px;padding:8px;font-size:15px;background:linear-gradient(#b07a45,#7a5230)}
#hrm button.hg{background:linear-gradient(#5fd068,#2f9e44);}
#hrm button.hs{background:linear-gradient(#c9b48a,#a08a60);font-size:12px;padding:3px 8px}
#hrm .hn{margin:0 0 8px;padding:6px 10px;border-radius:10px;background:#3b2314;color:#ffe9b0;font-size:13px}
#hrm .hs2{margin:0 0 8px;font-size:12.5px;color:#7a5230;line-height:1.35}
#hrm .hm{display:flex;align-items:center;gap:8px;margin:0 0 6px;padding:7px 8px;border:2px solid #3b2314;border-radius:12px;background:#fffdf5}
#hrm .hm.ok{background:#e4f7d8}#hrm .hm.dn{background:#ece6d6;opacity:.8}
#hrm .hi{font-size:18px;flex:none}#hrm .hb{flex:1;min-width:0}#hrm .hb b{display:block;font-size:13.5px;line-height:1.2}
#hrm .hbar{height:8px;margin:4px 0 2px;border:2px solid #3b2314;border-radius:6px;background:#fff;overflow:hidden}#hrm .hbar i{display:block;height:100%;background:linear-gradient(#ffd75e,#f6b73c)}
#hrm .hb small{font-size:11.5px;color:#7a5230}#hrm .ha{flex:none;display:flex;flex-direction:column;gap:3px;align-items:flex-end}
#hrm .hd{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:0 0 10px}
#hrm .hd div{padding:4px 0;border:2px solid #3b2314;border-radius:10px;background:#fffdf5;text-align:center;font-size:11px;line-height:1.2}
#hrm .hd div b{display:block;font-size:13px}#hrm .hd .got{background:#e4f7d8}#hrm .hd .nx{background:#ffe08a;box-shadow:0 0 0 3px #e8651a}
#hrm .hg2{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 10px}
#hrm .hg2 div{padding:6px;border:2px solid #3b2314;border-radius:12px;background:#fffdf5;text-align:center;font-size:11.5px;color:#7a5230}#hrm .hg2 div b{display:block;font:400 22px 'Lilita One','Fredoka',system-ui,sans-serif;color:#3b2314}
#hrm .hr{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:13px}#hrm .hr>span{flex:none;width:112px;font-weight:700}#hrm .hr .hbar{flex:1;margin:0}#hrm .hr small{flex:none;width:62px;text-align:right;font-size:11px;color:#7a5230}
#hrt{position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:100004;max-width:92vw;padding:9px 16px;border-radius:14px;background:#3b2314;color:#ffe9b0;border:3px solid #ffd75e;box-shadow:0 5px 0 #1e0f07;font:600 14px 'Fredoka',system-ui,sans-serif;text-align:center}#hrt[hidden]{display:none}
`;document.head.appendChild(s)}
function toast(t){if(typeof document==='undefined')return;css();let b=$('hrt');if(!b){b=document.createElement('div');b.id='hrt';document.body.appendChild(b)}
 b.textContent=t;b.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{b.hidden=true},6500)}
function msg(t){note=t;if(box&&!box.hidden)draw()}
function badge(){try{
 const d=$('hrb');if(!d)return;const i=d.querySelector('i'),g=G();let on=false;
 if(g){const s=streak(g);on=!s.claimed||list(g).some(x=>!x.m.c&&x.p>=x.def.goal)||(day(g).q.every(q=>q.c)&&!day(g).b)}
 i.hidden=!on}catch(e){}}
function missionsHtml(g){
 const L=list(g),d=day(g),all=d.q.every(q=>q.c);
 let h='<p class="hs2">Misi baru tiap hari (reset 00:00 · '+left()+' lagi). Dihitung dari pertandingan yang selesai: lawan bot atau online.</p>';
 L.forEach(x=>{
  const done=x.p>=x.def.goal,pc=Math.round(x.p/x.def.goal*100);
  const btn=x.m.c?'<span>✓</span>':done?'<button class="hg" data-a="mc" data-i="'+x.i+'">Klaim</button>':(!d.rr&&!x.m.r?'<button class="hs" data-a="rr" data-i="'+x.i+'" title="Ganti misi (1× per hari)">↻ Ganti</button>':'');
  h+='<div class="hm'+(x.m.c?' dn':done?' ok':'')+'"><div class="hi">'+TIER_ICON[x.tier]+'</div><div class="hb"><b>'+E(x.def.t)+'</b><div class="hbar"><i style="width:'+pc+'%"></i></div><small>'+x.p+'/'+x.def.goal+' · 🪙 '+x.rw+'</small></div><div class="ha">'+btn+'</div></div>'});
 h+=all?(d.b?'<div class="hn">✅ Bonus semua misi sudah diklaim. Sampai jumpa besok!</div>':'<button class="hg hx" data-a="bonus">🎁 Klaim bonus semua misi · 🪙 '+RW_ALL+'</button>'):'<div class="hn">🎁 Selesaikan & klaim ketiga misi untuk bonus 🪙 '+RW_ALL+'</div>';
 return h}
function streakHtml(g){
 const s=streak(g),pos=((s.next-1)%STREAK_RW.length)+1;
 let h='<p class="hs2">Login & klaim tiap hari tanpa putus. Hadiahnya naik sampai hari ke-7, lalu mengulang dari awal.</p><div class="hd">';
 STREAK_RW.forEach((r,i)=>{const dn=i+1,got=s.claimed?dn<=((s.n-1)%STREAK_RW.length)+1:dn<pos;
  h+='<div class="'+(got?'got':(!s.claimed&&dn===pos?'nx':''))+'">Hari<b>'+dn+'</b>🪙'+r+(got?' ✓':'')+'</div>'});
 h+='</div>';
 h+='<div class="hg2"><div><b>🔥 '+(s.claimed?s.n:s.n)+'</b>streak sekarang</div><div><b>🏅 '+s.best+'</b>streak terbaik</div></div>';
 if(s.claimed)h+='<div class="hn">✅ Hadiah hari ini sudah diklaim (hari ke-'+s.n+'). Kembali besok untuk hari ke-'+(s.n+1)+'!</div>';
 else h+=(s.broke?'<div class="hn">💔 Streak sebelumnya putus. Mulai lagi dari hari ke-1.</div>':'')+'<button class="hg hx" data-a="sk">🔥 Klaim hari ke-'+s.next+' · 🪙 '+sRw(s.next)+'</button>';
 return h}
function statHtml(g){
 const st=stats(g),s=streak(g),rate=(w,p)=>p?Math.round(w/p*100):0;
 let h='<div class="hg2"><div><b>'+st.p+'</b>pertandingan</div><div><b>'+st.w+'</b>kemenangan</div><div><b>'+rate(st.w,st.p)+'%</b>win rate</div><div><b>'+st.on+'</b>main online</div></div><div class="hn">Per game</div>';
 GK.forEach(k=>{const x=st.g[k],r=rate(x.w,x.p);h+='<div class="hr"><span>'+GAMES[k].e+' '+E(GAMES[k].n)+'</span><div class="hbar"><i style="width:'+r+'%"></i></div><small>'+x.w+'/'+x.p+' · '+r+'%</small></div>'});
 h+='<div class="hg2" style="margin-top:8px"><div><b>'+s.best+'</b>streak terbaik</div><div><b>'+st.mc+'</b>misi diselesaikan</div><div><b>'+st.dc+'</b>hari login diklaim</div><div><b>🪙 '+GCH.coins()+'</b>saldo koin</div></div>';
 h+='<p class="hs2">Statistik mulai terhitung sejak fitur ini aktif. Tersimpan di akun Google-mu.</p>';
 return h}
function draw(){
 if(!box)return;const g=G(),keep=box.querySelector('.hrc'),sc=keep?keep.scrollTop:0;
 let body;
 if(!g){body='<p class="hs2">Masuk dengan akun Google dulu supaya misi, streak, statistik, dan koinmu tersimpan di akun.</p><button class="hg hx" data-a="login">🔐 Masuk dengan Google</button>'}
 else{body=(note?'<div class="hn">'+E(note)+'</div>':'')+(tab==='streak'?streakHtml(g):tab==='stat'?statHtml(g):missionsHtml(g))}
 const tb=[['misi','📅 Misi'],['streak','🔥 Streak'],['stat','📊 Statistik']].map(t=>'<button data-a="tab" data-t="'+t[0]+'" class="'+(tab===t[0]?'on':'')+'">'+t[1]+'</button>').join('');
 box.innerHTML='<div class="hrc"><h3>📅 Misi & Streak</h3>'+(g?'<div class="hcn">🪙 '+GCH.coins()+' koin</div>':'')+(g?'<div class="htabs">'+tb+'</div>':'')+body+'<button class="hx" data-a="x">Tutup</button></div>';
 const c=box.querySelector('.hrc');if(c)c.scrollTop=sc;badge()}
function open(t){
 if(typeof document==='undefined')return;css();
 if(!box){box=document.createElement('div');box.id='hrm';box.hidden=true;document.body.appendChild(box);
  box.addEventListener('click',e=>{
   if(e.target===box){close();return}
   const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;
   const a=b.dataset.a,i=+b.dataset.i;note='';
   if(a==='x')return close();
   if(a==='tab'){tab=b.dataset.t}
   else if(a==='mc')claimMission(i);else if(a==='bonus')claimBonus();else if(a==='rr')reroll(i);else if(a==='sk')claimStreak();
   else if(a==='login'){try{ONL.google()}catch(x){}return}
   draw()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box&&!box.hidden)close()})}
 if(t)tab=t;note='';box.hidden=false;draw();clearInterval(tmr);tmr=setInterval(()=>{if(box&&!box.hidden)draw()},30000)}
function close(){if(box)box.hidden=true;clearInterval(tmr);badge()}
function init(){
 const host=$('setup')||document.body;css();
 if(!$('hrb')){const b=document.createElement('button');b.id='hrb';b.type='button';b.setAttribute('aria-label','Misi harian dan streak');b.innerHTML='<span>📅</span><b>Misi</b><i hidden></i>';b.addEventListener('click',()=>open());host.appendChild(b)}
 badge();setInterval(badge,3000)}

window.AWD={rec,open,close,badge,cfg:{RW_TIER,RW_ALL,STREAK_RW},_t:{list,day,streak,stats,claimMission,claimBonus,claimStreak,reroll}};   /* _t hanya untuk pengujian */
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init()}
})();
