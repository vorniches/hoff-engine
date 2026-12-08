import banner from '../../shorts/stories/channel-banner/story.js';

export function boulevardPass(id, duration, camera) {
  const props = { ...banner.props };
  const tracks = { ...banner.tracks };
  delete props.monitorSign;
  delete tracks.monitorSign;
  return { ...banner, id, title: id, props, tracks, size: { width: 1920, height: 1080 },
    duration, beats: [{ id: 'flyover', t: 0, end: duration }], camera };
}
