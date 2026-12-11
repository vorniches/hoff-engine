// The channel's editing style: framings, move timings, the evidence card and the sound kit. Every episode
// is cut with these values; an episode overrides any part through `style` in its review/rough-cut-edl.json.

export const STYLE = {
  fps: 30,
  // Camera colour for the current room and lights; the episode sets its own after a new recording.
  grade: 'colorchannelmixer=rr=0.95:gg=1.06:bb=1.01,colorbalance=rs=-0.02:bs=0.04:rh=0.02:bh=-0.02,eq=contrast=1.06:saturation=1.08:gamma=1.04,vignette=angle=PI/6',
  framing: {
    // Where the host's face sits in the camera original (0..1).
    host: { x: .46, y: .48 },
    // Ordinary host shot. Blocks alternate between these zooms so that a jump between takes reads as a cut.
    base: [{ z: 1, ay: .48 }, { z: 1.14, ay: .44 }],
    // Punch-in beside an evidence card: the host moves to the left third.
    card: { z: 1.4, ax: .3, ay: .42 },
    // Centred close-up for emphasis.
    close: { z: 1.55, ax: .5, ay: .42 },
    // Every hold creeps further in by this factor, so the picture never sits still.
    drift: 1.035,
  },
  timing: {
    punch: .45,      // camera move into and out of the card framing
    cardLead: .2,    // the card starts flying in this long before its planned start
    cardIn: .6,      // flight onto the rest pose
    glint: 0,        // light sweep across the card after it lands (off)
    cardOut: .32,    // flight off screen
    close: .28,      // push into the close-up and back
    through: .3,     // zoom-through into a full-screen insert
    settle: .5,      // the full-screen insert settles from its zoomed-in arrival
    mergeGap: 1.6,   // inserts closer than this share one move (the camera stays in)
  },
  card: {
    // Region of the frame that holds the card (x, y, w, h as fractions of the frame).
    box: [.45, .12, .5, .76],
    // Rest pose: the edge next to the host recedes slightly.
    rest: { ry: -8, rx: 2, rz: -1 },
    shadow: 'drop-shadow(0 8px 16px rgba(0,0,0,.28))',
  },
  // Transition sounds, peak-aligned to the move they mark (files and credits in longform/channel/sounds).
  sounds: {
    punch: { file: 'whoosh-soft', gain: -14 },
    cardIn: { file: 'swish-card', gain: -12 },
    cardOut: { file: 'swish-out', gain: -18 },
    close: { file: 'whoosh-push', gain: -16 },
    through: { file: 'whoosh-through', gain: -11 },
    // `tail` cuts a sound this many seconds after its peak, so the intro whoosh hands over to the intro music
    // instead of ringing on under it.
    intro: { file: 'whoosh-rise', gain: -10, tail: 0.35 },
  },
  music: {
    // Background score under the whole episode, ducked under the voice. Loudness of the bed before ducking.
    bedLufs: -33,
    // Channel intro and outro cues, a little under the voice in the final mix: music has a much higher
    // crest than speech, and a louder cue would only be squashed by the final limiter.
    cueLufs: -22,
    fade: 2.5,
  },
  // Voice clean-up after the shorts chain (shorts/scripts/lib/mix.js): de-essing, a little presence, and a
  // fast limiter on plosives so the final limiter does not pull the music down with them.
  voiceExtra: 'deesser=i=0.35:f=0.55,equalizer=f=180:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1.2:g=1.8,equalizer=f=9000:t=h:w=0.7:g=1,alimiter=limit=0.5:attack=2:release=60:level=disabled',
  loudness: { lufs: -14, truePeak: -1 },
};

/** Deep merge of an episode's overrides onto the channel style. */
export function styleFor(overrides = {}) {
  const merge = (a, b) => {
    if (Array.isArray(b) || typeof b !== 'object' || b === null) return b;
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = merge(a?.[k], v);
    return out;
  };
  return merge(STYLE, overrides);
}
