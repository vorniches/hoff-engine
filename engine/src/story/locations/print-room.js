import * as THREE from 'three';
import { block, panel, photoMat, prism } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/** A reprographics shop with a paper counter, plan rolls and a task light. */
export function createPrintRoom() {
  const scene = new THREE.Scene();
  const part = (w,h,d,material,x,y,z,options={}) =>
    block(w,h,d,material,{parent:scene,x,y,z,...options});
  const wall = photoMat('painted-plaster',{color:'#a3b6ac'});
  const trim = photoMat('metal-panels',{color:'#415d5e'});
  const oak = photoMat('wood',{color:'#ad825b'});
  const paper = photoMat('paper',{color:'#eadbc0'});
  part(5,.1,4,photoMat('wood-floor',{color:'#86776c'}),0,-.05,0,{surface:'floor'});
  for (const x of [-2.55,2.55]) part(.1,2.8,4,wall,x,1.4,0);
  part(5,2.8,.1,wall,0,1.4,2.05);
  // A real opening admits the daylight behind the plan rack.
  part(5,1.14,.1,wall,0,.57,-2.05);
  part(5,.32,.1,wall,0,2.64,-2.05);
  for (const x of [-1.92,1.92]) part(1.16,1.34,.1,wall,x,1.81,-2.05);
  panel(4.4,2.6,new THREE.MeshBasicMaterial({map:photoTexture('view-day')}),{parent:scene,y:1.78,z:-2.65});
  for (const x of [-1.36,0,1.36]) part(.05,1.4,.09,trim,x,1.81,-2);
  for (const y of [1.14,2.48]) part(2.8,.06,.18,trim,0,y,-2);
  part(5,.08,4,photoMat('ceiling-tiles'),0,2.84,0);
  part(1.58,.055,.76,oak,-.52,.8725,-.48,{surface:'counter'});
  for (const x of [-1.21,.17]) part(.07,.845,.66,trim,x,.4225,-.48);
  // Flat files below the window and rolls in the end rack.
  part(1.4,.79,.55,trim,-1.61,.395,-1.69);
  for (const y of [.12,.27,.42,.57,.72]) {
    part(1.34,.135,.035,oak,-1.61,y,-1.40);
    part(.21,.022,.05,trim,-1.61,y,-1.37);
  }
  for (let i=0;i<5;i++) {
    const x=-2.12+i*.18;
    const roll=prism(.068,.068,.72,paper,{parent:scene,x,y:.87,z:-1.68,sides:10,rx:Math.PI/2});
    prism(.032,.032,.722,trim,{parent:roll,sides:10});
  }
  const lamp = photoMat('plastic',{color:'#fff4ca',emissive:'#ffe2b4',emissiveIntensity:1.1});
  part(1.1,.065,.16,trim,-.52,2.21,-.48);
  part(1.02,.012,.125,lamp,-.52,2.17,-.48);
  for(const x of [-.94,-.1]) part(.012,.56,.012,trim,x,2.52,-.48);
  const light = new THREE.PointLight('#ffe3bd',2.4,4);
  light.position.set(-.52,2.10,-.48);
  scene.add(light);
  const strip=photoMat('plastic',{color:'#edf4fa',emissive:'#d5eaff',emissiveIntensity:1.2});
  part(1.18,.036,.18,trim,1.05,2.76,.36);
  part(1.1,.01,.14,strip,1.05,2.737,.36);
  const copierLight=new THREE.PointLight('#e0efff',6.5,4.2);
  copierLight.position.set(1.05,2.68,.36);
  scene.add(copierLight);
  const windowLight=new THREE.PointLight('#c8dceb',7,5);
  windowLight.position.set(.8,1.85,-1.82);
  scene.add(windowLight);
  return {scene, light:'office-morning', anchors:{}, ambience:{beds:[{sound:'amb-office-tone',gain:.35},{sound:'amb-fluorescent',gain:.18}],extras:[]}};
}
