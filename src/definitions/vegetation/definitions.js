import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
export function registerDefinitions(add){
 add('vegetation.winter-tree','tree',{height:positive,birch:{type:'boolean'}},{height:10,birch:false});
}
