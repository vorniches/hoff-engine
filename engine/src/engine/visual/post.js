import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Default image treatment: soft bloom, vignette, film grain and a mild grade. */
export const postDefaults=Object.freeze({
 bloomStrength:.55,bloomRadius:.6,bloomThreshold:.82,
 vignette:.42,grain:.045,
 lift:[0,0,0],gain:[1,1,1],saturation:1,contrast:1
});

// Applied after tone mapping and sRGB conversion, so values are display-referred.
const FinishShader={
 uniforms:{tDiffuse:{value:null},uTime:{value:0},uVignette:{value:.4},uGrain:{value:.04},uLift:{value:new THREE.Vector3()},uGain:{value:new THREE.Vector3(1,1,1)},uSaturation:{value:1},uContrast:{value:1},uAspect:{value:1}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
  uniform sampler2D tDiffuse;uniform float uTime,uVignette,uGrain,uSaturation,uContrast,uAspect;uniform vec3 uLift,uGain;varying vec2 vUv;
  float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
  void main(){
   vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;
   col=uLift+col*(uGain-uLift);
   float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,uSaturation);
   col=(col-.5)*uContrast+.5;
   vec2 d=(vUv-.5)*vec2(uAspect>1.?1.:uAspect,uAspect>1.?1./uAspect:1.)*1.6;
   float v=smoothstep(1.25,.25,length(d));col*=mix(1.-uVignette,1.,v);
   float n=hash(vUv*1024.+fract(uTime*7.31)*91.7)-.5;col+=n*uGrain;
   gl_FragColor=vec4(clamp(col,0.,1.),c.a);
  }`
};

/** Owns a post-processing chain bound to one renderer. Call render() instead of renderer.render(). */
export class PostChain {
 constructor(renderer,settings={}){
  this.renderer=renderer;this.composer=new EffectComposer(renderer);
  this.renderPass=new RenderPass(new THREE.Scene(),new THREE.PerspectiveCamera());
  this.bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.6,.85);
  this.finish=new ShaderPass(FinishShader);
  this.output=new OutputPass();
  this.composer.addPass(this.renderPass);this.composer.addPass(this.bloom);this.composer.addPass(this.output);this.composer.addPass(this.finish);
  this.configure(settings);this.resize();
 }
 configure(settings={}){
  const s=this.settings={...postDefaults,...settings};
  Object.assign(this.bloom,{strength:s.bloomStrength,radius:s.bloomRadius,threshold:s.bloomThreshold});this.bloom.enabled=s.bloomStrength>0;
  const u=this.finish.uniforms;u.uVignette.value=s.vignette;u.uGrain.value=s.grain;u.uLift.value.set(...s.lift);u.uGain.value.set(...s.gain);u.uSaturation.value=s.saturation;u.uContrast.value=s.contrast;
 }
 resize(){
  const size=this.renderer.getSize(new THREE.Vector2());this.composer.setPixelRatio(this.renderer.getPixelRatio());this.composer.setSize(size.x,size.y);
  this.finish.uniforms.uAspect.value=size.x/Math.max(1,size.y);
 }
 render(scene,camera,time=0){
  this.renderPass.scene=scene;this.renderPass.camera=camera;this.finish.uniforms.uTime.value=time;
  this.composer.render();
 }
 /** Free GPU resources while keeping the chain usable; the next render re-allocates them. */
 release(){this.composer.dispose();this.bloom.dispose();this.finish.dispose();this.output.dispose();}
 dispose(){this.release();}
}
