import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
import { networkSchema } from '../../engine/construction/connections.js';
export function registerDefinitions(add){
 add('assembly.group','group',{}, {},{generate:()=>{}});
 add('network.connections','network',networkSchema.properties,{}, {schema:networkSchema,generate:()=>{}});
}
