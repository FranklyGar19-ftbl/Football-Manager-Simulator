import {
  AwardId,
  AwardRecord,
  CareerState,
  Club,
  Fixture,
  ManagerOffer,
  PendingBallonDor,
  Player,
  TransferOffer,
} from '../types/football';

export interface CompPlayerStat {
  player: Player;
  goals: number;
  assists: number;
  matches: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  avgRating: number;
}

export function computeCompetitionPlayerStats(
  fixtures: Fixture[],
  players: Record<string, Player>,
  participantClubIds?: Set<string>
): CompPlayerStat[] {
  const map: Record<
    string,
    {
      goals: number;
      assists: number;
      matches: number;
      cleanSheets: number;
      yellowCards: number;
      redCards: number;
      ratingSum: number;
    }
  > = {};

  const ensure = (pid: string) => {
    if (!map[pid]) {
      map[pid] = {
        goals: 0,
        assists: 0,
        matches: 0,
        cleanSheets: 0,
        yellowCards: 0,
        redCards: 0,
        ratingSum: 0,
      };
    }
    return map[pid];
  };

  for (const fix of fixtures) {
    if (!fix.played) continue;

    for (const ev of fix.events ?? []) {
      if (ev.type === 'goal') {
        if (ev.playerId && players[ev.playerId]) {
          ensure(ev.playerId).goals += 1;
        }
        if (ev.assistPlayerId && players[ev.assistPlayerId]) {
          ensure(ev.assistPlayerId).assists += 1;
        }
      } else if (ev.type === 'yellow' && ev.playerId && players[ev.playerId]) {
        ensure(ev.playerId).yellowCards += 1;
      } else if (ev.type === 'red' && ev.playerId && players[ev.playerId]) {
        ensure(ev.playerId).redCards += 1;
      }
    }

    if (fix.stats?.playerRatings) {
      Object.entries(fix.stats.playerRatings).forEach(([pid, rating]) => {
        const p = players[pid];
        if (!p) return;
        const entry = ensure(pid);
        entry.matches += 1;
        entry.ratingSum += rating;
        if (p.position === 'POR') {
          const conceded = p.clubId === fix.homeClubId ? fix.awayGoals : fix.homeGoals;
          if (conceded === 0) entry.cleanSheets += 1;
        }
      });
    }
  }

  const candidateIds = new Set<string>(Object.keys(map));
  if (participantClubIds) {
    Object.values(players).forEach((p) => {
      if (participantClubIds.has(p.clubId)) {
        candidateIds.add(p.id);
      }
    });
  }

  const result: CompPlayerStat[] = [];
  candidateIds.forEach((pid) => {
    const p = players[pid];
    if (!p) return;
    const raw = map[pid];
    result.push({
      player: p,
      goals: raw?.goals ?? 0,
      assists: raw?.assists ?? 0,
      matches: raw?.matches ?? 0,
      cleanSheets: raw?.cleanSheets ?? 0,
      yellowCards: raw?.yellowCards ?? 0,
      redCards: raw?.redCards ?? 0,
      avgRating: raw && raw.matches > 0 ? raw.ratingSum / raw.matches : 0,
    });
  });

  return result;
}

export interface AwardCandidate {
  player: Player;
  score: number;
  statLabel: string;
  breakdown: string;
}

export interface IndividualAwardRace {
  awardId: AwardId;
  title: string;
  subtitle: string;
  criteria: string;
  candidates: AwardCandidate[];
}

