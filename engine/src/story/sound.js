import * as THREE from 'three';
import { POSES, typingStrikes, typingSeed } from './actors.js';

/**
 * Story sound: a cue sheet derived from the world, played back in sync with story time.
 *
 * Nothing here is placed by hand. `buildCueSheet(timeline)` walks the whole story once and derives:
 *  - footsteps from each actor's walk phase (one step per half cycle);
 *  - pose sounds (a megaphone squeal when it goes up, a slap on a facepalm);
 *  - a keystroke for every finger strike while an actor types;
 *  - prop sounds from the prop's own `sounds` description: landing after a fall, opening a lid,
 *    screen states, a cable carrying a packet, a vehicle passing the camera or pulling up;
 *  - location ambience beds and sparse background extras (`location.ambience`);
 *  - optional manual cues from `story.sounds` ([{t, sound, at, gain}]).
 *
 * One-shots are events at a time; loops are intervals. Positions are looked up at play time from the
 * evaluated world, so panning and distance follow the camera. Seeking resumes loops at the right
 * offset and never replays the one-shots that were skipped.
 */
const STEP_HALF=Math.PI;
const POSE_SOUNDS={megaphone:{sound:'megaphone-feedback',gain:.35,delay:.25},facepalm:{sound:'face-slap',gain:.7,delay:.24}};
const TYPING_CYCLES=new Set(['type']);
const WALK_CYCLES=new Set(['walk','walkLegs','walkLeft','run']);

