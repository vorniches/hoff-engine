import test from 'node:test';
import assert from 'node:assert/strict';
import { alignWords, scriptSubtitles, tokens } from '../../src/story/align.js';
import { createWarp, fitWarp, identityWarp, warpBeats, warpSheet } from '../../src/story/warp.js';
import { levelEnvelope, lineEdges, planVoice, selectTakes } from '../../src/story/voice.js';
import { encodeWav, decodeWav, frameCount } from '../../src/story/export.js';

const beats=[
  {id:'a',t:0,end:4,vo:'Cellebrite announces it can crack Signal.'},
  {id:'b',t:4,end:10,vo:'Moxie reads the news and decides to look into it.'},
  {id:'c',t:10,end:14,vo:'Never leave your spy gear lying around.'},
];
// Transcribed words at a steady pace from `start`, with small recognition slips.
const say=(text,start,rate=.4)=>tokens(text).map((w,i)=>({text:w,start:start+i*rate,end:start+i*rate+.3}));

test('tokens drop punctuation and case and spell small numbers', () => {
  assert.deepEqual(tokens("Signal's creator – 2 phones!"),['signals','creator','two','phones']);
});

test('words align to the beats they were spoken in, despite slips and extra words', () => {
  const words=[...say('Cellebrite announces it can crack Signal',.5),...say('um Moxie reed the news and decides to look into it',4.2),...say('Never leave your spy gear lying around',10.1)];
  const {beats:aligned,coverage}=alignWords(beats,words);
  assert.ok(coverage>.9,`coverage ${coverage}`);
  assert.equal(aligned[0].start,.5);
  assert.ok(Math.abs(aligned[1].start-4.6)<1e-9,'the filler word is not part of the beat');
  assert.ok(aligned[2].start>=10.1&&aligned[2].end<=13);
});

test('identity warp maps time to itself', () => {
  const w=identityWarp(10);
  assert.equal(w.identity,true);assert.equal(w.toStory(3.3),3.3);assert.equal(w.toOutput(3.3),3.3);
});

test('a warp stretches within the limit and holds beyond it, never changing story order', () => {
  const voice=[{id:'a',start:.4,end:3.6},{id:'b',start:4.4,end:12},{id:'c',start:13,end:16}];
  const {warp,report}=fitWarp(beats,voice,{maxStretch:.2,lead:.25,tail:1});
  const b=report.find(r=>r.id==='b');
  assert.ok(b.hold>0,'beat b holds its last frame');
  assert.equal(b.stretch,1.2);
  let prev=-1;for(let t=0;t<=warp.duration;t+=.01){const s=warp.toStory(t);assert.ok(s>=prev-1e-9,'monotonic');prev=s;}
  assert.ok(Math.abs(warp.duration-17)<1e-9);
  // Each beat's picture starts just before its line, or mid-pause when the pause is short.
  const out=warpBeats(beats,warp);
  assert.ok(Math.abs(out[1].t-4)<1e-9,`beat b starts at ${out[1].t}`);
  assert.ok(Math.abs(warp.toOutput(4)-out[1].t)<1e-9);
});

test('the last beat never plays faster than authored', () => {
  const voice=[{id:'a',start:.3,end:3.5},{id:'b',start:4.2,end:9.6},{id:'c',start:10.2,end:11}];
  const {warp,report}=fitWarp(beats,voice);
  assert.equal(report.at(-1).fast,false);
  assert.ok(Math.abs(warp.duration-(report.at(-1).output[0]+4))<1e-3);
});

test('a voice much shorter than the picture is reported as fast', () => {
  const voice=[{id:'a',start:.2,end:1},{id:'b',start:1.5,end:3},{id:'c',start:3.5,end:5}];
  const {report}=fitWarp(beats,voice);
  assert.ok(report.find(r=>r.id==='b').fast);
});

test('warping a cue sheet moves events and keeps loops running through holds', () => {
  const warp=createWarp([{out0:0,out1:6,story0:0,story1:5},{out0:6,out1:8,story0:5,story1:5,hold:true},{out0:8,out1:13,story0:5,story1:10}]);
  const sheet={events:[{t:2.5,sound:'x'},{t:7,sound:'y'}],loops:[{t0:1,t1:5,sound:'typing'},{t0:0,t1:10,sound:'bed',bed:true}]};
  const w=warpSheet(sheet,warp);
  assert.equal(w.events[0].t,3);assert.equal(w.events[1].t,10);
  assert.equal(w.loops.find(l=>l.sound==='typing').t1,8);
  assert.equal(w.loops.find(l=>l.sound==='bed').t1,13);
});

