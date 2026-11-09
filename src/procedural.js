import * as THREE from 'three';
import { appearanceAttributes, materialRecord,checkMetricPart } from './engine/visual/materials.js';
import { VISUAL_LIMITS } from './engine/visual/profiles.js';
import { fail } from './engine/scene/errors.js';
export { surface,createPalette } from './engine/visual/legacy-materials.js';

// Local construction records stay associated with owners through global batching.
export class GeometryBatch {
  constructor(scene, resources, ownership, worldMatrices, metric=false) {
    this.scene=scene; this.resources=resources;this.ownership=ownership;this.worldMatrices=worldMatrices;
    this.boxGeo=resources.own(new THREE.BoxGeometry(1,1,1));
    this.cylinderGeo=resources.own(new THREE.CylinderGeometry(.45,1,1,8));
    this.sphereGeo=resources.own(new THREE.SphereGeometry(1,12,8));
    this.transform=new THREE.Matrix4();this.dummy=new THREE.Object3D();this.parts=[];this.count=0;
    this.metric=metric;
  }
  record(mat,geometry,matrix) {
    if(this.metric&&this.count>=VISUAL_LIMITS.instances)fail('RESOURCE_LIMIT','/visual/instances',`Winter profile permits at most ${VISUAL_LIMITS.instances} instanced parts`,this.ownerId);
    if(!matrix.elements.every(value=>Number.isFinite(Math.fround(value))))throw new Error(`Non-finite part: ${this.ownerId}`);
    this.resources.own(mat);this.resources.own(geometry);
    this.parts.push({ownerId:this.ownerId,mat,geometry,localMatrix:matrix.clone()});this.count++;
  }
  add(mat,geometry,position,scale,rotation=new THREE.Euler()) {
    this.dummy.position.copy(position);this.dummy.scale.copy(scale);this.dummy.rotation.copy(rotation);this.dummy.updateMatrix();
    this.record(mat,geometry,this.transform.clone().multiply(this.dummy.matrix));
  }
  box(mat,x,y,z,w,h,d,ry=0,rz=0){this.add(mat,this.boxGeo,new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d),new THREE.Euler(0,ry,rz));}
  sphere(mat,x,y,z,w,h,d){this.add(mat,this.sphereGeo,new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d));}
  segment(mat,a,b,radius){
    const direction=b.clone().sub(a),length=direction.length();
    this.dummy.position.copy(a).add(b).multiplyScalar(.5);this.dummy.scale.set(radius,length,radius);
    this.dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());this.dummy.updateMatrix();
    this.record(mat,this.cylinderGeo,this.transform.clone().multiply(this.dummy.matrix));
  }
  local(x,z,rotation,fn){const before=this.transform.clone();try{this.transform.multiply(new THREE.Matrix4().makeTranslation(x,0,z)).multiply(new THREE.Matrix4().makeRotationY(rotation));fn();}finally{this.transform.copy(before);}}
  flush(){
    const groups=new Map();
    for(const part of this.parts){if(!groups.has(part.mat))groups.set(part.mat,new Map());const geometries=groups.get(part.mat);if(!geometries.has(part.geometry))geometries.set(part.geometry,[]);geometries.get(part.geometry).push(part);}
    let meshId=0;
    for(const [mat,geometries] of groups)for(const [geometry,parts] of geometries){
      const renderGeometry=this.metric?this.resources.own(geometry.clone()):geometry;
      if(this.metric)appearanceAttributes(renderGeometry,parts.map(part=>materialRecord(this.worldMatrices.get(part.ownerId),part.ownerId,mat.name,part.localMatrix.toArray().join(','))),true);
      const mesh=this.resources.own(new THREE.InstancedMesh(renderGeometry,mat,parts.length));mesh.userData.meshId=meshId++;
      parts.forEach((part,i)=>{
        const matrix=this.worldMatrices.get(part.ownerId).clone().multiply(part.localMatrix);
        if(this.metric)checkMetricPart(matrix,geometry,this.worldMatrices.get(part.ownerId));
        if(!matrix.elements.every(value=>Number.isFinite(Math.fround(value))))throw new Error(`Non-finite world part: ${part.ownerId}`);
        mesh.setMatrixAt(i,matrix);
        this.ownership.add(part.ownerId,{kind:'instance',meshId:mesh.userData.meshId,instanceIndex:i,localMatrix:part.localMatrix.toArray(),worldMatrix:matrix.toArray(),geometryKey:geometry.userData.partKey,materialKey:mat.name});
      });
      mesh.castShadow=mat.userData.kind!=='snow';mesh.receiveShadow=true;mesh.computeBoundingSphere();this.scene.add(mesh);
    }
  }
}
