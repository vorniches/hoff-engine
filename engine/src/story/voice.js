import { alignWords, tokens } from './align.js';

/**
 * Voice-over planning: which take voices each beat, where each line sits in output time and where each
 * beat's line starts and ends. The plan feeds `fitWarp` (picture follows the voice) and the voice stem
 * of the export.
 *
 * A take is {file, mode: 'full'|'beat', beat?, n, storyStart, duration, recordedAt}; `storyStart` is the
 * story time under the take's first sample when it was recorded. A beat take voices its own beat; a
 * whole-script take can voice any beat it contains. Every beat picks its own take, so beats from
 * different takes mix freely.
 */

/** Words of a take that belong to one beat's text, by alignment against that text alone. */
function speechSpan(beat,words){
 const {beats:[span]}=alignWords([beat],words);
 if(!words.length)return null;
 // A beat take holds one line: it is everything the reader said, from the first heard word to the last.
 // Words that do not match the text (a misheard word, a line read in other words) are still the line,
 // so they are never cut off; the match count only says how close the reading is to the text.
 return {start:words[0].start,end:words.at(-1).end,matched:span.matched,total:span.total||tokens(beat.vo).length};
}

/**
 * Where each beat is spoken inside `take` (take time), from its transcript `words`:
 * an array parallel to `beats` with {start, end, matched, total} or null where the take does not voice the beat.
 */
export function takeSpans(take,beats,words){
 words=fitWords(words,take.duration);
 if(take.mode==='beat')return beats.map(b=>b.id===take.beat?speechSpan(b,words):null);
 const {beats:spans}=alignWords(beats,words);
 return spans.map(s=>s.matched>0?{start:s.start,end:s.end,matched:s.matched,total:s.total}:null);
}

/**
 * The recogniser sometimes stretches word times past the end of the recording (a 5.9 s take transcribed
 * up to 12.5 s). Speech never outlasts its take, so such a transcript is squeezed linearly from its first
 * word to the end of the take; a transcript that fits is returned as it is.
 */
export function fitWords(words,duration){
 const last=words.at(-1)?.end??0;
 if(!(duration>0)||last<=duration)return words;
 const a=Math.min(words[0].start,duration),k=(duration-a)/Math.max(1e-6,last-a),f=t=>a+Math.max(0,t-a)*k;
 return words.map(w=>({...w,start:f(w.start),end:f(w.end)}));
}

/**
 * Level envelope of a take for finding where speech really starts and ends: RMS in dBFS over 10 ms windows,
 * after an 80 Hz high-pass (a USB microphone can carry strong inaudible rumble that would hide every pause).
 * `samples` is one channel. Returns {rate, db, floor}; `floor` is the noise level (10th percentile).
 */
export function levelEnvelope(samples,sampleRate,rate=100){
 // RBJ biquad high-pass, Q = 0.707.
 const w0=2*Math.PI*80/sampleRate,al=Math.sin(w0)/(2*Math.SQRT1_2),c=Math.cos(w0),a0=1+al;
 const b0=(1+c)/2/a0,b1=-(1+c)/a0,b2=b0,a1=-2*c/a0,a2=(1-al)/a0;
 let x1=0,x2=0,y1=0,y2=0;
 const n=Math.floor(samples.length*rate/sampleRate),db=new Float32Array(n),w=sampleRate/rate;
 for(let i=0;i<n;i++){
  let sum=0;const a=Math.floor(i*w),b=Math.floor((i+1)*w);
  for(let k=a;k<b;k++){const x=samples[k],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;sum+=y*y;}
  db[i]=10*Math.log10(sum/Math.max(1,b-a)+1e-12);
 }
 const sorted=[...db].sort((x,y)=>x-y);
 return {rate,db,floor:sorted[Math.floor(sorted.length*.1)]??-120};
}

/**
 * Where to cut a line out of its take, around the recognised words `span` (take time). Without an envelope:
 * `pre` before the first word and `post` after the last. With one, the cut follows the sound: back from the
 * first word only while it is still speech-loud (the recogniser can place a word a little late), so a breath
 * or a click before the line stays out; forward from the last word while the voice is still decaying.
 * A manual trim on the take ({in, out}, take time) wins, see below.
 */
