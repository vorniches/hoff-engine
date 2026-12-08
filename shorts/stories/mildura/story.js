/**
 * Short: Apple Maps sends drivers bound for Mildura into Murray-Sunset National Park, and Victoria Police
 * warn against using it (December 2012).
 *
 * Sets, all in the Victorian mallee (location `outback`) except the station:
 * - `highway` at x = 0: the Calder Highway, a rest area, the guide sign and the sand track leaving left.
 * - `track` at x = 3000: the sand track through the scrub, the park's entrance sign, a phone mast behind.
 * - `lake` at x = 6000: the end of the track at a salt lake, where the car is bogged.
 * - `station` at x = 9000: the police station in Mildura (police-office), the district map on its wall.
 *
 * Staging rule: show, don't label. Words exist only on the road signs, the phone's screen, the street
 * directory, the road map and the printed district map.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
import {MAP,uv,drawMap,councilPath,TOWN,CENTRE,drawPhone,drawGuide,draw4wd,drawPark,drawDirectory,drawRoadMap} from './art.js';

const PI=Math.PI;
// Beat lengths in seconds, estimated from the script; the player fits them to the recorded voice.
const cuts=[['warning',8.0],['apple',7.0],['turn',8.4],['sand',7.2],['park',6.8],['heat',6.6],['night',7.4],['walk',6.8],['twice',8.6],['centre',6.6],['police',6.2],['end',6.4]];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;

const HW=0,TR=3000,LK=6000,ST=9000;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(id,from,to=from,dt=0)=>({t:at(id,dt),from,to});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

/* ---------------- Cars ---------------- */

// A car's heading: ry 0 drives towards +X.
const heading=(dx,dz)=>Math.atan2(-dz,dx);
/**
 * Keys for a car driving through `points` ([x, z]) from `t0`, its speed going from `v0` to `v1` (m/s)
 * along the way. The path is a smooth curve through the points; the heading follows its tangent.
 * The first key is a cut, so the car appears there.
 */
function drivePath(t0,points,v0,v1=v0,{step=.2,y=null,until=Infinity}={}){
 const pts=[];
 for(let i=0;i<points.length-1;i++){
  const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
  for(let k=0;k<12;k++){
   const u=k/12,u2=u*u,u3=u2*u;
   pts.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*u+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*u2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*u3)));
  }
 }
 pts.push(points.at(-1));
 const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const L=len.at(-1),keys=[];
 const pointAt=s=>{let i=1;while(i<pts.length-1&&len[i]<s)i++;const f=(s-len[i-1])/(len[i]-len[i-1]||1);
  return {p:[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f],ry:heading(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])};};
 let s=0,t=t0,last=0,lastT=t0;
 while(s<L){
  const {p,ry}=pointAt(s);
  keys.push({t,p:y===null?p:[p[0],y,p[1]],ry,face:false,...(keys.length?{}:{cut:true,visible:true})});
  last=s;lastT=t;s+=(v0+(v1-v0)*s/L)*step;t+=step;
 }
 const end=pointAt(L);keys.push({t:lastT+(L-last)/Math.max(v1,.1),p:y===null?end.p:[end.p[0],y,end.p[1]],ry:end.ry,face:false});
 const kept=keys.filter(k=>k.t<until-1e-6);
 return {keys:kept,end:kept.at(-1).t};
}
const hold=(t,p,ry,extra={})=>({t,p,ry,face:false,cut:true,visible:true,...extra});

// Where the car is bogged at the salt lake (sunk a little into the sand).
const BOG=[LK-1,-.09,1],BOG_RY=.05;
// The highway: the car comes up the left lane (z = -1.75) heading +X and turns left into the track.
const LANE=-1.75;
const TURN_PATH=[[-31,LANE],[0,LANE],[20,LANE],[30,LANE],[36,-2.6],[38.6,-6],[38.4,-11],[37,-20],[36,-30],[30,-60],[20,-90]];
const turn=drivePath(at('turn'),TURN_PATH,15,7,{until:at('sand')});
const SAND1=drivePath(at('sand'),[[TR-125,3.4],[TR-100,4],[TR-80,3.6],[TR-66,3.0]],15,9,{until:at('sand',3.8)});
const SAND2=drivePath(at('sand',3.8),[[TR-72,3.25],[TR-60,2.6],[TR-50,2.0]],7,2.2,{until:at('park')});
const PARK=drivePath(at('park'),[[TR-32,1.4],[TR-12,.6],[TR,0],[TR+30,-2],[TR+60,-4],[TR+90,-6]],12,13,{until:at('heat')});
// The end: the patrol car leads the sedan out of the track, left onto the highway, into the sunset.
const OUT=[[36.5,-24],[37.8,-14],[38.6,-7],[40,-3.6],[45,-1.9],[60,LANE],[120,LANE],[200,LANE]];
// Place both cars at the cut, with the sedan farther back on the same road.
const leadOut=drivePath(at('end'),OUT,7,15);
const followOut=drivePath(at('end'),[[35.2,-34],...OUT],7,15);

