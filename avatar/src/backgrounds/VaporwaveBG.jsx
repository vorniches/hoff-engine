import React from 'react';
// Vaporwave / GTA Vice City-style sunset backgrounds.
// Rendered in pure CSS/SVG so it scales crisply at any size.

const VWStyles = {
  wrap: {
    position: 'absolute', inset: 0, overflow: 'hidden',
    borderRadius: 'inherit',
  },
};

function VaporwaveBG({ variant = 'miami' }) {
  // variant: miami | desert | highway | deepnight | magenta | tropic
  const presets = {
    miami: {
      sky: ['#2b0b4a', '#6a1278', '#c41f6b', '#ff6a3d', '#ffb26b'],
      sun: ['#fff1a8', '#ff5c8a', '#6a1278'],
      grid: '#ff2a9d',
      gridGlow: '#ff7ad6',
      ground: '#1a0430',
      city: '#1b0436',
      cityGlow: '#ff5c8a',
      palm: '#0a0117',
      stars: true,
      mountains: false,
      clouds: true,
    },
    desert: {
      sky: ['#1a0638', '#5b1166', '#e7306a', '#ff8a3a', '#ffcf7a'],
      sun: ['#fff6c2', '#ff7a3d', '#6a1244'],
      grid: '#ff3d9a',
      gridGlow: '#ffb3e0',
      ground: '#200735',
      city: '#1b0434',
      cityGlow: '#ff8a3a',
      palm: '#0a0117',
      stars: true,
      mountains: true,
      clouds: false,
    },
    highway: {
      sky: ['#0d0633', '#3a0e6b', '#aa1f7a', '#ff4d6a', '#ffa070'],
      sun: ['#ffe39a', '#ff4d6a', '#3a0e6b'],
      grid: '#00e7ff',
      gridGlow: '#7af5ff',
      ground: '#0a0224',
      city: '#120330',
      cityGlow: '#ff4d6a',
      palm: '#07010f',
      stars: true,
      mountains: false,
      clouds: true,
    },
    deepnight: {
      sky: ['#05021c', '#1a0746', '#4a1274', '#a61c7a', '#ff4a86'],
      sun: ['#ffd3e6', '#ff4a86', '#1a0746'],
      grid: '#b24bff',
      gridGlow: '#e0a6ff',
      ground: '#060118',
      city: '#0a0124',
      cityGlow: '#b24bff',
      palm: '#03010a',
      stars: true,
      mountains: false,
      clouds: false,
    },
    magenta: {
      sky: ['#2a0344', '#7a0f6a', '#d81e78', '#ff548a', '#ffbcae'],
      sun: ['#fff3c4', '#ff6aa1', '#7a0f6a'],
      grid: '#ffe14b',
      gridGlow: '#fff6a8',
      ground: '#1a0230',
      city: '#1b0336',
      cityGlow: '#ff6aa1',
      palm: '#0a0117',
      stars: false,
      mountains: true,
      clouds: true,
    },
    tropic: {
      sky: ['#0b1f5a', '#3a2a8a', '#ff5a8a', '#ffa24a', '#ffe0a8'],
      sun: ['#fff8dc', '#ffb04a', '#3a2a8a'],
      grid: '#00ffd0',
      gridGlow: '#7affe6',
      ground: '#08102a',
      city: '#0e1638',
      cityGlow: '#ff7aa0',
      palm: '#020512',
      stars: true,
      mountains: false,
      clouds: true,
    },
  };
  const p = presets[variant] || presets.miami;
  const horizon = 62; // % from top

  return (
    <div style={VWStyles.wrap}>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice"
        style={{ position:'absolute', inset:0, width:'100%', height:'100%' }}>
        <defs>
          <linearGradient id={`sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={p.sky[0]} />
            <stop offset="25%"  stopColor={p.sky[1]} />
            <stop offset="55%"  stopColor={p.sky[2]} />
            <stop offset="75%"  stopColor={p.sky[3]} />
            <stop offset="100%" stopColor={p.sky[4]} />
          </linearGradient>
          <radialGradient id={`sun-${variant}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor={p.sun[0]} />
            <stop offset="55%"  stopColor={p.sun[1]} />
            <stop offset="100%" stopColor={p.sun[2]} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`ground-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={p.ground} />
            <stop offset="100%" stopColor="#000" />
          </linearGradient>
          <linearGradient id={`gridfade-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={p.grid} stopOpacity="1" />
            <stop offset="100%" stopColor={p.grid} stopOpacity="0.15" />
          </linearGradient>
          <filter id={`glow-${variant}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <filter id={`sglow-${variant}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="1000" height={horizon*10} fill={`url(#sky-${variant})`} />

        {/* Stars */}
        {p.stars && [...Array(70)].map((_,i)=>{
          const x = (i*137.5) % 1000;
          const y = ((i*71) % 380);
          const r = (i%7===0)?1.6:0.9;
          const o = 0.3 + ((i*13)%100)/180;
          return <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={o} />;
        })}

        {/* Distant mountains */}
        {p.mountains && (
          <g opacity="0.7">
            <path d={`M0 ${horizon*10} L120 ${horizon*10 - 60} L200 ${horizon*10 - 30} L320 ${horizon*10 - 80} L440 ${horizon*10 - 40} L560 ${horizon*10 - 70} L680 ${horizon*10 - 20} L820 ${horizon*10 - 60} L1000 ${horizon*10 - 30} L1000 ${horizon*10} Z`}
              fill={p.city} opacity="0.8" />
          </g>
        )}

        {/* Sun glow behind */}
        <circle cx="500" cy={horizon*10 - 20} r="260" fill={`url(#sun-${variant})`} filter={`url(#sglow-${variant})`} opacity="0.85" />
        {/* Sun disk */}
        <circle cx="500" cy={horizon*10 - 40} r="150" fill={`url(#sun-${variant})`} />
        {/* Sun retro stripes — mask bottom half of sun */}
        <g>
          {[0,1,2,3,4,5].map(i=>{
            const y = horizon*10 - 40 + 40 + i*18;
            return <rect key={i} x="330" y={y} width="340" height={6 + i*2}
              fill={p.sky[2]} opacity={0.9 - i*0.12} />;
          })}
        </g>

        {/* City silhouette on horizon */}
        <g>
          {[
            [60,40],[120,70],[170,30],[215,55],[260,80],[315,45],[360,65],
            [405,35],[448,60],[495,25],[540,55],[585,70],[630,40],[680,60],
            [725,30],[770,55],[815,75],[860,45],[905,60],[950,35]
          ].map(([x,h],i)=>(
            <rect key={i} x={x} y={horizon*10 - h} width={30} height={h}
              fill={p.city} />
          ))}
          {/* tiny window lights */}
          {[...Array(40)].map((_,i)=>{
            const x = 70 + (i*47)%880;
            const y = horizon*10 - 10 - (i*13)%40;
            return <rect key={i} x={x} y={y} width="2" height="2" fill={p.cityGlow} opacity="0.9" />;
          })}
        </g>

        {/* Horizon line glow */}
        <rect x="0" y={horizon*10 - 1} width="1000" height="3" fill={p.gridGlow} opacity="0.9" filter={`url(#glow-${variant})`} />
        <rect x="0" y={horizon*10 - 1} width="1000" height="1.5" fill="#fff" opacity="0.8" />

        {/* Ground */}
        <rect x="0" y={horizon*10} width="1000" height={1000 - horizon*10} fill={`url(#ground-${variant})`} />

        {/* Perspective grid */}
        <g>
          {/* vertical lines converging to vanishing point (500, horizon) */}
          {[...Array(19)].map((_,i)=>{
            const xBottom = -500 + i*110;
            return (
              <line key={`v${i}`}
                x1={xBottom} y1="1000"
                x2="500" y2={horizon*10}
                stroke={`url(#gridfade-${variant})`}
                strokeWidth={i===9?3:1.4}
                opacity={i===9?1:0.9} />
            );
          })}
          {/* horizontal lines spaced with perspective */}
          {[...Array(12)].map((_,i)=>{
            const t = i/11;
            const y = horizon*10 + (1000 - horizon*10) * Math.pow(t, 1.9);
            return (
              <line key={`h${i}`}
                x1="0" y1={y} x2="1000" y2={y}
                stroke={p.grid}
                strokeOpacity={0.35 + 0.55*t}
                strokeWidth={0.8 + t*1.5} />
            );
          })}
        </g>

        {/* Clouds / streaks */}
        {p.clouds && (
          <g opacity="0.35">
            {[90,130,170,210,260].map((y,i)=>(
              <rect key={i} x={60 + i*40} y={y} width={280 - i*30} height={6 - i*0.5}
                fill="#fff" opacity={0.4 - i*0.05} rx="3" />
            ))}
            {[110,150,200].map((y,i)=>(
              <rect key={`r${i}`} x={600 + i*40} y={y} width={220 - i*20} height={5}
                fill="#fff" opacity={0.3 - i*0.05} rx="3" />
            ))}
          </g>
        )}
      </svg>

      {/* Palms — foreground, flanking the composition */}
      <Palm side="left"  variant={variant} />
      <Palm side="right" variant={variant} />
    </div>
  );
}

function Palm({ side, variant }) {
  const isLeft = side === 'left';
  const color = '#050108';
  return (
    <svg viewBox="0 0 200 600" preserveAspectRatio="none"
      style={{
        position:'absolute',
        [isLeft?'left':'right']: '-2%',
        bottom: '0%',
        width: '22%',
        height: '78%',
        transform: isLeft ? 'none' : 'scaleX(-1)',
        pointerEvents:'none',
      }}>
      {/* trunk */}
      <path d="M85 600 C 78 520, 92 430, 82 340 C 72 260, 96 180, 88 100"
        stroke={color} strokeWidth="10" fill="none" strokeLinecap="round" />
      {/* trunk rings */}
      {[...Array(10)].map((_,i)=>(
        <ellipse key={i} cx={85 - i*0.6} cy={570 - i*48}
          rx={6 - i*0.2} ry="2" fill={color} opacity="0.85" />
      ))}
      {/* fronds */}
      {[
        'M88 100 C 40 80, 10 60, -20 40',
        'M88 100 C 50 70, 40 30, 30 -20',
        'M88 100 C 110 70, 140 50, 180 30',
        'M88 100 C 120 80, 170 80, 220 90',
        'M88 100 C 70 120, 40 140, 0 160',
        'M88 100 C 120 130, 170 150, 210 170',
        'M88 100 C 80 60, 90 20, 95 -20',
      ].map((d,i)=>(
        <path key={i} d={d} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" />
      ))}
      {/* frond leaves */}
      {[
        [[-20,40],[30,60]], [[30,-20],[55,20]], [[180,30],[130,60]],
        [[220,90],[160,95]], [[0,160],[50,140]], [[210,170],[150,150]],
        [[95,-20],[85,30]],
      ].map(([[ex,ey],[mx,my]],i)=>(
        <path key={`l${i}`}
          d={`M88 100 Q ${mx} ${my} ${ex} ${ey}`}
          stroke={color} strokeWidth="14" fill="none" strokeLinecap="round" opacity="0.95" />
      ))}
    </svg>
  );
}

export { VaporwaveBG };
