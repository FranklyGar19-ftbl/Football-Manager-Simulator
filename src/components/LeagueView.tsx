import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CareerState, Player } from '../types/football';
import { computeCompetitionPlayerStats } from '../engine/competitionStats';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { getLeagueTrophyId, TROPHY_META, TrophyIcon } from './TrophyIcon';

interface LeagueViewProps {
  career: CareerState;
  onInspectPlayer: (player: Player) => void;
}

export const LeagueView: React.FC<LeagueViewProps> = ({ career, onInspectPlayer }) => {
  const [selectedLeagueId, setSelectedLeagueId] = useState(career.activeLeagueId);
  const [viewMatchday, setViewMatchday] = useState(career.currentMatchday);
  const [statTab, setStatTab] = useState<'goals' | 'assists'>('goals');

  const league = career.leagues.find((l) => l.id === selectedLeagueId) ?? career.leagues[0];
  const leagueTrophyId = getLeagueTrophyId(league.id);

  const leagueClubs = useMemo(() => {
    return Object.values(career.clubs)
      .filter((c) => c.leagueId === selectedLeagueId)
      .sort((a, b) => {
        if (b.standings.points !== a.standings.points) return b.standings.points - a.standings.points;
        const dgA = a.standings.gf - a.standings.ga;
        const dgB = b.standings.gf - b.standings.ga;
        if (dgB !== dgA) return dgB - dgA;
        return b.standings.gf - a.standings.gf;
      });
  }, [career.clubs, selectedLeagueId]);

  const maxMatchday = (leagueClubs.length - 1) * 2;
  const clampedMatchday = Math.max(1, Math.min(maxMatchday, viewMatchday));

  const matchdayFixtures = useMemo(() => {
    return career.fixtures.filter(
      (f) => f.leagueId === selectedLeagueId && f.matchday === clampedMatchday
    );
  }, [career.fixtures, selectedLeagueId, clampedMatchday]);

  const leaguePlayerStats = useMemo(() => {
    const clubIds = new Set(leagueClubs.map((c) => c.id));
    const leagueFixtures = career.fixtures.filter((f) => f.leagueId === selectedLeagueId);
    return computeCompetitionPlayerStats(leagueFixtures, career.players, clubIds);
  }, [career.fixtures, career.players, leagueClubs, selectedLeagueId]);

  const topScorers = useMemo(() => {
    return [...leaguePlayerStats]
      .sort((a, b) => {
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (b.assists !== a.assists) return b.assists - a.assists;
        return b.player.overall - a.player.overall;
      })
      .slice(0, 8);
  }, [leaguePlayerStats]);

  const topAssisters = useMemo(() => {
    return [...leaguePlayerStats]
      .sort((a, b) => {
        if (b.assists !== a.assists) return b.assists - a.assists;
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (b.player.attributes.pase !== a.player.attributes.pase) {
          return b.player.attributes.pase - a.player.attributes.pase;
        }
        return b.player.overall - a.player.overall;
      })
      .slice(0, 8);
  }, [leaguePlayerStats]);

  const activeLeaderboard = statTab === 'goals' ? topScorers : topAssisters;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* League Switcher with Licensed League Trophy */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#121A24] border border-white/8 rounded-xl px-4 sm:px-5 py-3.5 sm:py-4">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <TrophyIcon trophyId={leagueTrophyId} size={50} className="shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-white truncate">{league.name}</h2>
            <p className="text-xs text-slate-400 truncate">
              {league.country} · {TROPHY_META[leagueTrophyId].subtitle} · {leagueClubs.length} clubes
            </p>
          </div>
        </div>

        <div className="flex sm:flex-wrap items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          {career.leagues.map((l) => (
            <button
              key={l.id}
              onClick={() => {
                setSelectedLeagueId(l.id);
                setViewMatchday(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                l.id === selectedLeagueId
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <TrophyIcon trophyId={getLeagueTrophyId(l.id)} size={16} />
              <span>{l.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Standings Table */}
        <div className="lg:col-span-8 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">Clasificación</h3>
            <div className="flex items-center gap-3 sm:gap-4 text-[11px] text-slate-400">
              <span className="text-emerald-400 font-medium">UCL: Champions</span>
              <span className="text-sky-400 font-medium">UEL: Europa</span>
              <span className="text-rose-400 font-medium">DES: Descenso</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-[#0E151E] text-[11px] font-semibold text-slate-400">
                  <th className="py-2.5 pl-3 sm:pl-4 pr-2 w-12">Pos</th>
                  <th className="py-2.5 px-2">Club</th>
                  <th className="py-2.5 px-2 text-right">PJ</th>
                  <th className="py-2.5 px-2 text-right hidden sm:table-cell">G</th>
                  <th className="py-2.5 px-2 text-right hidden sm:table-cell">E</th>
                  <th className="py-2.5 px-2 text-right hidden sm:table-cell">P</th>
                  <th className="py-2.5 px-2 text-right hidden md:table-cell">GF</th>
                  <th className="py-2.5 px-2 text-right hidden md:table-cell">GC</th>
                  <th className="py-2.5 px-2 text-right">DG</th>
                  <th className="py-2.5 pl-2 pr-3 sm:pr-2 text-right">Pts</th>
                  <th className="py-2.5 pl-2 pr-4 text-right hidden sm:table-cell">Forma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {leagueClubs.map((club, index) => {
                  const pos = index + 1;
                  const isUser = club.id === career.userClubId;
                  const dg = club.standings.gf - club.standings.ga;

                  let zoneLabel = '';
                  let zoneClass = 'text-slate-400';
                  if (pos <= league.championsSpots) {
                    zoneLabel = 'UCL';
                    zoneClass = 'text-emerald-400';
                  } else if (pos <= league.championsSpots + league.europaSpots) {
                    zoneLabel = 'UEL';
                    zoneClass = 'text-sky-400';
                  } else if (pos > leagueClubs.length - league.relegationSpots) {
                    zoneLabel = 'DES';
                    zoneClass = 'text-rose-400';
                  }

                  return (
                    <tr
                      key={club.id}
                      className={isUser ? 'bg-emerald-500/10' : 'hover:bg-white/[0.03]'}
                    >
                      <td className="py-2.5 pl-3 sm:pl-4 pr-2 font-mono-num whitespace-nowrap">
                        <span className="font-semibold text-white">{pos}</span>
                        {zoneLabel && (
                          <span className={`ml-1 sm:ml-1.5 text-[10px] font-semibold ${zoneClass}`}>
                            {zoneLabel}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 max-w-[155px] sm:max-w-none">
                        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                          <ClubCrest club={club} size={22} className="shrink-0" />
                          <span className={`font-medium truncate ${isUser ? 'text-emerald-300 font-semibold' : 'text-white'}`}>
                            {club.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{club.standings.played}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300 hidden sm:table-cell">{club.standings.won}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300 hidden sm:table-cell">{club.standings.drawn}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300 hidden sm:table-cell">{club.standings.lost}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300 hidden md:table-cell">{club.standings.gf}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300 hidden md:table-cell">{club.standings.ga}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">
                        {dg > 0 ? `+${dg}` : dg}
                      </td>
                      <td className="py-2.5 pl-2 pr-3 sm:pr-2 text-right font-mono-num font-bold text-white">
                        {club.standings.points}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right font-mono-num hidden sm:table-cell">
                        {club.standings.form.length === 0 ? (
                          <span className="text-slate-600">—</span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            {club.standings.form.map((f, i) => (
                              <span
                                key={i}
                                className={`font-semibold ${
                                  f === 'G' ? 'text-emerald-400' : f === 'E' ? 'text-amber-400' : 'text-rose-400'
                                }`}
                              >
                                {f}
                              </span>
                            ))}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Matchday Fixtures & Top Scorers */}
        <div className="lg:col-span-4 space-y-6">
          {/* Fixtures Browser */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#0E151E]">
              <span className="text-xs font-semibold text-white">
                Jornada {clampedMatchday} / {maxMatchday}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setViewMatchday(Math.max(1, clampedMatchday - 1))}
                  disabled={clampedMatchday <= 1}
                  className="p-1 rounded hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                  aria-label="Jornada anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMatchday(Math.min(maxMatchday, clampedMatchday + 1))}
                  disabled={clampedMatchday >= maxMatchday}
                  className="p-1 rounded hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                  aria-label="Jornada siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-white/5">
              {matchdayFixtures.map((fix) => {
                const home = career.clubs[fix.homeClubId];
                const away = career.clubs[fix.awayClubId];
                if (!home || !away) return null;
                const involvesUser = home.id === career.userClubId || away.id === career.userClubId;

                return (
                  <div
                    key={fix.id}
                    className={`px-4 py-2.5 flex items-center justify-between text-xs ${
                      involvesUser ? 'bg-emerald-500/8' : ''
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

          {/* Top Scorers & Assisters */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-white">Líderes en Liga</h3>
              <div className="flex items-center gap-1 p-0.5 bg-[#0B1117] border border-white/10 rounded-md">
                <button
                  onClick={() => setStatTab('goals')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                    statTab === 'goals'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Goleadores
                </button>
                <button
                  onClick={() => setStatTab('assists')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                    statTab === 'assists'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Asistidores
                </button>
              </div>
            </div>
            <div className="divide-y divide-white/5">
              {activeLeaderboard.map((entry, idx) => {
                const p = entry.player;
                const club = career.clubs[p.clubId];
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectPlayer(p)}
                    className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num text-slate-500 w-4">{idx + 1}</span>
                      <PlayerAvatar player={p} club={club} size={30} />
                      <div className="min-w-0">
                        <div className="font-medium text-white truncate">{p.shortName}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          {club && <ClubCrest club={club} size={14} />}
                          <span>{club?.shortCode} · {p.position}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono-num shrink-0">
                      {statTab === 'goals' ? (
                        <>
                          <span className="font-bold text-emerald-400">{entry.goals} G</span>
                          <span className="text-slate-500 ml-1.5">({entry.assists} A)</span>
                        </>
                      ) : (
                        <>
                          <span className="font-bold text-sky-400">{entry.assists} A</span>
                          <span className="text-slate-500 ml-1.5">({entry.goals} G)</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
