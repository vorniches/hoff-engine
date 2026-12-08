import { Box3, Raycaster, Vector3 } from 'three';

const up = new Vector3(0,1,0);
function contains(root, node) {
 for (;node;node=node.parent) if (node===root) return true;
 return false;
}

// Compose around the visible action. Cast from the subject toward the
// requested camera so intervening scenery limits its distance as well.
export function eventView(shot, subjects, renderables, aspect=9/16) {
 const bounds=new Box3(),samples=[];
 for(const root of subjects) {
  const box=new Box3().setFromObject(root,true);
  bounds.union(box);
  const meshes=[];
  root.traverse(n=>{if(n.isMesh&&!n.userData.outline&&!n.userData.decal)meshes.push(n);});
  const points=[];
  for(const mesh of meshes.slice(0,4)) {
   const vertices=mesh.geometry.attributes.position;
   for(let i=0;i<vertices.count;i+=Math.max(1,Math.floor(vertices.count/4))) {
    points.push(mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld));
   }
  }
  samples.push({root,points});
 }
 const center=bounds.getCenter(new Vector3()),size=bounds.getSize(new Vector3());
 const preferred=shot.p.clone().sub(center),distance=preferred.length();
 const sampleRay=new Raycaster(),direction=new Vector3();
 const meshes=renderables.filter(mesh=>!subjects.some(root=>contains(root,mesh)));
 const clear=(eye,point,root)=>{
  direction.subVectors(point,eye);
  sampleRay.set(eye,direction.clone().normalize());sampleRay.near=.001;sampleRay.far=direction.length()+.003;
  return contains(root,sampleRay.intersectObjects(renderables,false)[0]?.object);
 };
 let best,score=-Infinity;
 for(const angle of [0,.28,-.28,.6,-.6,1,-1,1.5,-1.5,2,-2,Math.PI]) {
  const bearing=preferred.clone().applyAxisAngle(up,angle).normalize();
  const eye=center.clone().addScaledVector(bearing,distance);
  sampleRay.set(center,bearing);sampleRay.near=.16;sampleRay.far=distance;
  const wall=sampleRay.intersectObjects(meshes,false)[0];
  if(wall)eye.copy(center).addScaledVector(bearing,Math.max(.15,wall.distance-.09));
  const standOff=eye.distanceTo(center);
  if(standOff<.25)continue;
  const viewScores=samples.map(({points,root})=>points.filter(p=>clear(eye,p,root)).length/points.length);
  const quality=Math.min(...viewScores)*2+viewScores.reduce((a,b)=>a+b,0)/samples.length-
   .12*Math.abs(angle)-.3*Math.max(0,1-standOff/distance);
  if(quality>score){score=quality;best=eye;}
  if(angle===0&&Math.min(...viewScores)>=.8)break;
 }
 if(!best)best=shot.p;
 const width=Math.max(size.x,size.z),height=Math.max(.24,size.y,width/aspect);
 const fov=Math.max(22,Math.min(shot.fov,2*Math.atan(height*.8/best.distanceTo(center))*180/Math.PI));
 return {...shot,p:best,l:center,fov};
}
