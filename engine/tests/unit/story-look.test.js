import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LIGHT_PRESETS, applyLight, fitShadow, resolveLight, sunDirection } from '../../src/story/look/light.js';
import { SURFACE_KINDS, streakAlpha, surface } from '../../src/story/look/materials.js';
import { createUsStreet } from '../../src/story/locations/us-street.js';
import { staticSolids } from '../../src/story/contacts.js';

test('light presets resolve with overrides and reject unknown names', () => {
  const late=resolveLight('late-afternoon',{sun:{intensity:5},exposure:.9});
  assert.equal(late.sun.intensity,5);
  assert.equal(late.sun.elevation,LIGHT_PRESETS['late-afternoon'].sun.elevation,'untouched keys keep the preset value');
  assert.equal(late.exposure,.9);
  assert.equal(LIGHT_PRESETS['late-afternoon'].sun.intensity!==5,true,'the preset itself is not modified');
  assert.throws(()=>resolveLight('dusk'),/Unknown light preset/);
});

test('the late-afternoon sun is low and warm; midday is high', () => {
  const late=sunDirection(LIGHT_PRESETS['late-afternoon'].sun),noon=sunDirection(LIGHT_PRESETS.midday.sun);
  assert.ok(Math.abs(late.length()-1)<1e-9);
  const elevation=THREE.MathUtils.radToDeg(Math.asin(late.y));
  assert.ok(elevation>=20&&elevation<=30,`elevation ${elevation}`);
  assert.ok(noon.y>late.y);
  const sun=new THREE.Color(LIGHT_PRESETS['late-afternoon'].sun.color),sky=new THREE.Color(LIGHT_PRESETS['late-afternoon'].sky.color);
  assert.ok(sun.r>sun.b,'warm sun');assert.ok(sky.b>sky.r,'cool sky fill');
});

test('applyLight builds one rig and switching presets updates it in place', () => {
  const scene=new THREE.Scene();
  const a=applyLight(scene,null,'late-afternoon');
  const count=scene.children.length;
  assert.ok(a.sun.isDirectionalLight&&a.sun.castShadow);
  assert.ok(a.hemi.isHemisphereLight);
  assert.ok(scene.fog.isFogExp2);
  const lateFog=scene.fog.density,lateSun=a.sun.color.clone();
  const b=applyLight(scene,null,'midday');
  assert.equal(b,a,'same rig object');
  assert.equal(scene.children.length,count,'no duplicate lights');
  assert.notEqual(scene.fog.density,lateFog);
  assert.ok(!b.sun.color.equals(lateSun));
  assert.equal(b.post.saturation,LIGHT_PRESETS.midday.post.saturation);
});

test('the shadow frustum follows the shot: tight for close-ups, wide for street views, same for the same camera', () => {
  const scene=new THREE.Scene(),rig=applyLight(scene,null,'late-afternoon');
  const camera=new THREE.PerspectiveCamera(40,9/16,.05,900);
  camera.position.set(.7,1.6,6.2);camera.lookAt(-.3,1.6,7.5);
  const close=fitShadow(rig,camera,1.6).radius;
  camera.position.set(9.5,5.8,-3.2);camera.lookAt(0,1.3,6.4);
  const wide=fitShadow(rig,camera,14).radius;
  assert.ok(close<5,`close-up radius ${close}`);
  assert.ok(wide>3*close,`wide radius ${wide}`);
  const again=fitShadow(rig,camera,14);
  assert.equal(again.radius,wide);
  assert.ok(rig.sun.position.clone().sub(rig.sun.target.position).normalize().distanceTo(rig.direction)<1e-6,'light points along the sun direction');
});

test('every surface kind builds a cached material whose shader injection finds its anchors', () => {
  for(const kind of SURFACE_KINDS){
    const material=surface(kind,{seed:3});
    assert.ok(material.isMeshStandardMaterial,kind);
    assert.equal(surface(kind,{seed:3}),material,`${kind} is cached`);
    assert.notEqual(surface(kind,{seed:4}),material,`${kind} differs per seed`);
    const lib=material.isMeshPhysicalMaterial?THREE.ShaderLib.physical:THREE.ShaderLib.standard;
    const shader={vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:{}};
    material.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/vSW=sWp\.xyz/,kind);
    assert.match(shader.fragmentShader,/diffuseColor\.rgb\*=sCol/,kind);
    assert.ok(shader.uniforms.uBase&&shader.uniforms.uA,kind);
  }
  assert.ok(surface('car-paint').isMeshPhysicalMaterial);
  assert.ok(surface('aluminium').isMeshPhysicalMaterial);
  assert.throws(()=>surface('marble'),/Unknown surface kind/);
});

test('facade materials of different heights share one program and keep the grain in world units', () => {
  const low=surface('plaster',{color:'#e0c9a6',seed:1,bottom:.15,top:7.75}),tall=surface('plaster',{color:'#e0c9a6',seed:1,bottom:.15,top:10.85});
  assert.notEqual(low,tall);
  assert.equal(low.customProgramCacheKey(),tall.customProgramCacheKey());
  assert.equal(low.userData.surface.space,'world');
  const moving=surface('car-paint',{space:'object'});
  assert.ok('S_OBJECT' in moving.defines,'moving props pattern in object space');
});

test('streak alpha map is built without a DOM', () => {
  const texture=streakAlpha();
  assert.ok(texture.isDataTexture);
  const {data,width,height}=texture.image;
  const at=(x,y)=>data[(y*width+x)*4+1];
  let top=0,bottom=0;for(let x=0;x<width;x++){top+=at(x,height-2);bottom+=at(x,1);}
  assert.ok(top>bottom,'streaks are darkest under the sill and fade downward');
});

test('the street exposes window positions, hangs streaks under them, and tests tree crowns as spheres', () => {
  const location=createUsStreet();
  assert.equal(location.light,'late-afternoon');
  assert.ok(location.windows.length>50);
  const decals=[];location.scene.traverse(n=>{if(n.userData.streak)decals.push(n);});
  assert.ok(decals.length>10);
  for(const d of decals){
    const under=location.windows.some(w=>Math.abs(w.x-d.position.x)<.1&&Math.abs(w.z+w.dir*.004-d.position.z)<1e-6&&d.position.y+d.scale.y/2<=w.sill+1e-6);
    assert.ok(under,'each streak hangs from a real window sill');
  }
  const solids=staticSolids({scene:location.scene,actors:{},props:{}});
  const crowns=solids.filter(s=>s.round);
  assert.ok(crowns.length>=15,'icosahedron crown cores count as round');
  assert.ok(solids.every(s=>!s.name.includes('decal')));
});
