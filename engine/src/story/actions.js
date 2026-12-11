/**
 * Action verbs compile into timeline keyframes, so a story reads like a storyboard:
 *
 *   actions: {
 *     moxie: [
 *       {do:'place', at:'@stoop.front'},
 *       {do:'sit', on:'stoop.step2'},
 *       {do:'putOn', item:'laptop', on:'moxie.lap', by:'base', rotation:[0,Math.PI,0]},
 *       {do:'type', on:'laptop', dur:3},
 *       {at:20, do:'stand', to:[0.4,6]},
 *       {do:'walk', to:[-3,5.9]},
 *     ],
 *     truck: [{at:23.5, do:'drive', from:[-45,2.2], to:[25,2.2], dur:6}],
 *   }
 *
 * Each entity's list runs in order. `at` starts an action at an absolute time (waiting if needed).
 * Durations default per verb; walks derive theirs from distance and speed.
 * Positions: [x,z] (height from supports), [x,y,z], or '@anchor'.
 *
 * Actor verbs: place, walk, approach, sit, stand, pose, wait, turn, look, reach, push, type, pickUp, putDown, putOn, give, receive, raiseToMouth.
 *
 * `approach` walks up to a resting prop and takes a pose there, optionally with hands on its sockets:
 *   {do:'approach', to:'box1', pose:'crouch', reach:{R:'box1.lidEdge'}, ry:Math.PI}
 * The stop point is not authored. createTimeline solves it: the closest stand-off along the approach
 * heading (`ry`, default: from where the walk starts towards the prop) where no limb enters a prop
 * and every reached socket is within the hand's reach, over the whole stay until the actor's next move.
 * Prop verbs:  place, move, drive, drop, attach, set, open, close, show, hide, wait.
 *
 * `move` takes a free prop from where it is to `to` ([x,z] or [x,y,z]) over `dur` seconds, turning to `ry`
 * on the way, along an `arc` (metres of lift, 0 for a straight carry), eased by `ease` (default inOut).
 * It is in flight the whole way, so a block carried in two hands or tossed onto a pile is not floating:
 *   {at:31.85, do:'move', to:[1297.6,.6,4.4], ry:.9, dur:.42, arc:.35}
 */
import { MOUTH_GESTURE_DURATION } from './mouth-gesture.js';

const PI=Math.PI;
export const WALK_SPEED=1.3, WALK_BLEND_IN=.25, WALK_BLEND_OUT=.3;

export function compileActions(story,location,resolved={}){return compileStory(story,location,resolved).tracks;}

/**
 * Compile actions to tracks. `resolved` maps approach keys ('actor#index') to solved stop points
 * {p:[x,z], ry}; unresolved approaches compile to nothing positional and are listed in `approaches`
 * with the time they start, so createTimeline can solve them.
 */
