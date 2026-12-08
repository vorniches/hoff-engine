import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const source=fileURLToPath(new URL('../../src/story/',import.meta.url));
const url=process.env.SHORTS_URL??'http://localhost:5181';
test.beforeEach(async({page})=>{
 await page.goto(url+'/stories/phone-handover/script.json');
 await page.evaluate(async source=>{
  const {default:story}=await import('/stories/phone-handover/story.js');
  const {buildWorld,createTimeline}=await import('/@fs'+source+'build.js');
  window.episode=(change=()=>{})=>{
   const s=structuredClone(story);change(s);
   const world=buildWorld(s);
   return createTimeline(s,world);
  };
 },source);
});

test('extraction carries the handset through the mouth before changing hands',async({page})=>{
 const result=await page.evaluate(()=>{
  const t=episode(),[pickup,transfer]=t.events,box=t.world.props.envelope,phone=t.world.props.phone;
  const local=(ref)=>box.root.worldToLocal(t.socketWorld(ref)).z;
  t.evaluate(0);
  const contained=t.holders.get('phone').inside;
  const before=local('phone.ear');
  const sample=u=>{
   const pull=t.spans.find(s=>s.start===pickup.time);
   t.evaluate(pull.start+(pull.end-pull.start)*u);
   return [local('phone.ear'),t.holders.get('phone').actor];
  };
  const path=[.1,.3,.5,.7,.9].map(sample);
  t.evaluate(transfer.time-.00001);
  const old=phone.root.matrixWorld.toArray(),giver=t.holders.get('phone').actor;
  t.evaluate(transfer.time);
  const newPose=phone.root.matrixWorld.toArray(),buyer=t.holders.get('phone').actor;
  t.evaluate(t.duration);
  const ear=t.socketWorld('phone.ear').distanceTo(t.socketWorld('buyer.earR'));
  return {contained,before,mouth:box.pocket.mouth,path,giver,buyer,
   jump:Math.max(...old.map((v,i)=>Math.abs(v-newPose[i]))),ear};
 });
 expect(result.contained).toBe('envelope');
 expect(result.before).toBeLessThan(result.mouth);
 expect(result.path.at(-1)[0]).toBeGreaterThan(result.mouth);
 expect(result.path.map(([z])=>z)).toEqual(result.path.map(([z])=>z).sort((a,b)=>a-b));
 expect(result.path.every(([,owner])=>owner==='seller')).toBe(true);
 expect([result.giver,result.buyer]).toEqual(['seller','buyer']);
 expect(result.jump).toBeLessThan(.0001);
 expect(result.ear).toBeLessThan(.02);
});

test('a remote buyer walks into reach and an occupied hand retains its own item',async({page})=>{
 const result=await page.evaluate(()=>{
  const far=episode(s=>{s.layout.buyer.position[2]+=.7;});
  const start=far.world.actors.buyer.root.position.clone();
  far.evaluate(far.events[1].time);
  const distance=far.world.actors.buyer.root.position.distanceTo(start);
  const busy=episode(s=>{
   s.props.second={kind:'candyPhone'};
   s.layout.second={hand:{actor:'buyer',side:'R'}};
  });
  busy.evaluate(busy.duration);
  return [distance,far.holders.get('phone').actor,busy.holders.get('phone').actor,
   busy.holders.get('second').actor,busy.events.map(e=>e.actor)];
 });
 expect(result[0]).toBeGreaterThan(.5);
 expect(result.slice(1)).toEqual(['buyer','seller','buyer',['seller']]);
});

