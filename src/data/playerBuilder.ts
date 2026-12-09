import { Club, CrestPattern, FormationId, Player, Position, TacticalStyle, TacticsConfig } from '../types/football';
import { FORMATIONS, getPositionFitScore } from './formations';

export type RawPlayerTuple = [
  name: string,
  nationality: string,
  age: number,
  position: Position,
  shirtNumber: number,
  overall: number,
  ritmo: number,
  tiro: number,
  pase: number,
  regate: number,
  defensa: number,
  fisico: number,
  foot?: 'D' | 'I' | 'A',
  secondaryPositions?: Position[]
];

export interface RawClubDef {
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
  budget: number;
  reputation: number;
  formation: FormationId;
  style: TacticalStyle;
  roster: RawPlayerTuple[];
}

function getShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  // Handle Brazilian/mononym or compound names gracefully
  if (fullName.includes('Jr.')) return `${parts[0]} Jr.`;
  if (parts[0].length <= 3 && parts.length >= 2) return parts.slice(0, 2).join(' ');
  return parts[parts.length - 1];
}

function computeMarketValue(overall: number, age: number): number {
  const base = Math.pow(Math.max(1, overall - 62), 1.72) * 0.19;
  const ageFactor = age <= 23 ? 1.28 : age <= 27 ? 1.12 : age <= 30 ? 0.85 : age <= 33 ? 0.52 : 0.25;
  return Math.max(1.5, Math.round(base * ageFactor * 10) / 10);
}

export function buildClubAndPlayers(def: RawClubDef): { club: Club; players: Player[] } {
  const players: Player[] = def.roster.map((tuple, idx) => {
    const [
      name,
      nationality,
      age,
      position,
      shirtNumber,
      overall,
      ritmo,
      tiro,
      pase,
      regate,
      defensa,
      fisico,
      foot = 'D',
      secondaryPositions = [],
    ] = tuple;

    const potential = age <= 22 ? Math.min(95, overall + 6) : age <= 26 ? Math.min(94, overall + 2) : overall;
    const marketValue = computeMarketValue(overall, age);
    const wage = Math.round(Math.max(18, overall * overall * 0.032 - 110));

    return {
      id: `${def.id}_p${idx + 1}`,
      name,
      shortName: getShortName(name),
      nationality,
      age,
      position,
      secondaryPositions,
      shirtNumber,
      foot,
      overall,
      potential,
      attributes: {
        ritmo,
        tiro,
        pase,
        regate,
        defensa,
        fisico,
      },
      stamina: 98,
      morale: 84,
      form: 78,
      marketValue,
      wage,
      clubId: def.id,
      seasonStats: {
        played: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        yellowCards: 0,
        redCards: 0,
        ratingSum: 0,
      },
    };
  });

  const tactics = autoSelectTactics(players, def.formation, def.style);

  const club: Club = {
    id: def.id,
    name: def.name,
    shortCode: def.shortCode,
    leagueId: def.leagueId,
    stadium: def.stadium,
    capacity: def.capacity,
    primaryColor: def.primaryColor,
    secondaryColor: def.secondaryColor,
    accentColor: def.accentColor,
    crestPattern: def.crestPattern,
    budget: def.budget,
    reputation: def.reputation,
    tactics,
    standings: {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
      form: [],
    },
  };

  return { club, players };
}

export function autoSelectTactics(
  clubPlayers: Player[],
  formation: FormationId,
  style: TacticalStyle,
  prevTactics?: Partial<TacticsConfig>
): TacticsConfig {
  const slots = FORMATIONS[formation].slots;
  const available = [...clubPlayers];
  const lineup: string[] = new Array(11).fill('');
  const usedIds = new Set<string>();

  // First pass: assign best natural/fit player for each slot
  slots.forEach((slot, idx) => {
    let bestPlayer: Player | null = null;
    let bestScore = -1;
    for (const p of available) {
      if (usedIds.has(p.id)) continue;
      const fit = getPositionFitScore(p.position, p.secondaryPositions, slot);
      const effective = p.overall * fit + (p.stamina * 0.08);
      if (effective > bestScore) {
        bestScore = effective;
        bestPlayer = p;
      }
    }
    if (bestPlayer) {
      lineup[idx] = bestPlayer.id;
      usedIds.add(bestPlayer.id);
    }
  });

  const remaining = available
    .filter((p) => !usedIds.has(p.id))
    .sort((a, b) => b.overall - a.overall);
  const bench = remaining.map((p) => p.id);

  const starters = lineup
    .map((id) => clubPlayers.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));

  const captain = [...starters].sort((a, b) => (b.age * 0.4 + b.overall) - (a.age * 0.4 + a.overall))[0]?.id ?? lineup[0];
  const penalty = [...starters].sort((a, b) => b.attributes.tiro - a.attributes.tiro)[0]?.id ?? lineup[10];
  const freeKick = [...starters].sort((a, b) => (b.attributes.tiro + b.attributes.pase) - (a.attributes.tiro + a.attributes.pase))[0]?.id ?? lineup[10];
  const corner = [...starters].sort((a, b) => b.attributes.pase - a.attributes.pase)[0]?.id ?? lineup[7];

  return {
    formation,
    style,
    mentality: prevTactics?.mentality ?? 'equilibrada',
    lineHeight: prevTactics?.lineHeight ?? (style === 'presion_alta' || style === 'posesion' ? 'alta' : 'media'),
    pressing: prevTactics?.pressing ?? (style === 'presion_alta' ? 'alta' : style === 'contraataque' ? 'conservadora' : 'equilibrada'),
    width: prevTactics?.width ?? (style === 'bandas' ? 'ancha' : 'equilibrada'),
    tempo: prevTactics?.tempo ?? (style === 'contraataque' ? 'rapido' : 'equilibrado'),
    lineup,
    bench,
    instructions: prevTactics?.instructions ?? {},
    captainId: captain,
    penaltyTakerId: penalty,
    freeKickTakerId: freeKick,
    cornerTakerId: corner,
  };
}

export function syncFullBenchForClubs(
  clubs: Record<string, Club>,
  players: Record<string, Player>
): Record<string, Club> {
  const clubPlayersMap: Record<string, Player[]> = {};
  Object.values(players).forEach((p) => {
    if (!clubPlayersMap[p.clubId]) clubPlayersMap[p.clubId] = [];
    clubPlayersMap[p.clubId].push(p);
  });

  const nextClubs: Record<string, Club> = {};
  Object.entries(clubs).forEach(([cid, club]) => {
    const squad = clubPlayersMap[cid] ?? [];
    const squadIds = new Set(squad.map((p) => p.id));
    const lineupSet = new Set(club.tactics.lineup.filter((id) => squadIds.has(id)));
    const orderedExistingBench = club.tactics.bench.filter(
      (id) => squadIds.has(id) && !lineupSet.has(id)
    );
    const existingBenchSet = new Set(orderedExistingBench);
    const missingFromBench = squad
      .filter((p) => !lineupSet.has(p.id) && !existingBenchSet.has(p.id))
      .sort((a, b) => b.overall - a.overall)
      .map((p) => p.id);

    const fullBench = [...orderedExistingBench, ...missingFromBench];
    if (
      fullBench.length === club.tactics.bench.length &&
      fullBench.every((id, i) => club.tactics.bench[i] === id)
    ) {
      nextClubs[cid] = club;
    } else {
      nextClubs[cid] = {
        ...club,
        tactics: {
          ...club.tactics,
          bench: fullBench,
        },
      };
    }
  });
  return nextClubs;
}
