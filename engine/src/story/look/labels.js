import * as THREE from 'three';

/**
 * The world drawn as a semantic-segmentation label image: every object in one flat class colour, the
 * way a labelled street dataset shows a frame (road, pavement, building, vegetation, person, car, sky).
 * A story turns it on with `labels: true` (or a palette object) on a `looks` cue; the view swaps the
 * materials of every visible mesh for flat unlit class colours while the cue holds and puts the
 * originals back when the next cue turns it off. Glows, sprites, lines and points disappear in the
 * label image.
 *
 * Classes come, in this order, from `userData.label` on the mesh or any parent (the player sets it on
 * actors, vehicle props and story props with a `label`), from the photo texture of the material, and
 * otherwise `fallback`.
 */
export const LABEL_COLORS=Object.freeze({
 road:'#804080',sidewalk:'#f423e8',building:'#464646',wall:'#66669c',fence:'#be9999',pole:'#999999',
 light:'#faaa1e',sign:'#dcdc00',vegetation:'#6b8e23',terrain:'#98fb98',sky:'#4682b4',person:'#dc143c',
 rider:'#ff0000',car:'#00008e',truck:'#000046',bus:'#003c64',object:'#999999',
});

// Photo texture names (look/photo.js) to classes. First match wins.
const BY_TEXTURE=[
 [/road|asphalt|aggregate|tarmac/,'road'],
 [/paving|driveway|kerb|curb|sidewalk|pavement/,'sidewalk'],
 [/palm|leaf|leaves|foliage|tree|bark|hedge|shrub|frond/,'vegetation'],
 [/grass|lawn|soil|dirt|gravel|backdrop|hills/,'terrain'],
 [/sky/,'sky'],
 [/sign|billboard/,'sign'],
 [/pole|lamp/,'pole'],
 [/plaster|stucco|brick|roof|tile|siding|block|wood|glass|window|door|concrete|metal|corrugated/,'building'],
];

export function labelOf(object,fallback='building'){
 for(let n=object;n;n=n.parent)if(n.userData?.label)return n.userData.label;
 const mats=Array.isArray(object.material)?object.material:[object.material];
 for(const m of mats){const name=(m?.map?.name??'').toLowerCase();if(!name)continue;for(const [re,label] of BY_TEXTURE)if(re.test(name))return label;}
 return fallback;
}

const isGlow=m=>m&&(m.blending===THREE.AdditiveBlending||(m.transparent&&m.opacity<.98&&!m.map));

export function createLabelView(scene){
 let active=null;const saved=new Map(),cache=new Map();
 const hidden=new THREE.MeshBasicMaterial({visible:false});
 const flat=color=>{let m=cache.get(color);if(!m){m=new THREE.MeshBasicMaterial({color,toneMapped:false,fog:false});cache.set(color,m);}return m;};
 let background=null,fog=null;
 function on(palette){
  const colors={...LABEL_COLORS,...palette};
  scene.traverse(n=>{
   if(!(n.isMesh||n.isSprite||n.isPoints||n.isLine)||!n.material)return;
   saved.set(n,n.material);
   const mats=Array.isArray(n.material)?n.material:[n.material];
   if(n.isSprite||n.isPoints||n.isLine||mats.every(isGlow)){n.material=hidden;return;}
   const label=labelOf(n,colors.fallback?'fallback':'building');
   n.material=label==='hidden'?hidden:flat(colors[label]??colors.object);
  });
  background=scene.background;fog=scene.fog;scene.background=new THREE.Color(colors.sky);scene.fog=null;
 }
 function off(){
  for(const [n,m] of saved)n.material=m;saved.clear();
  scene.background=background;scene.fog=fog;background=fog=null;
 }
 return {
  /** `palette`: false/null for the normal picture, true or {class: colour} for the label image. */
  set(palette){
   const key=palette?JSON.stringify(palette===true?{}:palette):null;
   if(key===active)return;
   if(active!==null)off();
   active=key;if(key!==null)on(palette===true?{}:palette);
  },
  get on(){return active!==null;},
 };
}
