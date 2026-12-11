import * as THREE from 'three';

/**
 * Time-of-day light rig for story locations.
 *
 * A preset describes the hour: sun direction, colour and intensity, sky fill, ground bounce,
 * haze, sky dome colours, exposure and a mild grade for the post chain. Locations name a default
 * preset; a story may override it with `story.light = {preset, ...overrides}`.
 *
 * Warmth comes from the lights, not from a colour filter over the frame: the grade stays near neutral.
 */
export const LIGHT_PRESETS=Object.freeze({
 // Current flat daylight, kept for comparison.
 midday:Object.freeze({
  sun:{elevation:52,azimuth:50,color:'#fff0d8',intensity:2.7},
  sky:{color:'#d8e9ff',ground:'#b4a58c',intensity:1.35},
  haze:{color:'#c9dcec',density:.0065},
  dome:{top:'#5d9de0',horizon:'#d7e7f5',glow:'#fff6e0',glowSize:0},
  environment:0,
  exposure:1.05,
  post:{saturation:1.06,contrast:1.04},
 }),
 // Indoors after dark: the "sun" is the ceiling panels straight above, a cool even fill from the room.
 'office-night':Object.freeze({
  sun:{elevation:72,azimuth:30,color:'#fff4e6',intensity:1.9},
  sky:{color:'#e6ecf5',ground:'#6f6a62',intensity:1.25},
  haze:{color:'#1b2130',density:.002},
  dome:{top:'#10141d',horizon:'#1b2130',glow:'#1b2130',glowSize:0},
  environment:.25,
  exposure:1.0,
  post:{saturation:1.04,contrast:1.06},
 }),
 // A room at night: cold moonlight through the window is the "sun", a faint blue fill; screens and lamps
 // in the set bring the rest.
 'room-night':Object.freeze({
  sun:{elevation:24,azimuth:200,color:'#8fa8d8',intensity:1.5},
  sky:{color:'#3a4870',ground:'#1a1612',intensity:.5},
  haze:{color:'#0b0f18',density:.002},
  dome:{top:'#05070d',horizon:'#0d1424',glow:'#0d1424',glowSize:0},
  environment:0,
  exposure:1.0,
  post:{saturation:1.0,contrast:1.06},
 }),
 // The same room at first light: low pink-grey dawn through the window, a little more fill.
 'room-dawn':Object.freeze({
  sun:{elevation:10,azimuth:200,color:'#f0c0a0',intensity:2.8},
  sky:{color:'#8f9cc0',ground:'#4a3e34',intensity:1.0},
  haze:{color:'#3a3a48',density:.002},
  dome:{top:'#4a5a80',horizon:'#d8a890',glow:'#ffd0a0',glowSize:.1},
  environment:0,
  exposure:1.0,
  post:{saturation:1.0,contrast:1.05},
 }),
 // Indoors on a clear morning: warm low sun through the windows, soft daylight fill.
 'office-morning':Object.freeze({
  sun:{elevation:22,azimuth:70,color:'#ffe0b0',intensity:3.2},
  sky:{color:'#d0dcef',ground:'#8a7a66',intensity:1.0},
  haze:{color:'#d8d0c0',density:.002},
  dome:{top:'#7aa8e0',horizon:'#e8e4da',glow:'#fff0d0',glowSize:.12},
  environment:.2,
  exposure:1.0,
  post:{saturation:1.04,contrast:1.05},
 }),
 // Game presets keep the sun on the +Z side, where side views look from, so street fronts are lit.
 // An online world drawn in the colours of an old home computer: deep blue night with lamp pools.
 'game-night':Object.freeze({
  sun:{elevation:38,azimuth:230,color:'#8f9cff',intensity:2.6},
  sky:{color:'#5868c8',ground:'#303858',intensity:1.6},
  haze:{color:'#1a2250',density:.01},
  dome:{top:'#0a0c2a',horizon:'#28307a',glow:'#5060c0',glowSize:.06},
  environment:0,
  exposure:1.2,
  post:{saturation:1.15,contrast:1.08},
 }),
 // The same world at sunset: low orange sun, pink and violet sky, everything bright and saturated.
 'game-dusk':Object.freeze({
  sun:{elevation:16,azimuth:290,color:'#ffb070',intensity:3.4},
  sky:{color:'#a890e0',ground:'#6a5040',intensity:1.4},
  haze:{color:'#e09080',density:.006},
  dome:{top:'#3a4ab0',horizon:'#ff9070',glow:'#ffd080',glowSize:.25},
  environment:.2,
  exposure:1.05,
  post:{saturation:1.2,contrast:1.06},
 }),
 // The same world at sunrise: violet sky, orange horizon, long shadows.
 'game-dawn':Object.freeze({
  sun:{elevation:12,azimuth:240,color:'#ffb080',intensity:3.0},
  sky:{color:'#a090d0',ground:'#605060',intensity:1.4},
  haze:{color:'#c07a80',density:.01},
  dome:{top:'#3a3a90',horizon:'#ff9a70',glow:'#ffd080',glowSize:.22},
  environment:0,
  exposure:1.0,
  post:{saturation:1.15,contrast:1.06},
 }),
 // Full day: saturated blue sky, hard bright sun, strong colours.
 'game-day':Object.freeze({
  sun:{elevation:48,azimuth:250,color:'#fff4dc',intensity:3.0},
  sky:{color:'#9cc4ff',ground:'#6a7a4a',intensity:1.3},
  haze:{color:'#a8c8f0',density:.008},
  dome:{top:'#2a6ae0',horizon:'#b8d8ff',glow:'#fff8e0',glowSize:.1},
  environment:.3,
  exposure:1.0,
  post:{saturation:1.18,contrast:1.06},
 }),
 // California sunset down a long east-west street: the sun a hand above the far end (-X), orange
 // horizon under a violet top, long warm light along the road, dusty orange haze.
 'california-sunset':Object.freeze({
  sun:{elevation:6.6,azimuth:180,color:'#ff9a52',intensity:3.6},
  sky:{color:'#9a86c8',ground:'#5a4434',intensity:1.15},
  haze:{color:'#e69a68',density:.0075},
  dome:{top:'#3b3a8a',horizon:'#ff8a3c',glow:'#ffd27a',glowSize:.42},
  environment:.35,
  exposure:1.05,
  post:{saturation:1.18,contrast:1.06},
 }),
 // The same street after sundown: a thin band of afterglow at the far end of the road under a night
 // sky, a cool violet fill and a light haze, so the photo textures still read. Lit signs, windows
 // and lamps carry the street (the boulevard's `dusk` option); no bloom, glows are geometry.
 'california-dusk':Object.freeze({
  sun:{elevation:3,azimuth:180,color:'#ff8a7a',intensity:.7},
  sky:{color:'#7078c8',ground:'#5c4a66',intensity:3.2},
  haze:{color:'#2c1c44',density:.0042},
  dome:{top:'#05061a',horizon:'#e8643a',mid:'#3a1a52',midAt:.03,glow:'#ff9a5a',glowSize:.16,curve:.45},
  environment:.15,
  exposure:1.0,
  post:{saturation:1.05,contrast:1.12,bloomStrength:0,vignette:.3,grain:.03},
 }),
 // A Midwest summer afternoon over a city interstate: a high sun from the west behind east-bound traffic,
 // a pale humid sky, and a thin haze that still lets the downtown towers and the Arch read kilometres away.
 'interstate-summer':Object.freeze({
  sun:{elevation:50,azimuth:200,color:'#fff0da',intensity:3.1},
  sky:{color:'#c8dbf2',ground:'#9a9480',intensity:1.4},
  haze:{color:'#d4dde6',density:.00042},
  dome:{top:'#4f8ed8',horizon:'#dde8f2',glow:'#fff6e4',glowSize:.06},
  environment:.25,
  exposure:1.02,
  post:{saturation:1.08,contrast:1.05},
 }),
 // Victorian mallee at midday in summer: a hard white sun almost overhead, a deep blue sky, red sand
 // bouncing warm light up into the shade, thin haze only towards the horizon.
 'outback-noon':Object.freeze({
  sun:{elevation:66,azimuth:60,color:'#fff4e0',intensity:3.4},
  sky:{color:'#b8cfee',ground:'#b2705a',intensity:1.35},
  haze:{color:'#d6dbe0',density:.0018},
  dome:{top:'#2f6fd2',horizon:'#cfdbe6',glow:'#fffaf0',glowSize:.04},
  environment:.2,
  exposure:1.0,
  post:{saturation:1.06,contrast:1.07},
 }),
 // The same country an hour after sunrise: low gold sun from -X, long shadows, a pale warm horizon.
 'outback-morning':Object.freeze({
  sun:{elevation:13,azimuth:180,color:'#ffd49c',intensity:3.3},
  sky:{color:'#a6bad6',ground:'#8a5a44',intensity:1.15},
  haze:{color:'#e6cfb6',density:.0024},
  dome:{top:'#4d7cc4',horizon:'#f0d2ac',glow:'#ffe0b0',glowSize:.22},
  environment:.2,
  exposure:1.0,
  post:{saturation:1.05,contrast:1.06},
 }),
 // Sunset at the +X end of the road: the sun on the horizon, orange sky under violet, red sand glowing.
 'outback-sunset':Object.freeze({
  sun:{elevation:4.5,azimuth:0,color:'#ff8c46',intensity:3.5},
  sky:{color:'#8a80b8',ground:'#6a3a2a',intensity:1.1},
  haze:{color:'#d8966a',density:.0032},
  dome:{top:'#33357e',horizon:'#ff8640',glow:'#ffc070',glowSize:.4},
  environment:.25,
  exposure:1.05,
  post:{saturation:1.15,contrast:1.06},
 }),
 // Night in the scrub: cold moonlight from high up, a deep blue sky fill so the sand and the car still
 // read, black horizon. Stars are the `stars` prop.
 'outback-night':Object.freeze({
  sun:{elevation:42,azimuth:120,color:'#8ea4dc',intensity:1.1},
  sky:{color:'#34407a',ground:'#1c1612',intensity:.75},
  haze:{color:'#070a14',density:.0022},
  dome:{top:'#020309',horizon:'#0e1630',glow:'#0e1630',glowSize:0},
  environment:0,
  exposure:1.1,
  post:{saturation:1.0,contrast:1.08},
 }),
 // Low warm sun from the south-west across the street, cool sky fill, warm grey haze down the street.
 'late-afternoon':Object.freeze({
  sun:{elevation:27,azimuth:125,color:'#ffd3a3',intensity:3.3},
  sky:{color:'#b4c7df',ground:'#8c8378',intensity:1.45},
  haze:{color:'#d9cbb8',density:.0115},
  dome:{top:'#6f9fd6',horizon:'#e6d6c1',glow:'#ffd9a8',glowSize:.18},
  environment:.6,
  exposure:1.0,
  post:{saturation:1.02,contrast:1.05},
 }),
});

