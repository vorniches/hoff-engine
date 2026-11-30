/**
 * Short: the email that could not go farther than 500 miles (Trey Harris, University of North Carolina,
 * mid-1990s). Two sets: the statistics department chairman's office (faculty-office: the desk phone, the
 * geostatistician's wall map, the department's mail server in the corner) and Trey's office in campus
 * computing (studio: his workstation, desk phone and latte).
 *
 * Staging rule: show, don't label. Words on screen exist only on the workstation screens and on the wall
 * map (printed place names, the marker circle and its "520 mi"). The mail tests and the speed of light
 * are lines and a ring of light running over the wall map, as additive geometry.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
import {MAP,city,toward,radius,onCircle,prepare,drawMap,CIRCLE_START,RADIUS_MILES} from './map.js';

// Beat lengths in seconds, estimated from the script; the player fits them to the recorded voice.
const cuts=[
  ['call',4.4],['claim',4.6],['latte',3.8],['serious',2.8],['map',3.8],['radius',3.8],
  ['test',4.2],['near',2.9],['far',3.2],['patch',3.8],['old',4.4],['settings',3.0],
  ['zero',3.6],['wait',4.2],['ms',3.4],['light',2.9],['miles',3.3],['time',3.4],['end',3.8],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const PI=Math.PI;

// Sets: the chairman's office at the origin, Trey's office (studio) at x = 100.
const TX=100;
const T=(x,z)=>[TX+x,z],T3=(x,y,z)=>[TX+x,y,z];
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(id,from,to=from,dt=0,extra={})=>({t:time[id]+dt,from,to,...extra});

// ---- The wall map: hung on the left wall of the chairman's office, facing +X.
const MAP_AT=[-2.585,1.42,-.15];
/** World point of a map position [u, v], `out` metres off the surface. */
const onMap=([u,v],out=.012)=>[MAP_AT[0]+out,MAP_AT[1]+(.5-v)*MAP.height,MAP_AT[2]-(u-.5)*MAP.width];
const CH=city('Chapel Hill');
const marks={
  chapel:CH,ny:city('New York'),dc:city('Washington'),boston:city('Boston'),memphis:city('Memphis'),
  princeton:city('Princeton'),richmond:city('Richmond'),atlanta:city('Atlanta'),providence:city('Providence'),
  // Where the lines to Boston and Memphis die: on the circle, 520 miles out.
  bostonEdge:toward('Boston',RADIUS_MILES),memphisEdge:toward('Memphis',RADIUS_MILES),
};
const GOOD='#3a9a48',BAD='#c03030';
const pins={
  chapel:{at:'chapel',color:'#e0c020'},
  ny:{at:'ny',color:GOOD},dc:{at:'dc',color:GOOD},princeton:{at:'princeton',color:GOOD},richmond:{at:'richmond',color:GOOD},atlanta:{at:'atlanta',color:GOOD},
  boston:{at:'boston',color:BAD},memphis:{at:'memphis',color:BAD},providence:{at:'providence',color:BAD},
};
const threads={
  ny:{from:'chapel',to:'ny',color:'#fff4c0'},dc:{from:'chapel',to:'dc',color:'#fff4c0'},
  boston:{from:'chapel',to:'bostonEdge',color:'#fff4c0'},memphis:{from:'chapel',to:'memphisEdge',color:'#fff4c0'},
};
// Close-ups of the map: the camera stands `d` metres off the wall, looking at a map position.
const mapView=(uv,d=1.1,fov=40,dy=0,dz=0)=>{const p=onMap(uv,0);return view([p[0]+d,p[1]+dy,p[2]+dz],p,fov);};
const MID=[(CH[0]+marks.ny[0])/2,(CH[1]+marks.ny[1])/2-.02];

// The marker draws the circle from the south, clockwise, over the beat `radius`.
const DRAW={t0:time.radius+.3,t1:time.radius+3.3};
const markerTrack=[];
for(let i=0;i<=30;i++){
  const f=i/30,a=CIRCLE_START-f*PI*2*1.03;
  markerTrack.push({t:DRAW.t0+f*(DRAW.t1-DRAW.t0),p:onMap(onCircle(a),.016),ry:PI/2,face:false});
}
// The marker is on the map at the start of the circle from the cut into the close-up.
markerTrack.unshift({t:time.radius,p:markerTrack[0].p,ry:PI/2,face:false,visible:true,cut:true});

