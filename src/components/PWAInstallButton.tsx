import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'bar' | 'hero';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'bar' }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'hero'
            ? 'inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation'
            : 'inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Instalar App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1117]/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#121A24] border border-white/15 rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#0E151E] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Download className="w-5 h-5 text-emerald-400 shrink-0" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  Instalar Fran_Ftbl como App
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 text-xs text-slate-300">
              {isInIframe && (
                <div className="bg-amber-500/10 border border-amber-400/30 rounded-xl p-3.5 space-y-2.5">
                  <p className="text-amber-200 font-medium leading-relaxed">
                    Estás viendo el juego dentro del editor. Para que aparezca el botón de instalar en tu celular o PC, ábrelo primero en una pestaña normal del navegador.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir App en Navegador</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/15 text-white font-medium rounded-lg transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Enlace copiado' : 'Copiar enlace'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Android */}
              <div className="bg-[#0B1117] border border-white/10 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>En Android (Chrome / Edge)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                  <li>Abre el enlace del juego en Chrome.</li>
                  <li>Toca el menú <strong className="text-white">⋮</strong> (arriba a la derecha) o el botón <strong className="text-emerald-400">Instalar App</strong>.</li>
                  <li>Elige <strong className="text-white">Instalar aplicación</strong> o <strong className="text-white">Añadir a pantalla de inicio</strong>.</li>
                </ol>
              </div>

              {/* iPhone / iPad */}
              <div className={`bg-[#0B1117] border rounded-xl p-3.5 space-y-1.5 ${isIOS ? 'border-sky-400/40' : 'border-white/10'}`}>
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Share className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>En iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                  <li>Abre el enlace del juego en <strong className="text-white">Safari</strong>.</li>
                  <li>Toca el icono <strong className="text-white">Compartir</strong> (cuadro con flecha hacia arriba).</li>
                  <li>Desliza hacia abajo y toca <strong className="text-white">Añadir a pantalla de inicio</strong>.</li>
                </ol>
              </div>

              {/* PC / Mac */}
              <div className="bg-[#0B1117] border border-white/10 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Monitor className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>En Computadora (Chrome / Edge)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                  <li>Abre la app fuera del editor en Chrome o Microsoft Edge.</li>
                  <li>Haz clic en el icono de <strong className="text-white">Instalar</strong> en el extremo derecho de la barra de direcciones (o toca <strong className="text-emerald-400">Instalar App</strong>).</li>
                  <li>Se abrirá en su propia ventana como programa instalado.</li>
                </ol>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white rounded-xl transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
