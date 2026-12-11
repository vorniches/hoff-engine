import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
import {createActor} from '../../src/actors/index.js';
import {DirectWalker} from '../../src/story/direct-walk.js';
import {meshShape} from '../../src/story/physical.js';
import {SurfaceMap} from '../../src/story/surfaces.js';

function fixture(obstacle=false){
 const scene=new Scene(),floor=new Mesh(new BoxGeometry(10,.1,10),new MeshBasicMaterial());
 floor.position.y=-.05;floor.userData.surface='floor';scene.add(floor);
 if(obstacle){const box=new Mesh(new BoxGeometry(1,1,1),new MeshBasicMaterial());box.position.set(0,.5,1.5);scene.add(box);}
 const surfaces=new SurfaceMap();surfaces.addStatic(scene);
 const actor=createActor({id:'person'});scene.add(actor.root);
 const world={actors:{person:actor},props:{},location:{physical:{solid:meshShape({root:scene,exclude:[]}).filter(p=>{let n=p.node;while(n){if(n===actor.root)return false;n=n.parent;}return true;})}},surfaces};
 return {actor,walker:new DirectWalker(world,'person')};
}

test('direct walking normalizes diagonals and stops when input is released',()=>{
 const straight=fixture(),diagonal=fixture();
 straight.walker.update({x:1,z:0},.05);diagonal.walker.update({x:1,z:1},.05);
 assert.ok(Math.abs(straight.actor.root.position.length()-diagonal.actor.root.position.length())<1e-9);
 const before=diagonal.actor.root.position.clone();
 assert.equal(diagonal.walker.update({x:0,z:0},.05).moving,false);
 assert.deepEqual(diagonal.actor.root.position.toArray(),before.toArray());
 straight.actor.dispose();diagonal.actor.dispose();
});

test('direct walking cannot cross furniture or the supported floor edge',()=>{
 const {actor,walker}=fixture(true);
 for(let i=0;i<60;i++)walker.update({x:0,z:1},.05);
 assert.ok(actor.root.position.z>0&&actor.root.position.z<1);
 for(let i=0;i<150;i++)walker.update({x:-1,z:0},.05);
 assert.ok(actor.root.position.x>=-5);
 actor.dispose();
});
