import { requireScene } from './validation.js';
import { environmentVisual } from '../visual/profiles.js';
import { fail } from './errors.js';
/** Explicit detached conversion, retaining exact legacy effective appearance. */
export function migrateScene(input,registry){
 const document=requireScene(input,registry);
 if(document.schemaVersion!==1)fail('INCOMPATIBLE_COMMAND','/schemaVersion','Migration requires a version 1 source');
 document.visual=environmentVisual(document.environment);
 delete document.environment;document.schemaVersion=2;
 return requireScene(document,registry);
}
