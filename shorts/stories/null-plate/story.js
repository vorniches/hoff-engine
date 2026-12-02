/** NULL – the citation processor sends a California plate owner other people's tickets. */
const PI = Math.PI;
const CUTS = [
  ['pick',4.6], ['plate',1.45], ['joke',3.3], ['quiet',2.4],
  ['pay',3.0], ['link',3.5], ['mail',2.2], ['strangers',4.3],
  ['why',4.3], ['blank',2.5], ['null',4.3], ['every',2.8],
  ['total',2.5], ['dmv',2.8], ['keep',1.95], ['moral',4.3],
];
let duration = 0;
const beats = CUTS.map(([id, length]) => {
  const t = duration;
  duration += length;
  return {id, t, end:duration};
});
const time = Object.fromEntries(beats.map(({id,t}) => [id,t]));
const when = (id, offset=0) => time[id]+offset;
const view = (p,l,fov=40) => ({p,l,fov});
const shot = (id, from, to=from, offset=0, options={}) => ({t:when(id,offset),from,to,...options});
const place = (t,p,ry=0,extra={}) => ({t,p,ry,face:false,cut:true,release:true,visible:true,...extra});
const state = (t,set,dur=.001) => ({t,set,dur});
const attach = (t,to,socket,rotation=[0,0,0],options={}) => ({
  t,attach:{to,socket,rotation,by:options.by},visible:options.visible??true,
  ...(options.travel ? {travel:options.travel,travelArc:options.arc??0} : {}),
});
const hide = t => ({t,visible:false});
const pose = (t, name, reach=null, blend=.3) => ({t,pose:name,reach,blend,reachBlend:blend});
const move = (t,p,extra={}) => ({t,p,ease:'inOut',face:false,...extra});
const walk = (t,p,extra={}) => ({t,p,ease:'linear',planted:true,...extra});
const car = (model,color,plate=null,extra={}) => ({kind:'car',options:{model,color,plate,sounds:{},...extra}});

const BLVD = 2000;
const HOME = 0;
const KITCHEN = 4000;
const PROCESSOR = 5000;
const DMV = 6000;
const b = (x,y,z) => [BLVD+x,y,z];
const k = (x,y,z) => [KITCHEN+x,y,z];
const d = (x,y,z) => [DMV+x,y,z];
const carHome = [-1.62,0,2.45];
const bumper = [-1.62,.47,4.96];
const kneeler = [-1.56,0,5.85];
const box = [1.72,0,8.35];
const mailCarrier = [1.98,0,8.94];
const park = b(23,0,5.48);
const FLASH = when('blank',1.23);

const montage = when('quiet',.86);
const mast = b(0,0,6.65);
const lens = b(.34*Math.cos(.46),5.10-.34*Math.sin(.46),4.65);
const exposureTarget = b(5.96,.68,2.78);
const exposure = {feedP:lens,feedL:exposureTarget,feedFov:34};
const photoWindow = [.182,.097,.636,.585];
const pageWidth = .224;
const pageDepth = pageWidth*photoWindow[2]*16/9/photoWindow[3];
const photoHeight = pageDepth*photoWindow[3];
const readerX = -.72;
const printPos = k(readerX,1.33,-.105);
const pageTilt = .90;
const pageNormal = [0,Math.cos(pageTilt),-Math.sin(pageTilt)];
const pageUp = [0,Math.sin(pageTilt),Math.cos(pageTilt)];
const photoOffset = (.5-photoWindow[1]-photoWindow[3]/2)*pageDepth;
const photoCenter = printPos.map((v,i)=>v+photoOffset*pageUp[i]+.0018*pageNormal[i]);
const photoFov = 58;
const photoDistance = photoHeight/(2*Math.tan(photoFov*PI/360))*.998;
const inPhoto = view(photoCenter.map((v,i)=>v+photoDistance*pageNormal[i]),photoCenter,photoFov);
const readerView = view('jo.eyes','notice.center',74);
const pageGrip = {L:'notice.gripR',R:'notice.gripL'};

function text(ctx, value, x, y, {size=22,color='#20313a',font='Arial',bold=false}={}) {
  ctx.fillStyle=color;
  ctx.font=`${bold?'bold ':''}${size}px ${font}`;
  ctx.fillText(value,x,y);
}

