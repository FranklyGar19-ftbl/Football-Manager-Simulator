import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, ArrowRight, Award, UserCheck, CheckCircle2, Lock } from 'lucide-react';
import { CareerState, EuropeanCompetitionId, Player } from '../types/football';
import {
  computeIndividualAwardRaces,
  evaluateManagerAchievements,
  MANAGER_ACHIEVEMENTS,
} from '../engine/competitionStats';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { AwardIcon } from './AwardIcon';
import { TROPHY_META, TrophyIcon, TrophyId } from './TrophyIcon';

interface TrophiesViewProps {
  career: CareerState;
  onOpenCompetition: (mode: 'ucl' | 'leagues' | 'cup', euroComp?: EuropeanCompetitionId) => void;
  onInspectPlayer?: (player: Player) => void;
  initialSubTab?: 'club' | 'individual' | 'manager';
}

const INTERNATIONAL_AND_LEAGUE_TROPHIES: TrophyId[] = [
  'ucl',
  'uel',
  'uecl',
  'laliga',
  'premier',
  'seriea',
  'bundesliga',
  'ligue1',
  'sudamerica',
  'mls',
  'saudi',
];

const NATIONAL_CUP_TROPHIES: TrophyId[] = [
  'copa_rey',
  'fa_cup',
  'coppa_italia',
  'dfb_pokal',
  'coupe_france',
  'copa_conmebol',
  'leagues_cup',
  'kings_cup',
];

