import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {WorldRuntime} from '../../../src/engine/runtime.js';
import {RenderAdapter} from '../../../src/engine/render/adapter.js';
import {createRegistry} from '../../../src/definitions/index.js';
class Track extends RenderAdapter{prepare(w){this.generation=super.prepare(w);return this.generation;}}
const root='docs/verification/phase-3',results=[];
for(const [name,file] of [['reference','scenes/winter-reference.scene.json'],['compact','scenes/examples/compact.visual.scene.json'],['linear','scenes/examples/linear.visual.scene.json']]){
 const registry=createRegistry(),adapter=new Track({registry}),r=new WorldRuntime({registry,adapter}),fresh=new WorldRuntime();
 try{
  const start=performance.now();await r.loadScene(JSON.parse(fs.readFileSync(file)));const loadMs=performance.now()-start,exported=r.exportScene();fs.writeFileSync(`${root}/reloaded/${name}.scene.json`,exported);
  await fresh.loadScene(exported);assert.deepEqual(fresh.getScene(),r.getScene());assert.deepEqual(fresh.inspectVisual(),r.inspectVisual());
  for(const {id} of r.listObjects()){assert.deepEqual(fresh.inspectSemantics(id),r.inspectSemantics(id));assert.equal(fresh.getObject(id).render.localDigest,r.getObject(id).render.localDigest);}
  const routes=[];for(const network of r.getScene().objects.filter(o=>o.type==='network.connections')){
   const query={networkId:network.id,from:network.params.nodes[0].id,to:network.params.nodes.at(-1).id};const route=r.queryRoute(query);assert.deepEqual(fresh.queryRoute(query),route);routes.push({query,route});
  }
  const g=adapter.generation;results.push({name,file,evidence:'model-only',loadMs,objects:r.listObjects().length,instances:g.batch.count,ownedResources:g.resources.items.size,geometryVertices:[...g.resources.items].filter(x=>x.isBufferGeometry).reduce((s,g)=>s+(g.attributes.position?.count??0),0),particles:g.weather.reduce((s,w)=>s+w.count,0),shadow:g.shadow,exportSha256:createHash('sha256').update(exported).digest('hex'),profile:r.inspectVisual(),routes,reload:{scene:true,effectiveVisual:true,semantics:true,localDigests:true,routes:true}});
 }finally{r.dispose();fresh.dispose();}
}
for(const id of ['compact-courtyard','linear-courtyard']){
 const registry=createRegistry(),adapter=new Track({registry}),r=new WorldRuntime({registry,adapter});try{
  const p=r.expandTemplate({templateId:id,templateVersion:1,namespace:`maximum-${id}`,seed:123,config:{buildingWidth:80,buildingDepth:20,floors:12,courtWidth:160,courtDepth:160,clearance:20,benches:8,lamps:8,trees:8}});
  const d=r.migrateScene(p.candidate);d.visual={profileId:'winter-courtyard',profileVersion:1,overrides:{}};const start=performance.now();await r.loadScene(d);
  results.push({name:`maximum-${id}`,evidence:'model-only',loadMs:performance.now()-start,objects:r.listObjects().length,instances:adapter.generation.batch.count,ownedResources:adapter.generation.resources.items.size,shadow:adapter.generation.shadow});
 }finally{r.dispose();}
}
fs.writeFileSync(`${root}/reload-resource-evidence.json`,JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,results},null,2)+'\n');
fs.writeFileSync(`${root}/profile-contract.json`,JSON.stringify(new WorldRuntime().describeVisualProfile('winter-courtyard',1),null,2)+'\n');
console.log(JSON.stringify(results.map(({name,objects,instances,reload})=>({name,objects,instances,reload})),null,2));
