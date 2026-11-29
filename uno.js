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
/* kartu tambah yang bisa DITUMPUK: nilai = jumlah kartu. Jenis baru (mis. +5) cukup tambah di sini + di mkDeck + SYM */
const PLUS={d:2,f:4};
const LOGO='logo-wauno.webp';
const NM=['Si Kancil','Gatotkaca','Srikandi','Hanoman','Cut Nyak','Pattimura','Dewi Sri'];
const ONX=()=>window.OGX&&window.OGX.on?window.OGX:null;

/* ===== AUDIO: musik latar + efek suara (WebAudio sintetis, tanpa file tambahan) ===== */
let AC=null,MG=null,SG=null,NB=null;
function actx(){if(!AC){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();
MG=AC.createGain();MG.gain.value=.16;MG.connect(AC.destination);SG=AC.createGain();SG.gain.value=.9;SG.connect(AC.destination);
NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null;return null}}
if(AC.state==='suspended'){try{AC.resume()}catch(e){}}return AC}
function tn(f,t,d,ty,v,f2,dest){const o=AC.createOscillator(),g=AC.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||SG);o.start(t);o.stop(t+d+.05)}
function nz(t,d,f0,f1,v){const b=AC.createBufferSource();b.buffer=NB;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.Q.value=.8;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);
const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);b.connect(fl);fl.connect(g);g.connect(SG);b.start(t);b.stop(t+d+.05)}
const S=f=>{if(window.GML&&GML.muted())return;try{if(actx())f(AC.currentTime+.01)}catch(e){}};
/* ambil kartu: gesekan kartu */
const sDraw=t=>{nz(t,.14,1200,3600,.5);nz(t+.08,.1,2000,4600,.3)};
/* letakkan kartu: tepukan kartu di meja */
const sPlay=t=>{nz(t,.07,2600,900,.9);tn(180,t,.12,'sine',.55,70)};
/* kena +2 / +4: nada turun + kartu dibagikan n kali */
const sPen=(t,n)=>{for(let k=0;k<(n>2?4:2);k++)tn(392*Math.pow(.84,k),t+k*.11,.28,'square',.1,392*Math.pow(.84,k)*.6);
if(n>2)tn(110,t,.6,'sawtooth',.22,45);for(let k=0;k<n;k++)sDraw(t+.35+k*.15)};
/* musik: memakai gamelan.js bersama (sama dengan Ludo); dimuat otomatis bila belum ada di index.html */
const GMLL=cb=>{if(window.GML)return cb(window.GML);let s=document.querySelector('script[data-gml]');if(!s){s=document.createElement('script');s.src='gamelan.js';s.dataset.gml='1';document.head.appendChild(s)}s.addEventListener('load',()=>{if(window.GML)cb(window.GML)})};
const musStart=()=>GMLL(g=>{if(ROOT&&g.theme()==='gamelan')g.start()});
const musStop=()=>{if(window.GML)GML.stop()};
const muLabel=()=>window.GML&&GML.muted()?'🔇':'🔊';
function muToggle(){GMLL(g=>{g.toggle();const b=ROOT&&ROOT.querySelector('[data-uno="mu"]');if(b)b.textContent=muLabel();if(!g.muted()&&ROOT)g.start()})}
document.addEventListener('visibilitychange',()=>{if(!AC)return;try{if(document.hidden)AC.suspend();else if(ROOT&&!(window.GML&&GML.muted()))AC.resume()}catch(e){}});
let UZ=1;try{UZ=parseFloat(localStorage.getItem('aw_unoz'))||1}catch(e){}
const setZ=d=>{UZ=Math.max(.7,Math.min(1.6,Math.round((UZ+d)*100)/100));try{localStorage.setItem('aw_unoz',UZ)}catch(e){}if(ROOT)ROOT.style.setProperty('--uz',UZ)};
let pend=0,LT=-1,ME=0,W=-1,LM='',ENDED=0,ROOT=null,bots=3,P,deck,disc,cur,dir,col,drawnId,over,busy,uid=0,GID='',TO=0;
const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function mkDeck(){const d=[];for(const c of 'rygb'){d.push({c,v:'0',id:uid++});for(let n=1;n<=9;n++)for(let k=0;k<2;k++)d.push({c,v:''+n,id:uid++});for(const v of 'srd')for(let k=0;k<2;k++)d.push({c,v,id:uid++})}
for(let k=0;k<4;k++){d.push({c:'w',v:'w',id:uid++});d.push({c:'w',v:'f',id:uid++})}return sh(d)}
function drawN(n){const o=[];while(n--){if(!deck.length){const t=disc.pop();deck=sh(disc);disc=[t];if(!deck.length)break}o.push(deck.pop())}return o}
const top=()=>disc[disc.length-1];
/* saat ada tumpukan hukuman (pend>0) hanya kartu + yang boleh dimainkan */
const ok=c=>pend>0?!!PLUS[c.v]:(c.c==='w'||c.c===col||(c.v===top().v&&top().c!=='w'));
const nxt=(i,s=1)=>((i+dir*s)%P.length+P.length)%P.length;
/* foto pemain: foto Google pilihan (ph) -> token (av/tkv) -> tk0..7.webp */
const safeUrl=u=>typeof u==='string'&&/^https:\/\//i.test(u)&&u.length<600?u:'';
const myInfo=()=>{try{return(window.ONL&&window.ONL.me&&window.ONL.me())||{}}catch(e){return{}}};
function av(p,i){const u=safeUrl(p.ph);
if(u)return '<img src="'+E(u)+'" alt="" referrerpolicy="no-referrer">';
const a=p.av!=null?p.av:i;
if(!p.bot&&typeof window.tkv==='function'){try{const h=window.tkv(a);if(h)return h}catch(e){}}
return '<img src="tk'+(((a|0)%8)+8)%8+'.webp" alt="">'}
function open(){if(ROOT)return;const s=$('setup');if(s)s.hidden=true;call('mtStop');ROOT=document.createElement('div');ROOT.id='uno';ROOT.style.setProperty('--uz',UZ);document.body.appendChild(ROOT);menu();musStart()}
function exit(){clearTimeout(TO);musStop();fxStop();call('menuMus');if(ROOT){ROOT.remove();ROOT=null}P=null;const s=$('setup');if(s)s.hidden=false}
function menu(){clearTimeout(TO);fxStop();P=null;let nm='Pemain';try{nm=(ROOT.querySelector('#unon')||{}).value||'Pemain'}catch(e){}
ROOT.innerHTML=`<div class="unos"><img class="unlogo" src="${LOGO}" alt="WAUNO"><div class="unob"><p style="margin:0 0 6px">Nama pemain</p><input id="unon" maxlength="12" value="${E(nm)}">
<p>Jumlah bot (maks. 7, total 8 pemain)</p><div class="unn">${[1,2,3,4,5,6,7].map(i=>`<button class="${i===bots?'on':'sec'}" data-uno="n" data-v="${i}">${i}</button>`).join('')}</div>
<button data-uno="go" class="ungo">🤖 Main Lawan Bot</button></div>
<div class="unob" style="text-align:center"><b>🌐 Online</b><p style="margin:4px 0 8px">Main bareng teman di perangkat berbeda (2-8 pemain). Buat atau gabung ruang.</p><button data-uno="online" class="ungo">🌐 Main Online</button></div>
<div class="unob"><b>Empat motif:</b> Parang (merah), Songket (kuning), Tenun (hijau), Kawung (biru).<br><b>Khusus:</b> ⊘ Lompat · ⇄ Putar · +2 Gotong Royong · 🦅 Garuda (ganti motif) · 🦅+4 Garuda Agung.<br><b>Tumpuk!</b> Kena +2 / +4? Balas dengan kartu + juga, hukuman menumpuk ke pemain berikutnya. Yang tak punya kartu + harus ambil semuanya.<br>Cocokkan motif atau angka. Habiskan kartu lebih dulu untuk menang. Lawan bot dan online sama-sama memberi koin hadiah.</div>
<button class="sec" data-uno="exit">⬅ Kembali ke menu utama</button></div>`}
function start(){const nm=(($('unon')||{}).value||'').trim()||'Pemain';
const mi=myInfo();P=[{n:nm,h:[],bot:false,ph:mi.ph||'',av:Number.isInteger(mi.av)?mi.av:0}];for(let i=0;i<bots;i++)P.push({n:NM[i],h:[],bot:true,av:i+1});
ME=0;ENDED=0;W=-1;pend=0;deck=mkDeck();disc=[];P.forEach(p=>p.h=drawN(7));let f;do{f=deck.pop();if(!/\d/.test(f.v))deck.unshift(f)}while(!/\d/.test(f.v));
disc.push(f);col=f.c;cur=0;dir=1;drawnId=null;over=false;busy=false;GID='kn'+Date.now().toString(36);ui();msg('Giliran kamu!');render()}
function ui(){fxStop();
ROOT.innerHTML=`<div class="unh"><button class="sec" data-uno="menu">🏠 Menu</button><h2>🦅 WAUNO</h2><div class="unz"><button class="sec" data-uno="mu" aria-label="Suara">${muLabel()}</button><button class="sec" data-uno="zm" aria-label="Kecilkan">A−</button><button class="sec" data-uno="zp" aria-label="Besarkan">A+</button></div></div><div id="unoo"></div><div id="unom"><div id="unog"></div><div id="unobd"><div id="unop"><div id="unod" class="unc k big" data-uno="draw"><img class="unl" src="${LOGO}" alt=""><span>AMBIL</span></div><div id="unot"></div><div id="unoc"></div><div id="unopd"></div></div></div><div id="unoa"></div></div><div id="unohb"><div id="unohn"></div><div id="unoh"></div></div>
<div id="unop2"><div class="unob" style="text-align:center"><p>Pilih motif:</p><div class="pk"><div class="unc r" data-pc="r">Parang</div><div class="unc y" data-pc="y">Songket</div><div class="unc g" data-pc="g">Tenun</div><div class="unc b" data-pc="b">Kawung</div></div></div></div>
<div id="unoe"><div class="unob" style="text-align:center;max-width:320px"><div id="unoet"></div>${ONX()?'<button data-uno="menu">🌐 Keluar Ruang</button>':'<button data-uno="go">🔁 Main Lagi</button> <button class="sec" data-uno="menu">🏠 Menu</button>'}</div></div>`}
const msg=t=>{LM=t;const e=$('unog');if(e)e.textContent=t};
function el(c,cls=''){const d=document.createElement('div'),w=c.c==='w';d.className='unc '+c.c+' '+cls;
d.innerHTML='<i class="unq">'+(c.v==='w'?'★':c.v==='f'?'+4':(SYM[c.v]||c.v))+'</i><span>'+(SYM[c.v]||c.v)+'</span>'+(w?'':'<small>'+COL[c.c]+'</small>')+'<img class="unl" src="'+LOGO+'" alt="">';return d}
function render(){if(!ROOT||!P||!$('unoo'))return;
$('unoo').innerHTML=P.map((p,i)=>i!==ME?`<div class="unop${i===cur?' t':''}"><span class="unav">${av(p,i)}</span><span class="unnm">${E(p.n)}</span><b>${p.h.length}</b></div>`:'').join('');
/* papan: tumpukan kartu yang sudah dimainkan (5 terakhir, sedikit miring), kartu teratas lurus */
const T=$('unot');T.innerHTML='';
disc.slice(-5).forEach((c,k,a)=>{const d=el(c,'big'),last=k===a.length-1;if(last&&c.id!==LT)d.classList.add('fly');
const r=last?0:((c.id*53)%34)-17,x=last?0:((c.id*29)%23)-11,y=last?0:((c.id*41)%19)-9;
d.style.transform='translate('+x+'px,'+y+'px) rotate('+r+'deg)';d.style.zIndex=k;T.append(d)});LT=top().id;
const cc=$('unoc');cc.style.background={r:'#b5242b',y:'#e8b44a',g:'#2f7d4f',b:'#1f4f8f'}[col]||'#888';cc.textContent=dir>0?'↻':'↺';
const pb=$('unopd');pb.textContent=pend>0?'+'+pend:'';pb.classList.toggle('on',pend>0);
const mine=cur===ME&&!over&&!busy;$('unoh').innerHTML='';
const me=P[ME];$('unohn').innerHTML=`<span class="unav">${av(me,ME)}</span><span class="unnm">${E(me.n)}</span>${cur===ME&&!over?'<span class="unyt">Giliranmu!</span>':''}<span class="unct">${me.h.length} kartu</span>`;
$('unohb').classList.toggle('t',cur===ME&&!over);
P[ME].h.slice().sort((a,b)=>(a.c+a.v)>(b.c+b.v)?1:-1).forEach((c,i,a)=>{const can=mine&&ok(c)&&(drawnId===null||drawnId===c.id);const d=el(c,mine?(can?'ok':'no'):'');
const k=i-(a.length-1)/2,st=Math.min(4,30/Math.max(a.length,1));d.style.setProperty('--rz',(k*st*.6).toFixed(1)+'deg');d.style.setProperty('--fy',(k*k*.5).toFixed(1)+'px');
if(can)d.onclick=()=>hp(c);$('unoh').append(d)});
$('unod').style.opacity=mine&&drawnId===null?1:.4;$('unod').querySelector('span').textContent=pend>0?'AMBIL '+pend:'AMBIL';$('unoa').innerHTML=mine&&drawnId!==null?'<button class="sec" data-uno="pass">Lewati</button>':''}
function draw(){if(cur!==ME||over||busy||drawnId!==null)return;
if(pend>0){const n=pend;P[ME].h.push(...drawN(n));pend=0;S(t=>sPen(t,Math.min(n,6)));msg(P[ME].n+' ambil '+n+' kartu dari tumpukan +');return advance(1)}const [c]=drawN(1);if(!c){advance(1);return}P[ME].h.push(c);S(sDraw);
if(ok(c)){drawnId=c.id;msg('Kamu ambil kartu. Mainkan atau lewati.');render();sync()}else{msg('Tidak cocok, giliran dilewati.');render();advance(1)}}
function hp(c){if(c.c==='w'){const k=$('unop2');k.style.display='flex';k.onclick=e=>{const q=e.target.closest('[data-pc]');if(!q)return;k.style.display='none';play(ME,c,q.dataset.pc)}}else play(ME,c)}
function play(i,c,ch){const p=P[i];p.h=p.h.filter(x=>x.id!==c.id);disc.push(c);S(sPlay);col=c.c==='w'?ch:c.c;drawnId=null;
let s=1,t=' memainkan '+(SYM[c.v]||c.v)+' '+COL[col];
if(c.v==='s'){s=2;t+=' · lompat!'}
if(c.v==='r'){dir*=-1;if(P.length===2)s=2;t+=' · putar arah!'}
if(PLUS[c.v]){pend+=PLUS[c.v];t+=' · tumpukan +'+pend+'! '+P[nxt(i)].n+' tambah kartu + atau ambil '+pend}
if(!p.h.length){msg(p.n+' menang!');render();W=i;return fin(i)}
if(p.h.length===1)t+=' · WAUNO!';msg(p.n+t);advance(s)}
/* Penyebab bug online: giliran sudah pindah (cur!==ME) sebelum sync() dipanggil, sehingga snapshot setelah
   memainkan/melewati kartu tidak pernah terkirim dan pemain berikutnya melihat papan lama. Maka dipaksa kirim (force). */
