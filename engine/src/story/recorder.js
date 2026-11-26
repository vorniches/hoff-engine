/**
 * Voice recording for the story player: raw PCM from a chosen input device, captured on the same
 * AudioContext that plays the story, so every take knows the context time of its first sample.
 */

const WORKLET=`class Capture extends AudioWorkletProcessor{
 constructor(){super();this.on=false;this.port.onmessage=e=>{this.on=e.data==='start';if(this.on)this.first=true;};}
 process(inputs){const ch=inputs[0];if(this.on&&ch&&ch.length){
  const msg={frame:currentFrame,data:ch.map(c=>c.slice())};this.port.postMessage(msg);}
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
 let chunks=[],firstFrame=null;
 node.port.onmessage=e=>{if(firstFrame===null)firstFrame=e.data.frame;chunks.push(e.data.data[0]);};
 const latency=Number(settings.latency)||0;
 return {
  device:{id:settings.deviceId,label:track.label},latency,sampleRate:ctx.sampleRate,
  /** Peak input level in dBFS over the last ~20 ms. */
  level(){meter.getFloatTimeDomainData(buf);let p=0;for(const v of buf)p=Math.max(p,Math.abs(v));return 20*Math.log10(p+1e-9);},
  start(){chunks=[];firstFrame=null;node.port.postMessage('start');},
  /** Stop capturing. Returns {samples, sampleRate, startTime}: startTime is the context time of the first sample, corrected for input latency. */
  async stop(){
   node.port.postMessage('stop');await new Promise(r=>setTimeout(r,60));
   const n=chunks.reduce((s,c)=>s+c.length,0),samples=new Float32Array(n);let o=0;for(const c of chunks){samples.set(c,o);o+=c.length;}
   return {samples,sampleRate:ctx.sampleRate,startTime:(firstFrame??0)/ctx.sampleRate-latency};
  },
  close(){node.port.onmessage=null;source.disconnect();node.disconnect();highpass.disconnect();meter.disconnect();sink.disconnect();for(const t of stream.getTracks())t.stop();},
 };
}
