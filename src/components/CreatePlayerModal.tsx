import React, { useMemo, useState } from 'react';
import { Sparkles, UserPlus, X } from 'lucide-react';
import {
  Club,
  Player,
  PlayerAttributes,
  PlayerCustomVisual,
  Position,
} from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface CreatePlayerModalProps {
  isOpen: boolean;
  clubs: Record<string, Club>;
  defaultClubId: string;
  onCreatePlayer: (player: Player) => void;
  onClose: () => void;
}

const POSITIONS: { id: Position; label: string }[] = [
  { id: 'POR', label: 'POR · Portero' },
  { id: 'DFC', label: 'DFC · Central' },
  { id: 'LD', label: 'LD · Lateral Der.' },
  { id: 'LI', label: 'LI · Lateral Izq.' },
  { id: 'MCD', label: 'MCD · Pivote' },
  { id: 'MC', label: 'MC · Centrocampista' },
  { id: 'MCO', label: 'MCO · Mediapunta' },
  { id: 'ED', label: 'ED · Extremo Der.' },
  { id: 'EI', label: 'EI · Extremo Izq.' },
  { id: 'DC', label: 'DC · Delantero' },
];

const NATIONALITIES = [
  'ESP', 'ARG', 'BRA', 'FRA', 'ENG', 'GER', 'ITA', 'POR', 'NED', 'URU',
  'COL', 'BEL', 'CRO', 'NOR', 'MAR', 'JPN', 'USA', 'MEX', 'CHI', 'SUI',
];

const SKIN_SWATCHES = [
  '#F9D5B8',
  '#F2C29B',
  '#E0A87E',
  '#C68652',
  '#9E6137',
  '#6F3F21',
  '#4F2B16',
];

const HAIR_STYLES: { id: PlayerCustomVisual['hairStyle']; label: string }[] = [
  { id: 'short_fade', label: 'Degradado Corto' },
  { id: 'curly_fade', label: 'Rizado Degradado' },
  { id: 'quiff', label: 'Tupé' },
  { id: 'parted', label: 'Raya al Lado' },
  { id: 'slick_back', label: 'Hacia Atrás' },
  { id: 'buzz', label: 'Rapado' },
  { id: 'braids', label: 'Trenzas' },
  { id: 'dreads', label: 'Rastas' },
  { id: 'long_wavy', label: 'Melena' },
  { id: 'afro', label: 'Afro' },
  { id: 'bleached', label: 'Rubio Platino' },
  { id: 'bald', label: 'Calvo' },
];

const HAIR_COLORS = [
  '#151210',
  '#2C211A',
  '#4B3626',
  '#7A5F42',
  '#C9A465',
  '#D49E54',
  '#A83B24',
  '#CBD5E1',
];

const FACIAL_HAIR_OPTIONS: { id: PlayerCustomVisual['facialHair']; label: string }[] = [
  { id: 'none', label: 'Afeitado' },
  { id: 'stubble', label: 'Sombra' },
  { id: 'goatee', label: 'Perilla' },
  { id: 'full_beard', label: 'Barba' },
];

function computePositionOverall(pos: Position, a: PlayerAttributes): number {
  let raw = 75;
  if (pos === 'POR') {
    raw = a.tiro * 0.28 + a.defensa * 0.24 + a.regate * 0.2 + a.fisico * 0.16 + a.pase * 0.12;
  } else if (pos === 'DFC') {
    raw = a.defensa * 0.36 + a.fisico * 0.26 + a.ritmo * 0.15 + a.pase * 0.14 + a.regate * 0.09;
  } else if (pos === 'LD' || pos === 'LI') {
    raw = a.ritmo * 0.26 + a.defensa * 0.25 + a.pase * 0.2 + a.fisico * 0.15 + a.regate * 0.14;
  } else if (pos === 'MCD') {
    raw = a.defensa * 0.28 + a.pase * 0.25 + a.fisico * 0.22 + a.regate * 0.14 + a.ritmo * 0.11;
  } else if (pos === 'MC') {
    raw = a.pase * 0.3 + a.regate * 0.22 + a.defensa * 0.16 + a.fisico * 0.14 + a.tiro * 0.1 + a.ritmo * 0.08;
  } else if (pos === 'MCO') {
    raw = a.pase * 0.28 + a.regate * 0.28 + a.tiro * 0.22 + a.ritmo * 0.14 + a.fisico * 0.08;
  } else if (pos === 'ED' || pos === 'EI') {
    raw = a.ritmo * 0.28 + a.regate * 0.28 + a.tiro * 0.22 + a.pase * 0.16 + a.fisico * 0.06;
  } else {
    raw = a.tiro * 0.34 + a.ritmo * 0.22 + a.regate * 0.18 + a.fisico * 0.16 + a.pase * 0.1;
  }
  return Math.max(50, Math.min(98, Math.round(raw)));
}

