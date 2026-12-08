import { Box3, Line3, Sphere, Vector3 } from 'three';
import { ConvexHull } from 'three/examples/jsm/math/ConvexHull.js';
import { capsuleBoxDepth, capsuleDepth, capsuleSphereDepth, limbCapsules } from './contacts.js';
import { partMatrix } from './physical.js';

const hulls=new WeakMap();
function hullPlanes(geometry){
 if(hulls.has(geometry))return hulls.get(geometry);
 const points=[],positions=geometry.attributes.position;
 for(let i=0;i<positions.count;i++)points.push(new Vector3().fromBufferAttribute(positions,i));
 const size=geometry.boundingBox.getSize(new Vector3());
 const faces=Math.min(size.x,size.y,size.z)>1e-6?new ConvexHull().setFromPoints(points).faces:[];
 const unique=[];
 for(const face of faces){
  if(!unique.some(p=>Math.abs(p.constant-face.constant)<1e-7&&p.normal.dot(face.normal)>.9999999))unique.push(face);
 }
 hulls.set(geometry,unique);
 return unique;
}

// Keep the obstacle set local to this reach. The room and unattended props
// stay still during a reach. The other arm moves with the actor's torso.
export function reachSpace(world,person,side,item,approaching=false){
 const arm=person.arms[side],other=person.arms[side==='R'?'L':'R'];
 const shoulder=arm.shoulder.getWorldPosition(new Vector3());
 const obstacles=[];
 function add(part,owner){
  const matrix=partMatrix(part).clone();
  if(part.radius!==undefined){
   const count=part.particles?.count??1;
   for(let i=0;i<count;i++){
    const center=new Vector3();
    if(part.particles)center.fromBufferAttribute(part.particles,i);
    center.applyMatrix4(matrix);
    if(center.distanceTo(shoulder)<.95+part.radius)obstacles.push({center,radius:part.radius,owner});
   }
   return;
  }
  const geo=part.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const box=geo.boundingBox.clone();
  // Keep the glove on the upper face when its forearm crosses a support.
  // Leave room for the curve between consecutive solved hand poses.
  if(part.node.userData.surface||part.node.userData.support)box.max.y+=.004;
  const bounds=box.clone().applyMatrix4(matrix);
  if(bounds.distanceToPoint(shoulder)<.95)
   obstacles.push({box,bounds,matrix,inverse:matrix.clone().invert(),planes:owner===item?hullPlanes(geo):null});
 }
 for(const part of world.location.physical?.solid??Object.values(world.location.sets??{}).flatMap(s=>s.physical.solid))add(part);
 for(const [id,p] of Object.entries(world.props)){
  if(id===item&&!approaching)continue; // Closed fingers transport this geometry rigidly.
  for(const part of p.physical.solid)add(part,id);
 }
 const handMeshes=[];
 arm.hand.traverse(mesh=>{
  if(!mesh.isMesh||mesh.userData.outline)return;
  const vertices=[],seen=new Set(),positions=mesh.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   const point=new Vector3().fromBufferAttribute(positions,i),key=point.toArray().join(',');
   if(!seen.has(key)){vertices.push(point);seen.add(key);}
  }
  handMeshes.push({mesh,vertices,sphere:new Sphere().setFromPoints(vertices)});
 });
 const limbs=Object.values(world.actors).filter(a=>a!==person&&a.root.position.distanceTo(person.root.position)<2).flatMap(actor=>{
  return limbCapsules(actor);
 });
 const segment=(a,b,radius)=>({a:a.getWorldPosition(new Vector3()),b:b.getWorldPosition(new Vector3()),radius});
 return ()=>{
  const own=[segment(other.shoulder,other.elbow,.055),segment(other.elbow,other.hand,.045),
   segment(person.hips,person.neck,.10),
   {a:person.head.localToWorld(new Vector3(0,-.02,.01)),b:person.head.localToWorld(new Vector3(0,.07,0)),radius:.10}];
  const arms=[segment(arm.shoulder,arm.elbow,.055),segment(arm.elbow,arm.wrist,.045)];
  const depths=arms.map(bone=>{
   const range=new Box3().setFromPoints([bone.a,bone.b]).expandByScalar(bone.radius);
   let overlap=0;
   for(const solid of obstacles){
    if(solid.radius)overlap=Math.max(overlap,capsuleSphereDepth(bone.a,bone.b,bone.radius,solid));
    else if(range.intersectsBox(solid.bounds))overlap=Math.max(overlap,capsuleBoxDepth(bone.a,bone.b,bone.radius,solid));
   }
   const limb=bone===arms[1]?{...bone,b:arm.hand.getWorldPosition(new Vector3())}:bone;
   for(const body of own)overlap=Math.max(overlap,capsuleDepth(limb,body));
   for(const body of limbs)overlap=Math.max(overlap,capsuleDepth(limb,body));
   return overlap;
  });
  const point=new Vector3(),local=new Vector3(),closest=new Vector3(),bound=new Sphere();
  const handBones=[...own,...limbs].map(b=>({line:new Line3(b.a,b.b),radius:b.radius}))
   .filter(b=>b.line.closestPointToPoint(arms[1].b,true,closest).distanceTo(arms[1].b)<.21+b.radius);
  const near=obstacles.filter(s=>s.bounds?s.bounds.distanceToPoint(arms[1].b)<.21:
   s.center.distanceTo(arms[1].b)<.21+s.radius);
  for(const {mesh,vertices,sphere} of handMeshes){
   mesh.updateWorldMatrix(true,false);
   // Only what reaches the part's bounding sphere can touch its vertices.
   bound.copy(sphere).applyMatrix4(mesh.matrixWorld);
   const bones=handBones.filter(b=>b.line.closestPointToPoint(bound.center,true,closest).distanceTo(bound.center)<bound.radius+b.radius);
   const solids=near.filter(s=>s.radius?s.center.distanceTo(bound.center)<bound.radius+s.radius:s.bounds.intersectsSphere(bound));
   let penetration=0;
   if(!bones.length&&!solids.length){depths.push(0);continue;}
   for(const vertex of vertices){
    point.copy(vertex).applyMatrix4(mesh.matrixWorld);
    for(const bone of bones){
     bone.line.closestPointToPoint(point,true,closest);
     penetration=Math.max(penetration,bone.radius-point.distanceTo(closest));
    }
    for(const solid of solids){
     if(solid.radius){penetration=Math.max(penetration,solid.radius-solid.center.distanceTo(point));continue;}
     if(!solid.bounds.containsPoint(point))continue;
     local.copy(point).applyMatrix4(solid.inverse);
     if(solid.planes?.length){
      let depth=Infinity;
      for(const face of solid.planes){depth=Math.min(depth,-face.distanceToPoint(local));if(depth<=0)break;}
      penetration=Math.max(penetration,depth);
      continue;
     }
     const box=solid.box;
     penetration=Math.max(penetration,Math.min(box.max.x-local.x,local.x-box.min.x,
      box.max.y-local.y,local.y-box.min.y,box.max.z-local.z,local.z-box.min.z));
    }
   }
   depths.push(penetration);
  }
  return depths;
 };
}

