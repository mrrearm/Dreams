import React, { useState } from 'react';
import { Check, Copy, Link2, X } from 'lucide-react';

interface ShareSheetProps {
  title: string;
  shareUrl: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({
  title,
  shareUrl,
  onClose,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify('Link di condivisione copiato negli appunti.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Errore durante la copia del link.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-dialog-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#111521] border border-[#F2EFE9]/12 p-6 sm:p-7 space-y-5">
        <div className="w-10 h-1.5 bg-[#F2EFE9]/20 rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#D4AF6A]">Condividi Sogno</p>
            <h3
              id="share-dialog-title"
              className="mt-1 text-2xl sm:text-3xl font-serif text-[#F2EFE9]"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi finestra di condivisione"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#9BA3B8] hover:text-[#F2EFE9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#A9B1C4] leading-relaxed">
          Chiunque abbia questo link potrà leggere l’interpretazione su Dreams by Ray D senza bisogno di registrazione.
        </p>

        <div className="flex items-center gap-2 rounded-lg bg-[#090B12] border border-[#F2EFE9]/12 p-2">
          <Link2 className="w-4 h-4 text-[#8D96AC] ml-2 shrink-0" />
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Link di condivisione"
            className="w-full bg-transparent text-xs font-mono text-[#D4D8E3] focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-md bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiato' : 'Copia link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
