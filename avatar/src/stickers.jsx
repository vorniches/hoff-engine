import React from 'react';
// Isometric sticker-style objects with a black outline, flat fills + simple shading.
// Designed to be tiled as a rotating / scattered pattern across a background.
// All objects share a common look: 3-4px black stroke, 2-tone fill, chunky shadow face.

const STROKE = '#0a0514';
const SW = 3.2;

function Base({ viewBox = '0 0 100 100', size, style, children }) {
  return (
    <svg viewBox={viewBox} width={size} height={size}
      style={{ display:'block', overflow:'visible', ...style }}>
      <g stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" strokeLinecap="round" fill="none">
        {children}
      </g>
    </svg>
  );
}

/* ---------- CRT monitor (iso) ---------- */
function StickerCRT({ size=120, fill='#f0deb4', accent='#d4b97a', screen='#1a0a2a', style }) {
  return (
    <Base size={size} viewBox="0 0 140 130" style={style}>
      {/* back depth */}
      <path d="M30 110 L18 98 L18 38 L30 26" fill={accent}/>
      <path d="M18 38 L96 30 L108 42" fill={accent}/>
      {/* main body */}
      <rect x="30" y="26" width="80" height="84" rx="6" fill={fill}/>
      {/* screen */}
      <rect x="40" y="36" width="60" height="46" rx="4" fill={screen}/>
      {/* scanlines on screen */}
      <line x1="44" y1="46" x2="76" y2="46" stroke="#ff7ad6" strokeWidth="2" opacity="0.9"/>
      <line x1="44" y1="54" x2="90" y2="54" stroke="#7af5ff" strokeWidth="2" opacity="0.9"/>
      <line x1="44" y1="62" x2="70" y2="62" stroke="#d3e9c6" strokeWidth="2" opacity="0.9"/>
      {/* buttons */}
      <circle cx="90" cy="96" r="2" fill={STROKE}/>
      <circle cx="96" cy="96" r="2" fill={STROKE}/>
      {/* stand */}
      <rect x="58" y="110" width="24" height="8" fill={fill}/>
      <rect x="50" y="118" width="40" height="6" rx="1" fill={accent}/>
    </Base>
  );
}

/* ---------- Floppy 3.5" ---------- */
function StickerFloppy({ size=100, fill='#ff6ad5', accent='#b3338a', style }) {
  return (
    <Base size={size} viewBox="0 0 100 100" style={style}>
      <rect x="14" y="14" width="72" height="72" rx="4" fill={fill}/>
      {/* metal slider */}
      <rect x="26" y="18" width="48" height="22" rx="1" fill="#e7e4d8"/>
      <rect x="46" y="22" width="10" height="14" fill={accent}/>
      {/* label */}
      <rect x="22" y="46" width="56" height="34" rx="2" fill="#ffffff"/>
      <line x1="28" y1="58" x2="72" y2="58" strokeWidth="2"/>
      <line x1="28" y1="66" x2="64" y2="66" strokeWidth="2"/>
      <line x1="28" y1="74" x2="56" y2="74" strokeWidth="2"/>
    </Base>
  );
}

/* ---------- VHS tape ---------- */
function StickerVHS({ size=120, fill='#2a1a3e', accent='#ff4d8a', style }) {
  return (
    <Base size={size} viewBox="0 0 140 100" style={style}>
      <rect x="12" y="16" width="116" height="70" rx="4" fill={fill}/>
      <rect x="22" y="28" width="96" height="32" rx="2" fill="#0a0514"/>
      {/* reels */}
      <circle cx="48" cy="44" r="9" fill={accent}/>
      <circle cx="48" cy="44" r="3" fill={STROKE}/>
      <circle cx="92" cy="44" r="9" fill={accent}/>
      <circle cx="92" cy="44" r="3" fill={STROKE}/>
      {/* label */}
      <rect x="22" y="66" width="96" height="14" rx="1" fill="#fff0d5"/>
      <line x1="28" y1="73" x2="78" y2="73" strokeWidth="2"/>
    </Base>
  );
}

