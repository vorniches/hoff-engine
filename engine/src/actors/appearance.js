import { createRandom, deriveSeed } from '../engine/random.js';

const builds = {
  lean:     { shoulder: .93, waist: .84, depth: .90, limb: .88 },
  regular:  { shoulder: 1, waist: 1, depth: 1, limb: 1 },
  athletic: { shoulder: 1.15, waist: .96, depth: 1.08, limb: 1.16 },
  heavy:    { shoulder: 1.09, waist: 1.28, depth: 1.31, limb: 1.12 },
};

// Each head pairs a diffuse tile with the jaw, cheek and nose it was painted for.
const heads = {
  angular:  { tile: 0, jaw: .91, cheek: .96, nose: 1.08 },
  lined:    { tile: 1, jaw: .95, cheek: .97, nose: 1.04 },
  round:    { tile: 2, jaw: 1.13, cheek: 1.10, nose: .91 },
  sculpted: { tile: 3, jaw: 1.04, cheek: 1.07, nose: 1.02 },
  oval:     { tile: 4, jaw: .89, cheek: 1.00, nose: .96 },
  tapered:  { tile: 5, jaw: .82, cheek: .98, nose: .93 },
};
const outfits = ['tee', 'hoodie', 'workshirt', 'jacket'];
const skinTones = ['#e5b491', '#c98f6f', '#d6a781', '#a46c50', '#87563e', '#684332'];
const clothes = ['#6c7787', '#a47b52', '#8a4442', '#5a795f', '#c1b7a1', '#546676', '#63556e'];
const pants = ['#46617b', '#344252', '#81765d', '#514f53', '#526480'];
const hairTones = ['#322922', '#564235', '#29292c', '#97826a', '#634735'];

/** Resolve a cast entry once. Explicit choices never shift the other seeded choices. */
export function resolveActorAppearance(spec) {
  const { appearance = {}, id, style = {} } = spec;
  const { random } = createRandom(deriveSeed(appearance.seed ?? id, 'pedestrian'));
  const pick = options => options[Math.floor(random() * options.length)];
  const defaults = {
    build: pick(Object.keys(builds)), face: pick(Object.keys(heads)), outfit: pick(outfits),
    skin: pick(skinTones), top: pick(clothes), bottom: pick(pants),
    hair: pick(['short', 'buzz', 'bald', 'ponytail', 'dreads']), hairColor: pick(hairTones),
  };
  const build = appearance.build ?? defaults.build;
  const face = appearance.face ?? defaults.face;
  const authoredOutfit = style.hood ? 'hoodie' : style.tie || style.shirt ? 'jacket' :
    style.badge || style.belt ? 'workshirt' : style.sleeves === 'short' ? 'tee' : null;
  const outfit = appearance.outfit ?? authoredOutfit ?? defaults.outfit;
  if (!Object.hasOwn(builds, build)) throw new Error(`Unknown actor build "${build}"`);
  if (!Object.hasOwn(heads, face)) throw new Error(`Unknown actor face "${face}"`);
  if (!outfits.includes(outfit)) throw new Error(`Unknown actor outfit "${outfit}"`);
  return {
    build, face, outfit, body: builds[build], headShape: heads[face], torsoLength: .91 + .17*random(),
    skin: spec.skin ?? defaults.skin, top: spec.top ?? defaults.top, bottom: spec.bottom ?? defaults.bottom,
    shoes: spec.shoes ?? (outfit === 'jacket' ? '#443c39' : '#837f78'),
    hair: spec.hair === undefined ? (style.cap || style.beret ? 'short' : defaults.hair) : spec.hair,
    hairColor: spec.hairColor ?? defaults.hairColor, style,
  };
}
