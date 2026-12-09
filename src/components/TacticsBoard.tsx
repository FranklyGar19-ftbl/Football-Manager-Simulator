import React, { useMemo, useState } from 'react';
import { Sparkles, Shield, ArrowLeftRight, Info } from 'lucide-react';
import { FORMATIONS, getPositionFitScore } from '../data/formations';
import { autoSelectTactics } from '../data/playerBuilder';
import {
  Club,
  FormationId,
  LineHeight,
  Mentality,
  Player,
  PlayerInstruction,
  PressingIntensity,
  TacticalStyle,
  TacticsConfig,
  TempoSetting,
  WidthSetting,
} from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface TacticsBoardProps {
  club: Club;
  players: Player[];
  onUpdateTactics: (nextTactics: TacticsConfig) => void;
  onInspectPlayer: (player: Player) => void;
}

const STYLE_OPTIONS: { id: TacticalStyle; label: string; desc: string }[] = [
  { id: 'posesion', label: 'Posesión / Tiki-Taka', desc: 'Pase corto y triangulaciones constantes.' },
  { id: 'contraataque', label: 'Contraataque Rápido', desc: 'Bloque compacto y salidas verticales.' },
  { id: 'presion_alta', label: 'Presión Tras Pérdida', desc: 'Acoso inmediato en campo contrario.' },
  { id: 'bandas', label: 'Juego por Bandas', desc: 'Amplitud máxima y centros al área.' },
  { id: 'directo', label: 'Balón Directo', desc: 'Envíos largos hacia los puntas.' },
];

const MENTALITY_OPTIONS: { id: Mentality; label: string }[] = [
  { id: 'ultradefensiva', label: 'Ultradefensiva' },
  { id: 'defensiva', label: 'Defensiva' },
  { id: 'equilibrada', label: 'Equilibrada' },
  { id: 'ofensiva', label: 'Ofensiva' },
  { id: 'ultraofensiva', label: 'Ultraofensiva' },
];

const INSTRUCTION_OPTIONS: { id: PlayerInstruction; label: string }[] = [
  { id: 'equilibrado', label: 'Equilibrado' },
  { id: 'subir_ataque', label: 'Subir al ataque' },
  { id: 'quedarse_atras', label: 'Quedarse atrás' },
  { id: 'libertad', label: 'Libertad creativa' },
  { id: 'marcar_fuerte', label: 'Marcaje férreo' },
];

