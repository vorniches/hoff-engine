import * as THREE from 'three';
import { pathLayout } from '../semantics.js';
import { constructionCount } from '../limits.js';
export function terrainGenerator(p,{scene,m,own}) {
  const terrain=own(new THREE.PlaneGeometry(600,600,160,160));terrain.rotateX(-Math.PI/2);
  const positions=terrain.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    positions.setY(i,-.06+Math.sin(x*.18+z*.09)*.035+Math.sin(x*.53-z*.37)*.017);
  }
  terrain.computeVertexNormals();
  const ground=new THREE.Mesh(terrain,m.snow);ground.receiveShadow=true;scene.add(ground);

}

export function roadGenerator(p,{batch,m,layout=pathLayout(p)}) { const b=(...args)=>batch.box(...args);
  const road=(x,z,w,d,rotation=0)=>{
    b(m.road,x,.015,z,w,.04,d,rotation);
    const c=Math.cos(rotation),s=Math.sin(rotation);
    for(const side of [-1,1]) {
      const dz=side*(d/2+.12);
      b(m.snow,x+s*dz,.09,z+c*dz,w+.15,.12,.25,rotation);
    }
  };
road(0,0,layout.width,layout.depth,0);
}
