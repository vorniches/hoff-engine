import { templates,templateDefaults } from '../../templates/courtyards.js';
import { checked,text,transformSchema,identity } from './data.js';
import { fail } from '../scene/errors.js';
import { deriveSeed } from '../random.js';
export const templateRequestSchema={type:'object',additionalProperties:false,properties:{templateId:{enum:templates.map(t=>t.id)},templateVersion:{type:'integer'},namespace:{type:'string',pattern:'^[a-z][a-z0-9-]{0,47}$'},seed:{type:'integer',minimum:0,maximum:4294967295},config:{type:'object'},parentId:{anyOf:[text,{type:'null'}]},transform:transformSchema,policy:{enum:['reject','replace']},environment:{type:'object'}},required:['templateId','templateVersion','namespace','seed','config']};
export function expandTemplate(document,revision,input){
 const request=checked(templateRequestSchema,input,'/template');request.parentId??=null;request.transform??=identity();request.policy??='reject';
 const template=templates.find(t=>t.id===request.templateId&&t.version===request.templateVersion);if(!template)fail('UNSUPPORTED_VERSION','/templateVersion','Unknown exact template version');
 request.config=checked(template.schema,request.config,'/config');request.config={...templateDefaults,...request.config};checked(template.schema,request.config,'/config');
 const scene=document?structuredClone(document):{schemaVersion:1,id:request.namespace,name:request.namespace,seed:request.seed,environment:request.environment??{profile:'winter-dusk-v1',overrides:{}},objects:[],views:[],initialViewId:''};
 if(document&&request.environment!==undefined)fail('INVALID_PARAMS','/environment','Environment selection is an initial scene operation; use replaceEnvironment for existing scenes');
 const root=scene.objects.find(o=>o.id===request.namespace),removed=new Set();
 if(root){if(request.policy!=='replace')fail('ASSEMBLY_EXISTS','/namespace','Assembly exists; explicit replace policy is required',root.id);if(root.type!=='assembly.group')fail('INVALID_PARAMS','/namespace','Replacement root must be an assembly group',root.id);
  removed.add(root.id);let previous;do{previous=removed.size;for(const object of scene.objects)if(removed.has(object.parentId))removed.add(object.id);}while(previous!==removed.size);
 }
 const expanded=template.generate(request);
 for(const object of expanded.objects)object.seed=deriveSeed(request.seed,object.id);
 const old=new Map(scene.objects.map(o=>[o.id,o]));scene.objects=scene.objects.filter(o=>!removed.has(o.id));scene.objects.push(...expanded.objects);
 scene.views=scene.views.filter(v=>!v.id.startsWith(`${request.namespace}:`));scene.views.push(...expanded.views);if(!document||!scene.views.some(v=>v.id===scene.initialViewId))scene.initialViewId=expanded.initialViewId;
 const created=[],changed=[],deleted=[...removed].filter(id=>!expanded.objects.some(o=>o.id===id));
 for(const object of expanded.objects){if(!old.has(object.id))created.push(object.id);else if(JSON.stringify(object)!==JSON.stringify(old.get(object.id)))changed.push(object.id);}
 const affected=new Set([...removed,...created,...changed]);
 const referenceAffected=scene.objects.filter(o=>!expanded.objects.some(e=>e.id===o.id)&&o.type==='network.connections'&&(o.params.nodes.some(n=>affected.has(n.anchor.objectId))||o.params.links.some(l=>affected.has(l.surfaceId)))).map(o=>o.id);
 for(const view of scene.views)if(!view.id.startsWith(`${request.namespace}:`)&&affected.has(view.relativeTo))referenceAffected.push(`view:${view.id}`);
 return {sourceRevision:revision,candidate:scene,changes:{created,changed,removed:deleted,referenceAffected,affected:[...new Set([...created,...changed,...removed])]},layout:expanded.layout};
}