test('beat takes are laid out one after another with their picture length', () => {
  const takes=[{file:'vo/a.1.wav',mode:'beat',beat:'a',storyStart:-.5,duration:5,recordedAt:1},{file:'vo/b.1.wav',mode:'beat',beat:'b',storyStart:3.5,duration:8,recordedAt:2},{file:'vo/c.1.wav',mode:'beat',beat:'c',storyStart:9.5,duration:5,recordedAt:3},{file:'vo/a.2.wav',mode:'beat',beat:'a',storyStart:-.5,duration:5,recordedAt:4}];
  const sources=selectTakes(takes,beats);
  assert.equal(sources[0].file,'vo/a.2.wav');
  const transcripts={'vo/a.2.wav':say(beats[0].vo,1),'vo/b.1.wav':say(beats[1].vo,1.2),'vo/c.1.wav':say(beats[2].vo,.8)};
  const plan=planVoice(beats,sources,transcripts);
  assert.equal(plan.mode,'beat');assert.equal(plan.coverage,1);
  for(let i=1;i<plan.voice.length;i++)assert.ok(plan.voice[i].start>plan.voice[i-1].end,'lines do not overlap');
  // The clip is placed so its first word lands on the planned line start.
  const c=plan.clips[1];assert.ok(Math.abs(c.at+(1.2-c.from)-plan.voice[1].start)<1e-9);
  const {warp}=fitWarp(beats,plan.voice);assert.ok(warp.duration>plan.voice.at(-1).end);
});

test('each beat uses its selected take, otherwise its newest one', () => {
  const takes=[{file:'vo/a.1.wav',mode:'beat',beat:'a',recordedAt:1},{file:'vo/full.1.wav',mode:'full',storyStart:0,duration:15,recordedAt:2},{file:'vo/a.2.wav',mode:'beat',beat:'a',recordedAt:3}];
  assert.deepEqual(selectTakes(takes,beats).map(t=>t.file),['vo/a.2.wav','vo/full.1.wav','vo/full.1.wav']);
  assert.deepEqual(selectTakes(takes,beats,{a:'vo/a.1.wav',b:'vo/gone.wav'}).map(t=>t.file),['vo/a.1.wav','vo/full.1.wav','vo/full.1.wav']);
  // A beat take never voices another beat; without takes a beat stays silent.
  assert.deepEqual(selectTakes(takes.slice(0,1),beats,{b:'vo/a.1.wav'}).map(t=>t?.file??null),['vo/a.1.wav',null,null]);
  // A beat taken off its take stays silent, even with takes available.
  assert.deepEqual(selectTakes(takes,beats,{b:null}).map(t=>t?.file??null),['vo/a.2.wav',null,'vo/full.1.wav']);
});

test('a whole-script take mixes with beat takes and keeps its own pauses', () => {
  const words=[...say(beats[0].vo,.5),...say(beats[1].vo,5.5),...say(beats[2].vo,11)];
  const full={file:'vo/full.1.wav',mode:'full',storyStart:0,duration:15,recordedAt:1};
  const a2={file:'vo/a.2.wav',mode:'beat',beat:'a',storyStart:-.3,duration:4,recordedAt:2};
  const all=planVoice(beats,[full,full,full],{[full.file]:words});
  assert.equal(all.mode,'full');assert.equal(all.clips.length,1,'one take played straight through');
  assert.ok(Math.abs((all.voice[1].start-all.voice[0].start)-(5.5-.5))<1e-9,'recorded spacing kept');
  const mixed=planVoice(beats,[a2,full,full],{[full.file]:words,[a2.file]:say(beats[0].vo,.4)});
  assert.equal(mixed.mode,'mixed');assert.equal(mixed.coverage,1);
  assert.deepEqual(mixed.clips.map(c=>c.file),['vo/a.2.wav','vo/full.1.wav']);
  assert.ok(mixed.clips[1].from>=words.find(w=>w.start>=5.5).start-.3-1e-9,'the whole-script take starts at beat b');
});

test('missing beats stay silent with their picture length; untranscribed takes play where recorded', () => {
  const full={file:'vo/full.1.wav',mode:'full',storyStart:-1,duration:16,recordedAt:1};
  const plan=planVoice(beats,[null,full,full],{[full.file]:[...say(beats[1].vo,6.5),...say(beats[2].vo,11)]});
  assert.deepEqual(plan.missing,['a']);assert.ok(Math.abs(plan.voice[1].start-plan.voice[0].start-(beats[0].end-beats[0].t))<.5);
  const raw=planVoice(beats,[null,full,full],{});
  assert.equal(raw.unaligned,true);assert.equal(raw.voice,null);
  assert.deepEqual(raw.clips,[{file:full.file,at:beats[1].t,story:beats[1].t,from:beats[1].t+1,to:beats[2].end+1}]);
});

test('notes in square brackets are not part of the spoken text', () => {
  assert.deepEqual(tokens('Hello [pause, slow] world'),['hello','world']);
  const {beats:[span]}=alignWords([{id:'a',vo:'[breathe] Hello world'}],say('Hello world',0));
  assert.equal(span.matched,2);assert.equal(span.total,2);
});

