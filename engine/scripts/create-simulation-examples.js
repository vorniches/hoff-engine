import fs from 'node:fs/promises';
import { Vector3 } from 'three';
import { WorldRuntime } from '../src/engine/runtime.js';
import { fingerprint } from '../src/engine/simulation/identity.js';
import { prepareScenario } from '../src/engine/simulation/navigation.js';
import { atomicWrite } from './lib/files.js';

await fs.mkdir('scenes/simulation',{recursive:true});
const overwrite=process.argv.includes('--overwrite');
for(const name of ['compact','linear','capacity']){
 const runtime=new WorldRuntime();
 try{
  const request=JSON.parse(await fs.readFile(`scenes/examples/${name==='capacity'?'compact':name}.request.json`));
  request.namespace=name;
  request.config={...request.config,benches:0,lamps:0,trees:0};
  if(name==='capacity')request.config={...request.config,buildingWidth:80,courtWidth:160,courtDepth:160,pathWidth:4,floors:1};
  await runtime.applyConstruction(runtime.expandTemplate(request));
  const scene=runtime.getScene(),network=scene.objects.find(o=>o.type==='network.connections'),commands=[],stations=[];
  const padded=new Set();
  for(const node of network.params.nodes){
   if(node.anchor.anchorId==='center'||node.anchor.anchorId.includes('approach'))continue;
   const point=runtime.resolveAnchor(node.anchor).worldFrame.position,key=point.map(n=>n.toFixed(6)).join(':');
   if(padded.has(key))continue;padded.add(key);
   commands.push({op:'create',object:{id:`${name}:turn-pad-${padded.size}`,type:'surface.path',typeVersion:1,parentId:name,transform:{position:[point[0],0,point[2]],rotation:[0,0,0],scale:1},params:{width:request.config.pathWidth,depth:request.config.pathWidth}}});
  }
  const branches=scene.objects.filter(o=>o.type==='surface.path'&&o.id.includes(':path-')).slice(0,name==='capacity'?8:3);
  for(const [i,branch] of branches.entries()){
   const p=branch.transform.position,axis=new Vector3(0,0,1).applyAxisAngle(new Vector3(0,1,0),branch.transform.rotation[1]);
   const id=`${name}:holding-${i}`,position=[p[0]+axis.x*4,0,p[2]+axis.z*4],yaw=Math.atan2(-axis.z,axis.x);
   const object={id,type:'surface.path',typeVersion:1,parentId:branch.parentId,transform:{position,rotation:[0,yaw,0],scale:1},params:{width:8,depth:2}};
   commands.push({op:'create',object});
   const old=network.params.links.find(l=>l.surfaceId===branch.id),center=`${branch.id}.center`,entry=`${id}.start`,station=`${id}.center`;
   network.params.nodes.push({id:center,anchor:{objectId:branch.id,anchorId:'center'}},{id:entry,anchor:{objectId:id,anchorId:'start'}},{id:station,anchor:{objectId:id,anchorId:'center'}});
   network.params.links=network.params.links.filter(l=>l!==old);
   network.params.links.push({...old,id:`${old.id}-a`,to:center},{...old,id:`${old.id}-b`,from:center},{id:`${id}.join`,from:center,to:entry,kind:'junction'},{id:`${id}.surface`,from:entry,to:station,kind:'surface',surfaceId:id});
   const role=branch.id.slice(branch.id.indexOf(':path-')+6),original=network.params.nodes.find(n=>n.id===role);
   stations.push({id:`station-${i}`,nodeId:station,entrance:original.anchor});
  }
  commands.push({op:'update',id:network.id,changes:{params:network.params}});
  await runtime.applyChanges(commands);
  await runtime.loadScene(runtime.migrateScene(runtime.getScene()));
  await runtime.applyChanges([{op:'replaceVisual',visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{}}}]);
  const normalized=runtime.getScene(),scenario={schemaVersion:1,id:`${name}-deliveries`,scenarioId:'courtyard-deliveries',scenarioVersion:1,sceneDigest:await fingerprint(normalized),seed:request.seed,networkId:network.id,actorDefinition:{id:'courier',version:1},activities:{wait:1,'move-along-route':1,pickup:1,delivery:1},actors:stations.slice(0,name==='capacity'?4:2).map((s,i)=>({id:`actor:courier-${i}`,stationId:s.id})),stations,rules:{tickMs:name==='capacity'?1000:100,speed:name==='capacity'?4:1.4,pickupTicks:12,deliveryTicks:12,waitTicks:10,retryTicks:10,objective:name==='capacity'?8:3,repeat:false,repeatDelayTicks:20,eventRetention:name==='capacity'?1024:256}};
  const prepared=await prepareScenario(normalized,scenario);
  for(const [file,value] of [[`${name}.scene.json`,normalized],[`${name}.scenario.json`,scenario]])await atomicWrite(`scenes/simulation/${file}`,JSON.stringify(value,null,2)+'\n',{overwrite});
  console.log(JSON.stringify({layout:name,sceneDigest:scenario.sceneDigest,navigation:prepared.navigation.budgets,stations:prepared.navigation.stations.map(s=>({id:s.id,position:s.position})),distances:prepared.navigation.routes.map(r=>r.distance)}));
 }finally{runtime.dispose();}
}
