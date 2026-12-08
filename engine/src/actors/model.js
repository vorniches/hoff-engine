import * as THREE from 'three';
import { resolveActorAppearance } from './appearance.js';
import { CLOTH, DETAIL, createActorMaterials, loadActorTextures, selectActorTile } from './materials.js';

/** Shared pivots for the figure, grounding and two-bone solvers. The actor faces +Z. */
export const RIG = Object.freeze({
  hipY: .94, hipDrop: .06, thigh: .44, shin: .44, upper: .3, fore: .3,
  shoulderY: .5, shoulderX: .222, palmOffset: .054, soleZ: .05, seatDrop: .12,
});

// Third coordinate unwraps the contour with the seam at the nape.
const section = [
  [0,1,.5], [.72,.87,.70], [1,.26,.79], [.95,-.63,.89], [.55,-1,.95],
  [0,-1,1], [-.55,-1,.05], [-.95,-.63,.11], [-1,.26,.21], [-.72,.87,.30],
];
// Body and clothing: a flat chest and back, squared sides and cut corners, so the trunk and limbs read
// as faceted blocks in the manner of 2000-era game characters rather than inflated tubes. Same UV
// unwrap as the head's contour.
const bodySection = [
  [0,1,.5], [.6,1,.70], [1,.42,.79], [1,-.42,.89], [.6,-1,.95],
  [0,-1,1], [-.6,-1,.05], [-1,-.42,.11], [-1,.42,.21], [-.6,1,.30],
];
const faceSection = [
  section[0], [.19,.994,.553], [.48,.963,.634], ...section.slice(1),
  [-.48,.963,.366], [-.19,.994,.447],
];

