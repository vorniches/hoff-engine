/**
 * Short: the doll money machine of Lucasfilm's Habitat. Three sets in one world: a player's bedroom
 * at night (the "real" world), the town inside the online world, the developers' studio next morning.
 * Beat times live here; the voice-over text of each beat is in script.json (edited in the player), the
 * staging and fact notes in script.md.
 *
 * Staging rule: show, don't label. Words on screen exist only on the monitors, the kiosk displays and
 * the printed report. The way into the game is the bedroom monitor: it shows the town live, the camera
 * pushes into it and cuts to the same view inside.
 */
const PI=Math.PI;
// Set offsets: the bedroom at the origin, the town and the studio far away from it.
const TX=400,SZ=400;
const T=(x,z)=>[TX+x,z],T3=(x,y,z)=>[TX+x,y,z];
const S=(x,z)=>[x,SZ+z],S3=(x,y,z)=>[x,y,SZ+z];
// The town: kiosks on the plazas (locations/toy-town.js) face the street.
const VEND=T(-14,-4.6),PAWN=T(14,-4.6);
// A customer stands at the left front corner of a kiosk, turned to it, so the display stays in view.
const VEND_SPOT=T(-14.75,-3.55),PAWN_SPOT=T(13.25,-3.55),SPOT_RY=2.45;
// Inside the game everything is seen from one side, flat, like the screen of a 2D game: an orthographic
// camera on the near edge of the street, `h` metres of picture high. Like Habitat's regions, the view
// does not scroll: it holds a screen and cuts to the next one when someone walks off its edge.
const side=(x,{h=3.6,y=1.7,ly=1.05}={})=>({p:T3(x,y,2.3),l:T3(x,ly,-3.5),ortho:h});
const AT_VEND=-14.3,AT_PAWN=13.9;
// The bedroom monitor shows the same side view live; the push-in ends on it and cuts inside.
const FEED=side(-18);
// Old home-computer palette for everything inside the game.
const GAME_POST={pixel:6,palette:['#000000','#ffffff','#880000','#aaffee','#cc44cc','#00cc55','#0000aa','#eeee77','#dd8855','#664400','#ff7777','#333333','#777777','#aaff66','#0088ff','#bbbbbb'],bloomStrength:.2,vignette:.2,grain:0,saturation:1.7,contrast:.9};
// A game cue: the light preset, the screen look, a little more exposure so the palette gets colours, not black.
const G=(t,preset,exposure=1.3)=>({t,light:{preset},post:GAME_POST,exposure});

const beats=[
 {id:'night',t:0,end:4.2},
 {id:'world',t:4.2,end:7.6},
 {id:'modem',t:7.6,end:11.4},
 {id:'disk',t:11.4,end:15.2},
 {id:'wire',t:15.2,end:19},
 {id:'doll',t:19,end:22.6},
 {id:'pawn',t:22.6,end:26},
 {id:'walk',t:26,end:29.8},
 {id:'loop',t:29.8,end:33.2},
 {id:'crystal',t:33.2,end:37},
 {id:'rich',t:37,end:40.8},
 {id:'report',t:40.8,end:45},
 {id:'mail',t:45,end:48.4},
 {id:'reply',t:48.4,end:51.6},
 {id:'refuse',t:51.6,end:54.4},
 {id:'plead',t:54.4,end:58.2},
 {id:'told',t:58.2,end:61.6},
 {id:'fix',t:61.6,end:65.6},
 {id:'hunt',t:65.6,end:71.2},
];

