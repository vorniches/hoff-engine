/**
 * Voice recording for the story player: raw PCM from a chosen input device, captured on the same
 * AudioContext that plays the story, so every take knows the context time of its first sample.
 */

// The capture worklet collects samples into blocks of BLOCK frames (fewer messages for a busy page) and,
// when told to stop, sends what it holds and then 'done'. Messages on a port arrive in order, so once
// 'done' is in, every sample of the take is too, however far behind the page's main thread is.
const BLOCK=4096;
const WORKLET=`class Capture extends AudioWorkletProcessor{
 constructor(){super();this.on=false;this.buf=new Float32Array(${BLOCK});this.n=0;this.frame=0;
  this.port.onmessage=e=>{
   if(e.data==='start'){this.on=true;this.n=0;}
   else if(e.data==='stop'){if(this.on)this.flush();this.on=false;this.port.postMessage({done:true});}
  };}
 flush(){if(this.n){this.port.postMessage({frame:this.frame,data:this.buf.slice(0,this.n)});this.n=0;}}
 process(inputs){const c=inputs[0]&&inputs[0][0];if(this.on&&c){
  let i=0;while(i<c.length){
   if(this.n===0)this.frame=currentFrame+i;
   const k=Math.min(c.length-i,${BLOCK}-this.n);this.buf.set(c.subarray(i,i+k),this.n);this.n+=k;i+=k;
   if(this.n===${BLOCK})this.flush();
  }}
  return true;}
}
registerProcessor('story-capture',Capture);`;

const DEVICE_KEY='hoff.story.inputDevice';

/** Audio input devices; labels appear once the page has microphone permission. */
export async function listInputs(){
 const all=await navigator.mediaDevices.enumerateDevices();
 return all.filter(d=>d.kind==='audioinput').map(d=>({id:d.deviceId,label:d.label||'Microphone'}));
}
export const rememberedInput=()=>localStorage.getItem(DEVICE_KEY);

/**
 * Open an input on `ctx`. Returns {level(), start(), stop() -> take, close(), device, latency}.
 * Processing that colours a voice-over (echo cancellation, noise suppression, auto gain) is off.
 */
export async function openInput(ctx,deviceId=rememberedInput()){
 const stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:deviceId?{exact:deviceId}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});
 const track=stream.getAudioTracks()[0],settings=track.getSettings();
 if(settings.deviceId)localStorage.setItem(DEVICE_KEY,settings.deviceId);
 const url=URL.createObjectURL(new Blob([WORKLET],{type:'text/javascript'}));
 await ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
 const source=ctx.createMediaStreamSource(stream),node=new AudioWorkletNode(ctx,'story-capture',{numberOfInputs:1,numberOfOutputs:0});
 // The meter (and the silence detection reading it) listens above 80 Hz: inaudible rumble is not the voice.
 const highpass=new BiquadFilterNode(ctx,{type:'highpass',frequency:80,Q:Math.SQRT1_2});
 const meter=ctx.createAnalyser();meter.fftSize=1024;source.connect(highpass).connect(meter);source.connect(node);
 // A silent path to the output keeps the analyser pulled by the graph; the microphone is never heard.
 const sink=ctx.createGain();sink.gain.value=0;meter.connect(sink).connect(ctx.destination);
 const buf=new Float32Array(meter.fftSize);
 let chunks=[],firstFrame=null,stopped=null;
 node.port.onmessage=e=>{
  if(e.data.done){stopped?.();stopped=null;return;}
  if(firstFrame===null)firstFrame=e.data.frame;chunks.push(e.data.data);
 };
 const latency=Number(settings.latency)||0;
 return {
  device:{id:settings.deviceId,label:track.label},latency,sampleRate:ctx.sampleRate,
  /** Peak input level in dBFS over the last ~20 ms. */
  level(){meter.getFloatTimeDomainData(buf);let p=0;for(const v of buf)p=Math.max(p,Math.abs(v));return 20*Math.log10(p+1e-9);},
  start(){chunks=[];firstFrame=null;node.port.postMessage('start');},
  /** Stop capturing. Returns {samples, sampleRate, startTime}: startTime is the context time of the first sample, corrected for input latency. */
  async stop(){
   // Wait for the worklet's 'done': the last samples are on their way behind it. The timeout only guards
   // against a worklet that is gone.
   await new Promise(r=>{stopped=r;node.port.postMessage('stop');setTimeout(()=>{if(stopped===r){stopped=null;r();}},5000);});
   const n=chunks.reduce((s,c)=>s+c.length,0),samples=new Float32Array(n);let o=0;for(const c of chunks){samples.set(c,o);o+=c.length;}
   return {samples,sampleRate:ctx.sampleRate,startTime:(firstFrame??0)/ctx.sampleRate-latency};
  },
  close(){node.port.onmessage=null;source.disconnect();node.disconnect();highpass.disconnect();meter.disconnect();sink.disconnect();for(const t of stream.getTracks())t.stop();},
 };
}
