/**
 * Short: Moxie Marlinspike vs Cellebrite (2020–2021). Location: us-street.
 * Beat times live here; the voice-over text of each beat is in script.json (edited in the player),
 * the staging notes in script.md.
 *
 * Staging rule: show, don't label. No captions, tags or cards explain what the picture already shows;
 * words on screen exist only where they would exist in the world (a laptop screen, a device display).
 */
const PI=Math.PI;
const TABLE=[-19.5,-6.75];   // Cellebrite street booth
const FACADE=9.5;          // north facades; the hero stoop sits at x = 0

const beats=[
 {id:'claim',t:0,end:7.5},
 {id:'buyers',t:7.5,end:14.5},
 {id:'moxie',t:14.5,end:20},
 {id:'truck',t:20,end:29},
 {id:'kit',t:29,end:32.5},
 {id:'code',t:32.5,end:38.5},
 {id:'exploit',t:38.5,end:45.5},
 {id:'publish',t:45.5,end:50.5},
 {id:'moral',t:50.5,end:57},
];

const BUYER=[-21.3,-6.8],FACE_REP=2.1; // where a buyer takes a kit: beside the stack, facing the rep
const T1=23.5,T2=50;       // truck passes
const REL1=27.3,REL2=54.2; // packages fall off

export default {
 id:'moxie',title:'Moxie vs Cellebrite',location:'us-street',duration:57,
 post:{bloomStrength:.18,bloomRadius:.4,bloomThreshold:.92,vignette:.28,grain:.03},
 beats,
 // Moxie sits left of the stoop's middle so the kit fits on the same step between him and the railing.
 setup(world){const a=world.location.anchors['stoop.step2'];world.location.anchors['stoop.step2.left']={...a,p:[a.p[0]-.25,a.p[1]]};},
 cast:{
  moxie:{hair:'dreads',hairColor:'#c8a45e',skin:'#efc9a8',top:'#39424f',bottom:'#40597a',shoes:'#e8e4da',style:{hood:true}},
  rep:{hair:'bald',skin:'#e2b896',top:'#59636f',bottom:'#4c555f',style:{tie:'#2f6fdf',shirt:'#f4f4f0',badge:'#3a76f0'}},
  cop:{skin:'#d8ae8a',top:'#24406e',bottom:'#1d2c48',style:{cap:'#1d2c48',belt:'#111317',badge:'#d4b25c'}},
  spook:{hair:'short',hairColor:'#1b1b1b',skin:'#f0cfb4',top:'#1d2025',bottom:'#1a1c20',style:{tie:'#0c0d0f',shirt:'#f4f4f0',sunglasses:true}},
  soldier:{skin:'#9c6b4b',top:'#5b6342',bottom:'#4d5438',shoes:'#2b2620',style:{beret:'#7a1f2b',belt:'#2b2620'}},
 },
 // Order matters: supports (table, lower cases) come before what rests on them.
 props:{
  table:{kind:'table'},demoKit:{kind:'case'},demoPhone:{kind:'phone',options:{scale:1.3}},demoCable:{kind:'cable'},megaphone:{kind:'megaphone'},
  c3:{kind:'case'},c2:{kind:'case'},c1:{kind:'case'},
  truck:{kind:'truck'},suv:{kind:'suv'},
  box1:{kind:'package'},box2:{kind:'package'},
  kit:{kind:'case'},laptop:{kind:'laptop'},phone:{kind:'phone'},cable:{kind:'cable'},
 },
 actions:{
  // Street booth: a Signal phone is emptied into the scanner; three kits wait in a stack.
  table:[{do:'place',p:TABLE,ry:0}],
  demoKit:[{do:'place',p:[-19.15,-6.8],ry:0,set:{open:1,screen:'ready'}},{at:1.9,do:'set',state:{screen:'extract'}},{at:46.6,do:'set',state:{screen:'stocks'}}],
  demoPhone:[{do:'attach',to:'demoKit',socket:'bay'}],
  demoCable:[{do:'set',state:{from:'demoPhone.port',to:'demoKit.port',packet:0}},{at:.7,do:'set',state:{packet:1},dur:1.2}],
  megaphone:[{do:'place',p:[-20.05,-6.72],ry:.4}],
  // Handles face the rep, who lifts each kit and hands it across.
  c3:[{do:'place',p:[-20.6,-6.8],ry:PI}],
  c2:[{do:'attach',to:'c3',socket:'top'}],
  c1:[{do:'attach',to:'c2',socket:'top'}],
  rep:[
   {do:'place',p:[-19.95,-7.35],ry:0},
   {at:2.9,do:'approach',to:'megaphone',ry:0,speed:1},
   {at:3.5,do:'pickUp',item:'megaphone',hands:'R',grip:'grip',low:false,rotation:[-.25,0,0],dur:.8},
   {do:'pose',pose:'megaphone'},
   {at:7.6,do:'putDown',item:'megaphone',on:[-20.05,-6.72],low:false,dur:.8},
   // Behind the stack of kits: lift the top one and hold it out to the buyer standing beside the stack.
   {do:'walk',to:[-20.05,-7.75]}, // step back from the table before heading for the stack
   {do:'approach',to:'c3',ry:0},
   {at:9.9,do:'pickUp',item:'c1',hands:'L',low:false,dur:.9},{do:'give',item:'c1',to:'cop',dur:.7},
   {at:11.5,do:'pickUp',item:'c2',hands:'L',low:false,dur:.9},{do:'give',item:'c2',to:'spook',dur:.7},
   {at:13,do:'pickUp',item:'c3',hands:'L',dur:.8},{do:'give',item:'c3',to:'soldier',dur:.6},
   {at:14.6,do:'pose',pose:'armsCrossed'},
   {at:45.5,do:'approach',to:'demoKit',ry:0},{do:'look',at:'demoKit.top'},
   {at:49.2,do:'pose',pose:'facepalm'},
  ],
  // Buyers step out by the SUV, queue, take a kit each from the rep beside the stack and leave.
  // Double-parks in the traffic lane: the curb lane is taken by parked cars.
  suv:[{do:'hide'},{at:7.4,do:'drive',from:[-40,-1.05],to:[-22.9,-1.05],dur:1.3,ease:'out'}],
  // Buyers walk in along the sidewalk, building side of the street trees, from beyond the left edge of the frame and leave the same way.
  // They wait out of frame and start walking before the cut at 7.5 s, so the shot opens on them already moving.
  cop:[
   {do:'place',p:[-27.85,-6.2],ry:PI/2},
   {at:7.0,do:'walk',to:BUYER,speed:2.1,ry:FACE_REP},
   {at:11.35,do:'walk',via:[[-22.3,-6.6]],to:[-29,-6.2],pose:'holdRWalk',speed:1.8},{do:'hide'},
  ],
  spook:[
   {do:'place',p:[-29.04,-6.6],ry:PI/2},
   {at:7.0,do:'walk',via:[[-23.5,-6.6]],to:[-21.5,-5.25],speed:1.8},
   {at:11.55,do:'walk',to:BUYER,speed:2,ry:FACE_REP},
   {at:12.85,do:'walk',via:[[-22.3,-6.6]],to:[-29.4,-6.6],pose:'holdRWalk',speed:2},{do:'hide'},
  ],
  soldier:[
   {do:'place',p:[-30.49,-6.3],ry:PI/2},
   {at:7.0,do:'walk',via:[[-23.6,-6.3]],to:[-22.25,-4.95],speed:1.9},
   {at:11.6,do:'walk',to:[-21.5,-5.25],speed:1.6},
   {at:13.2,do:'walk',to:BUYER,speed:2.4,ry:FACE_REP},
   {at:14.3,do:'walk',via:[[-22.3,-6.6]],to:[-29.2,-6.3],pose:'holdRWalk',speed:1.8},{do:'hide'},
  ],
  // Moxie at home on his stoop.
  moxie:[
   {do:'place',seat:'stoop.step2.left',pose:'sit'},
   {do:'type',on:'laptop',blend:.001},
   {at:17.6,do:'pose',pose:'sitThink'},
   // The cut lands mid-stride: he is already walking when the street shot opens. The truck overtakes him,
   // the package lands ahead of him (first touch 27.75 s) and only then he stops, about 1.3 m short of it.
   {at:22.5,do:'place',p:[-9.1,5.9],ry:PI/2,pose:'walk'},
   {do:'walk',to:[-2.9,5.9],speed:1.15},
   {at:27.95,do:'pose',pose:'surprised'},
   // Step up to the box, crouch with a hand on the knee and flip the lid open with the other.
   // The engine solves where he stops: knees clear of the box, the hand on the lid edge.
   {at:29.1,do:'approach',to:'box1',pose:'crouch',reach:{R:'box1.lidEdge',L:'moxie.kneeL'},ry:PI},
   {at:32.5,do:'place',seat:'stoop.step2.left',pose:'sit'},
   {do:'type',on:'laptop',blend:.001},
   // Recoil with hands still on the keyboard: the scanner's screen stays readable in the close-up.
   {at:41.9,do:'pose',pose:'sitShock',blend:.15,reach:{L:'laptop.keysL',R:'laptop.keysR'}},
   {at:43.6,do:'type',on:'laptop'},
   {at:50.5,do:'pose',pose:'sit'},
   {at:54.5,do:'look',at:'box2.top'},
  ],
  laptop:[
   {do:'putOn',item:'laptop',on:'moxie.lap',by:'base',rotation:[0,PI,0]},
   {do:'set',state:{screen:'news',open:1}},
   {at:22.5,do:'hide'},
   {at:32.5,do:'show'},{do:'set',state:{screen:'code'}},
   {at:45.5,do:'set',state:{screen:'post'}},
  ],
  truck:[{do:'place',p:[-90,2.2],ry:0},{at:T1,do:'drive',from:[-45,2.2],to:[25,2.2],dur:6},{at:T2,do:'drive',from:[-45,2.2],to:[25,2.2],dur:6}],
  // The box lands with its hinge away from Moxie, so he lifts the near edge and the lid falls open away from him.
  box1:[{do:'attach',to:'truck',socket:'cargoDoor',visible:false},{at:REL1,do:'drop',from:'truck.cargoDoor',to:[-1.6,4.85],ry:0},{at:30.25,do:'open',dur:.4},{at:32.5,do:'hide'}],
  box2:[{do:'attach',to:'truck',socket:'cargoDoor',visible:false},{at:REL2,do:'drop',from:'truck.cargoDoor',to:[1.9,4.95],ry:PI}],
  kit:[
   {do:'attach',to:'box1',socket:'inside',rotation:[0,0,0],visible:false},{do:'set',state:{open:0,screen:'ready'}},
   {at:30.15,do:'show'},{at:30.45,do:'open',amount:.8,dur:.8},
   // On the step beside him; opened to about 65 degrees so the lid clears the riser behind it.
   {at:32.5,do:'place',p:[.4,FACADE-2.09],ry:PI,set:{open:.65}},
   {at:40.2,do:'set',state:{screen:'scan'}},{at:41.8,do:'set',state:{screen:'pwned'}},
  ],
  phone:[{do:'attach',to:'kit',socket:'bay',visible:false},{at:38.5,do:'show'}],
  cable:[{do:'hide'},{do:'set',state:{from:'phone.port',to:'kit.port',packet:0}},{at:38.5,do:'show'},{at:40.4,do:'set',state:{packet:1},dur:1.35}],
 },
 camera:[
  // 1. Close on the booth: a Signal phone in the case's bay is cabled to the reader and its chats pour out.
  {t:0,from:{p:[-19.15,1.8,-5.6],l:[-19.15,1.08,-6.72],fov:46},to:{p:[-19.15,1.85,-5.35],l:[-19.15,1.1,-6.72],fov:48}},
  // ...then back to the rep announcing it through a megaphone.
  {t:3.3,from:{p:[-21.9,1.55,-4.2],l:[-19.7,1.35,-7.0],fov:50},to:{p:[-22.1,1.7,-3.6],l:[-19.6,1.55,-7.2],fov:50}},
  // 2. SUV arrives; buyers collect kits and leave.
  {t:7.5,from:{p:[-16.1,3.3,1.4],l:[-22.3,1.0,-4.9],fov:50},to:{p:[-17.2,2.6,-.4],l:[-21.1,1.0,-6.7],fov:46}},
  // 3. Moxie on his stoop; over the shoulder onto the news; closer on the thought.
  {t:14.5,from:{p:[1.5,1.6,4.4],l:[-.2,1.95,7.4],fov:50},to:{p:[1.15,1.55,5.0],l:[-.25,1.95,7.45],fov:48}},
  {t:16.1,from:{p:[-1.0,2.35,7.8],l:'laptop',fov:36},to:{p:[-.96,2.3,7.75],l:'laptop',fov:32}},
  {t:17.6,from:{p:[.75,1.6,6.15],l:[-.3,1.6,7.5],fov:42},to:{p:[.65,1.6,6.35],l:[-.3,1.62,7.5],fov:40}},
  // 4. Side-on tracking shot from the road: the walk, the truck, the package.
  {t:22.5,from:{p:[.8,1.35,-7.4],l:[.8,1.0,0],fov:50},follow:'moxie'},
  // 5. The package and what is inside, over his shoulder: the lid falls away and the case's screen faces him.
  {t:29,from:{p:[-.2,2.4,6.7],l:[-1.6,.3,4.85],fov:44},to:{p:[-.45,2.05,6.35],l:[-1.6,.25,4.8],fov:38},dur:3.2},
  // 6. Back home on the stoop, case open next to him; then onto his screen.
  {t:32.5,from:{p:[.15,1.75,4.4],l:[.05,1.5,7.5],fov:50},to:{p:[.1,1.7,4.9],l:[.05,1.45,7.5],fov:48}},
  {t:35.2,from:{p:[-1.0,2.35,7.8],l:'laptop',fov:36},to:{p:[-.96,2.3,7.75],l:'laptop',fov:32}},
  // 7. Phone meets scanner: from above into the open case, the cable and its signal in view; then reaction.
  {t:38.5,from:{p:[.62,1.8,6.3],l:[.4,1.1,7.38],fov:44},to:{p:[.55,1.72,6.55],l:[.4,1.1,7.38],fov:40},dur:5},
  {t:43.4,from:{p:[.35,1.75,5.7],l:[-.3,1.75,7.5],fov:44},to:{p:[.3,1.75,5.9],l:[-.3,1.75,7.5],fov:42}},
  // 8. Publish on his screen, then the booth scrambling with a patch.
  {t:45.5,from:{p:[-1.0,2.35,7.8],l:'laptop',fov:34},to:{p:[-.96,2.3,7.75],l:'laptop',fov:30},dur:1.6},
  {t:47.1,from:{p:[-18.8,1.55,-4.6],l:[-19.4,1.15,-7.0],fov:46},to:{p:[-18.9,1.6,-4.3],l:[-19.45,1.2,-7.0],fov:46}},
  // 9. Wide street. The truck passes again; another package drops by the stoop.
  {t:50.5,from:{p:[9.5,5.8,-3.2],l:[0,1.3,6.4],fov:56},to:{p:[3.0,2.5,-2.6],l:[.6,1.1,6.0],fov:42},ease:'inOut'},
 ],
 overlays:[],
};
