import React from 'react';
import {
  StickerCRT, StickerFloppy, StickerVHS, StickerCoffee, StickerTerminal,
  StickerPager, StickerCD, StickerFolder, StickerCursor, StickerStar, StickerPalm,
} from './stickers.jsx';
import { GTASunset } from './backgrounds/GTASunset.jsx';
import { CRTMonitor } from './CRTMonitor.jsx';
import { ClaudeTerminal } from './ClaudeTerminal.jsx';
// Sticker deck for floating objects
const stickerDeck = [
  { C: StickerCRT,    props: {} },
  { C: StickerFloppy, props: { fill:'#ff6ad5', accent:'#b3338a' } },
  { C: StickerFloppy, props: { fill:'#7af5ff', accent:'#2a90a8' } },
  { C: StickerFloppy, props: { fill:'#ffd36a', accent:'#b3882a' } },
  { C: StickerVHS,    props: {} },
  { C: StickerCoffee, props: {} },
  { C: StickerTerminal, props: {} },
  { C: StickerPager,  props: {} },
  { C: StickerCD,     props: {} },
  { C: StickerFolder, props: {} },
  { C: StickerCursor, props: {} },
  { C: StickerStar,   props: { fill:'#ffe082' } },
  { C: StickerStar,   props: { fill:'#ff7ad6' } },
  { C: StickerPalm,   props: {} },
];

