import { desktopSetup } from 'hoff-engine/story';

/**
 * Short: the Pentium that could not divide (Thomas Nicely, 1994). Places:
 * - a college quad in summer and autumn (college-campus), with a columned academic hall and wings;
 * - Nicely's office (college-office): Brun's sum on the chalkboard, his PCs, printouts on the floor;
 * - Intel's press room (press-room): a spokesman at the lectern, reporters, flashes;
 * - IBM's shipping bay and later Intel's line (warehouse-dock): a roller door comes down, keychains run on
 *   a belt;
 * - an Intel executive's office (exec-office): the calculator with the bill, the keychains;
 * - inside the chip (chip-die): the division table, five cells empty.
 *
 * Beats are story steps of 4–8 s with one continuous action and at most one cut. One screen, as evidence
 * (the famous division); the other numbers are on paper. Beat times live here; the voice-over is in
 * script.json, the staging and fact notes in script.md. The executive and the spokesman are figures of
 * the company, not portraits of real people.
 */

const cuts=[
  ['open',4.8],['sum',6.0],['new',6.0],['hunt',6.2],['october',6.4],['report',7.0],['soon',6.0],['says',5.0],
  ['knew',6.6],['ibm',7.0],['later',5.8],['bill',4.0],['cells',5.6],['keychain',7.0],
];
let clock=0;
const beats=cuts.map(([id,len])=>{const t=clock;clock+=len;return {id,t,end:clock};});
const time=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const PI=Math.PI;

// Sets: Nicely's office 0, the executive's office 100, the bay 200, the chip 300, the press room 400,
// the college in summer 500 and in autumn 600.
const EX=100,WX=200,DX=300,RX=400,SX=500,OX=600;
const at=(ox)=>(x,z)=>[ox+x,z],at3=(ox)=>(x,y,z)=>[ox+x,y,z];
const E=at(EX),E3=at3(EX),W=at(WX),W3=at3(WX),D3=at3(DX),R=at(RX),R3=at3(RX),S3=at3(SX),O3=at3(OX);
const view=(p,l,fov=46)=>({p,l,fov});
const set=(t,state,dur=.001)=>({do:'set',at:t,state,dur});


// ---- Paper: the two runs side by side, one line differs; printouts for the floor.
function drawRun(machine,last,mark){
  return (ctx,_,w,h)=>{
    ctx.fillStyle='#f2efe4';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#d8d4c8';for(let y=0;y<h;y+=Math.round(h/22))ctx.fillRect(0,y,w,Math.round(h/44));
    ctx.fillStyle='#22201c';ctx.font=`bold ${Math.round(w/14)}px monospace`;ctx.fillText(machine,w*.08,h*.08);
    ctx.font=`${Math.round(w/17)}px monospace`;
    const rows=['1/824633702429','1/824633702431','1/824633702441','1/824633702443','1/824633702461'];
    rows.forEach((r,i)=>{ctx.fillText(r,w*.08,h*(.2+i*.14));ctx.fillText(i===2?last:'1.212659...',w*.08,h*(.26+i*.14));});
    if(mark){ctx.strokeStyle='#c02020';ctx.lineWidth=w/90;ctx.beginPath();ctx.ellipse(w*.42,h*.53,w*.38,h*.06,0,0,PI*2);ctx.stroke();}
  };
}
function drawPrintout(ctx,_,w,h){
  ctx.fillStyle='#f2efe4';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#d8d4c8';for(let y=0;y<h;y+=Math.round(h/22))ctx.fillRect(0,y,w,Math.round(h/44));
  ctx.fillStyle='#3a3630';ctx.font=`${Math.round(w/18)}px monospace`;
  for(let i=0;i<14;i++)ctx.fillText(`${(824633700000+i*137).toLocaleString('en-US')}  ${(1.2126+i*1e-5).toFixed(7)}`,w*.05,h*(.07+i*.065));
}
// Chalk on the board: Brun's sum; the last line is written during `sum`.
function drawBoard(ctx,name,w,h){
  ctx.fillStyle='rgba(236,236,226,.92)';ctx.font='21px "Comic Sans MS", "Chalkboard", cursive';
  ['B = (1/3 + 1/5) + (1/5 + 1/7)','  + (1/11 + 1/13) + (1/17 + 1/19)','  + (1/29 + 1/31) + ...','  = 1.902160...'].forEach((l,i)=>ctx.fillText(l,24,58+i*52));
}
// The one screen: the famous division.
const RED='#ff6050',GREEN='#7ad07a';
const pScreens={
  run:{size:16,lines:[['C:\\TWINS> twins'],['p = 824,633,702,441'],['pairs counted ...']]},
  div:{size:17,lines:[['4195835'],['  / 3145727'],['  = 1.33373906',RED],['486: 1.33382044',GREEN]]},
};
const sScreens={run:{size:16,lines:[['486DX2-66'],['p = 824,633,702,441'],['pairs counted ...']]}};
const upTo=(screen,n)=>screen.lines.slice(0,n).reduce((sum,[text])=>sum+text.length+1,0);
// The calculator's tape.
function drawTape(ctx,_,w,h){
  ctx.fillStyle='#ece6d2';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#3a342c';ctx.font='bold 30px monospace';ctx.fillText('475,000,000.00',14,150);ctx.font='26px monospace';ctx.fillText('T',220,190);ctx.fillRect(14,104,w-28,2);
}

