import { MAX_EXPANDED_OBJECTS,MAX_GRAPH_NODES,MAX_GRAPH_LINKS,PLACEMENT_FRACTIONS } from './limits.js';
import { Matrix4,Vector3 } from 'three';
import { recordSchema } from '../engine/definitions/registry.js';
import { identity } from '../engine/construction/data.js';
import { layoutFor } from '../definitions/semantics.js';
import { apartmentLayout } from '../definitions/residential/layout.js';
import { localMatrix } from '../engine/world/transforms.js';
import { fail } from '../engine/scene/errors.js';
const number=(minimum,maximum)=>({type:'number',minimum,maximum});
export const templateDefaults={buildingWidth:40,buildingDepth:12,floors:5,courtWidth:64,courtDepth:64,clearance:3,pathWidth:2,benches:2,lamps:2,trees:2};
export const configSchema={...recordSchema({buildingWidth:number(8,80),buildingDepth:number(4,20),floors:{type:'integer',minimum:1,maximum:12},courtWidth:number(16,160),courtDepth:number(16,160),clearance:number(2,20),pathWidth:number(1,4),benches:{type:'integer',minimum:0,maximum:8},lamps:{type:'integer',minimum:0,maximum:8},trees:{type:'integer',minimum:0,maximum:8}}),required:[]};
const pointKey=p=>p.map(n=>Math.round(n*1e7)/1e7).join(',');
export function generateCourtyard(id,request){
 const c=request.config;
 if(c.courtWidth<c.buildingWidth+3.6+2*c.clearance||c.courtDepth<c.buildingWidth+3.6+2*c.clearance)fail('INVALID_LAYOUT','/config','Court dimensions must be at least buildingWidth + 3.6 + 2 * clearance');
 const objects=[],views=[],ns=request.namespace;
 const add=(role,type,position,params={},yaw=0)=>{const object={id:role===null?ns:`${ns}:${role}`,type,typeVersion:1,parentId:role===null?request.parentId:ns,transform:{position,rotation:[0,yaw,0],scale:1},params};objects.push(object);return object;};
 const root=add(null,'assembly.group',[0,0,0]);root.transform=request.transform;
 const params={width:c.buildingWidth,depth:c.buildingDepth,floors:c.floors};
 const houses=id==='compact-courtyard'?[
 ['north',[0,0,-c.courtDepth/2-c.buildingDepth/2],0],['west',[-c.courtWidth/2-c.buildingDepth/2,0,0],Math.PI/2],['east',[c.courtWidth/2+c.buildingDepth/2,0,0],-Math.PI/2]
 ]:[['north',[0,0,-c.courtDepth/2-c.buildingDepth/2],0],['south',[0,0,c.courtDepth/2+c.buildingDepth/2],Math.PI]];
 const approaches=[];
 for(const [role,p,yaw]of houses){const house=add(role,'residential.apartment-block',p,{...params},yaw),matrix=localMatrix(house.transform);
  for(const entrance of apartmentLayout(params).entrances)approaches.push({role:`${role}.${entrance.id}`,anchor:{objectId:house.id,anchorId:`${entrance.id}.approach`},position:new Vector3(...entrance.approach).applyMatrix4(matrix).toArray(),axis:role==='west'||role==='east'?'z':'x'});
 }
 const nodes=[],links=[],endpoints=[],junctions={x:[{value:0,role:'center'}],z:[{value:0,role:'center'}]};
 const path=(a,b,role)=>{
  const delta=new Vector3(...b).sub(new Vector3(...a)),length=delta.length();if(length<1e-7)return null;
  const mid=new Vector3(...a).add(new Vector3(...b)).multiplyScalar(.5);mid.y=0;
  const object=add(role,'surface.path',mid.toArray(),{width:length,depth:c.pathWidth},Math.atan2(-delta.z,delta.x));
  const ids=[];
  for(const [anchorId,position]of [['start',a],['end',b]]){const node={id:`${object.id}.${anchorId}`,anchor:{objectId:object.id,anchorId}};nodes.push(node);endpoints.push({id:node.id,position});ids.push(node.id);}
  links.push({id:`${object.id}.surface`,from:ids[0],to:ids[1],kind:'surface',surfaceId:object.id});return ids;
 };
 for(const [i,a]of approaches.entries()){
  const junction=a.axis==='x'?[a.position[0],.035,0]:[0,.035,a.position[2]];junctions[a.axis].push({value:junction[a.axis==='x'?0:2],role:a.role});
  const endpoints=path(a.position,junction,`path-${a.role}`);if(!endpoints)fail('INVALID_LAYOUT','/config','Entrance branches require a nonzero length');
  const node={id:a.role,anchor:a.anchor};nodes.push(node);links.push({id:`approach-${a.role}`,from:node.id,to:endpoints[0],kind:'approach'});
 }
 for(const axis of ['x','z']){
  const stations=new Map();for(const item of junctions[axis]){const value=Math.round(item.value*1e7)/1e7;const previous=stations.get(value);if(!previous||item.role<previous.role)stations.set(value,{value,role:item.role});}
  const values=[...stations.values()].sort((a,b)=>a.value-b.value);
  for(let i=1;i<values.length;i++)path(axis==='x'?[values[i-1].value,.035,0]:[0,.035,values[i-1].value],axis==='x'?[values[i].value,.035,0]:[0,.035,values[i].value],`spine-${axis}-${values[i-1].role}-${values[i].role}`);
 }
 const groups=new Map();for(const endpoint of endpoints){const key=pointKey(endpoint.position);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(endpoint.id);}
 let j=0;for(const ids of groups.values())for(let i=1;i<ids.length;i++)links.push({id:`junction-${j++}`,from:ids[0],to:ids[i],kind:'junction'});
 add('connections','network.connections',[0,0,0],{tolerance:.01,nodes,links});
 const occupied=[];
 const intersects=(a,b)=>a.min[0]<b.max[0]&&a.max[0]>b.min[0]&&a.min[2]<b.max[2]&&a.max[2]>b.min[2];
 const footprint=(position,halfX,halfZ)=>({min:[position[0]-halfX,0,position[2]-halfZ],max:[position[0]+halfX,0,position[2]+halfZ]});
 const pathBounds=objects.filter(o=>o.type==='surface.path').map(o=>{const half=o.params.width/2+.075,d=o.params.depth/2+.245;const c=Math.abs(Math.cos(o.transform.rotation[1])),s=Math.abs(Math.sin(o.transform.rotation[1]));return footprint(o.transform.position,c*half+s*d,s*half+c*d);});
 for(const [kind,count,type,params]of [['bench',c.benches,'prop.bench',{}],['lamp',c.lamps,'lighting.lamp',{height:4,localLight:true}],['tree',c.trees,'vegetation.winter-tree',{height:8,birch:true}]])for(let i=0;i<count;i++){
  const envelope=layoutFor(kind==='tree'?'tree':kind,params).envelope;
  const halfX=kind==='lamp'?.1:kind==='tree'?1.3:1.22,halfZ=kind==='lamp'?.1:kind==='tree'?1.3:Math.max(Math.abs(envelope.min[2]),Math.abs(envelope.max[2]));
  let found;
  for(const x of PLACEMENT_FRACTIONS)for(const z of PLACEMENT_FRACTIONS){
   if(found)continue;const position=[x*c.courtWidth,0,z*c.courtDepth],bounds=footprint(position,halfX,halfZ);
   if(position[0]+envelope.min[0]<-c.courtWidth/2+1.5+c.clearance||position[0]+envelope.max[0]>c.courtWidth/2-1.5-c.clearance||position[2]+envelope.min[2]<-c.courtDepth/2+1.5+c.clearance||position[2]+envelope.max[2]>c.courtDepth/2-1.5-c.clearance)continue;
   if([...pathBounds,...occupied].some(other=>intersects(bounds,other)))continue;found={position,bounds};
  }
  if(!found)fail('INVALID_LAYOUT','/config',`No supported clear placement for ${kind}-${i}; enlarge court or reduce prop counts`);
  occupied.push(found.bounds);add(`${kind}-${i}`,type,found.position,{...params});
 }
 add('terrain','terrain.snow',[0,0,0]);add('weather','weather.snowfall',[0,0,0],{exclusions:[]});
 views.push({id:`${ns}:overview`,relativeTo:ns,position:[c.courtWidth,45,c.courtDepth],target:[0,4,0],fov:53},{id:`${ns}:ground`,relativeTo:ns,position:[0,1.8,c.courtDepth*.3],target:[0,5,-c.courtDepth/2],fov:53});
 if(objects.length>MAX_EXPANDED_OBJECTS)fail('RESOURCE_LIMIT','/config','Template exceeds 128 expanded objects');
 return {objects,views,initialViewId:views[0].id,seed:request.seed,layout:{clearance:c.clearance,buildingRoles:houses.map(h=>h[0]),intendedOverlaps:['Path snow edges at coincident junctions','Terrain and above-ground objects','Tree canopies and lamp illumination may extend above paths; ground footprints avoid paths']}};
}
export const templates=['compact-courtyard','linear-courtyard'].map(id=>({id,version:1,name:id,description:id==='compact-courtyard'?'Three inward-facing apartment blocks around crossing pedestrian axes.':'Two facing apartment blocks connected by a central pedestrian axis.',schema:configSchema,defaults:templateDefaults,limits:{maxObjects:MAX_EXPANDED_OBJECTS,maxNodes:MAX_GRAPH_NODES,maxLinks:MAX_GRAPH_LINKS,placementCandidates:PLACEMENT_FRACTIONS.length**2,rationale:'Bounded building count, entrance branches, and spine segments; room for the supported prop counts.'},layoutRules:['courtWidth and courtDepth >= buildingWidth + 3.6 + 2 * clearance','Full prop envelopes stay inside the court margin; ground footprints avoid paths and earlier props','A bounded placement search may reject a dimension/prop combination with INVALID_LAYOUT'],examples:[{...templateDefaults}],generate:request=>generateCourtyard(id,request)}));
