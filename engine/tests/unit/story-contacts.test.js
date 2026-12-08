import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld, createTimeline } from '../../src/story/build.js';
import { capsuleBoxDepth, limbIssues, reachMisses } from '../../src/story/contacts.js';
import { checkStory } from '../../src/story/check.js';
import { createPackage } from '../../src/story/props.js';

/** Flat ground as the only location support. */
function flatLocation(){
  const scene=new THREE.Scene();
  const ground=new THREE.Mesh(new THREE.BoxGeometry(40,.1,40),new THREE.MeshBasicMaterial());
  ground.position.y=-.05;ground.userData.surface='ground';scene.add(ground);
  return {scene,anchors:{}};
}
const PI=Math.PI;
const story=(actions,extra={})=>({
  id:'probe',title:'probe',location:'flat',duration:6,beats:[],overlays:[],camera:[{t:0,from:{p:[0,2,5],l:[0,0,0]}}],
  cast:{a:{},b:{}},props:{box:{kind:'package'},far:{kind:'package'}},actions,...extra,
});
const world=s=>buildWorld(s,{location:flatLocation(),propKinds:{package:createPackage}});
const base={
  box:[{do:'place',p:[0,0],ry:0}],
  far:[{do:'place',p:[6,0],ry:0}],
  b:[{do:'place',p:[-6,3],ry:0}],
};

test('an oriented hand attachment uses the named palm frame and closes the grip', () => {
  const palmFrame = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);
  const s = story({
    a:[{do:'place',p:[0,0],pose:'give'}],
    b:[{do:'place',p:[-6,3],pose:'give'}],
    box:[{do:'attach',to:'a',socket:'handR',by:'grip',orient:true}],
    far:[{do:'attach',to:'b',socket:'handL',by:'grip',orient:true}],
  },{
    setup(w){
      for (const prop of Object.values(w.props)) {
        prop.sockets.grip = [0,-.02,0];
        prop.palmOrientations = {grip:palmFrame};
        prop.gripCurl = {grip:[.42,.58]};
      }
    },
  });
  const w = world(s);
  const timeline = createTimeline(s,w);
  timeline.evaluate(1);
  for (const [actor,side,prop] of [['a','R','box'],['b','L','far']]) {
    const arm = w.actors[actor].arms[side];
    const item = w.props[prop].root;
    const expected = item.getWorldQuaternion(new THREE.Quaternion()).multiply(palmFrame);
    assert.ok(arm.hand.getWorldQuaternion(new THREE.Quaternion()).angleTo(expected)<1e-6);
    assert.ok(arm.hand.getWorldPosition(new THREE.Vector3()).distanceTo(timeline.socketWorld(prop+'.grip'))<1e-6);
    assert.deepEqual(arm.fingers.map(finger=>finger.rotation.x),[.42,.58]);
  }
});

test('a capsule reports overlap depth against an oriented box and clearance outside it', () => {
  const solid={box:new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5)),matrix:new THREE.Matrix4(),inverse:new THREE.Matrix4()};
  const through=capsuleBoxDepth(new THREE.Vector3(-1,0,0),new THREE.Vector3(1,0,0),.1,solid);
  assert.ok(Math.abs(through-.6)<1e-6);
  const beside=capsuleBoxDepth(new THREE.Vector3(-1,0,.8),new THREE.Vector3(1,0,.8),.1,solid);
  assert.ok(Math.abs(beside+.2)<1e-6);
  const rotated=new THREE.Matrix4().makeRotationY(PI/4);
  const turned=capsuleBoxDepth(new THREE.Vector3(.65,0,0),new THREE.Vector3(.9,0,0),.05,{...solid,matrix:rotated,inverse:rotated.clone().invert()});
  assert.ok(turned>0,'a corner turned towards the capsule reaches it');
});

