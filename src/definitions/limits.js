/** Construction limits for the supported full-rebuild courtyard definitions. */
export const MAX_STRUCTURE_WIDTH = 200;
// The widest supported facade needs 64 rear-window positions; shelters need 61 seats.
export const MAX_LINEAR_STEPS = 128;
/** Count first, then iterate integers. A floating coordinate never controls termination. */
export function constructionCount(span, step, inclusive=false) {
  const count = Math.max(0, inclusive ? Math.floor(span / step) + 1 : Math.ceil(span / step));
  if (!Number.isFinite(span) || !Number.isFinite(step) || step <= 0 ||
      !Number.isSafeInteger(count) || count > MAX_LINEAR_STEPS) {
    throw new RangeError('Construction loop exceeds the supported linear part budget');
  }
  return count;
}
// Conservative HDR envelope: gain products and the ACES quadratic fit retain
// float32 headroom, including exposure / 0.6 and the color conversion matrices.
export const MAX_ENVIRONMENT_GAIN = 2 ** 16;
// An inverse-meter density up to one already supports an e-fold distance of one meter.
// Bounding it also keeps the density-square term in the fog shader finite.
export const MAX_FOG_DENSITY = 1;
