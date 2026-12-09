export type Position = 'POR' | 'DFC' | 'LD' | 'LI' | 'MCD' | 'MC' | 'MCO' | 'ED' | 'EI' | 'DC';

export type RoleGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface PlayerAttributes {
  ritmo: number;   // Pace
  tiro: number;    // Shooting / Reflexes (GK)
  pase: number;    // Passing / Kicking (GK)
  regate: number;  // Dribbling / Handling (GK)
  defensa: number; // Defending / Positioning (GK)
  fisico: number;  // Physicality / Diving (GK)
}

export interface PlayerSeasonStats {
  played: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  ratingSum: number;
}

export interface PlayerCustomVisual {
  skinIndex: number; // 0..6
  hairStyle:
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
  hairColor: string;
  facialHair: 'none' | 'stubble' | 'goatee' | 'full_beard';
}

export interface Player {
  id: string;
  name: string;
  shortName: string;
  nationality: string;
  age: number;
  position: Position;
  secondaryPositions: Position[];
  shirtNumber: number;
  foot: 'D' | 'I' | 'A';
  overall: number;
  potential: number;
  attributes: PlayerAttributes;
  stamina: number; // 0-100
  morale: number;  // 0-100
  form: number;    // 0-100
  marketValue: number; // in millions EUR
  wage: number;        // in thousands EUR per week
  clubId: string;
  seasonStats: PlayerSeasonStats;
  awardsWon?: AwardRecord[];
  customVisual?: PlayerCustomVisual;
  isCustom?: boolean;
  retiringAtSeasonEnd?: boolean;
  announcedRetirement?: boolean;
}

export type FormationId = '4-3-3' | '4-2-3-1' | '4-4-2' | '3-5-2' | '5-3-2' | '4-1-4-1';

export type TacticalStyle = 'posesion' | 'contraataque' | 'presion_alta' | 'bandas' | 'directo';

export type Mentality = 'ultradefensiva' | 'defensiva' | 'equilibrada' | 'ofensiva' | 'ultraofensiva';

export type LineHeight = 'baja' | 'media' | 'alta';

export type PressingIntensity = 'conservadora' | 'equilibrada' | 'alta' | 'extrema';

export type WidthSetting = 'estrecha' | 'equilibrada' | 'ancha';

export type TempoSetting = 'lento' | 'equilibrado' | 'rapido';

export type PlayerInstruction = 'equilibrado' | 'subir_ataque' | 'quedarse_atras' | 'libertad' | 'marcar_fuerte';

export interface TacticsConfig {
  formation: FormationId;
  style: TacticalStyle;
  mentality: Mentality;
  lineHeight: LineHeight;
  pressing: PressingIntensity;
  width: WidthSetting;
  tempo: TempoSetting;
  lineup: string[]; // 11 player IDs ordered by formation slots
  bench: string[];  // all non-starting squad player IDs
  instructions: Record<string, PlayerInstruction>;
  captainId: string;
  penaltyTakerId: string;
  freeKickTakerId: string;
  cornerTakerId: string;
}

export type CrestPattern = 'stripes' | 'hoops' | 'halves' | 'sash' | 'solid' | 'quarters';

export interface ClubStandings {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  form: ('G' | 'E' | 'P')[];
}

export interface Club {
  id: string;
  name: string;
  shortCode: string;
  leagueId: string;
  stadium: string;
  capacity: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  crestPattern: CrestPattern;
  budget: number; // transfer budget in millions EUR
  reputation: number; // 1-100
  tactics: TacticsConfig;
  standings: ClubStandings;
}

export interface League {
  id: string;
  name: string;
  country: string;
  code: string;
  color: string;
  championsSpots: number;
  europaSpots: number;
  relegationSpots: number;
}

export type MatchEventType = 'goal' | 'yellow' | 'red' | 'sub' | 'save' | 'post' | 'offside' | 'penalty' | 'var';

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  teamSide: 'home' | 'away';
  playerId: string;
  playerName: string;
  assistPlayerId?: string;
  assistPlayerName?: string;
  description: string;
}

export interface MatchTeamStats {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  xg: number;
  passesCompleted: number;
  passesAttempted: number;
  corners: number;
  tackles: number;
  fouls: number;
  offsides?: number;
}

export interface MatchStats {
  home: MatchTeamStats;
  away: MatchTeamStats;
  playerRatings: Record<string, number>;
}

export type CompetitionKind = 'league' | 'ucl' | 'uel' | 'uecl' | 'cup';
export type EuropeanCompetitionId = 'ucl' | 'uel' | 'uecl';

export interface Fixture {
  id: string;
  leagueId: string;
  competition?: CompetitionKind;
  uclRoundName?: string;
  cupId?: string;
  cupRoundName?: string;
  tieId?: string;
  leg?: 1 | 2;
  penaltiesHome?: number;
  penaltiesAway?: number;
  matchday: number;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  stats?: MatchStats;
}