// Monitor screens. `typed` counts characters of the whole text, newlines included.
// Lines are short and centred: the vertical close-ups crop the sides of the 4:3 glass.
const homeScreens={
 bank:{size:24,align:'center',lines:[['BANK'],['BALANCE:']],big:'{value} T',bigSize:34},
 reply:{size:23,align:'center',lines:[['TO: STAFF'],[''],['WE GOT IT'],['FAIR AND'],['SQUARE!']]},
 // plead: the developers' mails pile up in the player's inbox (the wording is staging).
 inbox:{size:21,align:'center',lines:[['MAIL FROM STAFF'],[''],['RE: TOKENS'],['RE: RE: TOKENS'],['PLEASE?'],['PLEASE!!'],['WE ASK NICELY']]},
 explain:{size:23,align:'center',lines:[['TO: STAFF'],['OK, FINE.'],['DOLL MACHINE'],['SELLS: 75'],['PAWN MACHINE'],['BUYS: 100']]},
};
const termScreens={
 mail:{size:23,align:'center',lines:[['MAIL'],['TO: TOP 2 RICH'],[''],['WHERE DID'],['ALL THIS'],['MONEY COME'],['FROM?']]},
 plead:{size:23,align:'center',lines:[['MAIL'],['TO: TOP 2 RICH'],[''],['PLEASE.'],['HOW?']]},
 told:{size:23,align:'center',lines:[['DOLL MACHINE'],['SELLS: 75'],[''],['PAWN MACHINE'],['BUYS: 100'],[''],['ACROSS TOWN']]},
 prices:{size:23,align:'center',lines:[['DOLL'],[''],['BUY:   75'],['PAWN: 100'],[''],['BUY: ']]},
};
const upTo=(screen,n)=>screen.lines.slice(0,n).reduce((sum,[text])=>sum+text.length+1,0);
const REPORT=[
 ['DAILY DATABASE','bold'],
 ['STATUS REPORT','bold'],
 [''],
 ['AVATARS ........ OK'],
 ['REGIONS ........ OK'],
 [''],
 ['TOKENS IN CIRCULATION','bold'],
 ['YESTERDAY'],
 ['','bar:.16'],
 ['TODAY      +400%','bold'],
 ['','bar:.8'],
];

