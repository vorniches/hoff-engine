/**
 * Align transcribed words (with timestamps) to the story's beat texts.
 *
 * The transcript and the script are tokenised the same way, then aligned with an edit-distance DP
 * in which near-equal tokens (small spelling differences, numbers read out) cost less than a full
 * substitution. Every beat takes the first and last transcribed word matched into its text.
 */

const NUMBER_WORDS={'0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten'};

/** The words of a beat text that are read out: notes in [square brackets] are for the reader only. */
export function spoken(text){
 return String(text??'').replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim();
}

/** Lowercase word tokens without punctuation; notes in [square brackets] are skipped. */
export function tokens(text){
 return spoken(text).toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/).filter(Boolean).map(w=>NUMBER_WORDS[w]??w);
}

function similarity(a,b){
 if(a===b)return 1;
 if(/^\d+$/.test(a)||/^\d+$/.test(b))return 0; // "2020" vs "twenty" never aligns letter by letter
 const n=a.length,m=b.length;if(!n||!m)return 0;
 const d=Array.from({length:n+1},(_,i)=>[i,...Array(m).fill(0)]);for(let j=1;j<=m;j++)d[0][j]=j;
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 return 1-d[n][m]/Math.max(n,m);
}

/**
 * `beats`: [{id, vo}]; `words`: [{text, start, end}] in output time.
 * Returns {beats: [{id, start, end, matched, total}], coverage} where coverage is the share of script
 * tokens matched to a transcribed word. Beats without any matched word get times interpolated from
 * their neighbours and `matched: 0`.
 */
export function alignWords(beats,words){
 const script=[];beats.forEach((b,bi)=>{for(const w of tokens(b.vo))script.push({w,bi});});
 const match=matchTokens(script,words),n=script.length;
 const out=beats.map((b,bi)=>{
  const mine=script.map((s,k)=>s.bi===bi?match[k]:undefined).filter(x=>x!==undefined);
  const hit=mine.filter(Boolean);
  return {id:b.id,start:hit[0]?.start??null,end:hit.at(-1)?.end??null,matched:hit.length,total:mine.length};
 });
 // Fill beats nobody heard from their neighbours so the warp stays defined.
 out.forEach((b,i)=>{if(b.start!==null)return;
  const prev=out.slice(0,i).reverse().find(x=>x.start!==null),next=out.slice(i+1).find(x=>x.start!==null);
  b.start=prev?.end??0;b.end=next?.start??b.start+1;if(b.end<b.start)b.end=b.start;});
 const matched=match.filter(Boolean).length;
 return {beats:out,coverage:n?matched/n:0};
}

/**
 * Subtitles from the script itself, timed by the voice: one segment per beat with the beat's spoken text
 * as written (spelling, names, punctuation), each written word timed by the transcribed words it was
 * matched to; words nobody heard are spread between their heard neighbours.
 * `words`: transcribed [{text, start, end}] in output time. Returns [{id, start, end, text, words}];
 * beats without a single heard word are left out.
 */
export function scriptSubtitles(beats,words){
 const script=[],written=beats.map((b,bi)=>{
  const list=[];
  for(const piece of spoken(b.vo).split(/\s+/).filter(Boolean)){
   const toks=tokens(piece);
   // A dash or other mark with no word in it rides on the word before it.
   if(!toks.length&&list.length){list.at(-1).text+=` ${piece}`;continue;}
   if(!toks.length)continue;
   const first=script.length;for(const w of toks)script.push({w,bi});
   list.push({text:piece,toks:[first,script.length]});
  }
  return list;
 });
 const match=matchTokens(script,words);
 const out=[];
 written.forEach((list,bi)=>{
  const timed=list.map(d=>{const hit=match.slice(d.toks[0],d.toks[1]).filter(Boolean);return {text:d.text,start:hit[0]?.start??null,end:hit.at(-1)?.end??null};});
  if(!timed.some(w=>w.start!==null))return;
  // Spread unheard words over the gap between heard neighbours, by length.
  for(let i=0;i<timed.length;){
   if(timed[i].start!==null){i++;continue;}
   let j=i;while(j<timed.length&&timed[j].start===null)j++;
   const a=i>0?timed[i-1].end:Math.max(0,timed[j].start-.3*(j-i)),z=j<timed.length?timed[j].start:timed[i-1].end+.3*(j-i);
   const len=timed.slice(i,j).reduce((s,w)=>s+w.text.length,0)||1;let t=a;
   for(let k=i;k<j;k++){const d=(z-a)*timed[k].text.length/len;timed[k].start=t;timed[k].end=t+d;t+=d;}
   i=j;
  }
  const ws=timed.map(w=>({text:w.text,start:+w.start.toFixed(3),end:+Math.max(w.end,w.start+.05).toFixed(3)}));
  out.push({id:beats[bi].id,start:ws[0].start,end:ws.at(-1).end,text:ws.map(w=>w.text).join(' '),words:ws});
 });
 return out;
}

/** Edit-distance alignment of script tokens [{w}] to transcribed words: for each token the heard word or null. */
function matchTokens(script,words){
 const heard=[];for(const w of words)for(const tk of tokens(w.text))heard.push({w:tk,start:w.start,end:w.end});
 const n=script.length,m=heard.length,GAP=1;
 const cost=new Float64Array((n+1)*(m+1)),move=new Uint8Array((n+1)*(m+1)),at=(i,j)=>i*(m+1)+j;
 for(let i=1;i<=n;i++){cost[at(i,0)]=i*GAP;move[at(i,0)]=1;}
 for(let j=1;j<=m;j++){cost[at(0,j)]=j*GAP;move[at(0,j)]=2;}
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
  const s=similarity(script[i-1].w,heard[j-1].w),sub=cost[at(i-1,j-1)]+(s>=.7?1-s:1.6);
  const del=cost[at(i-1,j)]+GAP,ins=cost[at(i,j-1)]+GAP;
  if(sub<=del&&sub<=ins){cost[at(i,j)]=sub;move[at(i,j)]=s>=.7?3:4;}
  else if(del<=ins){cost[at(i,j)]=del;move[at(i,j)]=1;}
  else{cost[at(i,j)]=ins;move[at(i,j)]=2;}
 }
 const match=new Array(n).fill(null);
 for(let i=n,j=m;i>0||j>0;){const mv=move[at(i,j)];
  if(mv===3){match[i-1]=heard[j-1];i--;j--;}else if(mv===4){i--;j--;}else if(mv===1)i--;else j--;}
 return match;
}