// ---- Times.
const ts=time.sum,tn=time.new,th=time.hunt,to=time.october,tr=time.report;
// The chalk writes the last line of the sum: canvas line 4 runs from x 24 to about 215 of 512 px at
// baseline 214 of 280; the board (2.2 × 1.2, bottom at 0.9) hangs on the right wall facing -X.
const BOARD={x:2.15,z0:-1.5,w:2.16,top:2.08,h:1.16};
const chalkAt=(u,v)=>[BOARD.x-.012,BOARD.top-v*BOARD.h,BOARD.z0+.02+u*BOARD.w];
const W0=ts+.5,W1=ts+3.0;
const chalkTrack=[{t:ts-.1,p:chalkAt(.06,.72),ry:-PI/2,face:false,visible:true,cut:true}];
for(let i=0;i<=24;i++){const f=i/24,u=.12+f*.23,v=.72+Math.sin(i*2.3)*.025;chalkTrack.push({t:W0+f*(W1-W0),p:chalkAt(u,v),ry:-PI/2,face:false});}
chalkTrack.push({t:ts+3.6,p:chalkAt(.35,.76),ry:-PI/2,face:false});
const N_LIFT=tr+.4,N_HANG=tr+3.2;
const EAR_L=[-.532,0,PI/2];
const FLASH=t=>[t+.3,t+1.1,t+1.5,t+2.4,t+3.1,t+3.9,t+4.6,t+5.4];
const empty=[[0,2],[1,1],[3,1],[5,0],[6,0]];

// ---- Shots and the light of their set.
const SETS={c:{light:{preset:'late-afternoon'}},e:{light:{preset:'midday'}},w:{light:{preset:'midday'}},d:{light:{preset:'room-night'},exposure:1.1},
  r:{light:{preset:'midday'}},s:{light:{preset:'midday'}},o:{light:{preset:'late-afternoon'}}};