function rng(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

// === Floating stickers — DVD-bounce style with rotation ===
// They live in a "play area" rectangle (within the canvas), avoid a centered
// monitor "exclusion box" + the bottom dark zone reserved for subtitles.
function FloatingStickers({
  width, height,
  exclusion,            // {x, y, w, h} — monitor area to avoid
  bottomReserve,        // px from bottom kept clear (subtitle zone)
  topReserve = 0,
  count = 14,
  speed = 1,
  paused = false,
  seed = 1,
}) {
  const containerRef = React.useRef(null);
  const stickersRef = React.useRef(null);
  const lastTRef = React.useRef(0);
  const rafRef = React.useRef(0);

  // Initialize positions/velocities — useState so render happens after init
  const exKey = exclusion ? `${exclusion.x}-${exclusion.y}-${exclusion.w}-${exclusion.h}` : 'none';
  const [initial, setInitial] = React.useState([]);
  React.useEffect(() => {
    const r = rng(seed);
    const arr = [];
    const playTop = topReserve;
    const playBottom = height - bottomReserve;
    for (let i = 0; i < count; i++) {
      const sIdx = Math.floor(r() * stickerDeck.length);
      const size = 90 + r() * 90;
      let x, y, tries = 0;
      do {
        x = r() * (width - size);
        y = playTop + r() * (playBottom - playTop - size);
        tries++;
      } while (exclusion && rectsOverlap({x,y,w:size,h:size}, exclusion) && tries < 40);
      const ang = r() * Math.PI * 2;
      const vmag = 30 + r() * 60;
      arr.push({ sIdx, size, x, y,
        vx: Math.cos(ang)*vmag, vy: Math.sin(ang)*vmag,
        rot: r()*360, vrot: (r()-0.5)*30 });
    }
    stickersRef.current = arr;
    setInitial(arr.slice());
  // eslint-disable-next-line
  }, [count, seed, width, height, exKey, bottomReserve, topReserve]);

  const syncDOM = React.useCallback(() => {
    const c = containerRef.current;
    if (!c) return;
    const arr = stickersRef.current || [];
    const nodes = c.children;
    for (let i = 0; i < arr.length; i++) {
      const n = nodes[i]; if (!n) continue;
      const s = arr[i];
      n.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.rot}deg)`;
    }
  }, []);

  React.useEffect(() => {
    function tick(t) {
      if (!lastTRef.current) lastTRef.current = t;
      const dt = Math.min(0.05, (t - lastTRef.current) / 1000);
      lastTRef.current = t;

      if (!paused) {
        const arr = stickersRef.current || [];
        const playTop = topReserve;
        const playBottom = height - bottomReserve;
        const sp = speed;
        for (const s of arr) {
          let nx = s.x + s.vx * dt * sp;
          let ny = s.y + s.vy * dt * sp;
          s.rot = (s.rot + s.vrot * dt * sp) % 360;

          // Bounce off play-area walls
          if (nx < 0)               { nx = 0; s.vx = Math.abs(s.vx); }
          if (nx + s.size > width)  { nx = width - s.size; s.vx = -Math.abs(s.vx); }
          if (ny < playTop)         { ny = playTop; s.vy = Math.abs(s.vy); }
          if (ny + s.size > playBottom) { ny = playBottom - s.size; s.vy = -Math.abs(s.vy); }

          // Bounce off exclusion box (monitor)
          if (exclusion) {
            const cand = {x:nx, y:ny, w:s.size, h:s.size};
            if (rectsOverlap(cand, exclusion)) {
              // Resolve by axis: choose axis with smallest penetration
              const overlapL = (cand.x + cand.w) - exclusion.x;
              const overlapR = (exclusion.x + exclusion.w) - cand.x;
              const overlapT = (cand.y + cand.h) - exclusion.y;
              const overlapB = (exclusion.y + exclusion.h) - cand.y;
              const minPen = Math.min(overlapL, overlapR, overlapT, overlapB);
              if (minPen === overlapL) { nx = exclusion.x - s.size; s.vx = -Math.abs(s.vx); }
              else if (minPen === overlapR) { nx = exclusion.x + exclusion.w; s.vx = Math.abs(s.vx); }
              else if (minPen === overlapT) { ny = exclusion.y - s.size; s.vy = -Math.abs(s.vy); }
              else { ny = exclusion.y + exclusion.h; s.vy = Math.abs(s.vy); }
            }
          }
          s.x = nx; s.y = ny;
        }
        syncDOM();
      } else {
        lastTRef.current = t;
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [paused, speed, height, width, bottomReserve, topReserve, exKey, syncDOM]);

  // Render the sticker DOM nodes once based on initial array
  return (
    <div ref={containerRef} style={{ position:'absolute', inset:0, pointerEvents:'none' }}>
      {initial.map((s, i) => {
        const Sticker = stickerDeck[s.sIdx].C;
        const props = stickerDeck[s.sIdx].props;
        return (
          <div key={i} style={{
            position:'absolute', left:0, top:0,
            transform: `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.rot}deg)`,
            filter:'drop-shadow(0 4px 0 rgba(0,0,0,0.25))',
            willChange:'transform',
          }}>
            <Sticker size={s.size} {...props}/>
          </div>
        );
      })}
    </div>
  );
}

function rectsOverlap(a, b) {
  return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
}

// === Glitches — random brief overlay effects on the screen ===
function ScreenGlitch({ enabled, paused, triggerKey, speed = 1 }) {
  const [active, setActive] = React.useState(null); // 'tear' | 'roll' | 'noise' | null
  const tRef = React.useRef(0);

  React.useEffect(() => {
    if (!enabled || paused) return;
    let alive = true;
    function loop() {
      const wait = (4000 + Math.random() * 6000) / speed;
      tRef.current = setTimeout(() => {
        if (!alive) return;
        const types = ['tear', 'roll', 'noise'];
        const which = types[Math.floor(Math.random() * types.length)];
        setActive(which);
        setTimeout(() => alive && setActive(null), 140 + Math.random() * 180);
        loop();
      }, wait);
    }
    loop();
    return () => { alive = false; clearTimeout(tRef.current); };
  }, [enabled, paused, speed]);

  React.useEffect(() => {
    if (triggerKey === 0) return;
    const types = ['tear', 'roll', 'noise'];
    const which = types[Math.floor(Math.random() * types.length)];
    setActive(which);
    const id = setTimeout(() => setActive(null), 220);
    return () => clearTimeout(id);
  }, [triggerKey]);

  if (!active) return null;
  if (active === 'tear') {
    return (
      <div style={{
        position:'absolute', left:0, right:0,
        top: `${20 + Math.random()*60}%`, height: '8%',
        background:'rgba(255,255,255,0.08)',
        boxShadow:'0 -1px 0 rgba(255,80,140,0.6), 0 1px 0 rgba(80,200,255,0.6)',
        transform:`translateX(${(Math.random()-0.5)*40}px)`,
        pointerEvents:'none', mixBlendMode:'screen',
      }}/>
    );
  }
  if (active === 'roll') {
    return (
      <div style={{
        position:'absolute', inset:0,
        background:'linear-gradient(to bottom, transparent 40%, rgba(255,255,255,0.18) 50%, transparent 60%)',
        animation:'cbRoll 200ms linear forwards',
        pointerEvents:'none', mixBlendMode:'screen',
      }}>
        <style>{`@keyframes cbRoll { from { transform: translateY(-100%); } to { transform: translateY(100%); } }`}</style>
      </div>
    );
  }
  // noise
  return (
    <div style={{
      position:'absolute', inset:0,
      backgroundImage:`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><filter id='n'><feTurbulence baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.6'/></svg>")`,
      mixBlendMode:'overlay', opacity:0.45, pointerEvents:'none',
    }}/>
  );
}

