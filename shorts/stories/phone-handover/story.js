// The first camera is the original back-room sightline.
export default {
 title:'The handover',location:'back-room',locationOptions:{tableAt:[.49,-.12],chairs:false},
 light:{preset:'office-morning'},duration:7,cast:{seller:{outfit:'jacket'},buyer:{outfit:'hoodie'}},
 props:{envelope:{kind:'paddedEnvelope'},phone:{kind:'candyPhone'}},
 layout:{
  seller:{position:[-.57,0,-.13],heading:Math.PI/2},
  buyer:{position:[-.55,0,.68],heading:Math.PI},
  envelope:{on:'back.table',offset:[-.49,0],heading:-Math.PI/2},
  phone:{inside:'envelope',heading:Math.PI},
 },
 intentions:[
  {action:'takeOut',actor:'seller',side:'R',item:'phone'},
  {action:'handOver',actor:'seller',to:'buyer',side:'R',item:'phone'},
  {action:'raiseToEar',actor:'buyer',item:'phone'},
 ],
 camera:[{t:0,show:['phone','envelope'],from:{p:[.55,1.5,1.55],l:[-.05,.9,-.35],fov:46}},
  {t:2,show:['phone'],from:{p:[.62,1.55,1.51],l:'phone',fov:48}}],
 beats:[{id:'handover',t:0,end:7}],
};
