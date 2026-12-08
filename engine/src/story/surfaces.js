import * as THREE from 'three';

/**
 * Support surfaces: everything an actor can stand or sit on and a prop can rest on.
 * Static supports come from location meshes flagged `userData.surface`; dynamic supports
 * (a table top, a closed case) come from props and are re-measured every evaluation.
 * Each support is an axis-aligned box in world space; its top face is the contact plane.
 */
export class SurfaceMap {
 constructor(){this.static=[];this.dynamic=[];}
 /** Collect flagged meshes under a root. Call once after the location is built. */
 addStatic(root){
  root.updateMatrixWorld(true);
  root.traverse(node=>{if(node.isMesh&&node.userData.surface){const b=new THREE.Box3().setFromObject(node);this.static.push({box:b,mesh:node,name:node.userData.surface===true?node.name||'surface':node.userData.surface});}});
 }
 /** Register a prop mesh whose box is recomputed on refresh(). `owner` excludes self-support. */
 addDynamic(mesh,owner,name){this.dynamic.push({box:new THREE.Box3(),mesh,owner,name:name??`${owner}.top`});}
 refresh(){for(const d of this.dynamic){if(isVisible(d.mesh)){if(!d.mesh.geometry.boundingBox)d.mesh.geometry.computeBoundingBox();d.box.copy(d.mesh.geometry.boundingBox).applyMatrix4(d.mesh.matrixWorld);}else d.box.makeEmpty();}}
 all(){return this.static.concat(this.dynamic);}
 /**
  * Highest support top under (x, z) that is no higher than `maxY`.
  * `exclude` skips supports: an owner id, or a predicate over support records.
  */
 heightAt(x,z,maxY=Infinity,exclude=null,margin=0){
  let best=-Infinity,hit=null;
  for(const s of this.static.concat(this.dynamic)){
   if(exclude&&(typeof exclude==='function'?exclude(s):s.owner===exclude))continue;const b=s.box;if(b.isEmpty())continue;
   if(x<b.min.x-margin||x>b.max.x+margin||z<b.min.z-margin||z>b.max.z+margin)continue;
   let top=b.max.y;
   if(s.mesh.userData.slope){
    const mesh=s.mesh,local=mesh.geometry.boundingBox;
    const origin=new THREE.Vector3(0,local.max.y,0).applyMatrix4(mesh.matrixWorld);
    const normal=new THREE.Vector3(0,1,0).transformDirection(mesh.matrixWorld);
    if(normal.y<.1)continue;
    top=origin.y-(normal.x*(x-origin.x)+normal.z*(z-origin.z))/normal.y;
    const point=new THREE.Vector3(x,top,z).applyMatrix4(mesh.matrixWorld.clone().invert());
    if(point.x<local.min.x-margin||point.x>local.max.x+margin||point.z<local.min.z-margin||point.z>local.max.z+margin)continue;
   }
   if(top>maxY+1e-4||top<=best)continue;best=top;hit=s;
  }
  return {y:best===-Infinity?0:best,support:hit};
 }
}
function isVisible(node){for(let n=node;n;n=n.parent)if(!n.visible)return false;return true;}
