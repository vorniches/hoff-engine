/**
 * Short: self-driving cars learned to see the street in GTA V (TU Darmstadt and Intel Labs, 2016).
 *
 * Places: a street in a German town with the camera car of a street dataset; an annotator's flat in the
 * evening, colouring a printed street photo by hand; the institute's office, where the game comes in;
 * the inside of the computer, where the researcher taps the line between the processor and the
 * graphics card; Los Santos (the California boulevard at sunset and after dark), drawn normally and as
 * the label image the game hands over; the institute's copy room, where labelled frames pour out.
 * Show, don't label: the only class colours are the label images themselves, nothing is captioned.
 * The prints and the game cover are frames rendered by the engine from this story's own sets
 * (street-photo, street-labels, ls-photo, ls-labels).
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
const cuts=[
 ['street',11.0],['hand',8.0],['game',7.4],['city',9.6],['tap',7.0],['labelled',5.2],
 ['frames',7.0],['works',10.8],['school',6.8],['end',11.8],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;

// Sets: the German street at the origin (its far side a second block at z = 16, turned round, and a block
// across each end at x = ±112 behind a cross street), the flat x = 1000, the institute office x = 1100, the
// inside of the computer x = 1200, the copy room x = 1300; Los Santos at sunset x = 2000 and after dark x = 4000.
const FL=1000,LAB=1100,PC=1200,CP=1300,LS=2000,LN=4000;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// ---- Prints: frames of this story's own street and of Los Santos, rendered by the engine.
const IMG={};
const IMAGES={photo:'street-photo.png',labels:'street-labels.png',lsPhoto:'ls-photo.png',lsLabels:'ls-labels.png'};
async function prepare(){
 await Promise.all(Object.entries(IMAGES).map(([k,f])=>new Promise(ok=>{const im=new Image();im.onload=()=>{IMG[k]=im;ok();};im.onerror=()=>ok();im.src=new URL(`./${f}`,import.meta.url).href;})));
}
const drawImage=(ctx,im,x,y,w,h)=>{if(im)ctx.drawImage(im,x,y,w,h);else{ctx.fillStyle='#777';ctx.fillRect(x,y,w,h);}};
// The annotator's print: the street photo with a white border; `page` bands from the bottom are coloured in.
const BANDS=40;
function drawPrint(ctx,page,w,h){
 ctx.fillStyle='#f4f2ec';ctx.fillRect(0,0,w,h);
 const m=w*.04,iw=w-2*m,ih=h-2*m;drawImage(ctx,IMG.photo,m,m,iw,ih);
 const n=Math.max(0,Math.min(BANDS,Number(page)||0));if(!n||!IMG.labels)return;
 const bh=ih/BANDS;ctx.save();ctx.beginPath();ctx.rect(m,m+ih-n*bh,iw,n*bh);ctx.clip();
 // Felt-tip colour lets a little of the photo through.
 ctx.globalAlpha=.88;drawImage(ctx,IMG.labels,m,m,iw,ih);ctx.restore();
}
// The copier's output: one labelled Los Santos frame after another.
function drawFrame(ctx,page,w,h){
 ctx.fillStyle='#f4f2ec';ctx.fillRect(0,0,w,h);
 const m=w*.04,k=Number(page)||0;
 ctx.save();ctx.translate(w/2,h/2);if(k%2)ctx.scale(-1,1);ctx.translate(-w/2,-h/2);
 drawImage(ctx,IMG.lsLabels,m,m,w-2*m,h-2*m);ctx.restore();
}

// ---- Times of things that happen.
const ROOF_CUT=at('street',5.0),STREET_LABELS=at('street',6.6);
const HAND_CUT=at('hand',3.6);
const CASE_DOWN=at('game',3.3),GAME_CUT=at('game',4.4);
const DUSK_CUT=at('city',5.0),HINT=[at('city',8.4),at('city',8.85)];
const TAP_CUT=at('tap',3.6);
const COPY_CUT=at('frames',4.0);
const WORKS_CUT=at('works',4.4),WORKS_LABELS=at('works',5.6),STOP=at('works',7.6);
const RED_CUT=at('end',5.4);

// ---- Annotator's marker: strokes back and forth across the print, one band per stroke, bottom up.
const SHEET={x:FL+.3,z:-.76,y:.741,w:.297,d:.21};
const STROKE=.52;
const strokes=[];
const addStrokes=(t0,count,first)=>{for(let i=0;i<count;i++)strokes.push({t:t0+i*STROKE,band:first+i});};
addStrokes(at('hand',.4),14,0);
addStrokes(COPY_CUT+.35,5,14);
const bandZ=b=>SHEET.z+SHEET.d/2-SHEET.d*.04-(b+.5)*(SHEET.d*.92)/BANDS;
const markerTrack=[];
for(const s of strokes){
 const left=SHEET.x-SHEET.w*.44,right=SHEET.x+SHEET.w*.44,[a,b]=s.band%2?[right,left]:[left,right];
 markerTrack.push({t:s.t,p:[a,SHEET.y,bandZ(s.band)],ry:0,face:false},{t:s.t+STROKE*.9,p:[b,SHEET.y,bandZ(s.band)],face:false});
}
markerTrack.unshift({t:at('hand'),p:markerTrack[0].p,ry:0,face:false,visible:true,cut:true});
const sheetPages=strokes.map(s=>set(s.t+STROKE*.9,{page:s.band+1}));

// ---- Light per set.
const STREET={light:{preset:'midday'}},FLAT={light:{preset:'room-night',sky:{color:'#8a7a64',ground:'#4a3a2a',intensity:1.6}},exposure:1.25},OFFICE={light:{preset:'late-afternoon'}},
 INSIDE={light:{preset:'room-night'}},COPY={light:{preset:'office-morning'}},SUNSET={light:{preset:'california-sunset'}},DUSK={light:{preset:'california-dusk'}};
const looks=[
 {t:0,...STREET},{t:STREET_LABELS,...STREET,labels:true},
 {t:at('hand'),...FLAT},{t:at('game'),...OFFICE},
 {t:at('city'),...SUNSET},{t:DUSK_CUT,...DUSK},
 {t:HINT[0],...DUSK,labels:true},{t:HINT[0]+.12,...DUSK},{t:HINT[1],...DUSK,labels:true},{t:HINT[1]+.12,...DUSK},
 {t:at('tap'),...INSIDE},
 {t:at('labelled'),...DUSK},{t:at('labelled',.35),...DUSK,labels:true},
 {t:at('frames'),...COPY},{t:COPY_CUT,...FLAT},
 {t:at('works'),...STREET},{t:WORKS_LABELS,...STREET,labels:true},
 {t:at('school'),...DUSK},
];

// ---- Los Santos traffic: lanes at z ±1.6 and ±4.8; +X on the +Z side.
const lane=(sign,inner=true)=>sign*(inner?1.4:3.35);
const pass=(X,t,dur,dir,inner,x0,x1)=>({at:t,do:'drive',from:[X+x0,lane(dir,inner)],to:[X+x1,lane(dir,inner)],ry:dir>0?0:PI,dur});

// ---- Cast.
const person=(seed,top,bottom,hair,build,outfit,face='round',skin='#e2b898',hairColor='#3a2a1e')=>({texturedSkin:true,appearance:{seed,build,face,outfit},hair,skin,hairColor,top,bottom});

export default {
 id:'gta-autopilot',title:'Autopilots learned to drive in GTA V',duration:clock,beats,prepare,
 sets:{
  street:{location:'block-exterior',at:[0,0],options:{facade:'plaster',color:'#d9cdb4',floors:5,bays:60,ground:'asphalt',night:false,trees:true}},
  streetFar:{location:'block-exterior',at:[0,16],ry:PI,options:{facade:'plaster',color:'#c9b9a0',floors:4,bays:60,ground:'none',night:false,trees:true}},
  streetEndE:{location:'block-exterior',at:[112,8],ry:-PI/2,options:{facade:'plaster',color:'#cfc2a8',floors:5,bays:16,ground:'none',night:false,trees:true}},
  streetEndW:{location:'block-exterior',at:[-112,8],ry:PI/2,options:{facade:'plaster',color:'#d4c8b0',floors:5,bays:16,ground:'none',night:false,trees:true}},
  flat:{location:'german-flat',at:[FL,0]},
  lab:{location:'faculty-office',at:[LAB,0]},
  pc:{location:'pc-interior',at:[PC,0],options:{gpu:true}},
  copy:{location:'print-room',at:[CP,0]},
  ls:{location:'boulevard',at:[LS,0]},
  lsn:{location:'boulevard',at:[LN,0],options:{dusk:true}},
 },
 looks,
 cast:{
  // The annotator, at home in the evening.
  anna:person('annotator-anna','#5a6a7a','#2e3440','ponytail','lean','hoodie','tapered','#ecc6a6','#7a4a2a'),
  // Stephan Richter brings the game and taps the line; his colleague at the computer.
  stephan:person('researcher-stephan','#3a4048','#3a3e48','short','lean','tee','angular','#e8c0a0','#5a3a22'),
  vibhav:person('researcher-vibhav','#3a5a8a','#2e2e36','short','regular','workshirt','round','#b07a56','#1a1410'),
  // On the German street.
  walkerA:person('walker-a','#6a3a3a','#33363e','short','regular','jacket','round','#e6c0a0','#4a3020'),
  walkerB:person('walker-b','#3a5a4a','#4a4a52','ponytail','lean','jacket','tapered','#ecc8a8','#b08a50'),
  // In Los Santos.
  lsWalkA:person('ls-walk-a','#d0c060','#3a4a6a','buzz','regular','tee','round','#8a5a3a','#141010'),
  lsWalkB:person('ls-walk-b','#c05a4a','#e0d8c0','ponytail','lean','tee','tapered','#e0b088','#2a1a10'),
  lsWalkC:person('ls-walk-c','#4a6a8a','#2e2e36','dreads','heavy','hoodie','round','#6a4a30','#141010'),
 },
 props:{
  // The camera car of the street dataset.
  testCar:{kind:'car',options:{model:'accord',color:'#e8e6e0',roofRig:true}},
  parkedA:{kind:'car',options:{model:'civic',color:'#4a5a6a'}},parkedB:{kind:'car',options:{model:'camry',color:'#7a2a2a'}},
  // The annotator's table.
  print:{kind:'sheet',options:{width:SHEET.w,depth:SHEET.d,pixels:1024,drawPage:drawPrint}},
  prints:{kind:'paperStack',options:{width:.297,depth:.21,height:.32}},
  marker:{kind:'marker',options:{color:'#6a2a6a'}},
  mug:{kind:'mug'},
  // The institute's computer and the game.
  monitor:{kind:'lcdMonitor',options:{drawScreen:(ctx,name,w,h)=>{if(name==='game')drawImage(ctx,IMG.lsPhoto,0,0,w,h);}}},
  keys:{kind:'officeKeyboard'},
  game:{kind:'gameCase',options:{drawCover:(ctx,w,h)=>{
   // The sleeve: a Los Santos frame of this story, framed by a dark band at the top and the foot.
   drawImage(ctx,IMG.lsPhoto,-w*.35,h*.12,w*1.7,h*.76);ctx.fillStyle='#111214';ctx.fillRect(0,0,w,h*.12);ctx.fillRect(0,h*.88,w,h*.12);}}},
  // Inside the computer: the laptop on the board, its lead clipped to the bus.
  laptop:{kind:'laptop',options:{drawScreen:(ctx,key,typed,w,h)=>{drawImage(ctx,key==='labels'?IMG.lsLabels:IMG.lsPhoto,0,0,w,h);}}},
  tap:{kind:'cable',options:{radius:.006,color:'#d4d7dc',pulse:'#7ad8ff',sound:null}},
  // The copy room.
  copier:{kind:'copier',options:{drawPage:drawFrame}},
  frames:{kind:'paperStack',options:{width:.297,depth:.21,height:.42}},
  // Los Santos traffic and the camera cars of the driving school.
  lsA:{kind:'car',options:{model:'camry',color:'#8a1e1e'}},lsB:{kind:'car',options:{model:'civic',color:'#2a4a7a'}},
  lsC:{kind:'car',options:{model:'crownvic',color:'#1e1e22'}},lsD:{kind:'car',options:{model:'npr',color:'#e8e4da'}},
  lsE:{kind:'car',options:{model:'accord',color:'#b8bcc0'}},
  rigA:{kind:'car',options:{model:'accord',color:'#ece8e0',roofRig:true}},rigB:{kind:'car',options:{model:'camry',color:'#ece8e0',roofRig:true}},
  rigC:{kind:'car',options:{model:'civic',color:'#ece8e0',roofRig:true}},rigD:{kind:'car',options:{model:'crownvic',color:'#ece8e0',roofRig:true}},
  rigE:{kind:'car',options:{model:'accord',color:'#ece8e0',roofRig:true}},
  signal:{kind:'enforcementCamera',options:{span:6.0,signals:[1.9,4.7],camera:false}},
  // The signal for the other direction across the junction, facing the camera of the end beat.
  signalBack:{kind:'enforcementCamera',options:{span:6.0,signals:[1.9,4.7],camera:false}},
 },
 actions:{
  // ---- The German street: the camera car drives through, people walk.
  testCar:[{do:'drive',from:[-26,9],to:[18,9],dur:11.0},
   {at:at('works'),do:'drive',from:[-32,9],to:[-4,9],dur:STOP-at('works')-1.6},
   {do:'drive',from:[-4,9],to:[-.5,9],dur:1.6,ease:'out'},
   {at:at('hand'),do:'hide'},{at:at('works'),do:'show'},{at:at('school'),do:'hide'}],
  parkedA:[{do:'place',p:[26,11.2],ry:PI}],parkedB:[{do:'place',p:[-12,4.95],ry:0}],
  walkerA:[{do:'place',p:[6,2.4],ry:-PI/2},{do:'walk',to:[-6,2.4],speed:1.1},
   // works: he crosses in front of the camera car, which stops for him.
   {at:at('works'),do:'place',p:[4.2,3.5],ry:PI},{at:at('works',4.6),do:'walk',to:[4.2,13.8],speed:1.25}],
  walkerB:[{do:'place',p:[30,13.6],ry:-PI/2},{do:'walk',to:[19,13.6],speed:1.0},
   {at:at('works'),do:'place',p:[12,13.6],ry:-PI/2},{at:at('works',.2),do:'walk',to:[0,13.6],speed:1.0}],
  // ---- The annotator's flat.
  print:[{do:'place',p:[SHEET.x,SHEET.z],ry:0,set:{page:0}},...sheetPages],
  prints:[{do:'place',p:[FL-.16,-1.08],ry:.12}],
  mug:[{do:'place',p:[FL-.3,-1.0],ry:.4}],
  marker:[{do:'hide'}],
  anna:[{do:'place',seat:'flat.chair',pose:'sit'},{do:'look',at:'print.center'},
   {at:at('hand',.2),do:'reach',R:'marker.grip',blend:.2},
   {at:COPY_CUT+.35+5*STROKE,do:'reach',blend:.4},{at:COPY_CUT+.4+5*STROKE,do:'pose',pose:'sitSlump',blend:.6}],
  // ---- The institute: Stephan comes in with the game and puts it down by the keyboard.
  monitor:[{do:'place',p:[LAB+2.42,.55],ry:-PI/2,set:{screen:'off'}},set(at('tap'),{screen:'game'})],
  keys:[{do:'place',p:[LAB+2.1,.55],ry:-PI/2}],
  vibhav:[{do:'place',seat:'faculty.server',pose:'sit'},{do:'type',on:'keys',blend:.001},
   {at:CASE_DOWN+.3,do:'look',at:'game.center'},{at:GAME_CUT+.6,do:'pose',pose:'sitLook',blend:.4}],
  game:[{do:'attach',to:'stephan',socket:'handR',by:'grip',rotation:[-PI/2,0,0]},
   {at:CASE_DOWN-.35,do:'attach',to:'keys',offset:[.45,.0,-.05],rotation:[0,.3,0],travel:.5,arc:.06}],
  stephan:[{do:'place',p:[LAB-1.6,1.9],ry:PI/2,pose:'holdR'},
   {at:at('game',.2),do:'walk',to:[LAB+1.62,1.28],pose:'holdRWalk',endPose:'holdR',speed:1.15},
   {at:CASE_DOWN-.7,do:'turn',ry:PI/2+.55},{at:CASE_DOWN-.6,do:'pose',pose:'give',blend:.45},{at:CASE_DOWN+.35,do:'pose',pose:'stand',blend:.45},
   {at:CASE_DOWN+.4,do:'look',at:'vibhav.head'},
   // tap: inside the computer, from the door to the bus, down on his knees at the laptop.
   {at:at('tap'),do:'place',p:[PC,-5.6],ry:0,pose:'stand'},
   {at:at('tap',.1),do:'walk',to:[PC+.8,2.36],speed:2.3},
   {at:TAP_CUT,do:'place',p:[PC+.8,2.36],ry:0,pose:'give'},
   {at:TAP_CUT+.3,do:'reach',L:'laptop.keysL',R:'laptop.keysR',blend:.4},
   // frames: in the copy room, by the copier.
   {at:at('works'),do:'hide'}],
  laptop:[{do:'place',p:[PC+.8,1.1,2.92],ry:PI,set:{screen:'photo'}},set(TAP_CUT+1.2,{screen:'labels'})],
  tap:[{do:'set',state:{from:'laptop.side',to:[PC+2.12,.02,2.25],via:[[PC+1.13,1.097,2.94],[PC+1.32,.006,2.86],[PC+1.82,.006,2.78]],packet:0}},
   ...[0,1,2,3,4].map(k=>set(TAP_CUT+.8+k*.55,{packet:1},.5)).flatMap((s,k)=>[{...s},set(TAP_CUT+.8+k*.55+.52,{packet:0})])],
  // ---- The copy room: labelled frames pour out of the copier.
  copier:[{do:'place',p:[CP+1.05,-1.3],ry:0,set:{feed:0,outputPage:0,stack:12,stackPage:6}},
   // Each copy slides out over the pile in the output bay and lands on it; the pile grows by one.
   ...Array.from({length:7},(_,k)=>[set(at('frames',.2)+k*.52,{feed:0,outputPage:k}),set(at('frames',.22)+k*.52,{feed:1},.42),
    set(at('frames',.66)+k*.52,{feed:0,stack:13+k,stackPage:k})]).flat()],
  frames:[{do:'hide'}],
  // ---- Los Santos at sunset.
  lsA:[pass(LS,at('city'),5.0,1,true,-55,20),pass(LN,DUSK_CUT,4.6,1,true,-50,15),
   pass(LN,at('labelled'),5.2,-1,true,40,-35),
   // end: it runs the red ahead of the camera car.
   {at:at('end'),do:'drive',from:[LN+44,-1.6],to:[LN-46,-1.6],ry:PI,dur:5.4},{at:RED_CUT,do:'hide'}],
  lsB:[pass(LS,at('city'),5.0,-1,true,40,-30),pass(LN,DUSK_CUT,4.6,-1,true,35,-30),pass(LN,at('labelled'),5.2,1,true,-20,40),{at:at('school'),do:'hide'}],
  lsC:[pass(LS,at('city'),5.0,1,false,-35,12),pass(LN,DUSK_CUT,4.6,1,false,-40,-2),pass(LN,at('labelled'),5.2,-1,false,25,-30),{at:at('school'),do:'hide'}],
  lsD:[pass(LS,at('city'),5.0,-1,false,26,-8),pass(LN,DUSK_CUT+1.5,3.1,-1,false,40,10),pass(LN,at('labelled'),5.2,1,false,-30,0),{at:at('school'),do:'hide'}],
  lsE:[{do:'hide'},pass(LN,at('labelled'),5.2,1,true,-70,-10),{at:at('school'),do:'hide'}],
  lsWalkA:[{do:'place',p:[LS-4,8.6],ry:PI/2},{at:at('city',.1),do:'walk',to:[LS+6,8.6],speed:1.1},
   {at:at('labelled'),do:'place',p:[LN-8,-8.8],ry:PI/2},{at:at('labelled',.1),do:'walk',to:[LN+2,-8.8],speed:1.2},
   {at:at('end'),do:'hide'},
   {at:RED_CUT,do:'place',p:[LN-94,-9.3],ry:PI/2},{at:RED_CUT+.1,do:'walk',to:[LN-91.5,-9.3],speed:1.0},
   {at:RED_CUT+3.0,do:'walk',to:[LN-89.5,-6.5],pose:'run',speed:3.2}],
  lsWalkB:[{do:'place',p:[LS+8,-8.8],ry:-PI/2},{at:at('city',.1),do:'walk',to:[LS-2,-8.8],speed:1.0},
   {at:at('labelled'),do:'place',p:[LN+6,8.8],ry:-PI/2},{at:at('labelled',.1),do:'walk',to:[LN-4,8.8],speed:1.1},
   {at:at('end'),do:'place',p:[LN+4,-9.0],ry:-PI/2},{at:at('end',.1),do:'walk',to:[LN+.5,-9.0],speed:1.0},{at:RED_CUT,do:'hide'}],
  lsWalkC:[{do:'place',p:[LS-12,-9.2],ry:PI/2},{at:at('city',.1),do:'walk',to:[LS-4,-9.2],speed:.9},
   {at:at('labelled'),do:'place',p:[LN+4.6,7.2],ry:PI},{at:at('labelled',.4),do:'walk',to:[LN+4.6,-7.2],speed:1.4},
   {at:at('end'),do:'place',p:[LN+9,7.5],ry:-PI/2,pose:'stand'}],
  // ---- The driving school: camera cars in a column down the boulevard after dark.
  rigA:[{do:'hide'},{at:at('school'),do:'drive',from:[LN-48,3.35],to:[LN+19,3.35],dur:6.7},
   // end: it follows the red camry through the red light, then takes the pavement.
   {at:at('end'),do:'drive',from:[LN+60,-1.6],to:[LN-30,-1.6],ry:PI,dur:RED_CUT-at('end')},
   {at:RED_CUT,do:'hide'}],
  rigB:[{do:'hide'},{at:at('school'),do:'drive',from:[LN-58,3.35],to:[LN+10,3.35],dur:6.8},{at:at('end'),do:'hide'}],
  rigC:[{do:'hide'},{at:at('school'),do:'drive',from:[LN-68,3.35],to:[LN,3.35],dur:6.8},{at:at('end'),do:'hide'}],
  rigD:[{do:'hide'},{at:at('school'),do:'drive',from:[LN-78,3.35],to:[LN-10,3.35],dur:6.8},{at:at('end'),do:'hide'}],
  rigE:[{do:'hide'}],
  signal:[{do:'place',p:[LN+6.6,-.05],ry:0,set:{light:0}}],
  signalBack:[{do:'place',p:[LN+16,.05],ry:PI,set:{light:0}}],
 },
 tracks:{
  marker:markerTrack,
  // end: the camera car leaves the road for the pavement and drives on along it, between the palms and
  // the shop fronts.
  rigE:[{t:RED_CUT,p:[LN-44,-1.6],ry:PI,face:false,visible:true,cut:true},{t:RED_CUT+1.4,p:[LN-56,-2.4],ry:PI,face:false},
   {t:RED_CUT+2.6,p:[LN-64.5,-6.0],ry:PI+.4,face:false},{t:RED_CUT+3.5,p:[LN-71,-9.1],ry:PI+.12,face:false},
   {t:RED_CUT+4.2,p:[LN-77,-9.3],ry:PI,face:false},{t:at('end')+11.8,p:[LN-100,-9.3],ry:PI,face:false}],
 },
 ambience:{
  street:{beds:[{sound:'amb-german-street',gain:.45},{sound:'amb-birds',gain:.12}],extras:[]},
  streetFar:{beds:[{sound:'amb-german-street',gain:.45}],extras:[]},
  flat:{beds:[{sound:'amb-flat-evening',gain:.4}],extras:[]},
  lab:{beds:[{sound:'amb-office-tone',gain:.3},{sound:'pc-idle',gain:.15}],extras:[]},
  pc:{beds:[{sound:'pc-fan-drives',gain:.55},{sound:'bus-chatter',gain:.35}],extras:[]},
  copy:{beds:[{sound:'amb-office-tone',gain:.3}],extras:[]},
  ls:{beds:[{sound:'amb-boulevard',gain:.4},{sound:'amb-dusk-birds',gain:.2}],extras:[]},
  lsn:{beds:[{sound:'amb-la-night',gain:.45},{sound:'amb-night-city',gain:.2}],extras:[]},
 },
 sounds:[
  // street: a tram rings somewhere down the street; the roof camera takes its frames; the picture
  // snaps into its label image.
  {t:at('street',1.2),sound:'tram-bell',gain:.35},
  {t:ROOF_CUT-.08,sound:'whoosh-dry',gain:.25},
  ...Array.from({length:9},(_,k)=>({t:ROOF_CUT+.2+k*.66,sound:'dataset-shutter',variant:(k%7)/7,gain:.45})),
  {t:STREET_LABELS,sound:'label-snap',gain:.8},
  // hand: the felt tip, stroke by stroke; a tram outside the window.
  ...strokes.map(s=>({t:s.t,sound:'marker-stroke',variant:(s.band%3)/3,at:'print',gain:.7})),
  {t:at('hand',5.2),sound:'tram-bell',gain:.12},
  // game: the case goes down on the desk.
  {t:CASE_DOWN+.15,sound:'box-table',at:'game',gain:.35},
  // city: Los Santos honks; a siren far off; the label image flickers through for a moment.
  {t:at('city',1.6),sound:'car-horn',gain:.5},{t:at('city',2.4),sound:'siren-distant',gain:.6},
  {t:DUSK_CUT-.1,sound:'whoosh-cut',gain:.25},
  ...HINT.map(t=>({t,sound:'label-snap',gain:.35})),
  // tap: the laptop's screen turns to labels.
  {t:TAP_CUT+1.2,sound:'label-snap',at:'laptop',gain:.3},
  // labelled: the whole city snaps into its labels.
  {t:at('labelled')-.5,sound:'riser-light',gain:.3},{t:at('labelled',.35),sound:'label-snap',gain:.9},
  // frames: the copier runs, page after page; back in the flat a clock ticks over one print.
  {t:at('frames',.1),sound:'copier-run',at:'copier',gain:.5},
  ...Array.from({length:7},(_,k)=>({t:at('frames',.22)+k*.52,sound:'paper-slide',at:'copier',gain:.4})),
  ...[0,1,2].map(k=>({t:COPY_CUT+.2+k*1.0,sound:'clock-tick',gain:.35})),
  // works: the camera car; the network's view; it stops for the man crossing.
  {t:at('works',1.0),sound:'tram-bell',gain:.2},
  {t:WORKS_CUT-.08,sound:'whoosh-dry',gain:.25},
  ...Array.from({length:8},(_,k)=>({t:WORKS_CUT+.2+k*.66,sound:'dataset-shutter',variant:(k%7)/7,gain:.45})),
  {t:WORKS_LABELS,sound:'label-snap',gain:.8},
  // end: a siren, the red camry squeals through the red light, a horn behind it; then the camera car
  // climbs the kerb and honks a pedestrian out of its lane.
  {t:at('end',.4),sound:'siren-distant',gain:.5},
  {t:at('end',1.9),sound:'tire-squeal',at:'lsA',gain:.7},{t:at('end',3.4),sound:'car-horn',gain:.45},
  {t:RED_CUT-.1,sound:'whoosh-cut',gain:.3},
  {t:RED_CUT+2.75,sound:'kerb-bump',at:'rigE',gain:.9},{t:RED_CUT+3.0,sound:'kerb-bump',at:'rigE',gain:.7},
  {t:RED_CUT+3.25,sound:'car-horn',at:'rigE',gain:.7},
 ],
 camera:[
  // street: the camera car comes down the street; then from its roof, ahead, as the dataset sees it.
  shot(at('street'),view([9,1.45,4.4],'testCar',46),view([9,1.45,4.4],'testCar',40)),
  shot(ROOF_CUT,view([-6+1.8,2.05,9],[6,.7,8.6],62),view([18+1.8,2.05,9],[30,.7,8.6],62)),
  // hand: the flat, the stack and the lamp; then close on the print being coloured in.
  shot(at('hand'),view([FL+1.0,1.55,-1.5],[FL+.25,.95,-.45],52),view([FL+.95,1.52,-1.45],[FL+.25,.95,-.45],48)),
  shot(HAND_CUT,view([FL+.74,1.04,-.86],[FL+.26,.75,-.74],38),view([FL+.7,1.02,-.86],[FL+.26,.75,-.74],34)),
  // game: Stephan walks in with the game and puts it down by the keyboard; close on the case.
  shot(at('game'),view([LAB-.6,1.65,-1.7],[LAB+1.2,1.0,.9],56),view([LAB-.3,1.6,-1.6],[LAB+1.5,1.0,.9],54)),
  shot(GAME_CUT,view([LAB+2.45,1.15,1.65],[LAB+2.12,.76,.98],40),view([LAB+2.42,1.08,1.58],[LAB+2.12,.76,.98],36)),
  // city: Los Santos at sunset down the boulevard; after dark, the same street.
  shot(at('city'),view([LS+16,1.6,-7.6],[LS-40,3.0,0],50),view([LS+14,1.6,-7.4],[LS-40,3.0,0],50)),
  shot(DUSK_CUT,view([LN+18,4.2,11],[LN-12,1.2,-1],52),view([LN+15,4.0,10],[LN-12,1.2,-1],52)),
  // tap: inside the computer, from the door to the bus; close on him at the laptop, the lead lit.
  shot(at('tap'),view([PC-.6,3.1,-5.2],[PC+1.4,.9,3.2],58),view([PC-.4,3.0,-4.8],[PC+1.4,.9,3.2],56)),
  shot(TAP_CUT,view([PC+2.3,1.55,1.5],[PC+.9,1.0,2.9],48),view([PC+2.15,1.5,1.6],[PC+.9,1.0,2.9],42)),
  // labelled: Los Santos from above, as the game hands it over.
  shot(at('labelled'),view([LN+14,7.5,14],[LN-6,0,-2],56),view([LN+11,7,12.5],[LN-6,0,-2],54)),
  // frames: the copier pours out labelled frames; the annotator, still on her one print.
  shot(at('frames'),view([CP+.5,1.3,-.2],[CP+1.1,.74,-1.25],46),view([CP+.6,1.22,-.35],[CP+1.1,.72,-1.25],40)),
  shot(COPY_CUT,view([FL+1.0,1.55,-1.5],[FL+.25,.95,-.45],52),view([FL+.95,1.52,-1.45],[FL+.25,.95,-.45],48)),
  // works: the camera car comes down the street; from its roof, the network's view, a man crossing.
  shot(at('works'),view([10,1.5,5.2],'testCar',44),view([10,1.5,5.2],'testCar',40)),
  shot(WORKS_CUT,view([-9.8,2.05,9],[2,.7,8.6],62),view([-2.3,2.05,9],[9.4,.7,8.6],62)),
  shot(STOP-1.6,view([-2.3,2.05,9],[9.4,.7,8.6],62),view([1.2,2.05,9],[12.9,.7,8.6],62)),
  shot(STOP,view([1.2,2.05,9],[12.9,.7,8.6],62)),
  // school: a column of camera cars down the boulevard after dark.
  shot(at('school'),view([LN+14,2.2,.6],[LN-30,1.0,3.35],34),view([LN+14,2.2,.6],[LN-16,1.0,3.35],38)),
  // end: through the red light; then up onto the pavement.
  shot(at('end'),view([LN-4,1.3,-7.4],[LN+14,2.2,-1.6],50),view([LN-4,1.3,-7.4],[LN+8,2.2,-1.6],50)),
  shot(RED_CUT,view([LN-104,1.5,-5.2],[LN-60,1.0,-5.0],48),view([LN-104,1.5,-5.2],[LN-92,1.0,-9.0],52)),
 ],
};
