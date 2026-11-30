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

const BLVD = 100;
const HOME = 0;
const KITCHEN = 200;
const PROCESSOR = 300;
const DMV = 400;
const b = (x,y,z) => [BLVD+x,y,z];
const k = (x,y,z) => [KITCHEN+x,y,z];
const d = (x,y,z) => [DMV+x,y,z];
const carHome = [-1.62,0,2.45];
const bumper = [-1.62,.47,4.96];
const kneeler = [-1.56,0,5.75];
const box = [1.72,0,8.35];
const mailCarrier = [1.89,0,9.12];
const park = b(23,0,5.48);
const FLASH = when('blank',1.23);
const FINAL_FLASH = when('moral',3.04);
const montage = when('quiet',.86);
const mast = b(0,0,6.65);
const lens = b(.31,5.08,4.65);
const exposureTarget = b(5.96,.68,2.78);
const exposure = {feedP:lens,feedL:exposureTarget,feedFov:34};
const photoWindow = [.155,.125,.69,.66];
const pageWidth = .224;
const pageDepth = pageWidth*photoWindow[2]*16/9/photoWindow[3];
const photoHeight = pageDepth*photoWindow[3];
const printPos = k(0,1.18,.44);
const photoCenter = k(0,printPos[1]+(.5-photoWindow[1]-photoWindow[3]/2)*pageDepth,printPos[2]+.0018);
const photoFov = 34;
const photoDistance = photoHeight/(2*Math.tan(photoFov*PI/360))*.998;
const inPhoto = view([photoCenter[0],photoCenter[1],photoCenter[2]+photoDistance],photoCenter,photoFov);

function text(ctx, value, x, y, {size=22,color='#20313a',font='Arial',bold=false}={}) {
  ctx.fillStyle=color;
  ctx.font=`${bold?'bold ':''}${size}px ${font}`;
  ctx.fillText(value,x,y);
}

