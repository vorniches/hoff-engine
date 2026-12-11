const el = id => document.getElementById(id);
const reader = el('reader');
const say = text => { el('message').textContent = text; };
async function api(url, data) {
  const response = await fetch(url, data === undefined ? {} : {method:'POST', body:data});
  if (!response.ok) throw Error(await response.text());
  return response.json();
}
let ep, index = 0, stream, analyser, context, recorder, session, started, offset, pending, failure;
let playing = false, previous = 0, remainder = 0, take = 1;
function enqueue(task) {
  pending = pending.then(async () => { if (!failure) await task(); }).catch(error => {
    failure = error;
    say('Disk save failed: ' + error.message);
    if (recorder?.state === 'recording') recorder.stop();
  });
}
function event(type, extra={}) {
  if (!session) return;
  const entry = JSON.stringify({type, ms:Math.round(performance.now()-started), block:ep.blocks[index].id, take, ...extra});
  enqueue(() => api('/sessions/'+session.id+'/event',entry));
}
function selectBlock(n, log=true) {
  if (!ep?.blocks[n]) return;
  index = n;
  el('block').value = n;
  el('text').replaceChildren(...ep.blocks[n].paragraphs.map(paragraph));
  reader.scrollTop = 0;
  remainder = 0;
  if (log) { take++; event('block'); }
}
// Each paragraph is edited in place and saved back into script.md shortly after typing stops.
const saving = new Map();
function paragraph(item) {
  const p = document.createElement('p');
  p.contentEditable = 'plaintext-only';
  p.spellcheck = true;
  p.textContent = item.text;
  p.addEventListener('keydown', e => {
    if (e.key === 'Enter') e.preventDefault();
    if (e.key === 'Escape') p.blur();
  });
  p.addEventListener('input', () => {
    clearTimeout(saving.get(item));
    saving.set(item, setTimeout(() => save(item, p), 700));
  });
  p.addEventListener('blur', () => { if (saving.has(item)) { clearTimeout(saving.get(item)); save(item, p); } });
  return p;
}
async function save(item, p) {
  saving.delete(item);
  const text = p.textContent.replace(/\s*\n\s*/g, ' ').trim();
  if (!text || text === item.text) return;
  try {
    const saved = await api('/episodes/'+ep.id+'/paragraphs/'+item.n, JSON.stringify({before:item.text, text}));
    item.text = saved.text;
    ep.blocks.forEach(b => { b.text = b.paragraphs.map(x => x.text).join('\n\n'); });
    event('edit', {paragraph:item.n, text:item.text});
    say('Saved to script.md');
  } catch (error) {
    say(error.message);
    if (/changed on disk/.test(error.message)) { const at = index; await loadEpisode(); selectBlock(Math.min(at, ep.blocks.length-1), false); }
  }
}
function toggleScroll(value) {
  playing = value;
  el('scroll').textContent = value ? 'Pause scroll · Space' : 'Play scroll · Space';
}
function frame(now) {
  if (playing && ep) {
    remainder += Math.min(now-previous,80)*Number(el('speed').value)/1000;
    const px = Math.floor(remainder);
    remainder -= px;
    reader.scrollTop += px;
    if (reader.scrollTop+reader.clientHeight >= reader.scrollHeight-1) toggleScroll(false);
  }
  if (analyser) {
    const bins = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(bins);
    el('meter').value = Math.max(...bins.map(x=>Math.abs(x-128)))/128;
  }
  if (session) el('clock').textContent = new Date(performance.now()-started).toISOString().slice(14,19);
  previous = now;
  requestAnimationFrame(frame);
}
async function loadEpisode() {
  const selected = el('episode').value;
  const data = await api('/episodes/'+selected);
  if (selected !== el('episode').value) return;
  ep = data;
  el('block').replaceChildren(...ep.blocks.map((b,i)=>new Option((i+1)+' / '+ep.blocks.length+' · '+b.title,i)));
  toggleScroll(false);
  selectBlock(0,false);
  el('record').disabled = !stream || !ep.blocks.length;
}
async function enableMic(device) {
  const fresh = await navigator.mediaDevices.getUserMedia({audio:{deviceId:device?{exact:device}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  stream?.getTracks().forEach(t=>t.stop());
  stream=fresh;
  context ||= new AudioContext();
  await context.resume();
  analyser=context.createAnalyser();
  analyser.fftSize=256;
  context.createMediaStreamSource(stream).connect(analyser);
  const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');
  el('mic').replaceChildren(...devices.map(d=>new Option(d.label,d.deviceId)));
  el('mic').value=stream.getAudioTracks()[0].getSettings().deviceId;
  el('record').disabled=!ep?.blocks.length;
  say('Microphone ready');
}
function lock(value) {
  for(const id of ['episode','mic','enable']) el(id).disabled=value;
}
async function record() {
  el('record').disabled=true;
  if(session) { recorder.stop(); return; }
  lock(true);
  try {
    const mimeType=['audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mimeType) throw Error('This browser needs WebM or MP4 audio recording support.');
    recorder=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:192000});
    session=await api('/episodes/'+ep.id+'/sessions',JSON.stringify({mime:mimeType}));
    pending=Promise.resolve(); offset=0; failure=null; take=1;
    recorder.ondataavailable=({data})=>{
      if(data.size) enqueue(async ()=>{
        await api('/sessions/'+session.id+'/audio?offset='+offset,data);
        offset+=data.size;
      });
    };
    recorder.onstop=async ()=>{
      el('record').disabled=true;
      toggleScroll(false);
      event('stop');
      await pending;
      say((failure?'Save interrupted. Check ':'Saved to ')+session.folder);
      session=null;
      lock(false);
      el('record').classList.remove('live');
      el('record').textContent='Record';
      el('record').disabled=false;
    };
    recorder.start(1000);
    started=performance.now();
    event('start');
    el('record').classList.add('live');
    el('record').textContent='Stop & save';
    say('Recording · clap once for camera sync');
  } catch(error) { lock(false); session=null; say(error.message); }
  el('record').disabled=false;
}
el('record').onclick=record;
el('enable').onclick=()=>enableMic().catch(e=>say(e.message));
el('mic').onchange=()=>enableMic(el('mic').value).catch(e=>say(e.message));
el('episode').onchange=()=>loadEpisode().catch(e=>say(e.message));
el('block').onchange=()=>selectBlock(Number(el('block').value));
el('prev').onclick=()=>selectBlock(index-1);
el('next').onclick=()=>selectBlock(index+1);
el('scroll').onclick=()=>toggleScroll(!playing);
el('retry').onclick=()=>{selectBlock(index,false);take++;event('retake');say('Back to start of block');};
el('mark').onclick=()=>{if(session){event('keep');say('Take marked to keep');}else say('Start recording to mark a take');};
for (const [id,unit] of [['size','px'],['width','vw'],['spacing',''],['speed','']]) {
  const control=el(id);
  control.value=localStorage.getItem('studio-'+id)||control.value;
  control.oninput=()=>{
    document.documentElement.style.setProperty('--'+id,(id==='spacing'?control.value/100:control.value)+unit);
    localStorage.setItem('studio-'+id,control.value);
  };
  control.oninput();
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select')||e.target.isContentEditable||e.repeat)return;
  const action={' ':'scroll',ArrowRight:'next',ArrowLeft:'prev',r:'retry',k:'mark'}[e.key];
  if(action){e.preventDefault();el(action).click();}
});
window.addEventListener('beforeunload',e=>{if(session){e.preventDefault();e.returnValue='';}});
requestAnimationFrame(frame);
try {
  const list=await api('/episodes');
  el('episode').replaceChildren(...list.map(e=>new Option(e.title,e.id)));
  if(list.length) await loadEpisode(); else say('Add an episode folder containing script.md');
} catch(error){say(error.message);}
