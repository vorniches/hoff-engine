/**
 * Short: the xz backdoor (2021–2024). Real places and a picture of the machine at a person's scale:
 * - Andres Freund's building on a night street (block-exterior) and his home office (home-office: the
 *   Debian box under the desk, a lamp, the router on the bookcase);
 * - Lasse Collin's block in a snowy Finnish courtyard (block-exterior, snow) and his study (nordic-study);
 * - the room Jia Tan works from (dark-room); Jia Tan is only ever seen from behind;
 * - inside the PC (pc-interior): ssh is a door in the back of the case, logins are figures knocking on it,
 *   liblzma a crate beside it; the release arrives as a crate through that door;
 * - a distribution hall by day (warehouse-dock): the release crate leaves in a van, the door comes down.
 *
 * Beats are story steps of 5–9 s with one continuous action and at most one cut each. Screens appear once,
 * as evidence (the two login timings). Beat times live here; the voice-over is in script.json, the staging
 * and fact notes in script.md.
 */

import {YARD,STUDY_AT} from './yard.js';

const cuts=[
  ['open',6.2],['quiet',7.2],['logins',7.2],['dig',9.2],['lasse',5.4],['jia',6.2],['push',6.6],['keys',6.8],
  ['hide',8.0],['loads',5.8],['inside',5.8],['spread',7.6],['report',7.0],['end',9.2],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const PI=Math.PI;

// Sets: home office 0, Jia Tan's room 200, inside the PC 300, the hall 400, Andres's street 500,
// Lasse's courtyard 600 with his study standing in it at 580, its window onto the yard.
const JX=200,PX=300,KX=400,XX=500,FX=600,LX=FX+STUDY_AT[0];
const at=(ox)=>(x,z)=>[ox+x,z],at3=(ox)=>(x,y,z)=>[ox+x,y,z];
const L=at(LX),L3=at3(LX),J=at(JX),J3=at3(JX),P=at(PX),P3=at3(PX),K=at(KX),K3=at3(KX),X3=at3(XX),F3=at3(FX);
const view=(p,l,fov=46)=>({p,l,fov});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});

// Windows on the facades: block-exterior puts window (bay, floor) at x = (bay - (bays - 1) / 2) * 3.2,
// y = floor * 3 + 1.65 on the facade at z = 0.
const ANDRES_WIN=X3((3-2.5)*3.2,2*3+1.65,0);

// ---- Screens: one piece of evidence (the timings) and what simply runs in the background.
const RED='#ff6a5a',AMBER='#ffc864';
const screens={
  bench:{lines:[['$ ./bench --runs 5 --quiet'],['run 1   12.41 us/op'],['run 2   12.39 us/op'],['run 3   13.02 us/op',AMBER],['run 4   12.40 us/op'],['run 5   12.97 us/op',AMBER]]},
  time:{lines:[['$ time ssh nonexistant@localhost'],['real    0m0.299s'],[''],['$ time ssh nonexistant@localhost'],['real    0m0.807s',RED]]},
  mail:{theme:'page',title:'To: oss-security@lists.openwall.com',size:21,lines:[['Subject: backdoor in upstream'],['  xz/liblzma leading to ssh'],['  server compromise']]},
  bench2:{lines:[['$ ./bench --runs 5 --quiet'],['run 1   12.40 us/op'],['run 2   12.39 us/op'],['run 3   12.41 us/op'],['run 4   12.40 us/op'],['run 5   12.40 us/op']]},
};
const lasseScreens={inbox:{theme:'page',title:'xz-devel',size:21,lines:[['Jia Tan     [PATCH] Add .editorconfig'],['Jigar Kumar Re: [PATCH] ...'],['Dennis Ens  XZ for Java'],['Jigar Kumar Re: ...']]}};
const jiaScreens={term:{lines:[['$ git log --oneline'],['  Tests: Add a few test files.'],['$ _']]},post:{theme:'page',title:'oss-security',size:21,lines:[['backdoor in upstream'],['xz/liblzma leading to ssh'],['server compromise']]}};
const upTo=(screen,n)=>screen.lines.slice(0,n).reduce((sum,[text])=>sum+text.length+1,0);