test('approach solves a stand-off where the knees clear the box and the hand reaches the lid', () => {
  const s=story({...base,a:[{do:'place',p:[0,3],ry:PI},{at:.5,do:'approach',to:'box',pose:'crouch',reach:{R:'box.lidEdge',L:'a.kneeL'},ry:PI}]});
  const w=world(s),timeline=createTimeline(s,w);
  const [solved]=timeline.approaches;
  assert.ok(solved.standoff>.3&&solved.standoff<1.2,`stand-off ${solved.standoff}`);
  for(let t=3;t<6;t+=.25){
    timeline.evaluate(t);
    assert.deepEqual(limbIssues(timeline,'a',t),[],`limbs clear at ${t}`);
    assert.deepEqual(reachMisses(timeline,'a',t),[],`hand on the lid at ${t}`);
  }
  assert.deepEqual(checkStory(timeline,{from:3}),[]);
});

test('a hand-placed stop next to the box is caught by the check', () => {
  const s=story({...base,a:[{do:'place',p:[0,.35],ry:PI,pose:'crouch'}]});
  const timeline=createTimeline(s,world(s));
  const issues=checkStory(timeline,{to:1});
  assert.ok(issues.some(i=>i.entity==='a'&&i.kind==='limb inside prop'&&i.against.endsWith('/box')),JSON.stringify(issues));
});

test('approach rejects a pose whose hand cannot reach without the limbs entering the box', () => {
  const s=story({...base,a:[{do:'place',p:[0,3],ry:PI},{at:.5,do:'approach',to:'box',pose:'stand',reach:{R:'far.top'},ry:PI}]});
  assert.throws(()=>createTimeline(s,world(s)),/approach a -> box.*misses/);
});

test('a handed-over item moves continuously through the swap', () => {
  const s=story({...base,
    a:[{do:'place',p:[0,.75],ry:PI},{at:.2,do:'pickUp',item:'box',hands:'R',grip:'gripR',low:true,rotation:[0,0,0],dur:1},{do:'give',item:'box',to:'b',grip:'gripR',rotation:[0,0,0],dur:1}],
    b:[{do:'place',p:[-.4,-.1],ry:0}],
  });
  const timeline=createTimeline(s,world(s)),box=timeline.world.props.box.root;
  for(let t=1.6;t<1.7;t+=.02){timeline.evaluate(t);assert.deepEqual(reachMisses(timeline,'b',t),[],`receiver's hand on the grip at ${t}`);}
  let last=null,jump=0;
  for(let t=1.2;t<2.6;t+=1/60){timeline.evaluate(t);const p=box.getWorldPosition(new THREE.Vector3());if(last)jump=Math.max(jump,p.distanceTo(last));last=p;}
  assert.ok(jump<.06,`largest step between frames ${jump.toFixed(3)} m`);
});

test('an arm whose pose sinks it into a desk top is lifted onto the top', () => {
  const s=story({...base,a:[{do:'place',p:[0,3],ry:0}]});
  // Where the right hand hangs with no furniture around.
  let timeline=createTimeline(s,world(s));timeline.evaluate(1);
  const hand=timeline.world.actors.a.arms.R.hand.getWorldPosition(new THREE.Vector3());
  // A desk top 6 cm above the hand, under the hand and forearm only, clear of the body.
  const withDesk=()=>{const w=world(s);const desk=new THREE.Mesh(new THREE.BoxGeometry(.3,.04,.5),new THREE.MeshBasicMaterial());
    desk.position.set(hand.x+.12,hand.y+.04,hand.z);desk.userData.surface='desk';w.scene.add(desk);w.surfaces.addStatic(desk);return w;};
  timeline=createTimeline(s,withDesk());timeline.evaluate(1);
  const issues=limbIssues(timeline,'a',1).filter(i=>i.against.endsWith('/desk'));
  assert.deepEqual(issues,[],JSON.stringify(issues));
  const lifted=timeline.world.actors.a.arms.R.hand.getWorldPosition(new THREE.Vector3());
  assert.ok(lifted.y>hand.y+.06,`hand rests on the top (${lifted.y.toFixed(3)} vs top ${(hand.y+.06).toFixed(3)})`);
});
