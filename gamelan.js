/* Allwapoly - musik gamelan latar bersama (WAUNO & Ludo). Sintetis WebAudio, tanpa file mp3.
   API: GML.start() GML.stop() GML.toggle() GML.muted() GML.label()  |  status bisu disimpan di 'aw_gml' */
(()=>{
if(window.GML)return;
const SC=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99];
const MEL=[0,2,4,2,3,2,1,-1,0,2,4,5,4,3,2,-1,5,4,3,2,4,3,1,-1,0,1,2,4,3,2,0,-1];
const BAS=[146.83,110,123.47,110];
let AC=null,MG=null,MUTE=false,WANT=0,ON=0,MT=0,MST=0,MI=0,VOLV=.35;
/* daftar tema musik: tambah tema baru cukup dengan menambah baris di sini (lalu tangani id-nya di index.html) */
const THEMES=[{id:'gamelan',n:'Gamelan',e:'🥁'},{id:'klasik',n:'Klasik',e:'🎲'}];
let TH='gamelan';try{const t=localStorage.getItem('aw_mth');if(THEMES.some(x=>x.id===t))TH=t}catch(e){}
try{const v=localStorage.getItem('aw_gml');MUTE=(v==null?localStorage.getItem('aw_unom'):v)==='1'}catch(e){}
function ctx(){if(!AC){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();MG=AC.createGain();MG.gain.value=VOLV;const cp=AC.createDynamicsCompressor();MG.connect(cp);cp.connect(AC.destination)}catch(e){AC=null;return null}}return AC}
function tn(f,t,d,ty,v){const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);
g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.05)}
function bell(f,t,v){tn(f,t,1.1,'sine',v);tn(f*2.76,t,.4,'sine',v*.25);tn(f*.5,t,.9,'triangle',v*.4)}
function step(i,t){const m=MEL[i%MEL.length];if(m>=0)bell(SC[m],t,.5);
if(i%8===0){tn(BAS[(i/8|0)%4],t,1.6,'triangle',.7);if(i%16===0)tn(73.42,t,2.4,'sine',.8)}
if(i%4===2)tn(SC[(i/4|0)%3]*2,t,.25,'sine',.12)}
function tick(){if(!AC||!ON)return;while(MST<AC.currentTime+.5){step(MI,MST);MST+=.34;MI++}}
function halt(){ON=0;clearInterval(MT)}
function start(force){WANT=1;if(force&&MUTE){MUTE=false;try{localStorage.setItem('aw_gml','0')}catch(e){}}if(MUTE||!ctx())return;try{AC.resume()}catch(e){}
if(ON)return;ON=1;MST=AC.currentTime+.15;MI=0;clearInterval(MT);MT=setInterval(tick,120);tick()}
function stop(){WANT=0;halt()}
function toggle(){MUTE=!MUTE;try{localStorage.setItem('aw_gml',MUTE?'1':'0')}catch(e){}
if(MUTE)halt();else if(WANT)start();return MUTE}
/* browser (terutama HP) hanya mengizinkan suara setelah ketukan selesai (touchend/click), bukan saat pointerdown: coba lagi di semua event itu */
const kick=()=>{if(!WANT||MUTE)return;if(AC&&AC.state!=='running'){try{AC.resume()}catch(e){}}if(!ON)start()};
['pointerdown','pointerup','touchend','click','keydown'].forEach(t=>document.addEventListener(t,kick,{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{if(!AC)return;try{if(document.hidden)AC.suspend();else if(WANT&&!MUTE)AC.resume()}catch(e){}});
function vol(v,tc){VOLV=Math.max(0,Math.min(1,v));if(MG&&AC){try{MG.gain.setTargetAtTime(VOLV,AC.currentTime,tc||.08)}catch(e){}}}
function setTheme(id){if(!THEMES.some(x=>x.id===id))return TH;TH=id;try{localStorage.setItem('aw_mth',id)}catch(e){}return TH}
window.GML={start,stop,toggle,vol,state:()=>AC?AC.state:'belum-dibuat',muted:()=>MUTE,label:()=>MUTE?'🔇':'🔊',themes:()=>THEMES.slice(),theme:()=>TH,setTheme};
})();
