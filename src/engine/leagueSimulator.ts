import { FORMATIONS, getPositionFitScore } from '../data/formations';
import {
  ChampionsKnockoutRound,
  ChampionsKnockoutTie,
  ChampionsLeagueState,
  Club,
  ClubStandings,
  EuropeanCompetitionId,
  Fixture,
  MatchEvent,
  MatchStats,
  NationalCupState,
  Player,
} from '../types/football';

function computeTeamStrength(club: Club, players: Record<string, Player>, isHome: boolean) {
  const slots = FORMATIONS[club.tactics.formation].slots;
  let atk = 0;
  let mid = 0;
  let def = 0;
  let gk = 75;

  club.tactics.lineup.forEach((pid, idx) => {
    const p = players[pid];
    if (!p) return;
    const slot = slots[idx];
    const fit = slot ? getPositionFitScore(p.position, p.secondaryPositions, slot) : 0.85;
    const staminaMod = 0.82 + (p.stamina / 100) * 0.18;
    const formMod = 0.94 + (p.form / 100) * 0.1;
    const eff = p.overall * fit * staminaMod * formMod;

    if (idx === 0) gk = eff;
    else if (slot?.roleGroup === 'DEF') def += eff;
    else if (slot?.roleGroup === 'MID') mid += eff;
    else atk += eff;
  });

  const defCount = slots.filter((s) => s.roleGroup === 'DEF').length || 4;
  const midCount = slots.filter((s) => s.roleGroup === 'MID').length || 3;
  const fwdCount = slots.filter((s) => s.roleGroup === 'FWD').length || 3;

  const homeBonus = isHome ? 2.4 : 0;
  const mentalityAtk =
    club.tactics.mentality === 'ultraofensiva' ? 4 :
    club.tactics.mentality === 'ofensiva' ? 2 :
    club.tactics.mentality === 'defensiva' ? -2 :
    club.tactics.mentality === 'ultradefensiva' ? -4 : 0;

  return {
    atk: atk / fwdCount + homeBonus + mentalityAtk,
    mid: mid / midCount + homeBonus * 0.6,
    def: (def / defCount) * 0.72 + gk * 0.28 + homeBonus * 0.5 - mentalityAtk * 0.45,
  };
}

function weightedPick<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + Math.max(0.1, b), 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= Math.max(0.1, weights[i]);
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function simulatePenaltyShootout(homeBias = 0.5): { home: number; away: number } {
  let home = 0;
  let away = 0;
  for (let round = 0; round < 5; round++) {
    if (Math.random() < 0.76 + (homeBias - 0.5) * 0.08) home++;
    if (Math.random() < 0.76 - (homeBias - 0.5) * 0.08) away++;
  }
  while (home === away) {
    const hScore = Math.random() < 0.76 + (homeBias - 0.5) * 0.08;
    const aScore = Math.random() < 0.76 - (homeBias - 0.5) * 0.08;
    if (hScore) home++;
    if (aScore) away++;
  }
  return { home, away };
}

