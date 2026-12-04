import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { EXAMPLE_DREAMS, HERO_ARTWORK } from '../lib/dreamArtworks';

interface DreamComposerProps {
  dreamText: string;
  onDreamTextChange: (value: string) => void;
  mood: string;
  onMoodChange: (value: string) => void;
  lucid: boolean;
  onLucidChange: (value: boolean) => void;
  isInterpreting: boolean;
  errorMessage: string | null;
  onInterpret: () => void;
  onInputFocusChange?: (focused: boolean) => void;
}

const MOODS = ['Meraviglia', 'Serenità', 'Inquietudine', 'Nostalgia', 'Lucidità'];

export const DreamComposer: React.FC<DreamComposerProps> = ({
  dreamText,
  onDreamTextChange,
  mood,
  onMoodChange,
  lucid,
  onLucidChange,
  isInterpreting,
  errorMessage,
  onInterpret,
  onInputFocusChange,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);

  const wordCount = dreamText.trim() ? dreamText.trim().split(/\s+/).length : 0;

  const keepTextareaVisible = () => {
    const el = textareaRef.current;
    if (!el) return;
    window.setTimeout(() => {
      const rect = el.getBoundingClientRect();
      const targetTop = Math.max(0, window.scrollY + rect.top - 96);
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }, 200);
  };

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const handleViewportResize = () => {
      if (document.activeElement === textareaRef.current) {
        keepTextareaVisible();
      }
    };
    vv.addEventListener('resize', handleViewportResize);
    return () => vv.removeEventListener('resize', handleViewportResize);
  }, []);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
      {/* Left Column: Editorial Hero & Dream Input */}
      <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
        <header className="space-y-4">
          <p className="text-xs text-[#9BA3B8]">
            <span>Il Linguaggio dei Sogni</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="text-[#D4AF6A]">Lettura Junghiana</span>
          </p>
          <h1 className="text-[clamp(2.2rem,4.4vw,4rem)] font-serif font-medium leading-[1.06] text-[#F2EFE9] max-w-xl">
            Cosa ti ha sussurrato{' '}
            <span className="italic text-[#D4AF6A]">l’inconscio</span> stanotte?
          </h1>
          <p className="text-base text-[#A9B1C4] max-w-xl leading-relaxed">
            Scrivi il tuo sogno nel riquadro qui sotto e premi Interpreta per ricevere la lettura archetipica e simbolica.
          </p>
        </header>

        {/* Composer Container */}
        <div
          ref={composerBoxRef}
          className="bg-[#111521] border border-[#F2EFE9]/10 rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 scroll-mt-28"
        >
          <div className="space-y-2">
            <label htmlFor="dream-textarea" className="sr-only">
              Descrivi il tuo sogno
            </label>
            <textarea
              ref={textareaRef}
              id="dream-textarea"
              value={dreamText}
              onChange={(e) => onDreamTextChange(e.target.value)}
              onFocus={() => {
                onInputFocusChange?.(true);
                keepTextareaVisible();
              }}
              onBlur={() => {
                onInputFocusChange?.(false);
              }}
              placeholder="Ero in una foresta di specchi, e la mia ombra danzava..."
              rows={5}
              className="w-full bg-transparent pt-2 pb-3 text-base sm:text-lg text-[#F2EFE9] placeholder:text-[#667089] leading-relaxed resize-y focus:outline-none min-h-[115px] max-h-[34vh] sm:min-h-[168px] sm:max-h-none overflow-y-auto scroll-mt-28"
            />
          </div>

          {/* Mood & Lucid Controls */}
          <div className="pt-4 border-t border-[#F2EFE9]/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {MOODS.map((m) => {
                const active = mood === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onMoodChange(active ? '' : m)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#D4AF6A] text-[#090B12]'
                        : 'bg-[#171C2B] text-[#B2BACB] hover:text-[#F2EFE9] hover:bg-[#1F263A]'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onLucidChange(!lucid)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  lucid
                    ? 'border-[#D4AF6A] text-[#D4AF6A] bg-[#D4AF6A]/10'
                    : 'border-[#F2EFE9]/12 text-[#9BA3B8] hover:text-[#F2EFE9]'
                }`}
              >
                Sogno lucido
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[#F08C8C]/35 bg-[#F08C8C]/10 px-4 py-3 text-sm text-[#F7B9B9]"
            >
              {errorMessage}
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs font-mono tabular-nums text-[#7E879D]">
              {isInterpreting
                ? 'Analisi junghiana del testo in corso...'
                : wordCount === 1
                  ? '1 parola'
                  : `${wordCount} parole`}
            </span>

            <button
              type="button"
              onClick={onInterpret}
              disabled={isInterpreting || dreamText.trim().length < 5}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-2.5 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isInterpreting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Interpretazione...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Interpreta</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Starter dream inspirations */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#8D96AC]">
          <span>Esempi di partenza:</span>
          {EXAMPLE_DREAMS.map((sample, idx) => (
            <React.Fragment key={sample.label}>
              <button
                type="button"
                onClick={() => onDreamTextChange(sample.text)}
                className="text-[#C7CCD9] hover:text-[#D4AF6A] underline underline-offset-4 decoration-[#F2EFE9]/20 hover:decoration-[#D4AF6A] transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
              {idx < EXAMPLE_DREAMS.length - 1 && <span aria-hidden="true">·</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Right Column: Stretched Nocturnal Editorial Plate */}
      <div className="lg:col-span-5">
        <figure className="relative h-72 sm:h-88 lg:h-full w-full rounded-2xl overflow-hidden border border-[#F2EFE9]/10 bg-[#111521]">
          {!heroImgFailed ? (
            <img
              src={HERO_ARTWORK}
              alt="Soglia dell’osservatorio notturno sotto la luna crescente"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-[#171E33] to-[#090B12] flex items-center justify-center p-8 text-center">
              <span className="font-serif italic text-2xl text-[#D4AF6A]">
                Dreams by Ray D
              </span>
            </div>
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#090B12]/90 via-[#090B12]/25 to-transparent"
            aria-hidden="true"
          />
          <figcaption className="absolute bottom-6 left-6 right-6 space-y-2">
            <p className="font-serif italic text-xl sm:text-2xl text-[#F2EFE9] leading-snug">
              “Il sogno è una piccola porta nascosta nei recessi più intimi e segreti dell’anima.”
            </p>
            <p className="text-xs font-mono text-[#B8BFCE]">
              Carl Gustav Jung · Psicologia Analitica
            </p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
};
