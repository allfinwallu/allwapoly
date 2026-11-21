/* Allwapoly - Skill Engine (Skill Pasif + Skill Aktif per kelas gacha)
   Data skill ada di gacha.js (properti passiveSkill & activeSkill tiap kelas).
   File ini hanya memproses efeknya. Dipanggil dari index.html lewat window.AWSK.

   Status skill tiap pemain disimpan di S.pl[k].sk = {u:terpakai, cd:cooldown aktif, pc:{tipe:cooldown pasif}, b:{buff}}
   sehingga ikut tersimpan (offline) dan ikut terkirim ke semua pemain (online).
   Semua angka bisa diubah di gacha.js tanpa menyentuh file ini.

   SKILL GABUNGAN (v8): sebuah skill boleh punya  parts:[{type,value,...},...]  (gabungan beberapa efek).
   - Pasif gabungan: tiap bagian bekerja sendiri-sendiri dan boleh punya cooldown sendiri.
   - Aktif gabungan: semua bagian yang bisa jalan dijalankan sekaligus; bagian bertanda opt:true boleh dilewati.
   Skill biasa (tanpa parts) bekerja persis seperti sebelumnya. */
(()=>{
const g$=id=>document.getElementById(id);
const hx=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const mm=v=>typeof m==='function'?m(v):String(v);
const def=p=>{try{return p&&p.cls&&window.GCH?GCH.get(p.cls):null}catch(e){return null}};
const PS=p=>{const c=def(p);return c&&c.passiveSkill||null};
const AS=p=>{const c=def(p);return c&&c.activeSkill||null};
/* bagian-bagian skill: skill biasa = 1 bagian (dirinya sendiri); skill gabungan = isi parts (mewarisi nama skill) */
const parts=s=>{if(!s)return[];if(Array.isArray(s.parts)&&s.parts.length)return s.parts.map(x=>Object.assign({name:s.name},x));return[s]};
/* status skill pemain (dibuat saat pertama dibutuhkan; hanya untuk pemain yang punya kelas) */
const ST=p=>{if(!p.sk||typeof p.sk!=='object')p.sk={};const s=p.sk;s.u=s.u|0;s.cd=s.cd|0;s.pcd=s.pcd|0;s.fresh=s.fresh|0;if(!s.b||typeof s.b!=='object')s.b={};if(!s.pc||typeof s.pc!=='object')s.pc={};return s};
/* skill pasif dicabut sementara (Reformasi milik Suara Rakyat) */
const sealed=p=>{const b=p&&p.sk&&p.sk.b;return !!(b&&b.seal>0)};
const PP=p=>sealed(p)?[]:parts(PS(p));                 /* bagian pasif yang sedang berlaku */
const pp=(p,t)=>PP(p).filter(x=>x.type===t);
const pRdy=(p,t)=>!(ST(p).pc[t]>0);                     /* cooldown pasif per tipe */
const pArm=(p,x)=>{ST(p).pc[x.type]=(x.cooldown|0)+1};
const nm=a=>[...new Set(a.map(x=>x.name))].join(' + ');
const alive=()=>S.pl.filter(q=>!q.out);
const owns=p=>{const k=S.pl.indexOf(p);return S.own.reduce((a,o,i)=>o==k&&['p','r','u'].includes(B[i].t)?a+1:a,0)};
const note=(p,s,txt)=>{try{log(`✨ ${p.n} · ${s.name}: ${txt}`)}catch(e){}};
const mine=()=>{try{return typeof NOTME==='function'?!NOTME():true}catch(e){return true}};
/* pemain "bergaya Presiden": punya pasif kebal pajak atau aktif nasionalisasi (termasuk Elite Global) */
const isPres=q=>!!def(q)&&(parts(PS(q)).some(x=>x.type==='taxImmune')||parts(AS(q)).some(x=>x.type==='nationalize'));

/* ============ pemberitahuan skill (toast) ============ */
let seen='';
const fkey=fx=>fx?(fx.g||'')+':'+(fx.seq|0)+':'+(fx.seat|0):'';
function css(){if(g$('skcss'))return;const s=document.createElement('style');s.id='skcss';s.textContent=`
#xt .skb{position:relative;line-height:1.1;text-align:center}
#xt .skb small{display:block;font-size:11px;font-weight:600;opacity:.92;text-shadow:none;margin-top:1px}
#xt .skb:disabled{filter:grayscale(.75);opacity:.6}
#xt .skb.rd{background:linear-gradient(#a77bff,#6a3be0 55%,#4a22b5)!important;animation:skp 1.5s ease-in-out infinite}
#xt .skb.ski{padding-left:12px;padding-right:12px}
@keyframes skp{50%{box-shadow:0 4px 0 #3b2314,0 0 14px 3px #b08cff}}
.skt{position:fixed;left:50%;top:14px;transform:translate(-50%,-30px);z-index:99999;max-width:92vw;padding:10px 16px;border-radius:14px;background:linear-gradient(#6a3be0,#4a22b5);color:#fff;font:600 15px/1.3 'Fredoka',system-ui,sans-serif;border:3px solid #3b2314;box-shadow:0 5px 0 #3b2314,0 10px 24px #0008;opacity:0;transition:transform .35s cubic-bezier(.2,1.4,.4,1),opacity .3s;pointer-events:none;text-align:center}
.skt.on{opacity:1;transform:translate(-50%,0)}
.skt small{display:block;font-weight:500;opacity:.9;font-size:12.5px}
.skl{text-align:left;font-size:14px;line-height:1.35}
.skl .skr{margin:8px 0;padding:8px 10px;border-radius:10px;background:#0001;border-left:5px solid #888}
.skl .skr b{display:block}
.skl .skr span{display:block}
.skl .skr em{font-style:normal;opacity:.75;font-size:12.5px}
.gskill{display:block;margin-top:4px;font-size:12.5px;line-height:1.3;font-weight:600}
.gskill.sk-a{color:#8a63ff}.gskill.sk-p{color:#2e9e57}
.gsk2{margin:6px auto 0;max-width:340px;text-align:left}`;
document.head.appendChild(s)}
let tt=0;
function toast(h,sub){try{css();let e=g$('skt');if(!e){e=document.createElement('div');e.id='skt';e.className='skt';document.body.appendChild(e)}
e.innerHTML=h+(sub?`<small>${sub}</small>`:'');void e.offsetWidth;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3600)}catch(x){}}

/* ============ SKILL PASIF (hook otomatis) ============ */
const AWSK={
PS,AS,parts,sealed,isPres,

/* melewati Mulai -> bonus uang tambahan (dikembalikan sebagai angka) */
onStart(p){let v=0;const w=[];
  PP(p).forEach(x=>{let a=0;
    if(x.type==='startBonus')a=x.value;
    else if(x.type==='startPerProp')a=Math.min(x.limit||1e9,owns(p)*x.value);
    if(a>0){v+=a;w.push(x)}});
  if(v>0)note(p,{name:nm(w)},'+'+mm(v)+' saat melewati Mulai');
  return v},

/* harga beli properti setelah diskon skill aktif (tidak mengubah status) */
price(p,base){if(!def(p))return base;const b=ST(p).b;return b.buy>0?Math.max(1,Math.round(base*(1-b.buy))):base},
/* dipanggil sesudah beli: pakai habis diskon aktif + cashback pasif */
bought(p,base,paid){if(!def(p))return;const b=ST(p).b,a=AS(p),bb=pp(p,'buyBack');
  if(b.buy>0){delete b.buy;if(a)note(p,a,'diskon beli '+mm(base-paid))}
  if(bb.length){const back=Math.round(paid*bb.reduce((s,x)=>s+x.value,0));if(back>0){p.c+=back;note(p,{name:nm(bb)},'cashback '+mm(back))}}},

/* sewa yang harus dibayar p kepada o. commit=true -> status skill benar-benar dipakai/dicatat */
rent(p,o,a,commit){let r=a;
  if(o){const bo=pp(o,'rentBoost');if(bo.length){r=Math.round(r*(1+bo.reduce((s,x)=>s+x.value,0)));if(commit&&r>a)note(o,{name:nm(bo)},'sewa +'+mm(r-a))}}
  const r1=r,w=[];
  pp(p,'rentCut').forEach(x=>{r=Math.round(r*(1-x.value));w.push(x)});
  pp(p,'poorRentCut').forEach(x=>{if(p.c<(x.limit||0)){r=Math.round(r*(1-x.value));w.push(x)}});
  if(commit&&r<r1&&w.length)note(p,{name:nm(w)},'hemat sewa '+mm(r1-r));
  /* hak veto: sekali per cooldown, sewa yang harus dibayar dipotong */
  pp(p,'rentVeto').forEach(x=>{if(r>0&&pRdy(p,x.type)){const r0=r;r=Math.round(r*(1-x.value));if(commit&&r<r0){pArm(p,x);note(p,x,'sewa dipotong '+mm(r0-r)+' (cooldown '+x.cooldown+' giliran)')}}});
  if(def(p)){const b=ST(p).b;if(b.shield>0){r=0;if(commit){b.shield--;if(b.shield<=0)delete b.shield;const x=AS(p);if(x)note(p,x,'sewa gratis!')}}}
  return Math.max(0,r)},

/* petak pajak: {a:jumlah bayar, title, note}; a==0 berarti kebal. Dipanggil SEKALI per pendaratan. */
tax(p,a){const P=PP(p);if(!P.length)return{a,note:''};const st=ST(p);let r=a,notes=[];
  const im=P.find(x=>x.type==='taxImmune');
  if(im){
    /* Suara Rakyat menetralkan kekebalan pajak siapa pun yang bergaya Presiden */
    const ai=alive().filter(q=>q!==p).map(q=>pp(q,'antiImmune')[0]).filter(Boolean)[0];
    if(ai)notes.push(`🗳️ ${ai.name} menetralkan ${im.name}!`);
    else if(pRdy(p,im.type)){pArm(p,im);return{a:0,title:'👑 '+im.name+'!',note:`${p.n} bebas dari pajak (${mm(a)}). Kebal pajak aktif lagi dalam ${im.cooldown} giliran.`}}
    else notes.push(`👑 ${im.name} masih cooldown (sisa ${st.pc[im.type]} giliran).`)}
  const cuts=P.filter(x=>x.type==='taxLord'||x.type==='taxCut');
  if(cuts.length){cuts.forEach(x=>{r=Math.round(r*(1-x.value))});notes.push(`${nm(cuts)}: pajak dipotong ${mm(a-r)}.`)}
  return{a:r,note:notes.join(' ')}},
/* sesudah pajak petak dibayar: pemilik skill pembagi pajak (DPR) kebagian */
taxPaid(p,a){try{alive().forEach(q=>{if(q===p)return;pp(q,'taxLord').forEach(s=>{if(s.share>0){const v=Math.round(a*s.share);if(v>0){q.c+=v;note(q,s,'+'+mm(v)+' dari pajak '+p.n)}}})})}catch(e){}},

/* kartu: denda (dipotong), uang masuk (ditambah) */
fine(p,v){const c=pp(p,'taxCut');if(c.length){let r=v;c.forEach(x=>{r=Math.round(r*(1-x.value))});if(r<v)note(p,{name:nm(c)},'denda kartu -'+mm(v-r));return r}return v},
gain(p,v){const c=pp(p,'cardBonus');if(c.length){const r=Math.round(v*(1+c.reduce((s,x)=>s+x.value,0)));if(r>v)note(p,{name:nm(c)},'bonus kartu +'+mm(r-v));return r}return v},

/* masuk penjara: true bila dibatalkan oleh pasif kebal penjara atau kartu bebas penjara */
jailGuard(p){if(!def(p))return false;
  const ji=pp(p,'jailImmune')[0];
  if(ji&&pRdy(p,ji.type)){pArm(p,ji);note(p,ji,'kebal penjara! (cooldown '+ji.cooldown+' giliran)');return true}
  const b=ST(p).b;if(b.key>0){delete b.key;const a=AS(p);if(a)note(p,a,'lolos dari penjara!');return true}return false},

/* upgrade lahan: biaya akhir; upPaid dipanggil setelah bayar */
upCost(p,c){if(!def(p))return c;const b=ST(p).b;let r=c;
  pp(p,'upgCut').forEach(x=>{r=Math.round(r*(1-x.value))});
  if(b.upg>0)r=Math.round(r*(1-b.upg));
  return Math.max(1,r)},
upPaid(p){if(!def(p))return;const b=ST(p).b;if(b.upg>0){delete b.upg;const a=AS(p);if(a)note(p,a,'diskon upgrade terpakai')}},

/* bonus langkah dadu dari skill aktif (hanya bila tidak di penjara) */
dice(p){if(!def(p)||p.jail)return 0;const b=ST(p).b,v=b.dice|0;if(v>0){delete b.dice;const a=AS(p);if(a)note(p,a,'+'+v+' langkah')}return v},

/* akhir giliran p: semua cooldown berkurang 1; masa segel Reformasi ikut berkurang */
tick(p){if(!p||!p.sk)return;const s=p.sk;if(s.fresh){s.fresh=0}else if(s.cd>0)s.cd--;if(s.pcd>0)s.pcd--;
  if(s.pc)Object.keys(s.pc).forEach(k=>{if(s.pc[k]>0)s.pc[k]--});
  if(s.b&&s.b.seal>0){s.b.seal--;if(s.b.seal<=0){delete s.b.seal;note(p,{name:'Reformasi'},'segel dicabut, skill pasif aktif kembali')}}},

/* ============ SKILL AKTIF ============ */
upTarget(p){const k=S.pl.indexOf(p),ok=i=>S.own[i]==k&&B[i].t=='p'&&S.lv[i]<5;
  if(ok(p.pos))return p.pos;let best=-1;B.forEach((s,i)=>{if(ok(i)&&(best<0||s.p>B[best].p))best=i});return best},
natPart:p=>parts(AS(p)).find(x=>x.type==='nationalize')||null,
/* properti i dilindungi dari Nasionalisasi (pemiliknya punya pasif natShield)? mengembalikan nama skill pelindung */
natGuard(i){const o=S.own[i];if(o==null||o<0)return null;const x=pp(S.pl[o],'natShield')[0];return x||null},
natCost(p,i){const a=AS(p),x=AWSK.natPart(p);if(!a||!x||i==null)return 0;const st=ST(p);
  if(st.u>=a.maxUses||st.cd>0)return 0;
  const s=B[i],o=S.own[i];if(!s||!['p','r','u'].includes(s.t)||o<0||o==S.pl.indexOf(p))return 0;
  if(AWSK.natGuard(i))return 0;
  const c=Math.round(tov(i)*x.value);return p.c>=c?c:0},
/* beli lewat Nasionalisasi dari kartu ambil alih (tanpa tanya lagi; skill gabungan ikut menjalankan bagian lainnya) */
async natBuy(p,i){const a=AS(p),c=AWSK.natCost(p,i);if(!a||!c)return false;
  return await effect(p,a,{nat:i})},

/* apakah bagian aktif x bisa dijalankan sekarang? */
partCan(p,x){const T=x.type,b=ST(p).b;
  if(T==='dice'){if(S.ph!=='roll'||p.jail)return{ok:0,why:'Pakai sebelum melempar dadu'};if(b.dice)return{ok:0,why:'Sudah aktif'}}
  if(T==='buyDisc'&&b.buy)return{ok:0,why:'Sudah aktif'};
  if(T==='upgDisc'&&b.upg)return{ok:0,why:'Sudah aktif'};
  if(T==='shieldRent'&&b.shield)return{ok:0,why:'Sudah aktif'};
  if(T==='jailKey'&&!p.jail&&b.key)return{ok:0,why:'Sudah aktif'};
  if((T==='stealAll'||T==='stealRich')&&alive().filter(q=>q!==p).length<1)return{ok:0,why:'Tidak ada lawan'};
  if(T==='cashPerProp'&&owns(p)<1)return{ok:0,why:'Belum punya properti'};
  if(T==='freeUpgrade'&&AWSK.upTarget(p)<0)return{ok:0,why:'Belum ada lahan yang bisa di-upgrade'};
  if(T==='tol'&&(p.jail||p.pos===0))return{ok:0,why:p.jail?'Tidak bisa dari penjara':'Sudah di Mulai'};
  if(T==='counterPres'&&!alive().some(q=>q!==p&&isPres(q)))return{ok:0,why:'Tidak ada Presiden di permainan'};
  if(T==='nationalize'){if(S.ph!=='end')return{ok:0,why:'Pakai setelah mendarat'};
    if(!AWSK.natCost(p,p.pos)){const gd=S.own[p.pos]>=0&&S.own[p.pos]!==S.pl.indexOf(p)?AWSK.natGuard(p.pos):null;
      return{ok:0,why:gd?'Dilindungi '+gd.name:'Berdiri di properti lawan & uang cukup'}}}
  return{ok:1,why:''}},

can(p){const a=AS(p);if(!a)return{ok:0,why:'Kelas ini tidak punya skill aktif'};
  const st=ST(p);
  if(!S||S.over||p.out)return{ok:0,why:''};
  if(st.u>=a.maxUses)return{ok:0,why:'Skill habis dipakai ('+a.maxUses+'×)'};
  if(st.cd>0)return{ok:0,why:'Cooldown '+st.cd+' giliran'};
  if(S.busy||S.rolling)return{ok:0,why:'Tunggu sebentar…'};
  /* skill gabungan: cukup satu bagian wajib (bukan opt) yang bisa jalan */
  const rs=parts(a).map(x=>({x,r:AWSK.partCan(p,x)}));
  if(rs.some(o=>!o.x.opt&&o.r.ok))return{ok:1,why:''};
  const bad=rs.find(o=>!o.x.opt&&!o.r.ok)||rs.find(o=>!o.r.ok)||rs[0];
  return{ok:0,why:bad?bad.r.why:''}},

async use(){
  if(!S||!S.pl||S.over)return;const p=S.pl[S.t];if(!p||p.bot||!def(p)||!mine())return;
  if(!g$('m').hidden)return;
  const a=AS(p),c=AWSK.can(p);if(!c.ok){if(c.why)toast('✨ '+hx(a.name),hx(c.why));return}
  S.busy=1;try{render()}catch(e){}
  let ok=false;
  try{ok=await effect(p,a)}catch(e){try{showErr('Skill: '+(e&&e.message||e))}catch(x){}}
  finally{S.busy=0}
  try{render()}catch(e){}},

/* dipakai bot-ai.js: pakai skill aktif untuk pemain bot */
async useBot(p){if(!S||!S.pl||S.over||!def(p))return false;const a=AS(p),c=AWSK.can(p);if(!a||!c.ok)return false;
  S.busy=1;try{render()}catch(e){}let ok=false;
  try{ok=await effect(p,a)}catch(e){try{showErr('Skill: '+(e&&e.message||e))}catch(x){}}finally{S.busy=0}
  try{render()}catch(e){}return ok},

/* tombol di papan (#xt): Gunakan Skill + info */
btn(){try{css();if(!S||!S.pl||S.over)return '';
  const any=S.pl.some(q=>def(q)&&!q.out);if(!any)return '';
  const p=S.pl[S.t];let h='';
  if(p&&!p.bot&&!p.out&&def(p)&&mine()){
    const a=AS(p),st=ST(p),c=AWSK.can(p),left=a.maxUses-st.u;
    const sub=left<=0?'habis':st.cd>0?'⏳ cooldown '+st.cd+' giliran':'siap · sisa '+left+'×';
    h+=`<button class="skb${c.ok?' rd':''}" data-a="skill" ${c.ok?'':'disabled'} title="${hx(a.description+(c.why?' — '+c.why:''))}">✨ Gunakan Skill<small>${hx(a.name)} · ${hx(c.ok?sub:(c.why||sub))}</small></button>`}
  return h+`<button class="skb ski" data-a="skinfo" title="Skill semua pemain">ℹ️</button>`}catch(e){return ''}},

/* status pasif untuk daftar info: cooldown tiap bagian + segel */
pStat(p){const st=ST(p),o=[],P=parts(PS(p));
  if(sealed(p))o.push('⛔ dicabut '+st.b.seal+' giliran');
  P.forEach(x=>{if(x.cooldown>0)o.push((P.length>1?x.name+': ':'')+(st.pc[x.type]>0?'cooldown '+st.pc[x.type]:'siap'))});
  return o.length?` <em>(${o.join(' · ')})</em>`:''},

/* daftar skill semua pemain */
info(){try{css();if(!S||!S.pl||S.busy||!g$('m').hidden)return;
  const rows=S.pl.map((p,k)=>{const c=def(p);if(!c)return '';const a=c.activeSkill,s=c.passiveSkill,st=ST(p);
    const left=a.maxUses-st.u,stt=left<=0?'habis':st.cd>0?'cooldown '+st.cd+' giliran':'siap';
    const col=(typeof PC!=='undefined'&&PC[k])||'#888';
    return `<div class="skr" style="border-left-color:${col}"><b>${hx(p.n)} · ${c.e} ${hx(c.n)}${p.out?' (bangkrut)':''}</b><span>🛡️ <b style="display:inline">${hx(s.name)}</b> — ${hx(s.description)}${AWSK.pStat(p)}</span><span>✨ <b style="display:inline">${hx(a.name)}</b> — ${hx(a.description)}</span><em>Skill aktif: ${stt} · sisa ${left}/${a.maxUses}×</em></div>`}).join('');
  if(!rows)return;modal('<h3>✨ Skill Pemain</h3><div class="skl">'+rows+'</div>',['Tutup'])}catch(e){}},

/* ============ sinkron online ============ */
mark(fx){seen=fkey(fx)},
notify(fx){if(!fx||!fx.n)return;const k=fkey(fx);if(k===seen)return;seen=k;
  try{sfx('upgrade')}catch(e){}toast('✨ '+hx(fx.p||'Pemain')+' memakai '+hx(fx.n),hx(fx.t||''))}
};

/* menjalankan satu bagian skill aktif; mengembalikan teks hasil (atau null bila dilewati) */
async function runPart(p,x){const T=x.type,b=ST(p).b;
  if(!AWSK.partCan(p,x).ok)return null;
  if(T==='cash'){p.c+=x.value;sfx('coin');return '+'+mm(x.value)}
  if(T==='stealAll'){let tot=0;alive().forEach(q=>{if(q===p)return;const t=Math.min(x.value,Math.max(0,q.c));q.c-=t;p.c+=t;tot+=t});sfx('coin');return 'merebut '+mm(tot)+' dari semua lawan'}
  if(T==='stealRich'){const q=alive().filter(y=>y!==p).sort((u,v)=>v.c-u.c)[0];if(!q)return null;const t=Math.min(x.value,Math.max(0,q.c));q.c-=t;p.c+=t;sfx('coin');return 'merebut '+mm(t)+' dari '+q.n}
  if(T==='shieldRent'){b.shield=(b.shield|0)+x.value;sfx('buy');return x.value>1?x.value+' sewa berikutnya gratis':'sewa berikutnya gratis'}
  if(T==='buyDisc'){b.buy=x.value;sfx('buy');return 'beli berikutnya diskon '+Math.round(x.value*100)+'%'}
  if(T==='upgDisc'){b.upg=x.value;sfx('buy');return 'upgrade berikutnya diskon '+Math.round(x.value*100)+'%'}
  if(T==='dice'){b.dice=x.value;sfx('buy');return 'dadu berikutnya +'+x.value+' langkah'}
  if(T==='jailKey'){if(p.jail){p.jail=0;p.jt=0;sfx('buy');return 'bebas dari penjara'}b.key=1;sfx('buy');return 'kartu bebas penjara disiapkan'}
  if(T==='cashPerProp'){const v=Math.min(x.limit||1e9,owns(p)*x.value);p.c+=v;sfx('coin');return '+'+mm(v)+' dari '+owns(p)+' properti'}
  if(T==='freeUpgrade'){const i=AWSK.upTarget(p);if(i<0)return null;S.lv[i]++;sfx('upgrade');popCell(i);return B[i].n+' naik ke level '+S.lv[i]}
  if(T==='tol'){const n=(40-p.pos)%40;if(!n)return null;note(p,x,'melaju ke Mulai');await go(p,n);S.dest=null;return 'melaju ke Mulai'}
  /* Reformasi (Suara Rakyat): segel pasif Presiden, kunci skill aktifnya, sita uang */
  if(T==='counterPres'){const tg=alive().filter(q=>q!==p&&isPres(q));if(!tg.length)return null;let tot=0;
    tg.forEach(q=>{const sq=ST(q),qa=AS(q);sq.b.seal=Math.max(sq.b.seal|0,x.value);if(qa)sq.cd=Math.max(sq.cd,qa.cooldown|0);
      const t=Math.min(x.take||0,Math.max(0,q.c));q.c-=t;p.c+=t;tot+=t});
    sfx('takeover');return 'melengserkan '+tg.map(q=>q.n).join(', ')+': pasif dicabut '+x.value+' giliran, skill aktif dikunci, sita '+mm(tot)}
  return null}

/* menjalankan efek skill aktif; mengembalikan true bila jadi dipakai.
   o.nat = nomor petak untuk Nasionalisasi yang sudah diputuskan pemain (dari kartu ambil alih). */
async function effect(p,a,o){o=o||{};const L=parts(a),k=S.pl.indexOf(p),out=[];
  let ni=-1;const nx=L.find(x=>x.type==='nationalize');
  if(nx){const i=o.nat!=null?o.nat:p.pos,c=AWSK.natCost(p,i);
    if(c){
      if(o.nat!=null)ni=i;
      else{const ow=S.pl[S.own[i]],multi=L.length>1;
        const x=await modal(info(i)+`<p>👑 Nasionalisasi ${esc(B[i].n)} milik ${esc(ow.n)} seharga <b>${mm(c)}</b>? Uangmu ${mm(p.c)}.</p>`+(multi?`<p><small>Bagian skill lainnya (${esc(L.filter(y=>y!==nx).map(y=>y.name).filter((v,j,r)=>r.indexOf(v)===j).join(', ')||a.name)}) tetap berjalan.</small></p>`:''),multi?['Nasionalisasi + skill lainnya','Skill lainnya saja','Batal']:['Nasionalisasi','Batal']);
        if(multi){if(x===2||x==null)return false;if(x===0)ni=i}
        else{if(x!==0)return false;ni=i}}}
    else if(!nx.opt)return false}
  for(const x of L){if(x.type==='nationalize')continue;const t=await runPart(p,x);if(t)out.push(t)}
  if(ni>=0){const c=AWSK.natCost(p,ni);if(c){const ow=S.pl[S.own[ni]],s=B[ni];
    p.c-=c;ow.c+=c;S.own[ni]=k;sfx('takeover');popCell(ni);out.push(`menasionalisasi ${s.n} dari ${ow.n} seharga ${mm(c)}`)}}
  if(!out.length)return false;
  return spend(p,a,out.join(' · '))}

/* catat pemakaian: hitung pakai, cooldown, log, toast, kirim ke pemain lain */
function spend(p,a,txt){const st=ST(p);st.u++;st.cd=a.cooldown;st.fresh=1;
  const fx={g:S.gid||'',seq:((S.fx&&S.fx.seq)|0)+1,seat:S.pl.indexOf(p),p:p.n,cls:p.cls,n:a.name,t:txt};
  S.fx=fx;seen=fkey(fx);
  try{log(`✨ ${p.n} memakai skill ${a.name}: ${txt}`)}catch(e){}
  toast('✨ '+hx(a.name),hx(txt));
  try{if(window.ONL&&ONL.skill)ONL.skill(fx)}catch(e){}
  return true}

window.AWSK=AWSK;
try{css()}catch(e){}
})();
