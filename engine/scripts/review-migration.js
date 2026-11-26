import { PNG } from 'pngjs';
import { readFileSync,writeFileSync } from 'node:fs';
const root='docs/verification/phase-1';
const currentRoot=process.env.MIGRATION_CURRENT_ROOT??`${root}/migrated`;
const metricsPath=process.env.MIGRATION_METRICS_PATH??`${root}/visual-metrics.json`;
const metrics={};
for(const view of ['window','ground','overview','rear-review','side-review','window-outside']){
 const baseline=PNG.sync.read(readFileSync(`${root}/baseline/${view}.png`)),current=PNG.sync.read(readFileSync(`${currentRoot}/${view}.png`));
 if(baseline.width!==current.width||baseline.height!==current.height)throw new Error('Viewport mismatch');
 let absolute=0,changed=0;const image=new PNG({width:baseline.width,height:baseline.height});
 for(let i=0;i<baseline.data.length;i+=4){let delta=0;for(let c=0;c<3;c++){const d=Math.abs(baseline.data[i+c]-current.data[i+c]);absolute+=d;delta=Math.max(delta,d);image.data[i+c]=Math.min(255,d*4);}image.data[i+3]=255;if(delta>8)changed++;}
 metrics[view]={meanAbsoluteChannelDifference:absolute/(baseline.width*baseline.height*3),fractionPixelsOverEightLevels:changed/(baseline.width*baseline.height)};
 writeFileSync(`${currentRoot}/${view}-difference.png`,PNG.sync.write(image));
}
// Reviewed tolerance: no pixel may differ by more than eight channel levels.
// Fixed browser/GPU captures currently differ only by subpixel rounding.
if(Object.values(metrics).some(m=>m.fractionPixelsOverEightLevels!==0))process.exitCode=1;
writeFileSync(metricsPath,JSON.stringify(metrics,null,2)+'\n');console.log(metrics);
