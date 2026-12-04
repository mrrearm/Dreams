import React, { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Copy,
  FileDown,
  ImageDown,
  Share2,
} from 'lucide-react';
import type { DreamEntry } from '../types/dream';
import { formatItalianDate } from '../lib/dreamStorage';
import { getDreamPlate } from '../lib/dreamArtworks';

interface DreamResultViewProps {
  dream: DreamEntry;
  isSaved: boolean;
  isSharedView?: boolean;
  onSave?: () => void;
  onCopy: () => void;
  onShare?: () => void;
  onExportJpg: () => void;
  onExportPdf: () => void;
  onInterpretOwn?: () => void;
}

export const DreamResultView: React.FC<DreamResultViewProps> = ({
  dream,
  isSaved,
  isSharedView = false,
  onSave,
  onCopy,
  onShare,
  onExportJpg,
  onExportPdf,
  onInterpretOwn,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const plate = getDreamPlate(dream.visualMotif);
  const paragraphs = dream.jungianReading
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="bg-[#111521] border border-[#F2EFE9]/10 rounded-2xl overflow-hidden">
      {/* Visual Plate with Measured Scrim */}
      <div className="relative h-64 sm:h-80 w-full bg-[#0D111C] overflow-hidden">
        {!imgFailed ? (
          <img
            src={plate.src}
            alt={`Tavola onirica per ${dream.title}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#171E33] to-[#090B12] px-6 text-center">
            <span className="font-serif italic text-2xl text-[#D4AF6A]">{dream.title}</span>
            <span className="mt-2 text-xs text-[#9BA3B8]">{plate.caption}</span>
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#111521] via-[#111521]/45 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute bottom-5 left-6 right-6 sm:left-10 sm:right-10">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#D8D3C9]">
            <span className="font-medium text-[#D4AF6A]">{dream.archetype}</span>
            <span aria-hidden="true">·</span>
            <span>{dream.emotionalTone}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatItalianDate(dream.createdAt)}</span>
            {dream.lucid && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sogno lucido</span>
              </>
            )}
          </div>
          <h2 className="mt-2 text-3xl sm:text-5xl font-serif font-medium text-[#F2EFE9] leading-[1.08]">
            {dream.title}
          </h2>
        </div>
      </div>

      {/* Editorial Body */}
      <div className="px-6 py-8 sm:px-10 sm:py-10 space-y-8">
        <p className="text-xs font-serif italic text-[#8D96AC]">{plate.caption}</p>

        {/* Summary */}
        <p className="text-xl sm:text-2xl font-serif italic text-[#EAE5DC] leading-relaxed max-w-prose">
          {dream.summary}
        </p>

        <hr className="border-[#F2EFE9]/10" />

        {/* Two-column editorial layout on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Main Jungian Essay */}
          <div className="lg:col-span-7 space-y-5">
            <h3 className="text-sm font-sans font-medium text-[#D4AF6A] tracking-wide">
              01. Lettura Junghiana
            </h3>
            <div className="space-y-4 text-[15px] sm:text-base text-[#D4D8E3] leading-[1.78] max-w-prose">
              {paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-medium first-letter:text-[#D4AF6A] first-letter:float-left first-letter:mr-3 first-letter:leading-[0.85] first-letter:mt-1'
                      : ''
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {dream.dreamText && (
              <div className="pt-6 border-t border-[#F2EFE9]/10">
                <h4 className="text-sm font-sans font-medium text-[#9BA3B8] mb-2">
                  Trascrizione del sogno
                </h4>
                <p className="text-sm text-[#A9B1C4] leading-relaxed whitespace-pre-wrap">
                  {dream.dreamText}
                </p>
              </div>
            )}
          </div>

          {/* Margin Column: Symbols & Themes */}
          <aside className="lg:col-span-5 space-y-8 lg:pl-6 lg:border-l lg:border-[#F2EFE9]/10">
            <div>
              <h3 className="text-sm font-sans font-medium text-[#D4AF6A] tracking-wide mb-4">
                02. Simboli Chiave
              </h3>
              <dl className="divide-y divide-[#F2EFE9]/10">
                {dream.symbols.map((item, index) => (
                  <div key={`${item.symbol}-${index}`} className="py-3.5 first:pt-0 last:pb-0">
                    <dt className="font-serif text-xl text-[#F2EFE9]">{item.symbol}</dt>
                    <dd className="mt-1 text-sm text-[#A9B1C4] leading-relaxed">
                      {item.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {dream.themes.length > 0 && (
              <div className="pt-6 border-t border-[#F2EFE9]/10">
                <h3 className="text-sm font-sans font-medium text-[#D4AF6A] tracking-wide mb-2">
                  03. Temi Ricorrenti
                </h3>
                <p className="text-sm text-[#D4D8E3] leading-relaxed">
                  {dream.themes.join('  ·  ')}
                </p>
              </div>
            )}
          </aside>
        </div>

        {/* Reflection Pull Quote */}
        {dream.reflectionQuestion && (
          <blockquote className="py-6 border-y border-[#D4AF6A]/30">
            <div className="text-xs font-sans text-[#9BA3B8] mb-2">
              Domanda per la riflessione
            </div>
            <p className="text-2xl sm:text-3xl font-serif italic text-[#F2EFE9] leading-snug max-w-3xl">
              “{dream.reflectionQuestion}”
            </p>
          </blockquote>
        )}

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 no-print">
          <div className="flex flex-wrap items-center gap-2.5">
            {!isSharedView && onSave && (
              <button
                type="button"
                onClick={onSave}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSaved
                    ? 'bg-[#1D2436] text-[#D4AF6A] border border-[#D4AF6A]/40'
                    : 'bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286]'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 shrink-0" />
                    <span>Salvato nel Diario</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4 shrink-0" />
                    <span>Salva nel Diario</span>
                  </>
                )}
              </button>
            )}

            {isSharedView && onInterpretOwn && (
              <button
                type="button"
                onClick={onInterpretOwn}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Interpreta il tuo sogno</span>
              </button>
            )}

            {onShare && (
              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>Condividi</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="w-4 h-4 shrink-0" />
              <span>Copia testo</span>
            </button>
            <button
              type="button"
              onClick={onExportJpg}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageDown className="w-4 h-4 shrink-0" />
              <span>Scarica JPG</span>
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span>Scarica PDF</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