export function simulateQuickMatch(
  fixture: Fixture,
  homeClub: Club,
  awayClub: Club,
  players: Record<string, Player>,
  allowPenaltiesOnDraw = false
): {
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  stats: MatchStats;
  penaltiesHome?: number;
  penaltiesAway?: number;
} {
  const homeStr = computeTeamStrength(homeClub, players, true);
  const awayStr = computeTeamStrength(awayClub, players, false);

  const homeAttackAdv = (homeStr.atk + homeStr.mid * 0.4) - (awayStr.def + awayStr.mid * 0.35);
  const awayAttackAdv = (awayStr.atk + awayStr.mid * 0.4) - (homeStr.def + homeStr.mid * 0.35);

  const homeLambda = Math.max(0.35, Math.min(3.4, 1.38 + homeAttackAdv * 0.055));
  const awayLambda = Math.max(0.3, Math.min(3.1, 1.15 + awayAttackAdv * 0.055));

  const samplePoisson = (lambda: number) => {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 8);
    return k - 1;
  };

  const homeGoals = samplePoisson(homeLambda);
  const awayGoals = samplePoisson(awayLambda);
  let penaltiesHome: number | undefined;
  let penaltiesAway: number | undefined;

  if (allowPenaltiesOnDraw && homeGoals === awayGoals) {
    const bias = Math.max(0.38, Math.min(0.62, 0.5 + (homeLambda - awayLambda) * 0.05));
    const pens = simulatePenaltyShootout(bias);
    penaltiesHome = pens.home;
    penaltiesAway = pens.away;
  }

  const homeStarters = homeClub.tactics.lineup.map((id) => players[id]).filter(Boolean);
  const awayStarters = awayClub.tactics.lineup.map((id) => players[id]).filter(Boolean);

  const events: MatchEvent[] = [];

  const pickGoalAndAssist = (starters: Player[], side: 'home' | 'away') => {
    const attackers = starters.slice(1);
    const scorer = weightedPick(
      attackers,
      attackers.map((p) => Math.pow(Math.max(1, p.attributes.tiro - 35), 1.6))
    );
    const assisterPool = attackers.filter((p) => p.id !== scorer.id);
    const assister = Math.random() < 0.78 && assisterPool.length > 0
      ? weightedPick(
          assisterPool,
          assisterPool.map((p) => Math.pow(Math.max(1, p.attributes.pase - 40), 1.4))
        )
      : undefined;

    const minute = Math.floor(Math.random() * 89) + 2;
    events.push({
      minute,
      type: 'goal',
      teamSide: side,
      playerId: scorer.id,
      playerName: scorer.shortName,
      assistPlayerId: assister?.id,
      assistPlayerName: assister?.shortName,
      description: assister
        ? `Gol de ${scorer.shortName} tras asistencia de ${assister.shortName}.`
        : `Gol de ${scorer.shortName} con remate directo.`,
    });
  };

  for (let i = 0; i < homeGoals; i++) pickGoalAndAssist(homeStarters, 'home');
  for (let i = 0; i < awayGoals; i++) pickGoalAndAssist(awayStarters, 'away');

  const totalYellows = Math.floor(Math.random() * 4) + 1;
  for (let i = 0; i < totalYellows; i++) {
    const side = Math.random() < 0.5 ? 'home' : 'away';
    const pool = (side === 'home' ? homeStarters : awayStarters).slice(1);
    if (pool.length === 0) continue;
    const p = pool[Math.floor(Math.random() * pool.length)];
    events.push({
      minute: Math.floor(Math.random() * 88) + 2,
      type: 'yellow',
      teamSide: side,
      playerId: p.id,
      playerName: p.shortName,
      description: `Tarjeta amarilla para ${p.shortName}.`,
    });
  }

  events.sort((a, b) => a.minute - b.minute);

  const midDiff = homeStr.mid - awayStr.mid;
  const homePoss = Math.max(30, Math.min(72, Math.round(50 + midDiff * 1.1 + (Math.random() * 6 - 3))));
  const awayPoss = 100 - homePoss;

  const homeShots = Math.max(homeGoals + 2, Math.round(homeLambda * 6.5 + Math.random() * 5));
  const awayShots = Math.max(awayGoals + 2, Math.round(awayLambda * 6.5 + Math.random() * 5));
  const homeOnTarget = Math.max(homeGoals, Math.min(homeShots, Math.round(homeShots * 0.42)));
  const awayOnTarget = Math.max(awayGoals, Math.min(awayShots, Math.round(awayShots * 0.42)));

  const playerRatings: Record<string, number> = {};
  const assignRatings = (starters: Player[], gf: number, ga: number, side: 'home' | 'away') => {
    starters.forEach((p, idx) => {
      let r = 6.5 + (gf - ga) * 0.25 + (Math.random() * 0.8 - 0.35);
      if (idx === 0 && ga === 0) r += 0.6;
      const goalCount = events.filter((e) => e.type === 'goal' && e.teamSide === side && e.playerId === p.id).length;
      const assistCount = events.filter((e) => e.type === 'goal' && e.teamSide === side && e.assistPlayerId === p.id).length;
      r += goalCount * 1.05 + assistCount * 0.65;
      playerRatings[p.id] = Math.max(5.0, Math.min(9.9, Math.round(r * 10) / 10));
    });
  };
  assignRatings(homeStarters, homeGoals, awayGoals, 'home');
  assignRatings(awayStarters, awayGoals, homeGoals, 'away');

  const stats: MatchStats = {
    home: {
      possession: homePoss,
      shots: homeShots,
      shotsOnTarget: homeOnTarget,
      xg: Math.round((homeLambda * 0.85 + homeGoals * 0.22) * 100) / 100,
      passesCompleted: Math.round(homePoss * 7.8),
      passesAttempted: Math.round(homePoss * 9.1),
      corners: Math.max(1, Math.round(homeShots * 0.45)),
      tackles: Math.round(12 + Math.random() * 8),
      fouls: Math.round(8 + Math.random() * 7),
      offsides: Math.round(1 + Math.random() * 4),
    },
    away: {
      possession: awayPoss,
      shots: awayShots,
      shotsOnTarget: awayOnTarget,
      xg: Math.round((awayLambda * 0.85 + awayGoals * 0.22) * 100) / 100,
      passesCompleted: Math.round(awayPoss * 7.8),
      passesAttempted: Math.round(awayPoss * 9.1),
      corners: Math.max(1, Math.round(awayShots * 0.45)),
      tackles: Math.round(12 + Math.random() * 8),
      fouls: Math.round(8 + Math.random() * 7),
      offsides: Math.round(1 + Math.random() * 4),
    },
    playerRatings,
  };

  void fixture;
  return { homeGoals, awayGoals, events, stats, penaltiesHome, penaltiesAway };
}

