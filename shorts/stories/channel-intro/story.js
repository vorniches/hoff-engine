import { boulevardPass } from '../../../longform/channel/boulevard.js';

const start = { p: [30, 2.8, 1], l: [-34, 6, 0], fov: 51 };
const rise = { p: [4, 4.7, 0], l: [-45, 9.5, 0], fov: 51 };
const skyline = { p: [-18, 14, 0], l: [-80, 18, -2], fov: 49 };
export default boulevardPass('channel-intro', 6, [
  { t: 0, from: start, to: rise, ease: 'linear' },
  { t: 2, from: rise, to: skyline, ease: 'out' },
]);
