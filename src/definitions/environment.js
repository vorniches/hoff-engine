import * as THREE from 'three';
import { MAX_ENVIRONMENT_GAIN, MAX_FOG_DENSITY } from './limits.js';
import { recordSchema } from '../engine/definitions/registry.js';
export const environmentDefaults=Object.freeze({background:'#4e606d',fogColor:'#52636f',fogDensity:.0088,exposure:.91,hemisphereSky:'#b4c7d7',hemisphereGround:'#465965',hemisphereIntensity:1.15,ambientColor:'#6f8595',ambientIntensity:.12,directionalColor:'#b3c6d6',directionalIntensity:.28});
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'},intensity={type:'number',minimum:0,maximum:MAX_ENVIRONMENT_GAIN},fogDensity={type:'number',minimum:0,maximum:MAX_FOG_DENSITY};
export const environmentSchema={...recordSchema(Object.fromEntries(Object.keys(environmentDefaults).map(key=>[key,key.includes('Color')||key.startsWith('hemisphere')&&!key.endsWith('Intensity')||key==='background'?color:key==='fogDensity'?fogDensity:intensity]))),required:[]};
export function buildEnvironment(config,root,own){
 root.background=new THREE.Color(config.background);root.fog=new THREE.FogExp2(config.fogColor,config.fogDensity);
 root.add(new THREE.HemisphereLight(config.hemisphereSky,config.hemisphereGround,config.hemisphereIntensity));
 root.add(new THREE.AmbientLight(config.ambientColor,config.ambientIntensity));
 const daylight=new THREE.DirectionalLight(config.directionalColor,config.directionalIntensity);root.add(daylight);own(daylight);
 daylight.position.set(-45,90,25);daylight.castShadow=true;daylight.shadow.mapSize.set(2048,2048);
 Object.assign(daylight.shadow.camera,{left:-120,right:120,top:120,bottom:-120,near:1,far:250});
 daylight.shadow.bias=-.00025;daylight.shadow.normalBias=.12;daylight.shadow.radius=5;
 const sky=new THREE.Mesh(own(new THREE.SphereGeometry(400,24,16)),own(new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 vPos;void main(){float h=smoothstep(-10.,210.,vPos.y);vec3 color=mix(vec3(.32,.387,.431),vec3(.269,.328,.375),h);gl_FragColor=vec4(color,1.);}'
 })));root.add(sky);return sky;
}
