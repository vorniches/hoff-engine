export const diagnostic = (code, path, message, objectId) => ({code,path,...(objectId === undefined ? {} : {objectId}),message});
export class WorldError extends Error {
  constructor(errors) { super(errors.map(e=>`${e.code} ${e.path}: ${e.message}`).join('\n')); this.name='WorldError';this.errors=errors; }
}
export function fail(code,path,message,objectId) { throw new WorldError([diagnostic(code,path,message,objectId)]); }
