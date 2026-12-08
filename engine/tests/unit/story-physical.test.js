import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh } from 'three';
import { defineKind, meshShape, surfaceGrips } from '../../src/story/physical.js';
import { PROP_KINDS, LOCATIONS } from '../../src/story/build.js';

const build=()=>{const root=new Group();root.add(new Mesh(new BoxGeometry(.04,.04,.08)));return {root};};
test('registration requires roles, geometry, and the operations of each role',()=>{
 for(const def of [undefined,{}, {roles:['unknown']},{roles:['barrier']},
  ...['carryable','container','door'].map(role=>({roles:[role],solid:meshShape}))]){
  assert.throws(()=>defineKind('invalid',build,def));
 }
 assert.throws(()=>defineKind('empty',()=>({root:new Group()}),{roles:['fixed'],solid:meshShape})(),/empty physical shape/);
 assert.throws(()=>defineKind('no pads',build,{roles:['carryable'],solid:meshShape,grips:()=>({})})(),/no grip/);
 assert.throws(()=>defineKind('no opening',build,{roles:['container'],solid:meshShape,interior:()=>({})})(),/opening/);
 assert.throws(()=>defineKind('no leaf',build,{roles:['door'],solid:meshShape,passage:()=>({})})(),/leaf/);
 for(const make of Object.values({...PROP_KINDS,...LOCATIONS}))assert.ok(make.definition.roles.length);
});

test('grasp surfaces come from the sized solid instead of its origin',()=>{
 const prop=build(),section={handle:{at:[.5,.5,.5],axis:[1,0,0],forward:[0,0,-1]}};
 const grip=surfaceGrips(prop,section).handle;
 assert.ok(Math.abs(grip.thumb[0]+.02)<1e-8);
 assert.ok(Math.abs(grip.finger[0]-.02)<1e-8);
});

test('door shape follows its leaf around its actual pivot',()=>{
 const door=PROP_KINDS.hingedDoor({width:1,height:2});
 const leaf=door.physical.passage.leaf;
 door.update({open:0});const closed=leaf.quaternion.clone();
 door.update({open:1});assert.ok(leaf.quaternion.angleTo(closed)>1);
 assert.ok(door.physical.solid.some(part=>part.node.parent===leaf));
 assert.equal(door.physical.passage.portal.max.x,1);
});
