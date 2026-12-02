/**
 * Short: the Nokia 1100 from Bochum (2009). International scammers hunt for 1100s made at the Bochum
 * factory, believing their firmware can be rewritten to receive other people's bank codes; investigators
 * in Amsterdam make it work exactly once; the factory had closed a year earlier.
 *
 * Sets: the back room of the deal (night), the Bochum assembly hall (2003, and empty in 2008), the front
 * of the works (dusk), a phone shop (2003), a Dutch detectives' office, the investigator's canal-house
 * office in Amsterdam, a flat in Germany (evening). Staging rule: show, don't label; words on screen only
 * on screens, labels, signs and stencils that exist in the world.
 * Beat times live here; the voice-over is in script.json, staging and facts in script.md.
 */
const PI=Math.PI;
// Beat lengths in seconds, estimated from the script; the player fits them to the recorded voice.
const cuts=[
  ['scammers',3.9],['factory',2.8],['legend',3.4],['overprice',2.4],['price',1.9],
  ['climb',4.0],['ask',3.6],['gangs',2.9],['convinced',4.0],
  ['banks',2.6],['code',3.4],['logins',3.0],['stuck',2.1],
  ['rumour',3.0],['number',2.2],['pocket',3.2],
  ['denial',2.3],['doubt',3.8],['month',3.8],['rewrite',2.6],['catch',2.1],['once',2.6],
  ['gone',2.5],['closed',3.0],['romania',2.4],['keep',2.8],['end',3.9],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const at=(id,dt=0)=>time[id]+dt;
const view=(p,l,fov=40)=>({p,l,fov});
const shot=(id,from,to=from,dt=0,extra={})=>({t:at(id,dt),from,to,...extra});

// ---- Sets, 100 m apart.
const SETS={deal:0,factory:100,front:200,shop:300,police:400,canal:500,flat:600};
const P2=(set,x,z)=>[SETS[set]+x,z];
const P3=(set,x,y,z)=>[SETS[set]+x,y,z];
const LOOK={
  deal:{light:{preset:'room-night'}},factory:{light:{preset:'office-morning'}},empty:{light:{preset:'office-night'}},
  front:{light:{preset:'california-sunset'}},shop:{light:{preset:'midday'}},police:{light:{preset:'office-morning'}},
  canal:{light:{preset:'office-morning'}},flat:{light:{preset:'room-night'}},
};
const LINE_CUT=at('factory',1.55);
const where=[
  ['scammers','deal'],['factory','factory',1.55],['legend','shop'],['overprice','deal'],
  ['climb','police'],['ask','canal'],['gangs','deal'],['banks','flat'],['logins','deal'],
  ['rumour','deal'],['number','flat'],['pocket','deal'],['denial','canal'],['doubt','deal'],['month','canal'],
  ['gone','empty'],['closed','front'],['romania','empty'],['keep','deal'],
];
const looks=where.map(([id,set,dt=0])=>({t:at(id,dt),...LOOK[set]}));

// ---- Keyframe helpers (low-level tracks).
const key=(t,extra)=>({t,...extra});
const place=(t,p,ry=0,extra={})=>({t,p,ry,face:false,cut:true,release:true,visible:true,...extra});
// Which way each seat faces (the anchors' headings).
const SEAT_RY={'back.north':0,'back.south':PI,'back.west':PI/2,'back.east':-PI/2,'police.chair':PI,'canal.chair':PI,'canal.benchA':PI/2,'canal.benchB':PI/2,'flat.chair':PI,
  'factory.n0':0,'factory.n1':0,'factory.n2':0,'factory.n3':0,'factory.s0':PI,'factory.s1':PI,'factory.s2':PI,'factory.s3':PI};
const seat=(t,anchor,pose='sit',extra={})=>({t,seat:anchor,ry:SEAT_RY[anchor],pose,blend:.001,cut:true,visible:true,reach:null,reachBlend:.001,...extra});
const hide=t=>({t,visible:false});
const state=(t,set,dur=.001)=>({t,set,dur});
const pose=(t,name,reach,blend=.3)=>({t,pose:name,blend,...(reach!==undefined?{reach,reachBlend:blend}:{})});
const reach=(t,r,blend=.3)=>({t,reach:r,reachBlend:blend});
const attach=(t,to,socket,rotation=[0,0,0],o={})=>({t,attach:{to,socket,rotation,by:o.by,orient:o.orient},visible:true,...(o.travel?{travel:o.travel,travelArc:o.arc??.03}:{}),...(o.cut?{cut:true}:{})});
const move=(t,p,extra={})=>({t,p,ease:'inOut',face:false,...extra});
const walk=(t,p,extra={})=>({t,p,ease:'linear',planted:true,...extra});

// ---- Screens (words that exist in the world).
const font=(ctx,size,bold)=>{ctx.font=`${bold?'bold ':''}${size}px Arial, sans-serif`;};
const lines=(ctx,x,y,step,widths,color='#9aa0a8',h=7)=>{ctx.fillStyle=color;widths.forEach((w,i)=>ctx.fillRect(x,y+i*step,w,h));};
/** A German online bank of 2009: a dark blue bar, a form. */
function bankPage(ctx,w,h,title){ctx.fillStyle='#f4f5f7';ctx.fillRect(0,0,w,h);ctx.fillStyle='#14306a';ctx.fillRect(0,0,w,40);ctx.fillStyle='#f2c200';ctx.fillRect(0,40,w,4);
  ctx.fillStyle='#fff';font(ctx,20,true);ctx.fillText('Online-Banking',14,28);ctx.fillStyle='#14306a';font(ctx,19,true);ctx.fillText(title,14,76);}
const field=(ctx,x,y,label,value,w=190)=>{ctx.fillStyle='#4a4e56';font(ctx,14);ctx.fillText(label,x,y);ctx.fillStyle='#fff';ctx.fillRect(x+96,y-16,w,22);ctx.strokeStyle='#8a90a0';ctx.lineWidth=1.5;ctx.strokeRect(x+96,y-16,w,22);ctx.fillStyle='#1a1c20';font(ctx,14,true);ctx.fillText(value,x+102,y);};
function drawGangLaptop(ctx,key,typed,w,h){
  if(key==='login'){bankPage(ctx,w,h,'Anmelden');field(ctx,20,122,'Konto','4471903856');field(ctx,20,156,'PIN','•••••');ctx.fillStyle='#14306a';ctx.fillRect(116,176,100,26);ctx.fillStyle='#fff';font(ctx,14,true);ctx.fillText('Anmelden',130,194);return;}
  if(key==='logins'){ctx.fillStyle='#101418';ctx.fillRect(0,0,w,h);ctx.fillStyle='#7ee787';font(ctx,15,true);ctx.fillText('konten.txt',12,22);ctx.font='bold 14px "Courier New", monospace';
    const rows=['4471903856  PIN 31415','2209547731  PIN 88120','5318026649  PIN 40961','7104338912  PIN 27733','1186640275  PIN 59018','6620194437  PIN 11406','3057712980  PIN 74251','9941205583  PIN 63390','2765031148  PIN 05862'];
    const off=Math.floor((typed||0))%rows.length;rows.forEach((r,i)=>{ctx.fillStyle=i===2?'#ffd75e':'#c9d1d9';ctx.fillText(rows[(i+off)%rows.length],14,48+i*22);});return;}
  if(key.startsWith('mtan')){bankPage(ctx,w,h,'Überweisung');field(ctx,20,118,'Betrag','4.950,00 EUR');field(ctx,20,150,'An','RO49 AAAA 1B31');
    ctx.fillStyle='#b01818';font(ctx,14,true);ctx.fillText('Bitte mTAN eingeben',20,188);field(ctx,20,218,'mTAN','',110);
    if(key==='mtan')ctx.fillStyle='#1a1c20',ctx.fillRect(122,204,2,16);return;}
  ctx.fillStyle='#14306a';ctx.fillRect(0,0,w,h);
}
function drawFlatLaptop(ctx,key,typed,w,h){
  if(key==='transfer'){bankPage(ctx,w,h,'Überweisung');field(ctx,20,118,'An','Stadtwerke');field(ctx,20,150,'Betrag','86,40 EUR');ctx.fillStyle='#14306a';ctx.fillRect(116,174,100,26);ctx.fillStyle='#fff';font(ctx,14,true);ctx.fillText('Weiter',140,192);return;}
  if(key==='sent'||key==='typed'){bankPage(ctx,w,h,'Überweisung');field(ctx,20,118,'An','Stadtwerke');field(ctx,20,150,'Betrag','86,40 EUR');
    ctx.fillStyle='#14306a';font(ctx,13,true);ctx.fillText('mTAN wurde per SMS gesendet',20,186);field(ctx,20,216,'mTAN',key==='typed'?'482916':'',110);return;}
  if(key==='done'){bankPage(ctx,w,h,'Überweisung');ctx.fillStyle='#1e7a32';font(ctx,22,true);ctx.fillText('✓ Ausgeführt',20,140);lines(ctx,20,170,18,[220,180,200]);return;}
  ctx.fillStyle='#14306a';ctx.fillRect(0,0,w,h);
}
function drawInvLaptop(ctx,key,typed,w,h){
  if(key==='email'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e4e8ee';ctx.fillRect(0,0,w,34);ctx.fillStyle='#2a2e36';font(ctx,13,true);ctx.fillText('From: Nokia Press Office',12,22);
    font(ctx,13);ctx.fillStyle='#5a606a';ctx.fillText('Subject: RE: Nokia 1100',12,54);ctx.fillStyle='#1a1c20';font(ctx,16,true);
    ['We have not identified','any phone software','problem that would allow','alleged use cases.'].forEach((l,i)=>ctx.fillText(l,12,94+i*24));lines(ctx,12,200,16,[300,250,280]);return;}
  ctx.fillStyle='#f0f0f0';ctx.fillRect(0,0,w,h);
}
function drawBenchLaptop(ctx,key,typed,w,h){
  ctx.fillStyle='#0c1014';ctx.fillRect(0,0,w,h);ctx.font='bold 15px "Courier New", monospace';
  const term=(rows,pct)=>{rows.forEach(([t,c],i)=>{ctx.fillStyle=c??'#c9d1d9';ctx.fillText(t,12,26+i*22);});if(pct!==undefined){ctx.strokeStyle='#7ee787';ctx.lineWidth=2;ctx.strokeRect(12,190,w-24,18);ctx.fillStyle='#7ee787';ctx.fillRect(14,192,(w-28)*pct,14);}};
  if(key==='flash')term([['> rh18_tool.exe'],['decrypt fw ... ok','#7ee787'],['IMEI 350876004162713'],['writing flash'],],Math.min(1,typed/100));
  else if(key==='sim')term([['> simclone'],['IMSI 262019187703354'],['Ki ........ ok','#7ee787'],['writing card'],],Math.min(1,typed/100));
  else if(key==='wait')term([['> wait mTAN'],['listening ...','#ffd75e']]);
  else if(key==='got')term([['> wait mTAN'],['listening ...'],['SMS IN: mTAN 482916','#7ee787']]);
  else if(key==='again')term([['> wait mTAN'],['listening ...'],['listening ...'],['no SMS','#ff6a5a']]);
}
function drawListing(ctx,key,w,h){
  // A Dutch classifieds site: the same phone, listed again and again.
  ctx.fillStyle='#f6f4ee';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e8a020';ctx.fillRect(0,0,w,46);ctx.fillStyle='#fff';font(ctx,24,true);ctx.fillText('Marktplaats',16,32);
  ctx.fillStyle='#2a2e36';font(ctx,22,true);ctx.fillText('Nokia 1100 – Made in Bochum',16,92);
  ctx.fillStyle='#c0c4c8';ctx.fillRect(16,112,150,190);ctx.fillStyle='#3a4252';ctx.fillRect(66,140,50,130);ctx.fillStyle='#a8c070';ctx.fillRect(74,152,34,26);
  const price={p5:'€ 5.000',p7:'€ 7.500',p10:'€ 10.000'}[key]??'';
  ctx.fillStyle='#1a1c20';font(ctx,40,true);ctx.fillText(price,190,170);font(ctx,16);ctx.fillStyle='#5a606a';ctx.fillText('Gebruikt',190,204);ctx.fillText('Ophalen',190,228);
  lines(ctx,190,250,20,[220,180,200],'#b0b4b8');
}

// ---- Times.
const T={
  slide:[at('scammers',.35),at('scammers',1.35)],pin:at('scammers',1.45),pull:[at('scammers',1.7),at('scammers',2.6)],
  cover:at('scammers',3.15),battery:at('factory',.35),
  count0:at('overprice',.2),count1:at('price',1.6),
  copLift:at('climb',2.9),invLift:at('ask',1.5),
  hold:at('convinced',.4),flatCode:at('code',.45),flatType:at('code',1.5),flatDone:at('code',2.8),
  rumour:at('rumour',.4),buzz:at('pocket',.35),
  ear:at('doubt',1.7),simIn:at('rewrite',.5),catch:at('catch',.25),again:at('once',.3),signOff:at('closed',1.1),
};
const EAR_R=[-1.45,0,PI/2];
// Notes counted in swings: the right hand goes from the wad to the pile and back.
const SWINGS=10,swingT=i=>T.count0+i*(T.count1-T.count0)/SWINGS;

const deal=(x,z)=>P2('deal',x,z),deal3=(x,y,z)=>P3('deal',x,y,z);
const actor=(seed,look)=>({texturedSkin:true,appearance:{seed,...look.appearance},...look.rest});
const cast={
  // The back room.
  buyer:{texturedSkin:true,appearance:{seed:'buyer-1100',build:'regular',face:'angular',outfit:'hoodie'},hair:'buzz',skin:'#e2b896',hairColor:'#2a2420',top:'#3a3e46',bottom:'#2a2c34'},
  seller:{texturedSkin:true,appearance:{seed:'seller-1100',build:'regular',face:'lined',outfit:'jacket'},hair:'short',skin:'#d8a882',hairColor:'#1a1614',top:'#3a2a20',bottom:'#22242a',style:{shirt:'#2a2a2e'}},
  gang2:{texturedSkin:true,appearance:{seed:'gang2-1100',build:'regular',face:'tapered',outfit:'tee'},hair:'short',skin:'#c89a74',hairColor:'#1a1210',top:'#5a1e22',bottom:'#2a2c34'},
  gang3:{texturedSkin:true,appearance:{seed:'gang3-1100',build:'lean',face:'angular',outfit:'workshirt'},hair:'bald',skin:'#e8c4a4',hairColor:'#6a5a4a',top:'#2e3a2e',bottom:'#24262c'},
  // The Bochum line, 2003.
  w1:{texturedSkin:true,appearance:{seed:'w1-bochum',build:'regular',outfit:'workshirt'},hair:'short',skin:'#ecc6a4',hairColor:'#8a6a4a',top:'#8ab0d0',bottom:'#3a4a6a'},
  w2:{texturedSkin:true,appearance:{seed:'w2-bochum',build:'lean',outfit:'workshirt'},hair:'ponytail',skin:'#f0ccac',hairColor:'#c09060',top:'#8ab0d0',bottom:'#3a4a6a'},
  w3:{texturedSkin:true,appearance:{seed:'w3-bochum',build:'regular',outfit:'workshirt'},hair:'buzz',skin:'#e0b48e',hairColor:'#3a2a1e',top:'#8ab0d0',bottom:'#3a4a6a'},
  w4:{texturedSkin:true,appearance:{seed:'w4-bochum',build:'lean',outfit:'workshirt'},hair:'short',skin:'#ecc6a4',hairColor:'#5a3a22',top:'#8ab0d0',bottom:'#3a4a6a'},
  mover:{texturedSkin:true,appearance:{seed:'mover-bochum',build:'regular',outfit:'workshirt'},hair:'short',skin:'#e4bc98',hairColor:'#4a3a2a',top:'#2a3a5a',bottom:'#2a2e36'},
  // The phone shop.
  clerk:{texturedSkin:true,appearance:{seed:'clerk-shop',build:'lean',outfit:'workshirt'},hair:'short',skin:'#ecc6a4',hairColor:'#6a4a2a',top:'#e8ecf2',bottom:'#2a2e3a',style:{tie:'#2f5aa0'}},
  c1:{texturedSkin:true,appearance:{seed:'cust1',build:'regular',outfit:'jacket'},hair:'short',skin:'#d8a882',hairColor:'#2a2018',top:'#4a5a3a',bottom:'#3a3a44'},
  c2:{texturedSkin:true,appearance:{seed:'cust2',build:'lean',outfit:'tee'},hair:'ponytail',skin:'#f0ccac',hairColor:'#8a5a2a',top:'#c84a4a',bottom:'#3a4a6a'},
  c3:{texturedSkin:true,appearance:{seed:'cust3',build:'regular',outfit:'hoodie'},hair:'dreads',skin:'#8a5a3a',hairColor:'#1a1210',top:'#e0c040',bottom:'#2a2c34'},
  // The detective, the investigators, the account holder.
  cop:{texturedSkin:true,appearance:{seed:'cop-nl',build:'regular',face:'lined',outfit:'workshirt'},hair:'short',skin:'#ecc0a0',hairColor:'#8a7a6a',top:'#b8c8dc',bottom:'#2a2e3a'},
  invA:{texturedSkin:true,appearance:{seed:'engelsman',build:'regular',face:'lined',outfit:'jacket'},hair:'short',skin:'#ecc6a4',hairColor:'#c8c0b4',top:'#4a4a52',bottom:'#2a2a30',style:{shirt:'#b8b8bc'}},
  invB:{texturedSkin:true,appearance:{seed:'becker',build:'lean',face:'angular',outfit:'tee'},hair:'short',skin:'#e8c4a4',hairColor:'#3a2a20',top:'#2a3040',bottom:'#2a2e36'},
  holder:{texturedSkin:true,appearance:{seed:'holder-de',build:'lean',face:'tapered',outfit:'workshirt'},hair:'ponytail',skin:'#f0ccac',hairColor:'#7a4a2a',top:'#8a6a9a',bottom:'#3a3a44'},
};
const everyone=Object.keys(cast);
// Who is on screen in which beats; everybody else is hidden.
const LINE_PHONES=['l0','l1','l2','l3','l4','l5'];

const props={
  // Deal room.
  env:{kind:'paddedEnvelope'},
  phone:{kind:'candyPhone',options:{color:'#2f3747'}},cover:{kind:'phoneCover',options:{color:'#2f3747'}},battery:{kind:'phoneBattery'},
  pile:{kind:'cashPile',options:{notes:50}},wad:{kind:'cashWad',options:{notes:50}},
  gangLaptop:{kind:'laptop',options:{photoCase:true,drawScreen:drawGangLaptop}},
  // Factory.
  belt:{kind:'conveyor',options:{length:9,width:.4}},lights:{kind:'lightRows'},
  ...Object.fromEntries(LINE_PHONES.map(id=>[id,{kind:'candyPhone',options:{color:'#2f3747'}}])),
  jack:{kind:'palletJack'},crate:{kind:'crate'},
  sign:{kind:'roofSign'},
  // Shop.
  box1:{kind:'phoneBox'},box2:{kind:'phoneBox'},
  // Police.
  monitor:{kind:'lcdMonitor',options:{drawScreen:(ctx,name,w,h)=>drawListing(ctx,name,w,h)}},keys:{kind:'officeKeyboard'},
  copPhone:{kind:'candyPhone',options:{color:'#1e2a3a'}},
  // Canal office.
  invPhone:{kind:'candyPhone',options:{color:'#3a3a3e'}},invLaptop:{kind:'laptop',options:{photoCase:true,drawScreen:drawInvLaptop}},
  benchLaptop:{kind:'laptop',options:{photoCase:true,drawScreen:drawBenchLaptop}},
  labPhone:{kind:'candyPhone',options:{color:'#2f3747',clock:'14:12'}},flashCable:{kind:'cable',options:{radius:.0022,color:'#1a1a1e',sound:null}},
  reader:{kind:'simReader'},sim:{kind:'simCard'},readerCable:{kind:'cable',options:{radius:.0022,color:'#1a1a1e',sound:null}},
  // Flat.
  flatLaptop:{kind:'laptop',options:{photoCase:true,drawScreen:drawFlatLaptop}},holderPhone:{kind:'candyPhone',options:{color:'#5a2a2a',clock:'19:52'}},
};

// ---- Visibility windows per set.
const inDeal=[['scammers','price'],['gangs','stuck'],['rumour','rumour'],['pocket','pocket'],['doubt','doubt'],['keep','end']];

const tracks={
  // ---------------- Deal room ----------------
  seller:[
    seat(0,'back.south','sit'),reach(0,{R:'env.grip'},.001),
    reach(T.slide[1]+.15,null,.4),
    hide(at('climb')),
    seat(at('rumour'),'back.south','sit'),reach(T.rumour,{R:'phone.keys'},.35),reach(at('rumour',2.2),null,.4),
    hide(at('number')),
  ],
  buyer:[
    seat(0,'back.north','sit'),
    reach(T.pin-.25,{L:'env.pin'},.3),
    reach(T.cover-.35,{L:'env.pin',R:'cover.grip'},.3),
    reach(T.cover+.6,null,.35),reach(T.battery-.3,{R:'battery.grip'},.3),reach(T.battery+.6,null,.35),
    // Counting: the wad in the left hand, the right hand from the wad to the pile and back.
    seat(at('overprice'),'back.north','sit'),reach(at('overprice'),{L:'wad.grip'},.001),
    ...Array.from({length:SWINGS},(_,i)=>[reach(swingT(i),{L:'wad.grip',R:'wad.center'},.14),reach(swingT(i)+.16,{L:'wad.grip',R:'pile.hand'},.12)]).flat(),
    reach(T.count1+.05,{L:'wad.grip'},.3),
    hide(at('climb')),
    seat(at('gangs'),'back.north','sit'),
    hide(at('banks')),seat(at('logins'),'back.north','type',{reach:{L:'gangLaptop.keysL',R:'gangLaptop.keysR'}}),
    pose(at('stuck',.2),'sitThink',null,.4),
    hide(at('rumour')),
    seat(at('pocket'),'back.north','sit'),reach(at('pocket',2.1),{R:'phone.keys'},.45),
    hide(at('denial')),
    seat(at('doubt'),'back.north','sit'),reach(at('doubt'),{R:'phone.grip'},.001),
    pose(T.ear,'sitPhone',{R:'phone.grip'},.5),
    hide(at('month')),
  ],
  gang2:[hide(0),seat(at('gangs'),'back.west','sit'),{t:at('gangs'),look:'gangLaptop'},hide(at('banks')),seat(at('logins'),'back.west','sit',{look:'gangLaptop'}),hide(at('rumour'))],
  gang3:[hide(0),seat(at('gangs'),'back.east','sit'),{t:at('gangs'),look:'phone'},
    reach(T.hold-.3,{R:'phone.grip'},.3),{t:T.hold+.3,look:'phone.screen'},
    hide(at('banks')),seat(at('logins'),'back.east','sit',{look:'gangLaptop'}),hide(at('rumour'))],
  env:[place(0,deal(.02,.3),PI),move(T.slide[0],deal(.02,.3)),move(T.slide[1],deal(.0,-.12)),
    state(T.pull[0],{pull:0}),state(T.pull[0]+.001,{pull:1},T.pull[1]-T.pull[0]),
    hide(at('legend')),place(at('overprice'),deal(-.32,-.1),PI+.3),hide(at('climb'))],
  // The phone: out of the envelope face down, cover and battery off; reassembled for the gang.
  phone:[
    attach(0,'env','item',[0,0,PI],{by:'screen'}),
    hide(at('legend')),
    attach(at('overprice'),'env','item',[0,0,PI],{by:'screen',cut:true}),
    place(at('gangs'),deal(.34,-.12),.4),
    attach(T.hold,'gang3','photoR',[1.21,PI-.12,.02],{orient:true,travel:.55,arc:.06}),
    hide(at('banks')),place(at('logins'),deal(.36,-.16),.4),hide(at('rumour')),
    place(at('rumour'),deal(.18,.36),.9),move(T.rumour+.35,deal(.18,.36)),move(at('rumour',2.0),deal(.02,.12),{ry:.2}),
    state(at('rumour'),{screen:'idle',light:0,buzz:0}),
    place(at('pocket'),deal(0,.02),.2),
    state(T.buzz,{screen:'code',light:1}),state(T.buzz+.001,{buzz:1},.05),state(at('pocket',1.6),{buzz:0},.2),
    place(at('doubt'),deal(0,.02),.2,{set:{screen:'idle',light:0}}),
    attach(at('doubt'),'buyer','photoR',[1.21,PI-.12,.02],{orient:true,cut:true}),
    attach(T.ear,'buyer','earR',EAR_R,{orient:true,by:'ear',travel:.55}),
    ...[0,1,2,3,4].map(i=>attach(T.ear+.75+i*.22,'buyer','earR',[EAR_R[0]+(i%2?.18:-.18),EAR_R[1],EAR_R[2]],{orient:true,by:'ear',travel:.11,arc:0})),
    place(at('keep'),deal3(.02,.775,.05),.35,{set:{screen:'idle',light:0}}),
  ],
  cover:[attach(0,'phone','cover',[0,0,0],{by:'fit'}),{t:T.cover,release:true,p:deal3(-.22,.765,-.28),ry:.5,travel:.45,travelArc:.05},
    hide(at('legend')),place(at('overprice'),deal3(-.22,.765,-.28),.5),hide(at('climb')),
    attach(at('gangs'),'phone','cover',[0,0,0],{by:'fit',cut:true})],
  battery:[attach(0,'phone','battery',[0,0,0],{by:'fit'}),{t:T.battery,release:true,p:deal3(.2,.765,-.3),ry:-.3,travel:.45,travelArc:.06},
    hide(at('legend')),place(at('overprice'),deal3(.2,.765,-.3),-.3),hide(at('climb')),
    attach(at('gangs'),'phone','battery',[0,0,0],{by:'fit',cut:true})],
  pile:[hide(0),place(at('overprice'),deal(.05,.08),.1,{set:{count:0}}),state(T.count0,{count:0}),
    ...Array.from({length:SWINGS},(_,i)=>state(swingT(i)+.26,{count:(i+1)*5},.08)),
    hide(at('climb')),place(at('keep'),deal(0,.05),.1,{set:{count:50}})],
  wad:[hide(0),attach(at('overprice'),'buyer','restL',[0,0,0],{orient:true,cut:true}),
    state(at('overprice'),{left:1}),...Array.from({length:SWINGS},(_,i)=>state(swingT(i)+.2,{left:1-(i+1)/SWINGS*.9},.06)),
    hide(at('climb'))],
  gangLaptop:[hide(0),place(at('gangs'),deal(-.05,-.28),PI,{set:{screen:'login'}}),
    state(at('logins'),{screen:'logins',typed:0}),state(at('logins',.01),{typed:40},2.0),state(at('logins',2.1),{screen:'mtan'}),
    ...[0,1,2,3].map(i=>state(at('stuck',i*.5),{screen:i%2?'mtan':'mtan2'})),
    hide(at('rumour'))],

  // ---------------- Bochum line, 2003 and 2008 ----------------
  belt:[place(0,P3('factory',-.5,.82,0),0,{set:{run:.25}}),state(at('gone'),{run:0})],
  lights:[place(0,P3('factory',0,0,0),0,{set:{row0:1,row1:1,row2:1,row3:1}}),state(at('gone'),{row0:1,row1:0,row2:1,row3:0})],
  ...Object.fromEntries(LINE_PHONES.map((id,i)=>{
    const x0=-4.6+i*1.45,speed=.25,t0=at('factory'),t1=at('legend');
    return [id,[place(0,P3('factory',x0,.82,0),PI/2,{set:{screen:'off'}}),move(t0,P3('factory',x0,.82,0),{ease:'linear'}),move(t1,P3('factory',x0+speed*(t1-t0),.82,0),{ease:'linear'}),hide(at('gone'))]];
  })),
  ...Object.fromEntries(['w1','w2','w3','w4'].map((id,i)=>[id,[seat(0,['factory.n0','factory.s1','factory.n2','factory.s3'][i],'sitReadLow'),hide(at('gone'))]])),
  crate:[attach(0,'jack','forks',[0,0,0])],
  jack:[place(0,P3('factory',2.2,0,-1.2),PI,{set:{tiller:.35}}),move(at('romania',.2),P3('factory',2.2,0,-1.2),{ease:'linear'}),move(at('keep'),P3('factory',5.6,0,-1.2),{ease:'linear'})],
  mover:[hide(0),place(at('gone'),P3('factory',1.25,0,-1.2),PI/2,{pose:'stand',blend:.001}),{t:at('gone'),reach:{L:'jack.handleL',R:'jack.handleR'},reachBlend:.001},
    {t:at('romania',.2),pose:'walk',blend:.2},walk(at('keep'),P3('factory',4.65,0,-1.2))],
  sign:[place(0,P3('front',4,12,-.6),0,{set:{on:1}}),state(T.signOff,{on:0}),state(T.signOff+.12,{on:1}),state(T.signOff+.2,{on:0})],

  // ---------------- Phone shop ----------------
  clerk:[hide(0),place(at('legend'),P3('shop',0,0,-1.4),0,{pose:'stand',blend:.001})],
  c1:[hide(0),place(at('legend'),P3('shop',0,0,-.23),PI,{pose:'stand',blend:.001}),
    reach(at('legend',.2),{R:'box1.gripL'},.45),
    {t:at('legend',1.0),pose:'walk',blend:.25,reach:{R:'box1.gripL'},reachBlend:.2},walk(at('legend',1.05),P3('shop',.05,0,-.15)),walk(at('legend',2.6),P3('shop',1.9,0,.5)),hide(at('overprice'))],
  c2:[hide(0),place(at('legend'),P3('shop',.15,0,.5),PI,{pose:'stand',blend:.001}),
    {t:at('legend',1.3),pose:'walk',blend:.2},walk(at('legend',2.4),P3('shop',0,0,-.23)),pose(at('legend',2.45),'stand',undefined,.2),{t:at('legend',2.46),ry:PI},
    reach(at('legend',2.6),{R:'box2.gripL'},.45),hide(at('overprice'))],
  c3:[hide(0),place(at('legend'),P3('shop',-.1,0,1.2),PI,{pose:'stand',blend:.001}),
    {t:at('legend',1.6),pose:'walk',blend:.2},walk(at('legend',2.6),P3('shop',.15,0,.5)),pose(at('legend',2.65),'stand',undefined,.2),hide(at('overprice'))],
  box1:[place(0,P2('shop',-.1,-.72),0),attach(at('legend',.75),'c1','restR',[0,PI/2,0],{orient:true,by:'center',travel:.35})],
  box2:[place(0,P2('shop',.15,-.75),0)],

  // ---------------- Police ----------------
  cop:[hide(0),seat(at('climb'),'police.chair','type',{reach:{L:'keys.keysL',R:'keys.keysR'}}),
    pose(at('climb',2.4),'sit',null,.3),reach(T.copLift-.7,{R:'copPhone.grip'},.4),
    pose(T.copLift,'sitPhone',{R:'copPhone.grip'},.55),hide(at('ask'))],
  monitor:[place(0,P3('police',.1,.74,-.78),0,{set:{screen:'p5'}}),state(at('climb',1.1),{screen:'p7'}),state(at('climb',2.0),{screen:'p10'})],
  keys:[place(0,P3('police',.08,.74,-.4),0)],
  copPhone:[place(0,P3('police',.4,.74,-.26),-.3,{set:{screen:'idle'}}),attach(T.copLift,'cop','earR',EAR_R,{orient:true,by:'ear',travel:.55})],

  // ---------------- Canal office ----------------
  invA:[hide(0),seat(at('ask'),'canal.chair','sit'),reach(T.invLift-.7,{R:'invPhone.grip'},.4),pose(T.invLift,'sitPhone',{R:'invPhone.grip'},.55),
    seat(at('denial'),'canal.chair','sitLook',{look:'invLaptop'}),hide(at('doubt')),
    seat(at('month'),'canal.benchB','sit',{look:'labPhone'}),pose(at('catch',.4),'sitShock',null,.25),pose(at('once',.7),'sitThink',null,.4),hide(at('gone'))],
  invPhone:[place(0,P3('canal',-.2,.75,-.75),-.4,{set:{screen:'idle'}}),state(at('ask',.1),{buzz:1,light:1},.05),state(T.invLift-.2,{buzz:0},.1),
    attach(T.invLift,'invA','earR',EAR_R,{orient:true,by:'ear',travel:.55}),place(at('denial'),P3('canal',-.2,.75,-.75),-.4,{set:{light:0}})],
  invLaptop:[place(0,P3('canal',-.45,.75,-1.12),0,{set:{screen:'email'}})],
  invB:[hide(0),seat(at('month'),'canal.benchA','type',{reach:{L:'benchLaptop.keysL',R:'benchLaptop.keysR'}}),
    pose(at('rewrite',.25),'sit',{R:'sim.grip'},.3),reach(T.simIn+.15,null,.35),
    pose(at('catch',.4),'sitShock',null,.25),pose(at('once',.7),'sitSlump',null,.5),hide(at('gone'))],
  benchLaptop:[place(0,P3('canal',1.9,.9,.2),-PI/2,{set:{screen:'flash',typed:0}}),state(at('month',.4),{typed:100},3.2),
    state(at('rewrite'),{screen:'sim',typed:0}),state(T.simIn+.3,{typed:100},1.6),state(at('catch'),{screen:'wait'}),state(T.catch,{screen:'got'}),state(at('once'),{screen:'wait'}),state(T.again+1.2,{screen:'again'})],
  labPhone:[place(0,P3('canal',1.85,.9,.78),-PI/2+.2,{set:{screen:'flash',light:1}}),state(at('rewrite'),{screen:'idle',light:0}),
    state(T.catch,{screen:'code',light:1}),state(T.catch+.001,{buzz:1},.05),state(at('catch',1.3),{buzz:0},.2),state(at('once'),{screen:'idle',light:0}),
    state(T.again,{light:1}),state(T.again+.8,{light:0},.4)],
  flashCable:[{t:0,set:{from:'labPhone.flash',to:'benchLaptop.port',packet:0}}],
  reader:[place(0,P3('canal',1.82,.9,.5),-PI/2,{set:{card:0,busy:0}}),state(T.simIn+.25,{card:1,busy:1}),state(at('catch'),{busy:0})],
  readerCable:[{t:0,set:{from:'reader.usb',to:'benchLaptop.port',packet:0}}],
  sim:[place(0,P3('canal',1.68,.9,.34),.3),attach(T.simIn-.25,'invB','handR',[0,0,0],{travel:.2}),attach(T.simIn+.25,'reader','slot',[0,0,0],{travel:.25}),hide(T.simIn+.3)],

  // ---------------- Flat ----------------
  holder:[hide(0),seat(at('banks'),'flat.chair','type',{reach:{L:'flatLaptop.keysL',R:'flatLaptop.keysR'}}),
    pose(T.flatCode,'sitLook',null,.3),{t:T.flatCode+.1,look:'holderPhone'},{t:T.flatType,pose:'type',blend:.3,reach:{L:'flatLaptop.keysL',R:'flatLaptop.keysR'},reachBlend:.3,look:null},
    hide(at('logins')),seat(at('number'),'flat.chair','sit',{look:'holderPhone'}),hide(at('pocket'))],
  flatLaptop:[place(0,P3('flat',.3,.74,-1.05),0,{set:{screen:'transfer'}}),state(at('code'),{screen:'sent'}),state(T.flatType+.6,{screen:'typed'}),state(T.flatDone,{screen:'done'}),
    state(at('number'),{screen:'sent'})],
  holderPhone:[place(0,P3('flat',.75,.74,-.85),-.25,{set:{screen:'idle',light:0}}),state(T.flatCode,{screen:'code',light:1}),state(T.flatCode+.001,{buzz:1},.05),state(T.flatCode+1.0,{buzz:0},.2),
    state(at('logins'),{screen:'idle',light:0})],
};
// Everyone not listed above is hidden from the start; listed actors hide themselves outside their scenes.
for(const id of everyone)tracks[id]??=[hide(0)];

const camera=[
  // scammers: over the seller's shoulder, the envelope slides across under the lamp; then onto the hands.
  shot('scammers',view(deal3(.55,1.5,1.55),deal3(-.05,.9,-.35),46),view(deal3(.5,1.45,1.45),deal3(-.05,.88,-.35),44)),
  shot('scammers',view(deal3(.38,1.2,.48),deal3(0,.78,-.12),40),view(deal3(.34,1.17,.42),deal3(0,.78,-.12),38),1.55),
  // factory: the battery comes out; the label; then the line in Bochum.
  shot('factory',view(deal3(.03,.96,-.02),deal3(0,.78,-.3),30),view(deal3(.01,.9,-.17),deal3(0,.775,-.32),20)),
  {t:LINE_CUT,from:view(P3('factory',5.6,1.75,2.6),P3('factory',-1.2,1.0,-.2),44),to:view(P3('factory',5.3,1.7,2.4),P3('factory',-1.2,1.0,-.2),42)},
  // legend: the shop, boxes to the ceiling.
  shot('legend',view(P3('shop',.9,1.75,1.9),P3('shop',-.1,1.45,-1.6),52),view(P3('shop',.75,1.7,1.7),P3('shop',-.1,1.45,-1.6),50)),
  // overprice / price: the counting, low across the table.
  shot('overprice',view(deal3(.55,1.02,.62),deal3(-.08,.8,-.15),42),view(deal3(.5,1.0,.56),deal3(-.08,.8,-.15),40)),
  shot('price',view(deal3(.18,1.25,.62),deal3(.02,.77,.02),36),view(deal3(.15,1.32,.55),deal3(.02,.77,.02),32)),
  // climb: the detective's monitor, the price goes up; he lifts his phone.
  shot('climb',view(P3('police',.6,1.5,.25),P3('police',.1,1.05,-.78),40),view(P3('police',.55,1.48,.15),P3('police',.1,1.06,-.78),36)),
  shot('climb',view(P3('police',-.7,1.3,-.38),P3('police',.12,1.15,.05),44),undefined,2.7),
  // ask: Amsterdam, the canal behind the investigator; his phone buzzes.
  shot('ask',view(P3('canal',.85,1.35,-.15),P3('canal',-.3,1.05,-1.0),46),view(P3('canal',.8,1.33,-.2),P3('canal',-.3,1.08,-.9),44)),
  // gangs: three men round the table.
  shot('gangs',view(deal3(1.85,1.75,1.75),deal3(-.3,.95,-.35),54),view(deal3(1.75,1.7,1.65),deal3(-.3,.95,-.35),52)),
  // convinced: the phone in the bald man's fingers, the bank page behind.
  shot('convinced',view(deal3(-.25,1.35,.5),deal3(.95,1.18,.18),40),view(deal3(-.15,1.33,.46),deal3(.97,1.16,.2),36)),
  // banks / code: the flat; the transfer, the phone on the table buzzes.
  shot('banks',view(P3('flat',1.0,1.28,-.3),P3('flat',.3,.95,-1.05),44),view(P3('flat',.95,1.26,-.35),P3('flat',.3,.95,-1.05),42)),
  shot('code',view(P3('flat',.95,1.05,-.45),P3('flat',.75,.75,-.85),38),view(P3('flat',.92,1.02,-.5),P3('flat',.75,.75,-.85),34)),
  shot('code',view(P3('flat',.68,1.18,-.55),P3('flat',.3,.9,-1.12),40),undefined,1.4),
  // logins / stuck: the list on the gang's laptop, over the buyer's shoulder.
  shot('logins',view(deal3(-.42,1.58,-1.05),deal3(-.04,.88,-.26),38),view(deal3(-.38,1.55,-1.0),deal3(-.04,.88,-.26),34)),
  shot('stuck',view(deal3(-.5,1.35,.0),deal3(0,1.22,-.72),40),view(deal3(-.46,1.33,-.05),deal3(0,1.22,-.72),38)),
  // rumour: the seller's fingers slide a Bochum phone under the lamp.
  shot('rumour',view(deal3(.55,1.3,.85),deal3(.1,.78,.22),44),view(deal3(.5,1.25,.75),deal3(.06,.78,.16),40)),
  // number: the account holder's phone stays dark.
  shot('number',view(P3('flat',.95,1.05,-.45),P3('flat',.75,.75,-.85),38),view(P3('flat',.93,1.03,-.5),P3('flat',.75,.75,-.85),36)),
  // pocket: the thief's phone lights up with the code.
  shot('pocket',view(deal3(.12,.98,.25),deal3(0,.77,.02),34),view(deal3(.1,.95,.2),deal3(0,.77,.02),30)),
  // denial: the reply from the phone maker on the investigator's screen.
  shot('denial',view(P3('canal',-.2,1.25,-.5),P3('canal',-.45,.92,-1.15),38),view(P3('canal',-.22,1.22,-.56),P3('canal',-.45,.92,-1.15),36)),
  // doubt: the buyer weighs the phone, then shakes it at his ear.
  shot('doubt',view(deal3(.55,1.25,.55),deal3(0,1.1,-.65),40),view(deal3(.5,1.25,.5),deal3(0,1.15,-.7),38)),
  // month / rewrite: the bench in Amsterdam; the phone on a cable, the SIM into the reader.
  shot('month',view(P3('canal',2.0,1.65,1.55),P3('canal',1.6,.95,.3),48),view(P3('canal',1.98,1.6,1.5),P3('canal',1.6,.95,.3),46)),
  shot('rewrite',view(P3('canal',2.05,1.25,1.1),P3('canal',1.8,.92,.48),38),view(P3('canal',2.05,1.22,1.05),P3('canal',1.8,.92,.48),36)),
  // catch / once: the phone on the bench gets the code; the second try gets nothing.
  shot('catch',view(P3('canal',1.62,1.12,.95),P3('canal',1.85,.9,.78),34),view(P3('canal',1.64,1.1,.94),P3('canal',1.85,.9,.78),32)),
  shot('once',view(P3('canal',2.05,1.55,1.55),P3('canal',1.45,1.05,.35),46),view(P3('canal',2.0,1.52,1.5),P3('canal',1.45,1.05,.35),44)),
  // gone: the same hall, empty.
  shot('gone',view(P3('factory',5.6,1.75,2.6),P3('factory',-1.2,1.0,-.2),44),view(P3('factory',5.5,1.7,2.5),P3('factory',-1.2,1.0,-.2),44)),
  // closed: the front at dusk, the sign goes out.
  shot('closed',view(P3('front',-2,1.6,16),P3('front',3,10,0),48),view(P3('front',-1.6,1.6,15),P3('front',3.5,10.5,0),46)),
  // romania: a crate for Cluj goes out through the shutter.
  shot('romania',view(P3('factory',2.6,1.55,-3.7),P3('factory',3.6,.9,-1.2),48),view(P3('factory',3.6,1.55,-3.7),P3('factory',4.8,.9,-1.2),48)),
  // keep / end: the money and the phone under the lamp.
  shot('keep',view(deal3(.45,1.2,.55),deal3(0,.78,.05),40),view(deal3(.38,1.12,.45),deal3(0,.78,.05),36)),
  shot('end',view(deal3(.3,1.05,.35),deal3(0,.78,.05),36),view(deal3(.18,.97,.2),deal3(0,.78,.05),32)),
];

// ---- Sound. Each place has its own bed; every action and device its own sound; cuts get a dry whoosh.
const ambience={
  deal:{beds:[{sound:'amb-back-room',gain:.55}],extras:[]},
  // The hall is seen at work in 2003 and empty in 2008: the line runs only in the first.
  factory:{beds:[{sound:'amb-assembly-line',gain:.6,during:[[0,at('gone')]]},{sound:'amb-empty-hall',gain:.7,during:[[at('gone'),clock]]}],extras:[]},
  front:{beds:[{sound:'amb-dusk-birds',gain:.5}],extras:[]},
  shop:{beds:[{sound:'amb-phone-shop',gain:.45}],extras:[]},
  police:{beds:[{sound:'amb-police-office',gain:.45}],extras:[]},
  canal:{beds:[{sound:'amb-canal-boats',gain:.45}],extras:[]},
  flat:{beds:[{sound:'amb-flat-evening',gain:.5}],extras:[]},
};
const cue=(t,sound,at,gain=.7,variant)=>({t,sound,...(at?{at}:{}),gain,...(variant!==undefined?{variant}:{})});
const cuts2=where.map(([id,,dt=0])=>at(id,dt)).filter(t=>t>0);
const sounds=[
  ...cuts2.map((t,i)=>cue(t-.12,'whoosh-dry',null,.35,(i%5)/5+.01)),
  // scammers / factory: the envelope slides over, the phone comes out of it, the back and the battery come off.
  cue(T.slide[0],'padded-envelope','env',.8,.01),cue(T.pull[0],'padded-envelope','env',.8,.34),
  cue(T.cover-.05,'phone-lid','phone',.9,.01),cue(T.battery,'phone-lid','phone',.7,.5),
  // legend: a box off the counter.
  cue(at('legend',.75),'box-table','box1',.6,.01),
  // overprice / price: notes counted out; the sum lands.
  cue(T.count0,'cash-count','pile',.8),cue(at('price',.05),'hit-low',null,.55),
  // climb: the listing refreshes, the detective dials.
  cue(at('climb',1.1),'progress-blip','monitor',.5),cue(at('climb',2.0),'progress-blip','monitor',.5),
  ...[0,1,2,3,4].map(i=>cue(T.copLift+.7+i*.2,'phone-keys','copPhone',.5,i/8+.01)),
  // ask: the investigator's phone buzzes on the desk.
  cue(at('ask',.1),'phone-buzz','invPhone',.8),
  // code: the text with the code arrives.
  cue(T.flatCode,'phone-buzz','holderPhone',.8),cue(T.flatCode+.05,'sms-beep','holderPhone',.6),
  cue(at('logins',2.1),'progress-blip','gangLaptop',.45),
  // rumour: a phone pushed across the wood.
  cue(T.rumour+.4,'phone-slide','phone',.6),
  // pocket: the thief's phone gets it.
  cue(at('pocket',-1.4),'riser-tense',null,.35),cue(T.buzz,'phone-buzz','phone',.85),cue(T.buzz+.05,'sms-beep','phone',.65),
  cue(at('denial',.15),'progress-blip','invLaptop',.45),
  // doubt: the phone rattled by his ear.
  ...[0,1,2,3,4].map(i=>cue(T.ear+.78+i*.22,'phone-lid','phone',.35,(i%3)/3+.01)),
  // month / rewrite: the firmware written, the SIM copied.
  ...Array.from({length:8},(_,i)=>cue(at('month',.6+i*.38),'progress-blip','benchLaptop',.35)),cue(at('month',3.6),'flash-done','benchLaptop',.5),
  cue(T.simIn+.25,'phone-lid','reader',.55,.25),...Array.from({length:4},(_,i)=>cue(T.simIn+.4+i*.38,'progress-blip','benchLaptop',.35)),cue(T.simIn+1.95,'flash-done','benchLaptop',.5),
  // catch / once: it works; then it does not.
  cue(at('catch',-1.6),'riser-tense',null,.4),cue(T.catch,'phone-buzz','labPhone',.85),cue(T.catch+.05,'sms-beep','labPhone',.65),
  cue(T.again+1.0,'drop-dead',null,.5),
  // gone / closed / romania: the empty hall, the sign going out, the crate rolled away.
  cue(at('gone',.05),'breaker-off',null,.6),cue(T.signOff,'sign-off','sign',.9),cue(at('romania',.2),'pallet-jack-roll','jack',.7),
  // end: the sum again.
  cue(at('end',2.2),'hit-low',null,.4),
];

export default {
  id:'bochum-1100',title:'The Bochum 1100',duration:clock,beats,
  sets:{
    deal:{location:'back-room',at:[SETS.deal,0]},
    factory:{location:'phone-factory',at:[SETS.factory,0]},
    front:{location:'factory-front',at:[SETS.front,0]},
    shop:{location:'phone-shop',at:[SETS.shop,0]},
    police:{location:'police-office',at:[SETS.police,0]},
    canal:{location:'canal-office',at:[SETS.canal,0]},
    flat:{location:'german-flat',at:[SETS.flat,0]},
  },
  post:{bloomStrength:.3,bloomRadius:.45,bloomThreshold:.85,vignette:.32,grain:.03},
  looks,cast,props,tracks,camera,ambience,sounds,
};
