import React from 'react';
// CRT monitor — CSS 3D. Built from stacked transformed planes so the camera
// angle actually parallax-moves the bezel / vent grilles / stand.
// Props: angle (camera), palette (beige/yellowed/warmgrey), screenContent (node)

const crtStyles = {
  scene: {
    position:'absolute', inset:0,
    perspective: '1800px',
    perspectiveOrigin: '50% 45%',
    display:'flex', alignItems:'center', justifyContent:'center',
    transformStyle:'preserve-3d',
  },
  stage: {
    position:'relative',
    width: '62%', height: '62%',
    transformStyle:'preserve-3d',
  },
};

const palettes = {
  // Classic early-2000s warm beige (putty)
  beige: {
    front:    'linear-gradient(170deg, #f0e3c6 0%, #e3d2ae 45%, #c9b487 100%)',
    side:     'linear-gradient(180deg, #b89d74 0%, #8a7251 100%)',
    top:      'linear-gradient(180deg, #f5ead1 0%, #d6c39a 100%)',
    bottom:   'linear-gradient(0deg,  #7d6648 0%, #a68e68 100%)',
    back:     'linear-gradient(180deg, #a88c61 0%, #6a5538 100%)',
    vent:     '#6b553a',
    stand:    'linear-gradient(180deg, #d8c49a 0%, #9e8559 100%)',
    base:     'linear-gradient(180deg, #c7b085 0%, #7d6648 100%)',
    logoText: '#5a4528',
    buttonRim:'#b09772',
    speakerDot:'#5a4528',
    edgeHi:   'rgba(255,246,220,0.85)',
    edgeLo:   'rgba(60,40,10,0.45)',
  },
  // Yellowed-with-age look (more sun / cigarette exposed)
  yellowed: {
    front:    'linear-gradient(170deg, #e9d296 0%, #d5b972 45%, #a8904f 100%)',
    side:     'linear-gradient(180deg, #9a7f44 0%, #6a5228 100%)',
    top:      'linear-gradient(180deg, #efd896 0%, #c6a864 100%)',
    bottom:   'linear-gradient(0deg,  #5d4620 0%, #836a35 100%)',
    back:     'linear-gradient(180deg, #8c7136 0%, #4f3c17 100%)',
    vent:     '#4e3a15',
    stand:    'linear-gradient(180deg, #c8ad6d 0%, #82693a 100%)',
    base:     'linear-gradient(180deg, #b09358 0%, #604a20 100%)',
    logoText: '#3e2e0d',
    buttonRim:'#8e7530',
    speakerDot:'#3e2e0d',
    edgeHi:   'rgba(255,240,180,0.85)',
    edgeLo:   'rgba(40,25,0,0.5)',
  },
  // Cool / warm grey (IBM-ish)
  warmgrey: {
    front:    'linear-gradient(170deg, #dcd6c8 0%, #c7c0af 45%, #9a9381 100%)',
    side:     'linear-gradient(180deg, #8b8574 0%, #5c5645 100%)',
    top:      'linear-gradient(180deg, #e4decd 0%, #b6af9d 100%)',
    bottom:   'linear-gradient(0deg,  #4e493a 0%, #7a7462 100%)',
    back:     'linear-gradient(180deg, #7a7262 0%, #463f30 100%)',
    vent:     '#3f392b',
    stand:    'linear-gradient(180deg, #cac3b2 0%, #807a68 100%)',
    base:     'linear-gradient(180deg, #aea79a 0%, #5c5645 100%)',
    logoText: '#2e2a20',
    buttonRim:'#7b7462',
    speakerDot:'#2e2a20',
    edgeHi:   'rgba(255,252,236,0.8)',
    edgeLo:   'rgba(30,24,12,0.45)',
  },
};

