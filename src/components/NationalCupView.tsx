import React, { useMemo, useState } from 'react';
import { Play, Trophy, Zap } from 'lucide-react';
import { CareerState, Fixture, Player } from '../types/football';
import { computeCompetitionPlayerStats } from '../engine/competitionStats';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { getCupIdForLeague, TrophyIcon } from './TrophyIcon';

interface NationalCupViewProps {
  career: CareerState;
  onPlayCupMatch: (fixture: Fixture) => void;
  onQuickSimCupRound: (leagueId: string) => void;
  onInspectPlayer?: (player: Player) => void;
}

export const NationalCupView: React.FC<NationalCupViewProps> = ({
  career,
  onPlayCupMatch,
  onQuickSimCupRound,
  onInspectPlayer,
}) => {
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(career.activeLeagueId);
  const [subTab, setSubTab] = useState<'bracket' | 'scorers'>('bracket');
  const cups = career.cups ?? {};
  const cup = cups[selectedLeagueId] ?? cups[career.activeLeagueId] ?? Object.values(cups)[0];

  const currentRound = useMemo(() => {
    if (!cup || cup.rounds.length === 0) return null;
    return cup.rounds[cup.rounds.length - 1];
  }, [cup]);

  const cupPlayerStats = useMemo(() => {
    if (!cup) return [];
    const cupFixtures = cup.rounds.flatMap((r) => r.fixtures);
    const leagueClubIds = new Set(
      Object.values(career.clubs)
        .filter((c) => c.leagueId === cup.leagueId)
        .map((c) => c.id)
    );
    return computeCompetitionPlayerStats(cupFixtures, career.players, leagueClubIds);
  }, [cup, career.clubs, career.players]);

  const cupScorers = useMemo(() => {
    return [...cupPlayerStats]
      .sort((a, b) => {
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (b.assists !== a.assists) return b.assists - a.assists;
        return b.player.overall - a.player.overall;
      })
      .slice(0, 10);
  }, [cupPlayerStats]);

  const cupAssisters = useMemo(() => {
    return [...cupPlayerStats]
      .sort((a, b) => {
        if (b.assists !== a.assists) return b.assists - a.assists;
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (b.player.attributes.pase !== a.player.attributes.pase) {
          return b.player.attributes.pase - a.player.attributes.pase;
        }
        return b.player.overall - a.player.overall;
      })
      .slice(0, 10);
  }, [cupPlayerStats]);

  const activeUserCupFixture = useMemo(() => {
    if (!cup || cup.phase !== 'active' || !currentRound) return null;
    return (
      currentRound.fixtures.find(
        (f) =>
          !f.played &&
          (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId)
      ) ?? null
    );
  }, [cup, currentRound, career.userClubId]);

  if (!cup) {
    return (
      <div className="bg-[#121A24] border border-white/8 rounded-xl p-8 text-center text-xs text-slate-400">
        No hay competiciones de copa inicializadas en esta temporada.
      </div>
    );
  }

  const cupTrophyId = getCupIdForLeague(cup.leagueId);
  const userInRoundBye = Boolean(currentRound?.byeClubIds?.includes(career.userClubId));
  const championClub = cup.championClubId ? career.clubs[cup.championClubId] : null;
  const userClubInThisCup = career.clubs[career.userClubId]?.leagueId === cup.leagueId;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Cup Switcher Bar across the 5 Real National Cups */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 bg-[#121A24] border border-white/8 rounded-xl px-4 sm:px-5 py-3.5">
        <div className="text-xs font-semibold text-slate-300">
          Copas Nacionales Licenciadas ({career.seasonLabel ?? '2026/27'})
        </div>
        <div className="flex sm:flex-wrap items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          {career.leagues.map((l) => {
            const c = cups[l.id];
            if (!c) return null;
            const active = l.id === cup.leagueId;
            return (
              <button
                key={l.id}
                onClick={() => setSelectedLeagueId(l.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  active
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <TrophyIcon trophyId={getCupIdForLeague(l.id)} size={18} />
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cup Hero Banner with Authentic Real Trophy */}
      <div className="bg-gradient-to-r from-[#1A1308] via-[#22190B] to-[#121A24] border border-amber-400/20 rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
          <TrophyIcon trophyId={cupTrophyId} size={60} className="shrink-0" />
          <div>
            <div className="text-xs font-medium text-amber-300">
              {cup.country} · Eliminatoria a Partido Único · Temporada {career.seasonLabel ?? '2026/27'}
            </div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight mt-0.5">
              {cup.name}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {cup.phase === 'finished' && championClub
                ? `Campeón: ${championClub.name}`
                : currentRound
                ? `Ronda actual: ${currentRound.roundName}`
                : 'Competición activa'}
              {userClubInThisCup && userInRoundBye && cup.phase === 'active'
                ? ' · Tu club debuta directamente en Octavos de Final'
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {cup.phase === 'active' && currentRound && (
            <>
              <button
                onClick={() => onQuickSimCupRound(cup.leagueId)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {userInRoundBye
                    ? 'Simular Ronda Previa (Ir a Octavos)'
                    : `Simular ${currentRound.roundName}`}
                </span>
              </button>

              {activeUserCupFixture && (
                <button
                  onClick={() => onPlayCupMatch(activeUserCupFixture)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    Jugar {currentRound.roundName} vs{' '}
                    {career.clubs[
                      activeUserCupFixture.homeClubId === career.userClubId
                        ? activeUserCupFixture.awayClubId
                        : activeUserCupFixture.homeClubId
                    ]?.shortCode}
                  </span>
                </button>
              )}
            </>
          )}

          {championClub && (
            <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-amber-500/15 border border-amber-400/40 rounded-lg">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-amber-200">
                Campeón: {championClub.name}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Sub-navigation: Bracket vs Scorers/Assisters */}
      <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full w-fit overflow-x-auto no-scrollbar">
        <button
          onClick={() => setSubTab('bracket')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer touch-manipulation ${
            subTab === 'bracket' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
          }`}
        >
          Cuadro de Eliminatorias
        </button>
        <button
          onClick={() => setSubTab('scorers')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer touch-manipulation ${
            subTab === 'scorers' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
          }`}
        >
          Goleadores y Asistidores
        </button>
      </div>

      {subTab === 'bracket' ? (
      /* Cup Bracket Across All Rounds */
      <div className="bg-[#121A24] border border-white/8 rounded-xl p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {cup.rounds.map((round) => (
            <div key={round.roundIndex} className="space-y-3">
              <div className="pb-2 border-b border-white/10 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-amber-300 truncate">
                  {round.roundName}
                </h3>
                <span className="text-[10px] font-mono-num text-slate-400 shrink-0">
                  {round.fixtures.length} {round.fixtures.length === 1 ? 'partido' : 'partidos'}
                </span>
              </div>

              <div className="space-y-2.5">
                {round.fixtures.map((fix) => {
                  const home = career.clubs[fix.homeClubId];
                  const away = career.clubs[fix.awayClubId];
                  if (!home || !away) return null;
                  const involvesUser =
                    home.id === career.userClubId || away.id === career.userClubId;

                  const homeWon =
                    fix.played &&
                    (fix.homeGoals > fix.awayGoals ||
                      (fix.homeGoals === fix.awayGoals &&
                        (fix.penaltiesHome ?? 0) > (fix.penaltiesAway ?? 0)));
                  const awayWon =
                    fix.played &&
                    (fix.awayGoals > fix.homeGoals ||
                      (fix.homeGoals === fix.awayGoals &&
                        (fix.penaltiesAway ?? 0) > (fix.penaltiesHome ?? 0)));

                  return (
                    <div
                      key={fix.id}
                      className={`bg-[#0B1117] border rounded-lg p-3 space-y-2 text-xs ${
                        involvesUser ? 'border-amber-400/55' : 'border-white/8'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ClubCrest club={home} size={18} />
                          <span
                            className={`truncate font-medium ${
                              homeWon
                                ? 'text-emerald-400 font-semibold'
                                : fix.played
                                ? 'text-slate-500'
                                : 'text-white'
                            }`}
                          >
                            {home.shortCode}
                          </span>
                        </div>
                        <span className="font-mono-num font-bold text-white shrink-0">
                          {fix.played ? fix.homeGoals : '—'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ClubCrest club={away} size={18} />
                          <span
                            className={`truncate font-medium ${
                              awayWon
                                ? 'text-emerald-400 font-semibold'
                                : fix.played
                                ? 'text-slate-500'
                                : 'text-white'
                            }`}
                          >
                            {away.shortCode}
                          </span>
                        </div>
                        <span className="font-mono-num font-bold text-white shrink-0">
                          {fix.played ? fix.awayGoals : '—'}
                        </span>
                      </div>

                      {fix.played &&
                        fix.penaltiesHome !== undefined &&
                        fix.penaltiesAway !== undefined && (
                          <div className="pt-1 border-t border-white/5 text-[10px] text-amber-300 font-medium flex items-center justify-between">
                            <span>Penaltis</span>
                            <span className="font-mono-num">
                              {fix.penaltiesHome}-{fix.penaltiesAway}
                            </span>
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>

              {round.byeClubIds && round.byeClubIds.length > 0 && (
                <div className="pt-2 border-t border-white/8">
                  <div className="text-[10px] font-semibold text-slate-400 mb-1.5">
                    Exentos directos a Octavos ({round.byeClubIds.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {round.byeClubIds.map((cid) => {
                      const c = career.clubs[cid];
                      if (!c) return null;
                      return (
                        <div
                          key={cid}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B1117] border text-[10px] ${
                            cid === career.userClubId
                              ? 'border-amber-400/50 text-amber-300 font-semibold'
                              : 'border-white/8 text-slate-300'
                          }`}
                        >
                          <ClubCrest club={c} size={12} />
                          <span>{c.shortCode}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Cup Top Scorers */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Goleadores · {cup.name}</h3>
              <span className="text-[11px] font-medium text-amber-300">Solo Copa</span>
            </div>
            <div className="divide-y divide-white/5">
              {cupScorers.map((entry, idx) => {
                const p = entry.player;
                const c = career.clubs[p.clubId];
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectPlayer?.(p)}
                    className="px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono-num text-xs text-slate-500 w-5">{idx + 1}</span>
                      <PlayerAvatar player={p} club={c} size={36} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          {c && <ClubCrest club={c} size={14} />}
                          <span className="truncate">{c?.name} · {p.position}</span>
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-num text-xs text-right shrink-0">
                      <span className="text-sm font-bold text-amber-300">{entry.goals} goles</span>
                      <span className="text-slate-400 ml-2">({entry.assists} A)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cup Top Assisters */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Asistidores · {cup.name}</h3>
              <span className="text-[11px] font-medium text-emerald-400">Solo Copa</span>
            </div>
            <div className="divide-y divide-white/5">
              {cupAssisters.map((entry, idx) => {
                const p = entry.player;
                const c = career.clubs[p.clubId];
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectPlayer?.(p)}
                    className="px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono-num text-xs text-slate-500 w-5">{idx + 1}</span>
                      <PlayerAvatar player={p} club={c} size={36} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          {c && <ClubCrest club={c} size={14} />}
                          <span className="truncate">{c?.name} · {p.position}</span>
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-num text-xs text-right shrink-0">
                      <span className="text-sm font-bold text-emerald-400">{entry.assists} asist.</span>
                      <span className="text-slate-400 ml-2">({entry.goals} G)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
