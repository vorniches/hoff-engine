import { writeFile } from 'node:fs/promises';
const object=(properties,required=Object.keys(properties))=>({type:'object',additionalProperties:false,properties,required});
const text={type:'string',minLength:1};
const ref={anyOf:[text,{type:'null'}]};
const vec={type:'array',prefixItems:Array(3).fill({type:'number'}),items:false,minItems:3,maxItems:3};
const seed={type:'integer',minimum:0,maximum:4294967295};
const schema={
 $schema:'https://json-schema.org/draft/2020-12/schema',
 ...object({schemaVersion:{const:1},id:text,name:text,seed,environment:object({profile:text,overrides:{type:'object'}}),
 objects:{type:'array',items:object({id:text,type:text,typeVersion:{type:'integer'},name:text,parentId:ref,
 transform:object({position:vec,rotation:vec,scale:{type:'number',exclusiveMinimum:0}}),params:{type:'object'},seed,tags:{type:'array',items:text,uniqueItems:true}},['id','type','typeVersion','parentId','transform','params'])},
 views:{type:'array',minItems:1,items:object({id:text,relativeTo:ref,position:vec,target:vec,fov:{type:'number',exclusiveMinimum:0,exclusiveMaximum:180},near:{type:'number',exclusiveMinimum:0},far:{type:'number',exclusiveMinimum:0}},['id','position','target','fov'])},initialViewId:text})};
await writeFile('src/engine/scene/schema.json',JSON.stringify(schema,null,2)+'\n');
