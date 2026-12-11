/**
 * Short: the first iPhone worked only along the golden path (Macworld, San Francisco, January 2007).
 *
 * Places: the keynote hall on the day (full, house dark), the same hall at the rehearsals (empty, work
 * lights), and the street in front of the hall's glass front at dawn (the cell tower on its trailer) and
 * in June (people with iPhones). Show, don't label: words only on the phone and on the big screen.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
const cuts=[
 ['hook',9.0],['broken',7.0],['path',5.8],['order',6.8],['bars',7.2],['spares',6.0],
 ['flask',6.4],['shots',5.2],['call',7.0],['finale',7.8],['end',9.0],['punch',3.6],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// Sets: the hall on the day at the origin, the hall at the rehearsals at x = 300, the street at x = 1000.
const RH=300,ST=1000;
const STAGE=1.1;
// Points on the stage: the deck is 1.1 m up, higher than an actor steps, so positions there carry their height.
const stg=(x,z)=>[x,STAGE,z];
const SCREEN={y:3.4,z:-8.5,w:16,h:9};

// ---- Screens. The phone draws its own 320 × 480 screen; the big screen shows the phone, drawn large,
// mirroring it, on a dark field, as the keynote did. No logos: icons are coloured tiles.
const ICONS=['#5ab04a','#3a8ae0','#f0c030','#e05a3a','#8a5ad0','#40b8c0','#e08ab0','#9aa0a8','#f08a30','#5a6ad8','#c0d040','#d04a6a'];
function statusBar(ctx,w,bars=5){
 ctx.fillStyle='#0a0a0c';ctx.fillRect(0,0,w,22);
 for(let i=0;i<5;i++){ctx.fillStyle=i<bars?'#f0f0f0':'#3a3a3e';ctx.fillRect(8+i*7,16-(i+1)*2.6,5,(i+1)*2.6);}
 ctx.fillStyle='#f0f0f0';ctx.font='bold 13px Arial';ctx.textAlign='center';ctx.fillText('9:41',w/2,16);
 ctx.fillStyle='#5ac05a';ctx.fillRect(w-34,6,22,11);ctx.fillStyle='#f0f0f0';ctx.fillRect(w-12,9,3,5);
}
function phoneScreen(ctx,state,w,h){
 const [mode,arg]=String(state).split(':');
 const name=mode==='frozen'?(arg??'home'):mode;
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
 if(name==='off')return;
 const bars=mode==='bars'?Number(arg):5;
 if(name==='home'||name==='bars'){
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1a2a4a');g.addColorStop(1,'#04060c');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){const x=16+(i%4)*76,y=40+Math.floor(i/4)*90;ctx.fillStyle=ICONS[i%ICONS.length];ctx.beginPath();ctx.roundRect(x,y,57,57,12);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.28)';ctx.beginPath();ctx.roundRect(x,y,57,26,[12,12,0,0]);ctx.fill();}
  ctx.fillStyle='rgba(200,210,230,.25)';ctx.fillRect(0,h-92,w,92);
  for(let i=0;i<4;i++){ctx.fillStyle=ICONS[(i*3+1)%ICONS.length];ctx.beginPath();ctx.roundRect(16+i*76,h-78,57,57,12);ctx.fill();}
 }else if(name==='mail'){
  ctx.fillStyle='#e8eaee';ctx.fillRect(0,0,w,h);ctx.fillStyle='#60799d';ctx.fillRect(0,22,w,44);
  ctx.fillStyle='#fff';ctx.font='bold 20px Arial';ctx.textAlign='center';ctx.fillText('New Message',w/2,51);
  ctx.font='bold 15px Arial';ctx.fillText('Send',w-26,50);
  ctx.fillStyle='#fff';ctx.fillRect(0,68,w,h-68);
  ctx.fillStyle='#22344b';ctx.font='17px Arial';ctx.textAlign='left';
  ctx.fillText('To: Scott',15,97);ctx.fillText('Subject: Demo',15,136);
  ctx.fillText('See you onstage.',15,177);
  ctx.fillStyle='#bcc5d0';ctx.fillRect(0,109,w,1);ctx.fillRect(0,149,w,1);
  ctx.fillStyle='#526e92';ctx.fillRect(0,h-37,w,37);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(mode==='frozen'?'Sending…':'Message sent',w/2,h-13);
 }else if(name==='web'){
  ctx.fillStyle='#d8dce4';ctx.fillRect(0,22,w,40);ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(12,30,w-24,24,8);ctx.fill();
  ctx.fillStyle='#fff';ctx.fillRect(0,62,w,h-62);ctx.fillStyle='#1a1a1a';ctx.fillRect(14,76,w-28,26);
  ctx.fillStyle='#b8c4d8';ctx.fillRect(14,112,180,120);for(let i=0;i<9;i++){ctx.fillStyle='#9a9a9a';ctx.fillRect(204,114+i*13,100,6);}
  for(let i=0;i<14;i++){ctx.fillStyle=i%5===0?'#3a3a3a':'#a8a8a8';ctx.fillRect(14,248+i*15,w-28-((i*53)%90),7);}
 }else if(name==='music'){
  ctx.fillStyle='#0a0a0c';ctx.fillRect(0,0,w,h);
  const covers=['#c84a3a','#3a6ac8','#e8c040','#4aa860','#a84ac0','#e0e0d8','#202024'];
  for(let i=0;i<5;i++){const x=w/2-40+(i-2)*78,s=i===2?140:96,y=h/2-s/2-30;ctx.fillStyle=covers[(i+2)%covers.length];ctx.fillRect(x-(s-80)/2,y,s,s);
   ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x-(s-80)/2,y+s+4,s,s*.35);}
 }else if(name==='map'){
  ctx.fillStyle='#e8e2d2';ctx.fillRect(0,22,w,h-22);ctx.strokeStyle='#fff';ctx.lineWidth=9;
  for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(0,60+i*80);ctx.lineTo(w,20+i*80);ctx.stroke();ctx.beginPath();ctx.moveTo(30+i*60,22);ctx.lineTo(70+i*55,h);ctx.stroke();}
  ctx.fillStyle='#9ac87a';ctx.fillRect(170,250,90,70);ctx.fillStyle='#8ab0e0';ctx.fillRect(0,400,w,80);
  ctx.fillStyle='#d03a2a';ctx.beginPath();ctx.arc(150,210,14,0,PI*2);ctx.fill();ctx.fillRect(147,210,6,30);
 }else if(name==='call'||name==='call2'){
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3a4250');g.addColorStop(1,'#0a0c10');ctx.fillStyle=g;ctx.fillRect(0,22,w,h-22);
  ctx.fillStyle='#fff';ctx.font='bold 24px Arial';ctx.textAlign='center';ctx.fillText(name==='call'?'Starbucks':'Phil',w/2,70);ctx.font='16px Arial';ctx.fillText('00:'+(name==='call'?'12':'04'),w/2,96);
  for(let i=0;i<6;i++){ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();ctx.roundRect(24+(i%3)*94,150+Math.floor(i/3)*94,82,82,10);ctx.fill();}
  ctx.fillStyle='#d03a2a';ctx.beginPath();ctx.roundRect(24,h-90,w-48,52,10);ctx.fill();
 }else if(name==='photo'){
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7ab0e8');g.addColorStop(.55,'#e8d8b0');g.addColorStop(.56,'#3a7a4a');g.addColorStop(1,'#2a5a3a');ctx.fillStyle=g;ctx.fillRect(0,22,w,h-22);
  ctx.fillStyle='#f0e8d0';ctx.beginPath();ctx.arc(230,120,30,0,PI*2);ctx.fill();
 }
 statusBar(ctx,w,bars);
 if(mode==='frozen'){
  ctx.fillStyle='rgba(0,0,0,.54)';ctx.fillRect(0,22,w,h-22);
  ctx.strokeStyle='#d3d9e3';ctx.lineWidth=5;
  for(let i=0;i<12;i++){
   const angle=i/12*PI*2,x=Math.cos(angle),y=Math.sin(angle);
   ctx.globalAlpha=(i+1)/12;ctx.beginPath();
   ctx.moveTo(w/2+x*15,h/2+y*15);ctx.lineTo(w/2+x*25,h/2+y*25);ctx.stroke();
  }
  ctx.globalAlpha=1;
 }
}
// The big screen: the phone drawn large in the middle of a dark field, its screen mirrored.
const bigScreen=(ctx,face,w,h)=>{
 const g=ctx.createRadialGradient(w/2,h*.45,10,w/2,h/2,w*.6);g.addColorStop(0,'#2a3448');g.addColorStop(1,'#020306');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 if(face==='blank'||face==='default')return;
 const ph=h*.86,pw=ph*.53,x=w/2-pw/2,y=h*.07;
 ctx.fillStyle='#b8bcc4';ctx.beginPath();ctx.roundRect(x-2,y-2,pw+4,ph+4,pw*.16);ctx.fill();
 ctx.fillStyle='#08090b';ctx.beginPath();ctx.roundRect(x,y,pw,ph,pw*.15);ctx.fill();
 ctx.fillStyle='#202226';ctx.beginPath();ctx.arc(w/2,y+ph*.92,pw*.08,0,PI*2);ctx.fill();
 const sw=pw*.81,sh=sw*1.5,sx=w/2-sw/2,sy=y+ph*.13;
 ctx.save();ctx.translate(sx,sy);ctx.scale(sw/320,sh/480);ctx.beginPath();ctx.rect(0,0,320,480);ctx.clip();phoneScreen(ctx,face==='intro'?'home':face,320,480);ctx.restore();
};

// ---- Times of things that happen.
const HOOK_CUT=at('hook',5.3),PASS=at('hook',6.9);
// The flask changes hands between seats 0 and 1 of the fifth row, in front of the armrest.
// The next engineer holds his hand out (pose sit); Grignon brings the flask to it.
const PASS_AT=[-8.0,.78,6.83],BACK_AT=[-7.9,.84,6.86];
// On the day Grignon holds the flask up in front of him while he unscrews it.
const SHOW_AT=[-7.86,.93,6.86];
const FREEZE=at('broken',1.4),DEAD=at('broken',2.5),SWAP_CUT=at('broken',3.4),SWAP=at('broken',5.2);
const RETRY=at('path',2.2);
const MAIL=at('order',.9),WEB=at('order',2.5),BACK_CUT=at('order',3.65),REVERSE_WEB=at('order',4.25),CRASH=at('order',5.4);
const LOCK=at('bars',2.2),TOWER_CUT=at('bars',3.0);
const SET_DOWN=at('spares',2.6);
const FLASK_CUT=at('flask',3.1),UNSCREW=at('flask',3.6);
const SHOT_CUT=at('shots',2.1),SWIG1=at('shots',2.6);
const RING=at('call',.6),ROW_CUT=at('call',3.7),SWIG2=at('call',4.4);
const FINALE=[0,.7,1.4,2.1,2.8,3.5].map(d=>at('finale',.3+d)),HOLD_CUT=at('finale',4.3),RELIEF=at('finale',6.6);
const DRAIN=at('end',.4),JUNE_CUT=at('end',4.3);
// punch: back in the hall, one swig at the very end; it starts so the beat ends with the neck at his lips.
const PUNCH=at('punch'),PUNCH_LAST=at('punch',3.6-.72);
// Phone at the holder's eyes: in the hand in front of the chest, screen up to the face, top up.
const LOOK=[-1.0,PI-.12,0],EAR_R=[PI/2,0,PI/2];
// raiseToMouth: the neck reaches the lips this long after the gesture starts.
const LIPS=.65;

// Engineers in the fifth row (z = 7.2): seats 0 to 5 of the centre block, x = -8.41 + s * .58, by the left
// aisle; row 4 in front of them is free, so the row shots stand there.
const crew=(seed,top,bottom,hair,build,outfit,extra={})=>({texturedSkin:true,appearance:{seed,build,outfit},hair,top,bottom,...extra});
const ENGINEER_SEATS=[0,1,2,3,4,5].map(s=>[5,s]);
const CAMERA_SEATS=[3,4].flatMap(row=>Array.from({length:9},(_,seat)=>[row,seat]));

// Light per set and hour.
const SHOW={light:{preset:'room-night',sky:{color:'#3a4870',ground:'#1a1612',intensity:.38}},exposure:1.0},
 REHEARSAL={light:{preset:'office-night'},exposure:.95},
 DAWN={light:{preset:'room-dawn'},exposure:1.0},
 JUNE={light:{preset:'midday'},exposure:1.0};
const looks=[
 {t:0,...SHOW},{t:at('broken'),...REHEARSAL},{t:TOWER_CUT,...DAWN},{t:at('spares'),...REHEARSAL},
 {t:at('flask'),...SHOW},{t:JUNE_CUT,...JUNE},{t:PUNCH,...SHOW},
];

const TEST_PHONE=[RH+3.4,-2.25];
const TEST_JOBS=stg(RH+3.15,-1.54);
const TABLE_FOCUS=[RH+3.40,1.90,-2.24];
const phoneTap=(t,item)=>[
 {at:t-.36,do:'reach',L:`${item}.tapUp`,blend:.2},
 {at:t-.12,do:'reach',L:`${item}.tap`,blend:.12},
 {at:t+.08,do:'reach',L:`${item}.tapUp`,blend:.18},
 {at:t+.31,do:'reach',blend:.24},
];

export default {
 id:'iphone-golden-path',title:'The first iPhone and the golden path',duration:clock,beats,
 sets:{
  hall:{location:'keynote-hall',at:[0,0],options:{house:'show',name:'keynote',crowd:true,reserved:ENGINEER_SEATS,clearSeats:CAMERA_SEATS}},
  rehearsal:{location:'keynote-hall',at:[RH,0],options:{house:'work',name:'rehearsal',reserved:[]}},
  street:{location:'block-exterior',at:[ST,0],options:{facade:'glass',floors:3,floorH:5,bays:28,bay:3.2,ground:'asphalt',night:false,trees:true}},
 },
 looks,
 cast:{
  // Steve Jobs: black mock turtleneck, jeans, round rimless glasses, short greying hair.
  jobs:{texturedSkin:true,appearance:{seed:'jobs-2007',build:'lean',face:'angular',outfit:'tee'},hair:'short',skin:'#e2b898',hairColor:'#5a524c',top:'#151517',bottom:'#4a5a78',style:{sleeves:'long',turtleneck:true,glasses:true}},
  // Andy Grignon, in charge of the phone's radios, and the other engineers of the fifth row.
  grignon:crew('andy-grignon','#4a5a6a','#3a3a44','short','regular','workshirt',{skin:'#e8c0a0',hairColor:'#4a3422'}),
  e1:crew('eng-1','#2a2a30','#3a4258','buzz','lean','tee'),
  e2:crew('eng-2','#6a3a2a','#2e2e36','short','heavy','hoodie'),
  e3:crew('eng-3','#3a4a3a','#3a3a40','ponytail','lean','workshirt'),
  e4:crew('eng-4','#5a5a62','#2a2e3a','bald','regular','tee'),
  e5:crew('eng-5','#2a3a5a','#4a4a52','short','lean','jacket',{style:{shirt:'#d8d0c0'}}),
  // The cell tower crew outside, and people in the street in June.
  tech:crew('cow-tech','#d86a20','#3a3a40','short','heavy','workshirt'),
  p1:crew('june-1','#c8c4bc','#3a4258','short','lean','tee'),
  p2:crew('june-2','#8a2a3a','#2e2e36','ponytail','lean','tee'),
  p3:crew('june-3','#3a6a8a','#4a4a52','buzz','regular','tee'),
 },
 props:{
  screenH:{kind:'glowCard',options:{width:SCREEN.w,height:SCREEN.h,pixels:320,drawFace:bigScreen}},
  screenR:{kind:'glowCard',options:{width:SCREEN.w,height:SCREEN.h,pixels:320,drawFace:bigScreen}},
  phone:{kind:'iphone',options:{drawScreen:phoneScreen}},
  phone2:{kind:'iphone',options:{drawScreen:phoneScreen}},
  ...Object.fromEntries([0,1,2,3,4].map(i=>[`spare${i}`,{kind:'iphone',options:{drawScreen:phoneScreen}}])),
  ...Object.fromEntries([1,2,3].map(i=>[`pp${i}`,{kind:'iphone',options:{drawScreen:phoneScreen}}])),
  flask:{kind:'flask',options:{openSound:'flask-pop'}},
  cow:{kind:'cellOnWheels'},
 },
 actions:{
  // ---- The big screens.
  screenH:[{do:'place',p:[0,SCREEN.y,SCREEN.z],ry:0,set:{face:'intro',on:1}},
   set(at('flask'),{face:'blank'}),set(at('shots'),{face:'music'}),set(at('call'),{face:'map'}),set(RING,{face:'call'}),
   ...['music','call','call2','photo','web','music'].map((f,i)=>set(FINALE[i],{face:f})),set(at('end'),{face:'music'})],
  screenR:[{do:'place',p:[RH,SCREEN.y,SCREEN.z],ry:0,set:{face:'home',on:1}},
   set(FREEZE,{face:'frozen'}),set(DEAD,{face:'blank'}),set(SWAP+.4,{face:'home'}),
   set(MAIL,{face:'mail'}),set(WEB,{face:'web'}),set(BACK_CUT,{face:'home'}),set(REVERSE_WEB,{face:'web'}),set(CRASH,{face:'frozen:mail'}),set(CRASH+.7,{face:'blank'})],
  // ---- Jobs.
  jobs:[{do:'place',p:stg(-7,-3),ry:PI/2,pose:'holdR'},
   {at:.15,do:'walk',to:stg(-1.2,-2.4),speed:1.28,pose:'holdRWalk',endPose:'holdR',ry:0},
   {at:4.6,do:'pose',pose:'give',blend:.55},
   // Carry the failed handset to the demo table and leave it beside the replacement.
   {at:at('broken'),do:'place',p:stg(RH,-2.4),ry:.24,pose:'holdR'},
   {at:at('broken'),do:'look',at:'phone.screen'},{at:at('broken'),do:'reach',R:'phone.backGrip',blend:.001},
   {at:FREEZE-.35,do:'pose',pose:'lookDown',reach:{R:'phone.backGrip'},blend:.3},
   {at:SWAP_CUT,do:'place',p:TEST_JOBS,ry:PI,pose:'give'},
   {at:SWAP_CUT,do:'look',at:'phone.screen'},{at:SWAP_CUT,do:'reach',R:'phone.backGrip',blend:.001},
   {at:SWAP-.45,do:'look',at:'phone2.screen'},
   {at:SWAP+.42,do:'reach',blend:.4},
   // Try the same two operations in opposite orders, with a reset between takes.
   {at:at('path'),do:'place',p:TEST_JOBS,ry:PI,pose:'lookDown'},
   {at:at('path'),do:'look',at:'phone2.screen'},...phoneTap(RETRY,'phone2'),
   {at:at('order'),do:'place',p:TEST_JOBS,ry:PI,pose:'lookDown'},
   {at:at('order'),do:'look',at:'phone2.screen'},
   ...[MAIL,WEB,REVERSE_WEB,CRASH].flatMap(t=>phoneTap(t,'phone2')),
   {at:CRASH+.85,do:'look',at:'e1'},
   {at:at('bars'),do:'hide'},
   // The live demo, framed from the stage edge.
   {at:at('flask'),do:'place',p:stg(-1.2,-2.4),ry:.15,pose:'holdR'},
   {at:at('flask'),do:'look',at:null},{at:at('flask'),do:'reach',R:'phone.backGrip',blend:.001},
   {at:at('shots'),do:'pose',pose:'give',reach:{R:'phone.backGrip'},blend:.36},
   {at:RING-.3,do:'pose',pose:'phone',reach:{R:'phone.backGrip'},blend:.4},
   {at:at('finale'),do:'pose',pose:'holdR',reach:{R:'phone.backGrip'},blend:.4},
   {at:at('finale'),do:'look',at:'phone.screen'},
   {at:FINALE[1],do:'look',at:null},{at:FINALE[1],do:'pose',pose:'phone',reach:{R:'phone.backGrip'},blend:.45},
   {at:FINALE[3],do:'pose',pose:'give',reach:{R:'phone.backGrip'},blend:.6},{at:FINALE[3],do:'look',at:'phone.screen'},
   {at:FINALE[5],do:'pose',pose:'lookDown',reach:{R:'phone.backGrip'},blend:.35},
   {at:HOLD_CUT,do:'look',at:null},
   {at:JUNE_CUT,do:'hide'}],
  phone:[{do:'attach',to:'jobs',socket:'handR',by:'grip',orient:true},set(0,{screen:'home',light:1}),
   {at:at('broken'),do:'attach',to:'jobs',socket:'photoR',by:'backGrip',rotation:LOOK,orient:true},
   set(FREEZE,{screen:'frozen'}),set(DEAD,{screen:'off'}),
   // Both devices share the table briefly so the swap is visible.
   {at:SWAP_CUT,do:'attach',to:'jobs',socket:'photoR',by:'backGrip',rotation:LOOK,orient:true},
   {at:SWAP-.56,do:'place',p:[RH+3.12,-2.3],ry:.09,travel:.35,arc:0},
   {at:at('path'),do:'hide'},
   {at:at('bars'),do:'attach',to:'grignon',socket:'photoR',by:'backGrip',rotation:LOOK,orient:true},
   ...[1,3,0,2,1,5].map((b,i)=>set(at('bars',.2+i*.33),{screen:`bars:${b}`})),
   {at:at('flask'),do:'attach',to:'jobs',socket:'photoR',by:'backGrip',rotation:LOOK,orient:true},set(at('flask'),{screen:'home'}),
   set(at('call'),{screen:'map'}),
   {at:RING-.3,do:'attach',to:'jobs',socket:'earR',by:'ear',rotation:EAR_R,orient:true,travel:.5,arc:.04},set(RING,{screen:'call'}),
   {at:at('finale'),do:'attach',to:'jobs',socket:'photoR',by:'backGrip',rotation:LOOK,orient:true,travel:.5},
   {at:FINALE[1],do:'attach',to:'jobs',socket:'earR',by:'ear',rotation:EAR_R,orient:true,travel:.45,arc:.03},
   {at:FINALE[3],do:'attach',to:'jobs',socket:'photoR',by:'backGrip',rotation:LOOK,orient:true,travel:.45,arc:.03},
   ...['music','call','call2','photo','web','music'].map((f,i)=>set(FINALE[i],{screen:f})),
   {at:JUNE_CUT,do:'hide'}],
  phone2:[{do:'hide'},{at:SWAP_CUT,do:'place',p:[RH+3.75,-2.16],ry:0,set:{screen:'home'}},
   {at:SWAP,do:'move',to:TEST_PHONE,dur:.55},
   set(RETRY,{screen:'mail'}),set(at('order'),{screen:'home'}),
   set(MAIL,{screen:'mail'}),set(WEB,{screen:'web'}),set(BACK_CUT,{screen:'home'}),
   set(REVERSE_WEB,{screen:'web'}),set(CRASH,{screen:'frozen:mail'}),set(CRASH+.7,{screen:'off'}),
   {at:at('bars'),do:'hide'}],
  // ---- The engineer slides the spare towards Jobs, then watches the retry.
  e1:[{do:'place',seat:'keynote.r5s2',pose:'sitAudience'},{at:at('broken'),do:'hide'},
   {at:SWAP_CUT,do:'place',p:stg(RH+5.0,-2.12),ry:-PI/2,pose:'holdR'},
   {at:SWAP_CUT+.02,do:'walk',to:stg(RH+3.92,-1.62),speed:1.55,pose:'holdRWalk',endPose:'give',ry:PI+.2},
   {at:SWAP-.8,do:'look',at:'phone2.screen'},
   {at:SWAP-.37,do:'reach',R:'phone2.tap',blend:.35},
   {at:SWAP+.75,do:'reach',blend:.28},
   // Both watch the replacement respond before Jobs repeats the test.
   {at:at('path'),do:'place',p:stg(RH+3.92,-1.62),ry:PI+.2,pose:'lookDown'},
   {at:at('path'),do:'look',at:'phone2.screen'},
   {at:RETRY-.62,do:'reach',R:[RH+3.62,2.01,-2.12],blend:.42},
   {at:RETRY+.14,do:'reach',blend:.3},
   // spares: lays the last spare on the demo table.
   {at:at('spares'),do:'place',p:stg(RH+3.7,-1.84),ry:PI,pose:'holdR'},{at:at('spares'),do:'reach',R:'spare4.grip',blend:.001},
   {at:SET_DOWN-.35,do:'pose',pose:'give',reach:{R:'spare4.grip'},blend:.45},
   {at:SET_DOWN+.6,do:'reach',blend:.35},
   // the day: fifth row.
   {at:at('flask'),do:'place',seat:'keynote.r5s2',pose:'sitAudience'},{at:RELIEF,do:'pose',pose:'sitAudience',blend:.6}],
  ...Object.fromEntries([0,1,2,3].map(i=>[`spare${i}`,[{do:'hide'},{at:at('spares'),do:'place',p:[RH+2.95+i*.2,-2.45+(i%2)*.04],ry:.05*(i-2),set:{screen:'home',light:.9}}]])),
  spare4:[{do:'hide'},{at:at('spares'),do:'attach',to:'e1',socket:'photoR',by:'grip',rotation:LOOK,orient:true},set(at('spares'),{screen:'home',light:.9}),
   {at:SET_DOWN,do:'place',p:[RH+3.75,-2.45],ry:PI,travel:.45,arc:0}],
  // ---- The street at dawn: the cell tower goes up.
  cow:[{do:'place',p:[ST-12,9.5],ry:0,set:{raise:0,guys:0,beacon:0}},set(TOWER_CUT+.2,{raise:1},3.4),set(TOWER_CUT+3.2,{beacon:1}),{at:JUNE_CUT,do:'hide'}],
  tech:[{do:'hide'},{at:TOWER_CUT,do:'place',p:[ST-9.2,11.4],ry:-PI/2-.4,pose:'stand'},{at:TOWER_CUT+.2,do:'look',at:'cow.top'},{at:at('spares'),do:'hide'}],
  // ---- Grignon: the bars close-up, then the fifth row with the flask.
  grignon:[{do:'place',seat:'keynote.r5s1',pose:'sitAudienceHoldR'},
   // hook, close on the hands: he holds the flask out and lets go once the next engineer has it.
   {at:PASS-1.35,do:'reach',R:PASS_AT,blend:.7},{at:PASS+.1,do:'reach',R:BACK_AT,blend:.3},{at:PASS+.8,do:'pose',pose:'sitAudience',blend:.5},
   {at:at('bars'),do:'place',p:stg(RH-12.6,-4.6),ry:PI/2,pose:'holdR'},{at:at('bars'),do:'reach',R:'phone.backGrip',blend:.001},{at:at('bars'),do:'look',at:'phone.screen'},
   // the day: he sits with the flask in his right hand; every swig is the engine's raiseToMouth.
   {at:at('flask'),do:'place',seat:'keynote.r5s1',pose:'sitAudienceHoldR'},{at:at('flask'),do:'look',at:'flask.center'},
   {at:at('flask'),do:'reach',R:SHOW_AT,blend:.001},
   {at:at('shots'),do:'pose',pose:'sitAudience',blend:.001},{at:at('shots'),do:'look',at:null},
   {at:at('call'),do:'pose',pose:'sitAudienceHoldR',blend:.001},
   {at:SWIG2,do:'raiseToMouth',item:'flask'},
   {at:DRAIN,do:'raiseToMouth',item:'flask'},{at:DRAIN+1.5,do:'raiseToMouth',item:'flask'},
   {at:PUNCH,do:'place',seat:'keynote.r5s1',pose:'sitAudienceHoldR'},{at:PUNCH,do:'look',at:null},
   {at:PUNCH_LAST,do:'raiseToMouth',item:'flask'}],
  flask:[{do:'attach',to:'grignon',socket:'handR',by:'wrapR',orient:true},
   // hook: from hand to hand between the seats.
   {at:PASS,do:'attach',to:'e2',socket:'handL',by:'wrapL',orient:true,travel:.25},
   // flask: Grignon has it again; the cap snaps open on the close-up.
   {at:at('flask'),do:'attach',to:'grignon',socket:'handR',by:'wrapR',orient:true},set(at('flask'),{open:0}),
   set(UNSCREW,{open:1},.08),
   // shots: the engineer beside him has it; call: back with Grignon. The hand-offs fall on the cuts to Jobs.
   {at:at('shots'),do:'attach',to:'e2',socket:'handR',by:'wrapR',orient:true},
   {at:at('call'),do:'attach',to:'grignon',socket:'handR',by:'wrapR',orient:true},
   {at:JUNE_CUT,do:'hide'},{at:PUNCH,do:'attach',to:'grignon',socket:'handR',by:'wrapR',orient:true}],
  e2:[{do:'place',seat:'keynote.r5s0',pose:'sitAudience'},
   {at:PASS-.9,do:'pose',pose:'sit',blend:.6},{at:PASS+.35,do:'pose',pose:'sitAudienceHoldL',blend:.7},
   {at:at('broken'),do:'hide'},
   {at:at('flask'),do:'place',seat:'keynote.r5s0',pose:'sitAudience'},
   {at:at('shots'),do:'pose',pose:'sitAudienceHoldR',blend:.001},
   {at:SWIG1,do:'raiseToMouth',item:'flask'},
   {at:at('call'),do:'pose',pose:'sitAudience',blend:.001}],
  e3:[{do:'place',seat:'keynote.r5s5',pose:'sitAudience'},{at:at('broken'),do:'hide'},{at:at('flask'),do:'place',seat:'keynote.r5s5',pose:'sitAudience'},
   {at:at('finale'),do:'pose',pose:'sitAudience',blend:.5},{at:RELIEF,do:'pose',pose:'sitAudience',blend:.6}],
  e4:[{do:'place',seat:'keynote.r5s3',pose:'sitAudience'},{at:at('broken'),do:'hide'},{at:at('flask'),do:'place',seat:'keynote.r5s3',pose:'sitAudience'},
   {at:at('finale'),do:'pose',pose:'sitAudience',blend:.5},{at:RELIEF,do:'pose',pose:'sitAudience',blend:.6}],
  e5:[{do:'place',seat:'keynote.r5s4',pose:'sitAudience'},{at:at('broken'),do:'hide'},{at:at('flask'),do:'place',seat:'keynote.r5s4',pose:'sitAudience'},
   {at:at('finale'),do:'pose',pose:'sitAudience',blend:.5},{at:RELIEF,do:'pose',pose:'sitAudience',blend:.6}],
  // ---- June: the free arm swings while the right hand steadies the phone.
  ...Object.fromEntries([1,2,3].map(i=>{
   const begin=JUNE_CUT+.1+i*.2,x=ST-14+i*3.1,z=3.2+(i%2)*.8,dir=i===2?-1:1;
   return [`p${i}`,[{do:'hide'},
    {at:JUNE_CUT,do:'place',p:[x,z],ry:dir*PI/2,pose:'handsetHold'},
    {at:JUNE_CUT,do:'look',at:`pp${i}.screen`},
    {at:begin,do:'walk',to:[x+dir*2.6,z],speed:.75,pose:'handsetWalk',endPose:'handsetHold'}]];
  })),
  ...Object.fromEntries([1,2,3].map(i=>[`pp${i}`,[{do:'hide'},
   {at:JUNE_CUT,do:'attach',to:`p${i}`,socket:'handR',by:'grip',orient:true},
   ...['web','music','mail','map','photo','home','call'].map((f,k)=>set(JUNE_CUT+.3+k*.55+i*.17,{screen:f,light:1}))]])),
 },
 // Sound: the full hall murmurs under the keynote and the phone's music plays over it; the empty hall at the
 // rehearsals is a big room tone; outside, the dawn traffic with the tower's generator, then a June street.
 ambience:{
  hall:{beds:[{sound:'amb-keynote-hall',gain:.28},
   {sound:'keynote-music',gain:.3,during:[[at('shots'),SHOT_CUT+.4],[FINALE[0],FINALE[1]],[FINALE[5],at('end',2.5)]]}],extras:[]},
  rehearsal:{beds:[{sound:'amb-hall-empty',gain:.55}],extras:[]},
  street:{beds:[{sound:'amb-sf-morning',gain:.4,during:[[TOWER_CUT,at('spares')]]},{sound:'generator-hum',gain:.35,during:[[TOWER_CUT,at('spares')]]},
   {sound:'amb-sf-june',gain:.45,during:[[JUNE_CUT,PUNCH]]}],extras:[]},
 },
 sounds:[
  // hook: the hall cheers him on; the cut to the fifth row.
  {t:at('hook',.1),sound:'crowd-cheer',gain:.45},{t:at('hook',.4),sound:'crowd-applause',gain:.55},
  {t:HOOK_CUT-.1,sound:'whoosh-keynote',gain:.35},
  // The phone dies in Jobs's hand, then the two handsets touch the demo table.
  {t:FREEZE-.35,sound:'iphone-tap',at:'phone',gain:.5},{t:DEAD-.58,sound:'iphone-dies',at:'phone',gain:.6},{t:DEAD,sound:'hit-keynote',gain:.3},
  {t:SWAP_CUT-.1,sound:'whoosh-keynote',gain:.3},{t:SWAP-.21,sound:'iphone-tap',at:'phone',gain:.38},{t:SWAP+.54,sound:'iphone-tap',at:'phone2',gain:.3},
  // The press and the screen change share a cue.
  ...[RETRY,MAIL,WEB,REVERSE_WEB,CRASH].map(t=>({t,sound:'iphone-tap',at:'phone2',gain:.5})),
  {t:BACK_CUT-.1,sound:'whoosh-keynote',gain:.3},
  {t:CRASH+.12,sound:'iphone-dies',at:'phone2',gain:.6},{t:CRASH+.7,sound:'hit-keynote',gain:.4},
  // bars: the bars jump and lock at five; a riser into the street, the mast winched up.
  {t:LOCK,sound:'iphone-tap',at:'phone',gain:.35},{t:TOWER_CUT-1.6,sound:'riser-keynote',gain:.35},
  {t:TOWER_CUT+.15,sound:'mast-winch',at:'cow',gain:.8},
  // spares: the last spare laid down on the table.
  {t:SET_DOWN+.3,sound:'iphone-tap',at:'spare4',gain:.35},
  // flask: the cap snaps open on the close-up.
  {t:FLASK_CUT-.1,sound:'whoosh-keynote',gain:.3},
  // shots: a part goes through, the hall claps, a swig.
  {t:at('shots',.75),sound:'iphone-tap',at:'phone',gain:.4},{t:at('shots',1.2),sound:'crowd-applause',gain:.4},{t:SHOT_CUT-.1,sound:'whoosh-keynote',gain:.25},
  {t:SWIG1+LIPS,sound:'flask-swig',at:'flask',gain:.7},
  // call: the ringback in the hall's speakers, the order, the laugh; Grignon's own shot.
  {t:RING,sound:'ringback-us',gain:.5},{t:RING+3.0,sound:'crowd-laugh',gain:.6},
  {t:ROW_CUT-.1,sound:'whoosh-keynote',gain:.25},{t:SWIG2+LIPS,sound:'flask-swig',at:'flask',gain:.7},
  // A ring during the final demo, a pause, then the hall erupts.
  {t:FINALE[1]+.1,sound:'ringback-us',gain:.3},
  {t:HOLD_CUT-.1,sound:'whoosh-keynote',gain:.3},{t:RELIEF-1.6,sound:'riser-keynote',gain:.4},
  {t:RELIEF,sound:'crowd-applause',gain:.8},{t:RELIEF+.25,sound:'crowd-cheer',gain:.5},
  // end: the applause rolls on while the flask is drained; June, a street of people tapping.
  {t:at('end',.3),sound:'crowd-applause',gain:.55},{t:DRAIN+LIPS,sound:'flask-swig',at:'flask',gain:.75},{t:DRAIN+1.5+LIPS,sound:'flask-swig',at:'flask',gain:.6},
  {t:JUNE_CUT-.1,sound:'whoosh-keynote',gain:.35},
  // punch: a hard cut back to the hall and his swigs.
  {t:PUNCH-.1,sound:'whoosh-keynote',gain:.3},{t:PUNCH_LAST+LIPS,sound:'flask-swig',at:'flask',gain:.75},
  ...[0,1,2,3,4,5].map(k=>({t:JUNE_CUT+.4+k*.62,sound:'iphone-tap',at:`pp${1+k%3}`,gain:.3})),
 ],
 camera:[
  // Track Jobs from the wing to the light, then close on the fifth row: the flask goes from hand to hand.
  shot(at('hook'),view([1.25,2.03,1.35],[.25,2.02,-2.8],34),view([.9,2.08,.75],[.08,2.06,-2.4],32),{follow:'jobs',track:'x'}),
  shot(HOOK_CUT,view([-8.0,.98,6.42],[-8.07,.74,6.86],44),view([-8.01,.97,6.48],[-8.07,.74,6.86],41)),
  // See the phone go dark in Jobs's hands, then follow the swap across the demo table.
  shot(at('broken'),view([RH+.27,2.83,-2.54],'phone.screen',24),view([RH+.25,2.78,-2.49],'phone.screen',24)),
  shot(SWAP_CUT,view([RH+3.34,2.78,-4.75],[RH+3.86,2.28,-1.81],48),view([RH+3.33,2.69,-3.96],[RH+3.54,2.14,-1.85],45)),
  // The engineer leans over the spare as Jobs tries the first press.
  shot(at('path'),view([RH+2.25,2.74,-3.3],[RH+3.56,2.15,-1.76],46),view([RH+2.31,2.61,-3.22],[RH+3.55,2.17,-1.75],46)),
  // Match the angle for both attempts so the different order reads immediately.
  shot(at('order'),view([RH+3.66,2.48,-2.66],TABLE_FOCUS,22),view([RH+3.63,2.46,-2.63],TABLE_FOCUS,22)),
  shot(BACK_CUT,view([RH+3.63,2.46,-2.63],TABLE_FOCUS,22),view([RH+3.60,2.44,-2.60],TABLE_FOCUS,22)),
  // bars: the status bar in Grignon's hand; then outside at dawn the tower goes up beside the hall.
  shot(at('bars'),view([RH-12.38,2.84,-4.76],'phone.screen',23),view([RH-12.39,2.81,-4.72],'phone.screen',19)),
  shot(TOWER_CUT,view([ST-2,1.4,22],[ST-12,6,8],52),view([ST-2.5,1.4,21],[ST-12,8,8],54)),
  // spares: along the row of spare phones on the demo table.
  shot(at('spares'),view([RH+1.5,2.45,-4.1],[RH+3.4,2.05,-2.1],42),view([RH+1.9,2.4,-4.0],[RH+3.5,2.05,-2.1],38)),
  // flask: the full hall goes dark; Grignon takes out the flask; close on the cap.
  shot(at('flask'),view([-9.15,1.45,5.0],[-7.40,1.0,7.25],46),view([-9.10,1.4,5.3],[-7.60,1.0,7.25],42)),
  shot(FLASK_CUT,view([-7.45,1.1,6.45],'flask.center',34),view([-7.48,1.09,6.5],'flask.center',31)),
  // Let the phone and Jobs's gesture carry the music demo.
  shot(at('shots'),view([.13,2.49,-.19],[-1.04,2.38,-2.17],32),view([.02,2.50,-.45],[-1.05,2.38,-2.16],32)),
  shot(SHOT_CUT,view([-7.75,1.42,5.95],[-8.41,1.14,7.2],42),view([-7.85,1.42,6.05],[-8.41,1.18,7.2],40)),
  // call: Jobs with the phone at his ear under the map; Grignon's shot.
  shot(at('call'),view([.55,2.66,.08],[-1.12,2.58,-2.28],31),view([.27,2.65,-.13],[-1.11,2.6,-2.27],30)),
  shot(ROW_CUT,view([-6.55,1.4,5.85],[-7.83,1.12,7.2],42),view([-6.65,1.4,5.95],[-7.83,1.16,7.2],40)),
  // Stay close enough to read Jobs switching features, then cut to the team.
  shot(at('finale'),view([-.24,2.62,-.52],[-1.09,2.36,-2.17],36),view([.05,2.58,-.38],[-1.04,2.4,-2.19],33)),
  shot(HOLD_CUT,view([-9.20,1.3,5.3],[-7.20,1.0,7.25],46),view([-9.15,1.28,5.5],[-7.30,1.0,7.25],44)),
  // end: the flask goes up and is drained; June, people tapping their iPhones in front of the hall.
  shot(at('end'),view([-6.5,1.45,5.8],[-7.83,1.16,7.2],42),view([-6.6,1.45,5.9],[-7.83,1.2,7.2],40)),
  shot(JUNE_CUT,view([ST-7.5,1.55,8.4],[ST-10.0,1.31,4.0],45),view([ST-8.15,1.54,8.15],[ST-8.8,1.31,3.9],44)),
  // punch: Grignon close, nearly full face, turned a little from the drinking hand so the flask shows between fist and lips.
  shot(PUNCH,view([-7.51,1.34,6.3],[-7.83,1.22,7.2],34),view([-7.53,1.34,6.4],[-7.83,1.22,7.2],31)),
 ],
};
