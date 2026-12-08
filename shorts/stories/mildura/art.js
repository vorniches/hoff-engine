/**
 * Everything printed or lit with words in the `mildura` short: the district map on the police station
 * wall, the phone's screens, the road signs, the street directory's cover and the folding road map.
 * Words exist only where they exist in the world.
 */
const PI=Math.PI;
const SANS='"Helvetica Neue", Helvetica, Arial, sans-serif';

/* ---------------- The district map (north-west Victoria) ---------------- */

// Map extent in degrees: the Murray at the top, the South Australian border on the left.
const LON=[140.75,142.95],LAT=[-33.95,-35.65];
export const MAP={width:1.2,height:1.0,pixels:1200};
/** [u, v] on the map of a point [lon, lat]. */
export const uv=([lon,lat])=>[(lon-LON[0])/(LON[1]-LON[0]),(LAT[0]-lat)/(LAT[0]-LAT[1])];

const RIVER=[[142.95,-34.62],[142.77,-34.58],[142.6,-34.42],[142.45,-34.3],[142.3,-34.2],[142.16,-34.19],[142.05,-34.15],[141.91,-34.11],[141.75,-34.14],[141.6,-34.12],[141.45,-34.07],[141.3,-34.1],[141.12,-34.06],[140.97,-34.03],[140.75,-34.15]];
const BORDER=140.97;
// Mildura Rural City: from the border along the Murray, down the eastern line, back along the south.
const COUNCIL=[[140.97,-34.03],[141.12,-34.06],[141.3,-34.1],[141.45,-34.07],[141.6,-34.12],[141.75,-34.14],[141.91,-34.11],[142.05,-34.15],[142.16,-34.19],[142.3,-34.2],[142.45,-34.3],[142.55,-34.45],[142.6,-34.62],[142.55,-35.0],[142.6,-35.52],[142.0,-35.53],[141.4,-35.5],[140.97,-35.5],[140.97,-34.03]];
const SUNSET=[[141.0,-34.3],[141.3,-34.28],[141.55,-34.33],[141.8,-34.42],[141.97,-34.55],[142.05,-34.85],[141.96,-35.1],[141.5,-35.13],[141.0,-35.1]];
const HATTAH=[[142.3,-34.55],[142.45,-34.53],[142.52,-34.8],[142.36,-34.83]];
const ROADS=[
 [[142.16,-34.19],[142.19,-34.31],[142.24,-34.6],[142.3,-34.9],[142.32,-35.07],[142.36,-35.65]],  // Calder Highway
 [[142.16,-34.19],[141.95,-34.24],[141.6,-34.27],[141.3,-34.24],[140.97,-34.2],[140.75,-34.18]],  // Sturt Highway
 [[142.32,-35.07],[142.05,-35.13],[141.81,-35.17],[141.5,-35.22],[141.18,-35.26],[140.75,-35.29]], // Mallee Highway
];
const TOWNS=[['Mildura',[142.16,-34.19],1],['Red Cliffs',[142.19,-34.31],0],['Merbein',[142.06,-34.17],0],['Wentworth',[141.91,-34.11],0],
 ['Ouyen',[142.32,-35.07],0],['Underbool',[141.81,-35.17],0],['Murrayville',[141.18,-35.26],0],['Cullulleraine',[141.6,-34.27],0],['Robinvale',[142.77,-34.58],0]];
// The gazetteer's second Mildura: the middle of the council area, by Rocket Lake.
export const CENTRE=[141.761,-34.797],TOWN=[142.16,-34.19];
// The council line as the highlighter traces it.
export const COUNCIL_UV=COUNCIL.map(uv);

function line(ctx,pts,w,h){ctx.beginPath();pts.forEach((p,i)=>{const [u,v]=uv(p);ctx[i?'lineTo':'moveTo'](u*w,v*h);});}
function label(ctx,text,[u,v],w,h,{size=15,color='#2a2a2a',weight='',italic='',align='left',spacing=0,dx=8,dy=-6}={}){
 ctx.fillStyle=color;ctx.font=`${italic} ${weight} ${size}px ${SANS}`;ctx.textAlign=align;
 if(spacing&&ctx.letterSpacing!==undefined)ctx.letterSpacing=`${spacing}px`;
 ctx.fillText(text,u*w+dx,v*h+dy);
 if(ctx.letterSpacing!==undefined)ctx.letterSpacing='0px';
}

