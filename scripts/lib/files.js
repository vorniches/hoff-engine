import * as fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fail } from '../../src/engine/scene/errors.js';
export async function readJSON(file,signal){
 if(!file)fail('INVALID_ARGUMENT','/input','An explicit input file is required');
 const stat=await fs.stat(file);if(!stat.isFile()||stat.size>8*1024*1024)fail('RESOURCE_LIMIT',file,'Input must be a regular JSON file of at most 8 MiB');
 try{return JSON.parse(await fs.readFile(file,{encoding:'utf8',signal}));}catch(error){if(error instanceof SyntaxError)fail('INVALID_SCHEMA',file,error.message);throw error;}
}
export async function atomicWrite(file,content,{overwrite=false,signal,diagnostics=[]}={}){
 const target=path.resolve(file),temporary=`${target}.tmp-${randomUUID()}`;
 try{signal?.throwIfAborted();await fs.writeFile(temporary,content,{flag:'wx',signal});signal?.throwIfAborted();
  if(overwrite)await fs.rename(temporary,target);else await fs.link(temporary,target);
 }finally{await fs.rm(temporary,{force:true}).catch(error=>diagnostics.push({code:'CLEANUP_FAILED',path:temporary,message:error.message}));}
 return target;
}
export async function stageBundle(output){return fs.mkdtemp(`${path.resolve(output)}.stage-`);}
export async function publishBundle(staging,output,{replace=false,signal,diagnostics=[]}={}){
 const target=path.resolve(output),backup=`${target}.backup-${randomUUID()}`,lock=`${target}.lock`;let locked=false,backed=false,published=false,reserved=false;
 try{
  await fs.writeFile(lock,'capture publication',{flag:'wx'});locked=true;signal?.throwIfAborted();
  const existing=await fs.lstat(target).catch(error=>{if(error.code==='ENOENT')return null;throw error;});if(existing&&!existing.isDirectory())fail('INVALID_OUTPUT',target,'A capture bundle target must be a directory');
  const exists=await fs.lstat(target).then(()=>true,error=>{if(error.code==='ENOENT')return false;throw error;});
  if(exists&&!replace)fail('OUTPUT_EXISTS',target,'Capture output exists; explicit --replace is required');
  if(exists){await fs.rename(target,backup);backed=true;}else{await fs.mkdir(target);reserved=true;}
  signal?.throwIfAborted();await fs.rename(staging,target);published=true;signal?.throwIfAborted();
 }catch(error){
  if(published)await fs.rename(target,staging);
  else if(reserved)await fs.rmdir(target);
  if(backed)await fs.rename(backup,target);
  throw error;
 }finally{if(locked)await fs.rm(lock,{force:true}).catch(error=>diagnostics.push({code:'CLEANUP_FAILED',path:lock,message:error.message}));}
 if(backed)await fs.rm(backup,{recursive:true,force:true}).catch(error=>diagnostics.push({code:'CLEANUP_FAILED',path:backup,message:error.message}));return target;
}
