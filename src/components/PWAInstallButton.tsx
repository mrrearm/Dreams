import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  onFallbackAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onFallbackAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF6A] text-[#090B12] font-medium hover:bg-[#E1C286] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3.5 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Installa App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#F2EFE9]/20 text-[#F2EFE9] font-medium hover:bg-[#F2EFE9]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3.5 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Installa su iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-xl bg-[#111521] border border-[#F2EFE9]/12 p-6 text-[#F2EFE9]">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-2xl font-serif font-medium">Installa su iPhone e iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Chiudi guida installazione"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#9BA3B8] hover:text-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#C7CCD9] leading-relaxed list-decimal list-inside">
                <li>Tocca il pulsante <strong>Condividi</strong> nella barra di Safari.</li>
                <li>Scorri verso il basso e seleziona <strong>Aggiungi alla schermata Home</strong>.</li>
                <li>Conferma con <strong>Aggiungi</strong> per aprire Dreams by Ray D a schermo intero.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-lg bg-[#D4AF6A] text-[#090B12] text-sm font-medium hover:bg-[#E1C286] transition-colors cursor-pointer"
              >
                Ho capito
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (onFallbackAction) {
    return (
      <button
        type="button"
        onClick={onFallbackAction}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF6A] text-[#090B12] font-medium hover:bg-[#E1C286] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3.5 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Scarica APK</span>
      </button>
    );
  }

  return null;
};