const camera=[],looks=[];
const shot=(s,t,from,to=from,extra={})=>{camera.push({t,from,to,...extra});looks.push({t,...SETS[s]});};
// open: students cross the college quad toward the main academic hall.
shot('s',time.open,view(S3(-13,6,47),S3(0,1.8,12),68),view(S3(-10,5.5,40),S3(0,2.2,10),66),{ease:'inOut'});
// sum: at the chalkboard he writes the last line; the camera swings to the row of PCs.
shot('c',ts,view([.85,1.9,.55],[2.12,1.43,-.65],60),view([.95,1.85,.45],[2.12,1.4,-.65],58));
shot('c',ts+3.8,view([.3,1.6,.9],[-1.6,1.0,-.7],52),view([-.2,1.55,.8],[-1.85,1.0,-.6],50));
// new: two printouts side by side on his desk, one line circled; the new beige tower behind them.
shot('c',tn,view([.49,1.65,-.93],[.49,.75,-1.06],58),view([.49,1.55,-.92],[.49,.75,-1.06],58),{ease:'inOut'});
// hunt: printouts all over the floor and Nicely kneeling among them; then at the tower with its side off.
shot('c',th,view([1.6,1.5,1.4],[.4,.1,.1],54),view([1.45,1.4,1.2],[.4,.1,0],52));
shot('c',th+2.8,view([-1.12,1.55,-.8],[-.43,1.02,-1.6],50),view([-1.08,1.48,-.9],[-.43,1.02,-1.6],46));
// october: the same quad in autumn, then an unobstructed view of the chip on his desk.
shot('o',to,view(O3(13,5.5,43),O3(0,1.8,12),68),view(O3(10,4.5,38),O3(0,2,10),66),{ease:'inOut'});
shot('c',to+3.0,view([.49,1.38,-.88],[.49,.76,-1.08],42),view([.49,1.25,-.88],[.49,.76,-1.08],38));
// report: on the phone to Intel, then he writes the mail, from across the room.
shot('c',tr,view([-1.2,1.55,.6],[.1,1.1,-1.2],48),view([-1.0,1.5,.4],[.1,1.1,-1.2],46));
// soon: colleagues and students crowd round his PCs.
shot('c',time.soon,view([-1.15,1.85,-1.65],[.2,1.2,-.25],68),view([-1.1,1.8,-1.62],[.2,1.2,-.25],66));
// says: the screen; then the room reacts.
shot('c',time.says,view([.42,1.18,-.92],[.06,1.0,-1.45],44),view([.38,1.14,-1.0],[.06,1.0,-1.45],40));
shot('c',time.says+2.8,view([-1.15,1.85,-1.65],[.2,1.2,-.25],68),view([-1.1,1.8,-1.62],[.2,1.2,-.25],66));
// knew: Intel's press room; reporters from behind, flashes, the spokesman at the lectern.
shot('r',time.knew,view(R3(2.9,1.9,1.8),R3(-.2,1.2,-.8),64),view(R3(2.8,1.85,1.7),R3(-.2,1.2,-.8),62));
// ibm: the shipping bay; the clerk brings the door down.
shot('w',time.ibm,view(W3(2.6,2.2,1.2),W3(0,1.0,-3.0),52),view(W3(-.5,1.6,-.5),W3(.6,1.4,-3.9),50),{ease:'inOut'});
// later: the press room, more flashes; then a padded envelope lands on Nicely's desk.
shot('r',time.later,view(R3(1.7,1.8,-.4),R3(0,1.5,-1.9),48),view(R3(1.6,1.75,-.5),R3(0,1.5,-1.9),46));
shot('c',time.later+3.0,view([1.0,1.4,-.5],[.3,.9,-1.1],44),view([.9,1.35,-.6],[.35,.9,-1.1],40));
// bill: the executive's calculator prints the bill.
shot('e',time.bill,view(E3(.02,1.55,-.65),E3(-.25,.85,-1.0),48),view(E3(.02,1.48,-.62),E3(-.25,.85,-1.0),46));
// cells: inside the chip, over the table to the five empty cells.
shot('d',time.cells,view(D3(4,4.5,7),D3(-1,0,0),50),view(D3(-2.2,1.2,4.2),D3(-3.6,0,2.3),44),{ease:'inOut'});
// keychain: keychains run on a belt; then the back of one on the executive's desk.
shot('w',time.keychain,view(W3(-.85,.95,-.6),W3(-.6,.74,-.2),34),view(W3(-.6,.92,-.58),W3(-.35,.74,-.2),32));
shot('e',time.keychain+3.6,view(E3(.26,.95,-.38),E3(.16,.75,-.55),30),view(E3(.22,.9,-.45),E3(.16,.75,-.55),24));

const desktops=[
  desktopSetup({id:'pc',at:[-.05,.74,-1.4],screens:pScreens,busy:.6}),
  desktopSetup({id:'s1',at:[-1.725,.74,-1.02],ry:PI/2,screens:sScreens}),
  desktopSetup({id:'s2',at:[-1.725,.74,-.07],ry:PI/2,screens:sScreens,busy:.4}),
];
const desktopProps=Object.assign({},...desktops.map(d=>d.props));
const desktopActions=Object.assign({},...desktops.map(d=>d.actions));