/** The printed district map, with the highlighter's trace of the council line up to `ink`. */
export function drawMap(ctx,ink,w,h){
 const s=w/1200;
 // Land: Victoria in cream, the neighbouring states a shade darker.
 ctx.fillStyle='#ece4cc';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#e2d8bc';ctx.fillRect(0,0,uv([BORDER,0])[0]*w,h);
 ctx.beginPath();line(ctx,RIVER,w,h);ctx.lineTo(w,0);ctx.lineTo(0,0);ctx.closePath();ctx.fill();
 // Grid of the map sheet.
 ctx.strokeStyle='rgba(90,110,140,.25)';ctx.lineWidth=1*s;
 for(let lon=141;lon<=142.9;lon+=.5){const u=uv([lon,0])[0]*w;ctx.beginPath();ctx.moveTo(u,0);ctx.lineTo(u,h);ctx.stroke();}
 for(let lat=-34;lat>=-35.6;lat-=.5){const v=uv([0,lat])[1]*h;ctx.beginPath();ctx.moveTo(0,v);ctx.lineTo(w,v);ctx.stroke();}
 // National parks.
 for(const [poly,fill] of [[SUNSET,'#a9c48c'],[HATTAH,'#a9c48c']]){ctx.fillStyle=fill;line(ctx,poly,w,h);ctx.closePath();ctx.fill();}
 ctx.strokeStyle='#6a8a52';ctx.lineWidth=1.5*s;line(ctx,SUNSET,w,h);ctx.closePath();ctx.stroke();
 // Salt lakes: pink ovals.
 ctx.fillStyle='#e8c4c8';ctx.strokeStyle='#b88a90';ctx.lineWidth=1*s;
 for(const [lon,lat,rx,ry] of [[141.77,-34.81,7,4],[141.72,-35.03,8,5],[141.78,-35.06,6,4],[141.69,-35.07,5,3],[142.42,-34.7,6,3]]){
  const [u,v]=uv([lon,lat]);ctx.beginPath();ctx.ellipse(u*w,v*h,rx*s,ry*s,.3,0,PI*2);ctx.fill();ctx.stroke();
 }
 label(ctx,'Rocket Lake',uv([141.77,-34.81]),w,h,{size:12*s,color:'#7a5a60',italic:'italic',dx:10*s,dy:4*s});
 label(ctx,'Pink Lakes',uv([141.72,-35.03]),w,h,{size:12*s,color:'#7a5a60',italic:'italic',dx:-12*s,dy:22*s});
 // The Murray.
 ctx.strokeStyle='#4f86c0';ctx.lineWidth=4*s;ctx.lineJoin='round';line(ctx,RIVER,w,h);ctx.stroke();
 label(ctx,'Murray River',uv([141.35,-34.06]),w,h,{size:13*s,color:'#3a6aa0',italic:'italic',dy:-10*s});
 // The state border.
 ctx.strokeStyle='#7a7a7a';ctx.lineWidth=2*s;ctx.setLineDash([10*s,4*s,2*s,4*s]);
 ctx.beginPath();ctx.moveTo(uv([BORDER,0])[0]*w,0);ctx.lineTo(uv([BORDER,0])[0]*w,h);ctx.stroke();ctx.setLineDash([]);
 // Highways: red with a dark edge.
 for(const r of ROADS){ctx.strokeStyle='#7a2a20';ctx.lineWidth=6*s;line(ctx,r,w,h);ctx.stroke();ctx.strokeStyle='#d8473a';ctx.lineWidth=3.5*s;line(ctx,r,w,h);ctx.stroke();}
 // The council boundary: a dashed purple line, the way local government areas are printed.
 ctx.strokeStyle='#8a3a8a';ctx.lineWidth=3*s;ctx.setLineDash([14*s,7*s]);line(ctx,COUNCIL,w,h);ctx.stroke();ctx.setLineDash([]);
 // Towns.
 for(const [name,p,big] of TOWNS){
  const [u,v]=uv(p);ctx.fillStyle='#1a1a1a';ctx.beginPath();ctx.arc(u*w,v*h,(big?8:4.5)*s,0,PI*2);ctx.fill();
  if(big){ctx.fillStyle='#f4f0e0';ctx.beginPath();ctx.arc(u*w,v*h,3.5*s,0,PI*2);ctx.fill();}
  label(ctx,big?name.toUpperCase():name,[u,v],w,h,{size:(big?22:14)*s,weight:big?'bold':'',dx:(big?12:8)*s,dy:(big?-8:-5)*s});
 }
 label(ctx,'MURRAY-SUNSET',uv([141.18,-34.6]),w,h,{size:15*s,color:'#3e5a2e',weight:'bold',spacing:3*s});
 label(ctx,'NATIONAL PARK',uv([141.22,-34.65]),w,h,{size:15*s,color:'#3e5a2e',weight:'bold',spacing:3*s});
 label(ctx,'MILDURA RURAL CITY',uv([141.35,-35.38]),w,h,{size:20*s,color:'#8a3a8a',weight:'bold',spacing:5*s});
 label(ctx,'NEW SOUTH WALES',uv([141.4,-33.99]),w,h,{size:13*s,color:'#6a6a6a',spacing:4*s,dy:4*s});
 ctx.save();ctx.translate(uv([BORDER,0])[0]*w-12*s,uv([0,-34.9])[1]*h);ctx.rotate(-PI/2);
 ctx.fillStyle='#6a6a6a';ctx.font=`${13*s}px ${SANS}`;ctx.textAlign='center';ctx.fillText('SOUTH AUSTRALIA',0,0);ctx.restore();
 // Title block and scale bar.
 ctx.fillStyle='#f4f0e2';ctx.fillRect(w-300*s,h-92*s,284*s,76*s);ctx.strokeStyle='#3a3a3a';ctx.lineWidth=1.5*s;ctx.strokeRect(w-300*s,h-92*s,284*s,76*s);
 ctx.fillStyle='#1a1a1a';ctx.font=`bold ${20*s}px ${SANS}`;ctx.textAlign='left';ctx.fillText('MILDURA DISTRICT',w-286*s,h-62*s);
 const km=w/((LON[1]-LON[0])*92);
 for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#f4f0e2':'#1a1a1a';ctx.fillRect(w-286*s+i*10*km,h-44*s,10*km,7*s);}
 ctx.strokeRect(w-286*s,h-44*s,40*km,7*s);ctx.font=`${12*s}px ${SANS}`;ctx.fillStyle='#1a1a1a';ctx.fillText('0      10      20      30      40 km',w-288*s,h-24*s);
 // The highlighter trace over the council line, as far as it has gone.
 if(ink>0){
  const pts=COUNCIL_UV,len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot((pts[i][0]-pts[i-1][0])*w,(pts[i][1]-pts[i-1][1])*h));
  const L=len.at(-1)*ink;
  ctx.strokeStyle='rgba(255,140,60,.55)';ctx.lineWidth=14*s;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(pts[0][0]*w,pts[0][1]*h);
  for(let i=1;i<pts.length;i++){
   if(len[i]<=L){ctx.lineTo(pts[i][0]*w,pts[i][1]*h);continue;}
   const f=(L-len[i-1])/(len[i]-len[i-1]);ctx.lineTo((pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f)*w,(pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f)*h);break;
  }
  ctx.stroke();ctx.lineCap='butt';
 }
}

