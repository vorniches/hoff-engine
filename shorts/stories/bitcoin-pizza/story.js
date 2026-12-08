/**
 * Short: two pizzas for ten thousand bitcoins (Laszlo Hanyecz, Jacksonville, Florida, May 2010).
 *
 * Places: Laszlo's study at night (home-office) with the open tower that mines on its graphics card; the
 * inside of that computer (pc-interior with the graphics card); his house on a flat Florida street
 * (bungalow, range off) through four days, at dusk when the pizza comes and on a summer day later; his
 * kitchen (kitchen) at night and the next morning; Jeremy's room in California (dark-room); the pizza
 * place on a Jacksonville boulevard at dusk (boulevard, dusk, range off); a California boulevard at sunset
 * for the road trip (boulevard). Show, don't label: the only words are the forum post on Laszlo's monitor
 * and Jeremy's, and the print on the boxes and the delivery car's roof sign.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
const cuts=[
 ['offer',9.6],['mine',9.4],['wait',7.6],['jeremy',10.2],['deliver',8.0],['paid',8.0],['trip',8.8],['end',9.6],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;

// Sets: the study at the origin, the inside of the computer x = 200, the kitchen x = 300, Jeremy's room
// x = 400; the outdoor sets far apart: Laszlo's street x = 2000, the Jacksonville boulevard x = 4000, the
// California boulevard x = 6000.
const PC=200,KI=300,JR=400,HO=2000,SH=4000,RD=6000;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// ---- The forum post, typed on Laszlo's monitor (the real text of 18 May 2010, wrapped to the panel).
const POST=[
 ['Pizza for bitcoins?','#1a3a6a'],
 [''],
 ["I'll pay 10,000"],
 ['bitcoins for a couple'],
 ['of pizzas.. like'],
 ['maybe 2 large ones'],
 ['so I have some left'],
 ['over for the next day.'],
];
const postChars=POST.reduce((n,[s])=>n+s.length,0);
const FOLLOW=[
 ['Re: Pizza for bitcoins?','#1a3a6a'],
 [''],
 ['So nobody wants to'],
 ['buy me pizza? Is the'],
 ['bitcoin amount I\'m'],
 ['offering too low?'],
];
const followChars=FOLLOW.reduce((n,[s])=>n+s.length,0);
const screens={
 post:{theme:'page',title:'Bitcoin Forum',size:24,lines:POST},
 follow:{theme:'page',title:'Bitcoin Forum',size:24,lines:FOLLOW},
};
// Jeremy's monitor: the same thread, the offer on top.
const jeremyScreens={thread:{theme:'page',title:'Bitcoin Forum',size:20,lines:[...POST,[''],...FOLLOW.slice(2)]}};

// ---- Times of things that happen.
const SCREEN_CUT=at('offer',4.6);
const TOWER_CUT=at('mine',3.8);
const DAYS=[at('wait'),at('wait',1.0),at('wait',2.0),at('wait',3.0)],DESK_CUT=at('wait',4.0);
const PHONE_LIFT=at('jeremy',1.6),SHOP_CUT=at('jeremy',6.4);
const DOOR_CUT=at('deliver',3.0),HANDOVER=at('deliver',6.0);
const LID=at('paid',.8),PHOTO_CUT=at('paid',4.0),FLASHES=[at('paid',5.6),at('paid',6.5)];
const AGAIN_CUT=at('trip',4.4);
const SLICE=at('end',2.4),BITE=at('end',5.2);

// ---- Light per set.
const STUDY={light:{preset:'room-night'}},PCL={light:{preset:'room-night'}},
 MORNING={light:{preset:'office-morning'}},NOON={light:{preset:'midday'}},AFTERNOON={light:{preset:'late-afternoon'}},NIGHT={light:{preset:'room-night'}},
 DUSK={light:{preset:'california-dusk'}},SUNSET={light:{preset:'california-sunset'}},KNIGHT={light:{preset:'room-night',sky:{color:'#8a7a64',ground:'#4a3a2a',intensity:1.6}},exposure:1.2};
const looks=[
 {t:0,...STUDY},{t:TOWER_CUT,...PCL},
 {t:DAYS[0],...MORNING},{t:DAYS[1],...NOON},{t:DAYS[2],...AFTERNOON},{t:DAYS[3],...DUSK},{t:DESK_CUT,...STUDY},
 {t:at('jeremy'),...AFTERNOON},{t:SHOP_CUT,...AFTERNOON},
 {t:at('deliver'),...AFTERNOON},
 {t:at('paid'),...AFTERNOON},
 {t:at('trip'),...SUNSET},{t:AGAIN_CUT,...NOON},
 {t:at('end'),...MORNING},
];

// ---- Cast.
const person=(seed,top,bottom,hair,build,outfit,face='round',skin='#e2b898',hairColor='#3a2a1e')=>({texturedSkin:true,appearance:{seed,build,face,outfit},hair,skin,hairColor,top,bottom});

// The table in the kitchen: top at y 0.78, centred x = KI, z = 0.26; Laszlo's chair at z -0.64 faces +Z.
const TABLE={x:KI,z:.26,y:.78};
// The pizza boxes on the table face Laszlo's chair: their front (+Z) towards -Z.
const BOX_RY=PI;
// Laszlo's house: the front door at x 1.67, z -0.85 (bungalow hero house); he waits under the covered
// entry, the driver comes up from the kerb.
const DOOR=[HO+1.67,-.2],DRIVER_STOP=[HO+1.67,.62];

export default {
 id:'bitcoin-pizza',title:'Two pizzas for ten thousand bitcoins',duration:clock,beats,
 sets:{
  study:{location:'home-office',at:[0,0]},
  pc:{location:'pc-interior',at:[PC,0],options:{gpu:true}},
  kitchen:{location:'kitchen',at:[KI,0]},
  room:{location:'dark-room',at:[JR,0]},
  house:{location:'bungalow',at:[HO,0],options:{range:false}},
  shop:{location:'boulevard',at:[SH,0],options:{range:false}},
  road:{location:'boulevard',at:[RD,0]},
 },
 looks,
 cast:{
  // Laszlo Hanyecz, a programmer at home in Jacksonville.
  laszlo:person('laszlo-hanyecz','#4a5a6a','#34405a','short','regular','tee','angular','#e8c0a0','#4a3426'),
  // Jeremy Sturdivant, nineteen, in California.
  jeremy:person('jeremy-jercos','#5a3a3a','#2e3440','short','lean','hoodie','round','#ecc6a6','#6a4a2a'),
  // The delivery driver.
  driver:person('pizza-driver','#a8282a','#2e2e36','buzz','regular','tee','round','#c89a74','#1a1410'),
 },
 // Order matters: supports come before what rests on them, holders before what they hold.
 props:{
  // ---- The study.
  monitor:{kind:'wideMonitor',options:{screens}},
  keys:{kind:'officeKeyboard'},
  tower:{kind:'towerPC'},
  lamp:{kind:'deskLamp',options:{color:'#3a3c40'}},
  // ---- Jeremy's room.
  jMonitor:{kind:'wideMonitor',options:{screens:jeremyScreens}},
  jKeys:{kind:'officeKeyboard'},
  jPhone:{kind:'candyPhone',options:{color:'#2f3747',clock:'16:40'}},
  // ---- The delivery car and the pizzas.
  delivery:{kind:'car',options:{model:'civic',color:'#c8c6be',topper:'PIZZA',plate:null}},
  boxA:{kind:'pizzaBox'},boxB:{kind:'pizzaBox'},
  camera:{kind:'cameraFlash'},
  // ---- The kitchen next morning: the leftovers and the slice he takes.
  slice:{kind:'pizzaSlice'},
  // ---- Jeremy's road trip.
  tripCar:{kind:'car',options:{model:'accord',color:'#6e7276'}},
  sun:{kind:'sunDisc',options:{size:46}},
  // ---- Empty boxes piled by the kerb over the summer.
  ...Object.fromEntries(Array.from({length:9},(_,i)=>[`empty${i}`,{kind:'pizzaBox',options:{pie:false}}])),
  laszloCar:{kind:'car',options:{model:'camry',color:'#8a8a84'}},
 },
 actions:{
  // ---- offer: Laszlo types the post at night.
  monitor:[{do:'place',p:[0,-1.45],ry:0,set:{screen:'post',typed:0}},
   set(at('offer',.4),{typed:postChars*.35},SCREEN_CUT-at('offer',.4)),
   set(SCREEN_CUT,{typed:postChars},at('offer',8.6)-SCREEN_CUT),
   set(DESK_CUT,{screen:'follow',typed:0}),set(DESK_CUT+.2,{typed:followChars},2.6)],
  keys:[{do:'place',p:[0,-1.08],ry:0}],
  // The tower stands on the floor at the right end of the desk, its side off, the graphics card working.
  tower:[{do:'place',p:[1.15,-1.2],ry:-PI/2,set:{on:1,busy:1,open:1}}],
  lamp:[{do:'place',p:[-.62,-1.42],ry:.4,set:{on:1}}],
  laszlo:[{do:'place',seat:'home.chair',pose:'sit'},{do:'type',on:'keys',blend:.001},
   // wait: at the desk again, the follow-up typed, then he sits back.
   {at:DESK_CUT+3.0,do:'pose',pose:'sitShrug',blend:.5},
   // deliver: at his front door at dusk, waiting.
   {at:at('deliver'),do:'place',p:DOOR,ry:0,pose:'stand'},
   // Facing the driver, his left hand takes the box's right edge and his right hand its left edge.
   {at:HANDOVER-.45,do:'reach',L:'boxA.gripR',R:'boxA.gripL',blend:.4},
   {at:HANDOVER+.2,do:'pose',pose:'carry',reach:{L:'boxA.gripR',R:'boxA.gripL'},blend:.4},
   {at:HANDOVER+.9,do:'look',at:'boxA.top'},
   // paid: at the kitchen table, the boxes on it; he opens the top one and photographs the pie.
   {at:at('paid'),do:'place',p:[KI-.1,1.1],ry:PI,pose:'stand'},
   {at:LID-.4,do:'reach',R:'boxA.lidEdge',blend:.35},{at:LID+1.1,do:'reach',blend:.4},
   {at:PHOTO_CUT,do:'place',p:[KI-.1,1.1],ry:PI,pose:'stand'},
   // A snapshot one-handed: the right hand on the camera's grip, the left one free.
   {at:PHOTO_CUT+.6,do:'reach',R:'camera.gripR',blend:.6},
   {at:PHOTO_CUT+.9,do:'look',at:'boxA.pie'},
   // trip: away.
   {at:at('trip'),do:'hide'},
   // end: next morning at the table, the box with the leftovers in front of him.
   {at:at('end'),do:'place',seat:'kitchen.chair',pose:'sit'},
   {at:at('end',.2),do:'look',at:'boxA.pie'},
   {at:SLICE-.6,do:'reach',R:'slice.grip',blend:.5},
   {at:SLICE+.4,do:'pose',pose:'sitSip',reach:{R:'slice.grip'},blend:.7},
   {at:SLICE+.5,do:'look',at:null}],
  // ---- Jeremy's room in California.
  jMonitor:[{do:'place',p:[JR,-1.42],ry:0,set:{screen:'thread'}}],
  jKeys:[{do:'place',p:[JR,-1.08],ry:0}],
  // The phone lies by his right hand (the rig's R arm is on -X while he faces -Z).
  jPhone:[{do:'place',p:[JR-.4,-1.02],ry:-.3,set:{screen:'idle',light:0}},
   set(PHONE_LIFT,{light:1}),
   {at:PHONE_LIFT+.3,do:'attach',to:'jeremy',socket:'earR',by:'ear',rotation:[-1.45,0,PI/2],orient:true,travel:.6}],
  jeremy:[{do:'place',seat:'dark.chair',pose:'sit'},{do:'look',at:'jMonitor.display'},
   {at:PHONE_LIFT-.5,do:'reach',R:'jPhone.grip',blend:.45},
   {at:PHONE_LIFT+.3,do:'pose',pose:'sitPhone',reach:{R:'jPhone.grip'},blend:.6},
   {at:PHONE_LIFT+1.4,do:'look',at:'jMonitor.display'}],
  // ---- The delivery car: leaves the pizza place, pulls up at Laszlo's kerb; in summer, again.
  delivery:[{do:'hide'},
   // In front of the pizza place (the PIZZA store at x ≈ 23 on the south side), out into the lane.
   {at:SHOP_CUT,do:'place',p:[SH+21,-5.3],ry:0},
   {at:SHOP_CUT+.8,do:'drive',from:[SH+21,-5.3],to:[SH+52,-1.8],dur:at('deliver')-SHOP_CUT-.8,ease:'in'},
   {at:at('deliver'),do:'drive',from:[HO-30,10.2],to:[HO+2.6,10.2],dur:2.9,ease:'out'},
   {at:at('paid'),do:'hide'},
   {at:AGAIN_CUT,do:'drive',from:[HO-24,10.2],to:[HO+4.0,10.2],dur:3.6,ease:'out'}],
  // The driver carries the two boxes from the car up to the door and hands them over.
  driver:[{do:'hide'},
   {at:DOOR_CUT,do:'place',p:[HO+2.0,3.6],ry:PI,pose:'carry'},
   {at:DOOR_CUT+.05,do:'walk',to:DRIVER_STOP,pose:'carryWalk',endPose:'carry',speed:1.2},
   {at:HANDOVER-.7,do:'pose',pose:'give',reach:{L:'boxA.gripL',R:'boxA.gripR'},blend:.4},
   {at:HANDOVER+.3,do:'pose',pose:'stand',blend:.4},
   {at:HANDOVER+1.2,do:'turn',ry:0},{at:HANDOVER+1.4,do:'walk',to:[HO+2.1,6.0],speed:1.3},
   {at:at('paid'),do:'hide'}],
  boxA:[{do:'hide'},
   {at:DOOR_CUT,do:'attach',to:'driver',socket:'carry',by:'center'},
   // The box keeps its heading through the handover: turned round in his hold.
   {at:HANDOVER,do:'attach',to:'laszlo',socket:'carry',by:'center',rotation:[0,PI,0],travel:.5,arc:.01},
   // paid: on the table in front of him, the lid comes up.
   {at:at('paid'),do:'place',p:[TABLE.x-.1,TABLE.y,TABLE.z+.08],ry:0,set:{open:0,taken:0}},
   set(LID,{open:1},1.0),
   // end: next morning, the leftovers: five slices gone, the one by his hand still in the box.
   {at:at('end'),do:'place',p:[TABLE.x,TABLE.y,TABLE.z-.08],ry:BOX_RY,set:{open:1,taken:[0,1,2,3,4,7]}}],
  boxB:[{do:'hide'},
   {at:DOOR_CUT,do:'attach',to:'boxA',socket:'top',by:'base'},
   {at:at('paid'),do:'place',p:[TABLE.x-.62,TABLE.y,TABLE.z],ry:.15,set:{open:0}},
   {at:at('trip'),do:'hide'}],
  camera:[{do:'hide'},{at:at('paid'),do:'place',p:[TABLE.x+.32,TABLE.y+.056,TABLE.z+.36],ry:PI-.3},
   {at:PHOTO_CUT+1.0,do:'attach',to:'laszlo',socket:'eyes',by:'viewfinder',travel:.7,arc:.05},
   {do:'set',state:{fire:FLASHES}},{at:at('trip'),do:'hide'}],
  slice:[{do:'hide'},
   {at:at('end'),do:'attach',to:'boxA',socket:'pie',by:'tip',rotation:[0,7*PI/4,0]},
   {at:SLICE,do:'attach',to:'laszlo',socket:'mouth',by:'bite',rotation:[.12,0,0],orient:true,travel:1.1,arc:.06},
   set(BITE,{bitten:.25},.3)],
  // ---- The road trip: a car drives off down the boulevard into the setting sun.
  tripCar:[{do:'hide'},{at:at('trip'),do:'drive',from:[RD+26,1.6],to:[RD-60,1.6],ry:PI,dur:AGAIN_CUT-at('trip')},{at:AGAIN_CUT,do:'hide'}],
  sun:[{do:'place',p:[RD-640,24,0],ry:PI/2}],
  // ---- Summer: the empty boxes piled on the lawn by the driveway, his car in the drive.
  ...Object.fromEntries(Array.from({length:9},(_,i)=>{
   const pile=i<5?0:1,k=pile?i-5:i;
   // Each box rests on the one below it.
   const spot=k?{do:'attach',to:`empty${i-1}`,socket:'top',by:'base',rotation:[0,.06*((i*7)%5-2),0]}:{do:'place',p:[HO+2.5+pile*.48,6.9-pile*.3],ry:.1*pile};
   return [`empty${i}`,[{do:'hide'},{at:AGAIN_CUT,...spot}]];
  })),
  // His car in the drive: parked a little differently every day, gone on the third.
  laszloCar:[{do:'place',p:[HO-1.4,4.2],ry:PI/2},{at:DAYS[1],do:'place',p:[HO-1.3,3.4],ry:PI/2+.04},
   {at:DAYS[2],do:'hide'},{at:DAYS[3],do:'place',p:[HO-1.45,4.6],ry:PI/2-.03}],
 },
 tracks:{
  delivery:[{t:at('deliver')-.01,set:{distance:0}},{t:at('deliver'),set:{distance:32}},{t:at('deliver',2.9),set:{distance:36}}],
 },
 ambience:{
  study:{beds:[{sound:'amb-florida-night',gain:.12},{sound:'gpu-fans',gain:.35}],extras:[]},
  pc:{beds:[{sound:'gpu-fans',gain:.8},{sound:'bus-chatter',gain:.2}],extras:[]},
  house:{beds:[{sound:'amb-florida-day',gain:.4}],extras:[]},
  kitchen:{beds:[{sound:'amb-kitchen-fridge',gain:.3},{sound:'amb-florida-day',gain:.12}],extras:[]},
  room:{beds:[{sound:'amb-apartment-night',gain:.35}],extras:[]},
  shop:{beds:[{sound:'amb-boulevard',gain:.35},{sound:'amb-florida-night',gain:.25}],extras:[]},
  road:{beds:[{sound:'amb-boulevard',gain:.4},{sound:'amb-dusk-birds',gain:.2}],extras:[]},
 },
 sounds:[
  // offer: the post goes in; the screen close-up.
  {t:SCREEN_CUT-.1,sound:'whoosh-dry',gain:.2},
  // mine: in close on the card, then inside the case.
  {t:TOWER_CUT-.15,sound:'whoosh-cut',gain:.3},
  // wait: four days snap past.
  ...DAYS.slice(1).map(t=>({t:t-.05,sound:'whoosh-dry',gain:.18})),
  ...DAYS.map(t=>({t:t+.15,sound:'clock-tick',gain:.35})),
  {t:DESK_CUT-.08,sound:'whoosh-cut',gain:.25},
  // jeremy: the phone lights, he dials; the pizza place.
  ...[0,.22,.41,.66,.83,1.05,1.24].map((dt,i)=>({t:PHONE_LIFT+.95+dt,sound:'phone-keys',variant:(i*3%8)/8+.01,at:'jPhone',gain:.35})),
  {t:SHOP_CUT-.1,sound:'whoosh-cut',gain:.3},
  {t:SHOP_CUT+.3,sound:'car-door-slam',at:'delivery',gain:.5},{t:SHOP_CUT+.6,sound:'car-start-drive',at:'delivery',gain:.45},
  // deliver: the car pulls up, the door slams; the boxes change hands.
  {t:at('deliver',.1),sound:'car-arrive',at:'delivery',gain:.55},
  {t:DOOR_CUT-.2,sound:'car-door-slam',at:'delivery',gain:.6},
  {t:HANDOVER,sound:'box-table',at:'boxA',gain:.3},
  // paid: the lid, the camera's flash.
  {t:LID+.2,sound:'box-open',at:'boxA',gain:.5},
  {t:PHOTO_CUT-.1,sound:'whoosh-dry',gain:.2},
  {t:FLASHES[0]-.5,sound:'flash-charge',at:'camera',gain:.3},
  ...FLASHES.map(t=>({t,sound:'camera-shutter-flash',at:'camera',gain:.6})),
  // trip: off into the sunset; the delivery car again in summer.
  {t:at('trip',.1),sound:'car-start-drive',at:'tripCar',gain:.5},
  {t:AGAIN_CUT-.1,sound:'whoosh-cut',gain:.3},
  {t:AGAIN_CUT+.1,sound:'car-arrive',at:'delivery',gain:.5},
  // end: the value lands; the morning, the slice, the bite.
  {t:at('end')-.7,sound:'riser-light',gain:.25},{t:at('end'),sound:'hit-low',gain:.35},
  {t:BITE,sound:'pizza-bite',at:'laszlo',gain:.7},{t:BITE+.9,sound:'pizza-bite',variant:.5,at:'laszlo',gain:.5},
 ],
 camera:[
  // offer: over his shoulder at the desk, the open tower beside it; then the post on the screen.
  shot(at('offer'),view([1.0,1.5,.75],[.15,.7,-1.3],56),view([.9,1.46,.6],[.1,.72,-1.3],52)),
  shot(SCREEN_CUT,view([.24,1.14,-.86],'monitor.display',40),view([.22,1.12,-.9],'monitor.display',37)),
  // mine: low on the open tower, the card's fans turning; then inside the case along the card.
  shot(at('mine'),view([1.0,.7,-.35],[1.15,.4,-1.2],46),view([1.05,.6,-.55],[1.15,.4,-1.2],40)),
  shot(TOWER_CUT,view([PC-.6,2.4,-1.8],[PC+.6,1.1,4.3],56),view([PC+.4,2.0,-.6],[PC+1.4,1.0,4.3],52)),
  // wait: the house through four days; then at the desk at night again.
  ...DAYS.map((t,i)=>shot(t,view([HO+9-i*.15,1.65,15.8],[HO+.4,1.6,2.0],50))),
  shot(DESK_CUT,view([1.05,1.4,.25],[0,1.0,-1.0],48),view([.9,1.38,.15],[0,1.0,-1.0],46)),
  // jeremy: his room, the phone to his ear; then the pizza place on the boulevard at dusk.
  shot(at('jeremy'),view([JR-.62,1.32,-1.5],[JR-.02,1.2,-.6],52),view([JR-.58,1.3,-1.42],[JR-.02,1.22,-.6],48)),
  shot(SHOP_CUT,view([SH+31,1.5,4.5],[SH+22.5,2.1,-10.5],50),view([SH+33,1.5,4.0],[SH+30,1.6,-4],50)),
  // deliver: the car pulls up at the kerb; the driver brings the boxes to the door.
  shot(at('deliver'),view([HO+8,1.5,18.5],[HO+1,1.0,9.8],46),view([HO+7,1.5,18],[HO+2.4,1.0,9.8],44)),
  shot(DOOR_CUT,view([HO+3.9,1.5,3.1],[HO+1.7,1.1,.6],50),view([HO+3.7,1.48,2.7],[HO+1.7,1.1,.25],48)),
  // paid: the kitchen at night, the lid comes up; he photographs the pie.
  shot(at('paid'),view([KI+1.25,1.85,.95],[KI-.12,1.0,.62],54),view([KI+1.15,1.8,.9],[KI-.12,1.0,.62],50)),
  shot(PHOTO_CUT,view([KI+1.0,1.25,-.7],[KI-.15,1.15,.75],50),view([KI+.9,1.22,-.6],[KI-.15,1.15,.75],46)),
  // trip: behind the car as it drives into the sun; then the summer kerb with the boxes.
  shot(at('trip'),view([RD+33,1.1,-1.2],'tripCar',46),view([RD+33,1.1,-1.2],'tripCar',30)),
  shot(AGAIN_CUT,view([HO+5.6,1.35,3.4],[HO+2.4,.7,8.2],52),view([HO+5.4,1.3,3.7],[HO+2.6,.75,8.4],50)),
  // end: the next morning at the table, the slice.
  shot(at('end'),view([KI+1.0,1.5,.75],[KI,.98,-.3],46),view([KI+.85,1.46,.55],[KI,1.1,-.45],40)),
 ],
};
