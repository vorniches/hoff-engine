import { assertStorySafety } from './safety.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PostChain } from '../engine/visual/post.js';
import { loadActorTextures } from '../actors/materials.js';
import { loadMonkeyTexture } from './monkey.js';
import { photoTexturesReady } from './look/photo.js';
import { soleWorld } from './actors.js';
import { checkStory } from './check.js';
import { LOCATIONS, PROP_KINDS, buildWorld, createTimeline, preciseBox } from './build.js';
import { applyLight } from './look/light.js';
import { createLabelView } from './look/labels.js';
import { buildCueSheet, createStoryAudio } from './sound.js';
import { decodeWav, encodeVideo, encodeWav, frameCount, renderStems, soundSample, soundingEntities, streamFrames, videoConfig } from './export.js';
import { fitWarp, identityWarp, warpBeats, warpSheet } from './warp.js';
import { listInputs, openInput } from './recorder.js';
import { fitWords, levelEnvelope, planVoice, selectTakes, takeSpans } from './voice.js';
import { scriptSubtitles, spoken } from './align.js';
import { SOUND_LIBRARY } from '../../assets/sounds/index.js';
import './story.css';

export { LOCATIONS, PROP_KINDS };

const MARKUP=`<div id="app">
 <div id="frame"><div id="viewport"></div><div id="overlay" aria-live="off"></div><div id="caption"></div><div id="prompter" hidden><p class="count"></p><p class="now"></p><p class="next"></p></div></div>
 <aside id="panel">
  <h1 id="title"></h1>
  <div class="row"><button id="play" type="button">Play</button><button id="restart" type="button">Restart</button><output id="clock">0.0 / 0.0</output></div>
  <input id="scrub" type="range" min="0" max="1000" value="0" step="1" aria-label="Timeline" />
  <div class="row toggles">
   <label><input id="captions" type="checkbox" /> Captions</label>
   <label><input id="freecam" type="checkbox" /> Free camera</label>
   <label><input id="loop" type="checkbox" /> Loop</label>
   <label><input id="sound" type="checkbox" checked /> Sound</label>
  </div>
  <section id="vo">
   <div class="row"><button id="mic" type="button">Connect microphone</button><select id="input" aria-label="Microphone" hidden></select></div>
   <div class="row" id="meter-row" hidden><meter id="meter" min="-60" max="0" low="-18" high="-6" optimum="-12" value="-60"></meter><output id="meter-db">–∞ dB</output></div>
   <div class="row"><button id="record-full" type="button">Record whole script</button><output id="record-status"></output></div>
   <div class="row toggles"><label><input id="voice" type="checkbox" checked /> Voice</label><label><input id="warp" type="checkbox" checked /> Picture follows voice</label></div>
   <output id="voice-status" class="hint"></output>
  </section>
  <ol id="beats"></ol>
  <section id="takes" hidden><h2>Recorded takes</h2><ol></ol></section>
  <p class="hint">Edit the text right in the beats. [Text in brackets] is a note for you: the prompter shows it, nobody reads it out. <output id="script-status"></output></p>
  <div class="row"><button id="check" type="button">Check contacts</button><output id="check-status"></output></div>
  <div class="row"><button id="export" type="button">Export</button><select id="fps" aria-label="Frame rate"><option value="30">30 fps</option><option value="60">60 fps</option></select><output id="export-status"></output></div>
  <ol id="issues"></ol>
  <p class="hint">Space play/pause, stop recording · ← → step 1s · , . step one frame · H clean frame · F fullscreen frame</p>
 </aside>
</div>
<p id="error" role="alert" hidden></p>`;

/**
 * Mount the 9:16 story player into the document body.
 * `load(id)` resolves a story module for the `?story=` URL parameter; `fallback` is the default id.
 * `output(id)` optionally gives the player a place to keep files for that story (exports, voice takes):
 * {save(path, blob), read(path) -> Response|null, list(dir) -> [name], url(path), remove?(path), transcribe?(path) -> words,
 *  frames?: {begin, frame, end}}. Without it, exports download and recording is unavailable.
 * `script(id)` optionally keeps edited beat texts: {save([{id, vo}])}. Without it, edits last until reload.
 */
export function mountStoryPlayer({load,fallback,output,script}){
 document.body.insertAdjacentHTML('beforeend',MARKUP);
 const errorBox=document.querySelector('#error');
 const fail=error=>{errorBox.hidden=false;errorBox.textContent=error.stack??String(error);console.error(error);};
 return start({load,fallback,output,script}).catch(fail);
}

const $=s=>document.querySelector(s);
const params=new URLSearchParams(location.search);

/** Default output size (a 9:16 short); a story may set its own `size: {width, height}` (a channel banner). */
export const EXPORT_SIZE=Object.freeze({width:1080,height:1920});

