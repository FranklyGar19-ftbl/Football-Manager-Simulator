import React from 'react';
import { Club, Player } from '../types/football';

type HairStyle =
  | 'short_fade'
  | 'curly_fade'
  | 'braids'
  | 'dreads'
  | 'buzz'
  | 'slick_back'
  | 'long_wavy'
  | 'bald'
  | 'bleached'
  | 'quiff'
  | 'afro'
  | 'parted';

type FacialHair = 'none' | 'stubble' | 'goatee' | 'full_beard';

interface VisualProfile {
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
  facialHair: FacialHair;
  eyeColor: string;
}

const SKIN_TONES = [
  '#F9D5B8', // 0: fair warm
  '#F2C29B', // 1: light mediterranean
  '#E0A87E', // 2: olive / tan
  '#C68652', // 3: medium brown
  '#9E6137', // 4: rich brown
  '#6F3F21', // 5: deep brown
  '#4F2B16', // 6: dark ebony
];

const STAR_VISUALS: Record<string, Partial<VisualProfile>> = {
  'Kylian Mbappé': { skin: SKIN_TONES[3], hairStyle: 'buzz', hairColor: '#181412', facialHair: 'goatee' },
  'Vinícius Jr.': { skin: SKIN_TONES[5], hairStyle: 'braids', hairColor: '#141110', facialHair: 'stubble' },
  'Jude Bellingham': { skin: SKIN_TONES[3], hairStyle: 'short_fade', hairColor: '#1B1614', facialHair: 'stubble' },
  'Lamine Yamal': { skin: SKIN_TONES[2], hairStyle: 'curly_fade', hairColor: '#1A1614', facialHair: 'none' },
  'Erling Haaland': { skin: SKIN_TONES[0], hairStyle: 'long_wavy', hairColor: '#E3C16F', facialHair: 'none', eyeColor: '#3B82F6' },
  'Rodri Hernández': { skin: SKIN_TONES[1], hairStyle: 'parted', hairColor: '#3B2B22', facialHair: 'stubble' },
  'Federico Valverde': { skin: SKIN_TONES[1], hairStyle: 'quiff', hairColor: '#2E2119', facialHair: 'stubble' },
  'Thibaut Courtois': { skin: SKIN_TONES[0], hairStyle: 'parted', hairColor: '#4B3626', facialHair: 'stubble', eyeColor: '#475569' },
  'Pedri González': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#2B211A', facialHair: 'none' },
  'Raphinha Belloli': { skin: SKIN_TONES[2], hairStyle: 'curly_fade', hairColor: '#1C1613', facialHair: 'goatee' },
  'Robert Lewandowski': { skin: SKIN_TONES[0], hairStyle: 'slick_back', hairColor: '#3A2C22', facialHair: 'stubble' },
  'Mohamed Salah': { skin: SKIN_TONES[2], hairStyle: 'afro', hairColor: '#141110', facialHair: 'full_beard' },
  'Bukayo Saka': { skin: SKIN_TONES[5], hairStyle: 'short_fade', hairColor: '#13100F', facialHair: 'stubble' },
  'Cole Palmer': { skin: SKIN_TONES[0], hairStyle: 'quiff', hairColor: '#7A5F42', facialHair: 'none' },
  'Phil Foden': { skin: SKIN_TONES[0], hairStyle: 'short_fade', hairColor: '#3D3025', facialHair: 'none' },
  'Harry Kane': { skin: SKIN_TONES[0], hairStyle: 'parted', hairColor: '#6E5338', facialHair: 'full_beard' },
  'Jamal Musiala': { skin: SKIN_TONES[2], hairStyle: 'short_fade', hairColor: '#1D1816', facialHair: 'none' },
  'Florian Wirtz': { skin: SKIN_TONES[0], hairStyle: 'quiff', hairColor: '#C9A465', facialHair: 'none' },
  'Ousmane Dembélé': { skin: SKIN_TONES[5], hairStyle: 'short_fade', hairColor: '#151211', facialHair: 'goatee' },
  'Lautaro Martínez': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#1E1916', facialHair: 'stubble' },
  'Nicolò Barella': { skin: SKIN_TONES[1], hairStyle: 'quiff', hairColor: '#33261E', facialHair: 'stubble' },
  'Gianluigi Donnarumma': { skin: SKIN_TONES[1], hairStyle: 'slick_back', hairColor: '#261E19', facialHair: 'full_beard' },
  'Virgil van Dijk': { skin: SKIN_TONES[3], hairStyle: 'slick_back', hairColor: '#1B1614', facialHair: 'full_beard' },
  'Alisson Becker': { skin: SKIN_TONES[1], hairStyle: 'slick_back', hairColor: '#3E2B1E', facialHair: 'full_beard' },
  'William Saliba': { skin: SKIN_TONES[5], hairStyle: 'short_fade', hairColor: '#161312', facialHair: 'stubble' },
  'Declan Rice': { skin: SKIN_TONES[0], hairStyle: 'quiff', hairColor: '#4B3728', facialHair: 'stubble' },
  'Martin Ødegaard': { skin: SKIN_TONES[0], hairStyle: 'parted', hairColor: '#C29D5E', facialHair: 'stubble', eyeColor: '#3B82F6' },
  'Bruno Fernandes': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#2C221B', facialHair: 'full_beard' },
  'Julián Álvarez': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#2A2019', facialHair: 'none' },
  'Antoine Griezmann': { skin: SKIN_TONES[0], hairStyle: 'long_wavy', hairColor: '#9C784C', facialHair: 'stubble' },
  'Jan Oblak': { skin: SKIN_TONES[0], hairStyle: 'parted', hairColor: '#2D241E', facialHair: 'full_beard' },
  'Kevin De Bruyne': { skin: SKIN_TONES[0], hairStyle: 'parted', hairColor: '#D49E54', facialHair: 'stubble', eyeColor: '#3B82F6' },
  'Enzo Fernández': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#251D17', facialHair: 'stubble' },
  'Bradley Barcola': { skin: SKIN_TONES[4], hairStyle: 'dreads', hairColor: '#171311', facialHair: 'none' },
  'Khvicha Kvaratskhelia': { skin: SKIN_TONES[1], hairStyle: 'curly_fade', hairColor: '#211A16', facialHair: 'full_beard' },
  'Rafael Leão': { skin: SKIN_TONES[5], hairStyle: 'braids', hairColor: '#151210', facialHair: 'goatee' },
  'Nico Williams': { skin: SKIN_TONES[5], hairStyle: 'dreads', hairColor: '#171311', facialHair: 'none' },
  'Iñaki Williams': { skin: SKIN_TONES[5], hairStyle: 'short_fade', hairColor: '#151210', facialHair: 'stubble' },
  'Yan Diomande': { skin: SKIN_TONES[5], hairStyle: 'short_fade', hairColor: '#151210', facialHair: 'none' },
  'Marc Cucurella': { skin: SKIN_TONES[1], hairStyle: 'afro', hairColor: '#2B2018', facialHair: 'stubble' },
  'Bernardo Silva': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#33251D', facialHair: 'full_beard' },
  'Ibrahima Konaté': { skin: SKIN_TONES[5], hairStyle: 'short_fade', hairColor: '#141110', facialHair: 'full_beard' },
  'Denzel Dumfries': { skin: SKIN_TONES[4], hairStyle: 'buzz', hairColor: '#151210', facialHair: 'full_beard' },
  'Alexander Isak': { skin: SKIN_TONES[4], hairStyle: 'dreads', hairColor: '#171311', facialHair: 'stubble' },
  'Victor Osimhen': { skin: SKIN_TONES[6], hairStyle: 'bleached', hairColor: '#E5C158', facialHair: 'none' },
  'Heung-Min Son': { skin: SKIN_TONES[1], hairStyle: 'parted', hairColor: '#171514', facialHair: 'none' },
  'Min-Jae Kim': { skin: SKIN_TONES[1], hairStyle: 'short_fade', hairColor: '#171514', facialHair: 'none' },
  'Takefusa Kubo': { skin: SKIN_TONES[1], hairStyle: 'parted', hairColor: '#171514', facialHair: 'none' },
  'Álvaro Morata': { skin: SKIN_TONES[1], hairStyle: 'slick_back', hairColor: '#2E221A', facialHair: 'stubble' },
  'Paulo Dybala': { skin: SKIN_TONES[1], hairStyle: 'quiff', hairColor: '#2C211A', facialHair: 'none' },
  'Achraf Hakimi': { skin: SKIN_TONES[2], hairStyle: 'short_fade', hairColor: '#1B1614', facialHair: 'stubble' },
  'Trent Alexander-Arnold': { skin: SKIN_TONES[3], hairStyle: 'dreads', hairColor: '#191412', facialHair: 'stubble' },
  'Eduardo Camavinga': { skin: SKIN_TONES[5], hairStyle: 'dreads', hairColor: '#151210', facialHair: 'none' },
  'Aurélien Tchouaméni': { skin: SKIN_TONES[5], hairStyle: 'buzz', hairColor: '#151210', facialHair: 'stubble' },
  'Antonio Rüdiger': { skin: SKIN_TONES[5], hairStyle: 'buzz', hairColor: '#151210', facialHair: 'full_beard' },
  'Manuel Neuer': { skin: SKIN_TONES[0], hairStyle: 'parted', hairColor: '#6D543A', facialHair: 'none', eyeColor: '#3B82F6' },
  'Joshua Kimmich': { skin: SKIN_TONES[0], hairStyle: 'quiff', hairColor: '#5B432C', facialHair: 'stubble' },
  'Michael Olise': { skin: SKIN_TONES[3], hairStyle: 'braids', hairColor: '#181412', facialHair: 'none' },
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getVisualProfile(player: Pick<Player, 'name' | 'nationality' | 'age' | 'customVisual'>): VisualProfile {
  if (player.customVisual) {
    return {
      skin: SKIN_TONES[Math.max(0, Math.min(SKIN_TONES.length - 1, player.customVisual.skinIndex))],
      hairStyle: player.customVisual.hairStyle,
      hairColor: player.customVisual.hairColor,
      facialHair: player.customVisual.facialHair,
      eyeColor: '#261C15',
    };
  }
  const override = STAR_VISUALS[player.name];
  const h = hashString(player.name);

  const nat = player.nationality;
  const africanNats = new Set(['NGA', 'SEN', 'CMR', 'GHA', 'CIV', 'MLI', 'GUI', 'BFA', 'COD', 'GAM', 'BDI']);
  const northAfricanNats = new Set(['MAR', 'ALG', 'EGY', 'TUN']);
  const nordicNats = new Set(['NOR', 'SWE', 'DEN', 'ISL', 'FIN', 'NED', 'GER', 'ENG', 'SCO', 'IRL', 'NIR', 'WAL', 'BEL', 'SUI', 'AUT', 'POL', 'CZE', 'UKR', 'SVK', 'HUN', 'RUS']);
  const asianNats = new Set(['JPN', 'KOR', 'IRN']);

  let defaultSkin = SKIN_TONES[1];
  let defaultHairColors = ['#1D1714', '#2C211A', '#3D2C20', '#4A3626'];
  let defaultHairStyles: HairStyle[] = ['short_fade', 'quiff', 'parted', 'slick_back', 'curly_fade'];

  if (africanNats.has(nat)) {
    defaultSkin = SKIN_TONES[5 + (h % 2)];
    defaultHairColors = ['#13100F', '#181412'];
    defaultHairStyles = ['short_fade', 'buzz', 'braids', 'dreads', 'afro'];
  } else if (northAfricanNats.has(nat)) {
    defaultSkin = SKIN_TONES[2 + (h % 2)];
    defaultHairColors = ['#181412', '#231C18'];
    defaultHairStyles = ['short_fade', 'curly_fade', 'quiff', 'buzz'];
  } else if (nordicNats.has(nat)) {
    defaultSkin = SKIN_TONES[h % 2];
    defaultHairColors = ['#3B2B1F', '#5E4631', '#8A6B42', '#C5A059', '#251D17'];
    defaultHairStyles = ['parted', 'quiff', 'short_fade', 'slick_back', 'long_wavy'];
  } else if (asianNats.has(nat)) {
    defaultSkin = SKIN_TONES[1];
    defaultHairColors = ['#151312', '#1C1917'];
    defaultHairStyles = ['parted', 'short_fade', 'quiff'];
  } else if (nat === 'BRA' || nat === 'COL' || nat === 'ECU' || nat === 'PAN' || nat === 'JAM') {
    defaultSkin = SKIN_TONES[2 + (h % 3)];
    defaultHairColors = ['#181412', '#261D17'];
    defaultHairStyles = ['short_fade', 'curly_fade', 'buzz', 'braids', 'quiff'];
  } else {
    defaultSkin = SKIN_TONES[1 + (h % 2)];
  }

  let facialHair: FacialHair = 'none';
  if (player.age >= 24) {
    const fIdx = h % 5;
    facialHair = fIdx === 0 ? 'full_beard' : fIdx <= 2 ? 'stubble' : fIdx === 3 ? 'goatee' : 'none';
  } else if (player.age >= 21 && h % 3 === 0) {
    facialHair = 'stubble';
  }

  return {
    skin: override?.skin ?? defaultSkin,
    hairStyle: override?.hairStyle ?? defaultHairStyles[h % defaultHairStyles.length],
    hairColor: override?.hairColor ?? defaultHairColors[(h >> 3) % defaultHairColors.length],
    facialHair: override?.facialHair ?? facialHair,
    eyeColor: override?.eyeColor ?? (nordicNats.has(nat) && h % 3 === 0 ? '#3B82F6' : '#261C15'),
  };
}

interface PlayerAvatarProps {
  player: Pick<Player, 'id' | 'name' | 'nationality' | 'age' | 'position' | 'customVisual'>;
  club?: Pick<Club, 'primaryColor' | 'secondaryColor' | 'accentColor'>;
  size?: number;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  club,
  size = 44,
  className = '',
}) => {
  const v = getVisualProfile(player);
  const isGK = player.position === 'POR';
  const kitPrimary = isGK ? '#F59E0B' : club?.primaryColor ?? '#1E293B';
  const kitSecondary = isGK ? '#1E293B' : club?.secondaryColor ?? '#10B981';
  const clipId = `avatar-${player.id}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`shrink-0 rounded-full bg-[#182230] border border-white/15 select-none ${className}`}
      aria-label={player.name}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="40" cy="40" r="39" />
        </clipPath>
        <linearGradient id={`${clipId}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0D141D" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="80" height="80" fill={`url(#${clipId}-bg)`} />

        {/* Subtle club halo */}
        <circle cx="40" cy="40" r="34" fill={kitPrimary} opacity="0.14" />

        {/* Shoulders & 26/27 Club Kit */}
        <path d="M12 82 C13 61 24 55 40 55 C56 55 67 61 68 82 Z" fill={kitPrimary} />
        {/* Kit center stripe / collar accent */}
        <path d="M33 56 L40 66 L47 56" fill="none" stroke={kitSecondary} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M22 62 L22 82 M58 62 L58 82" stroke={kitSecondary} strokeWidth="3" opacity="0.7" />

        {/* Neck & shadow */}
        <rect x="33" y="46" width="14" height="14" rx="5" fill={v.skin} />
        <path d="M33 49 Q40 53 47 49 L47 53 Q40 56 33 53 Z" fill="rgba(0,0,0,0.18)" />

        {/* Ears */}
        <ellipse cx="23.5" cy="36" rx="2.8" ry="4.8" fill={v.skin} />
        <ellipse cx="56.5" cy="36" rx="2.8" ry="4.8" fill={v.skin} />

        {/* Back hair for long/afro styles */}
        {v.hairStyle === 'long_wavy' && (
          <path d="M20 28 C18 42 20 53 25 56 L55 56 C60 53 62 42 60 28 Z" fill={v.hairColor} />
        )}
        {v.hairStyle === 'afro' && (
          <circle cx="40" cy="28" r="22" fill={v.hairColor} />
        )}

        {/* Face */}
        <path
          d="M24 27 C24 16 56 16 56 27 L55.5 39 C55.5 48 47.5 53.5 40 53.5 C32.5 53.5 24.5 48 24.5 39 Z"
          fill={v.skin}
        />

        {/* Facial Hair */}
        {v.facialHair === 'stubble' && (
          <path
            d="M25.5 39 C26 48 33 53 40 53 C47 53 54 48 54.5 39 C52 44 47 46 40 46 C33 46 28 44 25.5 39 Z"
            fill="rgba(20,16,14,0.22)"
          />
        )}
        {v.facialHair === 'full_beard' && (
          <path
            d="M24.8 36 C24.8 48.5 32 54.5 40 54.5 C48 54.5 55.2 48.5 55.2 36 C53.5 42 48 44.5 40 44.5 C32 44.5 26.5 42 24.8 36 Z"
            fill={v.hairColor}
            opacity="0.92"
          />
        )}
        {v.facialHair === 'goatee' && (
          <path
            d="M34 45 C35 51.5 37.5 53.5 40 53.5 C42.5 53.5 45 51.5 46 45 C44 46.5 36 46.5 34 45 Z"
            fill={v.hairColor}
            opacity="0.88"
          />
        )}

        {/* Eyebrows */}
        <path d="M29 31.5 Q33 29.8 36.5 31.2" fill="none" stroke={v.hairColor} strokeWidth="1.9" strokeLinecap="round" />
        <path d="M43.5 31.2 Q47 29.8 51 31.5" fill="none" stroke={v.hairColor} strokeWidth="1.9" strokeLinecap="round" />

        {/* Eyes */}
        <ellipse cx="33" cy="34.5" rx="2.5" ry="1.7" fill="#FFFFFF" />
        <ellipse cx="47" cy="34.5" rx="2.5" ry="1.7" fill="#FFFFFF" />
        <circle cx="33" cy="34.5" r="1.35" fill={v.eyeColor} />
        <circle cx="47" cy="34.5" r="1.35" fill={v.eyeColor} />

        {/* Nose */}
        <path d="M40 34.5 L38.8 40.5 L41.2 40.8" fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Mouth */}
        <path d="M35.5 44.8 Q40 46.6 44.5 44.8" fill="none" stroke="rgba(120,45,40,0.72)" strokeWidth="1.6" strokeLinecap="round" />

        {/* Top Hairstyles */}
        {v.hairStyle === 'short_fade' && (
          <path d="M24 28 C23.5 16 32 12 40 12 C48 12 56.5 16 56 28 C53 23 47 22 40 22 C33 22 27 23 24 28 Z" fill={v.hairColor} />
        )}
        {v.hairStyle === 'buzz' && (
          <path d="M24.2 27 C24.5 17.5 32 14 40 14 C48 14 55.5 17.5 55.8 27 C52 23 46 22 40 22 C34 22 28 23 24.2 27 Z" fill={v.hairColor} opacity="0.88" />
        )}
        {v.hairStyle === 'curly_fade' && (
          <path d="M23.5 28 C22 17 29 11 40 11 C51 11 58 17 56.5 28 C53 24 49 23 45 24 C42 22 38 22 35 24 C31 23 27 24 23.5 28 Z" fill={v.hairColor} />
        )}
        {v.hairStyle === 'quiff' && (
          <path d="M24 28 C23 15 31 10 41 10 C51 10 57 15 56 27 C52 22 47 20 39 21 C32 22 27 24 24 28 Z" fill={v.hairColor} />
        )}
        {v.hairStyle === 'parted' && (
          <path d="M24 29 C23 16 31 12 40 12 C49 12 57 16 56 29 C53 23 47 21 42 22 L38 24 C34 21 28 23 24 29 Z" fill={v.hairColor} />
        )}
        {v.hairStyle === 'slick_back' && (
          <path d="M24 29 C23.5 15 31 12 40 12 C49 12 56.5 15 56 29 C54 22 49 19 40 19 C31 19 26 22 24 29 Z" fill={v.hairColor} />
        )}
        {v.hairStyle === 'bleached' && (
          <path d="M23.5 28 C22 15 30 11 40 11 C50 11 58 15 56.5 28 C53 22 47 21 40 21 C33 21 27 22 23.5 28 Z" fill="#E6C35C" />
        )}
        {v.hairStyle === 'braids' && (
          <g fill={v.hairColor}>
            <path d="M24 28 C24 16 31 12 40 12 C49 12 56 16 56 28 C52 22 46 21 40 21 C34 21 28 22 24 28 Z" />
            <rect x="22" y="25" width="3.5" height="16" rx="1.7" />
            <rect x="54.5" y="25" width="3.5" height="16" rx="1.7" />
          </g>
        )}
        {v.hairStyle === 'dreads' && (
          <g fill={v.hairColor}>
            <path d="M23 27 C23 14 31 10 40 10 C49 10 57 14 57 27 C53 22 47 20 40 20 C33 20 27 22 23 27 Z" />
            <rect x="20.5" y="23" width="4" height="22" rx="2" />
            <rect x="55.5" y="23" width="4" height="22" rx="2" />
            <circle cx="29" cy="14" r="3.5" />
            <circle cx="36" cy="12" r="3.5" />
            <circle cx="44" cy="12" r="3.5" />
            <circle cx="51" cy="14" r="3.5" />
          </g>
        )}
        {v.hairStyle === 'long_wavy' && (
          <path d="M23 29 C23 15 31 12 40 12 C49 12 57 15 57 29 C53 22 46 20 40 21 C34 20 27 22 23 29 Z" fill={v.hairColor} />
        )}
      </g>
    </svg>
  );
};