/** Points along the council line, for the highlighter's track: n + 1 points [u, v] at even spacing. */
export function councilPath(n){
 const pts=COUNCIL_UV,len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot((pts[i][0]-pts[i-1][0])*MAP.width,(pts[i][1]-pts[i-1][1])*MAP.height));
 const out=[];
 for(let k=0;k<=n;k++){
  const L=len.at(-1)*k/n;let i=1;while(i<pts.length-1&&len[i]<L)i++;
  const f=(L-len[i-1])/(len[i]-len[i-1]||1);out.push([pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f]);
 }
 return out;
}

/* ---------------- The phone ---------------- */

function statusBar(ctx,w,carrier,time){
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,22);
 ctx.fillStyle='#e8e8e8';ctx.font=`12px ${SANS}`;ctx.textAlign='left';
 if(carrier){for(let i=0;i<5;i++){ctx.fillStyle=i<carrier?'#e8e8e8':'#555';ctx.fillRect(5+i*6,15-i*2,4,3+i*2);}ctx.fillStyle='#e8e8e8';ctx.fillText('3G',38,15);}
 else ctx.fillText('No Service',6,15);
 ctx.textAlign='center';ctx.font=`bold 12px ${SANS}`;ctx.fillText(time,w/2,15);
 ctx.strokeStyle='#e8e8e8';ctx.lineWidth=1;ctx.strokeRect(w-30,7,22,10);ctx.fillRect(w-8,10,2,4);ctx.fillRect(w-28,9,carrier?16:7,6);
}
function sign(ctx,w,big,small,arrow){
 // The navigation banner: a green road sign across the top of the map.
 const g=ctx.createLinearGradient(0,22,0,96);g.addColorStop(0,'#2f8a4e');g.addColorStop(1,'#1d6a38');
 ctx.fillStyle=g;ctx.fillRect(0,22,w,74);ctx.strokeStyle='#e8f0e8';ctx.lineWidth=2;ctx.strokeRect(5,27,w-10,64);
 ctx.fillStyle='#fff';
 if(arrow==='left'){ctx.save();ctx.translate(44,60);ctx.lineWidth=7;ctx.strokeStyle='#fff';ctx.beginPath();ctx.moveTo(8,22);ctx.lineTo(8,-2);ctx.lineTo(-10,-2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-22,-2);ctx.lineTo(-8,-14);ctx.lineTo(-8,10);ctx.closePath();ctx.fill();ctx.restore();}
 else{ctx.beginPath();ctx.arc(44,60,15,0,PI*2);ctx.fill();ctx.fillStyle='#1d6a38';ctx.beginPath();ctx.arc(44,60,7,0,PI*2);ctx.fill();ctx.fillStyle='#fff';}
 ctx.textAlign='left';ctx.font=`bold 30px ${SANS}`;ctx.fillText(big,84,58);ctx.font=`17px ${SANS}`;ctx.fillText(small,86,82);
}
function pin(ctx,x,y,name){
 ctx.strokeStyle='#5a5a5a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-26);ctx.stroke();
 const g=ctx.createRadialGradient(x-3,y-32,1,x,y-29,9);g.addColorStop(0,'#ff8a80');g.addColorStop(1,'#c41a10');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y-29,8,0,PI*2);ctx.fill();
 ctx.font=`bold 15px ${SANS}`;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.strokeText(name,x,y-44);ctx.fillStyle='#1a1a1a';ctx.fillText(name,x,y-44);
}
function blueDot(ctx,x,y,r=9){
 ctx.fillStyle='rgba(40,120,240,.18)';ctx.beginPath();ctx.arc(x,y,r*3,0,PI*2);ctx.fill();
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,r+3,0,PI*2);ctx.fill();ctx.fillStyle='#2a7af0';ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill();
}
/** The phone's screens: `route` (the new maps sending the car off the highway), `lost` (no signal, arrived in the bush). */
export function drawPhone(ctx,name,w,h){
 if(name==='route'){
  ctx.fillStyle='#efe9dc';ctx.fillRect(0,0,w,h);
  // The park: a green block covering the left of the map.
  ctx.fillStyle='#bdd6a0';ctx.beginPath();ctx.moveTo(0,150);ctx.lineTo(170,140);ctx.lineTo(190,330);ctx.lineTo(150,568);ctx.lineTo(0,568);ctx.fill();
  ctx.fillStyle='#4e7a3a';ctx.font=`italic 13px ${SANS}`;ctx.textAlign='center';ctx.fillText('Murray-Sunset',80,420);ctx.fillText('National Park',80,436);
  // The highway runs up the right side and on to the north; the track leaves it to the left.
  ctx.lineCap='round';
  ctx.strokeStyle='#d9a63a';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(250,568);ctx.lineTo(244,300);ctx.lineTo(236,100);ctx.stroke();
  ctx.strokeStyle='#f6cf62';ctx.lineWidth=9;ctx.stroke();
  ctx.strokeStyle='#d8d0c0';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(244,300);ctx.lineTo(160,268);ctx.lineTo(96,230);ctx.lineTo(70,200);ctx.stroke();
  // The route: up the highway, then left into the park.
  ctx.strokeStyle='#1a5ad0';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(250,520);ctx.lineTo(244,300);ctx.lineTo(160,268);ctx.lineTo(96,230);ctx.lineTo(70,200);ctx.stroke();
  ctx.strokeStyle='#4a9af8';ctx.lineWidth=7;ctx.stroke();ctx.lineCap='butt';
  ctx.fillStyle='#8a8a80';ctx.font=`12px ${SANS}`;ctx.textAlign='center';ctx.save();ctx.translate(266,440);ctx.rotate(-PI/2);ctx.fillText('Calder Hwy',0,0);ctx.restore();
  pin(ctx,70,200,'Mildura');
  blueDot(ctx,250,520);
  sign(ctx,w,'2.1 km','Turn left','left');
  ctx.fillStyle='rgba(30,30,30,.82)';ctx.fillRect(0,h-40,w,40);ctx.fillStyle='#fff';ctx.font=`15px ${SANS}`;ctx.textAlign='center';ctx.fillText('41 min  ·  58 km',w/2,h-15);
  statusBar(ctx,w,4,'8:12 AM');
 }else if(name==='lost'){
  // The map tiles have not loaded: the grey grid of an empty map, the park green where it had loaded.
  ctx.fillStyle='#c4c0b8';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#a6c488';ctx.fillRect(0,96,w,250);
  ctx.strokeStyle='#aaa69e';ctx.lineWidth=1;
  for(let x=0;x<w;x+=16){ctx.beginPath();ctx.moveTo(x+.5,346);ctx.lineTo(x+.5,h);ctx.stroke();}
  for(let y=346;y<h;y+=16){ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(w,y+.5);ctx.stroke();}
  ctx.strokeStyle='#d8d0c0';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,330);ctx.lineTo(110,300);ctx.lineTo(160,260);ctx.stroke();ctx.lineCap='butt';
  pin(ctx,160,260,'Mildura');
  blueDot(ctx,160,262,12);
  sign(ctx,w,'Arrived','Mildura','dot');
  statusBar(ctx,w,0,'1:47 PM');
 }else if(name==='call'){
  ctx.fillStyle='#1c2430';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font=`28px ${SANS}`;ctx.fillText('000',w/2,140);
  ctx.font=`16px ${SANS}`;ctx.fillText('calling...',w/2,172);ctx.fillStyle='#d83a30';ctx.fillRect(30,h-90,w-60,52);ctx.fillStyle='#fff';ctx.font=`bold 20px ${SANS}`;ctx.fillText('End',w/2,h-57);
  statusBar(ctx,w,1,'7:05 AM');
 }
}