// ---- Screens. Trey's workstation console: black on white. Short lines: the vertical close-ups crop
// the sides of the 4:3 glass.
const treyScreens={
  idle:{size:17,lines:[['stats%']]},
  test:{size:17,lines:[['stats% mail nyc'],['stats% mail dc'],['stats% mail boston'],['stats% mail memphis']]},
  banner:{size:17,lines:[['% telnet stats 25'],['220 stats Sendmail'],['  SMI-4.1 ready'],['']]},
  cf:{size:16,lines:[['# sendmail.cf (V8)'],['O Timeout.connect=1m'],['O Timeout.initial=5m'],['O Timeout.helo=5m']]},
  cf1:{size:16,lines:[['# sendmail.cf (V8)'],['O Timeout.connect=0','#b01818'],['O Timeout.initial=5m'],['O Timeout.helo=5m']]},
  cf2:{size:16,lines:[['# sendmail.cf (V8)'],['O Timeout.connect=0','#b01818'],['O Timeout.initial=0','#b01818'],['O Timeout.helo=5m']]},
  cf3:{size:16,lines:[['# sendmail.cf (V8)'],['O Timeout.connect=0','#b01818'],['O Timeout.initial=0','#b01818'],['O Timeout.helo=0','#b01818']]},
  units:{size:15,lines:[['% units'],['You have: 3 millilightseconds'],['You want: miles'],['        * 558.84719'],['        / 0.0017893979']]},
};
const serverScreens={
  console:{size:17,lines:[['stats console'],['#']]},
  patch:{size:17,lines:[['# ./install_patch'],['upgrading SunOS...'],['installing sendmail'],['done.']]},
};
const upTo=(screen,n)=>screen.lines.slice(0,n).reduce((sum,[text])=>sum+text.length+1,0);
const S=treyScreens;
// Trey's screen over his left shoulder, the whole glass in the frame.
const SCREEN={p:T3(.35,1.18,-.2),l:'tCrt.display',fov:44},SCREEN_IN={p:T3(.3,1.15,-.48),l:'tCrt.display',fov:42};

// ---- Light per shot: the chairman's office in the afternoon, Trey's office in the morning sun.
const DEPT={light:{preset:'late-afternoon'}},LAB={light:{preset:'office-morning'}};
const sets=[['call','dept'],['claim','lab'],['serious','dept'],['test','lab'],['near','dept'],['old','lab'],['wait','dept',1.6],['ms','lab'],['time','dept'],['end','lab']];
const looks=sets.map(([id,set,dt=0])=>({t:time[id]+dt,...(set==='dept'?DEPT:LAB)}));
// Inside beat `wait` the cut goes from Trey's screen to the department server.
const WAIT_CUT=time.wait+1.6;

const set=(at,state,dur=.001)=>({do:'set',at,state,dur});
const change=(id,state,dur,dt=0)=>set(time[id]+dt,state,dur);

// Times of things that happen.
const RING=[time.claim+.15,time.claim+2.2];
const PICKUP=time.claim+3.1;              // Trey lifts the handset
const SIP=time.latte+.3,SPIT=time.latte+1.5;
const DIAL=time.call+1.35;                // the chairman dials
const PIN_IN=[time.map+.9,time.map+1.8,time.map+2.7];
const NEAR={ny:time.near+.2,dc:time.near+.5},FAR={boston:time.far+.2,memphis:time.far+.45};
const ZERO=[time.zero+.5,time.zero+1.4,time.zero+2.3];
const PACKET=WAIT_CUT+.5;
const RING_GO=time.time+.25,RING_HIT=time.time+2.0;
// Handset and mug orientation against the head (rotation in the head's frame, see actorSocketFrame):
// the handset runs from the ear down towards the mouth with its cups to the head; the mug tips its rim
// to the lips.
const EAR_R=[2.61,0,-PI/2],EAR_L=[-.532,0,PI/2],SIP_TILT=[-.62,0,0];
const LIFT=time.call+.55;                 // the chairman lifts the handset
const TONES=[0,1,2,3,4,5,6].map(i=>DIAL+.15+i*.2);
const HANG=time.test+.05;                 // Trey hangs up and sets the mug down
const END_SIP=time.end+.6;
// The geostatistician stands close to the wall, the circle centre a little to her right.
const GEO_AT=[-2.2,-.34];
const BOTH={R:'mug.handle',L:'tHandset.grip'};

