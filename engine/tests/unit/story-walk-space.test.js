import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, Scene, Vector3 } from 'three';
import { buildCueSheet } from '../../src/story/sound.js';
import { soleWorld } from '../../src/story/actors.js';
import { buildWorld, createTimeline } from '../../src/story/build.js';
import { meshShape } from '../../src/story/physical.js';
import { walkSpace } from '../../src/story/walk-space.js';

function room(door=false){
 const scene=new Scene();
 const box=(w,h,d,x,y,z,surface)=>{
  const m=new Mesh(new BoxGeometry(w,h,d));m.position.set(x,y,z);
  if(surface)m.userData.surface=surface;
  scene.add(m);
 };
 box(4,.1,4,0,-.05,0,'floor');
 if(door){
  for(const x of [-1.4,1.4])box(1.6,2.4,.15,x,1.2,0);
 }else box(.7,.9,.7,0,.45,0);
 scene.updateMatrixWorld(true);
 return {scene,anchors:{},physical:{roles:['fixed','support'],solid:meshShape({scene})}};
}

function walk(door=false,change=()=>{}){
 const location=room(door),story={duration:16,cast:{a:{}},props:door?{door:{kind:'hingedDoor',options:{width:1.2}}}:{},
  layout:{a:{position:[0,0,1.3]},...(door?{door:{on:'floor',offset:[-.6,0]}}:{})},
  camera:[{t:0,from:{p:[2,2,2],l:[0,1,0]}}],intentions:[{action:'walk',actor:'a',to:[0,0,-1.3]}]};
 change(story);
 const world=buildWorld(story,{location});
 return createTimeline(story,world);
}

test('the walking route clears all sides of a table over each continuous segment',()=>{
 const tl=walk(),start=new Vector3(0,0,1.3),end=new Vector3(0,0,-1.3);
 const space=walkSpace(tl.world,'a',start,end,tl.holders);assert.equal(space.clear(start,end),false);
 let prior=start;
 for(let t=0;t<=tl.duration;t+=.09){
  tl.evaluate(t);const p=tl.world.actors.a.root.position.clone();
  assert.ok(space.clear(prior,p));prior=p;
 }
 assert.ok(prior.distanceTo(end)<.001);
});

test('the actor opens the only door before passing its closed plane',()=>{
 const tl=walk(true);
 const opened=tl.events.find(e=>e.action==='open');
 assert.ok(opened);
 tl.evaluate(opened.time);
 assert.ok(tl.world.actors.a.root.position.z>0);
 tl.evaluate(tl.duration);
 assert.ok(tl.world.actors.a.root.position.z<0);
 tl.evaluate(0);
 assert.equal(tl.gateAt('door',0),0);
});

test('the supporting sole stays planted across every step and turn of the detour',()=>{
 const tl=walk(), actor=tl.world.actors.a;
 for(const span of tl.spans){
  const steps=span.sounds.filter(c=>c.sound==='footstep');
  assert.ok(steps.length>=2);
  let start=span.start;
  for(const [index,cue] of steps.entries()){
   const side=index%2===0?'R':'L';
   tl.evaluate(start);
   const anchor=soleWorld(actor,side);
   for(let i=1;i<=60;i++){
    tl.evaluate(start+(cue.t-start)*i/60);
    assert.ok(soleWorld(actor,side).distanceTo(anchor)<1e-5,
     side+' sole drift before footfall '+index);
   }
   start=cue.t;
  }
 }
});

test('the street walk keeps its supporting sole fixed through the Moxie slip interval',()=>{
 const location=room();
 location.scene.children[0].scale.set(8,1,8);
 location.scene.updateMatrixWorld(true);
 const story={
  duration:8,cast:{walker:{}},props:{},layout:{walker:{position:[-9.1,0,5.9],heading:Math.PI/2}},
  intentions:[{action:'walk',actor:'walker',to:[-2.9,0,5.9]}],
  camera:[{t:0,from:{p:[0,2,2],l:[0,1,0]}}],
 };
 const tl=createTimeline(story,buildWorld(story,{location}));
 const actor=tl.world.actors.walker;
 const baseline=new Map();
 let supported=0;
 for(let frame=0;frame<=48;frame++){
  const t=22.9+frame/240-22.5;
  tl.evaluate(t);
  for(const side of ['L','R']){
   const sole=soleWorld(actor,side);
   if(Math.abs(sole.y)>.0005){baseline.delete(side);continue;}
   supported++;
   if(!baseline.has(side))baseline.set(side,sole.clone());
   assert.ok(sole.distanceTo(baseline.get(side))<.001);
  }
 }
 assert.ok(supported>=49);
});

