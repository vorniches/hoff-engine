/** uint32 LCG compatible with the prototype. Zero is a valid explicit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  return { random, range: (a, b) => a + random() * (b - a), getState: () => state };
}
/** FNV-1a over UTF-8 bytes of `${sceneSeed}:${objectId}`, uint32 arithmetic. */
export function deriveSeed(sceneSeed, objectId) {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(`${sceneSeed}:${objectId}`)) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash;
}
