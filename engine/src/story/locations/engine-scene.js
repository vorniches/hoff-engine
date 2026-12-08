import * as THREE from 'three';
import { World } from '../../engine/world/world.js';
import { RenderAdapter } from '../../engine/render/adapter.js';
import { createRegistry } from '../../definitions/index.js';
import winterCourtyard from '../../../scenes/winter-courtyard.scene.json' with { type: 'json' };

/**
 * `engine-scene`: a construction scene of the engine (apartment blocks, snow, banks, winter trees, lamps,
 * snowfall, cars, playground) used as a story location. Nothing is modelled here: the engine's own
 * RenderAdapter builds the scene file and the story gets its root, its snowfall and its saved views.
 *
 * Options: `scene` ('winter-courtyard', the courtyard from scenes/winter-courtyard.scene.json),
 * `exclude` (object types to leave out), `snowAt` ([x, y, z] the snowfall stays centred on; it wraps
 * ±85 m round that point).
 */
const SCENES={'winter-courtyard':winterCourtyard};

export function createEngineScene({scene='winter-courtyard',doc:own=null,exclude=[],snowAt=[0,2,0],hide=[]}={}){
 // A story may compose its own place from the engine's definitions: `doc` is a scene document (same
 // format as scenes/*.scene.json) and takes the place of a named scene.
 const doc=structuredClone(own??SCENES[scene]);
 if(!doc)throw new Error(`Unknown engine scene "${scene}"`);
 if(exclude.length){
  const gone=new Set(doc.objects.filter(o=>exclude.includes(o.type)).map(o=>o.id));
  doc.objects=doc.objects.filter(o=>!gone.has(o.id)).map(o=>o.type==='weather.snowfall'?{...o,params:{...o.params,exclusions:(o.params.exclusions??[]).filter(id=>!gone.has(id))}}:o);
 }
 const camera=new THREE.PerspectiveCamera(53,9/16,.07,500);camera.position.set(...snowAt);
 const generation=new RenderAdapter({registry:createRegistry(),camera}).prepare(new World(doc,1));
 const root=new THREE.Scene();
 for(const child of [...generation.root.children])root.add(child);
 // Objects that only serve another object (a window room's frame kept for its snowfall exclusion).
 for(const id of hide)root.getObjectByName(id)?.traverse(n=>{if(n.isMesh)n.visible=false;});
 root.traverse(n=>{if(n.isMesh&&!n.userData.surface&&n.geometry?.boundingBox!==undefined)n.receiveShadow=true;});
 return {scene:root,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors:{},layout:{views:doc.views},
  update(t){for(const weather of generation.weather)weather.update(t);}};
}