export const TacticsBoard: React.FC<TacticsBoardProps> = ({
  club,
  players,
  onUpdateTactics,
  onInspectPlayer,
}) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'style' | 'roles' | 'bench'>('style');

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    players.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [players]);

  const tactics = club.tactics;
  const formationDef = FORMATIONS[tactics.formation];

  const starters = tactics.lineup.map((id) => playerMap[id]).filter(Boolean);
  const benchPlayers = tactics.bench.map((id) => playerMap[id]).filter(Boolean);
  const reservePlayers = players.filter(
    (p) => !tactics.lineup.includes(p.id) && !tactics.bench.includes(p.id)
  );

  const avgStarterOvr = starters.length
    ? Math.round(starters.reduce((sum, p) => sum + p.overall, 0) / starters.length)
    : 0;

  const avgChemistry = useMemo(() => {
    if (starters.length === 0) return 100;
    const total = tactics.lineup.reduce((acc, pid, idx) => {
      const p = playerMap[pid];
      const slot = formationDef.slots[idx];
      if (!p || !slot) return acc + 0.85;
      return acc + getPositionFitScore(p.position, p.secondaryPositions, slot);
    }, 0);
    return Math.round((total / 11) * 100);
  }, [tactics.lineup, playerMap, formationDef, starters.length]);

  const handlePlayerClick = (clickedId: string) => {
    if (!selectedPlayerId) {
      setSelectedPlayerId(clickedId);
      return;
    }
    if (selectedPlayerId === clickedId) {
      setSelectedPlayerId(null);
      return;
    }

    // Swap positions between lineup, bench, and reserves
    const nextLineup = [...tactics.lineup];
    const nextBench = [...tactics.bench];

    const idxAInLineup = nextLineup.indexOf(selectedPlayerId);
    const idxBInLineup = nextLineup.indexOf(clickedId);
    const idxAInBench = nextBench.indexOf(selectedPlayerId);
    const idxBInBench = nextBench.indexOf(clickedId);

    if (idxAInLineup !== -1 && idxBInLineup !== -1) {
      [nextLineup[idxAInLineup], nextLineup[idxBInLineup]] = [nextLineup[idxBInLineup], nextLineup[idxAInLineup]];
    } else if (idxAInLineup !== -1 && idxBInBench !== -1) {
      nextLineup[idxAInLineup] = clickedId;
      nextBench[idxBInBench] = selectedPlayerId;
    } else if (idxBInLineup !== -1 && idxAInBench !== -1) {
      nextLineup[idxBInLineup] = selectedPlayerId;
      nextBench[idxAInBench] = clickedId;
    } else if (idxAInLineup !== -1) {
      // B is reserve
      nextLineup[idxAInLineup] = clickedId;
    } else if (idxBInLineup !== -1) {
      // A is reserve
      nextLineup[idxBInLineup] = selectedPlayerId;
    } else if (idxAInBench !== -1 && idxBInBench !== -1) {
      [nextBench[idxAInBench], nextBench[idxBInBench]] = [nextBench[idxBInBench], nextBench[idxAInBench]];
    } else if (idxAInBench !== -1) {
      nextBench[idxAInBench] = clickedId;
    } else if (idxBInBench !== -1) {
      nextBench[idxBInBench] = selectedPlayerId;
    }

    onUpdateTactics({
      ...tactics,
      lineup: nextLineup,
      bench: nextBench,
    });
    setSelectedPlayerId(null);
  };

  const handleFormationChange = (formation: FormationId) => {
    const next = autoSelectTactics(players, formation, tactics.style, tactics);
    onUpdateTactics(next);
    setSelectedPlayerId(null);
  };

  const handleAutoPick = () => {
    const next = autoSelectTactics(players, tactics.formation, tactics.style, tactics);
    onUpdateTactics(next);
    setSelectedPlayerId(null);
  };

  const selectedPlayer = selectedPlayerId ? playerMap[selectedPlayerId] : null;
  const selectedSlotIdx = selectedPlayerId ? tactics.lineup.indexOf(selectedPlayerId) : -1;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Tactical Summary & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#121A24] border border-white/8 rounded-xl px-4 sm:px-5 py-3.5 sm:py-4">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div>
            <div className="text-[11px] text-slate-400">Sistema Activo</div>
            <div className="font-display text-2xl font-bold text-white leading-tight">{formationDef.name}</div>
          </div>
          <div className="h-8 w-px bg-white/10 hidden sm:block" />
          <div className="flex items-center gap-5 sm:gap-6">
            <div>
              <div className="text-[11px] text-slate-400">Media XI</div>
              <div className="font-mono-num text-xl font-bold text-emerald-400 leading-tight">{avgStarterOvr}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Acoplamiento</div>
              <div className="font-mono-num text-xl font-bold text-sky-400 leading-tight">{avgChemistry}%</div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 max-w-full">
          <div className="flex items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
            {(Object.keys(FORMATIONS) as FormationId[]).map((fId) => (
              <button
                key={fId}
                onClick={() => handleFormationChange(fId)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-mono-num font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  tactics.formation === fId
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {fId}
              </button>
            ))}
          </div>
          <button
            onClick={handleAutoPick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/8 hover:bg-white/15 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Mejor XI</span>
          </button>
        </div>
      </div>

      {/* Main Split: 2D Pitch + Right Tactical Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Left: Interactive 2D Pitch */}
        <div className="lg:col-span-7 bg-[#121A24] border border-white/8 rounded-xl p-3 sm:p-4 space-y-3">
          {/* Selected Player Inspector Bar (Fixed Height so layout stays calm) */}
          <div className="min-h-[42px] px-3 py-2 rounded-lg bg-[#0B1117] border border-white/8 flex flex-wrap items-center justify-between gap-3">
            {selectedPlayer ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlayerAvatar player={selectedPlayer} club={club} size={28} />
                  <div className="text-xs truncate">
                    <span className="font-semibold text-white">
                      #{selectedPlayer.shirtNumber} {selectedPlayer.name}
                    </span>
                    <span className="text-slate-400 ml-2">
                      {selectedPlayer.position} · OVR {selectedPlayer.overall} · Energía{' '}
                      <span
                        className={`font-mono-num font-semibold ${
                          selectedPlayer.stamina > 80
                            ? 'text-emerald-400'
                            : selectedPlayer.stamina > 65
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {Math.round(selectedPlayer.stamina)}%
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {selectedSlotIdx > 0 && (
                    <button
                      onClick={() => setRightTab('roles')}
                      className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      Instrucción
                    </button>
                  )}
                  <button
                    onClick={() => onInspectPlayer(selectedPlayer)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Ver Ficha</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400">
                Haz clic en dos jugadores (campo o banquillo) para intercambiarlos, o selecciona uno para ver sus detalles.
              </div>
            )}
          </div>

          {/* Football Pitch Surface */}
          <div
            className="relative w-full aspect-[4/5] sm:aspect-[10/11] rounded-xl overflow-hidden border border-emerald-400/20 select-none"
            style={{
              background:
                'repeating-linear-gradient(0deg, #0D4B2E 0px, #0D4B2E 40px, #0B4027 40px, #0B4027 80px)',
            }}
          >
            {/* Pitch SVG Markings */}
            <svg
              viewBox="0 0 100 120"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
            >
              <rect x="4" y="4" width="92" height="112" fill="none" stroke="#FFFFFF" strokeWidth="0.55" />
              <line x1="4" y1="60" x2="96" y2="60" stroke="#FFFFFF" strokeWidth="0.55" />
              <circle cx="50" cy="60" r="11" fill="none" stroke="#FFFFFF" strokeWidth="0.55" />
              <circle cx="50" cy="60" r="0.8" fill="#FFFFFF" />
              {/* Top (Attacking) Penalty Area */}
              <rect x="24" y="4" width="52" height="18" fill="none" stroke="#FFFFFF" strokeWidth="0.55" />
              <rect x="36" y="4" width="28" height="7" fill="none" stroke="#FFFFFF" strokeWidth="0.55" />
              {/* Bottom (Own) Penalty Area */}
              <rect x="24" y="98" width="52" height="18" fill="none" stroke="#FFFFFF" strokeWidth="0.55" />
              <rect x="36" y="109" width="28" height="7" fill="none" stroke="#FFFFFF" strokeWidth="0.55" />
            </svg>

            {/* 11 Compact Tactical Player Nodes */}
            {formationDef.slots.map((slot, idx) => {
              const pid = tactics.lineup[idx];
              const p = playerMap[pid];
              if (!p) return null;

              const fit = getPositionFitScore(p.position, p.secondaryPositions, slot);
              const isSelected = selectedPlayerId === p.id;
              const topPct = 100 - slot.y;
              const leftPct = slot.x;

              return (
                <button
                  key={`${slot.slotIndex}-${p.id}`}
                  onClick={() => handlePlayerClick(p.id)}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute z-10 flex flex-col items-center group cursor-pointer transition-transform duration-150 ${
                    isSelected ? 'scale-110 z-20' : 'hover:scale-105'
                  }`}
                >
                  {/* Clean Portrait Node with single OVR badge */}
                  <div
                    className={`relative rounded-full shadow-md border-2 transition-all bg-[#0E151E] ${
                      isSelected
                        ? 'ring-4 ring-emerald-400/60 border-emerald-300'
                        : fit < 0.85
                        ? 'border-amber-400'
                        : 'border-white/85'
                    }`}
                  >
                    <PlayerAvatar
                      player={p}
                      club={club}
                      size={38}
                      className="!w-8 !h-8 sm:!w-[38px] sm:!h-[38px]"
                    />
                    <span
                      className={`absolute -top-1 -right-1.5 px-1 py-0.2 rounded text-[9px] font-mono-num font-bold shadow ${
                        fit >= 0.95
                          ? 'bg-emerald-500 text-slate-950'
                          : fit >= 0.88
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {p.overall}
                    </span>
                  </div>

                  {/* Unboxed Single-Line Surname + Quiet Slot Tag */}
                  <span
                    className={`mt-1 max-w-[58px] sm:max-w-[74px] truncate text-[10px] sm:text-[11px] font-semibold leading-none whitespace-nowrap drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${
                      isSelected ? 'text-emerald-300' : 'text-white'
                    }`}
                  >
                    {p.shortName}
                  </span>
                  <span className="mt-0.5 text-[9px] font-mono-num font-medium text-emerald-100/80 uppercase tracking-wider leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {slot.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Tactical Controls, Bench & Individual Instructions */}
        <div className="lg:col-span-5 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="grid grid-cols-3 border-b border-white/10 bg-[#0E151E]">
            <button
              onClick={() => setRightTab('style')}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer ${
                rightTab === 'style'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Estilo y Plan
            </button>
            <button
              onClick={() => setRightTab('bench')}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer ${
                rightTab === 'bench'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Banquillo ({benchPlayers.length})
            </button>
            <button
              onClick={() => setRightTab('roles')}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer ${
                rightTab === 'roles'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Roles y Balón
            </button>
          </div>

          <div className="p-5 space-y-5">
            {rightTab === 'style' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Estilo Táctico Base
                  </label>
                  <div className="divide-y divide-white/6 border border-white/8 rounded-lg overflow-hidden bg-[#0B1117]">
                    {STYLE_OPTIONS.map((opt) => {
                      const active = tactics.style === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => onUpdateTactics({ ...tactics, style: opt.id })}
                          className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-500/12 text-white'
                              : 'text-slate-300 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold">{opt.label}</span>
                            {active && <span className="text-[11px] font-medium text-emerald-400">Activo</span>}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Mentalidad del Equipo
                  </label>
                  <div className="grid grid-cols-5 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                    {MENTALITY_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => onUpdateTactics({ ...tactics, mentality: m.id })}
                        className={`py-2 px-1 text-[11px] font-medium rounded-md transition-colors truncate cursor-pointer ${
                          tactics.mentality === m.id
                            ? 'bg-emerald-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title={m.label}
                      >
                        {m.label.replace('Ultra', 'U-')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Línea Defensiva
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                      {(['baja', 'media', 'alta'] as LineHeight[]).map((lh) => (
                        <button
                          key={lh}
                          onClick={() => onUpdateTactics({ ...tactics, lineHeight: lh })}
                          className={`py-1.5 text-[11px] capitalize rounded-md transition-colors cursor-pointer ${
                            tactics.lineHeight === lh
                              ? 'bg-white/15 text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {lh}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Amplitud
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                      {(['estrecha', 'equilibrada', 'ancha'] as WidthSetting[]).map((w) => (
                        <button
                          key={w}
                          onClick={() => onUpdateTactics({ ...tactics, width: w })}
                          className={`py-1.5 text-[11px] capitalize rounded-md transition-colors cursor-pointer ${
                            tactics.width === w
                              ? 'bg-white/15 text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {w === 'equilibrada' ? 'Normal' : w}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Presión
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                      {(['conservadora', 'equilibrada', 'alta', 'extrema'] as PressingIntensity[]).map((pr) => (
                        <button
                          key={pr}
                          onClick={() => onUpdateTactics({ ...tactics, pressing: pr })}
                          className={`py-1.5 text-[11px] capitalize rounded-md transition-colors cursor-pointer ${
                            tactics.pressing === pr
                              ? 'bg-white/15 text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {pr === 'conservadora' ? 'Suave' : pr === 'equilibrada' ? 'Media' : pr}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Ritmo de Pase
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                      {(['lento', 'equilibrado', 'rapido'] as TempoSetting[]).map((t) => (
                        <button
                          key={t}
                          onClick={() => onUpdateTactics({ ...tactics, tempo: t })}
                          className={`py-1.5 text-[11px] capitalize rounded-md transition-colors cursor-pointer ${
                            tactics.tempo === t
                              ? 'bg-white/15 text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {t === 'equilibrado' ? 'Normal' : t === 'rapido' ? 'Rápido' : 'Lento'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {rightTab === 'bench' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-slate-300">
                      Banquillo Completo ({benchPlayers.length})
                    </h3>
                    <span className="text-[11px] text-slate-400">Clic para intercambiar</span>
                  </div>
                  <div className="divide-y divide-white/5 border border-white/8 rounded-lg bg-[#0B1117] max-h-[430px] overflow-y-auto">
                    {benchPlayers.map((p) => {
                      const active = selectedPlayerId === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => handlePlayerClick(p.id)}
                          className={`flex items-center justify-between px-3.5 py-2.5 cursor-pointer transition-colors ${
                            active ? 'bg-emerald-500/15' : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <PlayerAvatar player={p} club={club} size={30} />
                            <span className="font-mono-num text-xs font-semibold text-slate-400 w-6">
                              #{p.shirtNumber}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                              <div className="text-[11px] text-slate-400">
                                {p.position} · Energía {Math.round(p.stamina)}%
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-mono-num text-sm font-bold text-emerald-400">
                              {p.overall}
                            </span>
                            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {reservePlayers.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-300 mb-2">
                      Reservas ({reservePlayers.length})
                    </h3>
                    <div className="divide-y divide-white/5 border border-white/8 rounded-lg bg-[#0B1117] max-h-56 overflow-y-auto">
                      {reservePlayers.map((p) => {
                        const active = selectedPlayerId === p.id;
                        return (
                          <div
                            key={p.id}
                            onClick={() => handlePlayerClick(p.id)}
                            className={`flex items-center justify-between px-3.5 py-2 cursor-pointer transition-colors ${
                              active ? 'bg-emerald-500/15' : 'hover:bg-white/5'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <PlayerAvatar player={p} club={club} size={28} />
                              <span className="font-mono-num text-xs text-slate-500 w-6">
                                #{p.shirtNumber}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-200 truncate">{p.name}</div>
                                <div className="text-[11px] text-slate-500">
                                  {p.position} · Energía {Math.round(p.stamina)}%
                                </div>
                              </div>
                            </div>
                            <span className="font-mono-num text-xs font-bold text-slate-300">
                              {p.overall}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {rightTab === 'roles' && (
              <div className="space-y-5">
                {/* Individual instruction for selected pitch starter */}
                <div className="bg-[#0B1117] border border-white/8 rounded-lg p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white mb-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span>Instrucción Individual</span>
                  </div>
                  {selectedPlayer && selectedSlotIdx > 0 ? (
                    <div className="space-y-2.5">
                      <div className="text-xs text-slate-300">
                        Jugador: <span className="font-semibold text-emerald-400">{selectedPlayer.name}</span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {INSTRUCTION_OPTIONS.map((inst) => {
                          const current = tactics.instructions[selectedPlayer.id] ?? 'equilibrado';
                          return (
                            <button
                              key={inst.id}
                              onClick={() =>
                                onUpdateTactics({
                                  ...tactics,
                                  instructions: {
                                    ...tactics.instructions,
                                    [selectedPlayer.id]: inst.id,
                                  },
                                })
                              }
                              className={`text-left px-3 py-2 text-xs rounded-md border transition-colors cursor-pointer ${
                                current === inst.id
                                  ? 'bg-emerald-500/15 border-emerald-500/50 text-white font-semibold'
                                  : 'border-white/5 text-slate-400 hover:text-white hover:bg-white/5'
                              }`}
                            >
                              {inst.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Selecciona cualquier jugador de campo en la pizarra para asignarle órdenes tácticas específicas.
                    </p>
                  )}
                </div>

                {/* Set Piece Takers */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-300">Lanzadores y Capitanía</h3>
                  {[
                    { key: 'captainId', label: 'Capitán del Equipo' },
                    { key: 'penaltyTakerId', label: 'Lanzador de Penaltis' },
                    { key: 'freeKickTakerId', label: 'Lanzador de Faltas' },
                    { key: 'cornerTakerId', label: 'Lanzador de Córners' },
                  ].map((role) => (
                    <div key={role.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3">
                      <label className="text-xs text-slate-400">{role.label}</label>
                      <select
                        value={(tactics as unknown as Record<string, string>)[role.key]}
                        onChange={(e) =>
                          onUpdateTactics({
                            ...tactics,
                            [role.key]: e.target.value,
                          })
                        }
                        className="w-full sm:w-auto sm:max-w-[210px] bg-[#0B1117] border border-white/15 rounded-lg px-2.5 py-2 sm:py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        {starters.map((p) => (
                          <option key={p.id} value={p.id}>
                            #{p.shirtNumber} {p.shortName} ({p.position})
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
