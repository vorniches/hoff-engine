import keynote from '../stories/iphone-golden-path/story.js';

const props = {};
const placements = {};
function prop(id, kind, position, options, state, heading=0) {
 props[id]={kind,options};
 placements[id]={position,state,heading};
}

prop('terminal','crt',[.04,.815,-1.23],{
 housing:'sparc',style:'dos',
 screens:{draft:{size:17,lines:[['COPY DESK'],['> Evening edition'],['> Draft ready']]}}
},{screen:'draft',typed:999});
prop('computer','workstation',[.04,.74,-1.23]);
prop('keyboard','keyboard',[.04,.74,-.71]);
prop('deskPhone','deskPhone',[.61,.74,-1.16]);
prop('memo','paperStack',[-.60,.74,-.97],{height:.035});
prop('proofTable','table',[-4.8,0,-1.7],{width:3.1,depth:1.04,color:'#b99972'});
prop('proofs','paperStack',[-5.58,.74,-1.72],{width:.32,depth:.43,height:.07});
prop('proof','sheet',[-4.86,.745,-1.50],{width:.30,depth:.42,drawPage(ctx,page,w,h){ctx.fillStyle='#eee4cc';ctx.fillRect(0,0,w,h);}});
prop('marker','marker',[-4.50,.75,-1.42]);
prop('folder','paddedEnvelope',[-4.03,.745,-1.71]);
prop('copyTable','table',[4.25,0,-2.05],{width:2.5,depth:1.15,color:'#c0b59b'});
prop('copier','copier',[4.18,0,-3.65]);
prop('output','paperStack',[3.65,.74,-2.08],{height:.10});
prop('copyPhone','deskPhone',[4.93,.74,-2.20],undefined,undefined,-.5);
prop('breakTable','table',[3.35,0,2.1],{width:2.45,depth:.95,color:'#9e7554'});
prop('mug','mug',[2.85,.74,2.43],{color:'#bf674c'});
prop('pizza','pizzaSlice',[3.85,.75,2.46]);
prop('box','pizzaBox',[3.77,.74,1.96]);
prop('archiveTable','table',[-4.8,0,2.9],{width:2.7,depth:.85,color:'#847763'});
prop('archive','paperStack',[-5.45,.74,2.86],{height:.13});
prop('envelopes','paddedEnvelope',[-4.56,.74,2.95]);
prop('spareMug','mug',[-4.1,.74,3.15],{color:'#567987'});

export const room={
 location:'studio',locationOptions:{width:16,depth:11,seats:[
  {id:'proofChair',p:[-5.3,-.74],heading:Math.PI,color:'#7b5f48'},
  {id:'breakChair',p:[4.42,1.12],heading:0,color:'#6c7656'},
 ]},
 light:{preset:'office-morning'},cast:{engineer:keynote.cast.grignon},props,
 setup(world) {
  for(const [id,{position,state,heading}] of Object.entries(placements)){
   const prop=world.props[id];
   prop.root.position.set(...position);
   prop.root.rotation.y=heading;
   prop.liveState=state;
   prop.update?.(state??{},0);
  }
  world.scene.updateMatrixWorld(true);
  world.surfaces.refresh();
 }
};

export const targets=[
 {kind:'type',item:'keyboard',seat:'studio.chair',at:[.42,-.22],exit:[.65,0,.35],range:.87,label:'Печатать'},
 {kind:'seat',seat:'studio.proofChair',at:[-5.3,-.32],exit:[-5.3,0,-.25],range:.58,label:'Сесть'},
 {kind:'seat',seat:'studio.breakChair',at:[4.42,.69],exit:[4.42,0,.58],range:.58,label:'Сесть'},
 {kind:'take',item:'mug',grip:'handle',at:[2.85,2.55],range:.66,label:'Взять кружку'},
 {kind:'take',item:'pizza',grip:'grip',at:[3.85,2.62],range:.66,label:'Взять кусок пиццы'},
 {kind:'take',item:'spareMug',grip:'handle',at:[-4.1,3.25],range:.66,label:'Взять кружку'},
];
