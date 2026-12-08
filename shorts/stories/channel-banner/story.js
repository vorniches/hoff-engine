/**
 * Channel banner: a California boulevard just after sundown. The retro tech the channel is about lives
 * in the street as neon signs: a floppy disk over a computer store, a video rental's cassette, a CD
 * turning on a roof, a monitor with a blinking cursor. Rendered at YouTube's banner size; the strip that
 * every device shows is the middle 2560 × 423 (the narrow safe area is its middle 1546 px).
 *
 * The scene is also a screensaver: it loops seamlessly every 24 s. Every period in it (the disc's turn,
 * the blinking strokes, the letters lighting in turn, the street lamps' cycle) divides the loop.
 */
const PI = Math.PI;
const duration = 24;
const beats = [{id:'still', t:0, end:duration}];
const view = (p,l,fov=40) => ({p,l,fov});
const place = (p,ry=0,set={}) => [{t:0, p, ry, face:false, cut:true, visible:true, set, dur:.001}];

/* ---- Stroke shapes, metres in the sign's plane ---- */
const arc = (cx,cy,r,a0=0,a1=2*PI,n=28) => Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];});
const rect = (x0,y0,x1,y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const roundRect = (x0,y0,x1,y1,r) => [
  ...arc(x1-r,y0+r,r,-PI/2,0,5),...arc(x1-r,y1-r,r,0,PI/2,5),...arc(x0+r,y1-r,r,PI/2,PI,5),...arc(x0+r,y0+r,r,PI,1.5*PI,5)];

// A few capitals as single-line tube letters, 1 unit high, for words that exist on the signs.
const GLYPHS = {
  V:[[[0,1],[.32,0],[.64,1]]], I:[[[.1,0],[.1,1]]], D:[[[0,0],[0,1],[.38,1],[.6,.8],[.6,.2],[.38,0],[0,0]]],
  E:[[[.55,1],[0,1],[0,0],[.55,0]],[[0,.5],[.42,.5]]], O:[arc(.32,.5,.5,0,2*PI,16).map(([x,y])=>[x,.5+(y-.5)])],
  P:[[[0,0],[0,1],[.45,1],[.6,.85],[.6,.62],[.45,.5],[0,.5]]], N:[[[0,0],[0,1],[.6,0],[.6,1]]],
};
const ADVANCE = {V:.8,I:.35,D:.78,E:.7,O:.8,P:.75,N:.78};
function word(text,x,y,h,color,extra={}){
  const out=[];let cx=x;
  [...text].forEach((ch,i)=>{
    const more=typeof extra==='function'?extra(i):extra;
    for(const g of GLYPHS[ch]??[])out.push({points:g.map(([u,v])=>[cx+u*h,y+v*h]),color,...more});
    cx+=(ADVANCE[ch]??.7)*h;
  });
  return out;
}
// Letters that light one after another and stay lit, then the whole word goes dark for a beat.
const spell = (period, step) => i => ({blink:[period, 1 - (i + 1) * step, -(i + 1) * step]});

const CYAN='#33e6ff', PINK='#ff3d9e', VIOLET='#a65bff', AMBER='#ffb340', GREEN='#5cff8a', RED='#ff3b3b';

// A 3.5" floppy: the case with its cut corner, the metal shutter, the label and the hub.
const floppy = [
  {points:[[-.8,-.8],[.8,-.8],[.8,.62],[.62,.8],[-.8,.8]], color:CYAN, closed:true},
  {points:rect(-.36,.34,.42,.8), color:PINK, closed:true},
  {points:rect(.1,.44,.26,.72), color:PINK, closed:true},
  {points:rect(-.6,-.8,.6,-.08), color:CYAN, closed:true},
  {points:[[-.48,-.28],[.48,-.28]], color:PINK, blink:[2.4,.8,0]},
  {points:[[-.48,-.48],[.3,-.48]], color:PINK, blink:[2.4,.8,.1]},
];
// A VHS cassette over the word VIDEO: shell, window, the two reels turning (blink).
const vhs = [
  {points:roundRect(-1.1,-.12,1.1,1.18,.08), color:VIOLET, closed:true},
  {points:rect(-.62,.36,.62,.86), color:CYAN, closed:true},
  {points:arc(-.36,.61,.17), color:CYAN, blink:[.6,.5,0]},
  {points:arc(.36,.61,.17), color:CYAN, blink:[.6,.5,.5]},
  ...word('VIDEO',-1.02,-1.0,.62,PINK,spell(4.8,.1)),
];
// A compact disc, spun by the sign: rim, data ring, the hole and two rainbow glints.
const disc = [
  {points:arc(0,0,2.1,0,2*PI,40), color:'#e8f2ff'},
  {points:arc(0,0,.85,0,2*PI,24), color:VIOLET},
  {points:arc(0,0,.28,0,2*PI,12), color:'#e8f2ff'},
  {points:arc(0,0,1.55,.3,1.2,10), color:CYAN},
  {points:arc(0,0,1.25,.4,1.05,8), color:PINK},
  {points:arc(0,0,1.55,PI+.3,PI+1.2,10), color:AMBER},
  {points:arc(0,0,1.25,PI+.4,PI+1.05,8), color:GREEN},
];
// A computer monitor: the case, the screen, the stand, a prompt and a blinking cursor.
const monitor = [
  {points:roundRect(-1.2,-.7,1.2,1.1,.12), color:AMBER, closed:true},
  {points:roundRect(-.95,-.42,.95,.86,.1), color:GREEN, closed:true},
  {points:[[-.35,-.7],[-.5,-1.05],[.5,-1.05],[.35,-.7]], color:AMBER},
  {points:[[-.72,.5],[-.52,.32],[-.72,.14]], color:GREEN},
  {points:rect(-.38,.12,-.16,.2), color:GREEN, closed:true, blink:[1.0,.5,0]},
  {points:[[-.72,-.12],[.4,-.12]], color:GREEN},
];

export default {
  id:'channel-banner', title:'Channel banner', duration, beats,
  size:{width:2560, height:1440},
  location:'boulevard',
  // The street's stores, renamed for the channel: tokens bought for cash, windows sold by the token.
  // The left sign stands on the roof, high enough to stay inside the desktop crop of the YouTube banner.
  locationOptions:{dusk:true, signs:{'TAX SERVICE':{text:'TOKENS 4 CASH', roof:1.2}, 'AUTO PARTS':'CONTEXT WINDOWS'}},
  cast:{},
  post:{vhs:.7},
  props:{
    floppySign:{kind:'neonSign', options:{strokes:floppy, board:{width:2.1,height:2.1}, post:{height:2.4}, reflect:{drop:6.9,length:10,opacity:.6}, seed:1}},
    videoSign:{kind:'neonSign', options:{strokes:vhs, board:{width:2.7,height:2.6}, post:{height:2.6}, reflect:{drop:7.4,length:10,opacity:.6}, seed:3}},
    discSign:{kind:'neonSign', options:{strokes:disc, spin:2*PI*3/duration, post:{height:6.6, legs:1}, seed:4}},
    monitorSign:{kind:'neonSign', options:{strokes:monitor, board:{width:2.9,height:2.6}, post:{height:2.6}, reflect:{drop:7.6,length:9,opacity:.3}, seed:5}},
  },
  tracks:{
    // Blade signs stand out from the facades into the street and face down the boulevard (+X).
    floppySign:place([1,6.9,9.6],PI/2,{flicker:.08}),
    videoSign:place([-5,7.4,-9.8],PI/2,{flicker:.25}),
    discSign:place([-40,13.6,13],PI/2),
    monitorSign:place([-24,7.6,9.8],PI/2,{flicker:.05}),
  },
  camera:[
    {t:0, from:view([34,4.2,.6],[-40,9.4,-.2],36), to:view([34,4.2,.6],[-40,9.4,-.2],36)},
  ],
};
