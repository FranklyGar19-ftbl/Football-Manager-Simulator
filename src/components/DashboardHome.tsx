import React, { useMemo, useState } from 'react';
import { Play, Zap, Dumbbell, Trophy, ArrowRight, BatteryCharging, Briefcase, Check, X, UserCheck } from 'lucide-react';
import {
  EURO_COMPETITION_META,
  getClubOverall,
  getNextFixtureForComp,
  getUserActiveEuroCompetition,
  ScheduledNextMatch,
} from '../data/careerFactory';
import { CareerState, EuropeanCompetitionId, Fixture, Player, TrainingFocus } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { getCupIdForLeague, getLeagueTrophyId, TROPHY_META, TrophyIcon } from './TrophyIcon';

interface DashboardHomeProps {
  career: CareerState;
  nextFixture: Fixture | null;
  nextUclFixture: Fixture | null;
  nextCupFixture: Fixture | null;
  scheduledMatch: ScheduledNextMatch | null;
  onPlayMatch: () => void;
  onPlayUclMatch: (fixture: Fixture) => void;
  onPlayCupMatch: (fixture: Fixture) => void;
  onPlayScheduledMatch: () => void;
  onQuickSimScheduledMatch: () => void;
  onQuickSimMatchday: () => void;
  onRunTraining: (focus: TrainingFocus) => void;
  onRestoreEnergy: () => void;
  onAcceptManagerOffer: (offerId: string) => void;
  onRejectManagerOffer: (offerId: string) => void;
  onStartNextSeason: () => void;
  onNavigate: (
    tab:
      | 'tactics'
      | 'squad'
      | 'league'
      | 'cup'
      | 'ucl'
      | 'trophies'
      | 'awards'
      | 'manager'
      | 'calendar'
      | 'news'
      | 'market',
    euroComp?: EuropeanCompetitionId
  ) => void;
  onInspectPlayer: (player: Player) => void;
  onUpdateDifficulty: (diff: 'facil' | 'normal' | 'dificil' | 'leyenda') => void;
}

