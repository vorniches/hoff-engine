import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
export function registerDefinitions(add){
 add('interior.window-room','room',{}, {},{metadata:p=>({exclusion:layoutFor('room',p).exclusion})});
}