function CRTMonitor({
  angle = 'threequarter',      // threequarter | front | high | low | right
  palette = 'beige',
  screen,                       // JSX to render on the CRT
  size = 640,                   // nominal px (stage is sized in %)
  depthMul = 0.67,
  spin = null,                  // degrees about the vertical axis, overrides the angle's turn
  pitch = null,                 // degrees about the horizontal axis, overrides the angle's tilt
  roll = null,                  // degrees about the view axis, overrides the angle's roll
}) {
  const p = palettes[palette] || palettes.beige;

  const cam = {
    front:        { rx: -4,  ry:   0, rz: 0,  ty: 0 },
    threequarter: { rx: -8,  ry:  22, rz: 0,  ty: 0 },
    high:         { rx: -18, ry:  14, rz: 0,  ty: 10 },
    low:          { rx:  10, ry:  18, rz: 0,  ty: -18 },
    right:        { rx:  -6, ry:  32, rz: 0,  ty: 0 },
    left:         { rx:  -6, ry: -26, rz: 0,  ty: 0 },
  }[angle] || { rx:-8, ry:22, rz:0, ty:0 };

  // Dimensions (in px, relative to size)
  const D = {
    bodyW: size * 0.92,
    bodyH: size * 0.80,
    bezelW: size * 0.82,
    bezelH: size * 0.66,
    screenW: size * 0.62,
    screenH: size * 0.48,
    depth:  size * 0.78 * depthMul,   // body depth — CRTs are DEEP
    standH: size * 0.08,
    standW: size * 0.42,
    baseW:  size * 0.64,
    baseH:  size * 0.035,
    baseD:  size * 0.42,
  };

  return (
    <div style={crtStyles.scene}>
      <div style={{
        ...crtStyles.stage,
        transform: `rotateX(${pitch ?? cam.rx}deg) rotateY(${spin ?? cam.ry}deg) rotateZ(${roll ?? cam.rz}deg) translateY(${cam.ty}px)`,
        width: D.bodyW, height: D.bodyH + D.standH + D.baseH + 40,
      }}>
        {/* Contact shadow under base */}
        <div style={{
          position:'absolute',
          left: '50%', bottom: -28,
          width: D.baseW * 1.5, height: 40,
          transform: 'translateX(-50%) rotateX(90deg)',
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 65%)',
          filter:'blur(6px)',
          transformStyle:'preserve-3d',
        }}/>

        {/* ==== BASE (flat plinth) ==== */}
        <Box
          w={D.baseW} h={D.baseH} d={D.baseD}
          x={(D.bodyW - D.baseW)/2}
          y={D.bodyH + D.standH}
          z={-D.depth/2 - D.baseD/2 + D.depth*0.1}
          faces={{
            front: p.base, back: p.base, top: p.stand,
            bottom: '#2a1f12', left: p.side, right: p.side,
          }}
          edges={{ hi: p.edgeHi, lo: p.edgeLo }}
          radius={6}
        />

        {/* ==== STAND / neck ==== */}
        <Box
          w={D.standW} h={D.standH} d={D.baseD * 0.55}
          x={(D.bodyW - D.standW)/2}
          y={D.bodyH}
          z={-D.depth/2 - D.baseD*0.55/2 + D.depth*0.1}
          faces={{
            front: p.stand, back: p.stand, top: p.top,
            bottom: p.bottom, left: p.side, right: p.side,
          }}
          edges={{ hi: p.edgeHi, lo: p.edgeLo }}
          radius={8}
        />

        {/* ==== MAIN BODY — full-depth cuboid (no rear hump) ==== */}
        <Box
          w={D.bodyW} h={D.bodyH} d={D.depth}
          x={0} y={0} z={-D.depth}
          faces={{
            front: p.front, back: null, top: p.top,
            bottom: p.bottom, left: p.side, right: p.side,
          }}
          edges={{ hi: p.edgeHi, lo: p.edgeLo }}
          radius={0}
          innerContent={
            <BezelFront D={D} p={p} screen={screen} />
          }
          sideContent={{
            right: <VentGrille p={p} />,
            left:  <VentGrille p={p} />,
            top:   <TopVent p={p} />,
          }}
        />
      </div>
    </div>
  );
}

