// Facsimiles of the crops published with David Kriesel's investigation.
const urls=import.meta.glob('./evidence/*.png',{eager:true,query:'?url',import:'default'});
const images={};
export async function prepare(){
  await Promise.all(Object.entries(urls).map(async ([path,url])=>{
    const name=path.split('/').pop().slice(0,-4);
    if(images[name])return;
    const image=new Image();image.src=url;await image.decode();images[name]=image;
  }));
}
export function printEvidence(ctx,name,w,h){
  const image=images[name];
  if(!image)return;
  const scale=Math.min(w/image.width,h/image.height);
  ctx.drawImage(image,(w-image.width*scale)/2,(h-image.height*scale)/2,image.width*scale,image.height*scale);
}
const docs={
  again:['300dpi_higher.pdf','higher'],pixels:['plan_scan.pdf','7535-stelle3'],
  ledger:['costs_original.tif','kostreg-vorher'],bill:['costs_scan.pdf','kostreg-nachher'],
  test:['test_original.tif','7535-zahlenkolonnen-vorher'],dent:['test_scan.pdf','7535-zahlenkolonnen-nachher'],
  stamp:['test_scan.pdf','7535-zahlenkolonnen-nachher'],
  archive:['Archive  /  costs.pdf','kostreg-nachher'],end:['Archive  /  costs.pdf','kostreg-nachher'],
};
export function drawScreen(c,key,progress,w,h){
  const title=(text,x,y,size,color='#18272e',bold=false)=>{
    c.fillStyle=color;c.font=(bold?'bold ':'')+size+'px Arial';c.fillText(text,x,y);
  };
  c.fillStyle='#eceae3';c.fillRect(0,0,w,h);
  c.fillStyle='#324952';c.fillRect(0,0,w,37);
  const doc=docs[key];
  title(doc?.[0]??({post:'dkriesel.com',factory:'Xerox  /  Scan quality',years:'Inbox  /  Engineering',call:'Inbox  /  Software update',reuse:'Image inspector',swap:'Image inspector'}[key]??'Documents'),15,25,19,'#fff',true);
  if(doc && images[doc[1]]){
    const im=images[doc[1]];
    c.save();c.beginPath();c.rect(0,37,w,h-37);c.clip();c.imageSmoothingEnabled=false;
    if(key==='pixels'){
      c.translate(192,147);c.rotate(Math.PI/2);
      c.drawImage(im,-99,-111,198,222);
    } else if(key==='again'){
      c.drawImage(im,0,0,im.width*.33,im.height*.40,18,53,347,186);
    }
    else if(key==='stamp') {
      c.drawImage(im,29,40,25,25,17,71,145,145);
      c.drawImage(im,175,62,25,25,214,71,145,145);
    } else {
      const zoom=key==='end'?1+progress/100:1;
      const dw=doc[1].includes('zahlen')?344:310,dh=dw/im.width*im.height;
      c.translate(250,145);c.scale(zoom,zoom);c.translate(-250,-145);
      c.drawImage(im,(w-dw)/2,147-dh/2,dw,dh);
    }
    c.restore();return;
  }
  if(key==='reuse'||key==='swap'){
    // Within the inspector, the highlighted pixel patch is copied into the next cell.
    const im=images['7535-zahlenkolonnen-nachher'];if(!im)return;
    c.imageSmoothingEnabled=false;
    const glyph=(sx,sy,x)=>c.drawImage(im,sx,sy,11,18,x,92,79,118);
    title('Saved patch',33,70,19);title('Next patch',234,70,19);
    glyph(34,42,41);glyph(46,42,252);
    if(key==='swap'){
      const x=41+211*Math.min(1,progress/85);
      glyph(34,42,x);c.strokeStyle='#b66225';c.lineWidth=3;c.strokeRect(x,92,79,118);
    }
    return;
  }
  const messages={
    post:['David Kriesel','Xerox scanners switch','written numbers','Floor plan   /   Test scans'],
    factory:['Scan quality','Higher','Factory default','Image quality settings'],
    years:['Scan issue confirmed','Affected software','8 years','Service correspondence'],
    call:['Software update','Test build','WorkCentre 7545','Attachment   /   Firmware'],
  };
  const [a,b,d,e]=messages[key]??messages.post;
  title(a,23,74,21,'#427376',true);title(b,23,124,27,undefined,true);
  title(d,23,162,29,undefined,true);c.fillStyle='#abb4af';c.fillRect(23,185,338,1);
  title(e,23,218,19,'#456166');
}

