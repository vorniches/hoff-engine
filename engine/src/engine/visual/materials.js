import * as THREE from 'three';
import { surface } from './legacy-materials.js';
import { deriveSeed } from '../random.js';
import { fail } from '../scene/errors.js';
export function checkMetricPart(matrix,geometry,ownerMatrix){
 const gpu=new THREE.Matrix4().fromArray(matrix.elements.map(Math.fround));
 const inverse=gpu.clone().invert();
 if(gpu.determinant()===0||![0,1,2,4,5,6,8,9,10].every(i=>Number.isFinite(inverse.elements[i])&&Math.abs(inverse.elements[i])<=1e6))fail('INVALID_PARAMS','/visual/materials','Rendered metric part must have an invertible GPU matrix with linear inverse magnitude at most 1000000');
 geometry.computeBoundingBox();const sampled=geometry.boundingBox.clone().applyMatrix4(metricFrame(ownerMatrix).multiply(matrix));
 if([...sampled.min.toArray(),...sampled.max.toArray()].some(n=>!Number.isFinite(n)||Math.abs(n)>8192))fail('INVALID_PARAMS','/visual/materials','Metric sampling coordinates must remain within 8192 meters');
}
/** Owner origin and orientation follow the object; coordinate units stay meters. */
export function metricFrame(ownerMatrix){
 const scale=new THREE.Vector3().setFromMatrixScale(ownerMatrix).x;
 return new THREE.Matrix4().makeScale(scale,scale,scale).multiply(ownerMatrix.clone().invert());
}
export function appearanceAttributes(geometry,records,instanced){
 const Attribute=instanced?THREE.InstancedBufferAttribute:THREE.BufferAttribute;
 for(let row=0;row<3;row++){
  const values=new Float32Array(records.length*4);
  records.forEach(({frame},i)=>{const e=frame.elements;values.set([e[row],e[row+4],e[row+8],e[row+12]],i*4);});
  geometry.setAttribute(`aMaterialRow${row}`,new Attribute(values,4));
 }
 geometry.setAttribute('aMaterialVariation',new Attribute(new Float32Array(records.map(r=>r.variation)),1));
}
export function materialRecord(matrix,ownerId,role,feature){return {frame:metricFrame(matrix),variation:deriveSeed(0,`appearance:${ownerId}:${role}:${feature}`)/4294967296};}
export function createVisualPalette(effective){
 return Object.fromEntries(Object.entries(effective.materials).map(([role,config])=>{
  const family=config.family;
  const patternFrequency={brick:1/.078,cladding:1/.14,concrete:2.1*4.13,metal:2.1*4.13,snow:.27*4.13,road:.4*4.13,wood:95,bark:35,glass:2,plain:2,emissive:2}[family];
  const reliefFrequency={brick:35,cladding:1/.14,concrete:24,metal:24,snow:45,road:60,wood:95,bark:35,glass:20,plain:20,emissive:20}[family];
  const material=surface(config.color,family==='metal'?'concrete':family==='emissive'?'plain':family,{roughness:config.roughness,metalness:family==='metal'?.25:family==='glass'?.12:0,emissive:config.emissive,emissiveIntensity:config.emissiveIntensity});
  const original=material.onBeforeCompile;
  const uniforms={uPatternScale:{value:config.patternScale},uRelief:{value:config.relief},uAging:{value:config.aging},uSnow:{value:config.snow},uSnowColor:{value:new THREE.Color(effective.materials.snow.color)},uBaseColor:{value:0},uSkyColor:{value:new THREE.Color(effective.sky.horizon)}};
  material.userData.visualUniforms=uniforms;
  material.onBeforeCompile=shader=>{
   original(shader);Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=shader.vertexShader.replace('varying vec3 vMaterialPosition;',`varying vec3 vMaterialPosition;
varying vec3 vSnowWorldNormal;
attribute vec4 aMaterialRow0,aMaterialRow1,aMaterialRow2;
attribute float aMaterialVariation;
varying float vMaterialVariation;`);
   shader.vertexShader=shader.vertexShader.replace('vMaterialPosition = (materialMatrix * vec4(position, 1.)).xyz;',`vec4 materialWorld = materialMatrix * vec4(position, 1.);
vMaterialPosition = vec3(dot(aMaterialRow0,materialWorld),dot(aMaterialRow1,materialWorld),dot(aMaterialRow2,materialWorld));
vMaterialVariation = aMaterialVariation;`);
   shader.vertexShader=shader.vertexShader.replace('vMaterialNormal = normalize(mat3(materialMatrix) * normal);',`vec3 worldNormal=normalize(transpose(inverse(mat3(materialMatrix)))*normal);
vSnowWorldNormal=worldNormal;
vMaterialNormal=normalize(vec3(dot(aMaterialRow0.xyz,worldNormal),dot(aMaterialRow1.xyz,worldNormal),dot(aMaterialRow2.xyz,worldNormal)));`);
   shader.fragmentShader=shader.fragmentShader.replace('varying vec3 vMaterialPosition;',`varying vec3 vMaterialPosition;
varying vec3 vSnowWorldNormal;
varying float vMaterialVariation;
uniform float uPatternScale,uRelief,uAging,uSnow,uBaseColor;
uniform vec3 uSnowColor,uSkyColor;`);
   // Supported metric coordinates are bounded during generation.
   shader.fragmentShader=shader.fragmentShader.replace('vec3 mp = vMaterialPosition;',`vec3 mp=vMaterialPosition/uPatternScale;
float footprint=max(length(dFdx(mp)),length(dFdy(mp)));
float patternFilter=1.-smoothstep(.25,.5,footprint*${patternFrequency.toFixed(8)});
float detailFilter=1.-smoothstep(.25,.5,footprint*${reliefFrequency.toFixed(8)});
vec3 originalDiffuse=diffuseColor.rgb;`);
   if(['plain','emissive','glass'].includes(family))shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`diffuseColor.rgb*=.97+.06*noise3(mp*2.);relief=noise3(mp*20.)*.0002;\n#include <normal_fragment_begin>`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`diffuseColor.rgb=mix(originalDiffuse,diffuseColor.rgb,uAging*patternFilter);
diffuseColor.rgb*=mix(1.,mix(.94,1.04,vMaterialVariation),uAging);
diffuseColor.rgb=mix(diffuseColor.rgb,uSnowColor,uSnow*smoothstep(.3,.85,normalize(vSnowWorldNormal).y));
relief*=uRelief*detailFilter*uPatternScale;
#include <normal_fragment_begin>`);
   if(family==='glass')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float grazing=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
outgoingLight=mix(outgoingLight,uSkyColor, .12+grazing*.48);
#include <opaque_fragment>`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','if(uBaseColor>.5)outgoingLight=diffuseColor.rgb;\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey=()=>`courtyard-metric-v2-${family}`;
  material.name=role;return [role,material];
 }));
}
