import {
  CareerState,
  ChampionsLeagueState,
  Club,
  ClubStandings,
  CompetitionKind,
  EuropeanCompetitionId,
  Fixture,
  League,
  NationalCupState,
  Player,
} from '../types/football';
import { buildClubAndPlayers, RawClubDef } from './playerBuilder';
import { SPAIN_ENGLAND_CLUBS } from './rostersSpainEngland';
import { EUROPE_CLUBS } from './rostersEurope';
import { EXPANSION_CLUBS_26_27 } from './rostersExpansion26_27';
import { WORLD_CLUBS, WORLD_LEAGUES } from './rostersWorld';

export const EURO_LEAGUES: League[] = [
  {
    id: 'laliga',
    name: 'LaLiga EA Sports',
    country: 'España',
    code: 'ESP',
    color: '#EF4444',
    championsSpots: 5,
    europaSpots: 2,
    relegationSpots: 3,
  },
  {
    id: 'premier',
    name: 'Premier League',
    country: 'Inglaterra',
    code: 'ENG',
    color: '#A855F7',
    championsSpots: 5,
    europaSpots: 2,
    relegationSpots: 3,
  },
  {
    id: 'seriea',
    name: 'Serie A Enilive',
    country: 'Italia',
    code: 'ITA',
    color: '#3B82F6',
    championsSpots: 4,
    europaSpots: 2,
    relegationSpots: 3,
  },
  {
    id: 'bundesliga',
    name: 'Bundesliga',
    country: 'Alemania',
    code: 'GER',
    color: '#DC2626',
    championsSpots: 4,
    europaSpots: 2,
    relegationSpots: 2,
  },
  {
    id: 'ligue1',
    name: 'Ligue 1 McDonald’s',
    country: 'Francia',
    code: 'FRA',
    color: '#0EA5E9',
    championsSpots: 3,
    europaSpots: 2,
    relegationSpots: 2,
  },
];

export const LEAGUES: League[] = [...EURO_LEAGUES, ...WORLD_LEAGUES];

export const ALL_RAW_CLUBS: RawClubDef[] = [
  ...SPAIN_ENGLAND_CLUBS,
  ...EUROPE_CLUBS,
  ...EXPANSION_CLUBS_26_27,
  ...WORLD_CLUBS,
];

export const UCL_PARTICIPANTS_26_27: string[] = [
  'rma', 'fcb', 'bet', 'atm', 'vil', // LaLiga (5)
  'liv', 'ars', 'mci', 'avl', 'mun', // Premier League (5)
  'como', 'int', 'rom', 'nap',       // Serie A (4)
  'bvb', 'bay', 'vfb', 'rbl',        // Bundesliga (4)
  'psg', 'len', 'lil',               // Ligue 1 (3)
  'por', 'scp', 'fey', 'psv', 'aek', 'fen', 'gal', 'shk', 'bru', 'las', 'sla', 'bod', 'vik', 'slo', 'sab', // Europa UCL (15)
];

export const UEL_PARTICIPANTS_26_27: string[] = [
  'che', 'tot', 'new', 'bha',        // Premier (4)
  'ath', 'rso', 'sev', 'cel',        // LaLiga (4)
  'acm', 'juv', 'ata', 'laz', 'fio', 'bol', // Serie A (6)
  'b04', 'sge', 'scf', 'tsg',        // Bundesliga (4)
  'om', 'mon', 'lyo', 'nic', 'ren',  // Ligue 1 (5)
  'ben',                             // Portugal (1)
  'ajx', 'clt', 'ran', 'oly', 'paok', 'bra', 'dzg', 'spa', 'and', 'rbs', 'fer', 'pao', // Europa UEL (12)
];

export const UECL_PARTICIPANTS_26_27: string[] = [
  'val', 'osa', 'get', 'ray', 'mal', // LaLiga (5)
  'nfo', 'cry', 'bou', 'bre', 'eve', 'ful', // Premier (6)
  'tor', 'udi', 'gen', 'par',        // Serie A (4)
  'svw', 'bmg', 'fcu', 'm05',        // Bundesliga (4)
  'str', 'tou', 'brest', 'pfc',      // Ligue 1 (4)
  'leg', 'az', 'twt', 'fck', 'mid', 'mff', 'yb', 'bas', 'stu', 'gnk', 'plz', 'fcsb', 'rsb', // Europa UECL (13)
];

export const EURO_COMPETITION_META: Record<
  EuropeanCompetitionId,
  { id: EuropeanCompetitionId; name: string; shortName: string }
