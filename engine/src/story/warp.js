/**
 * Time warp: a piecewise-linear map from output time (what the viewer sees and hears) to story time
 * (what the timeline evaluates). One segment per beat; a beat may also end in a hold, where story time
 * stays on the beat's last frame while the voice finishes.
 *
 * Everything that plays a story evaluates through the warp: picture (`toStory`), the sound cue sheet
 * (`warpSheet`, events moved with `toOutput`) and the export. Geometry is never touched, so the contact
 * check over story time stays valid.
 */

const HOLD_EPS=1e-3;

/** Identity warp for a story of `duration` seconds. */
export function identityWarp(duration){
 return createWarp([{out0:0,out1:duration,story0:0,story1:duration}]);
}

/**
 * Build a warp from contiguous segments [{out0, out1, story0, story1}] in output order.
 * A segment with story1 === story0 is a hold.
 */
export function createWarp(segments){
 const segs=segments.map(s=>({...s}));
 const duration=segs.at(-1).out1;
 const toStory=t=>{
  if(t<=segs[0].out0)return segs[0].story0;
  for(const s of segs){if(t<=s.out1){const u=s.out1>s.out0?(t-s.out0)/(s.out1-s.out0):1;return s.story0+(s.story1-s.story0)*u;}}
  return segs.at(-1).story1;
 };
 /** First output time at which the story reaches `s`. */
 const toOutput=s=>{
  for(const g of segs){
   if(g.story1===g.story0)continue;
   if(s<=g.story1+1e-9&&s>=g.story0-1e-9){const u=(s-g.story0)/(g.story1-g.story0);return g.out0+(g.out1-g.out0)*u;}
  }
  return s<=segs[0].story0?segs[0].out0:duration;
 };
 const identity=segs.length===1&&segs[0].out0===0&&segs[0].story0===0&&segs[0].out1===segs[0].story1;
 return {segments:segs,duration,toStory,toOutput,identity};
}

/**
 * Fit a warp so each beat's picture spans its voice.
 *
 * `beats`: story beats [{id, t, end}] (contiguous, story time).
 * `voice`: per beat output times [{id, start, end}] where the voice of that beat starts and ends.
 * Beat i occupies output [start_i - lead, start_{i+1} - lead]; the first beat starts at 0 and the last
 * ends `tail` after its voice, or later if that would play it faster than authored. Inside a beat, the picture runs at ratio = output / story length.
 * Within ±maxStretch it is a plain stretch. A longer voice stretches to the limit and then holds the
 * beat's last frame; a shorter one compresses past the limit and is reported, since only re-authoring
 * the beat keeps its motion natural.
 * Returns {warp, report: [{id, story, output, ratio, stretch, hold, fast}]}.
 */
export function fitWarp(beats,voice,{maxStretch=.2,lead=.25,tail=1.2}={}){
 const byId=new Map(voice.map(v=>[v.id,v]));
 const missing=beats.filter(b=>!byId.has(b.id)).map(b=>b.id);
 if(missing.length)throw new Error(`No voice for beats: ${missing.join(', ')}`);
 const bounds=[0];
 for(let i=1;i<beats.length;i++){
  const prev=byId.get(beats[i-1].id),cur=byId.get(beats[i].id);
  // Cut between beats just before the next line starts, but not before the previous line has ended.
  bounds.push(Math.max(prev.end,Math.min(cur.start-lead,(prev.end+cur.start)/2)));
 }
 // The last beat has no line after it: it ends `tail` after its voice, but never faster than authored.
 const lastStart=bounds.at(-1),lastStory=beats.at(-1).end-beats.at(-1).t;
 bounds.push(Math.max(byId.get(beats.at(-1).id).end+tail,lastStart+lastStory));
 const segments=[],report=[];
 beats.forEach((b,i)=>{
  const out0=bounds[i],out1=bounds[i+1],S=b.end-b.t,L=out1-out0,ratio=L/S;
  let entry={id:b.id,story:[b.t,b.end],output:[+out0.toFixed(3),+out1.toFixed(3)],ratio:+ratio.toFixed(3),stretch:+ratio.toFixed(3),hold:0,fast:false};
  if(ratio>1+maxStretch){
   // Stretch to the limit, then hold the last frame of the beat.
   const play=S*(1+maxStretch);
   segments.push({out0,out1:out0+play,story0:b.t,story1:b.end-HOLD_EPS});
   segments.push({out0:out0+play,out1,story0:b.end-HOLD_EPS,story1:b.end-HOLD_EPS,hold:true});
   entry={...entry,stretch:1+maxStretch,hold:+(L-play).toFixed(3)};
  }else{
   segments.push({out0,out1,story0:b.t,story1:b.end});
   if(ratio<1-maxStretch)entry.fast=true;
  }
  report.push(entry);
 });
 return {warp:createWarp(segments),report};
}

/** Move a cue sheet from story time to output time; sounds in a hold keep playing until it ends. */
export function warpSheet(sheet,warp){
 if(!warp||warp.identity)return sheet;
 const end=s=>{const o=warp.toOutput(s);
  // A loop that runs through a held frame keeps sounding for the whole hold.
  for(const g of warp.segments)if(g.hold&&Math.abs(g.story0-s)<.01)return g.out1;
  return o;};
 return {
  events:sheet.events.map(e=>({...e,t:warp.toOutput(e.t)})).sort((a,b)=>a.t-b.t),
  loops:sheet.loops.map(l=>({...l,t0:warp.toOutput(l.t0),t1:l.bed?warp.duration:end(l.t1)})).sort((a,b)=>a.t0-b.t0),
 };
}

/** Beats in output time. */
export function warpBeats(beats,warp){
 if(!warp||warp.identity)return beats.map(b=>({...b}));
 return beats.map((b,i)=>{
  const seg=warp.segments.filter(g=>g.story0>=b.t-1e-6&&g.story1<=b.end+1e-6);
  return {...b,t:seg[0]?.out0??warp.toOutput(b.t),end:seg.at(-1)?.out1??warp.toOutput(b.end),story:[b.t,b.end]};
 });
}
