import React, { useMemo, useState } from 'react';
import { CalendarDays, Play, Unlock, Lock, ArrowRightLeft } from 'lucide-react';
import {
  EURO_COMPETITION_META,
  getCupRoundSlots,
  getEuroKnockoutSlots,
  getEuroLeagueMdSlots,
  getNextFixtureForComp,
  getUserActiveEuroCompetition,
  ScheduledNextMatch,
} from '../data/careerFactory';
import { getSeasonWindowInfo } from '../engine/competitionStats';
import { CareerState, ChampionsLeagueState, EuropeanCompetitionId, Fixture } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { getCupIdForLeague, getLeagueTrophyId, TrophyIcon, TrophyId } from './TrophyIcon';

interface CalendarViewProps {
  career: CareerState;
  nextLeagueFixture: Fixture | null;
  nextUclFixture: Fixture | null;
  nextCupFixture: Fixture | null;
  scheduledMatch?: ScheduledNextMatch | null;
  onPlayFixture: (fixture: Fixture) => void;
}

interface CalendarEntry {
  fixture: Fixture;
  comp: 'league' | 'euro' | 'cup';
  compLabel: string;
  roundLabel: string;
  trophyId: TrophyId;
  timelineOrder: number;
  isPlayableNow: boolean;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  career,
  nextLeagueFixture,
  nextUclFixture,
  nextCupFixture,
  scheduledMatch,
  onPlayFixture,
}) => {
  const [compFilter, setCompFilter] = useState<'all' | 'league' | 'euro' | 'cup'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'played'>('all');

  const userClub = career.clubs[career.userClubId];
  const league = career.leagues.find((l) => l.id === career.activeLeagueId) ?? career.leagues[0];
  const leagueTrophyId = getLeagueTrophyId(league.id);
  const cup = career.cups?.[career.activeLeagueId];
  const cupTrophyId = getCupIdForLeague(league.id);
  const activeEuroId = getUserActiveEuroCompetition(career);
  const activeEuroComp: ChampionsLeagueState | undefined =
    activeEuroId === 'ucl' ? career.ucl : activeEuroId === 'uel' ? career.uel : career.uecl;
  const activeEuroFixture = getNextFixtureForComp(activeEuroComp, career.userClubId) ?? nextUclFixture;

  const playableIds = useMemo(() => {
    const s = new Set<string>();
    if (scheduledMatch) s.add(scheduledMatch.fixture.id);
    return s;
  }, [scheduledMatch]);

  const entries = useMemo<CalendarEntry[]>(() => {
    const list: CalendarEntry[] = [];
    const totalMds = career.totalMatchdays || 38;
    const euroMdSlots = getEuroLeagueMdSlots(totalMds);
    const euroKoSlots = getEuroKnockoutSlots(totalMds);
    const cupSlots = getCupRoundSlots(totalMds);

    // 1. Liga fixtures
    career.fixtures.forEach((fix) => {
      if (
        fix.leagueId === career.activeLeagueId &&
        (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId)
      ) {
        list.push({
          fixture: fix,
          comp: 'league',
          compLabel: league.name,
          roundLabel: `Jornada ${fix.matchday}`,
          trophyId: leagueTrophyId,
          timelineOrder: fix.matchday * 10,
          isPlayableNow: playableIds.has(fix.id),
        });
      }
    });

    // 2. All European competitions where user participates (UCL, UEL, UECL)
    const euroEntries: { id: EuropeanCompetitionId; state?: ChampionsLeagueState }[] = [
      { id: 'ucl', state: career.ucl },
      { id: 'uel', state: career.uel },
      { id: 'uecl', state: career.uecl },
    ];

    euroEntries.forEach(({ id, state }) => {
      if (!state) return;
      const metaName = EURO_COMPETITION_META[id].name;

      state.leagueFixtures.forEach((fix) => {
        if (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId) {
          const slotMd = euroMdSlots[Math.min(euroMdSlots.length - 1, Math.max(0, fix.matchday - 1))];
          list.push({
            fixture: fix,
            comp: 'euro',
            compLabel: metaName,
            roundLabel: `Fase de Liga · J${fix.matchday}`,
            trophyId: id,
            timelineOrder: slotMd * 10 + 4,
            isPlayableNow: playableIds.has(fix.id),
          });
        }
      });

      state.knockoutRounds.forEach((round) => {
        round.fixtures.forEach((fix) => {
          if (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId) {
            const slotIdx = Math.min(euroKoSlots.length - 1, round.roundIndex * 2 + ((fix.leg ?? 1) - 1));
            const slotMd = euroKoSlots[slotIdx];
            list.push({
              fixture: fix,
              comp: 'euro',
              compLabel: metaName,
              roundLabel: fix.uclRoundName ?? round.roundName,
              trophyId: id,
              timelineOrder: slotMd * 10 + 5,
              isPlayableNow: playableIds.has(fix.id),
            });
          }
        });
      });
    });

    // 3. National Cup fixtures
    if (cup) {
      cup.rounds.forEach((round) => {
        round.fixtures.forEach((fix) => {
          if (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId) {
            const slotMd = cupSlots[Math.min(cupSlots.length - 1, Math.max(0, round.roundIndex))];
            list.push({
              fixture: fix,
              comp: 'cup',
              compLabel: cup.name,
              roundLabel: round.roundName,
              trophyId: cupTrophyId,
              timelineOrder: slotMd * 10 + 6,
              isPlayableNow: playableIds.has(fix.id),
            });
          }
        });
      });
    }

    return list.sort((a, b) => a.timelineOrder - b.timelineOrder);
  }, [
    career.fixtures,
    career.activeLeagueId,
    career.userClubId,
    career.totalMatchdays,
    career.ucl,
    career.uel,
    career.uecl,
    cup,
    league.name,
    leagueTrophyId,
    cupTrophyId,
    playableIds,
  ]);

  const filteredEntries = useMemo(() => {
    return entries.filter((item) => {
      if (compFilter !== 'all' && item.comp !== compFilter) return false;
      if (statusFilter === 'upcoming' && item.fixture.played) return false;
      if (statusFilter === 'played' && !item.fixture.played) return false;
      return true;
    });
  }, [entries, compFilter, statusFilter]);

  const playedCount = entries.filter((e) => e.fixture.played).length;
  const upcomingCount = entries.length - playedCount;

  const immediateNext = scheduledMatch
    ? {
        fix: scheduledMatch.fixture,
        comp: scheduledMatch.label,
        label:
          scheduledMatch.fixture.uclRoundName ??
          scheduledMatch.fixture.cupRoundName ??
          `Jornada ${scheduledMatch.fixture.matchday}`,
        trophy: (scheduledMatch.kind === 'league'
          ? leagueTrophyId
          : scheduledMatch.kind === 'cup'
          ? cupTrophyId
          : scheduledMatch.kind) as TrophyId,
      }
    : nextLeagueFixture
    ? {
        fix: nextLeagueFixture,
        comp: league.name,
        label: `Jornada ${nextLeagueFixture.matchday}`,
        trophy: leagueTrophyId,
      }
    : activeEuroFixture
    ? {
        fix: activeEuroFixture,
        comp: EURO_COMPETITION_META[activeEuroId].name,
        label: activeEuroFixture.uclRoundName ?? `Jornada ${activeEuroFixture.matchday}`,
        trophy: activeEuroId as TrophyId,
      }
    : nextCupFixture && cup
    ? {
        fix: nextCupFixture,
        comp: cup.name,
        label: nextCupFixture.cupRoundName ?? 'Eliminatoria',
        trophy: cupTrophyId,
      }
    : null;

  const currentWindow = getSeasonWindowInfo(career.currentMatchday, career.totalMatchdays);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Matchday KPIs */}
      <div className="bg-[#121A24] border border-white/8 rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/12 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-emerald-400 truncate">
              Agenda Oficial · {userClub.name}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight truncate">
              Calendario {career.seasonLabel ?? '2026/27'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Jornada actual: {career.currentMatchday} de {career.totalMatchdays} · {playedCount} disputados · {upcomingCount} pendientes
            </p>
          </div>
        </div>

        {/* Transfer Window Status on Calendar */}
        <div
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-3 text-xs shrink-0 ${
            currentWindow.isMarketOpen
              ? 'bg-purple-500/15 border-purple-500/30 text-purple-200'
              : 'bg-[#0B1117] border-white/10 text-slate-300'
          }`}
        >
          {currentWindow.isMarketOpen ? (
            <Unlock className="w-4 h-4 text-purple-400 shrink-0" />
          ) : (
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <div>
            <div className="font-semibold text-white flex items-center gap-1.5">
              <span>{currentWindow.windowLabel}</span>
              <span className="text-slate-500">·</span>
              <span className={currentWindow.isMarketOpen ? 'text-purple-300' : 'text-slate-400'}>
                {currentWindow.monthName}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{currentWindow.nextWindowHint}</div>
          </div>
        </div>
      </div>

      {/* MATCH OF THE DAY (PARTIDO DE HOY / PARTIDO DEL DÍA) */}
      {immediateNext && (
        <div className="bg-gradient-to-r from-emerald-950/40 via-[#13221C] to-[#121A24] border-2 border-emerald-500/50 rounded-2xl p-4 sm:p-5 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 px-3 py-1 bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded-bl-xl shadow-md">
            PARTIDO DE HOY
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                <TrophyIcon trophyId={immediateNext.trophy} size={32} />
              </div>

              <div className="min-w-0">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {immediateNext.comp} · {immediateNext.label}
                </div>
                <div className="text-base sm:text-lg font-bold text-white mt-0.5 flex items-center gap-2 truncate">
                  <span>{career.clubs[immediateNext.fix.homeClubId]?.name}</span>
                  <span className="text-slate-400 font-mono-num">vs</span>
                  <span>{career.clubs[immediateNext.fix.awayClubId]?.name}</span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Estadio {career.clubs[immediateNext.fix.homeClubId]?.stadium ?? 'Principal'} · {immediateNext.fix.homeClubId === career.userClubId ? 'Juegas de Local' : 'Juegas de Visitante'}
                </div>
              </div>
            </div>

            <button
              onClick={() => onPlayFixture(immediateNext.fix)}
              className="py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>JUGAR PARTIDO DE HOY</span>
            </button>
          </div>
        </div>
      )}

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'Todas las Competiciones' },
              { id: 'league', label: league.name },
              { id: 'euro', label: EURO_COMPETITION_META[activeEuroId].shortName },
              { id: 'cup', label: cup?.name ?? 'Copa Nacional' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setCompFilter(f.id)}
              className={`px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                compFilter === f.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: `Todos (${entries.length})` },
              { id: 'upcoming', label: `Próximos (${upcomingCount})` },
              { id: 'played', label: `Jugados (${playedCount})` },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === s.id ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Fixtures List */}
      <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No hay partidos para este filtro en la temporada actual.
          </div>
        ) : (
          <div className="divide-y divide-white/6">
            {filteredEntries.map((entry) => {
              const { fixture: fix } = entry;
              const isHome = fix.homeClubId === career.userClubId;
              const opponent = career.clubs[isHome ? fix.awayClubId : fix.homeClubId];
              if (!opponent) return null;

              const userGoals = isHome ? fix.homeGoals : fix.awayGoals;
              const oppGoals = isHome ? fix.awayGoals : fix.homeGoals;
              const userPens = isHome ? fix.penaltiesHome : fix.penaltiesAway;
              const oppPens = isHome ? fix.penaltiesAway : fix.penaltiesHome;

              let outcomeLabel = 'Pendiente';
              let outcomeClass = 'text-slate-400';
              if (fix.played) {
                if (userGoals > oppGoals || (userGoals === oppGoals && (userPens ?? 0) > (oppPens ?? 0))) {
                  outcomeLabel = 'Victoria';
                  outcomeClass = 'text-emerald-400 font-semibold';
                } else if (userGoals < oppGoals || (userGoals === oppGoals && (oppPens ?? 0) > (userPens ?? 0))) {
                  outcomeLabel = 'Derrota';
                  outcomeClass = 'text-rose-400 font-semibold';
                } else {
                  outcomeLabel = 'Empate';
                  outcomeClass = 'text-amber-400 font-semibold';
                }
              } else if (entry.isPlayableNow) {
                outcomeLabel = 'Disponible';
                outcomeClass = 'text-emerald-300 font-semibold';
              }

              return (
                <div
                  key={`${entry.comp}-${fix.id}`}
                  className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    entry.isPlayableNow ? 'bg-emerald-500/8' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TrophyIcon trophyId={entry.trophyId} size={24} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-200">{entry.compLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.roundLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isHome ? 'text-emerald-400' : 'text-sky-400'}>
                          {isHome ? 'Local' : 'Visitante'}
                        </span>
                        {getSeasonWindowInfo(fix.matchday, career.totalMatchdays).isMarketOpen && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            Mercado Abierto
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 mt-1">
                        <ClubCrest club={opponent} size={22} />
                        <span className="text-sm font-semibold text-white truncate">
                          {isHome ? 'vs ' : '@ '}
                          {opponent.name}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    {fix.played ? (
                      <div className="text-right font-mono-num">
                        <div className="text-base font-bold text-white">
                          {fix.homeGoals} - {fix.awayGoals}
                          {fix.penaltiesHome !== undefined && fix.penaltiesAway !== undefined && (
                            <span className="ml-1.5 text-[11px] text-amber-300">
                              ({fix.penaltiesHome}-{fix.penaltiesAway} pen.)
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] ${outcomeClass}`}>{outcomeLabel}</div>
                      </div>
                    ) : entry.isPlayableNow ? (
                      <button
                        onClick={() => onPlayFixture(fix)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Jugar Partido</span>
                      </button>
                    ) : (
                      <span className={`text-xs ${outcomeClass}`}>{outcomeLabel}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
