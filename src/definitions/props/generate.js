import * as THREE from 'three';
import { layoutFor } from '../semantics.js';
import { constructionCount } from '../limits.js';
export function hoopGenerator(p,{batch,scene,m,random,range,own}) {
const b=(...args)=>batch.box(...args);

  function hoop(x,z,w=1.6,rotation=0) {
    batch.local(x,z,rotation,()=>{
      b(m.metal,0,.57,0,w,.045,.045);
      for(const side of [-1,1])b(m.metal,side*w/2,.285,0,.045,.57,.045);
      b(m.snow,0,.607,0,w,.018,.06);
    });
  }
hoop(0,0,p.width,0);
}


export function shelterGenerator(p,{batch,scene,m,random,range,own,layout=layoutFor('shelter',p)}) {
const b=(...args)=>batch.box(...args);

  function shelter(x,z,w) {
    const supports=constructionCount(w,4.8,true),seats=constructionCount(w-1.5,3.3);
    b(m.ledge,x,2.55,z,w+.4,.12,4.5);
    // A shallow pitched roof, with an overhang and thin accumulation of snow.
    for(const side of [-1,1]) {
      b(m.snow,x,layout.snowRoofY??2.67,z+side*1.09,w+.55,.09,2.35,0,0);
      for(let i=0;i<supports;i++)b(m.metal,x-w/2+i*4.8,1.28,z+side*1.9,.055,2.56,.055);
    }
    b(m.dark,x,1.02,z-1.75,w,.8,.09);
    for(let i=0;i<seats;i++) {
      const px=x-w/2+1.5+i*3.3;
      b(m.wood,px,.48,z,2.8,.12,.56);
      for(const side of [-1,1])b(m.metal,px+side,.24,z,.05,.48,.45);
    }
  }
shelter(0,0,p.width);
}


export function benchGenerator(p,{batch,scene,m,random,range,own,layout=layoutFor('bench',p)}) {
const b=(...args)=>batch.box(...args);

  function bench(x,z,rotation=0) {
    batch.local(x,z,rotation,()=>{
      for(const side of [-1,1])b(m.metal,side*.9,.3,0,.075,.6,.6);
      for(let i=0;i<4;i++)b(m.wood,0,layout.seatY,-.23+i*.155,2.4,layout.slatHeight,.12);
      b(m.snow,0,layout.snowSeatY??.656,0,2.42,.035,.59);
      for(let i=0;i<3;i++)b(m.wood,0,.87+i*.15,-.35,2.4,.11,.07);
      b(m.snow,0,layout.snowBackY??1.24,-.35,2.44,.025,.1);
    });
  }
bench(0,0,0);
}


export function carGenerator(p,{batch,scene,m,random,range,own,shared}) {
const b=(...args)=>batch.box(...args);
const tireGeometry=shared('sedan-tire',()=>{const geo=own(new THREE.CylinderGeometry(.31,.31,.19,12));geo.rotateZ(Math.PI/2);return geo;});
  function car(x,z,color,rotation=0) {
    batch.local(x,z,rotation,()=>{
      batch.sphere(color,0,.65,0,.91,.39,2.1);
      b(color,0,.66,0,1.68,.43,3.9);
      batch.sphere(m.glassBlack,0,1.04,-.18,.78,.48,1.1);
      b(color,0,1.16,-.2,1.44,.06,1.5);
      b(m.snow,0,1.23,-.2,1.47,.07,1.55);
      b(m.snow,0,.99,1.43,1.62,.06,.9);
      for(const side of [-1,1])for(const wheelZ of [-1.28,1.28])batch.add(m.dark,tireGeometry,new THREE.Vector3(side*.83,.32,wheelZ),new THREE.Vector3(1,1,1));
      for(const side of [-1,1])b(m.ac,side*.55,.66,2,.33,.13,.04);
    });
  }
car(0,0,m[p.color],0);
}


export function swingGenerator(p,{batch,m}) {const b=(...args)=>batch.box(...args);
    for(const x of [-2,2])for(const z of [-1.4,1.4])b(m.blue,x,1.4,z,.1,2.8,.1);
    b(m.metal,0,2.85,0,4.5,.1,.12);
    for(const x of [-.85,.85]){
      for(const dx of [-.28,.28])b(m.metal,x+dx,1.75,0,.018,2.2,.018);
      b(m.dark,x,.63,0,.72,.08,.35);
      b(m.snow,x,.69,0,.75,.025,.36);
    }
    for(const x of [-2,2])b(m.wood,x,.19,7,.15,.35,4.2);
    for(const z of [5,9])b(m.wood,0,.19,z,4.15,.35,.15);

}

export function rackGenerator(p,{batch,m}) {batch.box(m.blue,0,1.1,0,.06,2.2,.06);batch.box(m.metal,0,2.22,2,.055,.055,4.1);}

export function moundGenerator(p,{batch,m}) {batch.sphere(m.snow,0,0,0,p.width,p.height,p.depth);}
