import {test,expect} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';

test('IR-02 world-up snow survives rotated/nested owners for instanced and standalone materials',async({page})=>{
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);
 const results=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),{WorldRuntime}=await import('/src/engine/runtime.js'),{World}=await import('/src/engine/world/world.js'),{createRegistry}=await import('/src/definitions/index.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js');
  const registry=createRegistry(),layout=()=>({anchors:[],envelope:{min:[-1,-1,-1],max:[1,1,1]}});
  for(const kind of ['instanced','standalone'])registry.register({type:`review.${kind}`,typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:params=>params,layout,generate:(_,{batch,m,scene,own})=>{
   if(kind==='instanced')batch.box(m.red,0,0,0,2,2,2);else scene.add(new THREE.Mesh(own(new THREE.BoxGeometry(2,2,2)),m.red));
  }});
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(64,64);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  const camera=new THREE.PerspectiveCamera(40,1,.07,20),runtime=new WorldRuntime({registry}),results=[];
  try{
   for(const kind of ['instanced','standalone'])for(const pose of ['identity','rotated','nested']){
    const cube={id:'cube',type:`review.${kind}`,typeVersion:1,parentId:pose==='nested'?'parent':null,params:{},transform:{position:[0,0,0],rotation:[0,0,pose==='identity'?0:Math.PI/2],scale:1}};
    const objects=pose==='nested'?[{id:'parent',type:'assembly.group',typeVersion:1,parentId:null,params:{},transform:{position:[0,0,0],rotation:[Math.PI/2,0,0],scale:1}},cube]:[cube];
    const document={schemaVersion:2,id:'snow-regression',name:'Snow regression',seed:1,visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{materials:{red:{color:'#ff0000',snow:1,aging:0,relief:0},snow:{color:'#ffffff'}},atmosphere:{fogDensity:0},rendering:{shadows:false,exposure:1}}},objects,views:[{id:'top',position:[0,6,.01],target:[0,0,0],fov:40,near:.07,far:20}],initialViewId:'top'};
    const checked=runtime.validateScene(document);if(!checked.valid)throw new Error(JSON.stringify(checked.errors));
    camera.position.set(0,6,.01);camera.lookAt(0,0,0);const generation=new RenderAdapter({registry,renderer,camera}).prepare(new World(checked.document,1,registry),{replace:true});
    try{
     generation.root.traverse(node=>{for(const material of [node.material].flat().filter(Boolean))if(material.userData.visualUniforms)material.userData.visualUniforms.uBaseColor.value=1;});
     const pixels={};for(const [name,position] of [['top',[0,6,.01]],['side',[6,0,.01]]]){
      camera.position.set(...position);camera.lookAt(0,0,0);renderer.render(generation.root,camera);const gl=renderer.getContext(),pixel=new Uint8Array(4);gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);pixels[name]=Array.from(pixel);if(gl.getError()!==0)throw new Error('Unexpected WebGL error');
     }
     results.push({kind,pose,...pixels});
    }finally{generation.dispose();}
   }
   return results;
  }finally{runtime.dispose();renderer.dispose();renderer.forceContextLoss();}
 });
 for(const row of results){
  const baseline=results.find(item=>item.kind===row.kind&&item.pose==='identity');
  expect(row.top[0]).toBe(row.top[1]);expect(row.top[1]).toBe(row.top[2]);expect(row.side[0]).toBeGreaterThan(row.side[1]);
  for(const face of ['top','side'])for(let channel=0;channel<4;channel++)expect(Math.abs(row[face][channel]-baseline[face][channel])).toBeLessThanOrEqual(1);
 }
 if(process.env.VISUAL_BROWSER_OUTPUT){mkdirSync(process.env.VISUAL_BROWSER_OUTPUT,{recursive:true});writeFileSync(`${process.env.VISUAL_BROWSER_OUTPUT}/world-up-snow.json`,JSON.stringify(results,null,2)+'\n');}
});
