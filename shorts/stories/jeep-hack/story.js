/**
 * Short: two hackers take over a Jeep Cherokee on Interstate 64 in St. Louis from a couch ten miles away,
 * with Wired's Andy Greenberg at the wheel (July 2015), and Chrysler's fix arrives on a USB stick by mail.
 *
 * Sets, far apart because the highway set reaches 900 m:
 * - `highway` at x = 0: I-64 on its viaduct west of downtown (location `interstate`), east-bound.
 * - `lot` at x = 3000: an empty shopping-centre car park (South Bend, 2013), the same location with `lot`.
 * - `home` at x = 6000: Charlie Miller's living room in Ladue by day (`living-room`, a leather couch).
 * - `dock` at x = 9000: a mail-order shipping bay (`warehouse-dock`), envelopes going out.
 * - `street` at x = 12000: a suburban street with a curbside mailbox and a Jeep in the driveway (`bungalow`).
 *
 * Show, don't label: words appear only on the guide signs, the Jeep's screen and gauges and the plates.
 * People ride in cars on tracks that copy the car's own keys (see `ride`). Beat times live here; the
 * voice-over is in script.json, the staging and fact notes in script.md.
 */
import { INTERSTATE, deckY } from 'hoff-engine/story';
import { drawUconnect, prepare } from './screens.js';

const PI=Math.PI;
// Beat lengths in seconds, estimated from the script; the player fits them to the recorded voice.
const cuts=[['highway',7.6],['listen',5.8],['couch',9.2],['prius',10.6],['air',7.4],['blast',9.2],['wipers',8.2],['cut',10.4],['semi',7.6],['recall',10.0],['end',9.6]];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>+(time[id]+dt).toFixed(3);

const HW=0,LOT=3000,HOME=6000,DOCK=9000,ST=12000;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

/* ---------------- Riding ---------------- */

const LANE=INTERSTATE.lanes.east[1],FAST=INTERSTATE.lanes.east[0];
// Seated roots in a car's frame (x forward, z to the right): the seat cushion top plus the rig's seat
// drop minus the sitting pose's hip height, as a location seat anchor places them.
const SEAT_Y=.12-.5;
const CHEROKEE={driver:[-.35,.56,-.39],passenger:[-.35,.56,.39],rearL:[-1.3,.58,-.38],rearR:[-1.3,.58,.38]};
const PRIUS={driver:[-.42,.46,-.365],passenger:[-.42,.46,.365],rearL:[-1.3,.42,-.36],rearR:[-1.3,.42,.36]};

/**
 * A straight run along X from `x0` at `t0` to `t1`: speed `v(dt)` in m/s, the deck's height under the
 * car. Returns `pos(t)` and the car's keys every `step` (the first a cut).
 */
function run(t0,t1,x0,v,{z=LANE,step=.1,height=deckY}={}){
 const speed=typeof v==='function'?v:()=>v,dt=.01,xs=[x0];
 for(let s=0;s<t1-t0+step;s+=dt)xs.push(xs.at(-1)+speed(s)*dt);
 const pos=t=>{const i=Math.max(0,Math.min(xs.length-2,(t-t0)/dt)),k=Math.floor(i),f=i-k,x=xs[k]+(xs[k+1]-xs[k])*f;return [x,height(x),z];};
 const keys=[];
 for(let i=0;t0+i*step<=t1+1e-6;i++){const t=+(t0+i*step).toFixed(3);keys.push({t,p:pos(t),ry:0,face:false,...(i?{}:{cut:true,visible:true})});}
 return {t0,t1,pos,keys,ry:()=>0};
}
/** A drive through points [[x, z], …] at a constant speed (a car park), heading along the path. */
function path(t0,t1,points,speed,{y=0,step=.1}={}){
 const pts=[];
 for(let i=0;i<points.length-1;i++){
  const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
  for(let k=0;k<12;k++){const u=k/12,u2=u*u,u3=u2*u;pts.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*u+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*u2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*u3)));}
 }
 pts.push(points.at(-1));
 const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const at=s=>{let i=1;while(i<pts.length-1&&len[i]<s)i++;const f=Math.min(1,(s-len[i-1])/(len[i]-len[i-1]||1));
  return {x:pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,z:pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f,ry:Math.atan2(-(pts[i][1]-pts[i-1][1]),pts[i][0]-pts[i-1][0])};};
 const pos=t=>{const a=at(Math.max(0,t-t0)*speed);return [a.x,y,a.z];},ry=t=>at(Math.max(0,t-t0)*speed).ry;
 const keys=[];
 for(let i=0;t0+i*step<=t1+1e-6;i++){const t=+(t0+i*step).toFixed(3);keys.push({t,p:pos(t),ry:ry(t),face:false,...(i?{}:{cut:true,visible:true})});}
 return {t0,t1,pos,keys,ry};
}
/**
 * Keys for a person seated in a moving car: the seat (`seat`, in the car's frame) carried along with
 * the car's keys, and `events` [{t, pose, reach, look, blend, reachBlend}] at their own times (a key is
 * inserted there, at the car's position then), so a pose change never aims at a stale place.
 */
