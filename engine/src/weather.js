import * as THREE from 'three';
import { fail } from './engine/scene/errors.js';


export function createWeather(scene,renderer,camera,{random,range,own,exclusions=[],visual=null,initialObserver=null}) {
  const count=32000, geometry=own(new THREE.BufferGeometry());
  const position=new Float32Array(count*3),seeds=new Float32Array(count*4),layers=new Float32Array(count);
  for(let i=0;i<count;i++){
    position.set([range(-85,85),range(-3,77),range(-95,95)],i*3);
    layers[i]=i<6000?1:0;
    seeds.set([range(.6,1.4),random()*6.283,range(.065,.18),random()],i*4);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,4));geometry.setAttribute('aNearLayer',new THREE.BufferAttribute(layers,1));
  const uniforms={uTime:{value:0},uCamera:{value:new THREE.Vector3()},uHeight:{value:globalThis.innerHeight??800},uRatio:{value:renderer.getPixelRatio()}};
  const appearance=visual?.weather;
  let pointSizeRange=null;
  if(appearance){
    const gl=renderer.getContext?.();pointSizeRange=gl?Array.from(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)):[1,1024];
    const requestedMax=19*appearance.size*renderer.getPixelRatio();
    if(pointSizeRange[0]>renderer.getPixelRatio())fail('UNSUPPORTED_CAPABILITY','/visual/weather/size','Hardware minimum exceeds the one-CSS-pixel snowfall floor');
    if(requestedMax>pointSizeRange[1])fail('UNSUPPORTED_CAPABILITY','/visual/weather/size',`Requested point size ${requestedMax} exceeds hardware limit ${pointSizeRange[1]}`);
    Object.assign(uniforms,{uTint:{value:new THREE.Color(appearance.tint)},uOpacity:{value:appearance.opacity},uSize:{value:appearance.size},uSoftness:{value:new THREE.Vector2(appearance.nearSoftness,appearance.farSoftness)},uFade:{value:new THREE.Vector2(appearance.fadeStart,appearance.fadeEnd)}});
  }
  // Particle positions and wrapping live in the owner's local coordinate space.
  // The owner matrix stays fixed within a generation; edits rebuild this inverse.
  scene.updateWorldMatrix(true,false);
  const worldToWeather=scene.matrixWorld.clone().invert(),localCamera=new THREE.Vector3();
  function syncCamera(observer=camera){
    localCamera.copy(observer.position).applyMatrix4(worldToWeather);
    if(!localCamera.toArray().every(n=>Number.isFinite(Math.fround(n))))fail('INVALID_PARAMS','/weather/camera','Observer position exceeds the weather-local GPU coordinate range');
    uniforms.uCamera.value.copy(localCamera);
  }
  syncCamera(initialObserver??camera);
  exclusions.forEach((room,i)=>{uniforms[`uRoom${i}`]={value:room.worldMatrix.clone().invert()};});
  const material=own(new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 aSeed;attribute float aNearLayer;
      uniform float uTime,uHeight,uRatio;
      uniform vec3 uCamera;
      ${appearance?'uniform float uSize,uOpacity;uniform vec2 uFade;':''}
      ${exclusions.map((_,i)=>`uniform mat4 uRoom${i};`).join('\n')}
      varying float vAlpha,vNear,vSeed;
      void main(){
        vec3 p=position;
        float wind=uTime*.37 + sin(uTime*.34+aSeed.y+p.y*.12)*.65;
        p.x=uCamera.x + mod(p.x+wind-uCamera.x+85.,170.)-85.;
        p.z=uCamera.z + mod(p.z+sin(uTime*.24+aSeed.y)*.4-uCamera.z+95.,190.)-95.;
        p.y=mod(p.y+3.-uTime*(.9+aSeed.x*1.5),80.)-3.;
        if(aNearLayer > .5){
          p.x=uCamera.x+mod(position.x+wind-uCamera.x+20.,40.)-20.;
          p.z=uCamera.z+mod(position.z+sin(uTime*.24+aSeed.y)*.4-uCamera.z+20.,40.)-20.;
          p.y=uCamera.y+mod(position.y-uCamera.y-uTime*(.9+aSeed.x*1.5)+23.,46.)-23.;
        }
        // Snow occupies the outdoor volume, leaving the physical viewing room clear.
        bool inRoom = false;
        ${exclusions.map(({exclusion:e},i)=>`vec3 room${i}=(uRoom${i}*modelMatrix*vec4(p,1.)).xyz;
        inRoom = inRoom || (room${i}.x > ${e.min[0].toFixed(8)} && room${i}.x < ${e.max[0].toFixed(8)} && room${i}.y > ${e.min[1].toFixed(8)} && room${i}.y < ${e.max[1].toFixed(8)} && room${i}.z > ${e.min[2].toFixed(8)}+(${e.anchor.toFixed(8)}-room${i}.x)*${e.slope.toFixed(8)} && room${i}.z < ${e.max[2].toFixed(8)});`).join('\n')}
        vec4 view=modelViewMatrix*vec4(p,1.);
        float distance=-view.z;
        gl_Position=projectionMatrix*view;
        gl_PointSize=${appearance?'clamp(aSeed.z*uSize*uHeight*uRatio*projectionMatrix[1][1]*.5/max(distance,.5),uRatio,19.*uSize*uRatio)':'clamp(aSeed.z*uHeight*uRatio/max(distance,.5),.8,19.*uRatio)'};
        vNear=1.-smoothstep(2.,19.,distance);
        vAlpha=mix(.38,.86,aSeed.w)*(1.-smoothstep(${appearance?'uFade.x,uFade.y':'85.,155.'},distance))*smoothstep(-.1,.7,p.y)${appearance?'*uOpacity':''};
        if(inRoom||distance<.35)vAlpha=0.;
        vSeed=aSeed.y;
      }`,
    fragmentShader:`
      varying float vAlpha,vNear,vSeed;
      ${appearance?'uniform vec3 uTint;uniform vec2 uSoftness;':''}
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float a=vSeed; uv=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;
        uv.x*=1.16;uv.y*=.94;
        float angle=atan(uv.y,uv.x);
        float radius=length(uv)*(1.+.045*sin(angle*5.+vSeed)+.035*cos(angle*3.));
        float alpha=(1.-smoothstep(${appearance?'mix(uSoftness.y,uSoftness.x,vNear)':'mix(.17,.035,vNear)'},.49,radius))*vAlpha;
        if(alpha<.01)discard;
        gl_FragColor=${appearance?'vec4(uTint,alpha)':'vec4(.84,.9,.94,alpha)'};
        ${appearance?'#include <tonemapping_fragment>\n#include <colorspace_fragment>':''}
      }`,
  }));
  const snow=new THREE.Points(geometry,material);snow.frustumCulled=false;scene.add(snow);
  return {count,uniforms,points:snow,pointSizeRange,minimumCssPixels:appearance?1:null,maximumCssPixels:appearance?19*appearance.size:null,strategy:appearance?'projection-scaled-point-sprites':'legacy-point-sprites',update(time){syncCamera();uniforms.uTime.value=time;},resize(){
    if(appearance&&(19*appearance.size*renderer.getPixelRatio()>pointSizeRange[1]||pointSizeRange[0]>renderer.getPixelRatio()))fail('UNSUPPORTED_CAPABILITY','/visual/weather/size','Resized point sprites exceed hardware limits');
    uniforms.uHeight.value=globalThis.innerHeight??800;uniforms.uRatio.value=renderer.getPixelRatio();}};
}
