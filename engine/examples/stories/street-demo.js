/** Minimal engine self-check story: a pedestrian on the street while a truck passes. */
const PI=Math.PI;
export default {
 id:'street-demo',title:'Street demo',location:'us-street',duration:10,
 post:{bloomStrength:.18,bloomRadius:.4,bloomThreshold:.92,vignette:.28,grain:.03},
 beats:[{id:'walk',t:0,end:10,vo:'A pedestrian walks down the street while a truck passes.'}],
 cast:{walker:{hair:'short',top:'#c4553b',bottom:'#3d4a5c'}},
 props:{truck:{kind:'truck'}},
 tracks:{
  walker:[{t:0,p:[-6,.15,5.9],ry:PI/2,pose:'walk'},{t:8,p:[4,.15,5.9],pose:'stand'}],
  truck:[{t:0,p:[-45,0,2.2],ry:0,face:false},{t:7,p:[30,0,2.2],face:false}],
 },
 camera:[{t:0,from:{p:[0,1.5,-2],l:[0,1.2,5.9],fov:52},to:{p:[1,1.5,-1.5],l:[1,1.2,5.9],fov:50}}],
 overlays:[],
};
