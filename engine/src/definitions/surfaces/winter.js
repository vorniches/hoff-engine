import * as THREE from 'three';
/** Continuous rounded shoulders retain the original rectangular path support plane. */
export function winterPathGenerator(p,{batch,scene,m,own}){
 batch.box(m.road,0,.015,0,p.width,.04,p.depth);
 const count=Math.min(64,Math.max(4,Math.ceil(p.width/2))),across=8;
 for(const side of [-1,1]){
  const vertices=[],indices=[];
  for(let i=0;i<=count;i++){
   const x=-p.width/2-.06+(p.width+.12)*i/count;
   const endFade=Math.min(1,i/count*16,(1-i/count)*16);
   for(let j=0;j<=across;j++){
    const t=j/across,z=side*(p.depth/2-.025+t*.27);
    const crest=.08+.02*Math.sin(x*.73+side)+.012*Math.sin(x*1.81-side);
    const y=-.12+(.12+crest)*Math.sin(t*Math.PI)*endFade;
    vertices.push(x,y,z);
   }
  }
  for(let i=0;i<count;i++)for(let j=0;j<across;j++){
   const a=i*(across+1)+j,b=a+across+1;
   if(side===1)indices.push(a,a+1,b,b,a+1,b+1);else indices.push(a,b,a+1,b,b+1,a+1);
  }
  const geometry=own(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,m.snow);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
 }
}
/** Fixed-topology organic bank; its full surface remains inside declared radii. */
export function winterBankGenerator(p,{scene,m,own,random}){
 const phase=random()*Math.PI*2,geometry=own(new THREE.SphereGeometry(1,20,12)),a=geometry.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  const modulation=.9+.055*Math.sin(x*4+z*3+phase)*Math.cos(z*3-y*2);
  a.setXYZ(i,x*modulation,y*(.93+.04*Math.cos(x*3+phase)),z*modulation);
 }
 geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,m.snow);mesh.scale.set(p.width,p.height,p.depth);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
}