// === Backdrop scene ===
function Backdrop({
  format,        // '16x9' | '9x16'
  paused, speed, glitchOn, triggerKey, angle, count, greenScreen,
  backdrop,      // optional image URL (a still of a story scene) in place of the sunset and stickers
}) {
  const dims = format === '16x9' ? { w:1920, h:1080 } : { w:1080, h:1920 };

  // Layout: monitor sits centered in the available area, with a configurable
  // top reserve (for user image inserts) and bottom reserve (subtitles).
  const isHoriz = format === '16x9';
  const bottomReserve = isHoriz ? dims.h * 0.14 : dims.h * 0.26;
  const topReserve    = isHoriz ? dims.h * 0.12 : dims.h * 0.22;
  const playH = dims.h - bottomReserve - topReserve;

  const monH = isHoriz ? playH * 0.95 : Math.min(playH * 0.95, dims.w * 0.62);
  const monW = monH / 0.92; // body aspect ~ bodyW/bodyH = 0.92/0.80
  const monX = (dims.w - monW) / 2;
  const monY = topReserve + (playH - monH) / 2;

  const exclusion = { x: monX - 20, y: monY - 20, w: monW + 40, h: monH + 40 };

  // Mirror flips the monitor horizontally without changing its 3D angle.
  const mirror = angle === 'mirror';
  const realAngle = mirror ? 'threequarter' : angle;

  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', background: greenScreen ? '#00b140' : '#000' }}>
      {greenScreen ? (
        <div style={{ position:'absolute', inset:0, background:'#00b140' }}/>
      ) : backdrop ? (
        <img src={backdrop} alt="" style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover' }}/>
      ) : (
        <>
          {/* Sunset background - only in upper portion (above bottom dark area) */}
          <div style={{ position:'absolute', left:0, right:0, top:0, height: dims.h - bottomReserve, overflow:'hidden' }}>
            <GTASunset variant="vc" dim={1.0}/>
          </div>
          {/* Bottom dark zone for subtitles */}
          <div style={{
            position:'absolute', left:0, right:0,
            bottom:0, height: bottomReserve,
            background:'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, #000 30%)',
          }}/>
          {/* fade transition */}
          <div style={{
            position:'absolute', left:0, right:0,
            bottom: bottomReserve, height: 80,
            background:'linear-gradient(180deg, transparent, rgba(0,0,0,0.7))',
            pointerEvents:'none',
          }}/>

          {/* Floating stickers - behind monitor, in upper portion only */}
          <FloatingStickers
            width={dims.w} height={dims.h}
            bottomReserve={bottomReserve}
            topReserve={20}
            exclusion={exclusion}
            count={count}
            speed={speed}
            paused={paused}
            seed={isHoriz ? 7 : 13}
          />
        </>
      )}

      {/* Monitor on top */}
      <div style={{
        position:'absolute',
        left: monX, top: monY,
        width: monW, height: monH,
        zIndex: 5,
        transform: mirror ? 'scaleX(-1)' : 'none',
      }}>
        <CRTMonitor angle={realAngle} palette="beige"
          screen={
            <div style={{
              position:'absolute', inset:0,
              transform: mirror ? 'scaleX(-1)' : 'none', // un-mirror screen text
            }}>
              <ClaudeTerminal variant={greenScreen ? "policies" : "refactor"}/>
              <ScreenGlitch enabled={glitchOn} paused={paused} triggerKey={triggerKey} speed={speed}/>
            </div>
          }
        />
      </div>
    </div>
  );
}

