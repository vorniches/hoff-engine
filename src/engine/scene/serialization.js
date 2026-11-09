import { fail } from './errors.js';
/** Reject lossy JSON values and cycles before copying or serializing. */
export function assertJSON(value, path='', seen=new Set()) {
 if(value===null || typeof value==='string' || typeof value==='boolean') return;
 if(typeof value==='number' && Number.isFinite(value)) return;
 if(typeof value!=='object' || seen.has(value) || (!Array.isArray(value) && Object.getPrototypeOf(value)!==Object.prototype && Object.getPrototypeOf(value)!==null)) fail('INVALID_SCHEMA',path,'Expected finite JSON data');
 seen.add(value);
 for(const key of Reflect.ownKeys(value)) {
  if(Array.isArray(value) && key==='length')continue;
  if(typeof key!=='string')fail('INVALID_SCHEMA',path,'Symbol keys are unsupported');
  const d=Object.getOwnPropertyDescriptor(value,key);
  if(!d.enumerable)fail('INVALID_SCHEMA',`${path}/${key}`,'Non-enumerable fields are unsupported');
  if(!('value' in d))fail('INVALID_SCHEMA',`${path}/${key}`,'Accessors are unsupported');
  assertJSON(d.value,`${path}/${key}`,seen);
 }
 if(Array.isArray(value))for(let i=0;i<value.length;i++)if(!Object.hasOwn(value,i))fail('INVALID_SCHEMA',path,'Sparse arrays are unsupported');
 seen.delete(value);
}
export function parseScene(input) {
 try { const value=typeof input==='string'?JSON.parse(input):input;assertJSON(value);return structuredClone(value); }
 catch(error) { if(error.errors)throw error;fail('INVALID_SCHEMA','',error.message); }
}
export const serializeScene = document => { assertJSON(document);return JSON.stringify(document,null,2)+'\n'; };
/** Internal authored/layout inputs are read-only; public boundaries return detached copies. */
export function freezeJSON(value){
 if(value&&typeof value==='object'){for(const child of Object.values(value))freezeJSON(child);Object.freeze(value);}return value;
}
