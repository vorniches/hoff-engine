import {base,run,write} from './run.mjs';
run('catalog',['catalog','--output',`${base}/catalog.json`]);
for(const [kind,id] of [['type','residential.apartment-block'],['type','network.connections'],['template','compact-courtyard'],['template','linear-courtyard'],['environment','winter-dusk-v1']]) run(`describe-${id}`,['describe',`--${kind}`,id,'--version','1']);
for(const [name,request] of Object.entries({
 compact:{templateId:'compact-courtyard',templateVersion:1,namespace:'accept-court',seed:19483,config:{buildingWidth:32,buildingDepth:10,floors:4,courtWidth:60,courtDepth:64,clearance:4,pathWidth:2.5,benches:1,lamps:2,trees:1},environment:{profile:'winter-dusk-v1',overrides:{}}},
 linear:{templateId:'linear-courtyard',templateVersion:1,namespace:'accept-lane',seed:72691,config:{buildingWidth:44,buildingDepth:8,floors:3,courtWidth:76,courtDepth:68,clearance:5,pathWidth:3,benches:2,lamps:1,trees:2},environment:{profile:'winter-dusk-v1',overrides:{}}}
})) {write(`requests/${name}.json`,request);run(`assemble-${name}`,['assemble','--request',`${base}/requests/${name}.json`,'--output',`${base}/scenes/${name}.json`]);run(`validate-${name}`,['validate','--input',`${base}/scenes/${name}.json`]);}
for(const id of ['accept-court:north','accept-court:connections','accept-court:path-north.entrance-0'])run(`inspect-${id.replace(':','-')}`,['inspect','--input',`${base}/scenes/compact.json`,'--id',id]);
