import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Default image treatment: soft bloom, vignette, film grain and a mild grade. */
export const postDefaults=Object.freeze({
 bloomStrength:.55,bloomRadius:.6,bloomThreshold:.82,
 vignette:.42,grain:.045,pixel:0,levels:0,palette:null,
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

// Optional low-resolution display look: big square pixels and fewer colour steps, for shots that
// stand for what an old screen shows. `pixel` is the pixel size in output pixels at 1920 px height;
// `palette` (up to 16 colours) snaps every pixel to the nearest colour of a fixed palette.
const PALETTE_SIZE=16;
const ScreenShader={
 uniforms:{tDiffuse:{value:null},uRes:{value:new THREE.Vector2(1,1)},uPixel:{value:0},uLevels:{value:0},uPal:{value:[...Array(PALETTE_SIZE)].map(()=>new THREE.Vector3())},uPalN:{value:0}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
  uniform sampler2D tDiffuse;uniform vec2 uRes;uniform float uPixel,uLevels,uPalN;uniform vec3 uPal[${PALETTE_SIZE}];varying vec2 vUv;
  void main(){
   vec4 c;
   // A big pixel takes the average of its cell (four taps), so fine texture does not turn into noise.
   if(uPixel>1.){vec2 cell=vec2(uPixel)/uRes,o=(floor(vUv/cell)+.5)*cell,q=cell*.25;
    c=(texture2D(tDiffuse,o+vec2(-q.x,-q.y))+texture2D(tDiffuse,o+vec2(q.x,-q.y))+texture2D(tDiffuse,o+vec2(-q.x,q.y))+texture2D(tDiffuse,o+vec2(q.x,q.y)))*.25;}
   else c=texture2D(tDiffuse,vUv);
   if(uLevels>1.)c.rgb=floor(c.rgb*(uLevels-1.)+.5)/(uLevels-1.);
   if(uPalN>0.){vec3 best=uPal[0];float d=1e9;for(int i=0;i<${PALETTE_SIZE};i++){if(float(i)>=uPalN)break;vec3 e=c.rgb-uPal[i];float k=dot(e*vec3(.3,.59,.11),e);if(k<d){d=k;best=uPal[i];}}c.rgb=best;}
   gl_FragColor=c;
  }`
};

/** Owns a post-processing chain bound to one renderer. Call render() instead of renderer.render(). */
export class PostChain {
 constructor(renderer,settings={}){
  this.renderer=renderer;this.composer=new EffectComposer(renderer);
  this.renderPass=new RenderPass(new THREE.Scene(),new THREE.PerspectiveCamera());
  this.bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.6,.85);
  this.finish=new ShaderPass(FinishShader);
  this.screen=new ShaderPass(ScreenShader);
  this.output=new OutputPass();
  this.composer.addPass(this.renderPass);this.composer.addPass(this.bloom);this.composer.addPass(this.output);this.composer.addPass(this.screen);this.composer.addPass(this.finish);
  this.configure(settings);this.resize();
 }
 configure(settings={}){
  const s=this.settings={...postDefaults,...settings};
  Object.assign(this.bloom,{strength:s.bloomStrength,radius:s.bloomRadius,threshold:s.bloomThreshold});this.bloom.enabled=s.bloomStrength>0;
  const u=this.finish.uniforms;u.uVignette.value=s.vignette;u.uGrain.value=s.grain;u.uLift.value.set(...s.lift);u.uGain.value.set(...s.gain);u.uSaturation.value=s.saturation;u.uContrast.value=s.contrast;
  const pal=(s.palette??[]).slice(0,PALETTE_SIZE);
  // The pass input is display-referred sRGB, so the palette is compared in sRGB too.
  const rgb={r:0,g:0,b:0};
  pal.forEach((hex,i)=>{new THREE.Color(hex).getRGB(rgb,THREE.SRGBColorSpace);this.screen.uniforms.uPal.value[i].set(rgb.r,rgb.g,rgb.b);});
  this.screen.uniforms.uPalN.value=pal.length;
  this.screen.enabled=s.pixel>1||s.levels>1||pal.length>0;this.screen.uniforms.uLevels.value=s.levels;this.resizeScreen();
 }
 resizeScreen(){
  const size=this.renderer.getSize(new THREE.Vector2()).multiplyScalar(this.renderer.getPixelRatio());
  this.screen.uniforms.uRes.value.copy(size);this.screen.uniforms.uPixel.value=(this.settings?.pixel??0)*size.y/1920;
 }
 resize(){
  const size=this.renderer.getSize(new THREE.Vector2());this.composer.setPixelRatio(this.renderer.getPixelRatio());this.composer.setSize(size.x,size.y);
  this.finish.uniforms.uAspect.value=size.x/Math.max(1,size.y);
  this.resizeScreen();
 }
 render(scene,camera,time=0){
  this.renderPass.scene=scene;this.renderPass.camera=camera;this.finish.uniforms.uTime.value=time;
  this.composer.render();
 }
 /** Free GPU resources while keeping the chain usable; the next render re-allocates them. */
 release(){this.composer.dispose();this.bloom.dispose();this.finish.dispose();this.screen.dispose();this.output.dispose();}
 dispose(){this.release();}
}
