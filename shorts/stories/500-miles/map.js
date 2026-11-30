// The wall map of the statistics department: a printed map of the eastern United States (map.png, made
// by make-map.py, azimuthal equidistant around Chapel Hill) with the geostatistician's marker circle
// drawn over it. Distances from the campus are true on this map, so the circle is a true 520-mile radius.
import frame from './map.json';

const W=frame.width,H=frame.height,PPM=frame.pixelsPerMile,[CX,CY]=frame.center;
export const MAP={width:1.2,height:1.2*H/W,pixels:W};
export const RADIUS_MILES=520;
/** Map position [u, v] (fractions from the top left) of a city on the printed map. */
export const city=name=>{const [x,y]=frame.cities[name];return [x/W,y/H];};
/** Map position of the point `miles` from Chapel Hill on the way to `name`. */
export const toward=(name,miles)=>{const [x,y]=frame.cities[name],d=Math.hypot(x-CX,y-CY),k=miles*PPM/d;return [(CX+(x-CX)*k)/W,(CY+(y-CY)*k)/H];};
/** Radius of `miles` as a fraction of the map width (the wall map's `ring` state). */
export const radius=miles=>miles*PPM/W;
/** Map position on the circle at angle `a` (radians, 0 = east, counter-clockwise on the map). */
export const onCircle=(a,miles=RADIUS_MILES)=>[(CX+Math.cos(a)*miles*PPM)/W,(CY-Math.sin(a)*miles*PPM)/H];

let image=null;
export async function prepare(){
  if(image)return;
  image=new Image();image.src=new URL('./map.png',import.meta.url).href;await image.decode();
}

// Where the marker starts and which way it goes round: from the south, clockwise (west first: the
// geostatistician draws with her right hand, and west is on her right).
export const CIRCLE_START=-Math.PI/2;
/** The printed map, and the marker circle drawn up to `ink` (0..1), with the radius written beside it. */
export function drawMap(ctx,ink,w,h){
  if(image)ctx.drawImage(image,0,0,w,h);else{ctx.fillStyle='#eee8d4';ctx.fillRect(0,0,w,h);}
  if(!(ink>0))return;
  const s=w/W,r=RADIUS_MILES*PPM*s,cx=CX*s,cy=CY*s;
  ctx.strokeStyle='#1f2f8a';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=5*s;
  // A hand-drawn circle: the radius wanders a little and the stroke runs slightly past where it began.
  ctx.beginPath();
  const steps=Math.ceil(240*ink);
  for(let i=0;i<=steps;i++){
    const f=i/240,a=CIRCLE_START-f*Math.PI*2*1.03,wob=1+.008*Math.sin(f*17)+.005*Math.sin(f*41+1);
    const x=cx+Math.cos(a)*r*wob,y=cy-Math.sin(a)*r*wob;
    i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  }
  ctx.stroke();
  // The centre: a small cross where the pin went in.
  ctx.lineWidth=4*s;ctx.beginPath();ctx.moveTo(cx-10*s,cy);ctx.lineTo(cx+10*s,cy);ctx.moveTo(cx,cy-10*s);ctx.lineTo(cx,cy+10*s);ctx.stroke();
  if(ink>=.98){
    ctx.save();ctx.translate(cx+r*.72,cy+r*.78);ctx.rotate(-.35);
    ctx.fillStyle='#1f2f8a';ctx.font=`italic bold ${30*s}px "Comic Sans MS", "Marker Felt", cursive`;
    ctx.fillText('520 mi',0,0);ctx.restore();
  }
}
