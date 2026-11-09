import { registry as defaultRegistry } from '../../definitions/index.js';
import { resolveMatrices } from '../scene/validation.js';
import { deriveSeed } from '../random.js';
import { serializeScene,freezeJSON } from '../scene/serialization.js';
import { deriveSemantics } from '../construction/anchors.js';
import { resolveNetworks } from '../construction/connections.js';
import { Vector3, Quaternion, Euler } from 'three';
/** Authored state is private; each public read is detached. */
export class World {
 #document;
 constructor(document,revision,registry=defaultRegistry){this.#document=freezeJSON(structuredClone(document));this.revision=revision;this.matrices=resolveMatrices(document);this.objects=new Map(this.#document.objects.map(o=>[o.id,o]));
 const derived=deriveSemantics(this.#document,registry,this.matrices,revision);this.layouts=derived.layouts;this.semantics=derived.semantics;this.networks=resolveNetworks(this.#document,this.semantics,this.matrices);}
 getScene(){return structuredClone(this.#document);}
 listObjects(filter={}){return this.#document.objects.filter(o=>(filter.type===undefined||o.type===filter.type)&&(filter.parentId===undefined||o.parentId===filter.parentId)&&(filter.tag===undefined||o.tags?.includes(filter.tag))).map(o=>structuredClone({id:o.id,type:o.type,name:o.name,parentId:o.parentId,tags:o.tags??[]}));}
 getObject(id){
  const object=this.objects.get(id);if(!object)return null;
  const matrix=this.matrices.get(id),position=new Vector3(),quaternion=new Quaternion(),scale=new Vector3();matrix.decompose(position,quaternion,scale);
  return {...structuredClone(object),effectiveSeed:object.seed??deriveSeed(this.#document.seed,id),worldTransform:{position:position.toArray(),rotation:new Euler().setFromQuaternion(quaternion,'XYZ').toArray().slice(0,3),scale:scale.x,matrix:matrix.toArray()}};
 }
 exportScene(){return serializeScene(this.#document);}
}
