import { Vector3 } from 'three';
import { World } from '../world/world.js';
import { requireScene } from '../scene/validation.js';
import { registry } from '../../definitions/index.js';
import { anchorFrom } from '../construction/anchors.js';
import { fail } from '../scene/errors.js';
import { normalizeScenario,SHAPE,LIMITS,compare } from './contracts.js';
import { fingerprint } from './identity.js';
import { groundObstructions } from './ground.js';

const EPS=1e-8;
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function clip(poly,a,b,inside){
 const out=[];if(!poly.length)return out;
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],u=cross(a,b,p),v=cross(a,b,q),ip=inside?u>=-EPS:u<=EPS,iq=inside?v>=-EPS:v<=EPS;
  if(ip)out.push(p);
  if(ip!==iq){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
 }
 return out;
}
const area=poly=>Math.abs(poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-p[1]*q[0];},0))/2;
function uncovered(poly,supports){
 let pieces=[poly];
 for(const support of supports){const next=[];
  for(const piece of pieces){let remaining=piece;
   for(let i=0;i<support.length&&remaining.length;i++){const a=support[i],b=support[(i+1)%support.length],outside=clip(remaining,a,b,false);if(outside.length>=3&&area(outside)>EPS)next.push(outside);remaining=clip(remaining,a,b,true);}
  }
  pieces=next;if(pieces.length>LIMITS.polygonPieces)fail('RESOURCE_LIMIT','/navigation','Support subdivision budget exceeded');if(!pieces.length)return false;
 }
 return pieces.some(p=>area(p)>EPS);
}
function corridor(a,b,r){const d=distance(a,b),dx=d?(b[0]-a[0])/d:1,dz=d?(b[2]-a[2])/d:0;return [[-r,-r],[d+r,-r],[d+r,r],[-r,r]].map(([x,z])=>[a[0]+dx*x-dz*z,a[2]+dz*x+dx*z]);}
function intersects(a,b){let p=a;for(let i=0;i<b.length&&p.length;i++)p=clip(p,b[i],b[(i+1)%b.length],true);return p.length>=3&&area(p)>EPS;}
function pointSegment(p,a,b){const dx=b[0]-a[0],dz=b[2]-a[2],den=dx*dx+dz*dz,t=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[2]-a[2])*dz)/den)):0;return Math.hypot(p[0]-a[0]-t*dx,p[2]-a[2]-t*dz);}
function crossing(a,b,c,d){const side=(p,q,r)=>(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]);return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;}
export function segmentsConflict(a,b,c,d,r){return crossing(a,b,c,d)||Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b))<2*r-EPS;}
export function routesConflict(a,b,r=SHAPE.radius){for(let i=1;i<a.geometry.length;i++)for(let j=1;j<b.geometry.length;j++)if(segmentsConflict(a.geometry[i-1],a.geometry[i],b.geometry[j-1],b.geometry[j],r))return true;return false;}
function shortest(network,from,to){
 const costs=new Map([[from,0]]),previous=new Map(),pending=new Set(network.nodes.keys()),signatures=new Map([[from,from]]);
 while(pending.size){const id=[...pending].filter(n=>costs.has(n)).sort((a,b)=>costs.get(a)-costs.get(b)||compare(signatures.get(a),signatures.get(b))||compare(a,b))[0];if(id===undefined)break;pending.delete(id);if(id===to)break;
  for(const {to:next,edge} of [...network.edges.get(id)].sort((a,b)=>compare(a.edge.id,b.edge.id))){if(!pending.has(next))continue;const value=costs.get(id)+edge.length,signature=`${signatures.get(id)}/${edge.id}`;
   if(!costs.has(next)||value<costs.get(next)-EPS||(Math.abs(value-costs.get(next))<=EPS&&signature<signatures.get(next))){costs.set(next,value);signatures.set(next,signature);previous.set(next,{id,edge});}
  }
 }
 if(!costs.has(to))return null;
 const nodes=[to],links=[];let id=to;while(id!==from){const p=previous.get(id);if(!p)fail('INVALID_NAVIGATION','/route','Route reconstruction failed');links.unshift(p.edge);id=p.id;nodes.unshift(id);}
 const geometry=[];for(const id of nodes){const p=network.nodes.get(id).position;if(!geometry.length||distance(p,geometry.at(-1))>EPS)geometry.push([...p]);}
 return {nodes,links:links.map(l=>l.id),geometry,distance:costs.get(to)};
}
export async function prepareScenario(document,input,{signal,definitionRegistry=registry}={}){
 const scene=requireScene(document,definitionRegistry),scenario=normalizeScenario(input),sceneDigest=await fingerprint(scene);signal?.throwIfAborted();
 if(sceneDigest!==scenario.sceneDigest)fail('SCENE_MISMATCH','/scenario/sceneDigest','Scenario must bind to the normalized current scene');
 const world=new World(scene,0,definitionRegistry),network=world.networks.get(scenario.networkId);
 if(scene.objects.some(o=>/^(actor|job|parcel|event):/.test(o.id)))fail('IDENTITY_COLLISION','/objects','Simulation requires disjoint authored and runtime namespaces');
 if(!network)fail('MISSING_REFERENCE','/scenario/networkId','Simulation network must exist');
 if(network.nodes.size>LIMITS.nodes||network.links.length>LIMITS.links)fail('RESOURCE_LIMIT','/scenario/networkId','Simulation graph budget exceeded');
 const supports=[];
 for(const object of world.objects.values())if(object.type==='surface.path'){
  const matrix=world.matrices.get(object.id),normal=new Vector3(0,1,0).transformDirection(matrix);
  if(Math.abs(normal.x)>EPS||Math.abs(normal.z)>EPS||normal.y<0)continue;
  const {width,depth,top}=world.layouts.get(object.id),poly=[[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]].map(([x,z])=>new Vector3(x,top,z).applyMatrix4(matrix).toArray());
  supports.push({height:poly[0][1],polygon:poly.map(p=>[p[0],p[2]])});
 }
 if(supports.length>256)fail('RESOURCE_LIMIT','/navigation/supports','Simulation supports at most 256 physical path surfaces');
 const obstacles=groundObstructions(world,SHAPE.height),stations=[];
 for(const s of scenario.stations){
  const node=network.nodes.get(s.nodeId);if(!node)fail('MISSING_REFERENCE','/scenario/stations/nodeId','Station node must exist',s.id);
  if(anchorFrom(world.semantics,s.entrance).kind!=='entrance-approach')fail('INVALID_ANCHOR_KIND','/scenario/stations/entrance','Station needs an entrance approach association',s.id);
  stations.push({...s,position:[...node.position]});
 }
 const check=(a,b,context)=>{
  if([...a,...b].some(n=>!Number.isFinite(Math.fround(n))||Math.abs(n)>LIMITS.coordinate-SHAPE.height)||Math.abs(a[1]-b[1])>EPS)fail('UNSUPPORTED_NAVIGATION','/navigation',`Horizontal finite movement is required: ${context}`);
  const poly=corridor(a,b,SHAPE.radius),matching=supports.filter(s=>Math.abs(s.height-a[1])<EPS).map(s=>s.polygon);
  if(uncovered(poly,matching))fail('INSUFFICIENT_CLEARANCE','/navigation',`Swept footprint lacks complete path support: ${context}, ${JSON.stringify(a)} to ${JSON.stringify(b)}`);
  if(obstacles.some(o=>o.maxY>a[1]+EPS&&o.minY<a[1]+SHAPE.height&&intersects(poly,o.polygon)))fail('OBSTRUCTED_ROUTE','/navigation',`Physical obstruction intersects actor corridor: ${context}`);
 };
 for(const station of stations)check(station.position,station.position,station.id);
 for(let i=0;i<stations.length;i++)for(let j=0;j<i;j++)if(distance(stations[i].position,stations[j].position)<SHAPE.radius*2)fail('INVALID_CAPACITY','/scenario/stations','Holding footprints must be separated');
 const routes=[],unreachable=[];
 for(const from of stations){for(const to of stations){if(from===to)continue;const route=shortest(network,from.nodeId,to.nodeId);if(!route){unreachable.push({from:from.id,to:to.id});continue;}
  if(route.geometry.length<2)fail('INVALID_CAPACITY','/scenario/stations','Different stations need distinct movement locations');
  for(let i=1;i<route.geometry.length;i++)check(route.geometry[i-1],route.geometry[i],`${from.id} to ${to.id}`);
  for(const idle of stations)if(idle!==from&&idle!==to&&route.geometry.some((p,i,g)=>i&&pointSegment(idle.position,g[i-1],p)<SHAPE.radius*2-EPS))fail('INVALID_CAPACITY','/scenario/stations',`Idle station ${idle.id} intersects through traffic`);
  routes.push({id:`${from.id}>${to.id}`,from:from.id,to:to.id,...route});
 }signal?.throwIfAborted();await new Promise(resolve=>setTimeout(resolve,0));}
 for(const station of stations){const component=new Set([station.id,...routes.filter(r=>r.from===station.id).map(r=>r.to)]),actors=scenario.actors.filter(a=>component.has(a.stationId)).length;if(actors&&component.size<=actors)fail('INVALID_CAPACITY','/scenario/stations',`Connected terminal component containing ${station.id} needs a vacant terminal`);}
 const conflicts={};for(const a of routes){conflicts[a.id]=routes.filter(b=>routesConflict(a,b)).map(b=>b.id).sort(compare);signal?.throwIfAborted();await new Promise(resolve=>setTimeout(resolve,0));}
 const scenarioDigest=await fingerprint(scenario);
 const certificate={algorithmVersion:'horizontal-swept-v1',sceneDigest,networkId:network.id,actorDefinition:scenario.actorDefinition,shape:{...SHAPE}};
 return {scenario,sceneDigest,scenarioDigest,navigation:{...certificate,certificateDigest:await fingerprint({...certificate,routes}),stations,routes,unreachable,conflicts,policy:'shortest-distance, lexicographic edge tie-break; full-trip FIFO eligible reservations',budgets:{nodes:network.nodes.size,links:network.links.length,routes:routes.length,conflictPairs:Object.values(conflicts).reduce((s,a)=>s+a.length,0)}}};
}
export async function validateScenario(scene,input,options){try{return {valid:true,evidence:'model-only',prepared:await prepareScenario(scene,input,options),errors:[]};}catch(error){return {valid:false,evidence:'model-only',errors:error.errors??[{code:error.code??'PREPARATION_FAILED',path:'/scenario',message:error.message}]};}}