/* ---------- (legacy frustum — unused, kept for reference) ---------- */
function Frustum({ frontW, frontH, backW, backH, depth, x, y, z, p }) {
  return null;
  // Each side is a quad rendered as an absolutely-positioned div with a CSS
  // matrix3d that maps a unit square onto the four 3D corners of that side.
  // Front face is at z=depth (where the body's back grille sits),
  // Back face is at z=0, smaller, centered.
  const fOffX = (frontW - backW) / 2;
  const fOffY = (frontH - backH) / 2;

  // 8 corners (relative to this frustum's local origin):
  // FRONT square (z = depth):
  const F_TL = [0,        0,        depth];
  const F_TR = [frontW,   0,        depth];
  const F_BR = [frontW,   frontH,   depth];
  const F_BL = [0,        frontH,   depth];
  // BACK square (z = 0), centered:
  const B_TL = [fOffX,           fOffY,           0];
  const B_TR = [fOffX + backW,   fOffY,           0];
  const B_BR = [fOffX + backW,   fOffY + backH,   0];
  const B_BL = [fOffX,           fOffY + backH,   0];

  const sides = [
    { key:'top',    quad:[F_TL, F_TR, B_TR, B_TL], bg: p.top    },
    { key:'right',  quad:[F_TR, F_BR, B_BR, B_TR], bg: p.side, vent:true },
    { key:'bottom', quad:[F_BR, F_BL, B_BL, B_BR], bg: p.bottom },
    { key:'left',   quad:[F_BL, F_TL, B_TL, B_BL], bg: p.side, vent:true },
    { key:'back',   quad:[B_TL, B_TR, B_BR, B_BL], bg: p.back, ventBack:true },
  ];

  return (
    <div style={{
      position:'absolute',
      width: frontW, height: frontH,
      transform: `translate3d(${x}px, ${y}px, ${z}px)`,
      transformStyle:'preserve-3d',
    }}>
      {sides.map(s => (
        <Quad key={s.key} corners={s.quad} bg={s.bg} vent={s.vent} ventBack={s.ventBack} p={p}/>
      ))}
    </div>
  );
}

/* Render a 3D quad given 4 corners in local space. We compute the 2D bounding
   rect, place a div there, and apply matrix3d that maps the unit square's 4
   corners to the quad's 4 corners (in 2D screen-relative — for our parallel
   sides this works because we render inside a preserve-3d ancestor and use
   transform-origin top-left). For our regular trapezoids this approach is
   simpler: build a polygon via clip-path on a div sized to the bounding box
   and shaded with a gradient consistent with the side's normal. */