// ---- Times of things that happen.
const tq=time.quiet,tl=time.logins,td=time.dig,tk=time.keys,th=time.hide;
const LAMP_OFF=tq+.6,ROUTER_OFF=tq+3.5;
const SIDE_OFF=td+2.2,INTO_PC=td+4.6;
const KNOCK=[tl+.4,tl+3.4,td+6.2,time.inside+2.2];          // a figure knocks; the door opens half a second late
const OPEN_LATE=.55;
const LASSE_SIP=time.jia+3.6,LASSE_UP=time.push+.6,KEYS_PUSH=tk+1.6,KEYS_ARRIVE=tk+4.0;
const CRATE_OUT=th+4.6,VAN_GO=th+6.85,CRATE_IN=time.loads+1.2,DOOR_DOWN=time.report+3.2;
const END_CUT=time.end+4.0;
const SIP_TILT=[-.62,0,0];

// ---- Shots and the light of the set each is in.
const SETS={a:{light:{preset:'room-night'}},l:{light:{preset:'room-night'}},j:{light:{preset:'room-night'},exposure:1.05},
  p:{light:{preset:'room-night'},exposure:1.05},k:{light:{preset:'room-night'},exposure:1.1},x:{light:{preset:'room-night'}},f:{light:{preset:'room-night'},exposure:1.1}};
const camera=[],looks=[];
const shot=(s,t,from,to=from,extra={})=>{camera.push({t,from,to,...extra});looks.push({t,...SETS[s]});};
const A_SCREEN=view([.24,1.16,-.6],'monA.display',50);

// open: up at Andres's lit window from the street, then inside: he types, the benchmark runs.
shot('x',time.open,view(X3(3.4,1.7,11),[ANDRES_WIN[0],ANDRES_WIN[1]-.6,0],50),view(X3(2.3,5.2,4.6),ANDRES_WIN,40));
shot('a',time.open+3.2,view([1.05,1.6,.55],[-.05,.95,-1.3],50),view([.85,1.5,.3],[0,.98,-1.3],46));
// quiet: the whole room: lamp off, up to the router, off; then low on the box that keeps working.
shot('a',tq,view([-1.3,1.75,1.3],[.75,1.15,-.45],60),view([-1.15,1.7,1.15],[.85,1.1,-.5],58));
shot('a',tq+4.4,view([-.45,1.5,1.45],[.55,.7,.35],52),view([-.3,1.45,1.3],[.55,.65,.35],50));
// logins: inside the PC, figures queue at the door of ssh; each knock is answered late. Then the timings.
shot('p',tl,view(P3(-1.0,1.8,-.2),P3(0,1.1,-5.3),50),view(P3(-.8,1.7,-1.6),P3(0,1.15,-5.4),48));
shot('a',tl+5.0,A_SCREEN,view([.18,1.1,-.75],'monA.display',48));
// dig: he nearly shrugs, kneels at the box and takes the side off; into the PC, past the memory and the
// cooler to the crate beside the door.
shot('a',td,view([-.25,1.5,1.4],[.75,.95,-.7],52),view([.65,1.4,1.0],[.55,.45,.35],52),{ease:'inOut'});
shot('p',INTO_PC,view(P3(-1.6,3.0,4.8),P3(-.4,1.2,-2),52),view(P3(.1,2.3,-1.6),P3(1.0,.7,-4.9),48),{ease:'inOut'});
// lasse: up to his window over the snowy courtyard, then inside: alone at his desk.
shot('f',time.lasse,view(F3(9,1.5,13),F3(-4,4.5,-21),56),view(F3(5.6,1.7,8.6),F3(-3,5,-21),50),{ease:'inOut'});
shot('l',time.lasse+3.2,view(L3(.9,1.55,.5),L3(-.25,1.0,-1.2),48),view(L3(.8,1.5,.35),L3(-.25,1.0,-1.2),46));
// jia: the dark room from behind, typing; Lasse reads it over a cup of tea.
shot('j',time.jia,view(J3(-1.0,1.3,.7),J3(.3,1.15,-1.5),48),view(J3(-.9,1.3,.45),J3(.3,1.15,-1.5),46));
shot('l',time.jia+2.6,view(L3(.95,1.55,.05),L3(-.25,1.15,-.85),50),view(L3(.85,1.5,-.05),L3(-.25,1.15,-.85),48));
// push: the mail keeps chiming; he gets up and stands at the window with the snow.
shot('l',time.push,view(L3(-1.05,1.55,.55),L3(.3,1.2,-1.3),50),view(L3(-.95,1.6,.35),L3(.6,1.45,-1.8),48));
// keys: back at the desk he pushes a ring of keys away; it slides onto Jia Tan's desk and a hand takes it.
shot('l',tk,view(L3(.95,1.4,-.15),L3(-.05,.8,-1.08),48),view(L3(.85,1.3,-.3),L3(.0,.78,-1.08),44));
shot('j',tk+3.4,view(J3(.38,1.08,-.42),J3(.15,.76,-1.05),42),view(J3(.34,1.02,-.5),J3(.15,.76,-1.05),38));
// hide: the hall by day; Jia Tan at the release crate; it goes out to the van, the van leaves.
shot('k',th,view(K3(1.7,1.8,1.6),K3(0,.8,-3.0),52),view(K3(1.3,1.7,1.0),K3(0,.9,-3.4),50));
shot('k',th+4.4,view(K3(2.4,2.1,2.6),K3(0,1.1,-4.8),58),view(K3(2.2,2.0,2.4),K3(0,1.1,-4.8),58));
// loads / inside: in the PC the door opens and the crate comes in; it settles by liblzma and glows.
shot('p',time.loads,view(P3(-1.1,2.0,-.9),P3(-.2,1.1,-5.9),52),view(P3(-1.0,1.9,-1.5),P3(-.6,.9,-5.0),50));
shot('p',time.inside,view(P3(.9,1.7,-.9),P3(0,.55,-3.7),46),view(P3(.75,1.3,-2.0),P3(0,.5,-3.7),42));
// spread: the hall; more vans leave through the open door.
shot('k',time.spread,view(K3(-1.6,1.7,.8),K3(.2,1.3,-6.4),50),view(K3(-1.4,1.6,.2),K3(.5,1.3,-6.4),48));
// report: Andres writes his mail; in the hall the door comes down.
shot('a',time.report,view([-.6,1.5,.4],[0,1.0,-1.4],46),view([-.45,1.45,.15],[0,1.0,-1.4],44));
shot('k',time.report+2.9,view(K3(1.9,1.5,.3),K3(0,1.5,-3.9),50),view(K3(1.7,1.5,.0),K3(0,1.4,-3.9),48));
// end: Jia Tan's screen goes dark against the lit blind; Andres's window from the street, pulling away.
shot('j',time.end,view(J3(-1.1,1.35,.3),J3(.45,1.1,-1.5),50),view(J3(-1.2,1.4,.5),J3(.45,1.1,-1.5),52));
shot('a',END_CUT,view([.95,1.45,.35],[-.1,1.05,-.85],50),view([.85,1.4,.2],[-.1,1.05,-.85],48));

