/**
 * Vertical thumbnail for the bitcoin-pizza short: Laszlo's kitchen table at night, the pizza box open,
 * one slice gone and a gold bitcoin standing in its place. A still, rendered at the short's 1080 × 1920.
 */
const PI = Math.PI;
const duration = 1;
const beats = [{id:'still', t:0, end:duration}];
const view = (p,l,fov=40) => ({p,l,fov});
const place = (p,ry=0,set={}) => [{t:0, p, ry, face:false, cut:true, visible:true, set, dur:.001}];

// The kitchen table: top at y 0.78, centred x 0, z 0.26.
const TABLE = {x:0, z:.26, y:.78};
// The coin's tilt from lying flat: PI / 2 would stand it upright.
const LEAN = .75;

export default {
  id:'bitcoin-pizza-thumb', title:'Bitcoin pizza thumbnail', duration, beats,
  size:{width:1080, height:1920},
  location:'kitchen',
  locationOptions:{view:'view-night', ceiling:true, lamp:true},
  looks:[{t:0, light:{preset:'room-night'}, exposure:1.5}],
  cast:{},
  props:{
    box:{kind:'pizzaBox'},
    coin:{kind:'coin', options:{radius:.045, thick:.005, legend:'BITCOIN'}},
  },
  tracks:{
    // The box turned so its hinge is on the left: the lid stands up at the side and the kitchen shows
    // behind. The slice nearest to the camera (wedge 6, local -X, world +Z) is taken out.
    box:place([TABLE.x, TABLE.y, TABLE.z], PI/2, {open:1, taken:[6]}),
    // The coin stands on its edge in the gap where the slice was, leaning back against the pie so its
    // face catches the lamp; the face looks at the camera.
    coin:[{t:0, attach:{to:'box', by:'edge', rotation:[LEAN,-PI/2,0], offset:[-.15,.02,0]}, visible:true}],
  },
  camera:[
    {t:0, from:view([-.01,1.48,.66],[-.035,.8,.21],40), to:view([-.01,1.48,.66],[-.035,.8,.21],40)},
  ],
};
