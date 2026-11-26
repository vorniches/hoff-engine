import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
import { createWeather } from '../../weather.js';
export function registerDefinitions(add){
 add('weather.snowfall','weather',{exclusions:{type:'array',items:{type:'string',minLength:1},uniqueItems:true}},{exclusions:[]},{references:[{field:'exclusions',type:'interior.window-room',unique:true}],generate:(p,ctx)=>createWeather(ctx.scene,ctx.renderer,ctx.camera,{...ctx,exclusions:p.exclusions.map(id=>ctx.metadata.get(id))})});
}