function ride(drive,seat,events=[],pose='sit'){
 const place=t=>{const [x,y,z]=drive.pos(t),r=drive.ry(t),c=Math.cos(r),s=Math.sin(r);
  return {p:[x+seat[0]*c+seat[2]*s,y+seat[1]+SEAT_Y,z-seat[0]*s+seat[2]*c],ry:r+PI/2,face:false};};
 const times=new Set(drive.keys.map(k=>k.t));for(const e of events)times.add(e.t);
 const keys=[...times].sort((a,b)=>a-b).map(t=>({t,...place(t)}));
 Object.assign(keys[0],{cut:true,visible:true,pose,blend:.001});
 for(const e of events)Object.assign(keys.find(k=>k.t===e.t),e);
 return keys;
}
const hands={R:'jeep.wheelL',L:'jeep.wheelR'};       // rig R is the actor's left hand: at nine; L at three

/* ---------------- The highway runs ---------------- */

const V70=31.3;
// highway: east-bound in the right lane at seventy, a sedan overtaking in the fast lane.
const RUN1=run(at('highway'),at('listen'),-430,V70);
// listen: on, under the first sign gantry.
const RUN2=run(at('listen'),at('couch'),-120,V70);
// air (second half): the Jeep passes under the mast by the viaduct.
const AIR_CUT=at('air',3.6);
const RUN3=run(AIR_CUT,at('blast'),-330,V70);
// blast and wipers: at speed, then the transmission is cut and it slows to a crawl up the rise.
const RUN4=run(at('blast'),at('wipers'),-520,V70);
const RUN5=run(at('wipers'),at('cut'),-260,V70);
const CUT=at('cut',.4),CUT_CUT=at('cut',4.6);
const slowing=dt=>dt<.4?V70:Math.max(2.2,V70*Math.exp(-(dt-.4)/2.4));
const RUN6=run(at('cut'),at('semi'),-60,slowing);
const RUN7=run(at('semi'),at('recall'),RUN6.pos(at('semi'))[0],2.0);

/* ---------------- Times of things that happen ---------------- */

const MIRROR=at('listen',2.6);                        // he tips the rear-view mirror
const LAPTOP_CUT=at('couch',4.6);
const PRIUS_CUT=at('prius',4.8);
const PHONE_DOWN=at('air',1.2);                       // Miller lays the cheap phone by the laptop
const BLAST=at('blast',.6),RADIO=at('blast',3.4),KNOB=at('blast',4.4),KNOB_CUT=at('blast',5.0);
const WIPE=at('wipers',.3),WASH=at('wipers',.9),PHOTO_CUT=at('wipers',4.2),PHOTO=at('wipers',4.3);
const FLOOR=at('cut',.6);
const SWERVE=at('semi',.4),SEMI_CUT=at('semi',3.8),GRAB=at('semi',4.2),BEG=at('semi',5.0);
const DOCK_CUT=at('recall',5.4);
const OPEN=at('end',1.0),STICK_CUT=at('end',4.4),PLUG=at('end',6.2),UPDATE=at('end',6.8);

/* ---------------- Greenberg in the Jeep ---------------- */

const drive=(r,events=[])=>ride(r,CHEROKEE.driver,[{t:r.t0,reach:hands,reachBlend:.001,look:null},...events]);
const greenberg=[
 ...drive(RUN1),
 ...drive(RUN2,[{t:MIRROR-.3,reach:{R:'jeep.wheelL',L:'jeep.mirror'},reachBlend:.35,look:'jeep.mirror'},{t:MIRROR+.9,reach:hands,reachBlend:.4,look:null}]),
 ...drive(RUN3),
 ...drive(RUN4,[{t:BLAST,pose:'sitShock',blend:.25},{t:BLAST+1.4,pose:'sit',blend:.6},
  {t:KNOB-.5,reach:{R:'jeep.wheelL',L:'jeep.knob'},reachBlend:.4,look:'jeep.screen'},{t:KNOB+2.6,reach:{R:'jeep.wheelL',L:'jeep.knobFace'},reachBlend:.3}]),
 ...drive(RUN5,[{t:PHOTO,look:'jeep.screen'}]),
 ...drive(RUN6,[{t:FLOOR,pose:'sitPlead',blend:.4}]),
 ...drive(RUN7,[{t:GRAB-.3,reach:{R:'jeep.wheelL',L:'phone.grip'},reachBlend:.3},{t:BEG,pose:'sitPhone',blend:.4,reach:{R:'jeep.wheelL'},look:null}]),
];