// The tow: the patrol car, turned round, drives off and pulls the sedan backwards out of the sand.
const TOW={t0:at('police',.7),t1:at('police',3.2)};
const TROOPY_TOW=[LK-11.6,1.0];

/* ---------------- The station ---------------- */

// The district map hangs on the left wall of the station's office (x = -2.2), facing +X.
const MAP_AT=[ST-2.185,1.47,-.55];
const onMap=([u,v],out=.012)=>[MAP_AT[0]+out,MAP_AT[1]+(.5-v)*MAP.height,MAP_AT[2]-(u-.5)*MAP.width];
const marks={town:uv(TOWN),centre:uv(CENTRE)};
const pins={town:{at:'town',color:'#2a5ad0'},centre:{at:'centre',color:'#d02a1a'}};
const mapView=(u,d=1.1,fov=40,dy=0,dz=0)=>{const p=onMap(u,0);return view([p[0]+d,p[1]+dy,p[2]+dz],p,fov);};
// The inspector traces the council line with a highlighter over beat `twice`.
const TRACE={t0:at('twice',3.0),t1:at('twice',7.9)},N=36;
const path=councilPath(N);
const markerTrack=path.map((p,i)=>({t:TRACE.t0+i/N*(TRACE.t1-TRACE.t0),p:onMap(p,.016),ry:PI/2,face:false}));
markerTrack.unshift({t:at('twice'),p:onMap(path[0],.016),ry:PI/2,face:false,visible:true,cut:true});
const PIN_TOWN=at('twice',1.3),PIN_CENTRE=at('centre',1.2);
const INSPECTOR_AT=[ST-1.74,-.48];

/* ---------------- Light ---------------- */

const LOOK=preset=>({light:{preset}});
const looks=[
 {t:0,...LOOK('outback-noon')},{t:at('apple'),...LOOK('outback-morning')},{t:at('sand'),...LOOK('outback-noon')},
 {t:at('night'),...LOOK('outback-sunset')},{t:at('night',4.0),...LOOK('outback-night')},{t:at('walk'),...LOOK('outback-morning')},
 {t:at('twice'),...LOOK('office-morning')},{t:at('centre',3.0),...LOOK('outback-noon')},{t:at('end'),...LOOK('outback-sunset')},
];

/* ---------------- Times of things that happen ---------------- */

const TOSS=at('apple',2.7);                   // the street directory goes into the bin
const STUCK_CUT=at('heat',3.6);               // to the phone in his hand
const SIP=at('night',1.0),EMPTY=at('night',2.8);
const NIGHT=at('night',4.0);
const CALL=at('walk',4.4);                    // the phone goes to his ear
const HAND_OVER=at('police',4.3);
const WARN_CUT=at('warning',4.4),POLICE_CUT=at('police',3.4);
const APPLE_AT=[-67.45,-11.95],APPLE_RY=2.25,HEAT_AT=[LK+5.6,.2],HEAT_RY=2.36;

