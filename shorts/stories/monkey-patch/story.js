/**
 * Short: monkey patching. Location: office (night).
 * Beat times live here; the voice-over text of each beat is in script.json (edited in the player),
 * the staging notes in script.md.
 *
 * Story: a support bot sends customer tickets to Claude; its tests call the real model until a chimp
 * monkey patches the client.
 *
 * Staging rule: show, don't label. Words on screen exist only on the laptops and the server display.
 * Each monkey is one patch: the more the developer patches, the more monkeys come down from the ceiling.
 */
const PI=Math.PI;
const CEIL=2.8;
// Ceiling hatches (tile centres of the office grid, see locations/office.js).
const H={1:[-.3,-.3],2:[.9,.3],3:[-1.5,.3],4:[.3,.9],5:[-.9,-.9]};
const PORT=[-.2,.77,.15];      // the hero laptop's side port in world space (laptop at [0,.2])
// Authored times: from 7.6 s on, the timeline was staged before the cost beat grew into three beats
// (+7 s), and 21.2–28 s held a troop scene without a line that is cut down to a 0.1 s jump.
const W=t=>t<7.6?t:t<=21.2?t+7:t<28?28.2+(t-21.2)*.1/6.8:t+.3;

const beats=[
 {id:'real',t:0,end:4},
 {id:'calls',t:4,end:8.5},
 {id:'cost',t:8.5,end:12.6},
 {id:'request',t:12.6,end:W(7.6)},
 {id:'down',t:W(7.6),end:W(11.5)},
 {id:'monkey',t:W(11.5),end:W(15.1)},
 {id:'swap',t:W(15.1),end:W(18.05)},
 {id:'pass',t:W(18.05),end:W(28)},
 {id:'global',t:W(28),end:W(33.5)},
 {id:'sneaky',t:W(33.5),end:W(40)},
];

// Terminal screens. `typed` counts characters of the whole text, newlines included.
const C={cmd:'#c9d1d9',dim:'#8b949e',blue:'#8fd8ff',red:'#ff5c5c',green:'#5cff8f',yellow:'#ffd166'};
// The developer's support bot sends each customer ticket to Claude and mails the reply back; his tests
// cover that code, and every test calls the real model.
const heroScreens={
 run:{size:20,lines:[['$ pytest tests/test_support.py',C.cmd],['test_where_is_my_order ...',C.blue],['test_refund_request    ...',C.blue],['test_angry_customer    ...',C.blue]]},
 call:{size:20,lines:[['def answer(ticket):',C.cmd],['  r = client.messages.create(',C.blue],['    model="claude-sonnet-5-5",',C.blue],['    messages=[ticket])',C.blue],['  return r.content',C.cmd]]},
 fail:{size:20,bg:'#240d10',lines:[['$ pytest tests/test_support.py',C.cmd],['client.messages.create(',C.blue],['  model="claude-sonnet-5-5")',C.blue],['429 rate_limit_error',C.red],['FAILED  40 tests',C.red]]},
 patch:{size:20,lines:[['def fake_create(**kw):',C.cmd],['  return Reply("Sorry for',C.cmd],['    the delay, your refund',C.cmd],['    is on the way.")',C.cmd],['',C.cmd],['client.messages.create = \\',C.yellow],['    fake_create',C.yellow]]},
 pass:{size:20,bg:'#0c1f12',lines:[['$ pytest tests/test_support.py',C.cmd],['test_where_is_my_order ok',C.green],['test_refund_request    ok',C.green],['40 passed in 0.02s',C.green],['tokens: 0   cost: $0.00',C.green]]},
 more:{size:20,lines:[['client.messages.create = \\',C.yellow],['    fake_create',C.yellow],['smtplib.SMTP = FakeSMTP',C.yellow],['time.sleep = no_wait',C.yellow],['datetime.now = frozen',C.yellow]]},
};
// The colleague's feature summarises long tickets with the same client; the patch reaches it too.
const mateScreens={
 log:{size:20,lines:[['$ git pull',C.cmd],['Already up to date.',C.dim],['$ pytest test_summary.py',C.cmd],['summary: "Sorry for the',C.yellow],['  delay, your refund is',C.yellow],['  on the way."',C.yellow],['1 passed',C.green]]},
};
/** Characters of the first `n` lines of a screen, newlines included: the `typed` value that shows them. */
const upTo=(screen,n)=>screen.lines.slice(0,n).reduce((sum,[text])=>sum+text.length+1,0);

