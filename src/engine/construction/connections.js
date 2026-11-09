import { MAX_GRAPH_NODES,MAX_GRAPH_LINKS } from '../../templates/limits.js';
import { Matrix4,Vector3 } from 'three';
import { recordSchema } from '../definitions/registry.js';
import { anchorReferenceSchema,text,checked } from './data.js';
import { anchorFrom } from './anchors.js';
import { fail } from '../scene/errors.js';
export const NETWORK_TYPE='network.connections';
export const networkSchema=recordSchema({tolerance:{type:'number',exclusiveMinimum:0,maximum:.1},nodes:{type:'array',maxItems:MAX_GRAPH_NODES,items:recordSchema({id:text,anchor:anchorReferenceSchema})},links:{type:'array',maxItems:MAX_GRAPH_LINKS,items:{...recordSchema({id:text,from:text,to:text,kind:{enum:['surface','junction','approach']},surfaceId:text}),required:['id','from','to','kind']}}});
const pathKinds=new Set(['path-end','path-center']);
function distance(a,b){const d=new Vector3(...a).distanceTo(new Vector3(...b));if(!Number.isFinite(Math.fround(d)))fail('INVALID_CONNECTION','/distance','Connection distance must remain finite');return d;}
/** Build one immutable-by-boundary graph from a candidate; no renderer allocations. */
export function resolveNetwork(object,objects,semantics,matrices){
 const {tolerance,nodes,links}=object.params,byId=new Map(),byLink=new Set(),edges=new Map();
 for(const node of nodes){
  if(byId.has(node.id))fail('DUPLICATE_ID','/params/nodes',`Duplicate network node ${node.id}`,object.id);
  const anchor=anchorFrom(semantics,node.anchor,`/objects/${object.id}/params/nodes/${node.id}`);
  if(!pathKinds.has(anchor.kind)&&anchor.kind!=='entrance-approach')fail('INVALID_ANCHOR_KIND','/params/nodes',`Unsupported connection anchor kind ${anchor.kind}`,object.id);
  if(pathKinds.has(anchor.kind)){const normal=new Vector3(0,1,0).transformDirection(matrices.get(node.anchor.objectId));if(Math.abs(normal.x)>1e-8||Math.abs(normal.z)>1e-8||normal.y<0)fail('UNSUPPORTED_CONNECTION','/params/nodes','Referenced paths must be horizontal and upward-facing',object.id);}
  byId.set(node.id,{...node,kind:anchor.kind,position:anchor.worldFrame.position});edges.set(node.id,[]);
 }
 const resolved=[];
 for(const link of links){
  if(byLink.has(link.id))fail('DUPLICATE_ID','/params/links',`Duplicate link ${link.id}`,object.id);byLink.add(link.id);
  const from=byId.get(link.from),to=byId.get(link.to);if(!from||!to||from===to)fail('INVALID_CONNECTION','/params/links',`Link ${link.id} needs distinct existing nodes`,object.id);
  const length=distance(from.position,to.position);
  if(link.kind==='surface'){
   const surface=objects.get(link.surfaceId);if(surface?.type!=='surface.path')fail('INVALID_CONNECTION','/params/links',`Link ${link.id} needs a path surface`,object.id);
   if(!pathKinds.has(from.kind)||!pathKinds.has(to.kind))fail('INVALID_ANCHOR_KIND','/params/links',`Surface link ${link.id} needs path anchors`,object.id);
   const matrix=matrices.get(surface.id),normal=new Vector3(0,1,0).transformDirection(matrix);
   if(Math.abs(normal.x)>1e-8||Math.abs(normal.z)>1e-8||normal.y<0)fail('UNSUPPORTED_CONNECTION','/params/links',`Path ${surface.id} must be horizontal and upward-facing`,object.id);
   const inverse=matrix.clone().invert(),scale=new Vector3().setFromMatrixScale(matrix).x,epsilon=tolerance/scale;
   const layout=semantics.get(surface.id).layout;
   if(![layout.width,layout.depth,layout.top].every(n=>Number.isFinite(Math.fround(n)))||Math.fround(layout.width)<=0||Math.fround(layout.depth)<=0||Math.fround(length)<=0)fail('INVALID_CONNECTION','/params/links','Supporting surface and segment must have finite nonzero GPU extent',object.id);
   for(const node of [from,to]){const p=new Vector3(...node.position).applyMatrix4(inverse);
    if(Math.abs(p.y-layout.top)>epsilon||Math.abs(p.x)>layout.width/2+epsilon||Math.abs(p.z)>layout.depth/2+epsilon)fail('INVALID_CONNECTION','/params/links',`Node ${node.id} lies outside supporting path ${surface.id}`,object.id);
   }
  }else{
   if(link.surfaceId!==undefined)fail('INVALID_CONNECTION','/params/links',`Only surface links accept surfaceId`,object.id);
   const valid=link.kind==='junction'?pathKinds.has(from.kind)&&pathKinds.has(to.kind):((from.kind==='entrance-approach'&&to.kind==='path-end')||(to.kind==='entrance-approach'&&from.kind==='path-end'));
   if(!valid)fail('INVALID_ANCHOR_KIND','/params/links',`Incompatible ${link.kind} anchors`,object.id);
   if(length>tolerance)fail('CONNECTION_GAP','/params/links',`Link ${link.id} gap ${length} exceeds tolerance ${tolerance}`,object.id);
  }
  const edge={...link,length,geometry:[from.position,to.position]};resolved.push(edge);edges.get(from.id).push({to:to.id,edge});edges.get(to.id).push({to:from.id,edge});
 }
 if(!Number.isFinite(Math.fround(resolved.reduce((sum,l)=>sum+l.length,0))))fail('INVALID_CONNECTION','/params/links','Aggregate route distance exceeds finite GPU coordinate range',object.id);
 return {id:object.id,nodes:byId,links:resolved,edges};
}
export function resolveNetworks(document,semantics,matrices){const objects=new Map(document.objects.map(o=>[o.id,o])),networks=new Map();for(const o of document.objects)if(o.type===NETWORK_TYPE)networks.set(o.id,resolveNetwork(o,objects,semantics,matrices));return networks;}
const querySchema=recordSchema({networkId:text,from:text,to:text});
export function queryRoute(world,input){
 const request=checked(querySchema,input,'/route'),network=world.networks.get(request.networkId);
 if(!network)fail('MISSING_REFERENCE','/networkId','Network must exist',request.networkId);
 if(!network.nodes.has(request.from)||!network.nodes.has(request.to))fail('MISSING_REFERENCE','/route','Route endpoints must be network node IDs',request.networkId);
 const queue=[request.from],previous=new Map([[request.from,null]]);
 for(let i=0;i<queue.length&&!previous.has(request.to);i++)for(const edge of network.edges.get(queue[i]))if(!previous.has(edge.to)){previous.set(edge.to,{node:queue[i],edge:edge.edge});queue.push(edge.to);}
 if(!previous.has(request.to))return {status:'unreachable',revision:world.revision,networkId:network.id,nodes:[],links:[],geometry:[]};
 const ids=[],links=[];let id=request.to;while(id!==null){ids.push(id);const p=previous.get(id);if(p)links.push(p.edge);id=p?.node??null;}
 ids.reverse();links.reverse();const nodes=ids.map(id=>structuredClone(network.nodes.get(id)));
 return {status:'connected',revision:world.revision,networkId:network.id,nodes,links:structuredClone(links),geometry:nodes.map(n=>n.position),distance:links.reduce((sum,l)=>sum+l.length,0)};
}