export function computeIndividualAwardRaces(career: CareerState): IndividualAwardRace[] {
  const allPlayers = Object.values(career.players);
  const uclFixtures = [
    ...career.ucl.leagueFixtures,
    ...career.ucl.knockoutRounds.flatMap((r) => r.fixtures),
  ];
  const uclStatsList = computeCompetitionPlayerStats(
    uclFixtures,
    career.players,
    new Set(career.ucl.participants)
  );
  const uclStatsById = new Map<string, CompPlayerStat>();
  uclStatsList.forEach((s) => uclStatsById.set(s.player.id, s));

  const uclParticipantSet = new Set(career.ucl.participants);

  // 1. Balón de Oro: holistic blend of goals, assists, match rating, UCL impact & club points
  const ballonDorCandidates: AwardCandidate[] = allPlayers
    .map((p) => {
      const club = career.clubs[p.clubId];
      const uclStat = uclStatsById.get(p.id);
      const played = p.seasonStats.played;
      const avgRating = played > 0 ? p.seasonStats.ratingSum / played : 6.6;
      const uclImpact = (uclStat?.goals ?? 0) * 2.8 + (uclStat?.assists ?? 0) * 2.0;
      const gkBonus = p.position === 'POR' ? p.seasonStats.cleanSheets * 2.8 : 0;
      const clubBonus = (club?.standings.points ?? 0) * 0.45 + (career.ucl.championClubId === p.clubId ? 14 : 0);
      const score =
        p.seasonStats.goals * 3.2 +
        p.seasonStats.assists * 2.4 +
        gkBonus +
        uclImpact +
        (played > 0 ? (avgRating - 6.3) * 14 : 0) +
        clubBonus +
        p.overall * 0.42;

      const uclLabel = uclStat && uclStat.goals + uclStat.assists > 0
        ? ` · ${uclStat.goals}G/${uclStat.assists}A UCL`
        : '';

      return {
        player: p,
        score,
        statLabel: `${p.seasonStats.goals}G · ${p.seasonStats.assists}A`,
        breakdown:
          played > 0
            ? `Media ${avgRating.toFixed(2)} en ${played} PJ${uclLabel}`
            : `Media ${p.overall} · Candidato de élite`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // 2. Bota de Oro: pure top goalscorer
  const goldenBootCandidates: AwardCandidate[] = [...allPlayers]
    .sort((a, b) => {
      if (b.seasonStats.goals !== a.seasonStats.goals) return b.seasonStats.goals - a.seasonStats.goals;
      if (b.seasonStats.assists !== a.seasonStats.assists) return b.seasonStats.assists - a.seasonStats.assists;
      return b.overall - a.overall;
    })
    .slice(0, 3)
    .map((p) => {
      const played = p.seasonStats.played;
      return {
        player: p,
        score: p.seasonStats.goals,
        statLabel: `${p.seasonStats.goals} Goles`,
        breakdown:
          played > 0
            ? `${(p.seasonStats.goals / played).toFixed(2)} goles/partido · ${p.seasonStats.assists} asist.`
            : `${p.position} · Tiro ${p.attributes.tiro}`,
      };
    });

  // 3. Rey de Asistencias: top playmaker
  const playmakerCandidates: AwardCandidate[] = [...allPlayers]
    .sort((a, b) => {
      if (b.seasonStats.assists !== a.seasonStats.assists) return b.seasonStats.assists - a.seasonStats.assists;
      if (b.seasonStats.goals !== a.seasonStats.goals) return b.seasonStats.goals - a.seasonStats.goals;
      if (b.attributes.pase !== a.attributes.pase) return b.attributes.pase - a.attributes.pase;
      return b.overall - a.overall;
    })
    .slice(0, 3)
    .map((p) => {
      const played = p.seasonStats.played;
      return {
        player: p,
        score: p.seasonStats.assists,
        statLabel: `${p.seasonStats.assists} Asist.`,
        breakdown:
          played > 0
            ? `${p.seasonStats.goals} goles · Pase ${p.attributes.pase}`
            : `${p.position} · Pase ${p.attributes.pase}`,
      };
    });

  // 4. Trofeo Yashin (Guante de Oro): best goalkeeper
  const yashinCandidates: AwardCandidate[] = allPlayers
    .filter((p) => p.position === 'POR')
    .map((p) => {
      const played = p.seasonStats.played;
      const avgRating = played > 0 ? p.seasonStats.ratingSum / played : 6.7;
      const score =
        p.seasonStats.cleanSheets * 4.5 +
        (played > 0 ? (avgRating - 6.3) * 12 : 0) +
        p.overall * 0.45;
      return {
        player: p,
        score,
        statLabel: `${p.seasonStats.cleanSheets} P. Imbat.`,
        breakdown:
          played > 0
            ? `Media ${avgRating.toFixed(2)} en ${played} PJ`
            : `Reflejos ${p.attributes.tiro} · Media ${p.overall}`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // 5. MVP UEFA Champions League
  const uclMvpCandidates: AwardCandidate[] = allPlayers
    .filter((p) => uclParticipantSet.has(p.clubId))
    .map((p) => {
      const s = uclStatsById.get(p.id);
      const uclGoals = s?.goals ?? 0;
      const uclAssists = s?.assists ?? 0;
      const uclMatches = s?.matches ?? 0;
      const uclRating = s?.avgRating ?? 6.6;
      const champBonus = career.ucl.championClubId === p.clubId ? 15 : 0;
      const score =
        uclGoals * 3.8 +
        uclAssists * 2.7 +
        (s?.cleanSheets ?? 0) * 3.0 +
        (uclMatches > 0 ? (uclRating - 6.3) * 11 : 0) +
        champBonus +
        p.overall * 0.35;

      return {
        player: p,
        score,
        statLabel: `${uclGoals}G · ${uclAssists}A`,
        breakdown:
          uclMatches > 0
            ? `Media UCL ${uclRating.toFixed(2)} en ${uclMatches} PJ`
            : `Estrella UCL · Media ${p.overall}`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return [
    {
      awardId: 'ballon_dor',
      title: 'Balón de Oro',
      subtitle: 'Mejor Jugador del Mundo',
      criteria: 'Rendimiento global, goles, asistencias y títulos',
      candidates: ballonDorCandidates,
    },
    {
      awardId: 'golden_boot',
      title: 'Bota de Oro Europea',
      subtitle: 'Máximo Artillero de la Temporada',
      criteria: 'Total de goles en competiciones oficiales',
      candidates: goldenBootCandidates,
    },
    {
      awardId: 'playmaker',
      title: 'Rey de Asistencias',
      subtitle: 'Mejor Asistente de Europa',
      criteria: 'Pases de gol y visión ofensiva',
      candidates: playmakerCandidates,
    },
    {
      awardId: 'yashin',
      title: 'Trofeo Yashin · Guante de Oro',
      subtitle: 'Mejor Guardameta de la Temporada',
      criteria: 'Porterías a cero y paradas decisivas',
      candidates: yashinCandidates,
    },
    {
      awardId: 'ucl_mvp',
      title: 'MVP UEFA Champions League',
      subtitle: 'Jugador Más Valioso de Europa',
      criteria: 'Impacto exclusivo en la Champions League',
      candidates: uclMvpCandidates,
    },
  ];
}

export function buildSeasonAwardRecords(career: CareerState): AwardRecord[] {
  const races = computeIndividualAwardRaces(career);
  return races
    .map((race): AwardRecord | null => {
      const winner = race.candidates[0];
      if (!winner) return null;
      return {
        id: `award_${career.season}_${race.awardId}`,
        awardId: race.awardId,
        title: race.title,
        season: career.seasonLabel ?? '2026/27',
        playerId: winner.player.id,
        playerName: winner.player.name,
        clubId: winner.player.clubId,
        statLabel: winner.statLabel,
      };
    })
    .filter((item): item is AwardRecord => Boolean(item));
}

// Statistical awards delivered at season end (excluding Balón de Oro, held secret until October)
export function buildImmediateSeasonAwards(career: CareerState): AwardRecord[] {
  return buildSeasonAwardRecords(career).filter((a) => a.awardId !== 'ballon_dor');
}

// Snapshot completed season's real stats for the October Balón de Oro ceremony
export function buildPendingBallonDor(career: CareerState): PendingBallonDor {
  const races = computeIndividualAwardRaces(career);
  const ballonRace = races.find((r) => r.awardId === 'ballon_dor');
  const candidates = (ballonRace?.candidates ?? []).map((c) => {
    const played = c.player.seasonStats.played;
    return {
      playerId: c.player.id,
      playerName: c.player.name,
      clubId: c.player.clubId,
      goals: c.player.seasonStats.goals,
      assists: c.player.seasonStats.assists,
      cleanSheets: c.player.seasonStats.cleanSheets,
      played,
      avgRating: played > 0 ? Math.round((c.player.seasonStats.ratingSum / played) * 100) / 100 : 6.8,
      statLabel: c.statLabel,
      score: c.score,
    };
  });

  return {
    season: career.season,
    seasonLabel: career.seasonLabel ?? '2026/27',
    candidates,
  };
}

export interface SeasonWindowInfo {
  monthName: string;
  windowType: 'summer' | 'winter' | 'closed';
  isMarketOpen: boolean;
  windowLabel: string;
  nextWindowHint: string;
  closesAfterMatchday: number | null;
}

export function getSeasonWindowInfo(matchday: number, totalMatchdays = 38): SeasonWindowInfo {
  const md = Math.max(1, matchday);
  const monthName =
    md <= 4
      ? 'Agosto'
      : md <= 8
      ? 'Septiembre'
      : md <= 12
      ? 'Octubre'
      : md <= 15
      ? 'Noviembre'
      : md <= 18
      ? 'Diciembre'
      : md <= 22
      ? 'Enero'
      : md <= 26
      ? 'Febrero'
      : md <= 30
      ? 'Marzo'
      : md <= 34
      ? 'Abril'
      : 'Mayo';

  if (md <= 4) {
    return {
      monthName,
      windowType: 'summer',
      isMarketOpen: true,
      windowLabel: 'Mercado de Verano Abierto',
      nextWindowHint: `Cierra al finalizar la Jornada 4 (quedan ${5 - md} jorn.)`,
      closesAfterMatchday: 4,
    };
  }

  if (md >= 19 && md <= 22 && md <= totalMatchdays) {
    return {
      monthName,
      windowType: 'winter',
      isMarketOpen: true,
      windowLabel: 'Mercado de Invierno Abierto',
      nextWindowHint: `Cierra al finalizar la Jornada 22 (quedan ${23 - md} jorn.)`,
      closesAfterMatchday: 22,
    };
  }

  if (md < 19) {
    return {
      monthName,
      windowType: 'closed',
      isMarketOpen: false,
      windowLabel: 'Mercado Cerrado',
      nextWindowHint: 'Mercado de Invierno abre en la Jornada 19 (Enero)',
      closesAfterMatchday: null,
    };
  }

  return {
    monthName,
    windowType: 'closed',
    isMarketOpen: false,
    windowLabel: 'Mercado Cerrado',
    nextWindowHint: 'Próxima ventana: Mercado de Verano (Nueva Temporada · Agosto)',
    closesAfterMatchday: null,
  };
}

export function generateIncomingTransferOffers(
  userClubId: string,
  clubs: Record<string, Club>,
  players: Record<string, Player>,
  currentMatchday: number,
  existingOffers: TransferOffer[],
  maxNewOffers = 1
): TransferOffer[] {
  const win = getSeasonWindowInfo(currentMatchday);
  if (!win.isMarketOpen) return [];

  const userSquad = Object.values(players).filter((p) => p.clubId === userClubId);
  if (userSquad.length <= 15) return [];

  const pendingPlayerIds = new Set(
    existingOffers.filter((o) => o.status === 'pending').map((o) => o.playerId)
  );
  const candidates = userSquad
    .filter((p) => !pendingPlayerIds.has(p.id) && p.overall >= 74)
    .sort((a, b) => {
      const scoreA = a.overall + a.seasonStats.goals * 1.5 + a.seasonStats.assists;
      const scoreB = b.overall + b.seasonStats.goals * 1.5 + b.seasonStats.assists;
      return scoreB - scoreA;
    });

  if (candidates.length === 0) return [];

  const created: TransferOffer[] = [];
  const usedTargets = new Set<string>();

  for (let i = 0; i < maxNewOffers; i++) {
    const poolSlice = candidates.filter((p) => !usedTargets.has(p.id)).slice(0, 8);
    if (poolSlice.length === 0) break;
    const target = poolSlice[Math.floor(Math.random() * poolSlice.length)];
    const multiplier = 0.96 + Math.random() * 0.34;
    const offerAmount = Math.max(2.5, Math.round(target.marketValue * multiplier * 10) / 10);

    const interestedClubs = Object.values(clubs).filter(
      (c) =>
        c.id !== userClubId &&
        c.budget >= offerAmount * 0.7 &&
        c.reputation >= Math.max(70, target.overall - 12)
    );
    const buyer =
      interestedClubs.length > 0
        ? interestedClubs[Math.floor(Math.random() * interestedClubs.length)]
        : Object.values(clubs).find((c) => c.id !== userClubId);

    if (!buyer) continue;
    usedTargets.add(target.id);
    created.push({
      id: `offer_${currentMatchday}_${target.id}_${Date.now()}_${i}`,
      playerId: target.id,
      fromClubId: buyer.id,
      offerAmount,
      matchdayCreated: currentMatchday,
      expiresMatchday: Math.min(win.closesAfterMatchday ?? currentMatchday + 2, currentMatchday + 2),
      status: 'pending',
    });
  }

  return created;
}

export interface ManagerAchievementDef {
  id: string;
  title: string;
  description: string;
}

export const MANAGER_ACHIEVEMENTS: ManagerAchievementDef[] = [
  {
    id: 'first_win',
    title: 'Primera Victoria Oficial',
    description: 'Consigue tu primer triunfo oficial en el banquillo.',
  },
  {
    id: 'ten_wins',
    title: 'Estratega Consolidado',
    description: 'Suma al menos 10 victorias oficiales en tu carrera.',
  },
  {
    id: 'twentyfive_wins',
    title: 'Referente del Banquillo',
    description: 'Alcanza las 25 victorias oficiales como director técnico.',
  },
  {
    id: 'goal_machine',
    title: 'Fútbol Total (50 Goles)',
    description: 'Tus equipos superan los 50 goles anotados bajo tu mando.',
  },
  {
    id: 'first_trophy',
    title: 'Primer Título Oficial',
    description: 'Levanta tu primer campeonato de Liga, Copa o competición continental.',
  },
  {
    id: 'euro_king',
    title: 'Conquistador de Europa',
    description: 'Gana la Champions League, Europa League o Conference League.',
  },
  {
    id: 'treble_hunter',
    title: 'Coleccionista de Trofeos',
    description: 'Acumula 3 o más títulos oficiales en tu palmarés personal.',
  },
  {
    id: 'globetrotter',
    title: 'Nuevo Desafío Internacional',
    description: 'Acepta una oferta de otro club y dirige al menos 2 equipos en tu carrera.',
  },
];

export function evaluateManagerAchievements(career: CareerState): string[] {
  const profile = career.managerProfile;
  if (!profile) return [];
  const unlocked = new Set(profile.unlockedAchievements ?? []);

  if (profile.wins >= 1) unlocked.add('first_win');
  if (profile.wins >= 10) unlocked.add('ten_wins');
  if (profile.wins >= 25) unlocked.add('twentyfive_wins');
  if (profile.goalsFor >= 50) unlocked.add('goal_machine');
  if (profile.trophiesWon.length >= 1) unlocked.add('first_trophy');
  if (profile.trophiesWon.length >= 3) unlocked.add('treble_hunter');
  if (profile.trophiesWon.some((t) => t.trophyId === 'ucl' || t.trophyId === 'uel' || t.trophyId === 'uecl')) {
    unlocked.add('euro_king');
  }
  if (profile.clubsManaged.length >= 2) unlocked.add('globetrotter');

  return Array.from(unlocked);
}

const MANAGER_OFFER_REASONS = [
  'La directiva busca un entrenador con tu perfil ganador para liderar el proyecto deportivo.',
  'Quieren dar un salto competitivo en liga y competiciones continentales bajo tu pizarra.',
  'Ofrecen control total de plantilla y presupuesto reforzado para conquistar títulos.',
  'Tu estilo ofensivo y resultados recientes han convencido al presidente del club.',
];

export function generateManagerOffers(
  career: CareerState,
  count = 1
): ManagerOffer[] {
  const userClub = career.clubs[career.userClubId];
  if (!userClub) return [];

  const existing = career.managerOffers ?? [];
  const pendingCount = existing.filter((o) => o.status === 'pending').length;
  if (pendingCount >= 2) return [];

  const blockedClubs = new Set<string>([
    career.userClubId,
    ...existing.filter((o) => o.status === 'pending').map((o) => o.clubId),
  ]);

  const winsBonus = Math.min(8, Math.floor((career.managerProfile?.wins ?? 0) / 3));
  const targetMinRep = Math.max(70, userClub.reputation - 8);
  const targetMaxRep = Math.min(99, userClub.reputation + 8 + winsBonus);

  const candidates = Object.values(career.clubs).filter(
    (c) =>
      !blockedClubs.has(c.id) &&
      c.reputation >= targetMinRep &&
      c.reputation <= targetMaxRep
  );

  const pool =
    candidates.length > 0
      ? candidates
      : Object.values(career.clubs).filter((c) => !blockedClubs.has(c.id));

  if (pool.length === 0) return [];

  const created: ManagerOffer[] = [];
  const toMake = Math.min(count, 2 - pendingCount);
  for (let i = 0; i < toMake; i++) {
    const club = pool[Math.floor(Math.random() * pool.length)];
    blockedClubs.add(club.id);
    const reason = MANAGER_OFFER_REASONS[Math.floor(Math.random() * MANAGER_OFFER_REASONS.length)];
    created.push({
      id: `mgr_offer_${career.season}_${career.currentMatchday}_${club.id}_${Date.now()}_${i}`,
      clubId: club.id,
      leagueId: club.leagueId,
      clubName: club.name,
      reputation: club.reputation,
      budget: club.budget,
      reason,
      matchdayCreated: career.currentMatchday,
      expiresMatchday: career.currentMatchday + 4,
      status: 'pending',
    });
  }

  return created;
}
