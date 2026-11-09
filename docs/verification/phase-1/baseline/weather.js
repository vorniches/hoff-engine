import * as THREE from 'three';
import { random, range, getRandomState } from './procedural.js';

export function createWeather(scene,renderer,camera) {
  globalThis.migrationWeatherSeed=getRandomState();
  const count=32000, geometry=new THREE.BufferGeometry();
  const position=new Float32Array(count*3),seeds=new Float32Array(count*4),layers=new Float32Array(count);
  for(let i=0;i<count;i++){
    position.set([range(-85,85),range(-3,77),range(-95,95)],i*3);
    layers[i]=i<6000?1:0;
    seeds.set([range(.6,1.4),random()*6.283,range(.065,.18),random()],i*4);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,4));geometry.setAttribute('aNearLayer',new THREE.BufferAttribute(layers,1));
  const uniforms={uTime:{value:0},uCamera:{value:camera.position},uHeight:{value:innerHeight},uRatio:{value:renderer.getPixelRatio()}};
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 aSeed;attribute float aNearLayer;
      uniform float uTime,uHeight,uRatio;
      uniform vec3 uCamera;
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
        bool inRoom = p.x > -5.5 && p.x < 1.5 && p.y > 19.35 && p.y < 24. && p.z > 39.8+(1.35-p.x)*.245 && p.z < 45.2;
        vec4 view=modelViewMatrix*vec4(p,1.);
        float distance=-view.z;
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(aSeed.z*uHeight*uRatio/max(distance,.5),.8,19.*uRatio);
        vNear=1.-smoothstep(2.,19.,distance);
        vAlpha=mix(.38,.86,aSeed.w)*(1.-smoothstep(85.,155.,distance))*smoothstep(-.1,.7,p.y);
        if(inRoom||distance<.35)vAlpha=0.;
        vSeed=aSeed.y;
      }`,
    fragmentShader:`
      varying float vAlpha,vNear,vSeed;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float a=vSeed; uv=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;
        uv.x*=1.16;uv.y*=.94;
        float angle=atan(uv.y,uv.x);
        float radius=length(uv)*(1.+.045*sin(angle*5.+vSeed)+.035*cos(angle*3.));
        float alpha=(1.-smoothstep(mix(.17,.035,vNear),.49,radius))*vAlpha;
        if(alpha<.01)discard;
        gl_FragColor=vec4(.84,.9,.94,alpha);
      }`,
  });
  const snow=new THREE.Points(geometry,material);snow.frustumCulled=false;scene.add(snow);
  return {count,update(time){uniforms.uTime.value=time;},resize(){uniforms.uHeight.value=innerHeight;uniforms.uRatio.value=renderer.getPixelRatio();}};
}