const TRAINING_OPTIONS: { id: TrainingFocus; label: string; benefit: string }[] = [
  { id: 'equilibrado', label: 'Sesión Equilibrada', benefit: '+5% Energía · +2 Moral' },
  { id: 'ataque', label: 'Finalización y Ataque', benefit: '+1 Tiro/Regate · +3% Forma' },
  { id: 'defensa', label: 'Solidez Defensiva', benefit: '+1 Defensa · +3% Forma' },
  { id: 'posesion', label: 'Rondos y Posesión', benefit: '+1 Pase · +3 Moral' },
  { id: 'fisico', label: 'Resistencia y Ritmo', benefit: '+1 Físico/Ritmo' },
  { id: 'recuperacion', label: 'Recuperación Física', benefit: '+15% Energía al plantel' },
];

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  career,
  nextFixture,
  nextUclFixture,
  nextCupFixture,
  scheduledMatch,
  onPlayMatch,
  onPlayUclMatch,
  onPlayCupMatch,
  onPlayScheduledMatch,
  onQuickSimScheduledMatch,
  onRunTraining,
  onRestoreEnergy,
  onAcceptManagerOffer,
  onRejectManagerOffer,
  onStartNextSeason,
  onNavigate,
  onInspectPlayer,
  onUpdateDifficulty,
}) => {
  const [energyNotice, setEnergyNotice] = useState(false);

  const userClub = career.clubs[career.userClubId];
  const league = career.leagues.find((l) => l.id === career.activeLeagueId) ?? career.leagues[0];
  const leagueTrophyId = getLeagueTrophyId(league.id);
  const cupTrophyId = getCupIdForLeague(league.id);
  const userCup = career.cups?.[league.id];

  const activeEuroId = getUserActiveEuroCompetition(career);
  const activeEuroComp =
    activeEuroId === 'ucl' ? career.ucl : activeEuroId === 'uel' ? career.uel : career.uecl;
  const activeEuroMeta = EURO_COMPETITION_META[activeEuroId];
  const activeEuroFixture = getNextFixtureForComp(activeEuroComp, userClub.id) ?? (activeEuroId === 'ucl' ? nextUclFixture : null);

  const standings = useMemo(() => {
    return Object.values(career.clubs)
      .filter((c) => c.leagueId === career.activeLeagueId)
      .sort((a, b) => {
        if (b.standings.points !== a.standings.points) return b.standings.points - a.standings.points;
        const dgA = a.standings.gf - a.standings.ga;
        const dgB = b.standings.gf - b.standings.ga;
        return dgB !== dgA ? dgB - dgA : b.standings.gf - a.standings.gf;
      });
  }, [career.clubs, career.activeLeagueId]);

  const userRank = standings.findIndex((c) => c.id === userClub.id) + 1;
  const userPlayers = useMemo(
    () =>
      Object.values(career.players)
        .filter((p) => p.clubId === userClub.id)
        .sort((a, b) => b.overall - a.overall),
    [career.players, userClub.id]
  );

  const avgStamina = Math.round(
    userPlayers.reduce((sum, p) => sum + p.stamina, 0) / Math.max(1, userPlayers.length)
  );
  const userOvr = getClubOverall(userClub, career.players);

  const heroFixture = scheduledMatch?.fixture ?? nextFixture;
  const homeClub = heroFixture ? career.clubs[heroFixture.homeClubId] : null;
  const awayClub = heroFixture ? career.clubs[heroFixture.awayClubId] : null;
  const isSeasonComplete = career.currentMatchday > career.totalMatchdays && !scheduledMatch;
  const champion = standings[0];

  const euroRoundLabel = !activeEuroComp
    ? 'En preparación'
    : activeEuroComp.phase === 'league'
    ? `Fase de Liga · J${activeEuroComp.currentUclMatchday}/8`
    : activeEuroComp.phase === 'knockout'
    ? activeEuroComp.knockoutRounds[activeEuroComp.knockoutRounds.length - 1]?.roundName ?? 'Eliminatorias'
    : 'Finalizada';

  const cupCurrentRound = userCup?.rounds[userCup.rounds.length - 1];
  const cupStatusLabel =
    userCup?.phase === 'finished'
      ? `Campeón: ${career.clubs[userCup.championClubId ?? '']?.shortCode ?? '-'}`
      : cupCurrentRound?.roundName ?? 'En curso';

  const pendingManagerOffers = (career.managerOffers ?? []).filter((o) => o.status === 'pending');

  const euroCardStyle =
    activeEuroId === 'uel'
      ? 'bg-gradient-to-br from-[#231407] to-[#121A24] border border-orange-400/30'
      : activeEuroId === 'uecl'
      ? 'bg-gradient-to-br from-[#072018] to-[#121A24] border border-emerald-400/30'
      : 'bg-gradient-to-br from-[#0B1636] to-[#121A24] border border-sky-400/25';

  const euroAccentText =
    activeEuroId === 'uel' ? 'text-orange-300' : activeEuroId === 'uecl' ? 'text-emerald-300' : 'text-sky-300';

  const euroPlayBtnStyle =
    activeEuroId === 'uel'
      ? 'bg-orange-400 hover:bg-orange-300 text-slate-950'
      : activeEuroId === 'uecl'
      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
      : 'bg-sky-400 hover:bg-sky-300 text-slate-950';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Main Hero Row: Scheduled Next Match (Liga / UCL / UEL / UECL / Copa) or Season Complete */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#121A24] border border-white/10 rounded-xl p-4 sm:p-6 flex flex-col justify-between">
          {isSeasonComplete ? (
            <div className="flex flex-col md:flex-row items-center gap-5 sm:gap-6">
              <div className="p-3 rounded-xl bg-[#0B1117] border border-amber-400/25 shrink-0">
                <TrophyIcon trophyId={leagueTrophyId} size={84} />
              </div>
              <div className="space-y-3 text-center md:text-left">
                <div className="text-xs font-semibold text-emerald-400">
                  Temporada {career.seasonLabel ?? '2026/27'} Finalizada · {league.name}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {champion?.id === userClub.id
                    ? `¡Campeones con ${userClub.name}!`
                    : `${champion?.name} conquista el título`}
                </h2>
                <p className="text-xs text-slate-300">
                  Tu club finalizó en la posición #{userRank} con {userClub.standings.points} puntos. Prepara el proyecto para la siguiente temporada.
                </p>
                <button
                  onClick={onStartNextSeason}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors cursor-pointer touch-manipulation"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Iniciar Siguiente Temporada</span>
                </button>
              </div>
            </div>
          ) : heroFixture && homeClub && awayClub ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-white/8">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-slate-400">
                  <TrophyIcon
                    trophyId={
                      scheduledMatch?.kind === 'ucl'
                        ? 'ucl'
                        : scheduledMatch?.kind === 'uel'
                        ? 'uel'
                        : scheduledMatch?.kind === 'uecl'
                        ? 'uecl'
                        : scheduledMatch?.kind === 'cup'
                        ? cupTrophyId
                        : leagueTrophyId
                    }
                    size={18}
                  />
                  <span className="font-semibold text-emerald-400">Próximo Partido</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200 font-medium">
                    {scheduledMatch?.label ?? `${league.name} · Jornada ${career.currentMatchday} de ${career.totalMatchdays}`}
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs text-slate-400">{homeClub.stadium}</div>
              </div>

              <div className="py-4 sm:py-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 sm:gap-5">
                <div className="flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-4 text-center sm:text-left min-w-0">
                  <ClubCrest club={homeClub} size={52} className="shrink-0" />
                  <div className="min-w-0 max-w-full">
                    <div className="font-display text-lg sm:text-2xl font-bold text-white leading-tight truncate">
                      {homeClub.name}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
                      Local · {homeClub.tactics.formation} · Media {getClubOverall(homeClub, career.players)}
                    </div>
                  </div>
                </div>

                <div className="font-display text-lg sm:text-2xl font-bold text-slate-500 px-1 shrink-0">VS</div>

                <div className="flex flex-col sm:flex-row-reverse items-center sm:items-center gap-2 sm:gap-4 text-center sm:text-right min-w-0">
                  <ClubCrest club={awayClub} size={52} className="shrink-0" />
                  <div className="min-w-0 max-w-full">
                    <div className="font-display text-lg sm:text-2xl font-bold text-white leading-tight truncate">
                      {awayClub.name}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
                      Visitante · {awayClub.tactics.formation} · Media {getClubOverall(awayClub, career.players)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 sm:pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    onClick={() => onNavigate('tactics')}
                    className="text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer touch-manipulation"
                  >
                    <span>Pizarra ({userClub.tactics.formation})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onNavigate('calendar')}
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer touch-manipulation"
                  >
                    <span>Ver Calendario</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto">
                  <button
                    onClick={onQuickSimScheduledMatch}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-white/8 hover:bg-white/15 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Simulación Rápida</span>
                  </button>
                  <button
                    onClick={onPlayScheduledMatch}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Jugar Partido (2D)</span>
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Right KPI & Real Licensed League Trophy Card */}
        <div className="lg:col-span-4 bg-[#121A24] border border-white/10 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3.5 border-b border-white/8">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold truncate">
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">DT: {career.managerName || 'Entrenador'}</span>
              </div>
              <div className="font-display text-2xl font-bold text-white mt-0.5 truncate">
                #{userRank} · {userClub.standings.points} pts
              </div>
              <div className="text-[11px] text-slate-400 truncate">{league.name}</div>
            </div>
            <button
              onClick={() => onNavigate('manager')}
              className="p-1.5 rounded-lg bg-[#0B1117] border border-white/10 hover:border-amber-400/40 transition-colors cursor-pointer shrink-0"
              title="Ver vitrina del club y palmarés del entrenador"
            >
              <TrophyIcon trophyId={leagueTrophyId} size={50} />
            </button>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-white/8 border border-white/8 rounded-lg bg-[#0B1117]/60 my-3.5 overflow-hidden">
            <div className="p-3">
              <div className="text-[11px] text-slate-400">Media del XI</div>
              <div className="font-mono-num text-xl font-bold text-emerald-400 mt-0.5">{userOvr}</div>
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Energía</span>
                <button
                  onClick={() => {
                    onRestoreEnergy();
                    setEnergyNotice(true);
                    setTimeout(() => setEnergyNotice(false), 2500);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                  title="Restaurar energía del plantel al 100%"
                >
                  <BatteryCharging className="w-3 h-3" />
                  <span>100%</span>
                </button>
              </div>
              <div className="font-mono-num text-xl font-bold text-sky-400 mt-0.5">
                {energyNotice ? '100%' : `${avgStamina}%`}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-slate-400">Presupuesto</div>
              <div className="font-mono-num text-xl font-bold text-white mt-0.5">€{userClub.budget.toFixed(1)}M</div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-slate-400">Balance Goles</div>
              <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                {userClub.standings.gf - userClub.standings.ga > 0
                  ? `+${userClub.standings.gf - userClub.standings.ga}`
                  : userClub.standings.gf - userClub.standings.ga}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onNavigate('market')}
              className="py-2.5 text-xs font-semibold bg-white/8 hover:bg-white/15 text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Mercado
            </button>
            <button
              onClick={() => onNavigate('manager')}
              className="py-2.5 text-xs font-semibold bg-amber-400/15 border border-amber-400/35 hover:bg-amber-400/25 text-amber-300 rounded-lg transition-colors cursor-pointer"
            >
              Títulos y DT
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-white/8 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Dificultad:</span>
            <div className="flex items-center gap-1">
              {(['facil', 'normal', 'dificil', 'leyenda'] as const).map((diff) => (
                <button
                  key={diff}
                  onClick={() => onUpdateDifficulty(diff)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                    (career.difficulty ?? 'normal') === diff
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-white/8 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Job Offers from Other Clubs */}
      {pendingManagerOffers.length > 0 && (
        <div className="bg-gradient-to-r from-[#1A160B] via-[#121A24] to-[#121A24] border border-amber-400/30 rounded-xl p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Briefcase className="w-4 h-4 text-amber-300" />
              <h3 className="text-sm font-bold text-white">
                Ofertas de Otros Clubes para Dirigir ({pendingManagerOffers.length})
              </h3>
            </div>
            <span className="text-[11px] text-amber-200/90">
              Acepta para cambiar de club conservando tu palmarés y estadísticas de DT
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pendingManagerOffers.map((offer) => {
              const targetClub = career.clubs[offer.clubId];
              const targetLeague = career.leagues.find((l) => l.id === offer.leagueId);
              if (!targetClub) return null;
              return (
                <div
                  key={offer.id}
                  className="bg-[#0B1117]/90 border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <ClubCrest club={targetClub} size={42} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-lg font-bold text-white truncate">
                        {targetClub.name}
                      </div>
                      <div className="text-[11px] text-amber-300 font-medium">
                        {targetLeague?.name ?? 'Liga Internacional'} · Rep. {offer.reputation} · Presupuesto €{offer.budget.toFixed(1)}M
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{offer.reason}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/8">
                    <button
                      onClick={() => onRejectManagerOffer(offer.id)}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/8 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 rounded-lg transition-colors cursor-pointer touch-manipulation"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Rechazar</span>
                    </button>
                    <button
                      onClick={() => onAcceptManagerOffer(offer.id)}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors cursor-pointer touch-manipulation"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Aceptar Oferta</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 Dedicated Competition Apartados: Liga Nacional, Copa Nacional, Competición Europea */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Liga Nacional */}
        <div className="bg-[#121A24] border border-emerald-500/20 rounded-xl p-4 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <TrophyIcon trophyId={leagueTrophyId} size={52} className="shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-emerald-400">Liga Nacional</div>
              <div className="font-display text-xl font-bold text-white truncate">{league.name}</div>
              <div className="text-xs text-slate-400">
                Jornada {Math.min(career.currentMatchday, career.totalMatchdays)}/{career.totalMatchdays} · #{userRank}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/8">
            <button
              onClick={() => onNavigate('league')}
              className="px-3 py-1.5 text-xs font-medium bg-white/8 hover:bg-white/15 text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Abrir Liga
            </button>
            {nextFixture && (
              <button
                onClick={onPlayMatch}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Jugar Liga</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Copa Nacional */}
        <div className="bg-[#121A24] border border-amber-400/20 rounded-xl p-4 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <TrophyIcon trophyId={cupTrophyId} size={52} className="shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-amber-300">Copa Nacional</div>
              <div className="font-display text-xl font-bold text-white truncate">
                {userCup?.name ?? TROPHY_META[cupTrophyId].title}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {nextCupFixture && career.clubs[nextCupFixture.homeClubId] && career.clubs[nextCupFixture.awayClubId]
                  ? `${cupStatusLabel} · vs ${
                      career.clubs[
                        nextCupFixture.homeClubId === userClub.id
                          ? nextCupFixture.awayClubId
                          : nextCupFixture.homeClubId
                      ]?.shortCode
                    }`
                  : cupStatusLabel}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/8">
            <button
              onClick={() => onNavigate('cup')}
              className="px-3 py-1.5 text-xs font-medium bg-white/8 hover:bg-white/15 text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Abrir {userCup?.name ?? 'Copa'}
            </button>
            {nextCupFixture && (
              <button
                onClick={() => onPlayCupMatch(nextCupFixture)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Jugar Copa</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. UEFA European Competition (Champions / Europa / Conference) */}
        <div className={`${euroCardStyle} rounded-xl p-4 flex flex-col justify-between gap-4`}>
          <div className="flex items-center gap-3.5">
            <TrophyIcon trophyId={activeEuroId} size={52} className="shrink-0" />
            <div className="min-w-0">
              <div className={`text-[11px] font-semibold ${euroAccentText}`}>Europa · {career.seasonLabel}</div>
              <div className="font-display text-xl font-bold text-white truncate">
                {activeEuroMeta.name}
              </div>
              <div className="text-xs text-slate-300 truncate">
                {activeEuroFixture &&
                career.clubs[activeEuroFixture.homeClubId] &&
                career.clubs[activeEuroFixture.awayClubId]
                  ? `${activeEuroFixture.uclRoundName ?? euroRoundLabel} · vs ${
                      career.clubs[
                        activeEuroFixture.homeClubId === userClub.id
                          ? activeEuroFixture.awayClubId
                          : activeEuroFixture.homeClubId
                      ]?.shortCode
                    }`
                  : euroRoundLabel}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
            <button
              onClick={() => onNavigate('ucl', activeEuroId)}
              className="px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
            >
              Abrir {activeEuroMeta.shortName}
            </button>
            {activeEuroFixture && (
              <button
                onClick={() => onPlayUclMatch(activeEuroFixture)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${euroPlayBtnStyle}`}
              >
                <Play className="w-3 h-3" />
                <span>Jugar {activeEuroId.toUpperCase()}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Strip: Training, Mini-Table, Key Performers & News */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weekly Training */}
        <div className="lg:col-span-4 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#0E151E]">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">Entrenamiento Semanal</h3>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {career.trainedThisWeek ? 'Completado' : 'Disponible'}
            </span>
          </div>

          <div className="divide-y divide-white/6">
            {TRAINING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onRunTraining(opt.id)}
                disabled={career.trainedThisWeek}
                className={`w-full text-left px-4 py-2.5 text-xs transition-colors flex items-center justify-between ${
                  career.trainedThisWeek && career.trainingFocus === opt.id
                    ? 'bg-emerald-500/15 text-white font-semibold'
                    : career.trainedThisWeek
                    ? 'text-slate-500 opacity-50 cursor-not-allowed'
                    : 'text-slate-200 hover:bg-white/[0.04] cursor-pointer'
                }`}
              >
                <span className="font-medium">{opt.label}</span>
                <span className="text-[11px] text-slate-400">{opt.benefit}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Top 6 League Snapshot */}
        <div className="lg:col-span-4 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#0E151E]">
            <h3 className="text-sm font-semibold text-white">Clasificación ({league.name})</h3>
            <button
              onClick={() => onNavigate('league')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              Ver completa
            </button>
          </div>
          <div className="divide-y divide-white/5">
            {standings.slice(0, 6).map((c, idx) => (
              <div
                key={c.id}
                className={`px-4 py-2.5 flex items-center justify-between text-xs ${
                  c.id === userClub.id ? 'bg-emerald-500/10' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num text-slate-400 w-4">{idx + 1}</span>
                  <ClubCrest club={c} size={22} />
                  <span className={`truncate ${c.id === userClub.id ? 'font-semibold text-emerald-300' : 'text-white'}`}>
                    {c.name}
                  </span>
                </div>
                <div className="flex items-center gap-4 font-mono-num shrink-0">
                  <span className="text-slate-400">{c.standings.played} PJ</span>
                  <span className="font-bold text-white w-8 text-right">{c.standings.points}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Squad Leaders & Club Feed */}
        <div className="lg:col-span-4 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#0E151E]">
            <h3 className="text-sm font-semibold text-white">Referentes y Actualidad</h3>
            <button
              onClick={() => onNavigate('squad')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              Plantilla
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {userPlayers.slice(0, 3).map((p) => (
              <div
                key={p.id}
                onClick={() => onInspectPlayer(p)}
                className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-white/[0.03] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar player={p} club={userClub} size={34} />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {p.position} · {p.seasonStats.goals} G / {p.seasonStats.assists} A
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-bold text-emerald-400 shrink-0">{p.overall}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 p-4 space-y-2.5 bg-[#0E151E]/60">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-sky-400">
                Últimas Noticias{(career.unreadNewsCount ?? 0) > 0 ? ` (${career.unreadNewsCount})` : ''}
              </span>
              <button
                onClick={() => onNavigate('news')}
                className="text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                Ver todas →
              </button>
            </div>
            {career.news.slice(0, 2).map((item) => (
              <div key={item.id} className="text-xs">
                <div className="font-semibold text-slate-200">{item.title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{item.summary}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
