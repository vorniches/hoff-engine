import * as THREE from 'three';
import { block, glow, photoMat, coronaTexture, beamTexture } from './look/blocks.js';

/**
 * A neon sign: bent glass tubes along strokes drawn by the story, on a painted backing board.
 *
 * Built as light geometry, the way the art direction asks: each tube is a thin faceted core in its
 * own colour (not tone mapped, so the bloom picks it up) inside a wide additive sleeve, and the
 * board behind gets a soft additive wash of the main colour. Nothing here uses a real light unless
 * `light` asks for one.
 *
 * Strokes are given in metres in the sign's plane (x right, y up, facing +Z), each
 * `{points: [[x, y], ...], color, closed, blink: [period, duty, offset], width}`. Corners are sharp,
 * like bent tube; an arc is just enough points. A stroke with `blink` is lit for `duty` of every
 * `period` seconds of story time, shifted by `offset` (a chaser or an arrow).
 *
 * Options:
 * - `board`: `{width, height, color, inset}` a painted steel backing board behind the tubes, or `null`
 *   for tubes mounted straight on a wall or standing free on a frame.
 * - `tube`: core radius in metres (default 0.035); the sleeve is five times wider.
 * - `spin`: radians per second the tube group turns about the sign's axis (a rotating rooftop disc).
 * - `reflect`: `{drop, length, opacity}` a smeared reflection of the sign on wet ground `drop`
 *   metres below the origin, stretching `length` metres towards +Z.
 * - `light`: `{color, intensity, distance}` a point light in front of the sign, for close shots.
 * - `post`: `{height, legs}` steel posts from the bottom of the sign down `height` metres to the roof
 *   or pavement it stands on (`legs` 1 or 2, default 2).
 *
 * State: `on` (0..1, default 1) dims every tube; `flicker` (0..1) drops the sign out briefly at
 * random moments, more often the higher it is.
 */
export function createNeonSign({strokes=[],board=null,tube=.035,spin=0,reflect=null,light=null,post=null,seed=1}={}){
 if(!strokes.length)throw new TypeError('A neon sign needs at least one stroke');
 const root=new THREE.Group(),tubes=new THREE.Group();root.add(tubes);
 const main=new THREE.Color(strokes[0].color??'#ff3c8a');
 const box=new THREE.Box2();
 for(const s of strokes)for(const [x,y] of s.points)box.expandByPoint(new THREE.Vector2(x,y));
 const size=box.getSize(new THREE.Vector2()),center=box.getCenter(new THREE.Vector2());
 if(board){
  const w=board.width??size.x+.5,h=board.height??size.y+.5;
  const paint=photoMat('metal-grime',{color:board.color??'#1d1b22',rough:.75});
  block(w,h,.08,paint,{parent:root,x:center.x,y:center.y,z:-.1});
  // The board picks up the tubes' colour.
  const wash=new THREE.Mesh(new THREE.PlaneGeometry(w*1.05,h*1.05),glow(new THREE.MeshBasicMaterial({map:coronaTexture(),color:main,opacity:.35})));
  wash.position.set(center.x,center.y,-.055);root.add(wash);
 }
 if(post){
  const steel=photoMat('metal-grime',{color:'#3a3840'}),bottom=board?center.y-(board.height??size.y+.5)/2:box.min.y;
  const legs=post.legs??2,span=(board?.width??size.x)*.3,h=post.height??3;
  for(let i=0;i<legs;i++){const x=center.x+(legs>1?(i?span:-span):0);block(.12,h,.12,steel,{parent:root,x,y:bottom-h/2,z:-.1});}
  block((legs>1?2*span:0)+.3,.12,.14,steel,{parent:root,x:center.x,y:bottom-.06,z:-.1});
 }
 const lit=[];
 for(const s of strokes){
  const pts=s.points.map(([x,y])=>new THREE.Vector3(x,y,0));
  if(s.closed)pts.push(pts[0].clone());
  const path=new THREE.CurvePath();
  for(let i=1;i<pts.length;i++)path.add(new THREE.LineCurve3(pts[i-1],pts[i]));
  const segs=Math.max(2,pts.length-1)*2,r=s.width??tube,color=new THREE.Color(s.color??main);
  const coreMat=new THREE.MeshBasicMaterial({color:color.clone().lerp(new THREE.Color('#ffffff'),.35).multiplyScalar(1.6),toneMapped:false});
  const core=new THREE.Mesh(new THREE.TubeGeometry(path,segs,r,6,false),coreMat);
  const sleeveMat=glow(new THREE.MeshBasicMaterial({color,opacity:.28}));
  const sleeve=new THREE.Mesh(new THREE.TubeGeometry(path,segs,r*5,6,false),sleeveMat);
  // Glass standoffs every metre or so hold the tube off the board.
  if(board)for(let i=1;i<pts.length;i+=Math.max(1,Math.round(pts.length/6))){
   const p=pts[i];block(.03,.03,.09,photoMat('plastic',{color:'#d8d8d0'}),{parent:tubes,x:p.x,y:p.y,z:-.045,shadow:false});
  }
  tubes.add(core,sleeve);
  lit.push({s,coreMat,sleeveMat,color,core:coreMat.color.clone()});
 }
 tubes.position.set(center.x,center.y,0);tubes.children.forEach(c=>c.position.x-=center.x);tubes.children.forEach(c=>c.position.y-=center.y);
 let floor=null;
 if(reflect){
  const len=reflect.length??6,w=Math.max(size.x,.6)*1.1;
  const t=beamTexture();
  floor=new THREE.Mesh(new THREE.PlaneGeometry(w,len),glow(new THREE.MeshBasicMaterial({map:t,color:main,opacity:reflect.opacity??.45})));
  floor.rotation.x=-Math.PI/2;floor.position.set(center.x,-(reflect.drop??3)+.03,len/2+.2);floor.renderOrder=3;root.add(floor);
 }
 let lamp=null;
 if(light){lamp=new THREE.PointLight(light.color??main,light.intensity??6,light.distance??8,2);lamp.position.set(center.x,center.y,.8);root.add(lamp);}
 const hash=n=>{const x=Math.sin(n*127.1+seed*311.7)*43758.5453;return x-Math.floor(x);};
 return {root,skipCheck:true,sockets:{center:[center.x,center.y,0]},update(state,t=0){
  let on=Math.min(1,Math.max(0,state.on??1));
  const flicker=state.flicker??0;
  if(flicker>0){const slot=Math.floor(t*14);if(hash(slot)<flicker*.35)on*=hash(slot+.5)<.5?.08:.45;}
  if(spin)tubes.rotation.z=t*spin;
  for(const l of lit){
   let k=on;
   if(l.s.blink){const [period,duty=.5,offset=0]=l.s.blink;k*=(((t/period+offset)%1)+1)%1<duty?1:.04;}
   l.coreMat.color.copy(l.core).multiplyScalar(.15+.85*k);l.sleeveMat.opacity=.28*k;
  }
  if(floor)floor.material.opacity=(reflect.opacity??.45)*on;
  if(lamp)lamp.intensity=(light.intensity??6)*on;
 }};
}