function drawPhone(ctx,screen,w,h){
  ctx.fillStyle='#19282f';
  ctx.fillRect(0,0,w,h);
  if(screen==='camera'||screen==='saved'){
    // The camera app framing the new plate on the white bumper.
    ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
    const g=ctx.createLinearGradient(0,60,0,400);g.addColorStop(0,'#cfcfc8');g.addColorStop(.55,'#ecebe4');g.addColorStop(1,'#8e8f8c');
    ctx.fillStyle=g;ctx.fillRect(0,60,w,340);
    ctx.fillStyle='#2a2b2d';ctx.fillRect(0,330,w,26);for(let x=8;x<w;x+=22)ctx.fillRect(x,312,12,14);
    ctx.save();ctx.translate(w/2,215);ctx.rotate(-.035);
    ctx.fillStyle='#f3f1ea';ctx.fillRect(-105,-52,210,104);ctx.strokeStyle='#8c8f96';ctx.lineWidth=4;ctx.strokeRect(-103,-50,206,100);
    ctx.textAlign='center';ctx.fillStyle='#b3242a';ctx.font='italic bold 22px Georgia, serif';ctx.fillText('California',0,-22);
    ctx.fillStyle='#1c2a6b';ctx.font='bold 62px "Arial Narrow", Arial, sans-serif';ctx.fillText('NULL',0,40);ctx.restore();ctx.textAlign='left';
    if(screen==='saved'){ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(14,412,64,64);ctx.drawImage(ctx.canvas,0,60,w,340,16,424,60,40);}
    ctx.beginPath();ctx.arc(w/2,h-50,27,0,2*PI);ctx.fillStyle='#f0eee4';ctx.fill();
    ctx.beginPath();ctx.arc(w/2,h-50,21,0,2*PI);ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.stroke();
    return;
  }
  ctx.fillStyle='#e8e8dd';ctx.fillRect(0,68,w,h-68);
  text(ctx,'Parking citation',15,49,{color:'#f9f8ec',size:27,bold:true});
  text(ctx,'California',17,119,{size:20});
  text(ctx,'Plate',17,192,{size:20});
  text(ctx,'NULL',121,192,{size:31,font:'monospace',bold:true});
  text(ctx,screen==='paid'?'Payment received':'Amount due',17,274,{size:23,bold:true});
  ctx.fillStyle=screen==='paid'?'#406853':'#315971';ctx.fillRect(15,340,w-30,79);
  text(ctx,screen==='paid'?'PAID':'Pay',91,392,{color:'#ffffff',size:29,bold:true});
}

function drawProcessor(ctx,face,w,h){
  ctx.fillStyle='#1b2826';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#789d8a';ctx.fillRect(0,0,w,47);
  text(ctx,'CITATION PROCESSING',23,32,{color:'#10231e',size:24,font:'monospace',bold:true});
  text(ctx,'VEHICLE RECORD',23,110,{color:'#d2e7d4',size:25,font:'monospace'});
  const rows=[['PLATE','NULL'],['OWNER',face==='blank'?'':'TARTARO, J'],['MAILING ADDRESS',face==='saved'?'ON FILE':'']];
  rows.forEach(([label,value],i)=>{
    const y=188+i*60;
    text(ctx,label,25,y,{color:'#9ec2ad',size:22,font:'monospace'});
    ctx.fillStyle='#344940';ctx.fillRect(w*.56,y-28,w*.39,38);
    text(ctx,value,w*.58,y,{color:'#f1e8c8',size:26,font:'monospace',bold:true});
  });
  if(face==='saved')text(ctx,'RECORD SAVED',25,h-30,{color:'#bfdbb3',size:21,font:'monospace'});
}

function drawNotice(ctx,page,w,h){
  ctx.fillStyle='#eeeadc';ctx.fillRect(0,0,w,h);
  text(ctx,'NOTICE OF VIOLATION',w*.08,h*.071,{size:w*.059,bold:true});
  const [u,v,pw,ph]=photoWindow;
  ctx.strokeStyle='#525353';ctx.lineWidth=2;ctx.strokeRect(w*u,h*v,w*pw,h*ph);
  text(ctx,'PLATE',w*.155,h*.888,{size:w*.047,bold:true});
  ctx.fillStyle='#d5d3c7';ctx.fillRect(w*.37,h*.838,w*.475,h*.073);
  text(ctx,'NULL',w*.415,h*.889,{size:w*.076,font:'monospace',bold:true});
  text(ctx,'CITATION PROCESSING',w*.155,h*.96,{size:w*.033});
}

function drawRecord(ctx,_,w,h){
  ctx.fillStyle='#252728';ctx.fillRect(0,0,w,h);
  text(ctx,'TRAFFIC RECORD   LANE 02',19,28,{color:'#f4f1e3',size:25,font:'monospace'});
  text(ctx,'PLATE [        ]',19,62,{color:'#f4f1e3',size:27,font:'monospace',bold:true});
}