export default {
  id:'xz-backdoor',title:'Half a second',duration:clock,beats,
  sets:{
    a:{location:'home-office',at:[0,0]},l:{location:'nordic-study',at:[LX,0],options:{view:false}},j:{location:'dark-room',at:[JX,0]},
    p:{location:'pc-interior',at:[PX,0]},k:{location:'warehouse-dock',at:[KX,0],options:{night:true}},
    x:{location:'block-exterior',at:[XX,0],options:{facade:'plaster',color:'#b8b0a4',floors:5,bays:6,lit:[[3,2],[1,4],[4,1],[0,1]],ground:'asphalt',night:true}},
    f:{location:'engine-scene',at:[FX,0],options:{doc:YARD,snowAt:[0,2,4],hide:['study-room']}},
  },
  post:{bloomStrength:0,vignette:.3,grain:.03},
  looks,
  cast:{
    andres:{texturedSkin:true,appearance:{seed:'andres-bench',build:'regular',face:'sculpted',outfit:'tee'},hair:'short',skin:'#e8c0a0',hairColor:'#3a2c22',top:'#3a4250',bottom:'#34363c'},
    lasse:{texturedSkin:true,appearance:{seed:'lasse-xz',build:'regular',face:'lined',outfit:'workshirt'},hair:'short',skin:'#f0cdb0',hairColor:'#c8b48a',top:'#5a6a58',bottom:'#3a3e46'},
    jia:{texturedSkin:true,appearance:{seed:'jia-tan',build:'lean',face:'oval',outfit:'hoodie'},hair:'short',skin:'#e0b896',hairColor:'#18161a',top:'#22252a',bottom:'#1e2024'},
    // Login attempts inside the PC: grey figures.
    bot1:{appearance:{seed:'bot-1',build:'lean',outfit:'hoodie'},hair:'buzz',skin:'#a8acb4',hairColor:'#5a5c60',top:'#6a6e76',bottom:'#4a4c52',style:{hood:true}},
    bot2:{appearance:{seed:'bot-2',build:'regular',outfit:'hoodie'},hair:'buzz',skin:'#a8acb4',hairColor:'#5a5c60',top:'#5e626a',bottom:'#45474c',style:{hood:true}},
    courier:{texturedSkin:true,appearance:{seed:'xz-courier',build:'regular',outfit:'hoodie'},hair:'short',skin:'#d8b090',hairColor:'#18161a',top:'#1e2024',bottom:'#1a1c20',style:{hood:true}},
    bot3:{appearance:{seed:'bot-3',build:'lean',outfit:'hoodie'},hair:'buzz',skin:'#a8acb4',hairColor:'#5a5c60',top:'#72767e',bottom:'#4a4c52',style:{hood:true}},
  },
  props:{
    ...Object.fromEntries([-13,-9.8,-6.6].map((x,i)=>[`yardCar${i}`,{kind:'car',options:{model:'volvo240',color:i%2?'#768794':'#c3c4bb',contactShadow:true}}])),
    monA:{kind:'wideMonitor',options:{screens}},keysA:{kind:'officeKeyboard'},lampA:{kind:'deskLamp'},tower:{kind:'towerPC'},router:{kind:'router'},
    mug:{kind:'mug',options:{color:'#2a3a4a'}},
    monL:{kind:'wideMonitor',options:{screens:lasseScreens,glowColor:'#e8e4d8'}},keysL:{kind:'officeKeyboard'},lampL:{kind:'deskLamp',options:{color:'#d8d0c0'}},
    mugL:{kind:'mug',options:{color:'#e8e2d4'}},
    ringL:{kind:'keyring'},ringJ:{kind:'keyring'},
    monJ:{kind:'wideMonitor',options:{screens:jiaScreens,glowColor:'#a8b8d0'}},keysJ:{kind:'officeKeyboard'},
    door:{kind:'hingedDoor',options:{width:1.12,height:2.25}},
    lib:{kind:'crate',options:{label:'liblzma',w:.9,d:.8,h:.85}},
    rel:{kind:'crate',options:{label:'xz 5.6.0',w:.7,d:.62,h:.62}},jackR:{kind:'palletJack'},
    glowRel:{kind:'pulseLight',options:{color:'#ff3020',size:2.2,power:6}},
    hallCrate:{kind:'crate',options:{label:'xz 5.6.0',w:.7,d:.62,h:.62}},hallJack:{kind:'palletJack'},
    pal1:{kind:'cartonPallet'},pal2:{kind:'cartonPallet',options:{ny:2}},
    van:{kind:'car',options:{model:'npr',color:'#ecebe6',plate:null,cargo:true}},van2:{kind:'car',options:{model:'npr',color:'#d8dde2',plate:null}},van3:{kind:'car',options:{model:'npr',color:'#ecebe6',plate:null}},
    hallDoor:{kind:'rollerDoor'},
  },
  actions:{
    ...Object.fromEntries([-13,-9.8,-6.6].map((x,i)=>[`yardCar${i}`,[{do:'place',p:[FX+x,0,-12.6],ry:PI/2}]])),
    // ---- Andres's home office.
    monA:[{do:'place',p:[0,-1.42],ry:0,set:{screen:'bench',typed:0}},set(time.open+3.3,{typed:upTo(screens.bench,6)},2.8),
      set(tl+4.9,{screen:'time',typed:upTo(screens.time,2)}),set(tl+5.4,{typed:upTo(screens.time,5)},.6),
      set(time.report,{screen:'mail',typed:0}),set(time.report+.2,{typed:upTo(screens.mail,3)},2.4),
      set(time.end,{screen:'bench2',typed:999})],
    keysA:[{do:'place',p:[0,-1.03],ry:0}],
    lampA:[{do:'place',p:[.42,-1.08],ry:-.3,set:{on:1}},set(LAMP_OFF,{on:0}),set(time.end,{on:1})],
    // The router lies on top of the bookcase.
    router:[{do:'place',p:[1.52,1.81,-.15],ry:-PI/2,set:{on:1}},set(ROUTER_OFF,{on:0})],
    tower:[{do:'place',p:[.55,.35],ry:-PI/2,set:{busy:.4,open:0}},set(tq+3.8,{busy:1}),set(SIDE_OFF,{open:1},.6)],
    mug:[{do:'place',p:[-.4,-1.0],ry:.6},{at:END_CUT+.8,do:'attach',to:'andres',socket:'mouth',by:'lip',rotation:SIP_TILT,orient:true,travel:.6,arc:.03}],
    andres:[{do:'place',seat:'home.chair',pose:'sit'},{do:'type',on:'keysA',blend:.001},
      // quiet: lamp off from the chair, up to the router on the bookcase, off; then he looks at the box.
      {at:tq+.05,do:'reach',L:'lampA.switch',blend:.4},{at:tq+.85,do:'reach',blend:.3},
      {at:tq+1.0,do:'stand',to:[.6,-.3],dur:.9},
      {at:tq+1.85,do:'walk',to:[1.2,-.2],speed:1.15,ry:PI/2,planted:true},
      {at:tq+3.05,do:'reach',R:'router.button',blend:.35},{at:ROUTER_OFF+.25,do:'reach',blend:.35},
      {at:tq+4.0,do:'walk',via:[[1.0,.2]],to:[1.05,.45],speed:.9,ry:PI,planted:true},{at:tq+5.2,do:'look',at:'tower.top'},
      // dig: he nearly shrugs, kneels at the box and pulls the side panel off.
      {at:td,do:'look',at:null},{at:td+.1,do:'pose',pose:'shrug',blend:.35},
      {at:td+.7,do:'walk',to:[.55,.95],speed:1.2,ry:PI,planted:true},{at:td+1.5,do:'pose',pose:'crouch',blend:.5},{at:td+2.0,do:'reach',L:'tower.side',R:'andres.kneeR',blend:.35},
      {at:SIDE_OFF+.7,do:'reach',blend:.35},
      // Back in his chair off camera; he writes to oss-security, then reruns the benchmark and drinks.
      {at:time.lasse,do:'place',seat:'home.chair',pose:'sit'},{do:'type',on:'keysA',blend:.001},
      {at:END_CUT+.1,do:'pose',pose:'sit',reach:{R:'mug.handle'},blend:.5},
      {at:END_CUT+.8,do:'pose',pose:'sitSip',reach:{R:'mug.handle'},blend:.6}],
    // ---- Lasse's courtyard and study.
    monL:[{do:'place',p:L(-.25,-1.42),ry:0,set:{screen:'inbox',typed:999}}],
    keysL:[{do:'place',p:L(-.25,-1.03),ry:0}],
    lampL:[{do:'place',p:L(.25,-1.45),ry:-.35,set:{on:1}}],
    mugL:[{do:'place',p:L(-.62,-1.02),ry:-.4},
      {at:LASSE_SIP,do:'attach',to:'lasse',socket:'mouth',by:'lip',rotation:SIP_TILT,orient:true,travel:.6,arc:.03},
      {at:LASSE_UP-.3,do:'place',p:L(-.62,-1.02),ry:-.4,travel:.5,arc:.03}],
    ringL:[{do:'place',p:L(.03,-1.02),ry:.4},{at:KEYS_PUSH,do:'place',p:L(.03,-1.23),ry:1.1,travel:.7,arc:.01}],
    lasse:[{do:'place',seat:'nordic.chair',pose:'sit'},{do:'type',on:'keysL',blend:.001},
      // jia: he reads, takes his tea and drinks.
      {at:time.jia+2.8,do:'pose',pose:'sit',reach:{R:'mugL.handle'},blend:.5},
      {at:LASSE_SIP,do:'pose',pose:'sitSip',reach:{R:'mugL.handle'},blend:.6},
      // push: the mail keeps coming; he gets up and stands at the window.
      {at:LASSE_UP-.4,do:'pose',pose:'sit',reach:{R:'mugL.handle'},blend:.4},
      {at:LASSE_UP+.25,do:'reach',blend:.3},
      {at:LASSE_UP+.35,do:'stand',to:L(.45,-.45),dur:.9},
      {at:LASSE_UP+1.3,do:'walk',via:[L(.85,-.5)],to:L(.85,-1.0),speed:.85,ry:PI},
      // keys: back at the desk, slumped, he pushes the keys away.
      {at:tk,do:'place',seat:'nordic.chair',pose:'sitRest'},
      {at:KEYS_PUSH-.5,do:'pose',pose:'sitRest',reach:{L:'ringL.push'},blend:.4},
      {at:KEYS_PUSH+.8,do:'pose',pose:'sitRest',blend:.5}],
    // ---- Jia Tan's room.
    monJ:[{do:'place',p:J(0,-1.42),ry:0,set:{screen:'term',typed:999}},set(time.end,{screen:'post'}),set(time.end+2.2,{screen:'off'})],
    keysJ:[{do:'place',p:J(0,-1.03),ry:0}],
    ringJ:[{do:'hide'},{at:tk+3.3,do:'place',p:J(.38,-1.12),ry:.2,visible:true},{at:tk+3.5,do:'place',p:J(.22,-1.02),ry:-.6,travel:.5,arc:.005}],
    jia:[{do:'place',seat:'dark.chair',pose:'sit'},{do:'type',on:'keysJ',blend:.001},
      {at:tk+3.45,do:'pose',pose:'sitReadLow',reach:{L:'ringJ.push'},blend:.35},
      // hide: in the hall, at the release crate (always from behind).
      {at:th,do:'place',p:K(0,-1.4),ry:PI,pose:'stand'},{do:'reach',blend:.001},
      {at:th+.5,do:'reach',L:'hallJack.handleL',R:'hallJack.handleR',blend:.5},
      {at:th+1.2,do:'push',item:'hallJack',blend:.2},
      {at:th+4.5,do:'pose',pose:'stand',push:null,reach:null,blend:.2},{at:th+4.75,do:'pose',pose:'walk',blend:.2},{at:th+6.4,do:'pose',pose:'stand',blend:.2},
      // spread: he watches the vans go.
      {at:time.spread,do:'place',p:K(-.3,-2.4),ry:PI,pose:'stand'},{at:time.spread+.6,do:'walk',to:K(-.75,-3.55),speed:.7,ry:PI},
      // end: back at his desk; the screen goes dark and he sinks back.
      {at:time.end,do:'place',seat:'dark.chair',pose:'sitLook'},
      {at:time.end+2.4,do:'pose',pose:'sitSlump',blend:.9}],
    // ---- Inside the PC.
    door:[{do:'place',p:P3(-.56,0,-6.02),ry:0,set:{open:0}},
      ...KNOCK.flatMap(t=>[set(t+OPEN_LATE,{open:.55},.9),set(t+OPEN_LATE+1.4,{open:0},.6)]),
      set(CRATE_IN-.4,{open:1},.5),set(CRATE_IN+5.7,{open:0},.6)],
    lib:[{do:'place',p:P(1.4,-4.7),ry:-.25}],
    glowRel:[{do:'place',p:[PX,.35,-3.0],ry:0,set:{on:0}},set(time.inside+.6,{on:1},.8)],
    bot1:[{do:'place',p:P(.25,-5.42),ry:PI,pose:'stand'},
      {at:KNOCK[0]-.2,do:'reach',R:'door.knob',blend:.2},{at:KNOCK[0]+.3,do:'reach',blend:.3},
      {at:KNOCK[0]+1.6,do:'walk',via:[P(-.9,-5.2)],to:P(-3.6,-5.1),speed:1.2},{do:'hide'}],
    bot2:[{do:'place',p:P(.9,-4.3),ry:PI,pose:'stand'},
      {at:KNOCK[0]+2.7,do:'walk',to:P(.25,-5.42),speed:1.0,ry:PI},
      {at:KNOCK[1]-.2,do:'reach',R:'door.knob',blend:.2},{at:KNOCK[1]+.3,do:'reach',blend:.3},
      {at:KNOCK[1]+1.6,do:'walk',via:[P(-.9,-5.2)],to:P(-3.6,-5.1),speed:1.2},{do:'hide'}],
    bot3:[{do:'place',p:P(1.0,-3.4),ry:PI,pose:'stand'},
      {at:KNOCK[1]+2.4,do:'walk',to:P(.25,-5.42),speed:1.0,ry:PI},
      {at:KNOCK[2]-.4,do:'reach',R:'door.knob',blend:.35},{at:KNOCK[2]+.3,do:'reach',blend:.3},
      {at:time.loads-.3,do:'place',p:P(1.2,-3.4),ry:-2.2,pose:'stand'},
      {at:KNOCK[3]-1.6,do:'walk',to:P(.25,-5.42),speed:1.0,ry:PI},
      {at:KNOCK[3]-.2,do:'reach',R:'door.knob',blend:.2},{at:KNOCK[3]+.3,do:'reach',blend:.3}],
    // ---- The distribution hall.
    hallDoor:[{do:'place',p:K(0,-3.95),ry:0,set:{open:1}},set(DOOR_DOWN,{open:0},4.2)],

    pal1:[{do:'place',p:K(-1.6,-2.2),ry:.1}],pal2:[{do:'place',p:K(1.8,-1.4),ry:-.08}],
    van:[{do:'place',p:K(0,-9.1),ry:PI/2,set:{cargoOpen:1}},set(th+6.5,{cargoOpen:0},.25),{at:VAN_GO,do:'drive',from:K(0,-9.1),to:K(0,-35),ry:PI/2,dur:4.5,ease:'in'},{do:'hide'}],
    van2:[{do:'place',p:K(-30,-7.4),ry:0},{at:time.spread+.4,do:'drive',from:K(-30,-7.4),to:K(30,-7.4),dur:5.5},{do:'hide'}],
    van3:[{do:'place',p:K(-60,-7.4),ry:0},{at:time.spread+3.2,do:'drive',from:K(-30,-7.4),to:K(30,-7.4),dur:5.5},{do:'hide'}],
  },
  // The release comes in on a pallet truck pushed by a courier, who leaves it beside liblzma and goes.
  tracks:{
    // hide: Jia Tan wheels the release out of the hall to the truck at the dock.
    hallCrate:[{t:0,attach:{to:'hallJack',socket:'forks',rotation:[0,0,0]},visible:true}],
    jia:[{t:th+1.2,p:[KX,0,-1.4],face:false,ease:'linear'},
      {t:th+4.4,p:[KX,.569583333,-4.45],face:false,ease:'linear'},
      {t:th+4.75,p:[KX,.569583333,-4.45],ry:PI,face:false,ease:'linear'},
      {t:th+5.3,p:[KX,.32,-3.4],face:false,ease:'linear'},
      {t:th+6.4,p:[KX+.7,0,-1.5],face:false,ease:'linear'}],
    hallJack:[{t:0,p:[KX,0,-2.25],ry:-PI/2,face:false,cut:true,release:true,visible:true,set:{tiller:.35},dur:.001},
      {t:th+1.2,p:[KX,0,-2.25],face:false,ease:'linear'},{t:th+2.0,p:[KX,0,-2.95],face:false,ease:'linear'},{t:th+4.4,p:[KX,.7,-5.3],face:false,ease:'linear'},
      {t:th+4.5,attach:{to:'van',socket:'cargo',rotation:[0,PI,0]},face:false}],
    rel:[{t:0,attach:{to:'jackR',socket:'forks',rotation:[0,0,0]},visible:true}],
    jackR:[{t:0,p:[PX,0,-8.6],ry:PI/2,face:false,cut:true,release:true,visible:true,set:{tiller:.35},dur:.001},
      {t:CRATE_IN,p:[PX,0,-8.6],face:false,ease:'linear'},{t:CRATE_IN+3.0,p:[PX,0,-4.2],face:false,ease:'out'}],
    courier:[{t:0,p:[PX,0,-9.45],ry:0,face:false,cut:true,release:true,visible:true,pose:'stand',blend:.001},
      {t:0,reach:{L:'jackR.handleL',R:'jackR.handleR'},reachBlend:.001},
      {t:CRATE_IN,p:[PX,0,-9.45],face:false,ease:'linear'},{t:CRATE_IN,pose:'walk',blend:.25},
      {t:CRATE_IN+3.0,p:[PX,0,-5.05],face:false,ease:'out'},
      {t:CRATE_IN+3.05,pose:'stand',blend:.3},{t:CRATE_IN+3.3,reach:null,reachBlend:.35},
      {t:CRATE_IN+3.7,pose:'walk',blend:.25},{t:CRATE_IN+3.7,ry:PI},
      {t:CRATE_IN+4.4,p:[PX-.3,0,-5.3],ease:'linear'},{t:CRATE_IN+5.6,p:[PX,0,-7.2],ease:'linear'},
      {t:CRATE_IN+7.5,p:[PX,0,-9.6],ease:'linear'},{t:CRATE_IN+7.5,pose:'stand',blend:.2}],
  },
  // Sound: each place has its own bed; actions and designed hits as listed in script.md.
  ambience:{
    a:{beds:[{sound:'amb-apartment-night',gain:.6},{sound:'pc-idle',gain:.35},{sound:'hdd-busy',gain:.45,during:[[tq+3.8,tq+7.2]]}],extras:[]},
    l:{beds:[{sound:'amb-winter-wind',gain:.45},{sound:'amb-apartment-night',gain:.4}],extras:[]},
    j:{beds:[{sound:'amb-fridge-hum',gain:.35},{sound:'drone-dark',gain:.45}],extras:[]},
    p:{beds:[{sound:'pc-idle',gain:.9},{sound:'hdd-busy',gain:.3},{sound:'drone-dark',gain:.25}],extras:[]},
    k:{beds:[{sound:'amb-industrial-hall',gain:.6}],extras:[]},
    x:{beds:[{sound:'amb-night-city',gain:.6}],extras:[]},
    f:{beds:[{sound:'amb-winter-wind',gain:.7}],extras:[]},
  },
  sounds:[
    // quiet: the lamp, the router; the disk working.
    {t:LAMP_OFF-.05,sound:'light-switch',variant:.01,at:'lampA',gain:.7},{t:ROUTER_OFF-.05,sound:'light-switch',variant:.99,at:'router',gain:.6},
    // logins / dig / inside: knocks, each answered half a second late; the cut to the timings.
    ...KNOCK.flatMap(t=>[{t,sound:'door-knock',at:'door',gain:.7},{t:t+OPEN_LATE,sound:'door-creak',at:'door',gain:.6}]),
    {t:tl+4.9,sound:'cut-breath',gain:.35},{t:tl+5.3,sound:'latency-sting',gain:.7},
    // dig: the side panel comes off; into the machine.
    {t:SIDE_OFF,sound:'crate-drag',at:'tower',gain:.35},{t:INTO_PC-.3,sound:'riser-dread',gain:.4},{t:INTO_PC+4.8,sound:'sub-drop',gain:.45},
    // lasse / jia: cuts; tea.
    {t:time.lasse-.15,sound:'cut-breath',gain:.4},{t:time.jia-.15,sound:'cut-breath',gain:.4},{t:LASSE_SIP+.5,sound:'mug-drink',at:'lasse',gain:.6},
    // push: the mail keeps coming.
    ...[.3,1.1,1.9,2.8,3.8,4.9,5.9].map(dt=>({t:time.push+dt,sound:'mail-pop',at:'monL',gain:.35})),
    // keys: the ring slides away and lands on another desk.
    {t:KEYS_PUSH,sound:'keys-jingle',variant:.01,at:'ringL',gain:.55},{t:tk+3.5,sound:'keys-jingle',variant:.99,at:'ringJ',gain:.5},
    // hide: the crate goes out, the van leaves.
    {t:th-.15,sound:'cut-breath',gain:.4},{t:th+1.2,sound:'pallet-jack-roll',at:'hallJack',gain:.6},{t:VAN_GO-.3,sound:'truck-pull-away',at:'van',gain:.8},
    // loads / inside: the door, the crate dragged in, the glow.
    {t:CRATE_IN-.4,sound:'door-creak',at:'door',gain:.7},{t:CRATE_IN+.1,sound:'pallet-jack-roll',at:'jackR',gain:.7},{t:time.inside+.5,sound:'riser-dread',gain:.5},{t:time.inside+3.4,sound:'sub-drop',gain:.5},
    // spread: vans going by outside the door.
    {t:time.spread+1.6,sound:'truck-pull-away',at:'van2',gain:.6},{t:time.spread+4.4,sound:'truck-pull-away',at:'van3',gain:.55},
    // report: the hall door comes down.
    {t:DOOR_DOWN-.1,sound:'garage-door-motor',at:'hallDoor',gain:.8},
    // end: Jia Tan's screen goes dark; out to the street; Andres drinks.
    {t:time.end+2.2,sound:'screen-off',at:'monJ',gain:.7},{t:END_CUT-.15,sound:'cut-breath',gain:.4},{t:END_CUT+1.3,sound:'mug-drink',at:'andres',gain:.5},
  ],
  camera,
};
