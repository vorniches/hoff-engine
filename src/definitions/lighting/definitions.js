import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
export function registerDefinitions(add){
 add('lighting.lamp','lamp',{height:positive,localLight:{type:'boolean'}},{height:3.8,localLight:false});
}