/** Build the whole cue sheet of a story. Pure: the same story always gives the same sheet. */
export function buildCueSheet(timeline,{rate=30,library={}}={}){
 const {world}=timeline,events=[],loops=[],step=1/rate,duration=timeline.duration;
 const open=new Map();
 const loopOn=(key,on,t,spec)=>{const cur=open.get(key);if(on&&!cur)open.set(key,{...spec,t0:t});else if(!on&&cur){loops.push({...cur,t1:t});open.delete(key);}};
 // Planted walks land at the exact subdivisions used by the leg solver, including
 // its final landing. These events also cover segments shorter than a sampling tick.
 for(const id of Object.keys(world.actors)){
  const keys=timeline.tracks[id]??[];
  for(let i=1;i<keys.length;i++){
   const a=keys[i-1],b=keys[i];
   if(!b.stepCount||!a.visible)continue;
   for(let k=1;k<=b.stepCount;k++){
    const t=a.t+(b.t-a.t)*k/b.stepCount;
    if(t<=duration)events.push({t,sound:'footstep',variant:hash(id,k),at:id,gain:.6});
   }
  }
 }
 const prev={};
 const samples=Math.ceil(duration*rate);
 for(let i=0;i<=samples;i++){
  const t=Math.min(duration,i*step);
  // Actors: footsteps, typing, pose sounds. Uses transforms only, no full evaluation.
  for(const id of Object.keys(world.actors)){
   const tr=timeline.transformAt(id,t);if(!tr)continue;
   const p=prev[id]??={};
   const pose=POSES[tr.pose],cycle=pose?.cycle,visible=tr.visible!==false;
   // A jump of many steps between two samples is a cut to another place, not walking: no footsteps.
   const jump=p.phase!==undefined&&tr.phase-p.phase>STEP_HALF*4;
   if(visible&&!jump&&!tr.step&&!p.planted&&WALK_CYCLES.has(cycle)&&p.phase!==undefined&&tr.phase>p.phase){
    for(let k=Math.floor(p.phase/STEP_HALF)+1;k<=Math.floor(tr.phase/STEP_HALF);k++){
     const u=(k*STEP_HALF-p.phase)/(tr.phase-p.phase);
     events.push({t:p.t+(t-p.t)*u,sound:'footstep',variant:hash(id,k),at:id,gain:cycle==='run'?.9:.6});
    }
   }
   // Typing: one keystroke per finger strike, at the strike times the hands use.
   if(visible&&TYPING_CYCLES.has(cycle)&&i>0)for(const side of ['L','R'])for(const s of typingStrikes(t-step,t,side,typingSeed(id)))events.push({t:s,sound:'keystroke',variant:hash(`${id}${side}`,Math.round(s*1000)),at:id,gain:.32});
   const ps=POSE_SOUNDS[tr.pose];
   if(visible&&ps&&p.pose!==undefined&&p.pose!==tr.pose)events.push({t:t+ps.delay,sound:ps.sound,at:id,gain:ps.gain});
   Object.assign(p,{t,phase:tr.phase,pose:tr.pose,planted:Boolean(tr.step)});
  }
  // Props: evaluate state and motion.
  for(const [id,prop] of Object.entries(world.props)){
   const s=prop.sounds;if(!s)continue;
   const tr=timeline.transformAt(id,t),st=timeline.stateAt(id,t),p=prev[id]??={};
   const visible=tr?tr.visible!==false:true;
   // A fall: the hit is the lowest point while airborne (the first touch before a bounce); settling is softer.
   const y=tr?.p?.y;
   if(s.land&&tr?.airborne&&p.y!==undefined&&p.py!==undefined&&p.y<p.py&&y>p.y)events.push({t:p.t,sound:s.land,at:id,gain:s.landGain??.9});
   if(s.land&&p.airborne&&!tr?.airborne)events.push({t,sound:s.land,at:id,gain:(s.landGain??.9)*.45,variant:.5});
   const openNow=st.open??0;
   if(s.open&&p.open!==undefined&&p.open<.05&&openNow>=.05&&visible)events.push({t,sound:s.open,at:id,gain:s.openGain??.7});
   if(s.close&&p.open!==undefined&&p.open>=.05&&openNow<.05&&visible)events.push({t,sound:s.close,at:id,gain:s.openGain??.7});
   if(s.screen){
    for(const [state,spec] of Object.entries(s.screen)){
     const on=visible&&st.screen===state;
     if(spec.loop)loopOn(`screen:${id}:${state}`,on,t,{sound:spec.sound,at:id,gain:spec.gain??.4});
     else if(on&&p.screen!==state&&p.screen!==undefined)events.push({t,sound:spec.sound,at:id,gain:spec.gain??.6});
    }
   }
   if(s.packet)loopOn(`packet:${id}`,visible&&st.packet>0&&st.packet<1,t,{sound:s.packet,at:id,gain:s.packetGain??.5});
   if(s.connect&&visible&&p.visible===false)events.push({t,sound:s.connect,at:id,gain:.6});
   // Vehicles: one pass-by per run of driving, timed to the closest approach to the shot camera;
   // pulling up when a run that reached speed comes to rest. Jumps between places are not driving.
   if(tr?.p&&(s.pass||s.arrive)){
    const speed=p.pos?tr.p.distanceTo(p.pos)/step:0,moving=speed>.05&&speed<40,dist=tr.p.distanceTo(timeline.cameraAt(t).p);
    if(moving&&visible){p.run??={max:0,best:Infinity,bestT:t};p.run.max=Math.max(p.run.max,speed);if(speed>4&&dist<p.run.best){p.run.best=dist;p.run.bestT=t;}}
    else if(p.run){
     if(s.pass&&p.run.max>4&&p.run.best<60)events.push({t:p.run.bestT-(s.passPeak??library[s.pass]?.peak??0),sound:s.pass,at:id,gain:s.passGain??1});
     if(s.arrive&&p.run.max>3&&speed<=.05)events.push({t:t-(s.arriveStop??library[s.arrive]?.stopAt??0),sound:s.arrive,at:id,gain:s.arriveGain??.8});
     p.run=null;
    }
    p.pos=tr.p.clone();
   }
   Object.assign(p,{t,py:p.y,y,airborne:Boolean(tr?.airborne),open:openNow,screen:st.screen,visible});
  }
 }
 for(const [,cur] of open)loops.push({...cur,t1:duration});
 // Location ambience and its sparse extras, deterministic per story. A story of several sets plays
 // the ambience of the set the camera is in; `story.ambience` replaces a location's ambience, keyed
 // by set name (or `{beds, extras}` for a single location).
 const extrasOf=(amb,active)=>{for(const extra of amb?.extras??[]){for(let t=extra.first??5,k=0;t<duration;k++,t+=extra.every*(.7+.6*frac(Math.sin(k*91.7+extra.every)*4375.5)))if(active(t))events.push({t,sound:extra.sound,gain:extra.gain,variant:k,stem:'ambience'});}};
 const own=timeline.story?.ambience,sets=world.location?.sets;
 if(sets){
  const names=Object.keys(sets),ambOf=name=>own?.[name]??sets[name].ambience;
  const setAt=t=>{const c=timeline.cameraAt(t).p;let best=null,d=Infinity;for(const name of names){const [x,z]=sets[name].at;const e=Math.hypot(c.x-x,c.z-z);if(e<d){d=e;best=name;}}return best;};
  const runs=[];let cur=null;
  for(let t=0;t<=duration+1e-9;t+=step){const name=setAt(t);if(!cur||cur.name!==name){if(cur)cur.t1=t;cur={name,t0:t};runs.push(cur);}}
  if(cur)cur.t1=duration;
  // A bed may name the story times it plays (`during: [[t0, t1], …]`), for a set that is seen at two times.
 for(const run of runs)for(const bed of ambOf(run.name)?.beds??[])for(const [a,b] of bed.during??[[run.t0,run.t1]]){
  const t0=Math.max(a,run.t0),t1=Math.min(b,run.t1);if(t1>t0)loops.push({sound:bed.sound,gain:bed.gain,t0,t1,bed:true,stem:'ambience'});
 }
  for(const name of names)extrasOf(ambOf(name),t=>runs.some(r=>r.name===name&&t>=r.t0&&t<r.t1));
 }else{
  const amb=own?.beds||own?.extras?own:world.location?.ambience;
  for(const bed of amb?.beds??[])loops.push({sound:bed.sound,gain:bed.gain,t0:0,t1:duration,bed:true,stem:'ambience'});
  extrasOf(amb,()=>true);
 }
 for(const cue of timeline.story?.sounds??[])events.push({...cue,gain:cue.gain??.7});
 events.sort((a,b)=>a.t-b.t);
 return {events:events.filter(e=>e.t>=0&&e.t<=duration),loops:loops.sort((a,b)=>a.t0-b.t0)};
}
const frac=x=>x-Math.floor(x);
/** Which stem a cue belongs to: location beds and extras are `ambience`, everything else `fx`. */
export const stemOf=cue=>cue.stem??'fx';
function hash(id,k){let h=2166136261;for(const c of `${id}:${k}`){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;}

/**
 * Level and stereo position of a sound source seen from the camera: full level within `ref` metres,
 * then a distance roll-off; pan from the source's sideways offset in camera space.
 * `viewMatrix` is the camera's world-inverse matrix. Shared by live playback and the offline render.
 */
const camSpace=new THREE.Vector3();
export function placement(worldPos,viewMatrix,ref=3){
 camSpace.copy(worldPos).applyMatrix4(viewMatrix);
 const d=camSpace.length();
 return {gain:Math.min(1,ref/Math.max(ref,d))**1.6,pan:THREE.MathUtils.clamp(camSpace.x/Math.max(2,d),-.8,.8)};
}

/** Playable part of a library sound for a variant: [start, duration] (duration undefined = to the end). */
export function clipOf(def,variant=0){
 if(def.slices?.length){const s=def.slices[Math.floor(variant*def.slices.length)%def.slices.length];return [s[0],s[1]];}
 if(def.start!==undefined)return [def.start,def.duration];
 return [0,undefined];
}

/**
 * Start one sound on any BaseAudioContext: source -> gain -> position gain -> panner -> `dest`.
 * `when` is the context time to start; `offset` skips into the clip (a seek lands mid-sound).
 */
export function startVoice(ctx,dest,def,buf,gain,{loop=false,offset=0,variant=0,when=0}={}){
 const src=ctx.createBufferSource();src.buffer=buf;
 const g=ctx.createGain(),pos=ctx.createGain(),pan=ctx.createStereoPanner();
 g.gain.value=gain*(def.gain??1);src.connect(g).connect(pos).connect(pan).connect(dest);
 const [start,dur]=clipOf(def,variant);
 if(loop){src.loop=true;src.loopStart=start;src.loopEnd=dur?start+dur:buf.duration;src.start(when,start+(offset%((dur??buf.duration-start)||1)));}
 else{
  const len=Math.max(.01,(dur??buf.duration-start)-offset);
  src.start(when,start+offset,dur!==undefined?len:undefined);
  // `fade` (s): linear ramps at both ends of a clip cut out of a longer recording, so its edges do not click
  // and its room noise does not switch on and off.
  const f=Math.min(def.fade??0,len/2);
  if(f>0){const v=g.gain.value,t0=Math.max(when,ctx.currentTime);
   g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+f);
   g.gain.setValueAtTime(v,t0+len-f);g.gain.linearRampToValueAtTime(0,t0+len);}
 }
 return {src,pos,pan,g,ref:def.ref??3};
}

