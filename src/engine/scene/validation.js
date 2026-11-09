import Ajv2020 from 'ajv/dist/2020.js';
import schema from './schema.json' with {type:'json'};
import schemaV2 from './schema-v2.json' with {type:'json'};
import { resolveVisual, VISUAL_LIMITS } from '../visual/profiles.js';
import { registry as defaultRegistry } from '../../definitions/index.js';
import { environmentDefaults, environmentSchema } from '../../definitions/environment.js';
import { parseScene,assertJSON } from './serialization.js';
import { deriveSemantics } from '../construction/anchors.js';
import { resolveNetworks } from '../construction/connections.js';
import { diagnostic, WorldError } from './errors.js';
import { Matrix4, Vector3, Quaternion, Euler, PerspectiveCamera } from 'three';
const ajv=new Ajv2020({strict:true,allErrors:true,strictNumbers:true,coerceTypes:false,removeAdditional:false,useDefaults:false});
const structure=ajv.compile(schema), environmentValidator=ajv.compile(environmentSchema);
const structureV2=ajv.compile(schemaV2);
const definitionValidators=new WeakMap();
function validator(def){if(!definitionValidators.has(def))definitionValidators.set(def,ajv.compile(def.schema));return definitionValidators.get(def);}
function schemaErrors(validate,path='',objectId,code='INVALID_SCHEMA'){
 return (validate.errors??[]).map(e=>diagnostic(code,path+e.instancePath+(e.params.additionalProperty?`/${e.params.additionalProperty}`:e.params.missingProperty?`/${e.params.missingProperty}`:''),e.message,objectId));
}
import { localMatrix, resolveMatrices } from '../world/transforms.js';
export { localMatrix, resolveMatrices };
/**
 * Validation and normalization allocate no render resources. Input remains untouched.
 * @param {import("../contracts.js").SceneDocument|string} input
 * @param {import("../definitions/registry.js").DefinitionRegistry} registry
 * @returns {import("../contracts.js").ValidationResult}
 */