export default {
 id:'habitat',title:'Habitat: the doll money machine',duration:71.2,
 sets:{
  room:{location:'bedroom',at:[0,0]},
  town:{location:'toy-town',at:[TX,0]},
  studio:{location:'studio',at:[0,SZ]},
 },
 post:{bloomStrength:.4,bloomRadius:.5,bloomThreshold:.8,vignette:.38,grain:.035},
 // Light per shot: each set has its own hour; the town is drawn in big screen pixels.
 looks:[
  {t:0,light:{preset:'room-night'}},
  G(4.2,'game-day'),
  {t:7.6,light:{preset:'room-night'}},
  G(16.4,'game-day'),
  {t:20.8,light:{preset:'room-night'}},
  G(21.6,'game-day'),
  // "For hours": the game sky goes from evening through night to morning across the montage.
  G(29.8,'game-dusk',1.4),
  G(30.5,'game-night',1.7),
  {t:31.2,light:{preset:'room-night'}},
  G(31.9,'game-night',1.7),
  G(32.6,'game-dawn',1.5),
  G(33.2,'game-day',1.25),
  {t:37,light:{preset:'room-dawn'}},
  {t:40.8,light:{preset:'office-morning'}},
  {t:48.4,light:{preset:'room-dawn',sun:{elevation:14,azimuth:200,color:'#ffe0c0',intensity:2.4}}},
  // plead and told: cuts between the studio and the bedroom.
  {t:54.4,light:{preset:'office-morning'}},
  {t:55.2,light:{preset:'room-dawn',sun:{elevation:14,azimuth:200,color:'#ffe0c0',intensity:2.4}}},
  {t:56,light:{preset:'office-morning'}},
  {t:56.9,light:{preset:'room-dawn',sun:{elevation:14,azimuth:200,color:'#ffe0c0',intensity:2.4}}},
  {t:57.6,light:{preset:'office-morning'}},
  {t:58.2,light:{preset:'room-dawn',sun:{elevation:14,azimuth:200,color:'#ffe0c0',intensity:2.4}}},
  {t:59.8,light:{preset:'office-morning'}},
  G(64.2,'game-day'),
 ],
 beats,
 cast:{
  teen:{appearance:{seed:'night-owl',build:'lean',outfit:'tee'},hair:'short',hairColor:'#4a2c18',skin:'#efc9a8',top:'#c8402a',bottom:'#3a4a6a'},
  dev:{appearance:{seed:'studio-dev',build:'regular',face:'lined',outfit:'jacket'},hair:'short',hairColor:'#6a4a30',skin:'#e8c2a0',top:'#8a7a60',bottom:'#4a4036',style:{tie:'#7a2a2a',shirt:'#e8e0d0'}},
  // Avatars inside the online world: bright clothes.
  // The player's avatar wears what the player wears.
  av1:{appearance:{seed:'night-owl',build:'lean',outfit:'tee'},hair:'short',hairColor:'#4a2c18',skin:'#efc9a8',top:'#c8402a',bottom:'#3a4a6a'},
  av2:{appearance:{seed:'avatar-2',build:'athletic',outfit:'hoodie'},hair:'buzz',hairColor:'#1a1a1a',skin:'#8a5a3a',top:'#30c060',bottom:'#3a3a3a'},
  av3:{appearance:{seed:'avatar-3',build:'lean',outfit:'tee'},hair:'ponytail',hairColor:'#e0b030',skin:'#f0c8a8',top:'#8040e0',bottom:'#e0a030'},
  c1:{appearance:{seed:'crowd-1',outfit:'tee'},hair:'short',hairColor:'#7a3a1a',top:'#f0a020',bottom:'#3060c0'},
  c2:{appearance:{seed:'crowd-2',outfit:'hoodie'},hair:'dreads',hairColor:'#1a1a1a',skin:'#6a4028',top:'#20a0e0',bottom:'#5a2a6a'},
  c3:{appearance:{seed:'crowd-3',outfit:'workshirt'},hair:'bald',skin:'#e8c0a0',top:'#e04030',bottom:'#2a6a3a'},
  c4:{appearance:{seed:'crowd-4',outfit:'tee'},hair:'ponytail',hairColor:'#3a2010',top:'#40e0b0',bottom:'#8a3a2a'},
  c5:{appearance:{seed:'crowd-5',outfit:'jacket'},hair:'short',hairColor:'#c08040',top:'#f0e040',bottom:'#3a3a6a'},
 },
 // Order matters: props that rest on others come after them.
 props:{
  computer:{kind:'homeComputer'},
  crt:{kind:'crt',options:{style:'home',screens:homeScreens,size:.9,feedPalette:GAME_POST.palette,feedGain:5}},
  modem:{kind:'modem'},
  jack:{kind:'wallJack'},
  line:{kind:'cable',options:{radius:.004,color:'#d8d0c0',pulse:'#ffd060',sound:null}},
  drive:{kind:'diskDrive'},
  vend:{kind:'kiosk',options:{style:'vend',color:'#c0402a',trim:'#f0d040'}},
  pawn:{kind:'kiosk',options:{style:'pawn',color:'#3a5ac0',trim:'#f0c030'}},
  dolls1:{kind:'dolls',options:{seed:1}},
  dolls2:{kind:'dolls',options:{seed:2,count:9}},
  ball1:{kind:'crystalBall'},ball2:{kind:'crystalBall'},ball3:{kind:'crystalBall'},
  term:{kind:'crt',options:{style:'green',screens:termScreens,color:'#d6cdb8',size:.95}},
  keyboard:{kind:'keyboard'},
  printer:{kind:'printer',options:{lines:REPORT}},
  mug:{kind:'mug'},
  // Word balloons: in Habitat, what a player typed appeared over the avatar's head.
  hi:{kind:'balloon'},hello:{kind:'balloon'},wow:{kind:'balloon'},
  ch1:{kind:'chest'},ch2:{kind:'chest',options:{color:'#9a6a3a'}},ch3:{kind:'chest',options:{color:'#c08a50'}},
 },
 actions:{
  // ---- The bedroom.
  computer:[{do:'place',p:[0,-1.02],ry:0}],
  crt:[
   {do:'place',p:[0,-1.33],ry:0,set:{screen:'feed',feedP:FEED.p,feedL:FEED.l,feedOrtho:FEED.ortho}},
   // disk: the next screen loads from the floppy and is drawn from the top down.
   {at:13,do:'set',state:{feedP:side(AT_VEND).p,feedL:side(AT_VEND).l,reveal:0},dur:.001},
   {at:13.2,do:'set',state:{reveal:1},dur:1.7},
   {at:20.4,do:'set',state:{feedP:side(AT_VEND).p,feedL:side(AT_VEND).l},dur:.001},
   {at:37,do:'set',state:{screen:'bank',value:121400},dur:.001},
   {at:37.1,do:'set',state:{value:389650},dur:4.4},
   {at:48.4,do:'set',state:{screen:'reply',typed:0},dur:.001},
   {at:48.6,do:'set',state:{typed:upTo(homeScreens.reply,5)},dur:1.6},
   // refuse: back to the game, as if nothing happened.
   {at:51.6,do:'set',state:{screen:'feed',reveal:1},dur:.001},
   // plead: one more mail at every cut back to the player.
   {at:54.4,do:'set',state:{screen:'inbox',typed:upTo(homeScreens.inbox,4)},dur:.001},
   {at:56.9,do:'set',state:{typed:upTo(homeScreens.inbox,6)},dur:.4},
   {at:57.4,do:'set',state:{typed:upTo(homeScreens.inbox,7)},dur:.3},
   // told: he gives in and types how it works.
   {at:58.6,do:'set',state:{screen:'explain',typed:0},dur:.001},
   {at:58.7,do:'set',state:{typed:upTo(homeScreens.explain,6)},dur:1.1},
  ],
  modem:[{do:'place',p:[-.52,-1.3],ry:.15,set:{online:1}}],
  jack:[{do:'place',p:[-.72,.8,-1.598],ry:0}],
  // The phone line from the modem to the wall: short messages run along it.
  line:[
   {do:'set',state:{from:'modem.port',to:'jack.port',packet:0}},
   {at:9.6,do:'set',state:{packet:1},dur:1.2},{at:10.85,do:'set',state:{packet:0},dur:.001},
   {at:15.5,do:'set',state:{packet:1},dur:.7},{at:16.25,do:'set',state:{packet:0},dur:.001},
  ],
  drive:[{do:'place',p:[.5,-1.1],ry:-.25,set:{busy:0}},{at:11.6,do:'set',state:{busy:1},dur:.001},{at:14.9,do:'set',state:{busy:0},dur:.001}],
  teen:[
   {do:'place',seat:'bedroom.chair',pose:'sit'},
   {do:'type',on:'computer',blend:.001},
   {at:37,do:'pose',pose:'sitShrug',blend:.001},
   {at:38,do:'pose',pose:'sitSmug',blend:.4},
   {at:48.4,do:'type',on:'computer',blend:.001},
   {at:50.3,do:'pose',pose:'sitSmug',blend:.4},
   {at:51.6,do:'type',on:'computer',blend:.3},
   {at:58.2,do:'pose',pose:'sitShrug',blend:.2},
   {at:58.6,do:'type',on:'computer',blend:.2},
  ],
  // ---- The town.
  vend:[
   {do:'place',p:VEND,ry:0,set:{item:'doll',price:'75',flash:0}},
   {at:26.35,do:'set',state:{flash:1},dur:.08},{at:26.5,do:'set',state:{flash:0},dur:.3},
   {at:26.75,do:'set',state:{flash:1},dur:.08},{at:26.9,do:'set',state:{flash:0},dur:.3},
   {at:32,do:'set',state:{flash:1},dur:.06},{at:32.1,do:'set',state:{flash:0},dur:.2},
   {at:33.2,do:'set',state:{item:'ball',price:'18,000'},dur:.001},
   {at:64.2,do:'set',state:{item:'doll',price:'75',roll:0},dur:.001},
   {at:64.7,do:'set',state:{roll:1},dur:.001},
  ],
  // Every hand-in throws tokens out; the heap in front of the pawn kiosk keeps growing.
  pawn:[
   {do:'place',p:PAWN,ry:0,set:{price:'100',payAt:-99,pile:0}},
   {at:30.15,do:'set',state:{payAt:30.15},dur:.001},{at:30.2,do:'set',state:{pile:.12},dur:.3},
   {at:32.75,do:'set',state:{payAt:32.75},dur:.001},{at:32.8,do:'set',state:{pile:.4},dur:.3},
   {at:33.2,do:'set',state:{price:'30,000'},dur:.001},
   {at:35,do:'set',state:{payAt:35},dur:.001},{at:35.05,do:'set',state:{pile:.6},dur:.3},
   {at:35.6,do:'set',state:{payAt:35.6},dur:.001},{at:35.65,do:'set',state:{pile:.8},dur:.3},
   {at:36.2,do:'set',state:{payAt:36.2},dur:.001},{at:36.25,do:'set',state:{pile:1},dur:.3},
   {at:64.2,do:'set',state:{payAt:-99},dur:.001},
  ],
  av1:[
   {do:'place',p:T(-19.4,-1.9),ry:PI/2},
   {at:2,do:'walk',to:T(-16.3,-1.9),speed:.6},
   // wire: "walk here, say this": he walks onto the kiosk screen and says hello.
   {at:16.4,do:'place',p:T(-15.7,-1.95),ry:PI/2,pose:'walk'},
   {do:'walk',to:VEND_SPOT,speed:.9,ry:SPOT_RY},
   // walk: buys out the kiosk, then off to the right with an armful.
   {at:26.1,do:'pose',pose:'give',blend:.25},
   {at:27,do:'pose',pose:'carry',blend:.25},
   {at:27.3,do:'walk',to:T(-10.6,-1.9),pose:'carryWalk',endPose:'carry',speed:1.85},
   // loop: a montage, one cut per step; each cut places him where that step happens.
   {at:29.8,do:'place',p:PAWN_SPOT,ry:SPOT_RY,pose:'carry'},
   {at:29.9,do:'pose',pose:'give',blend:.2},
   {at:30.5,do:'place',p:T(-4.2,-1.9),ry:-PI/2,pose:'walk'},
   {do:'walk',to:T(-6.6,-1.9),speed:2.4},
   {at:31.9,do:'place',p:VEND_SPOT,ry:SPOT_RY,pose:'give'},
   {at:32.15,do:'pose',pose:'carry',blend:.15},
   {at:32.25,do:'turn',ry:PI/2},
   {at:32.6,do:'place',p:PAWN_SPOT,ry:SPOT_RY,pose:'give'},
   // crystal: three players, a crystal ball each, past the vending kiosk and into the pawn kiosk.
   {at:33.2,do:'place',p:T(-16.2,-2.6),ry:PI/2,pose:'carryWalk'},
   {do:'walk',to:T(-12.75,-2.6),pose:'carryWalk',endPose:'carry',speed:2.3},
   {at:34.7,do:'place',p:PAWN_SPOT,ry:SPOT_RY,pose:'carry'},
   {at:34.85,do:'pose',pose:'give',blend:.15},
   {at:36.4,do:'pose',pose:'celebrate',blend:.25},
   {at:37,do:'hide'},
   {at:65.6,do:'place',p:T(2.2,5.2),ry:.6,pose:'celebrate'},
  ],
  hi:[{do:'attach',to:'c2',offset:[0,2.05,0],by:'tail'},{do:'set',state:{text:'HI!',show:0}},{at:4.4,do:'set',state:{show:1},dur:.15},{at:5.9,do:'set',state:{show:0},dur:.1}],
  hello:[{do:'attach',to:'av1',offset:[0,2.05,0],by:'tail'},{do:'set',state:{text:'HELLO!',show:0}},{at:17.5,do:'set',state:{show:1},dur:.15},{at:19,do:'set',state:{show:0},dur:.1}],
  wow:[{do:'attach',to:'av2',offset:[0,2.05,0],by:'tail'},{do:'set',state:{text:'WOW!',show:0}},{at:36.4,do:'set',state:{show:1},dur:.15},{at:37,do:'set',state:{show:0},dur:.05}],
  dolls1:[{do:'hide'},{at:27,do:'attach',to:'av1',socket:'carry',by:'center'},{at:30.15,do:'hide'}],
  dolls2:[{do:'hide'},{at:32.15,do:'attach',to:'av1',socket:'carry',by:'center'},{at:32.75,do:'hide'}],
  ball1:[{do:'hide'},{at:33.2,do:'attach',to:'av1',socket:'carry',by:'center'},{at:35,do:'hide'}],
  av2:[
   {do:'hide'},
   {at:33.2,do:'place',p:T(-17.3,-2.6),ry:PI/2,pose:'carryWalk'},
   {do:'walk',to:T(-13.85,-2.6),pose:'carryWalk',endPose:'carry',speed:2.3},
   {at:34.7,do:'place',p:T(14.75,-3.55),ry:-SPOT_RY,pose:'carry'},
   {at:35.45,do:'pose',pose:'give',blend:.15},
   {at:36.4,do:'pose',pose:'celebrate',blend:.25},
   {at:37,do:'hide'},
   {at:65.6,do:'place',p:T(6.2,4.9),ry:-.4,pose:'celebrate'},
  ],
  ball2:[{do:'hide'},{at:33.2,do:'attach',to:'av2',socket:'carry',by:'center'},{at:35.6,do:'hide'}],
  av3:[
   {do:'hide'},
   {at:33.2,do:'place',p:T(-18.4,-2.6),ry:PI/2,pose:'carryWalk'},
   {do:'walk',to:T(-14.95,-2.6),pose:'carryWalk',endPose:'carry',speed:2.3},
   {at:34.7,do:'place',p:T(12.55,-2.7),ry:PI/2+.3,pose:'carry'},
   {at:36,do:'pose',pose:'give',blend:.15},
   {at:36.4,do:'pose',pose:'celebrate',blend:.25},
   {at:37,do:'hide'},
   {at:65.6,do:'place',p:T(4.3,10.4),ry:PI,pose:'celebrate'},
  ],
  ball3:[{do:'hide'},{at:33.2,do:'attach',to:'av3',socket:'carry',by:'center'},{at:36.2,do:'hide'}],
  // Other players: strolling at night, hunting for treasure by day.
  // c1 squats with his back to the chest, right over it, as the lid opens: it reads as him relieving
  // himself into the treasure. Found by accident, kept on purpose.
  c1:[
   {do:'place',p:T(-21.5,-1.2),ry:PI/2},{at:3.4,do:'walk',to:T(-12,-1.2),speed:1.25},
   {at:65.6,do:'place',p:T(-1.2,3.6),ry:.4,pose:'run'},{do:'walk',to:T(1.0,3.9),pose:'run',endPose:'crouch',speed:3.2,ry:PI},
  ],
  c2:[
   {do:'place',p:T(-13.4,-1.0),ry:-PI/2},{at:0,do:'walk',to:T(-21,-1.0),speed:1.0},
   {at:65.6,do:'place',p:T(9.5,4.2),ry:-PI/2,pose:'run'},{do:'walk',to:T(5.6,9.6),via:[T(7.5,5.0)],pose:'run',speed:3.0},
  ],
  c3:[
   {do:'hide'},
   {at:65.6,do:'place',p:T(-.5,10.5),ry:PI/2,pose:'run'},{do:'walk',to:T(3,11.2),pose:'run',speed:3.1},
  ],
  c4:[
   {do:'hide'},
   {at:65.6,do:'place',p:T(8.8,10.8),ry:-PI*.75,pose:'run'},{do:'walk',to:T(7.6,9.9),pose:'run',endPose:'crouch',speed:2.6,ry:PI/2},
  ],
  c5:[
   {do:'hide'},
   {at:65.6,do:'place',p:T(3.6,3.2),ry:0,pose:'run'},{do:'walk',to:T(-.4,8.6),via:[T(.2,6.5)],pose:'run',speed:3.0},
  ],
  ch1:[{do:'place',p:T(1.0,4.4),ry:-.3,set:{open:0}},{at:67.6,do:'open',dur:.6}],
  ch2:[{do:'place',p:T(7.9,9.4),ry:2.6,set:{open:0}},{at:68.8,do:'open',dur:.6}],
  ch3:[{do:'place',p:T(.4,9.8),ry:.4,set:{open:0}}],
  // ---- The studio.
  term:[
   {do:'place',p:S(0,-1.27),ry:0,set:{screen:'mail',typed:0}},
   {at:45.3,do:'set',state:{typed:upTo(termScreens.mail,7)},dur:2.6},
   {at:54.4,do:'set',state:{screen:'plead',typed:upTo(termScreens.plead,3)},dur:.001},
   {at:54.5,do:'set',state:{typed:upTo(termScreens.plead,5)},dur:.6},
   {at:57.6,do:'set',state:{typed:upTo(termScreens.plead,3)},dur:.001},
   {at:57.7,do:'set',state:{typed:upTo(termScreens.plead,5)},dur:.4},
   {at:59.8,do:'set',state:{screen:'told',typed:999},dur:.001},
   {at:63.2,do:'set',state:{screen:'prices',typed:upTo(termScreens.prices,5)},dur:.001},
   {at:63.3,do:'set',state:{typed:upTo(termScreens.prices,6)-1},dur:.7},
  ],
  keyboard:[{do:'place',p:S(0,-.84),ry:0}],
  printer:[
   {do:'place',p:S(1.35,-1.1),ry:0,set:{printed:.02,printing:0}},
   {at:40.8,do:'set',state:{printing:1},dur:.001},
   {at:40.8,do:'set',state:{printed:1},dur:2.6},
   {at:43.4,do:'set',state:{printing:0},dur:.001},
  ],
  mug:[{do:'attach',to:'dev',socket:'handR',by:'handle',rotation:[-PI/2,0,0]},{at:45,do:'hide'}],
  dev:[
   {do:'place',p:'@studio.reader',ry:PI,pose:'holdR'},
   {do:'look',at:'printer.paper'},
   {at:43.5,do:'pose',pose:'surprised',blend:.15},
   {at:45,do:'place',seat:'studio.chair',pose:'sit'},
   {do:'look',at:null},
   {do:'type',on:'keyboard',blend:.001},
   {at:56,do:'pose',pose:'sitPlead',blend:.15},
   {at:57.6,do:'type',on:'keyboard',blend:.15},
   {at:59.8,do:'pose',pose:'sitLook',blend:.2},
   // told: he jumps up, slaps his forehead, sits down again to fix the prices.
   {at:60.3,do:'stand',to:S(.05,.12),dur:.35},
   {do:'pose',pose:'facepalm',blend:.2},
   {at:61.5,do:'sit',on:'studio.chair',dur:.5},
   {do:'type',on:'keyboard',blend:.25},
  ],
 },
 sounds:[
  {t:7.75,sound:'modem-300',at:'modem',gain:.6},
  {t:26.35,sound:'click',at:'vend',gain:.5},{t:26.75,sound:'click',at:'vend',gain:.5},{t:32,sound:'click',at:'vend',gain:.5},
  {t:30.15,sound:'chime',at:'pawn',gain:.45},{t:32.75,sound:'chime',at:'pawn',gain:.5},
  {t:35,sound:'chime',at:'pawn',gain:.55},{t:35.6,sound:'chime',at:'pawn',gain:.55},{t:36.2,sound:'chime',at:'pawn',gain:.6},
  {t:67.6,sound:'chime',at:'ch1',gain:.4},{t:68.8,sound:'chime',at:'ch2',gain:.35},
 ],
 camera:[
  // 1. night: over the shoulder onto the glowing monitor, then into the screen.
  {t:0,from:{p:[.6,1.32,.25],l:[0,.98,-1.3],fov:46},to:{p:[.32,1.18,-.3],l:[0,.95,-1.3],fov:44}},
  {t:2.2,from:{p:[0,.96,-.5],l:'crt.display',fov:40},to:{p:[0,.92,-1.0],l:'crt.display',fov:40},ease:'inOut',dur:2},
  // 2. world: the same side view inside the game; the player's avatar crosses the screen.
  {t:4.2,from:FEED},
  // modem: the modem with the handset in its cups, then along the phone line to the wall.
  {t:7.6,from:{p:[-.24,.98,-.96],l:'modem.top',fov:40},to:{p:[-.28,.96,-1.0],l:'modem.top',fov:38}},
  {t:9.4,from:{p:[-.42,.97,-.98],l:[-.6,.78,-1.42],fov:46},to:{p:[-.46,.95,-1.02],l:[-.72,.86,-1.58],fov:44}},
  // disk: the floppy drive's light; the next game screen drawn from the top down on the monitor.
  {t:11.4,from:{p:[.78,.93,-.78],l:'drive.slot',fov:42},to:{p:[.74,.92,-.82],l:'drive.slot',fov:40}},
  {t:13,from:{p:[.02,.93,-.86],l:'crt.display',fov:40},to:{p:[.01,.92,-.9],l:'crt.display',fov:40}},
  // wire: a short message runs down the line; in the game the avatar walks and says hello.
  {t:15.2,from:{p:[-.46,.9,-1.04],l:[-.62,.8,-1.44],fov:50},to:{p:[-.48,.9,-1.06],l:[-.66,.82,-1.5],fov:48}},
  {t:16.4,from:side(AT_VEND)},
  // 3. doll: the vending kiosk, dolls behind glass, 75. The player at the keys; the avatar at the kiosk.
  {t:19,from:side(AT_VEND)},
  {t:20.8,from:{p:[-.42,1.02,-.78],l:[.02,.82,-1.0],fov:44},to:{p:[-.4,1.0,-.8],l:[.02,.82,-1.0],fov:42}},
  {t:21.6,from:side(AT_VEND)},
  // 4. pawn: screen after screen across the whole town to the pawn kiosk, 100.
  {t:22.6,from:side(AT_VEND)},{t:22.95,from:side(-9.5)},{t:23.3,from:side(-2.8)},{t:23.65,from:side(3.2)},{t:24,from:side(8.6)},{t:24.35,from:side(AT_PAWN)},
  // 5. walk: buying out the kiosk; he walks off the edge and on through the next screen.
  {t:26,from:side(AT_VEND)},
  {t:28.15,from:side(-12.3)},
  // 6. loop: pawn, back across the bridge, the player at the keys, a bigger armful, pawn again.
  {t:29.8,from:side(AT_PAWN)},
  {t:30.5,from:side(-6)},
  {t:31.2,from:{p:[.7,1.22,-.98],l:'teen.head',fov:40},to:{p:[.66,1.22,-.95],l:'teen.head',fov:38}},
  {t:31.9,from:side(AT_VEND)},
  {t:32.6,from:side(AT_PAWN)},
  // 7. crystal: three players with crystal balls pass the kiosk; at the pawn kiosk the heap piles up.
  {t:33.2,from:side(AT_VEND)},
  {t:34.7,from:side(AT_PAWN,{h:4.2,y:1.9}),to:side(AT_PAWN,{h:4.0,y:1.85})},
  // 8. rich: dawn in the bedroom; the balance runs on the monitor.
  {t:37,from:{p:[-.9,1.55,1.1],l:[0,1.0,-1.1],fov:50},to:{p:[-.75,1.5,.9],l:[0,1.0,-1.1],fov:48}},
  {t:38.7,from:{p:[.02,.93,-.86],l:'crt.display',fov:40},to:{p:[.01,.92,-.9],l:'crt.display',fov:40}},
  // 9. report: the printer in the studio, the report up close, the reader's face.
  {t:40.8,from:{p:S3(2.9,1.65,1.3),l:S3(1.25,1.0,-.7),fov:50},to:{p:S3(2.7,1.6,1.1),l:S3(1.25,1.0,-.7),fov:50}},
  {t:42.3,from:{p:S3(1.36,1.2,-.48),l:'printer.paper',fov:46},to:{p:S3(1.36,1.16,-.56),l:'printer.paper',fov:46}},
  {t:43.5,from:{p:S3(.6,1.5,-.95),l:'dev.head',fov:40},to:{p:S3(.65,1.5,-1.0),l:'dev.head',fov:38}},
  // 10. mail: over the shoulder, then the screen.
  {t:45,from:{p:S3(.5,1.35,.3),l:S3(0,1.0,-1.25),fov:44},to:{p:S3(.4,1.3,.15),l:S3(0,1.0,-1.25),fov:44}},
  {t:46.5,from:{p:S3(0,.98,-.86),l:'term.display',fov:40},to:{p:S3(0,.97,-.9),l:'term.display',fov:40}},
  // reply: the player types the answer, then leans back.
  {t:48.4,from:{p:[0,.93,-.86],l:'crt.display',fov:40},to:{p:[0,.92,-.9],l:'crt.display',fov:40}},
  {t:50.2,from:{p:[.75,1.2,-1.0],l:'teen.head',fov:42},to:{p:[.7,1.2,-.95],l:'teen.head',fov:40}},
  // refuse: he is back in the game; the town on his monitor.
  {t:51.6,from:{p:[.7,1.3,-.35],l:[-.03,.9,-1.33],fov:44},to:{p:[.6,1.25,-.45],l:[-.03,.9,-1.33],fov:42}},
  // plead: the developer types, the mail lands in the player's inbox, again and again.
  {t:54.4,from:{p:S3(.5,1.35,.3),l:S3(0,1.0,-1.25),fov:44},to:{p:S3(.45,1.32,.2),l:S3(0,1.0,-1.25),fov:44}},
  {t:55.2,from:{p:[0,.93,-.86],l:'crt.display',fov:40},to:{p:[0,.92,-.9],l:'crt.display',fov:40}},
  {t:56,from:{p:S3(.75,1.3,-1.35),l:S3(0,1.0,-.35),fov:46},to:{p:S3(.7,1.28,-1.3),l:S3(0,1.0,-.35),fov:44}},
  {t:56.9,from:{p:[0,.93,-.86],l:'crt.display',fov:40},to:{p:[0,.92,-.9],l:'crt.display',fov:40}},
  {t:57.6,from:{p:S3(.5,1.35,.3),l:S3(0,1.0,-1.25),fov:44},to:{p:S3(.45,1.32,.2),l:S3(0,1.0,-1.25),fov:44}},
  // told: the player shrugs and types the trick; the developer reads it and covers his face.
  {t:58.2,from:{p:[.75,1.2,-1.0],l:'teen.head',fov:42},to:{p:[.72,1.2,-.98],l:'teen.head',fov:40}},
  {t:58.9,from:{p:[0,.93,-.86],l:'crt.display',fov:40},to:{p:[0,.92,-.9],l:'crt.display',fov:40}},
  {t:59.8,from:{p:S3(0,.98,-.86),l:'term.display',fov:40},to:{p:S3(0,.97,-.9),l:'term.display',fov:40}},
  {t:60.3,from:{p:S3(.85,1.45,-1.4),l:S3(.05,1.35,.1),fov:48},to:{p:S3(.8,1.45,-1.35),l:S3(.05,1.4,.1),fov:46}},
  // fix: over the shoulder to the price table; the kiosk display spins.
  {t:61.6,from:{p:S3(.5,1.35,.3),l:S3(0,1.0,-1.25),fov:44},to:{p:S3(.4,1.3,.15),l:S3(0,1.0,-1.25),fov:44}},
  {t:62.8,from:{p:S3(0,.98,-.86),l:'term.display',fov:40},to:{p:S3(0,.97,-.9),l:'term.display',fov:40}},
  {t:64.2,from:side(-14,{h:2.2,y:1.15,ly:.7})},
  // 13. hunt: daylight on the square, players racing to the chests, then up over the town.
  {t:65.6,from:{p:T3(4,2.2,-1.5),l:T3(4,1,6),fov:56},to:{p:T3(4,2.6,-2.2),l:T3(4,1,6.5),fov:56}},
  {t:67.3,from:{p:T3(2.4,1.3,2.8),l:T3(1.0,.4,4.4),fov:50},to:{p:T3(2.3,1.4,2.9),l:T3(1.0,.4,4.4),fov:48}},
  {t:68.8,from:{p:T3(4,2.4,-1.8),l:T3(4,.8,7),fov:58},to:{p:T3(4,11,-6),l:T3(4,0,6),fov:58},ease:'inOut',dur:2.4},
 ],
 overlays:[],
};
