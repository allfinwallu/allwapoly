import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from '../vendor/three/addons/loaders/DRACOLoader.js';
import '../vendor/mable-draco.js';
import {assetUrl} from '../mable-assets.js';

// Cosmetic actor adapter. Physics, interactions, input and camera remain owned by main.js.
function canvasClothMap(source){
 const image=source.image;if(!image)return source;
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 try{
  ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),p=pixels.data;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const i=(y*canvas.width+x)*4,r=p[i],g=p[i+1],b=p[i+2];
   // Cloth/leather hues only: retain the original face, eye whites and cream shirt.
   const olive=g>b*1.12&&g>r*.78&&r<172&&g<171;
   const dark=Math.max(r,g,b)<90;
   const rust=r>g*1.25&&g>b*1.15&&r<175;
   if(!(olive||dark||rust))continue;
   const warp=x%6<2?1:0,weft=y%6<2?1:0;
   const thread=(warp&&weft?.95:warp||weft?1.035:1)+( ((x+y)%13===0)?.012:0 );
   p[i]=Math.min(255,r*thread);p[i+1]=Math.min(255,g*thread);p[i+2]=Math.min(255,b*thread);
  }
  ctx.putImageData(pixels,0,0);const texture=source.clone();texture.source=new THREE.Source(canvas);texture.needsUpdate=true;
  texture.userData={...texture.userData,finish:'Tenunan canvas prosedural'};return texture;
 }catch(error){throw new Error('Tekstur karakter gagal diproses. Muat ulang untuk mencoba lagi.',{cause:error})}
}
function makeOutline(mesh,width){
 const material=new THREE.MeshBasicMaterial({color:'#241d1a',side:THREE.BackSide,depthWrite:true});
 material.onBeforeCompile=shader=>{shader.uniforms.outlineWidth={value:width};shader.vertexShader='uniform float outlineWidth;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = vec3(position + normal * outlineWidth);');};
 material.customProgramCacheKey=()=> 'allwa-thin-character-outline-v1';
 let outline;
 if(mesh.isSkinnedMesh){outline=new THREE.SkinnedMesh(mesh.geometry,material);outline.bind(mesh.skeleton,mesh.bindMatrix);outline.bindMode=mesh.bindMode;}else outline=new THREE.Mesh(mesh.geometry,material);
 outline.name=mesh.name+'_outline';outline.position.copy(mesh.position);outline.quaternion.copy(mesh.quaternion);outline.scale.copy(mesh.scale);outline.frustumCulled=false;outline.castShadow=false;outline.receiveShadow=false;
 if(mesh.morphTargetInfluences)outline.morphTargetInfluences=mesh.morphTargetInfluences;
 mesh.parent.add(outline);return {mesh,outline};
}
// Correct the inspected arms-open source pose in the cloned idle clip only.
// Bake parent-local deltas once, so crossfades work normally and offsets never accumulate.
function relaxIdleArms(scene,bones,clip){
 const saved=bones.map(b=>[b,b.quaternion.clone()]);
 for(const b of bones){const track=clip.tracks.find(t=>t.name===b.name+'.quaternion');if(track)b.quaternion.fromArray(track.values,0);}
 scene.updateWorldMatrix(true,true);
 const modelOrientation=scene.getWorldQuaternion(new THREE.Quaternion());
 for(const [name,childName,side,bend]of [['bone_7','bone_8',1,false],['bone_8','bone_9',1,true],['bone_26','bone_27',-1,false],['bone_27','bone_28',-1,true]]){
  const bone=bones.find(b=>b.name===name),child=bones.find(b=>b.name===childName),track=clip.tracks.find(t=>t.name===name+'.quaternion');
  if(!bone||!child||!track)throw Error('Pose lengan karakter tidak lengkap.');
  const from=child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
  const to=new THREE.Vector3(side*(bend?.06:.22),-1,bend?.30:.05).normalize().applyQuaternion(modelOrientation);
  const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const delta=parent.clone().invert().multiply(new THREE.Quaternion().setFromUnitVectors(from,to)).multiply(parent);
  const q=new THREE.Quaternion();for(let i=0;i<track.values.length;i+=4){q.fromArray(track.values,i).premultiply(delta).normalize().toArray(track.values,i);}
  bone.quaternion.premultiply(delta).normalize();scene.updateWorldMatrix(true,true);
 }
 for(const [b,q]of saved)b.quaternion.copy(q);scene.updateWorldMatrix(true,true);
}
export async function loadExplorer(configPath='./characters/explorer.json'){
 const config=await fetch(configPath).then(r=>{if(!r.ok)throw Error('Data karakter belum tersedia.');return r.json()});
 const loader=new GLTFLoader();loader.setCrossOrigin('anonymous');const draco=globalThis.MableDraco.createLoader({DRACOLoader,LoadingManager:THREE.LoadingManager});loader.setDRACOLoader(draco);
 let gltf;try{gltf=await loader.loadAsync(assetUrl(config.path))}finally{draco.dispose()}
 const actor=new THREE.Group();actor.name=config.name??'ALLWA';const visual=new THREE.Group();actor.add(visual);visual.add(gltf.scene);
 gltf.scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3());
 if(!(size.y>0))throw Error('Ukuran karakter tidak valid.');
 const height=config.height??2.05,scale=height/size.y;visual.scale.setScalar(scale);visual.rotation.y=config.forward==='+Z'?Math.PI:config.forward==='+X'?Math.PI/2:0;
 // Translate the complete scene through an outer group; never zero authored nodes/bones.
 const base=new THREE.Group();visual.remove(gltf.scene);base.add(gltf.scene);base.position.y=-bounds.min.y;base.position.x=-(bounds.min.x+bounds.max.x)/2;base.position.z=-(bounds.min.z+bounds.max.z)/2;visual.add(base);
 const meshes=[],maps=new Map(),bones=[];gltf.scene.traverse(node=>{if(node.isBone)bones.push(node);if(node.isMesh){meshes.push(node);node.castShadow=true;node.receiveShadow=true;node.frustumCulled=false;node.material=(Array.isArray(node.material)?node.material:[node.material]).map(source=>{const material=source.clone();material.roughness=Math.max(material.roughness??1,.85);material.metalness=0;if(source.map){if(!maps.has(source.map))maps.set(source.map,canvasClothMap(source.map));material.map=maps.get(source.map);}return material});if(node.material.length===1)node.material=node.material[0]}});
 const outlines=meshes.map(mesh=>makeOutline(mesh,size.y*.0018));
 for(const path of config.extraAnimations??[]){const response=await fetch(path);if(!response.ok)throw Error('Animasi Ambil Bahan gagal dimuat.');gltf.animations.push(THREE.AnimationClip.parse(await response.json()));}
 const mixer=new THREE.AnimationMixer(gltf.scene),clips=gltf.animations.filter(c=>c.name!=='Jump').map(c=>c.clone());
 if(config.relaxedIdle)relaxIdleArms(gltf.scene,bones,clips.find(c=>c.name===(config.clips?.Idle??'Idle')));
 // Only remove horizontal travel from the explicitly inspected root tracks; preserve gait and vertical motion.
 for(const clip of clips)for(const track of clip.tracks){
  if(!config.rootTracks?.includes(track.name)||!track.name.endsWith('.position'))continue;
  for(let i=0;i<track.values.length;i+=3){track.values[i]=config.rootAnchor?.[0]??track.values[0];track.values[i+2]=config.rootAnchor?.[2]??track.values[2];}
 }
 const actions={};for(const name of ['Idle','Walk',...(clips.some(c=>c.name==='Pickup')?['Pickup']:[])]){const clip=clips.find(c=>c.name===(config.clips?.[name]??name));if(!clip)throw Error('Animasi '+name+' belum tersedia.');actions[name]=mixer.clipAction(clip);}
 actions.Idle.setLoop(THREE.LoopPingPong,Infinity);actions.Walk.setLoop(THREE.LoopRepeat,Infinity);if(actions.Pickup){actions.Pickup.setLoop(THREE.LoopOnce,1);actions.Pickup.clampWhenFinished=true;}
 let current='Idle',interacting=false,elapsed=0;actions.Idle.play();
 function change(name){if(current===name)return;const previous=actions[current],next=actions[name];next.reset().setEffectiveWeight(1).play();previous.crossFadeTo(next,.16,false);current=name;}
 mixer.addEventListener('finished',event=>{if(event.action===actions.Pickup){interacting=false;}});
 const initial=()=>{mixer.stopAllAction();current='Idle';interacting=false;elapsed=0;actions.Idle.reset().setEffectiveWeight(1).play();mixer.update(0);};
 const api={actor,hand:()=>bones.find(b=>b.name===(config.handBone??'bone_28')),reset:initial,action(){if(!actions.Pickup||interacting)return;interacting=true;if(current==='Pickup')actions.Pickup.reset().setEffectiveWeight(1).play();else change('Pickup');},update(dt,speed=0){elapsed+=dt;if(!interacting)change(speed>.08?'Walk':'Idle');actions.Walk.setEffectiveTimeScale(Math.max(.7,Math.min(1.6,speed/(config.walkSpeed??4.5))));mixer.update(dt);for(const {mesh,outline}of outlines){outline.position.copy(mesh.position);outline.quaternion.copy(mesh.quaternion);outline.scale.copy(mesh.scale)}},snapshot(){return {model:config.id,name:config.name??'ALLWA',action:current,interacting,time:actions[current].time,clips:clips.map(c=>({name:c.name,duration:c.duration})),height,canvasMaps:maps.size,outlineMeshes:outlines.length,boneCount:bones.length,pose:bones.filter(b=>["bone_0","bone_5","bone_44","bone_48"].includes(b.name)).map(b=>({name:b.name,position:b.position.toArray(),rotation:b.quaternion.toArray()}))};}};
 initial();return api;
}
