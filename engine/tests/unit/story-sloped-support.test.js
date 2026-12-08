import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SurfaceMap } from '../../src/story/surfaces.js';

test('a loading ramp supports feet at its local top plane rather than its box maximum',()=>{
 const ramp=new THREE.Mesh(new THREE.BoxGeometry(2,.04,1));
 ramp.rotation.z=Math.atan(.5);ramp.position.set(4,1,-2);ramp.userData.slope=true;ramp.updateMatrixWorld(true);
 const surfaces=new SurfaceMap();surfaces.addDynamic(ramp,'truck');surfaces.refresh();
 const left=surfaces.heightAt(3.5,-2).y,right=surfaces.heightAt(4.5,-2).y;
 assert.ok(Math.abs((right-left)-.5)<1e-8);
 assert.equal(surfaces.heightAt(4,-2,.5).support,null);
 assert.equal(surfaces.heightAt(4,-3).support,null);
 assert.equal(surfaces.heightAt(4,-2,Infinity,'truck').support,null);
});

test('a vertical surface cannot become a walkable ramp',()=>{
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(2,.04,1));mesh.rotation.z=Math.PI/2;mesh.userData.slope=true;mesh.updateMatrixWorld(true);
 const surfaces=new SurfaceMap();surfaces.addDynamic(mesh,'truck');surfaces.refresh();
 assert.equal(surfaces.heightAt(0,0).support,null);
});