export function lineEdges(take,span,env,{pre=.3,post=.35,drop=26,tailDrop=30}={}){
 let from=Math.max(0,span.start-pre),to=Math.min(take.duration,span.end+post);
 // A beat recording contains a single line. Keep its ending even when transcription misses it.
 if(take.mode==='beat')to=take.duration;
 if(env?.db.length){
  // The recogniser often ends the last word before its sound does: look for the decay up to 0.8 s on.
  to=take.mode==='beat'?take.duration:Math.min(take.duration,span.end+Math.max(post,.8));
  const {rate,db}=env,i=s=>Math.max(0,Math.min(db.length-1,Math.round(s*rate)));
  let peak=-Infinity;for(let k=i(span.start);k<=i(span.end);k++)peak=Math.max(peak,db[k]);
  // Speech is what stands clearly above the take's own noise, whatever the microphone gain.
  const floor=env.floor??-120,head=Math.max(peak-drop,floor+10),tail=Math.max(peak-tailDrop,floor+6);
  let a=i(span.start);while(a>i(from)&&db[a-1]>=head)a--;
  let z=i(span.end);
  if(take.mode==='beat'){
   // Search back from the end: a quiet consonant or a pause can precede the final word.
   let k=i(to);while(k>z&&db[k]<tail)k--;z=k;
  }else while(z<i(to)&&db[z+1]>=tail)z++;
  // Never closer than 0.15 s to the last heard word: its decay is part of it.
  // 80 ms of the pause before the onset, so the clip's fade-in (sound.js) lands on silence, not on the line.
  from=Math.max(from,a/rate-.08);to=Math.min(to,Math.max(z/rate+.1,span.end+.15));
 }
 // A beat take holds one line: its trim is where that line starts and ends. A whole-script take holds them
 // all: its trim only bounds the usable part (the first line starts no earlier, the last ends no later).
 if(take.mode==='beat'){if(take.trim?.in!==undefined)from=take.trim.in;if(take.trim?.out!==undefined)to=take.trim.out;}
 else{if(take.trim?.in!==undefined)from=Math.max(from,take.trim.in);if(take.trim?.out!==undefined)to=Math.min(to,take.trim.out);}
 return {from:Math.max(0,from),to:Math.min(take.duration,Math.max(to,from+.05))};
}

/** Does `take` voice `beat`? Without a transcript a whole-script take is assumed to contain every beat. */
const voices=(take,beat,spans)=>take.mode==='beat'?take.beat===beat.id:!spans||Boolean(spans[beat.index]);

/**
 * The take of each beat: the one named in `selection` ({beatId: file}) if it still exists, none if the beat
 * was cleared (`null`), otherwise the newest take that voices the beat. `spans` maps file -> takeSpans() for transcribed takes.
 * Returns an array parallel to `beats` with a take or null.
 */
export function selectTakes(takes,beats,selection={},spans={}){
 const byFile=new Map(takes.map(t=>[t.file,t]));
 return beats.map((b,index)=>{
  if(selection[b.id]===null)return null;
  const chosen=byFile.get(selection[b.id]);
  if(chosen&&voices(chosen,{...b,index},spans[chosen.file]))return chosen;
  return takes.filter(t=>voices(t,{...b,index},spans[t.file])).reduce((a,t)=>!a||t.recordedAt>a.recordedAt?t:a,null);
 });
}

const modeOf=sources=>{
 const used=sources.filter(Boolean);
 if(!used.length)return 'none';
 if(used.every(t=>t===used[0])&&used[0].mode==='full')return 'full';
 return used.every(t=>t.mode==='beat')?'beat':'mixed';
};

/**
 * Plan the voice track. `sources`: take or null per beat (selectTakes). `transcripts` maps take file ->
 * words [{text, start, end}] in take time; a take missing from it is not transcribed yet.
 *
 * Aligned (every source transcribed): lines are laid out one after another in output time. A beat lasts
 * as long as its line needs, but not shorter than the picture can be compressed; consecutive beats from
 * the same whole-script take keep the pause that was recorded between them. A beat without a take keeps
 * its authored length and stays silent.
 * Unaligned: each clip plays where it was recorded, in story time, and the picture is not warped.
 *
 * `envelopes` maps take file -> levelEnvelope(), so lines are cut where the sound is (lineEdges).
 * Returns {mode, unaligned, voice: [{id, start, end, matched, total}] | null, clips: [{file, at, story, from, to}],
 * words, coverage, missing: [beat id]}; times are output times, except clip `story` (story time the clip was
 * recorded at) and `from`/`to` (inside the take).
 */
