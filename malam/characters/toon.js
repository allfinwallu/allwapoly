import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from '../vendor/three/addons/loaders/DRACOLoader.js';
import '../vendor/mable-draco.js';
import {assetUrl} from '../mable-assets.js';

// Cosmetic actor adapter. Physics, interactions, input and camera remain owned by main.js.
export function canvasClothMap(source){
 const image=source.image;if(!image)return source;
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 try{
  ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),p=pixels.data;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const i=(y*canvas.width+x)*4,r=p[i],g=p[i+1],b=p[i+2];
   // Ghost fabrics receive the same fine weave, including the pale kebaya.
   if(Math.max(r,g,b)-Math.min(r,g,b)>160)continue;
   const warp=x%6<2?1:0,weft=y%6<2?1:0;
   const thread=(warp&&weft?.95:warp||weft?1.035:1)+( ((x+y)%13===0)?.012:0 );
   p[i]=Math.min(255,r*thread);p[i+1]=Math.min(255,g*thread);p[i+2]=Math.min(255,b*thread);
  }
  ctx.putImageData(pixels,0,0);const texture=source.clone();texture.source=new THREE.Source(canvas);texture.needsUpdate=true;
  texture.userData={...texture.userData,finish:'Tenunan canvas prosedural'};return texture;
 }catch(error){throw new Error('Tekstur karakter gagal diproses. Muat ulang untuk mencoba lagi.',{cause:error})}
}
export function makeOutline(mesh,width){
 const material=new THREE.MeshBasicMaterial({color:'#241d1a',side:THREE.BackSide,depthWrite:true});
 material.onBeforeCompile=shader=>{shader.uniforms.outlineWidth={value:width};shader.vertexShader='uniform float outlineWidth;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = vec3(position + normal * outlineWidth);');};
 material.customProgramCacheKey=()=> 'allwa-thin-character-outline-v1';
 let outline;
 if(mesh.isSkinnedMesh){outline=new THREE.SkinnedMesh(mesh.geometry,material);outline.bind(mesh.skeleton,mesh.bindMatrix);outline.bindMode=mesh.bindMode;}else outline=new THREE.Mesh(mesh.geometry,material);
 outline.name=mesh.name+'_outline';outline.position.copy(mesh.position);outline.quaternion.copy(mesh.quaternion);outline.scale.copy(mesh.scale);outline.frustumCulled=false;outline.castShadow=false;outline.receiveShadow=false;
 if(mesh.morphTargetInfluences)outline.morphTargetInfluences=mesh.morphTargetInfluences;
 mesh.parent.add(outline);return {mesh,outline};
}

function eyeEmission(source){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(source.image,0,0,512,512);const pixels=ctx.getImageData(0,0,512,512),p=pixels.data;
 for(let i=0;i<p.length;i+=4){const red=p[i]>180&&p[i+1]<65&&p[i+2]<65;p[i]=p[i+1]=p[i+2]=red?255:0;p[i+3]=255}ctx.putImageData(pixels,0,0);const t=source.clone();t.source=new THREE.Source(canvas);t.needsUpdate=true;return t;
}
export async function loadToon(config){
 const loader=new GLTFLoader().setCrossOrigin('anonymous');
 const draco=globalThis.MableDraco.createLoader({DRACOLoader,LoadingManager:THREE.LoadingManager});loader.setDRACOLoader(draco);
 let gltf;try{gltf=await loader.loadAsync(assetUrl(config.path))}finally{draco.dispose()}
 const actor=new THREE.Group(),visual=new THREE.Group(),base=new THREE.Group();actor.name=config.name;actor.add(visual);visual.add(base);base.add(gltf.scene);
 gltf.scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3());
 const scale=config.height/size.y;visual.scale.setScalar(scale);visual.rotation.y=config.yaw??Math.PI;
 base.position.set(-(bounds.min.x+bounds.max.x)/2,-bounds.min.y,-(bounds.min.z+bounds.max.z)/2);
 const meshes=[],maps=new Map();let triangles=0;
 gltf.scene.traverse(n=>{if(!n.isMesh)return;meshes.push(n);triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;n.castShadow=true;n.receiveShadow=true;n.frustumCulled=false;
 n.material=(Array.isArray(n.material)?n.material:[n.material]).map(source=>{const m=source.clone();m.roughness=.92;m.metalness=0;if(source.map){if(!maps.has(source.map))maps.set(source.map,canvasClothMap(source.map));m.map=maps.get(source.map);if(config.glowingEyes){m.emissiveMap=eyeEmission(source.map);m.emissive.set('#ff372b');m.emissiveIntensity=2.7}}return m});if(n.material.length===1)n.material=n.material[0];});
 const outlines=meshes.map(m=>makeOutline(m,size.y*.0018));const mixer=new THREE.AnimationMixer(gltf.scene);
 const clips=gltf.animations.map(c=>c.clone());
 // Only the root translation channels identified in source inspection are pinned in XZ.
 for(const c of clips)for(const t of c.tracks)if((config.rootTracks??[]).includes(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2]}
 const clip=clips.find(c=>c.name===config.clip);if(config.clip&&!clip)throw Error('Animasi '+config.name+' belum tersedia.');
 const action=clip?mixer.clipAction(clip):null;if(action){action.setLoop(config.clip==='Hover'?THREE.LoopPingPong:THREE.LoopRepeat,Infinity).play();mixer.update(0)}
 return {actor,visual,gltf,bounds,size,scale,action,update(dt,moving=true,speed=null){if(action){action.paused=!moving;if(speed!==null&&config.clip!=='Hover')action.setEffectiveTimeScale(Math.max(.35,Math.min(2.2,speed/(config.clip==='Run'?3:1.8))));mixer.update(dt)}for(const {mesh,outline}of outlines){outline.position.copy(mesh.position);outline.quaternion.copy(mesh.quaternion);outline.scale.copy(mesh.scale)}},reset(){if(action){action.reset().play();mixer.update(0)}},snapshot(){return {name:config.name,clip:config.clip,time:action?.time??0,triangles,height:config.height,canvasMaps:maps.size,outlineMeshes:outlines.length}}};
}
