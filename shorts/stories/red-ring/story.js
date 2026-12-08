/**
 * Short: the Xbox 360's Red Ring of Death and the towel trick (2005–2008).
 *
 * Places: a guy's living room in a rented American apartment at night (living-room: the couch, the
 * television with the game on its live feed, the console on the carpet, the desk with his PC, the bathroom
 * with the towel bar); his apartment block seen from the street at night and by day (block-exterior);
 * inside the console at a person's scale, the graphics chip on its solder balls (pc-interior with the
 * `cpuChip` in its `bga` form); the repair depot in Texas (warehouse-dock). The game on the television is
 * a chase camera behind a car on a dusk boulevard (a boulevard set far away, seen only through the feed).
 * Show, don't label: words appear only on the PC's screen (the forum page) and on the return label.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
// Beat lengths fit the voice-over at about 2.7 words a second. The action inside a beat is staged on a
// base length and stretched to the beat, so `at(id, dt)` takes dt in base seconds.
const cuts=[
  ['towels',10.2,7.6],['died',10.2,8.8],['many',9.1,7.4],['heat',8.4,7.6],['crack',7.4,6.8],['cure',10.5,9.0],
  ['cook',9.1,8.4],['back',5.2,4.8],['billion',9.1,8.0],['coffin',7.4,7.2],['end',5.2,4.6],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const stretch=Object.fromEntries(cuts.map(([id,len,base])=>[id,len/base]));
const at=(id,dt=0)=>time[id]+dt*stretch[id];

// Sets: the living room at the origin, the block at night x = 200, inside the console x = 400, the depot
// x = 600, the block by day x = 800, the boulevard of the game far away at x = 3000.
const NB=200,CH=400,DP=600,DB=800,GM=3000;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// ---- The living room (living-room layout): the television on its stand, the console on the carpet in
// front of it, the couch facing them, the desk in the back left corner, the towel bar in the bathroom.
const TV=[0,-1.53],XB=[.78,-1.28],COUCH='living.couch',BAR={x:4.07,y:1.22,z:-.9};
// He crouches at the console's left end, facing it, so its front with the ring stays open to the camera.
const KNEEL=[XB[0]-.6,XB[1]+.04],KNEEL_RY=PI/2;
const XH=.083; // console height
// The two towels cross: A runs across the console, B front to back (so B never swings through him).
const TA=PI/2,TB=0;
const BOX=[XB[0]-.1,XB[1]+.5]; // the return box on the carpet in front of the console, at his right hand

// ---- Times of things that happen.
// towels: the second towel goes over, he tucks the corners, presses the button through the cloth.
const T2_SPREAD=at('towels',.5),T2_DROP=at('towels',1.5),TUCK=at('towels',2.6),TOWEL_CUT=at('towels',4.3),PRESS=at('towels',5.4);
// died: the game freezes, then the ring goes red.
const FREEZE=at('died',3.4),DIED_CUT=at('died',4.6),RING_OUT=at('died',5.3),RING_RED=at('died',6.2);
// heat and crack: evenings and nights on the chip.
const CYCLE=2.0;
// cure: the forum page, then the bathroom.
const BATH_CUT=at('cure',3.6),GRAB=at('cure',5.0);
// cook: the hot towels, off, cool, on.
const TOUCH=at('cook',1.0),OFF0=at('cook',2.1),OFF1=at('cook',3.3),COOK_CUT=at('cook',4.6),ON_PRESS=at('cook',6.0);
// back: red again, then the towels again.
const RED_AGAIN=at('back',1.0),BACK_CUT=at('back',2.5);
// coffin: the mail truck stops, the carrier walks to the door; inside, the box is open.
const BOX_CUT=at('coffin',3.8);
// end: the wrapped console goes in, the flaps close.
const INTO=at('end',.6),SHUT=at('end',2.4);

// ---- The game: a chase camera behind a red car on the dusk boulevard, keyed 24 times a second.
// The car drives along X; the feed stops updating when the game freezes.
const GAME={x0:GM-120,z:2.1,speed:14};
const carX=t=>GAME.x0+(t-at('died'))*GAME.speed;
function gameFeed(t0,t1){
  const keys=[];
  for(let t=t0;t<=t1;t+=1/24){const x=carX(t),sway=Math.sin(t*1.7)*.35;
    keys.push(set(t,{feedP:[x-7.5,2.6,GAME.z+sway],feedL:[x+6,1.0,GAME.z-sway*.4],feedFov:58}));}
  return keys;
}

// ---- The PC on the desk: a forum thread about the towel trick.
const forum=(ctx,name,w,h)=>{
  ctx.fillStyle='#e8eaee';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#3a5a8a';ctx.fillRect(0,0,w,h*.1);
  ctx.fillStyle='#ffffff';ctx.font=`bold ${h*.05}px Verdana, sans-serif`;ctx.fillText('360 Owners Forum  >  Hardware  >  Red Ring',w*.03,h*.066);
  ctx.fillStyle='#d0d6e0';ctx.fillRect(w*.03,h*.14,w*.94,h*.11);
  ctx.fillStyle='#1a2a4a';ctx.font=`bold ${h*.058}px Verdana, sans-serif`;ctx.fillText('3 red lights?? TOWEL TRICK WORKS!!!',w*.05,h*.215);
  const lines=['wrap it in 3 towels, leave it ON','about 20 min till its really hot','unwrap, let it cool down','turn it on... GREEN!! been playing','for 2 days now  :)'];
  ctx.fillStyle='#202020';ctx.font=`${h*.048}px Verdana, sans-serif`;
  lines.forEach((l,i)=>ctx.fillText(l,w*.08,h*(.35+i*.085)));
  ctx.fillStyle='#8a8a8a';ctx.font=`${h*.04}px Verdana, sans-serif`;ctx.fillText('posted by xXg4merXx   reply #1 of 2,341',w*.08,h*.84);
};

// ---- Light per set.
const ROOM={light:{preset:'room-night'},exposure:1.1},STREET={light:{preset:'office-night'},exposure:.95},
  CHIP={light:{preset:'room-night'},exposure:.9},CHIP_COLD={light:{preset:'room-night'},exposure:.62},CHIP_CRACK={light:{preset:'midday'},exposure:.75},
  DEPOT={light:{preset:'midday'},exposure:1.0},DAY={light:{preset:'midday'},exposure:1.0};
const chipLooks=[];
for(let k=0;k<10;k++){const t=at('heat')+k*CYCLE;chipLooks.push(t<at('crack')?{t,...CHIP}:{t,...CHIP_CRACK},{t:t+CYCLE*.55,...(t<at('crack')?CHIP_COLD:CHIP_CRACK)});}
const looks=[
  {t:0,...ROOM},{t:at('many'),...STREET},...chipLooks.filter(l=>l.t<at('cure')),{t:at('cure'),...ROOM},
  {t:at('billion'),...DEPOT},{t:at('coffin'),...DAY},{t:BOX_CUT,...ROOM},
];

// ---- The block at night: one console in three dies; red blinks come up in lit windows.
const BLOCK_OPTS={facade:'plaster',color:'#c8bca8',floors:5,bays:7,lit:[[0,1],[1,3],[2,0],[2,2],[3,4],[4,1],[5,3],[6,0],[6,2],[1,0],[4,3],[3,1]],night:true,trees:true};
const winAt=(b,f)=>[NB+(b-3)*3.2,f*3.0+1.65,.25];
const RED_WINDOWS=[[2,3,1.4],[4,2,2.6],[3,2,3.9],[2,1,5.0]];

// ---- The chip: heat cycles; the cracks grow evening by evening.
const chipKeys=[];
for(let k=0;k<10;k++){
  const t=at('heat')+k*CYCLE;if(t>at('cure')-.5)break;
  const h=t<at('crack')?1:0;
  chipKeys.push(set(t,{heat:h,warp:.1},CYCLE*.45),set(t+CYCLE*.55,{heat:0,warp:1},CYCLE*.4));
}

// ---- The depot: pallets of white return boxes.
const PALLETS=[[-3,1.6],[-1.6,1.6],[-3,0],[-1.6,0],[2.2,1.8],[3.5,1.8],[2.2,.3],[3.5,.3]];

export default {
  id:'red-ring',title:'The Red Ring of Death and the towel trick',duration:clock,beats,
  sets:{
    room:{location:'living-room',at:[0,0]},
    night:{location:'block-exterior',at:[NB,0],options:BLOCK_OPTS},
    chip:{location:'pc-interior',at:[CH,0]},
    depot:{location:'warehouse-dock',at:[DP,0]},
    day:{location:'block-exterior',at:[DB,0],options:{...BLOCK_OPTS,lit:[],night:false}},
    game:{location:'boulevard',at:[GM,0],options:{dusk:true}},
  },
  looks,
  cast:{
    // The owner: early twenties, a grey hoodie, jeans.
    guy:{texturedSkin:true,appearance:{seed:'rrod-guy',build:'lean',face:'round',outfit:'hoodie'},hair:'short',skin:'#e8c4a2',hairColor:'#3a2a1c',top:'#6a6e74',bottom:'#3a4660'},
    // The mail carrier.
    carrier:{texturedSkin:true,appearance:{seed:'mail-carrier',build:'regular',outfit:'workshirt'},hair:'short',skin:'#b88a68',hairColor:'#1a1410',top:'#7a96b8',bottom:'#2e3a5a'},
    // A worker at the repair depot.
    worker:{texturedSkin:true,appearance:{seed:'depot-worker',build:'heavy',outfit:'tee'},hair:'buzz',skin:'#d8a888',hairColor:'#2a1e14',top:'#3a4a5a',bottom:'#4a4a52'},
  },
  // Order matters: supports come before what rests on them, holders before what they hold.
  props:{
    tv:{kind:'crt',options:{housing:'tv',style:'tv',feed:[192,144],feedGain:1.2}},
    xbox:{kind:'xbox360'},
    pad:{kind:'gamepad'},
    towelA:{kind:'towel',options:{color:'#e8ecf0',seed:1,layer:0}},
    towelB:{kind:'towel',options:{color:'#4a78b0',seed:2,layer:1}},
    towelC:{kind:'towel',options:{color:'#7aa868',seed:3,layer:0}},
    monitor:{kind:'lcdMonitor',options:{drawScreen:forum}},
    keys:{kind:'officeKeyboard'},
    pc:{kind:'towerPC'},
    ...Object.fromEntries(RED_WINDOWS.map((_,i)=>[`red${i}`,{kind:'pulseLight',options:{color:'#ff2a1a',size:1.5,power:7,distance:5}}])),
    chip:{kind:'cpuChip',options:{bga:true,size:3.2,balls:20}},
    ...Object.fromEntries(PALLETS.map((_,i)=>[`pallet${i}`,{kind:'cartonPallet',options:{nx:2,ny:3,nz:2,size:[.5,.24,.42],color:'#f4f2ec'}}])),
    jack:{kind:'palletJack'},
    jackLoad:{kind:'cartonPallet',options:{nx:2,ny:3,nz:2,size:[.5,.24,.42],color:'#f4f2ec'}},
    truck:{kind:'car',options:{model:'npr',color:'#e8e8e4',cargo:true,sounds:{}}},
    mail:{kind:'car',options:{model:'llv',color:'#f0f0ec',sounds:{}}},
    box:{kind:'shippingBox'},
    mailBox:{kind:'shippingBox'},
  },
  actions:{
    // ---- The living room.
    tv:[{do:'place',p:TV,ry:0,set:{screen:'off',feedP:[GM-127.5,2.6,GAME.z],feedL:[GM-114,1,GAME.z],feedFov:58}},
      set(at('died'),{screen:'feed'}),
      ...gameFeed(at('died'),FREEZE),
      // The frozen frame stays on the glass; after the cut the set is off until the game comes back.
      set(at('many'),{screen:'off'}),
      set(at('cook'),{screen:'off'}),set(at('back'),{screen:'feed'}),...gameFeed(at('back'),RED_AGAIN-.2),
      set(at('billion'),{screen:'off'})],
    xbox:[{do:'place',p:XB,ry:0,set:{ring:'off',on:0}},
      // towels: on once the button is pressed under the towels; a dead console goes red at once.
      set(PRESS+.15,{ring:'green',on:1}),set(PRESS+1.0,{ring:'red'}),
      // died: playing, then dead.
      set(at('died'),{ring:'one',on:1}),set(RING_OUT,{ring:'off',on:1}),set(RING_RED,{ring:'red'}),
      set(at('many'),{ring:'off',on:0}),
      // cook: cooked under the towels (on), off, then on again: green.
      set(at('cook'),{ring:'red',on:1,spill:.5}),set(OFF1+.4,{ring:'off',on:0,spill:1}),set(ON_PRESS+.12,{ring:'green',on:1}),set(ON_PRESS+1.3,{ring:'one'}),
      // back: a week later it dies again.
      set(at('back'),{ring:'one',on:1}),set(RED_AGAIN,{ring:'red'}),set(BACK_CUT,{ring:'red',on:1,spill:.5}),
      // coffin and end: dead and dark, then into the box.
      set(BOX_CUT,{ring:'off',on:0,spill:1}),
      {at:INTO,do:'attach',to:'box',socket:'inside',by:'base',travel:1.0,arc:.18}],
    // Towel A: already over the console at the start; towel B goes on top; both stay through the cook.
    towelA:[{do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,TA,0]},set(0,{drape:1,tuck:.75,hang:0,fold:0}),
      {at:at('died'),do:'hide'},
      // cure: it hangs on the bathroom bar.
      {at:at('cure'),do:'place',p:[BAR.x,BAR.y,BAR.z+.18],ry:PI/2,set:{drape:0,tuck:0,hang:1,fold:0},visible:true},
      {at:GRAB,do:'attach',to:'guy',socket:'carry',by:'center',rotation:[0,0,0],travel:.45,arc:.05},set(GRAB,{hang:0,fold:1},.45),
      // cook: wrapped, then pulled off into a heap beside the console.
      {at:at('cook'),do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,TA,0]},set(at('cook'),{hang:0,fold:0,drape:1,tuck:1}),
      set(OFF0,{drape:0,lift:.3},.6),{at:OFF0+.6,do:'place',p:[XB[0]-.3,XB[1]+.55],ry:.4,travel:.4},set(OFF0+.6,{lift:0,fold:.75},.4),
      // back: on again.
      {at:BACK_CUT,do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,TA,0]},set(BACK_CUT,{fold:0,drape:1,tuck:.3}),set(BACK_CUT+.2,{tuck:.9},1.3),
      {at:at('billion'),do:'hide'}],
    towelB:[{do:'attach',to:'guy',socket:'carry',by:'center',rotation:[0,0,0]},set(0,{fold:1,hang:0,drape:0}),
      // towels: spread over the console, falls over it, tucked in.
      {at:T2_SPREAD,do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,TB,0],travel:.45,arc:.05},
      set(T2_SPREAD,{fold:0,lift:.32},.45),set(T2_DROP,{drape:1,lift:0},.55),set(TUCK,{tuck:1},1.3),
      {at:at('died'),do:'hide'},
      {at:at('cure'),do:'place',p:[BAR.x,BAR.y,BAR.z-.18],ry:PI/2,set:{drape:0,tuck:0,lift:0,hang:1,fold:0},visible:true},
      {at:GRAB+.15,do:'attach',to:'guy',socket:'carry',by:'center',rotation:[0,0,0],offset:[0,.07,0],travel:.45,arc:.05},set(GRAB+.15,{hang:0,fold:1},.45),
      {at:at('cook'),do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,TB,0]},set(at('cook'),{hang:0,fold:0,drape:1,tuck:1}),
      set(OFF0+.5,{drape:0,lift:.34},.6),{at:OFF0+1.1,do:'place',p:[XB[0]-.28,XB[1]+.58],ry:-.3,travel:.4},set(OFF0+1.1,{lift:.08,fold:.7},.4),
      {at:BACK_CUT,do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,TB,0]},set(BACK_CUT,{fold:0,lift:0,drape:1,tuck:.3}),set(BACK_CUT+.2,{tuck:.9},1.3),
      {at:at('billion'),do:'hide'}],
    // Towel C: the one the console goes into the box in.
    towelC:[{do:'hide'},{at:BOX_CUT,do:'attach',to:'xbox',socket:'base',by:'center',rotation:[0,.2,0],visible:true},set(BOX_CUT,{drape:1,tuck:1,fold:0,hang:0})],
    pad:[{do:'hide'},
      {at:at('died'),do:'attach',to:'guy',socket:'carry',by:'center',rotation:[-.55,0,0],offset:[0,-.12,-.1],orient:true,visible:true},
      {at:at('many'),do:'hide'},
      {at:at('back'),do:'attach',to:'guy',socket:'carry',by:'center',rotation:[-.55,0,0],offset:[0,-.12,-.1],orient:true,visible:true},
      {at:BACK_CUT,do:'hide'}],
    monitor:[{do:'place',p:[-1.8,-1.78],ry:0,set:{screen:'forum'}}],
    keys:[{do:'place',p:[-1.8,-1.5],ry:0}],
    pc:[{do:'place',p:[-1.25,-1.72],ry:0,set:{on:1,busy:.3}}],
    guy:[
      // towels: crouched at the console, towel B in his hands.
      {do:'place',p:KNEEL,ry:KNEEL_RY,pose:'crouch'},{do:'pose',pose:'crouch',reach:{L:'towelB.gripL',R:'towelB.gripR'},blend:.001},
      {at:T2_DROP-.1,do:'pose',pose:'crouch',reach:null,blend:.4},
      {at:TUCK,do:'reach',L:'xbox.gripL',R:'xbox.gripR',blend:.45},
      {at:TUCK+1.4,do:'reach',blend:.4},
      {at:PRESS-.55,do:'reach',L:'xbox.powerNear',blend:.3},{at:PRESS-.15,do:'reach',L:'xbox.power',blend:.15},{at:PRESS+.35,do:'reach',blend:.35},
      // died: last night, on the couch, playing.
      {at:at('died'),do:'place',seat:COUCH,pose:'sit'},
      {at:at('died'),do:'pose',pose:'sit',reach:{L:'pad.gripR',R:'pad.gripL'},blend:.001},
      {at:FREEZE+.3,do:'look',at:'tv.display'},
      {at:RING_RED+.2,do:'pose',pose:'sitShock',reach:{L:'pad.gripR',R:'pad.gripL'},blend:.35},
      {at:at('many'),do:'hide'},
      // cure: at the desk reading the forum, then in the bathroom taking the towels.
      {at:at('cure'),do:'place',seat:'living.desk',pose:'sitReadLow',visible:true},
      {at:BATH_CUT,do:'place',p:[3.0,-.9],ry:PI/2,pose:'stand'},
      {at:BATH_CUT+.05,do:'walk',to:[3.66,-.9],speed:1.1,ry:PI/2},
      {at:GRAB-.35,do:'reach',L:'towelA.center',R:'towelB.center',blend:.3},
      {at:GRAB+.2,do:'pose',pose:'carry',reach:{L:'towelA.gripL',R:'towelA.gripR'},blend:.4},
      {at:GRAB+.9,do:'turn',ry:-PI/2},
      {at:GRAB+1.5,do:'walk',to:[2.35,-.9],pose:'carryWalk',endPose:'carry',speed:.8},
      // cook: crouched at the hot bundle; a touch, the towels pulled off one by one, the button.
      {at:at('cook'),do:'place',p:KNEEL,ry:KNEEL_RY,pose:'crouch'},{at:at('cook'),do:'reach',blend:.001},
      {at:TOUCH-.3,do:'reach',L:'xbox.top',blend:.3},{at:TOUCH+.12,do:'reach',blend:.12},
      {at:OFF0-.15,do:'reach',L:'towelA.gripL',R:'towelA.gripR',blend:.3},{at:OFF0+.5,do:'reach',L:'towelB.gripL',R:'towelB.gripR',blend:.25},{at:OFF0+1.05,do:'reach',blend:.35},
      {at:ON_PRESS-.55,do:'reach',L:'xbox.powerNear',blend:.3},{at:ON_PRESS-.12,do:'reach',L:'xbox.power',blend:.12},{at:ON_PRESS+.4,do:'reach',blend:.35},
      {at:ON_PRESS+.9,do:'pose',pose:'crouch',blend:.3},
      // back: on the couch again.
      {at:at('back'),do:'place',seat:COUCH,pose:'sit'},
      {at:at('back'),do:'pose',pose:'sit',reach:{L:'pad.gripR',R:'pad.gripL'},blend:.001},
      {at:RED_AGAIN+.3,do:'pose',pose:'sitSlump',blend:.5},
      {at:BACK_CUT,do:'place',p:KNEEL,ry:KNEEL_RY,pose:'crouch'},{at:BACK_CUT,do:'reach',L:'xbox.gripL',R:'xbox.gripR',blend:.001},{at:BACK_CUT+1.6,do:'reach',blend:.4},
      {at:at('billion'),do:'hide'},
      // coffin: the box open on the carpet; end: the console goes in.
      {at:BOX_CUT,do:'place',p:KNEEL,ry:KNEEL_RY,pose:'crouch',visible:true},
      {at:INTO-.4,do:'reach',L:'xbox.gripL',R:'xbox.gripR',blend:.35},{at:INTO+1.2,do:'reach',blend:.4},
      {at:SHUT-.2,do:'reach',L:'box.gripL',R:'box.gripR',blend:.35}],
    // ---- The block at night: four dark windows come up red, one after another.
    ...Object.fromEntries(RED_WINDOWS.map(([b,f,dt],i)=>[`red${i}`,[{do:'place',p:winAt(b,f),set:{on:0,rate:1.6}},set(at('many',dt),{on:1},.15),{at:at('heat'),do:'hide'}]])),
    // ---- Inside the console.
    chip:[{do:'place',p:[CH,0],ry:0,set:{heat:0,warp:0,crack:0,melt:0}},...chipKeys,
      set(at('crack',.2),{crack:.55},2.2),set(at('crack',2.6),{crack:1.05},3.6)],
    // ---- The depot.
    ...Object.fromEntries(PALLETS.map(([x,z],i)=>[`pallet${i}`,[{do:'place',p:[DP+x,z],ry:i%2?.04:-.03}]])),
    truck:[{do:'place',p:[DP,-9.6],ry:-PI/2,set:{cargoOpen:1}}],
    worker:[{do:'place',p:[DP+.1,2.25],ry:PI,pose:'stand'},{do:'reach',L:'jack.handleL',R:'jack.handleR',blend:.001},
      {at:at('billion',.5),do:'push',item:'jack',blend:.2}],
    // ---- The block by day: the mail truck pulls up, the carrier walks the box to the door.
    mail:[{do:'hide'},{at:at('coffin'),do:'drive',from:[DB-30,7.2],to:[DB+2.5,7.2],dur:2.6,ease:'out'}],
    carrier:[{do:'hide'},{at:at('coffin',2.4),do:'place',p:[DB+1.2,5.6],ry:PI,pose:'carry',visible:true},
      {at:at('coffin',2.5),do:'walk',to:[DB+.4,2.6],pose:'carryWalk',endPose:'carry',speed:1.2}],
    mailBox:[{do:'hide'},{at:at('coffin',2.4),do:'attach',to:'carrier',socket:'carry',by:'center',rotation:[0,PI/2,0],visible:true},{at:BOX_CUT,do:'hide'}],
    box:[{do:'hide'},{at:BOX_CUT,do:'place',p:BOX,ry:0,set:{open:1,tape:0},visible:true},
      set(SHUT,{open:0},1.4),set(SHUT+1.5,{tape:1},.6)],
  },
  // Each place has its own bed; the console's fans and the game play only while they run.
  ambience:{
    room:{beds:[{sound:'amb-living-room',gain:.35},
      {sound:'fan-strain',gain:.45,during:[[PRESS+.3,at('died')],[at('cook'),OFF1+.4],[BACK_CUT,at('billion')]]},
      {sound:'console-fan',gain:.4,during:[[at('died'),at('many')],[ON_PRESS+.3,at('cook',8.4)],[at('back'),BACK_CUT]]},
      {sound:'game-loop',gain:.5,during:[[at('died'),FREEZE],[at('back'),RED_AGAIN-.2]]}],extras:[]},
    night:{beds:[{sound:'amb-suburb-night',gain:.45}],extras:[]},
    chip:{beds:[{sound:'console-fan',gain:.55}],extras:[]},
    depot:{beds:[{sound:'amb-repair-depot',gain:.45}],extras:[]},
    day:{beds:[{sound:'amb-suburb-morning',gain:.45}],extras:[]},
    game:{beds:[],extras:[]},
  },
  sounds:[
    // towels: the second towel shaken out and dropped over, the corners tucked, the button through the cloth.
    {t:T2_SPREAD-.05,sound:'towel-flap',variant:0,at:'towelB',gain:.55},{t:T2_DROP,sound:'towel-flap',variant:.25,at:'towelB',gain:.45},
    {t:TUCK+.1,sound:'towel-tuck',at:'xbox',gain:.55},{t:TUCK+1.0,sound:'towel-tuck',at:'xbox',gain:.4},
    {t:PRESS,sound:'console-power',at:'xbox',gain:.4},{t:PRESS+.5,sound:'disc-spin',at:'xbox',gain:.25},
    // died: the game hangs, he leans in; close on the ring as it goes out and turns red.
    {t:FREEZE,sound:'game-freeze',at:'tv',gain:.6},{t:FREEZE+.35,sound:'couch-creak',at:'guy',gain:.4},
    {t:RING_RED-.04,sound:'rrod-sting',gain:.65},
    // many: one dark window after another comes up red.
    ...RED_WINDOWS.map(([,,dt],i)=>({t:at('many',dt),sound:'hit-thermal',gain:.14+.03*i})),
    // heat: into the console; every evening the board ticks as it warms.
    {t:at('heat')-.25,sound:'whoosh-heat',gain:.5},{t:at('heat'),sound:'hit-thermal',gain:.35},
    ...chipKeys.filter(k=>k.state.heat>0).flatMap((k,i)=>[{t:k.at+.35,sound:'heat-tick',variant:(i%5)/5,gain:.4},{t:k.at+.75,sound:'heat-tick',variant:((i+2)%5)/5,gain:.3}]),
    // crack: the balls give one by one, faster as it goes.
    ...[.45,1.2,1.85,2.5,3.0,3.5,3.95,4.4,4.8,5.2,5.6].map((dt,i)=>({t:at('crack',dt),sound:'solder-crack',variant:(i%4)/4,gain:.3+.03*i})),
    // cure: two clicks on the forum page; the towels pulled off the bar in the bathroom.
    {t:at('cure',.8),sound:'click',gain:.35},{t:at('cure',2.2),sound:'click',gain:.35},
    {t:BATH_CUT-.08,sound:'whoosh-heat',gain:.15},
    {t:GRAB-.05,sound:'towel-flap',variant:.5,at:'towelA',gain:.5},{t:GRAB+.15,sound:'towel-flap',variant:.75,at:'towelB',gain:.4},
    // cook: the hot bundle cooking; a touch, the towels off, the button: green.
    {t:at('cook'),sound:'solder-melt',at:'xbox',gain:.25},{t:TOUCH,sound:'towel-tuck',at:'xbox',gain:.25},
    {t:OFF0+.2,sound:'towel-flap',variant:0,at:'towelA',gain:.45},{t:OFF0+.75,sound:'towel-flap',variant:.5,at:'towelB',gain:.4},
    {t:ON_PRESS,sound:'console-power',at:'xbox',gain:.6},{t:ON_PRESS+.5,sound:'disc-spin',at:'xbox',gain:.4},
    // back: the game hangs again, red again, he sinks; the towels go back on.
    {t:RED_AGAIN-.2,sound:'game-freeze',at:'tv',gain:.4},{t:RED_AGAIN,sound:'rrod-sting',gain:.5},{t:RED_AGAIN+.35,sound:'couch-creak',at:'guy',gain:.35},
    {t:BACK_CUT,sound:'towel-flap',variant:.25,at:'xbox',gain:.5},{t:BACK_CUT+.4,sound:'towel-tuck',at:'xbox',gain:.5},
    // billion: the repair floor; the loaded jack rolls to the truck.
    {t:at('billion')-.2,sound:'whoosh-cut',gain:.25},...[.5,3.0,5.5].map(dt=>({t:at('billion',dt),sound:'pallet-jack-roll',at:'jack',gain:.6})),
    // coffin: the mail truck pulls up; inside, the open box and the wrapped console.
    {t:at('coffin'),sound:'llv-drive',at:'mail',gain:.8},{t:BOX_CUT+.3,sound:'towel-tuck',at:'xbox',gain:.3},
    // end: into the box, the flaps shut, the tape.
    {t:INTO+.9,sound:'towel-tuck',at:'box',gain:.4},{t:SHUT,sound:'box-flaps',variant:.5,at:'box',gain:.6},
    {t:SHUT+1.5,sound:'tape-gun',variant:0,at:'box',gain:.55},
  ],
  tracks:{
    // While he carries the towels out of the bathroom, his hands stay on the bundle.
    // The depot: the worker walks the loaded jack towards the truck at the door.
    jackLoad:[{t:0,attach:{to:'jack',socket:'forks',rotation:[0,0,0]},visible:true}],
    jack:[{t:0,p:[DP+.1,0,1.4],ry:-PI/2,face:false,cut:true,release:true,visible:true,set:{tiller:.35},dur:.001},
      {t:at('billion',.5),p:[DP+.1,0,1.4],face:false,ease:'linear'},{t:at('billion',7.9),p:[DP+.1,0,-2.6],face:false,ease:'linear'}],
    worker:[{t:at('billion',.5),p:[DP+.1,0,2.25],face:false,ease:'linear'},{t:at('billion',7.9),p:[DP+.1,0,-1.75],face:false,ease:'linear'}],
    guy:[{t:GRAB+1.55,reach:{L:'towelA.gripL',R:'towelA.gripR'},reachBlend:.2}],
    mail:[{t:at('coffin')-.01,set:{distance:0}},{t:at('coffin'),set:{distance:32},dur:2.6}],
  },
  camera:[
    // towels: from the side, crouched at the console; then low along the front of the bundle, his hand on it.
    shot(at('towels'),view([1.9,1.2,.15],[.55,.3,-1.15],48),view([1.75,1.1,0],[.55,.28,-1.15],44)),
    shot(TOWEL_CUT,view([1.08,.24,-.62],[.72,.08,-1.2],42),view([1.03,.21,-.68],[.72,.08,-1.2],36)),
    // died: over the couch to the television and the game; then low on the console's ring.
    shot(at('died'),view([.32,1.45,2.1],[.22,.55,-1.5],52),view([.3,1.42,2.0],[.22,.55,-1.5],46)),
    shot(DIED_CUT,view([.86,.13,-.86],[.84,.05,-1.15],40),view([.85,.12,-.92],[.84,.05,-1.15],34)),
    // many: his block at night from across the street, pushing in.
    shot(at('many'),view([NB-1.5,4.5,24],[NB,7.2,0],50),view([NB-.8,5.5,17],[NB,7.6,0],46)),
    // heat: inside the console, round the chip low on the board.
    shot(at('heat'),view([CH+3.6,1.3,4.2],[CH,.5,0],50),view([CH+4.4,1.1,2.4],[CH,.5,0],50)),
    // crack: down at the front row of balls.
    shot(at('crack'),view([CH+.2,.38,2.7],[CH+.2,.16,1.0],44),view([CH+.2,.3,2.3],[CH+.2,.15,1.0],40)),
    // cure: the forum on his screen; then through the bathroom door: the towels come off the bar, he brings them out.
    shot(at('cure'),view([-1.8,1.06,-1.38],[-1.8,1.02,-1.78],46),view([-1.8,1.05,-1.45],[-1.8,1.02,-1.78],42)),
    shot(BATH_CUT,view([1.3,1.5,-.6],[4.0,1.1,-.92],50),view([1.15,1.45,-.62],[3.0,1.05,-.9],50)),
    // cook: him and the hot bundle; the towels come off; then low along the front, the button and the ring.
    shot(at('cook'),view([1.85,1.2,-.15],[.5,.35,-1.15],50),view([1.7,1.12,-.25],[.5,.32,-1.15],46)),
    shot(COOK_CUT,view([1.0,.15,-.72],[.79,.06,-1.18],40),view([.97,.13,-.77],[.79,.06,-1.18],34)),
    // back: low behind the console's ring, him on the couch; then the towels again.
    shot(at('back'),view([1.12,.14,-.92],[.8,.05,-1.18],40),view([1.09,.12,-.97],[.8,.05,-1.18],34)),
    shot(BACK_CUT,view([1.35,.62,-.45],[.6,.14,-1.15],46),view([1.28,.58,-.52],[.6,.14,-1.15],42)),
    // billion: the depot, pallets of white boxes, the jack rolling one out to the truck.
    shot(at('billion'),view([DP+2.4,1.8,3.6],[DP-.1,.9,-1.8],52),view([DP+1.9,1.7,2.4],[DP-.1,.9,-3.0],50)),
    // coffin: the mail truck pulls up at his block; then the open box on the carpet.
    shot(at('coffin'),view([DB+7,1.6,11],[DB+1,1.2,5],48),view([DB+6.5,1.6,10],[DB+.8,1.2,4],46)),
    shot(BOX_CUT,view([1.6,1.25,.2],[.6,.12,-1.0],48),view([1.5,1.18,.1],[.6,.12,-1.0],44)),
    // end: into the box, the flaps close.
    shot(at('end'),view([1.5,.8,-.15],[.62,.12,-1.0],46),view([1.4,.74,-.25],[.64,.12,-.95],40)),
  ],
};