export function planVoice(beats,sources,transcripts,{pre=.3,post=.35,maxStretch=.2,envelopes={}}={}){
 const mode=modeOf(sources),missing=beats.filter((b,i)=>!sources[i]).map(b=>b.id);
 const unaligned=sources.some(t=>t&&!transcripts[t.file]);
 if(unaligned)return {mode,unaligned:true,voice:null,clips:unalignedClips(beats,sources),words:[],coverage:0,missing};
 const spans=new Map();
 for(const t of new Set(sources.filter(Boolean)))spans.set(t,takeSpans(t,beats,transcripts[t.file]));
 let cursor=0,matched=0,total=0,last=null;const voice=[],clips=[],words=[];
 beats.forEach((b,i)=>{
  const take=sources[i],span=take?spans.get(take)[i]:null,story=b.end-b.t,slot=cursor;
  if(!span){
   total+=tokens(b.vo).length;
   voice.push({id:b.id,start:slot+pre,end:Math.max(slot+pre,slot+story-post),matched:0,total:tokens(b.vo).length});
   cursor=slot+story;last=null;return;
  }
  matched+=span.matched;total+=span.total;
  const speech=span.end-span.start;
  const edge=lineEdges(take,span,envelopes[take.file],{pre,post});
  let start=slot+pre,clip=null;
  // The same whole-script take going on: keep the recorded pause, unless the previous picture would
  // have to play faster than it can.
  if(last&&last.take===take&&take.mode==='full'&&span.start>=last.span.end-1e-3){
   const going=last.voiceEnd+(span.start-last.span.end);
   if(going>=last.minNext){start=going;clip=last.clip;clip.to=edge.to;}
  }
  if(!clip){
   let from=edge.from;
   // A new clip of the take that just played starts no earlier than the previous clip ended.
   if(last&&last.take===take&&last.clip.to>from){const cut=Math.max(last.span.end,(last.span.end+span.start)/2);last.clip.to=Math.min(last.clip.to,cut);from=Math.max(from,last.clip.to);}
   clip={file:take.file,at:start-(span.start-from),story:take.storyStart+from,from,to:edge.to};
   clips.push(clip);
  }
  // The picture and following line must leave room for sound beyond the recognised last word.
  const voiceEnd=start+Math.max(speech,take.mode==='beat'?edge.to-span.start:0);
  voice.push({id:b.id,start,end:voiceEnd,matched:span.matched,total:span.total});
  for(const w of transcripts[take.file])if(w.start>=span.start-1e-3&&w.end<=span.end+1e-3)words.push({...w,start:w.start-span.start+start,end:w.end-span.start+start});
  const minNext=start-pre+story*(1-maxStretch);
  cursor=Math.max(voiceEnd+post,minNext);
  last={take,span,voiceEnd,clip,minNext};
 });
 return {mode,unaligned:false,voice,clips,words,coverage:total?matched/total:0,missing};
}

/** Clips at the story time they were recorded at: a beat take whole, a whole-script take per beat range. */
function unalignedClips(beats,sources){
 const clips=[];let last=null;
 beats.forEach((b,i)=>{
  const take=sources[i];if(!take){last=null;return;}
  if(take.mode==='beat'){
   const from=Math.max(0,-take.storyStart,take.trim?.in??0),to=Math.min(take.duration,take.trim?.out??take.duration);
   clips.push({file:take.file,at:take.storyStart+from,story:take.storyStart+from,from,to});last=null;return;
  }
  const from=Math.max(0,b.t-take.storyStart,take.trim?.in??0),to=Math.min(take.duration,b.end-take.storyStart,take.trim?.out??take.duration);
  if(to<=from){last=null;return;}
  if(last&&last.take===take&&Math.abs(last.clip.to-from)<1e-6){last.clip.to=to;return;}
  const clip={file:take.file,at:take.storyStart+from,story:take.storyStart+from,from,to};
  clips.push(clip);last={take,clip};
 });
 return clips;
}
