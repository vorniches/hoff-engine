import { assertJSON,freezeJSON } from '../scene/serialization.js';
import { Matrix4,Vector3,Quaternion,Euler } from 'three';
import { localMatrix } from '../world/transforms.js';
import { fail } from '../scene/errors.js';
import { checked,anchorReferenceSchema,transformSchema,text } from './data.js';
export function frameFromMatrix(matrix){
 const p=new Vector3(),q=new Quaternion(),s=new Vector3();matrix.decompose(p,q,s);
 const values=matrix.elements;
 if(!values.every(n=>Number.isFinite(Math.fround(n)))||matrix.determinant()===0||!matrix.clone().invert().elements.every(n=>Number.isFinite(Math.fround(n))))fail('INVALID_PARAMS','/frame','Anchor frame must be finite and invertible');
 return {position:p.toArray(),rotation:new Euler().setFromQuaternion(q,'XYZ').toArray().slice(0,3),scale:s.x,matrix:matrix.toArray()};
}
export function deriveSemantics(document,registry,matrices,revision=0){
 const layouts=new Map(),semantics=new Map();
 for(const object of document.objects){const def=registry.get(object.type,object.typeVersion),layout=def.layout?.(freezeJSON(structuredClone(object.params)))??{anchors:[],envelope:null};try{assertJSON(layout);}catch{fail('INVALID_PARAMS',`/objects/${object.id}/params`,'Derived structural layout must contain finite JSON data',object.id);}
  if(layout.envelope&&![...layout.envelope.min,...layout.envelope.max].every(n=>Number.isFinite(Math.fround(n))))fail('INVALID_PARAMS',`/objects/${object.id}/params`,'Generated envelope must remain finite on the GPU',object.id);
  freezeJSON(layout);layouts.set(object.id,layout);
  const anchors=(layout.anchors??[]).map(a=>({ownerId:object.id,revision,anchorId:a.id,kind:a.kind,localFrame:structuredClone(a.frame),worldFrame:frameFromMatrix(matrices.get(object.id).clone().multiply(localMatrix(a.frame))),capabilities:[...(a.capabilities??[])]}));
  semantics.set(object.id,{objectId:object.id,type:object.type,typeVersion:object.typeVersion,revision,layout:structuredClone(layout),anchors});
 }
 return {layouts,semantics};
}
export function anchorFrom(semantics,input,path='/anchor'){
 const reference=checked(anchorReferenceSchema,input,path),owner=semantics.get(reference.objectId);
 if(!owner)fail('MISSING_REFERENCE',path,`Missing anchor owner ${reference.objectId}`,reference.objectId);
 const anchor=owner.anchors.find(a=>a.anchorId===reference.anchorId);
 if(!anchor)fail('MISSING_ANCHOR',path,`Missing anchor ${reference.anchorId}`,reference.objectId);
 return structuredClone(anchor);
}
const placementSchema={type:'object',additionalProperties:false,properties:{sourceRevision:{type:'integer',minimum:0},anchor:anchorReferenceSchema,offset:transformSchema,parentId:{anyOf:[text,{type:'null'}]}},required:['sourceRevision','anchor','offset','parentId']};
export function placeAtAnchor(world,input){
 const request=checked(placementSchema,input,'/placement');if(request.sourceRevision!==world.revision)fail('STALE_REVISION','/sourceRevision','Resolve placement again against the current revision');
 const anchor=anchorFrom(world.semantics,request.anchor),matrix=new Matrix4().fromArray(anchor.worldFrame.matrix).multiply(localMatrix(request.offset));
 if(request.parentId!==null){const parent=world.matrices.get(request.parentId);if(!parent)fail('MISSING_REFERENCE','/parentId','Placement parent must exist',request.parentId);matrix.premultiply(parent.clone().invert());}
 const result=frameFromMatrix(matrix);return {sourceRevision:world.revision,transform:{position:result.position,rotation:result.rotation,scale:result.scale},anchor:request.anchor,parentId:request.parentId};
}
