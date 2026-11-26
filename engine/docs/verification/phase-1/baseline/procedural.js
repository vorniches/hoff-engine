import * as THREE from 'three';

let state = 317021;
export function random() { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; }
export const range = (a, b) => a + random() * (b - a);

// Spatial materials are evaluated in meters after each instance transform.
// No downloaded textures, photographs, or image generation are involved.
const functions = `
float hash31(vec3 p) { p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) { return noise3(p)*.58 + noise3(p*2.07)*.28 + noise3(p*4.13)*.14; }
`;
export function surface(color, kind = 'plain', extra = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .93, ...extra });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      varying vec3 vMaterialPosition;
      varying vec3 vMaterialNormal;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      mat4 materialMatrix = modelMatrix;
      #ifdef USE_INSTANCING
        materialMatrix *= instanceMatrix;
      #endif
      vMaterialPosition = (materialMatrix * vec4(position, 1.)).xyz;
      vMaterialNormal = normalize(mat3(materialMatrix) * normal);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 vMaterialPosition;
      varying vec3 vMaterialNormal;
      ${functions}
    `);
    let pattern = '';
    if (kind === 'brick') pattern = `
      vec3 mn = abs(normalize(vMaterialNormal));
      vec2 brickUv = mn.x > mn.z ? mp.zy : mp.xy;
      vec2 g = brickUv / vec2(.255,.078);
      g.x += mod(floor(g.y),2.)*.5;
      vec2 cell = fract(g);
      vec2 aa = max(fwidth(g),vec2(.003));
      vec2 edge = smoothstep(vec2(.018),vec2(.018)+aa,cell) * (1.-smoothstep(vec2(.97)-aa,vec2(.97),cell));
      float brick = edge.x * edge.y;
      float individuality = hash31(vec3(floor(g),0.));
      float dirt = fbm(vec3(brickUv.x*.24,brickUv.y*.11,3.));
      float streak = noise3(vec3(brickUv.x*3.,brickUv.y*.16,6.));
      float shade = mix(.72,1.,brick) * mix(.88,1.08,individuality);
      shade *= .87 + .16*dirt + .035*streak;
      shade *= mix(.77,1.,smoothstep(.3,4.,mp.y));
      diffuseColor.rgb *= shade;
      relief = brick*.0025 + noise3(mp*35.)*.0007;
    `;
    if (kind === 'concrete') pattern = `
      float age = fbm(mp*2.1);
      diffuseColor.rgb *= .91 + age*.14;
      relief = noise3(mp*24.)*.001;
    `;
    if (kind === 'snow') pattern = `
      float drift = fbm(vec3(mp.x*.27,0.,mp.z*.27));
      diffuseColor.rgb *= .96 + drift*.065;
      relief = noise3(mp*45.)*.00045;
    `;
    if (kind === 'road') pattern = `
      float thinSnow = smoothstep(.35,.7,fbm(vec3(mp.x*.36,1.,mp.z*.4)));
      diffuseColor.rgb = mix(diffuseColor.rgb*.91,diffuseColor.rgb*1.35,thinSnow*.35);
      relief = noise3(mp*60.)*.0006;
    `;
    if (kind === 'wood') pattern = `
      float grain = noise3(mp*vec3(2.,95.,7.));
      diffuseColor.rgb *= .79 + grain*.26;
      relief = grain*.0008;
    `;
    if (kind === 'bark') pattern = `
      float grain = noise3(mp*vec3(35.,1.7,35.));
      diffuseColor.rgb *= .7 + grain*.5;
      relief = grain*.001;
    `;
    if (kind === 'cladding') pattern = `
      float seam = 1.-smoothstep(.009,.017,abs(fract(mp.y/.14)-.5)*.14);
      diffuseColor.rgb *= (.93 + noise3(mp*.6)*.09) * (1.-seam*.2);
      relief = seam*.0008;
    `;
    if (kind === 'glass') pattern = `
      float reflection = smoothstep(.18,.8,noise3(mp*vec3(.7,.2,.4)));
      diffuseColor.rgb *= .8 + reflection*.4;
    `;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec3 mp = vMaterialPosition;
      float relief = 0.;
      ${pattern}
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
      vec3 r1 = cross(dpdy,normal), r2 = cross(normal,dpdx);
      float determinant = dot(dpdx,r1);
      vec3 gradient = sign(determinant)*(dFdx(relief)*r1 + dFdy(relief)*r2);
      normal = normalize(max(abs(determinant),1.e-10)*normal - gradient);
    `);
  };
  mat.customProgramCacheKey = () => `courtyard-material-v2-${kind}`;
  mat.userData.kind = kind;
  return mat;
}