test('a line is cut where its sound starts and ends, and manual trims win', () => {
  // 48 kHz: a breath (quiet noise) 1.0–1.4 s, speech 1.6–3.0 s, silence after.
  const sr=48000,x=new Float32Array(sr*4);
  for(let i=0;i<x.length;i++){const t=i/sr;x[i]=t>=1&&t<1.4?.004*Math.sin(i*1.3):t>=1.6&&t<3?.3*Math.sin(i*.07):0;}
  const env=levelEnvelope(x,sr),take={file:'vo/a.1.wav',mode:'beat',duration:4};
  // The recogniser puts the first word 0.15 s late and the last one early.
  const auto=lineEdges(take,{start:1.75,end:2.8},env);
  assert.ok(auto.from>1.45&&auto.from<1.6,`starts just before the speech, after the breath: ${auto.from}`);
  assert.ok(auto.to>=3&&auto.to<=3.15,`ends after the speech: ${auto.to}`);
  assert.deepEqual(lineEdges({...take,trim:{in:1.2,out:3.5}},{start:1.75,end:2.8},env),{from:1.2,to:3.5});
  // On a whole-script take a trim only bounds the line.
  assert.equal(lineEdges({...take,mode:'full',trim:{in:1.2}},{start:1.75,end:2.8},env).from,auto.from);
});

test('beat endings survive quiet gaps and words missing from the transcript', () => {
  const sr=48000,x=new Float32Array(sr*6);
  // Recognised speech ends at 2 s; the missed final word follows a pause beyond the old search limit.
  for(let i=0;i<x.length;i++){
    const t=i/sr;
    if((t>=1&&t<2)||(t>=3.1&&t<4.5))x[i]=.3*Math.sin(i*.07);
  }
  const env=levelEnvelope(x,sr),take={file:'vo/a.wav',mode:'beat',beat:'a',duration:6};
  const span={start:1,end:2};
  const edge=lineEdges(take,span,env);
  assert.ok(edge.to>=4.5&&edge.to<4.7,`keeps the missed word and trims trailing silence: ${edge.to}`);
  assert.equal(lineEdges(take,span).to,6,'keeps the ending while the envelope is loading');
  assert.equal(lineEdges({...take,trim:{out:3.5}},span,env).to,3.5,'explicit end trim wins');
  assert.ok(lineEdges({...take,mode:'full'},span,env).to<3,'whole-script lines retain separate boundaries');

  const bs=[{id:'a',t:0,end:2,vo:'Hello world'},{id:'b',t:2,end:4,vo:'Next line'}];
  const next={file:'vo/b.wav',mode:'beat',beat:'b',duration:2};
  const plan=planVoice(bs,[take,next],{[take.file]:say('Hello world',1),[next.file]:say('Next line',.3)},{envelopes:{[take.file]:env}});
  const [first,second]=plan.clips,clipEnd=first.at+first.to-first.from;
  assert.ok(plan.voice[0].end>=clipEnd,'picture timing includes the audible ending');
  assert.ok(second.at>=clipEnd,'the following take starts after the ending');
  const {warp}=fitWarp(bs,plan.voice);
  assert.ok(warp.toOutput(2)>=clipEnd,'the next picture waits for the ending');
});

test('subtitles keep the script as written and take their timing from the voice', () => {
  const bs=[{id:'a',vo:'2020. Cellebrite, a phone-hacking company [slow] – cracks Signal.'},{id:'b',vo:'Nobody heard this.'}];
  const heard=[{text:'Twenty',start:0,end:.3},{text:'twenty.',start:.3,end:.6},{text:'Celebrite,',start:1,end:1.5},{text:'a',start:1.6,end:1.7},{text:'phone',start:1.8,end:2},{text:'hacking',start:2,end:2.3},{text:'company',start:2.4,end:2.9},{text:'cracks',start:3.1,end:3.4},{text:'signal.',start:3.5,end:3.9}];
  const subs=scriptSubtitles(bs,heard);
  assert.equal(subs.length,1,'a beat nobody heard is left out');
  const [s0]=subs;
  assert.equal(s0.text,'2020. Cellebrite, a phone-hacking company – cracks Signal.');
  assert.deepEqual(s0.words.map(w=>w.text),['2020.','Cellebrite,','a','phone-hacking','company –','cracks','Signal.']);
  const w=Object.fromEntries(s0.words.map(x=>[x.text,x]));
  assert.equal(w['Cellebrite,'].start,1);assert.equal(w['phone-hacking'].start,1.8);assert.equal(w['phone-hacking'].end,2.3);
  // "2020" was heard as words the matcher cannot pair: it is placed before the first heard word.
  assert.ok(w['2020.'].end<=1&&w['2020.'].start>=0);
  assert.equal(s0.end,3.9);
});

test('WAV round trip keeps samples and rate', () => {
  const data=new Float32Array([0,.5,-.5,1,-1]);
  const blob=encodeWav({numberOfChannels:1,sampleRate:48000,getChannelData:()=>data});
  return blob.arrayBuffer().then(buf=>{const w=decodeWav(buf);assert.equal(w.sampleRate,48000);assert.deepEqual([...w.channels[0]],[...data]);});
});

test('an export has duration × fps frames', () => {
  assert.equal(frameCount(57,30),1710);assert.equal(frameCount(57,60),3420);
});
