const frame=(position,rotation=[0,0,0])=>({position,rotation,scale:1});
/** Shared source for visible floor bands, doors, steps, and derived attachment frames. */
export function apartmentLayout({width,depth,floors}) {
 const height=floors*3.45+.7,front=depth/2,columns=Math.round(width/10),step=width/columns;
 const levels=Array.from({length:floors},(_,i)=>({id:`floor-${i}`,elevation:i*3.45,windowY:2.1+i*3.45,rearWindowY:2.15+i*3.45}));
 const entrances=[];
 for(let col=0;col<columns;col+=2){const x=-width/2+step*(col+.5)+1.3;entrances.push({id:`entrance-${col}`,column:col,door:[x,.9,front+.03],canopy:[x,1.99,front+.65],steps:[0,1,2].map(k=>({position:[x,.09+k*.09,front+1.2-k*.25],size:[2.1,.14,.4]})),approach:[x,.035,front+1.6],landing:[x,.34,front+.7]});}
 const anchors=levels.map(f=>({id:f.id,kind:'floor',frame:frame([0,f.elevation,0]),capabilities:['structural-elevation']}));
 for(const e of entrances)for(const kind of ['approach','landing','door'])anchors.push({id:`${e.id}.${kind}`,kind:`entrance-${kind}`,frame:frame(e[kind]),capabilities:[kind==='approach'?'static-connection':'interaction-location']});
 anchors.push({id:'window-room',kind:'attachment',frame:frame([0,levels.at(-1).windowY,front+.4],[0,Math.PI,0]),capabilities:['window-room-placement']});
 return {height,front,columns,step,floors:levels,entrances,anchors,envelope:{min:[-width/2-.3,0,-front-.6],max:[width/2+.3,height+1.23,front+1.5],space:'local'}};
}
