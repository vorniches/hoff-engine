import * as THREE from 'three';

// Atlas rows hold portraits, then garment fronts, details, and plain suiting wool (a tailored jacket's
// body and sleeves). Each tile has edge padding.
export const CLOTH = Object.freeze({ hoodie: 6, workshirt: 7, tee: 8, denim: 9, pressed: 10, sleeve: 11, suit: 16 });
export const DETAIL = Object.freeze({ hair: 12, locks: 13, hand: 14, sneaker: 15 });
const columns = 4, rows = 5, tileSize = 128, padding = 4;
const atlas = new THREE.Texture();
atlas.name = 'Pedestrian diffuse atlas';
atlas.colorSpace = THREE.SRGBColorSpace;
atlas.magFilter = THREE.LinearFilter;
atlas.minFilter = THREE.LinearMipmapLinearFilter;
let loading;


export function loadActorTextures() {
  if (!loading) {
    const url = new URL('./textures/pedestrians.png', import.meta.url);
    loading = new THREE.ImageLoader().loadAsync(url.href).then(image => {
      atlas.image = image;
      atlas.needsUpdate = true;
    }).catch(error => { loading = undefined; throw error; });
  }
  return loading;
}

// Materials belong to the actor. All actors sample the same immutable atlas.
export function createActorMaterials() {
  const palette = new Map();
  function material(color, textured, feather = false) {
    const hex = new THREE.Color(color).getHex();
    const key = hex * 3 + Number(textured) + Number(feather);
    if (!palette.has(key)) {
      palette.set(key, new THREE.MeshStandardMaterial({ color: hex, map: textured ? atlas : null, roughness: 1, vertexColors: feather, transparent: feather, alphaTest: feather ? .025 : 0 }));
    }
    return palette.get(key);
  }
  return {
    fabric: color => material(color,true),
    scalp: color => material(color,true,true),
    pigment: (color, shade, mix = 0) => material(new THREE.Color(color).lerp(new THREE.Color(shade),mix),false),
    // Portrait skin: the tile below the chin is photo neck, a pale band under the jaw when the head tilts
    // back. Faces turned downward darken into the shadow of the jaw instead.
    face: color => {
      const key = `face|${new THREE.Color(color).getHex()}`;
      if (!palette.has(key)) {
        const mat = material(color,true).clone();
        mat.onBeforeCompile = shader => {
          shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUnder;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUnder = smoothstep(-.15, -.65, normal.y);');
          shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUnder;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(1., .5, vUnder);');
        };
        mat.customProgramCacheKey = () => 'face-under-jaw';
        palette.set(key, mat);
      }
      return palette.get(key);
    },
    dispose() { for (const mat of palette.values()) mat.dispose(); palette.clear(); },
  };
}

export function selectActorTile(geometry, tile) {
  if (tile === undefined) return geometry;
  const uv = geometry.getAttribute('uv');
  const inset = padding / tileSize;
  for (let i = 0; i < uv.count; i++) {
    const u = inset + uv.getX(i) * (1 - 2 * inset);
    const v = inset + uv.getY(i) * (1 - 2 * inset);
    uv.setXY(i, (tile % columns + u) / columns, (rows - 1 - Math.floor(tile / columns) + v) / rows);
  }
  return geometry;
}
