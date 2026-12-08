/**
 * Short: on 31 December 2008 every 30 GB Zune freezes on its startup screen (a leap-year bug in the
 * clock driver), and Microsoft's fix is to let the battery die and wait until tomorrow.
 *
 * Places: Kevin's kitchen in a Los Angeles suburb on the morning of 31 December, at the party that night
 * and at noon on 1 January; the bungalow street, where a jogger's player dies on her; a student's room;
 * an office at Microsoft with a row of frozen players; inside the player, where the clock program is a
 * clerk taking calendar blocks off a stack, one year at a time, until he reaches 2008.
 * Show, don't label: the only words are on the players' screens and the calendar sheets.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
const cuts=[
 ['freeze',9.0],['world',8.5],['eve',6.5],['culprit',7.0],['count',7.0],['leap',8.5],['forever',5.5],['fix',8.0],['end',6.5],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;

// Sets: the kitchen by day at the origin and at night x = 100; the bungalow street x = 1000, the student's
// room x = 1100, the office at Microsoft x = 1200, inside the player x = 1300.
const KN=100,ST=1000,DR=1100,MS=1200,IN=1300;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// ---- The player held in front of the chest, screen to the eyes (as the phone in bochum-1100).
const HELD=[1.21,PI-.12,.02];
const holdAt=(t,who,travel)=>({at:t,do:'attach',to:who,socket:'photoR',rotation:HELD,orient:true,...(travel?{travel,arc:.05}:{})});
// Shaking it: the held player rocks a little either way.
const shake=(t,who,n=6,step=.16,amp=.22)=>Array.from({length:n},(_,i)=>({at:t+i*step,do:'attach',to:who,socket:'photoR',rotation:[HELD[0]+(i%2?amp:-amp),HELD[1],HELD[2]+(i%2?-.1:.1)],orient:true,travel:step*.9,arc:0}));
const frozen={screen:'boot',progress:.78,light:1};

// ---- Times of things that happen.
const BOOT=at('freeze',1.5),FREEZE_CUT=at('freeze',4.4);
const JOG_STOP=at('world',3.2),ROOM_CUT=at('world',4.3);
const ROW_CUT=at('culprit',3.9),ROW_DOWN=at('culprit',1.4);
const READ_CUT=at('leap',2.3);
const DIM=at('fix',.6),DEAD=at('fix',3.5),NOON_CUT=at('fix',4.1),PRESS=at('fix',5.4);
const REBOOT=at('end',1.0),PLAY=at('end',2.7);

// ---- Calendar blocks: one year of tear-off pages each; the top sheet prints the year.
const BLOCK={w:.46,d:.32,h:.3};
function yearTop(year){
 return (ctx,w,h)=>{
  ctx.fillStyle='#f2eee2';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#b8282a';ctx.fillRect(0,0,w,h*.2);
  ctx.fillStyle='#f6f2e6';ctx.font=`bold ${Math.round(h*.13)}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('JANUARY',w/2,h*.1);
  ctx.fillStyle='#1e1e22';ctx.font=`bold ${Math.round(h*.5)}px Arial, sans-serif`;ctx.fillText(String(year),w/2,h*.58);
  ctx.fillStyle='#6a6660';ctx.fillRect(w*.08,h*.9,w*.84,2);
 };
}
// The last block: today is the 366th day of 2008. It is printed to be read from the clerk's side,
// so he can lift it to read without turning it round in his hands.
function lastTop(ctx,w,h){
 ctx.translate(w,h);ctx.rotate(Math.PI);
 ctx.fillStyle='#f2eee2';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#b8282a';ctx.fillRect(0,0,w,h*.2);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#f6f2e6';ctx.font=`bold ${Math.round(h*.13)}px Arial, sans-serif`;ctx.fillText('DECEMBER 2008',w/2,h*.1);
 ctx.fillStyle='#1e1e22';ctx.font=`bold ${Math.round(h*.5)}px Arial, sans-serif`;ctx.fillText('31',w*.36,h*.58);
 ctx.fillStyle='#b8282a';ctx.font=`bold ${Math.round(h*.2)}px Arial, sans-serif`;ctx.fillText('day',w*.76,h*.46);
 ctx.font=`bold ${Math.round(h*.26)}px Arial, sans-serif`;ctx.fillText('366',w*.76,h*.68);
 ctx.fillStyle='#6a6660';ctx.fillRect(w*.08,h*.9,w*.84,2);
}
// The stack the clerk works down (2004 on top, 2008 at the bottom) and the heap of years already taken.
const STACK=[IN-3.6,4.0],HEAP=[IN-2.25,4.15];
const STACK_YEARS=[2008,2007,2006,2005,2004];
const stackP=k=>[STACK[0],k*BLOCK.h,STACK[1]];
// The heap: years 1980–2003 lying in a loose pile, layer on layer.
const HEAP_LAYOUT=[[-.6,0,-.3,.18],[0,0,-.34,-.12],[.6,0,-.27,.22],[.3,0,.72,.3],[-.62,0,.24,-.15],[-.02,0,.2,.1],[.58,0,.24,-.22],[1.18,0,.22,.14],
 [0,1,-.34,.6],[.58,1,.24,-.5],[-.02,1,.2,-.3],[0,2,-.34,-.1]];
const heapP=([dx,layer,dz])=>[HEAP[0]+dx,layer*BLOCK.h,HEAP[1]+dz];
// Where the blocks he takes now land: on top of the heap.
const LAND=[[.58,2,.24,.9],[-.62,1,.24,-.6],[0,3,-.34,.9],[.58,3,.24,-.3]];
const CYCLE=1.4,TAKES=[2004,2005,2006,2007].map((year,i)=>({year,k:4-i,t:at('count',.5)+i*CYCLE,land:LAND[i]}));

// ---- Light per set.
const DAY={light:{preset:'office-morning'}},NIGHT={light:{preset:'room-night',sky:{color:'#8a8478',ground:'#5a4634',intensity:1.9},sun:{intensity:.4}},exposure:1.25},
 STREET={light:{preset:'midday'}},ROOM={light:{preset:'room-night',sky:{color:'#7f8aa0',ground:'#4a3e34',intensity:1.6}},exposure:1.7},OFFICE={light:{preset:'office-morning'}},INSIDE={light:{preset:'room-night'},exposure:1.25};
const looks=[
 {t:0,...DAY},{t:at('world'),...STREET},{t:ROOM_CUT,...ROOM},{t:at('eve'),...NIGHT},{t:at('culprit'),...OFFICE},
 {t:at('count'),...INSIDE},{t:at('fix'),...NIGHT},{t:NOON_CUT,...DAY},
];

// ---- Cast.
const person=(seed,top,bottom,hair,build,outfit,face='round',skin='#e2b898',hairColor='#3a2a1e')=>({texturedSkin:true,appearance:{seed,build,face,outfit},hair,skin,hairColor,top,bottom});

// ---- The clerk's work: take a block off the stack in both hands, lift it, swing it onto the heap.
// The block leads: it moves through world positions and the hands stay on its grips.
const CLERK=[STACK[0],STACK[1]-.82];
const HELD_AT=[STACK[0],.86,STACK[1]-.27],TURNED_AT=[STACK[0]+.18,.88,STACK[1]-.26];
function takeBlock(id,{t,k,land}){
 const low=k*BLOCK.h<.7,grips={L:`${id}.gripL`,R:`${id}.gripR`};
 return {clerk:[
   {at:t,do:'pose',pose:low?'crouch':'stand',blend:.3,reach:grips},
   {at:t+(low?.33:.45),do:'pose',pose:'stand',blend:.4,reach:grips},
   {at:t+.8,do:'reach',blend:.12},
  ],
  block:[
   {at:t+.35,do:'place',p:[STACK[0],.9,STACK[1]-(low?.28:.36)],ry:0,travel:.51,arc:low?.22:.26},
   {at:t+.86,do:'place',p:heapP(land),ry:land[3],travel:.42,arc:.35},
  ]};
}
const work=TAKES.map(tk=>takeBlock(`y${tk.year}`,tk));
/** A block's path: where it starts, then moves `{at,p,ry,travel,arc}` carried or tossed through the air. */
function route(start,moves){
 return [{do:'place',p:start.p,ry:start.ry},...moves.map(({p,travel,...m})=>({...m,do:'move',to:p,dur:travel}))];
}

