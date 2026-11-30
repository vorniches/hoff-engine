/**
 * Short: the Xerox copier that changed numbers (David Kriesel, 2013).
 * Sets: the print shop (the copier and the plan), Kriesel's desk (the published scans) and the inside
 * of the copier. The camera dives into the platen glass under the scan lamp; inside, digits rain down
 * like code, and a chimp in dark glasses and a long coat plays the compression: it snatches digits out
 * of the stream, keeps one picture per shape on the wall behind it, throws duplicates away, and when a
 * blurry six comes down it throws the stored eight back into the stream in its place.
 * The match itself is shown on Kriesel's screen, as in the first cut (Image inspector: the stored
 * eight beside the incoming six, then the eight slides over the six).
 * Beat times live here; the voice-over is in script.json, the staging notes in script.md.
 */
import {drawPlan} from './plan.js';
import {prepare,drawScreen,drawRain} from './evidence.js';

// Beat lengths in seconds, estimated from the script; the player fits them to the recorded voice.
const cuts=[
  ['plan',5],['rooms',4.8],['suspect',4.6],['test',4.2],['dent',4],['stamp',4.8],
  ['inside',5.2],['keep',4.4],['six',4.8],['swap',4.4],['higher',3.8],['still',4],
  ['years',5.2],['out',3.8],['end',4.4],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const PI=Math.PI;

// Cameras of the print shop and the desk, as in the first cut.
const shot=(id,from,to=from,dt=0)=>({t:time[id]+dt,from,to});
const view=(p,l,fov=48)=>({p,l,fov});
const desk=(x,z,height)=>view([x,.944+height,z+.018],[x,.944,z],45);
const studio=(p,l,fov)=>view([100+p[0],p[1],p[2]],[100+l[0],l[1],l[2]],fov);
const screen=(distance=.52,x=0)=>studio([x,.92+distance*.18,-.94+distance],[0,.873,-.94],58);
const machine=view([.15,1.48,.91],[.84,1.00,-.36],54);
const controls=view([.995,1.34,.062],[.954,.95,-.24],56);

// Inside the copier (set at x = 200). The chimp sits facing +Z.
const IX=200;
const inside=(p,l,fov=46)=>view([IX+p[0],p[1],p[2]],[IX+l[0],l[1],l[2]],fov);
const HOLD=[IX-.19,.484,.433];                 // just in front of the right fist held up (hold = 1)
const THROW=[IX-.228,.812,.33];                // in front of the right fist at the top of a throw (toss = 1)
const SLOT=d=>[IX-.45+d*.1,.78,-.5];           // the wall of stored digits behind the chimp, 0…9
const ORBIT=(a,r=1.6,y=.6)=>inside([-.1+Math.sin(a)*r,y,.15+Math.cos(a)*r],[-.1,.5,.15],44);

const place=(p,opts={})=>({do:'place',p,...opts});
const set=(at,state,dur=.001)=>({do:'set',at,state,dur});
const change=(id,state,dur)=>set(time[id],state,dur);
const chimpSet=(at,state,dur=.25)=>({do:'set',at,state,dur});
/** The chimp's hand comes up to catch at `t` and stays up for `hold` seconds. */
const catchAt=(t,hold=.7,look=.2)=>[chimpSet(t-.4,{hold:1,toss:0,look},.35),chimpSet(t+hold,{look:0},.2)];
/** A throw over the shoulder at `t`. */
const throwAt=t=>[chimpSet(t-.15,{hold:0,toss:1},.18),chimpSet(t+.35,{toss:0},.35)];

// Glyph moves (tracks). A digit falls out of the stream into the hand, is held, then let go.
const fall=(t,from,to=HOLD)=>[{t,p:from,visible:true,cut:true,face:false,set:{on:1},dur:.001},{t:t+.6,p:to,ease:'in',face:false}];
const grab=t=>({t,attach:{to:'chimp',socket:'holdR',by:'center',rotation:[0,0,0]}});
const letGo=(t,from,to,{arc=0,dur=.5,fade=true}={})=>[
  {t,p:from,release:true,cut:true,face:false},
  {t:t+dur,p:to,arc,ease:arc?'in':'inOut',face:false,...(fade?{set:{on:0},dur:.2}:{})}];

// Catch and throw times.
const K={oneA:time.keep+.9,oneB:time.keep+2.7,six:time.six+.8};
const S={eight:time.swap+3.0};
const STILL=[[time.still+.7,time.still+1.15,time.still+1.5],[time.still+2.1,time.still+2.55,time.still+2.9]];

export default {
  id:'xerox',title:'The copier that changed the numbers',duration:clock,beats,prepare,
  sets:{shop:{location:'print-room',at:[0,0]},study:{location:'studio',at:[100,0]},machine:{location:'copier-interior',at:[IX,0],options:{color:'#7dff9a',glass:.35}}},
  post:{grain:.012,vignette:.22,bloomStrength:.25},
  // The dive into the copier is shot dark, so the lamp under the glass reads as it sweeps.
  looks:[{t:0},{t:time.inside,exposure:.12},{t:time.inside+1.6}],
  cast:{
    reader:{texturedSkin:true,appearance:{seed:'plan-reader',face:'lined',outfit:'workshirt'},hair:'short',skin:'#dab092',hairColor:'#574438',top:'#52726a',bottom:'#454148'},
    investigator:{texturedSkin:true,appearance:{seed:'scan-investigator',outfit:'workshirt'},hair:'short',skin:'#d3a785',hairColor:'#42342d',top:'#687d97',bottom:'#454549'},
  },
  // Order matters: the chimp comes before the digits it holds.
  props:{
    proof:{kind:'lightbox',options:{drawPage:drawPlan}},machine:{kind:'copier',options:{drawPage:drawPlan}},
    laptop:{kind:'laptop',options:{drawScreen,photoCase:true}},
    chimp:{kind:'monkey',options:{seed:7,shades:true,coat:'#a39890'}},
    rain:{kind:'glyphRain',options:{width:3.2,height:1.9,depth:2.2,columns:150,seed:13,clear:[.55,-.15]}},
    bar:{kind:'scanBar',options:{length:1.6,drop:.95,color:'#9dffb8'}},
    ...Object.fromEntries([0,1,2,3,4,5,6,7,8,9].map(d=>['slot'+d,{kind:'glowCard',options:{drawFace:drawRain,width:.09,height:.12,pixels:128}}])),
    ...Object.fromEntries(['oneA','oneB','six','eight','sixB','eightB','sixC','eightC'].map(id=>[id,{kind:'glowCard',options:{drawFace:drawRain,width:.13,height:.17,pixels:160}}])),
  },
  actions:{
    // Print shop.
    proof:[place([-.52,.9,-.48],{set:{page:'discovery'}})],
    machine:[place([.78,0,-.53],{set:{open:0,outputPage:'discovery',feed:0}}),
      set(time.plan+.4,{feed:1},2.2),
      change('test',{open:.8,inputPage:'7535-zahlenkolonnen-vorher',outputPage:'7535-zahlenkolonnen-nachher',feed:0}),
      set(time.test+1.2,{open:0},.6),set(time.test+2.2,{feed:1},1.6),
      change('inside',{open:.82,scan:.02}),set(time.inside+.2,{scan:.98},1.3),set(time.inside+1.6,{scan:0,open:0}),
      change('higher',{mode:'HIGHER',feed:0}),set(time.higher+1.6,{mode:'300 DPI'})],
    reader:[place([1.31,.15],{ry:-2.32,pose:'readPlan'}),
      place([-.54,0,.18],{at:time.plan+2.6,ry:PI,pose:'readPlan'}),
      {at:time.suspect+.4,do:'reach',R:'proof.edge',blend:.5},{at:time.suspect+2.2,do:'reach',blend:.3},
      {at:time.suspect+2.5,do:'walk',to:[1.31,.15],speed:1.45,planted:true,ry:-2.32,endPose:'readPlan'},
      {at:time.test+.2,do:'reach',R:'machine.start',blend:.4},{at:time.test+1.4,do:'reach',blend:.4},
      {at:time.higher+.2,do:'reach',R:'machine.start',blend:.4},{at:time.higher+1.5,do:'reach',blend:.4}],
    // Kriesel's desk: the published scans and the Image inspector of the first cut.
    laptop:[place([100,.74,-.79],{set:{screen:'dent',typed:0}}),change('stamp',{screen:'stamp'}),
      set(time.six+1.8,{screen:'reuse',typed:0}),change('swap',{screen:'swap',typed:0}),set(time.swap+.12,{typed:100},2.2),
      change('out',{screen:'archive',typed:0}),change('end',{screen:'end',typed:0}),set(time.end+.12,{typed:100},3.6)],
    investigator:[{do:'place',seat:'studio.chair',pose:'sit'},{at:time.dent,do:'pose',pose:'sitLook',blend:.4}],
    // Inside the copier.
    rain:[place([IX,0,-.3],{set:{on:1,speed:1.4}})],
    bar:[place([IX-1.6,.95,.2],{ry:PI/2,set:{on:1}})],
    chimp:[place([IX,0,0],{ry:0,set:{look:0}}),
      // inside: it looks up into the stream.
      chimpSet(time.inside+2.2,{look:.3},.5),chimpSet(time.inside+3.6,{look:-.25},.6),chimpSet(time.inside+4.8,{look:0},.3),
      // keep: catches a one, sends it to the wall; catches a second one, throws it away.
      ...catchAt(K.oneA,.5),chimpSet(K.oneA+.6,{hold:.3},.2),
      ...catchAt(K.oneB,.4,.35),...throwAt(K.oneB+.75),
      // six: catches the blurry six and peers at it.
      ...catchAt(K.six,1.2,.15),chimpSet(K.six+.5,{look:.3},.3),
      // swap: throws the six away and the stored eight into the stream.
      chimpSet(time.swap+2.3,{hold:1,look:0},.2),...throwAt(time.swap+2.65),
      chimpSet(S.eight-.3,{reach:1,hold:.4},.15),chimpSet(S.eight+.3,{reach:0,hold:0},.4),
      // still: the higher setting changes nothing: two more sixes caught, two more eights thrown.
      ...STILL.flatMap(([c,t,e])=>[...catchAt(c,.3),...throwAt(t),chimpSet(e-.15,{reach:1,hold:.4},.12),chimpSet(e+.2,{reach:0,hold:0},.3)]),
      chimpSet(time.still+1.6,{grin:1},.2),
      // years: it keeps working.
      ...[0,1,2,3].flatMap(i=>{const t=time.years+.5+i*1.1;return [...catchAt(t,.25),...throwAt(t+.45)];})],
    // The wall of stored digits fills as the page streams in.
    ...Object.fromEntries([0,1,2,3,4,5,6,7,8,9].map(d=>['slot'+d,[place(SLOT(d),{set:{face:'d'+d,on:0}}),
      ...(d===1?[set(K.oneA+1.1,{on:1},.2)]:[set(time.inside+2.4+((d*7)%10)*.22,{on:1},.25)])]])),
    ...Object.fromEntries(['oneA','oneB','six','eight','sixB','eightB','sixC','eightC'].map(id=>[id,
      [place([IX,-1,0],{visible:false,set:{face:{oneA:'one',oneB:'one',six:'blur6',sixB:'blur6',sixC:'blur6'}[id]??'eight',on:0}})]])),
  },
  tracks:{
    // The scan lamp passes over the camera as it comes in through the glass.
    bar:[{t:time.inside+1.6,p:[IX-1.6,.95,.2],ry:PI/2,face:false},{t:time.inside+3.2,p:[IX+1.6,.95,.2],ry:PI/2,ease:'inOut',face:false}],
    oneA:[...fall(K.oneA-.6,[IX-.3,1.9,.4]),grab(K.oneA),...letGo(K.oneA+.6,HOLD,SLOT(1),{dur:.5})],
    oneB:[...fall(K.oneB-.6,[IX-.1,1.9,.45]),grab(K.oneB),...letGo(K.oneB+.75,THROW,[IX-.9,0,-1.2],{arc:.4,dur:.6})],
    six:[...fall(K.six-.6,[IX-.25,1.9,.4]),grab(K.six),...letGo(time.swap+2.65,THROW,[IX+.9,0,-1.2],{arc:.4,dur:.6})],
    eight:[{t:time.swap+2.3,p:HOLD,visible:true,cut:true,face:false,set:{on:1},dur:.001},grab(time.swap+2.3),
      ...letGo(S.eight,HOLD,[IX-.2,.0,1.3],{dur:.9})],
    ...Object.fromEntries(STILL.flatMap(([c,t,e],i)=>{
      const six=['sixB','sixC'][i],eight=['eightB','eightC'][i];
      return [[six,[...fall(c-.6,[IX-.2+i*.1,1.9,.4]),grab(c),...letGo(t,THROW,[IX+.8-i*1.6,0,-1.1],{arc:.4,dur:.5})]],
        [eight,[{t:t+.05,p:HOLD,visible:true,cut:true,face:false,set:{on:1},dur:.001},grab(t+.05),...letGo(e,HOLD,[IX-.3+i*.3,0,1.3],{dur:.8})]]];
    })),
  },
  // Sound: each set has its bed (print shop room tone and fluorescent hum, the desk's office tone, the
  // copier's interior drone, data stream and motor); every visible action has its own sound.
  ambience:{machine:{beds:[{sound:'amb-scifi-drone',gain:.4},{sound:'amb-data-stream',gain:.18},{sound:'copier-idle',gain:.15}],extras:[]}},
  sounds:[
    // The copier runs the plan, the copy slides out.
    {t:time.plan+.2,sound:'copier-run',at:'machine',gain:.6},{t:time.plan+1.8,sound:'paper-slide',at:'machine',gain:.5},
    {t:time.suspect+.4,sound:'paper-slide',at:'proof',gain:.35},
    // The test page: start button, scan pass, output.
    {t:time.test+1.3,sound:'click',at:'machine',gain:.5},{t:time.test+1.5,sound:'copier-run',at:'machine',gain:.65},
    {t:time.test+3.1,sound:'paper-slide',at:'machine',gain:.45},
    // The two false eights side by side.
    {t:time.stamp+.2,sound:'hit-bright',gain:.3},
    // Into the copier: the lamp sweeps, a glitch carries the cut, a low hit lands inside.
    {t:time.inside+.15,sound:'copier-run',at:'machine',gain:.6},{t:time.inside+1.05,sound:'glitch-transition',gain:.5},
    {t:time.inside+1.6,sound:'impact-deep',gain:.35},
    // keep: a catch, the one sent to the wall, a second catch thrown away.
    {t:K.oneA-.12,sound:'swish',at:'chimp',gain:.5},{t:K.oneA+.6,sound:'space-swoosh',at:'chimp',gain:.45},
    {t:K.oneB-.12,sound:'swish',at:'chimp',gain:.5},{t:K.oneB+.72,sound:'space-swoosh',at:'chimp',gain:.5},
    {t:K.oneB+.8,sound:'monkey-chatter',at:'chimp',gain:.22},
    // six: the blurry six caught; on the screen the eight slides over it.
    {t:K.six-.12,sound:'swish',at:'chimp',gain:.5},{t:K.six+.5,sound:'chimp-hoot',at:'chimp',gain:.18},
    {t:time.swap+.15,sound:'glitch-whoosh',gain:.35},{t:time.swap+2.25,sound:'hit-bright',gain:.3},
    // swap: the six thrown away, the eight thrown into the stream.
    {t:time.swap+2.6,sound:'space-swoosh',at:'chimp',gain:.5},{t:S.eight-.05,sound:'glitch-whoosh',at:'chimp',gain:.55},
    // higher: the setting changes, the motor wakes up.
    {t:time.higher+1.3,sound:'click',at:'machine',gain:.5},{t:time.higher+1.6,sound:'copier-wake',at:'machine',gain:.5},
    // still: two more sixes out, two more eights in.
    ...STILL.flatMap(([c,t,e])=>[{t:c-.12,sound:'swish',at:'chimp',gain:.45},{t:t-.03,sound:'space-swoosh',at:'chimp',gain:.45},{t:e-.05,sound:'glitch-whoosh',at:'chimp',gain:.5}]),
    {t:time.still+1.7,sound:'ape-call',at:'chimp',gain:.2},
    // years: the pull back opens on a low hit.
    {t:time.years+.05,sound:'impact-deep',gain:.3},
    ...[0,1,2,3].map(i=>({t:time.years+.5+i*1.1+.4,sound:'swish',at:'chimp',gain:.25})),
    {t:time.end+.2,sound:'hit-bright',gain:.22},
  ],
  camera:[
    shot('plan',machine,controls),shot('plan',view([-.02,1.7,-1.73],[-.53,1.18,-.1],52),view([-.10,1.64,-1.41],[-.53,1.08,-.21],54),2.6),
    shot('rooms',desk(-.35,-.48,.83),desk(-.35,-.565,.4)),shot('rooms',desk(-.35,-.44,.6),desk(-.35,-.418,.33),2.4),
    shot('suspect',desk(-.69,-.48,.78),desk(-.69,-.418,.34)),shot('suspect',view([-.02,1.7,-1.73],[.3,1.0,-.2],52),view([.3,1.6,-1.2],[.9,1.0,-.4],52),2.5),
    shot('test',machine,controls),
    shot('dent',screen(.62),screen(.54)),shot('stamp',screen(.54)),
    // inside: down into the glass of the copier, then down through the falling digits to the chimp.
    shot('inside',view([.725,1.45,-.36],[.725,.9,-.57],50),view([.725,.99,-.54],[.725,.9,-.57],50)),
    shot('inside',inside([.1,1.75,.9],[0,.3,.1],56),inside([.3,.62,1.7],[-.08,.47,.1],46),1.6),
    shot('keep',ORBIT(.35,1.7),ORBIT(.05,1.5)),
    shot('six',inside([-.12,.52,1.35],[-.15,.5,.4],38),inside([-.15,.51,1.12],[-.16,.5,.4],34)),
    shot('six',screen(.60),screen(.60),1.8),
    shot('swap',screen(.60),screen(.60)),
    shot('swap',ORBIT(-.45,1.6,.62),ORBIT(-.15,1.8,.58),2.3),
    shot('higher',controls),
    // still: a slow orbit round the chimp while it works.
    shot('still',ORBIT(.8),ORBIT(.35)),shot('still',ORBIT(.35),ORBIT(-.25),2),
    shot('years',inside([0,.62,1.1],[0,.45,0],48),inside([.4,1.5,3.1],[0,.45,-.2],60)),
    shot('out',studio([1.36,1.53,.71],[.04,.97,-.86],51),studio([.76,1.3,.01],[0,.9,-.85],48)),
    shot('end',screen(.60),screen(.48)),
  ],
};
