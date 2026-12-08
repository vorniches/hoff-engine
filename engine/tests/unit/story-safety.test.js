import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld, createTimeline } from '../../src/story/build.js';
import { createHingedDoor } from '../../src/story/hand-props.js';
import { assertStorySafety } from '../../src/story/safety.js';
import { compileStory } from '../../src/story/actions.js';

function ground(){
 const scene=new THREE.Scene(),floor=new THREE.Mesh(new THREE.BoxGeometry(20,.1,20));floor.position.y=-.05;floor.userData.surface='floor';scene.add(floor);return {scene,anchors:{}};
}
function box(){const root=new THREE.Group(),mesh=new THREE.Mesh(new THREE.BoxGeometry(.4,.6,.4));mesh.position.y=.5;root.add(mesh);return {root,skipCheck:true,sockets:{center:[0,.5,0]}};}
function build(actions,{cast={a:{}},props={door:{kind:'door'}},camera=[{t:0,from:{p:[0,2,4],l:[0,1,0],fov:60}}]}={}){
 const story={duration:2,cast,props,camera,actions};const world=buildWorld(story,{location:ground(),propKinds:{door:()=>createHingedDoor({width:1.2,height:2.2}),box}});
 const timeline=createTimeline(story,world);assertStorySafety(timeline);return timeline;
}
const door=(open=0,y=0)=>[{do:'place',p:[-.6,y,0],set:{open}}];
const crossing=[{do:'place',p:[0,1]},{at:.2,do:'walk',to:[0,-1],speed:2}];

test('closed doors reject a person even when the decorative prop skips generic checks',()=>{
 assert.throws(()=>build({door:door(),a:crossing}),/body through barrier/);
});
test('an open, grounded doorway accepts the same continuous passage',()=>{
 assert.ok(build({door:door(1),a:crossing}).safety.barriers);
});
test('a closing door rejects an occupant in the opening',()=>{
 assert.throws(()=>build({door:[...door(1),{at:.4,do:'set',state:{open:0},dur:.4}],a:[{do:'place',p:[0,0]}]}),/body through barrier/);
});
test('a door above its supporting floor is rejected',()=>{
 assert.throws(()=>build({door:door(1,.2),a:[{do:'place',p:[3,3]}]}),/unsupported door/);
});
test('attached cargo cannot cross a closed door through a skipCheck exemption',()=>{
 const props={door:{kind:'door'},cart:{kind:'box'},load:{kind:'box'}};
 assert.throws(()=>build({door:door(),cart:[{do:'place',p:[0,1]},{at:.2,do:'drive',from:[0,1],to:[0,-1],dur:1}],load:[{do:'attach',to:'cart',socket:'center',by:'center'}]},{props,cast:{}}),/prop through barrier/);
});
test('a sub-frame crossing is swept and rejected',()=>{
 assert.throws(()=>build({door:door(),cart:[{do:'place',p:[0,1]},{at:.1,do:'drive',from:[0,1],to:[0,-1],dur:.0001}]},{props:{door:{kind:'door'},cart:{kind:'box'}},cast:{}}),/prop through barrier/);
});
test('visible place jumps fail while a camera cut admits an editorial relocation',()=>{
 const actions={a:[{do:'place',p:[0,0]},{at:1,do:'place',p:[1,0]}]};
 assert.throws(()=>build(actions,{props:{}}),/visible position jump/);
 assert.ok(build(actions,{props:{},camera:[{t:0,from:{p:[0,2,4],l:[0,1,0]}},{t:1,from:{p:[0,2,4],l:[0,1,0]}}]}).safety.transitions);
});
test('attachment changes cannot teleport visible cargo to a different host',()=>{
 assert.throws(()=>build({cart:[{do:'place',p:[1,0]}],load:[{do:'place',p:[0,0]},{at:1,do:'attach',to:'cart',socket:'center',by:'center'}]},{props:{cart:{kind:'box'},load:{kind:'box'}},cast:{}}),/visible position jump/);
});
test('visible disappearance is rejected, including a prop held by another prop',()=>{
 assert.throws(()=>build({cart:[{do:'place',p:[0,0]}],load:[{do:'attach',to:'cart',socket:'center',by:'center'},{at:1,do:'hide'}]},{props:{cart:{kind:'box'},load:{kind:'box'}},cast:{}}),/visible visibility jump/);
});
test('absolute state cue times survive an unordered list',()=>{
 const compiled=compileStory({actions:{door:[...door(0),{at:1.5,do:'set',state:{open:0},dur:.2},{at:.3,do:'set',state:{open:1},dur:.2}]}},{anchors:{}});
 assert.equal(compiled.tracks.door.find(k=>k.set?.open===1).t,.3);
});
test('the validation budget and invalid sampling inputs fail closed',()=>{
 const tl=build({door:door(1),a:[{do:'place',p:[3,3]}]});
 assert.throws(()=>assertStorySafety(tl,{maxSamples:1}),/budget exceeded/);
 assert.throws(()=>assertStorySafety(tl,{step:NaN}),/finite time/);
 tl.tracks.door[0].set.open=0;tl.tracks.a[0].p=[0,0];tl.tracks.a[0].rp=[0,0,0];
 assert.throws(()=>assertStorySafety(tl),/body through barrier/);
});

