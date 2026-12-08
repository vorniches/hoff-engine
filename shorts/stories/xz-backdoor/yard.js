/**
 * Lasse Collin's courtyard in Finland, composed from the engine's construction definitions: three
 * four-storey blocks round a yard, birches, lamps, snow-covered cars at their parking hoops, snow banks
 * along the paths, a bench and the engine's snowfall. A scene document in the format of
 * engine/scenes/*.scene.json, built by the `engine-scene` location.
 */
const PI=Math.PI;
let n=0;
const seed=()=>1000+(n++)*7919;
const obj=(id,type,position,params={},yaw=0,typeVersion=1)=>({id,type,typeVersion,parentId:null,transform:{position,rotation:[0,yaw,0],scale:1},params,seed:seed()});

const objects=[
  obj('ground','terrain.snow',[0,0,0]),
  // Blocks: north across the yard, west and east closing it.
  obj('north','residential.apartment-block',[0,0,-27],{width:46,depth:12,floors:4}),
  obj('west','residential.apartment-block',[-31,0,-2],{width:34,depth:12,floors:4},PI/2),
  obj('east','residential.apartment-block',[31,0,-4],{width:30,depth:12,floors:4},-PI/2),
  // Paths: along the north block, and across the yard.
  obj('path-north','surface.path',[0,0,-17.5],{width:48,depth:2.4},0,2),
  obj('path-cross','surface.path',[2,0,-4],{width:26,depth:2},PI/2,2),
  obj('parking','surface.path',[0,0,-12.6],{width:34,depth:5},0,2),
  // Parking along the path: snow-covered cars at their hoops.
  // Parked vehicles use the story's photo-textured car props at the snow surface.
  ...[-13,-9.8,-6.6,7,10.2].map((x,i)=>obj(`hoop-${i}`,'prop.parking-hoop',[x,0,-15.2],{width:1.6})),
  // Birches round the yard.
  ...[[-14,6,11],[-7,11,13],[9,8,10],[17,12,12],[21,-1,9],[-21,-6,12],[-3,16,14],[13,18,11]].map(([x,z,h],i)=>obj(`birch-${i}`,'vegetation.winter-tree',[x,0,z],{height:h,birch:true})),
  // Lamps along the paths.
  ...[[-11,-16],[11,-16],[3.6,3],[3.6,-10]].map(([x,z],i)=>obj(`lamp-${i}`,'lighting.lamp',[x,0,z],{height:3.8,localLight:true})),
  // Snow banks pushed off the paths.
  ...[[-18,-15.6,1.6,.5,.8],[-2,-15.4,2.2,.6,.9],[16,-15.6,1.8,.55,.8],[4.4,-8,.8,.45,2.4],[-.4,1,.9,.5,2.0],[19,-9,1.4,.5,1.2]].map(([x,z,w,h,d],i)=>obj(`bank-${i}`,'terrain.snow-bank',[x,0,z],{width:w,height:h,depth:d},0,2)),
  obj('bench','prop.bench',[-5,0,2],{},.2,2),
  // Lasse's study stands at x = -20 facing the yard (the story's set `l`); this room keeps the engine's
  // snow out of it (hidden, it only serves the snowfall's exclusion).
  obj('study-room','interior.window-room',[-19.7,0,-.3]),
  obj('snowfall','weather.snowfall',[0,0,0],{exclusions:['study-room']}),
];

export const STUDY_AT=[-20,0];

export const YARD={
  schemaVersion:1,id:'lasse-yard',name:'Courtyard in Finland',seed:20211029,environment:{profile:'winter-dusk-v1',overrides:{}},
  objects,
  views:[{id:'yard',relativeTo:null,position:[6,1.7,14],target:[-2,5,-26],fov:53}],initialViewId:'yard',
};
