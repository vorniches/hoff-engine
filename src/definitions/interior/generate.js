import * as THREE from 'three';
import { constructionCount } from '../limits.js';
export function roomGenerator(p,{batch,scene,own,m,visual=null}) {const room=scene;
  const dark=visual?m.dark:own(new THREE.MeshBasicMaterial({color:'#263237',toneMapped:false})),edge=visual?m.metal:own(new THREE.MeshBasicMaterial({color:'#354247',toneMapped:false}));
  const roomBox=(mat,x,y,z,w,h,d,ry=0)=>{const mesh=new THREE.Mesh(batch.boxGeo,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=ry;mesh.castShadow=true;mesh.receiveShadow=true;room.add(mesh);return mesh;};
  const angle=.24;
  roomBox(dark,-1.9,-1.03,-1.38,7.1,.16,.47,angle);
  roomBox(edge,-1.9,-.93,-1.4,7.1,.035,.34,angle);
  roomBox(dark,1.55,-1.02,.05,.36,.17,4.1);
  roomBox(edge,1.54,-.92,.05,.24,.035,4.1);
  roomBox(dark,1.35,1,-2.2,.095,6.5,.15);
  roomBox(edge,1.29,1,-2.105,.02,6.5,.035);
  roomBox(dark,1.41,1,-2.13,.035,6.5,.08);
  roomBox(dark,-5.3,.6,-.55,.17,5,.25,angle);
  roomBox(dark,0,3,-1.5,11,.2,5);
  
  roomBox(dark,0,.7,3.2,12,4,.3);
  roomBox(dark,5,.8,.4,.25,4.2,6);

}