function updateClubStandingObj(st: ClubStandings, gf: number, ga: number): ClubStandings {
  const res: 'G' | 'E' | 'P' = gf > ga ? 'G' : gf === ga ? 'E' : 'P';
  return {
    played: st.played + 1,
    won: st.won + (res === 'G' ? 1 : 0),
    drawn: st.drawn + (res === 'E' ? 1 : 0),
    lost: st.lost + (res === 'P' ? 1 : 0),
    gf: st.gf + gf,
    ga: st.ga + ga,
    points: st.points + (res === 'G' ? 3 : res === 'E' ? 1 : 0),
    form: [...st.form, res].slice(-5),
  };
}

function applyPlayerStatsFromMatch(
  homeClub: Club,
  awayClub: Club,
  homeGoals: number,
  awayGoals: number,
  events: MatchEvent[],
  stats: MatchStats,
  players: Record<string, Player>
) {
  const participatedIds = new Set<string>([
    ...homeClub.tactics.lineup,
    ...awayClub.tactics.lineup,
    ...Object.keys(stats.playerRatings),
  ]);

  participatedIds.forEach((pid) => {
    const p = players[pid];
    if (!p) return;
    const isHome = p.clubId === homeClub.id;
    const rating = stats.playerRatings[pid] ?? 6.6;
    const goals = events.filter((e) => e.type === 'goal' && e.playerId === pid).length;
    const assists = events.filter((e) => e.type === 'goal' && e.assistPlayerId === pid).length;
    const yellows = events.filter((e) => e.type === 'yellow' && e.playerId === pid).length;
    const reds = events.filter((e) => e.type === 'red' && e.playerId === pid).length;
    const cleanSheet = p.position === 'POR' && (isHome ? awayGoals === 0 : homeGoals === 0) ? 1 : 0;

    p.seasonStats = {
      played: p.seasonStats.played + 1,
      goals: p.seasonStats.goals + goals,
      assists: p.seasonStats.assists + assists,
      cleanSheets: p.seasonStats.cleanSheets + cleanSheet,
      yellowCards: p.seasonStats.yellowCards + yellows,
      redCards: p.seasonStats.redCards + reds,
      ratingSum: Math.round((p.seasonStats.ratingSum + rating) * 10) / 10,
    };

    const isStarter = homeClub.tactics.lineup.includes(pid) || awayClub.tactics.lineup.includes(pid);
    const staminaDrop = isStarter ? Math.max(6, 16 - Math.round((p.attributes.fisico - 60) * 0.2)) : 3;
    p.stamina = Math.max(58, p.stamina - staminaDrop);
    const won = isHome ? homeGoals > awayGoals : awayGoals > homeGoals;
    const lost = isHome ? homeGoals < awayGoals : awayGoals < homeGoals;
    p.morale = Math.max(45, Math.min(99, p.morale + (won ? 4 : lost ? -3 : 1)));
    p.form = Math.max(50, Math.min(99, Math.round(p.form * 0.7 + rating * 10 * 0.3)));
  });

  Object.values(players).forEach((p) => {
    if ((p.clubId === homeClub.id || p.clubId === awayClub.id) && !participatedIds.has(p.id)) {
      p.stamina = Math.min(100, p.stamina + 22);
    }
  });
}