// Inside the copier the digits are Kriesel's scanned glyphs without his yellow marks: the red channel
// turns yellow into paper white and keeps the ink.
const cleaned={};
function clean(name){
  if(cleaned[name])return cleaned[name];
  const im=images[name];if(!im)return null;
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const x=c.getContext('2d');x.drawImage(im,0,0);
  const d=x.getImageData(0,0,c.width,c.height);
  for(let i=0;i<d.data.length;i+=4){const r=d.data[i];d.data[i+1]=d.data[i+2]=r;}
  x.putImageData(d,0,0);return cleaned[name]=c;
}
// Where the scanner put an eight over a six: the eight in the scan [x, y, w, h] and the six it
// covered on the original. Boxes measured on the two published images.
export const SWAPS=[
  {eight:[35,45,11,16],six:[35,48,10,16]},
  {eight:[179,66,11,17],six:[186,70,10,16]},
  {eight:[179,110,11,16],six:[186,115,10,16]},
];
/**
 * Falling digits inside the copier: green light on transparent ground. 'one', 'eight' and 'blur6'
 * (the six as the scanner sees it) are glyphs from the scans; 'd0'…'d9' are the stored pictures on the
 * wall, scanned glyphs where the story has them and type for the rest.
 */
export function drawRain(ctx,face,w,h){
  ctx.clearRect(0,0,w,h);
  const src=clean('7535-zahlenkolonnen-vorher'),scan=clean('7535-zahlenkolonnen-nachher');
  const crops={one:[src,[4,48,7,16]],eight:[scan,SWAPS[0].eight],blur6:[src,SWAPS[0].six],d1:[src,[4,48,7,16]],d6:[src,SWAPS[0].six],d8:[scan,SWAPS[0].eight]};
  const glow=a=>{ctx.shadowColor='rgba(110,255,150,'+a+')';ctx.shadowBlur=w*.12;};
  if(crops[face]&&src){
    const [im,[x,y,bw,bh]]=crops[face],s=Math.min(w/bw,h/bh)*.82,dw=Math.round(bw*s),dh=Math.round(bh*s);
    const tmp=document.createElement('canvas');tmp.width=dw;tmp.height=dh;
    const t=tmp.getContext('2d');t.imageSmoothingEnabled=false;
    if(face==='blur6')t.filter='blur('+(dw*.035)+'px)';
    t.drawImage(im,x,y,bw,bh,0,0,dw,dh);
    const d=t.getImageData(0,0,dw,dh);
    for(let i=0;i<d.data.length;i+=4){
      const ink=Math.max(0,Math.min(1,1.25-d.data[i]/180));
      d.data[i]=150*ink;d.data[i+1]=255*ink;d.data[i+2]=170*ink;d.data[i+3]=255*ink;
    }
    t.putImageData(d,0,0);
    glow(.9);ctx.drawImage(tmp,(w-dw)/2,(h-dh)/2);ctx.shadowBlur=0;
    return;
  }
  const digit=String(face).match(/^d(\d)$/)?.[1];
  if(digit===undefined)return;
  glow(.8);ctx.fillStyle='#9dffb4';ctx.font='bold '+Math.round(h*.8)+'px monospace';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(digit,w/2,h/2+h*.04);ctx.shadowBlur=0;
}
