import * as T from '../vendor/three/three.module.min.js';
import {loadToon} from './toon.js';
import {assetUrl} from '../mable-assets.js';
const V=()=>new T.Vector3(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export async function loadNightAssets(){
 const response=await fetch('./characters/night.json');if(!response.ok)throw Error('Data hantu belum tersedia.');
 const config=await response.json(),[actors,flashlight]=await Promise.all([Promise.all(Object.values(config.ghosts).map(loadToon)),loadToon(config.flashlight)]);
 return {actors:Object.fromEntries(Object.keys(config.ghosts).map((k,i)=>[k,actors[i]])),flashlight,config};
}
// Static navigation uses the same visible solid footprints as the Rapier world.
// Narrow-phase movement is always resolved by Rapier, not by this steering grid.
function navigation(obstacles,radius){
 const step=2,min=-52,count=53,boxes=obstacles.map(m=>new T.Box3().setFromObject(m)).filter(b=>b.max.y>.4&&b.min.y<3.4);
 const free=(x,z)=>Math.abs(x)<51&&Math.abs(z)<51&&!boxes.some(b=>x>b.min.x-radius-step*.5&&x<b.max.x+radius+step*.5&&z>b.min.z-radius-step*.5&&z<b.max.z+radius+step*.5);
 const cells=Array.from({length:count*count},(_,i)=>free(min+(i%count)*step,min+Math.floor(i/count)*step));
 const point=i=>new T.Vector3(min+(i%count)*step,0,min+Math.floor(i/count)*step);
 const index=p=>clamp(Math.round((p.z-min)/step),0,count-1)*count+clamp(Math.round((p.x-min)/step),0,count-1);
 function nearest(p){let id=index(p);if(cells[id])return id;let best=-1,d=Infinity;for(let i=0;i<cells.length;i++)if(cells[i]){const q=point(i),v=q.distanceToSquared(p);if(v<d){d=v;best=i}}return best;}
 function route(start,target){const a=nearest(start),b=nearest(target);if(a<0||b<0)return [];
 const open=[a],cost=new Map([[a,0]]),parent=new Map(),closed=new Set();let end=a;
 for(let n=0;open.length&&n<2809;n++){let at=0,best=Infinity;for(let j=0;j<open.length;j++){const i=open[j],v=cost.get(i)+point(i).distanceTo(point(b));if(v<best){at=j;best=v}}const i=open.splice(at,1)[0];end=i;if(i===b)break;closed.add(i);
 const x=i%count,z=Math.floor(i/count);for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const xx=x+dx,zz=z+dz,k=zz*count+xx;if(xx<0||zz<0||xx>=count||zz>=count||!cells[k]||closed.has(k))continue;if(dx&&dz&&(!cells[z*count+xx]||!cells[zz*count+x]))continue;const c=cost.get(i)+Math.hypot(dx,dz)*step;if(c<(cost.get(k)??Infinity)){cost.set(k,c);parent.set(k,i);if(!open.includes(k))open.push(k)}}}
 if(end!==b)return [];const path=[];for(let i=b;i!==a;i=parent.get(i)){if(i===undefined)return [];path.unshift(point(i))}if(free(target.x,target.z))path.push(target.clone());return path;
 }
 return {free,route};
}
export function createNightSystem({assets,scene,world,RAPIER,hero,camera,torch,solids,trees,notify,steal,breakFence,play,P}){
 scene.updateMatrixWorld(true);const occluders=[...solids,...trees.map(g=>g.children[0])];
 const ray=new T.Raycaster(),direction=V(),origin=V(),target=V(),tmp=V();
 const camp=new T.Vector3(-6,0,3.8),actors=assets.actors;
 const navSmall=navigation(occluders,.32),navLarge=navigation(occluders,1.1);
 function clear(a,b){direction.copy(b).sub(a);const d=direction.length();if(d<.05)return true;ray.set(a,direction.divideScalar(d));ray.near=.06;ray.far=Math.max(.06,d-.12);return ray.intersectObjects(occluders,false).length===0;}
 const ghosts=Object.entries(actors).map(([id,model])=>{
  const g={id,model,node:model.actor,active:false,speed:0,lit:false,behavior:'tersembunyi',route:[],routeAge:0,lastTarget:V(),attack:0,step:0,retreat:0,steal:0,smash:0,lastSeen:V(),memory:0,draining:false};scene.add(g.node);g.node.visible=false;
  if(id!=='kuntilanak'){const radius=id==='genderuwo'?1.0:.28,half=id==='genderuwo'?.70:.3;g.y=radius+half+.05;g.body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0,g.y,0));g.collider=world.createCollider(RAPIER.ColliderDesc.capsule(half,radius),g.body);g.controller=world.createCharacterController(.025);g.controller.setSlideEnabled(true);g.body.setEnabled(false);g.nav=id==='genderuwo'?navLarge:navSmall;}
  return g;
 });
 const tuyul=ghosts.find(g=>g.id==='tuyul'),giant=ghosts.find(g=>g.id==='genderuwo'),kunti=ghosts.find(g=>g.id==='kuntilanak');
 // A faint sack glow and clearly legible rupiah mark; no extra point-light shadows.
 const glow=new T.PointLight('#80ef67',2.2,2.5,2);glow.position.set(0,.6,.22);tuyul.node.add(glow);
 const labelCanvas=document.createElement('canvas');labelCanvas.width=128;labelCanvas.height=96;const l=labelCanvas.getContext('2d');l.clearRect(0,0,128,96);l.fillStyle='#173d25';l.font='bold 65px Georgia';l.textAlign='center';l.fillText('Rp',64,70);const labelTexture=new T.CanvasTexture(labelCanvas);labelTexture.colorSpace=T.SRGBColorSpace;
 const label=new T.Mesh(new T.PlaneGeometry(.35,.26),new T.MeshBasicMaterial({map:labelTexture,transparent:true,depthWrite:false,side:T.DoubleSide}));label.position.set(0,.65,.35);label.rotation.y=Math.PI;tuyul.node.add(label);
 const paperCanvas=document.createElement('canvas');paperCanvas.width=128;paperCanvas.height=80;const q=paperCanvas.getContext('2d');q.fillStyle='#e1ded0';q.fillRect(0,0,128,80);q.strokeStyle='#39343a';q.lineWidth=4;q.strokeRect(2,2,124,76);q.beginPath();q.moveTo(0,0);q.lineTo(64,46);q.lineTo(128,0);q.moveTo(0,80);q.lineTo(45,39);q.moveTo(128,80);q.lineTo(83,39);q.stroke();for(let x=0;x<128;x+=5){q.fillStyle='#615d5510';q.fillRect(x,0,1,80)}
 const paperTexture=new T.CanvasTexture(paperCanvas);paperTexture.colorSpace=T.SRGBColorSpace;const paperMat=new T.MeshStandardMaterial({map:paperTexture,roughness:1,side:T.DoubleSide,emissive:'#cad7d9',emissiveIntensity:.12});
 const papers=new T.Group();kunti.node.add(papers);for(let i=0;i<7;i++){const p=new T.Mesh(new T.PlaneGeometry(.32,.2),paperMat);papers.add(p);}
 const flash=assets.flashlight.actor;scene.add(flash);const getMount=()=>hero.userData.flashlightMount??hero.getObjectByName('bone_28');
 const lensGlow=new T.Mesh(new T.CircleGeometry(.041,20),new T.MeshBasicMaterial({color:'#e4f3cf',transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));lensGlow.position.set(0,.065,.164);flash.add(lensGlow);
 const beam=new T.Mesh(new T.ConeGeometry(1,1,20,1,true),new T.MeshBasicMaterial({color:'#d4e6cf',transparent:true,opacity:.035,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));beam.geometry.translate(0,-.5,0);beam.geometry.rotateX(-Math.PI/2);scene.add(beam);
 let elapsed=0,nightWas=false,shake=0,thefts=0,breaks=0,spawns=0,extraDrain=0;
 function setActive(g,on,pos){if(g.active===on)return;g.active=on;g.node.visible=on;g.body?.setEnabled(on);g.route=[];g.routeAge=0;g.speed=0;g.attack=0;g.lit=false;g.draining=false;g.smash=0;g.retreat=0;g.steal=0;g.memory=0;g.step=0;g.behavior=on?'mencari':'tersembunyi';if(on){g.node.position.copy(pos);g.body?.setTranslation({x:pos.x,y:g.y,z:pos.z},true);g.model.reset();}}
 function spawn(g,desired){let p=desired.clone();if(g.nav&&!g.nav.free(p.x,p.z)){const route=g.nav.route(desired,new T.Vector3(0,0,7));p=route[0]??new T.Vector3(0,0,-12)}setActive(g,true,p);}
 function approach(g,destination,speed,dt){g.routeAge-=dt;g.lastTarget.y=0;const dest=destination.clone();dest.y=0;
 if(g.routeAge<=0||g.lastTarget.distanceTo(dest)>3){g.route=g.nav.route(g.node.position,dest);g.routeAge=.9;g.lastTarget.copy(dest)}
 while(g.route.length&&g.node.position.distanceTo(g.route[0])<.48)g.route.shift();const next=g.route[0];if(!next){g.speed=0;return}
 const delta=next.clone().sub(g.node.position);delta.y=0;const length=delta.length();delta.normalize().multiplyScalar(Math.min(length,speed*dt));g.controller.computeColliderMovement(g.collider,{x:delta.x,y:-dt,z:delta.z});const m=g.controller.computedMovement(),p=g.body.translation();g.body.setTranslation({x:p.x+m.x,y:g.y,z:p.z+m.z},true);g.node.position.set(p.x+m.x,0,p.z+m.z);g.speed=Math.hypot(m.x,m.z)/dt;
 if(g.speed>.05){const angle=Math.atan2(-m.x,-m.z);g.node.rotation.y+=Math.atan2(Math.sin(angle-g.node.rotation.y),Math.cos(angle-g.node.rotation.y))*Math.min(1,dt*10)}
 }
 function isLit(g,state){if(!state.flash||state.battery<=0)return false;origin.copy(torch.position);target.copy(g.node.position);target.y+=g.id==='tuyul'?.65:1.6;tmp.copy(target).sub(origin);const d=tmp.length();const forward=torch.target.position.clone().sub(origin).normalize();return d<(state.led?26:20)&&forward.dot(tmp.normalize())>Math.cos(torch.angle*.9)&&clear(origin,target);}
 function hit(g,state,safe,damage){if(g.attack>0||safe)return;state.hp-=damage;state.sanity=Math.max(0,state.sanity-6);g.attack=1.7;notify(g.id==='genderuwo'?'Genderuwo menghantam! Berlindung di balik pohon atau gedung.':'Kuntilanak menyambar! Minum Kopi Hitam untuk pulihkan kewarasan.');}
 function update(dt,state,safe){elapsed+=dt;shake=Math.max(0,shake-dt*5);extraDrain=0;const night=state.time>=40;
 if(!night){for(const g of ghosts)setActive(g,false);nightWas=false;return ''}
 if(!nightWas){spawn(tuyul,new T.Vector3(18,0,6));spawn(giant,new T.Vector3(0,0,-14));nightWas=true;notify('Tuyul mengincar Pos Ronda. Sorot sentermu; hindari Genderuwo!');}
 if(state.sanity<40&&!kunti.active){let p=hero.position.clone().add(new T.Vector3(5,0,-3));for(let i=0;i<12;i++){const a=i*Math.PI/6,pick=hero.position.clone().add(new T.Vector3(Math.sin(a)*6,0,-Math.cos(a)*6));if(navSmall.free(pick.x,pick.z)&&clear(hero.position.clone().add(new T.Vector3(0,1.5,0)),pick.clone().add(new T.Vector3(0,1.5,0)))){p=pick;break}}setActive(kunti,true,p);spawns++;play('whisper',.65);notify('Kuntilanak Amplop muncul! Kewarasan di bawah 40%.');}
 if(state.sanity>=40)setActive(kunti,false);
 let warning='';for(const g of ghosts){if(!g.active)continue;g.attack-=dt;g.lit=isLit(g,state);g.draining=false;const distance=g.node.position.distanceTo(hero.position);
 if(g===tuyul){g.retreat=Math.max(0,g.retreat-dt);g.steal=Math.max(0,g.steal-dt);if(g.lit)g.retreat=.45;
 if(g.retreat>0){g.behavior='mundur';const away=g.node.position.clone().sub(hero.position).setY(0).normalize();approach(g,g.node.position.clone().addScaledVector(away,4),P('tuyulSpeed')*.42,dt);warning='Tuyul tersorot • pertahankan arah cahaya.'}
 else if(g.steal>0){g.behavior='kabur';approach(g,new T.Vector3(24,0,6),P('tuyulSpeed'),dt)}
 else{g.behavior='mencuri';approach(g,camp,P('tuyulSpeed')*(state.fence&&g.node.position.length()<8?.45:1),dt);if(g.node.position.distanceTo(camp)<1.7){if(steal()){thefts++;play('coins',.7)}g.steal=7;g.routeAge=0;}if(distance<12&&!warning)warning='Tuyul mengincar Pos Ronda • sorot sentermu.'}
 }
 if(g===giant){const sees=clear(g.node.position.clone().add(new T.Vector3(0,2,0)),hero.position.clone().add(new T.Vector3(0,1.2,0)));if(sees&&distance<32){g.lastSeen.copy(hero.position);g.memory=2.2}else g.memory=Math.max(0,g.memory-dt);
 const radius=Math.hypot(g.node.position.x,g.node.position.z);if(state.fence&&radius<7.3&&radius>3.5){g.behavior='menghancurkan pagar';g.speed=0;g.smash+=dt;if(g.smash>.85){breakFence();breaks++;play('crack',.85);shake=.7;g.smash=0;notify('Pagar Bambu Kuning dihancurkan Genderuwo!')}}
 else if(g.memory>0){g.behavior=sees?'mengejar':'mencari jejak';approach(g,g.lastSeen,P('enemySpeed')*.65,dt)}else{g.behavior='kehilangan jejak';g.speed=0}
 if(g.speed>.1){g.step+=dt;const period=(g.model.action?.getClip().duration??1.36)/(2*(g.model.action?.getEffectiveTimeScale()||1));if(g.step>=period){g.step-=period;if(distance<14){play('stomp',.65*(1-distance/18));shake=Math.max(shake,.42*(1-distance/14))}}}
 if(distance<2.15&&sees)hit(g,state,false,18);
 if(distance<13)warning='Genderuwo kebal senter • berlindung!';
 }
 if(g===kunti){g.behavior='menatap';const delta=hero.position.clone().sub(g.node.position).setY(0),d=delta.length();if(d>3.5&&!safe)g.node.position.addScaledVector(delta.normalize(),dt*1.7);g.node.rotation.y=Math.atan2(-delta.x,-delta.z);g.node.position.y=.65+Math.sin(elapsed*2)*.13;
 const sees=clear(g.node.position.clone().add(new T.Vector3(0,1.35,0)),hero.position.clone().add(new T.Vector3(0,1.2,0)));if(d<10&&sees){const loss=Math.min(state.battery,P('hauntDrain')*dt*(d<2.5?1.6:1));state.battery-=loss;extraDrain+=loss;g.draining=true;warning='Kuntilanak menguras baterai • pulihkan kewarasan.'}if(d<2.4&&sees)hit(g,state,safe,8);
 papers.children.forEach((p,i)=>{const a=elapsed*.9+i*Math.PI*2/7;p.position.set(Math.cos(a)*1.05,.6+Math.sin(a*1.7)*.5,Math.sin(a)*.8);p.rotation.set(Math.sin(a)*.3,a+.4,Math.sin(a*1.3)*.3)});
 }
 g.model.update(dt,g===kunti||g.speed>.04||g.smash>0,g.speed);
 }
 return warning;
 }
 function render(state,dt){hero.updateMatrixWorld(true);const mount=getMount();if(mount)mount.getWorldPosition(flash.position);else flash.position.copy(hero.position).add(new T.Vector3(.4,1.15,0));camera.getWorldDirection(direction);target.copy(camera.position).addScaledVector(direction,35);flash.lookAt(target);flash.updateMatrixWorld(true);torch.position.copy(flash.position).addScaledVector(target.clone().sub(flash.position).normalize(),.14);torch.target.position.copy(target);torch.visible=state.flash&&state.battery>0;torch.intensity=state.led?120:65;torch.distance=state.led?30:23;
 // Light and repulsion stop at an occluder, including trunks; nearby surfaces stay lit.
 direction.copy(target).sub(torch.position).normalize();ray.set(torch.position,direction);ray.near=.08;ray.far=torch.distance;const hit=ray.intersectObjects(occluders,false)[0];const length=hit?Math.min(torch.distance,hit.distance+.08):torch.distance;torch.distance=length;
 lensGlow.visible=torch.visible;beam.visible=torch.visible;beam.position.copy(torch.position);beam.lookAt(target);beam.scale.set(length*Math.tan(torch.angle),length*Math.tan(torch.angle),length);if(shake>0){camera.position.x+=Math.sin(elapsed*47)*shake*.045;camera.position.y+=Math.sin(elapsed*39)*shake*.06}
 }
 return {update,render,reset(){for(const g of ghosts)setActive(g,false);nightWas=false;elapsed=0;shake=0;thefts=breaks=spawns=0},snapshot(){return {ghosts:ghosts.map(g=>({id:g.id,active:g.active,position:g.node.position.toArray(),behavior:g.behavior,illuminated:g.lit,speed:g.speed,draining:g.draining,animation:g.model.snapshot()})),thefts,breaks,spawns,extraDrain,shake,flashlight:{position:torch.position.toArray(),direction:torch.target.position.clone().sub(torch.position).normalize().toArray(),visible:torch.visible,range:torch.distance},cameraDirection:camera.getWorldDirection(V()).toArray()}}};
}
