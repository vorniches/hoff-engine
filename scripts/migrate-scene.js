import { readFile,writeFile } from 'node:fs/promises';
import { Matrix4,Vector3,Quaternion,Euler } from 'three';
const baseline=JSON.parse(await readFile('docs/verification/phase-1/baseline/inventory.json','utf8'));
const objects=[],counts=new Map();
const add=(id,type,position,params={},rotation=0,seed,parentId=null)=>{const o={id,type,typeVersion:1,parentId,transform:{position,rotation:[0,rotation,0],scale:1},params};if(seed!==undefined)o.seed=seed;objects.push(o);return o;};
const types={building:'residential.apartment-block',road:'surface.path',hoop:'prop.parking-hoop',shelter:'structure.shelter',bench:'prop.bench',car:'vehicle.sedan',tree:'vegetation.winter-tree',lamp:'lighting.lamp',mound:'terrain.snow-bank'};
const buildingIds=['north-left','north-right','west','east','south-left','south-right','rear-left','rear-right'];
for(const {kind,args:a,seed} of baseline.objects){
 const index=(counts.get(kind)??0)+1;counts.set(kind,index);
 let id=kind==='building'?buildingIds[index-1]:`${kind}-${String(index).padStart(3,'0')}`,position=[a[0],0,a[1]],params,rotation=0;
 switch(kind){
 case 'building':params={width:a[2],floors:a[3],depth:a[5]??12};rotation=a[4]??0;break;
 case 'road':params={width:a[2],depth:a[3]};rotation=a[4]??0;break;
 case 'hoop':params={width:a[2]??1.6};rotation=a[3]??0;break;
 case 'shelter':params={width:a[2]};break;
 case 'bench':params={};rotation=a[2]??0;break;
 case 'car':params={color:a[2]};rotation=a[3]??0;break;
 case 'tree':params={height:a[2],birch:a[3]??false};break;
 case 'lamp':params={height:a[2]??3.8,localLight:(a[1]<-50&&a[1]>-80)||(Math.abs(a[0])<35&&a[1]<0)};break;
 case 'mound':position=[a[0],a[1],a[2]];params={width:a[3],height:a[4],depth:a[5]};break;
 default:throw new Error(kind);
 }
 add(id,types[kind],position,params,rotation,seed);
}
add('ground','terrain.snow',[0,0,0]);
add('playground','playground.swing-sandbox',[-47,0,-9],{},.1);
for(const x of [40,44,48])for(const z of [-16,-12])add(`drying-rack-${x}-${-z}`,'prop.drying-rack',[x,0,z]);
const parent=objects.find(o=>o.id==='south-left');
const parentMatrix=new Matrix4().compose(new Vector3(...parent.transform.position),new Quaternion().setFromEuler(new Euler(...parent.transform.rotation)),new Vector3(1,1,1));
const roomMatrix=parentMatrix.invert().multiply(new Matrix4().makeTranslation(0,20.5,42));const pos=new Vector3(),q=new Quaternion(),scale=new Vector3();roomMatrix.decompose(pos,q,scale);
const room=add('window-room','interior.window-room',pos.toArray(),{},0,undefined,'south-left');room.transform.rotation=new Euler().setFromQuaternion(q).toArray().slice(0,3);
add('snowfall','weather.snowfall',[0,0,0],{exclusions:['window-room']},0,baseline.weatherSeed);
const views=[{id:'window',relativeTo:'window-room',position:[0,0,0],target:[-.7,-.4,-90],fov:53},{id:'overview',relativeTo:null,position:[105,69,110],target:[0,3,-15],fov:53},{id:'ground',relativeTo:null,position:[-47,1.8,-18],target:[-5,5,-45],fov:53}];
const doc={schemaVersion:1,id:'winter-courtyard',name:'Winter Courtyard',seed:317021,environment:{profile:'winter-dusk-v1',overrides:{}},objects,views,initialViewId:'window'};
await writeFile('scenes/winter-courtyard.scene.json',JSON.stringify(doc,null,2)+'\n');
const minimal={...doc,id:'minimal',name:'Minimal managed world',objects:objects.filter(o=>['north-right','south-left','window-room','ground','bench-001','car-001','lamp-001','snowfall'].includes(o.id))};
await writeFile('scenes/minimal.scene.json',JSON.stringify(minimal,null,2)+'\n');
