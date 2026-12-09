import React, { useMemo, useState } from 'react';
import { ArrowUpDown, BatteryCharging, Search, UserPlus } from 'lucide-react';
import { Club, Player, Position } from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface SquadViewProps {
  club: Club;
  players: Player[];
  onInspectPlayer: (player: Player) => void;
  onOpenCreatePlayer?: () => void;
  onRestoreEnergy?: () => void;
}

type SortKey = 'overall' | 'age' | 'ritmo' | 'tiro' | 'pase' | 'regate' | 'defensa' | 'fisico' | 'stamina' | 'goals' | 'marketValue';

export const SquadView: React.FC<SquadViewProps> = ({
  club,
  players,
  onInspectPlayer,
  onOpenCreatePlayer,
  onRestoreEnergy,
}) => {
  const [filterGroup, setFilterGroup] = useState<'ALL' | 'POR' | 'DEF' | 'MED' | 'DEL'>('ALL');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('overall');
  const [sortAsc, setSortAsc] = useState(false);
  const [energyRestoredMsg, setEnergyRestoredMsg] = useState<boolean>(false);

  const isGroupMatch = (pos: Position) => {
    if (filterGroup === 'ALL') return true;
    if (filterGroup === 'POR') return pos === 'POR';
    if (filterGroup === 'DEF') return pos === 'DFC' || pos === 'LD' || pos === 'LI';
    if (filterGroup === 'MED') return pos === 'MCD' || pos === 'MC' || pos === 'MCO';
    return pos === 'ED' || pos === 'EI' || pos === 'DC';
  };

  const filtered = useMemo(() => {
    return players
      .filter((p) => isGroupMatch(p.position))
      .filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.nationality.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => {
        let va = 0;
        let vb = 0;
        if (sortKey === 'overall') { va = a.overall; vb = b.overall; }
        else if (sortKey === 'age') { va = a.age; vb = b.age; }
        else if (sortKey === 'stamina') { va = a.stamina; vb = b.stamina; }
        else if (sortKey === 'goals') { va = a.seasonStats.goals; vb = b.seasonStats.goals; }
        else if (sortKey === 'marketValue') { va = a.marketValue; vb = b.marketValue; }
        else { va = a.attributes[sortKey]; vb = b.attributes[sortKey]; }
        return sortAsc ? va - vb : vb - va;
      });
  }, [players, filterGroup, search, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const starterSet = new Set(club.tactics.lineup);
  const benchSet = new Set(club.tactics.bench);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 bg-[#121A24] border border-white/8 rounded-xl px-4 sm:px-5 py-3.5 sm:py-4">
        <div className="flex sm:flex-wrap items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          {[
            { id: 'ALL', label: `Todos (${players.length})` },
            { id: 'POR', label: 'Porteros' },
            { id: 'DEF', label: 'Defensas' },
            { id: 'MED', label: 'Medios' },
            { id: 'DEL', label: 'Delanteros' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterGroup(tab.id as typeof filterGroup)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                filterGroup === tab.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 min-w-[180px] md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar jugador o país..."
              className="w-full bg-[#0B1117] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          {onRestoreEnergy && (
            <button
              onClick={() => {
                onRestoreEnergy();
                setEnergyRestoredMsg(true);
                setTimeout(() => setEnergyRestoredMsg(false), 3000);
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold bg-sky-500/15 border border-sky-400/40 hover:bg-sky-500/25 text-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <BatteryCharging className="w-3.5 h-3.5" />
              <span>Energía 100%</span>
            </button>
          )}
          {onOpenCreatePlayer && (
            <button
              onClick={onOpenCreatePlayer}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Crear Jugador</span>
            </button>
          )}
        </div>
      </div>

      {energyRestoredMsg && (
        <div className="px-4 py-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 text-xs font-medium text-emerald-300">
          Toda la plantilla ha recuperado el 100% de energía física y está lista para competir.
        </div>
      )}

      {/* Mobile Touch Cards List (< md) */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center justify-between gap-2 bg-[#121A24] border border-white/8 rounded-xl px-3.5 py-2.5">
          <span className="text-[11px] font-semibold text-slate-400">
            {filtered.length} jugadores
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">Ordenar:</span>
            <select
              value={sortKey}
              onChange={(e) => {
                setSortKey(e.target.value as SortKey);
                setSortAsc(false);
              }}
              className="bg-[#0B1117] border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="overall">Media</option>
              <option value="stamina">Energía</option>
              <option value="age">Edad</option>
              <option value="goals">Goles</option>
              <option value="marketValue">Valor</option>
            </select>
          </div>
        </div>

        <div className="bg-[#121A24] border border-white/8 rounded-xl divide-y divide-white/6 overflow-hidden">
          {filtered.map((p) => {
            const roleStatus = starterSet.has(p.id)
              ? 'Titular'
              : benchSet.has(p.id)
              ? 'Suplente'
              : 'Reserva';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onInspectPlayer(p)}
                className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer touch-manipulation"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar player={p} club={club} size={40} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                        #{p.shirtNumber}
                      </span>
                      <span className="text-sm font-semibold text-white truncate">
                        {p.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                      <span className="font-semibold text-sky-400">{p.position}</span>
                      <span>·</span>
                      <span>{p.age}a</span>
                      <span>·</span>
                      <span>{roleStatus}</span>
                      <span>·</span>
                      <span>{p.seasonStats.goals}G/{p.seasonStats.assists}A</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-right font-mono-num">
                  <div>
                    <div
                      className={`text-xs font-semibold ${
                        p.stamina >= 80
                          ? 'text-emerald-400'
                          : p.stamina >= 65
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {Math.round(p.stamina)}%
                    </div>
                    <div className="text-[10px] text-slate-500">€{p.marketValue.toFixed(1)}M</div>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-[#0B1117] border border-emerald-500/35 flex items-center justify-center text-sm font-bold text-emerald-400">
                    {p.overall}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Full Squad Data Table (>= md) */}
      <div className="hidden md:block bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#0E151E] text-[11px] font-semibold text-slate-400">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="py-3 px-2">Jugador</th>
                <th className="py-3 px-2">Pos</th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('age')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                    Edad <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('overall')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer text-emerald-400">
                    Media <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('ritmo')} className="hover:text-white cursor-pointer">RIT</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('tiro')} className="hover:text-white cursor-pointer">TIR</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('pase')} className="hover:text-white cursor-pointer">PAS</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('regate')} className="hover:text-white cursor-pointer">REG</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('defensa')} className="hover:text-white cursor-pointer">DEF</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('fisico')} className="hover:text-white cursor-pointer">FIS</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('stamina')} className="hover:text-white cursor-pointer">Energía</button>
                </th>
                <th className="py-3 px-2 text-right">
                  <button onClick={() => toggleSort('goals')} className="hover:text-white cursor-pointer">G / A</button>
                </th>
                <th className="py-3 pl-2 pr-4 text-right">
                  <button onClick={() => toggleSort('marketValue')} className="hover:text-white cursor-pointer">Valor</button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {filtered.map((p) => {
                const roleStatus = starterSet.has(p.id)
                  ? 'Titular'
                  : benchSet.has(p.id)
                  ? 'Suplente'
                  : 'Reserva';
                return (
                  <tr
                    key={p.id}
                    onClick={() => onInspectPlayer(p)}
                    className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono-num text-slate-400">
                      {p.shirtNumber}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar player={p} club={club} size={34} />
                        <div>
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.nationality} · {roleStatus}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-sky-400">{p.position}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.age}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-sm font-bold text-emerald-400">
                      {p.overall}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.attributes.ritmo}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.attributes.tiro}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.attributes.pase}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.attributes.regate}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.attributes.defensa}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">{p.attributes.fisico}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num">
                      <span
                        className={
                          p.stamina >= 80
                            ? 'text-emerald-400'
                            : p.stamina >= 65
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }
                      >
                        {Math.round(p.stamina)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-200">
                      {p.seasonStats.goals} / {p.seasonStats.assists}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-mono-num text-slate-200">
                      €{p.marketValue.toFixed(1)}M
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
