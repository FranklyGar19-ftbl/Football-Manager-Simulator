import React from 'react';

export type TrophyId =
  | 'ucl'
  | 'uel'
  | 'uecl'
  | 'laliga'
  | 'premier'
  | 'seriea'
  | 'bundesliga'
  | 'ligue1'
  | 'sudamerica'
  | 'mls'
  | 'saudi'
  | 'copa_rey'
  | 'fa_cup'
  | 'coppa_italia'
  | 'dfb_pokal'
  | 'coupe_france'
  | 'copa_conmebol'
  | 'leagues_cup'
  | 'kings_cup';

export function getCupIdForLeague(leagueId: string): TrophyId {
  switch (leagueId) {
    case 'laliga':
      return 'copa_rey';
    case 'premier':
      return 'fa_cup';
    case 'seriea':
      return 'coppa_italia';
    case 'bundesliga':
      return 'dfb_pokal';
    case 'ligue1':
      return 'coupe_france';
    case 'sudamerica':
      return 'copa_conmebol';
    case 'mls':
      return 'leagues_cup';
    case 'saudi':
      return 'kings_cup';
    default:
      return 'copa_rey';
  }
}

export function getLeagueTrophyId(leagueId: string): TrophyId {
  switch (leagueId) {
    case 'premier':
      return 'premier';
    case 'seriea':
      return 'seriea';
    case 'bundesliga':
      return 'bundesliga';
    case 'ligue1':
      return 'ligue1';
    case 'sudamerica':
      return 'sudamerica';
    case 'mls':
      return 'mls';
    case 'saudi':
      return 'saudi';
    default:
      return 'laliga';
  }
}

export const TROPHY_META: Record<TrophyId, { title: string; subtitle: string }> = {
  ucl: { title: 'UEFA Champions League', subtitle: 'La Orejona' },
  uel: { title: 'UEFA Europa League', subtitle: 'Copa UEFA Plata & Ámbar' },
  uecl: { title: 'UEFA Conference League', subtitle: 'Trofeo Estriado Esmeralda' },
  laliga: { title: 'LaLiga EA Sports', subtitle: 'Trofeo Oficial de Liga' },
  premier: { title: 'Premier League', subtitle: 'Corona Real Inglesa' },
  seriea: { title: 'Serie A Enilive', subtitle: 'Coppa Campioni d’Italia' },
  bundesliga: { title: 'Bundesliga', subtitle: 'Meisterschale' },
  ligue1: { title: 'Ligue 1 McDonald’s', subtitle: 'L’Hexagoal' },
  sudamerica: { title: 'Liga Sudamericana', subtitle: 'Copa Libertadores de Liga' },
  mls: { title: 'MLS & Liga MX', subtitle: 'Philip F. Anschutz Cup' },
  saudi: { title: 'Saudi Pro League & Asia', subtitle: 'Escudo Dorado de Asia' },
  copa_rey: { title: 'Copa del Rey', subtitle: 'Campeonato de España' },
  fa_cup: { title: 'Emirates FA Cup', subtitle: 'Copa Inglesa' },
  coppa_italia: { title: 'Coppa Italia', subtitle: 'Trofeo Nacional Italiano' },
  dfb_pokal: { title: 'DFB-Pokal', subtitle: 'Copa de Alemania' },
  coupe_france: { title: 'Coupe de France', subtitle: 'Trofeo Charles-Simon' },
  copa_conmebol: { title: 'Copa Sudamericana', subtitle: 'Torneo Continental' },
  leagues_cup: { title: 'Copa Norteamérica', subtitle: 'Campeonato Binacional' },
  kings_cup: { title: 'King’s Cup & Asia', subtitle: 'Copa Real Asiática' },
};

interface TrophyIconProps {
  trophyId: TrophyId;
  size?: number;
  className?: string;
}

