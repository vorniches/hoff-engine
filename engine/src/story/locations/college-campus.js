import * as THREE from 'three';
import { photoMat, block, prism, panel, gable, gem } from '../look/blocks.js';

/** A small American college quad, with a columned academic hall and two wings. */
export function createCollegeCampus({autumn=false}={}){
 const scene=new THREE.Scene();
 const brick=photoMat('bricks',{color:'#ac7560',rough:1});
 const stone=photoMat('plaster',{color:'#d8d1b9',rough:1});
 const roof=photoMat('roof-tiles',{color:'#454b50',rough:1});
 const grass=photoMat('grass',{color:autumn?'#a29b68':'#819561',rough:1});
 const paving=photoMat('paving',{color:'#b8b2a1',rough:1});
 const glass=photoMat('plastic',{color:'#34434e',rough:.8});
 const wood=photoMat('wood',{color:'#4c3528',rough:1});
 block(130,.16,130,grass,{parent:scene,y:-.09,z:12,tile:3,surface:'campus.lawn'});
 block(4,.05,47,paving,{parent:scene,y:.015,z:20,tile:1,surface:'campus.walk'});
 block(62,.05,3,paving,{parent:scene,y:.015,z:22,tile:1,surface:'campus.crosswalk'});
 const hall=(x,z,w,d,h,ry=0)=>{
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  block(w,h,d,brick,{parent:g,y:h/2,z:-d/2,tile:1.6});
  block(w+.16,.45,d+.16,stone,{parent:g,y:.225,z:-d/2,tile:1});
  block(w+.35,.25,d+.35,stone,{parent:g,y:h-.12,z:-d/2,tile:1});
  gable(w,d,2.1,roof,{parent:g,y:h,z:-d/2,tile:1});
  for(let f=0;f<3;f++)for(let wx=-w/2+2;wx<w/2-1;wx+=3){
   if(Math.abs(wx)<3&&f===0)continue;
   const y=1.9+f*3.1;
   block(1.3,1.9,.12,stone,{parent:g,x:wx,y,z:.06});
   panel(1.12,1.68,glass,{parent:g,x:wx,y,z:.128});
   block(.055,1.7,.04,stone,{parent:g,x:wx,y,z:.16});
   block(1.14,.055,.04,stone,{parent:g,x:wx,y,z:.16});
   block(1.48,.13,.28,stone,{parent:g,x:wx,y:y-.98,z:.1});
  }
  return g;
 };
 hall(0,0,33,12,10.5);
 hall(-15,13,22,10,9.7,Math.PI/2);
 hall(15,13,22,10,9.7,-Math.PI/2);
 block(3,.25,3,stone,{parent:scene,y:12.7,z:-5});
 block(2.2,2.0,2.2,stone,{parent:scene,y:13.8,z:-5});
 for(const x of [-.65,.65])panel(.42,1.25,glass,{parent:scene,x,y:13.8,z:-3.88});
 prism(0,1.9,1.8,roof,{parent:scene,y:15.7,z:-5,sides:4,ry:Math.PI/4});
 // The entrance and portico give the quad an academic building's silhouette.
 for(let i=0;i<5;i++)block(8-i*.3,.16,4.3-i*.55,stone,{parent:scene,y:.08+i*.16,z:1.9-i*.18,surface:`campus.step${i}`});
 for(const x of [-3,-1,1,3]){
  block(.75,.2,.75,stone,{parent:scene,x,y:.9,z:3.1});
  prism(.24,.31,4.4,stone,{parent:scene,x,y:3.2,z:3.1,sides:8,tile:1});
  block(.75,.25,.75,stone,{parent:scene,x,y:5.5,z:3.1});
 }
 block(7.7,.45,3.8,stone,{parent:scene,y:5.85,z:1.6});
 const pediment=new THREE.Shape([new THREE.Vector2(-4,0),new THREE.Vector2(4,0),new THREE.Vector2(0,1.8)]);
 const pg=new THREE.ExtrudeGeometry(pediment,{depth:3.8,bevelEnabled:false});pg.translate(0,6.08,-.3);
 const pm=new THREE.Mesh(pg,stone);pm.castShadow=true;scene.add(pm);
 block(2.4,3.1,.2,wood,{parent:scene,y:2.25,z:.15,tile:1});
 for(const x of [-.6,.6])panel(.8,1.3,glass,{parent:scene,x,y:2.6,z:.26});
 // Campus furniture and broad tree crowns frame the pedestrian paths.
 for(const x of [-10,10])for(const z of [14,29]){
  for(const dx of [-.8,.8])block(.12,.6,.55,stone,{parent:scene,x:x+dx,y:.3,z});
  block(2.1,.12,.65,wood,{parent:scene,x,y:.65,z,tile:.7});
  block(2.1,.5,.1,wood,{parent:scene,x,y:.95,z:z-.28,tile:.7});
 }
 const bark=photoMat('wood',{color:'#70604b',rough:1});
 const leaves=photoMat('grass',{color:autumn?'#ac7035':'#527040',rough:1});
 for(const [i,[x,z]] of [[-17,11],[17,11],[-21,30],[21,30],[-29,36],[29,36]].entries()){
  prism(.24,.4,5.3,bark,{parent:scene,x,y:2.65,z,sides:7,tile:1});
  for(const [dx,dy,dz,r] of [[0,0,0,3.3],[-1.8,-.4,.4,2.3],[1.5,.1,-.8,2.5]]){
   const crown=gem(r,leaves,{parent:scene,x:x+dx,y:6.7+dy,z:z+dz,detail:1});crown.scale.y=.8;crown.rotation.y=i*.7;
  }
 }
 return {scene,light:autumn?'late-afternoon':'midday',shadowMap:2048,anchors:{},ambience:{beds:[],extras:[]},layout:{entrance:[0,.8,1],quad:[0,0,22]}};
}