// Search the free joint configurations between two reachable grips. Nominal
// poses retain their staggered timing wherever the direct path is clear.
export function routeReach(frames,joints,clearance,actor,side,solve){
 const arm=actor.arms[side],threshold=.001;
 const place=(a,b,u)=>joints.forEach((j,i)=>{
  j.position.lerpVectors(a[i][0],b[i][0],u);
  j.quaternion.slerpQuaternions(a[i][1],b[i][1],u);
 });
 const available=()=>clearance().every(depth=>depth<=threshold);
 const safe=(a,b)=>{
  const turn=Math.max(...a.map((p,i)=>p[1].angleTo(b[i][1])));
  const steps=Math.max(2,Math.ceil(turn/.035));
  for(let i=1;i<=steps;i++){
   place(a,b,i/steps);
   if(!available())return false;
  }
  return true;
 };
 const capture=()=>joints.map(j=>[j.position.clone(),j.quaternion.clone()]);
 const path=[frames[0]];
 for(let i=1;i<frames.length;i++){
  const start=path.at(-1);
  if(safe(start,frames[i])){path.push(frames[i]);continue;}
  let end=i;
  while(end<frames.length){
   place(frames[end],frames[end],0);
   if(available())break;
   end++;
  }
  if(end===frames.length)throw new Error('No clear contact pose');
  // Work back to a configuration that leaves room for the detour.
  let joined=false;
  for(let take=0;take<Math.min(path.length,8)&&!joined;take+=2){
   const begin=path[path.length-1-take],finish=frames[end];
   place(begin,finish,.5);
   const midpoint=arm.hand.getWorldPosition(new Vector3());
   for(const radius of [.065,.13,.22,.33])for(const direction of [
    [0,1,0],[1,.55,0],[-1,.55,0],[0,.6,-1],[0,.6,1],[1,0,0],[-1,0,0],[0,-1,0],
   ]){
    if(joined)break;
    place(begin,finish,.5);
    const offset=new Vector3(...direction).normalize().applyQuaternion(actor.root.quaternion);
    solve(midpoint.clone().addScaledVector(offset,radius));
    if(!available())continue;
    const waypoint=capture();
    if(safe(begin,waypoint)&&safe(waypoint,finish)){
     path.length-=take;
     path.push(waypoint,finish);joined=true;
    }
   }
  }
  if(!joined)throw new Error('No clear arm route to contact');
  i=end;
 }
 return path;
}
