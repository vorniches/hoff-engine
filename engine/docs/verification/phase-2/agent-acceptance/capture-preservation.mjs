import {base,write,run} from './run.mjs';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const digest=()=>Object.fromEntries(readdirSync(`${base}/frames-linear`).map(f=>[f,createHash('sha256').update(readFileSync(`${base}/frames-linear/${f}`)).digest('hex')]));
const before=digest();write('requests/capture-missing-view.json',{views:['accept-lane:missing-view'],weatherTime:17,viewport:{width:640,height:400},timeoutMs:120000});
const failure=run('capture-missing-view',['capture','--input',`${base}/scenes/linear-reloaded.json`,'--request',`${base}/requests/capture-missing-view.json`,'--output',`${base}/frames-linear`,'--replace']);
const after=digest();write('capture-preservation.json',{before,after,unchanged:JSON.stringify(before)===JSON.stringify(after),failure});
const retry=run('capture-corrected-retry',['capture','--input',`${base}/scenes/linear-reloaded.json`,'--request',`${base}/requests/capture-linear.json`,'--output',`${base}/frames-linear-retry`]);
