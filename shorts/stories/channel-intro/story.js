import { boulevardPass } from '../../../longform/channel/boulevard.js';

// Down the boulevard, up over the rooftops, then the camera tips back almost straight up (about 80°) into
// the evening sky, where the episode title appears on its own layer.
const start = { p: [30, 2.8, 1], l: [-34, 6, 0], fov: 51 };
const rise = { p: [6, 4.6, 0], l: [-45, 9.5, 0], fov: 51 };
const skyline = { p: [-14, 12.5, 0], l: [-80, 19, -2], fov: 50 };
const tipping = { p: [-20, 15.5, 0], l: [-46, 45, -1], fov: 52 };
const sky = { p: [-23, 17, 0], l: [-30.5, 59, -1], fov: 54 };
const drift = { p: [-24, 17.6, 0], l: [-31, 60, -1.3], fov: 55 };
export default boulevardPass('channel-intro', 10, [
  { t: 0, from: start, to: rise, ease: 'linear' },
  { t: 2.6, from: rise, to: skyline, ease: 'out' },
  { t: 5.2, from: skyline, to: tipping, ease: 'in' },
  { t: 6.4, from: tipping, to: sky, ease: 'out' },
  { t: 7.8, from: sky, to: drift, ease: 'linear' },
]);
