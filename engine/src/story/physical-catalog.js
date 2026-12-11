import { defineKind, interior, meshShape, surfaceGrips } from './physical.js';

const sections={
 edge:{base:{at:[.42,.5,.75],axis:[0,1,0],forward:[0,0,-1]},head:{at:[.55,.5,.25],axis:[0,1,0],forward:[0,0,1]}},
 upright:{base:{at:[.5,.32,.5],axis:[1,0,0],forward:[0,0,-1]},head:{at:[.5,.74,.5],axis:[1,0,0],forward:[0,0,1]}},
 side:{base:{at:[.25,.5,.54],axis:[0,1,0],forward:[1,0,0]},head:{at:[.75,.5,.54],axis:[0,1,0],forward:[-1,0,0]}},
};
const definitions=Object.create(null);
function kinds(names,roles,extra={}) {
 for(const name of names.split(' ')) {
  if(definitions[name])throw new Error('Duplicate physical definition '+name);
  definitions[name]={roles,solid:meshShape,...extra};
 }
}
const grip=section=>instance=>surfaceGrips(instance,sections[section]);
kinds('wallMap chalkboard roofSign cartonPallet crate',['fixed','support']);
kinds('table cellTable conveyor typeCase',['fixed','support']);
kinds('workstation towerPC fileServer rack printer wideMonitor crt lcdMonitor deskPhone homeComputer kiosk modem router',['fixed','support','light']);
kinds('copier lightbox scanBar lightRows deskLamp neonSign glowCard enforcementCamera core',['fixed','light']);
kinds('suv sedan car truck deliveryVan palletJack',['barrier','support']);
kinds('balloon sprinkler wallJack',['fixed']);
kinds('glyphRain spray monkey',['barrier']);
kinds('cable',['barrier','light']);
kinds('blanket banknote paperStack',['carryable','support'],{grips:grip('edge')});
kinds('gameCase sheet ticket licensePlate cpuChip simCard usbStick phoneBattery phoneCover tapeCartridge chipKeychain pizzaSlice coin plywood sleepingBag envelopes officeKeyboard keyboard cashWad cashPile',['carryable'],{grips:grip('edge')});
kinds('doll dolls toyCowboy toyDino furby piggyBank toyHat stamp screwdriver megaphone keyring mouse packet',['carryable'],{grips:grip('upright')});
// A marker leans or lies along Z, so its cross-sections follow its own axis from the tip to the back end.
kinds('marker',['carryable'],{grips:instance=>{
 const [t,b]=[instance.sockets.tip,instance.sockets.back],at=f=>t.map((v,i)=>v+(b[i]-v)*f);
 return surfaceGrips(instance,{base:{local:at(.32),axis:[1,0,0],forward:[0,0,-1]},head:{local:at(.74),axis:[1,0,0],forward:[0,0,1]}});
}});
kinds('phone laptop cameraFlash printingCalculator octane powerStrip crystalBall',['carryable','light'],{grips:grip('side')});
kinds('xbox360',['carryable','light','support'],{grips:grip('side')});
kinds('gamepad towel',['carryable'],{grips:grip('side')});
kinds('handset',['carryable'],{grips:grip('upright')});
kinds('iphone',['carryable','light'],{grips:p=>p.grasps});
// A hip flask is held like the reference phone: thumb and finger on its two narrow sides, the fingers along
// a face. The holder low on the body, fingers up (`base`); a second hand from above on the other face,
// fingers down (`head`), so two hands fit on it at once.
kinds('flask',['carryable','container'],{interior:p=>p.interior,grips:p=>p.grasps});
kinds('floorTape',['fixed']);
kinds('cellOnWheels',['barrier','support']);
kinds('candyPhone mediaPlayer',['carryable','light'],{grips:p=>p.grasps});
kinds('paddedEnvelope',['carryable','container'],{grips:grip('edge'),interior:p=>{
 const {width:w,depth:d,height:h,floor:y,mouth:z}=p.pocket;
 return interior([-w/2,y,z-d],[w/2,y+h,z],[0,0,1]);
}});
kinds('paperEnvelope',['carryable','container'],{grips:grip('side'),interior:p=>p.interior});
kinds('package case chest phoneBox mug wasteBin pizzaBox shippingBox',['carryable','container','support'],{grips:grip('upright'),interior:p=>p.interior});
kinds('mailbox diskDrive tapeDrive simReader',['fixed','container'],{interior:p=>p.interior});
kinds('hingedDoor rollerDoor hatch',['fixed','door','barrier'],{passage:p=>p.passage});
kinds('sunDisc pulseLight',['fixed','light'],{solid:(p,o)=>[{node:p.root,radius:p.sourceRadius}]});
// Dust and stars are light and air: a point stands for them.
kinds('dust stars',['fixed','light'],{solid:p=>[{node:p.root,radius:.01}]});
kinds('roadSign',['fixed']);
kinds('phoneMast',['fixed','light']);
kinds('smartphone',['carryable','light'],{grips:grip('side')});
kinds('streetDirectory roadMap',['carryable'],{grips:grip('edge')});
kinds('waterBottle',['carryable'],{grips:grip('upright')});
kinds('snowfall',['fixed'],{solid:p=>[{node:p.root.children[0],particles:p.root.children[0].geometry.attributes.position,radius:p.flakeRadius}]});

// These shapes have an offset handle, a tall flash, a hanging tape or
// a trailing cord. Their grasp cross-sections belong to the case itself.
for(const [kind,base,head,axis,forward] of [
 ['printingCalculator',[-.072,.027,.02],[.072,.027,.02],[0,1,0],[0,0,-1]],
 ['licensePlate',[-.127,0,0],[.127,0,0],[0,0,1],[0,-1,0]],
 ['cameraFlash',[-.05,0,0],[.055,0,0],[0,0,1],[0,-1,0]],
 ['chipKeychain',[0,.004,.019],[0,.004,-.016],[1,0,0],[0,0,-1]],
 ['toyDino',[0,.11,0],[0,.18,.045],[1,0,0],[0,0,-1]],
 ['powerStrip',[-.09,.02,0],[.11,.02,0],[0,1,0],[0,0,-1]],
]){
 definitions[kind].grips=p=>surfaceGrips(p,{base:{local:base,axis,forward},head:{local:head,axis,forward:forward.map(v=>-v)}});
}

export function physicalProps(builders) {
 return Object.freeze(Object.fromEntries(Object.entries(builders).map(([name,build])=>[name,defineKind(name,build,definitions[name])])));
}

const rooms=new Set(('outback interstate college-campus faculty-office print-room copier-interior us-street office bedroom toy-town studio back-room police-office canal-office german-flat home-office nordic-study dark-room living-room college-office exec-office warehouse-dock chip-die press-room keynote-hall machine-room block-exterior engine-scene pc-interior phone-shop phone-factory factory-front bungalow boulevard kitchen service-counter back-office').split(' '));
export function physicalLocations(builders) {
 return Object.freeze(Object.fromEntries(Object.entries(builders).map(([name,build])=>[name,defineKind(name,build,
  rooms.has(name)?{roles:['fixed','barrier','support'],solid:meshShape}:null)])));
}

