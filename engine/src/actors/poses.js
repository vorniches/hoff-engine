import * as THREE from 'three';
import { RIG } from './model.js';

export const WALK_PHASE_PER_METRE=4.8;
const P=(o)=>o;
const HANDSET_HOLD=P({hipsY:.94,torso:.04,head:[.14,0],aL:[0,.06,-.25],aR:[-.66,-.12,-.92],lL:[0,0],lR:[0,0],screenHand:1});
// Audience hands rest on the forward part of each thigh, inside the seat width.
const AUDIENCE={seated:true,hipsY:.5,torso:-.05,head:[0,0],aL:[-.15,-.12,-.98],aR:[-.15,.12,-.98],lL:[-1.5,1.45],lR:[-1.5,1.45]};
/** Named poses. Angles in radians. Thigh/shoulder rx < 0 swings forward; knee rx > 0 bends back; elbow rx < 0 bends forward. */
export const POSES={
 sitAudience:P({...AUDIENCE,thighL:1,thighR:1}),
 sitAudienceHoldR:P({...AUDIENCE,thighL:1}),
 sitAudienceHoldL:P({...AUDIENCE,thighR:1}),
 sitAudienceSipR:P({...AUDIENCE,head:[-.12,0],thighL:1}),
 sitAudienceSipL:P({...AUDIENCE,head:[-.12,0],thighR:1}),
 stand:P({hipsY:.94,torso:0,head:[0,0],aL:[.015,.11,-.16],aR:[-.075,-.07,-.25],lL:[0,0],lR:[0,0]}),
 walk:P({hipsY:.94,torso:.04,head:[0,0],aL:[0,.06,-.25],aR:[0,-.06,-.25],lL:[0,0],lR:[0,0],cycle:'walk'}),
 run:P({hipsY:.92,torso:.2,head:[-.1,0],aL:[0,.1,-1.3],aR:[0,-.1,-1.3],lL:[0,0],lR:[0,0],cycle:'run'}),
 sitRest:P({seated:true,hipsY:.5,torso:-.05,head:[.3,0],aL:[.015,.11,-.16],aR:[-.075,-.07,-.25],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sit:P({seated:true,hipsY:.5,torso:-.05,head:[0,0],aL:[-.45,.12,-.6],aR:[-.45,-.12,-.6],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 type:P({seated:true,hipsY:.5,torso:.18,head:[.35,0],aL:[-.75,.1,-1.05],aR:[-.75,-.1,-1.05],lL:[-1.5,1.45],lR:[-1.5,1.45],cycle:'type'}),
 sitThink:P({seated:true,hipsY:.5,torso:.12,head:[.1,.25],aL:[-.45,.12,-.6],aR:[-.55,-.2,-2.2],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitLook:P({seated:true,hipsY:.5,torso:.1,head:[.05,-.7],aL:[-.75,.1,-1.05],aR:[-.75,-.1,-1.05],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitShock:P({seated:true,hipsY:.5,torso:-.15,head:[-.15,0],aL:[-.6,.35,-1.2],aR:[-.6,-.35,-1.2],lL:[-1.5,1.45],lR:[-1.5,1.45],brow:.02}),
 carry:P({hipsY:.94,torso:-.04,head:[.05,0],aL:[-.9,.05,-.7],aR:[-.9,-.05,-.7],lL:[0,0],lR:[0,0]}),
 carryWalk:P({hipsY:.94,torso:-.04,head:[.05,0],aL:[-.9,.05,-.7],aR:[-.9,-.05,-.7],lL:[0,0],lR:[0,0],cycle:'walkLegs'}),
 holdR:P({hipsY:.94,torso:0,head:[0,0],aL:[.05,.08,-.08],aR:[.0,-.05,-.05],lL:[0,0],lR:[0,0]}),
 holdRWalk:P({hipsY:.94,torso:.04,head:[0,0],aL:[0,.06,-.25],aR:[0,-.05,-.05],lL:[0,0],lR:[0,0],cycle:'walkLeft'}),
 handsetWalk:P({...HANDSET_HOLD,cycle:'walkLeft'}),
 handsetHold:HANDSET_HOLD,
 crouch:P({hipsY:.62,torso:.7,head:[.2,0],aL:[-1.1,.15,-.3],aR:[-1.1,-.15,-.3],lL:[-1.3,1.3],lR:[-1.1,1.7]}),
 kneel:P({hipsY:.57,torso:.15,head:[.27,0],aL:[-.64,.12,-.78],aR:[-.64,-.12,-.78],lL:[-1.4,1.6],lR:[.1,1.47]}),
 // Inspecting a sheet at counter height. The eyes travel across the page before the shoulders follow.
 readPlan:P({hipsY:.92,torso:.24,head:[.48,0],aL:[-.38,.12,-.65],aR:[-.32,-.09,-.55],lL:[-.09,.14],lR:[-.05,.09],cycle:'read'}),
 lookDown:P({hipsY:.94,torso:.15,head:[.5,0],aL:[.05,.12,-.3],aR:[.05,-.12,-.3],lL:[0,0],lR:[0,0]}),
 surprised:P({hipsY:.94,torso:-.12,head:[-.1,0],aL:[-.35,.5,-1.4],aR:[-.35,-.5,-1.4],lL:[0,0],lR:[.15,0],brow:.025}),
 point:P({hipsY:.94,torso:0,head:[-.05,.25],aL:[.05,.08,-.08],aR:[-2.6,-.15,0],lL:[0,0],lR:[0,0]}),
 pointFwd:P({hipsY:.94,torso:0,head:[0,0],aL:[.05,.08,-.08],aR:[-1.5,-.05,0],lL:[0,0],lR:[0,0]}),
 megaphone:P({hipsY:.94,torso:-.08,head:[-.15,0],aL:[-.25,.3,-1.7],aR:[-1.35,-.25,-.25],lL:[-.15,0],lR:[.15,0],cycle:'shout'}),
 give:P({hipsY:.94,torso:.08,head:[.1,0],aL:[-1.05,.08,-.35],aR:[-1.05,-.08,-.35],lL:[0,0],lR:[0,0]}),
 shrug:P({hipsY:.94,torso:0,head:[0,.15],aL:[-.2,.55,-1.5],aR:[-.2,-.55,-1.5],lL:[0,0],lR:[0,0],brow:.02}),
 celebrate:P({hipsY:.94,torso:-.1,head:[-.25,0],aL:[0,2.6,0],aR:[0,-2.6,0],lL:[0,0],lR:[0,0],cycle:'bounce'}),
 facepalm:P({hipsY:.94,torso:.2,head:[.35,0],aL:[.05,.08,-.08],aR:[-1.2,.35,-2.25],lL:[0,0],lR:[0,0]}),
 armsCrossed:P({hipsY:.94,torso:-.05,head:[-.05,0],aL:[-.6,-.6,-1.9],aR:[-.6,.6,-1.9],lL:[0,0],lR:[0,0]}),
 // Seated at a desk: slumped forward with the head hanging over the desk, and a seated shrug.
 sitSlump:P({seated:true,hipsY:.5,torso:.55,head:[.55,0],aL:[-.9,.25,-.4],aR:[-.9,-.25,-.4],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitReadLow:P({seated:true,hipsY:.5,torso:.28,head:[.33,-.07],aL:[-.84,.18,-.65],aR:[-.84,-.18,-.65],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitShrug:P({seated:true,hipsY:.5,torso:-.05,head:[0,.18],aL:[-.2,.55,-1.5],aR:[-.2,-.55,-1.5],lL:[-1.5,1.45],lR:[-1.5,1.45],brow:.02}),
 // Seated, palms pressed together in front of the chest, head tipped up: begging.
 sitPlead:P({seated:true,hipsY:.5,torso:.12,head:[-.25,0],aL:[-.95,-.35,-1.95],aR:[-.95,.35,-1.95],lL:[-1.5,1.45],lR:[-1.5,1.45],brow:.025}),
 // Seated, the right palm against the forehead: "oh no".
 sitFacepalm:P({seated:true,hipsY:.5,torso:.25,head:[.35,0],aL:[-.45,.12,-.6],aR:[-1.2,.35,-2.25],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 // Seated, leaning back with the arms crossed: pleased with oneself.
 sitSmug:P({seated:true,hipsY:.5,torso:-.22,head:[-.08,.12],aL:[-.6,-.6,-1.9],aR:[-.6,.6,-1.9],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 // On the telephone or drinking: the body part of the pose. The hand itself goes where the held object
 // is (a handset at the ear, a mug at the mouth): the story attaches the object to the head and reaches
 // its grip, so these poses only lean the head into it.
 sitPhone:P({seated:true,hipsY:.5,torso:.05,head:[.05,.12],aL:[-.45,.12,-.6],aR:[-.55,-.2,-1.9],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 phone:P({hipsY:.94,torso:0,head:[.05,.12],aL:[.05,.08,-.08],aR:[-.55,-.2,-1.9],lL:[0,0],lR:[0,0]}),
 sitPhoneL:P({seated:true,hipsY:.5,torso:.05,head:[.05,-.12],aL:[-.55,.2,-1.9],aR:[-.45,-.12,-.6],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitSip:P({seated:true,hipsY:.5,torso:-.04,head:[-.1,0],aL:[-.45,.12,-.6],aR:[-.55,-.2,-1.9],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitSipL:P({seated:true,hipsY:.5,torso:-.04,head:[-.1,0],aL:[-.55,.2,-1.9],aR:[-.45,-.12,-.6],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 sitPhoneSip:P({seated:true,hipsY:.5,torso:-.04,head:[-.1,-.1],aL:[-.55,.2,-1.9],aR:[-.55,-.2,-1.9],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
 // Choking on a drink while on the phone: lurching forward, the head turned away from the phone.
 sitPhoneChoke:P({seated:true,hipsY:.5,torso:.12,head:[.12,.42],aL:[-.55,.2,-1.9],aR:[-.9,-.3,-1.2],lL:[-1.5,1.45],lR:[-1.5,1.45],brow:.025}),
 // Asleep in the chair: slumped a little forward, the head hanging down and to one side, hands in the lap.
 // Sitting on the ground, the back against something (a car's wheel), the legs out in front; and the
 // same with a drink at the mouth (the bottle is attached to the mouth, the hand reaches its grip).
 sitGround:P({hipsY:.2,torso:-.18,head:[.15,0],aL:[-.35,.2,-.5],aR:[-.35,-.2,-.5],lL:[-1.52,.08],lR:[-1.42,.3]}),
 sitGroundSip:P({hipsY:.2,torso:-.24,head:[-.3,0],aL:[-.35,.2,-.5],aR:[-.55,-.2,-1.9],lL:[-1.52,.08],lR:[-1.42,.3]}),
 // A phone held up high, the eyes on it: looking for a signal; standing and walking.
 phoneUp:P({hipsY:.94,torso:-.05,head:[-.45,0],aL:[.05,.08,-.08],aR:[-2.75,-.1,-.35],lL:[0,0],lR:[0,0]}),
 phoneUpWalk:P({hipsY:.94,torso:-.02,head:[-.4,0],aL:[0,.06,-.25],aR:[-2.75,-.1,-.35],lL:[0,0],lR:[0,0],cycle:'walkLeft'}),
 sitAsleep:P({seated:true,hipsY:.5,torso:.3,head:[.8,.35],aL:[-.3,.14,-.5],aR:[-.3,-.14,-.5],lL:[-1.5,1.45],lR:[-1.5,1.45]}),
};

const FACE_GESTURES = {
 // The knuckles under the chin, not inside the jaw.
 sitThink: [.05,-.14,.118],
 megaphone: [.039,-.139,.155],
};
// A hand raised to the face keeps its elbow out to the side instead of folding it into the chest.
const ELBOW_OUT=[-1,.7,.1];

const isFacepalm=name=>name==='facepalm'||name==='sitFacepalm';
// Fingers run along local -Y and curl toward local -Z. Roll the hand so the
// fingers point up across the brow and the soft side rests against the forehead.
const PALM_ON_BROW=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.14,.13,-2.55,'YXZ'));
const SCREEN_HAND_Y=new THREE.Vector3(1,0,0);
const SCREEN_HAND_Z=new THREE.Vector3(0,-.54,.84).normalize();
const PALM_TO_EYES=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
 new THREE.Vector3().crossVectors(SCREEN_HAND_Y,SCREEN_HAND_Z),SCREEN_HAND_Y,SCREEN_HAND_Z));
function placeFacepalm(actor,weight){
 const u=THREE.MathUtils.smootherstep(weight,0,1);
 const arc=Math.sin(Math.PI*u);
 const point=actor.head.localToWorld(new THREE.Vector3(.031+.12*arc,.044-.17*(1-u),.122+.15*arc));
 const orientation=actor.head.getWorldQuaternion(new THREE.Quaternion()).multiply(PALM_ON_BROW);
 // Bring the elbow forward below the wrist as the palm turns in.
 solveArm(actor,'R',point,u,orientation,[-.33,1,-.85]);
 for(const finger of actor.arms.R.fingers)finger.rotation.x*=1-.90*u;
}

const lerp=(a,b,t)=>a+(b-a)*t;
function blendPose(a,b,t){
 const out={};for(const k of Object.keys(b)){const va=a[k]??b[k],vb=b[k];out[k]=Array.isArray(vb)?vb.map((v,i)=>lerp(va[i]??v,v,t)):typeof vb==='number'?lerp(va??vb,vb,t):vb;}
 if(a.brow!==undefined&&b.brow===undefined)out.brow=lerp(a.brow,0,t);
 for(const key of ['thighL','thighR'])out[key]=lerp(a[key]??0,b[key]??0,t);
 return out;
}

/**
 * Typing rhythm: deterministic key strikes for each hand. A hand gets a slot every SLOT seconds (the right
 * hand half a slot later), jittered, with about one slot in six left empty as a short pause; together the
 * hands strike about seven keys a second. Picture and sound both read these times: the fingers snap down
 * on a strike and the cue sheet puts a keystroke there.
 */
const SLOT=.28,STRIKE_LEAD=.05;
const frac=x=>x-Math.floor(x);
function slotStrike(k,side,seed){
 const h=frac(Math.sin(k*12.9898+(side==='L'?3.17:7.71)+seed*1.37)*43758.5453);
 if(h<.17)return null;
 return k*SLOT+(side==='L'?0:SLOT/2)+frac(seed*.618)*SLOT+(h-.5)*.1;
}
/** Typist seed from an actor id, so two people at their keyboards do not strike in step. */
export function typingSeed(id=''){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))%9973;return h;}
/** Strike times of one hand ('L' or 'R') of the typist `seed` in [t0, t1). */
export function typingStrikes(t0,t1,side,seed=0){
 const out=[];
 for(let k=Math.floor(t0/SLOT)-1;k<=Math.ceil(t1/SLOT)+1;k++){const s=slotStrike(k,side,seed);if(s!==null&&s>=t0&&s<t1)out.push(s);}
 return out;
}
const bump=(d,c,w)=>Math.max(0,1-((d-c)/w)**2);
/** Finger curl added to the typing curl (radians) and hand lift (m) at time t: up before a strike, down on it. */
export function typingMotion(t,side,seed=0){
 let curl=0,lift=0;
 for(const s of typingStrikes(t-.25,t+.1,side,seed)){
  const d=t-s;
  curl+=-.3*bump(d,-STRIKE_LEAD*.6,STRIKE_LEAD)+(d>=0&&d<.2?.5*Math.exp(-d/.045):0);
  lift+=.006*bump(d,-STRIKE_LEAD*.6,STRIKE_LEAD)-(d>=0&&d<.08?.003*(1-d/.08):0);
 }
 // The hand hovers a little over the keys, so the curled fingers land on them rather than in them.
 return {curl,lift:lift+.012};
}
// Finger curl at the knuckle and the middle joint: relaxed, and over the keys while typing.
const CURL={rest:[.3,.4],type:[.05,.12]};

/** Height of the lowest point of the legs (a sole, or a knee cap resting on the floor) over the ground
 * for a hip height and the two legs' [thigh, knee] angles; 0 when the figure stands on the floor. */
export function groundOffset(hipsY,lL,lR){
 const pivot=hipsY-RIG.hipDrop;
 let low=Infinity;
 for(const [thigh,knee] of [lL,lR]){
  const kneeY=pivot-RIG.thigh*Math.cos(thigh);
  low=Math.min(low,kneeY-.06,kneeY-RIG.shin*Math.cos(thigh+knee));
 }
 return low;
}

/** Apply a pose blend to the rig. phase drives locomotion cycles; time drives idle cycles. */
export function applyPose(actor,{from,to,blend,phase=0,time=0}){
 const a=POSES[from]??POSES.stand,b=POSES[to]??POSES.stand,p=blendPose(a,b,blend);
 const cycle=blend<.5?a.cycle:b.cycle;
 let lL=[...p.lL],lR=[...p.lR],aL=[...p.aL],aR=[...p.aR],bob=0,torso=p.torso,head=[...p.head];
 const s=Math.sin(phase),c=Math.cos(phase);
 if(cycle==='walk'||cycle==='walkLegs'||cycle==='walkLeft'||cycle==='run'){
  const amp=cycle==='run'?.9:.5;
  lL[0]+=s*amp;lR[0]-=s*amp;lL[1]+=Math.max(0,-c)*amp*.9;lR[1]+=Math.max(0,c)*amp*.9;
  if(cycle==='walk'||cycle==='run'){aL[0]-=s*amp*.8;aR[0]+=s*amp*.8;}
  if(cycle==='walkLeft')aL[0]-=s*amp*.8;
  bob=Math.abs(c)*.03;
 }
 const reading=(from==='readPlan'?1-blend:0)+(to==='readPlan'?blend:0);
 if(reading>0){
  const phase=time*1.4+typingSeed(actor.root.name)*.37;
  head[1]+=reading*.12*Math.sin(phase);
  torso+=reading*.022*Math.sin(phase-.7);
 }
 if(cycle==='type'){aL[0]+=Math.sin(time*19)*.05;aR[0]+=Math.sin(time*23+1)*.05;head[1]+=Math.sin(time*.9)*.06;}
 if(cycle==='shout'){torso+=Math.sin(time*9)*.03;}
 if(cycle==='bounce'){bob=Math.abs(Math.sin(time*7))*.08;aL[1]+=Math.sin(time*7)*.15;aR[1]-=Math.sin(time*7)*.15;}
 // Subtle breathing keeps static figures alive.
 torso+=Math.sin(time*1.7)*.012;
 // Standing poses keep the lowest foot (or a knee on the floor) on the ground: a pose's hipsY is only a
 // guess for its leg angles, and a crouch or kneel with a fixed hip height floats or sinks. Seated poses
 // are held by their seat; locomotion cycles by their own bob.
 const grounded=(a.seated||b.seated)?0:(a.cycle?0:1-blend)+(b.cycle?0:blend);
 const ground=grounded>0?groundOffset(p.hipsY,lL,lR)*grounded:0;
 actor.hips.position.y=p.hipsY+bob-ground;actor.torso.rotation.set(torso,0,0);
 orientHead(actor,head[0],head[1]);
 for(const [key,v] of [['L',aL],['R',aR]]){const arm=actor.arms[key];arm.shoulder.rotation.set(v[0],0,-v[1]);arm.elbow.rotation.set(v[2],0,0);arm.wrist.quaternion.identity();}
 for(const [key,v] of [['L',lL],['R',lR]]){const leg=actor.legs[key];leg.thigh.rotation.set(v[0],0,0,'ZXY');leg.knee.rotation.x=v[1];}
 // Fingers: the mitten plate curls towards the palm; typing adds the strikes.
 for(const key of ['L','R']){
  const f=actor.arms[key].fingers;if(!f)continue;
  const typing=cycle==='type',[k0,k1]=typing?CURL.type:CURL.rest,tap=typing?typingMotion(time,key,typingSeed(actor.root.name)).curl:0;
  f[0].rotation.x=k0+tap*.7;f[1].rotation.x=k1+tap*.5;
 }
 // Thigh contacts anchor the resting palms to the legs.
 for(const side of ['L','R']){
  const weight=p['thigh'+side]??0;if(weight<=0)continue;
  const point=actor.legs[side].thigh.localToWorld(new THREE.Vector3(0,-.28,.13));
  const palm=actor.root.getWorldQuaternion(new THREE.Quaternion()).multiply(
   new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2));
  solveArm(actor,side,point,weight,palm,[-.3,-1,-.1]);
  gripFingers(actor,side,[.08,.12],weight);
 }
 // Body-relative gestures follow the animated head at every point in the blend.
 for (const [name, offset] of Object.entries(FACE_GESTURES)) {
  const weight = (from === name ? 1 - blend : 0) + (to === name ? blend : 0);
  if (weight <= 0) continue;
  const {hint = ELBOW_OUT, ...hands} = Array.isArray(offset) ? {R: offset} : offset;
  for (const [side, at] of Object.entries(hands))
   solveArm(actor, side, actor.head.localToWorld(new THREE.Vector3(...at)), weight, null, hint);
 }
 const palmWeight=(isFacepalm(from)?1-blend:0)+(isFacepalm(to)?blend:0);
 if(palmWeight>0)placeFacepalm(actor,palmWeight);
 const screenHand=lerp(a.screenHand??0,b.screenHand??0,blend);
 if(screenHand>0){
  const point=actor.torso.localToWorld(new THREE.Vector3(.17,.40,.34));
  const orientation=actor.torso.getWorldQuaternion(new THREE.Quaternion()).multiply(PALM_TO_EYES);
  solveArm(actor,'R',point,screenHand,orientation,[-.85,.9,.35]);
 }
 actor.faceMesh.morphTargetInfluences[0] = (p.brow ?? 0) / .025;
 hangHair(actor);
}


/* ---------- Sockets and inverse kinematics ---------- */
const _v=new THREE.Vector3(),_w=new THREE.Vector3(),_q=new THREE.Quaternion(),_m=new THREE.Matrix4();
/** World-space actor socket: handR, handL, hands (midpoint), lap (top of both thighs), carry (in front of the chest), kneeL, kneeR. */
export function actorSocket(actor,name,target=new THREE.Vector3()){
 actor.root.updateMatrixWorld(true);
 if(BONE_SOCKETS[name]){const [bone,o]=BONE_SOCKETS[name];return (bone==='head'?actor.head:actor.torso).localToWorld(target.set(...o));}
 if(name==='offerR'||name==='offerL'){
  const hand=actor.arms[name.slice(-1)].hand.getWorldPosition(target);
  return hand.add(new THREE.Vector3(0,0,.12).applyQuaternion(actor.root.quaternion));
 }
 if(name==='handR')return actor.arms.R.hand.getWorldPosition(target);
 if(name==='handL')return actor.arms.L.hand.getWorldPosition(target);
 if(name==='hands'){actor.arms.L.hand.getWorldPosition(target);actor.arms.R.hand.getWorldPosition(_w);return target.add(_w).multiplyScalar(.5);}
 if(name==='lap'){
  // Between the thighs, at the height of their actual top surface (trousers included) along the
  // middle of the thigh, so what rests on the lap sits on it instead of sinking into it.
  actor.legs.L.thigh.localToWorld(target.set(0,-.3,.08));actor.legs.R.thigh.localToWorld(_w.set(0,-.3,.08));target.add(_w).multiplyScalar(.5);
  target.y=Math.max(thighTop(actor,'L'),thighTop(actor,'R'));
  return target;
 }
 if(name==='carry')return actor.torso.localToWorld(target.set(0,.32,.34));
 // Front of the knee, where a free hand rests in a crouch.
 if(name==='kneeL')return actor.legs.L.knee.localToWorld(target.set(0,.05,.11));
 if(name==='kneeR')return actor.legs.R.knee.localToWorld(target.set(0,.05,.11));
 if(name==='head')return actor.head.getWorldPosition(target);
 throw new Error(`Unknown actor socket "${name}"`);
}
export const handSocket=actorSocket;
export function fingertipWorld(actor,side){
 return actor.arms[side].fingers[1].localToWorld(new THREE.Vector3(0,-.04,0));
}

// Body sockets that carry an orientation: a held object can be attached to them with `orient`, so it
// turns with the bone (the head for the ears and the mouth, the torso for a resting hold). Offsets are in
// the bone's frame: +X the actor's right, +Y up, +Z forward.
const BONE_SOCKETS={
 eyes:['head',[0,.039,.151]],earR:['head',[.105,-.02,-.004]],earL:['head',[-.105,-.02,-.004]],mouth:['head',[0,-.072,.108]],
 readR:['torso',[.18,.40,.19]],restR:['torso',[.15,.32,.28]],restL:['torso',[-.15,.32,.28]],
 pocketR:['torso',[.24,.05,.12]],photoR:['torso',[.14,.42,.36]],
};
/** World position and orientation of an actor socket: hands follow the hand bone, ears the head. */
export function actorSocketFrame(actor,name){
 actor.root.updateMatrixWorld(true);
 const b=BONE_SOCKETS[name];
 if(b){const bone=b[0]==='head'?actor.head:actor.torso;return {p:bone.localToWorld(new THREE.Vector3(...b[1])),q:bone.getWorldQuaternion(new THREE.Quaternion())};}
 if(name==='handR'||name==='handL'){const hand=actor.arms[name.slice(-1)].hand;return {p:hand.getWorldPosition(new THREE.Vector3()),q:hand.getWorldQuaternion(new THREE.Quaternion())};}
 const bone=name==='head'?actor.head:actor.torso;
 return {p:actorSocket(actor,name),q:bone.getWorldQuaternion(new THREE.Quaternion())};
}
/** Close a hand's mitten fingers around a held object: `curl` [knuckle, middle] in radians, by `weight`. */
export function gripFingers(actor,side,curl,weight=1){
 const f=actor.arms[side].fingers;if(!f||!curl)return;
 f[0].rotation.x=lerp(f[0].rotation.x,curl[0],weight);f[1].rotation.x=lerp(f[1].rotation.x,curl[1],weight);
}

const _t=new THREE.Vector3();
/** Highest world point of a thigh's meshes over the middle stretch of the thigh (from .12 to .42 below the hip). */
function thighTop(actor,side){
 const thigh=actor.legs[side].thigh,knee=actor.legs[side].knee;let top=-Infinity;
 const inverse=_m.copy(thigh.matrixWorld).invert();
 thigh.traverse(n=>{
  if(!n.isMesh||n.userData.outline)return;
  // Stop at the knee: the shin hangs below it.
  for(let p=n;p&&p!==thigh;p=p.parent)if(p===knee)return;
  const pos=n.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   _t.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld);
   const local=_v.copy(_t).applyMatrix4(inverse);
   if(local.y<-.12&&local.y>-.42&&_t.y>top)top=_t.y;
  }
 });
 return top;
}

/** World position of a foot sole (bottom center of the shoe). */
export function soleWorld(actor,side,target=new THREE.Vector3()){return actor.legs[side].knee.localToWorld(target.set(0,-RIG.shin,RIG.soleZ));}

/**
 * Hanging hair: locks keep their upright rest orientation relative to the body's heading, so a
 * tilted head does not swing them out like stiff pigtails. `stiffness` is how much of the head's
 * tilt they still follow.
 */
const _hq=new THREE.Quaternion(),_yaw=new THREE.Quaternion(),_e=new THREE.Euler(),_up=new THREE.Quaternion();
export function hangHair(actor,stiffness=.25){
 const locks=actor.head.userData.locks;if(!locks?.length)return;
 actor.root.updateMatrixWorld(true);
 actor.head.getWorldQuaternion(_hq);
 _e.setFromQuaternion(_hq,'YXZ');_yaw.setFromEuler(_e.set(0,_e.y,0,'YXZ'));
 _up.copy(_hq).invert().multiply(_yaw); // head-local frame of an upright head with the same heading
 const tilt=new THREE.Quaternion().slerp(_up,1-stiffness);
 for(const lock of locks)lock.quaternion.copy(tilt).multiply(lock.userData.rest);
 actor.head.updateMatrixWorld(true);
}

/** Two-bone leg IK in the sagittal plane: place the sole at a world point. */
export function solveLeg(actor,side,soleTarget,weight=1,lateral=false){
 const leg=actor.legs[side];
 const local=actor.hips.worldToLocal(_v.copy(soleTarget));
 let vy=local.y-leg.thigh.position.y;
 if(lateral){
  leg.thigh.rotation.order='ZXY';leg.thigh.rotation.y=0;
  const vx=local.x-leg.thigh.position.x;
  leg.thigh.rotation.z=Math.atan2(vx,-vy);
  vy=-Math.hypot(vx,vy);
 }
 const vz=local.z-leg.thigh.position.z;
 const T=RIG.thigh,S=Math.hypot(RIG.shin,RIG.soleZ),d=Math.min(Math.max(Math.hypot(vy,vz),.08),T+S-1e-4);
 const a=Math.atan2(-vz,-vy);
 const alpha=Math.acos(clamp((T*T+d*d-S*S)/(2*T*d)));
 // The sole lies forward of the shin axis, so it reaches the target at an offset angle.
 const knee=Math.PI-Math.acos(clamp((T*T+S*S-d*d)/(2*T*S)))+Math.atan2(RIG.soleZ,RIG.shin);
 leg.thigh.rotation.x=lerp(leg.thigh.rotation.x,a-alpha,weight);
 leg.knee.rotation.x=lerp(leg.knee.rotation.x,knee,weight);
}

/**
 * Whole-body reach: when a hand target is beyond the arm, the body follows the hands. The hips
 * sink first (legs re-solved so the soles stay where they are), then the torso bends forward.
 * A seated body keeps its hips on the seat and only bends.
 * The smallest such adjustment that brings every target within arm's length is applied, scaled
 * by `weight`. Bounded by MIN_HIP_HEIGHT above the lower sole and MAX_LEAN; past those bounds the
 * hand simply falls short and the contact check reports it.
 */
const MIN_HIP_HEIGHT=.36,MAX_LEAN=1.05,REACH_SLACK=.01;
export function fitReach(actor,targets,weight=1,{seated=false}={}){
 if(!targets.length||weight<=0)return 0;
 actor.root.updateMatrixWorld(true);
 const reach=RIG.upper+RIG.fore-REACH_SLACK,shoulder=new THREE.Vector3();
 const need=()=>{let n=-Infinity;for(const {side,point,span=reach} of targets)n=Math.max(n,actor.arms[side].shoulder.getWorldPosition(shoulder).distanceTo(point)-span);return n;};
 if(need()<=0)return 0;
 const soles=['L','R'].map(side=>[side,soleWorld(actor,side)]);
 const hips=actor.hips.position.y,lean=actor.torso.rotation.x;
 const ground=Math.min(...soles.map(([,s])=>s.y)),hipWorld=actor.hips.getWorldPosition(new THREE.Vector3()).y;
 const drop=seated?0:Math.max(0,hipWorld-ground-MIN_HIP_HEIGHT),bend=Math.max(0,MAX_LEAN-lean);
 // Ways to follow the hands, each a path u in [0,1] over (sink, bend) fractions: bend only,
 // bend then sink, sink then bend. Sinking costs more than bending, so a waist-high target is
 // taken with a bend and a target on the ground with a squat.
 const PATHS={
  bend:u=>[0,u],
  bendThenSink:u=>[Math.max(0,u*2-1),Math.min(1,u*2)],
  sinkThenBend:u=>[Math.min(1,u*2),Math.max(0,u*2-1)],
 };
 const set=([sink,b])=>{
  actor.hips.position.y=hips-drop*sink;actor.torso.rotation.x=lean+bend*b;
  if(!seated)for(const [side,sole] of soles)solveLeg(actor,side,sole,1);
 };
 // Along a path the shortfall need not shrink steadily (sinking moves the shoulder away from a high
 // target), so scan for the first point that reaches, else the one that comes closest, then refine.
 const walk=path=>{
  const STEPS=20;let best=0,bestNeed=Infinity,found=-1;
  for(let i=0;i<=STEPS;i++){set(path(i/STEPS));const n=need();if(n<=0){found=i;break;}if(n<bestNeed-1e-4){bestNeed=n;best=i/STEPS;}}
  if(found<0)return {u:best,need:bestNeed};
  if(found===0)return {u:0,need:0};
  let lo=(found-1)/STEPS,hi=found/STEPS;for(let i=0;i<12;i++){const mid=(lo+hi)/2;set(path(mid));if(need()>0)lo=mid;else hi=mid;}
  return {u:hi,need:0};
 };
 const cost=(path,u)=>{const [sink,b]=path(u);return b*bend+sink*drop*4;};
 let pick=null;
 for(const path of seated||!drop?[PATHS.bend]:Object.values(PATHS)){
  const r=walk(path),c=cost(path,r.u);
  if(!pick||(r.need<=0&&(pick.need>0||c<pick.c))||(r.need>0&&pick.need>0&&r.need<pick.need))pick={...r,c,path};
 }
 const scaled=pick.path(pick.u).map(v=>v*weight);
 set(scaled);
 return pick.u*weight;
}

/** Two-bone arm IK: bring the hand center to a world point. The elbow bends forward and out. */
/** `elbowHint` is an optional [x,y,z] hint in torso space (x mirrored per side) for the side the elbow bends away from. */
export function solveArm(actor,side,handTarget,weight=1,orientation=null,elbowHint=null,turn=1,refineContact=true){
 const arm=actor.arms[side],sign=side==='R'?1:-1;
 // Interpolating bent and pronated poses can introduce a third Euler component.
 // The elbow hinges about X and rolls about Y; restore that manifold before IK.
 arm.elbow.rotation.z*=1-weight;
 // `turn` < 1: the palm is still on its way from the pose's orientation to the given one.
 if (orientation && turn < 1) orientation = arm.wrist.getWorldQuaternion(new THREE.Quaternion()).slerp(orientation, turn);
 if(!orientation){
  // A point target uses the full forearm-to-palm length below. Restore that
  // straight chain if an earlier clearance pass rotated the wrist.
  arm.wrist.quaternion.slerp(new THREE.Quaternion(),weight);
  arm.elbow.rotation.y*=1-weight;
 }
 const goal = _v.copy(handTarget);
 // An oriented palm rotates around the wrist. Solve to that wrist first.
 if (orientation) goal.sub(_w.copy(arm.hand.position).applyQuaternion(orientation));
 const v=actor.torso.worldToLocal(goal).sub(arm.shoulder.position);
 const U=RIG.upper,F=orientation ? -arm.wrist.position.y : RIG.fore;
 // Stop flexion before the forearm folds through the upper arm.
 const minSpan=Math.sqrt(U*U+F*F+2*U*F*Math.cos(2.68));
 const dist=v.length(),d=Math.min(Math.max(dist,minSpan),U+F-1e-4);
 const alpha=Math.acos(clamp((U*U+d*d-F*F)/(2*U*d)));
 const elbow=Math.PI-Math.acos(clamp((U*U+F*F-d*d)/(2*U*F)));
 // Basis: local -Y points at the target, local +Z (the bend side) leans forward and slightly outward.
 const y=v.clone().normalize().negate();
 const hint=(elbowHint?new THREE.Vector3(elbowHint[0]*sign,elbowHint[1],elbowHint[2]):new THREE.Vector3(-sign*.62,.85,.9)).normalize();
 let z=hint.sub(y.clone().multiplyScalar(hint.dot(y)));if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();
 const x=new THREE.Vector3().crossVectors(y,z).normalize();
 _m.makeBasis(x,y,z);_q.setFromRotationMatrix(_m);
 const bend=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),alpha);
 const ik=_q.clone().multiply(bend);
 // In torso space a humerus can lift in front and to its own side, but
 // extension behind the back and adduction across the chest have shorter arcs.
 const upper=new THREE.Vector3(0,-1,0).applyQuaternion(ik);
 const limited=upper.clone();
 limited.z=Math.max(limited.z,-.80);
 limited.x=sign*Math.max(sign*limited.x,-.77);
 if(limited.x!==upper.x||limited.z!==upper.z){
  // Keep the constrained components when returning to the unit sphere.
  limited.y=Math.sign(upper.y||-1)*Math.sqrt(Math.max(0,1-limited.x**2-limited.z**2));
  ik.premultiply(new THREE.Quaternion().setFromUnitVectors(upper,limited.normalize()));
 }
 arm.shoulder.quaternion.slerp(ik,weight);
 arm.elbow.rotation.x=lerp(arm.elbow.rotation.x,-elbow,weight);
 if (orientation) {
  // Pronation belongs along the forearm. Apply the longitudinal component
  // there before asking the wrist for the remaining bend.
  arm.elbow.rotation.y=0;
  const local=arm.elbow.getWorldQuaternion(_q).invert().multiply(orientation);
  const roll=2*Math.atan2(local.y,local.w);
  const wrapped=Math.atan2(Math.sin(roll),Math.cos(roll));
  arm.elbow.rotation.y=THREE.MathUtils.clamp(wrapped,-1.55,1.55)*weight;
  const wrist=arm.elbow.getWorldQuaternion(_q).invert().multiply(orientation);
  const maxBend=1.48,angle=wrist.angleTo(new THREE.Quaternion());
  if(angle>maxBend)wrist.slerp(new THREE.Quaternion(),1-maxBend/angle);
  arm.wrist.quaternion.slerp(wrist,weight);
  if(angle>maxBend&&weight===1&&refineContact){
   // The wrist stop changes the palm offset. Solve once for the orientation
   // the joint actually attained, keeping the contact point on the object.
   const attained=arm.wrist.getWorldQuaternion(new THREE.Quaternion());
   solveArm(actor,side,handTarget,1,attained,elbowHint,1,false);
  }
 }
}

/** Turn the head toward a world point; yaw and pitch are clamped to a natural range. */
export function lookAt(actor,point,weight=1){
 const {pitch:p0=0,yaw:y0=0}=actor.head.userData;
 orientHead(actor,0,0);actor.root.updateMatrixWorld(true);
 const local=actor.neck.worldToLocal(_v.copy(point)).sub(actor.head.position);
 const yaw=clampRange(Math.atan2(local.x,local.z),-1.1,1.1),pitch=clampRange(-Math.atan2(local.y,Math.hypot(local.x,local.z)),-.5,.45); // further down the eyes do the work
 orientHead(actor,lerp(p0,pitch,weight),lerp(y0,yaw,weight));
}
// Nodding happens at the top of the spine, behind and below the face, not around the nose: the head
// rotates about this point (head space), and the neck takes part of the pitch by bending at its base.
// Turning around the face centre swings the chin back into the neck when the figure looks down.
const ATLAS=new THREE.Vector3(0,-.075,-.045),NECK_SHARE=.5,_atlas=new THREE.Vector3(),_nod=new THREE.Quaternion(),_nodE=new THREE.Euler();
export function orientHead(actor,pitch,yaw){
 const head=actor.head;head.userData.base??=head.position.clone();head.userData.pitch=pitch;head.userData.yaw=yaw;
 // Looking up keeps the old turn about the head centre: lifting the chin about the atlas bares the neck.
 const down=Math.max(0,pitch);
 actor.neck.rotation.x=down*NECK_SHARE;
 head.rotation.set(pitch-down*NECK_SHARE,yaw,0);
 _nod.setFromEuler(_nodE.set(down*(1-NECK_SHARE),0,0));
 head.position.copy(head.userData.base).add(ATLAS).sub(_atlas.copy(ATLAS).applyQuaternion(_nod));
}
const clamp=x=>Math.min(1,Math.max(-1,x));
const clampRange=(x,a,b)=>Math.min(b,Math.max(a,x));