/* ---------------- Road signs ---------------- */

function arrowUp(ctx,x,y,s,color='#fff'){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.7,y-s*.2);ctx.lineTo(x+s*.25,y-s*.2);ctx.lineTo(x+s*.25,y+s);ctx.lineTo(x-s*.25,y+s);ctx.lineTo(x-s*.25,y-s*.2);ctx.lineTo(x-s*.7,y-s*.2);ctx.closePath();ctx.fill();
}
/** The guide sign on the highway: straight on to Mildura. */
export function drawGuide(ctx,w,h){
 ctx.fillStyle='#1d6a3a';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#f4f4ee';ctx.lineWidth=6;ctx.strokeRect(10,10,w-20,h-20);
 ctx.fillStyle='#f4f4ee';ctx.font=`bold ${h*.2}px ${SANS}`;ctx.textAlign='left';
 arrowUp(ctx,w*.12,h*.34,h*.13);ctx.fillText('Mildura',w*.22,h*.42);ctx.textAlign='right';ctx.fillText('52',w*.9,h*.42);
 ctx.textAlign='left';arrowUp(ctx,w*.12,h*.72,h*.13);ctx.fillText('Red Cliffs',w*.22,h*.8);ctx.textAlign='right';ctx.fillText('37',w*.9,h*.8);
}
/** The track's warning sign: yellow, black letters. */
export function draw4wd(ctx,w,h){
 ctx.fillStyle='#f0c020';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#1a1a1a';ctx.lineWidth=8;ctx.strokeRect(12,12,w-24,h-24);
 ctx.fillStyle='#1a1a1a';ctx.textAlign='center';ctx.font=`bold ${h*.3}px ${SANS}`;ctx.fillText('4WD',w/2,h*.46);ctx.font=`bold ${h*.22}px ${SANS}`;ctx.fillText('ONLY',w/2,h*.78);
}
/** The park's entrance sign: dark brown, cream letters. */
export function drawPark(ctx,w,h){
 ctx.fillStyle='#4a3424';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#e8dcc0';ctx.lineWidth=4;ctx.strokeRect(10,10,w-20,h-20);
 ctx.fillStyle='#e8dcc0';ctx.textAlign='center';ctx.font=`bold ${h*.22}px ${SANS}`;ctx.fillText('MURRAY-SUNSET',w/2,h*.42);
 ctx.font=`${h*.17}px ${SANS}`;ctx.fillText('NATIONAL PARK',w/2,h*.72);
 // A mallee tree pictogram.
 ctx.strokeStyle='#e8dcc0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w*.1,h*.82);ctx.lineTo(w*.1,h*.5);ctx.moveTo(w*.1,h*.62);ctx.lineTo(w*.07,h*.46);ctx.moveTo(w*.1,h*.6);ctx.lineTo(w*.13,h*.44);ctx.stroke();
 ctx.beginPath();ctx.ellipse(w*.1,h*.4,w*.05,h*.1,0,0,PI*2);ctx.fill();
}

