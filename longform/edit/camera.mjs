// Camera moves on a still frame or footage: a crop rectangle that changes over time, rendered with ffmpeg's
// `perspective` filter so zooms and pans move by fractions of a pixel (zoompan snaps to whole pixels and
// shakes on slow moves).
//
// A framing is {z, fx, fy, ax, ay}: zoom factor, the source point (0..1) to keep on screen, and where on the
// output (0..1) that point appears. Keys are [{t, rect, ease}] in seconds from the start of the input; `ease`
// describes the move that arrives at that key ('hold', 'linear', 'inOut', 'out', 'in').

export const W = 1920, H = 1080;

/** The source rectangle for a framing, kept inside the frame. */
export function rect({ z = 1, fx = .5, fy = .5, ax = fx, ay = fy }) {
  const w = W / z, h = H / z;
  const x = Math.min(Math.max(fx * W - ax * w, 0), W - w);
  const y = Math.min(Math.max(fy * H - ay * h, 0), H - h);
  return { x, y, w };
}

/** Scale a rectangle about its centre (z > 1 zooms further in). */
export function zoomed(r, z, cx = r.x + r.w / 2, cy = r.y + r.w * H / W / 2) {
  const w = r.w / z, h = w * H / W;
  return { x: Math.min(Math.max(cx - (cx - r.x) / z, 0), W - w), y: Math.min(Math.max(cy - (cy - r.y) / z, 0), H - h), w };
}

const EASE = {
  linear: 'ld(0)',
  inOut: 'ld(0)*ld(0)*ld(0)*(ld(0)*(6*ld(0)-15)+10)',
  out: '1-pow(1-ld(0),4)',
  in: 'pow(ld(0),3)',
};

const num = (v) => (Math.round(v * 1000) / 1000).toString();

/** An ffmpeg expression of one rectangle field over time T (seconds). */
function field(keys, f, T) {
  let expr = num(keys[keys.length - 1].rect[f]);
  for (let i = keys.length - 1; i > 0; i--) {
    const a = keys[i - 1], b = keys[i], va = a.rect[f], vb = b.rect[f];
    const seg = b.ease === 'hold' || Math.abs(vb - va) < 1e-3 || b.t - a.t < 1e-3
      ? num(b.ease === 'hold' ? va : vb)
      : `st(0,(${T}-${num(a.t)})/${num(b.t - a.t)});${num(va)}+${num(vb - va)}*(${EASE[b.ease] ?? EASE.inOut})`;
    expr = `if(lt(${T},${num(b.t)}),${seg},${expr})`;
  }
  return `if(lt(${T},${num(keys[0].t)}),${num(keys[0].rect[f])},${expr})`;
}

/** A `perspective` filter that plays the keyed crop at `fps`, output W×H. */
export function perspective(keys, fps) {
  keys = [...keys].sort((a, b) => a.t - b.t);
  const T = `(in/${fps})`;
  const x = field(keys, 'x', T), y = field(keys, 'y', T), w = field(keys, 'w', T);
  const h = `(${w})*${H / W}`;
  const q = (s) => `'${s}'`;
  return `perspective=x0=${q(x)}:y0=${q(y)}:x1=${q(`${x}+${w}`)}:y1=${q(y)}:x2=${q(x)}:y2=${q(`${y}+${h}`)}:x3=${q(`${x}+${w}`)}:y3=${q(`${y}+${h}`)}:interpolation=cubic:eval=frame`;
}
