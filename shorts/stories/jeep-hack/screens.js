/**
 * The Jeep's Uconnect 8.4 touch screen (2014 Cherokee): a status bar (time, outside temperature), the
 * active page, and the row of soft keys along the bottom, as on the car. Pages, from the `screen` state:
 * - 'radio': FM, the station's frequency large, six presets.
 * - 'hiphop': the radio retuned by the hackers, the volume bar pinned at the top of its scale.
 * - 'hackers': the photo the hackers put on the screen (`hackers.jpg`, a frame of the couch scene).
 * - 'update': the software update from the USB stick, a progress bar.
 * The words are the ones the car shows; nothing else is written.
 */
let photo=null;
export async function prepare(){
 if(photo)return;
 photo=new Image();photo.src=new URL('./hackers.jpg',import.meta.url).href;
 await photo.decode().catch(()=>{photo=null;});
}

const KEYS=['Radio','Media','Climate','Nav','Phone','Apps'];
function chrome(ctx,w,h,active){
 ctx.fillStyle='#07090c';ctx.fillRect(0,0,w,h);
 // Status bar.
 ctx.fillStyle='#14181e';ctx.fillRect(0,0,w,h*.11);
 ctx.fillStyle='#c8d0da';ctx.font=`${h*.07}px Arial, sans-serif`;ctx.textBaseline='middle';
 ctx.textAlign='left';ctx.fillText('2:47 PM',w*.03,h*.056);ctx.textAlign='right';ctx.fillText('91°F',w*.97,h*.056);
 // Soft keys.
 const kw=w/KEYS.length,y0=h*.83;
 ctx.fillStyle='#101318';ctx.fillRect(0,y0,w,h-y0);
 KEYS.forEach((k,i)=>{
  if(k===active){ctx.fillStyle='#1d3f6e';ctx.fillRect(i*kw+2,y0+2,kw-4,h-y0-4);}
  ctx.fillStyle=k===active?'#ffffff':'#9aa4b0';ctx.font=`${h*.062}px Arial, sans-serif`;ctx.textAlign='center';ctx.fillText(k,i*kw+kw/2,y0+(h-y0)/2);
  if(i)ctx.fillStyle='#262c34',ctx.fillRect(i*kw,y0+4,1,h-y0-8);
 });
}
function radio(ctx,w,h,freq,vol){
 chrome(ctx,w,h,'Radio');
 ctx.fillStyle='#7fb2ff';ctx.font=`bold ${h*.075}px Arial, sans-serif`;ctx.textAlign='left';ctx.fillText('FM',w*.05,h*.2);
 ctx.fillStyle='#ffffff';ctx.font=`bold ${h*.26}px Arial, sans-serif`;ctx.textAlign='center';ctx.fillText(freq,w*.42,h*.38);
 // Presets.
 const presets=['88.5','92.3','97.1','101.1','104.1','106.5'];
 presets.forEach((p,i)=>{const x=w*.05+i*w*.15,y=h*.6;ctx.fillStyle=p===freq?'#1d3f6e':'#161b22';ctx.fillRect(x,y,w*.13,h*.14);
  ctx.fillStyle=p===freq?'#ffffff':'#aab4c0';ctx.font=`${h*.06}px Arial, sans-serif`;ctx.fillText(p,x+w*.065,y+h*.07);});
 // Volume.
 ctx.fillStyle='#161b22';ctx.fillRect(w*.8,h*.17,w*.14,h*.38);
 ctx.fillStyle=vol>.9?'#ff6a3a':'#5fa0ff';ctx.fillRect(w*.83,h*.53-h*.33*vol,w*.08,h*.33*vol);
 ctx.fillStyle='#c8d0da';ctx.font=`${h*.055}px Arial, sans-serif`;ctx.fillText(`VOL ${Math.round(vol*38)}`,w*.87,h*.135);
}
export function drawUconnect(ctx,state,w,h){
 if(state==='radio')return radio(ctx,w,h,'88.5',.28);
 if(state==='hiphop')return radio(ctx,w,h,'104.1',1);
 if(state==='hackers'){
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  if(photo)ctx.drawImage(photo,0,0,w,h);
  return;
 }
 if(state==='update'||state==='update2'){
  chrome(ctx,w,h,'Apps');
  ctx.fillStyle='#ffffff';ctx.font=`bold ${h*.085}px Arial, sans-serif`;ctx.textAlign='center';ctx.fillText('Software Update',w/2,h*.26);
  ctx.fillStyle='#aab4c0';ctx.font=`${h*.06}px Arial, sans-serif`;ctx.fillText('Installing from USB device',w/2,h*.38);
  const p=state==='update'?.12:.46;
  ctx.fillStyle='#161b22';ctx.fillRect(w*.12,h*.48,w*.76,h*.07);ctx.fillStyle='#5fa0ff';ctx.fillRect(w*.12,h*.48,w*.76*p,h*.07);
  ctx.fillStyle='#c8d0da';ctx.fillText('Do not turn off the vehicle',w/2,h*.68);
  return;
 }
 chrome(ctx,w,h,'Nav');
}
