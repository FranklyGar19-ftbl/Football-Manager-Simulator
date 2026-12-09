import React, { useMemo, useState } from 'react';
import { Search, ArrowRightLeft, Lock, Unlock, Inbox, Check, X, Handshake, Sparkles } from 'lucide-react';
import { CareerState, Player, Position } from '../types/football';
import { getSeasonWindowInfo } from '../engine/competitionStats';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { TransferNegotiationModal } from './TransferNegotiationModal';

interface TransferMarketViewProps {
  career: CareerState;
  onBuyPlayer: (player: Player, price: number) => { ok: boolean; message: string };
  onSellPlayer: (player: Player, price: number) => { ok: boolean; message: string };
  onAcceptOffer: (offerId: string) => { ok: boolean; message: string };
  onRejectOffer: (offerId: string) => void;
  onInspectPlayer: (player: Player) => void;
}

export const TransferMarketView: React.FC<TransferMarketViewProps> = ({
  career,
  onBuyPlayer,
  onSellPlayer,
  onAcceptOffer,
  onRejectOffer,
  onInspectPlayer,
}) => {
  const [mode, setMode] = useState<'buy' | 'sell' | 'offers'>('buy');
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('ALL');
  const [clubFilter, setClubFilter] = useState('ALL');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [maxPrice, setMaxPrice] = useState<number>(220);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [negotiatingPlayer, setNegotiatingPlayer] = useState<Player | null>(null);

  const windowInfo = getSeasonWindowInfo(career.currentMatchday, career.totalMatchdays);
  const pendingOffers = useMemo(
    () => (career.incomingOffers ?? []).filter((o) => o.status === 'pending'),
    [career.incomingOffers]
  );

  const userClub = career.clubs[career.userClubId];

  const availableClubs = useMemo(() => {
    return Object.values(career.clubs)
      .filter((c) => c.id !== career.userClubId)
      .filter((c) => {
        if (leagueFilter === 'ALL') return true;
        if (leagueFilter === 'europe_ucl') return career.ucl.participants.includes(c.id);
        if (leagueFilter === 'europe_uel') return Boolean(career.uel?.participants.includes(c.id));
        if (leagueFilter === 'europe_uecl') return Boolean(career.uecl?.participants.includes(c.id));
        return c.leagueId === leagueFilter;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [career.clubs, career.userClubId, career.ucl.participants, career.uel, career.uecl, leagueFilter]);

  const marketPlayers = useMemo(() => {
    const filtered = Object.values(career.players)
      .filter((p) => (mode === 'buy' ? p.clubId !== career.userClubId : p.clubId === career.userClubId))
      .filter((p) => {
        if (mode === 'buy' && leagueFilter !== 'ALL') {
          const c = career.clubs[p.clubId];
          if (leagueFilter === 'europe_ucl') {
            if (!career.ucl.participants.includes(p.clubId)) return false;
          } else if (leagueFilter === 'europe_uel') {
            if (!career.uel?.participants.includes(p.clubId)) return false;
          } else if (leagueFilter === 'europe_uecl') {
            if (!career.uecl?.participants.includes(p.clubId)) return false;
          } else if (c?.leagueId !== leagueFilter) {
            return false;
          }
        }
        if (mode === 'buy' && clubFilter !== 'ALL' && p.clubId !== clubFilter) return false;
        if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        const askingPrice = Math.round(p.marketValue * (p.overall >= 88 ? 1.25 : 1.1) * 10) / 10;
        if (mode === 'buy' && askingPrice > maxPrice) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const cName = career.clubs[p.clubId]?.name.toLowerCase() ?? '';
          return p.name.toLowerCase().includes(q) || cName.includes(q);
        }
        return true;
      })
      .sort((a, b) => b.overall - a.overall);

    if (clubFilter !== 'ALL' || search.trim().length > 0 || mode === 'sell') {
      return filtered;
    }
    return filtered.slice(0, 120);
  }, [
    career.players,
    career.clubs,
    career.userClubId,
    career.ucl.participants,
    career.uel,
    career.uecl,
    mode,
    leagueFilter,
    clubFilter,
    posFilter,
    maxPrice,
    search,
  ]);

  const handleAction = (p: Player, price: number) => {
    if (mode === 'buy') {
      setNegotiatingPlayer(p);
      return;
    }
    const res = onSellPlayer(p, price);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleNegotiationSuccess = (
    finalFee: number,
    finalWage: number,
    contractYears: number,
    sellOnPct: number
  ) => {
    if (!negotiatingPlayer) return;
    const res = onBuyPlayer({ ...negotiatingPlayer, wage: finalWage }, finalFee);
    setFeedback({ ok: res.ok, text: res.message });
    setNegotiatingPlayer(null);
  };

  return (
    <div className="space-y-5">
      {/* Real-Life Transfer Window Status Banner */}
      <div
        className={`rounded-xl border px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          windowInfo.isMarketOpen
            ? 'bg-emerald-500/10 border-emerald-500/30'
            : 'bg-[#121A24] border-amber-400/25'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              windowInfo.isMarketOpen ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-400/15 text-amber-300'
            }`}
          >
            {windowInfo.isMarketOpen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <span>{windowInfo.windowLabel}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className={windowInfo.isMarketOpen ? 'text-emerald-400' : 'text-amber-300'}>
                {windowInfo.monthName} (Jornada {Math.min(career.currentMatchday, career.totalMatchdays)})
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">{windowInfo.nextWindowHint}</p>
          </div>
        </div>

        {!windowInfo.isMarketOpen && (
          <div className="text-[11px] text-amber-200/90 font-medium">
            Modo ojeador activo · Traspasos bloqueados hasta la próxima ventana
          </div>
        )}
      </div>

      {/* Header & Budget Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4 bg-[#121A24] border border-white/8 rounded-xl px-4 sm:px-5 py-3.5 sm:py-4">
        <div className="flex items-center gap-4 max-w-full">
          <div className="flex items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
            <button
              onClick={() => { setMode('buy'); setFeedback(null); }}
              className={`px-3.5 sm:px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                mode === 'buy' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Ojeador y Fichajes
            </button>
            <button
              onClick={() => { setMode('sell'); setFeedback(null); }}
              className={`px-3.5 sm:px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                mode === 'sell' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Vender Jugadores
            </button>
            <button
              onClick={() => { setMode('offers'); setFeedback(null); }}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                mode === 'offers' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Ofertas ({pendingOffers.length})</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs">
          {mode !== 'offers' && (
            <div>
              <span className="text-slate-400">Mostrando: </span>
              <span className="font-mono-num font-semibold text-white">{marketPlayers.length}</span>
              <span className="text-slate-400"> jugadores</span>
            </div>
          )}
          <div>
            <span className="text-slate-400">Presupuesto Disponible: </span>
            <span className="font-mono-num text-base font-bold text-emerald-400">
              €{userClub.budget.toFixed(1)}M
            </span>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-xs font-medium ${
            feedback.ok
              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/12 border-rose-500/40 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {mode === 'offers' ? (
        <div className="bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Ofertas Recibidas por tus Jugadores
            </h3>
            <span className="text-xs text-slate-400">
              {windowInfo.isMarketOpen
                ? 'Negociación abierta · Responde antes de que expiren'
                : 'Mercado cerrado · Las ofertas se reactivan al abrir la ventana'}
            </span>
          </div>

          {pendingOffers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {windowInfo.isMarketOpen
                ? 'No tienes ofertas pendientes en este momento. Avanza jornadas durante el mercado abierto para recibir propuestas de otros clubes.'
                : 'El mercado de fichajes está cerrado. Recibirás nuevas ofertas cuando abra el Mercado de Invierno o Verano.'}
            </div>
          ) : (
            <div className="divide-y divide-white/6">
              {pendingOffers.map((offer) => {
                const player = career.players[offer.playerId];
                const fromClub = career.clubs[offer.fromClubId];
                if (!player || !fromClub) return null;

                return (
                  <div
                    key={offer.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        onClick={() => onInspectPlayer(player)}
                        className="cursor-pointer shrink-0"
                      >
                        <PlayerAvatar player={player} club={userClub} size={46} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-300 font-semibold">
                          <span>Oferta Oficial</span>
                          <span aria-hidden="true" className="text-slate-500">·</span>
                          <span className="text-slate-400 font-normal">
                            Expira tras J{offer.expiresMatchday}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {fromClub.name} quiere fichar a{' '}
                          <button
                            onClick={() => onInspectPlayer(player)}
                            className="text-emerald-400 hover:underline cursor-pointer"
                          >
                            {player.name}
                          </button>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                          <ClubCrest club={fromClub} size={18} />
                          <span>
                            {player.position} · Media {player.overall} · Valor €{player.marketValue.toFixed(1)}M
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                      <div className="text-left md:text-right">
                        <div className="text-[11px] text-slate-400">Oferta económica</div>
                        <div className="font-mono-num text-xl font-bold text-emerald-400">
                          €{offer.offerAmount.toFixed(1)}M
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onRejectOffer(offer.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/8 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Rechazar</span>
                        </button>
                        <button
                          onClick={() => {
                            const res = onAcceptOffer(offer.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          disabled={!windowInfo.isMarketOpen}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aceptar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#121A24] border border-white/8 rounded-xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nombre o club..."
            className="w-full bg-[#0B1117] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {mode === 'buy' && (
          <select
            value={leagueFilter}
            onChange={(e) => {
              setLeagueFilter(e.target.value);
              setClubFilter('ALL');
            }}
            className="bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Todas las Ligas</option>
            {career.leagues.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
            <option value="europe_ucl">Europa (UCL 26/27)</option>
            {career.uel && <option value="europe_uel">Europa (UEL 26/27)</option>}
            {career.uecl && <option value="europe_uecl">Europa (UECL 26/27)</option>}
          </select>
        )}

        {mode === 'buy' && (
          <select
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            className="bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Todos los Clubes ({availableClubs.length})</option>
            {availableClubs.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}

        <select
          value={posFilter}
          onChange={(e) => setPosFilter(e.target.value as 'ALL' | Position)}
          className="bg-[#0B1117] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
        >
          <option value="ALL">Todas las Posiciones</option>
          {(['POR', 'DFC', 'LD', 'LI', 'MCD', 'MC', 'MCO', 'ED', 'EI', 'DC'] as Position[]).map((pos) => (
            <option key={pos} value={pos}>{pos}</option>
          ))}
        </select>

        {mode === 'buy' && (
          <div className="flex items-center gap-3 bg-[#0B1117] border border-white/10 rounded-lg px-3 py-1.5">
            <span className="text-[11px] text-slate-400 whitespace-nowrap font-mono-num">Máx: €{maxPrice}M</span>
            <input
              type="range"
              min={10}
              max={220}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Mobile Cards List (< md) */}
      <div className="md:hidden bg-[#121A24] border border-white/8 rounded-xl divide-y divide-white/6 overflow-hidden">
        {marketPlayers.map((p) => {
          const club = career.clubs[p.clubId];
          const price =
            mode === 'buy'
              ? Math.round(p.marketValue * (p.overall >= 88 ? 1.25 : 1.1) * 10) / 10
              : Math.round(p.marketValue * 0.92 * 10) / 10;
          const canAfford = mode === 'sell' || userClub.budget >= price;

          return (
            <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onInspectPlayer(p)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer touch-manipulation"
              >
                <PlayerAvatar player={p} club={club} size={40} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{p.name}</div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                    <span className="font-semibold text-sky-400">{p.position}</span>
                    <span>·</span>
                    <span className="font-mono-num font-bold text-emerald-400">{p.overall}</span>
                    <span>·</span>
                    <span>{p.age}a</span>
                    {club && (
                      <>
                        <span>·</span>
                        <span className="truncate max-w-[100px]">{club.shortCode}</span>
                      </>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="font-mono-num text-xs font-bold text-white">
                  €{price.toFixed(1)}M
                </span>
                <button
                  onClick={() => handleAction(p, price)}
                  disabled={!canAfford || !windowInfo.isMarketOpen}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer touch-manipulation"
                >
                  {mode === 'buy' ? <Handshake className="w-3.5 h-3.5" /> : <ArrowRightLeft className="w-3 h-3" />}
                  <span>{!windowInfo.isMarketOpen ? 'Cerrado' : mode === 'buy' ? 'Negociar' : 'Vender'}</span>
                </button>
              </div>
            </div>
          );
        })}
        {marketPlayers.length === 0 && (
          <div className="py-10 text-center text-slate-400 text-xs">
            No se encontraron jugadores con los filtros actuales.
          </div>
        )}
      </div>

      {/* Desktop Results Table (>= md) */}
      <div className="hidden md:block bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#0E151E] text-[11px] font-semibold text-slate-400">
                <th className="py-3 pl-4 pr-2">Jugador</th>
                <th className="py-3 px-2">Club Actual</th>
                <th className="py-3 px-2">Pos</th>
                <th className="py-3 px-2 text-right">Edad</th>
                <th className="py-3 px-2 text-right">Media</th>
                <th className="py-3 px-2 text-right">Pot</th>
                <th className="py-3 px-2 text-right">{mode === 'buy' ? 'Precio Traspaso' : 'Oferta Recibida'}</th>
                <th className="py-3 pl-2 pr-4 text-right">Operación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {marketPlayers.map((p) => {
                const club = career.clubs[p.clubId];
                const price =
                  mode === 'buy'
                    ? Math.round(p.marketValue * (p.overall >= 88 ? 1.25 : 1.1) * 10) / 10
                    : Math.round(p.marketValue * 0.92 * 10) / 10;
                const canAfford = mode === 'sell' || userClub.budget >= price;

                return (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td
                      onClick={() => onInspectPlayer(p)}
                      className="py-3 pl-4 pr-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <PlayerAvatar player={p} club={club} size={34} />
                        <div>
                          <div className="font-semibold text-white hover:text-emerald-400 transition-colors">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-400">{p.nationality}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      {club && (
                        <div className="flex items-center gap-2">
                          <ClubCrest club={club} size={22} />
                          <span className="text-slate-300">{club.name}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-2 font-semibold text-sky-400">{p.position}</td>
                    <td className="py-3 px-2 text-right font-mono-num text-slate-300">{p.age}</td>
                    <td className="py-3 px-2 text-right font-mono-num font-bold text-emerald-400">{p.overall}</td>
                    <td className="py-3 px-2 text-right font-mono-num text-slate-400">{p.potential}</td>
                    <td className="py-3 px-2 text-right font-mono-num font-semibold text-white">
                      €{price.toFixed(1)}M
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right">
                      <button
                        onClick={() => handleAction(p, price)}
                        disabled={!canAfford || !windowInfo.isMarketOpen}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        {mode === 'buy' ? <Handshake className="w-3.5 h-3.5" /> : <ArrowRightLeft className="w-3.5 h-3.5" />}
                        <span>{!windowInfo.isMarketOpen ? 'Cerrado' : mode === 'buy' ? 'Negociar Fichaje' : 'Vender'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {marketPlayers.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 text-xs">
                    No se encontraron jugadores con los filtros actuales.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* FC 27 Style Transfer & Contract Negotiation Room */}
      <TransferNegotiationModal
        isOpen={Boolean(negotiatingPlayer)}
        player={negotiatingPlayer}
        sellerClub={negotiatingPlayer ? career.clubs[negotiatingPlayer.clubId] ?? null : null}
        userClub={userClub}
        onClose={() => setNegotiatingPlayer(null)}
        onSuccess={handleNegotiationSuccess}
      />
    </div>
  );
};
