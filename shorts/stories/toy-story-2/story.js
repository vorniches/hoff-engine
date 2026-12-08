/**
 * Short: Toy Story 2 deleted by one command and saved by a home copy (Pixar, Point Richmond, 1998).
 *
 * Places: the engineers' office (studio), the machine room, Galyn Susman's house (bungalow outside,
 * kitchen inside), the road back (boulevard), the studio's frontage on a commercial street (boulevard), and a
 * screening room (press-room) for the directors. The deletion is shown on the desk: the cowboy toy loses
 * its hat, its boots, then itself and the toys beside it; one terminal close-up shows the scene folders
 * going. Show, don't label: no words on screen except on the terminal.
 * Beat times live here; the voice-over is in script.json, the staging and fact notes in script.md.
 */
const PI=Math.PI;
const cuts=[
  ['hat',8.2],['vanish',7.0],['rmrf',7.6],['plug',5.6],['gone',7.6],['galyn',4.8],['home',8.6],
  ['wrap',8.4],['drive',5.2],['lot',6.2],['weekend',7.8],['redo',8.0],['end',4.4],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;

// Sets: office at the origin, machine room x = 100, kitchen x = 300, screening room x = 500; the
// outdoor sets are long (the bungalow street and the boulevard run for hundreds of metres), so they sit
// far apart: house x = 2000, road x = 4000, parking lot x = 6000.
const MR=100,KI=300,SC=500,HO=2000,RD=4000,LOT=6000;
const view=(p,l,fov=46)=>({p,l,fov});
const shot=(t,from,to=from,extra={})=>({t,from,to,...extra});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// ---- Screens: the terminal on Larry's desk lists the film's scene folders as they go.
const SEQ=['seq_01_intro','seq_04_yard','seq_07_airport','seq_09_tour','seq_12_gas','seq_15_toybarn'];
const listing=n=>({size:16,lines:[['% ls /toy2/shots'],...SEQ.slice(0,n).map(s=>[s])]});
const screens={work:listing(6),ls5:listing(4),ls3:listing(2),ls1:listing(1),ls0:{size:16,lines:[['% ls /toy2/shots'],['%']]},
  diff:{size:15,lines:[['% xdiff a/ c/'],['  27,114 same'],['   2,886 to check'],['%']]}};

// ---- Times of things that happen.
const HAT_GONE=at('hat',6.1);
const BOOTS=at('vanish',.6),COWBOY=at('vanish',1.9),PIG=at('vanish',2.9),DINO=at('vanish',3.6),SCREEN_CUT=at('vanish',4.4);
const LIFT=at('plug',.35),PLUG_CUT=at('plug',2.5),PULL=at('plug',4.0);
const INSERT=at('gone',4.2),RED=at('gone',5.7),EJECT=at('gone',6.4);
const WRAP0=at('wrap',.3),WRAP1=at('wrap',2.6),LIFT_BOX=at('wrap',3.25),HOUSE_CUT=at('wrap',5.2);
const BACK=[at('weekend',3.6),at('weekend',4.4),at('weekend',5.2)];
const SCREEN_OFF=at('redo',2.6),BIN_CUT=at('redo',4.3);
const HAT_ON=at('end',1.2);
const EAR_R=[2.61,0,-PI/2];

// Desk layout in the office (studio: desk top at y 0.74, centred z -1).
const DESK={crt:[-.1,-1.12],keys:[-.1,-.76],octane:[.6,-1.1],phone:[.64,-.72],cowboy:[-.62,-.86],pig:[-.43,-.97],dino:[-.8,-.97]};

// The parking lot: eight people round a sheet of plywood held at waist height.
const PLY=[LOT+38,1.05,-8.7];
const plyPeople=[[-.8,1],[0,1],[.8,1],[-.8,-1],[0,-1],[.8,-1],[-1,0],[1,0]].map(([u,s],i)=>i<6
  ?{p:[PLY[0]+u*1.22,PLY[2]+s*(.61+.22)],ry:s<0?0:PI,edge:`ply.edge${i}`}
  :{p:[PLY[0]+u*(1.22+.22),PLY[2]],ry:u<0?PI/2:-PI/2,edge:`ply.edge${i}`});
const crewLook=(seed,top,bottom,hair='short',build='regular',outfit='workshirt')=>({texturedSkin:true,appearance:{seed,build,outfit},hair,top,bottom});

// Light per set.
const OFFICE={light:{preset:'late-afternoon'}},NIGHT={light:{preset:'office-night'},exposure:1.05},MACHINE={light:{preset:'room-night'}},
  HOUSE={light:{preset:'late-afternoon'}},KITCHEN={light:{preset:'late-afternoon'}},ROAD={light:{preset:'midday'}},SCREEN={light:{preset:'office-night'},exposure:.8};
const looks=[
  {t:0,...OFFICE},{t:at('rmrf'),...MACHINE},{t:at('plug'),...OFFICE},{t:PLUG_CUT,...MACHINE},{t:at('galyn'),...OFFICE},
  {t:at('home'),...HOUSE},{t:at('home',3.6),...KITCHEN},{t:HOUSE_CUT,...HOUSE},{t:at('drive'),...ROAD},{t:at('lot'),...ROAD},
  {t:at('weekend'),...NIGHT},{t:at('redo'),...SCREEN},{t:BIN_CUT,...OFFICE},
];

export default {
  id:'toy-story-2',title:'Toy Story 2, deleted and saved',duration:clock,beats,
  sets:{
    office:{location:'studio',at:[0,0]},
    machine:{location:'machine-room',at:[MR,0]},
    kitchen:{location:'kitchen',at:[KI,0]},
    house:{location:'bungalow',at:[HO,0]},
    screening:{location:'press-room',at:[SC,0],options:{lectern:false}},
    road:{location:'boulevard',at:[RD,0]},
    lot:{location:'boulevard',at:[LOT,0]},
  },
  looks,
  cast:{
    // Larry Cutler at his workstation; Oren Jacob beside him.
    larry:{texturedSkin:true,appearance:{seed:'larry-td',build:'lean',face:'angular',outfit:'tee'},hair:'short',skin:'#ecc6a4',hairColor:'#4a3422',top:'#5a6a4a',bottom:'#3a4258'},
    oren:{texturedSkin:true,appearance:{seed:'oren-td',build:'regular',face:'round',outfit:'workshirt'},hair:'short',skin:'#e6bc98',hairColor:'#2a2018',top:'#4a5a7a',bottom:'#3a3a44'},
    // Galyn Susman, supervising technical director.
    galyn:{texturedSkin:true,appearance:{seed:'galyn-std',build:'lean',face:'tapered',outfit:'jacket'},hair:'ponytail',skin:'#e8c0a0',hairColor:'#6a4028',top:'#7a3a3a',bottom:'#2e2e3a',style:{shirt:'#e8e0d0'}},
    // The systems administrator in the machine room.
    admin:{texturedSkin:true,appearance:{seed:'sysadmin-98',build:'heavy',outfit:'tee'},hair:'buzz',skin:'#d9ae8c',hairColor:'#3a2a1a',top:'#2a2a30',bottom:'#4a4a52'},
    // Directors in the screening room.
    dirA:crewLook('director-a','#5a3a2a','#3a3a44','bald','heavy','workshirt'),
    dirB:crewLook('director-b','#3a4a5a','#2e2e36','short','lean','tee'),
    dirC:crewLook('director-c','#6a6a5a','#3a3a40','short','regular','jacket'),
    // The crew waiting in the parking lot.
    ...Object.fromEntries(['#7a4a3a','#3a5a7a','#6a6a4a','#4a4a5a','#8a6a4a','#3a6a5a','#5a3a5a','#4a6a4a'].map((top,i)=>[`crew${i}`,crewLook(`crew-${i}`,top,['#3a3a44','#4a4a52','#2e3a4e'][i%3],['short','ponytail','buzz','dreads','short','bald','ponytail','short'][i],['lean','regular','heavy'][i%3],['tee','workshirt','hoodie','tee','jacket','workshirt','tee','hoodie'][i])])),
  },
  // Order matters: supports come before what rests on them, holders before what they hold.
  props:{
    lamp:{kind:'deskLamp',options:{color:'#3a3c40'}},crt:{kind:'crt',options:{housing:'sparc',style:'green',screens}},keys:{kind:'keyboard',options:{model:'sparc'}},
    octane:{kind:'octane'},officeBox:{kind:'octane'},
    phone:{kind:'deskPhone',options:{color:'#cfc6b4'}},handset:{kind:'handset',options:{color:'#cfc6b4'}},cord:{kind:'cable',options:{radius:.0019,color:'#cfc6b4',sound:null,coil:{radius:.0052,pitch:.0065}}},
    cowboy:{kind:'toyCowboy'},hat:{kind:'toyHat'},pig:{kind:'piggyBank'},dino:{kind:'toyDino'},
    server:{kind:'fileServer'},strip:{kind:'powerStrip',options:{to:[-.35,.02,-.6]}},
    drive:{kind:'tapeDrive'},tape:{kind:'tapeCartridge'},
    keyring:{kind:'keyring'},homeCrt:{kind:'crt',options:{housing:'sparc',style:'green',screens:{idle:{size:16,lines:[['galyn% sync toy2'],['  pulling shots...']]}}}},
    volvo:{kind:'car',options:{model:'volvo240',color:'#ece8dc',plate:'2PXR198'}},
    camry:{kind:'car',options:{model:'camry',color:'#7a2a2a'}},civic:{kind:'car',options:{model:'civic',color:'#3a4a6a'}},
    ply:{kind:'plywood'},
    bagA:{kind:'sleepingBag',options:{color:'#3a5a8a'}},bagB:{kind:'sleepingBag',options:{color:'#8a3a2a'}},
    film:{kind:'glowCard',options:{width:2.8,height:1.5,pixels:128,drawFace:(ctx,face,w,h)=>{
      // The projected cut: soft fields of colour that change shot by shot; nothing of the film itself.
      if(face==='off'){ctx.fillStyle='#16161a';ctx.fillRect(0,0,w,h);return;} // projector off: the bare screen in the dark
      const k=Number(face)||0,c=[['#c89a5a','#5a7aa8'],['#7aa860','#d8c890'],['#a85a4a','#4a5a7a'],['#d8b070','#6a8ab8']][k%4];
      ctx.fillStyle=c[0];ctx.fillRect(0,0,w,h);ctx.fillStyle=c[1];ctx.fillRect(0,h*.55,w,h*.45);ctx.fillStyle='#00000055';ctx.fillRect(w*.3,h*.2,w*.25,h*.6);}}},
    stack:{kind:'paperStack',options:{height:.16}},stack2:{kind:'paperStack',options:{height:.12}},bin:{kind:'wasteBin'},
  },
  actions:{
    // ---- Office desk.
    crt:[{do:'place',p:DESK.crt,ry:0,set:{screen:'work',typed:999}},
      set(SCREEN_CUT+.4,{screen:'ls5'}),set(SCREEN_CUT+.9,{screen:'ls3'}),set(SCREEN_CUT+1.4,{screen:'ls1'}),set(SCREEN_CUT+1.9,{screen:'ls0'}),
      set(at('weekend'),{screen:'diff'}),set(at('redo'),{screen:'work'})],
    keys:[{do:'place',p:DESK.keys,ry:0}],
    // The desk lamp is on for the night shift.
    lamp:[{do:'place',p:[-.8,-1.3],ry:.5,set:{on:0}},set(at('weekend'),{on:1}),set(at('redo'),{on:0})],
    officeBox:[{do:'place',p:DESK.octane,ry:0,set:{on:1,busy:.4}},{at:at('weekend'),do:'hide'}],
    phone:[{do:'place',p:DESK.phone,ry:-.35}],
    handset:[{do:'attach',to:'phone',socket:'cradle',by:'grip'},
      {at:LIFT+.35,do:'attach',to:'oren',socket:'earR',by:'ear',rotation:EAR_R,orient:true,travel:.55,arc:.03},
      {at:at('gone'),do:'attach',to:'phone',socket:'cradle',by:'grip'}],
    cord:[{do:'set',state:{from:'handset.port',to:'phone.port',packet:0}}],
    cowboy:[{do:'place',p:DESK.cowboy,ry:.45,set:{gone:0,boots:0}},
      set(BOOTS,{boots:1},.45),set(COWBOY,{gone:1},.55),
      set(BACK[2],{gone:0,boots:0},.5)],
    hat:[{do:'attach',to:'cowboy',socket:'head',by:'seat'},set(HAT_GONE,{gone:1},.5),
      // end: the hat lies on the desk beside him; Larry puts it back on.
      {at:at('end'),do:'place',p:[-.44,-.78],ry:.6,set:{gone:0}},
      {at:HAT_ON,do:'attach',to:'cowboy',socket:'head',by:'seat',travel:.7,arc:.08}],
    pig:[{do:'place',p:DESK.pig,ry:.4,set:{gone:0}},set(PIG,{gone:1},.45),set(BACK[1],{gone:0},.5)],
    dino:[{do:'place',p:DESK.dino,ry:.9,set:{gone:0}},set(DINO,{gone:1},.45),set(BACK[0],{gone:0},.5)],
    larry:[{do:'place',seat:'studio.chair',pose:'sit'},{do:'type',on:'keys',blend:.001},
      {at:HAT_GONE+.25,do:'pose',pose:'sitLook',blend:.3},{at:HAT_GONE+.3,do:'look',at:'cowboy.head'},
      {at:at('rmrf'),do:'look',at:null},
      {at:at('weekend'),do:'type',on:'keys',blend:.001},
      {at:at('end'),do:'pose',pose:'sit',blend:.3},
      {at:HAT_ON-.6,do:'reach',R:'hat.grip',blend:.45},{at:HAT_ON+.75,do:'reach',blend:.4}],
    oren:[{do:'place',p:[.78,-.2],ry:PI+.35,pose:'stand'},
      {at:HAT_GONE+.2,do:'look',at:'cowboy.head'},
      // plug: he grabs the phone with his right hand.
      {at:at('plug'),do:'look',at:'phone.top'},
      {at:LIFT-.25,do:'reach',R:'handset.over',blend:.25},{at:LIFT,do:'reach',R:'handset.grip',blend:.25},
      {at:LIFT+.35,do:'pose',pose:'phone',reach:{R:'handset.grip'},blend:.55},{at:LIFT+.5,do:'look',at:null},
      // galyn: hung up, he turns to her.
      {at:at('galyn'),do:'place',p:[.78,-.2],ry:PI+.35,pose:'stand'},
      {at:at('galyn',2.3),do:'turn',ry:.25},
      // wrap: in Galyn's kitchen, at the table opposite her.
      {at:at('wrap'),do:'place',p:[KI+.45,1.0],ry:PI+.25,pose:'stand'},
      {at:WRAP0,do:'reach',L:'octane.gripL',blend:.35},
      {at:WRAP1,do:'walk',to:[KI+.08,.98],speed:.9},{at:LIFT_BOX-.05,do:'turn',ry:PI},
      {at:LIFT_BOX,do:'pickUp',item:'octane',hands:'both',dur:1.2,low:false},
      {at:LIFT_BOX+1.25,do:'walk',to:[KI+.22,1.3],pose:'carryWalk',endPose:'carry',speed:1.2},
      // In the driveway: down to the car.
      {at:HOUSE_CUT,do:'place',p:[HO+.9,1.8],ry:-.3},
      {at:HOUSE_CUT+.05,do:'walk',to:[HO+.5,5.2],pose:'carryWalk',endPose:'carry',speed:1.0},
      {at:at('drive'),do:'hide'},
      // weekend: night, standing behind Larry.
      {at:at('weekend'),do:'place',p:[.55,.05],ry:PI+.2,pose:'armsCrossed'},
      // redo: he tips the work into the bin.
      // He holds a stack of the old work out over the bin, lets it drop, and turns to the next one.
      {at:BIN_CUT,do:'place',p:[1.5,-.45],ry:PI/2,pose:'give'},
      {at:BIN_CUT+1.75,do:'pose',pose:'stand',blend:.45},
      {at:BIN_CUT+2.4,do:'turn',ry:PI-.2},{at:BIN_CUT+2.5,do:'look',at:'stack2.top'},
      {at:at('end'),do:'hide'}],
    // ---- Machine room.
    server:[{do:'place',p:[MR,-2.4],ry:0,set:{on:1,busy:.2}},set(at('rmrf'),{busy:1}),set(PULL+.15,{on:0})],
    strip:[{do:'place',p:[MR+.62,-1.75],ry:0,set:{pull:0}},set(PULL,{pull:1},.35)],
    admin:[{do:'place',p:[MR+2.1,-1.9],ry:PI/2,pose:'stand'},
      {at:PLUG_CUT+.1,do:'walk',to:[MR+.57,-1.53],speed:2.2},{at:PULL-.8,do:'turn',ry:PI-.25},
      {at:PULL-.75,do:'pose',pose:'crouch',blend:.35},
      {at:PULL-.5,do:'reach',R:'strip.plugNear',blend:.25},{at:PULL-.25,do:'reach',R:'strip.plug',blend:.2},
      {at:PULL+.6,do:'reach',blend:.4},
      // gone: from the dead server to the tape table, a tape in his right hand.
      {at:at('gone'),do:'place',p:[MR+.57,-1.53],ry:PI,pose:'stand'},
      {at:at('gone',.4),do:'walk',to:[MR-2.12,-.45],speed:1.4},
      {at:at('gone',.4)+2.85,do:'turn',ry:-PI/2},
      {at:INSERT-.6,do:'reach',R:'tape.grip',blend:.3},{at:INSERT+.6,do:'reach',blend:.35},
      {at:EJECT+.25,do:'reach',R:'tape.grip',blend:.3},
      {at:at('galyn'),do:'hide'}],
    drive:[{do:'place',p:[MR-2.6,-.25],ry:PI/2,set:{lamp:0}},set(INSERT+.7,{lamp:1}),set(RED,{lamp:2})],
    tape:[{do:'place',p:[MR-2.45,-.62],ry:PI/2},
      {at:INSERT,do:'attach',to:'drive',socket:'slot',by:'front',travel:.55,arc:.02},
      {at:EJECT,do:'attach',to:'drive',socket:'slotOut',by:'front',travel:.25}],
    // ---- Galyn walks into the office with her car keys.
    keyring:[{do:'attach',to:'galyn',socket:'handR',by:'grip',rotation:[-PI/2,0,0]}],
    galyn:[{do:'hide'},{at:at('galyn'),do:'place',p:[-.6,2.3],ry:PI,pose:'holdR'},
      {at:at('galyn',.1),do:'walk',to:[-.05,.55],pose:'holdRWalk',endPose:'holdR'},
      // wrap: at the kitchen table, the blanket goes round the machine.
      {at:at('wrap'),do:'place',p:[KI-.45,1.0],ry:PI-.25,pose:'stand'},
      {at:WRAP0,do:'reach',R:'octane.gripR',blend:.35},{at:WRAP1,do:'walk',to:[KI-.8,1.3],speed:.9},{at:WRAP1+.8,do:'turn',ry:PI-.6},
      {at:HOUSE_CUT,do:'place',p:[HO+.4,3.1],ry:-.2,pose:'stand'},
      {at:HOUSE_CUT+.2,do:'walk',to:[HO+.2,6.7],pose:'holdRWalk',endPose:'holdR',speed:1.1},
      {at:at('drive'),do:'hide'},
      {at:at('weekend'),do:'place',p:[-1.45,.25],ry:PI-.5,pose:'armsCrossed'},
      {at:at('redo'),do:'hide'}],
    // ---- Galyn's kitchen: her Octane keeps its copy.
    octane:[{do:'place',p:[KI,.5],ry:0,set:{on:1,busy:.5,wrap:0}},
      // From the wrap shot on it stands turned round, so it goes into Oren's arms as it lies.
      {at:at('wrap'),do:'place',p:[KI,.5],ry:PI},set(WRAP0,{wrap:1},WRAP1-WRAP0),
      // weekend: her machine stands on Larry's desk, unwrapped and busy.
      {at:at('weekend'),do:'place',p:DESK.octane,ry:0,set:{wrap:0,on:1,busy:1}}],
    homeCrt:[{do:'place',p:[KI-.5,.25],ry:.35,set:{screen:'idle',typed:999}}],
    // ---- The Volvo: in the driveway, on the road with its hazards on, into the lot.
    volvo:[{do:'place',p:[HO-1.35,6.2],ry:PI/2,set:{hazard:0}},
      {at:at('drive'),do:'drive',from:[RD-20,2.1],to:[RD+60,2.1],dur:5.18},
      {at:at('lot'),do:'drive',from:[LOT+73,-5.4],to:[LOT+42,-5.4],ry:PI,dur:4.2,ease:'out'},
      {at:at('weekend'),do:'hide'}],
    camry:[{do:'hide'},{at:at('drive'),do:'drive',from:[RD-40,2.1],to:[RD+30,2.1],dur:5.18}],
    civic:[{do:'hide'},{at:at('drive'),do:'drive',from:[RD+120,-2.1],to:[RD-40,-2.1],ry:PI,dur:5.18}],
    // ---- The lot: eight people hold the plywood, waiting.
    ply:[{do:'place',p:PLY,ry:0}],
    // ---- Night in the office.
    bagA:[{do:'place',p:[-1.7,1.3],ry:.25,set:{open:1}}],bagB:[{do:'place',p:[2.2,1.2],ry:-.4,set:{open:0}}],
    // ---- The screening room and the bin.
    film:[{do:'place',p:[SC,1.8,-2.85],ry:0,set:{face:0,on:1}},...[1,2,3].map(k=>set(at('redo',k*.75),{face:k})),set(SCREEN_OFF,{face:'off'})],
    dirA:[{do:'place',seat:'press.s1',pose:'sit'},{at:SCREEN_OFF+.5,do:'pose',pose:'sitShrug',blend:.45}],
    dirB:[{do:'place',seat:'press.s2',pose:'sit'},{at:SCREEN_OFF+.3,do:'pose',pose:'sitFacepalm',blend:.4}],
    dirC:[{do:'place',seat:'press.s5',pose:'sitThink'}],
    stack:[{do:'place',p:[1.22,-.9],ry:.1},{at:BIN_CUT,do:'attach',to:'oren',socket:'handR',by:'top',rotation:[0,0,0]},
      {at:BIN_CUT+1.6,do:'attach',to:'bin',socket:'inside',travel:.35,arc:0}],
    stack2:[{do:'place',p:[1.45,-.92],ry:-.1}],
    bin:[{do:'place',p:[1.98,-.45],ry:0}],
    ...Object.fromEntries(plyPeople.map((c,i)=>[`crew${i}`,[{do:'place',p:c.p,ry:c.ry,pose:'give'},{do:'pose',pose:'give',reach:{L:c.edge+'L',R:c.edge+'R'},blend:.001}]])),
  },
  tracks:{
    // Hazards on from the road to the lot; the wheels turn with the distance driven (actions run in
    // sequence, so these state keys ride alongside the drives here).
    volvo:[{t:at('drive')-.01,set:{hazard:1,distance:0}},{t:at('drive'),set:{distance:80},dur:5.2},
      {t:at('lot'),set:{distance:111},dur:4.2}],
    // Carrying the wrapped machine, Oren's hands stay under the blanket while he walks.
    oren:[{t:LIFT_BOX+1.31,reach:{L:'octane.gripL',R:'octane.gripR'},reachBlend:.2},{t:HOUSE_CUT+.06,reach:{L:'octane.gripL',R:'octane.gripR'},reachBlend:.001},{t:at('drive'),reach:null,reachBlend:.001}],
  },
  ambience:{
    office:{beds:[{sound:'amb-office-hall',gain:.35},{sound:'amb-workstation-fans',gain:.3}],extras:[]},
    machine:{beds:[{sound:'amb-campus-hvac',gain:.55},{sound:'pc-fan-drives',gain:.4}],extras:[]},
    kitchen:{beds:[{sound:'amb-kitchen-fridge',gain:.35}],extras:[]},
    house:{beds:[{sound:'amb-residential-weekend',gain:.4},{sound:'amb-birds',gain:.2}],extras:[]},
    road:{beds:[{sound:'amb-boulevard',gain:.45}],extras:[]},
    lot:{beds:[{sound:'amb-traffic',gain:.25},{sound:'amb-birds',gain:.15}],extras:[]},
    screening:{beds:[{sound:'amb-empty-hall',gain:.35}],extras:[]},
  },
  sounds:[
    // hat: the hat blinks out.
    {t:HAT_GONE,sound:'glitch-transition',at:'cowboy',gain:.45},
    // vanish: boots, the cowboy, the pig, the dinosaur; the folders on the screen.
    {t:BOOTS,sound:'glitch-whoosh',at:'cowboy',gain:.35},{t:COWBOY,sound:'glitch-transition',at:'cowboy',gain:.5},
    {t:PIG,sound:'glitch-whoosh',at:'pig',gain:.4},{t:DINO,sound:'glitch-whoosh',at:'dino',gain:.4},
    {t:SCREEN_CUT-.1,sound:'whoosh-cut',gain:.3},...[.4,.9,1.4,1.9].map(dt=>({t:SCREEN_CUT+dt,sound:'value-tick',gain:.45})),
    // rmrf: the machine room, disks grinding.
    {t:at('rmrf')-.15,sound:'whoosh-dry',gain:.35},{t:at('rmrf',.2),sound:'hdd-busy',at:'server',gain:.7},{t:at('rmrf',3.6),sound:'hdd-busy',at:'server',gain:.7},
    {t:at('rmrf',1),sound:'riser-dread',gain:.3},
    // plug: the handset, then the plug coming out and everything spinning down.
    {t:LIFT-.05,sound:'handset-pickup',at:'phone',gain:.7},{t:PLUG_CUT-.1,sound:'whoosh-cut',gain:.35},
    {t:PULL,sound:'breaker-off',at:'strip',gain:.7},{t:PULL+.1,sound:'screen-off',at:'server',gain:.5},{t:PULL+.2,sound:'drop-dead',gain:.45},
    // gone: footsteps on the raised floor come from the walk; the tape goes in, the drive fails.
    {t:INSERT+.4,sound:'floppy-seek',at:'drive',gain:.6},{t:RED,sound:'cell-alarm',at:'drive',gain:.35},{t:RED+.1,sound:'sub-drop',gain:.4},{t:EJECT,sound:'button-chunky',at:'drive',gain:.5},
    // galyn: back in the office; she walks in jingling her keys.
    {t:at('galyn')-.1,sound:'handset-hangup',at:'phone',gain:.45},{t:at('galyn',1.0),sound:'keys-jingle',at:'galyn',gain:.5},{t:at('galyn',2.4),sound:'hit-bright',gain:.25},
    // home: the house, then her machine humming in the kitchen.
    {t:at('home')-.12,sound:'whoosh-cut',gain:.3},{t:at('home',3.6),sound:'pc-idle',at:'octane',gain:.45},{t:at('home',4.2),sound:'hdd-busy',at:'octane',gain:.35},
    // wrap: the blanket, the lift, out to the car.
    {t:WRAP0+.1,sound:'cloth-wipe',at:'octane',gain:.6},{t:WRAP0+1.2,sound:'cloth-wipe',at:'octane',gain:.5},{t:LIFT_BOX+.6,sound:'box-table',at:'octane',gain:.4},
    {t:HOUSE_CUT-.1,sound:'screen-door',gain:.4},
    // drive: the Volvo creeps; everything passes it.
    {t:at('drive')-.1,sound:'whoosh-cut',gain:.3},{t:at('drive',.1),sound:'car-start-drive',at:'volvo',gain:.4},
    // lot: in through the gate.
    {t:at('lot',.2),sound:'car-arrive',at:'volvo',gain:.6},
    // The hazard relay clicks with the flashers, on the road and into the lot.
    ...Array.from({length:Math.floor((at('weekend')-at('drive'))/.714)},(_,k)=>({t:at('drive')+k*.714,sound:'signal-relay',at:'volvo',gain:.18})),
    // weekend: night typing comes from the keys; the toys blink back.
    ...BACK.map((t,i)=>({t,sound:'progress-blip',at:['dino','pig','cowboy'][i],gain:.45})),
    // redo: the projector runs, stops; the work goes into the bin.
    {t:at('redo'),sound:'copier-run',at:'film',gain:.2},{t:SCREEN_OFF,sound:'light-switch',gain:.5},{t:BIN_CUT-.1,sound:'whoosh-cut',gain:.3},
    {t:BIN_CUT+1.8,sound:'paper-stack-fall',at:'bin',gain:.75},
    // end: the hat goes back on.
    {t:HAT_ON+.7,sound:'thumbtack',at:'cowboy',gain:.5},{t:HAT_ON+.8,sound:'chime',gain:.3},
  ],
  camera:[
    // hat: the two engineers at the desk, then in on the cowboy as his hat blinks out.
    shot(at('hat'),view([-1.9,1.45,.35],[-.2,.95,-.9],50),view([-1.7,1.4,.15],[-.3,.95,-.9],46)),
    shot(at('hat',4.6),view([-.98,1.04,-.22],[-.6,.96,-.88],34),view([-.9,1.02,-.32],[-.62,.96,-.88],30)),
    // vanish: the toys go one by one; then the terminal.
    shot(at('vanish'),view([-.62,1.04,-.1],[-.62,.86,-.95],42),view([-.62,1.02,-.18],[-.62,.86,-.95],40)),
    shot(SCREEN_CUT,view([-.08,1.08,-.52],'crt.display',40),view([-.09,1.07,-.58],'crt.display',38)),
    // rmrf: along the racks to the server, its lamps racing.
    shot(at('rmrf'),view([MR+2.6,1.5,1.8],[MR+.2,1.0,-2.4],50),view([MR+1.2,1.25,-.6],[MR,1.0,-2.4],44)),
    // plug: Oren grabs the phone; the admin pulls the plug.
    shot(at('plug'),view([1.6,1.45,-1.85],[.7,1.15,-.3],48),view([1.5,1.45,-1.8],[.75,1.25,-.25],44)),
    shot(PLUG_CUT,view([MR-1.8,1.35,.6],[MR+.6,.45,-1.6],48),view([MR-1.6,1.2,.35],[MR+.6,.35,-1.65],46)),
    // gone: the dead room, then the tape drive.
    shot(at('gone'),view([MR+1.8,1.6,1.6],[MR-.8,.9,-1.2],52),view([MR+1.6,1.55,1.4],[MR-1.2,.9,-.8],50)),
    shot(at('gone',3.4),view([MR-1.9,1.35,1.5],[MR-2.5,.9,-.4],44),view([MR-1.95,1.32,1.35],[MR-2.5,.9,-.35],40)),
    // galyn: she walks in with her keys.
    shot(at('galyn'),view([1.75,1.5,-1.75],[-.25,1.1,1.0],50),view([1.65,1.48,-1.65],[-.1,1.1,.6],46)),
    // home: her house in the late sun, the Volvo in the drive; the machine on the kitchen table.
    shot(at('home'),view([HO+5,1.6,12],[HO-.4,1.4,2.5],48),view([HO+4.4,1.6,11.2],[HO-.4,1.4,2.5],46)),
    shot(at('home',3.6),view([KI+1.1,1.45,2.4],[KI-.1,.95,.3],48),view([KI+.8,1.35,1.95],[KI-.1,.95,.35],44)),
    // wrap: the blanket goes round it; out to the car.
    shot(at('wrap'),view([KI+1.3,1.6,-1.6],[KI,1.0,.7],54),view([KI+1.5,1.6,-1.5],[KI+.6,1.05,1.0],54)),
    shot(HOUSE_CUT,view([HO+3.8,1.5,9.6],[HO-.2,1.0,3.6],48),view([HO+3.4,1.5,9.8],[HO-.3,1.0,4.8],46)),
    // drive: tracking alongside the Volvo as traffic passes.
    shot(at('drive'),view([RD+18,1.3,-5.2],'volvo',40),view([RD+18,1.3,-5.2],'volvo',40)),
    // lot: the crew with the plywood, the Volvo rolling in.
    shot(at('lot'),view([LOT+39.6,1.8,4.2],[LOT+39.4,.9,-7.0],52),view([LOT+39.6,1.75,3.4],[LOT+39.4,.9,-7.0],50)),
    // weekend: the office at night, sleeping bags; the toys come back.
    shot(at('weekend'),view([-2.3,1.7,2.1],[.1,.8,-.7],52),view([-2.1,1.6,1.8],[.05,.85,-.8],50)),
    shot(at('weekend',3.2),view([-.62,1.04,-.1],[-.62,.86,-.95],42),view([-.62,1.02,-.18],[-.62,.86,-.95],40)),
    // redo: the directors in front of the screen; the work into the bin.
    shot(at('redo'),view([SC+.6,1.55,2.7],[SC-.1,1.35,-2.5],52),view([SC+.5,1.5,2.5],[SC-.1,1.35,-2.5],50)),
    shot(BIN_CUT,view([3.3,1.75,1.7],[1.7,.75,-.55],52),view([3.2,1.7,1.55],[1.7,.72,-.55],50)),
    // end: Larry's hand puts the hat back on.
    shot(at('end'),view([-.82,1.0,-.35],[-.55,.92,-.86],34),view([-.78,1.0,-.38],[-.57,.95,-.86],30)),
  ],
};
