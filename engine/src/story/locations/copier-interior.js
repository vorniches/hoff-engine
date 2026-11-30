import * as THREE from 'three';
import { block, coronaSprite, glow, photoMat, prism } from '../look/blocks.js';

/** Interior size: the paper path runs along X between the feed rollers. */
export const COPIER_INTERIOR={halfX:1.6,back:-1.5,front:1.4,glassY:1.55,rollerX:1.25};

/**
 * Inside a copier at the scale of a small creature: a graphite paper path between two sets of feed
 * rollers, gears and cable looms on the back wall, and the platen glass overhead lit from above.
 * The scan lamp is a separate prop (`scanBar`) so it can sweep. Option `glass` (0..1) sets how
 * much light comes through the platen, `color` its colour.
 */
export function createCopierInterior({glass=.6,color='#bfe6ff'}={}) {
  const scene=new THREE.Scene();
  const S=COPIER_INTERIOR;
  const graphite=photoMat('copier-feed-track',{color:'#5d6366'});
  const grime=photoMat('metal-grime',{color:'#59616a',metal:.25,rough:.7});
  const rivets=photoMat('metal-rivets',{color:'#4c555c',metal:.3,rough:.65});
  const rubber=photoMat('copier-rollers',{color:'#9aa0a3'});
  const steel=photoMat('metal-panels',{color:'#8d969c',metal:.45,rough:.5});
  const part=(w,h,d,m,x,y,z,o={})=>block(w,h,d,m,{parent:scene,x,y,z,tile:.6,...o});
  // Paper path: a long graphite bed with guide ribs at both sides.
  part(S.halfX*2+.6,.1,S.front-S.back,graphite,0,-.05,(S.front+S.back)/2,{surface:'floor'});
  for(const z of [-.62,1.12])part(S.halfX*2,.05,.04,steel,0,.025,z);
  // Walls of the chassis.
  part(S.halfX*2+.6,S.glassY+.3,.08,rivets,0,(S.glassY+.3)/2,S.back);
  for(const x of [-S.halfX-.3,S.halfX+.3])part(.08,S.glassY+.3,S.front-S.back,grime,x,(S.glassY+.3)/2,(S.front+S.back)/2);
  // Feed rollers: a lower drive roller half sunk in the bed and an upper pinch roller over it.
  for(const side of [-1,1]){
    const x=side*S.rollerX;
    prism(.2,.2,2.1,rubber,{parent:scene,sides:12,x,y:.02,z:.25,rx:Math.PI/2,tile:.5});
    prism(.13,.13,2.1,rubber,{parent:scene,sides:10,x,y:.37,z:.25,rx:Math.PI/2,tile:.5});
    for(const z of [-.85,1.35])prism(.05,.05,.12,steel,{parent:scene,sides:8,x,y:.37,z,rx:Math.PI/2});
    part(.1,.5,.06,steel,x,.25,-.85);
  }
  // Gear train and cable looms on the back wall.
  const gears=[[-.95,.62,.34],[-.48,.93,.2],[-.12,.58,.26],[.55,.8,.3],[.98,1.12,.18]];
  for(const [x,y,r] of gears){
    prism(r,r,.05,steel,{parent:scene,sides:14,x,y,z:S.back+.07,rx:Math.PI/2});
    prism(r*.82,r*.82,.06,grime,{parent:scene,sides:14,x,y,z:S.back+.075,rx:Math.PI/2});
    prism(r*.2,r*.2,.1,steel,{parent:scene,sides:8,x,y,z:S.back+.1,rx:Math.PI/2});
  }
  const loom=[['#2c2f33',.03],['#7d2b26',.018],['#c7b04a',.014],['#2f4f78',.016]];
  loom.forEach(([color,r],i)=>{
    const m=photoMat('plastic',{color,rough:.6});
    prism(r,r,S.halfX*2,m,{parent:scene,sides:6,x:0,y:1.32+i*.045,z:S.back+.09+i*.01,rz:Math.PI/2});
  });
  part(S.halfX*2,.08,.12,steel,0,1.24,S.back+.1);
  // Platen glass overhead: a frame of steel rails and a faint glowing pane.
  part(S.halfX*2+.6,.06,.12,steel,0,S.glassY,S.back+.06);
  part(S.halfX*2+.6,.06,.12,steel,0,S.glassY,S.front-.06);
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(S.halfX*2+.4,S.front-S.back-.2),
    glow(new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(.35*glass)})));
  pane.rotation.x=Math.PI/2;pane.position.set(0,S.glassY+.02,(S.front+S.back)/2);scene.add(pane);
  // Indicator LEDs on the back wall: small lights as additive sprites.
  for(const [x,y,c] of [[-1.35,.3,'#ff5a3c'],[-1.27,.3,'#7dff8a'],[1.32,.95,'#ffb347']]){
    part(.035,.035,.02,photoMat('plastic',{color:c,emissive:c,emissiveIntensity:1.5}),x,y,S.back+.05);
    coronaSprite(c,.09,{parent:scene,x,y,z:S.back+.08,opacity:.7});
  }
  // Light: cool spill through the glass and a warm service lamp low on the back wall.
  const top=new THREE.PointLight(color,5*glass,4.5);top.position.set(0,S.glassY-.1,.2);scene.add(top);
  const fill=new THREE.PointLight('#ffcf9a',1.6,3.2);fill.position.set(-1.1,.6,S.back+.3);scene.add(fill);
  const rim=new THREE.PointLight(color,1.4,3.5);rim.position.set(1.2,.9,S.front-.2);scene.add(rim);
  return {scene,light:'room-night',shadowMap:2048,anchors:{},ambience:{beds:[{sound:'amb-scifi-drone',gain:.35},{sound:'copier-idle',gain:.2}],extras:[]},layout:{...S}};
}
