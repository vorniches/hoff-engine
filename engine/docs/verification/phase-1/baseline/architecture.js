import * as THREE from 'three';
import { palette as m, random, range, surface } from './procedural.js';
import { getRandomState } from './procedural.js';

export function buildNeighborhood(batch, scene) {
  const footprints=[];
  function building(x,z,width,floors,rotation=0,depth=12) {
    globalThis.migrationInventory.push({kind:'building',args:Array.from(arguments).map(v=>v?.isMaterial?Object.entries(m).find(([,mat])=>mat===v)[0]:v),seed:getRandomState()});
    const height=floors*3.45+.7, front=depth/2;
    footprints.push({x,z,width,depth,height,rotation});
    batch.local(x,z,rotation,()=>{
      const b=(mat,x,y,z,w,h,d,ry=0)=>batch.box(mat,x,y,z,w,h,d,ry);
      // The solid core ends behind the recesses; the facade has actual openings.
      b(m.wall,0,height/2,-.48,width,height,depth-.96);
      b(m.plinth,0,.45,0,width+.06,.9,depth+.04);
      b(m.ledge,0,height,0,width+.4,.22,depth+.35);
      b(m.dark,0,height+.19,0,width+.5,.13,depth+.45);
      b(m.snow,0,height+.3,0,width+.55,.08,depth+.5);
      const columns=Math.round(width/10), step=width/columns;
      function ordinaryWindow(wx,y,w=1.24,h=1.6,back=false) {
        const f=back?-front-.35:front, sign=back?-1:1, frame=random()<.17?m.oldFrame:m.frame;
        b(m.recess,wx,y,f-sign*.3,w+.15,h+.13,.08);
        const glass=random()<.015?m.warm:random()<.5?m.glassBlack:m.glassGrey;
        b(glass,wx,y,f-sign*.18,w,h,.055);
        for(const side of [-1,1])b(frame,wx+side*(w/2+.03),y,f-sign*.1,.065,h+.15,.14);
        for(const side of [-1,1])b(frame,wx,y+side*(h/2+.04),f-sign*.1,w+.15,.07,.14);
        b(frame,wx+w*.08,y,f-sign*.07,.04,h,.06);
        if(random()<.35)b(frame,wx,y+h*.17,f-sign*.07,w,.028,.045);
        if(random()<.32)b(m.curtain,wx-w*.36,y,f-sign*.14,w*.16,h*.96,.018);
        b(m.ledge,wx,y-h/2-.1,f,w+.3,.07,.35);
        b(m.snow,wx,y-h/2-.055,f+sign*.06,w+.32,.025,.37);
      }
      for(let row=0;row<floors;row++) {
        const y=2.1+row*3.45;
        // Horizontal masonry bands and vertical piers surround the loggia openings.
        b(m.wall,0,y-1.15,front-.25,width,.92,.5);
        b(m.wall,0,y+1.13,front-.25,width,.82,.5);
        for(let col=0;col<columns;col++) {
          const cx=-width/2+step*(col+.5), balconyX=cx-.62, bw=step*.65;
          b(m.wall,cx-step/2+.24,y,front-.25,.48,1.6,.5);
          b(m.wall,cx+step*.22,y,front-.25,.5,1.6,.5);
          b(m.wall,cx+step*.47,y,front-.25,.46,1.6,.5);
          const panel=[m.panel,m.panel,m.panelGrey,m.panelFaded][Math.floor(random()*4)];
          const enclosed=random()>.1;
          const protrude=.65+range(-.06,.08);
          b(m.concrete,balconyX,y-1.3,front+.37,bw+.17,.15,1.75);
          b(m.snow,balconyX,y-1.207,front+.4,bw+.19,.04,1.78);
          b(m.recess,balconyX,y+.04,front-.33,bw-.08,2.2,.08);
          b(panel,balconyX,y-.77,front+protrude,bw,.89,.12);
          for(const side of [-1,1])b(panel,balconyX+side*bw/2,y-.77,front+.18,.09,.89,1.02);
          if(enclosed) {
            const panes=5+(col%2), pw=bw/panes;
            for(let pane=0;pane<panes;pane++) {
              const px=balconyX-bw/2+pw*(pane+.5);
              b(random()<.18?m.glassGrey:random()<.025?m.warm:m.glass,px,y+.35,front+protrude-.055,pw-.052,1.36,.035);
              b(random()<.12?m.oldFrame:m.frame,px-pw/2,y+.35,front+protrude,.043,1.47,.07);
              if(random()<.22)b(m.curtain,px+pw*.26,y+.34,front+protrude-.035,pw*.27,1.31,.018);
              if(random()<.28)b(m.dark,px,y+.2,front+protrude+.014,pw-.06,.024,.03);
            }
            b(m.frame,balconyX,y+1.08,front+protrude,bw+.07,.06,.08);
            b(m.frame,balconyX,y-.36,front+protrude,bw+.07,.055,.09);
            for(const side of [-1,1]) {
              b(m.glassBlack,balconyX+side*bw/2,y+.35,front+.18,.035,1.34,1.01);
              b(m.frame,balconyX+side*bw/2,y+.35,front-.28,.05,1.45,.06);
            }
          } else {
            for(let p=0;p<10;p++)b(m.metal,balconyX-bw/2+p*bw/9,y-.6,front+protrude,.025,1.12,.03);
            b(m.metal,balconyX,y-.04,front+protrude,bw,.04,.05);
          }
          ordinaryWindow(cx+step*.355,y+.12,1.1,1.55);
          if(random()<.24) {
            const ax=cx+step*.35;
            b(m.ac,ax,y-.99,front+.23,.66,.43,.43);
            b(m.dark,ax-.1,y-.99,front+.454,.27,.27,.014);
            for(let p=0;p<4;p++)b(m.ledge,ax+.2,y-1.12+p*.075,front+.46,.2,.015,.02);
          }
        }
      }
      for(let col=0;col<columns;col++) {
        const x=-width/2+step*(col+.5);
        if(col%2===0) {
          b(m.recess,x+1.3,.9,front+.03,1.15,1.8,.06);
          b(m.ledge,x+1.3,1.99,front+.65,2.4,.13,1.6);
          b(m.snow,x+1.3,2.08,front+.65,2.45,.05,1.65);
          for(let k=0;k<3;k++)b(m.concrete,x+1.3,.09+k*.09,front+1.2-k*.25,2.1,.14,.4);
        }
        if(col%3===1) {
          b(m.concrete,x,height+.65,-.7,1.6,.85,1.6);
          b(m.dark,x,height+1.11,-.7,1.92,.14,1.9);
          b(m.snow,x,height+1.2,-.7,1.95,.045,1.95);
        }
      }
      for(let x=-width/2+.16;x<width/2;x+=step*2)b(m.dark,x,height/2,front+.12,.065,height,.075);
      for(let row=0;row<floors;row++) {
        const y=2.15+row*3.45;
        for(let x=-width/2+1.8;x<width/2-1;x+=3.1)ordinaryWindow(x,y,1.3,1.6,true);
        for(const side of [-1,1])for(let z=-front+2.5;z<front-1;z+=3.6) {
          b(m.recess,side*(width/2+.02),y,z,.035,1.72,1.34);
          b(m.glassBlack,side*(width/2+.04),y,z,.035,1.58,1.2);
          for(const dz of [-.64,0,.64])b(m.frame,side*(width/2+.065),y,z+dz,.05,1.65,.045);
          b(m.frame,side*(width/2+.065),y+.83,z,.05,.055,1.35);
          b(m.frame,side*(width/2+.065),y-.83,z,.05,.055,1.35);
        }
      }
    });
  }
  // The visible north blocks leave a deep opening into the planted rear court.
  building(-51,-35,48,7,.015);
  building(29,-30,62,7,-.035);
  building(-76,1,66,7,Math.PI/2);
  building(80,0,67,7,-Math.PI/2);
  building(-27,49,78,8,Math.PI);
  building(53,53,35,8,Math.PI);
  building(-84,-131,67,8,.03);
  building(76,-142,83,9,-.05);

  // The window and room stay attached to the southern block in world space.
  const room=new THREE.Group();room.position.set(0,20.5,42);scene.add(room);
  const dark=new THREE.MeshBasicMaterial({color:'#263237',toneMapped:false}),edge=new THREE.MeshBasicMaterial({color:'#354247',toneMapped:false});
  const roomBox=(mat,x,y,z,w,h,d,ry=0)=>{const mesh=new THREE.Mesh(batch.boxGeo,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=ry;mesh.castShadow=true;mesh.receiveShadow=true;room.add(mesh);return mesh;};
  const angle=.24;
  roomBox(dark,-1.9,-1.03,-1.38,7.1,.16,.47,angle);
  roomBox(edge,-1.9,-.93,-1.4,7.1,.035,.34,angle);
  roomBox(dark,1.55,-1.02,.05,.36,.17,4.1);
  roomBox(edge,1.54,-.92,.05,.24,.035,4.1);
  roomBox(dark,1.35,1,-2.2,.095,6.5,.15);
  roomBox(edge,1.29,1,-2.105,.02,6.5,.035);
  roomBox(dark,1.41,1,-2.13,.035,6.5,.08);
  roomBox(dark,-5.3,.6,-.55,.17,5,.25,angle);
  roomBox(dark,0,3,-1.5,11,.2,5);
  
  roomBox(dark,0,.7,3.2,12,4,.3);
  roomBox(dark,5,.8,.4,.25,4.2,6);
  return {footprints,room};
}