/* ---------- Coffee cup ---------- */
function StickerCoffee({ size=100, fill='#ffffff', accent='#a84a2e', style }) {
  return (
    <Base size={size} viewBox="0 0 100 120" style={style}>
      {/* sleeve */}
      <path d="M20 50 L80 50 L72 110 L28 110 Z" fill={accent}/>
      {/* cup above sleeve */}
      <path d="M22 30 L78 30 L80 50 L20 50 Z" fill={fill}/>
      {/* lid */}
      <path d="M18 22 L82 22 L78 30 L22 30 Z" fill={accent}/>
      <ellipse cx="50" cy="22" rx="32" ry="4" fill={accent}/>
      {/* steam */}
      <path d="M40 8 C 44 4, 36 0, 40 -6" strokeWidth="2.6"/>
      <path d="M54 10 C 58 6, 50 2, 54 -4" strokeWidth="2.6"/>
      {/* claude star on sleeve */}
      <path d="M50 72 L52 78 L58 80 L52 82 L50 88 L48 82 L42 80 L48 78 Z" fill="#fff0d5"/>
    </Base>
  );
}

/* ---------- Terminal window ---------- */
function StickerTerminal({ size=130, fill='#0f0a1c', style }) {
  return (
    <Base size={size} viewBox="0 0 140 100" style={style}>
      <rect x="10" y="10" width="120" height="80" rx="6" fill={fill}/>
      <rect x="10" y="10" width="120" height="14" rx="6" fill="#2a1a3e"/>
      <circle cx="20" cy="17" r="2.6" fill="#ff5f57"/>
      <circle cx="29" cy="17" r="2.6" fill="#febc2e"/>
      <circle cx="38" cy="17" r="2.6" fill="#28c840"/>
      {/* content */}
      <path d="M20 40 L30 40" stroke="#d4a373" strokeWidth="3"/>
      <path d="M34 40 L80 40" stroke="#e8e6df" strokeWidth="3"/>
      <path d="M20 52 L70 52" stroke="#89b4fa" strokeWidth="3"/>
      <path d="M20 64 L60 64" stroke="#a6e3a1" strokeWidth="3"/>
      <path d="M20 76 L26 76" stroke="#d4a373" strokeWidth="3"/>
      <rect x="30" y="72" width="5" height="8" fill="#e8e6df"/>
    </Base>
  );
}

/* ---------- Pager / flip phone ---------- */
function StickerPager({ size=90, fill='#2a1a3e', accent='#ff6ad5', style }) {
  return (
    <Base size={size} viewBox="0 0 80 110" style={style}>
      <rect x="10" y="10" width="60" height="90" rx="6" fill={fill}/>
      <rect x="18" y="20" width="44" height="28" rx="2" fill="#a6e3a1"/>
      {/* screen lines */}
      <line x1="22" y1="30" x2="50" y2="30" strokeWidth="2"/>
      <line x1="22" y1="38" x2="44" y2="38" strokeWidth="2"/>
      {/* keys */}
      {[0,1,2].map(r=>[0,1,2].map(c=>(
        <rect key={`${r}-${c}`} x={18 + c*16} y={56 + r*12} width="10" height="8" rx="1" fill={accent}/>
      )))}
    </Base>
  );
}

/* ---------- CD disc ---------- */
function StickerCD({ size=100, fill='#e5e7ea', accent='#ff6ad5', style }) {
  return (
    <Base size={size} viewBox="0 0 100 100" style={style}>
      <circle cx="50" cy="50" r="42" fill={fill}/>
      <circle cx="50" cy="50" r="28" fill="none"/>
      <circle cx="50" cy="50" r="10" fill={accent}/>
      <circle cx="50" cy="50" r="4" fill={STROKE}/>
      {/* rainbow arcs */}
      <path d="M22 42 A 30 30 0 0 1 50 20" stroke="#ff6ad5" strokeWidth="2.4"/>
      <path d="M50 80 A 30 30 0 0 1 22 58" stroke="#7af5ff" strokeWidth="2.4"/>
    </Base>
  );
}

