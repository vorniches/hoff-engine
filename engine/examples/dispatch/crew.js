import * as T from 'three';
import { createActor,applyPose,solveArm,soleWorld,typingMotion,typingSeed } from '../../src/actors/index.js';
import { createSmokeBreak } from './smoke-break.js';
import { createFootwork } from './footwork.js';
import { block,photoMat } from '../../src/story/look/blocks.js';

const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
export function ground(actor){
  actor.root.updateMatrixWorld(true);
  actor.root.position.y-=Math.min(soleWorld(actor,'L').y,soleWorld(actor,'R').y);
  actor.root.updateMatrixWorld(true);
}
export function buildCrew(scene,station){
  const make=(id,kit,color,hair,x,z,ry)=>{
    const a=createActor({id,workwear:kit,texturedSkin:true,appearance:{seed:id,outfit:'workshirt'},style:{sleeves:'long'},top:color,bottom:'#425051',hair,skin:kit==='courier'?'#bc8c6d':'#e2b798'});
    a.root.position.set(x,0,z);a.root.rotation.y=ry;scene.add(a.root);return a;
  };
  const operator=make('desk operator','inspector','#4f7974','short',-3.72,-1.14,Math.PI);
  const fitter=make('pump fitter','mechanic','#aa6040','buzz',4.75,-3.16,Math.PI);
  const runner=make('manifest courier','courier','#a9824d','ponytail',-5.95,1.95,0);
  const guard=make('platform dispatcher','inspector','#344f63','short',1.66,-8.81,Math.PI);
  const smoker=make('worker on break','courier','#6a6859','short',-3.78,-8.58,.94);
  const smokeBreak=createSmokeBreak(smoker,scene);
  const signal=new T.Group();guard.arms.R.hand.add(signal);
  const enamel=photoMat('metal-panels',{color:'#4a5152'});
  block(.035,.25,.04,enamel,{parent:signal,y:-.12});
  const lantern=new T.Mesh(new T.CylinderGeometry(.075,.075,.135,8),new T.MeshBasicMaterial({color:'#9cddb0'}));
  lantern.position.y=-.26;signal.add(lantern);
  block(.16,.033,.15,enamel,{parent:signal,y:-.34});
  const packet=new T.Group();scene.add(packet);
  const canvas=photoMat('fabric',{color:'#976939'}),binding=photoMat('rubber-cup',{color:'#4d4034'});
  block(.38,.25,.24,canvas,{parent:packet});
  for(const x of [-.13,.13])block(.03,.256,.25,binding,{parent:packet,x});
  block(.13,.07,.003,photoMat('paper'),{parent:packet,z:.124});
  const caseAt=new T.Vector3(),runnerFeet=createFootwork(runner);
  let lastTime=0;
  function courier(t){
    const lap=Math.floor(t/8),u=t%8;
    const xa=lap%2?-2.88:-5.95,xb=lap%2?-5.95:-2.88;
    const travel=Math.sign(xb-xa)*Math.PI/2;
    const progress=T.MathUtils.clamp((u-2)/3.5,0,1);
    const previousX=runner.root.position.x;
    runner.root.position.set(T.MathUtils.lerp(xa,xb,progress),0,1.95);
    runner.root.rotation.y=travel*smooth((u-1.3)/.7)*(1-smooth((u-5.5)/.7));
    const reach=u<2?1-smooth((u-.55)/.9):smooth((u-6.15)/.8);
    const stride=smooth((u-1.8)/.35)*(1-smooth((u-5.4)/.4));
    applyPose(runner,{from:'carry',to:reach>.01?'crouch':'carryWalk',blend:reach>.01?reach:stride,phase:progress*15,time:t});
    const dt=Math.max(.001,t-lastTime);lastTime=t;
    runnerFeet.update(dt,(runner.root.position.x-previousX)/dt,0,false);
    const carried=runner.root.localToWorld(new T.Vector3(0,1.02,.29));
    const onBench=new T.Vector3(u<4?xa:xb,.716,2.40);
    caseAt.copy(carried).lerp(onBench,reach);
    packet.position.copy(caseAt);packet.rotation.y=runner.root.rotation.y;
    for(const [side,sign] of [['L',-1],['R',1]]){
      const target=packet.localToWorld(new T.Vector3(sign*.175,.03,0));
      solveArm(runner,side,target,1);
    }
  }
  return {people:[operator,fitter,runner,guard,smoker],update(t){
    smokeBreak(t);
    const trainTime=t%27;
    const signalWeight=smooth((trainTime-13)/.8)*(1-smooth((trainTime-17)/1.2));
    const watch=smooth((trainTime-6)/1.4)*(1-smooth((trainTime-11.2)/1.1));
    guard.root.rotation.y=Math.PI+.62*Math.sin(t*.3)*(1-signalWeight);
    applyPose(guard,{from:watch>.1?'lookDown':'stand',to:'pointFwd',blend:signalWeight,time:t});
    ground(guard);
    station.impeller.rotation.z=-t*2.3;
    const cycle=t%12,checking=smooth((cycle-7)/.6)*(1-smooth((cycle-10.5)/.9));
    applyPose(operator,{from:'type',to:'sitThink',blend:checking,time:t});
    operator.root.position.y=.448+.12-.5;
    for(const side of ['L','R']){
      const ref=station.keyboard.sockets['keys'+side];
      const target=station.keyboard.root.localToWorld(new T.Vector3(...ref));
      target.y+=typingMotion(t,side,typingSeed(operator.id)).lift;
      solveArm(operator,side,target,1-checking);
    }
    station.crt.update({screen:'queue',typed:Math.min(60,Math.floor(cycle*10)),value:Math.floor(t/12)+1},t);
    station.printer.update({printed:.2+.8*smooth((cycle-7)/2.5),printing:cycle>7&&cycle<9.5?1:0},t);
    const pause=smooth((t%9-5.4)/.6)*(1-smooth((t%9-7.6)/.9));
    applyPose(fitter,{from:'readPlan',to:'lookDown',blend:pause,time:t});ground(fitter);
    const turn=Math.sin(Math.min(t%9,5.4)*Math.PI*2/5.4)*.76;
    station.wheel.rotation.z=turn;station.needle.rotation.z=-.30-turn*.82;
    for(const [side,sign] of [['L',1],['R',-1]]){
      const target=station.wheel.localToWorld(new T.Vector3(sign*.17,.065,.025));
      solveArm(fitter,side,target,1-pause*.9);
    }
    courier(t);
  }};
}
