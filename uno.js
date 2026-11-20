/* Allwapoly - WAUNO (v2): game kartu bergilir ala Uno, offline 1 pemain + 1-7 bot (maks. 8).
   Dibuka dari kartu "WAUNO" di menu utama (data-uno="open").
   Hadiah koin: GCH.rewardRank({id,rank}) seperti Ludo/Ular Tangga offline. Ubah UNO_COIN=false untuk mematikan. */
(()=>{
const UNO_COIN=true;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const call=(n,...a)=>{try{if(typeof window[n]==='function')return window[n](...a)}catch(e){}};
const COL={r:'Parang',y:'Songket',g:'Tenun',b:'Kawung'};
const SYM={s:'⊘',r:'⇄',d:'+2',w:'🦅',f:'🦅+4'};
const NM=['Si Kancil','Gatotkaca','Srikandi','Hanoman','Cut Nyak','Pattimura','Dewi Sri'];
const ONX=()=>window.OGX&&window.OGX.on?window.OGX:null;
let UZ=1;try{UZ=parseFloat(localStorage.getItem('aw_unoz'))||1}catch(e){}
const setZ=d=>{UZ=Math.max(.7,Math.min(1.6,Math.round((UZ+d)*100)/100));try{localStorage.setItem('aw_unoz',UZ)}catch(e){}if(ROOT)ROOT.style.setProperty('--uz',UZ)};
let ME=0,W=-1,LM='',ENDED=0,ROOT=null,bots=3,P,deck,disc,cur,dir,col,drawnId,over,busy,uid=0,GID='',TO=0;
const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function mkDeck(){const d=[];for(const c of 'rygb'){d.push({c,v:'0',id:uid++});for(let n=1;n<=9;n++)for(let k=0;k<2;k++)d.push({c,v:''+n,id:uid++});for(const v of 'srd')for(let k=0;k<2;k++)d.push({c,v,id:uid++})}
for(let k=0;k<4;k++){d.push({c:'w',v:'w',id:uid++});d.push({c:'w',v:'f',id:uid++})}return sh(d)}
function drawN(n){const o=[];while(n--){if(!deck.length){const t=disc.pop();deck=sh(disc);disc=[t];if(!deck.length)break}o.push(deck.pop())}return o}
const top=()=>disc[disc.length-1];
const ok=c=>c.c==='w'||c.c===col||(c.v===top().v&&top().c!=='w');
const nxt=(i,s=1)=>((i+dir*s)%P.length+P.length)%P.length;
/* foto pemain: foto Google pilihan (ph) -> token (av/tkv) -> tk0..7.webp */
const safeUrl=u=>typeof u==='string'&&/^https:\/\//i.test(u)&&u.length<600?u:'';
const myInfo=()=>{try{return(window.ONL&&window.ONL.me&&window.ONL.me())||{}}catch(e){return{}}};
function av(p,i){const u=safeUrl(p.ph);
if(u)return '<img src="'+E(u)+'" alt="" referrerpolicy="no-referrer">';
const a=p.av!=null?p.av:i;
if(!p.bot&&typeof window.tkv==='function'){try{const h=window.tkv(a);if(h)return h}catch(e){}}
return '<img src="tk'+(((a|0)%8)+8)%8+'.webp" alt="">'}
function open(){if(ROOT)return;const s=$('setup');if(s)s.hidden=true;call('mtStop');ROOT=document.createElement('div');ROOT.id='uno';ROOT.style.setProperty('--uz',UZ);document.body.appendChild(ROOT);menu()}
function exit(){clearTimeout(TO);if(ROOT){ROOT.remove();ROOT=null}P=null;const s=$('setup');if(s)s.hidden=false}
function menu(){clearTimeout(TO);P=null;let nm='Pemain';try{nm=(ROOT.querySelector('#unon')||{}).value||'Pemain'}catch(e){}
ROOT.innerHTML=`<div class="unos"><h3>🦅 WAUNO</h3><div class="unob"><p style="margin:0 0 6px">Nama pemain</p><input id="unon" maxlength="12" value="${E(nm)}">
<p>Jumlah bot (maks. 7, total 8 pemain)</p><div class="unn">${[1,2,3,4,5,6,7].map(i=>`<button class="${i===bots?'on':'sec'}" data-uno="n" data-v="${i}">${i}</button>`).join('')}</div>
<button data-uno="go" class="ungo">🤖 Main Lawan Bot</button></div>
<div class="unob" style="text-align:center"><b>🌐 Online</b><p style="margin:4px 0 8px">Main bareng teman di perangkat berbeda (2-8 pemain). Buat atau gabung ruang.</p><button data-uno="online" class="ungo">🌐 Main Online</button></div>
<div class="unob"><b>Empat motif:</b> Parang (merah), Songket (kuning), Tenun (hijau), Kawung (biru).<br><b>Khusus:</b> ⊘ Lompat · ⇄ Putar · +2 Gotong Royong · 🦅 Garuda (ganti motif) · 🦅+4 Garuda Agung.<br>Cocokkan motif atau angka. Habiskan kartu lebih dulu untuk menang. Lawan bot dan online sama-sama memberi koin hadiah.</div>
<button class="sec" data-uno="exit">⬅ Kembali ke menu utama</button></div>`}
function start(){const nm=(($('unon')||{}).value||'').trim()||'Pemain';
const mi=myInfo();P=[{n:nm,h:[],bot:false,ph:mi.ph||'',av:Number.isInteger(mi.av)?mi.av:0}];for(let i=0;i<bots;i++)P.push({n:NM[i],h:[],bot:true,av:i+1});
ME=0;ENDED=0;W=-1;deck=mkDeck();disc=[];P.forEach(p=>p.h=drawN(7));let f;do{f=deck.pop();if(!/\d/.test(f.v))deck.unshift(f)}while(!/\d/.test(f.v));
disc.push(f);col=f.c;cur=0;dir=1;drawnId=null;over=false;busy=false;GID='kn'+Date.now().toString(36);ui();msg('Giliran kamu!');render()}
function ui(){
ROOT.innerHTML=`<div class="unh"><button class="sec" data-uno="menu">🏠 Menu</button><h2>🦅 WAUNO</h2><div class="unz"><button class="sec" data-uno="zm" aria-label="Kecilkan">A−</button><button class="sec" data-uno="zp" aria-label="Besarkan">A+</button></div></div><div id="unoo"></div><div id="unom"><div id="unog"></div><div id="unobd"><div id="unop"><div id="unod" class="unc k big" data-uno="draw"><span>AMBIL</span></div><div id="unot"></div><div id="unoc"></div></div></div><div id="unoa"></div></div><div id="unohb"><div id="unohn"></div><div id="unoh"></div></div>
<div id="unop2"><div class="unob" style="text-align:center"><p>Pilih motif:</p><div class="pk"><div class="unc r" data-pc="r">Parang</div><div class="unc y" data-pc="y">Songket</div><div class="unc g" data-pc="g">Tenun</div><div class="unc b" data-pc="b">Kawung</div></div></div></div>
<div id="unoe"><div class="unob" style="text-align:center;max-width:320px"><div id="unoet"></div>${ONX()?'<button data-uno="menu">🌐 Keluar Ruang</button>':'<button data-uno="go">🔁 Main Lagi</button> <button class="sec" data-uno="menu">🏠 Menu</button>'}</div></div>`}
const msg=t=>{LM=t;const e=$('unog');if(e)e.textContent=t};
function el(c,cls=''){const d=document.createElement('div');d.className='unc '+c.c+' '+cls;d.innerHTML='<span>'+(SYM[c.v]||c.v)+'</span><small>'+(c.c==='w'?'WAUNO':COL[c.c])+'</small>';return d}
function render(){if(!ROOT||!P||!$('unoo'))return;
$('unoo').innerHTML=P.map((p,i)=>i!==ME?`<div class="unop${i===cur?' t':''}"><span class="unav">${av(p,i)}</span><span class="unnm">${E(p.n)}</span><b>${p.h.length}</b></div>`:'').join('');
/* papan: tumpukan kartu yang sudah dimainkan (5 terakhir, sedikit miring), kartu teratas lurus */
const T=$('unot');T.innerHTML='';
disc.slice(-5).forEach((c,k,a)=>{const d=el(c,'big'),last=k===a.length-1;
const r=last?0:((c.id*53)%34)-17,x=last?0:((c.id*29)%23)-11,y=last?0:((c.id*41)%19)-9;
d.style.transform='translate('+x+'px,'+y+'px) rotate('+r+'deg)';d.style.zIndex=k;T.append(d)});
const cc=$('unoc');cc.style.background={r:'#b5242b',y:'#e8b44a',g:'#2f7d4f',b:'#1f4f8f'}[col]||'#888';cc.textContent=dir>0?'↻':'↺';
const mine=cur===ME&&!over&&!busy;$('unoh').innerHTML='';
const me=P[ME];$('unohn').innerHTML=`<span class="unav">${av(me,ME)}</span><span class="unnm">${E(me.n)}</span>${cur===ME&&!over?'<span class="unyt">Giliranmu!</span>':''}<span class="unct">${me.h.length} kartu</span>`;
$('unohb').classList.toggle('t',cur===ME&&!over);
P[ME].h.slice().sort((a,b)=>(a.c+a.v)>(b.c+b.v)?1:-1).forEach(c=>{const can=mine&&ok(c)&&(drawnId===null||drawnId===c.id);const d=el(c,mine?(can?'ok':'no'):'');if(can)d.onclick=()=>hp(c);$('unoh').append(d)});
$('unod').style.opacity=mine&&drawnId===null?1:.4;$('unoa').innerHTML=mine&&drawnId!==null?'<button class="sec" data-uno="pass">Lewati</button>':''}
function draw(){if(cur!==ME||over||busy||drawnId!==null)return;const [c]=drawN(1);if(!c){advance(1);return}P[ME].h.push(c);
if(ok(c)){drawnId=c.id;msg('Kamu ambil kartu. Mainkan atau lewati.');render();sync()}else{msg('Tidak cocok, giliran dilewati.');render();advance(1)}}
function hp(c){if(c.c==='w'){const k=$('unop2');k.style.display='flex';k.onclick=e=>{const q=e.target.closest('[data-pc]');if(!q)return;k.style.display='none';play(ME,c,q.dataset.pc)}}else play(ME,c)}
function play(i,c,ch){const p=P[i];p.h=p.h.filter(x=>x.id!==c.id);disc.push(c);col=c.c==='w'?ch:c.c;drawnId=null;
let s=1,t=' memainkan '+(SYM[c.v]||c.v)+' '+COL[col];
if(c.v==='s'){s=2;t+=' · lompat!'}
if(c.v==='r'){dir*=-1;if(P.length===2)s=2;t+=' · putar arah!'}
if(c.v==='d'){const v=nxt(i);P[v].h.push(...drawN(2));s=2;t+=' · '+P[v].n+' ambil 2'}
if(c.v==='f'){const v=nxt(i);P[v].h.push(...drawN(4));s=2;t+=' · '+P[v].n+' ambil 4'}
if(!p.h.length){msg(p.n+' menang!');render();W=i;return fin(i)}
if(p.h.length===1)t+=' · WAUNO!';msg(p.n+t);advance(s)}
/* Penyebab bug online: giliran sudah pindah (cur!==ME) sebelum sync() dipanggil, sehingga snapshot setelah
   memainkan/melewati kartu tidak pernah terkirim dan pemain berikutnya melihat papan lama. Maka dipaksa kirim (force). */
function advance(s){cur=nxt(cur,s);render();sync(false,true);if(P[cur].bot&&!over){busy=true;TO=setTimeout(bot,1000)}else{busy=false;render()}}
function bot(){if(!P||over)return;const p=P[cur];let pl=p.h.filter(ok);
if(!pl.length){const [c]=drawN(1);if(c){p.h.push(c);if(ok(c))pl=[c]}if(!pl.length){msg(p.n+' ambil kartu & lewat');busy=false;return advance(1)}}
const nw=pl.filter(c=>c.c!=='w'),L=nw.length?nw:pl,c=L[Math.random()*L.length|0];let ch;
if(c.c==='w'){const n={r:0,y:0,g:0,b:0};p.h.forEach(x=>{if(x.c!=='w')n[x.c]++});ch=Object.keys(n).sort((a,b)=>n[b]-n[a])[0]}
busy=false;play(cur,c,ch)}
function fin(w){over=true;W=w;sync(true);showEnd(w)}
function showEnd(w){if(ENDED||!ROOT||!$('unoe'))return;ENDED=1;call('sfx','win');call('celebrate');const win=w===ME,me=P[ME].h.length;
const rank=win?1:1+P.filter((q,k)=>k!==ME&&q.h.length<me).length;let rw='';
if(UNO_COIN&&!ONX()){try{rw=window.GCH&&GCH.rankHtml?GCH.rankHtml({id:GID,rank}):''}catch(e){}}
$('unoet').innerHTML=`<h2>${win?'🎉 Kamu menang!':'🏁 '+E(P[w].n)+' menang'}</h2><p>Peringkatmu: ${rank} dari ${P.length}</p>${rw}`;$('unoe').style.display='flex'}
/* ===== ONLINE (online-game.js memanggil UNO.og). Pemain yang sedang giliran menjalankan aturan lalu mengirim snapshot. ===== */
const snap=()=>({g:'uno',gid:GID,t:cur,dir,col,dr:drawnId==null?-1:drawnId,over:over?1:0,win:W,msg:LM,deck,disc,pl:P.map(p=>({n:p.n,h:p.h,ph:p.ph||'',av:p.av==null?-1:p.av}))});
function sync(now,force){const o=ONX();if(!o||!P||(cur!==ME&&!over&&!force))return;o.push(JSON.parse(JSON.stringify(snap())),now)}
function load(st){P=st.pl.map(p=>({n:p.n,h:p.h,bot:false,ph:p.ph||'',av:(p.av==null||p.av<0)?null:p.av}));deck=st.deck;disc=st.disc;cur=st.t;dir=st.dir;col=st.col;drawnId=st.dr<0?null:st.dr;over=!!st.over;W=st.win;GID=st.gid;busy=false;LM=st.msg||''}
function ogInit(pls){const p=pls.slice(0,8).map((c,k)=>({n:String(c.name||'Pemain '+(k+1)).slice(0,12),h:[],ph:safeUrl(c.ph),av:Number.isInteger(c.av)?c.av:k}));
const d=mkDeck(),dc=[];p.forEach(x=>{for(let i=0;i<7;i++)x.h.push(d.pop())});let f;do{f=d.pop();if(!/\d/.test(f.v))d.unshift(f)}while(!/\d/.test(f.v));dc.push(f);
return{g:'uno',gid:'un'+Math.random().toString(36).slice(2,8),t:0,dir:1,col:f.c,dr:-1,over:0,win:-1,msg:'Selamat bermain WAUNO online!',deck:d,disc:dc,pl:p}}
function ogShow(st,seat){if(!ROOT){const s=$('setup');if(s)s.hidden=true;call('mtStop');ROOT=document.createElement('div');ROOT.id='uno';ROOT.style.setProperty('--uz',UZ);document.body.appendChild(ROOT)}
ROOT.classList.add('onl');ME=seat;ENDED=0;load(st);ui();msg(LM||'Selamat bermain!');render();if(over)showEnd(W)}
function ogApply(st){if(!ROOT||!P)return ogShow(st,ONX()?ONX().seat:ME);const pk=$('unop2');if(pk)pk.style.display='none';load(st);msg(LM);render();if(over)showEnd(W)}
function ogSkip(st){const s=JSON.parse(JSON.stringify(st)),n=s.pl.length;s.t=((s.t+s.dir)%n+n)%n;s.dr=-1;s.msg='⏭️ Giliran '+s.pl[st.t].n+' dilewati (tidak aktif)';return s}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-uno]');if(!t)return;const a=t.dataset.uno;call('ac');
if(a==='open')open();else if(!ROOT)return;
else if(a==='exit')exit();else if(a==='online'){if(window.OGAME)OGAME.open('uno')}
else if(a==='menu'){if(ONX()){if(over||confirm('Keluar dari ruang? Pemain lain bisa melewati giliranmu.'))ONX().exit()}else menu()}else if(a==='n'){bots=+t.dataset.v;menu()}
else if(a==='zm')setZ(-.15);else if(a==='zp')setZ(.15);
else if(a==='go')start();else if(a==='draw')draw();else if(a==='pass'){drawnId=null;advance(1)}});
window.UNO={open,exit,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:exit}};
})();
