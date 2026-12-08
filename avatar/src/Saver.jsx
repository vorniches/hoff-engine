import React from 'react';
import { CRTMonitor } from './CRTMonitor.jsx';
import { ClaudeTerminal } from './ClaudeTerminal.jsx';

// Screensaver: the channel banner scene from the story player, live and looping, fills the screen,
// and a small CRT monitor flies over it, bouncing off the edges like a DVD player's logo. It turns its
// face towards where it is heading (within limits, so its back never shows) and banks into each turn.
// URL: ?saver=1 [&scene=<player url>] [&size=<monitor width as a fraction of the screen>].
// Click or F toggles fullscreen.
// The scene comes from the same host as this page: the screensaver host on 5183 (scripts/saver-server.js)
// serves this page at /saver/ and the story player at /. Opened elsewhere (the avatar dev server), it
// still takes the scene from 5183.
const SCENE_HOST = location.pathname.startsWith('/saver') ? '' : 'http://localhost:5183';
const DEFAULT_SCENE = `${SCENE_HOST}/?story=channel-banner&clean=1&autoplay=1&loop=1`;

export function Saver() {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') ?? DEFAULT_SCENE;
  const share = Number(params.get('size') ?? .06);
  const [view, setView] = React.useState({ w: innerWidth, h: innerHeight });
  const monitor = React.useRef(null);
  const [pose, setPose] = React.useState({ spin: 30, pitch: -14, roll: 0 });

  React.useEffect(() => {
    const onResize = () => setView({ w: innerWidth, h: innerHeight });
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);

  const width = view.w * share, height = width * .92;

  // Constant speed, reflected at the edges; position kept in a ref so React does not re-render per frame.
  React.useEffect(() => {
    const state = { x: view.w * .3, y: view.h * .25, vx: 1, vy: .72, spin: 30, pitch: -14, shown: 0 };
    let last = performance.now(), frame;
    const step = (now) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const speed = view.w * .09;
      state.x += state.vx * speed * dt; state.y += state.vy * speed * dt;
      if (state.x < 0) { state.x = 0; state.vx = Math.abs(state.vx); }
      if (state.x > view.w - width) { state.x = view.w - width; state.vx = -Math.abs(state.vx); }
      if (state.y < 0) { state.y = 0; state.vy = Math.abs(state.vy); }
      if (state.y > view.h - height) { state.y = view.h - height; state.vy = -Math.abs(state.vy); }
      if (monitor.current) monitor.current.style.transform = `translate(${state.x}px, ${state.y}px)`;
      // Face the heading: right turns the front right (+), down tilts it down (-). Ease towards it, bank
      // by how far the turn still has to go.
      const k = Math.min(1, dt * 2.2), spinTo = 35 * Math.sign(state.vx), pitchTo = -4 - 10 * Math.sign(state.vy);
      const roll = (spinTo - state.spin) * .25;
      state.spin += (spinTo - state.spin) * k; state.pitch += (pitchTo - state.pitch) * k;
      if (now - state.shown > 33) { state.shown = now; setPose({ spin: state.spin, pitch: state.pitch, roll }); }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [view, width, height]);

  React.useEffect(() => {
    const toggle = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    const onKey = (e) => { if (e.code === 'KeyF') toggle(); };
    addEventListener('keydown', onKey); addEventListener('click', toggle);
    return () => { removeEventListener('keydown', onKey); removeEventListener('click', toggle); };
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden', cursor: 'none' }}>
      <iframe src={scene} title="scene" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, pointerEvents: 'none' }}/>
      <div ref={monitor} style={{ position: 'absolute', left: 0, top: 0, width, height, willChange: 'transform', transformOrigin: '50% 50%' }}>
        {/* The monitor and its terminal are laid out for a 640 px stage; scale the whole thing down. */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 640, height: 640 * .92, transform: `scale(${width / 640})`, transformOrigin: '0 0' }}>
          <div style={{ position: 'relative', width: 640, height: 640 * .92 }}>
            <CRTMonitor angle="threequarter" palette="beige" spin={pose.spin} pitch={pose.pitch} roll={pose.roll} screen={<ClaudeTerminal variant="refactor"/>}/>
          </div>
        </div>
      </div>
    </div>
  );
}
