import { parseScene } from '../scene/serialization.js';
import { fail } from '../scene/errors.js';
/** Ordered commands operate only on a detached candidate; references validate at batch end. */
export function applyCommands(document,input){
 const commands=parseScene(input);if(!Array.isArray(commands))fail('INVALID_SCHEMA','/commands','Expected a command array');
 const doc=structuredClone(document);
 commands.forEach((command,index)=>{
  const path=`/commands/${index}`;
  if(!command||typeof command!=='object')fail('INVALID_SCHEMA',path,'Expected a command object');
  const allowed={create:['op','object'],update:['op','id','changes'],remove:['op','id','cascade'],replaceViews:['op','views','initialViewId'],replaceEnvironment:['op','environment'],replaceVisual:['op','visual']};
  if(!Object.hasOwn(allowed,command.op))fail('INVALID_SCHEMA',path,'Unknown command');
  for(const key of Object.keys(command))if(!allowed[command.op].includes(key))fail('INVALID_SCHEMA',`${path}/${key}`,'Unknown command field');
  switch(command.op){
   case 'create':if(!command.object)fail('INVALID_SCHEMA',path,'Missing object');doc.objects.push(command.object);break;
   case 'update':{
    const object=doc.objects.find(o=>o.id===command.id);if(!object)fail('MISSING_REFERENCE',path,'Object does not exist',command.id);
    const changes=command.changes;
    if(!changes||Array.isArray(changes)||typeof changes!=='object')fail('INVALID_SCHEMA',path,'Expected changes',command.id);
    for(const key of Object.keys(changes))if(!['name','parentId','transform','params','seed','tags'].includes(key))fail('INVALID_SCHEMA',`${path}/changes/${key}`,'Update accepts name, parentId, transform, params, seed, tags',command.id);
    Object.assign(object,changes);break;
   }
   case 'remove':{
    if(command.cascade!==undefined&&typeof command.cascade!=='boolean')fail('INVALID_SCHEMA',path,'cascade must be boolean',command.id);
    if(!doc.objects.some(o=>o.id===command.id))fail('MISSING_REFERENCE',path,'Object does not exist',command.id);
    const removed=new Set([command.id]);let size;
    do{size=removed.size;for(const o of doc.objects)if(removed.has(o.parentId))removed.add(o.id);}while(size!==removed.size);
    const children=[...removed].filter(id=>id!==command.id);
    if(children.length&&!command.cascade)fail('HAS_CHILDREN',path,`Cascade required; descendants: ${children.join(', ')}`,command.id);
    doc.objects=doc.objects.filter(o=>!removed.has(o.id));break;
   }
   case 'replaceViews':doc.views=command.views;doc.initialViewId=command.initialViewId;break;
   case 'replaceEnvironment':if(doc.schemaVersion!==1)fail('INCOMPATIBLE_COMMAND',path,'Use replaceVisual with version 2 scenes');doc.environment=command.environment;break;
   case 'replaceVisual':if(doc.schemaVersion!==2)fail('INCOMPATIBLE_COMMAND',path,'Migrate to version 2 before using replaceVisual');doc.visual=command.visual;break;
  }
 });return doc;
}