// The 2008 block: lift, hold over the heap, read, put back. Then again, and again.
const LIFT=at('leap',.4),HOLD=LIFT+1.0,BACK=at('leap',5.0);
const loops=[at('forever',.2),at('forever',2.0),at('forever',3.8)];
const G8={L:'y2008.gripL',R:'y2008.gripR'};
const lastClerk=[
 {at:LIFT,do:'pose',pose:'crouch',blend:.35,reach:G8},
 {at:LIFT+.33,do:'pose',pose:'stand',blend:.45,reach:G8},
 {at:HOLD,do:'turn',ry:.45},{at:HOLD+.3,do:'look',at:'y2008.top'},
 {at:BACK-.45,do:'turn',ry:0},
 {at:BACK,do:'pose',pose:'crouch',blend:.45,reach:G8},
 {at:BACK+.6,do:'reach',blend:.3},{at:BACK+.9,do:'pose',pose:'stand',blend:.4},{at:BACK+1.0,do:'look',at:'y2008.top'},
 // He keeps hold of it between the checks: down, and straight back up.
 ...loops.flatMap((t,i)=>[
  ...(i?[]:[{at:t,do:'pose',pose:'crouch',blend:.3,reach:G8}]),
  {at:t+(i?.12:.3),do:'pose',pose:'stand',blend:.45,reach:G8},
  {at:t+.92,do:'pose',pose:'crouch',blend:.4,reach:G8},
  ...(i<loops.length-1?[]:[{at:t+1.4,do:'reach',blend:.25},{at:t+1.45,do:'pose',pose:'stand',blend:.3}]),
 ]),
];
// Held up to read, the sheet turns towards him.
// Each move starts as the one before ends, so the block is never left hanging between them;
// while he reads it drifts round with him.
const lastBlock=route({p:stackP(0),ry:0},[
 {at:LIFT+.35,do:'place',p:HELD_AT,ry:0,travel:.55,arc:.2},
 {at:LIFT+.9,do:'place',p:TURNED_AT,ry:.45,travel:BACK-.45-(LIFT+.9),arc:0},
 {at:BACK-.45,do:'place',p:HELD_AT,ry:0,travel:.45,arc:0},
 {at:BACK,do:'place',p:stackP(0),ry:0,travel:.5,arc:.04},
 ...loops.flatMap((t,i)=>[
  {at:t+(i?.45:.35),do:'place',p:i?[HELD_AT[0],HELD_AT[1],STACK[1]-.18]:HELD_AT,ry:0,travel:i?.47:.57,arc:.2},
  {at:t+.92,do:'place',p:stackP(0),ry:0,travel:.45,arc:.03},
 ]),
]);

