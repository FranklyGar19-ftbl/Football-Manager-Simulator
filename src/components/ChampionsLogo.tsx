import React from 'react';

interface ChampionsLogoProps {
  size?: number;
  className?: string;
}

export const ChampionsLogo: React.FC<ChampionsLogoProps> = ({ size = 40, className = '' }) => {
  const stars = Array.from({ length: 8 }, (_, idx) => {
    const angle = (idx * Math.PI * 2) / 8 - Math.PI / 2;
    const x = 32 + Math.cos(angle) * 16;
    const y = 32 + Math.sin(angle) * 16;
    return { x, y, deg: (idx * 360) / 8 };
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 select-none ${className}`}
      aria-label="UEFA Champions League"
    >
      <defs>
        <radialGradient id="ucl-bg" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="65%" stopColor="#091534" />
          <stop offset="100%" stopColor="#030712" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#ucl-bg)" stroke="#CBD5E1" strokeWidth="2.2" />
      <circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />

      {/* Center Star */}
      <polygon
        points="32,23 34.4,29.5 41.2,29.5 35.7,33.5 37.8,40 32,36 26.2,40 28.3,33.5 22.8,29.5 29.6,29.5"
        fill="#F8FAFC"
      />

      {/* Ring of 8 Starball Stars */}
      {stars.map((s, i) => (
        <polygon
          key={i}
          points="0,-5 1.4,-1.4 5,-1.4 2.1,0.9 3.1,4.5 0,2.3 -3.1,4.5 -2.1,0.9 -5,-1.4 -1.4,-1.4"
          fill="#E2E8F0"
          transform={`translate(${s.x.toFixed(1)}, ${s.y.toFixed(1)}) rotate(${s.deg}) scale(0.95)`}
        />
      ))}
    </svg>
  );
};
