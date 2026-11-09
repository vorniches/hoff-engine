import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
export function registerDefinitions(add){
 add('residential.apartment-block','building',{width:{type:'number',minimum:8,maximum:MAX_STRUCTURE_WIDTH},depth:{type:'number',minimum:4,maximum:50},floors:{type:'integer',minimum:1,maximum:40}},{depth:12,floors:7});
}
