import * as THREE from 'three';
import { GeometryBatch, createPalette } from '../../procedural.js';
import { Ownership, Resources } from './ownership.js';
import { buildEnvironment } from '../../definitions/environment.js';
import { createRandom } from '../random.js';
import { WorldError, diagnostic } from '../scene/errors.js';
import { inspectSceneVisual,visualEnvironment,VISUAL_LIMITS } from '../visual/profiles.js';
import { createVisualPalette,appearanceAttributes,materialRecord,checkMetricPart } from '../visual/materials.js';
import { buildVisualEnvironment } from '../visual/environment.js';
import { freezeJSON } from '../scene/serialization.js';
let nextGeneration=1;
function digest(value){let h=2166136261;const s=JSON.stringify(value);for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(16).padStart(8,'0');}
function geometryData(geometry){return {type:geometry.type,index:geometry.index?Array.from(geometry.index.array):null,attributes:Object.fromEntries(Object.entries(geometry.attributes).filter(([key])=>!key.startsWith('aMaterial')).map(([k,v])=>[k,Array.from(v.array)]))};}
export class RenderAdapter {
 constructor({registry,renderer=null,camera=new THREE.PerspectiveCamera(53,1,.07,500)}={}){this.registry=registry;this.renderer=renderer;this.camera=camera;}
 prepare(world,{replace=false}={}){
  const generation={id:nextGeneration++,root:new THREE.Scene(),resources:new Resources(),weather:[],metadata:new Map(),digests:new Map(),disposed:false};
  generation.visual=freezeJSON(inspectSceneVisual(world.getScene(),world.revision));
  generation.exposure=generation.visual.effective.rendering.exposure;
  generation.ownership=new Ownership(generation.id);
  generation.dispose=()=>{if(generation.disposed)return [];generation.disposed=true;generation.root.removeFromParent();return generation.resources.dispose();};
  const metric=generation.visual.profileId==='winter-courtyard';
  const own=resource=>generation.resources.own(resource),palette=metric?createVisualPalette(generation.visual.effective):createPalette();
  for(const [key,mat] of Object.entries(palette)){mat.name=key;own(mat);}
  const batch=new GeometryBatch(generation.root,generation.resources,generation.ownership,world.matrices,metric);generation.batch=batch;
  const cache=new Map();const shared=(key,build)=>{if(!cache.has(key))cache.set(key,build());return cache.get(key);};
  const geometries=new Map();const geometryKey=geo=>{if(!geometries.has(geo)){const data=geometryData(geo);for(const values of Object.values(data.attributes))if(!values.every(Number.isFinite))throw new Error('Non-finite geometry attributes');geometries.set(geo,digest(data));geo.userData.partKey=geometries.get(geo);}return geometries.get(geo);};
  let currentObject,standaloneVertices=0;
  try{
   if(metric){
    const camera=this.camera.clone();
    if(replace){const view=world.getScene().views.find(v=>v.id===world.getScene().initialViewId),position=new THREE.Vector3(...view.position),target=new THREE.Vector3(...view.target);if(view.relativeTo!==null){position.applyMatrix4(world.matrices.get(view.relativeTo));target.applyMatrix4(world.matrices.get(view.relativeTo));}camera.position.copy(position);camera.lookAt(target);Object.assign(camera,{fov:view.fov,near:view.near,far:view.far});camera.updateProjectionMatrix();}
    if(camera.position.toArray().some(n=>!Number.isFinite(n)||Math.abs(n)>VISUAL_LIMITS.worldCoordinate)||camera.fov<10||camera.fov>120||camera.near<.01||camera.near>10||camera.far>8192)throw new WorldError([diagnostic('INVALID_PARAMS','/camera','Apply a supported saved view before editing the winter profile')]);
    generation.preparationCamera=camera;
   }
   if(metric&&this.renderer){const gl=this.renderer.getContext();if(gl.getParameter(gl.MAX_VERTEX_ATTRIBS)<11||gl.getParameter(gl.MAX_TEXTURE_SIZE)<VISUAL_LIMITS.shadowSize)throw new WorldError([diagnostic('UNSUPPORTED_CAPABILITY','/visual/rendering','Winter profile requires 11 vertex attributes and 2048-pixel shadow texture support')]);}
   if(metric){const environment=buildVisualEnvironment(generation.visual.effective,world,generation.root,own);generation.sky=environment.sky;generation.shadow=environment.shadow;}
   else generation.sky=buildEnvironment(visualEnvironment(generation.visual.effective),generation.root,own);
   for(const object of world.objects.values()){
    const metadata=this.registry.get(object.type,object.typeVersion).metadata?.(object.params);
    if(metadata)generation.metadata.set(object.id,{...metadata,worldMatrix:world.matrices.get(object.id)});
   }
   for(const object of world.objects.values()){
    currentObject=object.id;
    const group=new THREE.Group();group.name=object.id;group.matrixAutoUpdate=false;group.matrix.copy(world.matrices.get(object.id));generation.root.add(group);
    batch.ownerId=object.id;batch.transform.identity();
    const random=createRandom(world.getObject(object.id).effectiveSeed);
    const result=this.registry.get(object.type,object.typeVersion).generate(object.params,{batch,scene:group,layout:world.layouts.get(object.id),m:palette,...random,own,shared,metadata:generation.metadata,renderer:this.renderer??{getPixelRatio:()=>1},camera:this.camera,initialObserver:generation.preparationCamera,visual:metric?generation.visual.effective:null});
    if(result?.then)throw new Error('Definitions must construct synchronously');
    if(object.type==='weather.snowfall')generation.weather.push(result);
    group.updateMatrixWorld(true);
    const localParts=[];
    let standaloneIndex=0;
    group.traverse(node=>{
     if(node===group)return;
     if(!node.matrixWorld.elements.every(value=>Number.isFinite(Math.fround(value))))throw new Error('Non-finite standalone matrix');
     const chain=[];for(let part=node;part!==group;part=part.parent)chain.push(part);
     const local=new THREE.Matrix4();for(const part of chain.reverse())local.multiply(part.matrix);
     const localMatrix=local.toArray();
     const mat=node.material;
     if(metric&&node.geometry){standaloneVertices+=node.geometry.attributes.position?.count??0;if(standaloneVertices>VISUAL_LIMITS.standaloneVertices)throw new WorldError([diagnostic('RESOURCE_LIMIT','/visual/standaloneVertices','Winter profile standalone vertex budget exceeded',object.id)]);}
     if(metric&&mat?.userData.visualUniforms&&node.geometry){
      checkMetricPart(node.matrixWorld,node.geometry,world.matrices.get(object.id));
      node.geometry=own(node.geometry.clone());
      const record=materialRecord(world.matrices.get(object.id),object.id,mat.name,localMatrix.join(','));
      appearanceAttributes(node.geometry,Array.from({length:node.geometry.attributes.position.count},()=>record),false);
     }
     if(metric&&node.isPointLight){const l=generation.visual.effective.lighting;node.color.set(l.lampColor);node.intensity=l.lampIntensity;node.distance=l.lampRange;}
     const geo=node.geometry;
     const key=geo?geometryKey(geo):node.type;
     generation.ownership.add(object.id,{kind:node.type,meshId:`${object.id}:${standaloneIndex++}`,localMatrix,worldMatrix:node.matrixWorld.toArray(),geometryKey:key,materialKey:mat?.name||mat?.type||null});
     localParts.push({kind:node.type,localMatrix,geometryKey:key,material:mat?(metric&&mat.userData.visualUniforms?{role:mat.name}:{type:mat.type,color:mat.color?.getHex(),opacity:mat.opacity}):null});
    });
    for(const part of batch.parts.filter(p=>p.ownerId===object.id))localParts.push({localMatrix:part.localMatrix.toArray(),geometryKey:geometryKey(part.geometry),materialKey:part.mat.name});
    generation.digests.set(object.id,digest(localParts));
    generation.resources.capture(group);
   }
   batch.flush();generation.resources.capture(generation.root);
   this.checkShaders(generation);
   return generation;
  }catch(error){
   generation.resources.capture(generation.root);const cleanup=generation.dispose();
   throw new WorldError([...(error.errors??[diagnostic('BUILD_FAILED','/objects',error.message,currentObject)]),...cleanup]);
  }
 }
 checkShaders(generation){
  if(!this.renderer)return;
  const renderer=this.renderer,camera=(generation.preparationCamera??this.camera).clone(),errors=[];
  const target=new THREE.WebGLRenderTarget(1,1),previousTarget=renderer.getRenderTarget(),cubeFace=renderer.getActiveCubeFace(),mipLevel=renderer.getActiveMipmapLevel(),viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest(),exposure=renderer.toneMappingExposure;
  const oldCheck=renderer.debug.checkShaderErrors,oldHandler=renderer.debug.onShaderError;
  const oldShadows=renderer.shadowMap.enabled;
  renderer.debug.checkShaderErrors=true;
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>errors.push(diagnostic('BUILD_FAILED','/render/shaders',[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n')));
  try{
   if(renderer.getContext().isContextLost())throw new Error('WebGL context lost');
   renderer.toneMappingExposure=generation.exposure??exposure;
   renderer.shadowMap.enabled=generation.visual.profileId==='winter-courtyard'?generation.visual.effective.rendering.shadows:true;
   // Compile against the exact canvas tone-mapping/output variant. Linking is
   // checked explicitly because Three.js defers its error callback until first use.
   // Changing to an ordinary render target selects a different program variant.
   generation.root.traverse(node=>{node.userData.preparationCulling=node.frustumCulled;node.frustumCulled=false;});
   renderer.setRenderTarget(null);
   renderer.compile(generation.root,camera);
   const gl=renderer.getContext();
   for(const program of renderer.info.programs){
    if(gl.getProgramParameter(program.program,gl.LINK_STATUS)===false){
     const shaders=gl.getAttachedShaders(program.program)??[];
     const logs=[gl.getProgramInfoLog(program.program),...shaders.map(shader=>gl.getShaderInfoLog(shader))].filter(Boolean);
     errors.push(diagnostic('BUILD_FAILED','/render/shaders',`Canvas program failed to link: ${logs.join('\n')}`));
    }
   }
   if(errors.length)throw new WorldError(errors);
   // The detached offscreen draw also validates its own variant and shadow passes.
   renderer.setRenderTarget(target);renderer.render(generation.root,camera);
   if(renderer.getContext().isContextLost())throw new Error('WebGL context lost during preparation');
   if(errors.length)throw new WorldError(errors);
  }finally{
   generation.root.traverse(node=>{node.frustumCulled=node.userData.preparationCulling;delete node.userData.preparationCulling;});
   renderer.debug.checkShaderErrors=oldCheck;renderer.debug.onShaderError=oldHandler;renderer.setRenderTarget(previousTarget,cubeFace,mipLevel);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.toneMappingExposure=exposure;renderer.shadowMap.enabled=oldShadows;target.dispose();
  }
 }
}