/** Merge a preset with overrides (one level deep), without touching the preset. */
export function resolveLight(preset='midday',overrides={}){
 const base=LIGHT_PRESETS[preset];
 if(!base)throw new Error(`Unknown light preset "${preset}"`);
 const out={preset};
 for(const key of new Set([...Object.keys(base),...Object.keys(overrides??{})])){
  if(key==='preset')continue;
  const a=base[key],b=overrides?.[key];
  out[key]=a&&typeof a==='object'&&!Array.isArray(a)?{...a,...(b??{})}:(b??a);
 }
 return out;
}

/** Unit vector pointing from the scene toward the sun. Azimuth is measured from +X toward -Z. */
export function sunDirection({elevation,azimuth}){
 const e=THREE.MathUtils.degToRad(elevation),a=THREE.MathUtils.degToRad(azimuth);
 return new THREE.Vector3(Math.cos(e)*Math.cos(a),Math.sin(e),-Math.cos(e)*Math.sin(a)).normalize();
}

const SHADOW_MAP=4096,SHADOW_REACH=160;

/**
 * Create or update the light rig of a scene. `renderer` may be null (Node, contact checks); then the
 * environment map and exposure are skipped. Returns the rig: lights, resolved settings, post
 * settings for PostChain, and `fit(camera, distance)` which fits the sun's shadow frustum to a shot.
 */