export function restoreClubEnergyFull(
  clubId: string,
  players: Record<string, Player>
): Record<string, Player> {
  const nextPlayers: Record<string, Player> = { ...players };
  Object.values(nextPlayers).forEach((p) => {
    if (p.clubId === clubId) {
      nextPlayers[p.id] = {
        ...p,
        stamina: 100,
        morale: Math.min(99, p.morale + 2),
      };
    }
  });
  return nextPlayers;
}

export function applyMatchResultToCareer(
  fixture: Fixture,
  homeGoals: number,
  awayGoals: number,
  events: MatchEvent[],
  stats: MatchStats,
  clubs: Record<string, Club>,
  players: Record<string, Player>
) {
  const homeClub = clubs[fixture.homeClubId];
  const awayClub = clubs[fixture.awayClubId];
  if (!homeClub || !awayClub) return;

  homeClub.standings = updateClubStandingObj(homeClub.standings, homeGoals, awayGoals);
  awayClub.standings = updateClubStandingObj(awayClub.standings, awayGoals, homeGoals);
  applyPlayerStatsFromMatch(homeClub, awayClub, homeGoals, awayGoals, events, stats, players);
}

export function applyUclMatchResult(
  fixture: Fixture,
  homeGoals: number,
  awayGoals: number,
  events: MatchEvent[],
  stats: MatchStats,
  ucl: ChampionsLeagueState,
  clubs: Record<string, Club>,
  players: Record<string, Player>
) {
  const homeClub = clubs[fixture.homeClubId];
  const awayClub = clubs[fixture.awayClubId];
  if (!homeClub || !awayClub) return;

  if (ucl.phase === 'league') {
    if (ucl.standings[homeClub.id]) {
      ucl.standings[homeClub.id] = updateClubStandingObj(ucl.standings[homeClub.id], homeGoals, awayGoals);
    }
    if (ucl.standings[awayClub.id]) {
      ucl.standings[awayClub.id] = updateClubStandingObj(ucl.standings[awayClub.id], awayGoals, homeGoals);
    }
  }
  applyPlayerStatsFromMatch(homeClub, awayClub, homeGoals, awayGoals, events, stats, players);
}

export function getSortedUclStandings(ucl: ChampionsLeagueState): string[] {
  return [...ucl.participants].sort((a, b) => {
    const sa = ucl.standings[a];
    const sb = ucl.standings[b];
    if (!sa || !sb) return 0;
    if (sb.points !== sa.points) return sb.points - sa.points;
    const dga = sa.gf - sa.ga;
    const dgb = sb.gf - sb.ga;
    if (dgb !== dga) return dgb - dga;
    if (sb.gf !== sa.gf) return sb.gf - sa.gf;
    return sb.won - sa.won;
  });
}