/* ---------------- The 2013 car park ---------------- */

const LOT_A=path(at('prius'),PRIUS_CUT,[[LOT-40,-30],[LOT-10,-18],[LOT+10,-26],[LOT+30,-12],[LOT+48,-4]],6);
const LOT_B=run(PRIUS_CUT,at('air'),LOT-30,5,{z:8,height:()=>0});
// The car park keys stop just short of 'air', where the couch placement (an action) takes over.
const lotRide=(seat,events=[],pose='sit')=>[...ride(LOT_A,seat,events.filter(e=>e.t<PRIUS_CUT),pose),...ride(LOT_B,seat,events.filter(e=>e.t>=PRIUS_CUT),pose)].filter(k=>k.t<at('air')-.05);

/* ---------------- The recall mail house and the street ---------------- */

const PALLETS=[[-2.2,2.4],[-2.2,1.1],[-2.2,-.2],[2.2,2.4],[2.2,1.1],[2.2,-.2]];
// The owner's Jeep in the driveway, nose to -Z (ry = PI/2): car-frame points turned into the street.
const OJ={x:ST+1.8,z:4.2,ry:PI/2};
const inOJ=([lx,ly,lz])=>[OJ.x+lx*Math.cos(OJ.ry)+lz*Math.sin(OJ.ry),ly,OJ.z-lx*Math.sin(OJ.ry)+lz*Math.cos(OJ.ry)];
const OWNER_SEAT=inOJ([CHEROKEE.driver[0],CHEROKEE.driver[1]+SEAT_Y,CHEROKEE.driver[2]]);

/* ---------------- Light ---------------- */

const ROAD={light:{preset:'interstate-summer'}},ROOM={light:{preset:'office-morning'}},PARK={light:{preset:'midday'}};
const looks=[
 {t:0,...ROAD},{t:at('couch'),...ROOM},{t:at('prius'),...PARK},{t:at('air'),...ROOM},{t:AIR_CUT,...ROAD},
 {t:at('recall'),...PARK},
];

// Hackers in tracksuits (the photo they put on the Jeep's screen), on the couch in Ladue.
const miller={texturedSkin:true,appearance:{seed:'charlie-miller',build:'regular',face:'angular',outfit:'hoodie'},hair:'bald',skin:'#e6c0a0',top:'#22304a',bottom:'#22304a',style:{glasses:'#1a1a1a'}};
const valasek={texturedSkin:true,appearance:{seed:'chris-valasek',build:'regular',face:'round',outfit:'hoodie'},hair:'short',skin:'#e2b896',hairColor:'#2a201a',top:'#3a3e44',bottom:'#3a3e44'};