test('table relocation changes extraction geometry, camera relocation preserves the world',async({page})=>{
 const result=await page.evaluate(()=>{
  const normal=episode(),moved=episode(s=>{s.locationOptions.tableAt[0]+=.32;});
  const camera=episode(s=>{for(const shot of s.camera)shot.from.p[0]-=1;});
  const pose=t=>[...t.world.props.phone.root.matrixWorld.toArray(),
   ...Object.values(t.world.actors).flatMap(a=>Object.values(a.arms).flatMap(arm=>arm.hand.matrixWorld.toArray()))];
  const dx=moved.world.props.phone.root.position.x-normal.world.props.phone.root.position.x;
  moved.evaluate(moved.duration);
  let largest=0;
  for(let time=0;time<=normal.duration;time+=.2){
   normal.evaluate(time);camera.evaluate(time);
   const a=pose(normal),b=pose(camera);
   largest=Math.max(largest,...a.map((v,i)=>Math.abs(v-b[i])));
  }
  return [dx,moved.holders.get('phone').actor,largest];
 });
 expect(result[0]).toBeCloseTo(.32,8);expect(result[1]).toBe('buyer');expect(result[2]).toBeLessThan(1e-8);
});

test('direct and reverse seeks into a two-person transfer reproduce both hands and the handset',async({page})=>{
 const error=await page.evaluate(()=>{
  const tl=episode(),swap=tl.events[1].time,begin=tl.spans.find(s=>s.end===swap).start;
  const mid=(begin+swap)/2;
  const capture=()=>[...tl.world.props.phone.root.matrixWorld.elements,
   ...Object.values(tl.world.actors).flatMap(a=>[...a.arms.R.hand.matrixWorld.elements,...a.arms.R.fingers[1].matrixWorld.elements])];
  for(let time=0;time<mid;time+=1/24)tl.evaluate(time);
  tl.evaluate(mid);const continuous=capture();
  tl.evaluate(tl.duration);tl.evaluate(mid);
  const reverse=capture(),fresh=episode();fresh.evaluate(mid);
  return Math.max(...continuous.map((v,i)=>Math.abs(v-reverse[i])),
   ...fresh.world.props.phone.root.matrixWorld.elements.map((v,i)=>Math.abs(v-continuous[i])));
 });
 expect(error).toBeLessThan(1e-8);
});

test('the original defect sightline sees the mouth, fingers and emerging handset',async({page})=>{
 const samples=await page.evaluate(async three=>{
  const {Vector3,Raycaster,PerspectiveCamera}=await import(three);
  const t=episode(),world=t.world,phone=world.props.phone.root,envelope=world.props.envelope.root;
  const fingers=world.actors.seller.arms.R.fingers[0];
  const camera=new PerspectiveCamera(46,9/16,.05,30);
  camera.position.set(.55,1.5,1.55);camera.lookAt(-.05,.9,-.35);camera.updateMatrixWorld(true);
  const meshes=[];world.scene.traverse(n=>{if(n.isMesh&&!n.userData.outline)meshes.push(n);});
  const ray=new Raycaster();
  const belongs=(node,root)=>{for(;node;node=node.parent)if(node===root)return true;return false;};
  function visible(root,accept) {
   for(const mesh of meshes.filter(m=>belongs(m,root))) {
    const count=mesh.geometry.attributes.position.count;
    for(let i=0;i<count;i+=Math.max(1,Math.floor(count/40))) {
     const p=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld);
     if(accept&&!accept(p))continue;
     const clip=p.clone().project(camera);
     if(Math.abs(clip.x)>=1||Math.abs(clip.y)>=1||Math.abs(clip.z)>=1)continue;
     const direction=p.clone().sub(camera.position);
     ray.set(camera.position,direction.clone().normalize());ray.near=camera.near;ray.far=direction.length()+.001;
     const hit=ray.intersectObjects(meshes,false)[0];
     if(hit&&belongs(hit.object,root)&&(!accept||accept(hit.point)))return true;
    }
   }
   return false;
  }
  const span=t.spans.find(s=>s.start===t.events[0].time);
  const mouth=world.props.envelope.pocket.mouth;
  return [.5,.65,.8].map(u=>{
   t.evaluate(span.start+(span.end-span.start)*u);
   return [
    visible(envelope,p=>envelope.worldToLocal(p.clone()).z>mouth-.023),
    visible(fingers),
    visible(phone,p=>envelope.worldToLocal(p.clone()).z>mouth),
   ];
  });
 },'/@fs'+fileURLToPath(import.meta.resolve('three')));
 expect(samples).toEqual([[true,true,true],[true,true,true],[true,true,true]]);
});

