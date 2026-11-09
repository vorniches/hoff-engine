import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const root='docs/verification/phase-3',replace=process.argv.includes('--replace'),runs=[];
const captures=[
 ['review-frames','scenes/winter-reference.scene.json',`${root}/reference-capture.request.json`],
 ['review-spatial','scenes/winter-reference.scene.json',`${root}/spatial-capture.request.json`],
 ['review-base-color','scenes/winter-reference.scene.json',`${root}/base-color-capture.request.json`],
 ['review-no-weather','scenes/winter-reference.scene.json',`${root}/no-weather-capture.request.json`],
 ['review-no-atmosphere','scenes/winter-reference.scene.json',`${root}/no-atmosphere-capture.request.json`],
 ['review-compact','scenes/examples/compact.visual.scene.json','scenes/examples/capture.request.json'],
 ['review-linear','scenes/examples/linear.visual.scene.json','scenes/examples/linear-capture.request.json'],
 ['review-repeat','scenes/winter-reference.scene.json',`${root}/repeat-capture.request.json`],
 ['review-reload',`${root}/reloaded/reference.scene.json`,`${root}/repeat-capture.request.json`]
];
for(const [name,input,request] of captures){
 const args=['scripts/scene.js','capture','--input',input,'--request',request,'--output',`${root}/${name}`,...(replace?['--replace']:[])];
 const start=performance.now(),result=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:16*1024*1024,timeout:180000});
 fs.writeFileSync(`${root}/${name}-result.json`,result.stdout??'');fs.writeFileSync(`${root}/${name}-progress.jsonl`,result.stderr??'');
 runs.push({actor:'automation',command:[process.execPath,...args],exitCode:result.status,elapsedMs:performance.now()-start});fs.writeFileSync(`${root}/capture-commands.json`,JSON.stringify(runs,null,2)+'\n');
 if(result.error||result.status!==0)throw result.error??new Error(`${name}: ${result.stdout}`);
 console.log(`${name}: actual canvas capture published`);
}