export function applyLight(scene,renderer,preset,overrides){
 const s=resolveLight(preset,overrides);
 let rig=scene.userData.lightRig;
 if(!rig){
  const sun=new THREE.DirectionalLight();sun.name='sun';sun.castShadow=true;
  sun.shadow.mapSize.set(SHADOW_MAP,SHADOW_MAP);
  Object.assign(sun.shadow.camera,{near:.5,far:SHADOW_REACH*2});
  const hemi=new THREE.HemisphereLight();hemi.name='sky fill';
  const dome=skyDome();
  scene.add(sun,sun.target,hemi,dome);
  rig=scene.userData.lightRig={sun,hemi,dome,envFor:null,envTarget:null};
 }
 const {sun,hemi,dome}=rig;
 rig.settings=s;rig.direction=sunDirection(s.sun);
 sun.color.set(s.sun.color);sun.intensity=s.sun.intensity;
 hemi.color.set(s.sky.color);hemi.groundColor.set(s.sky.ground);hemi.intensity=s.sky.intensity;
 if(scene.fog?.isFogExp2){scene.fog.color.set(s.haze.color);scene.fog.density=s.haze.density;}
 else scene.fog=new THREE.FogExp2(s.haze.color,s.haze.density);
 scene.background=new THREE.Color(s.dome.horizon);
 const u=dome.material.uniforms;
 u.top.value.set(s.dome.top);u.horizon.value.set(s.dome.horizon);u.glow.value.set(s.dome.glow);u.glowSize.value=s.dome.glowSize;u.curve.value=s.dome.curve??.55;u.midAt.value=s.dome.midAt??0;if(s.dome.mid)u.mid.value.set(s.dome.mid);u.sun.value.copy(rig.direction);
 rig.post={...s.post};rig.exposure=s.exposure;
 if(renderer){
  renderer.toneMappingExposure=s.exposure;
  // Image-based fill from the same sky, so clearcoat, glass and metal reflect something.
  const key=JSON.stringify([s.dome,s.sun.elevation,s.sun.azimuth]);
  if(s.environment>0&&rig.envFor!==key){
   rig.envTarget?.dispose();
   rig.envTarget=environmentFromSky(renderer,dome);rig.envFor=key;
  }
  scene.environment=s.environment>0?rig.envTarget.texture:null;
  scene.environmentIntensity=s.environment;
 }
 rig.fit=(camera,distance)=>fitShadow(rig,camera,distance);
 if(!rig.fitted)fitShadow(rig,null);
 return rig;
}

