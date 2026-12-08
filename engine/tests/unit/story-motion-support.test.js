import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld, createTimeline } from '../../src/story/build.js';
import { checkStory } from '../../src/story/check.js';

test('smoothed stance changes keep the final soles above the floor on repeated seeks',()=>{
 const scene=new THREE.Scene();
 const floor=new THREE.Mesh(new THREE.BoxGeometry(8,.1,8));floor.position.y=-.05;floor.userData.surface='floor';scene.add(floor);
 const story={duration:2,cast:{a:{}},props:{},camera:[{t:0,from:{p:[0,2,4],l:[0,1,0]}}],actions:{a:[{do:'place',p:[0,0],pose:'stand'},{at:.2,do:'pose',pose:'crouch',blend:.5},{at:1,do:'pose',pose:'stand',blend:.5}]}};
 const world=buildWorld(story,{location:{scene,anchors:{}}}),timeline=createTimeline(story,world);
 for(let pass=0;pass<2;pass++){
  const issues=checkStory(timeline,{step:1/30}).filter(i=>i.kind==='foot below surface');
  assert.deepEqual(issues,[]);
 }
});
