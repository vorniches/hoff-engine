import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, BoxGeometry, Matrix4, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three';
import { createActor } from '../../src/actors/index.js';
import { createTimeline } from '../../src/story/build.js';
import { DirectInteractions } from '../../src/story/direct-interactions.js';
import { DirectWalker, LIVE_CAMERA } from '../../src/story/direct-walk.js';
import { MOUTH_GESTURE_DURATION } from '../../src/story/mouth-gesture.js';
import { SurfaceMap } from '../../src/story/surfaces.js';

const attachment={to:'person',socket:'handR',by:'grip',orient:true};

function fixture(){
 const scene=new Scene(),material=new MeshBasicMaterial();
 const floor=new Mesh(new BoxGeometry(10,.1,10),material);
 floor.position.y=-.05;floor.userData.surface='floor';scene.add(floor);
 const surfaces=new SurfaceMap();surfaces.addStatic(scene);
 const person=createActor({id:'person'});
 const root=new Mesh(new BoxGeometry(.06,.03,.20),material);
 root.position.set(0,.8,.5);scene.add(person.root,root);
 const item={
  root,localBounds:new Box3(new Vector3(-.03,-.015,-.10),new Vector3(.03,.015,.10)),
  sockets:{grip:[0,0,.08],bite:[0,0,-.08]},physical:{solid:[],roles:['carryable']},
 };
 return {scene,actors:{person},props:{item},location:{},surfaces};
}

function authored(world,{attach=attachment,raise=true}={}){
 return createTimeline({
  duration:MOUTH_GESTURE_DURATION,camera:LIVE_CAMERA,
  actions:{
   person:[{do:'place',p:[0,0,0],pose:'holdR'},...(raise?[{do:'raiseToMouth',item:'item'}]:[])],
   item:[{do:'place',p:[0,.8,.5],attach}],
  },
 },world);
}

function equalMatrix(actual,expected){
 for(const [i,value] of actual.elements.entries())assert.ok(Math.abs(value-expected.elements[i])<1e-8);
}

test('the live gesture and the authored action pose the same arm and keep the grip on seeks',()=>{
 const stage=fixture(),live=fixture(),baseline=fixture();
 const timeline=authored(stage);
 const rest=authored(baseline,{raise:false});
 const walker=new DirectWalker(live,'person'),controls=new DirectInteractions(live,'person',walker,[]);
 controls.held={item:'item',actor:'person',side:'R',attach:attachment};
 walker.refresh(new Map([['item',controls.held]]));
 assert.equal(controls.raise(),true);
 assert.equal(controls.clip.duration,MOUTH_GESTURE_DURATION);
 timeline.evaluate(0);
 const person=stage.actors.person,hand=person.arms.R.hand,item=stage.props.item.root;
 const start=hand.matrixWorld.clone();
 const grip=hand.matrixWorld.clone().invert().multiply(item.matrixWorld);
 let travelled=0;
 for(const t of [.72,0,.25,1.1,.72,MOUTH_GESTURE_DURATION]){
  timeline.evaluate(t);controls.clip.draw(t);rest.evaluate(t);
  equalMatrix(hand.matrixWorld,live.actors.person.arms.R.hand.matrixWorld);
  equalMatrix(item.matrixWorld,live.props.item.root.matrixWorld);
  equalMatrix(person.head.matrixWorld,baseline.actors.person.head.matrixWorld);
  equalMatrix(new Matrix4().copy(hand.matrixWorld).invert().multiply(item.matrixWorld),grip);
  travelled=Math.max(travelled,new Vector3().setFromMatrixPosition(start).distanceTo(hand.getWorldPosition(new Vector3())));
 }
 assert.ok(travelled>.25);
 equalMatrix(hand.matrixWorld,baseline.actors.person.arms.R.hand.matrixWorld);
});

test('raiseToMouth requires the actor to hold the item',()=>{
 const timeline=authored(fixture(),{attach:null});
 assert.throws(()=>timeline.evaluate(.25),/must hold "item" in a hand/);
});

test('a live pickup keeps its story attachment through walking and a mouth gesture',()=>{
 const world=fixture(),walker=new DirectWalker(world,'person');
 const controls=new DirectInteractions(world,'person',walker,[{kind:'take',item:'item',grip:'grip',at:[0,.5],range:.6}]);
 const direction=new Vector3(),arm=world.actors.person.arms.R,item=world.props.item.root;
 const grip=()=>arm.hand.matrixWorld.clone().invert().multiply(item.matrixWorld);
 const finishClip=()=>{
  for(let i=0;controls.clip&&i<60;i++)controls.update(direction,.05);
  assert.equal(controls.clip,null);
 };
 assert.equal(controls.interact(),true);
 finishClip();
 const initialGrip=grip();
 direction.x=1;controls.update(direction,.05);direction.x=0;
 equalMatrix(grip(),initialGrip);
 assert.equal(controls.raise(),true);
 finishClip();
 equalMatrix(grip(),initialGrip);
});
