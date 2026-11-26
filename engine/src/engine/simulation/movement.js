import { distance } from './navigation.js';
import { fail } from '../scene/errors.js';

export function positionAt(route,progress){
 if(!Number.isFinite(progress)||progress<0||progress>route.distance+1e-7)fail('INVALID_PROGRESS','/progress','Route progress must stay inside its prepared extent');
 let remaining=Math.min(progress,route.distance),yaw=0;
 for(let i=1;i<route.geometry.length;i++){
  const a=route.geometry[i-1],b=route.geometry[i],length=distance(a,b);if(length<1e-8)continue;
  yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
  if(remaining<=length){const t=remaining/length;return {position:a.map((n,j)=>n+(b[j]-n)*t),yaw};}
  remaining-=length;
 }
 return {position:[...route.geometry.at(-1)],yaw};
}
export function advanceMovement(actor,job,route,step){
 if(!Number.isFinite(step)||step<=0)fail('INVALID_ACTIVITY','/movement','Movement requires a finite positive world-meter step');
 const before=job.progress;job.progress=Math.min(route.distance,before+step);
 Object.assign(actor,positionAt(route,job.progress));actor.walkDistance+=job.progress-before;
 return job.progress===route.distance;
}
