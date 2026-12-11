const plans = import.meta.glob('../*/edit-plan.json', {import:'default'});
const edits = import.meta.glob('../*/review/rough-cut-edl.json', {import:'default'});
const diagrams = import.meta.glob('../*/inserts/ssh.html');
const logs = import.meta.glob('../*/recordings/*/takes.jsonl', {query:'?raw',import:'default'});
const voices = Object.keys(import.meta.glob('../*/recordings/*/voice.{webm,m4a}', {query:'?url'}));
const get = id => document.getElementById(id);
const episodes = Object.keys(plans).map(path=>path.split('/')[1]);
get('episode').replaceChildren(...episodes.map(id=>new Option(id,id)));
const requested=new URLSearchParams(location.search).get('episode');
if(episodes.includes(requested)) get('episode').value=requested;

async function show() {
  const id=get('episode').value;
  const plan=await plans['../'+id+'/edit-plan.json']();
  const names=new Map(plan.sequence.map(b=>[b.id,b.passage]));
  const tracks=await Promise.all(voices.filter(p=>p.startsWith('../'+id+'/')).sort().map(async (path,i)=>{
    const log=await logs[path.replace(/voice\.(webm|m4a)$/,'takes.jsonl')]?.();
    const block=log && JSON.parse(log.trim().split('\n')[0]).block;
    return new Option((i+1)+'. '+(names.get(block)||block||'Recording'),path);
  }));
  const movie='../'+id+'/review/rough-cut.mp4';
  const probe=await fetch(movie,{method:'HEAD',cache:'no-store'});
  const edit = await edits['../'+id+'/review/rough-cut-edl.json']?.();
  if(id!==get('episode').value)return;
  get('take').replaceChildren(...tracks);
  get('sources').hidden=!tracks.length;
  get('audio').pause();
  if(tracks.length)get('audio').src=tracks[0].value;
  const ready=probe.ok && probe.headers.get('content-type')?.includes('video/mp4');
  const player=get('movie');
  player.pause();
  player.hidden = !ready;
  player.style.display=ready?'block':'none';
  if(ready)player.src=movie;
  else {player.removeAttribute('src');player.load();}
  get('status').textContent=ready?'':'Awaiting assembled rough cut.';
  const chapters = (edit?.cuts ?? []).map(({ block, asset, timeline }) => {
    const time = Math.floor(timeline);
    const stamp = Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
    const label = names.get(block) ?? (asset?.includes('/intro/') ? 'Channel intro' : 'Channel outro');
    return new Option(stamp + '  ' + label, timeline);
  });
  get('chapter').replaceChildren(new Option('Choose a chapter', ''), ...chapters);
  const diagram = '../'+id+'/inserts/ssh.html';
  get('insert').hidden = !Object.hasOwn(diagrams, diagram);
  get('insert').href = diagram;
  get('navigation').hidden = !ready || !chapters.length;
}
get('chapter').onchange = () => {
  const selected = get('chapter').value;
  if (selected !== '') get('movie').currentTime = Number(selected);
};
get('take').onchange=()=>{get('audio').src=get('take').value;};
get('episode').onchange=show;
if(episodes.length) await show();
