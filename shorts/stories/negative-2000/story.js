const cuts=[["metric",5.5],["form",4.4],["rewrite",6.4],["faster",4.7],["minus",5.9],["end",5.8]];
let duration=0;
const beats=cuts.map(([id,n])=>{const t=duration; duration+=n; return {id,t,end:duration};});
const T=Object.fromEntries(beats.map(b=>[b.id,b.t]));
const office=22, y=.74;
const A=(x,z,h=y)=>[x,h,z], B=(x,z,h=y)=>[office+x,h,z];
const view=(p,l,fov)=>({p,l,fov});
const shot=(id,from,to=from)=>({t:T[id],from,to});
const place=(p,more={})=>({do:'place',p,...more});
const set=(at,state)=>({do:'set',at,state,dur:.001});
const print=(ctx,key,w,h)=>{
 const filled=key.startsWith('ink'), end=key==='folder';
 ctx.fillStyle='#efe5cb';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#382f26';ctx.textBaseline='top';
 const text=(s,x,y,size,weight='')=>{ctx.font=weight+' '+Math.round(w*size)+'px monospace';ctx.fillText(s,w*x,h*y);};
 const line=(x,a,b,d)=>{ctx.beginPath();ctx.moveTo(w*x,h*a);ctx.lineTo(w*b,h*d);ctx.stroke();};
 ctx.strokeStyle='#7d715d';ctx.lineWidth=w*.004;
 text(end?'ENGINEERING':'LISA PROJECT',.10,.10,.065,'bold');
 text('WEEKLY PROGRESS',.10,.168,.044);
 line(.10,.24,.90,.24);
 text('ENGINEER: BILL ATKINSON',.10,.30,.043);
 text('WEEK ENDING: FRIDAY',.10,.38,.043);
 text('LINES OF CODE WRITTEN',.10,.48,.044,'bold');
 ctx.strokeRect(.10*w,.54*h,.80*w,.18*h);
 if(filled){
  const n=Number(key.slice(3))||5;
  ctx.save();ctx.translate(w*.18,h*.57);ctx.rotate(-.045);
  ctx.font='italic bold '+Math.round(w*.193)+'px cursive';ctx.fillStyle='#284665';
  ctx.fillText('−2000'.slice(0,n),0,0,w*.69);ctx.restore();
 }
 line(.10,.84,.90,.84);text('ENGINEERING  /  INTERNAL',.10,.87,.035);
};
const slide=(start,points)=>points.map(([d,p,ry=0])=>({t:start+d,p,ry,face:false,ease:'inOut'}));
const handover=T.end+.4, written=T.minus+3.15;
const draft=A(.29,-.92,.743), report=B(.25,-.61,.776);
const tips=[.22,.25,.285,.318,.35,.386];
const inkAt=i=>written+.28*i;
export default {
 id:'negative-2000',title:'Minus Two Thousand Lines',duration,beats,
 sets:{
  lab:{location:'studio',at:[0,0]},
  manager:{location:'exec-office',at:[office,0]},
  exterior:{location:'block-exterior',at:[48,0],options:{facade:'brick',floors:3,bays:7,ground:'asphalt',trees:true}},
 },
 post:{grain:.025,vignette:.25,analog:.44},
 looks:[{t:0,light:{preset:'late-afternoon'}},{t:T.form,light:{preset:'office-morning'}},{t:T.end,light:{preset:'late-afternoon'}}],
 cast:{
  bill:{texturedSkin:true,appearance:{seed:'atkinson-lisa-1982',build:'lean',face:'angular',outfit:'workshirt'},hair:'short',skin:'#e0b79b',hairColor:'#4d3729',top:'#73443a',bottom:'#47464c'},
  manager:{texturedSkin:true,appearance:{seed:'lisa-manager',face:'lined',outfit:'jacket'},hair:'short',skin:'#dcb19b',hairColor:'#4c463b',top:'#49443a',bottom:'#49443a',style:{tie:'#754037',shirt:'#e8ddd0'}},
 },
 props:{
  blankPile:{kind:'paperStack',options:{width:.22,depth:.30,height:.025,drawTop:(c,w,h)=>print(c,'blank',w,h)}},
  blank:{kind:'sheet',options:{drawPage:print}},
  submitted:{kind:'sheet',options:{drawPage:print}},
  marker:{kind:'marker',options:{color:'#253e5a'}},
  keys:{kind:'keyboard'},crt:{kind:'crt',options:{style:'green',screens:{work:{size:13,lines:[['QUICKDRAW / REGION TEST'],['BUILD COMPLETE'],['RUNNING BENCHMARK...']]},done:{size:13,lines:[['QUICKDRAW / REGION TEST'],['BUILD COMPLETE'],['TESTS PASSED']]}}}},
  inbox:{kind:'paperStack',options:{width:.25,depth:.32,height:.035,drawTop:(c,w,h)=>print(c,'folder',w,h)}},
 },
 actions:{
  bill:[{do:'place',p:[1.35,.13],ry:-Math.PI/2,pose:'stand'},{do:'walk',at:T.form+.65,via:[[.44,.05]],to:[.29,-.32],speed:1.0,ry:Math.PI,endPose:'readPlan'}, {do:'reach',at:T.form+2.6,R:'blank.edge',blend:.5},{do:'reach',at:T.form+3.7,blend:.28},{do:'place',at:T.rewrite,seat:'studio.chair',pose:'sit'}, {do:'pose',at:T.rewrite+.45,pose:'sitType',blend:.45},{do:'pose',at:T.faster+2.1,pose:'sitLook',blend:.4},{do:'place',at:T.minus,p:[.29,-.36],ry:Math.PI,pose:'readPlan'},{do:'reach',at:written-.65,R:'marker.grip',blend:.5},{do:'reach',at:written+1.6,blend:.42}],
  manager:[{do:'place',seat:'exec.chair',pose:'sit'},{do:'reach',at:T.end+1.6,R:'submitted.edge',blend:.5},{do:'reach',at:T.end+3.0,blend:.45},{do:'pose',at:T.end+3.0,pose:'sitLook',blend:.45}],
  blankPile:[place(A(.57,-1.15))],
  blank:[place(A(.57,-1.15,.773)),...Array.from({length:5},(_,i)=>set(inkAt(i),{page:'ink'+(i+1)}))],
  submitted:[place(B(.46,-.40,.744),{set:{page:'ink5'}})],
  marker:[place(A(.52,-.74,.744),{ry:.5})],
  keys:[place(A(-.38,-.88))],
  crt:[place(A(-.43,-1.25),{set:{screen:'work',typed:22}}),{do:'set',at:T.rewrite+.75,state:{typed:99},dur:2.4},set(T.faster+1.6,{screen:'done',typed:99})],
  inbox:[place(B(.25,-.61),{ry:0})],
 },
 tracks:{
  blank:slide(T.form,[[2.7,A(.57,-1.15,.773)],[3.75,draft]]),
  submitted:slide(handover,[[.02,B(.46,-.40,.744)],[1.35,report]]),
  marker:[{t:written-.75,p:A(.52,-.74,.744),ry:.5,face:false,ease:'inOut'},...tips.map((x,i)=>({t:inkAt(i)-.1,p:A(x,-.86,.80+(i%2)*.012),ry:-.65,face:false,ease:'inOut'})),{t:written+2.45,p:A(.49,-.80,.744),ry:.5,face:false,ease:'inOut'}],
 },
 camera:[
  shot('metric',view([51,3.1,14],[48,2.4,0],52),view([49.5,2.9,10],[48,2.4,0],49)),
  shot('form',view([1.52,1.52,.40],[.53,.91,-.9],47),view([.82,1.38,-.14],[.42,.82,-.99],43)),
  shot('rewrite',view([1.17,1.44,.58],[.02,1.15,-.62],49),view([.96,1.39,.47],[.00,1.13,-.61],45)),
  shot('faster',view([-.09,1.16,-.49],'crt.display',45),view([-.20,1.11,-.61],'crt.display',40)),
  shot('minus',view([.31,2.15,-.68],draft,23),view([.30,1.98,-.75],draft,21)),
  shot('end',view(B(1.05,.26,1.37),B(.16,-.60,.91),47),view(B(.74,-.03,1.24),B(.24,-.60,.84),43)),
 ],
 sounds:[
  {t:T.form+2.67,sound:'paper-slide',gain:.35},
  ...[.75,1,1.2,1.45,1.76,2.1,2.48,2.7].map(d=>({t:T.rewrite+d,sound:'keystroke',gain:.33})),
  {t:handover+.15,sound:'paper-slide',gain:.32},
 ],
};
