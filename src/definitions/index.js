import { registerDefinitions as residentialDefinitions } from './residential/definitions.js';
import { registerDefinitions as interiorDefinitions } from './interior/definitions.js';
import { registerDefinitions as surfacesDefinitions } from './surfaces/definitions.js';
import { registerDefinitions as propsDefinitions } from './props/definitions.js';
import { registerDefinitions as vegetationDefinitions } from './vegetation/definitions.js';
import { registerDefinitions as lightingDefinitions } from './lighting/definitions.js';
import { registerDefinitions as weatherDefinitions } from './weather/definitions.js';
import { registerDefinitions as structuralDefinitions } from './structural/definitions.js';
import { DefinitionRegistry, recordSchema, positive } from '../engine/definitions/registry.js';
import * as generators from './generators.js';
import { authoringMetadata,layoutFor } from './semantics.js';
import { networkSchema } from '../engine/construction/connections.js';
import { MAX_STRUCTURE_WIDTH } from './limits.js';
import { createWeather } from '../weather.js';
export function createRegistry(){
 const registry=new DefinitionRegistry();
 const add=(type,name,properties={},defaults={},extra={})=>registry.register({type,typeVersion:1,schema:{...recordSchema(properties),required:Object.keys(properties).filter(k=>!Object.hasOwn(defaults,k))},defaults,authoring:authoringMetadata(type,name,properties,defaults),layout:params=>layoutFor(name,params),normalize:params=>({...structuredClone(defaults),...params}),generate:generators[`${name}Generator`],...extra});
 residentialDefinitions(add);
 interiorDefinitions(add);
 surfacesDefinitions(add);
 propsDefinitions(add);
 vegetationDefinitions(add);
 lightingDefinitions(add);
 weatherDefinitions(add);
 structuralDefinitions(add);
 return registry;
}
export const registry=createRegistry();