function buildTwoLeggedRound(
  roundIndex: number,
  roundName: string,
  baseMatchday: number,
  pairs: { seedHomeClubId: string; awayClubId: string }[],
  compId: EuropeanCompetitionId = 'ucl'
): ChampionsKnockoutRound {
  const ties: ChampionsKnockoutTie[] = [];
  const fixtures: Fixture[] = [];

  pairs.forEach((pair, idx) => {
    const tieId = `${compId}_r${roundIndex}_tie_${idx + 1}`;
    const leg1Id = `${tieId}_leg1`;
    const leg2Id = `${tieId}_leg2`;

    // Leg 1: Unseeded / lower seed hosts first
    fixtures.push({
      id: leg1Id,
      leagueId: compId,
      competition: compId,
      uclRoundName: `${roundName} · Ida`,
      tieId,
      leg: 1,
      matchday: baseMatchday,
      homeClubId: pair.awayClubId,
      awayClubId: pair.seedHomeClubId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    });

    // Leg 2: Higher seed hosts decisive return leg
    fixtures.push({
      id: leg2Id,
      leagueId: compId,
      competition: compId,
      uclRoundName: `${roundName} · Vuelta`,
      tieId,
      leg: 2,
      matchday: baseMatchday + 1,
      homeClubId: pair.seedHomeClubId,
      awayClubId: pair.awayClubId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    });

    ties.push({
      tieId,
      homeClubId: pair.seedHomeClubId,
      awayClubId: pair.awayClubId,
      leg1FixtureId: leg1Id,
      leg2FixtureId: leg2Id,
    });
  });

  return {
    roundIndex,
    roundName,
    isTwoLegged: true,
    currentLeg: 1,
    ties,
    fixtures,
  };
}