export default {
  id:'500-miles',title:'The 500-mile email',duration:clock,beats,prepare,
  sets:{dept:{location:'faculty-office',at:[0,0]},lab:{location:'studio',at:[TX,0]}},
  post:{bloomStrength:.3,bloomRadius:.45,bloomThreshold:.85,vignette:.3,grain:.025},
  looks,
  cast:{
    // The chairman: older, tweed jacket and tie.
    chair:{texturedSkin:true,appearance:{seed:'stats-chair',build:'regular',face:'lined',outfit:'jacket'},hair:'bald',skin:'#e6bf9e',hairColor:'#b8b0a4',top:'#7a6448',bottom:'#4a4238',style:{tie:'#6a2a24',shirt:'#ece6d6'}},
    // The geostatistician who drew the map.
    geo:{texturedSkin:true,appearance:{seed:'geostat',build:'lean',face:'tapered',outfit:'workshirt'},hair:'ponytail',skin:'#d9ae8c',hairColor:'#5a3422',top:'#4a6a8a',bottom:'#3a3a44'},
    // Trey, campus email admin, in his office in campus computing.
    trey:{texturedSkin:true,appearance:{seed:'trey-admin',build:'lean',face:'angular',outfit:'tee'},hair:'short',skin:'#ecc6a4',hairColor:'#6a4a2a',top:'#3e5a3a',bottom:'#3a4a66'},
    // The consultant who patched the server.
    consultant:{texturedSkin:true,appearance:{seed:'consultant',build:'regular',outfit:'jacket'},hair:'short',skin:'#e0b694',hairColor:'#2a2018',top:'#2a2e38',bottom:'#2a2e38',style:{tie:'#2a4a8a',shirt:'#f0f0ea'}},
  },
  // Order matters: supports come before what rests on them, holders before what they hold.
  props:{
    map:{kind:'wallMap',options:{drawMap,width:MAP.width,height:MAP.height,pixels:MAP.pixels,marks,pins,threads,ring:{at:'chapel',color:'#fff0b8'}}},
    marker:{kind:'marker',options:{forward:true}},
    dPhone:{kind:'deskPhone'},dHandset:{kind:'handset'},dCord:{kind:'cable',options:{radius:.0019,color:'#d8c2ae',sound:null,coil:{radius:.0052,pitch:.0065}}},
    sBox:{kind:'workstation'},sCrt:{kind:'crt',options:{housing:'sparc',style:'paper',screens:serverScreens}},sKeys:{kind:'keyboard',options:{model:'sparc'}},
    sJack:{kind:'wallJack'},sLine:{kind:'cable',options:{radius:.004,color:'#3a3a40',pulse:'#fff0b0',sound:null}},
    tBox:{kind:'workstation'},tCrt:{kind:'crt',options:{housing:'sparc',style:'paper',screens:treyScreens}},tKeys:{kind:'keyboard',options:{model:'sparc'}},
    tPhone:{kind:'deskPhone',options:{color:'#cfc6b4'}},tHandset:{kind:'handset',options:{color:'#cfc6b4'}},tCord:{kind:'cable',options:{radius:.0019,color:'#cfc6b4',sound:null,coil:{radius:.0052,pitch:.0065}}},
    mug:{kind:'mug',options:{color:'#f0ece2'}},spray:{kind:'spray',options:{color:'#b98a5e',speed:2.3}},
  },
  actions:{
    // ---- The chairman's office.
    map:[{do:'place',p:MAP_AT,ry:PI/2,set:{ink:0,ring:0,ringGlow:0,pin_chapel:1,pin_dc:1,pin_richmond:1,pin_atlanta:1,pin_princeton:1,pin_providence:1}},
      // map: the last pins go in.
      set(PIN_IN[0],{pin_ny:1},.12),set(PIN_IN[1],{pin_boston:1},.12),set(PIN_IN[2],{pin_memphis:1},.12),
      // radius: the circle is drawn.
      // The ink follows the marker step by step (one state key per marker key, so both run at the same pace).
      ...markerTrack.slice(2).map((k,i)=>set(markerTrack[i+1].t,{ink:(i+1)/30},k.t-markerTrack[i+1].t)),
      // near: two lines run out and arrive.
      set(NEAR.ny,{thread_ny:1},.9),set(NEAR.dc,{thread_dc:1},.6),
      // far: two lines run out and die on the circle.
      set(FAR.boston,{thread_boston:1},1.0),set(FAR.boston+1.1,{glow_boston:0},.6),
      set(FAR.memphis,{thread_memphis:1},1.0),set(FAR.memphis+1.1,{glow_memphis:0},.6),
      change('patch',{thread_ny:0,thread_dc:0,thread_boston:0,thread_memphis:0,glow_boston:1,glow_memphis:1}),
      // time: light spreads from the campus and stops on the circle; the far lines die against it again.
      set(RING_GO-.05,{ring:0,ringGlow:1}),set(RING_GO,{ring:radius(RADIUS_MILES)},RING_HIT-RING_GO),
      set(RING_GO+.3,{thread_boston:1,thread_memphis:1},RING_HIT-RING_GO-.3),
      set(RING_HIT+.3,{glow_boston:0,glow_memphis:0},.5),
    ],
    marker:[{do:'hide'},{at:time.test,do:'hide'}],
    // The geostatistician pushes the last pins in with her fingertips, then draws the circle. Her hand
    // follows the marker round; she keeps it on the map until the cut.
    geo:[{do:'place',p:GEO_AT,ry:-PI/2,pose:'stand'},
      // New York and Boston lie to her left, Memphis to her right: each with the nearer hand.
      {at:PIN_IN[0]-.6,do:'reach',L:'map.nyNear',blend:.3},{at:PIN_IN[0]-.25,do:'reach',L:'map.nyPin',blend:.25},
      {at:PIN_IN[1]-.6,do:'reach',L:'map.bostonNear',blend:.25},{at:PIN_IN[1]-.25,do:'reach',L:'map.bostonPin',blend:.25},
      {at:PIN_IN[1]+.2,do:'reach',L:'map.bostonNear',blend:.2},{at:PIN_IN[1]+.45,do:'reach',blend:.35},
      {at:PIN_IN[2]-.6,do:'reach',R:'map.memphisNear',blend:.3},{at:PIN_IN[2]-.25,do:'reach',R:'map.memphisPin',blend:.25},
      {at:PIN_IN[2]+.2,do:'reach',R:'map.memphisNear',blend:.2},
      {at:PIN_IN[2]+.35,do:'reach',blend:.4},
      {at:time.radius,do:'reach',R:'marker.grip',blend:.001},
      {at:time.test,do:'hide'}],
    // The chairman lifts the handset with his left hand to his left ear and dials with his right.
    dPhone:[{do:'place',p:[.19,-1.16],ry:PI}],
    dHandset:[{do:'attach',to:'dPhone',socket:'cradle',by:'grip'},
      {at:LIFT,do:'attach',to:'chair',socket:'earL',by:'ear',rotation:EAR_L,orient:true,travel:.6,arc:.03}],
    dCord:[{do:'set',state:{from:'dHandset.port',to:'dPhone.port',packet:0}}],
    chair:[{do:'place',seat:'faculty.chair',pose:'sit'},
      {at:LIFT-.55,do:'reach',L:'dHandset.over',blend:.3},{at:LIFT-.25,do:'reach',L:'dHandset.grip',blend:.2},
      {at:LIFT,do:'pose',pose:'sitPhoneL',reach:{L:'dHandset.grip'},blend:.6},
      {at:DIAL-.15,do:'reach',L:'dHandset.grip',R:'dPhone.keysUp',blend:.35},
      ...TONES.flatMap(t=>[{at:t-.05,do:'reach',L:'dHandset.grip',R:'dPhone.keys',blend:.05},{at:t+.05,do:'reach',L:'dHandset.grip',R:'dPhone.keysUp',blend:.08}]),
      {at:TONES.at(-1)+.3,do:'reach',L:'dHandset.grip',blend:.45}],
    // The department's mail server in the corner, and its line into the wall.
    sBox:[{do:'place',p:[2.34,.55],ry:-PI/2}],
    sCrt:[{do:'place',p:[2.37,.825,.55],ry:-PI/2,set:{screen:'console',typed:999}},
      change('patch',{screen:'patch',typed:0}),set(time.patch+.4,{typed:upTo(serverScreens.patch,4)},2.8),
      change('wait',{screen:'console',typed:999},.001,1.6)],
    sKeys:[{do:'place',p:[2.04,.55],ry:-PI/2}],
    sJack:[{do:'place',p:[2.598,.35,1.15],ry:-PI/2}],
    sLine:[{do:'set',state:{from:'sBox.port',to:'sJack.port',packet:0}},set(PACKET,{packet:1},.9),set(PACKET+.95,{packet:0})],
    consultant:[{do:'hide'},{at:time.patch,do:'place',seat:'faculty.server',pose:'sit'},{do:'type',on:'sKeys',blend:.001},{at:time.old,do:'hide'}],
    // ---- Trey's office.
    tBox:[{do:'place',p:T(0,-1.17),ry:0}],
    tCrt:[{do:'place',p:T3(0,.815,-.99),ry:0,set:{screen:'idle',typed:999}},
      change('test',{screen:'test',typed:0}),set(time.test+.3,{typed:upTo(S.test,4)},3.6),
      change('old',{screen:'banner',typed:0}),set(time.old+.2,{typed:upTo(S.banner,1)},.9),set(time.old+1.5,{typed:upTo(S.banner,3)},.3),
      change('settings',{screen:'cf',typed:999}),
      set(ZERO[0],{screen:'cf1'}),set(ZERO[1],{screen:'cf2'}),set(ZERO[2],{screen:'cf3'}),
      change('light',{screen:'units',typed:0}),set(time.light+.2,{typed:upTo(S.units,3)},2.4),
      change('miles',{typed:upTo(S.units,5)},.6,.3)],
    tKeys:[{do:'place',p:T(0,-.74),ry:0}],
    tPhone:[{do:'place',p:T(.5,-.82),ry:-.45,set:{ring:0}},set(RING[0],{ring:1}),set(RING[0]+2.0,{ring:0}),set(RING[1],{ring:1}),set(PICKUP,{ring:0})],
    // Trey answers with his left hand, the latte in his right; he hangs up when he turns to the keyboard.
    tHandset:[{do:'attach',to:'tPhone',socket:'cradle',by:'grip'},
      {at:PICKUP,do:'attach',to:'trey',socket:'earL',by:'ear',rotation:EAR_L,orient:true,travel:.6,arc:.03},
      {at:HANG,do:'attach',to:'tPhone',socket:'cradle',by:'grip',travel:.55,arc:.03}],
    tCord:[{do:'set',state:{from:'tHandset.port',to:'tPhone.port',packet:0}}],
    // The latte: held in front of him, to the mouth for a sip, jerked away when he chokes, set down on the
    // desk while he types, and back to the mouth at the end.
    mug:[{do:'attach',to:'trey',socket:'restR',by:'center',orient:true},
      {at:SIP,do:'attach',to:'trey',socket:'mouth',by:'lip',rotation:SIP_TILT,orient:true,travel:.5},
      {at:SPIT-.05,do:'attach',to:'trey',socket:'restR',by:'center',orient:true,travel:.22},
      {at:HANG,do:'place',p:T(-.48,-.76),ry:.4,travel:.55,arc:.04},
      {at:END_SIP,do:'attach',to:'trey',socket:'mouth',by:'lip',rotation:SIP_TILT,orient:true,travel:.6,arc:.03}],
    // The spit take comes out of his mouth as he chokes.
    spray:[{do:'attach',to:'trey',socket:'mouth',orient:true,rotation:[-.25,0,0]},{do:'set',state:{at:SPIT+.05}}],
    trey:[{do:'place',seat:'studio.chair',pose:'sit'},{do:'reach',R:'mug.handle',blend:.001},
      {at:RING[0]+.25,do:'look',at:'tPhone.top'},
      {at:PICKUP-.55,do:'reach',R:'mug.handle',L:'tHandset.over',blend:.3},{at:PICKUP-.25,do:'reach',R:'mug.handle',L:'tHandset.grip',blend:.2},
      {at:PICKUP,do:'pose',pose:'sitPhoneL',reach:BOTH,blend:.6},{at:PICKUP+.2,do:'look',at:null},
      // latte: a sip, then the claim lands mid-swallow.
      {at:SIP,do:'pose',pose:'sitPhoneSip',reach:BOTH,blend:.5},{at:SPIT-.05,do:'pose',pose:'sitPhoneChoke',reach:BOTH,blend:.15},{at:SPIT+1.3,do:'pose',pose:'sitPhoneL',reach:BOTH,blend:.5},
      // test: both hands put down what they hold, then go to the keys.
      {at:HANG+.65,do:'type',on:'tKeys',blend:.35},
      {at:time.old+1.6,do:'pose',pose:'sitLook',blend:.3},
      {at:time.settings,do:'type',on:'tKeys',blend:.3},
      {at:time.ms,do:'pose',pose:'sitThink',blend:.3},
      {at:time.light,do:'type',on:'tKeys',blend:.25},
      {at:time.miles+.6,do:'pose',pose:'sitShock',blend:.2},
      // end: the calm sip he did not get at the start.
      {at:time.end+.05,do:'pose',pose:'sit',reach:{R:'mug.handle'},blend:.45},
      {at:END_SIP,do:'pose',pose:'sitSip',reach:{R:'mug.handle'},blend:.6}],
  },
  tracks:{marker:markerTrack},
  // Sound: the chairman's office has an afternoon room tone and a wall clock; Trey's office the fans of
  // the workstations. Every device and action has its own sound; the map's light has designed sounds.
  ambience:{
    dept:{beds:[{sound:'amb-campus-hvac',gain:.5},{sound:'clock-tick',gain:.18}],extras:[]},
    lab:{beds:[{sound:'amb-workstation-fans',gain:.4},{sound:'amb-campus-hvac',gain:.25}],extras:[]},
  },
  sounds:[
    // call: the handset off the cradle, seven digits.
    {t:LIFT-.05,sound:'handset-pickup',at:'dPhone',gain:.7},
    ...TONES.map((t,i)=>({t,sound:'dtmf-dial',variant:i/7+.01,at:'dPhone',gain:.5})),
    // claim: Trey's phone rings twice, he lifts the handset.
    {t:RING[0],sound:'phone-ring',variant:.01,at:'tPhone',gain:.8},{t:RING[1],sound:'phone-ring',variant:.34,at:'tPhone',gain:.8},
    {t:PICKUP-.05,sound:'handset-pickup',at:'tPhone',gain:.8},
    // latte: a sip, the spit take, a cough.
    {t:SIP+.45,sound:'coffee-sip',at:'trey',gain:.8},{t:SPIT,sound:'spit-take',at:'trey',gain:.7},{t:SPIT+.9,sound:'cough-choke',at:'trey',gain:.6},
    // map: pins pushed in.
    ...PIN_IN.map(t=>({t:t+.04,sound:'thumbtack',at:'map',gain:.7})),
    // radius: the marker goes round.
    {t:DRAW.t0,sound:'marker-stroke',variant:.01,at:'map',gain:.8},{t:DRAW.t0+1.15,sound:'marker-stroke',variant:.34,at:'map',gain:.8},{t:DRAW.t0+1.85,sound:'marker-stroke',variant:.01,at:'map',gain:.7},
    // test: back in Trey's office.
    {t:time.test-.12,sound:'whoosh-cut',gain:.35},{t:HANG+.5,sound:'handset-hangup',at:'tPhone',gain:.6},{t:HANG+.55,sound:'mug-down',at:'mug',gain:.5},
    // near: two lines run out and arrive.
    {t:time.near-.1,sound:'whoosh-cut',gain:.3},
    {t:NEAR.ny,sound:'light-zing',at:'map',gain:.6},{t:NEAR.ny+.9,sound:'delivered-ding',at:'map',gain:.5},
    {t:NEAR.dc,sound:'light-zing',at:'map',gain:.45},{t:NEAR.dc+.62,sound:'delivered-ding',at:'map',gain:.4},
    // far: two lines that choke on the circle.
    {t:FAR.boston,sound:'light-fizzle',at:'map',gain:.6},{t:FAR.memphis,sound:'light-fizzle',at:'map',gain:.5},
    // patch: the consultant at the server.
    {t:time.patch-.1,sound:'whoosh-cut',gain:.35},
    // old: the banner.
    {t:time.old+1.5,sound:'value-tick',gain:.4},
    // zero: each value flips to zero.
    ...ZERO.map(t=>({t,sound:'value-tick',gain:.5})),
    // wait: the server sends out down the wire; nothing comes back but the clock.
    {t:WAIT_CUT-.1,sound:'whoosh-cut',gain:.3},{t:PACKET,sound:'packet-out',at:'sBox',gain:.6},
    // miles: the answer lands.
    {t:time.miles+.35,sound:'sub-hit',gain:.55},
    // time: the riser, the ring of light spreads and stops on the circle.
    {t:RING_GO-1.0,sound:'riser-light',gain:.4},{t:RING_GO,sound:'ring-sweep',gain:.5},{t:RING_HIT,sound:'sub-hit',gain:.4},
    {t:RING_HIT+.3,sound:'light-fizzle',at:'map',gain:.35},
    // end: the calm sip.
    {t:END_SIP+.55,sound:'coffee-sip',at:'trey',gain:.8},
  ],
  camera:[
    // call: the chairman behind his desk, the phone, the map on the wall behind.
    shot('call',view([1.25,1.35,.9],[.2,1.0,-1.5],46),view([.85,1.3,.05],[.3,1.05,-1.5],40)),
    // claim: Trey's phone rings next to his latte; he picks it up.
    shot('claim',view(T3(.95,1.05,-.25),T3(.55,.82,-.9),42),view(T3(.9,1.05,-.3),T3(.52,.84,-.9),40)),
    shot('claim',view(T3(.55,1.3,-1.45),T3(0,1.1,-.3),44),view(T3(.5,1.3,-1.4),T3(0,1.12,-.3),42),2.6),
    // latte: on Trey's face as he sips and chokes.
    shot('latte',view(T3(.05,1.46,-1.62),T3(0,1.2,-.35),40),view(T3(.05,1.44,-1.55),T3(0,1.19,-.35),38)),
    // serious: the chairman on the phone, the map behind him.
    shot('serious',view([.95,1.3,.3],[-.1,1.15,-1.5],40),view([.85,1.28,.15],[-.05,1.15,-1.5],38)),
    // map: over the geostatistician's shoulder onto the map as the last pins go in.
    shot('map',view([-1.5,1.65,-1.45],[-2.56,1.5,-.3],50),view([-1.6,1.62,-1.3],[-2.56,1.5,-.25],48)),
    // radius: close on the marker going round, then the whole circle.
    {t:time.radius,from:view([-1.72,1.42,.75],onMap(onCircle(-PI*.8)),46),to:view([-1.78,1.5,.62],onMap(onCircle(PI*.75)),48)},
    shot('radius',mapView(CH,1.75,52,0,.05),mapView(CH,1.85,52,0,.05),2.4),
    // test: Trey hangs up and types.
    shot('test',view(T3(.6,1.35,.3),T3(0,1.0,-1.0),44),view(T3(.5,1.3,.15),T3(0,1.0,-1.0),42)),
    shot('test',SCREEN,SCREEN,1.6),
    // near: the lines to New York and Washington.
    shot('near',mapView(MID,.95,50,0,.04),mapView(MID,.84,48,0,.04)),
    // far: Boston and Memphis die on the circle.
    shot('far',mapView(CH,1.42,52,0,.04),mapView(CH,1.34,52,0,.04)),
    // patch: the consultant at the department's server.
    shot('patch',view([1.15,1.35,1.7],[2.3,1.0,.5],44),view([1.25,1.3,1.5],[2.3,1.0,.5],42)),
    shot('patch',view([2.0,1.22,1.08],'sCrt.display',44),view([2.03,1.2,1.03],'sCrt.display',42),1.7),
    // old: Trey's screen, the banner.
    shot('old',SCREEN,SCREEN_IN),
    shot('old',view(T3(.62,1.3,-1.35),T3(0,1.12,-.32),48),view(T3(.58,1.29,-1.3),T3(0,1.12,-.32),46),1.6),
    // settings and zero: the config on the screen, the values flip to zero.
    shot('settings',SCREEN,SCREEN),
    shot('zero',SCREEN_IN,SCREEN_IN),
    // wait: the connect line, then the server sending down its wire into the wall.
    shot('wait',SCREEN_IN,SCREEN_IN),
    {t:WAIT_CUT,from:view([1.75,1.05,1.65],[2.45,.6,.95],50),to:view([1.85,.95,1.6],[2.5,.5,1.05],46)},
    // ms: Trey leans back and thinks.
    shot('ms',view(T3(.62,1.3,-1.35),T3(0,1.12,-.32),48),view(T3(.56,1.28,-1.28),T3(0,1.12,-.32),44)),
    // light and miles: units on the screen.
    shot('light',SCREEN,SCREEN),
    shot('miles',SCREEN,SCREEN_IN),
    // time: light spreads over the map from the campus and stops on the circle.
    shot('time',mapView(CH,1.48,54,0,.04),mapView(CH,1.38,54,0,.04)),
    // end: Trey, a calm sip.
    shot('end',view(T3(.6,1.33,-1.32),T3(0,1.12,-.35),44),view(T3(.52,1.32,-1.22),T3(0,1.12,-.35),40)),
  ],
};