export const palette = {
  wall: surface('#818782','brick'), wallSide: surface('#818780','brick'),
  concrete: surface('#747f83','concrete'), ledge: surface('#66757d','concrete'),
  panel: surface('#607a8d','cladding'), panelGrey: surface('#74828b','cladding'), panelFaded: surface('#7c888e','cladding'),
  glass: surface('#293e49','glass',{roughness:.3,metalness:.12}),
  glassGrey: surface('#3c505a','glass',{roughness:.4}),
  glassBlack: surface('#23343d','glass',{roughness:.4}),
  frame: surface('#85979e','plain'), oldFrame: surface('#777d77','wood'),
  recess: surface('#25353c'), curtain: surface('#727e81','wood'),
  snow: surface('#b3c0c7','snow'), road: surface('#637983','road'),
  metal: surface('#435964'), wood: surface('#5a6668','wood'),
  bark: surface('#4b575b','bark'), birch: surface('#7e8b8c','bark'),
  ac: surface('#919d9f','concrete'), dark: surface('#34474f'),
  plinth: surface('#5d696c','concrete'), red: surface('#725b58'), blue: surface('#506f7f'),
  warm: surface('#8e8b75','plain',{emissive:'#9a835b',emissiveIntensity:.18}),
  lamp: new THREE.MeshBasicMaterial({color:'#e7f4f2',toneMapped:false}),
};

// Independent transforms become instanced meshes at the end of construction.
export class GeometryBatch {
  constructor(scene) { this.scene=scene; this.batches=new Map(); this.boxGeo=new THREE.BoxGeometry(1,1,1); this.cylinderGeo=new THREE.CylinderGeometry(.45,1,1,8); this.sphereGeo=new THREE.SphereGeometry(1,12,8); this.transform=new THREE.Matrix4(); this.dummy=new THREE.Object3D(); this.count=0; }
  add(mat,geometry,position,scale,rotation=new THREE.Euler()) {
    this.dummy.position.copy(position); this.dummy.scale.copy(scale); this.dummy.rotation.copy(rotation); this.dummy.updateMatrix();
    const matrix=this.transform.clone().multiply(this.dummy.matrix);
    if(!this.batches.has(mat)) this.batches.set(mat,new Map());
    const group=this.batches.get(mat); if(!group.has(geometry))group.set(geometry,[]); group.get(geometry).push(matrix); this.count++;
  }
  box(mat,x,y,z,w,h,d,ry=0,rz=0) { this.add(mat,this.boxGeo,new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d),new THREE.Euler(0,ry,rz)); }
  sphere(mat,x,y,z,w,h,d) { this.add(mat,this.sphereGeo,new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d)); }
  segment(mat,a,b,radius) {
    const direction=b.clone().sub(a), length=direction.length();
    this.dummy.position.copy(a).add(b).multiplyScalar(.5); this.dummy.scale.set(radius,length,radius); this.dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize()); this.dummy.updateMatrix();
    const matrix=this.transform.clone().multiply(this.dummy.matrix);
    if(!this.batches.has(mat))this.batches.set(mat,new Map()); const group=this.batches.get(mat);if(!group.has(this.cylinderGeo))group.set(this.cylinderGeo,[]);group.get(this.cylinderGeo).push(matrix);this.count++;
  }
  local(x,z,rotation,fn) { const before=this.transform.clone();this.transform.multiply(new THREE.Matrix4().makeTranslation(x,0,z)).multiply(new THREE.Matrix4().makeRotationY(rotation));fn();this.transform.copy(before); }
  flush() { for(const [mat,geometries] of this.batches)for(const [geometry,matrices]of geometries){const mesh=new THREE.InstancedMesh(geometry,mat,matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.castShadow=mat!==palette.snow;mesh.receiveShadow=true;mesh.computeBoundingSphere();this.scene.add(mesh);} }
}

export const getRandomState = () => state;