test('simultaneous pose and position keys share one continuous endpoint',()=>{
 const s={duration:2,cast:{a:{}},props:{},camera:[{t:0,from:{p:[0,2,4],l:[0,1,0]}}],actions:{a:[{do:'place',p:[0,0]},{at:1,do:'pose',pose:'walk'},{at:2,do:'pose',pose:'stand'}]},tracks:{a:[{t:1,p:[0,0],face:false},{t:2,p:[1,0],face:false}]}};
 const tl=createTimeline(s,buildWorld(s,{location:ground()}));
 tl.evaluate(2-1e-5);const from=tl.world.actors.a.root.position.clone();tl.evaluate(2);
 assert.ok(from.distanceTo(tl.world.actors.a.root.position)<.001);
 assert.equal(tl.world.actors.a.root.position.x,1);
});

test('rolling support is independent of prop declaration and seek order',async()=>{
 const {createPalletJack}=await import('../../src/story/factory-props.js');
 const floor=()=>{const root=new THREE.Group(),deck=new THREE.Mesh(new THREE.BoxGeometry(6,.1,10));deck.position.y=.65;deck.userData.support=true;root.add(deck);return {root,vehicle:true,restOffset:0};};
 const s={duration:2,cast:{},props:{cart:{kind:'cart'},truck:{kind:'floor'}},camera:[{t:0,from:{p:[0,2,4],l:[0,1,0]}}],actions:{cart:[{do:'place',p:[0,0,0]}],truck:[{do:'place',p:[0,0,0]},{at:1,do:'drive',from:[0,0,0],to:[0,0,10],dur:1}]}};
 const tl=createTimeline(s,buildWorld(s,{location:ground(),propKinds:{cart:createPalletJack,floor}}));
 tl.evaluate(.2);const first=tl.world.props.cart.root.position.clone();
 tl.evaluate(1.9);tl.evaluate(.2);assert.ok(first.distanceTo(tl.world.props.cart.root.position)<1e-9);assert.ok(first.y>.65);
});


test('an interrupted state tween continues from the value reached at interruption',()=>{
 const tl=build({cart:[{do:'place',p:[3,3],set:{open:0}},{at:.2,do:'set',state:{open:1},dur:1},{at:.7,do:'set',state:{open:0},dur:.4}]},{props:{cart:{kind:'box'}},cast:{}});
 assert.ok(Math.abs(tl.stateAt('cart',.7).open-.5)<1e-12);
 assert.ok(Math.abs(tl.stateAt('cart',.7-1e-6).open-.5)<.00001);
 assert.equal(tl.stateAt('cart',1.1).open,0);
});
test('non-finite key times and negative durations fail closed',()=>{
 const tl=build({cart:[{do:'place',p:[3,3]}]},{props:{cart:{kind:'box'}},cast:{}});
 tl.tracks.cart[0].t=NaN;assert.throws(()=>assertStorySafety(tl),/finite key/);
 tl.tracks.cart[0].t=0;tl.tracks.cart[0].dur=-1;assert.throws(()=>assertStorySafety(tl),/finite key/);
});
test('a roller shutter rejects cargo in its closed opening',async()=>{
 const {createRollerDoor}=await import('../../src/story/nineties-props.js');
 const s={duration:1,cast:{},props:{door:{kind:'roller'},cart:{kind:'box'}},actions:{door:[{do:'place',p:[0,0]}],cart:[{do:'place',p:[0,0]}]},camera:[{t:0,from:{p:[0,2,4],l:[0,1,0]}}]};
 assert.throws(()=>assertStorySafety(createTimeline(s,buildWorld(s,{location:ground(),propKinds:{roller:createRollerDoor,box}}))),/prop through barrier/);
});
