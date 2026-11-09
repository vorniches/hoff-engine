import fs from 'node:fs';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
const root='docs/verification/phase-3',pairs=[];
function compare(label,a,b){
 const first=PNG.sync.read(fs.readFileSync(`${root}/${a}`)),second=PNG.sync.read(fs.readFileSync(`${root}/${b}`));assert.equal(first.width,second.width);assert.equal(first.height,second.height);
 let max=0,sum=0,changed=0;for(let i=0;i<first.data.length;i+=4){let delta=0;for(let c=0;c<3;c++){const d=Math.abs(first.data[i+c]-second.data[i+c]);sum+=d;max=Math.max(max,d);delta=Math.max(delta,d);}if(delta>0)changed++;}
 pairs.push({label,a,b,width:first.width,height:first.height,maxChannelDifference:max,meanAbsoluteChannelDifference:sum/(first.width*first.height*3),fractionChanged:changed/(first.width*first.height)});assert.ok(max<=1,`${label} exceeds the recorded environment tolerance`);
}
for(let i=0;i<3;i++)compare(`legacy-migration-${i}`,`before-legacy/frame-${i}.png`,`migrated-legacy/frame-${i}.png`);
for(const [index,candidate] of [[0,0],[1,1],[2,3]]){compare(`same-state-${index}`,`review-frames/frame-${candidate}.png`,`review-repeat/frame-${index}.png`);compare(`fresh-reload-${index}`,`review-repeat/frame-${index}.png`,`review-reload/frame-${index}.png`);}
fs.writeFileSync(`${root}/reproducibility.json`,JSON.stringify({tolerance:{maxChannelDifference:1,derivation:'Observed same-state and reload samples below; one channel level allows byte rounding on this recorded graphics environment.'},pairs},null,2)+'\n');console.log(JSON.stringify(pairs.map(({label,maxChannelDifference})=>({label,maxChannelDifference})),null,2));
const measurements=[];for(const name of ['review-frames','review-spatial','review-compact','review-linear']){
 const manifest=JSON.parse(fs.readFileSync(`${root}/${name}/manifest.json`));for(const frame of manifest.frames){const d=frame.diagnostics;measurements.push({bundle:name,view:frame.selectedView,graphics:manifest.graphics,profile:{id:d.visual.profileId,version:d.visual.profileVersion},instances:d.instances,drawCalls:d.drawCalls,triangles:d.triangles,geometries:d.geometries,textures:d.textures,programs:d.programs,ownedResources:d.ownedResources,lights:d.lights,particles:d.snowCount,shadow:d.rendering.shadow,pixelRatio:d.pixelRatio,viewport:frame.viewport});}
}
fs.writeFileSync(`${root}/canvas-resource-measurements.json`,JSON.stringify(measurements,null,2)+'\n');
