/**
 * Short: the NSA bans the Furby (December 1998 – January 1999). A talking toy that seems to learn English
 * scares the agency into a "Furby Alert"; the toy cannot record anything.
 *
 * Places: the staff security office at NSA headquarters (service-counter with the agency's signs), by
 * day and at night; a toy shop in the Christmas rush (phone-shop stocked with the toy's boxes); an
 * employee's living room at night (living-room); the black glass headquarters from its car park
 * (block-exterior, glass); his cubicle at night (back-office, a Sun workstation); a back room in the
 * basement where two agents question a Furby (back-room); the toy maker's press room (press-room).
 * Show, don't label: the only words are the office signs, the e-mail on the workstation, the newspaper,
 * the boxes and the entrance sign.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
// Beat lengths fit the voice-over at about 2.7 words a second until the voice is recorded. The action
// inside a beat is staged on a base length and stretched to the beat: `at(id, dt)` takes base seconds.
const cuts=[
 ['hook',8.4,8.0],['craze',9.2,9.0],['learns',9.6,9.5],['meade',8.2,8.0],['worry',9.4,9.2],['alert',10.0,10.0],
 ['basement',11.6,11.5],['maker',7.4,7.2],['truth',8.4,8.2],['end',9.2,9.2],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const stretch=Object.fromEntries(cuts.map(([id,len,base])=>[id,len/base]));
const at=(id,dt=0)=>time[id]+dt*stretch[id];

// Sets: the security office at the origin, the toy shop x = 200, the living room x = 400, the
// headquarters x = 600, the cubicle x = 800, the back room x = 1000, the press room x = 1200.
const SH=200,HM=400,HQ=600,CB=800,BK=1000,PR=1200;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// ---- A Furby held in the right hand in front of the chest, its face forward (as the player in zune-30).
const HELD=[0,0,0];
const hold=(t,who,extra={})=>({at:t,do:'attach',to:who,socket:'photoR',by:'grip',rotation:HELD,orient:true,...extra});

// ---- Looks of the toys: the colours of the 1998 range.
const LOOKS={
 grey:{color:'#8e8e94',belly:'#cfcac2',inner:'#e8aab4',plate:'#d6c09a',iris:'#3a6aa8'},
 tan:{color:'#c8935a',belly:'#efdcb8',inner:'#f2e6d2',plate:'#c89a58',iris:'#3f7a4a'},
 snow:{color:'#e4e0da',belly:'#f4f0ea',inner:'#f0b8c4',plate:'#d8c4a8',iris:'#4a78b8'},
 night:{color:'#3a3a44',belly:'#8a8a94',inner:'#c89aa8',plate:'#c8b08a',iris:'#7a4a2a'},
 pink:{color:'#d89aa8',belly:'#f0dcd8',inner:'#f8e8ec',plate:'#e0c8a0',iris:'#5a4a8a'},
};
const toy=(look,extra={})=>({kind:'furby',options:{...LOOKS[look],...extra}});

// ---- The toy's retail box (no maker's mark): a purple card box with a window onto the toy's face.
const BOX=[.2,.27,.16];
const boxPrint={side:'#6a3a8a',top:'#5a2e7a',drawFront(ctx,w,h){
 ctx.fillStyle='#6a3a8a';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#f2c230';ctx.fillRect(0,0,w,h*.18);
 ctx.fillStyle='#5a2e7a';ctx.font=`bold ${Math.round(h*.13)}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('FURBY',w/2,h*.095);
 // The window: the toy's face behind clear plastic.
 ctx.fillStyle='#cfe0ec';ctx.beginPath();ctx.ellipse(w/2,h*.55,w*.38,h*.3,0,0,PI*2);ctx.fill();
 ctx.fillStyle='#9a9aa2';ctx.beginPath();ctx.ellipse(w/2,h*.6,w*.3,h*.26,0,0,PI*2);ctx.fill();
 for(const s of [-1,1]){ctx.fillStyle='#d6c09a';ctx.beginPath();ctx.arc(w/2+s*w*.11,h*.5,w*.1,0,PI*2);ctx.fill();
  ctx.fillStyle='#f4f2ee';ctx.beginPath();ctx.arc(w/2+s*w*.11,h*.5,w*.075,0,PI*2);ctx.fill();
  ctx.fillStyle='#3a6aa8';ctx.beginPath();ctx.arc(w/2+s*w*.11,h*.51,w*.04,0,PI*2);ctx.fill();}
 ctx.fillStyle='#f0b830';ctx.beginPath();ctx.moveTo(w*.45,h*.6);ctx.lineTo(w*.55,h*.6);ctx.lineTo(w/2,h*.68);ctx.fill();
 ctx.fillStyle='#f2c230';ctx.font=`bold ${Math.round(h*.06)}px Arial, sans-serif`;ctx.fillText('AGES 6 AND UP',w/2,h*.93);
}};

// ---- The NSA's internal mailing list on the workstation (the employee's words as 404 Media quoted them).
const MAIL=[
 ['From: [name withheld]','#404040'],['Subject: Re: Furbys','#404040'],[''],
 ['Apparently, these stuffed'],['critters learn from nearby'],['speech patterns. That would'],['definitely be a security'],['concern.'],
];
const mailScreens={mail:{lines:MAIL,size:22}};

// ---- The newspaper: the front page with the story below the fold.
function frontPage(ctx,page,w,h){
 ctx.fillStyle='#e8e4d8';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#1a1a1a';ctx.textAlign='center';
 ctx.font=`bold ${Math.round(h*.06)}px "Times New Roman", serif`;ctx.fillText('The Washington Post',w/2,h*.08);
 ctx.fillRect(w*.04,h*.1,w*.92,2);ctx.font=`${Math.round(h*.018)}px "Times New Roman", serif`;ctx.fillText('WEDNESDAY, JANUARY 13, 1999',w/2,h*.125);ctx.fillRect(w*.04,h*.135,w*.92,1);
 ctx.font=`bold ${Math.round(h*.055)}px "Times New Roman", serif`;ctx.fillText('Spy Agency Bans',w/2,h*.21);ctx.fillText('Talking Toy',w/2,h*.27);
 // A photo of the toy.
 ctx.fillStyle='#8a8a8a';ctx.fillRect(w*.28,h*.31,w*.44,h*.24);
 ctx.fillStyle='#5a5a5e';ctx.beginPath();ctx.ellipse(w/2,h*.46,w*.13,h*.09,0,0,PI*2);ctx.fill();
 ctx.fillStyle='#d8d8d8';for(const s of [-1,1]){ctx.beginPath();ctx.arc(w/2+s*w*.045,h*.42,w*.035,0,PI*2);ctx.fill();}
 ctx.fillStyle='#1a1a1a';for(const s of [-1,1]){ctx.beginPath();ctx.arc(w/2+s*w*.045,h*.425,w*.015,0,PI*2);ctx.fill();}
 ctx.fillStyle='#3a3a3a';for(let c=0;c<3;c++)for(let i=0;i<14;i++){const x=w*(.05+c*.31);ctx.fillRect(x,h*(.6+i*.027),w*(.27-(i%5===4?.1:0)),h*.009);}
}

// ---- Times of things that happen.
// hook: he walks up to the counter and puts the toy down; it wakes and talks to the guard.
const SET_DOWN=at('hook',2.2),HOOK_CUT=at('hook',3.0),WAKE=at('hook',3.6);
// craze: the clerk takes the last box down, two parents grab for it, one walks off with it.
const LIFT=at('craze',.9),TURN=at('craze',1.7),GRAB=at('craze',3.3),SHOP_CUT=at('craze',4.6);
// learns: babble, then a word.
const LEARN_CUT=at('learns',4.6);
// worry: he types, the colleague points at the toy; close on the mail.
const POINT=at('worry',2.6),MAIL_CUT=at('worry',4.6);
// alert: one by one the toys go into the box.
const DROP1=at('alert',1.1),DROP2=at('alert',3.6),ALERT_CUT=at('alert',5.4),DROP3=at('alert',8.4);
// basement: the paper slapped down in front of the toy; close on it.
// maker: the toy held up to the cameras; close on it as it talks.
const MAKER_CUT=at('maker',3.4);
const SLAP=at('basement',3.0),PAPER_CUT=at('basement',4.4),LEAN=at('basement',8.0);
// end: the office at night.
const DARK=at('end',1.6);

// ---- Light per set.
const DESK={light:{preset:'office-morning'},exposure:1.05},SHOP={light:{preset:'midday'},exposure:1.0},
 HOME={light:{preset:'room-night',sky:{color:'#7f8aa0',ground:'#4a3e34',intensity:1.6}},exposure:1.5},
 HQL={light:{preset:'midday',sun:{elevation:34,azimuth:300,color:'#fff0d8',intensity:2.9}},exposure:1.0},
 CUBE={light:{preset:'office-night'},exposure:1.1},BACK={light:{preset:'room-night',sky:{color:'#5a6070',ground:'#2a2418',intensity:.9}},exposure:1.2},
 PRESS={light:{preset:'midday'},exposure:1.0},
 NIGHT={light:{preset:'office-night'},exposure:.5};
const looks=[
 {t:0,...DESK},{t:at('craze'),...SHOP},{t:at('learns'),...HOME},{t:at('meade'),...HQL},{t:at('worry'),...CUBE},{t:at('alert'),...DESK},
 {t:at('basement'),...BACK},{t:at('maker'),...PRESS},{t:at('truth'),...BACK},{t:at('end'),...DESK},{t:DARK,...NIGHT},
];

// ---- Cast.
const person=(seed,{build='regular',face,outfit,hair='short',skin='#e2b898',hairColor='#3a2a1e',top,bottom,style}={})=>
 ({texturedSkin:true,appearance:{seed,build,...(face?{face}:{}),...(outfit?{outfit}:{})},hair,skin,hairColor,top,bottom,...(style?{style}:{})});
const cast={
 // The employee: a man in his forties, shirt and tie, his agency badge on the shirt.
 dad:person('nsa-dad',{face:'round',outfit:'jacket',hairColor:'#4a3a2a',top:'#5a5e66',bottom:'#3a3e46',style:{tie:'#7a2a2a',shirt:'#e6e2d6',badge:'#e8e6dc'}}),
 // The guard at the security office: uniform shirt, cap, badge, belt.
 guard:person('nsa-guard',{build:'heavy',face:'lined',outfit:'workshirt',skin:'#a47052',hairColor:'#1a1410',top:'#4a5a6e',bottom:'#2a3040',style:{cap:'#1e2634',badge:'#c8a838',belt:'#1a1a1a'}}),
 // The toy shop: the clerk and the parents in winter coats.
 clerk:person('toy-clerk',{build:'lean',outfit:'workshirt',top:'#b83a30',bottom:'#2a2e3a',hair:'ponytail',hairColor:'#6a4a2a'}),
 pa:person('parent-a',{face:'sculpted',outfit:'jacket',top:'#3a4a3a',bottom:'#3a3a42',style:{shirt:'#c8c0b0'}}),
 pb:person('parent-b',{face:'oval',outfit:'hoodie',skin:'#c98f6f',top:'#7a4a6a',bottom:'#46617b',hair:'ponytail'}),
 pc:person('parent-c',{face:'angular',outfit:'jacket',top:'#6a4a30',bottom:'#344252',hair:'bald'}),
 pd:person('parent-d',{face:'tapered',outfit:'hoodie',top:'#5a6e8a',bottom:'#514f53',hair:'short',hairColor:'#97826a'}),
 // The colleague at the cubicle.
 coll:person('nsa-colleague',{face:'angular',outfit:'jacket',skin:'#d6a781',top:'#6a6050',bottom:'#3a3a3e',hairColor:'#29292c',style:{tie:'#2a4a6a',shirt:'#dcd8e4',badge:'#e8e6dc',glasses:true}}),
 // The queue at the security office.
 q1:person('nsa-q1',{face:'oval',outfit:'jacket',skin:'#87563e',top:'#4a4a52',bottom:'#2a2a30',style:{shirt:'#e8e4d8',badge:'#e8e6dc'}}),
 q2:person('nsa-q2',{face:'tapered',outfit:'workshirt',top:'#a8a090',bottom:'#4a4a52',hair:'ponytail',hairColor:'#634735',style:{badge:'#e8e6dc'}}),
 // The two agents in the basement.
 ag1:person('nsa-agent-1',{build:'athletic',face:'lined',outfit:'jacket',top:'#2a2c32',bottom:'#2a2c32',hair:'buzz',style:{tie:'#1a1a1e',shirt:'#e8e8e4'}}),
 ag2:person('nsa-agent-2',{face:'sculpted',outfit:'jacket',skin:'#c98f6f',top:'#3a3c44',bottom:'#2a2c32',hairColor:'#1a1614',style:{tie:'#4a1a1a',shirt:'#d8dce4'}}),
 // The toy maker's man at the lectern and two photographers.
 rep:person('tiger-rep',{face:'round',outfit:'jacket',top:'#2a3a5a',bottom:'#2a3a5a',hairColor:'#97826a',style:{tie:'#c8a030',shirt:'#f0f0ea'}}),
 ph1:person('press-1',{face:'sculpted',outfit:'jacket',top:'#5a5a62',style:{shirt:'#e8e4d8'}}),
 ph2:person('press-2',{face:'oval',build:'lean',outfit:'workshirt',top:'#7a5a4a',hair:'ponytail'}),
};

// ---- The security office: the counter top is 0.945 m high; the public side is +Z. The box of turned-in
// toys stands on the counter left of the window; the toys inside face the public side.
const CBOX=[-.5,.1];
// Places in the box: [dx, dz, ry] on its floor (0.005 m up), three across and two deep. An attach with
// an offset and no socket places the toy in the box's own frame.
const IN_BOX=[[-.165,-.1,.15],[0,-.1,-.1],[.165,-.1,.05],[-.165,.1,-.15],[.165,.1,.2],[0,.1,0]];
const inBox=(i,t,extra={})=>({at:t,do:'attach',to:'bin',by:'base',offset:[IN_BOX[i][0],.005,IN_BOX[i][1]],rotation:[0,IN_BOX[i][2],0],...extra});

// ---- The car park at headquarters: his car and the other cars parked nose to the building.
const PARKED=[['camry','#8a8a84',4.2],['crownvic','#2a2e3a',1.1],['accord','#6e7276',-2.0],['civic','#a8261e',-6.2]];
function drawNsa(ctx,w,h){
 ctx.fillStyle='#1c2a48';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#d8d4c4';ctx.lineWidth=h*.03;ctx.strokeRect(h*.05,h*.05,w-h*.1,h*.9);
 ctx.fillStyle='#f2efe4';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font=`bold ${Math.round(h*.2)}px Arial, sans-serif`;ctx.fillText('NATIONAL SECURITY AGENCY',w/2,h*.4,w*.88);
 ctx.font=`${Math.round(h*.13)}px Arial, sans-serif`;ctx.fillText('CENTRAL SECURITY SERVICE',w/2,h*.66,w*.7);
}

const props={
 // The security office.
 bin:{kind:'shippingBox',options:{w:.62,h:.14,d:.44,color:'#c8a878',label:['STAFF SECURITY','HELD ITEMS','FT MEADE MD 20755']}},
 furA:toy('grey'),
 ...Object.fromEntries(['tan','snow','pink'].map((k,i)=>[`old${i}`,toy(k,{seed:i+3})])),
 furQ1:toy('night',{seed:7}),furQ2:toy('tan',{seed:8}),
 // The toy shop: the last box on the shelf.
 lastBox:{kind:'phoneBox',options:{print:boxPrint,size:BOX}},
 // Headquarters: the cars, the sign at the entrance.
 ...Object.fromEntries(PARKED.map(([model,color],i)=>[`car${i}`,{kind:'car',options:{model,color}}])),
 hqSign:{kind:'roadSign',options:{drawFace:drawNsa,width:2.6,panelHeight:.9,height:.35,posts:2}},
 // The cubicle: a Sun workstation, its monitor with the mail, the keyboard.
 ws:{kind:'workstation'},crt:{kind:'crt',options:{housing:'sparc',style:'paper',screens:mailScreens}},keys:{kind:'keyboard',options:{model:'sparc'}},
 // The back room: a toy under the lamp and the newspaper; later the toy without its fur.
 furX:toy('snow',{seed:11}),paper:{kind:'sheet',options:{width:.38,depth:.56,pixels:512,drawPage:frontPage}},
 bare:{kind:'furby',options:{bare:true}},driver:{kind:'screwdriver'},
 // The press room.
 furP:toy('tan',{seed:13}),flashA:{kind:'cameraFlash'},flashB:{kind:'cameraFlash'},
};

const FLASH=t=>[t,t+.35,t+1.1];

const actions={
 // ---------------- hook: he puts the toy on the counter; it wakes up and talks to the guard.
 dad:[
  {do:'place',p:[1.55,1.9],ry:-PI*.8,pose:'holdRWalk'},{do:'reach',R:'furA.grip',blend:.001},
  {at:.1,do:'walk',to:[.16,.74],speed:1.0,pose:'holdRWalk',endPose:'holdR',ry:PI},
  {at:SET_DOWN-.3,do:'pose',pose:'give',reach:{R:'furA.grip'},blend:.35},
  {at:SET_DOWN+.8,do:'reach',blend:.4},{at:SET_DOWN+1.0,do:'pose',pose:'stand',blend:.5},
  {at:WAKE+.2,do:'look',at:'furA.eyes'},
  // learns: on his couch at night, talking to the toy on the coffee table.
  {at:at('learns'),do:'place',seat:'living.couch',pose:'sitThink'},{at:at('learns'),do:'look',at:'furA.eyes'},
  {at:at('learns',2.6),do:'pose',pose:'sitLook',blend:.6},{at:LEARN_CUT+2.8,do:'pose',pose:'sitSmug',blend:.6},
  // meade: from his car across the car park to the entrance, the toy in his hand.
  {at:at('meade'),do:'place',p:[HQ+5.6,10.0],ry:PI*.92,pose:'holdRWalk'},{at:at('meade'),do:'reach',R:'furA.grip',blend:.001},
  {at:at('meade',.05),do:'walk',to:[HQ+1.2,3.3],speed:1.1,pose:'holdRWalk',endPose:'holdR'},
  // worry: at his workstation, typing; the colleague comes in and points at the toy on the monitor.
  {at:at('worry'),do:'place',seat:'processor.chair',pose:'sit'},{at:at('worry'),do:'type',on:'keys',blend:.001},
  {at:POINT+.3,do:'pose',pose:'sit',blend:.4},{at:POINT+.5,do:'look',at:'coll.head'},
  // alert: last in the queue with his toy; he hesitates over the box, then lets go.
  {at:at('alert'),do:'place',p:[-.4,2.15],ry:PI,pose:'holdR'},{at:at('alert'),do:'reach',R:'furA.grip',blend:.001},
  {at:DROP1+1.8,do:'walk',to:[-.45,1.4],speed:.9,pose:'holdRWalk',endPose:'holdR'},
  {at:DROP2+1.6,do:'walk',to:[-.5,.6],speed:.9,pose:'holdRWalk',endPose:'holdR'},
  {at:DROP3-1.6,do:'pose',pose:'give',reach:{R:'furA.grip'},blend:.6},{at:DROP3-.6,do:'look',at:'furA.eyes'},
  {at:DROP3,do:'reach',blend:.3},{at:DROP3+.5,do:'pose',pose:'stand',blend:.5},
  {at:at('basement'),do:'hide'}],
 guard:[
  {do:'place',p:[.05,-.72],ry:0,pose:'stand'},{at:SET_DOWN+.4,do:'look',at:'furA.eyes'},
  {at:WAKE-.2,do:'pose',pose:'lookDown',blend:.6},{at:at('hook',6.2),do:'pose',pose:'surprised',blend:.3},
  {at:at('alert'),do:'place',p:[-.6,-.7],ry:0,pose:'armsCrossed'},{at:at('alert'),do:'look',at:'bin.top'},
  {at:at('basement'),do:'hide'}],
 furA:[
  hold(0,'dad'),set(0,{lids:1,talk:0,ears:0}),
  {at:SET_DOWN,do:'place',p:[.12,.12],ry:PI,travel:.75,arc:.08},
  set(WAKE,{lids:0},.5),set(WAKE+.6,{talk:1,wiggle:1}),set(at('hook',6.6),{talk:0,wiggle:0}),
  set(0,{blink:[at('hook',5.1),at('hook',7.3),at('learns',1.2),at('learns',3.9),at('learns',6.4),at('learns',8.6),at('meade',3),at('worry',2.6),at('worry',5.6),at('worry',7.9),at('alert',7.2),at('alert',8.0),at('end',4.4),at('end',7.9)]}),
  // learns: on the coffee table facing him; babble, then a word.
  {at:at('learns'),do:'place',p:[HM-.02,.36],ry:0},set(at('learns'),{lids:0,talk:0,ears:0}),
  set(at('learns',.5),{talk:1,wiggle:1}),set(at('learns',2.4),{talk:0,wiggle:0}),
  set(LEARN_CUT+.6,{talk:.8,tilt:.06}),set(LEARN_CUT+2.0,{talk:0,tilt:0}),set(LEARN_CUT+3.2,{ears:.25},.3),
  // meade: in his hand.
  hold(at('meade'),'dad'),set(at('meade'),{ears:0,talk:0}),
  // worry: sitting on top of the monitor.
  {at:at('worry'),do:'attach',to:'crt',socket:'top',by:'base',rotation:[0,0,0]},
  set(POINT+.5,{wiggle:1}),set(POINT+1.6,{wiggle:0}),
  // alert: in his hand in the queue, then into the box beside the others.
  hold(at('alert'),'dad'),
  inBox(5,DROP3,{travel:.35,arc:.02}),
  set(DROP3-1.2,{talk:.6}),set(DROP3-.3,{talk:0}),
  set(DARK+.6,{glow:1},.8),set(at('end',5.6),{talk:.7,wiggle:1}),set(at('end',6.9),{talk:0,wiggle:0}),set(at('end',7.3),{talk:.5,lids:.5},.4),set(at('end',8.9),{talk:0,lids:1},.3)],
 bin:[{do:'hide'},{at:at('alert'),do:'place',p:CBOX,ry:0,set:{open:1,tape:0},visible:true}],
 // The toys already turned in lie in the box.
 ...Object.fromEntries([0,1,2].map(i=>[`old${i}`,[{do:'hide'},inBox(i,at('alert'),{visible:true}),
  set(at('alert'),{lids:i===1?1:0,blink:[at('alert',2+i*2.1),at('end',3.0+i*.9),at('end',6.8+i*.4)]}),set(DARK+.6+i*.3,{glow:1},.8)]])),
 // The queue: each walks up, drops a toy in the box, steps away to the left and goes.
 q1:[{do:'hide'},{at:at('alert'),do:'place',p:[-.5,.6],ry:PI,pose:'holdR',visible:true},{at:at('alert'),do:'reach',R:'furQ1.grip',blend:.001},
  {at:DROP1-.6,do:'pose',pose:'give',reach:{R:'furQ1.grip'},blend:.45},{at:DROP1,do:'reach',blend:.3},{at:DROP1+.75,do:'pose',pose:'stand',blend:.4},
  {at:DROP1+.9,do:'walk',to:[-3.0,.7],speed:1.2,ry:-PI/2},{at:at('basement'),do:'hide'}],
 furQ1:[{do:'hide'},{...hold(at('alert'),'q1'),visible:true},set(at('alert'),{lids:0}),
  inBox(3,DROP1,{travel:.35,arc:.02}),set(DARK+1.4,{glow:1},.8)],
 q2:[{do:'hide'},{at:at('alert'),do:'place',p:[-.45,1.4],ry:PI,pose:'holdR',visible:true},{at:at('alert'),do:'reach',R:'furQ2.grip',blend:.001},
  {at:DROP1+1.5,do:'walk',to:[-.5,.6],speed:.9,pose:'holdRWalk',endPose:'holdR'},
  {at:DROP2-.6,do:'pose',pose:'give',reach:{R:'furQ2.grip'},blend:.45},{at:DROP2,do:'reach',blend:.3},{at:DROP2+.75,do:'pose',pose:'stand',blend:.4},
  {at:DROP2+.9,do:'walk',to:[-3.0,1.6],speed:1.2,ry:-PI/2},{at:at('basement'),do:'hide'}],
 furQ2:[{do:'hide'},{...hold(at('alert'),'q2'),visible:true},set(at('alert'),{lids:0}),
  inBox(4,DROP2,{travel:.35,arc:.02}),set(DARK+1.8,{glow:1},.8)],

 // ---------------- craze: the toy shop.
 lastBox:[{do:'place',p:[SH+.4,.94,-1.78],ry:0},
  {at:LIFT,do:'attach',to:'clerk',socket:'carry',by:'center',rotation:[0,PI,0],travel:.6,arc:.06},
  {at:GRAB,do:'attach',to:'pa',socket:'carry',by:'center',rotation:[0,0,0],travel:.45,arc:.02},
  {at:at('learns'),do:'hide'}],
 clerk:[{do:'place',p:[SH+.4,-1.42],ry:PI,pose:'stand'},{do:'reach',L:'lastBox.gripR',R:'lastBox.gripL',blend:.001},
  {at:LIFT+.1,do:'pose',pose:'carry',reach:{L:'lastBox.gripR',R:'lastBox.gripL'},blend:.45},
  {at:TURN,do:'turn',ry:0},
  {at:GRAB-.6,do:'pose',pose:'give',reach:{L:'lastBox.gripR',R:'lastBox.gripL'},blend:.4},
  {at:GRAB+.3,do:'reach',blend:.4},{at:GRAB+.5,do:'pose',pose:'shrug',blend:.5},{at:at('learns'),do:'hide'}],
 pa:[{do:'place',p:[SH+.38,-.4],ry:PI,pose:'stand'},{at:GRAB-.8,do:'pose',pose:'give',reach:{L:'lastBox.gripL',R:'lastBox.gripR'},blend:.4},
  {at:GRAB,do:'pose',pose:'carry',reach:{L:'lastBox.gripL',R:'lastBox.gripR'},blend:.35},
  {at:SHOP_CUT,do:'walk',via:[[SH+.55,.65]],to:[SH+2.03,1.46],speed:1.0,pose:'carryWalk',endPose:'carry'},{at:at('learns'),do:'hide'}],
 pb:[{do:'place',p:[SH-.45,-.3],ry:PI*.92,pose:'stand'},{at:GRAB-1.0,do:'pose',pose:'pointFwd',blend:.4},{at:GRAB+.4,do:'pose',pose:'facepalm',blend:.4},
  {at:SHOP_CUT+1.25,do:'walk',to:[SH+.38,-.3],speed:.72,ry:PI,endPose:'stand'},{at:at('learns'),do:'hide'}],
 pc:[{do:'place',p:[SH+1.0,.1],ry:-PI*.88,pose:'stand'},{at:GRAB-1.2,do:'pose',pose:'point',blend:.4},{at:GRAB+.5,do:'pose',pose:'shrug',blend:.4},{at:at('learns'),do:'hide'}],
 pd:[{do:'place',p:[SH-.85,.45],ry:PI*.85,pose:'armsCrossed'},{at:GRAB+.3,do:'pose',pose:'surprised',blend:.3},
  {at:SHOP_CUT+2.65,do:'walk',to:[SH-.26,-.04],speed:.47,ry:PI,endPose:'stand'},{at:at('learns'),do:'hide'}],

 // ---------------- meade: the car park in front of the black glass building.
 ...Object.fromEntries(PARKED.map(([,,x],i)=>[`car${i}`,[{do:'place',p:[HQ+x,12.6],ry:PI/2}]])),
 hqSign:[{do:'place',p:[HQ+6.4,6.2],ry:-.35}],

 // ---------------- worry: the cubicle.
 ws:[{do:'place',p:[CB-.62,-1.08],ry:0}],
 crt:[{do:'attach',to:'ws',socket:'top',by:'base'},set(0,{screen:'mail',typed:999})],
 keys:[{do:'place',p:[CB-.62,-.64],ry:0}],
 coll:[{do:'hide'},{at:at('worry'),do:'place',p:[CB+.7,1.7],ry:-PI*.85,pose:'walk',visible:true},
  {at:at('worry',.2),do:'walk',to:[CB+.05,.3],speed:.9,ry:-PI*.75},{at:POINT,do:'pose',pose:'point',blend:.4},{at:POINT+.3,do:'look',at:'furA.eyes'},
  {at:POINT+2.2,do:'pose',pose:'armsCrossed',blend:.5},{at:at('alert'),do:'hide'}],

 // ---------------- basement: the toy under the lamp, the paper slapped down in front of it.
 furX:[{do:'place',p:[BK-.05,-.1],ry:0,set:{lids:0,blink:[at('basement',1.8),at('basement',6.2),at('basement',9.6)]}},
  set(LEAN+.4,{talk:1,wiggle:1}),set(LEAN+2.4,{talk:0,wiggle:0}),{at:at('maker'),do:'hide'}],
 paper:[{do:'attach',to:'ag2',socket:'photoR',by:'center',rotation:[1.2,0,0],orient:true},
  {at:SLAP,do:'place',p:[BK+.02,.2],ry:0,travel:.45,arc:.16},{at:at('maker'),do:'hide'}],
 ag1:[{do:'place',seat:'back.south',pose:'sitThink'},{do:'look',at:'furX.eyes'},
  {at:LEAN,do:'pose',pose:'sitShock',blend:.4},{at:at('maker'),do:'hide'},
  // truth: across the table from the toy without its fur.
  {at:at('truth'),do:'show'},{at:at('truth'),do:'place',seat:'back.south',pose:'sitThink'},{at:at('truth'),do:'look',at:'bare.eyes'},
  {at:at('truth',4.6),do:'pose',pose:'sitShock',blend:.4}],
 ag2:[{do:'place',p:[BK-1.6,-1.1],ry:0,pose:'holdRWalk'},{do:'reach',R:'paper.center',blend:.001},
  {at:at('basement',.1),do:'walk',via:[[BK-1.55,.75]],to:[BK-.5,.74],speed:.9,pose:'holdRWalk',endPose:'holdR',ry:2.54},
  {at:SLAP-.35,do:'pose',pose:'give',reach:{R:'paper.center'},blend:.3},{at:SLAP+.5,do:'reach',blend:.3},{at:SLAP+.6,do:'pose',pose:'armsCrossed',blend:.5},
  {at:at('maker'),do:'hide'},
  // truth: standing at the table, the screwdriver in his hand.
  {at:at('truth'),do:'show'},{at:at('truth'),do:'place',p:[BK-.5,-.78],ry:.59,pose:'holdR'},{at:at('truth'),do:'reach',R:'driver.grip',blend:.001},{at:at('truth'),do:'look',at:'bare.eyes'},
  {at:at('truth',4.4),do:'pose',pose:'surprised',blend:.3}],
 bare:[{do:'hide'},{at:at('truth'),do:'place',p:[BK-.05,-.05],ry:.7,visible:true},set(at('truth'),{lids:0,blink:[at('truth',2.2)]}),
  set(at('truth',4.0),{talk:1}),set(at('truth',5.6),{talk:0})],
 driver:[{do:'hide'},{at:at('truth'),do:'attach',to:'ag2',socket:'photoR',by:'grip',rotation:[0,0,0],orient:true,visible:true}],

 // ---------------- maker: the press room.
 rep:[{do:'place',p:'@press.lectern',ry:0,pose:'holdR'},{do:'reach',R:'furP.grip',blend:.001},
  {at:at('maker',1.2),do:'pose',pose:'phoneUp',reach:{R:'furP.grip'},blend:.6},{at:at('maker',4.6),do:'pose',pose:'holdR',reach:{R:'furP.grip'},blend:.6}],
 furP:[hold(0,'rep'),set(0,{lids:0,blink:[at('maker',2.4),at('maker',5.8)]}),set(MAKER_CUT+.5,{talk:1,wiggle:1}),set(MAKER_CUT+2.1,{talk:0,wiggle:0})],
 ph1:[{do:'place',seat:'press.s1',ry:PI,pose:'sit'},{do:'look',at:'rep.head'},{do:'pose',pose:'sit',reach:{L:'flashA.gripL',R:'flashA.gripR'},blend:.001}],
 ph2:[{do:'place',seat:'press.s2',ry:PI,pose:'sit'},{do:'look',at:'rep.head'},{do:'pose',pose:'sit',reach:{L:'flashB.gripL',R:'flashB.gripR'},blend:.001}],
 flashA:[{do:'attach',to:'ph1',socket:'eyes',by:'viewfinder'},{do:'set',state:{fire:FLASH(at('maker',1.0))}}],
 flashB:[{do:'attach',to:'ph2',socket:'eyes',by:'viewfinder'},{do:'set',state:{fire:FLASH(at('maker',1.5))}}],
};

// ---- Sound cues. The toy's lines are timed to its beak: babble 1.3 s, word 0.7 s, giggle 0.4 s, yawn 1.6 s.
const BLINKS=[at('hook',5.1),at('hook',7.3),at('learns',1.2),at('learns',3.9),at('learns',6.4),at('learns',8.6),at('worry',2.6),at('worry',5.6),at('worry',7.9)];
const sounds=[
 // hook: he puts the toy on the counter; the lids open, it babbles at the guard.
 {t:SET_DOWN+.7,sound:'furby-thump',at:'furA',gain:.55},
 {t:WAKE,sound:'furby-lids',at:'furA',gain:.6},
 {t:WAKE+.62,sound:'furby-babble',at:'furA',gain:.7},{t:WAKE+1.98,sound:'furby-babble',variant:.5,at:'furA',gain:.65},
 ...BLINKS.map((t,i)=>({t,sound:'furby-lids',variant:(i%4)/4,at:'furA',gain:.3})),
 // craze: into the toy shop; the box comes off the shelf and changes hands, the till rings.
 {t:at('craze')-.25,sound:'whoosh-dry',gain:.35},
 {t:LIFT,sound:'box-table',variant:0,at:'lastBox',gain:.5},{t:GRAB,sound:'box-table',variant:.5,at:'lastBox',gain:.45},
 {t:SHOP_CUT+.4,sound:'cash-register',at:'clerk',gain:.35},
 // learns: babble, a giggle; then the first word, twice.
 {t:at('learns')-.2,sound:'whoosh-cut',gain:.25},
 {t:at('learns',.5),sound:'furby-babble',at:'furA',gain:.6},{t:at('learns',1.9),sound:'furby-giggle',at:'furA',gain:.55},
 {t:at('learns',2.6),sound:'couch-creak',at:'dad',gain:.35},
 {t:LEARN_CUT+.62,sound:'furby-word',at:'furA',gain:.7},{t:LEARN_CUT+1.35,sound:'furby-word',variant:.5,at:'furA',gain:.6},
 {t:LEARN_CUT+3.2,sound:'furby-giggle',variant:.5,at:'furA',gain:.45},
 // meade: the car door behind him, the long walk to the building.
 {t:at('meade')-.25,sound:'whoosh-dry',variant:.5,gain:.3},
 {t:at('meade',.1),sound:'car-door-slam',at:'car0',gain:.6},
 // worry: the colleague points, the toy wiggles; close on the mail.
 {t:POINT+.5,sound:'furby-lids',variant:.25,at:'furA',gain:.45},
 {t:MAIL_CUT-.15,sound:'whoosh-cut',variant:.5,gain:.18},
 // alert: the memo lands; one by one the toys drop into the box; his says hello on the way in.
 {t:at('alert'),sound:'hit-low',gain:.45},
 {t:DROP1+.3,sound:'furby-thump',at:'bin',gain:.5},{t:DROP2+.3,sound:'furby-thump',variant:.5,at:'bin',gain:.5},
 {t:DROP3-1.15,sound:'furby-word',at:'furA',gain:.6},{t:DROP3+.3,sound:'furby-thump',at:'bin',gain:.55},
 // basement: the paper slapped down in front of the suspect; it babbles and giggles under questioning.
 {t:at('basement')-.25,sound:'whoosh-dry',gain:.35},
 {t:SLAP+.4,sound:'bill-thud',at:'paper',gain:.6},{t:SLAP+.45,sound:'paper-slide',at:'paper',gain:.3},
 {t:at('basement',1.8),sound:'furby-lids',at:'furX',gain:.35},{t:at('basement',6.2),sound:'furby-lids',variant:.5,at:'furX',gain:.35},
 {t:LEAN+.45,sound:'furby-babble',at:'furX',gain:.65},{t:LEAN+1.85,sound:'furby-giggle',at:'furX',gain:.55},
 // maker: the press room, the flashes; close on the toy as it speaks for its maker.
 {t:at('maker')-.25,sound:'whoosh-dry',variant:.5,gain:.3},
 ...[...FLASH(at('maker',1.0)),...FLASH(at('maker',1.5))].map((t,i)=>({t,sound:'camera-shutter-flash',variant:(i%3)/3,at:i<3?'flashA':'flashB',gain:.45})),
 {t:MAKER_CUT+.55,sound:'furby-word',at:'furP',gain:.65},{t:MAKER_CUT+1.3,sound:'furby-giggle',at:'furP',gain:.5},
 // truth: the bare toy, the screwdriver; it still says its word.
 {t:at('truth')-.2,sound:'whoosh-cut',gain:.25},
 {t:at('truth',.6),sound:'screwdriver',at:'driver',gain:.35},
 {t:at('truth',2.2),sound:'furby-lids',at:'bare',gain:.5},
 {t:at('truth',4.05),sound:'furby-word',at:'bare',gain:.7},
 // end: the office goes dark; the eyes in the box blink, one babbles, one yawns off to sleep.
 {t:at('end')-.25,sound:'whoosh-dry',gain:.3},
 {t:DARK,sound:'light-switch',gain:.5},
 {t:DARK+.6,sound:'furby-lids',at:'bin',gain:.45},{t:at('end',4.4),sound:'furby-lids',variant:.5,at:'bin',gain:.35},
 {t:at('end',5.6),sound:'furby-babble',at:'furA',gain:.5},{t:at('end',7.3),sound:'furby-yawn',at:'furA',gain:.55},
];

const camera=[
 // hook: through the glass from the guard's side, the man walks up with the toy; then over the guard's
 // shoulder onto the counter as the toy wakes up.
 shot(at('hook'),view([-.6,1.3,-1.6],[.4,1.15,1.0],40),view([-.5,1.28,-1.45],[.25,1.12,.6],40)),
 shot(HOOK_CUT,view([.55,1.22,-.5],[.12,1.02,.12],36),view([.5,1.2,-.42],[.12,1.03,.12],32)),
 // craze: from the side along the counter, the clerk takes the last box down; then from the door as the
 // winner carries it off past the others.
 shot(at('craze'),view([SH+1.75,1.5,.55],[SH+.1,1.2,-1.2],50),view([SH+1.65,1.48,.45],[SH+.15,1.2,-1.1],48)),
 shot(SHOP_CUT,view([SH-1.3,1.5,1.9],[SH+.1,1.1,-.6],50),view([SH-1.25,1.48,1.85],[SH-.1,1.1,-.1],50)),
 // learns: from behind the toy to his face; then the toy's face from his side.
 shot(at('learns'),view([HM+.1,.5,-.25],[HM-.05,.8,1.35],46),view([HM+.09,.5,-.18],[HM-.05,.8,1.35],44)),
 shot(LEARN_CUT,view([HM+.38,.62,.78],[HM-.02,.5,.36],34),view([HM+.34,.6,.72],[HM-.02,.5,.36],32)),
 // meade: across the car park, the man walks from his car to the black glass building.
 shot(at('meade'),view([HQ+9.5,1.3,13.5],[HQ+3,2.2,7],50),view([HQ+8.6,1.25,10.5],[HQ+1,6,1],52)),
 // worry: from the aisle, the colleague comes into the cubicle and points at the toy on the monitor; then
 // close on the mail with the toy above it.
 shot(at('worry'),view([CB-.12,1.42,-1.36],[CB-.5,1.2,.3],54),view([CB-.14,1.4,-1.34],[CB-.48,1.2,.3],52)),
 shot(MAIL_CUT,view([CB-.62,1.16,-.42],[CB-.62,1.12,-1.1],40),view([CB-.62,1.18,-.5],[CB-.62,1.15,-1.1],38)),
 // alert: from the side the queue at the counter and the box; then close on the box as his toy goes in.
 shot(at('alert'),view([1.0,1.8,2.6],[-.5,1.0,.3],50),view([.9,1.76,2.45],[-.5,1.0,.3],48)),
 shot(ALERT_CUT,view([-.1,1.45,.95],[-.5,1.0,.12],42),view([-.12,1.42,.85],[-.5,1.0,.12],40)),
 // basement: the back room, the agent walks in with the paper; then close on the paper and the toy.
 shot(at('basement'),view([BK+1.5,1.5,1.4],[BK-.1,.85,0],50),view([BK+1.35,1.45,1.25],[BK-.1,.85,0],48)),
 shot(PAPER_CUT,view([BK+.3,1.38,.78],[BK,.8,.05],40),view([BK+.28,1.32,.72],[BK,.8,0],36)),
 // maker: from the audience to the lectern, the toy held up, the flashes.
 shot(at('maker'),view([PR+.85,1.42,1.15],[PR,1.5,-1.9],44),view([PR+.8,1.45,.95],[PR,1.55,-1.9],42)),
 shot(MAKER_CUT,view([PR+.55,1.62,-.6],[PR,1.68,-1.85],38),view([PR+.5,1.64,-.72],[PR,1.7,-1.85],36)),
 // truth: from the side across the table, the bare toy between the two agents.
 shot(at('truth'),view([BK-.3,1.32,1.25],[BK-.3,1.0,-.5],50),view([BK-.28,1.3,1.12],[BK-.28,1.0,-.5],46)),
 // end: the box of toys on the counter, the office going dark.
 shot(at('end'),view([-.2,1.85,1.2],[-.5,1.0,.1],42),view([-.3,1.7,.85],[-.5,1.0,.1],38)),
];

export default {
 id:'furby',title:'The NSA and the Furby',duration:clock,beats,
 sets:{
  desk:{location:'service-counter',at:[0,0],options:{signs:{main:['STAFF SECURITY'],window:['BADGES'],display:['NOW SERVING','A 019']}}},
  shop:{location:'phone-shop',at:[SH,0],options:{stock:{print:boxPrint,size:BOX,fill:.08,seed:3}}},
  home:{location:'living-room',at:[HM,0]},
  hq:{location:'block-exterior',at:[HQ,0],options:{facade:'glass',floors:9,bays:14,night:false,ground:'asphalt',lit:[],glassColor:'#6a7488'}},
  cube:{location:'back-office',at:[CB,0]},
  back:{location:'back-room',at:[BK,0]},
  press:{location:'press-room',at:[PR,0]},
 },
 looks,cast,props,actions,camera,
 // A walk lets go of what the hands hold; these keys keep the hand on the toy (and the paper) through
 // each walk, from the walk's first key.
 tracks:{
  dad:[.1,at('meade',.05),DROP1+1.8,DROP2+1.6].map(t=>({t,reach:{R:'furA.grip'},reachBlend:.001})),
  q2:[{t:DROP1+1.5,reach:{R:'furQ2.grip'},reachBlend:.001}],
  ag2:[{t:at('basement',.1),reach:{R:'paper.center'},reachBlend:.001}],
 },
 // Sound: each place its own bed; the toy's voice and motor wherever its beak moves and its lids blink.
 ambience:{
  desk:{beds:[{sound:'amb-office-hall',gain:.3,during:[[0,at('craze')],[at('alert'),DARK]]},
   {sound:'amb-empty-office',gain:.22,during:[[DARK,clock]]}],extras:[]},
  shop:{beds:[{sound:'amb-toy-rush',gain:.32}],extras:[]},
  home:{beds:[{sound:'amb-living-room',gain:.35},{sound:'amb-winter-wind',gain:.08}],extras:[]},
  hq:{beds:[{sound:'amb-car-park',gain:.4}],extras:[]},
  cube:{beds:[{sound:'amb-backoffice-hvac',gain:.3},{sound:'pc-fan-drives',gain:.18}],extras:[]},
  back:{beds:[{sound:'amb-back-room',gain:.4},{sound:'fluorescent-buzz',gain:.12}],extras:[]},
  press:{beds:[{sound:'amb-keynote-hall',gain:.2}],extras:[]},
 },
 sounds,
};