export default {
  id:'pentium-fdiv',title:'The Pentium that could not divide',duration:clock,beats,
  sets:{
    c:{location:'college-office',at:[0,0]},e:{location:'exec-office',at:[EX,0]},w:{location:'warehouse-dock',at:[WX,0]},d:{location:'chip-die',at:[DX,0]},
    r:{location:'press-room',at:[RX,0]},
    s:{location:'college-campus',at:[SX,0]},
    o:{location:'college-campus',at:[OX,0],options:{autumn:true}},
  },
  post:{bloomStrength:0,vignette:.28,grain:.03},
  looks,
  cast:{
    studentA:{appearance:{seed:'college-walker-a',build:'lean',outfit:'workshirt'},hair:'ponytail',top:'#637a84',bottom:'#333d4b'},
    studentB:{appearance:{seed:'college-walker-b',build:'regular',outfit:'tee'},hair:'short',top:'#9a6a4e',bottom:'#45434a'},
    nicely:{texturedSkin:true,appearance:{seed:'nicely-twins',build:'regular',face:'lined',outfit:'jacket'},hair:'short',skin:'#ecc4a4',hairColor:'#a8a4a0',top:'#7a6a58',bottom:'#4a4640',style:{tie:'#3a4a6a',shirt:'#e8e4d8'}},
    // Colleagues and students who come to look.
    c1:{texturedSkin:true,appearance:{seed:'colleague-1',build:'lean',face:'oval',outfit:'workshirt'},hair:'ponytail',skin:'#d9ae8c',hairColor:'#5a3422',top:'#8a4a4a',bottom:'#3a3a44'},
    c2:{texturedSkin:true,appearance:{seed:'colleague-2',build:'regular',face:'round',outfit:'tee'},hair:'short',skin:'#a46c50',hairColor:'#1a1410',top:'#4a6a8a',bottom:'#34363c'},
    c3:{texturedSkin:true,appearance:{seed:'colleague-3',build:'heavy',face:'angular',outfit:'jacket'},hair:'bald',skin:'#e6bf9e',hairColor:'#8a8078',top:'#6a6050',bottom:'#3a3830',style:{tie:'#6a2a24',shirt:'#ece6d6'}},
    c4:{texturedSkin:true,appearance:{seed:'colleague-4',build:'lean',face:'tapered',outfit:'hoodie'},hair:'short',skin:'#f0cdb0',hairColor:'#c8a060',top:'#3a5a3a',bottom:'#3a4a66'},
    // Intel's spokesman and the reporters.
    spokes:{texturedSkin:true,appearance:{seed:'intel-spokesman',build:'regular',face:'sculpted',outfit:'jacket'},hair:'short',skin:'#e4b898',hairColor:'#3a3028',top:'#2a2e38',bottom:'#2a2e38',style:{tie:'#7a1a1a',shirt:'#f0f0ea'}},
    r1:{texturedSkin:true,appearance:{seed:'reporter-1',face:'sculpted',build:'regular',outfit:'jacket'},hair:'short',top:'#5a5a62',style:{shirt:'#e8e4d8'}},
    r2:{texturedSkin:true,appearance:{seed:'reporter-2',face:'oval',build:'lean',outfit:'workshirt'},hair:'ponytail',top:'#7a5a4a'},
    r3:{texturedSkin:true,appearance:{seed:'reporter-3',face:'lined',build:'regular',outfit:'tee'},hair:'buzz',top:'#3a4a5a'},
    r4:{texturedSkin:true,appearance:{seed:'reporter-4',face:'round',build:'heavy',outfit:'jacket'},hair:'bald',top:'#4a4a40',style:{shirt:'#e8e4d8'}},
    r5:{texturedSkin:true,appearance:{seed:'reporter-5',face:'tapered',build:'lean',outfit:'hoodie'},hair:'short',top:'#6a3a3a'},
    exec:{texturedSkin:true,appearance:{seed:'intel-exec',build:'regular',face:'sculpted',outfit:'jacket'},hair:'short',skin:'#e4b898',hairColor:'#3a3028',top:'#2a2e38',bottom:'#2a2e38',style:{tie:'#7a1a1a',shirt:'#f0f0ea'}},
    clerk:{texturedSkin:true,appearance:{seed:'dock-clerk',build:'athletic',face:'round',outfit:'workshirt'},hair:'short',skin:'#c89070',hairColor:'#2a2220',top:'#4a5a78',bottom:'#3a3a40'},
  },
  props:{
    board:{kind:'chalkboard',options:{drawBoard}},chalk:{kind:'marker',options:{forward:true,color:'#f0f0e8'}},
    ...desktopProps,
    runP:{kind:'sheet',options:{drawPage:drawRun('PENTIUM','1.212659624747',true),width:.21,depth:.28,pixels:512}},
    run4:{kind:'sheet',options:{drawPage:drawRun('486DX2','1.212659629408',false),width:.21,depth:.28,pixels:512}},
    ...Object.fromEntries([0,1,2,3,4,5,6].map(i=>[`f${i}`,{kind:'sheet',options:{drawPage:drawPrintout,width:.21,depth:.28,pixels:256}}])),
    chip:{kind:'cpuChip'},
    nPhone:{kind:'deskPhone'},nHandset:{kind:'handset'},nCord:{kind:'cable',options:{radius:.0019,color:'#d8c2ae',sound:null,coil:{radius:.0052,pitch:.0065}}},
    env:{kind:'paddedEnvelope'},
    flashA:{kind:'cameraFlash'},flashB:{kind:'cameraFlash'},flashC:{kind:'cameraFlash'},
    door:{kind:'rollerDoor'},pal1:{kind:'cartonPallet'},pal2:{kind:'cartonPallet',options:{ny:2}},pal3:{kind:'cartonPallet'},
    belt:{kind:'conveyor',options:{length:5,width:.4}},
    ...Object.fromEntries([0,1,2,3,4,5].map(i=>[`k${i}`,{kind:'chipKeychain'}])),
    calc:{kind:'printingCalculator',options:{drawTape}},
    key1:{kind:'chipKeychain'},key2:{kind:'chipKeychain',options:{flipped:true,back:['Bad companies are','destroyed by crises.','Good companies','survive them.','Great companies are','improved by them.','','– Andy Grove']}},
    lut:{kind:'cellTable',options:{cols:22,rows:12,pitch:.5,empty,die:false}},
  },
  actions:{
    studentA:[{do:'place',p:[SX-5,0,22],ry:PI/2},{do:'walk',to:[SX+1,0,22],speed:1.2,planted:true},{at:to,do:'place',p:[OX+5,0,22],ry:-PI/2},{do:'walk',to:[OX+1,0,22],speed:1.2,planted:true}],
    studentB:[{do:'place',p:[SX+1,0,14],ry:PI},{do:'walk',to:[SX+1,0,8],speed:1.2,planted:true},{at:to,do:'place',p:[OX-4,0,22],ry:PI/2},{do:'walk',to:[OX,0,22],speed:1.2,planted:true}],
    // ---- Nicely's office.
    board:[{do:'place',p:[2.17,.9,-.4],ry:-PI/2,set:{board:'brun',write:0,band:[.6,.85]}},set(W0,{write:.44},W1-W0),set(W1+.05,{write:1})],
    ...desktopActions,
    pc:[...desktopActions.pc,set(time.says,{screen:'div',typed:upTo(pScreens.div,2)}),set(time.says+.4,{typed:upTo(pScreens.div,4)},1.6)],
    pcBox:[...desktopActions.pcBox,set(th+3.3,{open:1},.6)],
    runP:[{do:'place',p:[.35,-1.06],ry:.05}],run4:[{do:'place',p:[.61,-1.06],ry:-.04}],
    f0:[{do:'hide'},{at:th,do:'place',p:[.3,-.1],ry:.3,visible:true},{at:to,do:'hide'}],
    f1:[{do:'hide'},{at:th,do:'place',p:[.6,.25],ry:-.6,visible:true},{at:to,do:'hide'}],
    f2:[{do:'hide'},{at:th,do:'place',p:[-.1,.3],ry:1.2,visible:true},{at:to,do:'hide'}],
    f3:[{do:'hide'},{at:th,do:'place',p:[.9,-.3],ry:.1,visible:true},{at:to,do:'hide'}],
    f4:[{do:'hide'},{at:th,do:'place',p:[-.4,-.2],ry:-.4,visible:true},{at:to,do:'hide'}],
    f5:[{do:'hide'},{at:th,do:'place',p:[.15,.6],ry:.8,visible:true},{at:to,do:'hide'}],
    f6:[{do:'hide'},{at:th,do:'place',p:[.75,.7],ry:-.2,visible:true},{at:to,do:'hide'}],
    chip:[{do:'hide'},{at:to,do:'place',p:[.49,-1.08],ry:.4,visible:true}],
    nPhone:[{do:'place',p:[-.42,-1.2],ry:0}],
    nHandset:[{do:'attach',to:'nPhone',socket:'cradle',by:'grip'},
      {at:N_LIFT,do:'attach',to:'nicely',socket:'earL',by:'ear',rotation:EAR_L,orient:true,travel:.55,arc:.18},
      {at:N_HANG,do:'attach',to:'nPhone',socket:'cradle',by:'grip',travel:.5,arc:.03}],
    nCord:[{do:'set',state:{from:'nHandset.port',to:'nPhone.port',packet:0}}],
    env:[{do:'hide'},{at:time.later+2.9,do:'place',p:[1.4,1.25,-.7],ry:.4,visible:true},{at:time.later+2.95,do:'place',p:[.5,-1.12],ry:-.3,travel:.35,arc:.1}],
    chalk:[{do:'hide'}],
    nicely:[
      // open (off camera) and sum: at the board, writing the last line; then he turns to his PCs.
      {do:'place',p:[1.56,-.92],ry:PI/2,pose:'stand'},
      {at:ts-.1,do:'reach',R:'chalk.grip',blend:.001},
      {at:ts+3.7,do:'reach',blend:.4},{at:ts+3.9,do:'look',at:'s1.top'},
      // new: at his desk over the two printouts.
      {at:tn,do:'place',seat:'college.chair',pose:'sitRest'},{do:'look',at:'runP.center'},
      // hunt: kneeling among printouts on the floor; then at the tower, the side panel off.
      {at:th,do:'place',p:[.6,.35],ry:PI,pose:'kneel'},{do:'look',at:'f3.center'},
      {at:th+2.8,do:'place',p:[-.95,-1.6],ry:PI/2,pose:'stand'},{at:th+2.85,do:'reach',L:'pcBox.sideNear',blend:.25},{at:th+3.1,do:'reach',L:'pcBox.side',blend:.2},
      {at:th+3.7,do:'reach',blend:.4},{at:th+3.8,do:'look',at:'pcBox.socket'},
      // october: over the chip on his desk.
      {at:to,do:'place',seat:'college.chair',pose:'sitRest'},{do:'look',at:'chip.top'},
      // report: on the phone, then he writes.
      {at:tr,do:'look',at:null},{at:tr,do:'pose',pose:'sit',blend:.3},
      {at:N_LIFT-.4,do:'reach',L:'nHandset.over',blend:.25},{at:N_LIFT-.15,do:'reach',L:'nHandset.grip',blend:.15},
      {at:N_LIFT,do:'pose',pose:'sitPhoneL',reach:{L:'nHandset.grip'},blend:.5},
      {at:N_HANG-.3,do:'pose',pose:'sit',reach:{L:'nHandset.grip'},blend:.25},{at:N_HANG+.3,do:'reach',blend:.25},
      {at:N_HANG+.6,do:'type',on:'pcKeys',blend:.35},
      // soon / says: colleagues round him; the answer comes up.
      {at:time.soon,do:'type',on:'pcKeys',blend:.3},{at:time.says+.8,do:'pose',pose:'sitShock',blend:.3},
      // later: the envelope.
      {at:time.later,do:'pose',pose:'sit',blend:.3},{at:time.later+3.3,do:'look',at:'env.grip'},{at:time.later+3.7,do:'pose',pose:'sitSmug',blend:.5}],
    c1:[{do:'hide'},{at:time.soon,do:'place',p:[-.6,.6],ry:PI,pose:'walk',visible:true},{do:'walk',to:[-.45,-.6],speed:1.0,ry:PI*.95},{do:'pose',pose:'point',blend:.4},
      {at:time.says+2.8,do:'pose',pose:'surprised',blend:.25},{at:time.knew,do:'hide'}],
    c2:[{do:'hide'},{at:time.soon,do:'place',p:[.75,-.55],ry:-PI*.85,pose:'stand',visible:true},{do:'pose',pose:'armsCrossed',blend:.4},
      {at:time.says+2.8,do:'pose',pose:'facepalm',blend:.3},{at:time.knew,do:'hide'}],
    c3:[{do:'hide'},{at:time.soon,do:'place',p:[.6,.9],ry:PI,pose:'walk',visible:true},{do:'walk',to:[.7,.1],speed:.9,ry:PI},{do:'pose',pose:'lookDown',blend:.4},
      {at:time.says+2.8,do:'pose',pose:'shrug',blend:.3},{at:time.knew,do:'hide'}],
    c4:[{do:'hide'},{at:time.soon,do:'place',p:[-1.0,-.3],ry:PI*.7,pose:'stand',visible:true},{do:'pose',pose:'pointFwd',blend:.4},
      {at:time.says+2.8,do:'pose',pose:'surprised',blend:.3},{at:time.knew,do:'hide'}],
    // ---- Intel's press room.
    spokes:[{do:'place',p:R(0,-2.0),ry:0,pose:'stand'},{at:time.knew+.5,do:'pose',pose:'shrug',blend:.5},{at:time.knew+2.5,do:'pose',pose:'pointFwd',blend:.5},
      {at:time.later,do:'pose',pose:'stand',blend:.4},{at:time.later+1.2,do:'pose',pose:'armsCrossed',blend:.6}],
    r1:[{do:'place',seat:'press.s0',ry:PI,pose:'sit'},{do:'look',at:'spokes.head'},{do:'pose',pose:'sit',reach:{L:'flashA.gripL',R:'flashA.gripR'},blend:.001}],r2:[{do:'place',seat:'press.s1',ry:Math.atan2(.5,-2.2),pose:'sit'},{do:'look',at:'spokes.head'},{do:'pose',pose:'sit',reach:{L:'flashB.gripL',R:'flashB.gripR'},blend:.001}],r3:[{do:'place',seat:'press.s6',ry:Math.atan2(-.5,-3.2),pose:'sit'},{do:'look',at:'spokes.head'},{do:'pose',pose:'sit',reach:{L:'flashC.gripL',R:'flashC.gripR'},blend:.001}],
    r4:[{do:'place',seat:'press.s5',pose:'sit'}],r5:[{do:'place',seat:'press.s7',pose:'sit'}],
    flashA:[{do:'attach',to:'r1',socket:'eyes',by:'viewfinder'},{do:'set',state:{fire:[...FLASH(time.knew),...FLASH(time.later)]}}],
    flashB:[{do:'attach',to:'r2',socket:'eyes',by:'viewfinder'},{do:'set',state:{fire:[...FLASH(time.knew+.55),...FLASH(time.later+.4)]}}],
    flashC:[{do:'attach',to:'r3',socket:'eyes',by:'viewfinder'},{do:'set',state:{fire:[...FLASH(time.knew+.9),...FLASH(time.later+.75)]}}],
    // ---- The bay: IBM stops shipping; later Intel's line makes keychains.
    door:[{do:'place',p:W(0,-3.95),ry:0,set:{open:1}},set(time.ibm+3.4,{open:0},3.8)],
    pal1:[{do:'place',p:W(-1.3,-2.4),ry:.1}],pal2:[{do:'place',p:W(.1,-2.9),ry:-.05}],pal3:[{do:'place',p:W(-2.6,1.6),ry:.2}],
    clerk:[{do:'place',p:W(.9,-.4),ry:PI,pose:'stand'},
      {at:time.ibm+.6,do:'walk',to:W(1.65,-3.55),speed:1.3,ry:PI},
      {at:time.ibm+2.8,do:'reach',R:'door.buttonNear',blend:.25},{at:time.ibm+3.2,do:'reach',R:'door.button',blend:.15},
      {at:time.ibm+3.7,do:'reach',blend:.4},{at:time.ibm+3.9,do:'pose',pose:'armsCrossed',blend:.5},
      {at:time.keychain,do:'place',p:W(-.6,.9),ry:PI,pose:'lookDown'}],
    belt:[{do:'place',p:W3(-.8,.72,-.2),ry:0,set:{run:0}},set(time.keychain,{run:.35})],
    ...Object.fromEntries([0,1,2,3,4,5].map(i=>[`k${i}`,[{do:'place',p:W3(-1.6+i*.22,.73,-.2+((i*7)%3-1)*.06),ry:i*.7},
      {at:time.keychain,do:'place',p:W3(-1.6+i*.22+1.2,.73,-.2+((i*7)%3-1)*.06),ry:i*.7,travel:3.6}]])),
    // ---- The executive's office.
    calc:[{do:'place',p:E3(-.25,.74,-1.0),ry:PI,set:{feed:0,key:'none'}},
      ...[[.3,6],[.7,9],[1.1,13],[1.4,15]].map(([dt,k])=>[set(time.bill+dt,{key:k}),set(time.bill+dt+.12,{key:'none'})]).flat(),
      set(time.bill+1.5,{feed:1},1.0)],
    key1:[{do:'place',p:E(.05,-.62),ry:.4}],key2:[{do:'place',p:E(.16,-.55),ry:-.2}],
    exec:[{do:'place',seat:'exec.chair',pose:'sitRest'},
      {at:time.bill-.45,do:'reach',R:'calc.key6',blend:.35},
      {at:time.bill+.55,do:'reach',R:'calc.key9',blend:.2},{at:time.bill+.95,do:'reach',R:'calc.key13',blend:.2},{at:time.bill+1.3,do:'reach',R:'calc.key15',blend:.15},
      {at:time.bill+1.55,do:'pose',pose:'sitRest',blend:.35}],
    // ---- Inside the chip.
    lut:[{do:'place',p:[DX,0],ry:0,set:{lit:0,flag:0}},set(time.cells,{lit:1},1.4),set(time.cells+2.8,{flag:1},.4)],
  },
  tracks:{chalk:chalkTrack},
  // Sound: see script.md.
  ambience:{
    c:{beds:[{sound:'amb-classroom-quiet',gain:.5},{sound:'fluorescent-buzz',gain:.25},{sound:'pc-fan-drives',gain:.35}],extras:[]},
    e:{beds:[{sound:'amb-empty-office',gain:.5}],extras:[]},
    w:{beds:[{sound:'amb-warehouse',gain:.5}],extras:[]},
    d:{beds:[{sound:'chip-hum',gain:.4}],extras:[]},
    r:{beds:[{sound:'amb-empty-office',gain:.35}],extras:[]},
    s:{beds:[{sound:'amb-birds',gain:.12}],extras:[]},o:{beds:[{sound:'amb-dusk-birds',gain:.18}],extras:[]},
  },
  sounds:[
    {t:time.new-.1,sound:'swipe-bright',gain:.3},{t:time.new+.6,sound:'floppy-seek',at:'pcBox',gain:.6},{t:time.new+1.6,sound:'wrong-hit',gain:.35},
    {t:th-.1,sound:'swipe-bright',gain:.3},{t:th+3.0,sound:'crate-drag',at:'pcBox',gain:.25},
    {t:to-.1,sound:'swipe-bright',gain:.35},{t:to+3.4,sound:'wrong-hit',gain:.45},
    {t:N_LIFT-.05,sound:'phone-old',variant:.01,at:'nPhone',gain:.7},{t:N_HANG+.4,sound:'phone-old',variant:.99,at:'nPhone',gain:.6},
    {t:time.says+2.0,sound:'pc-speaker-beep',at:'pc',gain:.5},{t:time.says+2.05,sound:'wrong-hit',gain:.6},
    {t:time.knew-.1,sound:'swipe-bright',gain:.35},
    // Each flash: the shutter and the flash of that reporter's camera.
    ...[['flashA',0,0],['flashB',.55,.4],['flashC',.9,.75]].flatMap(([id,dk,dl],i)=>[...FLASH(time.knew+dk),...FLASH(time.later+dl)].map((t,j)=>({t:t-.05,sound:'camera-shutter-flash',variant:((i*7+j*3)%10)/10,at:id,gain:.45}))),
    {t:time.ibm-.1,sound:'swipe-bright',gain:.35},{t:time.ibm+3.2,sound:'button-chunky',at:'door',gain:.7},{t:time.ibm+3.4,sound:'roller-door-close',at:'door',gain:.8},
    {t:time.later-.1,sound:'swipe-bright',gain:.3},{t:time.later+3.25,sound:'envelope-drop',at:'env',gain:.7},
    {t:time.bill-.1,sound:'swipe-bright',gain:.3},{t:time.bill+1.55,sound:'calc-electric',at:'calc',gain:.8},{t:time.bill+2.1,sound:'bill-thud',gain:.6},
    {t:time.cells-.1,sound:'swipe-bright',gain:.35},{t:time.cells,sound:'cell-sweep',gain:.5},{t:time.cells+2.9,sound:'cell-alarm',gain:.6},
    {t:time.keychain-.1,sound:'swipe-bright',gain:.3},{t:time.keychain+3.7,sound:'keys-table',at:'key1',gain:.6},
  ],
  camera,
};
