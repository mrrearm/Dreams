import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { DreamEntry } from '../types/dream';
import { computeJournalStats } from '../lib/dreamStorage';
import { JUNGIAN_SYMBOL_LEXICON } from '../lib/dreamArtworks';

interface SymbolsViewProps {
  dreams: DreamEntry[];
  onExplorePrompt: (prompt: string) => void;
}

export const SymbolsView: React.FC<SymbolsViewProps> = ({ dreams, onExplorePrompt }) => {
  const stats = computeJournalStats(dreams);

  return (
    <div className="space-y-12">
      <div className="border-b border-[#F2EFE9]/10 pb-8">
        <p className="text-xs font-mono text-[#D4AF6A]">Atlante junghiano</p>
        <h1 className="mt-2 text-4xl sm:text-5xl font-serif font-medium text-[#F2EFE9]">
          Simboli e Archetipi
        </h1>
        <p className="mt-2 text-base text-[#9BA3B8] max-w-2xl">
          Una bussola essenziale per leggere le figure ricorrenti dell’inconscio collettivo e collegarle alle tracce del tuo diario personale.
        </p>
      </div>

      {stats.topSymbols.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-serif text-[#F2EFE9]">
            Le tue ricorrenze personali
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.topSymbols.slice(0, 6).map((item) => (
              <div
                key={item.label}
                className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-5 flex items-baseline justify-between gap-4"
              >
                <span className="font-serif text-2xl text-[#F2EFE9]">{item.label}</span>
                <span className="font-mono text-xs tabular-nums text-[#D4AF6A]">
                  {item.count === 1 ? '1 occorrenza' : `${item.count} occorrenze`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-5">
        <h2 className="text-2xl font-serif text-[#F2EFE9]">
          Lessico degli archetipi fondamentali
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {JUNGIAN_SYMBOL_LEXICON.map((entry) => (
            <article
              key={entry.symbol}
              className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs text-[#D4AF6A]">{entry.archetype}</div>
                <h3 className="text-2xl font-serif text-[#F2EFE9]">{entry.symbol}</h3>
                <p className="text-sm text-[#B2BACB] leading-relaxed">{entry.description}</p>
              </div>

              <div className="pt-3 border-t border-[#F2EFE9]/8">
                <button
                  type="button"
                  onClick={() =>
                    onExplorePrompt(
                      `Nel mio sogno appariva il simbolo "${entry.symbol.toLowerCase()}": `
                    )
                  }
                  className="inline-flex items-center gap-2 min-h-[40px] text-xs font-medium text-[#D4AF6A] hover:text-[#E7CB94] transition-colors cursor-pointer"
                >
                  <span>Racconta un sogno con questo simbolo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