function advance(s){cur=nxt(cur,s);render();sync(false,true);if(P[cur].bot&&!over){busy=true;TO=setTimeout(bot,1000)}else{busy=false;render()}}
function bot(){if(!P||over)return;const p=P[cur];let pl=p.h.filter(ok);
if(!pl.length&&pend>0){const n=pend;p.h.push(...drawN(n));pend=0;S(t=>sPen(t,Math.min(n,6)));msg(p.n+' ambil '+n+' kartu dari tumpukan +');busy=false;return advance(1)}
if(!pl.length){const [c]=drawN(1);if(c){p.h.push(c);S(sDraw);if(ok(c))pl=[c]}if(!pl.length){msg(p.n+' ambil kartu & lewat');busy=false;return advance(1)}}
const nw=pl.filter(c=>c.c!=='w'),L=nw.length?nw:pl,c=L[Math.random()*L.length|0];let ch;
if(c.c==='w'){const n={r:0,y:0,g:0,b:0};p.h.forEach(x=>{if(x.c!=='w')n[x.c]++});ch=Object.keys(n).sort((a,b)=>n[b]-n[a])[0]}
busy=false;play(cur,c,ch)}
function fin(w){over=true;W=w;sync(true);showEnd(w)}
function showEnd(w){if(ENDED||!ROOT||!$('unoe'))return;ENDED=1;call('sfx','win');fxGo();const win=w===ME,me=P[ME].h.length;
const rank=win?1:1+P.filter((q,k)=>k!==ME&&q.h.length<me).length;let rw='';
if(UNO_COIN&&!ONX()){try{rw=window.GCH&&GCH.rankHtml?GCH.rankHtml({id:GID,rank}):''}catch(e){}}
if(!ONX()){try{window.AWD&&AWD.rec({id:GID,game:'uno',rank,n:P.length,online:0})}catch(e){}}   /* v7.4 */
$('unoet').innerHTML=`<h2>${win?'🎉 Kamu menang!':'🏁 '+E(P[w].n)+' menang'}</h2><p>Peringkatmu: ${rank} dari ${P.length}</p>${rw}`;$('unoe').style.display='flex'}
/* ===== Petasan kemenangan (milik WAUNO sendiri, hanya hidup di dalam #uno, otomatis berhenti) ===== */
let FX=null,FR=0;
function fxStop(){cancelAnimationFrame(FR);FR=0;if(FX){FX.remove();FX=null}}
function fxGo(){fxStop();if(!ROOT)return;const cv=document.createElement('canvas'),dpr=Math.min(2,window.devicePixelRatio||1);
cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;
ROOT.appendChild(cv);FX=cv;const g=cv.getContext('2d');g.scale(dpr,dpr);
const ps=[],cs=['#b5242b','#e8b44a','#2f7d4f','#1f4f8f','#ffffff'],t0=performance.now();let last=0;
const burst=()=>{const x=innerWidth*(.15+Math.random()*.7),y=innerHeight*(.15+Math.random()*.4),c=cs[Math.random()*cs.length|0];
for(let i=0;i<36;i++){const a=Math.PI*2*i/36,v=2+Math.random()*3;ps.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c})}};
const loop=now=>{if(FX!==cv)return;const el=now-t0;if(el<3500&&now-last>450){burst();last=now}
g.clearRect(0,0,innerWidth,innerHeight);
for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.985;p.l-=.014;if(p.l<=0){ps.splice(i,1);continue}
g.globalAlpha=p.l;g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,2.2,0,7);g.fill()}
if(el>3500&&!ps.length){fxStop();return}FR=requestAnimationFrame(loop)};FR=requestAnimationFrame(loop)}
/* ===== ONLINE (online-game.js memanggil UNO.og). Pemain yang sedang giliran menjalankan aturan lalu mengirim snapshot. ===== */
const snap=()=>({g:'uno',gid:GID,pd:pend,t:cur,dir,col,dr:drawnId==null?-1:drawnId,over:over?1:0,win:W,msg:LM,deck,disc,pl:P.map(p=>({n:p.n,h:p.h,ph:p.ph||'',av:p.av==null?-1:p.av}))});
function sync(now,force){const o=ONX();if(!o||!P||(cur!==ME&&!over&&!force))return;o.push(JSON.parse(JSON.stringify(snap())),now)}
function load(st){P=st.pl.map(p=>({n:p.n,h:p.h,bot:false,ph:p.ph||'',av:(p.av==null||p.av<0)?null:p.av}));deck=st.deck;disc=st.disc;cur=st.t;dir=st.dir;col=st.col;drawnId=st.dr<0?null:st.dr;pend=st.pd|0;over=!!st.over;W=st.win;GID=st.gid;busy=false;LM=st.msg||''}
function ogInit(pls){const p=pls.slice(0,8).map((c,k)=>({n:String(c.name||'Pemain '+(k+1)).slice(0,12),h:[],ph:safeUrl(c.ph),av:Number.isInteger(c.av)?c.av:k}));
const d=mkDeck(),dc=[];p.forEach(x=>{for(let i=0;i<7;i++)x.h.push(d.pop())});let f;do{f=d.pop();if(!/\d/.test(f.v))d.unshift(f)}while(!/\d/.test(f.v));dc.push(f);
return{g:'uno',gid:'un'+Math.random().toString(36).slice(2,8),pd:0,t:0,dir:1,col:f.c,dr:-1,over:0,win:-1,msg:'Selamat bermain WAUNO online!',deck:d,disc:dc,pl:p}}
function ogShow(st,seat){if(!ROOT){const s=$('setup');if(s)s.hidden=true;call('mtStop');ROOT=document.createElement('div');ROOT.id='uno';ROOT.style.setProperty('--uz',UZ);document.body.appendChild(ROOT)}
ROOT.classList.add('onl');musStart();ME=seat;ENDED=0;load(st);ui();msg(LM||'Selamat bermain!');render();if(over)showEnd(W)}
function ogApply(st){if(!ROOT||!P)return ogShow(st,ONX()?ONX().seat:ME);const pk=$('unop2');if(pk)pk.style.display='none';const op=pend,pt=disc&&disc.length?top().id:-1,pd=deck?deck.length:0;load(st);
if(op>0&&pend===0)S(t=>sPen(t,Math.min(op,6)));else if(disc.length&&top().id!==pt)S(sPlay);else if(deck.length<pd)S(sDraw);
msg(LM);render();if(over)showEnd(W)}
function ogSkip(st){const s=JSON.parse(JSON.stringify(st)),n=s.pl.length;
if(s.pd>0){const h=s.pl[st.t].h;for(let k=0;k<s.pd&&s.deck.length;k++)h.push(s.deck.pop());s.pd=0}s.t=((s.t+s.dir)%n+n)%n;s.dr=-1;s.msg='⏭️ Giliran '+s.pl[st.t].n+' dilewati (tidak aktif)';return s}
/* efek miring 3D mengikuti jari/kursor pada kartu di tangan */
document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('#unoh .unc.ok');if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.setProperty('--ry',(x*30).toFixed(1)+'deg');c.style.setProperty('--rx',(-y*30).toFixed(1)+'deg')});
document.addEventListener('pointerout',e=>{const c=e.target.closest&&e.target.closest('#unoh .unc');if(c){c.style.removeProperty('--ry');c.style.removeProperty('--rx')}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-uno]');if(!t)return;const a=t.dataset.uno;call('ac');
if(a==='open')open();else if(!ROOT)return;
else if(a==='exit')exit();else if(a==='online'){if(window.OGAME)OGAME.open('uno')}
else if(a==='menu'){if(ONX()){if(over||confirm('Keluar dari ruang? Pemain lain bisa melewati giliranmu.'))ONX().exit()}else menu()}else if(a==='n'){bots=+t.dataset.v;menu()}
else if(a==='mu')muToggle();else if(a==='zm')setZ(-.15);else if(a==='zp')setZ(.15);
else if(a==='go')start();else if(a==='draw')draw();else if(a==='pass'){drawnId=null;advance(1)}});
window.UNO={open,exit,og:{init:ogInit,show:ogShow,apply:ogApply,skip:ogSkip,stop:exit}};
})();