export default {
 id:'mildura',title:'Apple Maps and Mildura',duration:clock,beats,
 sets:{
  highway:{location:'outback',at:[HW,0],options:{seed:3,roads:[{kind:'highway',points:[[-600,0],[600,0]]},{kind:'track',points:[[40,-3.6],[38.6,-7],[37.8,-14],[36,-30],[30,-60],[20,-90],[10,-300]]}],
   restArea:{x:-70,z:-9},clear:[[20,-6.5,3],[44.5,-8.5,2.5],[32,5.5,4]]}},
  track:{location:'outback',at:[TR,0],options:{seed:5,roads:[{kind:'sand',points:[[-400,0],[-125,3.4],[-100,4],[-60,2.6],[-30,1.4],[0,0],[60,-4],[120,-8],[400,0]]}],clear:[[5,-4.5,3]]}},
  lake:{location:'outback',at:[LK,0],options:{seed:7,lake:{x:30,z:-75,rx:170,rz:62},roads:[{kind:'sand',points:[[-300,20],[-60,4],[-20,2],[2,.8]]}],clear:[[-6,3,9],[-14,3.5,7],[-24,4,7]]}},
  station:{location:'police-office',at:[ST,0],options:{view:'view-office-park'}},
 },
 post:{bloomStrength:.25,bloomRadius:.4,bloomThreshold:.85,vignette:.3,grain:.025},
 looks,
 cast:{
  // The driver: a man in his forties on his way to Mildura, a faded polo shirt, jeans and a cap.
  driver:{texturedSkin:true,appearance:{seed:'mildura-driver',build:'regular',face:'lined',outfit:'tee'},hair:'short',skin:'#d9a07c',hairColor:'#5a4030',top:'#a84a3a',bottom:'#3a4a66',style:{cap:'#2a3a5a'}},
  // A constable of Victoria Police in the navy uniform.
  constable:{texturedSkin:true,appearance:{seed:'vic-constable',build:'lean',face:'angular',outfit:'workshirt'},hair:'short',skin:'#e0b490',hairColor:'#3a2a20',top:'#34466e',bottom:'#262f48',style:{cap:'#1e2638',belt:'#111317',badge:'#d4b25c'}},
  // The inspector at the Mildura station.
  inspector:{texturedSkin:true,appearance:{seed:'vic-inspector',build:'regular',face:'lined',outfit:'workshirt'},hair:'short',skin:'#e6bf9e',hairColor:'#a8a49c',top:'#34466e',bottom:'#262f48',style:{belt:'#111317',badge:'#d4b25c'}},
 },
 props:{
  camry:{kind:'car',options:{model:'camry',color:'#e8e6e0',plate:'SXK 482',plateStyle:'victoria',sounds:null}},
  troopy:{kind:'car',options:{model:'troopy',color:'#f0efea',plate:'48812',plateStyle:'victoria',lightbar:true,livery:{text:'POLICE'},sounds:null}},
  trail:{kind:'dust',options:{count:60,life:2.6,size:.9,grow:1.6,velocity:[-12,1.4,0],spread:[2,1.2,1.4],gravity:-.3,opacity:.7}},
  troopyTrail:{kind:'dust',options:{count:60,life:2.6,size:1.0,grow:1.6,velocity:[-12,1.4,0],spread:[2,1.2,1.4],gravity:-.3,opacity:.7}},
  roost:{kind:'dust',options:{count:44,life:1.4,size:.35,grow:1.1,velocity:[-4.5,2.6,.8],spread:[1.2,1.2,.6],gravity:-2.2,color:'#c49a7a',opacity:.85}},
  guide:{kind:'roadSign',options:{drawFace:drawGuide,width:2.6,panelHeight:1.3,height:1.3}},
  sign4wd:{kind:'roadSign',options:{drawFace:draw4wd,width:.8,panelHeight:.6,height:1.1}},
  parkSign:{kind:'roadSign',options:{drawFace:drawPark,width:3.0,panelHeight:1.0,height:.9}},
  mastA:{kind:'phoneMast',options:{height:45}},mastB:{kind:'phoneMast',options:{height:42}},mastC:{kind:'phoneMast',options:{height:42}},
  phone:{kind:'smartphone',options:{drawScreen:drawPhone}},
  directory:{kind:'streetDirectory',options:{drawCover:drawDirectory}},
  roadMap:{kind:'roadMap',options:{drawMap:drawRoadMap}},
  bottle:{kind:'waterBottle'},
  stars:{kind:'stars'},
  strap:{kind:'cable',options:{radius:.018,color:'#e0a020',sound:null,slack:.15}},
  map:{kind:'wallMap',options:{drawMap,width:MAP.width,height:MAP.height,pixels:MAP.pixels,marks,pins,frame:'#3a3a3a'}},
  marker:{kind:'marker',options:{forward:true}},
 },
 actions:{
  // ---- Fixed things in the sets.
  guide:[{do:'place',p:[20,-6.5],ry:-PI/2}],
  sign4wd:[{do:'place',p:[44.5,-8.5],ry:0}],
  parkSign:[{do:'place',p:[TR+5,-4.6],ry:-PI/2}],
  mastA:[{do:'place',p:[-160,-70],ry:0,set:{lamp:1}}],
  mastB:[{do:'place',p:[TR-250,-26],ry:0,set:{lamp:1}}],
  mastC:[{do:'place',p:[LK-260,30],ry:.4,set:{lamp:1}}],
  stars:[{do:'place',p:[LK,0,0],set:{on:0}},set(NIGHT,{on:1}),set(at('walk'),{on:0})],
  // ---- The sedan.
  camry:[{do:'place',p:BOG,ry:BOG_RY,set:{wheelSpin:0}},
   // warning: the front wheels spin in the sand until the police arrive.
   set(at('warning',.2),{wheelSpin:44},3.9),
   // apple: parked at the rest area.
   {at:at('apple'),do:'place',p:[-75.5,-6.8],ry:0},
  ],
  roost:[{do:'attach',to:'camry',offset:[1.0,.25,.95]},{do:'set',state:{on:1}},set(at('warning',4.1),{on:0},.4),
   set(at('sand',4.4),{on:.8},.4),set(at('sand',6.8),{on:0},.3)],
  trail:[{do:'attach',to:'camry',offset:[-2.6,.3,0]},{do:'set',state:{on:0}},
   set(at('turn',4.6),{on:1},.8),set(at('sand'),{on:1}),set(at('heat'),{on:0}),set(at('end',.2),{on:1}),set(at('end',3.0),{on:0},1.0)],
  // ---- The patrol car.
  troopy:[{do:'place',p:[LK-90,5.6],ry:0,set:{siren:1}},
   {at:at('warning',1.1),do:'drive',from:[LK-80,5.2],to:[LK-11.2,1.4],ry:-.06,dur:3.2,ease:'out'},
   {at:at('apple'),do:'hide'},
   {at:at('police'),do:'place',p:TROOPY_TOW,ry:PI,set:{siren:0}},
   {at:TOW.t0,do:'drive',from:TROOPY_TOW,to:[TROOPY_TOW[0]-4.5,TROOPY_TOW[1]],ry:PI,dur:TOW.t1-TOW.t0,ease:'inOut'},
  ],
  troopyTrail:[{do:'attach',to:'troopy',offset:[-3.0,.3,0]},{do:'set',state:{on:0}},set(at('warning',1.1),{on:1},.3),set(at('warning',4.3),{on:0},1.0),
   set(at('end',.2),{on:1}),set(at('end',2.4),{on:0},1.0)],
  strap:[{do:'hide'},{at:at('police'),do:'show'},{do:'set',state:{from:'troopy.plateRear',to:'camry.plateRear',slack:.3}},
   set(TOW.t0-.2,{slack:.012},.5),
   // Unhooked before the cars leave for the highway set: a strap between two sets would be kilometres long.
   {at:at('end',-.05),do:'hide'},set(at('end',-.05),{from:'camry.plateRear',to:'camry.plateRear'})],
  // ---- The driver.
  driver:[{do:'hide'},{at:WARN_CUT,do:'place',p:[LK-.6,2.5],ry:-PI/2,pose:'stand'},
   {at:at('warning',6.3),do:'pose',pose:'shrug',blend:.4},
   // apple: from the car to the bin with the street directory; he drops it in and looks at his phone.
   {at:at('apple'),do:'place',p:[-70.2,-10.0],ry:2.2,pose:'stand'},
   {do:'walk',to:APPLE_AT,speed:1.25},{do:'turn',ry:APPLE_RY},
   {at:TOSS-.5,do:'reach',R:'directory.grip',blend:.3},{at:TOSS+.25,do:'reach',blend:.4},
   {at:at('apple',3.6),do:'place',p:[-75.4,-7.92],ry:0,pose:'stand'},{do:'look',at:'phone.screen'},
   {at:at('apple',4.2),do:'reach',R:'phone.tapUp',blend:.35},{at:at('apple',4.7),do:'reach',R:'phone.tap',blend:.15},{at:at('apple',5.0),do:'reach',R:'phone.tapUp',blend:.2},
   {at:at('turn'),do:'hide'},
   // heat: out of the car, the phone held up high, then down to look at it.
   {at:at('heat'),do:'place',p:[LK+4.1,1.7],ry:2.4,pose:'phoneUp'},
   {do:'walk',to:HEAT_AT,speed:.8,pose:'phoneUpWalk'},{do:'turn',ry:HEAT_RY},{do:'pose',pose:'phoneUp',blend:.4},
   {at:STUCK_CUT,do:'place',p:[LK+1.15,2.35],ry:PI,pose:'lookDown'},{do:'look',at:'phone.screen'},
   // night: against the front wheel in the last of the sun, the last of the water.
   {at:at('night'),do:'place',p:[LK+.42,2.28],ry:0,pose:'sitGround'},{do:'look',at:null},
   {at:SIP-.4,do:'reach',R:'bottle.grip',blend:.35},{at:SIP,do:'pose',pose:'sitGroundSip',reach:{R:'bottle.grip'},blend:.5},
   {at:EMPTY,do:'pose',pose:'sitGround',reach:{R:'bottle.grip'},blend:.5},{at:EMPTY+.9,do:'reach',blend:.5},
   // walk: next morning along the track towards the far mast, the phone up; it finds a signal, he calls.
   {at:at('walk'),do:'place',p:[LK-7.5,3.3],ry:-PI/2,pose:'phoneUpWalk'},
   {do:'walk',to:[LK-12.9,3.5],speed:1.15,pose:'phoneUpWalk'},{do:'pose',pose:'phoneUp',blend:.3},
   {at:CALL,do:'pose',pose:'phone',reach:{R:'phone.grip'},blend:.5},
   {at:at('twice'),do:'hide'},
   // police: the patrol car tows his car out; the constable hands him a paper map.
   {at:at('police'),do:'place',p:[LK-4.2,-2.3],ry:-.3,pose:'armsCrossed'},
   {at:POLICE_CUT,do:'place',p:[LK-5.05,3.0],ry:-PI/2,pose:'stand'},
   {at:HAND_OVER-.3,do:'pose',pose:'give',reach:{R:'roadMap.grip'},blend:.4},{at:HAND_OVER+.8,do:'pose',pose:'stand',reach:{R:'roadMap.grip'},blend:.5},
   {at:at('end'),do:'hide'},
  ],
  phone:[{do:'hide'},
   // On the roof, at its edge on his side (offset in the car's frame).
   {at:at('apple',3.6),do:'attach',to:'camry',offset:[-.05,1.54,-.5],by:'center',rotation:[0,PI,0],visible:true},{do:'set',state:{screen:'route'}},
   {at:at('turn'),do:'hide'},
   {at:at('heat'),do:'attach',to:'driver',socket:'handR',by:'grip',visible:true},{do:'set',state:{screen:'lost'}},
   // On the short sloping bonnet, in front of the windscreen (offset in the car's frame).
   {at:STUCK_CUT,do:'attach',to:'camry',offset:[2.12,1.118,.4],by:'center',rotation:[0,0,-.37]},set(STUCK_CUT,{glow:.3}),set(at('night'),{glow:.85}),
   {at:at('night'),do:'hide'},
   {at:at('walk'),do:'attach',to:'driver',socket:'handR',by:'grip',visible:true},{do:'set',state:{screen:'lost'}},
   {at:CALL,do:'attach',to:'driver',socket:'earR',by:'ear',rotation:[PI/2,0,-PI/2],orient:true,travel:.6,arc:.05},set(CALL,{screen:'call'}),
   {at:at('twice'),do:'hide'},
  ],
  directory:[{do:'hide'},
   {at:at('apple'),do:'attach',to:'driver',socket:'restR',by:'center',rotation:[PI/2,PI/2,0],orient:true,visible:true},
   {at:TOSS,do:'place',p:[-66.85,1.2,-12.35],ry:.6,travel:.32,arc:.18},
   {do:'move',to:[-66.8,.5,-12.4],ry:.9,dur:.22,arc:0},{at:at('turn'),do:'hide'},
  ],
  bottle:[{do:'hide'},
   {at:at('night'),do:'place',p:[LK+.86,2.62],ry:0,set:{fill:.3}},
   {at:SIP-.1,do:'attach',to:'driver',socket:'mouth',by:'mouth',rotation:[-2.2,0,0],orient:true,travel:.5,arc:.03},
   set(SIP+.4,{fill:0},1.4),
   {at:EMPTY,do:'attach',to:'driver',socket:'restR',by:'center',orient:true,travel:.45},
   {at:EMPTY+.85,do:'place',p:[LK+.86,2.62],ry:0,travel:.4},
   {at:at('walk'),do:'hide'},
  ],
  // ---- The constable.
  constable:[{do:'hide'},
   {at:WARN_CUT,do:'place',p:[LK-10.2,3.65],ry:PI/2,pose:'stand'},{do:'walk',to:[LK-2.0,3.0],speed:1.25},
   {at:at('apple'),do:'hide'},
   {at:at('police'),do:'place',p:[LK-7.2,-2.6],ry:.4,pose:'stand'},
   {at:POLICE_CUT,do:'place',p:[LK-6.15,3.0],ry:PI/2,pose:'give',reach:{R:'roadMap.grip'}},
   {at:HAND_OVER+.4,do:'pose',pose:'stand',blend:.5},
   {at:at('end'),do:'hide'},
  ],
  roadMap:[{do:'hide'},
   {at:POLICE_CUT,do:'attach',to:'constable',socket:'offerR',by:'grip',visible:true},
   {at:HAND_OVER,do:'attach',to:'driver',socket:'offerR',by:'grip',travel:.4},
   {at:at('end'),do:'hide'},
  ],
  // ---- The station.
  map:[{do:'place',p:MAP_AT,ry:PI/2,set:{ink:0,pin_town:0,pin_centre:0}},
   set(PIN_TOWN,{pin_town:1},.12),
   ...markerTrack.slice(2).map((k,i)=>set(markerTrack[i+1].t,{ink:(i+1)/N},k.t-markerTrack[i+1].t)),
   set(PIN_CENTRE,{pin_centre:1},.12)],
  marker:[{do:'hide'},{at:at('centre'),do:'hide'}],
  inspector:[{do:'place',p:INSPECTOR_AT,ry:-PI/2,pose:'stand'},
   {at:PIN_TOWN-.6,do:'reach',L:'map.townNear',blend:.3},{at:PIN_TOWN-.25,do:'reach',L:'map.townPin',blend:.25},
   {at:PIN_TOWN+.25,do:'reach',L:'map.townNear',blend:.25},{at:PIN_TOWN+.5,do:'reach',blend:.4},
   {at:at('twice'),do:'reach',R:'marker.grip',blend:.001},
   // The east side and the south of the council area lie to his left and low: he steps along the wall for them.
   {at:TRACE.t0+(TRACE.t1-TRACE.t0)*.34,do:'walk',to:[INSPECTOR_AT[0],INSPECTOR_AT[1]-.3],speed:.45},
   {at:TRACE.t0+(TRACE.t1-TRACE.t0)*.8,do:'walk',to:INSPECTOR_AT,speed:.45},{do:'turn',ry:-PI/2},
   {at:TRACE.t1+.2,do:'reach',blend:.5},
   {at:PIN_CENTRE-.6,do:'reach',L:'map.centreNear',blend:.3},{at:PIN_CENTRE-.25,do:'reach',L:'map.centrePin',blend:.25},
   {at:PIN_CENTRE+.3,do:'reach',L:'map.centreNear',blend:.25},{at:PIN_CENTRE+.6,do:'reach',blend:.45},
  ],
 },
 tracks:{
  marker:markerTrack,
  camry:[
   // turn: up the highway, past the sign, left into the track.
   ...turn.keys,
   // sand: on the sand track through the scrub, then wallowing in deep sand.
   ...SAND1.keys,...SAND2.keys,
   // park: past the park's sign.
   ...PARK.keys,
   // heat, night, walk, warning: bogged at the salt lake.
   hold(at('heat'),[BOG[0],BOG[1],BOG[2]],BOG_RY),
   // police: towed out backwards.
   hold(at('police'),[BOG[0],BOG[1],BOG[2]],BOG_RY),
   {t:TOW.t0+.35,p:[BOG[0],BOG[1],BOG[2]],ry:BOG_RY,face:false},
   {t:TOW.t1,p:[BOG[0]-4.2,.012,BOG[2]],ry:BOG_RY,face:false,ease:'inOut'},
   // end: following the patrol car out to the highway.
   ...followOut.keys,
  ],
  troopy:[...leadOut.keys],
 },
 // Sound: the mallee has its own beds for each time of day (cicadas at noon, birds at dawn and dusk,
 // night insects), the heat rings in the ears at the lake, the station hums with its air conditioner.
 // Every car, door, bottle and pin has its own sound; cuts through dust whoosh, the aerial rises.
 ambience:{
  highway:{beds:[{sound:'amb-mallee-morning',gain:.8,during:[[0,at('sand')]]},{sound:'amb-mallee-dusk',gain:.9,during:[[at('end'),clock]]}],extras:[]},
  track:{beds:[{sound:'amb-mallee-noon',gain:.7}],extras:[]},
  lake:{beds:[{sound:'amb-mallee-noon',gain:.8,during:[[0,at('night')],[at('centre'),at('end')]]},
   {sound:'heat-shimmer',gain:1,during:[[at('heat'),at('night')]]},{sound:'flies-buzz',gain:.5,during:[[at('heat'),at('night',2)]]},
   {sound:'amb-mallee-dusk',gain:.9,during:[[at('night'),NIGHT]]},{sound:'amb-mallee-night',gain:1,during:[[NIGHT,at('walk')]]},
   {sound:'amb-mallee-morning',gain:.9,during:[[at('walk'),at('twice')]]}],extras:[]},
  station:{beds:[{sound:'amb-station-aircon',gain:.6}],extras:[]},
 },
 sounds:[
  // warning: the bogged sedan revs, the patrol car comes up the track with its siren; a door.
  {t:at('warning',.15),sound:'sand-wheelspin',at:'camry',gain:.9},
  {t:at('warning',.6),sound:'raven-call',variant:.01,gain:.5},
  {t:at('warning',.9),sound:'troopy-pass',at:'troopy',gain:.9},{t:at('warning',1.1),sound:'siren-yelp',at:'troopy',gain:.8},
  {t:WARN_CUT-.15,sound:'whoosh-dust',gain:.4},{t:WARN_CUT+.15,sound:'car-door',variant:.01,at:'troopy',gain:.7},
  // apple: a magpie at the rest area; the directory goes into the drum.
  {t:at('apple',.3),sound:'magpie-call',variant:.01,gain:.45},{t:TOSS+.45,sound:'bin-drop',at:'directory',gain:.8},
  // turn: the sedan passes the sign and leaves the bitumen for the dirt.
  {t:at('turn',3.3)-5.31,sound:'sedan-pass',at:'camry',gain:.8},{t:at('turn',4.3),sound:'car-dirt-run',at:'camry',gain:.8},
  // sand: through the dust; the wheels start to dig in.
  {t:at('sand',-.15),sound:'whoosh-dust',gain:.45},{t:at('sand',4.2),sound:'sand-wheelspin',at:'camry',gain:.55},
  // park: up over the scrub.
  {t:at('park',1.4),sound:'riser-crane',gain:.5},{t:at('park',4.6),sound:'raven-call',variant:.21,gain:.4},
  // heat: the door, then nothing but heat and flies.
  {t:at('heat',.1),sound:'car-door',variant:.51,at:'camry',gain:.6},{t:at('heat',2.6),sound:'raven-call',variant:.41,gain:.35},
  // night: the last of the water.
  {t:SIP-.2,sound:'bottle-drink',variant:.51,at:'driver',gain:.8},
  // walk: dawn; the call goes through.
  {t:at('walk',.4),sound:'magpie-call',variant:.51,gain:.5},{t:CALL+.7,sound:'ringback-au',at:'phone',gain:.6},
  // twice: the town pinned, the council line traced.
  {t:at('twice',-.12),sound:'whoosh-dust',gain:.3},{t:PIN_TOWN+.04,sound:'thumbtack',at:'map',gain:.7},{t:TRACE.t0,sound:'highlighter-stroke',at:'map',gain:.8},
  // centre: the pin in the middle of nowhere, and down onto the car.
  {t:PIN_CENTRE+.04,sound:'thumbtack',at:'map',gain:.7},{t:PIN_CENTRE+.08,sound:'hit-pin',gain:.6},
  {t:at('centre',2.85),sound:'whoosh-dust',gain:.45},{t:at('centre',4.4),sound:'raven-call',variant:.81,gain:.4},
  // police: the Land Cruiser pulls, the strap snaps taut; the map.
  {t:TOW.t0-.3,sound:'troopy-pull',at:'troopy',gain:.9},{t:TOW.t0+.15,sound:'strap-taut',at:'strap',gain:.8},
  {t:HAND_OVER+.05,sound:'map-unfold',at:'roadMap',gain:.6},
  // end: out onto the highway and away.
  {t:at('end',1.6),sound:'troopy-pass',at:'troopy',gain:.7},{t:at('end',3.6)-5.31,sound:'sedan-pass',at:'camry',gain:.6},
 ],
 camera:[
  // warning: the sedan bogged at the salt lake, its wheels spinning; the police drive up behind.
  shot('warning',view([LK+7.5,1.0,8.6],[LK-4,1.0,.2],40),view([LK+6.8,1.05,7.8],[LK-5,1.1,.6],38)),
  // ... the constable walks up to the driver.
  shot('warning',view([LK-15.5,1.5,6.2],[LK-2,1.2,1.8],40),view([LK-14.6,1.5,6.0],[LK-2,1.2,1.8],38),4.4),
  // apple: the rest area in the morning; the street directory goes into the bin.
  shot('apple',view([-63.2,1.45,-17.2],[-69,1.0,-9.6],44),view([-63.8,1.4,-16.6],[-68.6,1.0,-10.4],40)),
  // ... the new maps on his phone.
  shot('apple',view([-75.52,1.98,-7.56],'phone.screen',36),view([-75.52,1.92,-7.52],'phone.screen',32),3.6),
  // turn: past the guide sign...
  shot('turn',view([3,1.4,6.5],[-28,1.3,-1.8],50),view([3,1.4,6.5],[34,1.6,-4],48)),
  // ... and left off the highway into the track.
  shot('turn',view([56,15,17],[37,0,-12],44),view([54,19,19],[31,0,-44],44),4.2),
  // sand: the car comes down the sand track, the mast behind it on the horizon.
  shot('sand',view([TR-90,.95,-3.6],[TR-122,2.8,3.4],40),view([TR-90,.95,-3.6],[TR-78,1.4,2.8],46)),
  // ... alongside as it wallows in deep sand.
  shot('sand',view([TR-71,1.15,8.6],[TR-68.5,.7,2.8],46),view([TR-57,1.15,8.2],[TR-55,.7,2.2],46),3.8),
  // park: past the park's sign, then up over the scrub that goes on to the horizon.
  shot('park',view([TR-3,1.1,-10.5],[TR+2,1.5,-2],48),view([TR-40,85,70],[TR+140,0,-80],50)),
  // heat: stopped at the salt lake; he holds the phone up for a signal.
  shot('heat',view([LK-6,1.2,11],[LK+3.4,1.3,-.6],46),view([LK-5,1.2,10.2],[LK+3.8,1.4,-.5],42)),
  // ... arrived.
  shot('heat',view([LK+1.17,1.5,1.55],'phone.screen',32),view([LK+1.17,1.45,1.53],'phone.screen',28),3.6),
  // night: the last of the water against the wheel, the sun going down behind the car.
  shot('night',view([LK+2.6,.75,6.6],[LK-.4,.8,1.4],40),view([LK+2.2,.72,6.0],[LK-.2,.75,1.6],38)),
  // ... night over the mallee.
  shot('night',view([LK+2.6,.5,6.8],[LK-.5,2.6,-2],60),view([LK+2.6,.5,6.8],[LK-1.2,6.5,-4],62),4.0),
  // walk: morning; he walks off down the track towards the far mast, the phone up.
  shot('walk',view([LK-2,1.5,3.5],[LK-40,4,3.2],32),view([LK-3.5,1.5,3.5],[LK-40,4,3.2],32)),
  // ... a bar of signal: the call.
  shot('walk',view([LK-16.6,1.55,5.4],[LK-12.9,1.45,3.5],40),view([LK-16.2,1.55,5.2],[LK-12.9,1.5,3.5],36),3.8),
  // twice: the inspector at the district map, pinning the town on the Murray...
  shot('twice',view([ST-1.05,1.75,-.15],[ST-2.18,1.7,-.7],46),view([ST-1.1,1.74,-.2],[ST-2.18,1.68,-.72],44)),
  // ... and tracing the council area round it.
  shot('twice',mapView([.5,.5],1.6,52,.1,1.15),mapView([.5,.5],1.5,52,.1,1.1),2.8),
  // centre: the second pin, in the exact middle: in the park, by a salt lake.
  shot('centre',mapView(uv(CENTRE),.75,46,.05,.62),mapView(uv(CENTRE),.6,42,.04,.5)),
  // ... and that is where the sedan is.
  shot('centre',view([LK+30,150,80],[LK-1,0,1],46),view([LK+8,26,16],[LK-1,0,1],46),3.0),
  // police: the patrol car tows the sedan out.
  shot('police',view([LK+4,1.6,12],[LK-6,.8,.5],46),view([LK+3.6,1.6,11.6],[LK-7.5,.8,.5],44)),
  // ... and the constable hands over a paper map.
  shot('police',view([LK-5.6,1.6,6.0],[LK-5.6,1.2,3.0],40),view([LK-5.6,1.55,5.6],[LK-5.6,1.2,3.0],36),3.4),
  // end: out of the track and away down the highway, into the sun.
  shot('end',view([29,2.4,6.5],[38,1.0,-12],50),view([29,2.2,6.5],[80,2,-2],46)),
 ],
};
