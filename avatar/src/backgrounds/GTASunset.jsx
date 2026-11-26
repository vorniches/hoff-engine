import React from 'react';
// GTA5/VC-style sunset background — atmospheric, less vaporwave-grid.
// Heavy sky gradient, big sun, dense city silhouette, distant palms.
// No perspective grid (we keep it subtle if at all).

function GTASunset({ variant = 'vc', dim = 1.0 }) {
  const presets = {
    vc: {
      sky: ['#1a0a44','#4b1372','#c8256e','#ff6a3a','#ffc16a'],
      sun: ['#fff3b8','#ff7a3d','#6a1244'],
      city: '#1a0a2a',
      cityHi:'#2a1240',
      window:'#ff7a3d',
      ground:'#07020f',
      palm:'#03010a',
    },
    losSantos: {
      sky: ['#0e0833','#2f1466','#b02072','#ff4d6a','#ffa070'],
      sun: ['#ffe6a0','#ff4d6a','#2f1466'],
      city: '#120630',
      cityHi:'#22104a',
      window:'#ffd36a',
      ground:'#060118',
      palm:'#02010a',
    },
    dusk: {
      sky: ['#070322','#2a0d5c','#8a1a7a','#ff5a6a','#ffb280'],
      sun: ['#fff1c0','#ff5a6a','#2a0d5c'],
      city: '#0e0628',
      cityHi:'#1e0e42',
      window:'#ff9a4a',
      ground:'#040112',
      palm:'#020108',
    },
  };
  const p = presets[variant] || presets.vc;
  const H = 1000, W = 1000;
  const horizon = 640;

  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', filter:`brightness(${dim})` }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice"
        style={{ position:'absolute', inset:0, width:'100%', height:'100%' }}>
        <defs>
          <linearGradient id={`gta-sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"  stopColor={p.sky[0]}/>
            <stop offset="30%" stopColor={p.sky[1]}/>
            <stop offset="58%" stopColor={p.sky[2]}/>
            <stop offset="78%" stopColor={p.sky[3]}/>
            <stop offset="100%" stopColor={p.sky[4]}/>
          </linearGradient>
          <radialGradient id={`gta-sun-${variant}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.sun[0]}/>
            <stop offset="60%" stopColor={p.sun[1]}/>
            <stop offset="100%" stopColor={p.sun[2]} stopOpacity="0"/>
          </radialGradient>
          <linearGradient id={`gta-ground-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.ground}/>
            <stop offset="100%" stopColor="#000"/>
          </linearGradient>
          <filter id={`gta-glow-${variant}`}><feGaussianBlur stdDeviation="18"/></filter>
        </defs>

        {/* sky */}
        <rect x="0" y="0" width={W} height={horizon} fill={`url(#gta-sky-${variant})`}/>

        {/* atmospheric haze clouds */}
        {[120, 200, 280, 360].map((y,i)=>(
          <rect key={i} x={0} y={y} width={W} height={6 - i*0.6} fill="#fff" opacity={0.18 - i*0.03}/>
        ))}

        {/* sun halo */}
        <circle cx={W/2} cy={horizon - 40} r="340" fill={`url(#gta-sun-${variant})`} filter={`url(#gta-glow-${variant})`} opacity="0.85"/>
        <circle cx={W/2} cy={horizon - 80} r="170" fill={`url(#gta-sun-${variant})`}/>

        {/* Distant mountains */}
        <path d={`M0 ${horizon - 30} L${W*0.15} ${horizon - 90} L${W*0.3} ${horizon - 50} L${W*0.5} ${horizon - 120} L${W*0.68} ${horizon - 60} L${W*0.85} ${horizon - 110} L${W} ${horizon - 50} L${W} ${horizon} L0 ${horizon} Z`}
          fill={p.cityHi} opacity="0.55"/>

        {/* City silhouette — denser, taller, more GTA */}
        <g>
          {[
            [0,45],[30,90],[58,60],[82,130],[118,80],[148,160],[188,100],[218,140],
            [252,70],[280,120],[316,95],[350,180],[394,110],[428,150],[460,80],[494,200],
            [536,120],[570,90],[600,150],[638,175],[680,95],[710,130],[746,60],[778,110],
            [812,90],[842,155],[880,80],[910,130],[942,60],[974,100]
          ].map(([x,h],i)=>(
            <rect key={i} x={x} y={horizon - h} width={i%3===0?34:i%3===1?28:22} height={h} fill={p.city}/>
          ))}
          {/* window lights */}
          {[...Array(90)].map((_,i)=>{
            const x = 10 + (i*41)%980;
            const y = horizon - 8 - (i*17)%160;
            return <rect key={i} x={x} y={y} width="2" height="2" fill={p.window} opacity="0.9"/>;
          })}
        </g>

        {/* horizon glow */}
        <rect x="0" y={horizon - 2} width={W} height="4" fill={p.sun[1]} opacity="0.6" filter={`url(#gta-glow-${variant})`}/>

        {/* ground */}
        <rect x="0" y={horizon} width={W} height={H - horizon} fill={`url(#gta-ground-${variant})`}/>

        {/* very subtle ground grid — thin, low-contrast, not vaporwave-screaming */}
        {[...Array(8)].map((_,i)=>{
          const t = i/7;
          const y = horizon + (H - horizon) * Math.pow(t, 1.8);
          return <line key={i} x1="0" y1={y} x2={W} y2={y} stroke={p.sun[1]} strokeOpacity={0.1 + 0.15*t} strokeWidth="1"/>;
        })}

        {/* tiny palm silhouettes on horizon, distant */}
        {[120, 260, 780, 900].map((x,i)=>(
          <g key={i} transform={`translate(${x} ${horizon - 60})`} opacity="0.75">
            <path d="M0 60 C -2 40, 4 20, 0 0" stroke={p.palm} strokeWidth="2" fill="none"/>
            <path d="M0 0 C -14 -4, -22 -2, -28 4" stroke={p.palm} strokeWidth="2.5" fill="none"/>
            <path d="M0 0 C 14 -4, 22 -2, 28 4" stroke={p.palm} strokeWidth="2.5" fill="none"/>
            <path d="M0 0 C -10 -14, -4 -22, 2 -24" stroke={p.palm} strokeWidth="2.5" fill="none"/>
          </g>
        ))}
      </svg>
    </div>
  );
}

export { GTASunset };