export interface ChampionsKnockoutTie {
  tieId: string;
  homeClubId: string; // Higher seed (hosts Leg 2!)
  awayClubId: string; // Lower seed (hosts Leg 1!)
  leg1FixtureId: string;
  leg2FixtureId?: string; // Undefined for Final (single match)
  winnerClubId?: string;
  penaltiesWinner?: string;
  penaltiesScore?: string; // e.g. "5-4"
}

export interface ChampionsKnockoutRound {
  roundIndex: number; // 0: Play-offs, 1: Octavos, 2: Cuartos, 3: Semifinales, 4: Final
  roundName: string;
  isTwoLegged: boolean;
  currentLeg: 1 | 2;
  ties: ChampionsKnockoutTie[];
  fixtures: Fixture[];
}

export interface ChampionsLeagueState {
  competitionId?: EuropeanCompetitionId;
  name?: string;
  phase: 'league' | 'knockout' | 'finished';
  participants: string[];
  currentUclMatchday: number; // 1..8 during league phase
  standings: Record<string, ClubStandings>;
  leagueFixtures: Fixture[];
  knockoutRounds: ChampionsKnockoutRound[];
  championClubId?: string;
}

export interface CupRound {
  roundIndex: number;
  roundName: string;
  fixtures: Fixture[];
  byeClubIds?: string[];
}

export interface NationalCupState {
  id: string;
  name: string;
  leagueId: string;
  country: string;
  phase: 'active' | 'finished';
  currentRoundIndex: number;
  rounds: CupRound[];
  championClubId?: string;
}

export interface TrophyRecord {
  id: string;
  trophyId: string;
  title: string;
  season: string;
  clubId: string;
}

export interface ManagerTrophyRecord {
  id: string;
  trophyId: string;
  title: string;
  season: string;
  clubId: string;
  clubName: string;
}

export interface ManagerProfile {
  name: string;
  matchesManaged: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  clubsManaged: string[];
  trophiesWon: ManagerTrophyRecord[];
  unlockedAchievements: string[];
  transfersSigned: number;
}

export interface ManagerOffer {
  id: string;
  clubId: string;
  leagueId: string;
  clubName: string;
  reputation: number;
  budget: number;
  reason: string;
  matchdayCreated: number;
  expiresMatchday: number;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

export type AwardId = 'ballon_dor' | 'golden_boot' | 'playmaker' | 'yashin' | 'ucl_mvp';

export interface AwardRecord {
  id: string;
  awardId: AwardId;
  title: string;
  season: string;
  playerId: string;
  playerName: string;
  clubId: string;
  statLabel: string;
}

export interface TransferOffer {
  id: string;
  playerId: string;
  fromClubId: string;
  offerAmount: number;
  matchdayCreated: number;
  expiresMatchday: number;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

export interface PendingBallonDor {
  season: number;
  seasonLabel: string;
  candidates: {
    playerId: string;
    playerName: string;
    clubId: string;
    goals: number;
    assists: number;
    cleanSheets: number;
    played: number;
    avgRating: number;
    statLabel: string;
    score: number;
  }[];
}

export type TrainingFocus = 'equilibrado' | 'ataque' | 'defensa' | 'posesion' | 'fisico' | 'recuperacion';

export interface NewsItem {
  id: string;
  matchday: number;
  title: string;
  summary: string;
  type: 'match' | 'transfer' | 'training' | 'league' | 'ucl' | 'cup' | 'award' | 'manager' | 'retirement' | 'interview';
}

export interface LiveMatchSnapshot {
  fixtureId: string;
  simState: unknown;
  savedAt: number;
}

export interface CareerState {
  userClubId: string;
  activeLeagueId: string;
  managerName: string;
  managerProfile?: ManagerProfile;
  managerOffers?: ManagerOffer[];
  season: number;
  seasonLabel: string;
  currentMatchday: number;
  totalMatchdays: number;
  leagues: League[];
  clubs: Record<string, Club>;
  players: Record<string, Player>;
  fixtures: Fixture[];
  ucl: ChampionsLeagueState;
  uel?: ChampionsLeagueState;
  uecl?: ChampionsLeagueState;
  cups?: Record<string, NationalCupState>;
  trophyCabinet?: TrophyRecord[];
  awardHistory?: AwardRecord[];
  pendingBallonDor?: PendingBallonDor | null;
  incomingOffers?: TransferOffer[];
  unreadNewsCount?: number;
  trainingFocus: TrainingFocus;
  trainedThisWeek: boolean;
  difficulty?: 'facil' | 'normal' | 'dificil' | 'leyenda';
  news: NewsItem[];
  liveMatch?: LiveMatchSnapshot | null;
}

export interface SimulationRoundSummary {
  competition: CompetitionKind;
  competitionTitle: string;
  roundLabel: string;
  userFixture: Fixture | null;
  notableFixtures: Fixture[];
  headline: string;
  summary: string;
}