function drawSlip(ctx,page,w,h){
  ctx.fillStyle=page==='wiper'?'#e1c98d':'#ebe6d9';
  ctx.fillRect(0,0,w,h);
  if(page==='back'){
    text(ctx,'TARTARO, J',w*.1,h*.45,{size:w*.103,font:'monospace',bold:true});
    return;
  }
  const [make,city]=({ford:['FORD','FRESNO'],honda:['HONDA','OAKLAND'],toyota:['TOYOTA','RIVERSIDE']})[page]??['TOYOTA','PARKING'];
  text(ctx,'PARKING CITATION',w*.075,h*.15,{size:w*.077,bold:true});
  for(const [i,[label,value]] of [['JURISDICTION',city],['MAKE',make],['RECIPIENT','TARTARO, J']].entries()){
    const y=h*(.34+i*.19);
    text(ctx,label,w*.08,y,{size:w*.046});
    text(ctx,value,w*.08,y+h*.09,{size:w*.085,font:'monospace',bold:true});
    ctx.fillStyle='#a5a090';ctx.fillRect(w*.08,y+h*.11,w*.82,2);
  }
}

function drawTape(ctx,_,w,h){
  ctx.fillStyle='#e9e3ce';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#686052';ctx.fillRect(16,87,w-32,2);
  text(ctx,'TOTAL',18,134,{size:31,font:'monospace'});
  text(ctx,'$12,049.00',13,193,{size:37,font:'monospace',bold:true});
  ctx.fillStyle='#686052';ctx.fillRect(16,211,w-32,2);
}

function cue(id,offset,sound,at,gain=.7){
  return {t:when(id,offset),sound,at,gain};
}

const daylight={light:{preset:'midday',sky:{intensity:1.75}},post:{grain:.025}};
const jo={texturedSkin:true,appearance:{seed:'null-plate-jo',build:'regular',face:'angular',outfit:'hoodie'},
  hair:'short',skin:'#e8c09e',hairColor:'#3a2a1e',top:'#303647',bottom:'#46566a',style:{hood:true}};
const drive=(id,offset,from,to,dur,ry,ease='linear')=>({at:when(id,offset),do:'drive',from,to,dur,ry,ease});
// The papers begin as a stack. Each one slides under the hand to a separate place.
const notices=[
  ['strangerA','ford',.10,-.30,-.045],
  ['strangerB','honda',1.03,-.035,.035],
  ['strangerC','toyota',1.99,.23,-.085],
];
function noticeTrack([,page,offset,x,z],i){
 const start=k(.26,.787+(2-i)*.003,-.04), end=k(x,.784,z);
 return [place(0,start,0,{visible:false}),place(time.strangers,start,0,{set:{page},dur:.001}),
  move(when('strangers',offset+.25),start),move(when('strangers',offset+.77),end),hide(time.why)];
}
const press=(offset,index)=>state(when('total',offset),{key:String(index)});


