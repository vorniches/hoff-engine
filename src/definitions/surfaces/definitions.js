import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
import { winterPathGenerator } from './winter.js';
export function registerDefinitions(add){
 add('terrain.snow','terrain');
 add('surface.path','road',{width:positive,depth:positive});
 add('surface.path','road',{width:{type:'number',minimum:.1,maximum:200},depth:{type:'number',minimum:.1,maximum:50}},{},{typeVersion:2,generate:winterPathGenerator,layout:p=>{const layout=layoutFor('road',p);layout.envelope.min[1]=-.12;return layout;}});
}
