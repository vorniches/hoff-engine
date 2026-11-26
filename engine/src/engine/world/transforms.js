import { Matrix4, Vector3, Quaternion, Euler } from 'three';
/** Local transform with right-handed Y-up Euler XYZ radians and uniform scale. */
export const localMatrix=t=>new Matrix4().compose(new Vector3(...t.position),new Quaternion().setFromEuler(new Euler(...t.rotation,'XYZ')),new Vector3().setScalar(t.scale));
export function resolveMatrices(document){
 const objects=new Map(document.objects.map(o=>[o.id,o])),matrices=new Map();
 for(const object of document.objects){
  const chain=[];let current=object;
  while(current&&!matrices.has(current.id)){chain.push(current);current=current.parentId===null?null:objects.get(current.parentId);}
  while(chain.length){const item=chain.pop(),matrix=localMatrix(item.transform);if(item.parentId!==null)matrix.premultiply(matrices.get(item.parentId));matrices.set(item.id,matrix);}
 }
 return matrices;
}
