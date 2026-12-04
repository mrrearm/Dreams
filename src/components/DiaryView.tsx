import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileDown,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DreamEntry } from '../types/dream';
import { computeJournalStats, formatItalianDate } from '../lib/dreamStorage';
import { getDreamPlate } from '../lib/dreamArtworks';

interface DiaryViewProps {
  dreams: DreamEntry[];
  onViewDream: (dream: DreamEntry) => void;
  onDeleteDream: (id: string) => void;
  onExportJournalPdf: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onStartNew: () => void;
}

type SortMode = 'newest' | 'oldest' | 'title';

export const DiaryView: React.FC<DiaryViewProps> = ({
  dreams,
  onViewDream,
  onDeleteDream,
  onExportJournalPdf,
  onExportBackupJson,
  onImportBackupJson,
  onStartNew,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => computeJournalStats(dreams), [dreams]);

  const filteredDreams = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filterLower = activeFilter?.toLowerCase() ?? null;

    const list = dreams.filter((d) => {
      const matchesFilter =
        !filterLower ||
        d.symbols.some((s) => s.symbol.toLowerCase() === filterLower) ||
        d.themes.some((t) => t.toLowerCase() === filterLower) ||
        d.archetype.toLowerCase() === filterLower;

      if (!matchesFilter) return false;
      if (!q) return true;

      const haystack = [
        d.title,
        d.dreamText,
        d.summary,
        d.jungianReading,
        d.archetype,
        ...d.symbols.map((s) => `${s.symbol} ${s.meaning}`),
        ...d.themes,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title, 'it');
      }
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortBy === 'newest' ? -diff : diff;
    });
  }, [dreams, query, sortBy, activeFilter]);

  return (
    <div className="space-y-10">
      {/* Header Row */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-[#F2EFE9]/10 pb-8">
        <div>
          <p className="text-xs font-mono text-[#D4AF6A]">Archivio personale</p>
          <h1 className="mt-2 text-4xl sm:text-5xl font-serif font-medium text-[#F2EFE9]">
            Il Tuo Diario Onirico
          </h1>
          <p className="mt-2 text-base text-[#9BA3B8] max-w-xl">
            Ritrova i simboli e i fili ricorrenti dei tuoi viaggi interiori.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {dreams.length > 0 && (
            <>
              <button
                type="button"
                onClick={onExportJournalPdf}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-4 h-4 shrink-0" />
                <span>Esporta diario PDF</span>
              </button>
              <button
                type="button"
                onClick={onExportBackupJson}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Backup JSON</span>
              </button>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportBackupJson(file);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Importa JSON</span>
          </button>
        </div>
      </div>

      {/* Statistiche del diario */}
      <section aria-label="Statistiche del diario">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-5">
            <div className="text-xs text-[#9BA3B8]">Sogni salvati</div>
            <div className="mt-2 text-3xl font-mono tabular-nums text-[#F2EFE9]">
              {stats.totalDreams}
            </div>
          </div>
          <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-5">
            <div className="text-xs text-[#9BA3B8]">Parole osservate</div>
            <div className="mt-2 text-3xl font-mono tabular-nums text-[#F2EFE9]">
              {stats.totalWords}
            </div>
          </div>
          <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-5">
            <div className="text-xs text-[#9BA3B8]">Media per sogno</div>
            <div className="mt-2 text-3xl font-mono tabular-nums text-[#F2EFE9]">
              {stats.averageWords}
            </div>
          </div>
          <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-5">
            <div className="text-xs text-[#9BA3B8]">Simbolo guida</div>
            <div className="mt-2 text-2xl font-serif text-[#D4AF6A] truncate">
              {stats.topSymbols[0]?.label ?? '—'}
            </div>
          </div>
        </div>
      </section>

      {/* Mappa dei simboli e Temi ricorrenti */}
      {dreams.length > 0 && (
        <section className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-2xl font-serif text-[#F2EFE9]">Mappa dei simboli</h2>
              <p className="text-sm text-[#9BA3B8]">
                Sto osservando le ricorrenze del tuo diario. Seleziona un simbolo o un tema per filtrare i sogni.
              </p>
            </div>
            {activeFilter && (
              <button
                type="button"
                onClick={() => setActiveFilter(null)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#D4AF6A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Rimuovi filtro: {activeFilter}</span>
              </button>
            )}
          </div>

          {stats.topSymbols.length > 0 && (
            <div>
              <div className="text-xs text-[#9BA3B8] mb-3">Simboli più frequenti</div>
              <div className="flex flex-wrap gap-2">
                {stats.topSymbols.map((item) => {
                  const isActive = activeFilter === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveFilter(isActive ? null : item.label)}
                      className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#D4AF6A] text-[#090B12]'
                          : 'bg-[#171C2B] text-[#E6E1D8] hover:bg-[#20273B]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className={`font-mono tabular-nums ${isActive ? 'text-[#090B12]/75' : 'text-[#9BA3B8]'}`}>
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {stats.topThemes.length > 0 && (
            <div className="pt-5 border-t border-[#F2EFE9]/10">
              <div className="text-xs text-[#9BA3B8] mb-3">Temi ricorrenti</div>
              <div className="flex flex-wrap gap-2">
                {stats.topThemes.map((item) => {
                  const isActive = activeFilter === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveFilter(isActive ? null : item.label)}
                      className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#D4AF6A] text-[#090B12]'
                          : 'border border-[#F2EFE9]/12 text-[#C7CCD9] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/6'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className={`font-mono tabular-nums ${isActive ? 'text-[#090B12]/75' : 'text-[#8D96AC]'}`}>
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Search, Sort & Journal List */}
      {dreams.length === 0 ? (
        <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-3xl font-serif text-[#F2EFE9]">
            Non hai ancora salvato alcun sogno.
          </h2>
          <p className="text-sm text-[#9BA3B8] max-w-md mx-auto">
            Racconta il tuo primo sogno nell’interprete per iniziare a costruire la mappa dei tuoi simboli ricorrenti.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-sm font-medium transition-colors cursor-pointer"
            >
              Inizia ora
            </button>
          </div>
        </div>
      ) : (
        <section className="space-y-6" aria-label="Ricerca nel diario">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8D96AC] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cerca nel diario"
                placeholder="Cerca nel titolo, nel sogno o nell'interpretazione…"
                className="w-full min-h-[46px] pl-11 pr-10 py-2.5 rounded-lg bg-[#111521] border border-[#F2EFE9]/12 text-sm text-[#F2EFE9] placeholder:text-[#7E879D] focus:outline-none focus:border-[#D4AF6A]/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Cancella ricerca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#8D96AC] hover:text-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <label className="sr-only" htmlFor="diary-sort">
              Ordina diario
            </label>
            <select
              id="diary-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#111521] border border-[#F2EFE9]/12 text-sm text-[#F2EFE9] focus:outline-none focus:border-[#D4AF6A]/60 sm:w-48"
            >
              <option value="newest">Più recenti</option>
              <option value="oldest">Più antichi</option>
              <option value="title">Titolo A–Z</option>
            </select>
          </div>

          <div className="text-xs text-[#9BA3B8] font-mono tabular-nums" aria-live="polite">
            {filteredDreams.length === 1
              ? '1 sogno trovato'
              : `${filteredDreams.length} sogni trovati`}
          </div>

          {filteredDreams.length === 0 ? (
            <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-8 text-center space-y-3">
              <p className="text-base text-[#C7CCD9]">Nessun sogno corrisponde alla ricerca.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveFilter(null);
                }}
                className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg border border-[#F2EFE9]/15 text-xs font-medium text-[#F2EFE9] hover:bg-[#F2EFE9]/8 cursor-pointer"
              >
                Ripristina filtri
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredDreams.map((dream) => {
                const plate = getDreamPlate(dream.visualMotif);
                return (
                  <article
                    key={dream.id}
                    className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-36 w-full bg-[#0D111C] overflow-hidden relative">
                        <img
                          src={plate.src}
                          alt={dream.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-80"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#111521] via-transparent to-transparent" />
                      </div>
                      <div className="p-6 space-y-3">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#9BA3B8]">
                          <span className="text-[#D4AF6A]">{dream.archetype}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatItalianDate(dream.createdAt)}
                          </span>
                        </div>
                        <h3 className="text-2xl font-serif text-[#F2EFE9] leading-snug">
                          {dream.title}
                        </h3>
                        <p className="text-sm text-[#A9B1C4] line-clamp-3 leading-relaxed">
                          {dream.dreamText}
                        </p>
                        {dream.symbols.length > 0 && (
                          <p className="text-xs text-[#8D96AC] pt-1">
                            {dream.symbols.map((s) => s.symbol).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-3 border-t border-[#F2EFE9]/8 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onViewDream(dream)}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1A2033] text-[#F2EFE9] hover:bg-[#242C44] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Eye className="w-4 h-4 shrink-0" />
                        <span>Visualizza</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteDream(dream.id)}
                        aria-label={`Elimina ${dream.title}`}
                        className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-[#8D96AC] hover:text-[#F08C8C] hover:bg-[#F08C8C]/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
