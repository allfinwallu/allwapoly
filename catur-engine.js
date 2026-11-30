/* Allwapoly - Cawatur (catur) : MESIN ATURAN + AI
   Dipakai dua cara dari satu file:
     1) <script src="catur-engine.js"> -> window.CWENG (aturan untuk tampilan)
     2) new Worker('catur-engine.js')   -> AI berpikir di latar belakang (layar tidak macet)
   Papan: 64 petak, indeks 0 = a8 (kiri-atas) ... 63 = h1 (kanan-bawah).
   Isi petak: 0 kosong, +1..+6 putih (pion,kuda,menteri,benteng,ratu,raja), -1..-6 hitam.
   Hak rokade (cr): 1=putih sisi raja, 2=putih sisi ratu, 4=hitam sisi raja, 8=hitam sisi ratu. */
(function(root){
'use strict';
const VAL=[0,100,320,330,500,900,0];
const INF=1e6,MATE=1e5;
const N_OFF=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const K_OFF=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const DIAG=[[-1,-1],[-1,1],[1,-1],[1,1]],ORTH=[[-1,0],[1,0],[0,-1],[0,1]];
const LET='.PNBRQK';
const PST=[null,
 [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
 [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
 [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
 [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
 [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
 [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]
];

function kingSq(b,s){const k=s?-6:6;for(let i=0;i<64;i++)if(b[i]===k)return i;return -1}

/* apakah petak sq diserang oleh sisi `by` (0 putih, 1 hitam) */
function attacked(b,sq,by){
  const sg=by?-1:1,r=sq>>3,c=sq&7;
  const pr=by?r-1:r+1;
  if(pr>=0&&pr<8){if(c>0&&b[pr*8+c-1]===sg)return true;if(c<7&&b[pr*8+c+1]===sg)return true}
  for(let k=0;k<8;k++){const rr=r+N_OFF[k][0],cc=c+N_OFF[k][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===2*sg)return true}
  for(let k=0;k<8;k++){const rr=r+K_OFF[k][0],cc=c+K_OFF[k][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===6*sg)return true}
  for(let k=0;k<4;k++){let rr=r+DIAG[k][0],cc=c+DIAG[k][1];
    while(rr>=0&&rr<8&&cc>=0&&cc<8){const v=b[rr*8+cc];if(v){if(v===3*sg||v===5*sg)return true;break}rr+=DIAG[k][0];cc+=DIAG[k][1]}}
  for(let k=0;k<4;k++){let rr=r+ORTH[k][0],cc=c+ORTH[k][1];
    while(rr>=0&&rr<8&&cc>=0&&cc<8){const v=b[rr*8+cc];if(v){if(v===4*sg||v===5*sg)return true;break}rr+=ORTH[k][0];cc+=ORTH[k][1]}}
  return false}

/* nilai penyerang termurah ke petak sq oleh sisi `by` (0 bila tak ada) */
function lva(b,sq,by){
  const sg=by?-1:1,r=sq>>3,c=sq&7;let m=0;const up=v=>{if(!m||v<m)m=v};
  const pr=by?r-1:r+1;
  if(pr>=0&&pr<8){if(c>0&&b[pr*8+c-1]===sg)up(100);if(c<7&&b[pr*8+c+1]===sg)up(100)}
  for(let k=0;k<8;k++){const rr=r+N_OFF[k][0],cc=c+N_OFF[k][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===2*sg)up(320)}
  for(let k=0;k<4;k++){let rr=r+DIAG[k][0],cc=c+DIAG[k][1];
    while(rr>=0&&rr<8&&cc>=0&&cc<8){const v=b[rr*8+cc];if(v){if(v===3*sg)up(330);else if(v===5*sg)up(900);break}rr+=DIAG[k][0];cc+=DIAG[k][1]}}
  for(let k=0;k<4;k++){let rr=r+ORTH[k][0],cc=c+ORTH[k][1];
    while(rr>=0&&rr<8&&cc>=0&&cc<8){const v=b[rr*8+cc];if(v){if(v===4*sg)up(500);else if(v===5*sg)up(900);break}rr+=ORTH[k][0];cc+=ORTH[k][1]}}
  for(let k=0;k<8;k++){const rr=r+K_OFF[k][0],cc=c+K_OFF[k][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===6*sg)up(2000)}
  return m}

/* langkah pseudo-legal. mods:{sh:petak bidak kebal (tak bisa dimakan), fz:petak bidak beku (tak bisa jalan)} */
function gen(st,mods,caps){
  const b=st.b,s=st.s,sg=s?-1:1,mv=[];
  const sh=mods?mods.sh:-1,fz=mods?mods.fz:-1;
  for(let i=0;i<64;i++){
    const v=b[i];if(!v||(v>0)!==(sg>0)||i===fz)continue;
    const p=v<0?-v:v,r=i>>3,c=i&7;
    if(p===1){
      const dr=s?1:-1,r1=r+dr,promo=(r1===(s?7:0));
      if(r1>=0&&r1<8){
        const t=r1*8+c;
        if(!b[t]){
          if(promo){mv.push({f:i,t,p:5,x:0},{f:i,t,p:4,x:0},{f:i,t,p:3,x:0},{f:i,t,p:2,x:0})}
          else if(!caps){mv.push({f:i,t,p:0,x:0});
            if(r===(s?1:6)&&!b[t+dr*8])mv.push({f:i,t:t+dr*8,p:0,x:4})}
        }
        for(let dc=-1;dc<=1;dc+=2){
          const cc=c+dc;if(cc<0||cc>7)continue;
          const tt=r1*8+cc,tv=b[tt];
          if(tv&&(tv>0)!==(sg>0)){
            if(tt===sh)continue;
            if(promo){mv.push({f:i,t:tt,p:5,x:0},{f:i,t:tt,p:4,x:0},{f:i,t:tt,p:3,x:0},{f:i,t:tt,p:2,x:0})}
            else mv.push({f:i,t:tt,p:0,x:0})
          }else if(!tv&&tt===st.enp&&b[r*8+cc]===-sg&&r*8+cc!==sh)mv.push({f:i,t:tt,p:0,x:2})
        }
      }
    }else if(p===2||p===6){
      const T=p===2?N_OFF:K_OFF;
      for(let k=0;k<8;k++){
        const rr=r+T[k][0],cc=c+T[k][1];if(rr<0||rr>7||cc<0||cc>7)continue;
        const t=rr*8+cc,tv=b[t];
        if(!tv){if(!caps)mv.push({f:i,t,p:0,x:0})}
        else if((tv>0)!==(sg>0)&&t!==sh)mv.push({f:i,t,p:0,x:0})
      }
      if(p===6&&!caps){
        const kf=s?4:60,e=1-s;
        if(i===kf&&!attacked(b,kf,e)){
          const rk=s?-4:4;
          if((st.cr&(s?4:1))&&b[kf+3]===rk&&kf+3!==fz&&!b[kf+1]&&!b[kf+2]&&!attacked(b,kf+1,e)&&!attacked(b,kf+2,e))mv.push({f:kf,t:kf+2,p:0,x:1});
          if((st.cr&(s?8:2))&&b[kf-4]===rk&&kf-4!==fz&&!b[kf-1]&&!b[kf-2]&&!b[kf-3]&&!attacked(b,kf-1,e)&&!attacked(b,kf-2,e))mv.push({f:kf,t:kf-2,p:0,x:1});
        }
      }
    }else{
      const D=p===3?DIAG:(p===4?ORTH:DIAG.concat(ORTH));
      for(let k=0;k<D.length;k++){
        let rr=r+D[k][0],cc=c+D[k][1];
        while(rr>=0&&rr<8&&cc>=0&&cc<8){
          const t=rr*8+cc,tv=b[t];
          if(!tv){if(!caps)mv.push({f:i,t,p:0,x:0})}
          else{if((tv>0)!==(sg>0)&&t!==sh)mv.push({f:i,t,p:0,x:0});break}
          rr+=D[k][0];cc+=D[k][1]
        }
      }
    }
  }
  return mv}

function make(st,m){
  const b=st.b.slice(),s=st.s,v=b[m.f],p=v<0?-v:v;
  let cr=st.cr,enp=-1,hm=st.hm+1;
  if(b[m.t]||p===1)hm=0;
  b[m.t]=m.p?(s?-m.p:m.p):v;b[m.f]=0;
  if(m.x&2)b[m.t+(s?-8:8)]=0;
  if(m.x&1){if(m.t>m.f){b[m.f+1]=b[m.f+3];b[m.f+3]=0}else{b[m.f-1]=b[m.f-4];b[m.f-4]=0}}
  if(m.x&4)enp=(m.f+m.t)>>1;
  if(p===6)cr&=s?~12:~3;
  if(m.f===63||m.t===63)cr&=~1;
  if(m.f===56||m.t===56)cr&=~2;
  if(m.f===7||m.t===7)cr&=~4;
  if(m.f===0||m.t===0)cr&=~8;
  return{b,s:1-s,cr,enp,hm,fm:st.fm+(s?1:0)}}

function inCheck(st){const k=kingSq(st.b,st.s);return k>=0&&attacked(st.b,k,1-st.s)}

/* langkah legal. opts.noCheck: buang langkah yang memberi skak (dipakai skill Langkah Ganda) */
function legalMoves(st,mods,opts){
  const pm=gen(st,mods,false),out=[],s=st.s,nc=!!(mods&&mods.ex);
  for(let i=0;i<pm.length;i++){
    const m=pm[i],ns=make(st,m),k=kingSq(ns.b,s);
    if(k<0||attacked(ns.b,k,1-s))continue;
    if(nc){const ek=kingSq(ns.b,1-s);if(ek<0||attacked(ns.b,ek,s))continue}
    out.push(m)}
  return out}

function insufficient(b){
  let n=0,minor=0;
  for(let i=0;i<64;i++){const v=b[i]<0?-b[i]:b[i];if(!v||v===6)continue;if(v===1||v===4||v===5)return false;minor++;n++}
  return n<=1||false}

/* ---------- evaluasi (nilai untuk sisi yang jalan) ---------- */
function evalSide(st){
  const b=st.b;let s=0,npm=0,wb=0,bb=0;
  for(let i=0;i<64;i++){const v=b[i];if(!v)continue;const a=v<0?-v:v;if(a>1&&a<6)npm+=VAL[a]}
  const eg=npm<2400;
  for(let i=0;i<64;i++){
    const v=b[i];if(!v)continue;
    const a=v<0?-v:v,w=v>0,ix=w?i:i^56;let ps;
    if(a===6){ps=eg?-10*Math.max(Math.abs((ix>>3)-3.5),Math.abs((ix&7)-3.5))*2+ (ix>>3)*0:PST[6][ix];if(eg)ps+=40}
    else ps=PST[a][ix];
    s+=(w?1:-1)*(VAL[a]+ps);
    if(a===3){if(w)wb++;else bb++}
  }
  if(wb>1)s+=30;if(bb>1)s-=30;
  return st.s?-s:s}

function order(ms,b){
  for(let i=0;i<ms.length;i++){
    const m=ms[i],tv=b[m.t],mv=b[m.f];
    m.o=(tv?10*VAL[tv<0?-tv:tv]-VAL[mv<0?-mv:mv]/10:0)+(m.p?VAL[m.p]:0)+((m.x&2)?900:0)}
  ms.sort((x,y)=>y.o-x.o)}

function qs(st,a,b,ctx,q){
  const e=evalSide(st);
  if(q>=4)return e;
  if(e>=b)return e;
  if(e>a)a=e;
  const pm=gen(st,null,true);order(pm,st.b);
  for(let i=0;i<pm.length;i++){
    const m=pm[i],ns=make(st,m),k=kingSq(ns.b,st.s);
    if(k<0||attacked(ns.b,k,ns.s))continue;
    const sc=-qs(ns,-b,-a,ctx,q+1);
    if(sc>=b)return sc;if(sc>a)a=sc}
  return a}

function nega(st,d,a,b,ply,ctx){
  if((++ctx.n&2047)===0&&Date.now()>ctx.dl)ctx.stop=1;
  if(ctx.stop)return 0;
  if(st.hm>=100)return 0;
  const k=kingSq(st.b,st.s),ck=k>=0&&attacked(st.b,k,1-st.s);
  if(ck&&ply<14)d++;
  if(d<=0)return qs(st,a,b,ctx,0);
  const ms=legalMoves(st,null);
  if(!ms.length)return ck?-MATE+ply:0;
  order(ms,st.b);
  let best=-INF;
  for(let i=0;i<ms.length;i++){
    const sc=-nega(make(st,ms[i]),d-1,-b,-a,ply+1,ctx);
    if(ctx.stop)return 0;
    if(sc>best)best=sc;
    if(best>a)a=best;
    if(a>=b)break}
  return best}

/* pilih langkah terbaik. lv:{d:kedalaman maks, noise:kekacauan (level mudah), ms:batas waktu} */
function best(st,mods,lv){
  const ms=legalMoves(st,mods);
  if(!ms.length)return null;
  if(ms.length===1)return ms[0];
  lv=lv||{d:2,noise:0,ms:800};
  const ctx={n:0,stop:0,dl:Date.now()+(lv.ms||800)};
  order(ms,st.b);
  let bm=ms[0];
  for(let d=1;d<=lv.d;d++){
    const list=ms.slice().sort((x,y)=>(y===bm)-(x===bm));
    let a=-INF,cur=null,cs=-INF,ok=true;
    for(let i=0;i<list.length;i++){
      const m=list[i],ns=make(st,m);
      let sc=lv.noise>0?-nega(ns,d-1,-INF,INF,1,ctx):-nega(ns,d-1,-INF,-a,1,ctx);
      if(ctx.stop){ok=false;break}
      sc+=Math.random()*3+(lv.noise?(Math.random()*2-1)*lv.noise:0);
      if(sc>cs){cs=sc;cur=m}
      if(sc>a)a=sc}
    if(!ok)break;
    bm=cur||bm;
    if(cs>MATE-50)break}
  return bm}

/* ---------- bantuan ---------- */
function fromFEN(f){
  const p=f.split(' '),b=new Int8Array(64);let i=0;
  for(const ch of p[0]){if(ch==='/')continue;if(ch>='1'&&ch<='8'){i+=+ch;continue}
    const k=LET.indexOf(ch.toUpperCase());b[i++]=ch===ch.toUpperCase()?k:-k}
  let cr=0;const c=p[2]||'-';if(c.includes('K'))cr|=1;if(c.includes('Q'))cr|=2;if(c.includes('k'))cr|=4;if(c.includes('q'))cr|=8;
  let enp=-1;if(p[3]&&p[3]!=='-')enp=(8-+p[3][1])*8+'abcdefgh'.indexOf(p[3][0]);
  return{b,s:p[1]==='b'?1:0,cr,enp,hm:+p[4]||0,fm:+p[5]||1}}
function perft(st,d){
  if(d===0)return 1;let n=0;const ms=legalMoves(st,null);
  for(const m of ms)n+=d===1?1:perft(make(st,m),d-1);return n}

const API={gen,make,attacked,lva,legalMoves,inCheck,kingSq,insufficient,evalSide,best,fromFEN,perft,VAL};

/* mode Web Worker: terima {id,st,mods,lv} -> balas {id,mv} */
if(typeof WorkerGlobalScope!=='undefined'&&typeof self!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=function(e){
    const d=e.data;let mv=null;
    try{mv=best(d.st,d.mods,d.lv)}catch(x){}
    if(mv)delete mv.o;
    self.postMessage({id:d.id,mv})}
}else if(typeof module!=='undefined'&&module.exports){module.exports=API}
else root.CWENG=API;
})(typeof window!=='undefined'?window:this);