function pivot(parent, x, y, z, Type = THREE.Group) {
  const node = new Type();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// Each horizontal section specifies height, half-width, front and back edges.
// Optional offsets shape the profile, the nose ridge and the sloping hairline.
function cutGeometry(rows, edgeHeights = [], contour = bodySection) {
  const rings = rows.map(([y, width, front, back, x = 0, ridge = 0, napeDrop = 0], row) =>
    contour.map(([u, v], i) => [
      x + u * width,
      y - napeDrop * (1 - v) / 2 + (edgeHeights[row]?.[i] ?? 0),
      back + (front - back) * (v + 1) / 2 + (v > .65 ? ridge * Math.max(0, 1 - Math.abs(u)/.37) : 0),
    ])
  );
  const vertices = [], triangles = [], uv = [];
  const lower = rows[0][0], height = rows.at(-1)[0] - lower;
  // Share normals down each cloth panel, keeping the creases between panels sharp.
  for (let i = 0; i < contour.length; i++) {
    const next = (i + 1) % contour.length;
    for (let r = 0; r < rings.length; r++) {
      const a = vertices.length / 3;
      vertices.push(...rings[r][i], ...rings[r][next]);
      const v = (rows[r][0] - lower) / height;
      uv.push(contour[i][2] === 1 ? 0 : contour[i][2], v, contour[next][2], v);
      if (r + 1 < rings.length) triangles.push(a, a+1, a+2, a+1, a+3, a+2);
    }
  }
  for (const [r, top] of [[0, false], [rings.length-1, true]]) {
    const a = vertices.length / 3;
    vertices.push(...rings[r].flat());
    for (const point of contour) uv.push(.08 + .035*point[0], top ? .97 : .03);
    for (let i = 1; i < contour.length - 1; i++) {
      triangles.push(a, a + (top ? i : i+1), a + (top ? i+1 : i));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  // Body panels keep hard edges between them: each face of the faceted section takes the light on its
  // own. The head shares normals across panel boundaries so the portrait reads continuously across
  // the cheeks.
  if (contour !== faceSection) return geometry;
  const normals = geometry.attributes.normal;
  const left = new THREE.Vector3(), right = new THREE.Vector3();
  const perStrip = rows.length * 2;
  for (let edge = 0; edge < contour.length; edge++) {
    const previous = (edge + contour.length - 1) % contour.length;
    for (let r = 0; r < rows.length; r++) {
      const a = edge * perStrip + r * 2, b = previous * perStrip + r * 2 + 1;
      left.fromBufferAttribute(normals,a);
      right.fromBufferAttribute(normals,b);
      left.add(right).normalize();
      normals.setXYZ(a,left.x,left.y,left.z);
      normals.setXYZ(b,left.x,left.y,left.z);
    }
  }
  return geometry;
}

function mount(parent, mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function solid(parent, material, rows, edgeHeights, tile) {
  return mount(parent, new THREE.Mesh(selectActorTile(cutGeometry(rows, edgeHeights), tile), material));
}

// A single piece of cloth bends across the joint; the cuff and hem keep their cut.
function garment(upper, lower, material, rows, tile, width = 1) {
  const geometry = selectActorTile(cutGeometry(rows), tile);
  geometry.scale(width, 1, width);
  const positions = geometry.getAttribute('position');
  const indices = [], weights = [];
  for (let i = 0; i < positions.count; i++) {
    const w = THREE.MathUtils.smoothstep(lower.position.y - positions.getY(i), -.07, .07);
    indices.push(0, 1, 0, 0);
    weights.push(1 - w, w, 0, 0);
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  const mesh = mount(upper, new THREE.SkinnedMesh(geometry, material));
  upper.updateWorldMatrix(true, true);
  mesh.bind(new THREE.Skeleton([upper, lower]));
  // The rest-pose bounds of a sleeve do not enclose an extended arm.
  mesh.frustumCulled = false;
}

// Flat pieces follow the surface of the clothing, glasses or brow.
function panel(parent, material, points) {
  const geometry = new THREE.BufferGeometry();
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.computeVertexNormals();
  return mount(parent, new THREE.Mesh(geometry, material));
}

function dressTorso(torso, look, coat, { pigment, fabric }) {
  const { style, outfit, body } = look;
  const tailored = outfit === 'jacket', hood = outfit === 'hoodie';
  const hem = hood ? -.095 : tailored ? -.087 : -.053;
  // A V: narrow waist, the chest widening to square shoulders, a nearly level line from the shoulder
  // corner to the neck. Shallower front to back than wide, so the trunk is a slab, not a barrel.
  const shoulder = .25 * body.shoulder, waist = .168 * body.waist;
  const depth = body.depth;
  const cut = [
    [hem, waist*(hood ? 1.04 : 1),.118,-.125], [hem+.046,waist*1.03,.124,-.13],
    [.19, waist*(tailored ? 1 : 1.07),.135,-.128], [.33,shoulder*.93,.158,-.125],
    [.40,shoulder,.164,-.122], [.47,shoulder*1.03,.15,-.115], [.505,shoulder*1.03,.118,-.105],
    [.535,.19*body.shoulder,.09,-.09], [.566,.1,.072,-.07], [.586,.076,.06,-.058],
  ];
  const torsoTile = tailored ? CLOTH.suit : CLOTH[outfit];
  solid(torso, fabric(coat.color), cut.map(([y,w,f,b]) => [y,w,f*depth,b*depth]), [], torsoTile);
  // Panels and the hood follow chest width and depth; arm solvers stay in rig space.
  torso = pivot(torso,0,0,0);
  torso.scale.set(body.shoulder,1,depth);
  function shirtFront(material, outline, lift) {
    // The strip gets a vertex row at every row of the cut as well, so it follows the chest's curve
    // instead of cutting a chord under it.
    const widthAt = y => { const k = outline.findIndex(row => row[0] >= y); if (k <= 0) return outline[Math.max(k,0)][1];
      const [y0,w0] = outline[k-1], [y1,w1] = outline[k]; return THREE.MathUtils.lerp(w0,w1,(y-y0)/(y1-y0)); };
    const ys = [...new Set([...outline.map(row => row[0]), ...cut.map(row => row[0]).filter(y => y > outline[0][0] && y < outline.at(-1)[0])])].sort((a,b) => a-b);
    const widths = ys.map(y => [y, widthAt(y)]);
    const points = [], indices = [];
    for (const [i,[y,w]] of widths.entries()) {
      const high = cut.findIndex(row => row[0] >= y);
      const lo = cut[high-1], hi = cut[high];
      const z = THREE.MathUtils.lerp(lo[2],hi[2],(y-lo[0])/(hi[0]-lo[0])) + lift;
      points.push(-w,y,z, w,y,z);
      if (i) { const a = (i-1)*2; indices.push(a,a+1,a+2,a+1,a+3,a+2); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mount(torso,new THREE.Mesh(geometry,material));
  }
  if (tailored) {
    shirtFront(pigment(style.shirt ?? '#ddd6c9','#c6beb7',.12),
      [[.312,.004],[.40,.044],[.497,.073],[.566,.085],[.58,.062]], .002);
    if (style.tie) shirtFront(pigment(style.tie,'#716168',.12),
      [[.325,.002],[.35,.021],[.40,.018],[.497,.012],[.544,.024],[.56,.018]], .005);
  }
  if (outfit === 'tee') {
    // The ribbed crew neck: a low band round the base of the neck.
    solid(torso, pigment(coat.color, '#000000', .18), [[.566,.083,.079,-.074],[.584,.072,.068,-.064],[.592,.066,.062,-.06]]);
  }
  if (tailored) {
    // The shirt collar stands round the base of the neck, open at the front over the tie knot.
    solid(torso, pigment(style.shirt ?? '#ddd6c9','#c6beb7',.12), [[.55,.074,.084,-.07],[.59,.066,.074,-.064],[.632,.062,.066,-.06]]);
    if (style.tie) solid(torso, pigment(style.tie,'#716168',.12), [[.555,.016,.09,.06],[.585,.02,.083,.06],[.6,.014,.078,.06]]);
    const lapel = pigment(coat.color, '#9c9897', .12);
    for (const side of [-1, 1]) {
      const points = [[.085,.568,.09],[.15,.519,.127],[.108,.493,.144],
        [.132,.469,.153],[.018,.336,.172]].map(([x,y,z]) => [side*x,y,z]);
      panel(torso, lapel, side === 1 ? points.reverse() : points);
    }
  }
  if (hood) {
    solid(torso, pigment(coat.color, '#111a27', .34), [
      [.354,.057,-.11,-.175], [.426,.13,-.092,-.199],
      [.529,.157,-.018,-.183], [.578,.119,.032,-.137], [.596,.084,.055,-.077],
    ]);
    const facing = pigment(coat.color, '#9b9290', .14);
    for (const side of [-1, 1]) {
      const points = [[.066,.594,.054],[.127,.561,.079],[.112,.53,.106],
        [.018,.502,.122],[.052,.544,.109]].map(([x,y,z]) => [side*x,y,z]);
      panel(torso, facing, side === 1 ? points.reverse() : points);
    }
  }
  if (style.badge) {
    panel(torso, pigment(style.badge, '#b3a68c', .35), [
      [.088,.468,.161],[.09,.435,.169],[.118,.444,.163],[.126,.47,.155],
    ]);
  }
}

// Sample the head along each meridian. Hair starts flush with the temples
// and nape; its volume and part grow above this line.
function hairCap(headRows, style) {
  const vertices = [], uv = [], colors = [], indices = [];
  const buzz = style === 'buzz', tied = style === 'ponytail';
  const stations = [0,.038,.16,.46,.72,.91,1];
  const seam = faceSection.findIndex(point => point[2] === 1);
  const contour = [...faceSection.slice(seam), ...faceSection.slice(0,seam+1)];
  for (const [i,[x,z,u]] of contour.entries()) {
    const frontal = Math.max(z,0), temple = Math.abs(x);
    const recession = buzz ? .009 : tied ? .014 : .021;
    const y0 = -.076 + .118 * (1+z)/2 + frontal*.036
      + (tied ? .027 : buzz ? .012 : -.011) * frontal
      + (recession*temple-.003*Math.cos(x*4))*frontal + (style === 'short' ? .023*x : 0);
    for (const [j,t] of stations.entries()) {
      const y = THREE.MathUtils.lerp(y0,.157,t);
      const hi = headRows.findIndex(row=>row[0]>=y-1e-7);
      const lower=headRows[Math.max(0,hi-1)], upper=headRows[hi];
      const f=(y-lower[0])/(upper[0]-lower[0] || 1);
      const width=THREE.MathUtils.lerp(lower[1],upper[1],f);
      const front=THREE.MathUtils.lerp(lower[2],upper[2],f), back=THREE.MathUtils.lerp(lower[3],upper[3],f);
      const volume=.0038 + (buzz ? .005 : .013)*Math.sin(t*Math.PI/1.5);
      const sweep=style === 'short' ? -.017*t*t : 0;
      vertices.push(x*(width+volume)+sweep, y+(buzz ? .002 : .013)*t*t,
        back+(front-back)*(z+1)/2+z*volume);
      uv.push(i===0 ? 0 : u,t);
      colors.push(1,1,1,j===0 ? .06 : j===1 ? .65 : 1);
      if (i+1<contour.length && j+1<stations.length) {
        const a=i*stations.length+j,b=a+stations.length;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const crown=vertices.length/3;
  vertices.push(style==='short' ? -.016 : 0,buzz ? .162 : .18,-.01);
  colors.push(1,1,1,1); uv.push(.5,1);
  for(let i=0;i<contour.length-1;i++) {
    const a=(i+1)*stations.length-1;
    indices.push(a,a+stations.length,crown);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return selectActorTile(geometry,DETAIL.hair);
}

function buildHead(head, skin, look, { pigment, fabric, scalp, face }, skinTile) {
  const { headShape, hair, hairColor, style } = look;
  const { jaw, cheek, nose, tile } = headShape;
  const rows = [
    // Jaw: wide enough at the bottom to run into the neck instead of ending in a point.
    [-.125,.064*jaw,.066,-.052],[-.108,.086*jaw,.096,-.072],
    [-.074,.095*jaw,.103,-.083,0,.002],[-.048,.103*cheek,.102,-.106,0,.001],
    [-.033,.106*cheek,.104,-.112,0,.034*nose],[-.017,.11*cheek,.108,-.115,0,.044*nose],
    [.012,.11*cheek,.103,-.116,0,.024*nose],[.039,.109*cheek,.108,-.117,0,.005],
    [.092,.104,.105,-.110],[.132,.084,.083,-.089],[.157,.045,.037,-.056],
  ];
  const geometry = selectActorTile(cutGeometry(rows, [], faceSection), tile);
  const position = geometry.attributes.position;
  const lifted = position.clone();
  for (let i = 0; i < lifted.count; i++) {
    const y = position.getY(i), z = position.getZ(i);
    const weight = Math.max(0,1-Math.abs(y-.039)/.031) * Math.max(0, Math.min(1,z/.08));
    lifted.setY(i,y+.009*weight);
  }
  geometry.morphAttributes.position = [lifted];
  // The portrait tile below the chin is photo neck; under the jaw it reads as a pale band when the head
  // tilts back. Faces turned downward darken into the shadow of the jaw instead.
  const faceMat = face(look.skin);
  const faceMesh = mount(head, new THREE.Mesh(geometry, faceMat));
  for (const side of [-1,1]) {
    const ear = pivot(head,side*.105*cheek,-.012,-.012);
    solid(ear, skin, [[-.031,.009,.011,-.011],[-.013,.018,.018,-.018],[.021,.019,.017,-.02],[.035,.01,.009,-.011]], [], skinTile);
  }
  if (hair && hair !== 'bald') {
    const crown = hair === 'buzz' ? pigment(hairColor,look.skin,.51) : pigment(hairColor,'#504345',.10);
    mount(head,new THREE.Mesh(hairCap(rows,hair),scalp(crown.color)));
    if (hair === 'ponytail') {
      const tie = pivot(head,0,.058,-.117);
      solid(tie,fabric(crown.color),[[-.29,.023,-.026,-.071,.022],[-.16,.043,-.02,-.094,.018],
        [-.048,.05,-.003,-.079],[.018,.035,.015,-.044]], [], DETAIL.hair);
    }
    if (hair === 'dreads') {
      // Overlapping tapered locks share a swept crown and part around the jaw.
      const locks = [
        [-.096,.031,.30,-.02],[-.106,-.004,.345,-.046],[-.089,-.059,.30,-.042],
        [-.049,-.082,.35,-.029],[-.006,-.091,.32,.011],[.034,-.089,.36,.021],
        [.074,-.076,.37,.058],[.099,-.051,.325,.071],[.105,-.019,.29,.055],
      ];
      for (const [i, [x,z,length,sweep]] of locks.entries()) {
        const root = pivot(head, x,.09,z);
        root.rotation.x = i < 2 ? -.15 : .1;
        // Locks hang: poses re-aim them against gravity from this upright rest.
        root.userData.rest = root.quaternion.clone();
        (head.userData.locks ??= []).push(root);
        solid(root, fabric(pigment(crown.color, '#675745', (i % 3) * .15).color), [
          [-length,.008,-.049,-.066,sweep],[-length+.055,.021,-.01,-.057,sweep*1.1],
          [-.13,.026,.009,-.041,sweep*.48],[0,.03,.026,-.035],
        ], [], DETAIL.locks);
      }
    }
  }
  if (style.sunglasses) {
    panel(head, pigment('#282b32','#403c42',.2), [
      [-.094,.03,.078],[-.079,-.005,.089],[0,.004,.119],
      [.079,-.005,.089],[.094,.03,.078],[0,.034,.121],
    ]);
  }
  if (style.glasses) {
    // Round rimless glasses: two lenses on thin metal rims, a bridge and temples back to the ears.
    const metal = pigment(style.glasses === true ? '#b8b8b4' : style.glasses, '#5a5a58', .15);
    const lens = new THREE.MeshStandardMaterial({ color: '#c8d4dc', transparent: true, opacity: .22, roughness: .05, metalness: .2, depthWrite: false });
    for (const side of [-1, 1]) {
      const at = pivot(head, side*.043, .03, .119);
      at.rotation.y = side*.12;
      mount(at, new THREE.Mesh(new THREE.CircleGeometry(.021, 10), lens));
      const rim = mount(at, new THREE.Mesh(new THREE.TorusGeometry(.021, .0013, 3, 10), metal));
      rim.castShadow = false;
      const temple = mount(head, new THREE.Mesh(new THREE.BoxGeometry(.0025, .0025, .105), metal));
      temple.position.set(side*.098, .032, .068); temple.rotation.y = -side*.08;
    }
    const bridge = mount(head, new THREE.Mesh(new THREE.BoxGeometry(.024, .0025, .0025), metal));
    bridge.position.set(0, .036, .121);
  }
  if (style.cap) {
    const fabric = pigment(style.cap, '#72696a', .1);
    solid(head, fabric, [[.067,.107,.107,-.104],[.091,.125,.125,-.116],[.134,.124,.103,-.111],[.15,.093,.075,-.08]]);
    solid(head, pigment('#292b31','#595357',.12), [[.065,.091,.18,-.036],[.077,.106,.174,-.062]]);
  }
  if (style.beret) {
    solid(head, pigment(style.beret,'#736667',.12), [
      [.076,.107,.105,-.105],[.099,.131,.126,-.12,-.011],[.146,.115,.102,-.09,-.027],[.157,.073,.069,-.056,-.03],
    ]);
  }
  return faceMesh;
}

// Tailored work gear follows the same pivots as the underlying cloth. Raised
// shoulder caps, a split coat skirt and boot uppers change the silhouette in profile.
function dressShiftWorker({torso,hips,arms,legs,head},look,materials,kit) {
  const {fabric,pigment}=materials;
  const parts=[];
  const cloth=fabric(look.top), leather=fabric('#544c43'), rubber=pigment('#262e31','#151b20',.25);
  const accent=pigment(kit==='courier'?'#eaa841':kit==='mechanic'?'#e6854b':'#89b9b8','#a89875',.15);
  const piece=(parent,x,y,z,mat,rows,tile)=>{
    const g=pivot(parent,x,y,z);
    solid(g,mat,rows,[],tile);parts.push(g);
    return g;
  };
  const length=look.torsoLength;
  const shell=fabric(kit==='inspector'?'#44535b':kit==='mechanic'?'#90583a':'#87744d');
  if(kit==='inspector'){
    // Overcoat wraps outside the base uniform, with a flared hem that breaks at the hips.
    piece(torso,0,0,-.005,shell,[[-.12,.237,.166,-.171],[.055,.219,.177,-.176],[.22,.217,.184,-.166],[.39,.255,.193,-.166],[.48,.251,.16,-.144],[.545,.142,.108,-.106]],CLOTH.pressed).scale.set(1.1,length,1);
    for(const side of [-1,1]){
      const lapel=piece(torso,side*.083,.45*length,.172,leather,[[-.113,.013,.011,-.011],[-.045,.041,.018,-.016],[.034,.057,.021,-.022],[.095,.027,.014,-.019]],CLOTH.pressed);
      lapel.rotation.z=-side*.43;
    }
    piece(hips,0,.04,0,leather,[[-.025,.229,.178,-.18],[.029,.229,.182,-.181]],CLOTH.pressed);
  }
  piece(torso,0,0,0,cloth,[[.32,.215,.13,-.135],[.43,.24,.14,-.148],[.49,.205,.117,-.125],[.53,.152,.095,-.104]],CLOTH.workshirt).scale.set(1.1,length,1);
  for(const side of [-1,1]){
    const arm=arms[side<0?'L':'R'],leg=legs[side<0?'L':'R'];
    piece(arm.shoulder,.014*side,0,0,cloth,[[-.12,.09,.097,-.096],[-.055,.104,.109,-.096],[.036,.083,.082,-.074]],CLOTH.sleeve);
    piece(arm.shoulder,.014*side,-.094,0,accent,[[-.015,.092,.099,-.099],[.003,.097,.103,-.098]]);
    piece(arm.elbow,0,-.21,0,leather,[[-.066,.052,.047,-.05],[.03,.067,.06,-.06]],DETAIL.hand);
    piece(leg.knee,0,-.26,0,leather,[[-.18,.075,.108,-.084],[-.11,.079,.087,-.084],[.062,.08,.078,-.077]],CLOTH.pressed);
    piece(leg.foot,0,.006,.008,leather,[[.015,.073,.166,-.078],[.05,.075,.16,-.078],[.08,.059,.103,-.067],[.12,.049,.055,-.059]],DETAIL.hand);
    piece(leg.knee,0,-.027,.049,rubber,[[-.074,.052,.031,-.021],[.004,.072,.047,-.022],[.056,.059,.028,-.017]]);
    piece(hips,side*.157,.036,.051,leather,[[-.103,.044,.077,-.044],[.006,.05,.08,-.05],[.035,.054,.086,-.052]],CLOTH.workshirt);
    if(kit==='inspector'){
      const skirt=piece(leg.thigh,-side*.007,.04,-.012,shell,[[-.38,.148,.151,-.173],[-.27,.146,.156,-.173],[-.11,.135,.163,-.172],[.07,.116,.151,-.163]],CLOTH.pressed);
      skirt.rotation.z=side*.065;
    }
  }
  piece(torso,0,0,0,cloth,[[.495,.147,.102,-.117],[.525,.145,.09,-.108],[.608,.12,.081,-.106],[.651,.099,.078,-.097]],CLOTH.sleeve).scale.set(1.1,length,1);
  // A crossing webbing strap and an offset buckle sit proud of the jacket.
  const strap=piece(torso,.034,.30*length,.204,leather,[[-.21,.028,.009,-.012],[.21,.028,.009,-.012]],CLOTH.pressed);
  strap.rotation.z=-.50;
  piece(strap,0,-.065,.007,accent,[[-.016,.035,.012,-.012],[.016,.035,.012,-.012]]);
  const pocket=piece(torso,.137,.34*length,.17,shell,[[-.065,.052,.033,-.019],[.042,.055,.035,-.02]],CLOTH.workshirt);
  piece(pocket,0,.041,.013,leather,[[-.016,.053,.031,-.018],[.017,.058,.03,-.021]],CLOTH.pressed);
  const radio=piece(torso,-.144,.39*length,.18,rubber,[[-.061,.045,.032,-.018],[.052,.045,.032,-.018]]);
  piece(radio,-.023,.077,0,rubber,[[-.022,.007,.007,-.007],[.036,.005,.005,-.005]]);
  if(kit==='mechanic'){
    piece(head,0,.086,-.009,accent,[[-.043,.143,.158,-.144],[-.026,.141,.16,-.145],[-.02,.128,.132,-.132],[.052,.12,.115,-.12],[.093,.072,.067,-.078]]);
  }else{
    for(const s of [-1,1])piece(head,.113*s,-.008,-.017,rubber,[[-.041,.022,.037,-.034],[.035,.022,.039,-.035]]);
  }
  return visible=>{for(const part of parts)part.visible=visible;};
}

export function createActor(spec) {
  const look = resolveActorAppearance(spec);
  const { id } = spec;
  const { body, outfit, style } = look;
  const materials = createActorMaterials();
  const { pigment, fabric } = materials;
  const ready = typeof document === 'undefined' ? Promise.resolve() : loadActorTextures();
  const root = new THREE.Group();
  root.name = id;
  const hips = pivot(root, 0, RIG.hipY, 0);
  const torso = pivot(hips, 0, 0, 0);
  const coat = pigment(look.top, '#817974', .09), trousers = pigment(look.bottom, '#91857f', .08);
  // Untextured skin (neck, ears, thumbs) matches the tone the portrait texture gives the face,
  // so the head does not read as a darker mask on a lighter stick.
  const skinMat = pigment(look.skin, '#4a3020', .52), leather = pigment(look.shoes, '#897a70', .1);
  const waistband = pivot(hips,0,0,0);
  waistband.scale.set(body.waist,1,body.depth);
  solid(waistband, trousers, [[-RIG.seatDrop,.152,.095,-.112],[-.043,.178,.117,-.13],[.087,.159,.103,-.118]]);
  if (style.belt) solid(waistband, pigment(style.belt,'#6c6465',.1), [[.038,.178,.118,-.132],[.075,.176,.115,-.127]]);
  const chest = pivot(torso,0,0,0);
  chest.scale.y = look.torsoLength;
  dressTorso(chest, look, coat, materials);

  const legs = {}, arms = {};
  for (const [key, side] of [['L', -1], ['R', 1]]) {
    const thigh = pivot(hips, side*.1, -RIG.hipDrop, 0, THREE.Bone);
    const knee = pivot(thigh, 0, -RIG.thigh, 0, THREE.Bone);
    const tailored = outfit === 'jacket' || outfit === 'workshirt';
    const cuff = tailored ? .073 : .086;
    garment(thigh, knee, fabric(trousers.color), [
      [-.842,cuff,.068,-.078],[-.79,cuff+.009,.085,-.081],[-.58,cuff,.067,-.079],
      [-.475,.073,.066,-.062],[-.44,.077,.085,-.063],[-.39,.076,.081,-.08],
      [-.18,.095,.112,-.102],[-.035,.099,.111,-.114],[.057,.082,.093,-.105],
    ], tailored ? CLOTH.pressed : CLOTH.denim, body.limb);
    const foot = pivot(knee, 0, -RIG.shin, 0);
    solid(foot, leather, [[0,.067,.164,-.073],[.033,.072,.172,-.077],
      [.06,.065,.151,-.068],[.095,.058,.069,-.062],[.116,.052,.035,-.052]]);
    const sole = pigment(outfit === 'jacket' ? '#312c29' : '#a6a193','#776e65',.15);
    solid(foot, sole, [[0,.069,.167,-.074],[.022,.074,.175,-.079],[.027,.071,.17,-.076]]);
    if (outfit !== 'jacket') {
      const upper = new THREE.BufferGeometry();
      const vertices = [], coordinates = [], triangles = [];
      const vamp = [[.032,.119,.043],[.067,.101,.053],[.121,.081,.053],[.151,.065,.044]];
      for (const [i,[z,y,width]] of vamp.entries()) {
        for (const side of [-1,0,1]) {
          vertices.push(side*width,y-Math.abs(side)*.006,z);
          coordinates.push((side+1)/2,1-i/(vamp.length-1));
        }
        if (i > 0) {
          const a = (i-1)*3;
          triangles.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);
        }
      }
      upper.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      upper.setAttribute('uv',new THREE.Float32BufferAttribute(coordinates,2));
      upper.setIndex(triangles);
      upper.computeVertexNormals();
      mount(foot,new THREE.Mesh(selectActorTile(upper,DETAIL.sneaker),fabric(leather.color)));
    }
    legs[key] = { thigh, knee, foot };

    const shoulder = pivot(torso, side*RIG.shoulderX*body.shoulder, RIG.shoulderY*look.torsoLength, 0, THREE.Bone);
    const elbow = pivot(shoulder, 0, -RIG.upper, 0, THREE.Bone);
    const wrist = pivot(elbow, 0, RIG.palmOffset - RIG.fore, 0);
    const hand = pivot(wrist, 0, -RIG.palmOffset, 0);
    const sleeve = [
      [-.55,.044,.044,-.046],[-.49,.055,.055,-.056],[-.343,.06,.061,-.068],
      [-.30,.066,.063,-.067],[-.25,.065,.072,-.068],[-.09,.073,.083,-.082],
      [-.018,.074,.08,-.08,-side*.004],[.026,.072,.074,-.074,-side*.012],[.048,.05,.052,-.054,-side*.03],
    ];
    const short = style.sleeves === 'short' || (style.sleeves !== 'long' && (outfit === 'tee' || outfit === 'workshirt'));
    if (short) {
      garment(shoulder, elbow, spec.texturedSkin ? fabric(look.skin) : skinMat, [
        [-.555,.033,.032,-.034],[-.49,.044,.041,-.043],[-.38,.056,.053,-.06],
        [-.303,.044,.046,-.057],[-.25,.060,.063,-.063],[-.14,.065,.068,-.066],
      ], spec.texturedSkin ? DETAIL.hand : undefined, body.limb);
      const geometry = cutGeometry([[ -.201,.07,.076,-.075],[-.175,.074,.08,-.078], ...sleeve.slice(-3)]);
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i,.27 + .45*uv.getX(i),.66 + .31*uv.getY(i));
      const upperSleeve = mount(shoulder,new THREE.Mesh(selectActorTile(geometry,CLOTH.sleeve),fabric(coat.color)));
      upperSleeve.scale.set(body.limb,1,body.limb);
    } else if (outfit === 'jacket') {
      // A tailored sleeve: set into the shoulder without a puff, straight down to a plain hem, the shirt
      // cuff showing below it.
      garment(shoulder, elbow, fabric(coat.color), [
        [-.55,.047,.047,-.049],[-.49,.054,.054,-.056],[-.343,.058,.059,-.064],[-.30,.062,.06,-.064],
        [-.25,.062,.066,-.064],[-.09,.066,.074,-.074],[-.018,.066,.072,-.072,-side*.004],[.016,.06,.064,-.066,-side*.012],[.03,.042,.046,-.048,-side*.03],
      ], CLOTH.suit, body.limb);
      const cuff = pivot(elbow,0,0,0);
      cuff.scale.set(body.limb,1,body.limb);
      solid(cuff, pigment(style.shirt ?? '#ddd6c9','#c6beb7',.12), [[-.266,.041,.04,-.042],[-.246,.043,.042,-.044]]);
    } else {
      garment(shoulder, elbow, fabric(coat.color), sleeve, CLOTH.sleeve, body.limb);
    }
    // A mitten hand in the manner of 2000-era game characters: a palm, the four fingers as one plate in
    // two segments that curl at the knuckle and the middle joint, and a separate thumb. The finger
    // divisions come from the skin texture, not from geometry.
    const skin = fabric(look.skin);
    solid(hand, skin, [[-.025,.041,.016,-.016],[-.005,.043,.02,-.02],[.03,.04,.022,-.022],[.06,.03,.018,-.02]], [], DETAIL.hand);
    const knuckle = pivot(hand, 0, -.022, 0);
    solid(knuckle, skin, [[-.036,.038,.011,-.011],[0,.041,.014,-.013]], [], DETAIL.hand);
    const middle = pivot(knuckle, 0, -.034, 0);
    solid(middle, skin, [[-.044,.024,.006,-.007],[-.03,.034,.009,-.009],[0,.037,.011,-.011]], [], DETAIL.hand);
    const thumb = pivot(hand, -side*.036,.008,-.008);
    thumb.rotation.z = -side*.48;
    solid(thumb, spec.texturedSkin ? skin : skinMat, [[-.04,.012,.011,-.01],[-.014,.018,.017,-.013],[.024,.016,.012,-.012]], [], spec.texturedSkin ? DETAIL.hand : undefined);
    arms[key] = { shoulder, elbow, wrist, hand, fingers: [knuckle, middle], thumb };
  }
  const neck = pivot(torso, 0,.598*look.torsoLength,.002);
  // The neck narrows into the head behind the jaw: narrower than the chin and set back from it, so it
  // never shows through the lower face.
  // A shade darker than the rest of the skin: it sits in the shadow of the jaw.
  const skinTile = spec.texturedSkin ? DETAIL.hand : undefined;
  const neckPigment = pigment(look.skin, '#2e1d12', spec.texturedSkin ? .42 : .9);
  solid(neck, spec.texturedSkin ? fabric(neckPigment.color) : neckPigment, [[-.045,.058,.054,-.058],[.03,.048,.046,-.054],[.08,.04,.03,-.042]], [], skinTile);
  // A mock turtleneck: the knit collar stands up round the neck to under the jaw, folded once at the top.
  if (style.turtleneck) solid(neck, fabric(coat.color), [[-.05,.07,.066,-.068],[-.01,.061,.059,-.063],[.03,.056,.054,-.059],[.042,.058,.056,-.061]], [], CLOTH[outfit]);
  const head = pivot(neck, 0,outfit === 'hoodie' ? .173 : .183,outfit === 'hoodie' ? .029 : .016);
  const faceMesh = buildHead(head, spec.texturedSkin ? fabric(look.skin) : skinMat, look, materials, skinTile);
  const setWorkwearVisible=spec.workwear ? dressShiftWorker({torso,hips,arms,legs,head},look,materials,spec.workwear) : null;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    root.traverse(node => { node.geometry?.dispose(); node.skeleton?.dispose(); });
    materials.dispose();
  }
  return { id, root, hips, torso, legs, arms, neck, head, faceMesh, setWorkwearVisible, pose: null, ready, dispose };
}
