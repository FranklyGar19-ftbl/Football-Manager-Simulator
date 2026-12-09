import React from 'react';
import { Club } from '../types/football';

interface ClubCrestProps {
  club: Pick<Club, 'id' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'accentColor' | 'crestPattern'>;
  size?: number;
  className?: string;
}

const ROUNDEL_CLUBS = new Set(['rma', 'mci', 'che', 'int', 'bay', 'bvb', 'psg', 'ben']);

export const ClubCrest: React.FC<ClubCrestProps> = ({ club, size = 40, className = '' }) => {
  const uid = `crest-${club.id}-${size}`;
  const isRoundel = ROUNDEL_CLUBS.has(club.id);
  const isLightPrimary =
    club.primaryColor.toUpperCase() === '#FFFFFF' ||
    club.primaryColor.toUpperCase() === '#F8FAFC' ||
    club.primaryColor.toUpperCase() === '#FDE100' ||
    club.primaryColor.toUpperCase() === '#FACC15';
  const badgeBg = isLightPrimary ? 'rgba(15,23,42,0.9)' : 'rgba(5,10,18,0.78)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 select-none ${className}`}
      aria-label={club.shortCode}
    >
      <defs>
        <clipPath id={uid}>
          {isRoundel ? (
            <circle cx="32" cy="34" r="24" />
          ) : (
            <path d="M10 10 L54 10 L54 33 C54 47 32 58 32 58 C32 58 10 47 10 33 Z" />
          )}
        </clipPath>
      </defs>

      {/* Crown / Star Finials for Iconic Royal & Champion Clubs */}
      {(club.id === 'rma' || club.id === 'psg' || club.id === 'bay' || club.id === 'int' || club.id === 'ben') && (
        <path
          d="M23 11 L26 5 L32 8 L38 5 L41 11 Z"
          fill={club.accentColor || '#D4AF37'}
          stroke="#0F172A"
          strokeWidth="1"
        />
      )}

      <g clipPath={`url(#${uid})`}>
        <rect x="0" y="0" width="64" height="64" fill={club.primaryColor} />

        {club.crestPattern === 'stripes' && (
          <>
            <rect x="14" y="0" width="7" height="64" fill={club.secondaryColor} />
            <rect x="28.5" y="0" width="7" height="64" fill={club.secondaryColor} />
            <rect x="43" y="0" width="7" height="64" fill={club.secondaryColor} />
          </>
        )}

        {club.crestPattern === 'hoops' && (
          <>
            <rect x="0" y="15" width="64" height="8" fill={club.secondaryColor} />
            <rect x="0" y="29" width="64" height="8" fill={club.secondaryColor} />
            <rect x="0" y="43" width="64" height="8" fill={club.secondaryColor} />
          </>
        )}

        {club.crestPattern === 'halves' && (
          <rect x="32" y="0" width="32" height="64" fill={club.secondaryColor} />
        )}

        {club.crestPattern === 'sash' && (
          <polygon points="0,48 48,0 64,0 16,60 0,60" fill={club.secondaryColor} />
        )}

        {club.crestPattern === 'quarters' && (
          <>
            <rect x="32" y="0" width="32" height="33" fill={club.secondaryColor} />
            <rect x="0" y="33" width="32" height="31" fill={club.secondaryColor} />
          </>
        )}

        {/* Club-specific iconic motifs */}
        {club.id === 'fcb' && (
          <>
            <rect x="10" y="10" width="22" height="17" fill="#FFFFFF" />
            <rect x="19" y="10" width="4" height="17" fill="#DC2626" />
            <rect x="10" y="16.5" width="22" height="4" fill="#DC2626" />
            <rect x="32" y="10" width="22" height="17" fill="#FACC15" />
            <rect x="36" y="10" width="3" height="17" fill="#DC2626" />
            <rect x="43" y="10" width="3" height="17" fill="#DC2626" />
          </>
        )}

        {club.id === 'atm' && (
          <polygon points="10,10 38,10 10,34" fill="#1E3A8A" />
        )}

        {club.id === 'bay' && (
          <>
            <circle cx="32" cy="34" r="16" fill="#FFFFFF" stroke="#0066B2" strokeWidth="2" />
            <polygon points="32,20 42,34 32,48 22,34" fill="#0066B2" opacity="0.85" />
          </>
        )}

        {club.id === 'psg' && (
          <path d="M32 14 L25 48 L39 48 Z" fill="#DA291C" stroke="#FFFFFF" strokeWidth="1.2" />
        )}

        {club.id === 'ars' && (
          <rect x="18" y="42" width="28" height="4" rx="2" fill="#D4AF37" />
        )}

        {club.id === 'como' && (
          <path d="M10 42 Q21 37 32 42 T54 42 L54 60 L10 60 Z" fill="#FFFFFF" opacity="0.9" />
        )}

        {/* Center Monogram Banner */}
        <rect x="8" y="26" width="48" height="15" fill={badgeBg} />
      </g>

      {/* Outer Ring / Shield Border */}
      {isRoundel ? (
        <>
          <circle cx="32" cy="34" r="24" fill="none" stroke={club.accentColor} strokeWidth="2.8" />
          <circle cx="32" cy="34" r="21.5" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        </>
      ) : (
        <>
          <path
            d="M10 10 L54 10 L54 33 C54 47 32 58 32 58 C32 58 10 47 10 33 Z"
            fill="none"
            stroke={club.accentColor}
            strokeWidth="2.8"
          />
          <path
            d="M12.5 12.5 L51.5 12.5 L51.5 32.5 C51.5 44.5 32 54.5 32 54.5 C32 54.5 12.5 44.5 12.5 32.5 Z"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
        </>
      )}

      <text
        x="32"
        y="37.2"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="Barlow Condensed, sans-serif"
        letterSpacing="0.9"
      >
        {club.shortCode}
      </text>
    </svg>
  );
};