export function advanceUclProgression(ucl: ChampionsLeagueState) {
  const compId: EuropeanCompetitionId = ucl.competitionId ?? 'ucl';
  if (ucl.phase === 'league') {
    const allLeaguePlayed = ucl.leagueFixtures.every((f) => f.played);
    if (!allLeaguePlayed) {
      ucl.currentUclMatchday = Math.min(8, ucl.currentUclMatchday + 1);
      return;
    }

    // Real 36-club UEFA seeding:
    // 1..8 -> Direct to Octavos de Final
    // 9..16 (seeded) vs 17..24 (unseeded) -> Two-legged Play-offs Eliminatorios
    // 25..36 -> Eliminated
    const sorted = getSortedUclStandings(ucl);
    const playoffPairs: { seedHomeClubId: string; awayClubId: string }[] = [];
    for (let i = 0; i < 8; i++) {
      playoffPairs.push({
        seedHomeClubId: sorted[8 + i],  // 9th..16th
        awayClubId: sorted[23 - i],     // 24th..17th
      });
    }

    ucl.phase = 'knockout';
    ucl.knockoutRounds = [
      buildTwoLeggedRound(0, 'Play-offs Eliminatorios', 9, playoffPairs, compId),
    ];
    return;
  }

  if (ucl.phase === 'knockout') {
    const currentRound = ucl.knockoutRounds[ucl.knockoutRounds.length - 1];
    if (!currentRound) return;

    if (currentRound.isTwoLegged && currentRound.currentLeg === 1) {
      const leg1Done = currentRound.fixtures.filter((f) => f.leg === 1).every((f) => f.played);
      if (leg1Done) {
        currentRound.currentLeg = 2;
      }
      return;
    }

    const allDone = currentRound.fixtures.every((f) => f.played);
    if (!allDone) return;

    const fixtureById = new Map<string, Fixture>();
    currentRound.fixtures.forEach((f) => fixtureById.set(f.id, f));

    const winners: string[] = [];
    for (const tie of currentRound.ties) {
      if (currentRound.isTwoLegged && tie.leg2FixtureId) {
        const leg1 = fixtureById.get(tie.leg1FixtureId);
        const leg2 = fixtureById.get(tie.leg2FixtureId);
        if (!leg1 || !leg2) continue;

        const seedTotal = leg1.awayGoals + leg2.homeGoals;
        const otherTotal = leg1.homeGoals + leg2.awayGoals;

        if (seedTotal > otherTotal) {
          tie.winnerClubId = tie.homeClubId;
        } else if (otherTotal > seedTotal) {
          tie.winnerClubId = tie.awayClubId;
        } else {
          // Aggregate level: resolve via penalties on Leg 2
          let ph = leg2.penaltiesHome;
          let pa = leg2.penaltiesAway;
          if (ph === undefined || pa === undefined || ph === pa) {
            const pens = simulatePenaltyShootout(0.52);
            ph = pens.home;
            pa = pens.away;
            leg2.penaltiesHome = ph;
            leg2.penaltiesAway = pa;
          }
          tie.winnerClubId = ph > pa ? tie.homeClubId : tie.awayClubId;
          tie.penaltiesWinner = tie.winnerClubId;
          tie.penaltiesScore = `${Math.max(ph, pa)}-${Math.min(ph, pa)}`;
        }
        winners.push(tie.winnerClubId);
      } else {
        const finalFix = fixtureById.get(tie.leg1FixtureId);
        if (!finalFix) continue;
        if (finalFix.homeGoals > finalFix.awayGoals) {
          tie.winnerClubId = finalFix.homeClubId;
        } else if (finalFix.awayGoals > finalFix.homeGoals) {
          tie.winnerClubId = finalFix.awayClubId;
        } else {
          let ph = finalFix.penaltiesHome;
          let pa = finalFix.penaltiesAway;
          if (ph === undefined || pa === undefined || ph === pa) {
            const pens = simulatePenaltyShootout(0.5);
            ph = pens.home;
            pa = pens.away;
            finalFix.penaltiesHome = ph;
            finalFix.penaltiesAway = pa;
          }
          tie.winnerClubId = ph > pa ? finalFix.homeClubId : finalFix.awayClubId;
          tie.penaltiesWinner = tie.winnerClubId;
          tie.penaltiesScore = `${Math.max(ph, pa)}-${Math.min(ph, pa)}`;
        }
        winners.push(tie.winnerClubId);
      }
    }

    if (currentRound.roundIndex === 4 && winners.length === 1) {
      ucl.phase = 'finished';
      ucl.championClubId = winners[0];
      return;
    }

    if (currentRound.roundIndex === 0) {
      // Top 8 direct qualifiers enter in Octavos de Final ordered as a balanced bracket:
      // Bracket pairs: (1 vs W(16/17)), (8 vs W(9/24)), (4 vs W(13/20)), (5 vs W(12/21)),
      //                (2 vs W(15/18)), (7 vs W(10/23)), (3 vs W(14/19)), (6 vs W(11/22))
      const sorted = getSortedUclStandings(ucl);
      const bracketOrder = [
        { seedIdx: 0, poIdx: 7 },
        { seedIdx: 7, poIdx: 0 },
        { seedIdx: 3, poIdx: 4 },
        { seedIdx: 4, poIdx: 3 },
        { seedIdx: 1, poIdx: 6 },
        { seedIdx: 6, poIdx: 1 },
        { seedIdx: 2, poIdx: 5 },
        { seedIdx: 5, poIdx: 2 },
      ];
      const r16Pairs = bracketOrder.map(({ seedIdx, poIdx }) => ({
        seedHomeClubId: sorted[seedIdx],
        awayClubId: winners[poIdx] ?? sorted[8 + poIdx],
      }));
      ucl.knockoutRounds.push(buildTwoLeggedRound(1, 'Octavos de Final', 11, r16Pairs, compId));
      return;
    }

    if (currentRound.roundIndex === 1) {
      const qfPairs: { seedHomeClubId: string; awayClubId: string }[] = [];
      for (let i = 0; i < winners.length; i += 2) {
        if (winners[i] && winners[i + 1]) {
          qfPairs.push({ seedHomeClubId: winners[i], awayClubId: winners[i + 1] });
        }
      }
      ucl.knockoutRounds.push(buildTwoLeggedRound(2, 'Cuartos de Final', 13, qfPairs, compId));
      return;
    }

    if (currentRound.roundIndex === 2) {
      const sfPairs: { seedHomeClubId: string; awayClubId: string }[] = [];
      for (let i = 0; i < winners.length; i += 2) {
        if (winners[i] && winners[i + 1]) {
          sfPairs.push({ seedHomeClubId: winners[i], awayClubId: winners[i + 1] });
        }
      }
      ucl.knockoutRounds.push(buildTwoLeggedRound(3, 'Semifinales', 15, sfPairs, compId));
      return;
    }

    if (currentRound.roundIndex === 3 && winners.length >= 2) {
      const tieId = `${compId}_r4_final`;
      const finalRoundTitle =
        compId === 'uel'
          ? 'Gran Final · Estambul'
          : compId === 'uecl'
          ? 'Gran Final · Leipzig'
          : 'Gran Final · Múnich';
      const finalFix: Fixture = {
        id: `${tieId}_match`,
        leagueId: compId,
        competition: compId,
        uclRoundName: finalRoundTitle,
        tieId,
        leg: 1,
        matchday: 17,
        homeClubId: winners[0],
        awayClubId: winners[1],
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      };
      ucl.knockoutRounds.push({
        roundIndex: 4,
        roundName: finalRoundTitle,
        isTwoLegged: false,
        currentLeg: 1,
        ties: [
          {
            tieId,
            homeClubId: winners[0],
            awayClubId: winners[1],
            leg1FixtureId: finalFix.id,
          },
        ],
        fixtures: [finalFix],
      });
    }
  }
}