test('every catalog entry constructs its physical shape, grips, openings and fixtures',async({page})=>{
 const results=await page.evaluate(async source=>{
  const {PROP_KINDS,LOCATIONS}=await import('/@fs'+source+'build.js');
  const draw=()=>{},options={drawFace:draw,drawPage:draw,drawMap:draw,strokes:[{points:[[0,.1],[.3,.5]]}]};
  const failures=[];
  for(const [name,build] of Object.entries({...PROP_KINDS,...LOCATIONS})){
   try {
    const {physical:p}=build(options);
    if(!p.solid.length||!p.roles.length)failures.push(name+' has no body');
    if(p.roles.includes('carryable')&&!Object.keys(p.grips).length)failures.push(name+' has no grasp');
    if(p.roles.includes('door')&&p.passage.portal.isEmpty())failures.push(name+' has no passage');
    if(p.roles.includes('container')&&!p.interior.box.containsPoint(p.interior.box.getCenter(p.interior.box.min.clone())))failures.push(name+' has no interior');
   }catch(error){failures.push(name+': '+error.message);}
  }
  return failures;
 },source);
 expect(results).toEqual([]);
});

test('ambiguous holders, oversized contents, unsupported placement and a covered battery fail at construction',async({page})=>{
 const messages=await page.evaluate(()=>{
  const cases=[
   s=>{s.layout.phone.on='back.table';},
   s=>{s.props.envelope.options={width:.02};},
   s=>{s.layout.envelope.offset=[10,10];},
   s=>{s.layout.envelope.inside='phone';delete s.layout.envelope.on;},
   s=>{s.layout.phone={on:'back.table'};s.props.cell={kind:'phoneBattery'};s.props.shell={kind:'phoneCover'};
    s.layout.cell={fitted:{host:'phone',slot:'battery'}};s.layout.shell={fitted:{host:'phone',slot:'cover'}};
    s.intentions=[{action:'remove',item:'cell',actor:'seller',side:'R'}];},
   s=>{s.props.envelope.options={width:.06,length:.13,thickness:.024};
    s.props.extra={kind:'candyPhone'};s.layout.extra={...s.layout.phone};},
  ];
  return cases.map(change=>{try{episode(change);return '';}catch(error){return error.message;}});
 });
 expect(messages[0]).toMatch(/exactly one/);
 expect(messages[1]).toMatch(/does not fit/);
 expect(messages[2]).toMatch(/outside its support/);
 expect(messages[3]).toMatch(/Cyclic/);
 expect(messages[4]).toMatch(/cover is still attached/);
 expect(messages[5]).toMatch(/extra does not fit/);
});

test('put-down and insertion retain the hand until actual contact and replay without a jump',async({page})=>{
 const results=await page.evaluate(()=>{
  return ['putDown','putIn'].map(action=>{
   const t=episode(s=>{
    s.duration=14;
    s.intentions=[s.intentions[0],{action,actor:'seller',item:'phone',...(action==='putDown'?{on:'back.table'}:{inside:'envelope'})}];
   });
   const phone=t.world.props.phone.root,ends=t.spans.map(s=>s.end);
   let jump=0;
   for(const time of ends){
    t.evaluate(time-.000001);const before=phone.position.clone();
    t.evaluate(time);jump=Math.max(jump,phone.position.distanceTo(before));
   }
   t.evaluate(ends.at(-1)-.00001);const hand=t.holders.get('phone').actor;
   t.evaluate(t.duration);const final=t.holders.get('phone');
   return {hand,holder:final.inside??final.on,jump};
  });
 });
 for(const r of results){expect(r.hand).toBe('seller');expect(r.jump).toBeLessThan(.003);}
 expect(results.map(r=>r.holder)).toEqual(['back.table','envelope']);
});