function Quad({ corners, bg, vent, ventBack, p }) {
  const xs = corners.map(c=>c[0]);
  const ys = corners.map(c=>c[1]);
  const zs = corners.map(c=>c[2]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const w = maxX - minX, h = maxY - minY, d = maxZ - minZ;

  // The 4 corners, expressed as percentages within the bounding rect's XY plane:
  const pct = corners.map(([cx, cy]) => [
    w === 0 ? 0 : ((cx - minX) / w) * 100,
    h === 0 ? 0 : ((cy - minY) / h) * 100,
  ]);

  // We need to render this quad in 3D. Trick: place a div sized w×h at the
  // bounding-box position, then use clip-path to cut the trapezoid shape.
  // Then orient using a per-side transform.
  // Simpler robust approach: render with a SVG that draws the 4 corners
  // projected through a transform on the parent. But our parent is preserve-3d,
  // so children must each carry their own 3D transform.
  //
  // Strategy: detect which side this is by the corners' Z pattern.
  //   - If all 4 corners share z (single-z) → it's a parallel face (the back)
  //   - Else → it's a tapered side
  // For tapered sides we render via SVG path drawn as a filled polygon, no
  // 3D rotation needed because the polygon's 2D projection IS the trapezoid
  // we want when viewed straight-on. To make it react to rotateY/rotateX of
  // the parent, we wrap in a div with the proper transform — for each side
  // we know the orientation, so we hardcode it.

  // Recover side identity:
  const sameZ = zs.every(z => z === zs[0]);
  if (sameZ) {
    // Parallel back face — flat plate at z = zs[0]
    const cw = maxX - minX, ch = maxY - minY;
    return (
      <div style={{
        position:'absolute',
        left: minX, top: minY,
        width: cw, height: ch,
        background: bg,
        transform: `translateZ(${zs[0]}px)`,
        boxShadow:'inset 0 0 0 1px rgba(0,0,0,0.25)',
      }}>
        {ventBack && <BackPanel p={p}/>}
      </div>
    );
  }

  // Tapered side. Render as an SVG polygon filling the bounding rect, then
  // place that rect in 3D so its plane matches the actual side. We compute
  // the plane orientation by averaging the normal direction.
  // Simpler: we know the four sides; pick the right transform from the
  // corner pattern.
  const allFrontZ = corners.filter(c=>c[2]===maxZ);
  const allBackZ  = corners.filter(c=>c[2]===minZ);
  // top: y is min on both front and back
  const isTop    = corners.every(c => c[1] === minY) === false &&
                   allFrontZ.every(c=>c[1]===minY) && allBackZ.every(c=>c[1]===minY+(corners.find(cc=>cc[2]===minZ&&cc[1]!==minY)? 0 : 0));
  // Use a more direct identifier:
  const frontTop = corners[0][2] === maxZ && corners[0][1] === Math.min(corners[0][1], corners[1][1]);

  // Geometry-driven render: project the polygon directly using SVG and
  // matrix3d to map the bounding rect. We compute an affine 2D map from the
  // bounding rect to the screen-projected polygon vertices (which is just the
  // polygon itself since we're using the bounding rect as the base plane).
  // Because all sides we render are *planar*, we can use a 2D SVG inside
  // a 3D-transformed div — the transform places the plane in 3D space.

  // Determine plane's 3D placement:
  // Each side has 4 corners with a clear orientation. Compute the plane via
  // two basis vectors:
  const o = corners[0];
  const v1 = [corners[1][0]-o[0], corners[1][1]-o[1], corners[1][2]-o[2]];
  const v2 = [corners[3][0]-o[0], corners[3][1]-o[1], corners[3][2]-o[2]];
  const len1 = Math.hypot(...v1), len2 = Math.hypot(...v2);

  // Build a matrix3d that maps unit X → v1, unit Y → v2, with origin at o.
  // Note: CSS matrix3d is column-major: m11..m14, m21..m24, etc.
  // We need: P = origin + (u/len1)*v1 + (v/len2)*v2 where (u,v) is in CSS px on the div.
  // So: m11 = v1[0]/len1, m21 = v1[1]/len1, m31 = v1[2]/len1
  //     m12 = v2[0]/len2, m22 = v2[1]/len2, m32 = v2[2]/len2
  //     m14 = o[0], m24 = o[1], m34 = o[2]
  const m11 = v1[0]/len1, m21 = v1[1]/len1, m31 = v1[2]/len1;
  const m12 = v2[0]/len2, m22 = v2[1]/len2, m32 = v2[2]/len2;
  const m14 = o[0], m24 = o[1], m34 = o[2];

  const mat = `matrix3d(${m11},${m21},${m31},0, ${m12},${m22},${m32},0, 0,0,1,0, ${m14},${m24},${m34},1)`;

  // The div is sized len1 × len2 in local coords. The trapezoid within is
  // (0,0) → (len1, 0) at "front" edge and inset on the "back" edge.
  // Compute the back-edge endpoints in local coords:
  const c2_local = [len1, 0]; // corners[1]
  // corners[2] in local: project (corners[2] - o) onto v1/len1 and v2/len2
  const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const w2 = corners[2].map((c,i)=>c-o[i]);
  const c3_localX = dot(w2, v1) / (len1*len1) * len1;
  const c3_localY = dot(w2, v2) / (len2*len2) * len2;
  const w3 = corners[3].map((c,i)=>c-o[i]);
  const c4_localX = dot(w3, v1) / (len1*len1) * len1;
  const c4_localY = dot(w3, v2) / (len2*len2) * len2;

  const poly = `0,0 ${len1},0 ${c3_localX},${c3_localY} ${c4_localX},${c4_localY}`;

  return (
    <div style={{
      position:'absolute',
      left:0, top:0,
      width: len1, height: len2,
      transformOrigin:'0 0',
      transform: mat,
    }}>
      <svg viewBox={`0 0 ${len1} ${len2}`} width={len1} height={len2}
        style={{ display:'block', overflow:'visible' }}>
        <polygon points={poly} fill={bg.replace ? bg : '#888'} />
        {vent && (
          <g>
            {[...Array(8)].map((_,i)=>{
              const ty = (len2 * 0.15) + i * (len2*0.7/8);
              return <rect key={i} x={len1*0.6} y={ty} width={len1*0.32} height={len2*0.04}
                fill={p.vent} opacity="0.7"/>;
            })}
          </g>
        )}
      </svg>
    </div>
  );
}

/* ---------- Box primitive (6 CSS 3D faces) ---------- */
function Box({ w, h, d, x=0, y=0, z=0, faces, edges, radius=0, innerContent, sideContent={} }) {
  const face = (extra) => ({
    position:'absolute',
    left:0, top:0,
    borderRadius: radius,
    boxShadow: `inset 0 1px 0 ${edges?.hi||'transparent'}, inset 0 -1px 0 ${edges?.lo||'transparent'}`,
    ...extra,
  });
  return (
    <div style={{
      position:'absolute',
      width:w, height:h,
      transform: `translate3d(${x}px, ${y}px, ${z}px)`,
      transformStyle:'preserve-3d',
    }}>
      {/* front */}
      <div style={face({ width:w, height:h, background: faces.front, transform:`translateZ(${d}px)` })}>
        {innerContent}
      </div>
      {/* back */}
      {faces.back && (
        <div style={face({ width:w, height:h, background: faces.back, transform:`rotateY(180deg) translateZ(0)`,
          transformOrigin:'center' })}>
          {sideContent.back}
        </div>
      )}
      {/* right */}
      {faces.right && (
        <div style={face({
          width:d, height:h, background: faces.right,
          transform:`translateX(${w}px) translateZ(${d}px) rotateY(90deg)`,
          transformOrigin:'left center',
        })}>{sideContent.right}</div>
      )}
      {/* left */}
      {faces.left && (
        <div style={face({
          width:d, height:h, background: faces.left,
          transform:`rotateY(-90deg)`,
          transformOrigin:'left center',
          left: 0,
        })}>{sideContent.left}</div>
      )}
      {/* top */}
      <div style={face({
        width:w, height:d, background: faces.top,
        transform:`rotateX(90deg)`,
        transformOrigin:'top left',
      })}>{sideContent.top}</div>
      {/* bottom */}
      <div style={face({
        width:w, height:d, background: faces.bottom,
        transform:`translateY(${h}px) translateZ(${d}px) rotateX(-90deg)`,
        transformOrigin:'top left',
      })}>{sideContent.bottom}</div>
    </div>
  );
}

/* ---------- Front bezel, screen, buttons, logo ---------- */
function BezelFront({ D, p, screen }) {
  const bezelOffX = (D.bodyW - D.bezelW)/2;
  const bezelOffY = (D.bodyH - D.bezelH)/2 - D.bodyH*0.04;

  const screenOffX = (D.bezelW - D.screenW)/2;
  const screenOffY = (D.bezelH - D.screenH)/2 - D.bezelH*0.04;

  return (
    <>
      {/* Bezel inset (darker frame recessed slightly) */}
      <div style={{
        position:'absolute',
        left: bezelOffX, top: bezelOffY,
        width: D.bezelW, height: D.bezelH,
        borderRadius: 18,
        background: 'linear-gradient(170deg, #e5d6b4 0%, #c8b487 55%, #9e8a5e 100%)',
        boxShadow: 'inset 0 2px 3px rgba(255,245,210,0.8), inset 0 -2px 4px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(0,0,0,0.2)',
      }}>
        {/* Screen (curved CRT — slight barrel via border-radius) */}
        <div style={{
          position:'absolute',
          left: screenOffX, top: screenOffY,
          width: D.screenW, height: D.screenH,
          borderRadius: '6% / 9%',
          background: '#070709',
          boxShadow: 'inset 0 0 0 2px #1a1a20, inset 0 0 24px rgba(0,0,0,0.9), 0 0 0 8px rgba(0,0,0,0.15)',
          overflow:'hidden',
          transform: 'translateZ(0.1px)',
        }}>
          {/* Actual screen content */}
          <div style={{ position:'absolute', inset:0, borderRadius:'inherit', overflow:'hidden' }}>
            {screen}
            {/* Scanlines */}
            <div style={{
              position:'absolute', inset:0,
              background: 'repeating-linear-gradient(to bottom, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px)',
              mixBlendMode:'multiply',
              pointerEvents:'none',
            }}/>
            {/* Vignette */}
            <div style={{
              position:'absolute', inset:0,
              background:'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)',
              pointerEvents:'none',
            }}/>
            {/* Glass reflection — diagonal highlight */}
            <div style={{
              position:'absolute', inset:0,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 30%, transparent 55%)',
              pointerEvents:'none',
              mixBlendMode:'screen',
            }}/>
            {/* Soft second reflection in bottom-right */}
            <div style={{
              position:'absolute', inset:0,
              background: 'radial-gradient(circle at 85% 85%, rgba(255,200,140,0.15), transparent 35%)',
              pointerEvents:'none',
              mixBlendMode:'screen',
            }}/>
          </div>
          {/* Curvature rim highlight */}
          <div style={{
            position:'absolute', inset:0, borderRadius:'inherit',
            boxShadow:'inset 0 0 18px rgba(255,255,255,0.06)',
            pointerEvents:'none',
          }}/>
        </div>

        {/* Manufacturer logo embossed */}
        <div style={{
          position:'absolute',
          left: '50%', top: `${(screenOffY + D.screenH + D.bezelH*0.02) / D.bezelH * 100}%`,
          transform: 'translateX(-50%)',
          fontFamily:'"Geist Mono", "SF Mono", monospace',
          fontSize: Math.max(10, D.bezelW*0.022),
          fontWeight: 800,
          color: p.logoText,
          letterSpacing: '0.22em',
          textShadow: '0 1px 0 rgba(255,255,255,0.45), 0 -1px 0 rgba(0,0,0,0.2)',
          opacity: 0.85,
        }}>◆ ◆ ◆</div>

        {/* Control cluster lower-right */}
        <div style={{
          position:'absolute',
          right: D.bezelW*0.06,
          bottom: D.bezelH*0.04,
          display:'flex', gap: D.bezelW*0.012, alignItems:'center',
        }}>
          {[0,1,2,3].map(i=>(
            <div key={i} style={{
              width: D.bezelW*0.022, height: D.bezelW*0.022,
              borderRadius: '50%',
              background: `radial-gradient(circle at 30% 30%, #fff6d8, ${p.buttonRim} 60%, #5a4528 100%)`,
              boxShadow:'inset 0 -1px 1px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.3)',
            }}/>
          ))}
          {/* Power LED — pulsating glow */}
          <div style={{
            marginLeft: D.bezelW*0.02,
            width: D.bezelW*0.014, height: D.bezelW*0.014,
            borderRadius:'50%',
            background:'#7fff9a',
            animation: 'crtLedPulse 2.4s ease-in-out infinite',
          }}/>
          <style>{`@keyframes crtLedPulse {
            0%, 100% { box-shadow: 0 0 4px #6cff8a, 0 0 8px rgba(120,255,150,0.5); }
            50%      { box-shadow: 0 0 10px #6cff8a, 0 0 22px rgba(120,255,150,0.95), 0 0 38px rgba(120,255,150,0.4); }
          }`}</style>
        </div>

        {/* Power button lower-left */}
        <div style={{
          position:'absolute',
          left: D.bezelW*0.06,
          bottom: D.bezelH*0.035,
          width: D.bezelW*0.05, height: D.bezelW*0.022,
          borderRadius: 2,
          background: `linear-gradient(180deg, #f1e2bd 0%, ${p.buttonRim} 100%)`,
          boxShadow:'inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -1px 0 rgba(0,0,0,0.3), 0 1px 0 rgba(0,0,0,0.2)',
        }}/>
      </div>
    </>
  );
}