function computeValue(overall: number, age: number): number {
  const base = Math.pow(Math.max(1, overall - 62), 1.72) * 0.19;
  const ageFactor = age <= 23 ? 1.28 : age <= 27 ? 1.12 : age <= 30 ? 0.85 : age <= 33 ? 0.52 : 0.25;
  return Math.max(1.5, Math.round(base * ageFactor * 10) / 10);
}

export const CreatePlayerModal: React.FC<CreatePlayerModalProps> = ({
  isOpen,
  clubs,
  defaultClubId,
  onCreatePlayer,
  onClose,
}) => {
  const [name, setName] = useState('Mateo Rivera');
  const [shortName, setShortName] = useState('Rivera');
  const [shirtNumber, setShirtNumber] = useState(29);
  const [nationality, setNationality] = useState('ESP');
  const [age, setAge] = useState(20);
  const [position, setPosition] = useState<Position>('DC');
  const [foot, setFoot] = useState<'D' | 'I' | 'A'>('D');
  const [clubId, setClubId] = useState(defaultClubId);

  const [attributes, setAttributes] = useState<PlayerAttributes>({
    ritmo: 84,
    tiro: 82,
    pase: 76,
    regate: 83,
    defensa: 44,
    fisico: 77,
  });

  const [customVisual, setCustomVisual] = useState<PlayerCustomVisual>({
    skinIndex: 1,
    hairStyle: 'short_fade',
    hairColor: '#2C211A',
    facialHair: 'none',
  });

  const overall = useMemo(() => computePositionOverall(position, attributes), [position, attributes]);
  const marketValue = useMemo(() => computeValue(overall, age), [overall, age]);

  if (!isOpen) return null;

  const targetClub = clubs[clubId] ?? clubs[defaultClubId];
  const sortedClubs = Object.values(clubs).sort((a, b) => a.name.localeCompare(b.name));

  const applyPreset = (tier: 'promesa' | 'titular' | 'estrella') => {
    const base = tier === 'promesa' ? 75 : tier === 'titular' ? 83 : 91;
    if (position === 'POR') {
      setAttributes({
        ritmo: Math.max(48, base - 24),
        tiro: base + 2,
        pase: base - 5,
        regate: base,
        defensa: base,
        fisico: base - 1,
      });
    } else if (position === 'DFC' || position === 'LD' || position === 'LI') {
      setAttributes({
        ritmo: position === 'DFC' ? base - 6 : base + 2,
        tiro: Math.max(45, base - 25),
        pase: base - 6,
        regate: base - 9,
        defensa: base + 2,
        fisico: base + 1,
      });
    } else if (position === 'MCD' || position === 'MC' || position === 'MCO') {
      setAttributes({
        ritmo: base - 4,
        tiro: position === 'MCO' ? base - 1 : base - 9,
        pase: base + 3,
        regate: base + 1,
        defensa: position === 'MCD' ? base + 1 : position === 'MC' ? base - 8 : 52,
        fisico: base - 5,
      });
    } else {
      setAttributes({
        ritmo: base + 3,
        tiro: position === 'DC' ? base + 3 : base - 2,
        pase: base - 6,
        regate: base + 1,
        defensa: 42,
        fisico: base - 4,
      });
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    const parts = val.trim().split(/\s+/);
    if (parts.length > 0 && parts[0] !== '') {
      setShortName(parts[parts.length - 1].slice(0, 14));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Nuevo Jugador';
    const cleanShort = shortName.trim() || cleanName.split(/\s+/).slice(-1)[0];
    const secondaryPositions: Position[] =
      position === 'DC'
        ? ['EI', 'ED']
        : position === 'MC'
        ? ['MCD', 'MCO']
        : position === 'DFC'
        ? ['MCD']
        : [];

    const newPlayer: Player = {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: cleanName,
      shortName: cleanShort,
      nationality,
      age: Math.max(16, Math.min(40, age)),
      position,
      secondaryPositions,
      shirtNumber: Math.max(1, Math.min(99, shirtNumber)),
      foot,
      overall,
      potential: age <= 22 ? Math.min(96, overall + 6) : age <= 26 ? Math.min(95, overall + 2) : overall,
      attributes: { ...attributes },
      stamina: 99,
      morale: 88,
      form: 82,
      marketValue,
      wage: Math.round(Math.max(18, overall * overall * 0.032 - 110)),
      clubId: targetClub?.id ?? defaultClubId,
      seasonStats: {
        played: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        yellowCards: 0,
        redCards: 0,
        ratingSum: 0,
      },
      customVisual: { ...customVisual },
      isCustom: true,
    };

    onCreatePlayer(newPlayer);
    onClose();
  };

  const attrRows: { key: keyof PlayerAttributes; label: string }[] = [
    { key: 'ritmo', label: 'Ritmo (RIT)' },
    { key: 'tiro', label: position === 'POR' ? 'Reflejos (REF)' : 'Tiro (TIR)' },
    { key: 'pase', label: position === 'POR' ? 'Saque (SAQ)' : 'Pase (PAS)' },
    { key: 'regate', label: position === 'POR' ? 'Blocaje (BLO)' : 'Regate (REG)' },
    { key: 'defensa', label: position === 'POR' ? 'Colocación (COL)' : 'Defensa (DEF)' },
    { key: 'fisico', label: position === 'POR' ? 'Estirada (EST)' : 'Físico (FIS)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#121A24] border border-white/15 rounded-2xl max-w-4xl w-full max-h-[92dvh] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#0E151E] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserPlus className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                Crear Jugador Personalizado
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Diseña atributos, aspecto y posición para incorporarlo a la temporada 2026/27.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg cursor-pointer shrink-0"
            aria-label="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
          {/* Left: Live Card Preview & Appearance Editor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#0B1117] border border-white/10 rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4">
              <PlayerAvatar
                player={{
                  id: 'preview_custom',
                  name,
                  nationality,
                  age,
                  position,
                  customVisual,
                }}
                club={targetClub}
                size={84}
                className="!w-16 !h-16 sm:!w-[84px] sm:!h-[84px]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-sky-400">{position}</span>
                  <span className="font-mono-num text-2xl font-bold text-emerald-400 leading-none">
                    {overall}
                  </span>
                </div>
                <div className="font-display text-xl font-bold text-white truncate mt-0.5">
                  {name || 'Nuevo Jugador'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  #{shirtNumber} · {nationality} · {age} años · €{marketValue.toFixed(1)}M
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-1">
                  Club: <span className="text-white font-medium">{targetClub?.name}</span>
                </div>
              </div>
            </div>

            {/* Appearance Controls */}
            <div className="bg-[#0B1117] border border-white/10 rounded-xl p-4 space-y-3.5">
              <div className="text-xs font-semibold text-white">Apariencia del Jugador</div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Tono de piel</div>
                <div className="flex flex-wrap items-center gap-2">
                  {SKIN_SWATCHES.map((hex, idx) => (
                    <button
                      type="button"
                      key={hex}
                      onClick={() => setCustomVisual({ ...customVisual, skinIndex: idx })}
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        customVisual.skinIndex === idx
                          ? 'border-emerald-400 scale-115'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      aria-label={`Tono de piel ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Peinado</div>
                <select
                  value={customVisual.hairStyle}
                  onChange={(e) =>
                    setCustomVisual({
                      ...customVisual,
                      hairStyle: e.target.value as PlayerCustomVisual['hairStyle'],
                    })
                  }
                  className="w-full bg-[#121A24] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {HAIR_STYLES.map((hs) => (
                    <option key={hs.id} value={hs.id}>
                      {hs.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Color de pelo</div>
                <div className="flex flex-wrap items-center gap-2">
                  {HAIR_COLORS.map((hex) => (
                    <button
                      type="button"
                      key={hex}
                      onClick={() => setCustomVisual({ ...customVisual, hairColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        customVisual.hairColor === hex
                          ? 'border-emerald-400 scale-115'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      aria-label={`Color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Barba / Vello facial</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {FACIAL_HAIR_OPTIONS.map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setCustomVisual({ ...customVisual, facialHair: opt.id })}
                      className={`py-1.5 text-[11px] rounded-md border transition-colors cursor-pointer ${
                        customVisual.facialHair === opt.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold'
                          : 'bg-[#121A24] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Bio + Position + 6 Attribute Sliders */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Nombre en Camiseta
                </label>
                <input
                  type="text"
                  required
                  maxLength={16}
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Posición
                </label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as Position)}
                  className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {POSITIONS.map((pos) => (
                    <option key={pos.id} value={pos.id}>
                      {pos.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Club Destino
                </label>
                <select
                  value={clubId}
                  onChange={(e) => setClubId(e.target.value)}
                  className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {sortedClubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.id === defaultClubId ? '(Tu Club)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Dorsal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={shirtNumber}
                    onChange={(e) => setShirtNumber(Number(e.target.value) || 1)}
                    className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono-num text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Edad
                  </label>
                  <input
                    type="number"
                    min={16}
                    max={40}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value) || 18)}
                    className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono-num text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Nacionalidad
                  </label>
                  <select
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    className="w-full bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {NATIONALITIES.map((nat) => (
                      <option key={nat} value={nat}>
                        {nat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Foot & Presets */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">Pie:</span>
                {(['D', 'I', 'A'] as const).map((f) => (
                  <button
                    type="button"
                    key={f}
                    onClick={() => setFoot(f)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                      foot === f
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#0B1117] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f === 'D' ? 'Diestro' : f === 'I' ? 'Zurdo' : 'Ambi.'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <button
                  type="button"
                  onClick={() => applyPreset('promesa')}
                  className="px-2.5 py-1 text-[11px] bg-[#0B1117] border border-white/10 hover:border-white/25 text-slate-300 rounded cursor-pointer"
                >
                  Promesa 75
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('titular')}
                  className="px-2.5 py-1 text-[11px] bg-[#0B1117] border border-white/10 hover:border-white/25 text-slate-300 rounded cursor-pointer"
                >
                  Titular 83
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('estrella')}
                  className="px-2.5 py-1 text-[11px] bg-[#0B1117] border border-amber-400/35 hover:border-amber-400 text-amber-300 rounded cursor-pointer"
                >
                  Estrella 91
                </button>
              </div>
            </div>

            {/* Attributes Sliders */}
            <div className="bg-[#0B1117] border border-white/10 rounded-xl p-4 space-y-2.5">
              {attrRows.map((row) => (
                <div key={row.key} className="grid grid-cols-12 items-center gap-2 sm:gap-3">
                  <span className="col-span-5 sm:col-span-4 text-xs font-medium text-slate-300 truncate">{row.label}</span>
                  <input
                    type="range"
                    min={35}
                    max={99}
                    value={attributes[row.key]}
                    onChange={(e) =>
                      setAttributes({ ...attributes, [row.key]: Number(e.target.value) })
                    }
                    className="col-span-5 sm:col-span-6 accent-emerald-500 cursor-pointer"
                  />
                  <span className="col-span-2 text-right font-mono-num text-sm font-bold text-emerald-400">
                    {attributes[row.key]}
                  </span>
                </div>
              ))}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Fichar Jugador Creado ({overall} Media)</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
