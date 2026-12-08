import test from 'node:test';
import assert from 'node:assert/strict';
import {desktopSetup} from '../../src/story/desktop-setup.js';
import {createCable} from '../../src/story/props.js';

test('the standard desktop keeps independent devices in operator-relative order',()=>{
 const s=desktopSetup({id:'pc',at:[0,.74,0]});const p=id=>s.actions[id][0].p;
 assert.equal(s.props.pc.kind,'crt');assert.equal(s.props.pcBox.kind,'towerPC');
 assert.ok(p('pcBox')[0]<p('pc')[0]);assert.equal(p('pcKeys')[0],p('pc')[0]);
 assert.ok(p('pcKeys')[2]>p('pc')[2]);assert.ok(p('pcMouse')[0]>p('pcKeys')[0]+.25+.03);
 for(const [id,w,d,back] of [['pcBox',.19,.42,false],['pc',.46,.42,true],['pcKeys',.5,.2,false],['pcMouse',.06,.11,false]]){
  const [x,,z]=p(id);assert.ok(Math.abs(x)+w/2<.475);
  assert.ok((back?z-d:z-d/2)>-.475);assert.ok((back?z:z+d/2)<.475);
 }
});
test('a rotated desktop preserves its layout and routes both leads to rear tower ports',()=>{
 const s=desktopSetup({id:'d',at:[10,2,20],ry:Math.PI/2});
 assert.ok(s.actions.dMouse[0].p[2]<s.actions.dKeys[0].p[2]);
 for(const [id,port] of [['dKeyLead','keyboard'],['dMouseLead','mouse']]){
  const st=s.actions[id][0].state;assert.equal(st.to,'dBox.'+port);
  assert.ok(st.via.some(p=>p[0]<10-.46));assert.ok(st.via.every(p=>p[1]>=2));
 }
 assert.equal(s.props.dMouse.options.cable,false);
});
test('a desktop rejects undersized, non-finite or incomplete tabletop specifications',()=>{
 for(const desk of [{width:.9,depth:.95},{width:.95,depth:.7},{width:NaN,depth:1}])assert.throws(()=>desktopSetup({id:'pc',at:[0,1,0],desk}),/tabletop area/);
 assert.throws(()=>desktopSetup({id:'pc',at:[0,NaN,0]}),/finite tabletop/);
});
test('a routed cable stays inside its waypoint bounds behind a monitor',()=>{
 const cable=createCable({radius:.002,sound:null});
 cable.update({from:[0,.018,.15],to:[-.34,.1,-.41],via:[[.275,.005,.08],[.275,.005,-.468],[-.34,.005,-.468],[-.34,.1,-.45]]});
 const mesh=cable.root.children.find(n=>n.geometry?.type==='TubeGeometry');assert.ok(mesh);
 mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;
 assert.ok(b.min.z>=-.471,`Cable overshoots tabletop rear: ${b.min.z}`);
});
