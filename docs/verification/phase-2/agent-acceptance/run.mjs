import {spawnSync} from 'node:child_process';
import {writeFileSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
const base=resolve('docs/verification/phase-2/agent-acceptance');
export {base};
export function write(name,value){writeFileSync(`${base}/${name}`,JSON.stringify(value,null,2)+'\n');}
export function run(name,args){const start=Date.now();const r=spawnSync(process.execPath,['scripts/scene.js',...args],{encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024});const record={actor:'fresh-context coding agent /root/phase2_acceptance',command:[process.execPath,'scripts/scene.js',...args],startedAt:new Date(start).toISOString(),elapsedMs:Date.now()-start,exitCode:r.status,signal:r.signal,error:r.error?.message,stdout:r.stdout,stderr:r.stderr};write(`logs/${name}.json`,record);appendFileSync(`${base}/commands.jsonl`,JSON.stringify(record)+'\n');try{return JSON.parse(r.stdout);}catch{return record;}}
