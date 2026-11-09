import { Vector3 } from 'three';
import { fail } from '../scene/errors.js';

/** Physical bounds derived from the same registered layouts consumed by generators. */
export function groundObstructions(world,height){
 const result=[];
 for(const object of world.objects.values()){
  const layout=world.layouts.get(object.id),matrix=world.matrices.get(object.id);
  if(['assembly.group','network.connections','surface.path','terrain.snow','weather.snowfall'].includes(object.type))continue;
  let boxes=[layout.envelope];
  if(layout.physical)boxes=layout.physical.map(p=>({min:p.position.map((v,i)=>v-p.size[i]/2),max:p.position.map((v,i)=>v+p.size[i]/2)}));
  const normal=new Vector3(0,1,0).transformDirection(matrix);
  if(layout.trunk){const r=layout.trunk.maximumLean+layout.trunk.radius;boxes=[{min:[-r,-layout.trunk.radius,-r],max:[r,object.params.height*.53+layout.trunk.radius,r]},{min:[layout.envelope.min[0],layout.trunk.canopyStart,layout.envelope.min[2]],max:layout.envelope.max}];}
  for(const box of boxes){
  if(!box)fail('UNSUPPORTED_NAVIGATION','/objects','Physical obstruction metadata is required',object.id);
  const corners=[];for(const x of [box.min[0],box.max[0]])for(const z of [box.min[2],box.max[2]])corners.push(new Vector3(x,0,z).applyMatrix4(matrix).toArray());
  const all=[];for(const x of [box.min[0],box.max[0]])for(const y of [box.min[1],box.max[1]])for(const z of [box.min[2],box.max[2]])all.push(new Vector3(x,y,z).applyMatrix4(matrix));
  let polygon=[corners[0],corners[2],corners[3],corners[1]].map(p=>[p[0],p[2]]);
  if(Math.abs(normal.x)>1e-8||Math.abs(normal.z)>1e-8||normal.y<0){const x0=Math.min(...all.map(p=>p.x)),x1=Math.max(...all.map(p=>p.x)),z0=Math.min(...all.map(p=>p.z)),z1=Math.max(...all.map(p=>p.z));polygon=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];}
  result.push({objectId:object.id,minY:Math.min(...all.map(p=>p.y)),maxY:Math.max(...all.map(p=>p.y)),polygon});
  }
 }
 return result;
}