export default {
  id:'null-plate',title:'NULL',duration,beats,
  sets:{
    house:{location:'bungalow',at:[HOME,0]},
    street:{location:'boulevard',at:[BLVD,0]},
    kitchen:{location:'kitchen',at:[KITCHEN,0]},
    processor:{location:'back-office',at:[PROCESSOR,0]},
    counter:{location:'service-counter',at:[DMV,0]},
  },
  post:{bloomStrength:.13,bloomRadius:.30,bloomThreshold:.94,vignette:.18,grain:.025},
  looks:[
    {t:0,...daylight},
    {t:montage,light:{preset:'late-afternoon'},post:{grain:.025}},
    {t:when('quiet',1.48),...daylight},
    {t:time.link,light:{preset:'office-night'},post:{vignette:.24}},
    {t:time.mail,...daylight},
    {t:time.blank,...daylight,post:{grain:0,vignette:0,bloomStrength:0}},
    {t:time.every,...daylight},
    {t:time.dmv,light:{preset:'office-morning'},exposure:1.45},
    {t:time.keep,light:{preset:'california-sunset'},post:{grain:.025,vignette:.22}},
  ],
  ambience:{
    house:{beds:[{sound:'amb-residential-weekend',gain:.29}]},
    street:{beds:[{sound:'amb-boulevard',gain:.3}]},
    kitchen:{beds:[{sound:'amb-kitchen-fridge',gain:.13}]},
    processor:{beds:[{sound:'amb-backoffice-hvac',gain:.29}]},
    counter:{beds:[{sound:'amb-office-hall',gain:.22}]},
  },
  sounds:[
    cue('pick',.09,'screen-door','entrance',.5),cue('pick',1.95,'paper-handling','packet',.85),
    cue('pick',3.55,'plate-rattle','frontPlate',.5),cue('pick',4.0,'screwdriver','driver',.31),cue('pick',4.45,'metal-handle-tap','driver',.5),
    cue('plate',.01,'plate-hit',null,.35),
    cue('joke',1.98,'camera-shutter-flash','phone',.35),
    cue('quiet',.05,'car-start-drive','camry',.40),cue('quiet',1.48,'sedan-pass-2','camry',.4),
    cue('quiet',1.92,'sprinkler-spray','sprinkler',.72),
    cue('pay',.47,'metal-handle-tap','curbCamry',.35),cue('pay',.57,'paper-handling','citation',.48),
    cue('pay',2.07,'trackpad-click','payPhone',.49),cue('pay',2.13,'payment-ok','payPhone',.49),
    cue('link',.95,'keystroke','terminal',.47),cue('link',1.6,'keystroke','terminal',.47),cue('link',2.1,'payment-ok','terminal',.44),
    cue('mail',0,'delivery-idle','deliveryVan',.67),
    cue('mail',.32,'mailbox-door','mailbox',.62),cue('mail',1.0,'paper-handling','mailbox',.36),
    cue('mail',1.6,'mailbox-door','mailbox',.75),
    cue('strangers',.4,'paper-handling','strangerA',.63),
    cue('strangers',1.4,'paper-handling','strangerB',.53),
    cue('strangers',2.36,'paper-handling','strangerC',.53),
    cue('why',2.2,'signal-relay','mast',.5),cue('why',2.84,'sedan-pass-2','civic',.9),
    cue('blank',.10,'flash-charge',null,.44),cue('blank',1.22,'camera-shutter-flash',null,.93),
    cue('null',1.82,'paper-handling','notice',.47),
    cue('every',.47,'paper-stack-fall','mailbox',.67),cue('every',1.14,'mail-drop','mailbox',.7),
    cue('every',1.48,'paper-stack-fall','mailbox',.65),cue('every',2.23,'mail-drop','mailbox',.72),
    cue('total',.28,'keystroke','calculator',.73),cue('total',.60,'keystroke','calculator',.66),
    cue('total',1.04,'keystroke','calculator',.75),cue('total',1.08,'calculator-print','calculator',.8),
    cue('dmv',1.14,'stamp-hit','voidStamp',.72),
    cue('dmv',2.24,'metal-handle-tap','voidStamp',.22),
    cue('keep',.04,'car-start-drive','finalCamry',.56),
    cue('moral',2.7,'cash-register',null,.79),
  ],
  cast:{
    jo,
    carrier:{texturedSkin:true,appearance:{seed:'null-mail-carrier',build:'regular',outfit:'jacket'},top:'#6c8190',bottom:'#344750',hair:'short',hairColor:'#332721'},
    clerk:{texturedSkin:true,appearance:{seed:'null-counter-clerk',build:'regular',outfit:'workshirt'},top:'#766858',bottom:'#4b4c42',hair:'short',hairColor:'#403128'},
  },
  props:{
    entrance:{kind:'hingedDoor'},
    camry:car('camry','#e7e4da','NULL',{frontPlate:false}),
    curbCamry:car('camry','#e7e4da','NULL'),
    finalCamry:car('camry','#e7e4da','NULL'),
    civic:car('civic','#b0bac2'),
    accord:car('accord','#3e594b','5KTR218'),
    crown:car('crownvic','#d8caba','4DMR701'),
    packet:{kind:'paperEnvelope',options:{label:'DMV',width:.38,height:.21,depth:.02}},
    frontPlate:{kind:'licensePlate',options:{text:'NULL'}},
    driver:{kind:'screwdriver'},
    phone:{kind:'phone',options:{photoCase:true,drawScreen:drawPhone}},
    payPhone:{kind:'phone',options:{photoCase:true,drawScreen:drawPhone}},
    citation:{kind:'sheet',options:{drawPage:drawSlip,width:.13,depth:.19}},
    terminal:{kind:'crt',options:{housing:'sparc',size:1,style:'green',drawScreen:drawProcessor}},
    mailbox:{kind:'mailbox'},
    deliveryVan:car('llv','#f4f3ee',null,{plate:null}),
    delivery:{kind:'paperEnvelope',options:{width:.23,height:.11,tint:'#eeeadb'}},
    strangerA:{kind:'sheet',options:{drawPage:drawSlip,width:.21,depth:.28,pixels:512}},
    strangerB:{kind:'sheet',options:{drawPage:drawSlip,width:.21,depth:.28,pixels:512}},
    strangerC:{kind:'sheet',options:{drawPage:drawSlip,width:.21,depth:.28,pixels:512}},
    mast:{kind:'enforcementCamera',options:{cameraAt:2.0,tilt:.46,signals:[3.15,5.65]}},
    notice:{kind:'ticket',options:{drawPage:drawNotice,drawRecord,width:pageWidth,depth:pageDepth,photo:photoWindow,feed:[540,960],pixels:650}},
    spilledMail:{kind:'envelopes',options:{max:20,seed:22,spill:true}},
    kitchenMail:{kind:'envelopes',options:{max:21,radius:.35,seed:21}},
    calculator:{kind:'printingCalculator',options:{drawTape}},
    dmvStack:{kind:'paperStack',options:{width:.223,depth:.30,height:.14}},
    voidStamp:{kind:'stamp',options:{drawFace:(ctx,_,w,h)=>text(ctx,'VOID',w*.1,h*.59,{size:w*.35,color:'#a1392e',bold:true})}},
    stamped:{kind:'sheet',options:{drawPage:(ctx,_,w,h)=>{
      drawSlip(ctx,'toyota',w,h);if(_==='void') {ctx.save();ctx.translate(w*.50,h*.52);ctx.rotate(-.08);ctx.strokeStyle='#9a3330';ctx.lineWidth=5;ctx.strokeRect(-w*.26,-h*.075,w*.52,h*.15);text(ctx,'VOID',-w*.22,h*.046,{size:w*.18,color:'#9a3330',bold:true});ctx.restore();}
    },width:.213,depth:.283}},
    sprinkler:{kind:'sprinkler'},
    sun:{kind:'sunDisc',options:{size:46}},
  },
  actions:{
    camry:[
      {do:'place',p:carHome,ry:-PI/2},
      drive('quiet',.05,[carHome[0],carHome[2]],[-1.62,12.4],.8,-PI/2,'in'),
      {at:montage,do:'hide'},
      drive('quiet',1.48,[-1.62,12.4],[-1.62,2.81],.85,PI/2,'out'),
      {at:time.pay,do:'hide'},
    ],
    finalCamry:[
      {do:'place',p:b(25,0,2.7),ry:PI,visible:false},
      drive('keep',0,b(13,0,2.70),b(-42,0,2.70),6.25,PI,'in'),
    ],
    civic:[
      {do:'place',p:b(35,0,2.72),ry:PI,visible:false},
      drive('why',0,b(19,0,2.72),b(7.23,0,2.72),FLASH-time.why,PI,'out'),
      {at:time.every,do:'hide'},
    ],
    accord:[
      {do:'place',p:b(-23,0,-2.8),ry:0,visible:false},
      drive('why',.2,b(-23,0,-2.8),b(-4,0,-2.8),3.2,0),
      {at:time.blank,do:'hide'},
    ],
    crown:[
      {do:'place',p:b(46,0,4.7),ry:PI,visible:false},
      drive('pay',0,b(43,0,2.65),b(11,0,2.65),2.95,PI),
      {at:time.link,do:'hide'},
    ],
    deliveryVan:[
      {do:'place',p:[-1.85,-.06,10.65],ry:0,visible:false},
      {at:time.mail,do:'place',p:[-1.85,-.06,10.65],ry:0},
      {at:time.strangers,do:'hide'},
      {at:time.every,do:'place',p:[-1.85,-.06,10.65],ry:0},
      {at:time.total,do:'hide'},
    ],
  },
  tracks:{
    jo:[
      place(0,[1.72,0,-.07],0,{pose:'carryWalk',blend:.001}),
      {t:0,reach:{L:'packet.left',R:'packet.right'},reachBlend:.001},
      walk(.86,[.91,0,.98]),
      walk(2.13,[-.15,0,3.81]),
      walk(2.70,[-.19,0,5.52]),
      walk(3.25,kneeler),
      {t:3.25,ry:PI},
      pose(3.35,'kneel',{L:'frontPlate.outerGrip',R:'jo.kneeR'},.43),
      {t:3.57,reach:{L:'frontPlate.outerGrip',R:'driver.grip'},reachBlend:.25,look:'frontPlate'},
      {t:3.96,reach:{L:'frontPlate.outerGrip',R:'driver.grip'},reachBlend:.25},
      {t:time.plate,reach:{L:'jo.kneeL',R:'jo.kneeR'},reachBlend:.001},
      pose(time.joke,'stand',null,.45),
      {t:when('joke',.45),ry:PI,pose:'walk',blend:.2,reach:null},
      {t:when('joke',.45),p:[-1.56,0,5.85],face:false},
      move(when('joke',1.05),[-1.4,0,6.85],{face:false}),
      pose(when('joke',1.05),'holdR',{R:'phone.edge'},.4),
      {t:when('joke',2.3),look:'frontPlate'},
      {t:when('joke',1.1),look:'phone.screen'},
      hide(time.quiet),
      place(time.pay,b(24.89,0,6.79),PI,{pose:'stand',blend:.001}),
      {t:time.pay,reach:{R:'citation.edge'},look:'citation',reachBlend:.001},
      pose(when('pay',.53),'readPlan',{R:'citation.edge'},.42),
      move(when('pay',.88),b(24.89,0,6.79)),
      walk(when('pay',1.26),b(24.76,0,6.94),{face:false}),
      pose(when('pay',1.28),'give',{L:'payPhone.edge'},.40),
      {t:when('pay',1.35),look:'payPhone.screen'},
      {t:when('pay',1.83),reach:{L:'payPhone.edge',R:'payPhone.tap'},reachBlend:.22},
      pose(when('pay',2.12),'stand',{L:'payPhone.edge'},.3),
      hide(time.link),
      {t:time.strangers,seat:'kitchen.chair',ry:0,pose:'sit',blend:.001,cut:true,visible:true,reach:null,reachBlend:.001,look:k(0,.78,.3)},
      ...notices.map(([id,,offset])=>({t:when('strangers',offset),reach:{R:`${id}.edge`},reachBlend:.22,look:`${id}.center`})),
      pose(when('strangers',3.0),'sitShock',null,.3),
      hide(time.why),
      place(time.blank,k(readerX,0,-.59),0,{pose:'stand',blend:.001,reach:pageGrip,reachBlend:.001,look:'notice.center'}),
      hide(time.every),
      {t:time.total,seat:'kitchen.chair',ry:0,pose:'sit',blend:.001,cut:true,visible:true},
      {t:time.total,reach:{L:'jo.restL',R:'calculator.key5'},reachBlend:.001,look:'calculator'},
      {t:when('total',.34),reach:{R:'calculator.key6'},reachBlend:.24},
      {t:when('total',.72),reach:{R:'calculator.key15'},reachBlend:.25},
      {t:when('total',1.22),reach:null,reachBlend:.26},
      place(time.dmv,d(.29,0,.70),PI,{pose:'stand',reach:null,look:'dmvStack',blend:.001}),
      hide(time.keep),
    ],
    carrier:[
      place(0,mailCarrier,PI,{visible:false}),
      place(time.mail,mailCarrier,PI,{pose:'stand',blend:.001}),
      {t:time.mail,reach:{R:'delivery.grip'},reachBlend:.001,look:'mailbox'},
      {t:when('mail',.2),reach:{R:'delivery.grip',L:'mailbox.latch'},reachBlend:.2},
      {t:when('mail',.75),reach:{R:'mailbox.slot'},reachBlend:.35},
      {t:when('mail',1.3),reach:{R:'mailbox.latch'},reachBlend:.25},
      {t:when('mail',1.95),reach:null,reachBlend:.25},
      hide(time.strangers),
      place(time.every,mailCarrier,PI,{pose:'give',blend:.001}),
      {t:time.every,reach:{R:'delivery.grip'},reachBlend:.001},
      pose(when('every',.60),'stand',null,.32),
      pose(when('every',1.13),'surprised',null,.22),
      pose(when('every',2.14),'stand',null,.35),
      hide(time.total),
    ],
    clerk:[
      place(0,d(-.21,0,-.57),0,{visible:false}),
      place(time.dmv,d(-.19,0,-.66),0,{pose:'give',blend:.001}),
      {t:time.dmv,reach:{R:'voidStamp.grip'},reachBlend:.001,look:'dmvStack'},
      {t:when('dmv',2.30),reach:null,reachBlend:.3},
      hide(time.keep),
    ],
    entrance:[
      place(0,[1.18,0,-.13],0,{set:{open:.64},dur:.001}),
      state(.04,{open:1},.32),state(.91,{open:0},.8),
    ],
    packet:[
      {t:0,attach:{to:'jo',socket:'carry',by:'hold',orient:true,rotation:[0,0,0]},visible:true},
      state(0,{tear:0,pull:0}),state(1.92,{tear:1},.35),state(2.3,{pull:1},.45),
      place(3.51,[-.79,.18,5.84],-.48,{travel:.24,travelArc:0}),
      move(3.79,[-.75,.108,5.89]),hide(time.joke),
    ],
    frontPlate:[
      attach(0,'packet','item',[0,PI,0],{visible:false}),
      {t:2.32,visible:true},state(0,{tilt:0,print:0}),state(time.plate,{print:1}),
      attach(3.47,'camry','plateFront',[0,PI/2,0],{travel:.38,arc:.055}),
      state(3.49,{tilt:-.14},.31),
      state(4.05,{tilt:0},.28),
      hide(time.pay),
    ],
    driver:[
      attach(0,'jo','pocketR',[.95,0,.32]),state(0,{advance:.02,turn:0}),

      place(3.65,[-1.51,.525,4.968],0,{travel:.34,travelArc:.025}),
      state(3.65,{advance:.035}),state(3.96,{advance:0},.16),
      state(4.0,{turn:3*PI},.55),hide(time.plate),
    ],
    phone:[
      attach(0,'jo','pocketR',[.56,PI-.16,0],{visible:false}),
      {t:time.joke,visible:true},
      attach(when('joke',1.0),'jo','photoR',[1.21,PI-.12,.02],{travel:.55}),
      state(time.joke,{screen:'camera'}),state(when('joke',2.0),{screen:'saved'}),
      hide(time.quiet),
    ],
    curbCamry:[place(0,park,0,{visible:false}),place(time.pay,park,0),hide(time.link)],
    citation:[
      attach(0,'curbCamry','wiper',[-.43,PI/2,.12],{visible:false}),
      {t:time.pay,visible:true,set:{page:'wiper'},dur:.001},
      attach(when('pay',.31),'jo','readR',[1.0,PI,0],{by:'edge',travel:.50,arc:.12}),
      hide(time.link),
    ],
    payPhone:[
      attach(0,'payPhoneStand','center',[.95,.49,-.10],{visible:false}),
      {t:when('pay',1.27),visible:true,set:{screen:'pay'},dur:.001},
      state(when('pay',2.08),{screen:'paid'}),hide(time.link),
    ],
    terminal:[
      place(0,[PROCESSOR,.75,-.78],0,{visible:false}),
      place(time.link,[PROCESSOR,.75,-.78],0,{set:{screen:'blank'},dur:.001}),
      state(when('link',.96),{screen:'owner'}),state(when('link',1.65),{screen:'saved'}),hide(time.mail),
    ],
    mailbox:[
      place(0,box,0,{set:{open:0,flag:0},dur:.001}),
      state(when('mail',.32),{open:1},.4),state(when('mail',1.45),{open:0},.35),
      state(when('strangers',.13),{open:.82},.29),
      state(time.every,{open:1,flag:1},.12),
    ],
    delivery:[
      place(0,[1.90,1.16,9.18],0,{visible:false}),
      attach(time.mail,'carrier','restR',[0,0,0]),
      place(when('mail',.75),[1.74,1.15,8.8],0,{travel:.3}),
      attach(when('mail',1.0),'mailbox','inside',[PI/2,0,0],{travel:.25}),hide(time.strangers),
      place(time.every,[1.73,1.16,8.88],0),
      attach(when('every',.48),'mailbox','inside',[PI/2,0,0],{travel:.26}),hide(time.total),
    ],
    ...Object.fromEntries(notices.map((n,i)=>[n[0],noticeTrack(n,i)])),
    mast:[
      place(0,mast,0,{set:{flash:0,light:2},dur:.001}),
      state(when('why',2.2),{light:0}),
      state(FLASH,{flash:1}),state(FLASH+.095,{flash:0},.19),
      state(time.keep,{light:2,flash:0}),
    ],
    notice:[
      attach(0,'pageStand','center',[pageTilt,PI,0],{visible:false}),
      {t:time.blank,visible:true,set:{...exposure,color:1,flash:0,record:0},dur:.001},
      state(FLASH,{flash:1}),state(FLASH+.038,{flash:0,color:0,record:1},.06),
      hide(time.every),
    ],
    pageStand:[place(0,printPos,0,{visible:false}),move(when('null',2.77),printPos),
      move(when('null',3.95),k(readerX,1.255,-.12))],
    payPhoneStand:[place(0,b(24.86,1.34,6.70),0,{visible:false})],
    spilledMail:[place(0,box,0,{visible:false}),place(time.every,box,0,{set:{releaseAt:time.every},dur:.001}),hide(time.total)],
    kitchenMail:[place(0,k(-.45,.782,.35),0,{set:{count:19},dur:.001})],
    calculator:[
      place(0,k(.25,.782,-.045),PI-.32,{visible:false}),
      place(time.total,k(.25,.782,-.045),PI-.32,{set:{feed:0,key:'none'},dur:.001}),
      press(.27,5),state(when('total',.34),{key:'none'}),
      press(.59,6),state(when('total',.66),{key:'none'}),
      press(1.02,15),state(when('total',1.10),{key:'none'}),
      state(when('total',1.06),{feed:1},.72),hide(time.dmv),
    ],
    dmvStack:[
      place(0,d(.08,.981,-.07),-.06,{visible:false}),
      place(time.dmv,d(.08,.981,-.07),-.06),hide(time.keep),
    ],
    voidStamp:[
      attach(0,'stampStand','center',[0,0,0],{visible:false}),
      {t:time.dmv,visible:true},hide(time.keep),
    ],
    stampStand:[
      place(0,d(-.06,1.27,-.11),0,{visible:false}),
      move(time.dmv,d(-.06,1.27,-.11)),
      move(when('dmv',.68),d(.08,1.35,-.07)),
      move(when('dmv',1.13),d(.08,1.124,-.07),{ease:'in'}),
      move(when('dmv',1.53),d(.08,1.34,-.07),{ease:'out'}),
      move(when('dmv',2.24),d(-.245,.983,-.20)),
    ],
    stamped:[
      attach(0,'dmvStack','top',[0,0,0],{visible:false}),
      {t:time.dmv,visible:true},state(when('dmv',1.13),{page:'void'}),hide(time.keep),
    ],
    sun:[place(0,b(-560,63,0),0,{visible:false}),{t:time.keep,visible:true}],
    sprinkler:[place(0,[1.12,0,5.9],-.8,{set:{on:0},dur:.001}),state(when('quiet',1.92),{on:1}),state(time.pay,{on:0})],
  },
  setup(world){
    // Attachment points with no visible mesh. Their ordinary tracks make the page and mail
    // motion independent of the order in which the player previews, seeks or exports frames.
    const empty=()=>world.props.notice.root.clone(false);
    const anchors={};
    for(const id of ['pageStand','payPhoneStand','stampStand']){
      const root=empty();world.scene.add(root);
      anchors[id]={root,sockets:{center:[0,0,0]},skipCheck:true};
    }
    world.props={...anchors,...world.props};
  },
  camera:[
    shot('pick',view([7.6,2.5,16.6],[-.3,1.35,2.6],46),view([6.4,2.2,15.2],[-.5,1.25,3.0],44),0,{dur:1.3}),
    shot('pick',view([1.65,1.45,7.4],[-.05,1.12,3.3],46),view([1.45,1.38,7.1],[-.3,1.05,4.0],44),1.3,{dur:1.1}),
    shot('pick',view([1.62,1.38,6.54],[-.16,1.10,4.90],63),view([1.54,1.29,6.90],'jo.carry',61),2.40,{dur:.95}),
    shot('pick',view([.05,1.13,6.28],[-1.55,.78,5.38],53),view([-.24,.98,6.15],[-1.53,.70,5.34],50),3.35),
    shot('plate',view([-1.84,.46,5.44],bumper,68),view([-1.73,.45,5.58],bumper,57)),
    shot('joke',view([.38,1.33,4.88],[-1.48,1.05,5.7],48),view([.32,1.46,4.84],[-1.42,1.22,6.77],43),0,{dur:1.55}),
    shot('joke',view([-1.565,1.458,6.73],'phone.screen',23),view([-1.565,1.457,6.724],'phone.screen',23),1.6),
    shot('quiet',view([5.2,2.4,11.8],[-1.2,1.3,1.8],46)),
    shot('pay',view(b(27.6,1.75,7.4),b(24.2,1.35,6.3),40),view(b(27.3,1.72,7.3),b(24.2,1.35,6.3),38),0,{dur:1.26}),
    shot('pay',view(b(25.23,1.55,6.84),'payPhone.screen',24),view(b(25.23,1.55,6.84),'payPhone.screen',24),1.31),
    shot('link',view([PROCESSOR+1.23,1.62,1.28],'terminal.display',47),
      view([PROCESSOR+.014,1.06,.03],'terminal.display',45)),
    shot('mail',view([-.86,1.62,9.53],[1.77,1.02,8.7],47),view([-.62,1.53,9.48],[1.82,1.05,8.65],46)),
    shot('strangers',view(k(0,2.24,.25),k(0,.786,-.01),51),view(k(0,2.20,.26),k(0,.786,-.01),50),0,{dur:3.0}),
    shot('strangers',view(k(.55,1.3,1.35),'jo.head',30),view(k(.5,1.28,1.25),'jo.head',28),3.0),
    shot('why',view(b(-7,1.5,4.6),b(9,4.6,2.6),62),view(b(-6.6,1.48,4.55),b(9,4.3,2.6),60),0,{dur:2.35}),
    shot('why',view(b(2.56,1.02,3.98),b(8.7,.74,2.72),58),view(b(2.86,.98,3.68),b(5.5,.70,2.72),56),2.35),
    shot('why',view(b(2.24,4.22,5.36),'mast.lens',41),view(b(1.58,4.44,5.12),'mast.lens',37),3.48),
    shot('blank',inPhoto),
    shot('null',inPhoto,readerView,0,{dur:2.08,ease:'inOut'}),
    shot('null',view(k(-2.61,1.53,1.14),k(readerX,1.09,-.42),43),
      view(k(-2.49,1.49,1.08),k(readerX,1.12,-.42),42),2.77),
    shot('every',view([-.24,1.34,10.84],[1.65,.96,8.77],43),view([-.57,1.22,11.38],[1.34,.52,9.12],49)),
    shot('total',view(k(.91,1.58,-.59),k(.24,.89,-.06),37),view(k(.80,1.48,-.56),k(.24,.89,-.06),34),0,{dur:1.04}),
    shot('total',view(k(.31,1.12,-.36),k(.23,.955,.022),40),view(k(.30,1.12,-.34),k(.23,.955,.022),39),1.04),
    shot('dmv',view(d(-1.6,1.56,2.23),d(-.10,1.48,-.41),49),view(d(-1.5,1.54,2.13),d(-.10,1.45,-.40),47),0,{dur:.79}),
    shot('dmv',view(d(.18,1.65,.42),d(.075,1.15,-.065),34),view(d(.16,1.59,.37),d(.08,1.13,-.065),34),.80),
    shot('keep',view(b(20.3,1.25,3.65),b(13,.93,2.70),45),
      view(b(16.2,1.38,3.34),b(-42,4.2,1.72),40),0,{dur:6.25}),
  ],
};
