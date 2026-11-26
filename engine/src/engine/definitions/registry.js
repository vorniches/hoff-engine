/** Exact type/version lookup; legacy omitted versions resolve version 1. */
export class DefinitionRegistry {
 #definitions=new Map();
 register(definition){
  if(typeof definition.type!=='string'||!definition.type||!Number.isInteger(definition.typeVersion)||definition.typeVersion<1)throw new TypeError('Definitions require a type and a positive exact version');
  if(!this.#definitions.has(definition.type))this.#definitions.set(definition.type,new Map());
  const versions=this.#definitions.get(definition.type);
  if(versions.has(definition.typeVersion))throw new Error(`Duplicate definition: ${definition.type}@${definition.typeVersion}`);
  versions.set(definition.typeVersion,Object.freeze(definition));return this;
 }
 get(type,version=1){return this.#definitions.get(type)?.get(version);}
 hasType(type){return this.#definitions.has(type);}
 values(){return [...this.#definitions.values()].flatMap(versions=>[...versions.values()]);}
}
export const recordSchema=properties=>({type:'object',additionalProperties:false,properties,required:Object.keys(properties)});
export const positive={type:'number',exclusiveMinimum:0};
