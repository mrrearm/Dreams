import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Sparkles } from 'lucide-react';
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
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const wordCount = dreamText.trim() ? dreamText.trim().split(/\s+/).length : 0;

  useEffect(() => {
    onInputFocusChange?.(mobileEditorOpen);
    if (mobileEditorOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileEditorOpen, onInputFocusChange]);

  const closeMobileEditor = () => {
    setMobileEditorOpen(false);
    textareaRef.current?.blur();
  };

  const handleTriggerInterpret = () => {
    if (mobileEditorOpen) {
      setMobileEditorOpen(false);
      textareaRef.current?.blur();
    }
    onInterpret();
  };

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

        {/* Composer Container — expands into a full-height unobstructed writing sheet on mobile while typing */}
        <div
          className={
            mobileEditorOpen
              ? 'fixed inset-0 z-50 bg-[#090B12] flex flex-col px-4 pt-3 pb-3 md:static md:inset-auto md:z-auto md:bg-[#111521] md:border md:border-[#F2EFE9]/10 md:rounded-2xl md:p-6 md:space-y-5'
              : 'bg-[#111521] border border-[#F2EFE9]/10 rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5'
          }
        >
          {/* Mobile Writing Sheet Header (only visible when expanded on mobile) */}
          {mobileEditorOpen && (
            <div className="md:hidden flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[#F2EFE9]/10 shrink-0">
              <div>
                <p className="text-[11px] font-mono text-[#D4AF6A]">Diario di Scrittura</p>
                <p className="font-serif text-xl text-[#F2EFE9] leading-tight">
                  Racconta il tuo sogno
                </p>
              </div>
              <button
                type="button"
                onClick={closeMobileEditor}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#F2EFE9]/15 bg-[#171C2B] text-xs font-medium text-[#F2EFE9] active:bg-[#1F263A] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 text-[#D4AF6A]" />
                <span>Fatto</span>
              </button>
            </div>
          )}

          {/* Spacious Dream Textarea */}
          <div
            className={
              mobileEditorOpen
                ? 'flex-1 min-h-0 flex flex-col bg-[#111521] border border-[#F2EFE9]/12 rounded-xl px-4 py-3 md:bg-transparent md:border-0 md:rounded-none md:p-0'
                : 'space-y-2'
            }
          >
            <label htmlFor="dream-textarea" className="sr-only">
              Descrivi il tuo sogno
            </label>
            <textarea
              ref={textareaRef}
              id="dream-textarea"
              value={dreamText}
              onChange={(e) => onDreamTextChange(e.target.value)}
              onFocus={() => {
                if (window.innerWidth < 768) {
                  setMobileEditorOpen(true);
                }
              }}
              placeholder="Ero in una foresta di specchi, e la mia ombra danzava..."
              rows={6}
              className={
                mobileEditorOpen
                  ? 'w-full flex-1 min-h-0 h-full bg-transparent text-[16px] sm:text-lg text-[#F2EFE9] placeholder:text-[#848EA6] leading-relaxed resize-none focus:outline-none overflow-y-auto md:min-h-[176px] md:resize-y'
                  : 'w-full bg-transparent text-[16px] sm:text-lg text-[#F2EFE9] placeholder:text-[#848EA6] leading-relaxed resize-y focus:outline-none min-h-[168px]'
              }
            />
          </div>

          {/* Mood & Lucid Controls (shown in normal card view and on desktop; hidden during focused mobile typing to keep text spacious) */}
          <div
            className={
              mobileEditorOpen
                ? 'hidden md:flex pt-4 border-t border-[#F2EFE9]/10 flex-wrap items-center justify-between gap-3'
                : 'pt-4 border-t border-[#F2EFE9]/10 flex flex-wrap items-center justify-between gap-3'
            }
          >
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
              className="rounded-lg border border-[#F08C8C]/35 bg-[#F08C8C]/10 px-4 py-3 text-sm text-[#F7B9B9] shrink-0 mt-2 md:mt-0"
            >
              {errorMessage}
            </div>
          )}

          {/* Action Row */}
          <div
            className={
              mobileEditorOpen
                ? 'flex items-center justify-between gap-3 pt-3 mt-3 border-t border-[#F2EFE9]/10 shrink-0 md:border-0 md:mt-0 md:pt-1'
                : 'flex flex-wrap items-center justify-between gap-3 pt-1'
            }
          >
            <span className="text-xs font-mono tabular-nums text-[#7E879D]">
              {isInterpreting
                ? 'Analisi junghiana del testo in corso...'
                : wordCount === 1
                  ? '1 parola'
                  : `${wordCount} parole`}
            </span>

            <button
              type="button"
              onClick={handleTriggerInterpret}
              disabled={isInterpreting || dreamText.trim().length < 5}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[46px] px-6 sm:px-7 py-2.5 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