function drawPhone(ctx,screen,w,h){
  ctx.fillStyle='#19282f';
  ctx.fillRect(0,0,w,h);
  if(screen==='camera'||screen==='saved'){
    ctx.fillStyle=screen==='saved'?'#d9d3be':'#6d7773';
    ctx.fillRect(12,75,w-24,282);
    text(ctx,screen==='saved'?'Photo saved':'PHOTO',29,123,{color:'#eef0e5',size:24,bold:true});
    ctx.beginPath();ctx.arc(w/2,h-75,29,0,2*PI);ctx.fillStyle='#f0eee4';ctx.fill();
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
  text(ctx,'NOTICE OF VIOLATION',w*.08,h*.082,{size:w*.059,bold:true});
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
  text(ctx,'TOTAL',18,103,{size:27,font:'monospace'});
  text(ctx,'12,049.00',12,157,{size:33,font:'monospace',bold:true});
  ctx.fillStyle='#55554e';ctx.fillRect(11,170,w-22,2);
}

function cue(id,offset,sound,at,gain=.7){
  return {t:when(id,offset),sound,at,gain};
}

const daylight={light:{preset:'midday',sky:{intensity:1.75}},post:{grain:.025}};
const jo={texturedSkin:true,appearance:{seed:'null-plate-jo',build:'regular',face:'angular',outfit:'hoodie'},
  hair:'short',skin:'#e8c09e',hairColor:'#3a2a1e',top:'#303647',bottom:'#46566a',style:{hood:true}};
const drive=(id,offset,from,to,dur,ry,ease='linear')=>({at:when(id,offset),do:'drive',from,to,dur,ry,ease});
const mailPose=(offset)=>pose(when('mail',offset),'give',{R:'mailbox.latch',L:'delivery.grip'},.25);
const press=(offset,index)=>state(when('total',offset),{key:String(index)});
const joPaper=(t,page,p,ry=0)=>({...place(t,p,ry),set:{page},dur:.001});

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
    {t:time.dmv,light:{preset:'office-morning'}},
    {t:time.keep,...daylight},
  ],
  ambience:{
    house:{beds:[{sound:'amb-residential-weekend',gain:.29}]},
    street:{beds:[{sound:'amb-traffic',gain:.26}]},
    kitchen:{beds:[{sound:'amb-office-tone',gain:.13}]},
    processor:{beds:[{sound:'amb-workstation-fans',gain:.29}]},
    counter:{beds:[{sound:'amb-office-hall',gain:.22}]},
  },
  sounds:[
    cue('pick',.09,'latch','entrance',.47),cue('pick',.92,'paper-handling','packet',.85),
    cue('pick',3.8,'latch','frontPlate',.50),cue('pick',4.05,'screwdriver','driver',.31),
    cue('plate',.30,'latch','driver',.78),cue('plate',.38,'hit-bright',null,.35),
    cue('joke',1.94,'camera-shutter-flash','phone',.35),
    cue('quiet',.05,'car-start-drive','camry',.40),cue('quiet',1.48,'sedan-pass-2','camry',.4),
    cue('quiet',1.92,'sprinkler-spray','sprinkler',.72),
    cue('pay',.47,'latch','curbCamry',.28),cue('pay',.57,'paper-handling','citation',.48),
    cue('pay',2.07,'trackpad-click','payPhone',.49),cue('pay',2.13,'chime','payPhone',.49),
    cue('link',.95,'keystroke','terminal',.47),cue('link',1.6,'keystroke','terminal',.47),cue('link',2.1,'chime','terminal',.44),
    cue('mail',0,'delivery-idle','deliveryVan',.67),
    cue('mail',.30,'latch','mailbox',.62),cue('mail',.87,'paper-slide','mailbox',.36),
    cue('mail',1.84,'latch','mailbox',.75),
    cue('strangers',.25,'paper-handling','firstNotice',.63),
    cue('strangers',1.27,'paper-handling','firstNotice',.53),
    cue('strangers',2.29,'paper-handling','firstNotice',.53),
    cue('strangers',3.27,'paper-handling','firstNotice',.47),
    cue('why',2.2,'latch','mast',.39),cue('why',2.84,'sedan-pass-2','civic',.9),
    cue('blank',.10,'flash-charge',null,.44),cue('blank',1.22,'camera-shutter-flash',null,.93),
    cue('null',1.82,'paper-handling','notice',.47),
    cue('every',.47,'paper-stack-fall','mailbox',.67),cue('every',.82,'mail-drop','mailbox',.7),
    cue('every',1.69,'paper-stack-fall','mailbox',.65),cue('every',2.08,'mail-drop','mailbox',.72),
    cue('total',.28,'keystroke','calculator',.73),cue('total',.60,'keystroke','calculator',.66),
    cue('total',1.04,'keystroke','calculator',.75),cue('total',1.08,'calculator-print','calculator',.8),
    cue('dmv',.36,'paper-slide','dmvStack',.50),cue('dmv',1.14,'stamp-hit','voidStamp',.72),
    cue('dmv',2.11,'paper-stack-fall','dmvStack',.57),
    cue('keep',.50,'cloth-wipe','frontPlate',.8),
    cue('moral',.04,'car-start-drive','camry',.56),cue('moral',3.03,'camera-shutter-flash','mast',.69),
    cue('moral',2.89,'cash-register',null,.79),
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
    packet:{kind:'paperEnvelope',options:{label:'DMV',width:.38,height:.21}},
    frontPlate:{kind:'licensePlate',options:{text:'NULL'}},
    driver:{kind:'screwdriver'},
    phone:{kind:'phone',options:{photoCase:true,drawScreen:drawPhone}},
    payPhone:{kind:'phone',options:{photoCase:true,drawScreen:drawPhone}},
    citation:{kind:'sheet',options:{drawPage:drawSlip,width:.13,depth:.19}},
    terminal:{kind:'crt',options:{housing:'sparc',size:1,style:'green',drawScreen:drawProcessor}},
    mailbox:{kind:'mailbox'},
    deliveryVan:{kind:'deliveryVan'},
    delivery:{kind:'paperEnvelope',options:{width:.23,height:.11,tint:'#eeeadb'}},
    firstNotice:{kind:'sheet',options:{drawPage:drawSlip,width:.19,depth:.25,pixels:512}},
    returnEnvelope:{kind:'paperEnvelope',options:{width:.24,height:.125,tint:'#ece4ce'}},
    mast:{kind:'enforcementCamera',options:{cameraAt:2.0,tilt:.46,signals:[2.0,5.0]}},
    notice:{kind:'ticket',options:{drawPage:drawNotice,drawRecord,width:pageWidth,depth:pageDepth,photo:photoWindow,feed:[540,960],pixels:650}},
    loadedBox:{kind:'envelopes',options:{max:13,radius:.12,seed:13}},
    fallingA:{kind:'paperEnvelope',options:{width:.21,height:.11,tint:'#f0ead4'}},
    fallingB:{kind:'paperEnvelope',options:{width:.235,height:.11,tint:'#ded0ad'}},
    fallingC:{kind:'paperEnvelope',options:{width:.24,height:.105,tint:'#e9e5d7'}},
    scattered:{kind:'envelopes',options:{max:18,radius:.47,seed:22}},
    kitchenMail:{kind:'envelopes',options:{max:21,radius:.35,seed:21}},
    calculator:{kind:'printingCalculator',options:{drawTape}},
    dmvStack:{kind:'paperStack',options:{width:.223,depth:.30,height:.14}},
    voidStamp:{kind:'stamp',options:{drawFace:(ctx,_,w,h)=>text(ctx,'VOID',w*.1,h*.59,{size:w*.35,color:'#a1392e',bold:true})}},
    stamped:{kind:'sheet',options:{drawPage:(ctx,_,w,h)=>{
      drawSlip(ctx,'toyota',w,h);text(ctx,'VOID',w*.13,h*.63,{size:w*.29,color:'#a1392e',bold:true});
    },width:.213,depth:.283}},
    tray:{kind:'paperStack',options:{width:.28,depth:.34,height:.029}},
    sprinkler:{kind:'sprinkler'},
  },
  actions:{
    camry:[
      {do:'place',p:carHome,ry:-PI/2},
      drive('quiet',.05,carHome,[-1.62,0,10.64],.81,-PI/2,'in'),
      {at:montage,do:'hide'},
      drive('quiet',1.48,[-1.62,0,9.45],[-1.62,0,2.81],.85,PI/2,'out'),
      {at:time.pay,do:'hide'},
      {at:time.keep,do:'place',p:carHome,ry:-PI/2},
      drive('moral',0,carHome,[-1.62,0,10.33],1.27,-PI/2,'in'),
      {at:when('moral',1.27),do:'hide'},
    ],
    finalCamry:[
      {do:'place',p:b(25,0,2.7),ry:PI,visible:false},
      drive('moral',1.27,b(22,0,2.70),b(-10,0,2.70),2.98,PI),
    ],
    civic:[
      {do:'place',p:b(35,0,2.72),ry:PI,visible:false},
      drive('why',0,b(24,0,2.72),b(7.23,0,2.72),FLASH-time.why,PI,'out'),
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
      {do:'place',p:[8.32,0,9.96],ry:PI,visible:false},
      drive('mail',0,[9.56,0,9.96],[5.75,0,9.96],.78,PI,'out'),
      {at:time.strangers,do:'hide'},
      {at:time.every,do:'place',p:[5.05,0,9.96],ry:PI},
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
      pose(3.35,'kneel',{L:'frontPlate.grip',R:'jo.kneeR'},.43),
      {t:3.57,reach:{L:[-1.79,.49,5.16],R:'driver.grip'},reachBlend:.25,look:'frontPlate'},
      {t:3.96,reach:{L:'jo.kneeL',R:'driver.grip'},reachBlend:.25},
      {t:when('plate',.35),reach:{R:'driver.grip'},reachBlend:.20},
      {t:when('plate',1.05),reach:null,reachBlend:.28},
      pose(time.joke,'stand',null,.50),
      {t:when('joke',.40),ry:2.94,pose:'walk',blend:.24},
      walk(when('joke',1.02),[-1.46,0,6.06],{face:false}),
      pose(when('joke',1.03),'give',{R:'phone.grip'},.47),
      {t:when('joke',1.80),look:'phone.screen'},
      pose(when('joke',2.15),'readPlan',{R:'phone.grip'},.38),
      hide(time.quiet),
      place(time.pay,b(24.10,0,6.80),PI,{pose:'stand',blend:.001}),
      {t:time.pay,reach:{R:'citation.center'},look:'citation',reachBlend:.001},
      pose(when('pay',.53),'readPlan',{R:'citation.center'},.42),
      move(when('pay',.88),b(24.10,0,6.80)),
      move(when('pay',1.26),b(24.16,0,7.11)),
      pose(when('pay',1.28),'give',{L:'payPhone.edge'},.40),
      {t:when('pay',1.35),look:'payPhone.screen'},
      {t:when('pay',1.83),reach:{L:'payPhone.edge',R:'payPhone.tap'},reachBlend:.22},
      pose(when('pay',2.12),'readPlan',{L:'payPhone.edge'},.22),
      hide(time.link),
      place(time.strangers,[1.7,0,7.63],0,{pose:'readPlan',blend:.001}),
      {t:time.strangers,reach:{L:'firstNotice.center',R:'returnEnvelope.right'},look:'firstNotice',reachBlend:.14},
      pose(when('strangers',2.61),'surprised',{L:'firstNotice.center'},.24),
      pose(when('strangers',3.06),'readPlan',{L:'firstNotice.center',R:'returnEnvelope.left'},.28),
      hide(time.why),
      {t:time.blank,seat:'kitchen.chair',ry:0,pose:'sitSlump',blend:.001,cut:true,visible:true,reach:null,reachBlend:.001,look:null},
      {t:when('null',1.22),reach:{L:'notice.gripL',R:'notice.gripR'},reachBlend:.44,look:'notice.center'},
      pose(when('null',2.79),'sitReadLow',{L:'notice.gripL',R:'notice.gripR'},.66),
      {t:when('null',3.09),look:k(.10,1.06,.16)},
      hide(time.every),
      {t:time.total,seat:'kitchen.chair',ry:0,pose:'sit',blend:.001,cut:true,visible:true},
      {t:time.total,reach:{L:'jo.restL',R:'calculator.key5'},reachBlend:.001,look:'calculator'},
      {t:when('total',.34),reach:{R:'calculator.key6'},reachBlend:.24},
      {t:when('total',.72),reach:{R:'calculator.key15'},reachBlend:.25},
      {t:when('total',1.22),reach:null,reachBlend:.26},
      place(time.dmv,d(.19,0,.69),PI,{pose:'give',blend:.001}),
      {t:time.dmv,reach:{L:'dmvStack.top',R:'dmvStack.top'},reachBlend:.001,look:'dmvStack'},
      pose(when('dmv',.68),'stand',null,.45),
      place(time.keep,[-1.44,0,5.69],PI,{pose:'kneel',blend:.001}),
      {t:time.keep,reach:{R:[-1.82,.50,5.014],L:'jo.kneeL'},reachBlend:.001,look:'frontPlate'},
      {t:when('keep',.32),reach:{R:[-1.60,.53,5.014],L:'jo.kneeL'},reachBlend:.30},
      {t:when('keep',.64),reach:{R:[-1.45,.49,5.014],L:'jo.kneeL'},reachBlend:.29},
      {t:when('keep',.95),reach:{R:'jo.kneeR',L:'jo.kneeL'},reachBlend:.35},
      hide(time.moral),
    ],
    carrier:[
      place(0,mailCarrier,PI,{visible:false}),
      place(time.mail,[1.96,0,9.64],PI,{pose:'walk',blend:.001}),
      walk(when('mail',.57),mailCarrier,{face:false}),
      mailPose(.47),
      {t:when('mail',.78),reach:{L:'delivery.grip',R:'mailbox.slot'},reachBlend:.30},
      mailPose(1.47),
      hide(time.strangers),
      place(time.every,mailCarrier,PI,{pose:'give',blend:.001}),
      {t:time.every,reach:{L:'delivery.grip',R:'mailbox.slot'},reachBlend:.001},
      pose(when('every',.60),'stand',null,.32),
      place(when('every',1.13),[2.05,0,9.15],PI,{pose:'give',blend:.001}),
      {t:when('every',1.14),reach:{R:'delivery.grip'},reachBlend:.24},
      pose(when('every',2.14),'stand',null,.35),
      hide(time.total),
    ],
    clerk:[
      place(0,d(-.21,0,-.57),0,{visible:false}),
      place(time.dmv,d(-.19,0,-.54),0,{pose:'give',blend:.001}),
      {t:time.dmv,reach:{R:'voidStamp.grip'},reachBlend:.001,look:'dmvStack'},
      {t:when('dmv',1.55),reach:{R:'dmvStack.top'},reachBlend:.35},
      move(when('dmv',2.22),d(.16,0,-.61)),
      pose(when('dmv',2.43),'stand',null,.28),hide(time.keep),
    ],
    entrance:[
      place(0,[1.18,0,-.13],0,{set:{open:.64},dur:.001}),
      state(.04,{open:1},.32),state(.91,{open:0},.8),
    ],
    packet:[
      attach(0,'jo','carry'),
      state(0,{tear:0,pull:0}),state(.85,{tear:1},.47),state(1.34,{pull:1},.77),
      place(3.51,[-.79,.18,5.84],-.48,{travel:.24,travelArc:0}),
      move(3.79,[-.75,.108,5.89]),hide(time.joke),
    ],
    frontPlate:[
      attach(0,'packet','item',[0,PI,0],{visible:false}),
      {t:1.41,visible:true},state(0,{tilt:0,print:0}),state(time.plate,{print:1}),
      attach(3.47,'camry','plateFront',[0,PI/2,0],{travel:.38,arc:.055}),
      state(3.49,{tilt:-.14},.31),
      state(when('plate',.06),{tilt:.034},.25),
      state(when('plate',.32),{tilt:0},.26),
      hide(time.pay),{t:time.keep,visible:true},hide(when('moral',1.27)),
    ],
    driver:[
      attach(0,'jo','pocketR',[.07,0,.32]),state(0,{advance:.02,turn:0}),
      place(3.65,[-1.51,.525,4.968],0,{travel:.34,travelArc:.025}),
      state(3.65,{advance:.18}),state(4.0,{advance:0},.27),
      state(4.22,{turn:2*PI},.65),state(when('plate',.30),{turn:3*PI},.14),
      state(when('plate',.50),{advance:.31},.65),hide(time.joke),
    ],
    phone:[
      attach(0,'jo','pocketR',[.56,PI-.16,0],{visible:false}),
      {t:when('joke',.84),visible:true},
      attach(when('joke',.93),'jo','photoR',[1.21,PI-.12,.02],{travel:.60}),
      state(time.joke,{screen:'camera'}),state(when('joke',1.94),{screen:'saved'}),
      hide(time.quiet),
    ],
    curbCamry:[place(0,park,0,{visible:false}),place(time.pay,park,0),hide(time.link)],
    citation:[
      attach(0,'curbCamry','wiper',[-.43,PI/2,.12],{visible:false}),
      {t:time.pay,visible:true,set:{page:'wiper'},dur:.001},
      attach(when('pay',.31),'jo','restR',[1.0,PI,0],{travel:.50,arc:.12}),
      hide(when('pay',1.33)),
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
      state(when('mail',.30),{open:1},.48),state(when('mail',1.55),{open:0},.37),
      state(when('strangers',.13),{open:.82},.29),
      state(time.every,{open:1,flag:1},.12),
    ],
    delivery:[
      place(0,[1.90,1.16,9.18],0,{visible:false}),
      place(time.mail,[1.89,1.16,9.24],0),
      move(when('mail',.72),[1.74,1.145,8.75]),
      move(when('mail',1.28),[1.72,1.14,8.40]),hide(when('mail',1.30)),
      place(time.every,[1.73,1.16,8.88],0),
      move(when('every',.54),[1.71,1.14,8.43]),
      hide(when('every',.64)),
      place(when('every',1.18),[1.84,1.21,8.89],0),
      move(when('every',1.81),[1.74,1.16,8.48]),hide(when('every',1.92)),
    ],
    returnEnvelope:[
      attach(0,'jo','restR',[.16,0,.16],{visible:false}),
      {t:time.strangers,visible:true},state(time.strangers,{tear:0}),
      state(when('strangers',.16),{tear:1},.43),hide(when('strangers',.89)),
    ],
    firstNotice:[
      {...joPaper(0,'ford',[1.71,1.19,8.17],PI),visible:false},
      attach(when('strangers',.45),'jo','restL',[1.23,.05,-.13]),
      state(when('strangers',.45),{page:'ford'}),
      attach(when('strangers',1.25),'jo','restL',[1.32,-.09,.12]),
      state(when('strangers',1.25),{page:'honda'}),
      attach(when('strangers',2.27),'jo','restL',[1.27,.14,-.095]),
      state(when('strangers',2.27),{page:'toyota'}),
      attach(when('strangers',3.26),'jo','restL',[1.30,-.10,.10]),
      state(when('strangers',3.26),{page:'back'}),hide(time.why),
    ],
    mast:[
      place(0,mast,0,{set:{flash:0,light:2},dur:.001}),
      state(when('why',2.2),{light:0}),
      state(FLASH,{flash:1}),state(FLASH+.095,{flash:0},.19),
      state(FINAL_FLASH,{flash:1}),state(FINAL_FLASH+.09,{flash:0},.26),
    ],
    notice:[
      attach(0,'pageStand','center',[PI/2,0,0],{visible:false}),
      {t:time.blank,visible:true,set:{...exposure,color:1,flash:0,record:0},dur:.001},
      state(FLASH,{flash:1}),state(FLASH+.038,{flash:0,color:0,record:1},.06),
      attach(when('null',2.29),'pageStand','center',[.83,-.18,.075],{travel:1.34}),
      hide(time.every),
    ],
    pageStand:[place(0,printPos,0,{visible:false}),move(when('null',1.32),printPos),move(when('null',3.72),k(.10,.958,.155))],
    payPhoneStand:[place(0,b(24.38,1.35,6.87),0,{visible:false})],
    loadedBox:[
      place(0,[1.72,1.12,8.38],0,{visible:false}),
      place(time.every,[1.72,1.12,8.38],0,{set:{count:9},dur:.001}),
      state(when('every',1.7),{count:13},.21),hide(time.total),
    ],
    fallingA:[
      place(0,[1.70,1.16,8.58],.18,{visible:false}),
      attach(when('every',.48),'dropA','center',[1.2,.23,.17]),hide(time.total),
    ],
    fallingB:[
      place(0,[1.81,1.19,8.57],.31,{visible:false}),
      attach(when('every',.59),'dropB','center',[1.1,-.38,-.6]),hide(time.total),
    ],
    fallingC:[
      place(0,[1.69,1.17,8.58],.31,{visible:false}),
      attach(when('every',1.75),'dropC','center',[1.44,.45,.37]),hide(time.total),
    ],
    dropA:[place(0,[1.68,1.13,8.55],0,{visible:false}),move(when('every',.48),[1.68,1.13,8.55]),move(when('every',.90),[1.48,.06,8.83],{ease:'in'})],
    dropB:[place(0,[1.81,1.17,8.53],0,{visible:false}),move(when('every',.59),[1.81,1.17,8.53]),move(when('every',1.05),[2.01,.07,8.77],{ease:'in'})],
    dropC:[place(0,[1.69,1.16,8.54],0,{visible:false}),move(when('every',1.75),[1.69,1.16,8.54]),move(when('every',2.20),[1.74,.06,9.03],{ease:'in'})],
    scattered:[
      place(0,[1.73,.014,8.79],0,{visible:false}),place(time.every,[1.73,.014,8.79],0,{set:{count:0},dur:.001}),
      state(when('every',.88),{count:5},.22),state(when('every',2.18),{count:12},.22),hide(time.total),
    ],
    kitchenMail:[place(0,k(-.45,.782,.35),0,{set:{count:19},dur:.001})],
    calculator:[
      place(0,k(.29,.782,.14),.07,{visible:false}),
      place(time.total,k(.29,.782,.14),.07,{set:{feed:0,key:'none'},dur:.001}),
      press(.27,5),state(when('total',.34),{key:'none'}),
      press(.59,6),state(when('total',.66),{key:'none'}),
      press(1.02,15),state(when('total',1.10),{key:'none'}),
      state(when('total',1.06),{feed:1},.72),hide(time.dmv),
    ],
    dmvStack:[
      place(0,d(.17,.981,.29),-.12,{visible:false}),
      place(time.dmv,d(.17,.981,.29),-.12),
      move(when('dmv',.59),d(.12,.981,-.07)),
      move(when('dmv',1.43),d(.12,.981,-.07)),
      move(when('dmv',2.34),d(.60,1.01,-.14)),hide(time.keep),
    ],
    voidStamp:[
      attach(0,'stampStand','center',[0,0,0],{visible:false}),
      {t:time.dmv,visible:true},hide(time.keep),
    ],
    stampStand:[
      place(0,d(-.06,1.27,-.11),0,{visible:false}),
      move(time.dmv,d(-.06,1.27,-.11)),
      move(when('dmv',.68),d(.12,1.29,-.07)),
      move(when('dmv',1.13),d(.12,1.124,-.07),{ease:'in'}),
      move(when('dmv',1.40),d(.12,1.27,-.07),{ease:'out'}),
      move(when('dmv',1.80),d(-.15,.983,-.18)),
    ],
    stamped:[
      attach(0,'dmvStack','top',[0,0,0],{visible:false}),
      {t:when('dmv',1.13),visible:true},hide(time.keep),
    ],
    tray:[place(0,d(.60,.981,-.14),0)],
    sprinkler:[place(0,[1.12,0,5.9],-.8,{set:{on:0},dur:.001}),state(when('quiet',1.92),{on:1}),state(time.pay,{on:0})],
  },
  setup(world){
    // Attachment points with no visible mesh. Their ordinary tracks make the page and mail
    // motion independent of the order in which the player previews, seeks or exports frames.
    const empty=()=>world.props.notice.root.clone(false);
    const anchors={};
    for(const id of ['pageStand','payPhoneStand','stampStand','dropA','dropB','dropC']){
      const root=empty();world.scene.add(root);
      anchors[id]={root,sockets:{center:[0,0,0]},skipCheck:true};
    }
    world.props={...anchors,...world.props};
  },
  camera:[
    shot('pick',view([2.31,1.32,2.41],[1.55,1.10,.11],43),view([2.24,1.29,2.64],[1.06,1.14,1.08],43),0,{dur:.83}),
    shot('pick',view([1.37,1.52,2.55],[1.10,1.20,1.38],54),view([.02,1.48,4.92],[-.07,1.18,4.13],58),.83,{dur:1.57,ease:'linear'}),
    shot('pick',view([1.62,1.26,6.34],[-.65,1.0,5.37],62),view([.05,1.03,5.69],[-1.49,.78,5.27],52),2.40,{dur:2.15}),
    shot('plate',view([-1.84,.46,5.44],bumper,68),view([-1.73,.45,5.58],bumper,57)),
    shot('joke',view([-.39,1.18,4.99],[-1.49,1.13,5.56],59),view([-.61,1.36,4.85],[-1.47,1.29,5.85],55),0,{dur:2.4}),
    shot('quiet',view([2.5,2.05,9.91],[-1.13,1.26,1.65],49)),
    shot('pay',view(b(25.65,1.65,7.37),'citation.center',49),view(b(25.16,1.65,7.25),'citation.center',42),0,{dur:1.26}),
    shot('pay',view(b(24.85,1.72,7.24),'payPhone.screen',28),view(b(24.78,1.68,7.20),'payPhone.screen',28),1.31),
    shot('link',view([PROCESSOR+.24,1.12,.13],'terminal.display',47),
      view([PROCESSOR+.014,1.06,.03],'terminal.display',45)),
    shot('mail',view([.12,1.47,9.53],[3.11,1.11,9.13],58),view([.30,1.39,9.56],[2.98,1.11,9.12],54),0,{dur:.48}),
    shot('mail',view([.49,1.25,9.73],[1.84,1.16,8.66],54),view([.66,1.22,9.58],[1.82,1.11,8.65],49),.48),
    shot('strangers',view([2.74,1.57,8.08],'firstNotice.center',32),view([2.54,1.57,8.09],'firstNotice.center',30)),
    shot('strangers',view([1.98,1.66,8.68],'jo.head',39),view([1.92,1.61,8.60],'jo.head',38),3.58),
    shot('why',view(b(-7.8,1.90,6.45),b(8.7,3.55,3.00),54),view(b(-7.2,1.87,6.32),b(8.4,3.43,3.12),54),0,{dur:2.35}),
    shot('why',view(b(2.56,1.02,3.98),b(7.86,.94,2.79),46),view(b(2.86,.98,3.68),b(7.3,.83,2.79),43),2.35),
    shot('blank',inPhoto),
    shot('null',inPhoto,view(k(.40,1.65,2.75),k(0,1.04,-.07),40),0,{dur:3.75,ease:'in'}),
    shot('every',view([.90,1.34,9.97],[1.75,.78,8.61],49),view([.86,1.28,9.87],[1.72,.66,8.63],49)),
    shot('total',view(k(.60,1.24,.63),'calculator',41),view(k(.49,1.15,.43),k(.28,.85,-.051),38),0,{dur:2.25}),
    shot('dmv',view(d(1.14,1.48,.69),d(.08,1.08,-.09),43),view(d(.95,1.42,.65),d(.25,1.06,-.08),42)),
    shot('keep',view([-2.03,.82,5.77],bumper,34),view([-1.98,.72,5.68],bumper,34)),
    shot('moral',view([1.43,1.57,1.52],[-1.61,.80,.24],60),view([1.32,1.52,1.72],[-1.6,.89,.24],57),0,{dur:1.27,follow:'camry',track:'z'}),
    shot('moral',view([3.70,1.63,3.40],[.63,.67,2.70],55),undefined,1.27,{follow:'finalCamry',track:'x'}),
    shot('moral',view(b(13.13,2.85,4.93),b(4.1,2.65,3.43),54),view(b(12.4,2.76,4.8),b(.70,2.55,3.60),51),2.85),
  ],
};
