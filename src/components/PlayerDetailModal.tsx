import React from 'react';
import { X } from 'lucide-react';
import { Club, Player } from '../types/football';
import { AwardIcon } from './AwardIcon';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { RadarChart } from './RadarChart';

interface PlayerDetailModalProps {
  player: Player | null;
  club?: Club;
  onClose: () => void;
  actionButton?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
}

export const PlayerDetailModal: React.FC<PlayerDetailModalProps> = ({
  player,
  club,
  onClose,
  actionButton,
}) => {
  if (!player) return null;

  const isGK = player.position === 'POR';
  const avgRating =
    player.seasonStats.played > 0
      ? (player.seasonStats.ratingSum / player.seasonStats.played).toFixed(2)
      : '—';

  const statLabels = isGK
    ? [
        { label: 'Estirada', value: player.attributes.fisico },
        { label: 'Reflejos', value: player.attributes.tiro },
        { label: 'Juego de Pies', value: player.attributes.pase },
        { label: 'Blocaje', value: player.attributes.regate },
        { label: 'Posicionamiento', value: player.attributes.defensa },
        { label: 'Velocidad', value: player.attributes.ritmo },
      ]
    : [
        { label: 'Ritmo', value: player.attributes.ritmo },
        { label: 'Tiro', value: player.attributes.tiro },
        { label: 'Pase', value: player.attributes.pase },
        { label: 'Regate', value: player.attributes.regate },
        { label: 'Defensa', value: player.attributes.defensa },
        { label: 'Físico', value: player.attributes.fisico },
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-[#121A24] border border-white/10 rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 sm:px-6 py-4 sm:py-5 border-b border-white/10 bg-[#0E151E]">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <PlayerAvatar player={player} club={club} size={64} className="!w-12 !h-12 sm:!w-16 sm:!h-16" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-emerald-400">{player.position}</span>
                <span aria-hidden="true">·</span>
                <span>Dorsal #{player.shirtNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{player.nationality}</span>
                <span aria-hidden="true">·</span>
                <span>{player.age} años</span>
                <span aria-hidden="true">·</span>
                <span>Pie: {player.foot === 'D' ? 'Derecho' : player.foot === 'I' ? 'Izquierdo' : 'Ambidiestro'}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5 truncate">
                {player.name}
              </h2>
              {club && (
                <div className="flex items-center gap-2 mt-1">
                  <ClubCrest club={club} size={20} />
                  <p className="text-xs text-slate-300 font-medium">{club.name}</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Media General</div>
              <div className="font-mono-num text-3xl font-bold text-emerald-400 leading-none mt-0.5">
                {player.overall}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Cerrar ficha"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 p-4 sm:p-6">
          {/* Radar */}
          <div className="flex flex-col items-center justify-center bg-[#0B1117] border border-white/5 rounded-lg p-3.5 sm:p-4">
            <RadarChart
              attributes={player.attributes}
              isGK={isGK}
              size={220}
              accentColor="#10B981"
            />
            <div className="w-full grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/5 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Potencial</div>
                <div className="font-mono-num text-sm font-semibold text-white">{player.potential}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Valor</div>
                <div className="font-mono-num text-sm font-semibold text-white">€{player.marketValue.toFixed(1)}M</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Salario</div>
                <div className="font-mono-num text-sm font-semibold text-white">€{player.wage}K/sem</div>
              </div>
            </div>
          </div>

          {/* Bars & Season Stats */}
          <div className="flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-300">Desglose Técnico y Físico</h3>
              {statLabels.map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="font-mono-num font-semibold text-slate-100">{s.value}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        s.value >= 85 ? 'bg-emerald-500' : s.value >= 75 ? 'bg-sky-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${s.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className="text-xs font-semibold text-slate-300 mb-3">Estado y Temporada Actual</h3>
              <div className="grid grid-cols-4 gap-2 sm:gap-3 text-center">
                <div className="bg-[#0B1117] border border-white/5 rounded-lg py-2 px-1">
                  <div className="text-[11px] text-slate-400">PJ</div>
                  <div className="font-mono-num text-base font-semibold text-white">{player.seasonStats.played}</div>
                </div>
                <div className="bg-[#0B1117] border border-white/5 rounded-lg py-2 px-1">
                  <div className="text-[11px] text-slate-400">{isGK ? 'P. Imb.' : 'Goles'}</div>
                  <div className="font-mono-num text-base font-semibold text-white">
                    {isGK ? player.seasonStats.cleanSheets : player.seasonStats.goals}
                  </div>
                </div>
                <div className="bg-[#0B1117] border border-white/5 rounded-lg py-2 px-1">
                  <div className="text-[11px] text-slate-400">Asist.</div>
                  <div className="font-mono-num text-base font-semibold text-white">{player.seasonStats.assists}</div>
                </div>
                <div className="bg-[#0B1117] border border-white/5 rounded-lg py-2 px-1">
                  <div className="text-[11px] text-slate-400">Nota</div>
                  <div className="font-mono-num text-base font-semibold text-emerald-400">{avgRating}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                <div className="flex items-center justify-between bg-[#0B1117] border border-white/5 rounded-lg px-3 py-2">
                  <span className="text-slate-400">Energía</span>
                  <span className="font-mono-num font-semibold text-emerald-400">{Math.round(player.stamina)}%</span>
                </div>
                <div className="flex items-center justify-between bg-[#0B1117] border border-white/5 rounded-lg px-3 py-2">
                  <span className="text-slate-400">Moral</span>
                  <span className="font-mono-num font-semibold text-sky-400">{Math.round(player.morale)}%</span>
                </div>
              </div>

              {player.awardsWon && player.awardsWon.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="text-[11px] font-semibold text-amber-300 mb-2">
                    Palmarés Individual ({player.awardsWon.length})
                  </div>
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                    {player.awardsWon.map((aw) => (
                      <div
                        key={aw.id}
                        className="flex items-center justify-between gap-2 bg-[#0B1117] border border-amber-400/20 rounded-lg px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <AwardIcon awardId={aw.awardId} size={22} />
                          <span className="font-semibold text-white truncate">
                            {aw.title} ({aw.season})
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] text-amber-300 shrink-0">
                          {aw.statLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        {actionButton && (
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-white/10 bg-[#0E151E] flex flex-wrap justify-end gap-2.5 sm:gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg border border-white/10 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cerrar
            </button>
            <button
              onClick={actionButton.onClick}
              disabled={actionButton.disabled}
              className="px-5 py-2 text-xs font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
            >
              {actionButton.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
