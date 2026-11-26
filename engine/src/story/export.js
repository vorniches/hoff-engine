import * as THREE from 'three';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { clipLength, placement, startVoice, stemOf } from './sound.js';

/**
 * Offline export of a story: picture and sound rendered from story time, never from the wall clock.
 *
 *  - `sampleFrames` evaluates the story at every output frame and records what the sound needs to know
 *    (camera view matrix, positions of sounding entities). The video export records the same samples in
 *    its own loop, so the stems are placed exactly as the picture shows.
 *  - `renderStems` renders the cue sheet with an OfflineAudioContext using the live player's voice and
 *    placement code (`startVoice`, `placement`), one buffer per stem.
 *  - `encodeVideo` drives a frame callback and encodes H.264 into MP4 with WebCodecs.
 */

/** Frame count of an export: every frame starts at i / fps, the last one before the end. */
export const frameCount=(duration,fps)=>Math.round(duration*fps);

/** Ids of the entities that sounds are attached to. */
export const soundingEntities=sheet=>[...new Set([...sheet.events,...sheet.loops].map(c=>c.at).filter(Boolean))];

/**
 * One frame's sound sample: the camera's world-inverse matrix and the world positions of `ids`.
 * Call after the world was evaluated and the camera placed for that frame.
 */
export function soundSample(world,camera,ids){
 camera.updateMatrixWorld(true);
 const pos={},v=new THREE.Vector3();
 for(const id of ids){const e=world.actors[id]??world.props[id];if(e)pos[id]=e.root.getWorldPosition(v).toArray();}
 return {view:camera.matrixWorldInverse.toArray(),pos};
}

/** Evaluate the whole story at `fps` without drawing and record the sound samples. */
export function sampleFrames(timeline,sheet,{fps=30,duration=timeline.duration,toStory=t=>t}={}){
 const camera=new THREE.PerspectiveCamera(40,9/16,.05,900),ids=soundingEntities(sheet),frames=[];
 for(let i=0;i<frameCount(duration,fps);i++){
  const cam=timeline.evaluate(toStory(i/fps));camera.position.copy(cam.p);camera.lookAt(cam.l);
  frames.push(soundSample(timeline.world,camera,ids));
 }
 return {fps,frames};
}

/**
 * Render a cue sheet offline into one AudioBuffer per stem (`fx`, `ambience`).
 * `sheet` times are output times; `track` holds per-frame samples from `sampleFrames`/`soundSample`.
 * Returns {stems: {name: AudioBuffer}, scheduled: [{t, sound, stem, at, variant}]}.
 */
export async function renderStems(sheet,library,{duration,track,sampleRate=48000,master=1.4,stems=['fx','ambience'],fetchBytes=url=>fetch(url).then(r=>r.arrayBuffer())}={}){
 const length=Math.ceil(duration*sampleRate);
 // Decode every needed sound once at the output rate.
 const decoder=new OfflineAudioContext(2,1,sampleRate),buffers=new Map();
 const names=new Set([...sheet.events,...sheet.loops].map(c=>c.sound));
 await Promise.all([...names].map(async name=>{const def=library[name];if(!def)return;buffers.set(name,await decoder.decodeAudioData(await fetchBytes(def.url)));}));
 const scheduled=[],out={};
 for(const stem of stems){
  const ctx=new OfflineAudioContext(2,length,sampleRate),bus=ctx.createGain();bus.gain.value=master;bus.connect(ctx.destination);
  const view=new THREE.Matrix4(),p=new THREE.Vector3();
  // Position automation at frame rate, the same step the live player applies per rendered frame.
  const automate=(v,at,t0,t1)=>{
   if(!at||!track){v.pos.gain.value=1;v.pan.pan.value=0;return;}
   const f0=Math.max(0,Math.floor(t0*track.fps)),f1=Math.min(track.frames.length-1,Math.ceil(t1*track.fps));
   for(let f=f0;f<=f1;f++){
    const s=track.frames[f],at3=s.pos[at];if(!at3)continue;
    const pl=placement(p.fromArray(at3),view.fromArray(s.view),v.ref);const when=Math.max(t0,f/track.fps);
    v.pos.gain.setValueAtTime(pl.gain,when);v.pan.pan.setValueAtTime(pl.pan,when);
   }
  };
  for(const e of sheet.events){
   if(stemOf(e)!==stem)continue;const def=library[e.sound],buf=buffers.get(e.sound);if(!def||!buf)continue;
   const v=startVoice(ctx,bus,def,buf,e.gain,{variant:e.variant??0,when:e.t});
   automate(v,e.at,e.t,Math.min(duration,e.t+clipLength(def,buf,e.variant??0)));
   scheduled.push({t:+e.t.toFixed(4),sound:e.sound,stem,at:e.at??null,variant:e.variant??0});
  }
  for(const l of sheet.loops){
   if(stemOf(l)!==stem)continue;const def=library[l.sound],buf=buffers.get(l.sound);if(!def||!buf)continue;
   const v=startVoice(ctx,bus,def,buf,l.gain,{loop:true,when:l.t0});v.src.stop(Math.min(duration,l.t1));
   automate(v,l.at,l.t0,l.t1);
   scheduled.push({t:+l.t0.toFixed(4),t1:+l.t1.toFixed(4),sound:l.sound,stem,at:l.at??null,loop:true});
  }
  out[stem]=await ctx.startRendering();
 }
 scheduled.sort((a,b)=>a.t-b.t||a.sound.localeCompare(b.sound));
 return {stems:out,scheduled};
}

