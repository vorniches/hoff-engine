import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld, createTimeline } from '../../src/story/build.js';
import { buildCueSheet } from '../../src/story/sound.js';
import { createPackage, createTruck } from '../../src/story/props.js';

// The truck's side lettering draws on a canvas; a no-op 2D context is enough here.
const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):()=>{},set:()=>true});
const element=()=>({getContext:()=>ctx,width:0,height:0,style:{},addEventListener(){},removeEventListener(){}});
globalThis.document??={createElement:element,createElementNS:element};

function flatLocation(){
  const scene=new THREE.Scene();
  const ground=new THREE.Mesh(new THREE.BoxGeometry(200,.1,40),new THREE.MeshBasicMaterial());
  ground.position.y=-.05;ground.userData.surface='ground';scene.add(ground);
  return {scene,anchors:{},ambience:{beds:[{sound:'amb',gain:.3}],extras:[{sound:'dog',every:4,gain:.2,first:1}]}};
}
const story={
  id:'probe',title:'probe',location:'flat',duration:8,beats:[],overlays:[],
  camera:[{t:0,from:{p:[0,1.6,-6],l:[0,1,0]}}],
  cast:{a:{}},props:{truck:{kind:'truck'},box:{kind:'package'}},
  actions:{
    a:[{do:'place',p:[-3,2],ry:Math.PI/2},{at:.5,do:'walk',to:[2,2],speed:1.2}],
    truck:[{do:'place',p:[-60,0],ry:0},{at:1,do:'drive',from:[-40,0],to:[40,0],dur:6}],
    box:[{do:'place',p:[3,4],ry:0},{at:5,do:'open',dur:.4}],
  },
};
const build=()=>{const world=buildWorld(story,{location:flatLocation(),propKinds:{truck:createTruck,package:createPackage}});return createTimeline(story,world);};

test('footsteps follow the walk: two per stride, only while walking', () => {
  const sheet=buildCueSheet(build());
  const steps=sheet.events.filter(e=>e.sound==='footstep');
  assert.ok(steps.length>=6,`steps ${steps.length}`);
  assert.ok(steps.every(e=>e.t>=.5&&e.t<=.5+5/1.2+.05),'no steps before or after the walk');
  const gaps=steps.slice(1).map((e,i)=>e.t-steps[i].t);
  assert.ok(Math.max(...gaps)-Math.min(...gaps)<.12,'an even cadence');
});

test('a driving vehicle passes once, at its closest approach to the camera', () => {
  const sheet=buildCueSheet(build(),{library:{'truck-pass':{peak:1}}});
  const pass=sheet.events.filter(e=>e.sound==='truck-pass');
  assert.equal(pass.length,1);
  // The truck crosses x = 0 (nearest the camera) at 1 + 6 * 40/80 = 4 s; the clip peaks 1 s in.
  assert.ok(Math.abs(pass[0].t-3)<.1,`pass at ${pass[0].t}`);
});

test('opening a lid, ambience beds and background extras come from props and location', () => {
  const sheet=buildCueSheet(build());
  assert.ok(sheet.events.some(e=>e.sound==='box-open'&&Math.abs(e.t-5)<.1));
  assert.ok(sheet.loops.some(l=>l.sound==='amb'&&l.t0===0&&l.t1===8&&l.bed));
  assert.ok(sheet.events.filter(e=>e.sound==='dog').length>=1);
  // Pure: the same story gives the same sheet.
  assert.deepEqual(JSON.parse(JSON.stringify(buildCueSheet(build()))),JSON.parse(JSON.stringify(sheet)));
});