// === Stage — scales the fixed-size canvas to fit viewport ===
function Stage({ children, w, h, compact = false }) {
  const [scale, setScale] = React.useState(1);
  React.useEffect(() => {
    function fit() {
      const sx = (window.innerWidth - (compact ? 0 : 40)) / w;
      const sy = (window.innerHeight - (compact ? 0 : 160)) / h; // leave room for the control bar when shown
      setScale(Math.max(0.05, Math.min(sx, sy)));
    }
    fit(); window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [w, h, compact]);
  return (
    <div style={{
      position:'absolute', left:'50%', top: compact ? '50%' : 'calc(50% + 40px)',
      width:w, height:h,
      transform:`translate(-50%, -50%) scale(${scale})`,
      transformOrigin:'center',
      background:'#000', boxShadow:'0 0 60px rgba(0,0,0,0.8)',
    }}>{children}</div>
  );
}

// === Control bar ===
function ControlBar({ paused, setPaused, speed, setSpeed, glitchOn, setGlitchOn, triggerGlitch, format, setFormat, angle, setAngle, count, setCount, greenScreen, setGreenScreen }) {
  return (
    <div style={{
      position:'fixed', top:12, left:'50%', transform:'translateX(-50%)',
      zIndex:1000, display:'flex', gap:10, alignItems:'center',
      flexWrap:'wrap', justifyContent:'center',
      maxWidth:'calc(100vw - 24px)',
      background:'rgba(20,10,40,0.85)', backdropFilter:'blur(10px)',
      border:'1px solid rgba(255,255,255,0.15)',
      color:'#fff', padding:'8px 14px', borderRadius:18,
      fontFamily:'"Geist Mono", monospace', fontSize:12, letterSpacing:'0.06em',
      boxShadow:'0 6px 24px rgba(0,0,0,0.6)',
    }}>
      <button onClick={() => setPaused(p => !p)}
        style={btn(paused ? '#a6e3a1' : '#ff7ad6')}>
        {paused ? '▶ play' : '⏸ pause'}
      </button>

      <span style={sep}>·</span>

      <label style={{ display:'flex', gap:6, alignItems:'center' }}>
        speed
        <input type="range" min="0" max="2" step="0.05" value={speed}
          onChange={e => setSpeed(parseFloat(e.target.value))}
          style={{ width:90 }}/>
        <span style={{ width:38, textAlign:'right' }}>{speed.toFixed(2)}×</span>
      </label>

      <span style={sep}>·</span>

      <label style={{ display:'flex', gap:6, alignItems:'center' }}>
        density
        <input type="range" min="4" max="36" step="1" value={count}
          onChange={e => setCount(parseInt(e.target.value, 10))}
          style={{ width:90 }}/>
        <span style={{ width:28, textAlign:'right' }}>{count}</span>
      </label>

      <span style={sep}>·</span>

      <label style={{ display:'flex', gap:6, alignItems:'center', cursor:'pointer' }}>
        <input type="checkbox" checked={glitchOn} onChange={e => setGlitchOn(e.target.checked)}/>
        glitches
      </label>
      <button onClick={triggerGlitch} style={btn('#7af5ff')}>⚡ trigger</button>

      <span style={sep}>·</span>

      <label style={{ display:'flex', gap:6, alignItems:'center', cursor:'pointer' }}>
        <input type="checkbox" checked={greenScreen} onChange={e => setGreenScreen(e.target.checked)}/>
        green screen
      </label>

      <span style={sep}>·</span>

      <span>format:</span>
      {['16x9','9x16'].map(f => (
        <button key={f} onClick={() => setFormat(f)}
          style={{ ...btn(format===f ? '#ffe082' : 'rgba(255,255,255,0.1)'),
                   color: format===f ? '#1a0a2a' : '#fff' }}>
          {f === '16x9' ? '16:9 video' : '9:16 shorts'}
        </button>
      ))}

      <span style={sep}>·</span>

      <span>angle:</span>
      <select value={angle} onChange={e => setAngle(e.target.value)}
        style={{ background:'rgba(255,255,255,0.1)', color:'#fff',
          border:'1px solid rgba(255,255,255,0.2)', borderRadius:6,
          padding:'4px 8px', fontFamily:'inherit', fontSize:12,
          letterSpacing:'inherit' }}>
        <option value="threequarter">¾ default</option>
        <option value="front">front</option>
        <option value="low">low</option>
        <option value="high">high</option>
        <option value="mirror">mirror (¾ left)</option>
      </select>
    </div>
  );
}

const btn = (c) => ({
  background: c, color:'#1a0a2a', border:'none',
  padding:'5px 10px', borderRadius:999, cursor:'pointer',
  fontFamily:'inherit', fontSize:12, letterSpacing:'inherit',
  fontWeight:700,
});
const sep = { opacity:0.3 };

function App() {
  const params = new URLSearchParams(location.search);
  const [showUi, setShowUi] = React.useState(params.get('ui') !== '0');
  React.useEffect(() => {
    const onKey = (e) => { if (e.code === 'KeyH') setShowUi((v) => !v); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [paused, setPaused] = React.useState(false);
  const [speed, setSpeed] = React.useState(1);
  const [count, setCount] = React.useState(16);
  const [glitchOn, setGlitchOn] = React.useState(true);
  const [triggerKey, setTriggerKey] = React.useState(0);
  const [format, setFormat] = React.useState(params.get('format') === '9x16' ? '9x16' : '16x9');
  const [angle, setAngleRaw] = React.useState(params.get('angle') ?? 'threequarter');
  const [greenScreen, setGreenScreen] = React.useState(params.get('green') === '1');
  const backdrop = params.get('bg');

  const dims = format === '16x9' ? { w:1920, h:1080 } : { w:1080, h:1920 };

  return (
    <>
      {showUi && <ControlBar
        paused={paused} setPaused={setPaused}
        speed={speed} setSpeed={setSpeed}
        count={count} setCount={setCount}
        glitchOn={glitchOn} setGlitchOn={setGlitchOn}
        triggerGlitch={() => setTriggerKey(k => k + 1)}
        format={format} setFormat={setFormat}
        angle={angle} setAngle={setAngleRaw}
        greenScreen={greenScreen} setGreenScreen={setGreenScreen}
      />}
      <Stage w={dims.w} h={dims.h} compact={!showUi}>
        <Backdrop
          format={format}
          paused={paused} speed={speed} count={count}
          glitchOn={glitchOn} triggerKey={triggerKey}
          angle={angle}
          greenScreen={greenScreen}
          backdrop={backdrop}
        />
      </Stage>
    </>
  );
}

export { App };
