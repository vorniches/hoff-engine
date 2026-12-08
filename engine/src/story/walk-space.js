import { Box3, Vector3 } from 'three';
import { partMatrix } from './physical.js';

const margin=.002;
const radius=.235;
const height=1.77;
const localBox=new Box3();

// Intersect a continuous horizontal segment with the occupied rectangle.
// The slab interval also covers corner entry and stationary actors.
function interval(a,b,rect) {
 let lo=0,hi=1;
 for(const axis of ['x','z']) {
  const d=b[axis]-a[axis];
  if(Math.abs(d)<1e-10){
   if(a[axis]<rect.min[axis]||a[axis]>rect.max[axis])return null;
  }else{
   const first=(rect.min[axis]-a[axis])/d,last=(rect.max[axis]-a[axis])/d;
   lo=Math.max(lo,Math.min(first,last));hi=Math.min(hi,Math.max(first,last));
   if(lo>hi)return null;
  }
 }
 return [lo,hi];
}

function solidBounds(part) {
 if(part.radius!==undefined){
  const center=part.particles?new Vector3().fromBufferAttribute(part.particles,part.particleIndex):new Vector3();
  return new Box3(center.clone(),center.clone()).expandByScalar(part.radius).applyMatrix4(partMatrix(part));
 }
 const geometry=part.node.geometry??part.geometry;
 if(!geometry?.attributes.position?.count)return null;
 if(!geometry.boundingBox)geometry.computeBoundingBox();
 return localBox.copy(geometry.boundingBox).applyMatrix4(partMatrix(part)).clone();
}

export function walkSpace(world,actor,from,to,holders=new Map()) {
 const obstacles=[],floors=[];
 const low=Math.min(from.y,to.y),high=Math.max(from.y,to.y);
 const add=(bounds,expand)=>{
  if(!bounds||bounds.max.y<low+.08||bounds.min.y>high+height)return;
  expand??=bounds.min.y>high+1.55?.13:bounds.max.y<low+1.25?.19:radius;
  const rect=bounds.clone();rect.min.x-=expand;rect.max.x+=expand;rect.min.z-=expand;rect.max.z+=expand;
  obstacles.push(rect);
 };
 const parts=world.location.physical?.solid??Object.values(world.location.sets??{}).flatMap(set=>set.physical.solid);
 for(const part of parts){
  const bounds=solidBounds(part);
  if(!bounds)continue;
  if(part.node.userData.surface&&bounds.max.y<=high+.08){
   floors.push(bounds);continue;
  }
  add(bounds);
 }
 for(const [id,p] of Object.entries(world.props)){
  if(holders.get(id)?.actor===actor)continue;
  for(const part of p.physical.solid){
   if(part.particles){
    for(let i=0;i<part.particles.count;i++)add(solidBounds({...part,particleIndex:i}));
   }else add(solidBounds(part));
  }
 }
 for(const [id,a] of Object.entries(world.actors)){
  if(id===actor)continue;
  const p=a.root.position,body=new Box3(p.clone(),p.clone().add(new Vector3(0,height,0)));
  add(body,radius*2);
 }
 const clear=(a,b)=>{
  if(obstacles.some(o=>interval(a,b,o)))return false;
  const spans=floors.map(f=>interval(a,b,f)).filter(Boolean).sort((x,y)=>x[0]-y[0]);
  let end=0;
  for(const span of spans){
   if(span[0]>end+1e-9)break;
   end=Math.max(end,span[1]);
  }
  return end>=1-1e-9;
 };
 return {obstacles,clear};
}

export function routeWalk(world,actor,from,to,holders) {
 const {obstacles,clear}=walkSpace(world,actor,from,to,holders);
 if(clear(from,to))return [to];
 const points=[from,to],seen=new Set();
 const box=new Box3().setFromPoints(points).expandByScalar(2+from.distanceTo(to));
 for(const rect of obstacles){
  if(rect.max.x<box.min.x||rect.min.x>box.max.x||rect.max.z<box.min.z||rect.min.z>box.max.z)continue;
  for(const x of [rect.min.x-margin,rect.max.x+margin])for(const z of [rect.min.z-margin,rect.max.z+margin]){
   const point=new Vector3(x,from.y,z),key=x.toFixed(5)+','+z.toFixed(5);
   if(!seen.has(key)&&clear(point,point)){points.push(point);seen.add(key);}
  }
 }
 if(points.length>1800)throw new RangeError('Walk exceeds the navigation corner budget');
 const previous=new Map(),cost=new Map([[0,0]]),open=new Set([0]);
 while(open.size){
  let next,best=Infinity;
  for(const i of open){
   const f=cost.get(i)+points[i].distanceTo(to);
   if(f<best){best=f;next=i;}
  }
  if(next===1){
   const path=[];for(let i=1;i!==0;i=previous.get(i))path.unshift(points[i]);
   return path;
  }
  open.delete(next);
  for(let i=1;i<points.length;i++){
   const d=cost.get(next)+points[next].distanceTo(points[i]);
   if(d+1e-8>=(cost.get(i)??Infinity)||!clear(points[next],points[i]))continue;
   previous.set(i,next);cost.set(i,d);open.add(i);
  }
 }
 const occupied=p=>obstacles.filter(o=>interval(p,p,o)).map(o=>[o.min.toArray(),o.max.toArray()]);
 throw new Error('No supported walking route for '+actor+' from '+from.toArray()+' to '+to.toArray()+'; occupied '+JSON.stringify([occupied(from),occupied(to)]));
}