/** Encode an AudioBuffer (or channel arrays) as 32-bit float WAV. */
export function encodeWav(buffer){
 const channels=[...Array(buffer.numberOfChannels)].map((_,c)=>buffer.getChannelData(c)),rate=buffer.sampleRate;
 const n=channels[0].length,ch=channels.length,bytes=4,data=n*ch*bytes;
 const out=new DataView(new ArrayBuffer(44+data));
 const str=(o,s)=>{for(let i=0;i<s.length;i++)out.setUint8(o+i,s.charCodeAt(i));};
 str(0,'RIFF');out.setUint32(4,36+data,true);str(8,'WAVE');str(12,'fmt ');out.setUint32(16,16,true);
 out.setUint16(20,3,true);out.setUint16(22,ch,true);out.setUint32(24,rate,true);out.setUint32(28,rate*ch*bytes,true);
 out.setUint16(32,ch*bytes,true);out.setUint16(34,bytes*8,true);str(36,'data');out.setUint32(40,data,true);
 let o=44;for(let i=0;i<n;i++)for(let c=0;c<ch;c++){out.setFloat32(o,channels[c][i],true);o+=4;}
 return new Blob([out.buffer],{type:'audio/wav'});
}

/** Decode a 16/24/32-bit PCM or 32-bit float WAV into {sampleRate, channels: Float32Array[]}. */
export function decodeWav(arrayBuffer){
 const v=new DataView(arrayBuffer);let o=12,fmt=null,data=null;
 while(o+8<=v.byteLength){const id=String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3)),size=v.getUint32(o+4,true);
  if(id==='fmt ')fmt={format:v.getUint16(o+8,true),channels:v.getUint16(o+10,true),rate:v.getUint32(o+12,true),bits:v.getUint16(o+22,true)};
  if(id==='data')data={offset:o+8,size:Math.min(size,v.byteLength-o-8)};
  o+=8+size+(size&1);}
 if(!fmt||!data)throw new Error('Not a WAV file');
 const bps=fmt.bits/8,n=Math.floor(data.size/(bps*fmt.channels)),channels=[...Array(fmt.channels)].map(()=>new Float32Array(n));
 for(let i=0;i<n;i++)for(let c=0;c<fmt.channels;c++){const p=data.offset+(i*fmt.channels+c)*bps;
  channels[c][i]=fmt.format===3?v.getFloat32(p,true):bps===2?v.getInt16(p,true)/32768:bps===3?((v.getUint8(p)|v.getUint8(p+1)<<8|v.getInt8(p+2)<<16)/8388608):v.getInt32(p,true)/2147483648;}
 return {sampleRate:fmt.rate,channels};
}

/** H.264 codec strings by level; 1080×1920 needs level 4.0 at 30 fps and 4.2 at 60 fps. */
const AVC=['avc1.640028','avc1.64002a','avc1.640033','avc1.4d0033','avc1.42e033'];

/** WebCodecs H.264 config supported here for the size and rate, or null. */
export async function videoConfig(width,height,fps,bitrate){
 if(typeof VideoEncoder==='undefined')return null;
 for(const codec of AVC){
  const config={codec,width,height,framerate:fps,bitrate,latencyMode:'quality',avc:{format:'avc'}};
  try{if((await VideoEncoder.isConfigSupported(config)).supported)return config;}catch{}
 }
 return null;
}

/**
 * Encode `count` frames into an MP4. `draw(i)` renders frame i and returns the canvas to capture.
 * Frames carry exact timestamps (i / fps), so the file has exactly `count` frames at `fps`.
 * Returns {bytes: Uint8Array, codec}. Throws if WebCodecs cannot encode H.264 here (see `videoConfig`).
 */
export async function encodeVideo({count,fps,width,height,draw,bitrate=fps>30?20e6:12e6,onProgress,signal,config=null}){
 config??=await videoConfig(width,height,fps,bitrate);
 if(!config)throw new Error('H.264 encoding through WebCodecs is not available in this browser');
 const target=new ArrayBufferTarget();
 const muxer=new Muxer({target,video:{codec:'avc',width,height,frameRate:fps},fastStart:'in-memory'});
 let failure=null;
 const encoder=new VideoEncoder({output:(chunk,meta)=>muxer.addVideoChunk(chunk,meta),error:e=>{failure=e;}});
 encoder.configure(config);
 const us=1e6/fps,keyEvery=Math.round(fps*2);
 for(let i=0;i<count;i++){
  if(signal?.aborted)throw new Error('Export cancelled');
  if(failure)throw failure;
  const canvas=await draw(i);
  const frame=new VideoFrame(canvas,{timestamp:Math.round(i*us),duration:Math.round(us)});
  encoder.encode(frame,{keyFrame:i%keyEvery===0});frame.close();
  // Back-pressure: keep the encoder queue short so memory stays bounded.
  while(encoder.encodeQueueSize>4)await new Promise(r=>setTimeout(r,1));
  onProgress?.(i+1,count);
 }
 await encoder.flush();encoder.close();
 if(failure)throw failure;
 muxer.finalize();
 return {bytes:new Uint8Array(target.buffer),codec:config.codec};
}

/**
 * Fallback when WebCodecs is missing: hand every frame to a host sink (for example a dev-server endpoint
 * that pipes PNG frames into ffmpeg). `sink` = {begin({fps,width,height,count}), frame(i, blob), end()}.
 */
export async function streamFrames({count,fps,width,height,draw,sink,onProgress,signal}){
 await sink.begin({fps,width,height,count});
 for(let i=0;i<count;i++){
  if(signal?.aborted)throw new Error('Export cancelled');
  const canvas=await draw(i);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
  await sink.frame(i,blob);onProgress?.(i+1,count);
 }
 return sink.end();
}
