import { readFile } from 'node:fs/promises';
import { validateScene } from '../src/engine/scene/validation.js';
const paths=process.argv.slice(2);if(!paths.length)paths.push('scenes/minimal.scene.json','scenes/winter-courtyard.scene.json');
for(const path of paths){try{const result=validateScene(await readFile(path,'utf8'));console.log(`${path}: ${result.valid?'valid':JSON.stringify(result.errors,null,2)}`);if(!result.valid)process.exitCode=1;}catch(error){console.error(`${path}: ${error.message}`);process.exitCode=1;}}
