import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowRight, Cloud, LogIn, RotateCcw, Trophy, UserCheck } from 'lucide-react';
import {
  ALL_RAW_CLUBS,
  LEAGUES,
  UCL_PARTICIPANTS_26_27,
  UECL_PARTICIPANTS_26_27,
  UEL_PARTICIPANTS_26_27,
} from '../data/careerFactory';
import { buildClubAndPlayers } from '../data/playerBuilder';
import { ClubCrest } from './ClubCrest';
import { PWAInstallButton } from './PWAInstallButton';
import { TrophyIcon } from './TrophyIcon';

interface CareerSetupViewProps {
  hasSavedCareer: boolean;
  initialManagerName?: string;
  user?: User | null;
  onSignInGoogle?: () => Promise<void>;
  onOpenAccount?: () => void;
  onContinueCareer?: () => void;
  onSelectClub: (clubId: string, managerName: string) => void;
}

export const CareerSetupView: React.FC<CareerSetupViewProps> = ({
  hasSavedCareer,
  initialManagerName = '',
  user,
  onSignInGoogle,
  onOpenAccount,
  onContinueCareer,
  onSelectClub,
}) => {
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>('laliga');
  const [managerName, setManagerName] = useState<string>(
    initialManagerName || user?.displayName || 'Míster Fran'
  );

  useEffect(() => {
    if (!initialManagerName && user?.displayName) {
      setManagerName(user.displayName);
    }
  }, [initialManagerName, user]);

  const leagueClubs = useMemo(() => {
    return ALL_RAW_CLUBS.filter((c) => c.leagueId === selectedLeagueId).map((def) => {
      const built = buildClubAndPlayers(def);
      const topStars = [...built.players]
        .sort((a, b) => b.overall - a.overall)
        .slice(0, 3);
      const avgOvr = Math.round(
        built.club.tactics.lineup
          .map((id) => built.players.find((p) => p.id === id)?.overall ?? 78)
          .reduce((a, b) => a + b, 0) / 11
      );
      return { def, club: built.club, topStars, avgOvr };
    });
  }, [selectedLeagueId]);

  const cleanManagerName = managerName.trim() || 'Entrenador';

  return (
    <div className="min-h-screen bg-[#0B1117] text-slate-100">
      {/* Stadium Hero (auto-expands on mobile so content never clips, preserves 420px presence on desktop) */}
      <div className="relative w-full min-h-[360px] md:min-h-[420px] flex flex-col overflow-hidden border-b border-white/10">
        <img
          src="/src/assets/images/stadium_night_hero_1796690669182.jpg"
          alt="Estadio iluminado de noche"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1117] via-[#0B1117]/80 to-[#0B1117]/45" />

        <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 flex flex-col justify-between gap-6 py-5 sm:py-6">
          {/* Top Account & Install Strip */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <PWAInstallButton variant="hero" />
            {user ? (
              <button
                onClick={onOpenAccount}
                className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs font-semibold bg-[#121A24]/90 border border-emerald-500/40 hover:border-emerald-400 text-white rounded-lg transition-colors max-w-full cursor-pointer touch-manipulation"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{user.displayName || user.email}</span>
              </button>
            ) : onSignInGoogle ? (
              <button
                onClick={() => void onSignInGoogle()}
                className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-100 text-slate-950 rounded-lg transition-colors cursor-pointer touch-manipulation"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Iniciar Sesión con Google</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-1">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs font-medium text-emerald-400 mb-2">
                <span>Temporada 2026/27</span>
                <span aria-hidden="true">·</span>
                <span>{LEAGUES.length} Ligas del Mundo</span>
                <span aria-hidden="true">·</span>
                <span>UCL · UEL · UECL</span>
                <span aria-hidden="true">·</span>
                <span>{ALL_RAW_CLUBS.length} Clubes Licenciados</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold text-white tracking-tight leading-none text-balance">
                Fran_Ftbl: Toma el Mando del Banquillo
              </h1>
              <p className="text-xs sm:text-sm md:text-base text-slate-300 mt-2.5 sm:mt-3 max-w-xl leading-relaxed">
                Personaliza tu nombre de entrenador, diseña tu pizarra táctica y dirige clubes licenciados de todo el mundo con guardado automático y sincronización en la nube.
              </p>
            </div>

            {hasSavedCareer && onContinueCareer && (
              <button
                onClick={onContinueCareer}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Continuar Carrera Guardada</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Manager Identity + League & Club Picker */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
        <div className="bg-[#121A24] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 max-w-md space-y-1.5">
            <label htmlFor="manager-name-input" className="block text-xs font-semibold text-emerald-400">
              Nombre del Entrenador
            </label>
            <input
              id="manager-name-input"
              type="text"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              maxLength={48}
              placeholder="Escribe tu nombre de entrenador..."
              className="w-full bg-[#0B1117] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-300">
            <Cloud className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              {user
                ? `Guardado automático sincronizado con ${user.email}`
                : 'Guardado automático local activo · Conecta Google para respaldo en la nube'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3.5 pb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              Elige tu Liga y Club
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Todas las ligas comparten mercado global y compiten en sus torneos nacionales y continentales.
            </p>
          </div>

          <div className="flex sm:flex-wrap items-center gap-1.5 p-1.5 bg-[#121A24] border border-white/10 rounded-xl max-w-full overflow-x-auto no-scrollbar">
            {LEAGUES.map((league) => {
              const active = league.id === selectedLeagueId;
              return (
                <button
                  key={league.id}
                  onClick={() => setSelectedLeagueId(league.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {league.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Club Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {leagueClubs.map(({ club, topStars, avgOvr }) => {
            const euroComp = UCL_PARTICIPANTS_26_27.includes(club.id)
              ? { id: 'ucl' as const, label: 'Champions 26/27', color: 'text-sky-300' }
              : UEL_PARTICIPANTS_26_27.includes(club.id)
              ? { id: 'uel' as const, label: 'Europa League 26/27', color: 'text-orange-300' }
              : UECL_PARTICIPANTS_26_27.includes(club.id)
              ? { id: 'uecl' as const, label: 'Conference 26/27', color: 'text-emerald-300' }
              : null;

            return (
              <div
                key={club.id}
                className="group bg-[#121A24] border border-white/8 hover:border-emerald-500/50 rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <ClubCrest club={club} size={48} />
                      <div>
                        <h3 className="font-display text-xl font-bold text-white leading-tight">
                          {club.name}
                        </h3>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {club.stadium} · {club.tactics.formation}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-slate-400">Media XI</div>
                      <div className="font-mono-num text-xl font-bold text-emerald-400">{avgOvr}</div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Figuras 26/27</span>
                      {euroComp && (
                        <span className={`inline-flex items-center gap-1 font-medium ${euroComp.color}`}>
                          <TrophyIcon trophyId={euroComp.id} size={15} />
                          <span>{euroComp.label}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-200">
                      <span className="truncate">
                        {topStars.map((s) => `${s.shortName} (${s.overall})`).join(' · ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between">
                  <div className="text-xs text-slate-400">
                    Presupuesto: <span className="font-mono-num font-semibold text-white">€{club.budget}M</span>
                  </div>
                  <button
                    onClick={() => onSelectClub(club.id, cleanManagerName)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/8 hover:bg-emerald-500 text-white hover:text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Dirigir Club</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
