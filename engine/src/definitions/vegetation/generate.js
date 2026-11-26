import * as THREE from 'three';
import { constructionCount } from '../limits.js';
import { layoutFor } from '../semantics.js';
export function treeGenerator(p,{batch,scene,m,random,range,own,layout=layoutFor('tree',p)}) {
const b=(...args)=>batch.box(...args);

  function tree(x,z,height,birch=false) {
    const mat=birch?m.birch:m.bark;
    const root=new THREE.Vector3(x,0,z);
    const lean=new THREE.Vector3(range(-layout.trunk.maximumLean,layout.trunk.maximumLean),0,range(-layout.trunk.maximumLean,layout.trunk.maximumLean));
    let last=root;
    for(let k=1;k<=4;k++){
      const next=root.clone().add(new THREE.Vector3(lean.x*k/4,height*.53*k/4,lean.z*k/4));
      batch.segment(mat,last,next,layout.trunk.radius*(1-k*.12));last=next;
    }
    function split(origin,direction,length,radius,depth) {
      const bend=direction.clone().normalize();
      const middle=origin.clone().addScaledVector(bend,length*.5);
      const end=origin.clone().addScaledVector(bend,length);end.y+=length*.12;
      batch.segment(mat,origin,middle,radius);batch.segment(mat,middle,end,radius*.7);
      if(depth===0)return;
      const branches=depth>2?3:2;
      for(let k=0;k<branches;k++){
        const fork=bend.clone().multiplyScalar(.65).add(new THREE.Vector3(range(-.65,.65),range(.05,.6),range(-.65,.65))).normalize();
        split(k===0?middle:end,fork,length*range(.53,.76),radius*.48,depth-1);
      }
    }
    for(let k=0;k<6;k++){
      const angle=k*Math.PI*2/6+range(-.3,.3), y=height*range(.3,.6);
      split(new THREE.Vector3(x+lean.x*.6,y,z+lean.z*.6),new THREE.Vector3(Math.cos(angle)*.8,range(.5,1.15),Math.sin(angle)*.8),height*range(.28,.43),.07,3);
    }
    split(last,new THREE.Vector3(lean.x*.12,1,lean.z*.12),height*.28,.07,3);
  }
tree(0,0,p.height,p.birch);
}

