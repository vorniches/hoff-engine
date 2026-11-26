import Ajv2020 from 'ajv/dist/2020.js';
import { parseScene } from '../scene/serialization.js';
import { WorldError } from '../scene/errors.js';
const ajv=new Ajv2020({strict:true,allErrors:true,strictNumbers:true});const validators=new WeakMap();
export function checked(schema,input,path=''){
 const value=parseScene(input);if(!validators.has(schema))validators.set(schema,ajv.compile(schema));const validate=validators.get(schema);
 if(!validate(value))throw new WorldError(validate.errors.map(e=>({code:'INVALID_PARAMS',path:path+e.instancePath,message:e.message})));
 return value;
}
export const text={type:'string',minLength:1,maxLength:128};
export const vec={type:'array',prefixItems:[{type:'number'},{type:'number'},{type:'number'}],minItems:3,maxItems:3,items:false};
export const transformSchema={type:'object',additionalProperties:false,properties:{position:vec,rotation:vec,scale:{type:'number',exclusiveMinimum:0}},required:['position','rotation','scale']};
export const anchorReferenceSchema={type:'object',additionalProperties:false,properties:{objectId:text,anchorId:text},required:['objectId','anchorId']};
export const identity=()=>({position:[0,0,0],rotation:[0,0,0],scale:1});
