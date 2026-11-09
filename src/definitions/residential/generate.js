import * as THREE from 'three';
import { constructionCount } from '../limits.js';
import { apartmentLayout } from './layout.js';
export function buildingGenerator(p,{batch,scene,m,random,range,own,layout=apartmentLayout(p)}) {
const b=(...args)=>batch.box(...args);

  function building(x,z,width,floors,rotation=0,depth=12) {
    const {height,front}=layout;

    batch.local(x,z,rotation,()=>{
      const b=(mat,x,y,z,w,h,d,ry=0)=>batch.box(mat,x,y,z,w,h,d,ry);
      // The solid core ends behind the recesses; the facade has actual openings.
      b(m.wall,0,height/2,-.48,width,height,depth-.96);
      b(m.plinth,0,.45,0,width+.06,.9,depth+.04);
      b(m.ledge,0,height,0,width+.4,.22,depth+.35);
      b(m.dark,0,height+.19,0,width+.5,.13,depth+.45);
      b(m.snow,0,height+.3,0,width+.55,.08,depth+.5);
      const {columns,step}=layout;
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
        const y=layout.floors[row].windowY;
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
        const entrance=layout.entrances.find(e=>e.column===col);
        if(entrance) {
          b(m.recess,...entrance.door,1.15,1.8,.06);
          b(m.ledge,...entrance.canopy,2.4,.13,1.6);
          b(m.snow,entrance.canopy[0],2.08,entrance.canopy[2],2.45,.05,1.65);
          for(const step of entrance.steps)b(m.concrete,...step.position,...step.size);
        }
        if(col%3===1) {
          b(m.concrete,x,height+.65,-.7,1.6,.85,1.6);
          b(m.dark,x,height+1.11,-.7,1.92,.14,1.9);
          b(m.snow,x,height+1.2,-.7,1.95,.045,1.95);
        }
      }
      for(let i=0,n=constructionCount(width-.16,step*2);i<n;i++)b(m.dark,-width/2+.16+i*step*2,height/2,front+.12,.065,height,.075);
      for(let row=0;row<floors;row++) {
        const y=layout.floors[row].rearWindowY;
        for(let i=0,n=constructionCount(width-2.8,3.1);i<n;i++)ordinaryWindow(-width/2+1.8+i*3.1,y,1.3,1.6,true);
        for(const side of [-1,1])for(let i=0,n=constructionCount(depth-3.5,3.6);i<n;i++) {
          const z=-front+2.5+i*3.6;
          b(m.recess,side*(width/2+.02),y,z,.035,1.72,1.34);
          b(m.glassBlack,side*(width/2+.04),y,z,.035,1.58,1.2);
          for(const dz of [-.64,0,.64])b(m.frame,side*(width/2+.065),y,z+dz,.05,1.65,.045);
          b(m.frame,side*(width/2+.065),y+.83,z,.05,.055,1.35);
          b(m.frame,side*(width/2+.065),y-.83,z,.05,.055,1.35);
        }
      }
    });
  }
building(0,0,p.width,p.floors,0,p.depth);
}