/* ---------------- Paper ---------------- */

/** The street directory's cover. */
export function drawDirectory(ctx,w,h){
 ctx.fillStyle='#e8c22a';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#1a3a7a';ctx.fillRect(0,0,w,h*.28);
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font=`bold ${w*.13}px ${SANS}`;ctx.fillText('STREET',w/2,h*.12);ctx.fillText('DIRECTORY',w/2,h*.23);
 // A patch of map on the cover.
 ctx.fillStyle='#f4ecd0';ctx.fillRect(w*.08,h*.33,w*.84,h*.45);
 ctx.strokeStyle='#d8473a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w*.1,h*.7);ctx.lineTo(w*.5,h*.5);ctx.lineTo(w*.9,h*.42);ctx.stroke();
 ctx.strokeStyle='#4f86c0';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(w*.08,h*.4);ctx.bezierCurveTo(w*.4,h*.45,w*.5,h*.35,w*.92,h*.38);ctx.stroke();
 ctx.strokeStyle='#9a9a9a';ctx.lineWidth=1.5;for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(w*(.15+i*.13),h*.33);ctx.lineTo(w*(.12+i*.13),h*.78);ctx.stroke();}
 ctx.fillStyle='#1a3a7a';ctx.font=`bold ${w*.11}px ${SANS}`;ctx.fillText('VICTORIA',w/2,h*.88);ctx.font=`${w*.07}px ${SANS}`;ctx.fillText('2012 EDITION',w/2,h*.96);
}
/** The folding road map the police hand over: the cover on the first panel, the state map on the rest. */
export function drawRoadMap(ctx,w,h){
 const p=w/4;
 ctx.fillStyle='#f0ece0';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#c83a2a';ctx.fillRect(0,0,p,h);ctx.fillStyle='#fff';ctx.textAlign='center';
 ctx.font=`bold ${p*.16}px ${SANS}`;ctx.fillText('VICTORIA',p/2,h*.2);ctx.font=`${p*.11}px ${SANS}`;ctx.fillText('ROAD MAP',p/2,h*.28);
 ctx.fillStyle='#f4ecd0';ctx.fillRect(p*.12,h*.36,p*.76,h*.5);
 ctx.strokeStyle='#c83a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p*.2,h*.8);ctx.lineTo(p*.5,h*.55);ctx.lineTo(p*.8,h*.42);ctx.stroke();
 ctx.strokeStyle='#4f86c0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p*.15,h*.4);ctx.lineTo(p*.85,h*.46);ctx.stroke();
 ctx.fillStyle='#e8dcb8';ctx.fillRect(p,0,w-p,h);
 ctx.strokeStyle='#d8473a';ctx.lineWidth=4;
 for(const r of [[[1.1,.9],[1.6,.6],[2.2,.5],[3.0,.55],[3.9,.4]],[[1.6,.6],[1.9,.2]],[[2.2,.5],[2.6,.9]],[[3.0,.55],[3.3,.15]]]){ctx.beginPath();r.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x*p,y*h));ctx.stroke();}
 ctx.strokeStyle='#4f86c0';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(p*1.05,h*.12);ctx.bezierCurveTo(p*1.8,h*.3,p*2.4,h*.08,p*3.95,h*.2);ctx.stroke();
 ctx.fillStyle='#a9c48c';ctx.fillRect(p*1.2,h*.55,p*.6,h*.3);
}