const _dir=new THREE.Vector3(),_center=new THREE.Vector3(),_m=new THREE.Matrix4(),_inv=new THREE.Matrix4();
/**
 * Fit the sun's orthographic shadow camera to the part of the world a shot shows: the camera's view
 * frustum from its near plane to a depth that grows with the look distance. Wide shots get a wide
 * frustum, close-ups a tight one, so contact shadows stay sharp up close. The centre is snapped to the
 * shadow-map texel grid in light space so moving cameras do not make shadow edges crawl. A pure
 * function of the camera, so seeking gives the same shadows as playing.
 */
export function fitShadow(rig,camera,distance){
 const {sun}=rig,dir=rig.direction;let radius;
 if(!camera){_center.set(0,0,4);radius=34;}
 else{
  camera.updateMatrixWorld();
  const d=Math.max(1,distance??10),depth=THREE.MathUtils.clamp(d*2.4,6,90);
  const tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov??50)/2),tanX=tanY*(camera.aspect??1);
  camera.getWorldDirection(_dir);
  // Bounding sphere of the frustum slice [0, depth]: centre on the view axis.
  const half=depth/2,cornerFar=Math.hypot(tanX*depth,tanY*depth);
  const along=Math.min(depth,half+(cornerFar*cornerFar)/(2*depth));
  _center.copy(camera.position).addScaledVector(_dir,along);
  radius=Math.max(Math.hypot(depth-along,cornerFar),along,2.5);
  radius=Math.min(radius,60);
 }
 // Snap the centre in light space to whole texels.
 const texel=radius*2/SHADOW_MAP;
 _m.lookAt(dir,new THREE.Vector3(),Math.abs(dir.y)>.99?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0));
 _inv.copy(_m).invert();
 _center.applyMatrix4(_inv);_center.x=Math.round(_center.x/texel)*texel;_center.y=Math.round(_center.y/texel)*texel;_center.applyMatrix4(_m);
 const cam=sun.shadow.camera;
 if(cam.right!==radius){Object.assign(cam,{left:-radius,right:radius,top:radius,bottom:-radius});cam.updateProjectionMatrix();}
 sun.target.position.copy(_center);sun.position.copy(_center).addScaledVector(dir,SHADOW_REACH);
 sun.target.updateMatrixWorld();sun.updateMatrixWorld();
 // Bias in world units grows with the texel size.
 sun.shadow.bias=-.0002;sun.shadow.normalBias=texel*1.6;
 rig.fitted={center:_center.clone(),radius};
 return rig.fitted;
}

function skyDome(){
 const geometry=new THREE.SphereGeometry(400,32,16);
 const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color()},horizon:{value:new THREE.Color()},glow:{value:new THREE.Color()},glowSize:{value:0},curve:{value:.55},mid:{value:new THREE.Color()},midAt:{value:0},sun:{value:new THREE.Vector3(0,1,0)}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,horizon,glow,sun,mid;uniform float glowSize,curve,midAt;varying vec3 vP;
   void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);vec3 c=midAt>0.?(h<midAt?mix(horizon,mid,h/midAt):mix(mid,top,pow((h-midAt)/(1.-midAt),curve))):mix(horizon,top,pow(h,curve));
    float g=glowSize>0.?pow(max(dot(d,sun),0.),1./max(glowSize*.12,.001)):0.;c=mix(c,glow,clamp(g,0.,1.)*.85);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`});
 const mesh=new THREE.Mesh(geometry,material);mesh.userData.sky=true;mesh.renderOrder=-1;mesh.frustumCulled=false;return mesh;
}

/** Prefiltered environment map rendered from the sky dome alone. */
function environmentFromSky(renderer,dome){
 const envScene=new THREE.Scene(),copy=new THREE.Mesh(dome.geometry,dome.material);
 envScene.add(copy);
 // A warm ground plane below the horizon, so reflections are not lit from underneath by sky.
 const ground=new THREE.Mesh(new THREE.CircleGeometry(300,24),new THREE.MeshBasicMaterial({color:'#6d6359'}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-2;envScene.add(ground);
 const pmrem=new THREE.PMREMGenerator(renderer);
 const target=pmrem.fromScene(envScene,.02,.1,1000);
 pmrem.dispose();ground.geometry.dispose();ground.material.dispose();
 return target;
}