function VentGrille({ p }) {
  return (
    <div style={{
      position:'absolute', inset:0,
      background: 'inherit',
    }}>
      <div style={{
        position:'absolute',
        top: '12%', bottom:'14%', left:'20%', right:'8%',
        background: `repeating-linear-gradient(to bottom, transparent 0 6px, ${p.vent} 6px 8px)`,
        opacity: 0.85,
        borderRadius: 2,
      }}/>
    </div>
  );
}

function TopVent({ p }) {
  return (
    <div style={{ position:'absolute', inset:0, background:'inherit' }}>
      <div style={{
        position:'absolute',
        left:'15%', right:'15%', top:'25%', bottom:'25%',
        background: `repeating-linear-gradient(to right, transparent 0 8px, ${p.vent} 8px 10px)`,
        opacity: 0.5,
        borderRadius: 4,
      }}/>
    </div>
  );
}

function BackPanel({ p }) {
  return (
    <div style={{ position:'absolute', inset:0, background:'inherit' }}>
      {/* Big vent */}
      <div style={{
        position:'absolute',
        left:'12%', right:'12%', top:'10%', bottom:'40%',
        background: `repeating-linear-gradient(to bottom, transparent 0 5px, ${p.vent} 5px 7px)`,
        opacity:0.9, borderRadius:4,
      }}/>
    </div>
  );
}

export { CRTMonitor };