> = {
  ucl: { id: 'ucl', name: 'UEFA Champions League', shortName: 'Champions League' },
  uel: { id: 'uel', name: 'UEFA Europa League', shortName: 'Europa League' },
  uecl: { id: 'uecl', name: 'UEFA Conference League', shortName: 'Conference League' },
};

function generateDoubleRoundRobin(leagueId: string, clubIds: string[], userClubId?: string): Fixture[] {
  const n = clubIds.length;
  const teams = [...clubIds];
  // Prioritize placing user's club at pivot index 0 for strictly alternating Local/Visitante
  if (userClubId && teams.includes(userClubId)) {
    const idx = teams.indexOf(userClubId);
    teams.splice(idx, 1);
    teams.unshift(userClubId);
  }
  if (n % 2 !== 0) teams.push('BYE');
  const count = teams.length;
  const rounds = count - 1;
  const half = count / 2;
  const firstHalfRounds: Fixture[][] = [];

  for (let round = 0; round < rounds; round++) {
    const matchday = round + 1;
    const roundMatches: Fixture[] = [];
    for (let i = 0; i < half; i++) {
      const t1 = teams[i];
      const t2 = teams[count - 1 - i];
      if (t1 === 'BYE' || t2 === 'BYE') continue;

      const swap = (round + i) % 2 === 1;
      const home = swap ? t2 : t1;
      const away = swap ? t1 : t2;

      roundMatches.push({
        id: `${leagueId}_md${matchday}_${home}_${away}`,
        leagueId,
        competition: 'league',
        matchday,
        homeClubId: home,
        awayClubId: away,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    }
    firstHalfRounds.push(roundMatches);

    const last = teams.pop()!;
    teams.splice(1, 0, last);
  }

  // Second half (vueltas): invert home/away so that teams strictly alternate Home/Away across all 38 matchdays
  const secondHalfFixtures: Fixture[] = [];
  for (let round = 0; round < rounds; round++) {
    const matchday = round + 1 + rounds;
    firstHalfRounds[round].forEach((f) => {
      secondHalfFixtures.push({
        id: `${leagueId}_md${matchday}_${f.awayClubId}_${f.homeClubId}`,
        leagueId,
        competition: 'league',
        matchday,
        homeClubId: f.awayClubId,
        awayClubId: f.homeClubId,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    });
  }

  return [...firstHalfRounds.flat(), ...secondHalfFixtures];
}

export function generateEuroLeaguePhase(
  competitionId: EuropeanCompetitionId,
  name: string,
  participants: string[],
  userClubId?: string
): ChampionsLeagueState {
  const teams = [...participants];
  if (userClubId && teams.includes(userClubId)) {
    const idx = teams.indexOf(userClubId);
    teams.splice(idx, 1);
    teams.unshift(userClubId);
  } else {
    for (let i = teams.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [teams[i], teams[j]] = [teams[j], teams[i]];
    }
  }

  const count = teams.length; // 36
  const half = count / 2;     // 18
  const fixtures: Fixture[] = [];
  const homeCounts: Record<string, number> = {};
  participants.forEach((cid) => {
    homeCounts[cid] = 0;
  });

  // First 8 rounds of a 36-team circle rotation guarantee 8 distinct opponents per club
  for (let round = 0; round < 8; round++) {
    const matchday = round + 1;
    for (let i = 0; i < half; i++) {
      const t1 = teams[i];
      const t2 = teams[count - 1 - i];
      const hc1 = homeCounts[t1] ?? 0;
      const hc2 = homeCounts[t2] ?? 0;
      const t1IsHome = hc1 < hc2 ? true : hc2 < hc1 ? false : (round + i) % 2 === 0;
      const home = t1IsHome ? t1 : t2;
      const away = t1IsHome ? t2 : t1;
      homeCounts[home] = (homeCounts[home] ?? 0) + 1;

      fixtures.push({
        id: `${competitionId}_md${matchday}_${home}_${away}`,
        leagueId: competitionId,
        competition: competitionId,
        uclRoundName: `Fase de Liga · J${matchday}`,
        matchday,
        homeClubId: home,
        awayClubId: away,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    }
    const last = teams.pop()!;
    teams.splice(1, 0, last);
  }

  const standings: Record<string, ClubStandings> = {};
  participants.forEach((cid) => {
    standings[cid] = {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
      form: [],
    };
  });

  return {
    competitionId,
    name,
    phase: 'league',
    participants: [...participants],
    currentUclMatchday: 1,
    standings,
    leagueFixtures: fixtures,
    knockoutRounds: [],
  };
}

const CUP_DEFINITIONS: Record<string, { id: string; name: string; country: string }> = {
  laliga: { id: 'copa_rey', name: 'Copa del Rey', country: 'España' },
  premier: { id: 'fa_cup', name: 'Emirates FA Cup', country: 'Inglaterra' },
  seriea: { id: 'coppa_italia', name: 'Coppa Italia', country: 'Italia' },
  bundesliga: { id: 'dfb_pokal', name: 'DFB-Pokal', country: 'Alemania' },
  ligue1: { id: 'coupe_france', name: 'Coupe de France', country: 'Francia' },
  sudamerica: { id: 'copa_conmebol', name: 'Copa Sudamericana', country: 'Sudamérica' },
  mls: { id: 'leagues_cup', name: 'Copa Norteamérica', country: 'Norteamérica' },
  saudi: { id: 'kings_cup', name: 'King’s Cup & Asia', country: 'Arabia / Asia' },
};

export function createNationalCups(clubs: Record<string, Club>): Record<string, NationalCupState> {
  const cups: Record<string, NationalCupState> = {};

  for (const league of LEAGUES) {
    const def = CUP_DEFINITIONS[league.id];
    if (!def) continue;
    const leagueClubs = Object.values(clubs)
      .filter((c) => c.leagueId === league.id)
      .sort((a, b) => b.reputation - a.reputation);

    const total = leagueClubs.length;
    if (total < 2) continue;

    let roundName = 'Ronda Previa';
    let byeClubIds: string[] = [];
    let matchClubs: string[] = [];

    if (total === 8) {
      roundName = 'Cuartos de Final';
      matchClubs = leagueClubs.map((c) => c.id);
    } else if (total === 16) {
      roundName = 'Octavos de Final';
      matchClubs = leagueClubs.map((c) => c.id);
    } else if (total > 16) {
      roundName = 'Ronda Previa';
      const prelimMatchCount = total - 16;
      const prelimTeamCount = prelimMatchCount * 2;
      byeClubIds = leagueClubs.slice(0, total - prelimTeamCount).map((c) => c.id);
      matchClubs = leagueClubs.slice(total - prelimTeamCount).map((c) => c.id);
    } else {
      const targetBracket = total > 8 ? 8 : 4;
      roundName = targetBracket === 8 ? 'Ronda Clasificatoria' : 'Cuartos de Final';
      const prelimMatchCount = Math.max(1, total - targetBracket);
      const prelimTeamCount = prelimMatchCount * 2;
      byeClubIds = leagueClubs.slice(0, total - prelimTeamCount).map((c) => c.id);
      matchClubs = leagueClubs.slice(total - prelimTeamCount).map((c) => c.id);
    }

    for (let i = matchClubs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [matchClubs[i], matchClubs[j]] = [matchClubs[j], matchClubs[i]];
    }

    const fixtures: Fixture[] = [];
    for (let i = 0; i < matchClubs.length; i += 2) {
      const home = matchClubs[i];
      const away = matchClubs[i + 1];
      if (!home || !away) continue;
      fixtures.push({
        id: `${def.id}_r0_${i / 2 + 1}`,
        leagueId: league.id,
        competition: 'cup',
        cupId: def.id,
        cupRoundName: roundName,
        matchday: 1,
        homeClubId: home,
        awayClubId: away,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    }

    cups[league.id] = {
      id: def.id,
      name: def.name,
      leagueId: league.id,
      country: def.country,
      phase: 'active',
      currentRoundIndex: 0,
      rounds: [
        {
          roundIndex: 0,
          roundName,
          fixtures,
          byeClubIds,
        },
      ],
    };
  }

  return cups;
}

export function createInitialCareer(userClubId: string, managerName = 'Entrenador'): CareerState {
  const clubs: Record<string, Club> = {};
  const players: Record<string, Player> = {};

  for (const def of ALL_RAW_CLUBS) {
    const { club, players: clubPlayers } = buildClubAndPlayers(def);
    clubs[club.id] = club;
    for (const p of clubPlayers) {
      players[p.id] = p;
    }
  }

  const fixtures: Fixture[] = [];
  for (const league of LEAGUES) {
    const leagueClubIds = Object.values(clubs)
      .filter((c) => c.leagueId === league.id)
      .map((c) => c.id);
    fixtures.push(...generateDoubleRoundRobin(league.id, leagueClubIds, userClubId));
  }

  const userClub = clubs[userClubId] ?? clubs['rma'];
  const userLeagueClubCount = Object.values(clubs).filter((c) => c.leagueId === userClub.leagueId).length;
  const totalMatchdays = Math.max(10, (userLeagueClubCount - 1) * 2);
  const cleanManagerName = managerName.trim() || 'Entrenador';

  const euroTag = UCL_PARTICIPANTS_26_27.includes(userClub.id)
    ? 'UEFA Champions League'
    : UEL_PARTICIPANTS_26_27.includes(userClub.id)
    ? 'UEFA Europa League'
    : UECL_PARTICIPANTS_26_27.includes(userClub.id)
    ? 'UEFA Conference League'
    : 'competiciones oficiales';

  return {
    userClubId: userClub.id,
    activeLeagueId: userClub.leagueId,
    managerName: cleanManagerName,
    managerProfile: {
      name: cleanManagerName,
      matchesManaged: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      clubsManaged: [userClub.id],
      trophiesWon: [],
      unlockedAchievements: [],
      transfersSigned: 0,
    },
    managerOffers: [],
    season: 1,
    seasonLabel: '2026/27',
    currentMatchday: 1,
    totalMatchdays,
    leagues: LEAGUES,
    clubs,
    players,
    fixtures,
    ucl: generateEuroLeaguePhase('ucl', EURO_COMPETITION_META.ucl.name, UCL_PARTICIPANTS_26_27, userClubId),
    uel: generateEuroLeaguePhase('uel', EURO_COMPETITION_META.uel.name, UEL_PARTICIPANTS_26_27, userClubId),
    uecl: generateEuroLeaguePhase('uecl', EURO_COMPETITION_META.uecl.name, UECL_PARTICIPANTS_26_27, userClubId),
    cups: createNationalCups(clubs),
    trophyCabinet: [],
    awardHistory: [],
    pendingBallonDor: null,
    incomingOffers: [],
    unreadNewsCount: 1,
    trainingFocus: 'equilibrado',
    trainedThisWeek: false,
    news: [
      {
        id: 'welcome_news',
        matchday: 1,
        title: `${cleanManagerName} toma las riendas de ${userClub.name}`,
        summary: `Temporada 2026/27 en el ${userClub.stadium}. Prepara tu táctica para Liga, Copa Nacional y ${euroTag}.`,
        type: 'league',
      },
    ],
    liveMatch: null,
  };
}

export function getClubOverall(club: Club, players: Record<string, Player>): number {
  const lineupPlayers = club.tactics.lineup
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p));
  if (lineupPlayers.length === 0) return club.reputation;
  const sum = lineupPlayers.reduce((acc, p) => acc + p.overall, 0);
  return Math.round(sum / lineupPlayers.length);
}

export function getUserActiveEuroCompetition(career: CareerState): EuropeanCompetitionId {
  if (career.ucl?.participants?.includes(career.userClubId)) return 'ucl';
  if (career.uel?.participants?.includes(career.userClubId)) return 'uel';
  if (career.uecl?.participants?.includes(career.userClubId)) return 'uecl';
  return 'ucl';
}

export function getNextFixtureForComp(
  comp: ChampionsLeagueState | undefined,
  clubId: string
): Fixture | null {
  if (!comp) return null;
  if (comp.phase === 'league') {
    return (
      comp.leagueFixtures.find(
        (f) =>
          f.matchday === comp.currentUclMatchday &&
          !f.played &&
          (f.homeClubId === clubId || f.awayClubId === clubId)
      ) ?? null
    );
  }
  if (comp.phase === 'knockout') {
    const curr = comp.knockoutRounds[comp.knockoutRounds.length - 1];
    return (
      curr?.fixtures.find(
        (f) =>
          !f.played &&
          (!curr.isTwoLegged || f.leg === curr.currentLeg) &&
          (f.homeClubId === clubId || f.awayClubId === clubId)
      ) ?? null
    );
  }
  return null;
}

export function getEuroLeagueMdSlots(totalMatchdays: number): number[] {
  return [3, 6, 9, 12, 15, 18, 21, 24].map((x) =>
    Math.max(1, Math.round((x * totalMatchdays) / 38))
  );
}

export function getCupRoundSlots(totalMatchdays: number): number[] {
  return [7, 14, 21, 28, 35].map((x) =>
    Math.max(1, Math.round((x * totalMatchdays) / 38))
  );
}

export function getEuroKnockoutSlots(totalMatchdays: number): number[] {
  return [25, 26, 28, 29, 31, 32, 34, 35, 37].map((x) =>
    Math.max(2, Math.round((x * totalMatchdays) / 38))
  );
}

export interface ScheduledNextMatch {
  kind: CompetitionKind;
  fixture: Fixture;
  label: string;
  euroKey?: EuropeanCompetitionId;
}

export function getScheduledNextMatch(career: CareerState): ScheduledNextMatch | null {
  const { userClubId, activeLeagueId, currentMatchday, totalMatchdays } = career;
  const league = career.leagues.find((l) => l.id === activeLeagueId);

  const euroKey = getUserActiveEuroCompetition(career);
  const euroComp =
    euroKey === 'ucl' ? career.ucl : euroKey === 'uel' ? career.uel : career.uecl;
  const euroName = EURO_COMPETITION_META[euroKey].name;
  const nextEuroFixture = getNextFixtureForComp(euroComp, userClubId);

  const cup = career.cups?.[activeLeagueId];
  const currCupRound = cup && cup.phase === 'active' ? cup.rounds[cup.rounds.length - 1] : undefined;
  const nextCupFixture =
    currCupRound?.fixtures.find(
      (f) => !f.played && (f.homeClubId === userClubId || f.awayClubId === userClubId)
    ) ?? null;

  const nextLeagueFixture =
    career.fixtures.find(
      (f) =>
        f.leagueId === activeLeagueId &&
        f.matchday === currentMatchday &&
        !f.played &&
        (f.homeClubId === userClubId || f.awayClubId === userClubId)
    ) ?? null;

  // 1. Check scheduled European League Phase slot
  if (euroComp && euroComp.phase === 'league' && nextEuroFixture) {
    const slots = getEuroLeagueMdSlots(totalMatchdays);
    const threshold = slots[Math.min(slots.length - 1, Math.max(0, euroComp.currentUclMatchday - 1))];
    if (currentMatchday > threshold) {
      return {
        kind: euroKey,
        euroKey,
        fixture: nextEuroFixture,
        label: `${euroName} · ${nextEuroFixture.uclRoundName ?? `J${euroComp.currentUclMatchday}`}`,
      };
    }
  }

  // 2. Check scheduled National Cup round slot
  if (cup && cup.phase === 'active' && nextCupFixture && currCupRound) {
    const cupSlots = getCupRoundSlots(totalMatchdays);
    const threshold = cupSlots[Math.min(cupSlots.length - 1, Math.max(0, currCupRound.roundIndex))];
    if (currentMatchday > threshold) {
      return {
        kind: 'cup',
        fixture: nextCupFixture,
        label: `${cup.name} · ${currCupRound.roundName}`,
      };
    }
  }

  // 3. Check scheduled European Knockout slot
  if (euroComp && euroComp.phase === 'knockout' && nextEuroFixture) {
    const koRound = euroComp.knockoutRounds[euroComp.knockoutRounds.length - 1];
    if (koRound) {
      const koSlots = getEuroKnockoutSlots(totalMatchdays);
      const idx = Math.min(koSlots.length - 1, koRound.roundIndex * 2 + ((koRound.currentLeg ?? 1) - 1));
      if (currentMatchday > koSlots[idx]) {
        return {
          kind: euroKey,
          euroKey,
          fixture: nextEuroFixture,
          label: `${euroName} · ${nextEuroFixture.uclRoundName ?? koRound.roundName}`,
        };
      }
    }
  }

  // 4. Regular League matchday
  if (nextLeagueFixture) {
    return {
      kind: 'league',
      fixture: nextLeagueFixture,
      label: `${league?.name ?? 'Liga'} · Jornada ${currentMatchday}`,
    };
  }

  // 5. End-of-season fallback: finish any pending European or Cup match after J38
  if (nextEuroFixture) {
    return {
      kind: euroKey,
      euroKey,
      fixture: nextEuroFixture,
      label: `${euroName} · ${nextEuroFixture.uclRoundName ?? `J${euroComp?.currentUclMatchday ?? 1}`}`,
    };
  }

  if (nextCupFixture && cup) {
    return {
      kind: 'cup',
      fixture: nextCupFixture,
      label: `${cup.name} · ${nextCupFixture.cupRoundName ?? 'Eliminatoria'}`,
    };
  }

  return null;
}