export const TrophyIcon: React.FC<TrophyIconProps> = ({
  trophyId,
  size = 56,
  className = '',
}) => {
  const uid = `tr-${trophyId}-${size}`;

  const renderTrophyArtwork = () => {
    switch (trophyId) {
      case 'ucl':
        // La Orejona: polished silver amphora with giant iconic wing handles & navy UCL ribbons
        return (
          <g>
            {/* Background subtle glow */}
            <circle cx="40" cy="40" r="34" fill="#1D4ED8" opacity="0.14" />
            {/* Giant iconic "Big Ears" handles */}
            <path
              d="M25 20 C9 16, 8 42, 23 47 C27 48, 28 45, 27 42 C17 38, 17 24, 26 24 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#64748B"
              strokeWidth="0.9"
            />
            <path
              d="M55 20 C71 16, 72 42, 57 47 C53 48, 52 45, 53 42 C63 38, 63 24, 54 24 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#64748B"
              strokeWidth="0.9"
            />
            {/* Royal blue UCL ribbons */}
            <path d="M23 47 L16 58 L22 57 L26 48 Z" fill="#1E40AF" />
            <path d="M57 47 L64 58 L58 57 L54 48 Z" fill="#1E40AF" />
            {/* Main fluted amphora body */}
            <path
              d="M24 14 L56 14 L53 38 C51 49, 46 53, 40 53 C34 53, 29 49, 27 38 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#94A3B8"
              strokeWidth="0.8"
            />
            {/* Rim & Starball engraving */}
            <ellipse cx="40" cy="14" rx="16" ry="3.2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.8" />
            <ellipse cx="40" cy="14" rx="13" ry="1.8" fill="#475569" opacity="0.45" />
            <polygon
              points="40,24 41.5,28 45.8,28 42.3,30.5 43.6,34.5 40,32 36.4,34.5 37.7,30.5 34.2,28 38.5,28"
              fill="#FFFFFF"
              opacity="0.7"
            />
            {/* Stem & tiered silver base */}
            <rect x="35" y="52" width="10" height="8" rx="1" fill={`url(#${uid}-silverDark)`} />
            <path d="M27 60 L53 60 L57 68 L23 68 Z" fill={`url(#${uid}-silver)`} stroke="#64748B" strokeWidth="0.8" />
            <rect x="21" y="68" width="38" height="5" rx="1.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="0.7" />
          </g>
        );

      case 'laliga':
        // LaLiga Trophy: sleek modern silver chalice with spherical crown & red/coral accent ribbon
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#EF4444" opacity="0.12" />
            {/* Side curved architectural ribs */}
            <path d="M25 18 C17 24, 18 40, 29 49 L32 47 C23 39, 23 26, 28 21 Z" fill={`url(#${uid}-silver)`} />
            <path d="M55 18 C63 24, 62 40, 51 49 L48 47 C57 39, 57 26, 52 21 Z" fill={`url(#${uid}-silver)`} />
            {/* Central goblet */}
            <path
              d="M27 16 L53 16 L49 44 C48 50, 44 53, 40 53 C36 53, 32 50, 31 44 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#94A3B8"
              strokeWidth="0.8"
            />
            {/* Top gold sphere & red LaLiga collar */}
            <circle cx="40" cy="14" r="5" fill={`url(#${uid}-gold)`} />
            <rect x="28" y="17" width="24" height="3.5" rx="1" fill="#EF4444" />
            {/* Fluted pedestal */}
            <path d="M35 53 L45 53 L48 64 L32 64 Z" fill={`url(#${uid}-silverDark)`} />
            <rect x="24" y="64" width="32" height="8" rx="2" fill="#0F172A" stroke="#94A3B8" strokeWidth="0.9" />
            <rect x="28" y="66.5" width="24" height="3" rx="0.5" fill={`url(#${uid}-gold)`} />
          </g>
        );

      case 'premier':
        // Premier League: three-handled silver bowl topped with iconic golden crown & purple ribbons
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#9333EA" opacity="0.14" />
            {/* Royal purple ribbons */}
            <path d="M23 44 L15 58 L21 57 L26 46 Z" fill="#7E22CE" />
            <path d="M57 44 L65 58 L59 57 L54 46 Z" fill="#7E22CE" />
            {/* Side handles */}
            <path d="M26 23 C14 23, 14 40, 26 42" fill="none" stroke={`url(#${uid}-silver)`} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M54 23 C66 23, 66 40, 54 42" fill="none" stroke={`url(#${uid}-silver)`} strokeWidth="3.2" strokeLinecap="round" />
            {/* Golden Crown lid */}
            <path
              d="M27 21 L29 11 L35 16 L40 9 L45 16 L51 11 L53 21 Z"
              fill={`url(#${uid}-gold)`}
              stroke="#B45309"
              strokeWidth="0.7"
            />
            <circle cx="40" cy="8.5" r="2" fill="#FDE047" />
            {/* Silver cup body */}
            <path
              d="M25 21 L55 21 L51 42 C49 48, 45 51, 40 51 C35 51, 31 48, 29 42 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#94A3B8"
              strokeWidth="0.8"
            />
            {/* Engraved gold band */}
            <rect x="27" y="25" width="26" height="4" fill={`url(#${uid}-gold)`} opacity="0.9" />
            {/* Tall plinth base with silver nameplate */}
            <path d="M36 51 L44 51 L46 58 L34 58 Z" fill={`url(#${uid}-silverDark)`} />
            <path d="M26 58 L54 58 L57 73 L23 73 Z" fill="#1E1B4B" stroke="#A855F7" strokeWidth="0.9" />
            <rect x="29" y="61" width="22" height="8" rx="1" fill={`url(#${uid}-silver)`} />
          </g>
        );

      case 'seriea':
        // Serie A Coppa Campioni d'Italia: golden geometric cup atop blue lapis-lazuli pyramid base
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#2563EB" opacity="0.14" />
            {/* Angular modern golden arms */}
            <path d="M27 17 L17 20 L23 44 L31 48" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M53 17 L63 20 L57 44 L49 48" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="3.5" strokeLinejoin="round" />
            {/* Golden conical cup */}
            <path
              d="M26 12 L54 12 L48 48 L32 48 Z"
              fill={`url(#${uid}-gold)`}
              stroke="#B45309"
              strokeWidth="0.8"
            />
            {/* Vertical gold facets */}
            <line x1="34" y1="12" x2="36" y2="48" stroke="#FEF08A" strokeWidth="1" opacity="0.65" />
            <line x1="46" y1="12" x2="44" y2="48" stroke="#92400E" strokeWidth="1" opacity="0.45" />
            {/* Golden ring */}
            <rect x="33" y="48" width="14" height="4" rx="1" fill="#FDE047" />
            {/* Iconic blue lapis-lazuli pyramid base */}
            <path d="M30 52 L50 52 L58 72 L22 72 Z" fill={`url(#${uid}-lapis)`} stroke="#60A5FA" strokeWidth="0.9" />
            <rect x="33" y="57" width="14" height="5" rx="0.8" fill={`url(#${uid}-gold)`} />
          </g>
        );

      case 'bundesliga':
        // Bundesliga Meisterschale: iconic round silver salad platter with inner engraved circles & green/gold gemstones
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#DC2626" opacity="0.12" />
            {/* Outer silver dish */}
            <circle cx="40" cy="40" r="29" fill={`url(#${uid}-silver)`} stroke="#94A3B8" strokeWidth="1.4" />
            <circle cx="40" cy="40" r="24" fill="none" stroke="#475569" strokeWidth="1" />
            <circle cx="40" cy="40" r="18" fill={`url(#${uid}-silverDark)`} stroke="#CBD5E1" strokeWidth="0.8" />
            {/* Center embossed gold medallion */}
            <circle cx="40" cy="40" r="10.5" fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="0.8" />
            <circle cx="40" cy="40" r="6" fill="#FEF08A" opacity="0.6" />
            {/* Iconic tourmaline green gemstones around the ring */}
            {[0, 72, 144, 216, 288].map((deg) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const gx = 40 + Math.cos(rad) * 21;
              const gy = 40 + Math.sin(rad) * 21;
              return (
                <circle
                  key={deg}
                  cx={gx}
                  cy={gy}
                  r="2.4"
                  fill="#10B981"
                  stroke="#FDE047"
                  strokeWidth="0.9"
                />
              );
            })}
          </g>
        );

      case 'ligue1':
        // Ligue 1 L'Hexagoal: sleek metallic silver hexagon with golden core on angled dark stand
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#0EA5E9" opacity="0.12" />
            {/* Stand */}
            <path d="M26 60 L54 60 L58 72 L22 72 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="0.9" />
            <rect x="35" y="54" width="10" height="7" fill={`url(#${uid}-silverDark)`} />
            {/* Outer silver hexagon */}
            <polygon
              points="40,10 62,23 62,48 40,60 18,48 18,23"
              fill={`url(#${uid}-silver)`}
              stroke="#94A3B8"
              strokeWidth="1.2"
            />
            {/* Inner recessed hexagon */}
            <polygon
              points="40,17 55,26 55,44 40,53 25,44 25,26"
              fill="#1E293B"
              stroke="#E2E8F0"
              strokeWidth="0.8"
            />
            {/* Golden inner crest */}
            <polygon
              points="40,22 49,28 49,42 40,48 31,42 31,28"
              fill={`url(#${uid}-gold)`}
            />
          </g>
        );

      case 'copa_rey':
        // Copa del Rey: classic ornate golden chalice topped with Spanish Royal Crown & red/yellow ribbons
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#F59E0B" opacity="0.14" />
            {/* Spanish red & gold ribbons */}
            <path d="M25 46 L16 58 L22 57 L28 48 Z" fill="#DC2626" />
            <path d="M55 46 L64 58 L58 57 L52 48 Z" fill="#FACC15" />
            {/* Ornate curved handles */}
            <path d="M26 22 C14 22, 14 40, 27 42" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="3.2" />
            <path d="M54 22 C66 22, 66 40, 53 42" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="3.2" />
            {/* Royal crown finial */}
            <path d="M32 16 L34 10 L40 13 L46 10 L48 16 Z" fill={`url(#${uid}-gold)`} />
            <circle cx="40" cy="8.5" r="2" fill="#EF4444" />
            <ellipse cx="40" cy="18" rx="13" ry="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="0.7" />
            {/* Golden body */}
            <path
              d="M26 19 L54 19 L49 44 C48 49, 44 52, 40 52 C36 52, 32 49, 31 44 Z"
              fill={`url(#${uid}-gold)`}
              stroke="#B45309"
              strokeWidth="0.8"
            />
            <rect x="29" y="29" width="22" height="3.5" fill="#DC2626" opacity="0.85" />
            {/* Pedestal & wood base */}
            <rect x="35.5" y="52" width="9" height="8" fill={`url(#${uid}-gold)`} />
            <path d="M26 60 L54 60 L57 72 L23 72 Z" fill="#451A03" stroke="#F59E0B" strokeWidth="0.9" />
            <rect x="31" y="63" width="18" height="5" rx="1" fill={`url(#${uid}-gold)`} />
          </g>
        );

      case 'fa_cup':
        // Emirates FA Cup: classic twin-handled silver urn with domed lid
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#E11D48" opacity="0.13" />
            <path d="M25 46 L17 59 L23 58 L28 48 Z" fill="#E11D48" />
            <path d="M55 46 L63 59 L57 58 L52 48 Z" fill="#E11D48" />
            <path d="M26 24 C15 24, 15 41, 27 44" fill="none" stroke={`url(#${uid}-silver)`} strokeWidth="3" />
            <path d="M54 24 C65 24, 65 41, 53 44" fill="none" stroke={`url(#${uid}-silver)`} strokeWidth="3" />
            {/* Domed lid */}
            <path d="M28 21 C30 13, 50 13, 52 21 Z" fill={`url(#${uid}-silver)`} stroke="#94A3B8" strokeWidth="0.7" />
            <circle cx="40" cy="11" r="2.2" fill="#F8FAFC" />
            {/* Urn body */}
            <path
              d="M25 21 L55 21 L50 45 C48 50, 44 52, 40 52 C36 52, 32 50, 30 45 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#94A3B8"
              strokeWidth="0.8"
            />
            <rect x="36" y="52" width="8" height="8" fill={`url(#${uid}-silverDark)`} />
            <rect x="24" y="60" width="32" height="12" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="0.8" />
            <rect x="29" y="63" width="22" height="5" rx="1" fill={`url(#${uid}-silver)`} />
          </g>
        );

      case 'coppa_italia':
        // Coppa Italia: golden trumpet cup with tricolor green/white/red collar
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#10B981" opacity="0.12" />
            <path d="M24 14 L56 14 L47 48 L33 48 Z" fill={`url(#${uid}-gold)`} stroke="#B45309" strokeWidth="0.8" />
            {/* Italian tricolor band */}
            <rect x="27" y="18" width="8.6" height="3.5" fill="#16A34A" />
            <rect x="35.6" y="18" width="8.8" height="3.5" fill="#F8FAFC" />
            <rect x="44.4" y="18" width="8.6" height="3.5" fill="#DC2626" />
            {/* Handles */}
            <path d="M26 19 C16 21, 17 37, 29 40" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="2.8" />
            <path d="M54 19 C64 21, 63 37, 51 40" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="2.8" />
            <path d="M35 48 L45 48 L47 58 L33 58 Z" fill={`url(#${uid}-gold)`} />
            <path d="M26 58 L54 58 L57 71 L23 71 Z" fill="#064E3B" stroke="#34D399" strokeWidth="0.8" />
          </g>
        );

      case 'dfb_pokal':
        // DFB-Pokal: iconic golden cup with hexagonal faceted body & malachite-green rock crystal base
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#10B981" opacity="0.14" />
            {/* Faceted golden bowl */}
            <path
              d="M22 14 L58 14 L50 47 L30 47 Z"
              fill={`url(#${uid}-gold)`}
              stroke="#92400E"
              strokeWidth="0.8"
            />
            <polygon points="40,18 48,28 40,42 32,28" fill="#FEF08A" opacity="0.45" />
            {/* Green rock-crystal / malachite collar & plinth */}
            <rect x="32" y="47" width="16" height="5" rx="1" fill="#059669" stroke="#FDE047" strokeWidth="0.8" />
            <path d="M27 52 L53 52 L57 71 L23 71 Z" fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="0.8" />
            <circle cx="40" cy="61" r="4.5" fill="#10B981" stroke="#FDE047" strokeWidth="1" />
          </g>
        );

      case 'coupe_france':
        // Coupe de France: sleek fluted silver Charles-Simon trophy
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#3B82F6" opacity="0.13" />
            <path d="M26 20 C16 20, 17 38, 28 41" fill="none" stroke={`url(#${uid}-silver)`} strokeWidth="2.8" />
            <path d="M54 20 C64 20, 63 38, 52 41" fill="none" stroke={`url(#${uid}-silver)`} strokeWidth="2.8" />
            <path
              d="M26 14 L54 14 L49 46 C47 50, 44 52, 40 52 C36 52, 33 50, 31 46 Z"
              fill={`url(#${uid}-silver)`}
              stroke="#94A3B8"
              strokeWidth="0.8"
            />
            <rect x="36" y="52" width="8" height="8" fill={`url(#${uid}-silverDark)`} />
            <path d="M25 60 L55 60 L58 72 L22 72 Z" fill="#1E3A8A" stroke="#93C5FD" strokeWidth="0.8" />
            <rect x="30" y="63" width="20" height="5" rx="1" fill={`url(#${uid}-gold)`} />
          </g>
        );

      case 'uel':
        // UEFA Europa League: silver chalice without handles atop geometric orange/dark marble plinth
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#F97316" opacity="0.14" />
            <path d="M22 14 L58 14 L51 44 C49 50, 45 53, 40 53 C35 53, 31 50, 29 44 Z" fill={`url(#${uid}-silver)`} stroke="#94A3B8" strokeWidth="0.9" />
            <rect x="26" y="21" width="28" height="4" fill="#F97316" opacity="0.9" />
            <line x1="34" y1="26" x2="36" y2="47" stroke="#FDBA74" strokeWidth="1.2" opacity="0.7" />
            <line x1="46" y1="26" x2="44" y2="47" stroke="#64748B" strokeWidth="1.2" opacity="0.6" />
            <path d="M28 53 L52 53 L57 72 L23 72 Z" fill="#1C1917" stroke="#F97316" strokeWidth="1" />
            <polygon points="40,56 49,64 40,70 31,64" fill="#EA580C" />
          </g>
        );

      case 'uecl':
        // UEFA Conference League: fluted silver spiral ribs on dark green pedestal
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#10B981" opacity="0.14" />
            <path d="M25 14 L55 14 L49 48 L31 48 Z" fill={`url(#${uid}-silver)`} stroke="#64748B" strokeWidth="0.8" />
            <path d="M29 15 L36 47" stroke="#10B981" strokeWidth="2.2" />
            <path d="M40 15 L40 47" stroke="#34D399" strokeWidth="2.2" />
            <path d="M51 15 L44 47" stroke="#10B981" strokeWidth="2.2" />
            <ellipse cx="40" cy="14" rx="15" ry="3" fill="#F8FAFC" stroke="#10B981" strokeWidth="0.9" />
            <rect x="34" y="48" width="12" height="7" fill={`url(#${uid}-silverDark)`} />
            <path d="M25 55 L55 55 L58 71 L22 71 Z" fill="#064E3B" stroke="#10B981" strokeWidth="0.9" />
          </g>
        );

      case 'sudamerica':
      case 'copa_conmebol':
        // South America: classic silver/gold globe trophy on dark wood plinth
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#F59E0B" opacity="0.14" />
            <circle cx="40" cy="24" r="13" fill={`url(#${uid}-silver)`} stroke="#94A3B8" strokeWidth="0.9" />
            <ellipse cx="40" cy="24" rx="13" ry="4.5" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="1.8" />
            <circle cx="40" cy="9" r="3" fill={`url(#${uid}-gold)`} />
            <path d="M34 37 L46 37 L49 52 L31 52 Z" fill={`url(#${uid}-gold)`} />
            <path d="M24 52 L56 52 L58 72 L22 72 Z" fill="#291A0D" stroke="#F59E0B" strokeWidth="0.9" />
            <rect x="29" y="56" width="22" height="11" rx="1" fill={`url(#${uid}-silver)`} />
          </g>
        );

      case 'mls':
      case 'leagues_cup':
        // North America: modern faceted silver & magenta star trophy
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#EC4899" opacity="0.14" />
            <path d="M24 14 L56 14 L48 52 L32 52 Z" fill={`url(#${uid}-silver)`} stroke="#94A3B8" strokeWidth="0.8" />
            <polygon points="40,22 42.5,28 49,28 44,32 45.8,38 40,34.5 34.2,38 36,32 31,28 37.5,28" fill="#EC4899" />
            <path d="M26 52 L54 52 L57 71 L23 71 Z" fill="#1E293B" stroke="#EC4899" strokeWidth="0.9" />
          </g>
        );

      case 'saudi':
      case 'kings_cup':
        // Saudi & Asia: golden royal shield chalice with teal enamel
        return (
          <g>
            <circle cx="40" cy="40" r="34" fill="#14B8A6" opacity="0.14" />
            <path d="M26 14 L54 14 L49 46 C47 51, 44 53, 40 53 C36 53, 33 51, 31 46 Z" fill={`url(#${uid}-gold)`} stroke="#B45309" strokeWidth="0.8" />
            <rect x="28" y="21" width="24" height="4" fill="#14B8A6" />
            <rect x="35" y="53" width="10" height="7" fill={`url(#${uid}-gold)`} />
            <path d="M25 60 L55 60 L58 72 L22 72 Z" fill="#0F172A" stroke="#14B8A6" strokeWidth="0.9" />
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
      aria-label={TROPHY_META[trophyId].title}
    >
      <defs>
        <linearGradient id={`${uid}-silver`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="40%" stopColor="#CBD5E1" />
          <stop offset="75%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={`${uid}-silverDark`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="42%" stopColor="#F59E0B" />
          <stop offset="80%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>
        <linearGradient id={`${uid}-lapis`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="60%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      {renderTrophyArtwork()}
    </svg>
  );
};
