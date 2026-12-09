import React, { useEffect, useMemo, useState } from 'react';
import { Play, Zap, Trophy, ChevronLeft, ChevronRight } from 'lucide-react';
import { EURO_COMPETITION_META, getUserActiveEuroCompetition } from '../data/careerFactory';
import { CareerState, ChampionsLeagueState, EuropeanCompetitionId, Fixture, Player } from '../types/football';
import { computeCompetitionPlayerStats } from '../engine/competitionStats';
import { getSortedUclStandings } from '../engine/leagueSimulator';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { TrophyIcon } from './TrophyIcon';

interface ChampionsLeagueViewProps {
  career: CareerState;
  activeCompId?: EuropeanCompetitionId;
  onChangeCompId?: (id: EuropeanCompetitionId) => void;
  onPlayUclMatch: (fixture: Fixture) => void;
  onQuickSimUclRound: (compId: EuropeanCompetitionId) => void;
  onInspectPlayer: (player: Player) => void;
}

export const ChampionsLeagueView: React.FC<ChampionsLeagueViewProps> = ({
  career,
  activeCompId,
  onChangeCompId,
  onPlayUclMatch,
  onQuickSimUclRound,
  onInspectPlayer,
}) => {
  const defaultEuro = getUserActiveEuroCompetition(career);
  const [localCompId, setLocalCompId] = useState<EuropeanCompetitionId>(activeCompId ?? defaultEuro);
  const selectedCompId = activeCompId ?? localCompId;

  const setCompId = (id: EuropeanCompetitionId) => {
    setLocalCompId(id);
    onChangeCompId?.(id);
  };

  const comp: ChampionsLeagueState =
    selectedCompId === 'uel' && career.uel
      ? career.uel
      : selectedCompId === 'uecl' && career.uecl
      ? career.uecl
      : career.ucl;

  const { clubs, userClubId } = career;
  const [subTab, setSubTab] = useState<'table' | 'knockout' | 'scorers'>(
    comp.phase === 'league' ? 'table' : 'knockout'
  );
  const [viewUclMd, setViewUclMd] = useState<number>(comp.currentUclMatchday);

  useEffect(() => {
    setViewUclMd(comp.currentUclMatchday);
    setSubTab(comp.phase === 'league' ? 'table' : 'knockout');
  }, [comp.currentUclMatchday, comp.phase, selectedCompId]);

  const sortedStandings = useMemo(() => getSortedUclStandings(comp), [comp]);

  const currentRound =
    comp.phase === 'knockout' && comp.knockoutRounds.length > 0
      ? comp.knockoutRounds[comp.knockoutRounds.length - 1]
      : null;

  const activeUserFixture = useMemo(() => {
    if (comp.phase === 'league') {
      return (
        comp.leagueFixtures.find(
          (f) =>
            f.matchday === comp.currentUclMatchday &&
            !f.played &&
            (f.homeClubId === userClubId || f.awayClubId === userClubId)
        ) ?? null
      );
    }
    if (comp.phase === 'knockout' && currentRound) {
      return (
        currentRound.fixtures.find(
          (f) =>
            !f.played &&
            (!currentRound.isTwoLegged || f.leg === currentRound.currentLeg) &&
            (f.homeClubId === userClubId || f.awayClubId === userClubId)
        ) ?? null
      );
    }
    return null;
  }, [comp, currentRound, userClubId]);

  const roundFixtures = useMemo(() => {
    return comp.leagueFixtures.filter((f) => f.matchday === viewUclMd);
  }, [comp.leagueFixtures, viewUclMd]);

  const playerStats = useMemo(() => {
    const pSet = new Set(comp.participants);
    const allFixtures = [
      ...comp.leagueFixtures,
      ...comp.knockoutRounds.flatMap((r) => r.fixtures),
    ];
    return computeCompetitionPlayerStats(allFixtures, career.players, pSet);
  }, [career.players, comp]);

  const scorers = useMemo(() => {
    return [...playerStats]
      .sort((a, b) => {
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (b.assists !== a.assists) return b.assists - a.assists;
        return b.player.overall - a.player.overall;
      })
      .slice(0, 10);
  }, [playerStats]);

  const assisters = useMemo(() => {
    return [...playerStats]
      .sort((a, b) => {
        if (b.assists !== a.assists) return b.assists - a.assists;
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (b.player.attributes.pase !== a.player.attributes.pase) {
          return b.player.attributes.pase - a.player.attributes.pase;
        }
        return b.player.overall - a.player.overall;
      })
      .slice(0, 10);
  }, [playerStats]);

  const userInComp = comp.participants.includes(userClubId);
  const championClub = comp.championClubId ? clubs[comp.championClubId] : null;
  const meta = EURO_COMPETITION_META[selectedCompId];

  const theme =
    selectedCompId === 'uel'
      ? {
          gradient: 'from-[#1F0F06] via-[#2B1508] to-[#121A24]',
          border: 'border-orange-400/25',
          accentText: 'text-orange-300',
          btnBg: 'bg-orange-400 hover:bg-orange-300 text-slate-950',
          tabBg: 'bg-orange-400 text-slate-950',
          highlightRow: 'bg-orange-500/12',
          highlightBorder: 'border-orange-400/50',
        }
      : selectedCompId === 'uecl'
      ? {
          gradient: 'from-[#051F16] via-[#092C20] to-[#121A24]',
          border: 'border-emerald-400/25',
          accentText: 'text-emerald-300',
          btnBg: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950',
          tabBg: 'bg-emerald-400 text-slate-950',
          highlightRow: 'bg-emerald-500/12',
          highlightBorder: 'border-emerald-400/50',
        }
      : {
          gradient: 'from-[#060D24] via-[#0B173D] to-[#121A24]',
          border: 'border-blue-400/20',
          accentText: 'text-sky-300',
          btnBg: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
          tabBg: 'bg-sky-400 text-slate-950',
          highlightRow: 'bg-sky-500/12',
          highlightBorder: 'border-sky-400/50',
        };

  const simButtonLabel =
    comp.phase === 'league'
      ? `Simular Jornada ${comp.currentUclMatchday}`
      : currentRound?.isTwoLegged
      ? currentRound.currentLeg === 1
        ? 'Simular Ida'
        : 'Simular Vuelta'
      : 'Simular Final';

  const playButtonPrefix =
    comp.phase === 'league'
      ? `Jugar ${meta.shortName.split(' ')[0]}`
      : currentRound?.isTwoLegged
      ? currentRound.currentLeg === 1
        ? 'Jugar Ida'
        : 'Jugar Vuelta'
      : 'Jugar Final';

  const euroTabs: EuropeanCompetitionId[] = ['ucl', 'uel', 'uecl'];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* European Competition Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          {euroTabs.map((eid) => {
            const cState = eid === 'ucl' ? career.ucl : eid === 'uel' ? career.uel : career.uecl;
            if (!cState) return null;
            const userPlaysHere = cState.participants.includes(userClubId);
            const isActive = selectedCompId === eid;
            return (
              <button
                key={eid}
                onClick={() => setCompId(eid)}
                className={`inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  isActive ? theme.tabBg : 'text-slate-300 hover:text-white'
                }`}
              >
                <TrophyIcon trophyId={eid} size={18} />
                <span>{EURO_COMPETITION_META[eid].name}</span>
                {userPlaysHere && (
                  <span className={`text-[10px] ${isActive ? 'text-slate-900 font-bold' : 'text-emerald-400'}`}>
                    · Tu Club
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tournament Banner */}
      <div className={`bg-gradient-to-r ${theme.gradient} border ${theme.border} rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6`}>
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <TrophyIcon trophyId={selectedCompId} size={56} className="shrink-0" />
          <div>
            <div className={`text-xs font-medium ${theme.accentText}`}>
              Temporada {career.seasonLabel ?? '2026/27'} · {comp.participants.length} Clubes Europeos
            </div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight mt-0.5">
              {meta.name}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {comp.phase === 'league'
                ? `Fase de Liga — Jornada ${comp.currentUclMatchday} de 8`
                : comp.phase === 'knockout' && currentRound
                ? `${currentRound.roundName} — ${
                    currentRound.isTwoLegged
                      ? currentRound.currentLeg === 1
                        ? 'Partido de Ida'
                        : 'Partido de Vuelta'
                      : 'Partido Único'
                  }`
                : championClub
                ? `Campeón ${career.seasonLabel ?? '2026/27'}: ${championClub.name}`
                : 'Competición Finalizada'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {comp.phase !== 'finished' && (
            <>
              <button
                onClick={() => onQuickSimUclRound(selectedCompId)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>{simButtonLabel}</span>
              </button>

              {userInComp && activeUserFixture && (
                <button
                  onClick={() => onPlayUclMatch(activeUserFixture)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold ${theme.btnBg} rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {playButtonPrefix} vs{' '}
                    {clubs[
                      activeUserFixture.homeClubId === userClubId
                        ? activeUserFixture.awayClubId
                        : activeUserFixture.homeClubId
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

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full w-fit overflow-x-auto no-scrollbar">
        <button
          onClick={() => setSubTab('table')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'table' ? theme.tabBg : 'text-slate-300 hover:text-white'
          }`}
        >
          Fase de Liga ({comp.participants.length})
        </button>
        <button
          onClick={() => setSubTab('knockout')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'knockout' ? theme.tabBg : 'text-slate-300 hover:text-white'
          }`}
        >
          Cuadro Eliminatorio
        </button>
        <button
          onClick={() => setSubTab('scorers')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'scorers' ? theme.tabBg : 'text-slate-300 hover:text-white'
          }`}
        >
          Goleadores y Asistidores
        </button>
      </div>

      {subTab === 'table' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 36-team Swiss League Phase Table */}
          <div className="lg:col-span-8 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#0E151E]">
              <h3 className="text-sm font-semibold text-white">Tabla Única · {meta.shortName}</h3>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
                <span className="text-emerald-400">1-8 Octavos</span>
                <span className="text-sky-400">9-24 Play-offs</span>
                <span className="text-rose-400">25-36 Eliminados</span>
              </div>
            </div>
            <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-white/10 bg-[#0B1117] text-[11px] font-semibold text-slate-400">
                    <th className="py-2.5 pl-3 sm:pl-4 pr-2">Pos</th>
                    <th className="py-2.5 px-2">Club</th>
                    <th className="py-2.5 px-2 text-right">PJ</th>
                    <th className="py-2.5 px-2 text-right hidden sm:table-cell">G</th>
                    <th className="py-2.5 px-2 text-right hidden sm:table-cell">E</th>
                    <th className="py-2.5 px-2 text-right hidden sm:table-cell">P</th>
                    <th className="py-2.5 px-2 text-right">DG</th>
                    <th className="py-2.5 pl-2 pr-3 sm:pr-4 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {sortedStandings.map((cid, index) => {
                    const club = clubs[cid];
                    const st = comp.standings[cid];
                    if (!club || !st) return null;
                    const pos = index + 1;
                    const dg = st.gf - st.ga;
                    const isUser = cid === userClubId;

                    return (
                      <tr
                        key={cid}
                        className={`${
                          isUser ? theme.highlightRow : 'hover:bg-white/[0.03]'
                        } ${pos === 8 || pos === 24 ? 'border-b-2 border-white/15' : ''}`}
                      >
                        <td className="py-2 pl-3 sm:pl-4 pr-2 font-mono-num whitespace-nowrap">
                          <span className="font-semibold text-white">{pos}</span>
                          {pos <= 8 ? (
                            <span className="ml-1 sm:ml-1.5 text-[10px] font-semibold text-emerald-400">OCT</span>
                          ) : pos <= 24 ? (
                            <span className="ml-1 sm:ml-1.5 text-[10px] font-semibold text-sky-400">PO</span>
                          ) : (
                            <span className="ml-1 sm:ml-1.5 text-[10px] font-semibold text-rose-400/70">ELI</span>
                          )}
                        </td>
                        <td className="py-2 px-2 max-w-[160px] sm:max-w-none">
                          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                            <ClubCrest club={club} size={22} className="shrink-0" />
                            <span className={`font-medium truncate ${isUser ? `${theme.accentText} font-semibold` : 'text-white'}`}>
                              {club.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num text-slate-300">{st.played}</td>
                        <td className="py-2 px-2 text-right font-mono-num text-slate-300 hidden sm:table-cell">{st.won}</td>
                        <td className="py-2 px-2 text-right font-mono-num text-slate-300 hidden sm:table-cell">{st.drawn}</td>
                        <td className="py-2 px-2 text-right font-mono-num text-slate-300 hidden sm:table-cell">{st.lost}</td>
                        <td className="py-2 px-2 text-right font-mono-num text-slate-300">
                          {dg > 0 ? `+${dg}` : dg}
                        </td>
                        <td className="py-2 pl-2 pr-3 sm:pr-4 text-right font-mono-num font-bold text-white">
                          {st.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Matchday Fixtures */}
          <div className="lg:col-span-4 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#0E151E]">
              <span className="text-xs font-semibold text-white">Jornada {viewUclMd} / 8</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setViewUclMd(Math.max(1, viewUclMd - 1))}
                  disabled={viewUclMd <= 1}
                  className="p-1 rounded hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewUclMd(Math.min(8, viewUclMd + 1))}
                  disabled={viewUclMd >= 8}
                  className="p-1 rounded hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-white/5 max-h-[600px] overflow-y-auto">
              {roundFixtures.map((fix) => {
                const home = clubs[fix.homeClubId];
                const away = clubs[fix.awayClubId];
                if (!home || !away) return null;
                const involvesUser = home.id === userClubId || away.id === userClubId;

                return (
                  <div
                    key={fix.id}
                    className={`px-4 py-2.5 flex items-center justify-between text-xs ${
                      involvesUser ? theme.highlightRow : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 w-[38%] justify-end text-right">
                      <span className="truncate font-medium text-slate-200">{home.shortCode}</span>
                      <ClubCrest club={home} size={22} />
                    </div>
                    <div className="font-mono-num font-bold text-white px-2 text-center w-[24%]">
                      {fix.played ? `${fix.homeGoals} - ${fix.awayGoals}` : 'vs'}
                    </div>
                    <div className="flex items-center gap-2 w-[38%] text-left">
                      <ClubCrest club={away} size={22} />
                      <span className="truncate font-medium text-slate-200">{away.shortCode}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'knockout' && (
        <div className="bg-[#121A24] border border-white/8 rounded-xl p-6">
          {comp.knockoutRounds.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <TrophyIcon trophyId={selectedCompId} size={52} className="mx-auto" />
              <h3 className="font-display text-xl font-bold text-white">
                Fase Eliminatoria Pendiente
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Completa las 8 jornadas de la Fase de Liga: 1.º–8.º avanzan directo a Octavos y 9.º–24.º disputan los Play-offs a ida y vuelta.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
              {comp.knockoutRounds.map((round) => {
                const fixtureMap = new Map<string, Fixture>();
                round.fixtures.forEach((f) => fixtureMap.set(f.id, f));

                return (
                  <div key={round.roundName} className="space-y-3">
                    <div className="pb-2 border-b border-white/10 flex items-center justify-between gap-2">
                      <h3 className={`text-xs font-semibold ${theme.accentText} truncate`}>
                        {round.roundName}
                      </h3>
                      <span className="text-[10px] font-mono-num text-slate-400 shrink-0">
                        {round.isTwoLegged ? `Ida/Vuelta` : 'Único'}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {(round.ties ?? []).map((tie) => {
                        const leg1 = fixtureMap.get(tie.leg1FixtureId);
                        const leg2 = tie.leg2FixtureId ? fixtureMap.get(tie.leg2FixtureId) : undefined;
                        const seedClub = clubs[tie.homeClubId];
                        const otherClub = clubs[tie.awayClubId];
                        if (!seedClub || !otherClub || !leg1) return null;

                        const seedAgg = (leg1.played ? leg1.awayGoals : 0) + (leg2?.played ? leg2.homeGoals : 0);
                        const otherAgg = (leg1.played ? leg1.homeGoals : 0) + (leg2?.played ? leg2.awayGoals : 0);
                        const hasAnyScore = leg1.played || Boolean(leg2?.played);
                        const userTie = seedClub.id === userClubId || otherClub.id === userClubId;

                        return (
                          <div
                            key={tie.tieId}
                            className={`bg-[#0B1117] border rounded-lg p-3 space-y-2 text-xs ${
                              userTie ? theme.highlightBorder : 'border-white/8'
                            }`}
                          >
                            {/* Seeded Club (Leg 2 host) */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <ClubCrest club={seedClub} size={18} />
                                <span
                                  className={`truncate font-medium ${
                                    tie.winnerClubId === seedClub.id
                                      ? 'text-emerald-400 font-semibold'
                                      : tie.winnerClubId
                                      ? 'text-slate-500'
                                      : 'text-white'
                                  }`}
                                >
                                  {seedClub.shortCode}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 font-mono-num text-[11px] shrink-0">
                                {round.isTwoLegged ? (
                                  <>
                                    <span className="text-slate-400 w-4 text-center">
                                      {leg1.played ? leg1.awayGoals : '—'}
                                    </span>
                                    <span className="text-slate-400 w-4 text-center">
                                      {leg2?.played ? leg2.homeGoals : '—'}
                                    </span>
                                    <span className="font-bold text-white w-5 text-right border-l border-white/10 pl-1.5">
                                      {hasAnyScore ? seedAgg : '—'}
                                    </span>
                                  </>
                                ) : (
                                  <span className="font-bold text-white">
                                    {leg1.played ? leg1.homeGoals : '—'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Unseeded Club (Leg 1 host) */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <ClubCrest club={otherClub} size={18} />
                                <span
                                  className={`truncate font-medium ${
                                    tie.winnerClubId === otherClub.id
                                      ? 'text-emerald-400 font-semibold'
                                      : tie.winnerClubId
                                      ? 'text-slate-500'
                                      : 'text-white'
                                  }`}
                                >
                                  {otherClub.shortCode}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 font-mono-num text-[11px] shrink-0">
                                {round.isTwoLegged ? (
                                  <>
                                    <span className="text-slate-400 w-4 text-center">
                                      {leg1.played ? leg1.homeGoals : '—'}
                                    </span>
                                    <span className="text-slate-400 w-4 text-center">
                                      {leg2?.played ? leg2.awayGoals : '—'}
                                    </span>
                                    <span className="font-bold text-white w-5 text-right border-l border-white/10 pl-1.5">
                                      {hasAnyScore ? otherAgg : '—'}
                                    </span>
                                  </>
                                ) : (
                                  <span className="font-bold text-white">
                                    {leg1.played ? leg1.awayGoals : '—'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {tie.penaltiesScore && tie.penaltiesWinner && (
                              <div className="pt-1 border-t border-white/5 text-[10px] text-amber-300 font-medium flex items-center justify-between">
                                <span>Penaltis ({tie.penaltiesScore})</span>
                                <span>{clubs[tie.penaltiesWinner]?.shortCode}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'scorers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Top Scorers */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Goleadores · {meta.shortName} {career.seasonLabel ?? '2026/27'}
              </h3>
              <span className={`text-[11px] font-medium ${theme.accentText}`}>{selectedCompId.toUpperCase()}</span>
            </div>
            <div className="divide-y divide-white/5">
              {scorers.map((entry, idx) => {
                const p = entry.player;
                const c = clubs[p.clubId];
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectPlayer(p)}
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
                      <span className={`text-sm font-bold ${theme.accentText}`}>{entry.goals} goles</span>
                      <span className="text-slate-400 ml-2">({entry.assists} A)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Assisters */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Asistidores · {meta.shortName} {career.seasonLabel ?? '2026/27'}
              </h3>
              <span className="text-[11px] font-medium text-emerald-400">{selectedCompId.toUpperCase()}</span>
            </div>
            <div className="divide-y divide-white/5">
              {assisters.map((entry, idx) => {
                const p = entry.player;
                const c = clubs[p.clubId];
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectPlayer(p)}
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