export function applyCupMatchResult(
  fixture: Fixture,
  homeGoals: number,
  awayGoals: number,
  events: MatchEvent[],
  stats: MatchStats,
  clubs: Record<string, Club>,
  players: Record<string, Player>
) {
  const homeClub = clubs[fixture.homeClubId];
  const awayClub = clubs[fixture.awayClubId];
  if (!homeClub || !awayClub) return;
  applyPlayerStatsFromMatch(homeClub, awayClub, homeGoals, awayGoals, events, stats, players);
}

export function advanceCupProgression(cup: NationalCupState) {
  if (cup.phase === 'finished') return;
  const currentRound = cup.rounds[cup.rounds.length - 1];
  if (!currentRound) return;
  if (!currentRound.fixtures.every((f) => f.played)) return;

  const winners: string[] = [];
  if (currentRound.byeClubIds && currentRound.byeClubIds.length > 0) {
    winners.push(...currentRound.byeClubIds);
  }

  for (const fix of currentRound.fixtures) {
    if (fix.homeGoals > fix.awayGoals) {
      winners.push(fix.homeClubId);
    } else if (fix.awayGoals > fix.homeGoals) {
      winners.push(fix.awayClubId);
    } else {
      let ph = fix.penaltiesHome;
      let pa = fix.penaltiesAway;
      if (ph === undefined || pa === undefined || ph === pa) {
        const pens = simulatePenaltyShootout(0.5);
        ph = pens.home;
        pa = pens.away;
        fix.penaltiesHome = ph;
        fix.penaltiesAway = pa;
      }
      winners.push(ph > pa ? fix.homeClubId : fix.awayClubId);
    }
  }

  if (winners.length <= 1) {
    cup.phase = 'finished';
    cup.championClubId = winners[0];
    return;
  }

  // Shuffle advancing teams for the next cup draw
  const pool = [...winners];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const nextIdx = currentRound.roundIndex + 1;
  const roundName =
    pool.length === 16
      ? 'Octavos de Final'
      : pool.length === 8
      ? 'Cuartos de Final'
      : pool.length === 4
      ? 'Semifinales'
      : 'Gran Final';

  const nextFixtures: Fixture[] = [];
  for (let i = 0; i < pool.length; i += 2) {
    const home = pool[i];
    const away = pool[i + 1];
    if (!home || !away) continue;
    nextFixtures.push({
      id: `${cup.id}_r${nextIdx}_${i / 2 + 1}`,
      leagueId: cup.leagueId,
      competition: 'cup',
      cupId: cup.id,
      cupRoundName: roundName,
      matchday: nextIdx + 1,
      homeClubId: home,
      awayClubId: away,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    });
  }

  cup.currentRoundIndex = nextIdx;
  cup.rounds.push({
    roundIndex: nextIdx,
    roundName,
    fixtures: nextFixtures,
  });
}


