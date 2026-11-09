import {base,run} from './run.mjs';
for(const name of ['repaired-move','linear'])run(`capture-${name}`,['capture','--input',`${base}/scenes/${name}-reloaded.json`,'--request',`${base}/requests/capture-${name}.json`,'--output',`${base}/frames-${name}`]);