export default {
 id:'jeep-hack',title:'The Jeep hacked on the highway',duration:clock,beats,prepare,
 sets:{
  highway:{location:'interstate',at:[HW,0]},
  lot:{location:'interstate',at:[LOT,0],options:{lot:true,seed:9}},
  home:{location:'living-room',at:[HOME,0],options:{leather:true,day:true,view:'view-summer-park'}},
  dock:{location:'warehouse-dock',at:[DOCK,0]},
  street:{location:'bungalow',at:[ST,0],options:{palms:false,range:false}},
 },
 post:{bloomStrength:.2,bloomRadius:.4,bloomThreshold:.88,vignette:.28,grain:.025},
 looks,
 cast:{
  // Andy Greenberg, a senior writer at Wired, in his early thirties: dark hair, a check shirt.
  greenberg:{texturedSkin:true,appearance:{seed:'andy-greenberg',build:'lean',face:'oval',outfit:'workshirt'},hair:'short',skin:'#e8c4a4',hairColor:'#3a2a20',top:'#5a6e8a',bottom:'#2e3440'},
  miller,valasek,
  // The owner of a Cherokee who gets the recall letter.
  // A warehouse hand at the recall mail house.
  packer:{texturedSkin:true,appearance:{seed:'mail-house-packer',build:'heavy',face:'lined',outfit:'tee'},hair:'buzz',skin:'#b98466',hairColor:'#1e1610',top:'#4a5a3a',bottom:'#3a3e48',style:{cap:'#2a3a5a'}},
  owner:{texturedSkin:true,appearance:{seed:'jeep-owner',build:'regular',face:'lined',outfit:'tee'},hair:'short',skin:'#c99474',hairColor:'#4a3a2a',top:'#a84a3a',bottom:'#3a4a66'},
 },
 props:{
  jeep:{kind:'car',options:{model:'cherokee',color:'#e8e6e0',plate:'XK4 R7M',plateStyle:'missouri',interior:true,drawScreen:drawUconnect,sounds:null}},
  passer:{kind:'car',options:{model:'camry',color:'#8a2a2a',plate:'GH2 T4L',plateStyle:'missouri',sounds:null}},
  passer2:{kind:'car',options:{model:'accord',color:'#2a3a4a',plate:'MN8 P1D',plateStyle:'missouri',sounds:null}},
  oncoming:{kind:'car',options:{model:'civic',color:'#c8c8c4',sounds:null}},
  oncoming2:{kind:'car',options:{model:'npr',color:'#e8e8e4',sounds:null}},
  semi:{kind:'car',options:{model:'cascadia',color:'#f0f0ec',trailer:true,sounds:null}},
  prius:{kind:'car',options:{model:'prius',color:'#c4c8cc',plate:'CMX 213',plateStyle:'missouri',interior:true,sounds:null}},
  mast:{kind:'phoneMast',options:{height:38}},
  phone:{kind:'smartphone',options:{drawScreen:(ctx,s,w,h)=>{ctx.fillStyle='#0b0d10';ctx.fillRect(0,0,w,h);}}},
  burner:{kind:'smartphone',options:{drawScreen:(ctx,s,w,h)=>{ctx.fillStyle='#0b0d10';ctx.fillRect(0,0,w,h);}}},
  laptopM:{kind:'laptop',options:{photoCase:true}},
  laptopV:{kind:'laptop',options:{photoCase:true}},
  obdCable:{kind:'cable',options:{radius:.004,color:'#1a1a1c',sound:null,slack:.25}},
  washer:{kind:'spray',options:{color:'#a8d8f0',count:220,speed:2.6,life:.7,pulses:[1,.8,.6]}},
  washer2:{kind:'spray',options:{color:'#a8d8f0',count:220,speed:2.6,life:.7,pulses:[1,.8,.6]}},
  door:{kind:'rollerDoor'},
  llv:{kind:'car',options:{model:'llv',color:'#f2f2ee',sounds:null}},
  mailbox:{kind:'mailbox'},
  envelope:{kind:'paddedEnvelope'},
  usbStick:{kind:'usbStick'},
  // The recall house: pallets of mailer cartons, one carried to the courier truck at the door.
  ...Object.fromEntries(PALLETS.map((_,i)=>[`pallet${i}`,{kind:'cartonPallet',options:{nx:2,ny:2,nz:2,size:[.46,.3,.4],color:'#ecebe6'}}])),
  carton:{kind:'package'},
  truck:{kind:'car',options:{model:'npr',color:'#f0f0ec',cargo:true,sounds:null}},
  ownerJeep:{kind:'car',options:{model:'cherokee',color:'#8a1c1c',plate:'RT6 J2K',plateStyle:'missouri',interior:true,drawScreen:drawUconnect,sounds:null}},
 },
 actions:{
  // ---- The highway.
  jeep:[{do:'hide'},{do:'set',state:{screen:'radio',rpm:.32,speed:70,wipe:0,wash:0}},
   set(BLAST,{fan:1}),set(RADIO,{screen:'hiphop'}),
   set(WIPE,{wipe:1}),set(WASH,{wash:1},.8),set(PHOTO-.1,{screen:'hackers'}),
   set(FLOOR,{rpm:.92},.6),set(FLOOR+.6,{speed:20},4.2),set(at('semi'),{speed:5,wash:.4}),
   {at:at('couch'),do:'hide'},{at:AIR_CUT,do:'show'},{at:at('recall'),do:'hide'}],
  passer:[{do:'hide'},{at:at('highway',.2),do:'drive',from:[-470,FAST],to:[-170,FAST],dur:7.4},{at:at('listen'),do:'hide'},
   {at:at('cut',4.6),do:'drive',from:[-40,LANE],to:[60,FAST],dur:3.2},{at:at('cut',7.8),do:'drive',from:[60,FAST],to:[140,FAST],dur:2.6},
   {at:at('semi'),do:'drive',from:[RUN7.pos(at('semi'))[0]-30,FAST],to:[RUN7.pos(at('semi'))[0]+40,FAST],dur:3.6},{at:at('recall'),do:'hide'}],
  passer2:[{do:'hide'},{at:at('cut',6.0),do:'drive',from:[-70,LANE],to:[70,FAST],dur:4.4},{at:at('semi'),do:'hide'}],
  oncoming:[{do:'hide'},{at:at('highway'),do:'drive',from:[-100,-LANE],to:[-420,-LANE],ry:PI,dur:7.6},{at:at('listen'),do:'drive',from:[140,-FAST],to:[-240,-FAST],ry:PI,dur:5.8},{at:at('couch'),do:'hide'}],
  oncoming2:[{do:'hide'},{at:AIR_CUT,do:'drive',from:[-100,-LANE],to:[-300,-LANE],ry:PI,dur:3.8},{at:at('blast'),do:'hide'}],
  semi:[{do:'hide'},{at:at('cut',6.5),do:'drive',from:[-190,LANE],to:[-70,LANE],dur:3.9,ease:'out'},
   {at:at('semi'),do:'drive',from:[RUN7.pos(at('semi'))[0]-26,LANE],to:[RUN7.pos(at('semi'))[0]-9,LANE],dur:3.6,ease:'out'},{at:at('recall'),do:'hide'}],
  mast:[{do:'place',p:[-262,-9,24],ry:0,set:{lamp:1}}],
  phone:[{do:'hide'},{at:at('semi'),do:'attach',to:'jeep',offset:[.1,.6,0],by:'center',visible:true},
   {at:GRAB,do:'attach',to:'greenberg',socket:'handL',by:'grip',travel:.3},
   {at:BEG,do:'attach',to:'greenberg',socket:'earL',by:'ear',rotation:[PI/2,0,PI/2],orient:true,travel:.5,arc:.04},{at:at('recall'),do:'hide'}],
  washer:[{do:'hide'},{at:WASH-.1,do:'attach',to:'jeep',offset:[1.2,1.13,-.3],rotation:[-.9,-PI/2,0],visible:true},{do:'set',state:{at:WASH}},{at:PHOTO_CUT,do:'hide'}],
  washer2:[{do:'hide'},{at:WASH-.1,do:'attach',to:'jeep',offset:[1.2,1.13,.3],rotation:[-.9,-PI/2,0],visible:true},{do:'set',state:{at:WASH+.15}},{at:PHOTO_CUT,do:'hide'}],
  // ---- The couch.
  miller:[{do:'hide'},{at:at('couch'),do:'place',seat:'living.couchL',pose:'sit'},{do:'type',on:'laptopM',blend:.001},
   {at:at('couch',6.6),do:'pose',pose:'sitSmug',blend:.5},
   {at:at('air'),do:'place',seat:'living.couchL',pose:'sit'},{do:'type',on:'laptopM',blend:.001},{at:at('air',.3),do:'pose',pose:'sit',blend:.2},{at:PHONE_DOWN-.4,do:'reach',R:'burner.grip',blend:.3},{at:PHONE_DOWN+.4,do:'reach',blend:.4},
   {at:AIR_CUT,do:'hide'},
   // the 2013 car park: in the back seat with a laptop on his knees.
   ],
  valasek:[{do:'hide'},{at:at('couch'),do:'place',seat:'living.couchR',pose:'sit'},{do:'type',on:'laptopV',blend:.001},
   {at:at('air'),do:'place',seat:'living.couchR',pose:'sit'},{do:'type',on:'laptopV',blend:.001},{at:AIR_CUT,do:'hide'}],
  laptopM:[{do:'hide'},{at:at('couch'),do:'place',p:[HOME+.43,.51,1.12],ry:0,visible:true},{at:at('prius'),do:'attach',to:'prius',offset:[-.95,.6,-.36],rotation:[0,-PI/2,0],visible:true},
   {at:at('air'),do:'place',p:[HOME+.43,.51,1.12],ry:0,visible:true},{at:AIR_CUT,do:'hide'}],
  laptopV:[{do:'hide'},{at:at('couch'),do:'place',p:[HOME-.53,.51,1.12],ry:0,visible:true},{at:at('prius'),do:'attach',to:'prius',offset:[-.95,.6,.36],rotation:[0,-PI/2,0],visible:true},
   {at:at('air'),do:'place',p:[HOME-.53,.51,1.12],ry:0,visible:true},{at:AIR_CUT,do:'hide'}],
  burner:[{do:'hide'},{at:at('couch'),do:'place',p:[HOME+.25,.43,.3],ry:.3,visible:true},{at:at('prius'),do:'hide'},
   {at:at('air'),do:'place',p:[HOME+.25,.43,.3],ry:.3,visible:true},
   {at:PHONE_DOWN-.1,do:'attach',to:'miller',socket:'handR',by:'grip',travel:.3},
   {at:PHONE_DOWN+.3,do:'place',p:[HOME+.15,.43,.42],ry:.1,travel:.3},{at:AIR_CUT,do:'hide'}],
  // ---- 2013: the Prius in the car park.
  prius:[{do:'hide'},{do:'set',state:{speed:11,rpm:.18}}],
  obdCable:[{do:'hide'},{at:at('prius'),do:'show'},{do:'set',state:{from:'laptopM.side',to:'prius.obd',slack:.3}},{at:at('air'),do:'hide'}],
  // ---- Recall: the dock and the street.
  door:[{do:'place',p:[DOCK,-3.95],ry:0,set:{open:1}}],
  ...Object.fromEntries(PALLETS.map(([x,z],i)=>[`pallet${i}`,[{do:'place',p:[DOCK+x,z],ry:i%2?.04:-.03}]])),
  truck:[{do:'place',p:[DOCK,-9.4],ry:PI/2,set:{cargoOpen:1}},{at:DOCK_CUT,do:'hide'}],
  carton:[{do:'place',p:[DOCK-1.65,-1.2],ry:0}],
  packer:[{do:'hide'},{at:at('recall'),do:'place',p:[DOCK-.95,-1.2],ry:-PI/2,pose:'stand',visible:true},
   {at:at('recall',.2),do:'pickUp',item:'carton',dur:1.4},
   {at:at('recall',1.7),do:'walk',to:[DOCK-1.6,-2.3]},
   {do:'putDown',item:'carton',on:[DOCK-1.6,-2.95],dur:1.1},{at:DOCK_CUT,do:'hide'}],
  llv:[{do:'hide'},{at:DOCK_CUT,do:'drive',from:[ST-60,12.0],to:[ST-6,12.0],dur:4.4,ease:'out'}],
  mailbox:[{do:'place',p:[ST-1.2,9.0],ry:0},{at:OPEN-.9,do:'open',dur:.5}],
  envelope:[{do:'hide'},{at:at('end'),do:'attach',to:'mailbox',socket:'inside',visible:true},{do:'set',state:{pull:0}},
   {at:OPEN,do:'attach',to:'owner',socket:'handL',by:'grip',travel:.4},set(OPEN+1.0,{pull:1},1.4),{at:STICK_CUT,do:'hide'}],
  usbStick:[{do:'hide'},{at:OPEN+.9,do:'attach',to:'envelope',socket:'item',by:'center',visible:true},
   {at:OPEN+2.4,do:'attach',to:'owner',socket:'handR',by:'grip',travel:.3},
   {at:STICK_CUT,do:'attach',to:'owner',socket:'handL',by:'grip',visible:true},
   {at:PLUG,do:'attach',to:'ownerJeep',socket:'usb',by:'plug',rotation:[0,0,0],travel:.35}],
  ownerJeep:[{do:'place',p:[OJ.x,OJ.z],ry:OJ.ry,set:{screen:'nav',rpm:0,speed:0}},set(UPDATE,{screen:'update'}),set(UPDATE+1.4,{screen:'update2'})],
  owner:[{do:'hide'},{at:at('end'),do:'place',p:[ST-1.2,10.0],ry:PI,pose:'stand',visible:true},{at:OPEN-.4,do:'reach',L:'envelope.grip',blend:.3},
   {at:OPEN+2.0,do:'reach',L:'envelope.grip',R:'usbStick.grip',blend:.35},{at:OPEN+2.7,do:'reach',L:'envelope.grip',blend:.3},
   {at:STICK_CUT,do:'place',p:OWNER_SEAT,ry:OJ.ry+PI/2,pose:'sit'},{do:'reach',R:'ownerJeep.wheelL',blend:.001},
   {at:PLUG-.9,do:'reach',R:'ownerJeep.wheelL',L:'ownerJeep.usbNear',blend:.4},{at:PLUG-.25,do:'reach',R:'ownerJeep.wheelL',L:'ownerJeep.usb',blend:.3},
   {at:PLUG+.5,do:'reach',R:'ownerJeep.wheelL',blend:.5},{at:UPDATE+.2,do:'look',at:'ownerJeep.screen'}],
 },
 tracks:{
  jeep:[...RUN1.keys,...RUN2.keys,...RUN3.keys,...RUN4.keys,...RUN5.keys,...RUN6.keys,...RUN7.keys],
  greenberg:[{t:0,visible:false},...greenberg.filter(k=>k.t<at('couch')),{t:at('couch'),visible:false},
   ...lotRide(PRIUS.driver,[{t:at('prius'),reach:{R:'prius.wheelL',L:'prius.wheelR'},reachBlend:.001}]),{t:at('air'),visible:false},
   ...greenberg.filter(k=>k.t>=AIR_CUT)],
  miller:lotRide(PRIUS.rearL,[{t:at('prius'),reach:{L:'laptopM.keysL',R:'laptopM.keysR'},reachBlend:.001,look:'laptopM'}],'type'),
  valasek:lotRide(PRIUS.rearR,[{t:at('prius'),reach:{L:'laptopV.keysL',R:'laptopV.keysR'},reachBlend:.001,look:'laptopV'}],'type'),
  prius:[...LOT_A.keys,...LOT_B.keys,{t:at('air'),visible:false}],
 },
 camera:[
  // highway: alongside the Jeep from over the barrier, then high behind it with the city ahead.
  shot(at('highway'),view([6,2.6,4.6],[-.6,1.0,0],40),view([4.6,2.2,4.0],[-.4,1.0,0],38),{follow:'jeep'}),
  shot(at('highway',4.2),view([-26,9,-5],[40,2,3],46),view([-22,8,-4],[50,3,3],44),{follow:'jeep'}),
  // listen: from the back seat, Greenberg at the wheel tips the mirror, the road going by.
  shot(at('listen'),view([-1.45,1.25,.2],[.6,1.0,-.2],66),view([-1.35,1.22,.18],[.6,1.0,-.2],64),{follow:'jeep'}),
  // couch: the two on the leather couch with their laptops, then over a shoulder onto the screen.
  shot(at('couch'),view([HOME,1.3,-1.6],[HOME,.8,1.2],50),view([HOME,1.25,-1.3],[HOME,.8,1.2],48)),
  shot(LAPTOP_CUT,view([HOME+.75,1.35,1.55],[HOME+.43,.6,.9],50),view([HOME+.7,1.3,1.5],[HOME+.43,.6,.9],46)),
  // prius: the car park, the Prius driving round; then through its window: laptops, a cable under the dash.
  shot(at('prius'),view([9,2.5,7],[0,.8,0],40),view([8,2.3,6.5],[0,.8,0],38),{follow:'prius'}),
  shot(PRIUS_CUT,view([.1,1.0,.45],[.6,.55,-.6],55),view([-.1,1.38,.25],[-1.3,.62,-.05],62),{follow:'prius'}),
  // air: Miller puts the cheap phone down by the laptop, then from the mast top: the Jeep passes below.
  shot(at('air'),view([HOME+1.3,1.3,-.6],[HOME+.25,.5,.5],40),view([HOME+1.2,1.25,-.5],[HOME+.25,.5,.5],38)),
  shot(AIR_CUT,view([-262,30,20],[-300,0,6],44),view([-262,30,20],[-225,0,6],44)),
  // blast: from the dash, Greenberg as the vents roar; then his hand on the dead volume knob.
  shot(at('blast'),view([.55,1.15,.28],[-.35,1.05,-.39],68),view([.5,1.13,.26],[-.35,1.05,-.39],64),{follow:'jeep'}),
  shot(KNOB_CUT,view([-.15,1.15,.25],[.5,.82,-.04],50),view([-.12,1.13,.22],[.5,.82,-.04],46),{follow:'jeep'}),
  // wipers: over the bonnet, wipers and washer; then the screen with the photo.
  shot(at('wipers'),view([3.4,1.95,-.4],[.7,1.35,-.1],40),view([3.2,1.9,-.35],[.7,1.35,-.1],38),{follow:'jeep'}),
  shot(PHOTO_CUT,view([-.15,1.1,.3],[.5,.88,0],40),view([-.1,1.08,.26],[.5,.88,0],36),{follow:'jeep'}),
  // cut: the gauges, the rev needle up and the speed down; then high: the Jeep crawling up the overpass.
  shot(at('cut'),view([0,1.2,-.39],[.5,.95,-.39],46),view([.02,1.19,-.39],[.5,.95,-.39],42),{follow:'jeep'}),
  shot(CUT_CUT,view([-14,7,13],[2,1,0],44),view([-12,6,12],[2,1,0],42),{follow:'jeep'}),
  // semi: from the back seat, the truck's grille filling the rear window; then he grabs the phone.
  shot(at('semi'),view([-1.3,1.2,.1],[-4,1.35,0],60),view([-1.3,1.2,.1],[-4,1.4,0],56),{follow:'jeep'}),
  shot(SEMI_CUT,view([.6,1.15,.3],[-.35,1.1,-.39],68),view([.55,1.13,.28],[-.35,1.1,-.39],64),{follow:'jeep'}),
  // recall: the mail house, a carton carried to the truck at the door; the mail truck coming up the street.
  shot(at('recall'),view([DOCK+2.4,1.8,3.2],[DOCK-.6,1.0,-2.5],50),view([DOCK+2.0,1.7,2.6],[DOCK-.3,1.0,-3.0],48)),
  shot(DOCK_CUT,view([ST+4,1.5,16],[ST-20,1.2,11],46),view([ST+3,1.5,16],[ST-8,1.2,11],44)),
  // end: the mailbox, the envelope, then the stick into the Jeep's port and the update on its screen.
  shot(at('end'),view([ST+.6,1.5,12.2],[ST-1.2,1.1,9.2],44),view([ST+.4,1.45,11.8],[ST-1.2,1.1,9.2],40)),
  shot(STICK_CUT,view([OJ.x+.8,1.2,OJ.z+.5],[OJ.x-.1,.8,OJ.z-.2],46),view([OJ.x+.35,.98,OJ.z+.1],[OJ.x+.02,.72,OJ.z-.34],38)),
 ],
 // Sound: each place its own bed; inside the Jeep the road through the floor, then the hackers' work in
 // layers on top (the fan at full, the radio at full, the wipers), each from the moment it starts.
 ambience:{
  highway:{beds:[{sound:'amb-jeep-cabin',gain:.7},{sound:'amb-overpass',gain:.35},
   {sound:'vent-blast',gain:.8,during:[[BLAST,at('cut',1.0)]]},
   {sound:'radio-hiphop',gain:.55,during:[[RADIO,at('cut',1.4)]]},
   {sound:'jeep-wipers',gain:.6,during:[[WIPE,at('recall')]]}],extras:[]},
  lot:{beds:[{sound:'amb-car-park',gain:.8}],extras:[]},
  home:{beds:[{sound:'amb-suburb-morning',gain:.25}],extras:[]},
  dock:{beds:[{sound:'amb-warehouse',gain:.5}],extras:[]},
  street:{beds:[{sound:'amb-suburb-morning',gain:.9}],extras:[]},
 },
 sounds:[
  // Cuts between places.
  ...['couch','prius','recall'].map(b=>({t:at(b)-.15,sound:'whoosh-road',gain:.45})),
  {t:at('air')-.12,sound:'whoosh-road',gain:.3},{t:AIR_CUT-.15,sound:'whoosh-road',gain:.45},
  // The couch and the phone.
  {t:PHONE_DOWN+.3,sound:'phone-slide',at:'burner',gain:.6},
  // The Jeep goes wrong, one system at a time.
  {t:BLAST,sound:'hit-road',gain:.35},
  {t:KNOB,sound:'knob-dead',at:'jeep',gain:.8},{t:KNOB+1.6,sound:'knob-dead',variant:.5,at:'jeep',gain:.7},
  {t:WASH,sound:'washer-squirt',at:'jeep',gain:.7},
  {t:PHOTO,sound:'uconnect-chime',at:'jeep',gain:.4},
  {t:FLOOR,sound:'jeep-rev',at:'jeep',gain:.9},{t:CUT+.3,sound:'hit-road',gain:.55},
  {t:at('cut',4.9),sound:'car-horn',at:'passer',gain:.6},{t:at('cut',6.4),sound:'car-horn',variant:.5,at:'passer2',gain:.5},
  {t:at('cut',8.6),sound:'semi-horn',at:'semi',gain:.6},
  {t:SWERVE+.2,sound:'car-horn',at:'passer',gain:.6},{t:at('semi',2.2),sound:'semi-horn',at:'semi',gain:.8},
  {t:GRAB,sound:'phone-slide',at:'phone',gain:.5},
  // The recall goes out by mail.
  {t:at('recall',4.4),sound:'box-table',at:'carton',gain:.6},
  {t:DOCK_CUT,sound:'llv-drive',at:'llv',gain:.8},
  {t:OPEN-.9,sound:'mailbox-door',at:'mailbox',gain:.7},{t:OPEN+1.0,sound:'padded-envelope',variant:.4,at:'envelope',gain:.6},
  {t:PLUG+.3,sound:'usb-plug',at:'ownerJeep',gain:.8},{t:UPDATE,sound:'uconnect-chime',at:'ownerJeep',gain:.5},
 ],
};