test('the approach and transfer use human motion time even when the script asks for less',async({page})=>{
 const result=await page.evaluate(()=>{
  let message='';
  try{episode(s=>{s.duration=.1;});}catch(error){message=error.message;}
  const t=episode(),tips=Object.values(t.world.actors).flatMap(a=>Object.values(a.arms).map(arm=>arm.hand));
  const position=tip=>tip.getWorldPosition(tip.position.clone());
  let previous=tips.map(position),speed=0;
  const count=Math.ceil(t.elapsed*120),dt=t.elapsed/count;
  for(let i=1;i<=count;i++){
   t.applyWorld(i*dt);
   const next=tips.map(position);
   speed=Math.max(speed,...next.map((p,j)=>p.distanceTo(previous[j])/dt));
   previous=next;
  }
  return {message,speed};
 });
 expect(result.message).toMatch(/World actions require/);
 expect(result.speed).toBeLessThanOrEqual(1.8);
});

test('both people keep their arms apart and the glove clears the tabletop throughout the transfer',async({page})=>{
 const result=await page.evaluate(async source=>{
  const {capsuleDepth,capsuleBoxDepth,limbCapsules,propSolids}=await import('/@fs'+source+'contacts.js');
  const t=episode(),world=t.world,table=world.surfaces.static.find(s=>s.name==='back.table');
  const slab=propSolids({root:table.mesh})[0];
  const worst={table:0,glove:0,arms:0,other:0,elbow:0,phone:0};
  for(let frame=0;frame<=Math.ceil(t.elapsed*60);frame++){
   t.applyWorld(frame/60);
   const bodies=Object.values(world.actors).map(limbCapsules);
   for(const [i,body] of bodies.entries())for(const bone of body.filter(b=>b.arm)){
    worst.table=Math.max(worst.table,capsuleBoxDepth(bone.a,bone.b,bone.radius,slab));
    for(const limb of body.filter(b=>b.arm&&b.side!==bone.side))
     worst.arms=Math.max(worst.arms,capsuleDepth(bone,limb));
    for(const limb of bodies[1-i])worst.other=Math.max(worst.other,capsuleDepth(bone,limb));
   }
   for(const actor of Object.values(world.actors))for(const [side,arm] of Object.entries(actor.arms)){
    const elbow=actor.torso.worldToLocal(arm.elbow.getWorldPosition(arm.elbow.position.clone()));
    worst.elbow=Math.max(worst.elbow,side==='R'?-elbow.x:elbow.x);
    arm.hand.traverse(mesh=>{
     if(!mesh.isMesh||mesh.userData.outline)return;
     const point=mesh.position.clone();
     for(let k=0;k<mesh.geometry.attributes.position.count;k++){
      mesh.getVertexPosition(k,point).applyMatrix4(mesh.matrixWorld);
      const p=world.props.phone.root.worldToLocal(point.clone());
      // An inscribed block of the physical shell, excluding its bevel and battery recess.
      worst.phone=Math.max(worst.phone,Math.min(.017-Math.abs(p.x),.043-Math.abs(p.z),.017-p.y,p.y-.007));
      if(table.box.containsPoint(point))worst.glove=Math.max(worst.glove,
       Math.min(table.box.max.y-point.y,point.y-table.box.min.y));
     }
    });
   }
  }
  return worst;
 },source);
 for(const depth of Object.values(result))expect(depth).toBeLessThan(.0001);
});

test('both soles remain anchored while the torso reaches, carries and turns the phone',async({page})=>{
 const drift=await page.evaluate(async source=>{
  const {soleWorld}=await import('/@fs'+source+'actors.js');
  const t=episode();
  let largest=0;
  for(const span of t.spans.filter(s=>!s.sounds.some(c=>c.sound==='footstep'))){
   t.applyWorld(span.start);
   const feet=Object.values(t.world.actors).flatMap(a=>['L','R'].map(side=>[a,side,soleWorld(a,side)]));
   for(let frame=1;frame<=60;frame++){
    t.applyWorld(span.start+(span.end-span.start)*frame/60);
    for(const [actor,side,anchor] of feet)largest=Math.max(largest,soleWorld(actor,side).distanceTo(anchor));
   }
  }
  return largest;
 },source);
 expect(drift).toBeLessThan(1e-5);
});