/* ---------- Folder (homage to reference) ---------- */
function StickerFolder({ size=110, fill='#c27aff', accent='#7a33b0', style }) {
  return (
    <Base size={size} viewBox="0 0 120 100" style={style}>
      {/* back */}
      <path d="M14 30 L14 86 L100 86 L100 34 L58 34 L50 26 L14 26 Z" fill={fill}/>
      {/* depth */}
      <path d="M100 86 L110 76 L110 24 L68 24 L60 16 L24 16 L14 26" fill={accent}/>
      <path d="M100 34 L110 24"/>
      {/* file inside */}
      <rect x="30" y="44" width="50" height="36" rx="2" fill="#fff0d5"/>
      <line x1="36" y1="54" x2="72" y2="54" strokeWidth="2"/>
      <line x1="36" y1="62" x2="66" y2="62" strokeWidth="2"/>
      <line x1="36" y1="70" x2="54" y2="70" strokeWidth="2"/>
      {/* claude star */}
      <path d="M82 56 L84 62 L90 64 L84 66 L82 72 L80 66 L74 64 L80 62 Z" fill="#1a0a2a" stroke="none"/>
    </Base>
  );
}

/* ---------- Cursor pointer ---------- */
function StickerCursor({ size=80, fill='#ffffff', style }) {
  return (
    <Base size={size} viewBox="0 0 60 80" style={style}>
      <path d="M12 8 L12 58 L24 48 L30 64 L40 60 L34 44 L50 44 Z" fill={fill}/>
    </Base>
  );
}

/* ---------- Claude star (sparkle) ---------- */
function StickerStar({ size=70, fill='#d4a373', style }) {
  return (
    <Base size={size} viewBox="0 0 60 60" style={style}>
      <path d="M30 4 L34 22 L52 26 L34 30 L30 56 L26 30 L8 26 L26 22 Z" fill={fill}/>
    </Base>
  );
}

/* ---------- Palm tree sticker ---------- */
function StickerPalm({ size=100, fill='#0a0514', style }) {
  return (
    <Base size={size} viewBox="0 0 100 120" style={style}>
      <path d="M48 110 C 44 90, 54 70, 48 50 C 42 32, 52 20, 50 10" strokeWidth="5" fill="none"/>
      {[
        'M50 10 C 30 4, 12 8, 0 18',
        'M50 10 C 70 4, 88 8, 100 18',
        'M50 10 C 30 14, 14 26, 4 44',
        'M50 10 C 70 14, 86 26, 96 44',
        'M50 10 C 40 -6, 50 -14, 60 -8',
      ].map((d,i)=>(
        <path key={i} d={d} strokeWidth="5" fill={fill} opacity="0.95"/>
      ))}
      {/* coconuts */}
      <circle cx="46" cy="12" r="3" fill={fill}/>
      <circle cx="54" cy="14" r="3" fill={fill}/>
    </Base>
  );
}

/* ---------- Sun w/ stripes ---------- */
function StickerSun({ size=110, fill='#ffd36a', accent='#ff5c8a', style }) {
  return (
    <Base size={size} viewBox="0 0 100 100" style={style}>
      <circle cx="50" cy="50" r="40" fill={fill}/>
      <rect x="10" y="58" width="80" height="4" fill={accent}/>
      <rect x="14" y="66" width="72" height="4" fill={accent}/>
      <rect x="20" y="74" width="60" height="4" fill={accent}/>
      <rect x="28" y="82" width="44" height="4" fill={accent}/>
    </Base>
  );
}

/* ---------- Dollar (GTA homage) ---------- */
function StickerDollar({ size=80, fill='#8bd48c', accent='#2e6b31', style }) {
  return (
    <Base size={size} viewBox="0 0 60 80" style={style}>
      <path d="M30 8 L30 72" strokeWidth="4"/>
      <path d="M42 20 C 42 14, 34 12, 28 12 C 18 12, 14 18, 18 24 C 22 30, 42 30, 42 40 C 42 48, 36 52, 28 52 C 20 52, 14 48, 14 42" strokeWidth="5" fill={fill}/>
    </Base>
  );
}

/* ---------- All stickers registered globally ---------- */

export { StickerCRT, StickerFloppy, StickerVHS, StickerCoffee, StickerTerminal, StickerPager, StickerCD, StickerFolder, StickerCursor, StickerStar, StickerPalm, StickerSun, StickerDollar };
