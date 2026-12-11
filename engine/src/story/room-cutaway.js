import {Box3,Vector3} from 'three';

// Presentation-only cutaway. Collision geometry remains registered and unchanged.
export function setRoomCutaway(location,direction=new Vector3(1,0,1)){
 const center=new Box3().setFromObject(location.scene).getCenter(new Vector3());
 const size=new Vector3(),point=new Vector3();
 location.scene.traverse(node=>{
  if(!node.isMesh||node.isSkinnedMesh)return;
  const box=new Box3().setFromObject(node);box.getSize(size);box.getCenter(point);
  const wall=size.y>2&&Math.min(size.x,size.z)<.4&&Math.max(size.x,size.z)>3;
  if(wall&&((size.x<size.z&&Math.sign(point.x-center.x)===Math.sign(direction.x))||(size.z<size.x&&Math.sign(point.z-center.z)===Math.sign(direction.z))))node.visible=false;
 });
}
