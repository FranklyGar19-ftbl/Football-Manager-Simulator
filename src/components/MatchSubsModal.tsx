import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Check, X } from 'lucide-react';
import { FORMATIONS, getPositionFitScore } from '../data/formations';
import { SimPlayer } from '../engine/matchEngine';
import {
  Club,
  FormationId,
  MatchEvent,
  Mentality,
  Player,
  RoleGroup,
  TacticsConfig,
} from '../types/football';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface MatchSubsModalProps {
  isOpen: boolean;
  club: Club;
  simPlayers: SimPlayer[];
  tactics: TacticsConfig;
  allPlayers: Record<string, Player>;
  subsUsed: number;
  minute: number;
  subEvents: MatchEvent[];
  onSubstitute: (outPlayerId: string, inPlayerId: string) => boolean;
  onUpdateTactics: (patch: Partial<TacticsConfig>) => void;
  onCloseAndResume: () => void;
}

const LINE_GROUPS: { group: RoleGroup; label: string }[] = [
  { group: 'GK', label: 'Portero' },
  { group: 'DEF', label: 'Defensas' },
  { group: 'MID', label: 'Centrocampistas' },
  { group: 'FWD', label: 'Delanteros' },
];

export const MatchSubsModal: React.FC<MatchSubsModalProps> = ({
  isOpen,
  club,
  simPlayers,
  tactics,
  allPlayers,
  subsUsed,
  minute,
  subEvents,
  onSubstitute,
  onUpdateTactics,
  onCloseAndResume,
}) => {
  const [selectedOutId, setSelectedOutId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'lines' | 'pitch'>('lines');

  const formation = FORMATIONS[tactics.formation];

  const groupedStarters = useMemo(() => {
    return LINE_GROUPS.map(({ group, label }) => {
      const items = formation.slots
        .map((slot, idx) => ({
          slot,
          sp: simPlayers.find((p) => p.slotIndex === idx) ?? simPlayers[idx],
        }))
        .filter((entry) => entry.sp && entry.slot.roleGroup === group);
      return { group, label, items };
    });
  }, [formation, simPlayers]);

  if (!isOpen) return null;

  const selectedOutPlayer = selectedOutId
    ? simPlayers.find((p) => p.id === selectedOutId) ?? null
    : null;
  const selectedSlot = selectedOutPlayer
    ? formation.slots[selectedOutPlayer.slotIndex]
    : undefined;

  const benchPlayers = tactics.bench
    .map((id) => allPlayers[id])
    .filter((p): p is Player => Boolean(p));

  const orderedBench = selectedSlot
    ? [...benchPlayers].sort(
        (a, b) =>
          getPositionFitScore(b.position, b.secondaryPositions, selectedSlot) -
            getPositionFitScore(a.position, a.secondaryPositions, selectedSlot) ||
          b.overall - a.overall
      )
    : benchPlayers;

  const handleSelectBench = (inPlayerId: string) => {
    if (!selectedOutId || subsUsed >= 5) return;
    const ok = onSubstitute(selectedOutId, inPlayerId);
    if (ok) {
      setSelectedOutId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onCloseAndResume}
    >
      <div
        className="bg-[#121A24] border border-white/15 rounded-2xl max-w-6xl w-full max-h-[92dvh] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-[#0E151E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <ClubCrest club={club} size={36} className="!w-8 !h-8 sm:!w-9 sm:!h-9 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                Ventana de Cambios
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {club.name} · Minuto{' '}
                <span className="font-mono-num text-emerald-400 font-semibold">{minute}'</span> ·{' '}
                Sustituciones{' '}
                <span className="font-mono-num font-bold text-white">{subsUsed}/5</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={onCloseAndResume}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Confirmar y Reanudar</span>
            </button>
            <button
              onClick={onCloseAndResume}
              className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              aria-label="Cerrar ventana de cambios"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Organized 2-Column Body */}
        <div className="p-3.5 sm:p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* Left Column: Active XI (Cleanly Organized by Lines or Spacious Pitch) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  1. Once Titular en el Campo
                </h3>
                <p className="text-xs text-slate-400">
                  Elige al jugador que deseas sustituir
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('lines')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'lines'
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Por Líneas
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('pitch')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'pitch'
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Campo Táctico
                </button>
              </div>
            </div>

            {viewMode === 'lines' ? (
              <div className="space-y-4">
                {groupedStarters.map((grp) => (
                  <div
                    key={grp.group}
                    className="bg-[#0B1117] border border-white/8 rounded-xl overflow-hidden"
                  >
                    <div className="px-4 py-2 bg-[#0E151E] border-b border-white/8 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">{grp.label}</span>
                      <span className="text-[11px] font-mono-num text-slate-500">
                        {grp.items.length} en campo
                      </span>
                    </div>
                    <div className="divide-y divide-white/5">
                      {grp.items.map(({ slot, sp }) => {
                        const isSelected = selectedOutId === sp.id;
                        const disabled = subsUsed >= 5 || sp.redCard;

                        return (
                          <button
                            key={sp.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => setSelectedOutId(isSelected ? null : sp.id)}
                            className={`w-full px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                              isSelected
                                ? 'bg-rose-500/15'
                                : 'hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                              <span className="font-mono-num text-xs font-semibold text-slate-400 w-6 shrink-0">
                                #{sp.shirtNumber}
                              </span>
                              <PlayerAvatar player={sp.player} club={club} size={36} className="!w-8 !h-8 sm:!w-9 sm:!h-9" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold text-white truncate">
                                    {sp.player.name}
                                  </span>
                                  {sp.yellowCard && (
                                    <span
                                      className="inline-block w-2 h-3 bg-amber-400 rounded-[1px] shrink-0"
                                      title="Tarjeta amarilla"
                                    />
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {slot.label} · Media {sp.player.overall}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
                              <div className="w-20 hidden sm:block">
                                <div className="flex items-center justify-between text-[10px] font-mono-num mb-1">
                                  <span className="text-slate-400">Energía</span>
                                  <span
                                    className={
                                      sp.stamina > 65
                                        ? 'text-emerald-400 font-semibold'
                                        : sp.stamina > 45
                                        ? 'text-amber-400 font-semibold'
                                        : 'text-rose-400 font-semibold'
                                    }
                                  >
                                    {Math.round(sp.stamina)}%
                                  </span>
                                </div>
                                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className={
                                      sp.stamina > 65
                                        ? 'h-full bg-emerald-400'
                                        : sp.stamina > 45
                                        ? 'h-full bg-amber-400'
                                        : 'h-full bg-rose-500'
                                    }
                                    style={{ width: `${Math.max(4, Math.min(100, sp.stamina))}%` }}
                                  />
                                </div>
                              </div>

                              <div className="text-right font-mono-num w-10">
                                <div className="text-xs font-bold text-sky-400">
                                  {sp.rating.toFixed(1)}
                                </div>
                                <div className="text-[10px] text-slate-500">Nota</div>
                              </div>

                              <span
                                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap ${
                                  isSelected
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-white/8 text-slate-200'
                                }`}
                              >
                                {isSelected ? 'Sale' : 'Cambiar'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Spacious Tactical Pitch View */
              <div className="relative h-[350px] sm:h-[470px] w-full rounded-xl overflow-hidden border border-white/12 bg-gradient-to-b from-[#0E4A2E] via-[#115837] to-[#0D432A] select-none">
                <div className="absolute inset-4 border border-white/25 pointer-events-none">
                  <div className="absolute inset-x-0 top-1/2 border-t border-white/25" />
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/25" />
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-44 h-16 border border-b-0 border-white/25" />
                  <div className="absolute left-1/2 -translate-x-1/2 top-0 w-44 h-16 border border-t-0 border-white/25" />
                </div>

                {formation.slots.map((slot, idx) => {
                  const sp = simPlayers.find((p) => p.slotIndex === idx) ?? simPlayers[idx];
                  if (!sp) return null;
                  const isSelected = selectedOutId === sp.id;
                  const disabled = subsUsed >= 5 || sp.redCard;

                  return (
                    <button
                      key={sp.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedOutId(isSelected ? null : sp.id)}
                      style={{
                        left: `${slot.x}%`,
                        top: `${100 - slot.y}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-transform cursor-pointer disabled:opacity-50 ${
                        isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                      }`}
                    >
                      <div
                        className={`relative rounded-full p-0.5 ${
                          isSelected
                            ? 'ring-2 ring-rose-400 bg-rose-500/30'
                            : 'ring-1 ring-white/25 bg-[#0B1117]/70'
                        }`}
                      >
                        <PlayerAvatar player={sp.player} club={club} size={34} className="!w-7 !h-7 sm:!w-[34px] sm:!h-[34px]" />
                      </div>
                      <div className="w-8 sm:w-9 h-1 bg-black/75 rounded-full overflow-hidden mt-1">
                        <div
                          className={
                            sp.stamina > 65
                              ? 'h-full bg-emerald-400'
                              : sp.stamina > 45
                              ? 'h-full bg-amber-400'
                              : 'h-full bg-rose-500'
                          }
                          style={{ width: `${Math.max(5, Math.min(100, sp.stamina))}%` }}
                        />
                      </div>
                      <span
                        className={`mt-0.5 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] leading-none font-semibold whitespace-nowrap max-w-[58px] sm:max-w-[74px] truncate ${
                          isSelected
                            ? 'bg-rose-500 text-white'
                            : 'bg-[#0B1117]/90 text-white border border-white/15'
                        }`}
                      >
                        {sp.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Bench + Clean Quick Tactics */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#0B1117] border border-white/10 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#0E151E] border-b border-white/10 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    2. Banquillo ({benchPlayers.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {selectedOutPlayer
                      ? `Elige quién entra por #${selectedOutPlayer.shirtNumber} ${selectedOutPlayer.shortName}`
                      : 'Primero selecciona un titular en la columna izquierda'}
                  </p>
                </div>
                {selectedOutPlayer && (
                  <button
                    type="button"
                    onClick={() => setSelectedOutId(null)}
                    className="text-[11px] text-slate-300 hover:text-white px-2 py-1 bg-white/5 rounded cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
              </div>

              <div className="p-2.5 sm:p-3 space-y-2 max-h-[300px] sm:max-h-[380px] overflow-y-auto">
                {subsUsed >= 5 ? (
                  <div className="py-8 text-center text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-4">
                    Ya has agotado los 5 cambios reglamentarios en este partido.
                  </div>
                ) : orderedBench.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No quedan suplentes disponibles en el banquillo.
                  </div>
                ) : (
                  orderedBench.map((bp) => {
                    const fitScore = selectedSlot
                      ? getPositionFitScore(bp.position, bp.secondaryPositions, selectedSlot)
                      : 0.9;
                    const isNaturalFit = Boolean(selectedSlot && fitScore >= 0.95);

                    return (
                      <button
                        key={bp.id}
                        type="button"
                        disabled={!selectedOutId || subsUsed >= 5}
                        onClick={() => handleSelectBench(bp.id)}
                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                          selectedOutId
                            ? isNaturalFit
                              ? 'bg-emerald-500/12 border-emerald-500/45 hover:bg-emerald-500/20 cursor-pointer'
                              : 'bg-[#121A24] border-white/10 hover:border-emerald-400/50 cursor-pointer'
                            : 'bg-[#121A24]/60 border-white/5 opacity-70 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono-num text-xs text-slate-400 w-6 shrink-0">
                            #{bp.shirtNumber}
                          </span>
                          <PlayerAvatar player={bp} club={club} size={36} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {bp.name}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                              <span className="font-semibold text-sky-400">{bp.position}</span>
                              <span>· Energía {Math.round(bp.stamina)}%</span>
                              {selectedOutId && isNaturalFit && (
                                <span className="text-emerald-400 font-semibold">· Ideal</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono-num text-sm font-bold text-emerald-400">
                            {bp.overall}
                          </span>
                          <ArrowRightLeft
                            className={`w-4 h-4 ${
                              selectedOutId ? 'text-emerald-400' : 'text-slate-600'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Compact Live Tactical Settings */}
            <div className="bg-[#0B1117] border border-white/10 rounded-xl p-4 space-y-3">
              <div>
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                  Formación en vivo
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {(['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '5-3-2', '4-1-4-1'] as FormationId[]).map(
                    (fId) => (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => onUpdateTactics({ formation: fId })}
                        className={`py-1.5 text-[11px] font-mono-num font-semibold rounded border transition-colors cursor-pointer ${
                          tactics.formation === fId
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-[#121A24] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {fId}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                  Mentalidad del equipo
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {(['ultradefensiva', 'defensiva', 'equilibrada', 'ofensiva', 'ultraofensiva'] as Mentality[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateTactics({ mentality: m })}
                        className={`py-1.5 text-[10px] font-medium rounded transition-colors truncate cursor-pointer ${
                          tactics.mentality === m
                            ? 'bg-emerald-500 text-slate-950 font-semibold'
                            : 'bg-[#121A24] text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'ultradefensiva'
                          ? 'U-Def'
                          : m === 'defensiva'
                          ? 'Def'
                          : m === 'equilibrada'
                          ? 'Equil'
                          : m === 'ofensiva'
                          ? 'Ofen'
                          : 'U-Of'}
                      </button>
                    )
                  )}
                </div>
              </div>

              {subEvents.length > 0 && (
                <div className="pt-2 border-t border-white/8 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400">
                    Cambios realizados ({subEvents.length})
                  </div>
                  {subEvents.map((ev, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 text-xs text-slate-200"
                    >
                      <span className="font-mono-num font-bold text-emerald-400 w-7 shrink-0">
                        {ev.minute}'
                      </span>
                      <span className="truncate">{ev.description}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