export function validateScene(input,registry=defaultRegistry){
 let doc;const errors=[];
 try{doc=parseScene(input);}catch(error){
  const list=error.errors;
  for(const e of list){const index=/^\/objects\/(\d+)/.exec(e.path)?.[1];if(index!==undefined&&input&&typeof input==='object'){
   const objects=Object.getOwnPropertyDescriptor(input,'objects')?.value;
   const object=objects&&Object.getOwnPropertyDescriptor(objects,index)?.value;
   const id=object&&Object.getOwnPropertyDescriptor(object,'id')?.value;
   if(typeof id==='string')e.objectId=id;
  }}
  return {valid:false,errors:list};
 }
 if(![1,2].includes(doc?.schemaVersion))errors.push(diagnostic('UNSUPPORTED_VERSION','/schemaVersion','Supported schemaVersion values are 1 and 2'));
 const checkStructure=doc?.schemaVersion===2?structureV2:structure;
 if(!checkStructure(doc)){errors.push(...schemaErrors(checkStructure));for(const e of errors){const i=/^\/objects\/(\d+)/.exec(e.path)?.[1];if(i!==undefined&&typeof doc.objects?.[i]?.id==='string')e.objectId=doc.objects[i].id;}return {valid:false,errors};}
 const objects=new Map(),views=new Map();
 doc.objects.forEach((o,i)=>{
  const path=`/objects/${i}`;
  if(objects.has(o.id))errors.push(diagnostic('DUPLICATE_ID',`${path}/id`,'Object ID must be unique',o.id));
  objects.set(o.id,o);
  const def=registry.get(o.type,o.typeVersion);
  if(!def){errors.push(diagnostic(registry.hasType(o.type)?'UNSUPPORTED_VERSION':'UNKNOWN_TYPE',`${path}/typeVersion`,`Unknown definition ${o.type}@${o.typeVersion}`,o.id));return;}
  if(o.typeVersion!==def.typeVersion)errors.push(diagnostic('UNSUPPORTED_VERSION',`${path}/typeVersion`,`Supported type version is ${def.typeVersion}`,o.id));
  const check=validator(def);
  if(!check(o.params)){errors.push(...schemaErrors(check,`${path}/params`,o.id,'INVALID_PARAMS'));return;}
  try{const normalized=def.normalize(structuredClone(o.params));assertJSON(normalized);o.params=structuredClone(normalized);if(!check(o.params))errors.push(...schemaErrors(check,`${path}/params`,o.id,'INVALID_PARAMS'));}
  catch(error){errors.push(diagnostic('INVALID_PARAMS',`${path}/params`,error.message,o.id));}
 });
 doc.objects.forEach((o,i)=>{
  const path=`/objects/${i}`;
  if(o.parentId!==null&&!objects.has(o.parentId))errors.push(diagnostic('MISSING_REFERENCE',`${path}/parentId`,`Missing parent ${o.parentId}`,o.id));
  for(const ref of registry.get(o.type,o.typeVersion)?.references??[]){
   const ids=o.params[ref.field];if(!Array.isArray(ids))continue;
   for(const id of ids){const target=objects.get(id);if(!target||target.type!==ref.type)errors.push(diagnostic('MISSING_REFERENCE',`${path}/params/${ref.field}`,`Expected ${ref.type} reference: ${id}`,o.id));}
  }
 });
 // Iterative traversal prevents call-stack exhaustion for deep input hierarchies.
 const done=new Set();
 for(const o of doc.objects){let current=o;const chain=new Set();while(current&&!done.has(current.id)){
  if(chain.has(current.id)){errors.push(diagnostic('CYCLIC_HIERARCHY',`/objects/${doc.objects.indexOf(o)}/parentId`,'Parent hierarchy contains a cycle',o.id));break;}
  chain.add(current.id);current=objects.get(current.parentId);
 }for(const id of chain)done.add(id);}
 doc.views.forEach((v,i)=>{
  const path=`/views/${i}`;
  if(views.has(v.id))errors.push(diagnostic('DUPLICATE_ID',`${path}/id`,'View ID must be unique'));
  views.set(v.id,v);v.relativeTo??=null;v.near??=.07;v.far??=500;
  if(v.relativeTo!==null&&!objects.has(v.relativeTo))errors.push(diagnostic('MISSING_REFERENCE',`${path}/relativeTo`,`Missing view reference ${v.relativeTo}`));
  if(v.position.every((n,j)=>n===v.target[j]))errors.push(diagnostic('INVALID_PARAMS',path,'View position and target must differ'));
  const projection=new PerspectiveCamera(v.fov,1,v.near,v.far).projectionMatrix;
  if(!projection.elements.every(n=>Number.isFinite(Math.fround(n))))errors.push(diagnostic('INVALID_PARAMS',path,'Camera projection must remain finite on the GPU'));
  if(v.far<=v.near)errors.push(diagnostic('INVALID_PARAMS',path,'Camera far must exceed near'));
 });
 if(!views.has(doc.initialViewId))errors.push(diagnostic('MISSING_REFERENCE','/initialViewId','Initial view must exist'));
 if(doc.schemaVersion===1){
 if(doc.environment.profile!=='winter-dusk-v1')errors.push(diagnostic('UNSUPPORTED_VERSION','/environment/profile','Unknown environment profile'));
 if(!environmentValidator(doc.environment.overrides))errors.push(...schemaErrors(environmentValidator,'/environment/overrides',undefined,'INVALID_PARAMS'));
 doc.environment.overrides={...environmentDefaults,...doc.environment.overrides};
 if(!environmentValidator(doc.environment.overrides))errors.push(...schemaErrors(environmentValidator,'/environment/overrides',undefined,'INVALID_PARAMS'));
 }else{
  try{resolveVisual(doc.visual);}catch(error){errors.push(...error.errors);}
  if(doc.visual.profileId==='winter-courtyard'){
   for(const [label,count,max] of [['objects',doc.objects.length,VISUAL_LIMITS.objects],['weatherOwners',doc.objects.filter(o=>o.type==='weather.snowfall').length,VISUAL_LIMITS.weatherOwners],['localLights',doc.objects.filter(o=>o.type==='lighting.lamp'&&o.params.localLight).length,VISUAL_LIMITS.localLights]])if(count>max)errors.push(diagnostic('RESOURCE_LIMIT',`/${label}`,`Winter profile supports at most ${max} ${label}`));
  }
 }
 if(!errors.length){
  const matrices=resolveMatrices(doc);
  for(const [id,matrix] of matrices){
   if(doc.schemaVersion===2&&doc.visual.profileId==='winter-courtyard'){
    const scale=new Vector3().setFromMatrixScale(matrix).x;
    if(matrix.elements.slice(12,15).some(n=>Math.abs(n)>VISUAL_LIMITS.worldCoordinate)||scale<VISUAL_LIMITS.worldScaleMin||scale>VISUAL_LIMITS.worldScaleMax)errors.push(diagnostic('INVALID_PARAMS',`/objects/${doc.objects.findIndex(o=>o.id===id)}/transform`,'Winter profile requires world coordinates within 4096 meters and world scale within 0.01 to 64',id));
   }
   const inverse=matrix.clone().invert();
   if(!matrix.elements.every(value=>Number.isFinite(Math.fround(value)))||!inverse.elements.every(value=>Number.isFinite(Math.fround(value)))||matrix.determinant()===0||!Number.isFinite(matrix.determinant()))errors.push(diagnostic('INVALID_PARAMS',`/objects/${doc.objects.findIndex(o=>o.id===id)}/transform`,'Derived transform must be finite and invertible',id));
  }
  if(!errors.length)try{const {semantics}=deriveSemantics(doc,registry,matrices);resolveNetworks(doc,semantics,matrices);}catch(error){errors.push(...(error.errors??[diagnostic('INVALID_PARAMS','/semantics',error.message)]));}
  doc.views.forEach((v,i)=>{
   const position=new Vector3(...v.position),target=new Vector3(...v.target);
   if(v.relativeTo!==null){position.applyMatrix4(matrices.get(v.relativeTo));target.applyMatrix4(matrices.get(v.relativeTo));}
   if(doc.schemaVersion===2&&doc.visual.profileId==='winter-courtyard'&&([...position.toArray(),...target.toArray()].some(n=>Math.abs(n)>VISUAL_LIMITS.worldCoordinate)||v.fov<10||v.fov>120||v.near<.01||v.near>10||v.far>8192))errors.push(diagnostic('INVALID_PARAMS',`/views/${i}`,'Winter review views require positions within 4096 meters, FOV 10 to 120 degrees, near 0.01 to 10 meters and far at most 8192 meters'));
   if(![...position.toArray(),...target.toArray()].every(n=>Number.isFinite(Math.fround(n)))||position.equals(target))errors.push(diagnostic('INVALID_PARAMS',`/views/${i}`,'Resolved view must have finite distinct position and target'));
   for(const weather of doc.objects.filter(o=>o.type==='weather.snowfall'&&o.typeVersion===1)){const local=position.clone().applyMatrix4(matrices.get(weather.id).clone().invert());if(!local.toArray().every(n=>Number.isFinite(Math.fround(n))))errors.push(diagnostic('INVALID_PARAMS',`/views/${i}`,'Resolved view exceeds the weather-local GPU coordinate range',weather.id));}
  });
 }
 return errors.length?{valid:false,errors}:{valid:true,errors:[],document:doc};
}
export function requireScene(input,registry){const result=validateScene(input,registry);if(!result.valid)throw new WorldError(result.errors);return result.document;}
