import { test, expect } from '@playwright/test';

test('every catalog entry constructs its physical shape, grips, openings and fixtures',async({page})=>{
 await page.goto('/package.json');
 const results=await page.evaluate(async ()=>{
  const {PROP_KINDS,LOCATIONS}=await import('/src/story/build.js');
  const draw=()=>{},options={drawFace:draw,drawPage:draw,drawMap:draw,strokes:[{points:[[0,.1],[.3,.5]]}]};
  const failures=[];
  for(const [name,build] of Object.entries({...PROP_KINDS,...LOCATIONS})){
   try {
    const {physical:p}=build(options);
    if(!p.solid.length||!p.roles.length)failures.push(name+' has no body');
    if(p.roles.includes('carryable')&&!Object.keys(p.grips).length)failures.push(name+' has no grasp');
    if(p.roles.includes('door')&&p.passage.portal.isEmpty())failures.push(name+' has no passage');
    if(p.roles.includes('container')&&!p.interior.box.containsPoint(p.interior.box.getCenter(p.interior.box.min.clone())))failures.push(name+' has no interior');
   }catch(error){failures.push(name+': '+error.message);}
  }
  return failures;
 });
 expect(results).toEqual([]);
});
