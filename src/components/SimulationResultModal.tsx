import React from 'react';
import { Award, CheckCircle2, Trophy } from 'lucide-react';
import { Club, Player, SimulationRoundSummary } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { getCupIdForLeague, getLeagueTrophyId, TrophyIcon, TrophyId } from './TrophyIcon';

interface SimulationResultModalProps {
  summary: SimulationRoundSummary | null;
  clubs: Record<string, Club>;
  players: Record<string, Player>;
  userClubId: string;
  onClose: () => void;
}

export const SimulationResultModal: React.FC<SimulationResultModalProps> = ({
  summary,
  clubs,
  players,
  userClubId,
  onClose,
}) => {
  if (!summary) return null;

  const { userFixture, notableFixtures } = summary;
  const homeClub = userFixture ? clubs[userFixture.homeClubId] : null;
  const awayClub = userFixture ? clubs[userFixture.awayClubId] : null;

  const trophyId: TrophyId =
    summary.competition === 'ucl'
      ? 'ucl'
      : summary.competition === 'uel'
      ? 'uel'
      : summary.competition === 'uecl'
      ? 'uecl'
      : summary.competition === 'cup' && userFixture
      ? getCupIdForLeague(userFixture.leagueId)
      : userFixture
      ? getLeagueTrophyId(userFixture.leagueId)
      : 'laliga';

  const goals = (userFixture?.events ?? []).filter((e) => e.type === 'goal').sort((a, b) => a.minute - b.minute);
  const cards = (userFixture?.events ?? []).filter((e) => e.type === 'yellow' || e.type === 'red').sort((a, b) => a.minute - b.minute);

  let mvpName: string | null = null;
  let mvpRating = 0;
  if (userFixture?.stats?.playerRatings) {
    Object.entries(userFixture.stats.playerRatings).forEach(([pid, r]) => {
      if (r > mvpRating && players[pid]) {
        mvpRating = r;
        mvpName = players[pid].shortName;
      }
    });
  }

  let outcomeLabel = '';
  let outcomeColor = 'text-slate-300';
  if (userFixture && homeClub && awayClub) {
    const isHome = userFixture.homeClubId === userClubId;
    const ug = isHome ? userFixture.homeGoals : userFixture.awayGoals;
    const og = isHome ? userFixture.awayGoals : userFixture.homeGoals;
    const up = isHome ? userFixture.penaltiesHome : userFixture.penaltiesAway;
    const op = isHome ? userFixture.penaltiesAway : userFixture.penaltiesHome;

    if (ug > og || (ug === og && (up ?? 0) > (op ?? 0))) {
      outcomeLabel = '¡VICTORIA DEL EQUIPO!';
      outcomeColor = 'text-emerald-400';
    } else if (ug < og || (ug === og && (op ?? 0) > (up ?? 0))) {
      outcomeLabel = 'DERROTA EN LA JORNADA';
      outcomeColor = 'text-rose-400';
    } else {
      outcomeLabel = 'EMPATE REPARTIDO';
      outcomeColor = 'text-amber-300';
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1117]/88 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-[#121A24] border border-white/15 rounded-2xl w-full max-w-2xl max-h-[92dvh] overflow-y-auto shadow-2xl">
        {/* Top Competition Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-[#0E151E] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TrophyIcon trophyId={trophyId} size={32} />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-emerald-400 truncate">
                Resultado Oficial · {summary.competitionTitle}
              </div>
              <div className="font-display text-base sm:text-lg font-bold text-white truncate">
                {summary.roundLabel}
              </div>
            </div>
          </div>
          {outcomeLabel && (
            <span className={`text-xs font-bold tracking-wide shrink-0 ${outcomeColor}`}>
              {outcomeLabel}
            </span>
          )}
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {userFixture && homeClub && awayClub ? (
            <>
              {/* Scoreboard Box */}
              <div className="bg-[#0B1117] border border-white/10 rounded-xl p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
                  <div className="flex items-center justify-end gap-2 sm:gap-3 min-w-0">
                    <div className="text-right min-w-0">
                      <div className="font-display text-sm sm:text-xl font-bold text-white truncate">
                        {homeClub.name}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-slate-400">Local</div>
                    </div>
                    <ClubCrest club={homeClub} size={44} className="!w-9 !h-9 sm:!w-11 sm:!h-11 shrink-0" />
                  </div>

                  <div className="px-3 sm:px-5 py-2 sm:py-2.5 bg-[#121A24] border border-white/15 rounded-xl text-center shrink-0">
                    <div className="font-mono-num text-2xl sm:text-4xl font-bold text-white leading-none">
                      {userFixture.homeGoals} - {userFixture.awayGoals}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-400 mt-1">
                      Finalizado
                    </div>
                  </div>

                  <div className="flex items-center justify-start gap-2 sm:gap-3 min-w-0">
                    <ClubCrest club={awayClub} size={44} className="!w-9 !h-9 sm:!w-11 sm:!h-11 shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="font-display text-sm sm:text-xl font-bold text-white truncate">
                        {awayClub.name}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-slate-400">Visitante</div>
                    </div>
                  </div>
                </div>

                {userFixture.penaltiesHome !== undefined && userFixture.penaltiesAway !== undefined && (
                  <div className="text-center text-xs font-semibold text-amber-300 font-mono-num">
                    Tanda de Penaltis: {homeClub.shortCode} {userFixture.penaltiesHome} - {userFixture.penaltiesAway} {awayClub.shortCode}
                  </div>
                )}

                {/* Scorers & Cards Timeline */}
                {(goals.length > 0 || cards.length > 0) && (
                  <div className="pt-3 border-t border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1 text-left sm:text-right sm:border-r sm:border-white/8 sm:pr-3">
                      {goals
                        .filter((g) => g.teamSide === 'home')
                        .map((g, i) => (
                          <div key={i} className="text-slate-200">
                            ⚽ <span className="font-semibold text-white">{g.playerName}</span>{' '}
                            <span className="font-mono-num text-emerald-400">{g.minute}'</span>
                            {g.assistPlayerName && (
                              <span className="text-slate-400 text-[11px]"> ({g.assistPlayerName})</span>
                            )}
                          </div>
                        ))}
                      {cards
                        .filter((c) => c.teamSide === 'home')
                        .map((c, i) => (
                          <div key={`ch-${i}`} className="text-[11px] text-slate-400">
                            {c.type === 'red' ? '🟥' : '🟨'} {c.playerName} ({c.minute}')
                          </div>
                        ))}
                    </div>
                    <div className="space-y-1 text-left sm:pl-1">
                      {goals
                        .filter((g) => g.teamSide === 'away')
                        .map((g, i) => (
                          <div key={i} className="text-slate-200">
                            ⚽ <span className="font-semibold text-white">{g.playerName}</span>{' '}
                            <span className="font-mono-num text-emerald-400">{g.minute}'</span>
                            {g.assistPlayerName && (
                              <span className="text-slate-400 text-[11px]"> ({g.assistPlayerName})</span>
                            )}
                          </div>
                        ))}
                      {cards
                        .filter((c) => c.teamSide === 'away')
                        .map((c, i) => (
                          <div key={`ca-${i}`} className="text-[11px] text-slate-400">
                            {c.type === 'red' ? '🟥' : '🟨'} {c.playerName} ({c.minute}')
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {mvpName && (
                  <div className="pt-2 border-t border-white/8 flex items-center justify-center gap-2 text-xs text-amber-300">
                    <Award className="w-3.5 h-3.5" />
                    <span>
                      MVP del Partido: <strong className="text-white">{mvpName}</strong>{' '}
                      <span className="font-mono-num">({mvpRating.toFixed(1)})</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Quick Stats Strip */}
              {userFixture.stats && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-2 text-center bg-[#0B1117] border border-white/8 rounded-xl p-3">
                  <div>
                    <div className="text-[10px] text-slate-400">Posesión</div>
                    <div className="font-mono-num text-xs font-bold text-white mt-0.5">
                      {userFixture.stats.home.possession}% - {userFixture.stats.away.possession}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Tiros</div>
                    <div className="font-mono-num text-xs font-bold text-white mt-0.5">
                      {userFixture.stats.home.shots} - {userFixture.stats.away.shots}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">A Puerta</div>
                    <div className="font-mono-num text-xs font-bold text-white mt-0.5">
                      {userFixture.stats.home.shotsOnTarget} - {userFixture.stats.away.shotsOnTarget}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">xG</div>
                    <div className="font-mono-num text-xs font-bold text-emerald-400 mt-0.5">
                      {userFixture.stats.home.xg.toFixed(2)} - {userFixture.stats.away.xg.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">F. Juego</div>
                    <div className="font-mono-num text-xs font-bold text-amber-300 mt-0.5">
                      {userFixture.stats.home.offsides ?? 0} - {userFixture.stats.away.offsides ?? 0}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="bg-[#0B1117] border border-white/10 rounded-xl p-5 text-center space-y-2">
              <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="font-display text-xl font-bold text-white">{summary.headline}</div>
              <p className="text-xs text-slate-400">{summary.summary}</p>
            </div>
          )}

          {/* Other Notable Results in Same Round */}
          {notableFixtures.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Otros marcadores de la jornada
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {notableFixtures.slice(0, 4).map((fix) => {
                  const h = clubs[fix.homeClubId];
                  const a = clubs[fix.awayClubId];
                  if (!h || !a) return null;
                  return (
                    <div
                      key={fix.id}
                      className="bg-[#0B1117] border border-white/8 rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 w-[40%]">
                        <ClubCrest club={h} size={18} />
                        <span className="truncate text-slate-200">{h.shortCode}</span>
                      </div>
                      <span className="font-mono-num font-bold text-white">
                        {fix.homeGoals} - {fix.awayGoals}
                      </span>
                      <div className="flex items-center justify-end gap-1.5 min-w-0 w-[40%]">
                        <span className="truncate text-slate-200">{a.shortCode}</span>
                        <ClubCrest club={a} size={18} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-2 py-3 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Continuar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