async function start({load,fallback,output:outputFor,script:scriptFor}){
 const id=params.get('story')??fallback;
 const story=await load(id);
 if(!story)throw new Error(`Unknown story "${id}"`);
 const output=outputFor?.(id)??null,scriptStore=scriptFor?.(id)??null;
 const exportSize=Object.freeze({...EXPORT_SIZE,...(story.size??{})});
 document.title=`${story.title} – Hoff Story Player`;$('#title').textContent=story.title;
 if(Object.keys(story.cast).length)await loadActorTextures();
 if(Object.values(story.props??{}).some(p=>p.kind==='monkey'))await loadMonkeyTexture();
 const world=buildWorld(story),{scene,surfaces}=world;
 // Classes for the label view (`labels` on a look cue): people, vehicles, and any story prop with a `label`.
 const VEHICLE_LABELS={car:'car',sedan:'car',suv:'car',truck:'truck',deliveryVan:'truck'};
 for(const a of Object.values(world.actors))a.root.userData.label='person';
 for(const [pid,spec] of Object.entries(story.props??{})){const l=spec.label??VEHICLE_LABELS[spec.kind]??(spec.options?.model==='npr'||spec.options?.model==='llv'?'truck':null);if(l&&world.props[pid])world.props[pid].root.userData.label=l;}
 const labelView=createLabelView(scene);
 await photoTexturesReady();
 const timeline=createTimeline(story,world);
 // Sound follows the world: the cue sheet is derived once from the whole story (story time), then
 // moved to output time through the warp and played in sync.
 const cues=buildCueSheet(timeline,{library:SOUND_LIBRARY});

 // Renderer sized to the frame, whose aspect follows the output size.
 const frame=$('#frame'),viewport=$('#viewport');
 frame.style.aspectRatio=`${exportSize.width} / ${exportSize.height}`;
 // A wide frame (a banner, a screensaver) fits the window beside the panel, or the whole window clean.
 // Clean, it fills the whole window whatever its shape: the camera keeps its vertical field of view and
 // shows more or less of the sides, so a screensaver never has empty bars.
 const fitFrame=()=>{
  if(exportSize.width<=exportSize.height)return;const a=exportSize.width/exportSize.height,clean=document.body.classList.contains('clean');
  if(clean){frame.style.aspectRatio='auto';frame.style.width='100vw';frame.style.height='100vh';return;}
  frame.style.aspectRatio=`${exportSize.width} / ${exportSize.height}`;frame.style.height='auto';frame.style.width=`min(calc(100vw - 470px), calc((100vh - 36px) * ${a}))`;
 };
 fitFrame();new MutationObserver(fitFrame).observe(document.body,{attributes:true,attributeFilter:['class']});
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 viewport.append(renderer.domElement);
 // The light rig sets exposure and the environment; the story's own exposure and post settings override it.
 const light=applyLight(scene,renderer,world.lightPreset,world.lightOverrides);
 if(story.exposure!==undefined&&story.light?.exposure===undefined)renderer.toneMappingExposure=story.exposure;
 const camera=new THREE.PerspectiveCamera(40,exportSize.width/exportSize.height,.05,900);
 // Orthographic shots (`ortho` in a shot: frame height in metres) render through this one.
 const flatCamera=new THREE.OrthographicCamera(-1,1,1,-1,.05,900);
 const post=new PostChain(renderer,{...light.post,...(story.post??{})});
 /**
  * Several sets in one world (`story.sets`): only the set the camera is in keeps its lamps on. Three.js
  * shades every pixel with every visible light, however far, so lamps of the other sets would cost in
  * every frame without showing. The sun's shadow map follows the set's size. Shaders for each set's
  * lights are compiled once up front, so cutting between sets does not stall.
  */
 const sets=Object.entries(world.location.sets??{});
 const setLamps=[];scene.traverse(n=>{if(n.isPointLight||n.isSpotLight)setLamps.push(n);});
 const _lp=new THREE.Vector3();
 const setAt=p=>{let best=null,d=Infinity;for(const [name,s] of sets){const k=Math.hypot(p.x-s.at[0],p.z-s.at[1]);if(k<d){d=k;best=name;}}return best;};
 let litSet=null;
 function setLights(p,{shadow=true}={}){
  if(!sets.length)return;const name=setAt(p);
  if(name!==litSet){litSet=name;for(const l of setLamps)l.visible=setAt(l.getWorldPosition(_lp))===name;}
  // A monitor's feed borrows another set's lamps for a moment; the shadow map stays the frame's own.
  if(!shadow)return;
  const size=world.location.sets[name].shadowMap??4096,sun=light.sun;
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;}
 }
 if(sets.length){
  timeline.evaluate(0);
  for(const [,s] of sets){camera.position.set(s.at[0],1.5,s.at[1]+3);camera.lookAt(s.at[0],1,s.at[1]);camera.updateMatrixWorld();setLights(camera.position);renderer.compile(scene,camera);}
 }
 const controls=new OrbitControls(camera,renderer.domElement);controls.enabled=false;controls.enableDamping=true;
 let exporting=false,frameDirty=true;
 function resize(){if(exporting)return;const r=frame.getBoundingClientRect();renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();post.resize();frameDirty=true;}
 new ResizeObserver(resize).observe(frame);resize();

 // Voice and warp. `t` is output time; the timeline evaluates story time `warp.toStory(t)`.
 let warp=identityWarp(story.duration),warpReport=null,plan=null,voiceLibrary={},voiceEvents=[];
 let sheet=cues,beats=story.beats.map(b=>({...b}));
 const library=()=>({...SOUND_LIBRARY,...voiceLibrary});
 let audio=null;
 function rebuildSound(){
  const ctx=audio?.ctx;audio?.dispose({keepContext:true});
  const useVoice=$('#voice').checked&&!recording;
  sheet=warpSheet(cues,warp);
  const full={events:[...sheet.events,...(useVoice?voiceEvents:[])].sort((a,b)=>a.t-b.t),loops:sheet.loops};
  audio=createStoryAudio(full,library(),{world,context:ctx,speech:useVoice?speechSpans():[]});
  if(recording)audio?.duck(RECORD_DUCK_DB);
  if(audio&&!$('#sound').checked)audio.setEnabled(false);
  last=null;
 }
 /**
  * Where the voice speaks, in output time, for ducking the rest under it: the planned words when the picture
  * follows the voice (pauses between sentences let the scene breathe), otherwise the clips where they play.
  */
 function speechSpans(){
  if(!plan)return [];
  const raw=plan.voice&&!warp.identity&&plan.words?.length?plan.words.map(w=>[w.start,w.end]):voiceEvents.map((e,k)=>[e.t,e.t+plan.clips[k].to-plan.clips[k].from]);
  raw.sort((a,b)=>a[0]-b[0]);const out=[];
  for(const [a,b] of raw){const l=out.at(-1);if(l&&a-l[1]<.5)l[1]=Math.max(l[1],b);else out.push([a,b]);}
  return out;
 }
 /**
  * Use a voice plan: voice clips become sound events, the picture follows the voice if enabled.
  * The playhead stays on the same story moment; with `focus` (a beat id) it goes to that beat's start
  * if it was inside that beat, so a changed take is heard from its first word.
  */
 function applyPlan(next,{focus=null}={}){
  const keep=warp.toStory(t),fb=focus&&beats.find(b=>b.id===focus),inFocus=Boolean(fb&&t>=fb.t&&t<fb.end);
  plan=next;voiceLibrary={};voiceEvents=[];
  if(plan&&output){
   for(const [k,c] of plan.clips.entries()){const name=`voice:${k}`;voiceLibrary[name]={url:output.url(c.file),gain:1/1.4,start:c.from,duration:c.to-c.from,fade:.015};voiceEvents.push({t:c.at,sound:name,gain:1,stem:'voice'});}
  }
  // Takes are recorded against the story itself, so the picture never follows the voice while recording.
  const follow=Boolean(plan?.voice)&&$('#warp').checked&&!recording;
  if(follow){const fit=fitWarp(story.beats,plan.voice);warp=fit.warp;warpReport=fit.report;}
  else{warp=identityWarp(story.duration);warpReport=null;}
  // Plan times are output times of the voice layout; without the warp each clip plays where it was recorded.
  if(!follow)voiceEvents=voiceEvents.map((e,k)=>({...e,t:plan.clips[k].story??e.t}));
  beats=warpBeats(story.beats,warp);
  t=inFocus?beats.find(b=>b.id===focus).t:Math.min(warp.toOutput(keep),warp.duration);
  updateBeats();rebuildSound();
 }

 // Overlay elements are created once and driven by time.
 const overlayRoot=$('#overlay');
 const overlays=(story.overlays??[]).map(o=>{const el=document.createElement('div');el.className=`ov ${o.at??'center'}`;el.innerHTML=o.html;el.style.opacity=0;overlayRoot.append(el);return {...o,el,timed:[...el.querySelectorAll('[data-at]')]};});
 const caption=$('#caption');let activeBeat=null;
 // Beats are the script: each one shows its text (editable), its takes and the take in use.
 const beatList=$('#beats'),beatEls=new Map();
 const autosize=el=>{el.style.height='auto';el.style.height=`${el.scrollHeight+2}px`;};
 story.beats.forEach((b,i)=>{
  const li=document.createElement('li');li.className='beat';
  li.innerHTML=`<div class="head"><span class="time"></span><span class="state"></span><button class="rec" type="button">Record</button></div><textarea rows="2" spellcheck="true"></textarea><div class="takes"></div>`;
  const el={li,time:li.querySelector('.time'),state:li.querySelector('.state'),rec:li.querySelector('.rec'),text:li.querySelector('textarea'),takes:li.querySelector('.takes')};
  el.text.value=b.vo??'';el.text.setAttribute('aria-label',`Voice-over of beat ${i+1}`);
  el.text.addEventListener('input',()=>{autosize(el.text);editText(b.id,el.text.value);});
  el.rec.hidden=!output;
  el.rec.addEventListener('click',()=>recording?stopRecording():startRecording('beat',b.id));
  li.addEventListener('click',e=>{if(!e.target.closest('textarea,button'))seek(beats[i].t);});
  beatList.append(li);beatEls.set(b.id,el);
 });
 requestAnimationFrame(()=>{for(const el of beatEls.values())autosize(el.text);});
 new ResizeObserver(()=>{for(const el of beatEls.values())autosize(el.text);}).observe(beatList);

 let t=Number(params.get('t')??0),playing=params.get('autoplay')==='1',last=performance.now();
 const scrub=$('#scrub'),clock=$('#clock'),playButton=$('#play');
 const duration=()=>warp.duration;
 function seek(value){t=Math.min(duration(),Math.max(0,value));}
 function setPlaying(v){if(v){audio?.resume();if(listening){listening.audio.pause();listening=null;renderTakes();}}playing=v;playButton.textContent=playing?'Pause':'Play';if(playing&&t>=duration())t=0;last=null;}
 playButton.addEventListener('click',()=>setPlaying(!playing));
 $('#restart').addEventListener('click',()=>{seek(0);setPlaying(true);});
 scrub.addEventListener('input',()=>{seek(scrub.value/1000*duration());});
 $('#captions').addEventListener('change',e=>document.body.classList.toggle('nocaptions',!e.target.checked));
 // Captions are off by default; the voice-over carries the words.
 const captionsOn=params.get('captions')==='1';$('#captions').checked=captionsOn;document.body.classList.toggle('nocaptions',!captionsOn);
 $('#freecam').addEventListener('change',e=>{controls.enabled=e.target.checked;frameDirty=true;if(controls.enabled){const c=timeline.cameraAt(warp.toStory(t));controls.target.copy(c.l);}});
 if(params.get('clean')==='1')document.body.classList.add('clean');
 if(params.get('loop')==='1')$('#loop').checked=true;
 addEventListener('keydown',e=>{
  if(e.target.closest('select,textarea,input[type=text]'))return;
  if(e.target.closest('input[type=checkbox],input[type=radio],button')&&e.code==='Space'){e.preventDefault();}
  if(e.code==='Space'){e.preventDefault();if(recording)stopRecording();else setPlaying(!playing);}
  if(e.code==='ArrowRight')seek(t+1);if(e.code==='ArrowLeft')seek(t-1);
  if(e.code==='Period')seek(t+1/30);if(e.code==='Comma')seek(t-1/30);
  if(e.code==='KeyH'){document.body.classList.toggle('clean');}
  if(e.code==='KeyF'){if(document.fullscreenElement)document.exitFullscreen();else frame.requestFullscreen?.();}
 });

 function updateOverlays(st){
  const r=frame.getBoundingClientRect();
  for(const o of overlays){
   const local=st-o.t,on=local>=0&&local<=o.dur;
   if(!on){o.el.style.opacity=0;o.el.style.visibility='hidden';continue;}
   o.el.style.visibility='visible';
   const fin=Math.min(1,local/.22),fout=Math.min(1,(o.dur-local)/.22),a=Math.min(fin,fout);
   const pop=o.enter==='slide'?`translateY(${(1-easeOut(fin))*8}cqw)`:`scale(${.82+.18*easeBack(fin)})`;
   o.el.style.opacity=a;o.el.style.setProperty('--p',String(Math.min(1,local/o.dur)));o.el.style.setProperty('--local',String(local));
   for(const el of o.timed){el.style.visibility=local>=Number(el.dataset.at)?'visible':'hidden';}
   o.update?.(o.el,local,o);
   if(o.at==='anchor'){
    const pos=timeline.entityPosition(o.anchor.id,st).clone();pos.y+=o.anchor.y??2.2;pos.project(camera);
    const behind=pos.z>1;o.el.style.left=`${(pos.x*.5+.5)*r.width}px`;o.el.style.top=`${(-pos.y*.5+.5)*r.height}px`;o.el.style.transform=`translate(-50%,-100%) ${pop}`;if(behind)o.el.style.opacity=0;
   }else o.el.style.transform=(o.at==='center'?'translateY(-50%) ':'')+pop;
  }
  const beat=beats.find(b=>t>=b.t&&t<b.end);
  caption.textContent=beat?.caption??spoken(beat?.vo);
  if(beat?.id!==activeBeat){
   activeBeat=beat?.id;
   for(const [bid,el] of beatEls)el.li.classList.toggle('active',bid===activeBeat);
   // Keep the beat being played in view, unless its text is being edited.
   if(playing&&!recording&&beat&&!document.activeElement?.closest?.('#beats'))beatEls.get(beat.id)?.li.scrollIntoView({block:'nearest'});
  }
  updatePrompter(beat);
 }

 /**
  * Draw output time `time` into the renderer's canvas: evaluate the story through the warp, place the
  * shot camera, fit shadows, post-process. Grain and every other effect take this time, never the clock.
  */
 function drawAt(time,cam=null){
  const st=warp.toStory(time);
  const shot=cam??timeline.evaluate(st);if(cam)timeline.evaluate(st);
  applyLook(st);
  camera.position.copy(shot.p);camera.lookAt(shot.l);if(camera.fov!==shot.fov){camera.fov=shot.fov;camera.updateProjectionMatrix();}
  let view=camera;
  if(shot.ortho){
   const h=shot.ortho/2,w=h*camera.aspect;
   if(flatCamera.top!==h||flatCamera.right!==w){Object.assign(flatCamera,{left:-w,right:w,top:h,bottom:-h});flatCamera.updateProjectionMatrix();}
   flatCamera.position.copy(shot.p);flatCamera.lookAt(shot.l);view=flatCamera;
  }
  renderFeeds(view);
  setLights(view.position);
  light.fit(view,shot.p.distanceTo(shot.l));
  post.render(scene,view,time);
  return st;
 }
 /**
  * `story.looks`: [{t, light:{preset, ...overrides}, post:{...}, labels}] in story time (`labels`: true or a
  * palette draws the label image, see look/labels.js). From each cue on, its light
  * preset and post settings hold until the next cue, so a story that cuts between sets gives each shot
  * the light of its place. Without looks the story keeps its single light.
  */
 const looks=[...(story.looks??[])].sort((a,b)=>a.t-b.t);let lookAt=-1;
 function applyLook(st){
  if(!looks.length)return;
  let i=0;while(i<looks.length-1&&looks[i+1].t<=st)i++;
  if(i===lookAt)return;lookAt=i;
  const cue=looks[i],{preset,...overrides}=cue.light??{};
  // The label view is lifted before the light changes the sky and fog, and laid on again after.
  labelView.set(null);
  applyLight(scene,renderer,preset??world.lightPreset,preset?overrides:world.lightOverrides);
  labelView.set(cue.labels??null);
  post.configure({...light.post,...(story.post??{}),...(cue.post??{})});
  renderer.toneMappingExposure=cue.exposure??light.exposure;
 }
 // Props that show a live picture of another part of the world (a monitor's feed) render it first.
 const feeds=Object.values(world.props).filter(p=>p.renderFeed);
 // A feed renders only while its screen is in the frame; it lights the set its own camera looks into.
 function renderFeeds(view){
  view.updateMatrixWorld();
  for(const p of feeds)if(p.root.visible)p.renderFeed(renderer,scene,(cam,d)=>light.fit(cam,d),{view,lightsAt:p=>setLights(p,{shadow:false})});
 }

 let clockSource=null;
 // Optional probe view for agents: overrides the shot camera without touching the story.
 let probe=null,drawnTime=null,drawnWarp=null;
 function frameLoop(now){
  requestAnimationFrame(frameLoop);
  if(exporting)return;
  // With sound on, time follows the audio clock, so dropped frames never pull picture and sound apart.
  const fromAudio=Boolean(audio&&audio.ctx.state==='running'&&($('#sound').checked||recording)),tick=fromAudio?audio.ctx.currentTime*1000:now;
  // Switching clocks (sound toggled, audio just started) restarts the delta instead of jumping.
  if(fromAudio!==clockSource){clockSource=fromAudio;last=null;}
  const dt=last===null?0:Math.min(fromAudio?.5:.1,Math.max(0,(tick-last)/1000));last=tick;
  if(playing){t+=dt;if(t>=duration()){if(recording)t=duration();else if($('#loop').checked)t=0;else{t=duration();setPlaying(false);}}}
  // Story time = context time + clockOffset. While recording it is taken once, on the first frame that rolls,
  // and then kept: the playhead stops at the end while the take may go on.
  if(fromAudio&&playing&&!recording?.synced){clockOffset=t-audio.ctx.currentTime;if(recording)recording.synced=true;}
  // A beat take stops by itself once its beat is over and the reader has gone quiet (or, at the latest,
  // STOP_AFTER s past the beat), so a line that runs long is never cut.
  if(recording?.synced&&!recording.stopping&&t>=recording.stopAt){
   const now=performance.now();recording.overAt??=now;
   if(now-Math.max(recording.overAt,recording.lastVoice)>=QUIET_STOP*1000||now-recording.overAt>=STOP_AFTER*1000){recording.stopping=true;stopRecording();}
  }
  const st=warp.toStory(t);
  if(frameDirty||drawnTime!==t||drawnWarp!==warp||controls.enabled){
   if(controls.enabled){timeline.evaluate(st);applyLook(st);controls.update();renderFeeds(camera);setLights(camera.position);light.fit(camera,camera.position.distanceTo(controls.target));post.render(scene,camera,t);}
   else drawAt(t,probe);
   frameDirty=false;drawnTime=t;drawnWarp=warp;
  }
  audio?.update(t,playing,camera);
  updateOverlays(st);
  if(recorder)updateMeter();
  if(document.activeElement!==scrub)scrub.value=String(Math.round(t/duration()*1000));
  clock.textContent=`${t.toFixed(1)} / ${duration().toFixed(1)}`;
 }
 for(const id of ['#record-status','#voice-status']){const el=$(id);new MutationObserver(()=>{el.title=el.textContent;}).observe(el,{childList:true,characterData:true,subtree:true});}
 const issueList=$('#issues'),checkStatus=$('#check-status');
 function runCheck(){
  const resume=playing,keep=t;setPlaying(false);
  const issues=checkStory(timeline);t=keep;
  issueList.replaceChildren(...issues.map(i=>{const li=document.createElement('li');li.textContent=`${i.t0.toFixed(2)}–${i.t1.toFixed(2)}s · ${i.entity}: ${i.kind} (${i.against}, ${i.amount} m)`;li.addEventListener('click',()=>seek(warp.toOutput(i.t0)));return li;}));
  checkStatus.textContent=issues.length?`${issues.length} issue${issues.length>1?'s':''}`:'no issues';
  if(resume)setPlaying(true);return issues;
 }
 $('#check').addEventListener('click',runCheck);
 $('#sound').addEventListener('change',e=>audio?.setEnabled(e.target.checked));
 $('#voice').addEventListener('change',()=>rebuildSound());
 $('#warp').addEventListener('change',()=>{applyPlan(plan);updateVoiceStatus();});

 // ---- Export -------------------------------------------------------------------------------------
 const exportStatus=$('#export-status');
 async function save(path,blob){
  if(output)return output.save(path,blob);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${id}-${path.replaceAll('/','-')}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 /** PNG of the frame at output time `time`, rendered at export size exactly as the export draws it. */
 async function frameAt(time,type='image/png'){
  exporting=true;const {width,height}=exportSize;
  renderer.setPixelRatio(1);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();post.resize();
  try{drawAt(time,probe);return renderer.domElement.toDataURL(type);}finally{exporting=false;resize();}
 }
 /**
  * Export picture and sound: `video.mp4` (H.264, exactly duration × fps frames), stems `fx.wav` and
  * `ambience.wav` (plus `voice.wav` with a voice plan), `cues.json` (what was scheduled) and `export.json`.
  */
 async function exportStory({fps=Number($('#fps').value)||30,video=true,sound=true,onProgress}={}){
  if(exporting)throw new Error('An export is already running');
  assertStorySafety(timeline);
  const resume=playing;setPlaying(false);
  const {width,height}=exportSize,count=frameCount(duration(),fps),ids=soundingEntities(sheet),track={fps,frames:[]};
  const started=performance.now(),report={story:id,fps,width,height,frames:count,duration:count/fps,warp:warpReport,voice:plan?{mode:plan.mode,coverage:plan.coverage}:null};
  const progress=(stage,i,n)=>{exportStatus.textContent=`${stage} ${i}/${n}`;onProgress?.({stage,i,n});};
  exporting=true;
  renderer.setPixelRatio(1);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();post.resize();
  try{
   const draw=i=>{drawAt(i/fps);track.frames[i]=soundSample(world,camera,ids);return renderer.domElement;};
   if(video){
    const config=await videoConfig(width,height,fps,fps>30?20e6:12e6);
    if(config){
     const {bytes,codec}=await encodeVideo({count,fps,width,height,draw,config,onProgress:(i,n)=>progress('video',i,n)});
     report.codec=codec;report.encoder='webcodecs';await save('video.mp4',new Blob([bytes],{type:'video/mp4'}));
    }else if(output?.frames){
     report.encoder='ffmpeg';report.ffmpeg=await streamFrames({count,fps,width,height,draw,sink:output.frames,onProgress:(i,n)=>progress('video',i,n)});
    }else throw new Error('No H.264 encoder: WebCodecs is missing and the host gives no frame sink');
   }else for(let i=0;i<count;i++){draw(i);if(i%30===0)progress('sampling',i,count);}
  }catch(error){if(resume)setPlaying(true);throw error;}finally{exporting=false;resize();}
  if(sound){
   progress('sound',0,1);
   const all={events:[...sheet.events,...voiceEvents].sort((a,b)=>a.t-b.t),loops:sheet.loops};
   const stems=['fx','ambience',...(voiceEvents.length?['voice']:[])];
   const {stems:buffers,scheduled}=await renderStems(all,library(),{duration:count/fps,track,stems});
   for(const [name,buf] of Object.entries(buffers))await save(`${name}.wav`,encodeWav(buf));
   const live=liveEvents();
   report.stems=stems;report.events={scheduled:scheduled.filter(e=>!e.loop).length,loops:scheduled.filter(e=>e.loop).length,live:live.length,match:sameEvents(scheduled.filter(e=>!e.loop&&e.stem!=='voice'),live)};
   await save('cues.json',new Blob([JSON.stringify({scheduled,live},null,1)],{type:'application/json'}));
  }
  report.seconds=+((performance.now()-started)/1000).toFixed(1);
  await save('export.json',new Blob([JSON.stringify(report,null,1)],{type:'application/json'}));
  exportStatus.textContent=`exported ${count} frames`;
  if(resume)setPlaying(true);
  return report;
 }
 /** The one-shot events the live player plays, in output time. */
 const liveEvents=()=>sheet.events.map(e=>({t:+e.t.toFixed(4),sound:e.sound,stem:e.stem??'fx',at:e.at??null,variant:e.variant??0}));
 const sameEvents=(a,b)=>a.length===b.length&&a.every((e,i)=>Math.abs(e.t-b[i].t)<1e-3&&e.sound===b[i].sound&&e.at===b[i].at);
 $('#export').addEventListener('click',()=>exportStory().catch(e=>{exportStatus.textContent=e.message;console.error(e);}));

 // ---- Voice ----------------------------------------------------------------------------------------
 // Takes live in the output folder: vo/<beat>.<n>.wav or vo/full.<n>.wav with a .json of metadata and, once
 // transcribed, .words.json. Each beat uses the take chosen for it in vo/selection.json, or its newest take.
 let takeList=[],selection={},voiceState={sources:[],spans:{}},transcribeJob=null;
 const words=new Map(),transcribing=new Set(),transcribeErrors=new Map(),envelopes=new Map();
 /** Level envelopes of the takes, so lines are cut where the sound is; read once per take. */
 async function loadEnvelopes(){
  const todo=takeList.filter(tk=>!envelopes.has(tk.file));if(!todo.length)return;
  await Promise.all(todo.map(async tk=>{try{const r=await output.read(tk.file);if(!r)return;const w=decodeWav(await r.arrayBuffer());envelopes.set(tk.file,levelEnvelope(w.channels[0],w.sampleRate));}catch(e){console.warn('envelope',tk.file,e);}}));
  if(!recording)refreshVoice();
 }
 /** Where a take is cut in the plan (take time): its first and last sample in use; manual trims marked. */
 function takeEdges(tk){
  const clips=plan?.clips.filter(c=>c.file===tk.file)??[];
  const from=clips.length?Math.min(...clips.map(c=>c.from)):tk.trim?.in??0,to=clips.length?Math.max(...clips.map(c=>c.to)):tk.trim?.out??tk.duration;
  return {from,to,manualIn:tk.trim?.in!==undefined,manualOut:tk.trim?.out!==undefined};
 }
 /** Move a take's start ('in') or end ('out') by `delta` seconds, or back to automatic with delta null. */
 async function trimTake(tk,edge,delta){
  const e=takeEdges(tk),trim={...tk.trim};
  if(delta===null)delete trim[edge];
  else{const v=(edge==='in'?e.from:e.to)+delta;trim[edge]=+Math.min(tk.duration,Math.max(0,v)).toFixed(3);}
  if(trim.in!==undefined&&trim.out!==undefined&&trim.out-trim.in<.1)return;
  tk.trim=Object.keys(trim).length?trim:undefined;
  await output.save(tk.file.replace(/\.wav$/,'.json'),new Blob([JSON.stringify(tk,null,1)],{type:'application/json'})).catch(err=>console.warn('trim',err));
  const bi=story.beats.findIndex((b,i)=>voiceState.sources[i]===tk&&(edge==='in'||!voiceState.sources.slice(i+1).includes(tk)));
  refreshVoice({focus:story.beats[bi]?.id});
  if(listening?.file===tk.file){listening.audio.pause();listening=null;listenTo(tk);}
 }
 const takeName=tk=>tk.mode==='full'?`full ${tk.n}`:`take ${tk.n}`;
 const wordsFile=file=>file.replace(/\.wav$/,'.words.json');
 const beatIndex=bid=>story.beats.findIndex(b=>b.id===bid);

 /** Recompute which take voices each beat and the plan from them; the playhead keeps its story moment. */
 function refreshVoice(opts){
  const spans={},fitted={};
  for(const tk of takeList)if(words.has(tk.file)){fitted[tk.file]=fitWords(words.get(tk.file),tk.duration);spans[tk.file]=takeSpans(tk,story.beats,fitted[tk.file]);}
  const sources=selectTakes(takeList,story.beats,selection,spans);
  voiceState={sources,spans};
  applyPlan(sources.some(Boolean)?planVoice(story.beats,sources,fitted,{envelopes:Object.fromEntries(envelopes)}):null,opts);
  updateVoiceStatus();
 }
 function updateVoiceStatus(){
  const n=story.beats.length,voiced=voiceState.sources.filter(Boolean).length,parts=[];
  if(!output)parts.push('Recording needs a host that keeps files');
  else if(!takeList.length)parts.push('No voice yet: record the whole script, or one beat with its Record button');
  else{
   parts.push(`${voiced} of ${n} beats voiced`);
   if(plan&&!plan.unaligned)parts.push(`${Math.round(plan.coverage*100)}% of the words heard`);
   if(transcribing.size)parts.push('transcribing, the picture follows the voice when done');
   else if(plan?.unaligned)parts.push(transcribeErrors.size?`could not transcribe (${[...transcribeErrors.values()][0]}); the voice plays where it was recorded`:'not transcribed yet');
  }
  $('#voice-status').textContent=parts.join(' · ');
 }
 /** Beat cards: time, state of the take in use, takes to choose from, Record button. */
 function updateBeats(){
  beats.forEach((b,i)=>{
   const el=beatEls.get(b.id);if(!el)return;
   el.time.textContent=`${i+1} · ${b.t.toFixed(1)}–${b.end.toFixed(1)} s`;
   const src=voiceState.sources[i];let state='none',label=!output?'':selection[b.id]===null?'silent: no take on this beat':'no take yet';
   if(src){
    const sp=voiceState.spans[src.file]?.[i];
    if(transcribing.has(src.file)){state='busy';label=`${takeName(src)} · transcribing`;}
    else if(!words.has(src.file)){state='busy';label=`${takeName(src)} · not transcribed`;}
    else if(!sp||!sp.matched){state='warn';label=`${takeName(src)} · its words do not match the text`;}
    else{state=sp.matched/sp.total>=.85?'ok':'warn';label=`${takeName(src)} · ${sp.matched} of ${sp.total} words`;}
    const w=warpReport?.[i];
    if(w?.fast){state='warn';label+=' · read faster than the picture can go';}
    else if(w?.hold>.05)label+=` · picture holds ${w.hold.toFixed(1)} s`;
   }
   el.li.dataset.state=state;el.state.textContent=label;
   // Takes that can voice this beat: its own takes and every whole-script take, oldest first.
   const options=takeList.filter(tk=>tk.mode==='full'||tk.beat===b.id).sort((x,y)=>x.recordedAt-y.recordedAt);
   el.takes.replaceChildren(...options.map(tk=>{
    const sp=voiceState.spans[tk.file]?.[i],on=tk===src,status=takeStatus(tk),chip=document.createElement('button');
    chip.type='button';chip.className=`chip${on?' on':''} ${status}`;
    chip.textContent=status==='done'?(sp?`${takeName(tk)} ${Math.round(sp.matched/sp.total*100)}%`:takeName(tk)):`${takeName(tk)} · ${STATUS_LABEL[status]}`;
    chip.title=`${tk.file}: ${status==='failed'?`could not transcribe (${transcribeErrors.get(tk.file)})`:STATUS_LABEL[status]??'transcribed'} · ${on?'in use, click to take it off this beat':'click to use it for this beat'}`;
    chip.setAttribute('aria-pressed',String(on));
    chip.addEventListener('click',()=>on?clearTake(b.id):selectTake(b.id,tk.file));
    // Every take has its cross: it deletes the take, and stops its transcription if it is queued or running.
    const x=document.createElement('button');x.type='button';x.className='chip-x';x.textContent='×';
    x.title='Delete this take (stops its transcription)';x.setAttribute('aria-label',`Delete take ${takeName(tk)} of beat ${i+1}`);
    x.addEventListener('click',()=>deleteTake(tk,{ask:false}));
    const group=document.createElement('span');group.className='chip-group';group.append(chip,x);return group;
   }));
  });
  renderTakes();
  updateRecordButtons();
 }
 // Transcription state of a take: queued, transcribing, failed or done.
 const STATUS_LABEL={queued:'queued',transcribing:'transcribing…',failed:'failed'};
 const takeStatus=tk=>transcribing.has(tk.file)?'transcribing':transcribeErrors.has(tk.file)?'failed':words.has(tk.file)?'done':'queued';
 // Every take on disk, with where it is used; listen to it alone or delete it for good.
 const takesBox=$('#takes'),takesList=takesBox.querySelector('ol');let listening=null;
 function renderTakes(){
  takesBox.hidden=!takeList.length;
  const order=[...takeList].sort((x,y)=>x.mode===y.mode?(x.mode==='full'?x.n-y.n:beatIndex(x.beat)-beatIndex(y.beat)||x.n-y.n):x.mode==='full'?-1:1);
  takesList.replaceChildren(...order.map(tk=>{
   const used=story.beats.map((b,i)=>voiceState.sources[i]===tk?i+1:0).filter(Boolean);
   const sp=voiceState.spans[tk.file]?.filter(Boolean)??[],heard=sp.reduce((s,x)=>s+x.matched,0),of=sp.reduce((s,x)=>s+x.total,0);
   const li=document.createElement('li');
   const name=tk.mode==='full'?`Whole script ${tk.n}`:`Beat ${beatIndex(tk.beat)+1} take ${tk.n}`;
   const when=new Date(tk.recordedAt).toLocaleString([], {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
   const status=takeStatus(tk),info=[`${tk.duration.toFixed(1)} s`,when,status==='done'?(of?`${Math.round(heard/of*100)}% heard`:''):STATUS_LABEL[status],used.length?`in beat${used.length>1?'s':''} ${used.join(', ')}`:'not used'].filter(Boolean).join(' · ');
   li.innerHTML='<span class="name"></span><span class="info"></span><button type="button" class="listen"></button><button type="button" class="delete">Delete</button><div class="trim"></div>';
   // Start and end of what plays from this take: automatic (cut by the sound) until moved by hand.
   const e=takeEdges(tk),trim=li.querySelector('.trim');
   for(const [edge,label,value,manual] of [['in','Start',e.from,e.manualIn],['out','End',e.to,e.manualOut]]){
    const box=document.createElement('span');box.className='edge';
    box.innerHTML=`<span class="label"></span><button type="button" data-d="-0.05">−</button><output></output><button type="button" data-d="0.05">+</button><button type="button" class="auto" data-d="auto">auto</button>`;
    box.querySelector('.label').textContent=label;box.querySelector('output').textContent=`${value.toFixed(2)} s`;
    box.querySelector('output').classList.toggle('manual',manual);box.querySelector('.auto').hidden=!manual;
    for(const btn of box.querySelectorAll('button')){
     btn.title=btn.dataset.d==='auto'?`${label}: back to automatic`:`${label} ${Number(btn.dataset.d)<0?'earlier':'later'} by 0.05 s`;
     btn.addEventListener('click',()=>trimTake(tk,edge,btn.dataset.d==='auto'?null:Number(btn.dataset.d)));
    }
    trim.append(box);
   }
   li.querySelector('.name').textContent=name;li.querySelector('.info').textContent=info;li.classList.toggle('unused',!used.length);
   const listen=li.querySelector('.listen');listen.textContent=listening?.file===tk.file?'Stop':'Listen';
   listen.addEventListener('click',()=>listenTo(tk));
   li.querySelector('.delete').hidden=!output?.remove;
   li.querySelector('.delete').addEventListener('click',()=>deleteTake(tk));
   return li;
  }));
 }
 /** Play one take on its own, the part the short uses; the story pauses meanwhile. */
 function listenTo(tk){
  const same=listening?.file===tk.file;
  listening?.audio.pause();listening=null;
  if(!same){
   setPlaying(false);
   // Plays what the short uses: from the take's start to its end, as trimmed.
   const {from,to}=takeEdges(tk),a=new Audio(output.url(tk.file));
   const done=()=>{if(listening?.audio===a){a.pause();listening=null;renderTakes();}};
   a.addEventListener('ended',done);a.addEventListener('timeupdate',()=>{if(a.currentTime>=to)done();});
   a.addEventListener('loadedmetadata',()=>{a.currentTime=from;a.play();},{once:true});
   listening={file:tk.file,audio:a};
  }
  renderTakes();
 }
 function clearTake(bid){
  selection[bid]=null;saveSelection();
  refreshVoice({focus:bid});
 }
 function selectTake(bid,file){
  selection[bid]=file;saveSelection();
  refreshVoice({focus:bid});
 }
 async function saveSelection(){
  await output?.save('vo/selection.json',new Blob([JSON.stringify(selection,null,1)],{type:'application/json'})).catch(e=>console.warn('selection',e));
 }
 async function deleteTake(tk,{ask=true}={}){
  const where=tk.mode==='full'?`whole-script take ${tk.n}`:`take ${tk.n} of beat ${beatIndex(tk.beat)+1}`;
  if(ask&&!confirm(`Delete ${where} for good? The file ${tk.file} is removed.`))return;
  transcribeErrors.delete(tk.file);
  if(listening?.file===tk.file){listening.audio.pause();listening=null;}
  for(const f of [tk.file,tk.file.replace(/\.wav$/,'.json'),wordsFile(tk.file)])await output.remove(f).catch(()=>{});
  takeList=takeList.filter(x=>x!==tk);words.delete(tk.file);envelopes.delete(tk.file);
  // Beats that used it fall back to their newest remaining take.
  for(const k of Object.keys(selection))if(selection[k]===tk.file)delete selection[k];
  await saveSelection();refreshVoice();
 }
 /** Transcribe every take without words, one at a time (host `transcribe`, cached next to the take). */
 function transcribePending(){
  if(!output?.transcribe)return Promise.resolve();
  return transcribeJob??=(async()=>{
   for(let tk;(tk=takeList.find(x=>!words.has(x.file)&&!transcribeErrors.has(x.file)&&!transcribing.has(x.file)));){
    transcribing.add(tk.file);updateBeats();updateVoiceStatus();
    try{const w=await output.transcribe(tk.file);
     // Deleted while it was transcribing: drop the result and the cache the host wrote for it.
     if(takeList.includes(tk))words.set(tk.file,w);else await output.remove(wordsFile(tk.file)).catch(()=>{});}
    catch(e){if(takeList.includes(tk)){transcribeErrors.set(tk.file,String(e.message).split('\n')[0].slice(0,120));console.warn('transcribe',tk.file,e);}}
    finally{transcribing.delete(tk.file);}
    if(!recording)refreshVoice();
   }
  })().finally(()=>{transcribeJob=null;});
 }

 // Text editing: beat texts change in place, the alignment follows, the host keeps the script.
 let textTimer=null;
 function editText(bid,text){
  story.beats[beatIndex(bid)].vo=text;
  $('#script-status').textContent='';
  clearTimeout(textTimer);textTimer=setTimeout(saveText,700);
 }
 async function saveText(){
  clearTimeout(textTimer);textTimer=null;
  if(!recording)refreshVoice();
  if(!scriptStore){$('#script-status').textContent='Edits last until reload: this host keeps no script.';return;}
  try{await scriptStore.save(story.beats.map(({id,vo})=>({id,vo:vo??''})));$('#script-status').textContent='Saved.';}
  catch(e){$('#script-status').textContent=`Not saved: ${e.message}`;console.error(e);}
 }

 // Recording: a teleprompter over the frame (never exported) while the story plays without voice.
 // Beat takes: QUIET_STOP s of input within QUIET_ABOVE_FLOOR dB of the room's own noise (measured during the
 // countdown) after the beat ends stops the take.
 const QUIET_ABOVE_FLOOR=8,QUIET_STOP=1.5,STOP_AFTER=10,RECORD_DUCK_DB=20;
 const prompter=$('#prompter'),COUNTDOWN=1.5;let recorder=null,recording=null,clockOffset=0;
 const escapeHtml=text=>String(text??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const marked=text=>escapeHtml(text).replace(/\[[^\]]*\]/g,m=>`<span class="note">${m}</span>`);
 function updatePrompter(beat){
  prompter.hidden=!recording;if(!recording)return;
  if(recording.rollAt>performance.now()-1000)updateRecordButtons();
  const focus=recording.mode==='beat'?beats.find(b=>b.id===recording.beat):beat??beats[0],i=beats.indexOf(focus);
  const html=marked(focus?.vo);
  if(prompter.dataset.now!==html){prompter.dataset.now=html;prompter.querySelector('.now').innerHTML=html;}
  prompter.querySelector('.next').innerHTML=recording.mode==='beat'?'':marked(beats[i+1]?.vo);
  const left=(recording.rollAt-performance.now())/1000;
  prompter.querySelector('.count').textContent=left>0?`starts in ${Math.ceil(left)}`:recording.mode==='full'?'recording the whole script':`recording beat ${i+1}`;
 }
 const meterEl=$('#meter'),meterDb=$('#meter-db');
 // Peak meter with a falling hold, so short peaks stay readable.
 let meterHold=-60;
 function updateMeter(){const db=recorder.level();
  if(recording){
   // The countdown is the room without the reader: its quietest moments give the noise floor.
   if(!recording.synced)(recording.floorSamples??=[]).push(db);
   else{if(recording.floor===undefined){const f=(recording.floorSamples??[]).sort((x,y)=>x-y);recording.floor=f[Math.floor(f.length*.3)]??-60;}
    if(db>recording.floor+QUIET_ABOVE_FLOOR)recording.lastVoice=performance.now();}
   if(db>-1)recording.clipped=true;
  }meterHold=Math.max(Math.max(-60,db),meterHold-.8);meterEl.value=meterHold;meterDb.textContent=`${meterHold<=-60?'–∞':meterHold.toFixed(0)} dB`;}
 async function openRecorder(deviceId=$('#input').value||undefined){
  if(!output)throw new Error('Recording needs a host that keeps files (output)');
  if(!audio)throw new Error('Web Audio is not available');
  await audio.resume();
  recorder?.close();recorder=null;recorder=await openInput(audio.ctx,deviceId);
  const inputs=await listInputs(),sel=$('#input');
  sel.replaceChildren(...inputs.map(d=>{const o=document.createElement('option');o.value=d.id;o.textContent=d.label;o.selected=d.id===recorder.device.id;return o;}));
  sel.hidden=false;$('#meter-row').hidden=false;$('#mic').hidden=true;
  return recorder;
 }
 const ensureRecorder=()=>recorder??openRecorder();
 $('#mic').addEventListener('click',()=>openRecorder().catch(e=>{$('#record-status').textContent=`Microphone unavailable: ${e.message}`;console.error(e);}));
 $('#input').addEventListener('change',()=>openRecorder().catch(e=>{$('#record-status').textContent=e.message;}));
 $('#record-full').hidden=!output;$('#mic').hidden=!output;
 $('#record-full').addEventListener('click',()=>recording?stopRecording():startRecording('full'));
 function updateRecordButtons(){
  const full=$('#record-full');
  // During the countdown the button that started the take counts down too, where the cursor already is.
  const left=recording?Math.ceil((recording.rollAt-performance.now())/1000):0,stop=left>0?`Stop · ${left}`:'Stop';
  const set=(btn,text)=>{if(btn.textContent!==text)btn.textContent=text;};
  set(full,recording?.mode==='full'?stop:'Record whole script');full.classList.toggle('live',recording?.mode==='full');full.disabled=Boolean(recording&&recording.mode!=='full');
  for(const [bid,el] of beatEls){const mine=recording?.beat===bid;set(el.rec,mine?stop:'Record');el.rec.classList.toggle('live',mine);el.rec.disabled=Boolean(recording&&!mine);}
 }
 /** Record the whole script (mode 'full') or one beat: a short countdown, then the story plays from the start. */
 async function startRecording(mode,bid=null){
  if(recording)return;
  try{await ensureRecorder();}catch(e){$('#record-status').textContent=`Microphone unavailable: ${e.message}`;console.error(e);return;}
  const beat=mode==='beat'?story.beats[beatIndex(bid)]:null;
  if(textTimer)await saveText();
  setPlaying(false);
  recording={mode,beat:beat?.id??null,stopAt:beat?beat.end:Infinity,lastVoice:performance.now(),rollAt:performance.now()+COUNTDOWN*1000,synced:false};
  // Without the warp, output time is story time; other takes stay silent so they do not bleed into the microphone.
  applyPlan(plan);seek(beat?Math.max(0,beat.t-.3):0);
  // The story stays audible under the reader, far enough down not to pull them off the text.
  audio.duck(RECORD_DUCK_DB);
  await audio.resume();recorder.start();updateRecordButtons();
  $('#record-status').textContent=beat?`recording beat ${beatIndex(bid)+1}; it stops when you go quiet after the beat`:'recording the whole script; press Stop or Space at the end';
  const rec=recording;
  await new Promise(r=>setTimeout(r,COUNTDOWN*1000));
  if(recording===rec)setPlaying(true);
 }
 async function stopRecording(){
  if(!recording)return;const rec=recording;recording=null;
  const take=await recorder.stop();setPlaying(false);audio?.duck(0);
  if(!rec.synced){$('#record-status').textContent='recording cancelled';refreshVoice();return null;}
  const storyStart=take.startTime+clockOffset;
  const existing=await output.list('vo').catch(()=>[]),prefix=rec.mode==='full'?'full':rec.beat;
  const n=1+Math.max(0,...existing.map(f=>f.match(new RegExp(`^${prefix}\\.(\\d+)\\.wav$`))?.[1]).filter(Boolean).map(Number));
  const file=`vo/${prefix}.${n}.wav`;
  const meta={file,mode:rec.mode,beat:rec.beat,n,storyStart:+storyStart.toFixed(4),duration:take.samples.length/take.sampleRate,sampleRate:take.sampleRate,device:recorder.device.label,recordedAt:Date.now()};
  await output.save(file,encodeWav({numberOfChannels:1,sampleRate:take.sampleRate,getChannelData:()=>take.samples}));
  await output.save(file.replace(/\.wav$/,'.json'),new Blob([JSON.stringify(meta,null,1)],{type:'application/json'}));
  takeList.push(meta);envelopes.set(file,levelEnvelope(take.samples,take.sampleRate));
  // The new take is the one in use: for its beat, or for every beat if it is a whole-script take.
  if(rec.mode==='full')for(const b of story.beats)selection[b.id]=file;else selection[rec.beat]=file;
  await saveSelection();
  $('#record-status').textContent=`saved ${takeName(meta)}${rec.beat?` of beat ${beatIndex(rec.beat)+1}`:''} (${meta.duration.toFixed(1)} s)${rec.clipped?' · the input clipped: turn the microphone gain down':''}`;
  refreshVoice();
  seek(rec.beat?beats[beatIndex(rec.beat)].t:0);
  transcribePending();
  return meta;
 }
 /** Takes on disk: metadata of every recorded take. */
 async function takes(){
  if(!output)return [];
  const files=await output.list('vo').catch(()=>[]);
  const metas=await Promise.all(files.filter(f=>/\.\d+\.json$/.test(f)).map(async f=>(await output.read(`vo/${f}`))?.json()));
  return metas.filter(Boolean);
 }
 /** Read takes, their cached transcripts and the selection from disk, then transcribe what is missing. */
 async function loadTakes(){
  if(output){
   takeList=await takes();
   const sel=await output.read('vo/selection.json');selection=sel?await sel.json().catch(()=>({})):{};
   await Promise.all(takeList.map(async tk=>{const r=await output.read(wordsFile(tk.file));const j=r&&await r.json().catch(()=>null);if(j?.words)words.set(tk.file,j.words);}));
  }
  refreshVoice();transcribePending();loadEnvelopes();
  return plan;
 }
 /**
  * Transcribe every take that still needs it, rebuild the plan and save it as `vo/plan.json`.
  * Returns {mode, coverage, voice, missing, report}; throws if a take in use could not be transcribed.
  */
 async function align(){
  if(!output?.transcribe)throw new Error('The host cannot transcribe');
  transcribeErrors.clear();
  while(takeList.some(tk=>!words.has(tk.file)&&!transcribeErrors.has(tk.file)))await transcribePending();
  refreshVoice();
  if(!plan)throw new Error('No voice takes');
  if(plan.unaligned)throw new Error(`Could not transcribe: ${[...transcribeErrors].map(([f,m])=>`${f} (${m})`).join(', ')}`);
  const p={...plan,selection:Object.fromEntries(story.beats.map((b,i)=>[b.id,voiceState.sources[i]?.file??null])),createdAt:Date.now()};
  await output.save('vo/plan.json',new Blob([JSON.stringify(p,null,1)],{type:'application/json'}));
  return {mode:plan.mode,coverage:plan.coverage,voice:plan.voice,missing:plan.missing,report:warpReport};
 }

 rebuildSound();
 await loadTakes().catch(e=>console.warn('voice takes',e));
 setPlaying(playing);requestAnimationFrame(frameLoop);
 function inspect(eid,time=warp.toStory(t)){
  timeline.evaluate(time);const e=world.actors[eid]??world.props[eid];if(!e)throw new Error(`Unknown entity "${eid}"`);
  const b=preciseBox(e.root);
  const soles=world.actors[eid]?Object.fromEntries(['L','R'].map(side=>[side,soleWorld(world.actors[eid],side).toArray().map(v=>+v.toFixed(3))])):undefined;
  return {time,soles,position:e.root.position.toArray().map(v=>+v.toFixed(3)),ry:+e.root.rotation.y.toFixed(3),visible:e.root.visible,state:timeline.stateAt(eid,time),box:{min:b.min.toArray().map(v=>+v.toFixed(3)),max:b.max.toArray().map(v=>+v.toFixed(3))}};
 }
 /** Supports under a point, highest first: what the engine thinks is there. */
 function supportsAt(x,z){surfaces.refresh();return surfaces.all().filter(s=>!s.box.isEmpty()&&x>=s.box.min.x&&x<=s.box.max.x&&z>=s.box.min.z&&z<=s.box.max.z).map(s=>({name:s.name,owner:s.owner??null,top:+s.box.max.y.toFixed(3),bottom:+s.box.min.y.toFixed(3)})).sort((a,b)=>b.top-a.top);}
 window.story=Object.freeze({id,recording:()=>Boolean(recording),check:runCheck,inspect,supportsAt,
  sounds:(t0=0,t1=duration())=>sheet.events.filter(e=>e.t>=t0&&e.t<=t1).map(e=>({...e,t:+e.t.toFixed(2)})),soundLoops:()=>sheet.loops.map(l=>({...l,t0:+l.t0.toFixed(2),t1:+l.t1.toFixed(2)})),audioState:()=>audio?.ctx.state??'unavailable',audioLevel:()=>audio?.level()??-Infinity,bedGain:()=>audio?.bedGain()??1,
  view:(p,l,fov)=>{probe=p?{p:new THREE.Vector3(...p),l:new THREE.Vector3(...l),fov:fov??40}:null;frameDirty=true;},approaches:()=>timeline.approaches,
  get duration(){return duration();},get beats(){return beats.map(({id,t,end,vo,story:s})=>({id,t:+t.toFixed(3),end:+end.toFixed(3),vo,story:s??[t,end]}));},
  camera:(time=t)=>{const c=timeline.evaluate(warp.toStory(time));return {p:c.p.toArray(),l:c.l.toArray(),fov:c.fov};},
  warp:()=>({identity:warp.identity,duration:warp.duration,segments:warp.segments,report:warpReport}),storyTime:(time=t)=>warp.toStory(time),
  inputLevel:()=>recorder?meterHold:null,export:exportStory,frame:frameAt,takes:()=>takeList.map(tk=>({...tk})),loadTakes,align,voicePlan:()=>plan,
  /** Subtitles: the script's own words timed by the voice, per beat; null unless the picture follows an aligned voice. */
  subtitles:()=>plan?.voice&&plan.words?.length&&$('#warp').checked?scriptSubtitles(story.beats,plan.words).map(({start,end,text,words})=>({start,end,text,words})):null,
  select:selectTake,selection:()=>Object.fromEntries(story.beats.map((b,i)=>[b.id,voiceState.sources[i]?.file??null])),
  setText:(bid,text)=>{const el=beatEls.get(bid);if(el){el.text.value=text;autosize(el.text);}editText(bid,text);return saveText();},
  record:startRecording,stopRecording,
  seek,play:()=>setPlaying(true),pause:()=>setPlaying(false),time:()=>t,ready:true});
}
const easeOut=x=>1-(1-x)**3;
const easeBack=x=>{const c=1.70158,c3=c+1;return 1+c3*(x-1)**3+c*(x-1)**2;};
