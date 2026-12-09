import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Cloud, CloudDownload, CloudUpload, LogIn, LogOut, UserCheck, X } from 'lucide-react';

interface AccountModalProps {
  isOpen: boolean;
  user: User | null;
  authLoading: boolean;
  syncStatus: string | null;
  isSyncing: boolean;
  managerName: string;
  hasActiveCareer: boolean;
  onUpdateManagerName: (name: string) => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveCloud: () => Promise<void>;
  onLoadCloud: () => Promise<void>;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  user,
  authLoading,
  syncStatus,
  isSyncing,
  managerName,
  hasActiveCareer,
  onUpdateManagerName,
  onSignInGoogle,
  onSignOut,
  onSaveCloud,
  onLoadCloud,
  onClose,
}) => {
  const [draftName, setDraftName] = useState(managerName);

  useEffect(() => {
    setDraftName(managerName);
  }, [managerName, isOpen]);

  if (!isOpen) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (cleaned) {
      onUpdateManagerName(cleaned);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1117]/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-[#121A24] border border-white/15 rounded-2xl w-full max-w-md max-h-[92dvh] overflow-y-auto shadow-2xl">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#0E151E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cloud className="w-5 h-5 text-emerald-400 shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              Cuenta Google y Guardado en la Nube
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 sm:space-y-5">
          {/* Google Auth Card */}
          <div className="bg-[#0B1117] border border-white/10 rounded-xl p-4 space-y-3">
            {authLoading ? (
              <div className="text-xs text-slate-400 py-2">Verificando sesión de Google...</div>
            ) : user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName ?? 'Usuario Google'}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full border border-emerald-400/50 shrink-0 object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {user.displayName || 'Cuenta Conectada'}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{user.email}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                    Conectado
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => void onSaveCloud()}
                    disabled={isSyncing || !hasActiveCareer}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Guardar Ahora</span>
                  </button>
                  <button
                    onClick={() => void onLoadCloud()}
                    disabled={isSyncing}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold bg-sky-500/15 border border-sky-400/40 hover:bg-sky-500/25 text-sky-300 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <CloudDownload className="w-3.5 h-3.5" />
                    <span>Cargar Nube</span>
                  </button>
                </div>

                <button
                  onClick={() => void onSignOut()}
                  disabled={isSyncing}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium bg-white/6 hover:bg-rose-500/15 text-slate-300 hover:text-rose-200 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cerrar Sesión de Google</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Inicia sesión con tu cuenta de Google para sincronizar automáticamente tus temporadas, títulos, fichajes y partidos en curso al cerrar y volver a abrir el juego.
                </p>
                <button
                  onClick={() => void onSignInGoogle()}
                  disabled={isSyncing}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-white hover:bg-slate-100 text-slate-950 rounded-lg transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Iniciar Sesión con Google</span>
                </button>
              </div>
            )}

            {syncStatus && (
              <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
                {syncStatus}
              </div>
            )}
          </div>

          {/* Manager Name Editor */}
          <form onSubmit={handleSaveName} className="bg-[#0B1117] border border-white/10 rounded-xl p-4 space-y-2.5">
            <label className="block text-xs font-semibold text-slate-300">
              Nombre del Entrenador
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={48}
                placeholder="Ej. Pep Guardiola, Carlo Ancelotti..."
                className="w-full sm:flex-1 bg-[#121A24] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-3.5 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                Guardar
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Tu progreso y partidos se guardan automáticamente en el dispositivo y en la nube si has iniciado sesión.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