/** Playable length of an event's clip in seconds. */
export function clipLength(def,buf,variant=0){const [start,dur]=clipOf(def,variant);return dur??buf.duration-start;}

/**
 * Web Audio playback of a cue sheet. `library` maps sound names to {url, gain, ref?, slices?, loop?};
 * `ref` is the distance in metres within which a positioned sound plays at full level (loud sources reach further).
 * Call `update(t, playing, camera)` every frame after the world was evaluated for t.
 * `speech`: [[t0, t1]] in sheet time where a voice-over speaks; effects and ambience dip by `duckDb` there,
 * so the voice stays on top of a passing truck (the export mix ducks the same way, from the voice stem).
 */
export function createStoryAudio(sheet,library,{world,master=1.4,context=null,speech=[],duckDb=10}={}){
 const AC=globalThis.AudioContext??globalThis.webkitAudioContext;if(!AC&&!context)return null;
 let duck=1;
 const ctx=context??new AC(),out=ctx.createGain(),meter=ctx.createAnalyser();out.gain.value=master;meter.fftSize=2048;out.connect(meter).connect(ctx.destination);
 // Everything but the voice goes through `bed`, which dips while the voice speaks.
 const bed=ctx.createGain();bed.connect(out);let bedTarget=1;const dip=10**(-Math.abs(duckDb)/20);
 const samples=new Float32Array(meter.fftSize);
 const buffers=new Map(),loading=new Map();
 const load=name=>{
  const def=library[name];if(!def)return null;
  if(!loading.has(name))loading.set(name,fetch(def.url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buf=>{buffers.set(name,buf);return buf;}).catch(e=>{console.warn(`sound "${name}" failed to load`,e);}));
  return loading.get(name);
 };
 const names=new Set([...sheet.events.map(e=>e.sound),...sheet.loops.map(l=>l.sound)]);
 const ready=Promise.all([...names].map(load));
 const tmp=new THREE.Vector3();
 function place(node,pan,at,camera,ref=3){
  if(!at||!camera){node.gain.value=1;pan.pan.value=0;return;}
  const ent=world.actors[at]??world.props[at];if(!ent){node.gain.value=1;pan.pan.value=0;return;}
  const p=placement(ent.root.getWorldPosition(tmp),camera.matrixWorldInverse,ref);node.gain.value=p.gain;pan.pan.value=p.pan;
 }
 function voice(name,gain,opts,stem){const def=library[name],buf=buffers.get(name);if(!def||!buf)return null;return startVoice(ctx,stem==='voice'?out:bed,def,buf,gain,opts);}
 const active=new Map(),shots=new Set(),LOOKAHEAD=.12;let last=null,horizon=-Infinity,enabled=true;
 const length=e=>{const def=library[e.sound],buf=buffers.get(e.sound);if(!def||!buf)return 0;return clipLength(def,buf,e.variant??0);};
 function stopAll(){for(const v of active.values())try{v.src.stop();}catch{}active.clear();for(const v of shots)try{v.src.stop();}catch{}shots.clear();}
 return {
  ctx,ready,sheet,
  setEnabled(v){enabled=v;out.gain.cancelScheduledValues(ctx.currentTime);out.gain.value=v?master*duck:0;},
  /** Turn the whole story down by `db` (0 = normal level), smoothly; used while a voice is recorded. */
  duck(db){duck=10**(-Math.abs(db)/20);if(enabled)out.gain.setTargetAtTime(master*duck,ctx.currentTime,.08);},
  resume(){return ctx.resume();},
  /** Current gain of effects and ambience relative to normal (below 1 while the voice speaks). */
  bedGain(){return bed.gain.value;},
  /** Current output level in dBFS (RMS over the last ~40 ms), for checks without listening. */
  level(){meter.getFloatTimeDomainData(samples);let sum=0;for(const v of samples)sum+=v*v;return 20*Math.log10(Math.sqrt(sum/samples.length)+1e-9);},
  update(t,playing,camera){
   if(!playing||!enabled||ctx.state!=='running'){if(active.size||shots.size)stopAll();last=null;return;}
   // A normal frame plays the one-shots that came due. After a jump (seek, start of playback) the
   // one-shots still sounding at t start part-way through, so seeking sounds like playing.
   const fire=(e,offset,when=0)=>{const v=voice(e.sound,e.gain,{variant:e.variant??0,offset,when},e.stem);if(v){v.at=e.at;shots.add(v);v.src.onended=()=>shots.delete(v);}};
   // One-shots are scheduled ahead on the audio clock, so they start on their exact time instead of
   // on the first frame after it, and early by the output latency, so they are heard when they are seen.
   const latency=(ctx.outputLatency||0)+(ctx.baseLatency||0),now=ctx.currentTime;
   const schedule=(from,to)=>{for(const e of sheet.events){if(e.t<=from)continue;if(e.t>to)break;fire(e,0,now+Math.max(0,e.t-t-latency));}};
   if(last!==null&&t>=last&&t-last<.25){schedule(horizon,t+LOOKAHEAD);}
   else{
    for(const v of shots)try{v.src.stop();}catch{}shots.clear();
    for(const e of sheet.events){if(e.t>t)break;const len=length(e);if(t-e.t<len-.05)fire(e,t-e.t+latency);}
    horizon=t;schedule(t,t+LOOKAHEAD);
   }
   last=t;horizon=Math.max(horizon,t+LOOKAHEAD);
   // Dip slightly ahead of the voice (fast) and come back after it (slow).
   const ahead=t+latency+.06,speaking=speech.some(([a,b])=>ahead>=a&&t+latency<=b+.15),target=speaking?dip:1;
   if(target!==bedTarget){bedTarget=target;bed.gain.setTargetAtTime(target,now,speaking?.03:.22);}
   const want=new Set();
   for(const l of sheet.loops){
    if(t<l.t0||t>=l.t1)continue;const key=`${l.sound}|${l.at??''}|${l.t0}`;want.add(key);
    if(!active.has(key)){const v=voice(l.sound,l.gain,{loop:true,offset:t-l.t0},l.stem);if(v){v.at=l.at;active.set(key,v);}}
   }
   for(const [key,v] of active)if(!want.has(key)){try{v.src.stop();}catch{}active.delete(key);}
   for(const v of [...active.values(),...shots])place(v.pos,v.pan,v.at,camera,v.ref);
  },
  /** Stop and disconnect; `keepContext` leaves the AudioContext open for a successor (and the microphone). */
  dispose({keepContext=false}={}){stopAll();bed.disconnect();out.disconnect();meter.disconnect();if(!keepContext)ctx.close();},
 };
}
