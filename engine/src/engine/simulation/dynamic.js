import * as THREE from 'three';
import { RenderAdapter } from '../render/adapter.js';
import { appearanceAttributes,materialRecord,metricFrame } from '../visual/materials.js';
import { fail } from '../scene/errors.js';
import { SHAPE,LIMITS } from './contracts.js';

/** Dynamic meshes borrow committed world materials; this adapter owns only its geometry. */
export class DynamicActors {
 constructor(viewer){this.viewer=viewer;this.active=null;this.previous=null;this.current=null;this.drawn=null;this.cleanupErrors=[];}
 async prepare(prepared,state,{signal}={}){
  signal?.throwIfAborted();const generation=this.viewer.active?.generation;
  if(!generation)fail('MISSING_SCENE','/render','Publish the static world before preparing actors');
  const palette=new Map();for(const material of generation.resources.items)if(material.isMaterial)palette.set(material.name,material);
  const candidate={id:crypto.randomUUID(),root:new THREE.Group(),actors:new Map(),parcels:new Map(),geometries:[],generationId:generation.id,prepared,disposed:false};
  const mesh=(role,size,position,owner,parent,partId)=>{
   const material=palette.get(role);if(!material)fail('MISSING_REFERENCE','/render/material',`Required visual role ${role} is unavailable`);
   const geometry=new THREE.BoxGeometry(...size);candidate.geometries.push(geometry);
   if(material.userData.visualUniforms)appearanceAttributes(geometry,Array.from({length:geometry.attributes.position.count},()=>materialRecord(new THREE.Matrix4(),owner,role,'courier')),false);
   const part=new THREE.Mesh(geometry,material);part.name=`${owner}/${partId}`;part.position.set(...position);part.castShadow=true;part.receiveShadow=true;part.userData={actorId:owner,partId,role};parent.add(part);return part;
  };
  try{
   for(const actor of state.actors){const group=new THREE.Group();group.name=actor.id;group.userData.actorId=actor.id;candidate.root.add(group);
    const upper=[mesh('dark',[.42,.62,.32],[0,1.05,0],actor.id,group,'coat'),mesh('wood',[.22,.22,.2],[0,1.48,0],actor.id,group,'head'),mesh('blue',[.26,.12,.23],[0,1.65,0],actor.id,group,'hat'),mesh('snow',[.28,.055,.22],[0,1.26,.06],actor.id,group,'scarf')].map(mesh=>({mesh,baseY:mesh.position.y}));
    const arms=[],legs=[];
    for(const side of [-1,1]){
     const prefix=side<0?'left':'right',arm=new THREE.Group();arm.position.set(side*.18,1.26,0);group.add(arm);mesh('blue',[.08,.48,.12],[0,-.24,0],actor.id,arm,`${prefix}-arm`);arms.push(arm);
     const leg=new THREE.Group();leg.position.set(side*.1,.74,0);group.add(leg);mesh('dark',[.12,.63,.13],[0,-.315,0],actor.id,leg,`${prefix}-leg`);mesh('metal',[.14,.1,.13],[0,-.69,.025],actor.id,leg,`${prefix}-boot`);legs.push(leg);
    }
    candidate.actors.set(actor.id,{group,arms,legs,upper});
    const parcel=mesh('wood',[.21,.19,.12],[0,0,0],actor.id,candidate.root,'parcel');candidate.parcels.set(actor.id,parcel);
   }
   candidate.root.updateMatrixWorld(true);this.apply(candidate,state,state,1);
   const staging=new THREE.Scene();staging.fog=generation.root.fog;staging.background=generation.root.background;
   generation.root.traverse(node=>{if(node.isLight)staging.add(node.clone());});staging.add(candidate.root);
   try{new RenderAdapter({renderer:this.viewer.renderer,camera:this.viewer.camera}).checkShaders({root:staging,visual:generation.visual,exposure:generation.exposure});}finally{for(const light of staging.children.filter(node=>node.isLight))light.dispose?.();}
   candidate.root.removeFromParent();signal?.throwIfAborted();return candidate;
  }catch(error){this.discard(candidate);throw error;}
 }
 commit(candidate,state){const previous=this.active;this.viewer.active.generation.root.add(candidate.root);this.active=candidate;this.previous=this.current=structuredClone(state);this.drawn=null;this.viewer.simulationRenderError=null;this.discard(previous);}
 sample(state){this.previous=this.current??structuredClone(state);this.current=structuredClone(state);}
 apply(candidate,previous,current,alpha){
  if(!Number.isFinite(alpha)||alpha<0||alpha>1)fail('INVALID_PARAMS','/interpolation','Interpolation fraction must be finite and bounded');
  for(const actor of current.actors){
   const old=previous.actors.find(a=>a.id===actor.id)??actor,parts=candidate.actors.get(actor.id);
   const position=old.position.map((n,i)=>n+(actor.position[i]-n)*alpha);
   if([...position,actor.yaw,actor.walkDistance].some(n=>!Number.isFinite(Math.fround(n)))||position.some(n=>Math.abs(n)>LIMITS.coordinate-SHAPE.height))fail('INVALID_GPU_INPUT','/actor/pose','Dynamic actor pose exceeds finite GPU bounds',actor.id);
   parts.group.position.set(...position);parts.group.rotation.y=actor.yaw;
   const walking=actor.phase==='travelling',swing=walking?Math.sin(actor.walkDistance*8)*.18:0;
   const interacting=['pickup','delivery'].includes(actor.phase),job=current.jobs.find(j=>j.id===actor.jobId);
   const duration=job?.phase==='pickup'?candidate.prepared.scenario.rules.pickupTicks:candidate.prepared.scenario.rules.deliveryTicks;
   const interaction=interacting&&job?Math.min(1,Math.max(0,(current.tick-job.interactionStart)/duration)):0;
   const crouch=interacting?.55*Math.sin(interaction*Math.PI):0;
   for(const part of parts.upper)part.mesh.position.y=part.baseY-crouch;
   parts.arms.forEach(arm=>arm.position.y=1.26-crouch);
   parts.legs.forEach((leg,i)=>{leg.rotation.x=i?swing:-swing;leg.scale.y=(.74-crouch)/.74;leg.position.y=.74-crouch+Math.max(0,.74*Math.cos(swing)+.09*Math.abs(Math.sin(swing))-.74);});
   parts.arms.forEach((arm,i)=>arm.rotation.x=interacting?-.1-Math.sin(interaction*Math.PI)*.14:walking?-.16:(i?swing:-swing));
   const parcel=candidate.parcels.get(actor.id),owned=current.jobs.find(j=>j.actorId===actor.id);
   parcel.visible=Boolean(owned);parcel.userData.jobId=owned?.id??null;parcel.userData.parcelId=owned?.parcelId??null;
   if(owned){
    if(owned.parcelOwner.kind==='actor'){parcel.position.copy(parts.group.position).add(new THREE.Vector3(0,1.02-crouch,.18).applyAxisAngle(new THREE.Vector3(0,1,0),actor.yaw));parcel.rotation.set(0,actor.yaw,0);}
    else{const station=candidate.prepared.navigation.stations.find(s=>s.id===owned.parcelOwner.id);parcel.position.set(station.position[0],station.position[1]+.12,station.position[2]);parcel.rotation.set(0,0,0);}
   }
   parts.group.updateMatrixWorld(true);
   const inverse=parts.group.matrixWorld.clone().invert();
   parts.group.traverse(node=>{if(!node.isMesh)return;const relative=inverse.clone().multiply(node.matrixWorld),attribute=node.geometry.attributes.position;for(let i=0;i<attribute.count;i++){const v=new THREE.Vector3().fromBufferAttribute(attribute,i).applyMatrix4(relative);if(![v.x,v.y,v.z].every(n=>Number.isFinite(Math.fround(n)))||Math.hypot(v.x,v.z)>SHAPE.radius+1e-6||v.y< -1e-6||v.y>SHAPE.height+1e-6)fail('INVALID_GPU_INPUT','/actor/geometry','Rendered parts must remain inside the certified actor shape',actor.id);}});
   const frame=metricFrame(parts.group.matrixWorld),values=frame.elements;
   parts.group.traverse(node=>{if(!node.geometry?.getAttribute('aMaterialRow0'))return;for(let row=0;row<3;row++){const attr=node.geometry.getAttribute(`aMaterialRow${row}`);for(let i=0;i<attr.count;i++)attr.setXYZW(i,values[row],values[row+4],values[row+8],values[row+12]);attr.needsUpdate=true;}});
  }
 }
 draw(alpha=1){if(!this.active)return;this.apply(this.active,this.previous,this.current,alpha);this.drawn={authoritativeTick:this.current.tick,previousTick:this.previous.tick,drawnTick:alpha===1?this.current.tick:this.previous.tick,interpolation:alpha,policy:'previous/current world position; authoritative current activity pose',staticGenerationId:this.active.generationId,actors:this.active.actors.size,parts:this.active.geometries.length,poses:this.current.actors.map(actor=>{const parts=this.active.actors.get(actor.id),parcel=this.active.parcels.get(actor.id);return {actorId:actor.id,phase:actor.phase,position:parts.group.position.toArray(),heading:parts.group.rotation.y,arms:parts.arms.map(p=>p.rotation.x),legs:parts.legs.map(p=>p.rotation.x),parcel:parcel.visible?{...parcel.userData,position:parcel.position.toArray()}:null};})};}
 diagnostics(){return this.active?{...this.drawn,ownedGeometries:this.active.geometries.length,borrowedMaterials:true,cleanupErrors:structuredClone(this.cleanupErrors)}:null;}
 inspectActor(id){if(!this.active?.actors.has(id))return null;this.active.root.updateMatrixWorld(true);const parts=[];this.active.root.traverse(mesh=>{if(mesh.isMesh&&mesh.userData.actorId===id)parts.push({location:{generationId:this.active.id,actorId:id,partId:mesh.userData.partId},visible:mesh.visible,worldMatrix:mesh.matrixWorld.toArray(),...structuredClone(mesh.userData)});});return parts;}
 resolveOwner(location){if(location?.generationId!==this.active?.id)return null;const part=this.inspectActor(location.actorId)?.find(p=>p.partId===location.partId);return part?{actorId:part.actorId,partId:part.partId,jobId:part.jobId??null,parcelId:part.parcelId??null}:null;}
 discard(candidate){if(!candidate||candidate.disposed)return;candidate.disposed=true;candidate.root.removeFromParent();for(const geometry of candidate.geometries)try{geometry.dispose();}catch(error){this.cleanupErrors.push({code:'CLEANUP_FAILED',message:error.message});if(this.cleanupErrors.length>16)this.cleanupErrors.shift();}}
 detach(){this.discard(this.active);this.active=null;this.previous=this.current=this.drawn=null;this.viewer.simulationRenderError=null;}
}
