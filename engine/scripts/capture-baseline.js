import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
const page=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:1});
await page.goto('http://localhost:5173/docs/verification/phase-1/baseline/index.html');
await page.waitForFunction(()=>window.sceneDiagnostics?.().ready);
await page.evaluate(()=>baselineSetPaused(true));
const inventory=await page.evaluate(()=>({objects:globalThis.migrationInventory,weatherSeed:globalThis.migrationWeatherSeed,diagnostics:sceneDiagnostics()}));
await writeFile('docs/verification/phase-1/baseline/inventory.json',JSON.stringify(inventory,null,2)+'\n');
const stats={};
for(const view of ['window','ground','overview','rear-review','side-review','window-outside']){
 await page.evaluate(view=>{baselineSetView(view);baselineFrame();},view);
 stats[view]=await page.evaluate(()=>sceneDiagnostics());
 await page.screenshot({timeout:120000,path:`docs/verification/phase-1/baseline/${view}.png`});
}
await writeFile('docs/verification/phase-1/baseline/render-stats.json',JSON.stringify(stats,null,2)+'\n');
await browser.close();