const props={
 // Kevin's player, the jogger's, the student's, and the row at Microsoft.
 zune:{kind:'mediaPlayer'},
 zuneJog:{kind:'mediaPlayer',options:{color:'#1c1c1e',rim:'#2a4a8a'}},
 zuneDorm:{kind:'mediaPlayer',options:{color:'#e8e4dc',rim:'#7aa8d8'}},
 ...Object.fromEntries(['A','B','C','D','E','F'].map((k,i)=>[`row${k}`,{kind:'mediaPlayer',options:i%3===0?{}:i%3===1?{color:'#1c1c1e',rim:'#2a4a8a'}:{color:'#e8e4dc',rim:'#7aa8d8'}}])),
 // The kitchen: a coffee mug in the morning, party mugs at night and still there at noon.
 mug:{kind:'mug',options:{color:'#c8b89a'}},
 ...Object.fromEntries([['p1','#b8282a'],['p2','#2a5a9a'],['p3','#e8e0d0'],['p4','#3a7a4a']].map(([k,c])=>[k,{kind:'mug',options:{color:c}}])),
 charger:{kind:'cable',options:{radius:.0022,color:'#e8e8e4',sound:null,slack:.25}},
 strip:{kind:'powerStrip',options:{to:[.3,.01,.6]}},
 // The student's desk.
 tower:{kind:'towerPC'},
 screen:{kind:'lcdMonitor',options:{drawScreen:(ctx,name,w,h)=>{const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3a6aa8');g.addColorStop(1,'#1a3a6a');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}}},
 usb:{kind:'cable',options:{radius:.0025,color:'#d8d8d4',sound:null,slack:.15}},
 // Inside the player: the stack of years and the heap of years already taken.
 ...Object.fromEntries(STACK_YEARS.map(y=>[`y${y}`,{kind:'paperStack',options:{width:BLOCK.w,depth:BLOCK.d,height:BLOCK.h,band:.06,drawTop:y===2008?lastTop:yearTop(y)}}])),
 ...Object.fromEntries(HEAP_LAYOUT.map((_,i)=>[`old${i}`,{kind:'paperStack',options:{width:BLOCK.w,depth:BLOCK.d,height:BLOCK.h,band:.06,drawTop:yearTop(1980+i*2)}}])),
};

const actions={
 // ---- 31 December, morning: Kevin at the kitchen table turns his player on.
 zune:[{do:'place',p:[.14,.02],ry:PI,set:{screen:'off',light:1,progress:0}},
  set(BOOT,{screen:'boot',progress:0}),set(BOOT+.05,{progress:.78},2.3),
  holdAt(FREEZE_CUT+.35,'kevin',.55),...shake(at('freeze',6.0),'kevin',7),
  // eve: at the party, still frozen in his hand.
  {at:at('eve'),do:'attach',to:'kevin',socket:'photoR',rotation:HELD,orient:true},...shake(at('eve',2.2),'kevin',8,.14,.28),
  // fix: on the counter by the window after the party; the battery runs down.
  {at:at('fix'),do:'place',p:[KN-.35,-1.92],ry:.3,set:frozen},set(DIM,{light:.25},DEAD-DIM-.3),set(DEAD,{screen:'off'}),
  // noon, 1 January: on the table on its charger; he presses it on.
  {at:NOON_CUT,do:'place',p:[.16,.02],ry:.2,set:{screen:'off',progress:0}},
  set(PRESS+.15,{screen:'charge',progress:.12,light:1}),set(PRESS+.2,{progress:.35},3.0),
  set(REBOOT,{screen:'boot',progress:0}),set(REBOOT+.05,{progress:1},1.5),set(PLAY,{screen:'play',progress:0}),set(PLAY+.05,{progress:.12},3.7)],
 mug:[{do:'place',p:[-.22,.06],ry:.6},{at:at('eve'),do:'hide'}],
 p1:[{do:'hide'},{at:at('eve'),do:'place',p:[KN-.4,.3],ry:.2},{at:at('fix'),do:'place',p:[KN-.62,-1.86],ry:1.2},{at:NOON_CUT,do:'place',p:[-.6,.55],ry:.9}],
 p2:[{do:'hide'},{at:at('eve'),do:'place',p:[KN+.45,.45],ry:-.4},{at:at('fix'),do:'place',p:[KN-.02,-1.98],ry:-.5},{at:NOON_CUT,do:'place',p:[.62,.6],ry:-.4}],
 p3:[{do:'hide'},{at:at('eve'),do:'place',p:[KN-.1,.55],ry:2.0},{at:NOON_CUT,do:'place',p:[-.15,.5],ry:2.4}],
 p4:[{do:'hide'},{at:at('eve'),do:'place',p:[KN+.6,.05],ry:.8},{at:NOON_CUT,do:'place',p:[.25,.6],ry:1.4}],
 charger:[{do:'hide'},{at:NOON_CUT,do:'show'},{at:NOON_CUT,do:'set',state:{from:'zune.dock',to:[1.0,.07,.78],via:[[.5,.785,.22],[.84,.77,.32]]}}],
 strip:[{do:'hide'},{at:NOON_CUT,do:'place',p:[1.12,.78],ry:0}],
 kevin:[
  {do:'place',seat:'kitchen.chair',pose:'sit'},{do:'look',at:'zune.screen'},
  {at:at('freeze',.7),do:'reach',R:'zune.pad',blend:.45},{at:BOOT+.2,do:'reach',blend:.4},
  {at:FREEZE_CUT,do:'reach',R:'zune.grip',blend:.3},
  // eve: standing at the table at the party, the dead player in his hand.
  {at:at('eve'),do:'place',p:[KN+.15,1.05],ry:PI,pose:'stand'},{at:at('eve'),do:'reach',R:'zune.grip',blend:.001},{at:at('eve'),do:'look',at:'zune.screen'},
  {at:at('culprit'),do:'hide'},
  // noon, 1 January: slumped over the table after the party; presses the player on without looking up.
  {at:NOON_CUT,do:'place',seat:'kitchen.chair',pose:'sitAsleep'},{at:NOON_CUT,do:'look',at:null},
  {at:PRESS-.5,do:'pose',pose:'sitAsleep',blend:.4,reach:{R:'zune.pad'}},{at:PRESS+.6,do:'pose',pose:'sitAsleep',blend:.5},
  // end: the music; his head comes up.
  {at:PLAY+.4,do:'pose',pose:'sit',blend:1.2},{at:PLAY+.9,do:'look',at:'zune.screen'},
 ],
 // ---- The street: a jogger's player dies mid-run.
 jogger:[{do:'place',p:[ST+15,8.42],ry:-PI/2,pose:'run'},{at:at('world'),do:'walk',to:[ST+4.6,8.42],pose:'run',endPose:'stand',speed:3.4},
  {at:at('world'),do:'reach',R:'zuneJog.grip',blend:.001},{at:at('world'),do:'look',at:'zuneJog.screen'},
  {at:JOG_STOP+.3,do:'turn',ry:-PI/2+.35}],
 zuneJog:[holdAt(0,'jogger'),set(0,frozen),...shake(JOG_STOP+.2,'jogger',7,.15,.3)],
 // ---- The student's room: holds every button, plugs it in, gives up.
 student:[{do:'place',seat:'dark.chair',pose:'sit'},{do:'look',at:'zuneDorm.screen'},
  ...[0,1,2,3].flatMap(i=>[{at:ROOM_CUT+.2+i*.55,do:'reach',R:'zuneDorm.pad',blend:.2},{at:ROOM_CUT+.45+i*.55,do:'reach',R:'zuneDorm.grip',blend:.2}]),
  {at:ROOM_CUT+2.6,do:'reach',blend:.4},{at:ROOM_CUT+3.0,do:'pose',pose:'sitSlump',blend:.7}],
 zuneDorm:[{do:'place',p:[DR+.12,-1.08],ry:-.15,set:frozen}],
 tower:[{do:'place',p:[DR-.95,-1.2],ry:0,set:{on:1,busy:.3}}],
 screen:[{do:'place',p:[DR-.12,-1.42],ry:0,set:{screen:'desk'}}],
 usb:[{do:'set',state:{from:'zuneDorm.dock',to:[DR-.95,.3,-.96],via:[[DR-.25,.735,-.98],[DR-.6,.73,-.98]]}}],
 // ---- Microsoft: a row of frozen players on a desk, and one more.
 engineer:[{do:'place',seat:'exec.chair',pose:'sit'},{do:'reach',R:'rowF.grip',blend:.001},{do:'look',at:'rowF.screen'},
  {at:ROW_DOWN+.55,do:'reach',blend:.4},{at:ROW_DOWN+.7,do:'look',at:'rowC.screen'},{at:ROW_DOWN+1.6,do:'pose',pose:'sitThink',blend:.6}],
 ...Object.fromEntries(['A','B','C','D','E'].map((k,i)=>[`row${k}`,[{do:'place',p:[MS-.42+i*.14,-.72],ry:0,set:frozen}]])),
 rowF:[holdAt(0,'engineer'),set(0,frozen),{at:ROW_DOWN,do:'place',p:[MS+.3,-.72],ry:0,travel:.5,arc:.06}],
 // ---- Inside the player: the clerk takes the years off the stack.
 clerk:[{do:'place',p:CLERK,ry:0,pose:'stand'},{do:'look',at:'y2004.top'},
  ...work.flatMap(w=>w.clerk),...lastClerk],
 
 ...Object.fromEntries(HEAP_LAYOUT.map((l,i)=>[`old${i}`,[{do:'place',p:heapP(l),ry:l[3]}]])),
};
TAKES.forEach((tk,i)=>{actions[`y${tk.year}`]=route({p:stackP(tk.k),ry:0},work[i].block);});
actions.y2008=lastBlock;

export default {
 id:'zune-30',title:'Every Zune froze on New Year\'s Eve',duration:clock,beats,
 sets:{
  kitchen:{location:'kitchen',at:[0,0],options:{ceiling:true,view:'view-day'}},
  party:{location:'kitchen',at:[KN,0],prefix:'party.',options:{ceiling:true,view:'view-street-night',lamp:true}},
  street:{location:'bungalow',at:[ST,0]},
  room:{location:'dark-room',at:[DR,0]},
  office:{location:'exec-office',at:[MS,0]},
  inside:{location:'pc-interior',at:[IN,0]},
 },
 looks,
 cast:{
  kevin:person('zune-kevin','#7a2a2a','#3a4a6a','short','regular','tee','round','#e6c0a0','#4a3020'),
  jogger:person('zune-jogger','#d84a6a','#2a2a30','ponytail','lean','tee','tapered','#ecc6a6','#8a5a2a'),
  student:person('zune-student','#4a5a3a','#3a3e48','short','lean','hoodie','angular','#c89a74','#1a1410'),
  guestA:person('zune-guest-a','#2a2a30','#3a3a42','ponytail','lean','jacket','tapered','#ecc8a8','#2a1a10'),
  guestB:person('zune-guest-b','#c8a040','#2e3440','buzz','heavy','workshirt','round','#8a5a3a','#141010'),
  guestC:person('zune-guest-c','#5a3a6a','#2a2a30','short','regular','tee','angular','#e0b088','#6a4020'),
  engineer:person('zune-engineer','#8a9aa8','#3a3e48','short','regular','workshirt','round','#e8c0a0','#5a4a3a'),
  clerk:person('zune-clerk','#b8ac94','#5a5048','short','lean','jacket','angular','#e2bc98','#2a2018'),
 },
 props,
 actions:{
  ...actions,
  // ---- The party: three guests round the table, waiting for music.
  guestA:[{do:'hide'},{at:at('eve'),do:'place',p:[KN-1.2,.5],ry:PI/2+.5,pose:'armsCrossed'},{at:at('eve'),do:'look',at:'kevin.head'},{at:at('culprit'),do:'hide'}],
  guestB:[{do:'hide'},{at:at('eve'),do:'place',p:[KN+1.05,.35],ry:-PI/2-.3,pose:'stand'},{at:at('eve'),do:'look',at:'zune.screen'},{at:at('eve',3.6),do:'pose',pose:'shrug',blend:.5},{at:at('culprit'),do:'hide'}],
  guestC:[{do:'hide'},{at:at('eve'),do:'place',p:[KN+.85,1.3],ry:-PI/2-.9,pose:'stand'},{at:at('eve'),do:'look',at:'zune.screen'},{at:at('culprit'),do:'hide'}],
 },
 ambience:{
  kitchen:{beds:[{sound:'amb-kitchen-fridge',gain:.4},{sound:'amb-birds',gain:.1}],extras:[]},
  party:{beds:[{sound:'amb-house-party',gain:.45,during:[[at('eve'),at('culprit')]]},{sound:'amb-crickets',gain:.3},{sound:'fireworks-distant',gain:.3}],extras:[]},
  street:{beds:[{sound:'amb-neighborhood',gain:.5},{sound:'amb-birds',gain:.18}],extras:[]},
  room:{beds:[{sound:'pc-idle',gain:.3}],extras:[]},
  office:{beds:[{sound:'amb-office-tone',gain:.35}],extras:[]},
  inside:{beds:[{sound:'player-inside',gain:.5}],extras:[]},
 },
 sounds:[
  // freeze: the pad, the drive spinning up; then he shakes it and the loose drive rattles.
  {t:at('freeze',.95),sound:'player-click',at:'zune',gain:.7},{t:BOOT+.1,sound:'microdrive-spinup',at:'zune',gain:.7},
  {t:FREEZE_CUT-.08,sound:'whoosh-dry',gain:.18},
  ...[0,1,2,3,4,5].map(i=>({t:at('freeze',6.05)+i*.16,sound:'player-click',at:'zune',gain:.28})),
  // world: she runs and stops; the student holds every button; his computer notices the player, nothing more.
  {t:at('world',.05),sound:'run-steps',at:'jogger',gain:.55},
  ...[0,1,2,3,4].map(i=>({t:JOG_STOP+.2+i*.15,sound:'player-click',at:'zuneJog',gain:.25})),
  {t:ROOM_CUT-.08,sound:'whoosh-cut',gain:.2},{t:ROOM_CUT+.05,sound:'usb-connect',at:'tower',gain:.4},
  ...[0,1,2,3].map(i=>({t:ROOM_CUT+.38+i*.55,sound:'player-click',at:'zuneDorm',gain:.5})),
  // eve: the party waits; he shakes the player again.
  ...[0,1,2,3,4,5,6].map(i=>({t:at('eve',2.25)+i*.14,sound:'player-click',at:'zune',gain:.3})),
  // culprit: one more frozen player on the desk; then the push into its screen.
  {t:ROW_DOWN+.45,sound:'box-table',at:'rowF',gain:.15},
  {t:at('count')-1.75,sound:'screen-dive',gain:.7},
  // count: each year lifted off the stack and thrown onto the heap.
  ...TAKES.flatMap((tk,i)=>[{t:tk.t+.35,sound:'calendar-lift',at:`y${tk.year}`,gain:.6},{t:tk.t+1.28,sound:'calendar-thud',variant:i/4,at:`y${tk.year}`,gain:.8}]),
  // leap: 2008 lifted, held, put back.
  {t:LIFT+.4,sound:'calendar-lift',at:'y2008',gain:.6},{t:READ_CUT-.06,sound:'whoosh-dry',gain:.15},{t:BACK+.52,sound:'calendar-drop',variant:0,at:'y2008',gain:.7},
  // forever: again and again, the loop tightening.
  {t:at('forever',.1),sound:'loop-stutter',gain:.55},
  ...loops.flatMap((t,i)=>[{t:t+.4,sound:'calendar-lift',at:'y2008',gain:.45},{t:t+1.36,sound:'calendar-drop',variant:i%2/2,at:'y2008',gain:.55}]),
  // fix: the battery gives out; noon, the charger, the pad.
  {t:DIM,sound:'backlight-die',at:'zune',gain:.7},
  {t:NOON_CUT-.08,sound:'whoosh-dry',gain:.15},{t:PRESS,sound:'player-click',at:'zune',gain:.6},{t:PRESS+.15,sound:'player-charge',at:'zune',gain:.5},
  // end: the drive spins up and the player plays.
  {t:REBOOT,sound:'microdrive-spinup',at:'zune',gain:.6},{t:PLAY,sound:'auld-lang-syne',at:'zune',gain:.85},
 ],
 camera:[
  // freeze: close over his shoulder on the player as it boots and stops; then Kevin shaking it.
  shot(0,view([.42,1.22,-.42],[.14,.79,.02],34),view([.38,1.12,-.36],[.14,.79,.02],28)),
  shot(FREEZE_CUT,view([.95,1.3,1.45],[0,1.0,-.45],44),view([.8,1.25,1.25],[0,1.0,-.45],40)),
  // world: the jogger comes down the pavement and stops; the student at his desk.
  shot(at('world'),view([ST+1.2,1.35,10.4],[ST+6,1.25,8.4],50),view([ST+1.4,1.35,10.2],[ST+4.8,1.25,8.4],46)),
  shot(ROOM_CUT,view([DR-.85,1.3,-.1],[DR+.05,.85,-1.05],50),view([DR-.7,1.25,-.25],[DR+.1,.82,-1.05],44)),
  // eve: the party round the kitchen table, slow push in.
  shot(at('eve'),view([KN-.55,1.6,-1.45],[KN+.15,1.2,1.05],52),view([KN-.4,1.55,-1.3],[KN+.15,1.25,1.05],46)),
  // culprit: the row of frozen players and the engineer; then down onto the last screen, into it.
  shot(at('culprit'),view([MS+.2,1.45,1.0],[MS,.95,-1.0],48),view([MS+.15,1.4,.8],[MS,.95,-1.0],44)),
  shot(ROW_CUT,view([MS+.42,1.12,.1],[MS+.3,.75,-.72],34),view([MS+.3,.835,-.71],[MS+.3,.761,-.741],30),{ease:'in'}),
  // count: the clerk at the stack of years, the heap beside him.
  shot(at('count'),view([IN-5.4,1.6,5.0],[IN-3.2,.8,3.5],58),view([IN-5.2,1.65,4.8],[IN-3.1,.8,3.5],54)),
  // leap: 2008 in his hands; close over his shoulder on the sheet.
  shot(at('leap'),view([IN-2.2,1.7,6.0],[IN-3.4,.7,3.8],46),view([IN-2.4,1.7,5.8],[IN-3.4,.8,3.8],44)),
  shot(READ_CUT,view([IN-4.05,2.3,3.05],[IN-3.4,.98,3.85],42),view([IN-4.0,2.25,3.1],[IN-3.4,.98,3.85],36)),
  // forever: up and away, the clerk small on the board, lifting and putting back.
  shot(at('forever'),view([IN-2.6,2.4,6.4],[IN-3.4,.6,3.8],46),view([IN-1.0,9.5,9.5],[IN-3.2,0,3.4],50),{ease:'inOut'}),
  // fix: the player on the counter by the night window, the screen dying; noon, the table.
  shot(at('fix'),view([KN+.3,1.35,-.9],[KN-.4,.95,-1.95],46),view([KN-.05,1.25,-1.2],[KN-.35,.93,-1.92],40)),
  shot(NOON_CUT,view([.95,1.35,1.15],[0,.85,-.3],44),view([.85,1.3,1.0],[.05,.85,-.3],40)),
  // end: low across the table, the player in front, his head behind it.
  shot(at('end'),view([.62,1.0,.78],[0,.92,-.45],44),view([.58,1.0,.72],[0,.95,-.45],40)),
 ],
};