test('a person in the middle of the opening arc keeps the leaf closed',()=>{
 assert.throws(()=>walk(true,story=>{
  story.cast.b={};
  story.layout.b={position:[-.35,0,-.55]};
  story.intentions=[{action:'open',actor:'a',item:'door'}];
 }),/Closure travel is occupied/);
});

test('walking contact sounds coincide with the swing foot touching down after retiming',()=>{
 const tl=walk(), cues=buildCueSheet(tl).events.filter(e=>e.sound==='footstep');
 assert.equal(cues.length,tl.spans.flatMap(s=>s.sounds).length);
 for(const span of tl.spans)for(const [i,cue] of span.sounds.entries()){
  const side=i%2===0?'L':'R';
  tl.evaluate(cue.t-.01);const before=soleWorld(tl.world.actors.a,side);
  tl.evaluate(cue.t);const landing=soleWorld(tl.world.actors.a,side);
  assert.ok(before.y>landing.y);
  assert.ok(Math.abs(landing.y)<1e-5);
 }
});

test('a walker goes around a person standing on the requested route',()=>{
 const tl=walk(false,story=>{
  story.cast.b={};
  story.layout.b={position:[1.15,0,0]};
  story.layout.a.position=[1.15,0,1.3];
  story.intentions[0].to=[1.15,0,-1.3];
 });
 const {a,b}=tl.world.actors;
 for(let t=0;t<=tl.elapsed;t+=1/60){
  tl.evaluate(t);
  assert.ok(a.root.position.distanceTo(b.root.position)>.46);
 }
 tl.evaluate(tl.elapsed);
 assert.ok(a.root.position.distanceTo(new Vector3(1.15,0,-1.3))<1e-6);
});

test('the door stays closed when its swing would push a piece of furniture',()=>{
 assert.throws(()=>walk(true,story=>{
  story.props.obstruction={kind:'table',options:{width:.3,depth:.3}};
  story.layout.obstruction={on:'floor',offset:[-.3,-.55]};
  story.intentions=[{action:'open',actor:'a',item:'door'}];
 }),/Closure travel is occupied/);
});

test('two closed passages open in walking order even when declared in reverse',()=>{
 const location=room(true),[floor,...walls]=location.scene.children;
 floor.scale.z=2;
 for(const wall of walls){
  wall.position.z=1.35;
  const second=wall.clone();
  second.position.z=-1.35;location.scene.add(second);
 }
 location.physical.solid=meshShape(location);
 const story={duration:24,cast:{a:{}},props:{far:{kind:'hingedDoor',options:{width:1.2}},near:{kind:'hingedDoor',options:{width:1.2}}},
  layout:{a:{position:[0,0,3]},near:{on:'floor',offset:[-.6,1.35]},far:{on:'floor',offset:[-.6,-1.35]}},
  camera:[{t:0,from:{p:[2,2,2],l:[0,1,0]}}],intentions:[{action:'walk',actor:'a',to:[0,0,-3]}]};
 const tl=createTimeline(story,buildWorld(story,{location}));
 assert.deepEqual(tl.events.filter(e=>e.action==='open').map(e=>e.item),['near','far']);
 tl.evaluate(tl.elapsed);
 assert.ok(tl.world.actors.a.root.position.distanceTo(new Vector3(0,0,-3))<1e-6);
});

test('the hand drives the hinged leaf until release and both feet stay planted',()=>{
 const tl=walk(true),motion=tl.gateSpans.get('door')[0],actor=tl.world.actors.a;
 tl.evaluate(motion.start);
 const soles=['L','R'].map(side=>soleWorld(actor,side));
 let driven=0,coasting=0;
 for(let i=0;i<=120;i++){
  const t=motion.start+(motion.end-motion.start)*i/120;
  tl.evaluate(t);
  const fraction=tl.gateAt('door',t);
  if(fraction<=motion.release){
   const hand=actor.arms.R.hand.getWorldPosition(new Vector3());
   assert.ok(hand.distanceTo(tl.socketWorld('door.knob'))<.018);
   driven++;
  }else coasting++;
  for(const [j,side] of ['L','R'].entries())assert.ok(soleWorld(actor,side).distanceTo(soles[j])<1e-5);
 }
 assert.ok(driven>1&&coasting>1);
});
