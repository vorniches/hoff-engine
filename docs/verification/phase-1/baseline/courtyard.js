import * as THREE from 'three';
import { palette as m, random, range } from './procedural.js';
import { getRandomState } from './procedural.js';

export function buildCourtyard(batch,scene) {
  const b=(...args)=>batch.box(...args);
  const terrain=new THREE.PlaneGeometry(600,600,160,160);terrain.rotateX(-Math.PI/2);
  const positions=terrain.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    positions.setY(i,-.06+Math.sin(x*.18+z*.09)*.035+Math.sin(x*.53-z*.37)*.017);
  }
  terrain.computeVertexNormals();
  const ground=new THREE.Mesh(terrain,m.snow);ground.receiveShadow=true;scene.add(ground);
  const road=(x,z,w,d,rotation=0)=>{
    globalThis.migrationInventory.push({kind:'road',args:[x,z,w,d,rotation],seed:getRandomState()});
    b(m.road,x,.015,z,w,.04,d,rotation);
    const c=Math.cos(rotation),s=Math.sin(rotation);
    for(const side of [-1,1]) {
      const dz=side*(d/2+.12);
      b(m.snow,x+s*dz,.09,z+c*dz,w+.15,.12,.25,rotation);
    }
  };
  // A narrow service loop follows the houses, with an irregular pedestrian core.
  road(-1,-16,138,4.7,-.018);
  road(-.5,29,140,4.6,.035);
  road(-64,1,62,4.5,Math.PI/2+.03);
  road(67,0,65,4.7,Math.PI/2-.025);
  road(-5,-72,87,3.2,Math.PI/2-.025);
  road(24,64,70,5.5,Math.PI/2);
  road(-19,-4,42,1.65,.2);
  road(21,-4,41,1.55,-.13);
  road(-42,-11,27,1.6,Math.PI/2-.1);
  road(43,-9,31,1.7,Math.PI/2+.08);
  road(-2,9,17,1.5,Math.PI/2-.08);
  // Low parking hoops echo the foreground in the reference without filling every path.
  function hoop(x,z,w=1.6,rotation=0) {
    globalThis.migrationInventory.push({kind:'hoop',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
    batch.local(x,z,rotation,()=>{
      b(m.metal,0,.57,0,w,.045,.045);
      for(const side of [-1,1])b(m.metal,side*w/2,.285,0,.045,.57,.045);
      b(m.snow,0,.607,0,w,.018,.06);
    });
  }
  for(let row=0;row<3;row++)for(let i=0;i<12;i++)hoop(-48+i*7.7+row*1.5,-9+row*5.5+range(-.15,.15),1.6,.02);
  for(let i=0;i<17;i++)hoop(-62+i*7.8,-12,7.5, -.018);
  for(let i=0;i<12;i++)hoop(-61+i*10.6,-19.2,10.3,-.018);
  function shelter(x,z,w) {
    globalThis.migrationInventory.push({kind:'shelter',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
    b(m.ledge,x,2.55,z,w+.4,.12,4.5);
    // A shallow pitched roof, with an overhang and thin accumulation of snow.
    for(const side of [-1,1]) {
      b(m.snow,x,2.67,z+side*1.09,w+.55,.09,2.35,0,0);
      for(let px=x-w/2;px<=x+w/2;px+=4.8)b(m.metal,px,1.28,z+side*1.9,.055,2.56,.055);
    }
    b(m.dark,x,1.02,z-1.75,w,.8,.09);
    for(let px=x-w/2+1.5;px<x+w/2;px+=3.3) {
      b(m.wood,px,.48,z,2.8,.12,.56);
      for(const side of [-1,1])b(m.metal,px+side,.24,z,.05,.48,.45);
    }
  }
  shelter(-47,-23.4,39);shelter(-8,-33.5,11);
  function bench(x,z,rotation=0) {
    globalThis.migrationInventory.push({kind:'bench',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
    batch.local(x,z,rotation,()=>{
      for(const side of [-1,1])b(m.metal,side*.9,.3,0,.075,.6,.6);
      for(let i=0;i<4;i++)b(m.wood,0,.6,-.23+i*.155,2.4,.075,.12);
      b(m.snow,0,.656,0,2.42,.035,.59);
      for(let i=0;i<3;i++)b(m.wood,0,.87+i*.15,-.35,2.4,.11,.07);
      b(m.snow,0,1.24,-.35,2.44,.025,.1);
    });
  }
  for(const [x,z,r]of [[-35,-14,.15],[32,-12,-.13],[-48,-23,0],[48,-22,0],[-27,3,Math.PI],[25,3,Math.PI],[-44,21,0],[42,21,0]])bench(x,z,r);

  // Small-scale courtyard objects sit near the side paths, leaving the center open.
  batch.local(-47,-9,.1,()=>{
    for(const x of [-2,2])for(const z of [-1.4,1.4])b(m.blue,x,1.4,z,.1,2.8,.1);
    b(m.metal,0,2.85,0,4.5,.1,.12);
    for(const x of [-.85,.85]){
      for(const dx of [-.28,.28])b(m.metal,x+dx,1.75,0,.018,2.2,.018);
      b(m.dark,x,.63,0,.72,.08,.35);
      b(m.snow,x,.69,0,.75,.025,.36);
    }
    for(const x of [-2,2])b(m.wood,x,.19,7,.15,.35,4.2);
    for(const z of [5,9])b(m.wood,0,.19,z,4.15,.35,.15);
  });
  for(const x of [40,44,48])for(const z of [-16,-12]){
    b(m.blue,x,1.1,z,.06,2.2,.06);
    b(m.metal,x,2.22,z+2,.055,.055,4.1);
  }
  // Snow-covered sedans have curved bodywork, wheels, and recessed glazing.
  const tireGeometry=new THREE.CylinderGeometry(.31,.31,.19,12);tireGeometry.rotateZ(Math.PI/2);
  function car(x,z,color,rotation=0) {
    globalThis.migrationInventory.push({kind:'car',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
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
  for(const [x,z,r,c]of [[-60,-39,0,m.dark],[-54,-39,.05,m.plinth],[57,-40,.1,m.blue],[62,-39,0,m.plinth],[-66,21,Math.PI/2,m.dark],[65,16,-Math.PI/2,m.blue]])car(x,z,c,r);

  // Trees have several generations of branching and varied silhouettes.
  function tree(x,z,height,birch=false) {
    globalThis.migrationInventory.push({kind:'tree',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
    const mat=birch?m.birch:m.bark;
    const root=new THREE.Vector3(x,0,z);
    const lean=new THREE.Vector3(range(-1,1),0,range(-1,1));
    let last=root;
    for(let k=1;k<=4;k++){
      const next=root.clone().add(new THREE.Vector3(lean.x*k/4,height*.53*k/4,lean.z*k/4));
      batch.segment(mat,last,next,(birch?.14:.22)*(1-k*.12));last=next;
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
  for(let i=0;i<27;i++)tree(range(-22,17),range(-143,-68),range(9,15),i%4===0);
  for(const [x,z,h]of [[-58,-18,10],[-37,-17,8],[36,-18,9],[58,-12,11],[-29,1,8],[28,0,9],[-56,15,10],[56,15,10],[-61,-44,10],[68,-51,12]])tree(x,z,h,random()<.3);
  for(let i=0;i<24;i++){
    const x=i%2?-59:60,z=range(-23,26);
    const y=range(.08,.23),w=range(.6,1.8),d=range(.8,2.6);
    const h=range(.15,.36);
    globalThis.migrationInventory.push({kind:'mound',args:[x,y-.12,z,w,h,d],seed:getRandomState()});
    batch.sphere(m.snow,x,y-.12,z,w,h,d);
  }

  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=96;
  const ctx=glowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,'#eaf8ffff');gradient.addColorStop(.08,'#d4eeffaa');gradient.addColorStop(.3,'#b9d9f01b');gradient.addColorStop(1,'#b0d7ee00');ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const glowTexture=new THREE.CanvasTexture(glowCanvas);
  const glowMaterial=new THREE.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  function lamp(x,z,h=3.8) {
    globalThis.migrationInventory.push({kind:'lamp',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
    b(m.metal,x,h/2,z,.065,h,.065);
    b(m.metal,x,h,z,1.05,.05,.06);
    for(const side of [-1,1]){
      b(m.lamp,x+side*.45,h-.08,z,.18,.12,.18);
      const glow=new THREE.Sprite(glowMaterial);glow.position.set(x+side*.45,h-.08,z);glow.scale.setScalar(1.6);scene.add(glow);
    }
    if((z < -50 && z > -80) || (Math.abs(x) < 35 && z < 0)) {
      const light=new THREE.PointLight('#d2e5ee',14,10,2);light.position.set(x,h-.15,z);scene.add(light);
    }
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:glowTexture,transparent:true,opacity:.14,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.position.set(x,.065,z);scene.add(pool);
  }
  for(const [x,z]of [[-16,-59],[-7,-65],[6,-60],[-18,-78],[-4,-82],[12,-91],[-12,-108],[8,-112],[-58,-26],[-30,-26],[22,-26],[56,-27],[-54,28],[0,30],[53,28]])lamp(x,z,z<-50?3.4:4.1);
  return {ground};
}
