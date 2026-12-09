import React from 'react';
import { AwardId } from '../types/football';

interface AwardIconProps {
  awardId: AwardId;
  size?: number;
  className?: string;
}

export const AWARD_META: Record<AwardId, { title: string; accent: string }> = {
  ballon_dor: { title: 'Balón de Oro', accent: '#FBBF24' },
  golden_boot: { title: 'Bota de Oro Europea', accent: '#F59E0B' },
  playmaker: { title: 'Rey de Asistencias', accent: '#38BDF8' },
  yashin: { title: 'Trofeo Yashin · Guante de Oro', accent: '#34D399' },
  ucl_mvp: { title: 'MVP UEFA Champions League', accent: '#60A5FA' },
};

export const AwardIcon: React.FC<AwardIconProps> = ({
  awardId,
  size = 56,
  className = '',
}) => {
  const uid = `aw-${awardId}-${size}`;

  const renderArtwork = () => {
    switch (awardId) {
      case 'ballon_dor':
        // Iconic golden football mounted on jagged pyrite rock crystal base
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#F59E0B" opacity="0.16" />
            {/* Pyrite rock crystal base */}
            <polygon
              points="21,67 27,48 34,53 40,45 47,52 54,47 59,67"
              fill={`url(#${uid}-pyrite)`}
              stroke="#B45309"
              strokeWidth="0.9"
            />
            <rect x="20" y="66" width="40" height="6" rx="1.5" fill="#1E293B" stroke="#FBBF24" strokeWidth="0.7" />
            {/* Golden football */}
            <circle cx="40" cy="29" r="18.5" fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="1" />
            {/* Football pentagon seams */}
            <polygon
              points="40,21 46.5,25.8 44,33.2 36,33.2 33.5,25.8"
              fill="#92400E"
              opacity="0.35"
              stroke="#FEF08A"
              strokeWidth="0.8"
            />
            <line x1="40" y1="21" x2="40" y2="11" stroke="#FEF08A" strokeWidth="0.8" opacity="0.75" />
            <line x1="46.5" y1="25.8" x2="56.5" y2="23" stroke="#FEF08A" strokeWidth="0.8" opacity="0.75" />
            <line x1="33.5" y1="25.8" x2="23.5" y2="23" stroke="#FEF08A" strokeWidth="0.8" opacity="0.75" />
            <line x1="44" y1="33.2" x2="50" y2="43" stroke="#FEF08A" strokeWidth="0.8" opacity="0.75" />
            <line x1="36" y1="33.2" x2="30" y2="43" stroke="#FEF08A" strokeWidth="0.8" opacity="0.75" />
            {/* Highlight gleam */}
            <ellipse cx="33" cy="19" rx="4.5" ry="2.2" transform="rotate(-25 33 19)" fill="#FFFFFF" opacity="0.55" />
          </g>
        );

      case 'golden_boot':
        // Polished Golden Football Boot on black marble plinth
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#F59E0B" opacity="0.14" />
            {/* Plinth */}
            <path d="M18 59 L62 59 L65 71 L15 71 Z" fill="#0F172A" stroke="#FBBF24" strokeWidth="0.9" />
            <rect x="24" y="62.5" width="32" height="5" rx="0.8" fill={`url(#${uid}-gold)`} />
            {/* Support peg */}
            <rect x="36" y="49" width="8" height="10" fill={`url(#${uid}-gold)`} />
            {/* Golden boot silhouette */}
            <path
              d="M22 25 L36 22 L38 35 C45 38, 56 39, 61 44 C64 46, 62 50, 56 50 L21 50 C19 50, 19 42, 22 25 Z"
              fill={`url(#${uid}-gold)`}
              stroke="#92400E"
              strokeWidth="0.9"
            />
            {/* Boot laces & stripes */}
            <line x1="39" y1="34" x2="46" y2="39" stroke="#FEF08A" strokeWidth="1.2" />
            <line x1="42" y1="37" x2="49" y2="41" stroke="#FEF08A" strokeWidth="1.2" />
            {/* Studs */}
            <rect x="22" y="50" width="3.5" height="3.5" rx="0.5" fill="#FDE047" />
            <rect x="30" y="50" width="3.5" height="3.5" rx="0.5" fill="#FDE047" />
            <rect x="48" y="50" width="3.5" height="3.5" rx="0.5" fill="#FDE047" />
            <rect x="55" y="50" width="3.5" height="3.5" rx="0.5" fill="#FDE047" />
          </g>
        );

      case 'playmaker':
        // Silver & Gold Playmaker Star Compass Trophy
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#0EA5E9" opacity="0.15" />
            <path d="M25 60 L55 60 L58 72 L22 72 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="0.9" />
            <rect x="35" y="50" width="10" height="10" fill={`url(#${uid}-silver)`} />
            {/* Outer laurel / orbital ring */}
            <circle cx="40" cy="33" r="20" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="3.2" />
            {/* Inner celestial compass */}
            <polygon
              points="40,12 44.5,27 59,33 44.5,39 40,54 35.5,39 21,33 35.5,27"
              fill={`url(#${uid}-silver)`}
              stroke="#0284C7"
              strokeWidth="0.8"
            />
            <circle cx="40" cy="33" r="6.5" fill={`url(#${uid}-gold)`} stroke="#FFFFFF" strokeWidth="0.8" />
          </g>
        );

      case 'yashin':
        // Trofeo Yashin: Sculpted Golden Goalkeeper Glove
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#10B981" opacity="0.14" />
            <path d="M23 59 L57 59 L60 71 L20 71 Z" fill="#064E3B" stroke="#34D399" strokeWidth="0.9" />
            <rect x="29" y="62.5" width="22" height="5" rx="0.8" fill={`url(#${uid}-gold)`} />
            {/* Wrist cuff */}
            <rect x="31" y="48" width="18" height="11" rx="2" fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="0.8" />
            {/* Glove palm & fingers */}
            <path
              d="M27 32 C22 33, 21 40, 26 43 L31 48 L49 48 L52 34 L52 19 C52 17, 48 17, 48 20 L48 27 L46 15 C46 13, 42 13, 42 16 L42 26 L40 13 C40 11, 36 11, 36 14 L36 26 L34 17 C34 15, 30 15, 30 18 L30 33 Z"
              fill={`url(#${uid}-gold)`}
              stroke="#92400E"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <circle cx="40" cy="37" r="4.5" fill="#10B981" opacity="0.85" stroke="#FEF08A" strokeWidth="0.9" />
          </g>
        );

      case 'ucl_mvp':
        // UEFA Champions League MVP Starball Crest Shield
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#2563EB" opacity="0.18" />
            <path d="M24 60 L56 60 L59 72 L21 72 Z" fill="#0F172A" stroke="#60A5FA" strokeWidth="0.9" />
            <rect x="35" y="51" width="10" height="9" fill={`url(#${uid}-silver)`} />
            {/* Hexagonal shield */}
            <polygon
              points="40,10 60,21 56,45 40,55 24,45 20,21"
              fill="#1E3A8A"
              stroke={`url(#${uid}-silver)`}
              strokeWidth="2.2"
            />
            {/* Golden star centerpiece */}
            <polygon
              points="40,17 44.5,27.5 55.5,28.5 47,35.5 49.5,46.5 40,40.5 30.5,46.5 33,35.5 24.5,28.5 35.5,27.5"
              fill={`url(#${uid}-gold)`}
              stroke="#FEF08A"
              strokeWidth="0.8"
            />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`shrink-0 select-none ${className}`}
      aria-label={AWARD_META[awardId].title}
    >
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="40%" stopColor="#FBBF24" />
          <stop offset="78%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>
        <linearGradient id={`${uid}-pyrite`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={`${uid}-silver`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>
      {renderArtwork()}
    </svg>
  );
};
