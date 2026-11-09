import * as THREE from 'three';
import { fail } from '../scene/errors.js';
import { VISUAL_LIMITS } from './profiles.js';
/** Full authored receiver bounds drive shadow coverage, independent of camera. */
export function reviewRegion(world){
 const box=new THREE.Box3();
 for(const [id,layout] of world.layouts){
  if(world.objects.get(id).type==='weather.snowfall'||!layout.envelope)continue;
  const local=new THREE.Box3(new THREE.Vector3(...layout.envelope.min),new THREE.Vector3(...layout.envelope.max));
  box.union(local.applyMatrix4(world.matrices.get(id)));
 }
 if(box.isEmpty())box.set(new THREE.Vector3(-1,0,-1),new THREE.Vector3(1,1,1));
 const radius=box.getSize(new THREE.Vector3()).length()*.5+2;
 if(radius*2>VISUAL_LIMITS.shadowSpan)fail('UNSUPPORTED_COVERAGE','/visual/rendering','Authored receiver region exceeds the supported 1024-meter shadow diameter');
 return {box,center:box.getCenter(new THREE.Vector3()),radius};
}
export function buildVisualEnvironment(effective,world,root,own){
 const {lighting:l,sky:s,atmosphere:a}=effective;
 root.background=new THREE.Color(s.horizon);root.fog=new THREE.FogExp2(a.fogColor,a.fogDensity);
 root.add(new THREE.HemisphereLight(l.hemisphereSky,l.hemisphereGround,l.hemisphereIntensity));
 root.add(new THREE.AmbientLight(l.ambientColor,l.ambientIntensity));
 const region=reviewRegion(world),daylight=own(new THREE.DirectionalLight(l.directionalColor,l.directionalIntensity));
 daylight.target.position.copy(region.center);root.add(daylight,daylight.target);
 daylight.position.copy(region.center).add(new THREE.Vector3(...l.direction).normalize().multiplyScalar(region.radius*2));
 daylight.castShadow=effective.rendering.shadows;daylight.shadow.mapSize.set(VISUAL_LIMITS.shadowSize,VISUAL_LIMITS.shadowSize);
 Object.assign(daylight.shadow.camera,{left:-region.radius,right:region.radius,top:region.radius,bottom:-region.radius,near:1,far:region.radius*4});
 daylight.shadow.camera.updateProjectionMatrix();daylight.shadow.normalBias=region.radius*2/VISUAL_LIMITS.shadowSize*.35;daylight.shadow.bias=-.00015;daylight.shadow.radius=3;
 const sky=new THREE.Mesh(own(new THREE.SphereGeometry(1,24,16)),own(new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uHorizon:{value:new THREE.Color(s.horizon)},uZenith:{value:new THREE.Color(s.zenith)}},vertexShader:'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vDirection;uniform vec3 uHorizon,uZenith;
void main(){float h=smoothstep(-.03,.8,normalize(vDirection).y);gl_FragColor=vec4(mix(uHorizon,uZenith,h),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})));
 root.add(sky);return {sky,shadow:{region:{min:region.box.min.toArray(),max:region.box.max.toArray()},diameter:region.radius*2,mapSize:VISUAL_LIMITS.shadowSize,worldMetersPerTexel:region.radius*2/VISUAL_LIMITS.shadowSize,shadowMaps:daylight.castShadow?1:0}};
}