/** A chimp comes down through a hatch: it lowers itself on its arms, hangs, then drops onto `to`. */
function dropIn(hatch,{appear,hangFor=.4,to,ry=0,fall=.45}){
 const [x,z]=H[hatch];
 return [
  {t:0,p:[x,CEIL+1.1,z],visible:false,set:{hang:1},dur:.001},
  {t:appear,p:[x,CEIL+1.1,z],visible:true,cut:true,face:false,ry},
  {t:appear+.25,p:[x,CEIL,z],face:false,ease:'out'},
  {t:appear+.25+hangFor,p:[x,CEIL,z],face:false,set:{hang:0},dur:fall*.7},
  {t:appear+.25+hangFor+fall,p:to,arc:.25,face:false,ease:'in'},
 ];
}

export default {
 id:'monkey-patch',title:'Monkey patching',location:'office',locationOptions:{back:'core'},duration:W(40),
 post:{bloomStrength:.3,bloomRadius:.45,bloomThreshold:.85,vignette:.3,grain:.035},
 beats,
 cast:{
  dev:{hair:'short',hairColor:'#3a2a20',skin:'#e8c2a0',top:'#3b4a5c',bottom:'#2d3440',style:{hood:true}},
  mate:{hair:'ponytail',hairColor:'#7a4a2a',skin:'#c98f6f',top:'#8a4442',bottom:'#344252',style:{sleeves:'short'}},
 },
 // Order matters: monkeys come before the packets they hold.
 props:{
  core:{kind:'core',options:{label:'CLAUDE',down:['429','RATE LIMIT'],tokensPerCent:1500}},
  laptop:{kind:'laptop',options:{screens:heroScreens}},
  mateLaptop:{kind:'laptop',options:{screens:mateScreens}},
  cable:{kind:'cable',options:{radius:.008,color:'#2b2f35',pulse:'#8fd8ff'}},
  h1:{kind:'hatch'},h2:{kind:'hatch'},h3:{kind:'hatch'},h4:{kind:'hatch'},h5:{kind:'hatch'},
  mA:{kind:'monkey',options:{seed:1}},
  mB:{kind:'monkey',options:{seed:2,tint:'#d8d0c8'}},
  mC:{kind:'monkey',options:{seed:3,tint:'#ffe8d0'}},
  mD:{kind:'monkey',options:{seed:4,tint:'#c8c0b8',scale:.78}},
  mE:{kind:'monkey',options:{seed:5,tint:'#f0e0d0',scale:.95}},
  real:{kind:'packet',options:{size:.12}},fake:{kind:'packet',options:{size:.12}},
 },
 actions:{
  // The model behind the glass: each request lands as a flash, the spend drives it harder, the rate limit
  // turns it red; once the client is patched nobody calls it and it settles to a low glow.
  core:[
   {do:'place',p:[0,0,-5.6],ry:0,set:{screen:'ok',power:.3,alarm:0,flash:0}},
   {at:2.1,do:'set',state:{flash:1},dur:.05},{at:2.15,do:'set',state:{flash:0},dur:.5},
   {at:3.35,do:'set',state:{flash:1},dur:.05},{at:3.4,do:'set',state:{flash:0},dur:.5},
   // calls: three more requests land, the core works harder with each.
   {at:4,do:'set',state:{power:.6},dur:4},
   {at:5.3,do:'set',state:{flash:1},dur:.05},{at:5.35,do:'set',state:{flash:0},dur:.5},
   {at:6.7,do:'set',state:{flash:1},dur:.05},{at:6.75,do:'set',state:{flash:0},dur:.5},
   {at:8.1,do:'set',state:{flash:1},dur:.05},{at:8.15,do:'set',state:{flash:0},dur:.5},
   // cost: the meter runs and the core runs flat out; on "cut you off" it stutters red for a moment.
   {at:9.3,do:'set',state:{screen:'busy',since:9.3}},{at:9.4,do:'set',state:{power:1},dur:1.5},
   {at:10.95,do:'set',state:{alarm:.5},dur:.05},{at:11.2,do:'set',state:{alarm:0},dur:.1},
   {at:11.45,do:'set',state:{alarm:.6},dur:.05},{at:11.65,do:'set',state:{alarm:0},dur:.25},
   // down: the request sent under "Here is a normal API request" lands on "rate limit" and gets a 429.
   {at:W(9.0),do:'set',state:{screen:'down',alarm:1},dur:.15},
   {at:W(18.05),do:'set',state:{screen:'ok',alarm:0,power:.08},dur:1.2},
  ],
  laptop:[
   {do:'place',p:[0,.2],ry:0,set:{screen:'run',typed:upTo(heroScreens.run,1),open:1}},
   {at:1.0,do:'set',state:{typed:upTo(heroScreens.run,2)},dur:.25},{at:2.2,do:'set',state:{typed:upTo(heroScreens.run,3)},dur:.25},{at:3.3,do:'set',state:{typed:upTo(heroScreens.run,4)},dur:.25},
   // request: the call in the bot's code, typed out.
   {at:12.6,do:'set',state:{screen:'call',typed:0},dur:.001},{at:12.7,do:'set',state:{typed:upTo(heroScreens.call,5)},dur:1.1},
   {at:W(10.0),do:'set',state:{screen:'fail',typed:999},dur:.001},
   {at:W(13.6),do:'set',state:{screen:'patch',typed:0},dur:.001},{at:W(13.7),do:'set',state:{typed:upTo(heroScreens.patch,7)},dur:1.3},
   {at:W(18.05),do:'set',state:{screen:'pass',typed:999},dur:.001},
   {at:W(21.2),do:'set',state:{screen:'more',typed:upTo(heroScreens.more,2)},dur:.001},
   {at:W(21.5),do:'set',state:{typed:upTo(heroScreens.more,3)},dur:.6},{at:W(23.3),do:'set',state:{typed:upTo(heroScreens.more,4)},dur:.6},{at:W(25.1),do:'set',state:{typed:upTo(heroScreens.more,5)},dur:.6},
   {at:W(33.5),do:'set',state:{open:0},dur:.001},
  ],
  mateLaptop:[
   {do:'place',p:[1.8,.2],ry:-.2,set:{screen:'log',typed:upTo(mateScreens.log,2),open:1}},
   {at:W(28.4),do:'set',state:{typed:upTo(mateScreens.log,3)},dur:.4},{at:W(30.5),do:'set',state:{typed:upTo(mateScreens.log,7)},dur:.001},
   {at:W(33.5),do:'set',state:{open:0},dur:.001},
  ],
  // Requests run down the cable to the server room: three on time, then one bounces back.
  cable:[
   {do:'set',state:{from:'laptop.port',to:'core.port',packet:0}},
   {at:1.0,do:'set',state:{packet:1},dur:1.1},{at:2.2,do:'set',state:{packet:0},dur:.001},{at:2.25,do:'set',state:{packet:1},dur:1.1},
   {at:4.2,do:'set',state:{packet:0},dur:.001},{at:4.25,do:'set',state:{packet:1},dur:1.05},
   {at:5.35,do:'set',state:{packet:0},dur:.001},{at:5.65,do:'set',state:{packet:1},dur:1.05},
   {at:6.75,do:'set',state:{packet:0},dur:.001},{at:7.05,do:'set',state:{packet:1},dur:1.05},
   {at:8.15,do:'set',state:{packet:0},dur:.001},
   // A slow one crawls along under "slow".
   {at:8.5,do:'set',state:{packet:.6},dur:2.4},{at:10.95,do:'set',state:{packet:0},dur:.001},
   // down: the request runs down the cable over "But what if you hit…" and bounces back on "rate limit".
   {at:W(7.65),do:'set',state:{packet:.9},dur:1.3},{at:W(9.0),do:'set',state:{packet:.05},dur:1.0},{at:W(10.05),do:'set',state:{packet:0},dur:.001},
  ],
  dev:[
   {do:'place',seat:'chair.hero',pose:'sit'},
   {do:'type',on:'laptop',blend:.001},
   {at:8.5,do:'pose',pose:'sitThink'},
   {at:12.6,do:'type',on:'laptop',blend:.2},
   {at:W(10.4),do:'pose',pose:'sitSlump',blend:.25},
   {at:W(12.4),do:'pose',pose:'sitLook',blend:.2},{do:'look',at:'mA.head'},
   {at:W(13.4),do:'pose',pose:'sitShock',blend:.12},
   {at:W(15.2),do:'type',on:'laptop',blend:.2},
   {at:W(15.7),do:'pose',pose:'sitLook',blend:.2},
   {at:W(18.2),do:'pose',pose:'sitShock',blend:.12},{do:'look',at:null},
   {at:W(21.2),do:'type',on:'laptop',blend:.25},
   {at:W(26.1),do:'pose',pose:'sitShrug',blend:.2},
   {at:W(33.5),do:'hide'},
  ],
  mate:[
   {do:'place',seat:'chair.colleague',pose:'sit'},
   {do:'type',on:'mateLaptop',blend:.001},
   {at:W(30.6),do:'pose',pose:'sitShock',blend:.12},
   {at:W(31.6),do:'pose',pose:'sitShrug',blend:.25},{do:'look',at:'mC.head'},
   {at:W(33.5),do:'hide'},
  ],
  h1:[{do:'place',p:[H[1][0],CEIL,H[1][1]],set:{open:0}},{at:W(11.6),do:'open',dur:.4},{at:W(33.5),do:'set',state:{open:.5},dur:.001}],
  h2:[{do:'place',p:[H[2][0],CEIL,H[2][1]],set:{open:0}},{at:W(22.1),do:'open',dur:.25},{at:W(33.5),do:'set',state:{open:0},dur:.001}],
  h3:[{do:'place',p:[H[3][0],CEIL,H[3][1]],set:{open:0}},{at:W(23.9),do:'open',dur:.25},{at:W(33.5),do:'set',state:{open:0},dur:.001}],
  h4:[{do:'place',p:[H[4][0],CEIL,H[4][1]],set:{open:0}},{at:W(25.7),do:'open',dur:.25},{at:W(33.5),do:'set',state:{open:0},dur:.001}],
  h5:[{do:'place',p:[H[5][0],CEIL,H[5][1]],set:{open:0}},{at:W(26.0),do:'open',dur:.25},{at:W(33.5),do:'set',state:{open:0},dur:.001}],
  // The patcher: on the desk left of the laptop, facing it.
  mA:[
   {at:W(13.5),do:'set',state:{type:1},dur:.15},{at:W(15.05),do:'set',state:{type:0,reach:.35},dur:.2},
   {at:W(15.95),do:'set',state:{reach:0,hold:1,grin:.6},dur:.12},
   {at:W(16.9),do:'set',state:{hold:0,toss:1},dur:.15},{at:W(17.3),do:'set',state:{toss:0,reach:1},dur:.3},
   {at:W(18.1),do:'set',state:{reach:0,grin:1,look:.9},dur:.3},
   {at:W(20.6),do:'set',state:{look:0},dur:.3},
   {at:W(26.2),do:'set',state:{cheer:1,grin:1},dur:.2},{at:W(28),do:'set',state:{cheer:0},dur:.2},
   {at:W(33.5),do:'set',state:{hang:0,peek:1,glow:1,grin:.7,look:0},dur:.001},
  ],
  mB:[{at:W(26.2),do:'set',state:{cheer:1,grin:1},dur:.2},{at:W(28),do:'set',state:{cheer:0},dur:.2}],
  mC:[
   {at:W(26.2),do:'set',state:{cheer:1,grin:1},dur:.2},{at:W(28),do:'set',state:{cheer:0,grin:.4},dur:.2},
   {at:W(29.9),do:'set',state:{reach:1},dur:.3},{at:W(30.7),do:'set',state:{reach:0,grin:1,look:-.8},dur:.3},
  ],
  mD:[{at:W(26.2),do:'set',state:{cheer:1,grin:1},dur:.2},{at:W(28),do:'set',state:{cheer:0},dur:.2}],
  mE:[{at:W(26.3),do:'set',state:{cheer:1,grin:1},dur:.2},{at:W(28),do:'set',state:{cheer:0},dur:.2}],
  // The real request leaves the port, gets caught and thrown over the shoulder; the fake one goes in.
  real:[
   {do:'hide'},
   {at:W(15.6),do:'place',p:PORT,ry:PI/2},
   {at:W(15.95),do:'attach',to:'mA',socket:'handR',by:'center'},
  ],
  fake:[
   {do:'hide'},
   {at:W(17.25),do:'attach',to:'mA',socket:'handR',by:'center'},
  ],
 },
 tracks:{
  mA:[
   ...dropIn(1,{appear:W(12.0),hangFor:.75,to:[-.42,.22],ry:PI/2,fall:.5}),
   // Lights out: back up through its hatch, only the eyes left in the gap.
   {t:W(33.5),p:[H[1][0]-.16,CEIL-.05,H[1][1]],cut:true,face:false,ry:PI},
   {t:W(34),visible:false},{t:W(34.01),visible:true},
  ],
  mB:dropIn(2,{appear:W(22.2),to:[.4,-.15],ry:-.4}).concat([{t:W(33.5),visible:false}]),
  mD:dropIn(3,{appear:W(24.0),to:[-.6,-.2],ry:.5}).concat([{t:W(33.5),visible:false}]),
  mC:dropIn(4,{appear:W(25.8),hangFor:.2,to:[1.05,-.1],ry:PI/2}).concat([
   // Over the screen onto the colleague's desk, beside the laptop.
   {t:W(29.2),p:[1.05,-.1],face:false},{t:W(29.6),p:[1.45,-.05],arc:.35,face:false,ry:PI/2},
   {t:W(33.5),visible:false},
  ]),
  mE:dropIn(5,{appear:W(26.0),hangFor:.15,to:[-1.05,1.0],ry:.6}).concat([{t:W(33.5),visible:false}]),
  // The real packet flies from the port into the monkey's hand; thrown, it lands on the carpet behind.
  real:[
   {t:W(15.6),p:PORT,face:false},{t:W(15.92),p:[-.3,.86,.24],face:false},
   {t:W(17.05),release:true,p:[-.45,1.4,.33],cut:true,face:false},{t:W(17.7),p:[-1.5,.0,-.1],arc:.5,face:false},
  ],
  fake:[
   {t:W(17.72),release:true,p:[-.2,.84,.2],cut:true,face:false,set:{kind:'fake'},dur:.001},
   {t:W(17.98),p:PORT,face:false},{t:W(18.02),visible:false},
  ],
 },
 // Chimps: a hoot as the first one comes down, a shriek on the throw, a call on the green, chatter from the troop.
 sounds:[
  {t:W(12.05),sound:'chimp-hoot',at:'mA',gain:.8},
  {t:W(16.95),sound:'monkey-scream',at:'mA',gain:.7},
  {t:W(18.3),sound:'ape-call',at:'mA',gain:.6},
  {t:W(26.1),sound:'monkey-chatter',at:'mA',gain:.35},
  {t:W(29.9),sound:'ape-call-2',at:'mC',gain:.5},
  {t:W(37.6),sound:'ape-call',at:'mA',gain:.25},
 ],
 // Lights out for the last beat: ceiling panels off, the room lit by the city and the server room.
 effects(t,world){
  const rig=world.scene.userData.lightRig;if(!rig)return;
  const base=rig.base??=({sun:rig.sun.intensity,hemi:rig.hemi.intensity});
  const dark=t>=W(33.5);
  rig.sun.intensity=dark?base.sun*.16:base.sun;rig.hemi.intensity=dark?base.hemi*.3:base.hemi;
  for(const m of world.location.panels)m.emissiveIntensity=dark?.03:1.6;
 },
 camera:[
  // 1. Over the shoulder onto the tests, then wide: the cable runs to the server room.
  {t:0,from:{p:[.55,1.55,1.1],l:[0,.88,.15],fov:38},to:{p:[.45,1.45,.95],l:[0,.88,.15],fov:36}},
  {t:2.2,from:{p:[-2.4,1.35,1.9],l:[-.3,.8,-1.6],fov:56},to:{p:[-2.2,1.3,1.6],l:[-.2,.8,-1.9],fov:54}},
  // 2. calls: in the hall, requests landing in the core; low along the cable to the glass.
  {t:4,from:{p:[2.4,1.25,-2.85],l:[0,1.9,-5.2],fov:62},to:{p:[2.2,1.3,-2.95],l:[0,2.2,-5.2],fov:60}},
  {t:6.2,from:{p:[1.2,.6,-1.0],l:[-.1,.4,-2.6],fov:55},to:{p:[1.1,.62,-1.2],l:[-.1,.4,-2.8],fov:54}},
  // 3. cost: slow (the developer waits), money (down the core to the meter), cut off (the core stutters).
  {t:8.5,from:{p:[.3,1.22,-.95],l:[0,1.08,.75],fov:46},to:{p:[.25,1.2,-.8],l:[0,1.08,.75],fov:44}},
  {t:9.4,from:{p:[-.4,1.5,-1.9],l:[0,3.4,-5.6],fov:52},to:{p:[-.22,1.48,-2.25],l:[0,1.36,-3.25],fov:42},dur:.8},
  {t:10.9,from:{p:[4.5,2.0,-2.9],l:[0,3.2,-5.6],fov:72},to:{p:[4.2,1.9,-3.0],l:[0,3.1,-5.6],fov:70},shake:.003},
  // 4. request: the call on the laptop screen.
  {t:12.6,from:{p:[.02,1.02,.48],l:[0,.86,.1],fov:78},to:{p:[.02,1.0,.44],l:[0,.86,.1],fov:76}},
  // 5. Overlapping the line: high behind the developer, the request runs down the cable through the glass;
  // on "rate limit" the core goes red, 429 on the console; FAILED, head on the desk.
  {t:W(7.6),from:{p:[-1.6,2.0,1.4],l:[-.1,.6,-2.0],fov:60},to:{p:[-1.4,1.9,1.1],l:[-.05,.7,-2.4],fov:58}},
  {t:W(9.0),from:{p:[.55,1.45,-1.5],l:[.3,2.1,-4.6],fov:54},to:{p:[.45,1.45,-1.8],l:[.25,2.0,-4.6],fov:50},shake:.004},
  {t:W(10.0),from:{p:[.02,1.02,.48],l:[0,.86,.1],fov:78},to:{p:[.02,1.0,.44],l:[0,.86,.1],fov:76}},
  {t:W(10.7),from:{p:[1.5,1.5,1.8],l:[0,.8,.35],fov:44},to:{p:[1.3,1.45,1.6],l:[0,.8,.35],fov:44}},
  // 6. Up at the ceiling: the hatch, the chimp hanging by its hands; then it hammers the keyboard.
  {t:W(11.5),from:{p:[.7,1.15,1.0],l:[-.3,2.35,-.3],fov:58},to:{p:[.65,1.1,.95],l:[-.3,2.1,-.3],fov:56}},
  {t:W(13.4),from:{p:[.95,1.25,1.05],l:[-.2,.92,.1],fov:42},to:{p:[.85,1.2,.95],l:[-.2,.92,.1],fov:40}},
  // 7. Low across the desk at the port: catch, throw, the fake goes in. 8. Then green.
  {t:W(15.1),from:{p:[.25,1.3,-1.05],l:[-.3,1.0,.2],fov:50},to:{p:[.2,1.27,-.95],l:[-.3,1.0,.2],fov:48}},
  {t:W(18.05),from:{p:[.02,1.02,.48],l:[0,.86,.1],fov:78},to:{p:[.02,1.0,.44],l:[0,.86,.1],fov:76}},
  {t:W(19.3),from:{p:[.15,1.25,-.8],l:[-.15,1.0,.45],fov:52},to:{p:[.1,1.22,-.7],l:[-.15,1.0,.45],fov:50}},
  // 9. The colleague who touched nothing.
  {t:W(28),from:{p:[3.3,1.5,1.7],l:[1.6,.95,0],fov:48},to:{p:[3.1,1.45,1.5],l:[1.6,.95,0],fov:46}},
  {t:W(30.4),from:{p:[2.12,1.07,.62],l:[1.83,.88,.13],fov:54},to:{p:[2.1,1.05,.57],l:[1.83,.88,.13],fov:52}},
  {t:W(31.6),from:{p:[2.0,1.2,-.75],l:[1.85,1.1,.6],fov:52},to:{p:[1.95,1.2,-.65],l:[1.85,1.1,.6],fov:50}},
  // 10. Lights out. Push in on the open hatch.
  {t:W(33.5),from:{p:[1.6,1.45,2.8],l:[-.3,2.3,-.3],fov:50},to:{p:[.7,1.6,1.8],l:[-.3,2.5,-.3],fov:46},dur:3.5},
  {t:W(37),from:{p:[-.3,2.2,.6],l:[-.5,2.75,-.3],fov:42},to:{p:[-.38,2.32,.35],l:[-.5,2.78,-.3],fov:36}},
 ],
 overlays:[],
};