export function compileStory(story,location,resolved={}){
 const out={},approaches=[];const push=(id,k)=>(out[id]??=[]).push(k);
 const anchors=location.anchors??{};
 const xz=p=>{if(typeof p==='string'){const a=anchors[p.replace(/^@/,'')];if(!a)throw new Error(`Unknown anchor "${p}"`);return [a.p[0],a.p[1]];}return p.length===3?[p[0],p[2]]:[p[0],p[1]];};
 const pos=p=>typeof p==='string'?xz(p):p; // keep [x,y,z] explicit, anchors become [x,z]
 const state={}; // per entity: {t, at:[x,z], ry, reaching}

 for(const [id,list] of Object.entries(story.actions??{})){
  const s=state[id]={t:0,at:null,ry:0,reaching:false,holding:null};let pending=null;
  for(const [index,raw] of list.entries()){
   const a={...raw};
   // An approach must be over before the next action that has its own start time.
   if(pending&&typeof a.at==='number')pending.nextAt=Math.min(pending.nextAt??Infinity,a.at);
   if(a.at!==undefined&&typeof a.at==='number'){s.t=Math.max(s.t,a.at);}
   // Prop state cues keep their authored absolute times, including unordered channels.
   const t=a.do==='set'&&typeof a.at==='number'?a.at:s.t;const verb=a.do;
   // An approach's stay ends where the actor next moves.
   if(pending&&MOVES.has(verb)){pending.end=t;pending=null;}
   const clearReach=k=>{if(s.reaching&&k.reach===undefined&&k.pose){k.reach=null;s.reaching=false;}return k;};
   switch(verb){
    case 'place':{
     const k={t,cut:true,face:false};
     if(a.seat){k.seat=a.seat;const an=anchors[a.seat];s.at=[an.p[0],an.p[1]];k.ry=a.ry??an.ry;}
     else if(a.p??a.to){k.p=pos(a.p??a.to);s.at=xz(k.p);const an=typeof (a.p??a.to)==='string'?anchors[(a.p??a.to).replace(/^@/,'')]:null;k.ry=a.ry??an?.ry??s.ry;}
     if(a.ry!==undefined)k.ry=a.ry;
     k.push=null;
     if(a.pose){k.pose=a.pose;k.blend=a.blend??.001;} // a placement is a cut: the pose switches instantly
     if(a.visible!==undefined)k.visible=a.visible;else k.visible=true;
     if(a.attach)k.attach=a.attach;else k.release=true;if(a.set){k.set=a.set;k.dur=.001;} // a placement is a cut: state changes instantly
     // A held item set down: `travel` carries it from the hand to its place instead of a cut.
     if(a.travel){k.travel=a.travel;k.travelArc=a.arc;delete k.cut;}
     s.ry=k.ry??s.ry;push(id,clearReach(k));s.t+=a.dur??0;break;
    }
    case 'walk':{
     const points=[...(a.via??[]),a.to].map(pos);let tt=t;
     push(id,clearReach({t:tt,pose:a.pose??'walk',blend:WALK_BLEND_IN}));
     for(const p of points){const q=xz(p),d=Math.hypot(q[0]-s.at[0],q[1]-s.at[1]);tt+=d/(a.speed??WALK_SPEED);s.ry=Math.atan2(q[0]-s.at[0],q[1]-s.at[1]);push(id,{t:tt,p,ease:'linear',planted:a.planted===true});s.at=q;}
     push(id,{t:tt,pose:a.endPose??'stand',blend:WALK_BLEND_OUT});
     if(a.ry!==undefined){push(id,{t:tt+.01,ry:a.ry});s.ry=a.ry;}
     s.t=tt+(a.settle??.15);break;
    }
    case 'approach':{
     const key=`${id}#${index}`,r=resolved[key];
     const request={key,actor:id,target:a.to,t,ry:a.ry,reach:a.reach??null,end:Infinity};approaches.push(request);pending=request;
     if(r){
      const q=r.p,d=s.at?Math.hypot(q[0]-s.at[0],q[1]-s.at[1]):0,tt=t+d/(a.speed??WALK_SPEED);
      if(d>.01){push(id,clearReach({t,pose:a.walkPose??'walk',blend:.25}));push(id,{t:tt,p:q,ease:'linear'});}
      else push(id,{t,p:q,face:false});
      push(id,{t:tt+.01,ry:r.ry});s.at=q;s.ry=r.ry;
      push(id,{t:tt+.02,pose:a.pose??'stand',blend:a.blend??.3,reach:a.reach??null,reachBlend:a.reachBlend??a.blend??.3});
      s.reaching=Boolean(a.reach);request.arrive=tt+.02;s.t=tt+.02+(a.dur??0);
     }
     break;
    }
    case 'sit':{
     const an=anchors[a.on];if(!an)throw new Error(`Unknown seat "${a.on}"`);const dur=a.dur??.8;
     push(id,{t,ry:an.ry});
     push(id,clearReach({t:t+.3,pose:a.pose??'sit',blend:dur}));
     push(id,{t:t+.3+dur,seat:a.on,face:false,ease:'inOut'});
     s.at=[an.p[0],an.p[1]];s.ry=an.ry;s.t=t+.3+dur;break;
    }
    case 'stand':{
     // Getting up from a seat: the hips slide forward off the seat first, then the legs straighten, so the
     // body never passes through the seat or its back.
     const dur=a.dur??.8,to=pos(a.to),q=xz(to),from=s.at??q;
     const edge=[from[0]+(q[0]-from[0])*.4,from[1]+(q[1]-from[1])*.4];
     push(id,clearReach({t,pose:'sitLook',blend:dur*.3}));
     push(id,{t:t+dur*.35,p:edge,face:false,ease:'inOut'});
     push(id,{t:t+dur*.35,pose:'stand',blend:dur*.65});
     push(id,{t:t+dur*1.0,p:to,face:false,ease:'inOut'});
     s.at=xz(to);s.t=t+dur;break;
    }
    case 'pose':push(id,clearReach({t,pose:a.pose,blend:a.blend??.3,...(a.push!==undefined?{push:a.push}:{}),...(a.reach!==undefined?{reach:a.reach}:{})}));if(a.reach)s.reaching=true;s.t+=a.dur??0;break;
    case 'wait':s.t+=a.dur??1;break;
    case 'turn':push(id,{t,ry:a.ry});s.ry=a.ry;s.t+=a.dur??.35;break;
    case 'look':push(id,{t,look:a.at??null});s.t+=a.dur??0;break;
    case 'reach':push(id,{t,reach:a.R||a.L?{...(a.R?{R:a.R}:{}),...(a.L?{L:a.L}:{})}:null,reachBlend:a.blend??.35});s.reaching=Boolean(a.R||a.L);s.t+=a.dur??0;break;
    case 'push':{
     push(id,{t,pose:'walk',blend:a.blend??.25,reach:{L:`${a.item}.handleL`,R:`${a.item}.handleR`},reachBlend:a.blend??.25,push:{item:a.item,back:a.back??.85}});
     s.reaching=true;break;
    }
    case 'type':{
     push(id,{t,pose:a.pose??'type',blend:a.blend??.4,reach:{L:`${a.on}.keysL`,R:`${a.on}.keysR`},reachBlend:a.blend??.4});s.reaching=true;s.t+=a.dur??0;break;
    }
    case 'putOn':{ // place an item onto an actor or prop socket instantly (e.g. a laptop on the lap)
     push(a.item,{t,attach:{to:a.on.split('.')[0],socket:a.on.split('.')[1],by:a.by,rotation:a.rotation},visible:true});
     s.t+=a.dur??0;break;
    }
    case 'pickUp':{
     const dur=a.dur??1.2,hands=a.hands??'both',hold=a.hold??(hands==='both'?'carry':`hand${hands}`);
     const grips=hands==='both'?{L:`${a.item}.gripL`,R:`${a.item}.gripR`}:{[hands]:`${a.item}.${a.grip??'handle'}`};
     // Crouching for a one-handed pick-up, the free hand rests on its knee.
     if(hands!=='both'&&a.low!==false){const free=hands==='R'?'L':'R';grips[free]=`${id}.knee${free}`;}
     push(id,{t,pose:a.low===false?'stand':'crouch',blend:dur*.4,reach:grips,reachBlend:dur*.4});
     const grab=t+dur*.5;
     // The item turns from how it lay into the hold while the hand lifts it.
     push(a.item,{t:grab,travel:dur*.12,travelArc:.025,attach:{to:id,socket:hold,by:a.by??(hold==='carry'?'center':a.grip??'handle'),...(a.orient?{orient:true,rotation:a.rotation}:{rotation:a.rotation??(hold==='carry'?[0,0,0]:[-PI/2,0,0])}),settle:{at:grab,dur:dur*.45}},visible:true});
     s.holding={item:a.item,hold,rotation:a.rotation??(hold==='carry'?[0,0,0]:[-PI/2,0,0])};
     if(hold==='carry'){push(id,{t:grab+.05,pose:'carry',blend:dur*.45});s.reaching=true;}
     else{push(id,{t:grab+.05,pose:'holdR',blend:dur*.45,reach:null,reachBlend:.25});s.reaching=false;}
     s.t=t+dur;break;
    }
    case 'raiseToMouth':{
     const item=a.item??s.holding?.item;
     if(!item)throw new Error(`"${id}" needs a held item to raise to their mouth`);
     push(id,{t,mouthGesture:item});
     s.t=t+MOUTH_GESTURE_DURATION;break;
    }
    case 'putDown':{
     const dur=a.dur??1.1,release=t+dur*.55;
     // Items carried in front keep both hands on their grips; hand-held items simply follow the hand.
     const grips=s.holding?.hold==='carry'?{L:`${a.item}.gripL`,R:`${a.item}.gripR`}:undefined;s.holding=null;
     push(id,{t,pose:a.low===false?'give':'crouch',blend:dur*.5,...(grips?{reach:grips,reachBlend:.3}:{})});
     if(typeof a.on==='string'&&a.on.includes('.')&&!a.on.startsWith('@')){const [host,socket]=a.on.split('.');push(a.item,{t:release,attach:{to:host,socket,by:a.by,rotation:a.rotation}});}
     else push(a.item,{t:release,release:true,p:pos(a.on),ry:a.ry??s.ry,face:false,cut:true});
     push(id,{t:release+.05,reach:null,reachBlend:.3});
     push(id,{t:release+.1,pose:'stand',blend:dur*.4});
     s.reaching=false;s.t=t+dur;break;
    }
    case 'give':{ // hand an item to another actor face to face
     const dur=a.dur??1.2,swap=t+dur*.5;
     // The giver holds the item out; it follows the giver's hand. The receiver reaches for its grip.
     push(id,clearReach({t,pose:'give',blend:dur*.4,reach:null,reachBlend:.2}));
     push(a.to,{t,reach:{R:`${a.item}.${a.grip??'handle'}`},reachBlend:dur*.45});
     // The item keeps its world orientation through the swap, then turns with the receiver.
     const held=s.holding?.item===a.item?s.holding:null;
     const source=out[a.item]?.findLast(key=>key.t<=t&&key.attach?.to===id)?.attach;
     if(held&&source&&/^hand[LR]$/.test(held.hold)){
      push(a.item,{t,attach:{...source,offer:{at:t,dur:swap-t}}});
     }
     push(a.item,{t:swap,travel:dur*.15,travelArc:0,attach:{to:a.to,socket:'handR',by:a.grip??'handle',rotation:a.rotation??held?.rotation??[-PI/2,0,0],...(held?{align:{from:id,at:swap}}:{})}});
     // At the swap the receiver's hand is on the grip, which is in the giver's hand; it eases away from there.
     const hold=s.holding?.item===a.item?s.holding.hold:'handR';
     const from=source&&held&&/^hand[LR]$/.test(hold)?'offer'+hold.slice(-1):hold;s.holding=null;
     push(a.to,{t:swap,reach:{R:`${id}.${from}`},reachBlend:.001});
     push(id,{t:swap+.05,pose:a.endPose??'stand',blend:.5});
     push(a.to,{t:swap+.05,reach:null,reachBlend:.3,pose:'holdR',blend:.4});
     s.t=t+dur;break;
    }
    case 'receive':{ // receiver-driven handover: starts when the receiver is in place; the giver's track gets matching keys
     const dur=a.dur??.8,swap=t+dur*.5,grip=a.grip??'handle';
     push(a.from,{t,pose:'give',blend:dur*.4,reach:{R:`${a.item}.${grip}`},reachBlend:dur*.4});
     push(id,clearReach({t,reach:{R:`${a.item}.${grip}`},reachBlend:dur*.45,pose:'give',blend:dur*.4}));
     push(a.item,{t:swap,attach:{to:id,socket:'handR',by:grip,rotation:a.rotation??[-PI/2,0,0]}});
     push(a.from,{t:swap+.05,reach:null,reachBlend:.3,pose:a.giverPose??'stand',blend:.4});
     push(id,{t:swap+.05,reach:null,reachBlend:.25,pose:'holdR',blend:.35});
     s.t=t+dur;break;
    }
    // Prop verbs
    case 'move':{
     const last=(out[id]??[]).findLast(k=>k.p);
     if(!last)throw new Error(`"${id}" needs a place before it can move`);
     const dur=a.dur??.5,p=pos(a.to);
     push(id,{t,p:last.p,ry:s.ry,face:false});
     push(id,{t:t+dur,p,ry:a.ry??s.ry,spin:true,arc:a.arc??0,airborne:true,ease:a.ease??'inOut',face:false});
     s.at=xz(p);s.ry=a.ry??s.ry;s.t=t+dur;break;
    }
    case 'drive':{
     const dur=a.dur??Math.hypot(a.to[0]-a.from[0],a.to[1]-a.from[1])/(a.speed??12);
     push(id,{t,p:a.from,ry:a.ry??0,face:false,cut:true,visible:true});
     push(id,{t:t+dur,p:a.to,face:false,ease:a.ease??'linear'});
     s.at=a.to;s.t=t+dur;break;
    }
    case 'drop':{ // fall from a socket (e.g. a truck's cargo door), bounce once, settle on supports
     const dur=a.dur??.8,to=a.to,from=a.from;
     push(id,{t,release:true,visible:true,pfrom:from,face:false,ry:a.ry??s.ry});
     const mid=a.mid??[to[0]-(a.drift??.6),to[1]-.9];
     push(id,{t:t+dur*.56,p:mid,arc:a.arc??.6,face:false});
     push(id,{t:t+dur,p:to,arc:(a.arc??.6)*.45,face:false});
     s.at=to;s.t=t+dur;break;
    }
    // `orient` turns the item with the bone of an actor socket; `travel` moves it there over that time.
    case 'attach':push(id,{t,attach:{to:a.to,socket:a.socket,by:a.by,offset:a.offset,rotation:a.rotation,...(a.orient?{orient:true}:{})},visible:a.visible??true,...(a.travel?{travel:a.travel,travelArc:a.arc}:{})});s.t+=a.dur??0;break;
    case 'set':push(id,{t,set:a.state,dur:a.dur});s.t=Math.max(s.t,t+(a.dur??0));break;
    case 'open':push(id,{t,set:{open:a.amount??1},dur:a.dur??.6});s.t+=a.dur??.6;break;
    case 'close':push(id,{t,set:{open:0},dur:a.dur??.6});s.t+=a.dur??.6;break;
    case 'show':push(id,{t,visible:true});break;
    case 'hide':push(id,{t,visible:false});break;
    default:throw new Error(`Unknown action "${verb}" for "${id}"`);
   }
  }
 }
 // Explicit tracks merge with compiled ones.
 for(const [id,keys] of Object.entries(story.tracks??{}))(out[id]??=[]).push(...keys);
 for(const r of approaches)r.end=Math.min(r.end,story.duration);
 return {tracks:out,approaches};
}
const MOVES=new Set(['place','walk','approach','sit','stand']);
