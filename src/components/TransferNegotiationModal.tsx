import React, { useState } from 'react';
import {
  Handshake,
  DollarSign,
  UserCheck,
  X,
  AlertCircle,
  Sparkles,
  Check,
  TrendingUp,
  FileSignature,
  Building,
} from 'lucide-react';
import { Club, Player } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface TransferNegotiationModalProps {
  isOpen: boolean;
  player: Player | null;
  sellerClub: Club | null;
  userClub: Club;
  onClose: () => void;
  onSuccess: (finalFee: number, finalWage: number, contractYears: number, sellOnPct: number) => void;
}

export const TransferNegotiationModal: React.FC<TransferNegotiationModalProps> = ({
  isOpen,
  player,
  sellerClub,
  userClub,
  onClose,
  onSuccess,
}) => {
  if (!isOpen || !player || !sellerClub) return null;

  const basePrice = Math.round(player.marketValue * (player.overall >= 88 ? 1.25 : 1.1) * 10) / 10;
  const releaseClause = Math.round(player.marketValue * 1.6 * 10) / 10;

  // Club-to-Club State
  const [feeOffer, setFeeOffer] = useState<number>(basePrice);
  const [sellOnPct, setSellOnPct] = useState<number>(10);
  const [clubPatience, setClubPatience] = useState<number>(100);
  const [clubDialog, setClubDialog] = useState<string>(
    `Buenas tardes. Escuchamos su propuesta por ${player.shortName}. Su valor de mercado actual es de €${player.marketValue.toFixed(1)}M.`
  );
  const [clubStatus, setClubStatus] = useState<'negotiating' | 'accepted' | 'walked'>('negotiating');

  // Player & Agent State
  const [phase, setPhase] = useState<'club' | 'contract' | 'completed'>('club');
  const [squadRole, setSquadRole] = useState<'Clave' | 'Importante' | 'Rotación' | 'Promesa'>('Clave');
  const [contractYears, setContractYears] = useState<number>(4);
  const targetWage = Math.round((player.wage || 65) * (player.overall >= 88 ? 1.35 : 1.2));
  const [wageOffer, setWageOffer] = useState<number>(targetWage);
  const [signingBonus, setSigningBonus] = useState<number>(Math.round(player.marketValue * 0.08 * 10) / 10);
  const [agentPatience, setAgentPatience] = useState<number>(100);
  const [playerDialog, setPlayerDialog] = useState<string>(
    userClub.reputation >= sellerClub.reputation
      ? `Me ilusiona el proyecto deportivo de ${userClub.name}. Mi representante y yo esperamos un contrato acorde a mi jerarquía.`
      : `Estoy cómodo en ${sellerClub.name}, pero si la oferta salarial y deportiva es irrechazable podemos llegar a un acuerdo.`
  );
  const [contractStatus, setContractStatus] = useState<'negotiating' | 'accepted' | 'walked'>('negotiating');

  // Club Offer Submission
  const handleClubOffer = () => {
    if (feeOffer > userClub.budget) {
      setClubDialog(`No tienes suficiente presupuesto (€${userClub.budget.toFixed(1)}M disponible). Ajusta tu oferta.`);
      return;
    }

    // Minimum acceptable ratio
    const ratio = feeOffer / basePrice;
    if (ratio >= 1.05 || (ratio >= 0.95 && sellOnPct >= 15)) {
      setClubStatus('accepted');
      setClubDialog(
        `¡Trato cerrado! Consideramos satisfactoria la oferta de €${feeOffer.toFixed(1)}M con ${sellOnPct}% de futura venta. Tienen permiso para negociar el contrato con ${player.shortName}.`
      );
    } else if (ratio >= 0.88) {
      const counterFee = Math.round(basePrice * 1.02 * 10) / 10;
      setClubPatience((p) => Math.max(10, p - 20));
      setClubDialog(
        `Estamos cerca, pero necesitamos un esfuerzo más. Si suben a €${counterFee.toFixed(1)}M con ${sellOnPct}% de futura venta, cerramos el acuerdo ahora mismo.`
      );
    } else {
      const newP = Math.max(0, clubPatience - 40);
      setClubPatience(newP);
      if (newP <= 0) {
        setClubStatus('walked');
        setClubDialog(
          `Esta oferta de €${feeOffer.toFixed(1)}M está muy por debajo de nuestras pretensiones. La directiva da por concluidas las negociaciones.`
        );
      } else {
        setClubDialog(
          `Oferta insuficiente. No vamos a malvender a una pieza clave como ${player.shortName}. Esperamos una oferta seria o nos levantamos de la mesa.`
        );
      }
    }
  };

  const handlePayReleaseClause = () => {
    if (releaseClause > userClub.budget) {
      setClubDialog(`No tienes €${releaseClause.toFixed(1)}M para activar la cláusula.`);
      return;
    }
    setFeeOffer(releaseClause);
    setSellOnPct(0);
    setClubStatus('accepted');
    setClubDialog(
      `¡Cláusula de rescisión abonada! El club no puede oponerse. Procedan a negociar directamente con el futbolista.`
    );
  };

  // Player Contract Submission
  const handlePlayerOffer = () => {
    const wageRatio = wageOffer / targetWage;
    const meetsRole = squadRole === 'Clave' || (player.overall < 84 && squadRole === 'Importante');

    if (wageRatio >= 0.96 && meetsRole) {
      setContractStatus('accepted');
      setPlayerDialog(
        `¡Acepto con entusiasmo! El rol de ${squadRole} y los €${wageOffer}k semanales por ${contractYears} temporadas cumplen todas mis expectativas. ¡Estoy listo para ganar títulos con ${userClub.name}!`
      );
    } else if (wageRatio >= 0.86) {
      setAgentPatience((p) => Math.max(10, p - 25));
      const counterWage = Math.round(targetWage * 0.98);
      setPlayerDialog(
        `Estamos cerca de un acuerdo. Si ajustan a €${counterWage}k/semana y garantizan rol ${player.overall >= 86 ? 'Clave' : 'Importante'}, estampamos la firma.`
      );
    } else {
      const newP = Math.max(0, agentPatience - 45);
      setAgentPatience(newP);
      if (newP <= 0) {
        setContractStatus('walked');
        setPlayerDialog(
          `No valoran mi trayectoria profesional. Mi agente y yo damos por cancelada cualquier opción de unirnos a ${userClub.name}.`
        );
      } else {
        setPlayerDialog(
          `El salario ofrecido de €${wageOffer}k/semana es inaceptable para un jugador de mi nivel. Suban la oferta económica.`
        );
      }
    }
  };

  const handleFinishSigning = () => {
    setPhase('completed');
    setTimeout(() => {
      onSuccess(feeOffer, wageOffer, contractYears, sellOnPct);
      onClose();
    }, 1600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#0F1722] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Cinematic Header with FC 27 Styling */}
        <div className="relative px-5 py-4 bg-gradient-to-r from-[#142334] via-[#0E1926] to-[#142334] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Handshake className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <span>SALA DE NEGOCIACIONES</span>
                <span>·</span>
                <span>FC 27 CAREER SUITE</span>
              </div>
              <h3 className="font-display text-lg font-bold text-white leading-tight">
                Fichaje de {player.name}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Phase Indicator Pills */}
        <div className="px-5 py-2.5 bg-[#0B1117] border-b border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                phase === 'club'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : clubStatus === 'accepted'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>1. Traspaso Club a Club</span>
              {clubStatus === 'accepted' && <Check className="w-3.5 h-3.5 ml-0.5" />}
            </div>

            <span className="text-slate-600">→</span>

            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                phase === 'contract'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : contractStatus === 'accepted'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>2. Contrato y Salario</span>
              {contractStatus === 'accepted' && <Check className="w-3.5 h-3.5 ml-0.5" />}
            </div>
          </div>

          {phase === 'club' && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
              <span>Paciencia Directiva:</span>
              <div className="w-16 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    clubPatience > 60
                      ? 'bg-emerald-400'
                      : clubPatience > 30
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${clubPatience}%` }}
                />
              </div>
            </div>
          )}

          {phase === 'contract' && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
              <span>Paciencia Agente:</span>
              <div className="w-16 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    agentPatience > 60
                      ? 'bg-emerald-400'
                      : agentPatience > 30
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${agentPatience}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Player & Clubs Card */}
          <div className="p-4 rounded-xl bg-[#131D2A] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <PlayerAvatar player={player} club={sellerClub} size={48} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-base truncate">{player.name}</span>
                  <span className="font-mono-num px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-xs">
                    {player.overall}
                  </span>
                </div>
                <div className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
                  <span className="text-sky-400 font-semibold">{player.position}</span>
                  <span>·</span>
                  <span>{player.age} años</span>
                  <span>·</span>
                  <span>{player.nationality}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 border-t sm:border-t-0 sm:border-l border-white/10 pt-3 sm:pt-0 sm:pl-4">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 font-semibold">PRESUPUESTO DISPONIBLE</div>
                <div className="font-mono-num text-sm font-bold text-emerald-400">
                  €{userClub.budget.toFixed(1)}M
                </div>
              </div>
              <ClubCrest club={userClub} size={30} />
            </div>
          </div>

          {/* Dialog Speech Bubble */}
          <div className="p-4 rounded-xl bg-[#0B121A] border border-white/10 relative">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0 mt-0.5">
                {phase === 'club' ? <Building className="w-4 h-4 text-sky-400" /> : <UserCheck className="w-4 h-4 text-emerald-400" />}
              </div>
              <div>
                <div className="text-[11px] font-bold text-sky-400">
                  {phase === 'club'
                    ? `Director Deportivo de ${sellerClub.name}`
                    : `Agente de ${player.shortName}`}
                </div>
                <p className="text-xs text-white mt-1 leading-relaxed italic">
                  "{phase === 'club' ? clubDialog : playerDialog}"
                </p>
              </div>
            </div>
          </div>

          {/* Phase 1: Club to Club Negotiation Controls */}
          {phase === 'club' && (
            <div className="space-y-4">
              {clubStatus !== 'walked' && clubStatus !== 'accepted' && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300">Oferta de Traspaso</span>
                      <span className="font-mono-num font-bold text-white text-sm">
                        €{feeOffer.toFixed(1)}M
                      </span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(1, Math.round(player.marketValue * 0.4))}
                      max={Math.min(userClub.budget, Math.round(player.marketValue * 2.2))}
                      step={0.5}
                      value={feeOffer}
                      onChange={(e) => setFeeOffer(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-num">
                      <span>Mínimo: €{(player.marketValue * 0.4).toFixed(1)}M</span>
                      <span>Valor de Mercado: €{player.marketValue.toFixed(1)}M</span>
                      <span>Tu Presupuesto: €{userClub.budget.toFixed(1)}M</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300">Porcentaje de Futura Venta</span>
                      <span className="font-mono-num font-bold text-emerald-400">{sellOnPct}%</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {[0, 5, 10, 15, 20].map((pct) => (
                        <button
                          key={pct}
                          onClick={() => setSellOnPct(pct)}
                          className={`py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            sellOnPct === pct
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                    <button
                      onClick={handleClubOffer}
                      className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation"
                    >
                      <Handshake className="w-4 h-4" />
                      <span>Enviar Oferta de Traspaso</span>
                    </button>

                    {releaseClause <= userClub.budget && (
                      <button
                        onClick={handlePayReleaseClause}
                        className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation"
                      >
                        <DollarSign className="w-4 h-4" />
                        <span>Activar Cláusula (€{releaseClause.toFixed(1)}M)</span>
                      </button>
                    )}
                  </div>
                </>
              )}

              {clubStatus === 'accepted' && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-300">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>¡Acuerdo con el club cerrado! Pasa a la fase de contrato.</span>
                  </div>
                  <button
                    onClick={() => setPhase('contract')}
                    className="py-2 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Negociar con el Jugador →
                  </button>
                </div>
              )}

              {clubStatus === 'walked' && (
                <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between">
                  <span>Negociación fallida. El club vendedor ha roto las conversaciones.</span>
                  <button
                    onClick={onClose}
                    className="py-1.5 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Phase 2: Player & Agent Contract Negotiation Controls */}
          {phase === 'contract' && (
            <div className="space-y-4">
              {contractStatus !== 'walked' && contractStatus !== 'accepted' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Role in Squad */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-300">Rol en la Plantilla</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Clave', 'Importante', 'Rotación', 'Promesa'] as const).map((role) => (
                          <button
                            key={role}
                            onClick={() => setSquadRole(role)}
                            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer text-center ${
                              squadRole === role
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Contract Length */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-300">Años de Contrato</label>
                      <div className="grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map((yrs) => (
                          <button
                            key={yrs}
                            onClick={() => setContractYears(yrs)}
                            className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer text-center ${
                              contractYears === yrs
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            {yrs}a
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Wage Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300">Salario Semanal Ofrecido</span>
                      <span className="font-mono-num font-bold text-white text-sm">
                        €{wageOffer}k / semana
                      </span>
                    </div>
                    <input
                      type="range"
                      min={Math.round(targetWage * 0.5)}
                      max={Math.round(targetWage * 2.0)}
                      step={5}
                      value={wageOffer}
                      onChange={(e) => setWageOffer(parseInt(e.target.value, 10))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-num">
                      <span>Exigido: €{targetWage}k/sem</span>
                      <span>Salario previo: €{player.wage || 55}k/sem</span>
                    </div>
                  </div>

                  {/* Signing Bonus */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300">Prima de Fichaje</span>
                      <span className="font-mono-num font-bold text-amber-300">
                        €{signingBonus.toFixed(1)}M
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[0, 1.0, 2.5, 5.0].map((bonus) => (
                        <button
                          key={bonus}
                          onClick={() => setSigningBonus(bonus)}
                          className={`py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            signingBonus === bonus
                              ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {bonus === 0 ? 'Sin prima' : `€${bonus}M`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={handlePlayerOffer}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation"
                    >
                      <FileSignature className="w-4 h-4" />
                      <span>Proponer Contrato al Jugador</span>
                    </button>
                  </div>
                </>
              )}

              {contractStatus === 'accepted' && (
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">¡ACUERDO TOTAL ALCANZADO!</h4>
                    <p className="text-xs text-slate-300 mt-1">
                      {player.name} ha aceptado unirse a {userClub.name} por €{feeOffer.toFixed(1)}M de traspaso y €{wageOffer}k/semana.
                    </p>
                  </div>
                  <button
                    onClick={handleFinishSigning}
                    className="py-2.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg transition-colors cursor-pointer touch-manipulation"
                  >
                    Oficializar y Presentar Jugador 🎉
                  </button>
                </div>
              )}

              {contractStatus === 'walked' && (
                <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between">
                  <span>Negociación cancelada. El jugador y su agente se retiran de la sala.</span>
                  <button
                    onClick={onClose}
                    className="py-1.5 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </div>
          )}

          {phase === 'completed' && (
            <div className="p-8 text-center space-y-4 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400 animate-bounce">
                <Check className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-white">¡BIENVENIDO A {userClub.name.toUpperCase()}!</h3>
              <p className="text-xs text-emerald-300">
                Fichaje completado con éxito. El contrato ha sido registrado en las oficinas de la competición.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
