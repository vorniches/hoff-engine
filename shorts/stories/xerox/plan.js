// A redrawn excerpt. The two area stamps use the readings in Kriesel's published crops.
import {printEvidence} from './evidence.js';
export function drawPlan(ctx, version, w, h) {
  ctx.fillStyle='#f4efdf';
  ctx.fillRect(0,0,w,h);
  const ink='#24343b';
  ctx.strokeStyle=ink;
  ctx.fillStyle=ink;
  ctx.lineWidth=2;
  ctx.strokeRect(24,24,w-48,h-48);
  ctx.font='bold 22px monospace';
  ctx.fillText('BAUZEICHNUNG',50,66);
  ctx.font='16px monospace';
  ctx.fillText('GRUNDRISS',448,65);
  if(['7535-zahlenkolonnen-vorher','7535-zahlenkolonnen-nachher'].includes(version)){
    ctx.fillStyle='#faf9f5';ctx.fillRect(0,0,w,h);
    printEvidence(ctx,version,w,h);return;
  }
  // Walls have gaps for the door leaves and their swing arcs.
  function line(x,y,u,v,weight=2) {
    ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function door(x,y) {
    line(x,y,x-60,y);
    ctx.beginPath();ctx.arc(x,y,60,Math.PI,Math.PI*1.5);ctx.stroke();
  }
  line(76,130,534,130,12);line(76,130,76,724,12);line(76,724,534,724,12);
  line(534,130,534,266,12);line(534,326,534,605,12);line(534,665,534,724,12);
  door(534,326);door(534,665);
  line(76,390,534,390,9);
  for(const y of [191,492,622]) {
    ctx.fillStyle='#f4efdf';ctx.fillRect(66,y,20,48);line(72,y,72,y+48);line(80,y,80,y+48);
  }
  // Witness lines, door jambs and floor hatching keep scale and orientation
  // visible when the camera isolates an area stamp.
  for(const y of [118,378,712]){
    line(45,y,65,y,1);line(52,y-7,62,y+5,1);
  }
  line(56,107,56,737,1);
  for(const x of [76,305,534]){
    line(x,82,x,119,1);line(x-4,94,x+4,87,1);
  }
  line(60,91,552,91,1);
  ctx.font='13px monospace';ctx.fillText('A',310,108);
  for(const y of [180,442]){
    for(let x=94;x<155;x+=11)line(x,y,x+24,y+24,1);
  }
  for(const y of [314,652]){
    line(534,y,585,y,3);line(585,y,585,y+49,3);line(585,y+49,534,y+49,3);
  }
  function stamp(y,room,area) {
    ctx.strokeRect(168,y-53,278,91);
    line(168,y-12,446,y-12);
    ctx.fillStyle=ink;ctx.font='22px monospace';ctx.fillText('Zimmer  '+room,188,y-24);
    ctx.font='bold 35px Arial';ctx.fillText(area+' m²',187,y+25);
  }
  stamp(265,'02',version==='discovery'?'22':'14.13');
  stamp(565,'01',version==='discovery'?'14':version==='copy'?'14.13':'17.42');
  line(24,772,616,772);
  ctx.font='18px monospace';ctx.fillText('ERDGESCHOSS',54,820);ctx.fillText('BLATT  A',466,820);
}