export const TrophiesView: React.FC<TrophiesViewProps> = ({
  career,
  onOpenCompetition,
  onInspectPlayer,
  initialSubTab = 'club',
}) => {
  const [viewMode, setViewMode] = useState<'club' | 'individual' | 'manager'>(initialSubTab);
  useEffect(() => {
    setViewMode(initialSubTab);
  }, [initialSubTab]);
  const userClub = career.clubs[career.userClubId];
  const cabinet = career.trophyCabinet ?? [];
  const awardHistory = career.awardHistory ?? [];

  const awardRaces = useMemo(() => computeIndividualAwardRaces(career), [career]);

  const getLeagueLeaderIfFinished = (leagueId: string) => {
    if (career.currentMatchday <= career.totalMatchdays) return null;
    const clubs = Object.values(career.clubs)
      .filter((c) => c.leagueId === leagueId)
      .sort((a, b) => {
        if (b.standings.points !== a.standings.points) return b.standings.points - a.standings.points;
        const dgA = a.standings.gf - a.standings.ga;
        const dgB = b.standings.gf - b.standings.ga;
        return dgB !== dgA ? dgB - dgA : b.standings.gf - a.standings.gf;
      });
    return clubs[0] ?? null;
  };

  const getTrophyStatus = (
    trophyId: TrophyId
  ): { championId?: string; statusText: string; target: 'ucl' | 'leagues' | 'cup'; euroComp?: EuropeanCompetitionId } => {
    if (trophyId === 'ucl' || trophyId === 'uel' || trophyId === 'uecl') {
      const comp = trophyId === 'ucl' ? career.ucl : trophyId === 'uel' ? career.uel : career.uecl;
      if (comp?.phase === 'finished' && comp.championClubId) {
        return {
          championId: comp.championClubId,
          statusText: `Campeón ${career.seasonLabel}: ${career.clubs[comp.championClubId]?.name ?? ''}`,
          target: 'ucl',
          euroComp: trophyId,
        };
      }
      const roundLabel = !comp
        ? 'Programada'
        : comp.phase === 'league'
        ? `Fase de Liga · J${comp.currentUclMatchday}/8`
        : comp.knockoutRounds[comp.knockoutRounds.length - 1]?.roundName ?? 'Eliminatorias';
      return { statusText: `En disputa · ${roundLabel}`, target: 'ucl', euroComp: trophyId };
    }

    if (NATIONAL_CUP_TROPHIES.includes(trophyId)) {
      const leagueMap: Record<string, string> = {
        copa_rey: 'laliga',
        fa_cup: 'premier',
        coppa_italia: 'seriea',
        dfb_pokal: 'bundesliga',
        coupe_france: 'ligue1',
        copa_conmebol: 'sudamerica',
        leagues_cup: 'mls',
        kings_cup: 'saudi',
      };
      const cup = career.cups?.[leagueMap[trophyId]];
      if (cup?.phase === 'finished' && cup.championClubId) {
        return {
          championId: cup.championClubId,
          statusText: `Campeón ${career.seasonLabel}: ${career.clubs[cup.championClubId]?.name ?? ''}`,
          target: 'cup',
        };
      }
      const curr = cup?.rounds[cup.rounds.length - 1]?.roundName ?? 'En curso';
      return { statusText: `En disputa · ${curr}`, target: 'cup' };
    }

    // League trophy
    const champ = getLeagueLeaderIfFinished(trophyId);
    if (champ) {
      return {
        championId: champ.id,
        statusText: `Campeón ${career.seasonLabel}: ${champ.name}`,
        target: 'leagues',
      };
    }
    return {
      statusText: `Jornada ${Math.min(career.currentMatchday, career.totalMatchdays)}/${career.totalMatchdays}`,
      target: 'leagues',
    };
  };

  const mgrProfile = career.managerProfile ?? {
    name: career.managerName || 'Entrenador',
    matchesManaged: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    clubsManaged: [career.userClubId],
    trophiesWon: [],
    unlockedAchievements: [],
    transfersSigned: 0,
  };
  const unlockedAchievementIds = new Set(
    evaluateManagerAchievements({ ...career, managerProfile: mgrProfile })
  );
  const winRate =
    mgrProfile.matchesManaged > 0
      ? Math.round((mgrProfile.wins / mgrProfile.matchesManaged) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Segmented Switch: Club Trophies vs Individual Awards vs Manager Trophies & Achievements */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          <button
            onClick={() => setViewMode('club')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              viewMode === 'club' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Trofeos de Club</span>
          </button>
          <button
            onClick={() => setViewMode('manager')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              viewMode === 'manager' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Entrenador y Logros ({mgrProfile.trophiesWon.length})</span>
          </button>
          <button
            onClick={() => setViewMode('individual')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              viewMode === 'individual' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Premios Individuales</span>
          </button>
        </div>
      </div>

      {viewMode === 'club' ? (
        <>
      {/* Club Career Palmarés Banner */}
      <div className="bg-gradient-to-r from-[#1A1409] via-[#171C28] to-[#121A24] border border-amber-400/20 rounded-xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 sm:pb-5 border-b border-white/10">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <ClubCrest club={userClub} size={48} className="shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-amber-300 truncate">
                Vitrina Oficial · {userClub.name}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Palmarés y Trofeos Licenciados
              </h2>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-[11px] text-slate-400">Títulos conquistados</div>
            <div className="font-mono-num text-3xl font-bold text-amber-300">{cabinet.length}</div>
          </div>
        </div>

        {cabinet.length === 0 ? (
          <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                Aún no has levantado un trofeo en tu carrera con {userClub.name}. Compite en Liga, Copa o UEFA Champions League para inaugurar la vitrina.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onOpenCompetition('cup')}
                className="px-3.5 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ir a la Copa
              </button>
              <button
                onClick={() => onOpenCompetition('ucl')}
                className="px-3.5 py-2 text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ir a Champions
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
            {cabinet.map((record) => {
              const club = career.clubs[record.clubId] ?? userClub;
              return (
                <div
                  key={record.id}
                  className="bg-[#0B1117]/80 border border-amber-400/25 rounded-xl p-4 flex items-center gap-4"
                >
                  <TrophyIcon trophyId={record.trophyId as TrophyId} size={56} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-num text-amber-300 font-semibold">
                      Temporada {record.season}
                    </div>
                    <div className="font-display text-lg font-bold text-white truncate">
                      {record.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-300">
                      <ClubCrest club={club} size={16} />
                      <span className="truncate">{club.name}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* European & World League Official Trophies */}
      <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Competiciones UEFA y Ligas Mundiales Oficiales
          </h3>
          <span className="text-xs text-slate-400">{INTERNATIONAL_AND_LEAGUE_TROPHIES.length} Trofeos Oficiales</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
          {INTERNATIONAL_AND_LEAGUE_TROPHIES.map((tid) => {
            const meta = TROPHY_META[tid];
            const info = getTrophyStatus(tid);
            const champClub = info.championId ? career.clubs[info.championId] : null;
            return (
              <div
                key={tid}
                className="bg-[#0B1117] border border-white/8 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <TrophyIcon trophyId={tid} size={70} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xl font-bold text-white leading-tight truncate">
                      {meta.title}
                    </div>
                    <div className="text-xs text-amber-300/90 mt-0.5">{meta.subtitle}</div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1.5">
                      {champClub && <ClubCrest club={champClub} size={15} />}
                      <span className="truncate">{info.statusText}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onOpenCompetition(info.target, info.euroComp)}
                  className="p-2 rounded-lg bg-white/6 hover:bg-white/14 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
                  aria-label={`Abrir ${meta.title}`}
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* National Cup Official Trophies */}
      <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Copas Nacionales Licenciadas
          </h3>
          <span className="text-xs text-slate-400">{NATIONAL_CUP_TROPHIES.length} Copas Mundiales</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
          {NATIONAL_CUP_TROPHIES.map((tid) => {
            const meta = TROPHY_META[tid];
            const info = getTrophyStatus(tid);
            const champClub = info.championId ? career.clubs[info.championId] : null;
            return (
              <div
                key={tid}
                className="bg-[#0B1117] border border-white/8 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <TrophyIcon trophyId={tid} size={70} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xl font-bold text-white leading-tight truncate">
                      {meta.title}
                    </div>
                    <div className="text-xs text-amber-300/90 mt-0.5">{meta.subtitle}</div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1.5">
                      {champClub && <ClubCrest club={champClub} size={15} />}
                      <span className="truncate">{info.statusText}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onOpenCompetition('cup')}
                  className="p-2 rounded-lg bg-white/6 hover:bg-white/14 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
                  aria-label={`Abrir ${meta.title}`}
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
        </>
      ) : viewMode === 'manager' ? (
        <div className="space-y-6">
          {/* Manager Dossier Header */}
          <div className="bg-gradient-to-r from-[#0B1F19] via-[#131C27] to-[#121A24] border border-emerald-500/25 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div className="flex items-center gap-4">
                <ClubCrest club={userClub} size={56} />
                <div>
                  <div className="text-xs font-semibold text-emerald-400">
                    Hoja de Servicios del Director Técnico
                  </div>
                  <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                    {career.managerName || mgrProfile.name}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Club actual: {userClub.name} · Temporada {career.seasonLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Títulos del DT</div>
                  <div className="font-mono-num text-3xl font-bold text-amber-300">
                    {mgrProfile.trophiesWon.length}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Efectividad</div>
                  <div className="font-mono-num text-3xl font-bold text-emerald-400">{winRate}%</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div className="bg-[#0B1117]/80 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Partidos</div>
                <div className="font-mono-num text-xl font-bold text-white mt-0.5">{mgrProfile.matchesManaged}</div>
              </div>
              <div className="bg-[#0B1117]/80 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Victorias</div>
                <div className="font-mono-num text-xl font-bold text-emerald-400 mt-0.5">{mgrProfile.wins}</div>
              </div>
              <div className="bg-[#0B1117]/80 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Empates</div>
                <div className="font-mono-num text-xl font-bold text-amber-300 mt-0.5">{mgrProfile.draws}</div>
              </div>
              <div className="bg-[#0B1117]/80 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Derrotas</div>
                <div className="font-mono-num text-xl font-bold text-rose-400 mt-0.5">{mgrProfile.losses}</div>
              </div>
              <div className="bg-[#0B1117]/80 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Goles a Favor</div>
                <div className="font-mono-num text-xl font-bold text-white mt-0.5">{mgrProfile.goalsFor}</div>
              </div>
              <div className="bg-[#0B1117]/80 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Clubes Dirigidos</div>
                <div className="font-mono-num text-xl font-bold text-sky-400 mt-0.5">{mgrProfile.clubsManaged.length}</div>
              </div>
            </div>
          </div>

          {/* Manager Trophies & Clubs Managed */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Palmarés Personal del Entrenador</h3>
                <span className="text-xs text-slate-400">{mgrProfile.trophiesWon.length} Títulos</span>
              </div>
              {mgrProfile.trophiesWon.length === 0 ? (
                <div className="p-8 text-xs text-slate-400">
                  Conquista títulos de Liga, Copa Nacional o competiciones europeas con cualquier club para construir tu vitrina personal de entrenador.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-5">
                  {mgrProfile.trophiesWon.map((tr) => {
                    const c = career.clubs[tr.clubId];
                    return (
                      <div
                        key={tr.id}
                        className="bg-[#0B1117] border border-amber-400/25 rounded-xl p-3.5 flex items-center gap-3.5"
                      >
                        <TrophyIcon trophyId={tr.trophyId as TrophyId} size={46} className="shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono-num font-semibold text-amber-300">
                            Temporada {tr.season}
                          </div>
                          <div className="font-display text-base font-bold text-white truncate">
                            {tr.title}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                            {c && <ClubCrest club={c} size={14} />}
                            <span className="truncate">{tr.clubName}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Trayectoria de Banquillos</h3>
                <span className="text-xs text-slate-400">{mgrProfile.clubsManaged.length} Clubes</span>
              </div>
              <div className="divide-y divide-white/6">
                {mgrProfile.clubsManaged.map((cid) => {
                  const c = career.clubs[cid];
                  if (!c) return null;
                  const lg = career.leagues.find((l) => l.id === c.leagueId);
                  return (
                    <div key={cid} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ClubCrest club={c} size={30} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{c.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{lg?.name ?? ''}</div>
                        </div>
                      </div>
                      {cid === career.userClubId && (
                        <span className="text-[11px] font-semibold text-emerald-400 shrink-0">Club Actual</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Manager Career Achievements */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Logros e Hitos de Carrera</h3>
              <span className="text-xs text-emerald-400 font-semibold">
                {unlockedAchievementIds.size} / {MANAGER_ACHIEVEMENTS.length} Desbloqueados
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 p-5">
              {MANAGER_ACHIEVEMENTS.map((ach) => {
                const unlocked = unlockedAchievementIds.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-4 space-y-2 transition-colors ${
                      unlocked
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : 'bg-[#0B1117]/70 border-white/8 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${
                          unlocked ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {unlocked ? 'Desbloqueado' : 'Bloqueado'}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </div>
                    <div className="font-display text-base font-bold text-white leading-snug">
                      {ach.title}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{ach.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Individual Awards Header Banner */}
          <div className="bg-gradient-to-r from-[#1D1508] via-[#141A26] to-[#121A24] border border-amber-400/25 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <AwardIcon awardId="ballon_dor" size={58} />
              <div>
                <div className="text-xs font-medium text-amber-300">
                  Gala Oficial de Premios · Temporada {career.seasonLabel ?? '2026/27'}
                </div>
                <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                  Premios Individuales
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Clasificación en tiempo real al Balón de Oro, Bota de Oro, Asistencias, Yashin y MVP Champions. Se entregan oficialmente al cierre de cada temporada.
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-[11px] text-slate-400">Premios entregados</div>
              <div className="font-mono-num text-3xl font-bold text-amber-300">{awardHistory.length}</div>
            </div>
          </div>

          {/* 5 Individual Award Cards (Balón de Oro secret until October Gala) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {awardRaces.map((race) => {
              if (race.awardId === 'ballon_dor') {
                const deliveredBallon = awardHistory.filter((a) => a.awardId === 'ballon_dor');
                const lastWinner = deliveredBallon[0];
                const pending = career.pendingBallonDor;
                return (
                  <div
                    key={race.awardId}
                    className="bg-[#121A24] border border-amber-400/25 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div className="px-5 py-4 border-b border-white/10 bg-[#0E151E] flex items-center gap-3.5">
                      <AwardIcon awardId="ballon_dor" size={48} />
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-bold text-white truncate">
                          Balón de Oro
                        </h3>
                        <p className="text-[11px] text-amber-300 truncate">
                          Ceremonia Secreta · Entrega Oficial en Octubre
                        </p>
                      </div>
                    </div>

                    <div className="p-5 space-y-3 text-xs flex-1 flex flex-col justify-center">
                      <div className="bg-[#0B1117] border border-white/8 rounded-lg p-4 space-y-1.5">
                        <div className="font-semibold text-white">
                          Votación cerrada hasta la Gala de Octubre
                        </div>
                        <p className="text-slate-400 leading-relaxed">
                          El ganador no se muestra por adelantado. Se decide en octubre según las estadísticas oficiales de los jugadores (goles, asistencias, valoración media, porterías a cero y títulos conquistados) y queda registrado en su ficha personal.
                        </p>
                        {pending && (
                          <div className="pt-2 text-[11px] font-semibold text-amber-300">
                            Pendiente de entrega · Temporada {pending.seasonLabel} (se revelará en Octubre · Jornada 9)
                          </div>
                        )}
                      </div>

                      {lastWinner && (
                        <div
                          onClick={() => {
                            const p = career.players[lastWinner.playerId];
                            if (p) onInspectPlayer?.(p);
                          }}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-amber-400/8 border border-amber-400/25 cursor-pointer hover:bg-amber-400/12"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[11px] font-semibold text-amber-300 shrink-0">
                              Último ganador ({lastWinner.season}):
                            </span>
                            <span className="font-bold text-white truncate">
                              {lastWinner.playerName}
                            </span>
                          </div>
                          <span className="font-mono-num text-[11px] text-amber-200 shrink-0">
                            {lastWinner.statLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              const leader = race.candidates[0];
              const runnerUps = race.candidates.slice(1);
              const leaderClub = leader ? career.clubs[leader.player.clubId] : undefined;

              return (
                <div
                  key={race.awardId}
                  className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div className="px-5 py-4 border-b border-white/10 bg-[#0E151E] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <AwardIcon awardId={race.awardId} size={46} />
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-bold text-white truncate">
                          {race.title}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate">
                          {race.subtitle} · {race.criteria}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* #1 Current Leader */}
                  {leader && (
                    <div
                      onClick={() => onInspectPlayer?.(leader.player)}
                      className="px-5 py-4 bg-amber-400/[0.05] border-b border-white/6 flex items-center justify-between gap-4 hover:bg-amber-400/[0.09] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="font-mono-num text-sm font-bold text-amber-300 w-5 shrink-0">
                          1.º
                        </span>
                        <PlayerAvatar player={leader.player} club={leaderClub} size={44} />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {leader.player.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5">
                            {leaderClub && <ClubCrest club={leaderClub} size={15} />}
                            <span className="truncate">{leaderClub?.name}</span>
                            <span aria-hidden="true">·</span>
                            <span>{leader.player.position}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-bold text-amber-300">
                          {leader.statLabel}
                        </div>
                        <div className="text-[11px] text-slate-400">{leader.breakdown}</div>
                      </div>
                    </div>
                  )}

                  {/* #2 & #3 Contenders */}
                  <div className="divide-y divide-white/5">
                    {runnerUps.map((cand, idx) => {
                      const candClub = career.clubs[cand.player.clubId];
                      return (
                        <div
                          key={cand.player.id}
                          onClick={() => onInspectPlayer?.(cand.player)}
                          className="px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.03] cursor-pointer text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono-num text-slate-500 w-5 shrink-0">
                              {idx + 2}.º
                            </span>
                            <PlayerAvatar player={cand.player} club={candClub} size={30} />
                            <div className="min-w-0">
                              <div className="font-medium text-slate-100 truncate">
                                {cand.player.shortName}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                {candClub && <ClubCrest club={candClub} size={13} />}
                                <span className="truncate">{candClub?.shortCode} · {cand.player.position}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-mono-num shrink-0">
                            <div className="font-semibold text-slate-200">{cand.statLabel}</div>
                            <div className="text-[10px] text-slate-500">{cand.breakdown}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Historical Winners Archive */}
          <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Historial de Galardonados
              </h3>
              <span className="text-xs text-slate-400">Ganadores Oficiales por Temporada</span>
            </div>

            {awardHistory.length === 0 ? (
              <div className="p-6 text-xs text-slate-400">
                Al finalizar la temporada {career.seasonLabel ?? '2026/27'} e iniciar la siguiente campaña, los ganadores oficiales del Balón de Oro, Bota de Oro, Asistencias, Yashin y MVP Champions quedarán grabados aquí.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
                {awardHistory.map((rec) => {
                  const club = career.clubs[rec.clubId];
                  const playerObj = career.players[rec.playerId];
                  return (
                    <div
                      key={rec.id}
                      onClick={() => playerObj && onInspectPlayer?.(playerObj)}
                      className="bg-[#0B1117] border border-amber-400/20 rounded-xl p-4 flex items-center gap-3.5 hover:border-amber-400/45 transition-colors cursor-pointer"
                    >
                      <AwardIcon awardId={rec.awardId} size={46} />
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono-num text-amber-300 font-semibold">
                          {rec.season} · {rec.title}
                        </div>
                        <div className="text-sm font-bold text-white truncate mt-0.5">
                          {rec.playerName}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                          {club && <ClubCrest club={club} size={14} />}
                          <span className="truncate">{club?.shortCode ?? ''} · {rec.statLabel}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
