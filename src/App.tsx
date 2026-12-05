import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Download,
  Moon,
  WifiOff,
} from 'lucide-react';
import type { AppView, DreamEntry, DreamInterpretationResult } from './types/dream';
import {
  decodeSharedDream,
  deleteDreamEntry,
  encodeSharedDream,
  formatDreamAsPlainText,
  loadDreams,
  persistDreams,
  saveDreamEntry,
} from './lib/dreamStorage';
import {
  downloadTextFile,
  exportDreamToJpg,
  exportDreamToPdf,
  exportJournalToPdf,
} from './lib/dreamExports';
import { interpretDreamLocally } from './lib/localDreamInterpreter';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DreamComposer } from './components/DreamComposer';
import { DreamResultView } from './components/DreamResultView';
import { DiaryView } from './components/DiaryView';
import { SymbolsView } from './components/SymbolsView';
import { ExportApkView } from './components/ExportApkView';
import { ShareSheet } from './components/ShareSheet';

function resolveInitialRoute(): { view: AppView; sharedDream: DreamEntry | null; invalidShare: boolean } {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get('d');
  const pathname = window.location.pathname;

  if (pathname === '/share' || encoded) {
    if (!encoded) {
      return { view: 'share', sharedDream: null, invalidShare: true };
    }
    const decoded = decodeSharedDream(encoded);
    return {
      view: 'share',
      sharedDream: decoded,
      invalidShare: !decoded,
    };
  }

  if (pathname === '/history' || pathname === '/diario') {
    return { view: 'diary', sharedDream: null, invalidShare: false };
  }
  if (pathname === '/simboli') {
    return { view: 'symbols', sharedDream: null, invalidShare: false };
  }
  if (pathname === '/export' || pathname === '/apk' || pathname === '/presentazione' || pathname === '/download') {
    return { view: 'export', sharedDream: null, invalidShare: false };
  }
  return { view: 'interpret', sharedDream: null, invalidShare: false };
}

export default function App() {
  const initial = useMemo(() => resolveInitialRoute(), []);
  const [view, setView] = useState<AppView>(initial.view);
  const [sharedDream, setSharedDream] = useState<DreamEntry | null>(initial.sharedDream);
  const [invalidShare, setInvalidShare] = useState<boolean>(initial.invalidShare);

  const [dreams, setDreams] = useState<DreamEntry[]>(() => loadDreams());
  const [dreamText, setDreamText] = useState('');
  const [mood, setMood] = useState('');
  const [lucid, setLucid] = useState(false);
  const [currentResult, setCurrentResult] = useState<DreamEntry | null>(null);
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isAndroidApk = useMemo(() => {
    const win = window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean };
      AndroidFileBridge?: unknown;
    };
    return (
      import.meta.env.VITE_IS_ANDROID_APK === 'true' ||
      Boolean(win.Capacitor?.isNativePlatform?.()) ||
      Boolean(win.AndroidFileBridge) ||
      window.location.protocol === 'capacitor:'
    );
  }, []);

  const [shareTarget, setShareTarget] = useState<{ title: string; url: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isTypingOnMobile, setIsTypingOnMobile] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const resultAnchorRef = useRef<HTMLDivElement | null>(null);

  const isOnline = useOnlineStatus();

  const notify = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  useEffect(() => {
    const onPopState = () => {
      const next = resolveInitialRoute();
      setView(next.view);
      setSharedDream(next.sharedDream);
      setInvalidShare(next.invalidShare);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextView: AppView) => {
    setView(nextView);
    const pathMap: Record<AppView, string> = {
      interpret: '/',
      diary: '/history',
      symbols: '/simboli',
      export: '/export',
      share: '/share',
    };
    const targetPath = pathMap[nextView];
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isStandaloneRuntime = () => {
    const win = window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean };
    };
    return (
      import.meta.env.VITE_STANDALONE_APK === 'true' ||
      Boolean(win.Capacitor?.isNativePlatform?.()) ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'file:' ||
      window.location.hostname.endsWith('.github.io')
    );
  };

  const applyInterpretationResult = (data: DreamInterpretationResult, trimmed: string) => {
    const entry: DreamEntry = {
      ...data,
      id: `dream-${Date.now()}`,
      dreamText: trimmed,
      mood: mood || undefined,
      lucid,
      createdAt: new Date().toISOString(),
    };
    setCurrentResult(entry);
    notify('Il tuo sogno è stato interpretato.');
    setTimeout(() => {
      resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const handleInterpret = async () => {
    const trimmed = dreamText.trim();
    if (trimmed.length < 5) {
      setErrorMessage('Descrivi il tuo sogno con più dettaglio (almeno 5 caratteri).');
      return;
    }

    setErrorMessage(null);
    setIsInterpreting(true);

    try {
      // Inside compiled Android APK / static GitHub Pages builds there is no Express API server:
      // run the built-in Italian Jungian interpretation engine directly on-device.
      if (isStandaloneRuntime() || !navigator.onLine) {
        await new Promise((resolve) => window.setTimeout(resolve, 320));
        const localResult = interpretDreamLocally(trimmed, mood || undefined, lucid);
        applyInterpretationResult(localResult, trimmed);
        return;
      }

      const response = await fetch('/api/dreams/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          mood: mood || undefined,
          lucid,
        }),
      });

      const rawText = await response.text();
      let data: (DreamInterpretationResult & { error?: string }) | null = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }

      // If hosted statically without an API backend (404/405 with non-JSON response), use on-device engine.
      if ((response.status === 404 || response.status === 405) && !data) {
        const localResult = interpretDreamLocally(trimmed, mood || undefined, lucid);
        applyInterpretationResult(localResult, trimmed);
        return;
      }

      if (!response.ok || !data || !data.jungianReading) {
        throw new Error(data?.error || 'Errore durante l’interpretazione del sogno. Riprova tra un istante.');
      }

      applyInterpretationResult(data, trimmed);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Errore durante l’interpretazione. Riprova tra qualche istante.';
      setErrorMessage(msg);
    } finally {
      setIsInterpreting(false);
    }
  };

  const isCurrentSaved = Boolean(
    currentResult && dreams.some((d) => d.id === currentResult.id)
  );

  const handleSaveDream = (entry: DreamEntry) => {
    const updated = saveDreamEntry(entry);
    setDreams(updated);
    notify('Sogno salvato nel tuo diario.');
  };

  const handleDeleteDream = (id: string) => {
    const updated = deleteDreamEntry(id);
    setDreams(updated);
    if (currentResult?.id === id) {
      setCurrentResult(null);
    }
    notify('Sogno rimosso dal diario.');
  };

  const handleCopyDream = async (entry: DreamEntry) => {
    const text = formatDreamAsPlainText(entry);
    try {
      await navigator.clipboard.writeText(text);
      notify('Interpretazione copiata negli appunti.');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        notify('Interpretazione copiata negli appunti.');
      } catch {
        notify('Non è stato possibile copiare il testo.');
      }
    }
  };

  const handleShareDream = (entry: DreamEntry) => {
    const encoded = encodeSharedDream(entry);
    const url = `${window.location.origin}/share?d=${encoded}`;
    setShareTarget({ title: entry.title, url });
  };

  const handleExportJpg = async (entry: DreamEntry) => {
    try {
      const mode = await exportDreamToJpg(entry);
      notify(mode === 'android' ? 'Immagine JPG salvata nella cartella Download.' : 'Immagine JPG della scheda scaricata.');
    } catch {
      notify('Errore durante la creazione dell’immagine JPG.');
    }
  };

  const handleExportPdf = async (entry: DreamEntry) => {
    try {
      const mode = await exportDreamToPdf(entry);
      notify(mode === 'android' ? 'File PDF salvato nella cartella Download.' : 'File PDF del sogno scaricato.');
    } catch {
      notify('Errore durante la creazione del PDF.');
    }
  };

  const handleExportJournalPdf = async () => {
    if (dreams.length === 0) return;
    try {
      const mode = await exportJournalToPdf(dreams);
      notify(mode === 'android' ? 'Diario PDF salvato nella cartella Download.' : 'Diario onirico scaricato in PDF.');
    } catch {
      notify('Errore durante la creazione del diario PDF.');
    }
  };

  const handleExportBackupJson = async () => {
    try {
      const mode = await downloadTextFile(
        `dreams-by-ray-d-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(dreams, null, 2),
        'application/json;charset=utf-8'
      );
      notify(mode === 'android' ? 'Backup JSON salvato nella cartella Download.' : 'Backup JSON del diario scaricato.');
    } catch {
      notify('Errore durante il salvataggio del backup JSON.');
    }
  };

  const handleImportBackupJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          notify('Il file selezionato non è un backup valido.');
          return;
        }
        const valid = parsed.filter(
          (item): item is DreamEntry =>
            Boolean(item && typeof item.title === 'string' && typeof item.jungianReading === 'string')
        );
        const mergedMap = new Map<string, DreamEntry>();
        for (const item of [...valid, ...dreams]) {
          mergedMap.set(item.id, item);
        }
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        persistDreams(merged);
        setDreams(merged);
        notify(`Importati ${valid.length} sogni nel diario.`);
      } catch {
        notify('Impossibile leggere il file JSON selezionato.');
      }
    };
    reader.readAsText(file);
  };

  const allNavItems: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'interpret', label: 'Interpreta', icon: Moon },
    { id: 'diary', label: 'Diario', icon: BookOpen },
    { id: 'symbols', label: 'Simboli', icon: Compass },
    { id: 'export', label: 'Presentazione', icon: Download },
  ];
  const navItems = isAndroidApk
    ? allNavItems.filter((item) => item.id !== 'export')
    : allNavItems;

  return (
    <div className="min-h-screen bg-[#090B12] text-[#F2EFE9] flex flex-col">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 + safe-area-inset-top (non-sticky on mobile so keyboard typing is never covered) */}
      <header className="relative md:sticky md:top-0 z-30 pt-[env(safe-area-inset-top)] bg-[#090B12]/95 backdrop-blur-md border-b border-[#F2EFE9]/10 no-print">
        <div className="max-w-6xl mx-auto h-14 md:h-16 px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('interpret')}
            className="font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#F2EFE9] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dreams by Ray D
          </button>

          {/* Zone 2: Concise single-line text navigation links */}
          <nav
            aria-label="Navigazione principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#F2EFE9] border-[#D4AF6A]'
                      : 'text-[#9BA3B8] border-transparent hover:text-[#F2EFE9] hover:border-[#F2EFE9]/25'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action (hidden inside installed Android APK where downloading APK is unnecessary) */}
          {!isAndroidApk ? (
            <div className="flex items-center shrink-0">
              <PWAInstallButton compact onFallbackAction={() => navigate('export')} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('diary')}
              className="text-xs font-mono text-[#9BA3B8] hover:text-[#D4AF6A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Diario · {dreams.length}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-16">
        {view === 'interpret' && (
          <div className="space-y-12">
            <DreamComposer
              dreamText={dreamText}
              onDreamTextChange={setDreamText}
              mood={mood}
              onMoodChange={setMood}
              lucid={lucid}
              onLucidChange={setLucid}
              isInterpreting={isInterpreting}
              errorMessage={errorMessage}
              onInterpret={handleInterpret}
              onInputFocusChange={setIsTypingOnMobile}
            />

            {currentResult && (
              <div ref={resultAnchorRef} className="scroll-mt-24">
                <DreamResultView
                  dream={currentResult}
                  isSaved={isCurrentSaved}
                  onSave={() => handleSaveDream(currentResult)}
                  onCopy={() => handleCopyDream(currentResult)}
                  onShare={() => handleShareDream(currentResult)}
                  onExportJpg={() => handleExportJpg(currentResult)}
                  onExportPdf={() => handleExportPdf(currentResult)}
                />
              </div>
            )}
          </div>
        )}

        {view === 'diary' && (
          <DiaryView
            dreams={dreams}
            onViewDream={(dream) => {
              setCurrentResult(dream);
              setDreamText(dream.dreamText);
              setMood(dream.mood ?? '');
              setLucid(Boolean(dream.lucid));
              navigate('interpret');
              setTimeout(() => {
                resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            }}
            onDeleteDream={handleDeleteDream}
            onExportJournalPdf={handleExportJournalPdf}
            onExportBackupJson={handleExportBackupJson}
            onImportBackupJson={handleImportBackupJson}
            onStartNew={() => navigate('interpret')}
          />
        )}

        {view === 'symbols' && (
          <SymbolsView
            dreams={dreams}
            onExplorePrompt={(starter) => {
              setDreamText(starter);
              navigate('interpret');
            }}
          />
        )}

        {view === 'export' && !isAndroidApk && (
          <ExportApkView
            onNotify={notify}
            onStartInterpret={() => navigate('interpret')}
          />
        )}

        {view === 'share' && (
          <div className="space-y-8">
            <div className="border-b border-[#F2EFE9]/10 pb-6">
              <p className="text-xs font-mono text-[#D4AF6A]">Interpretazione Condivisa</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-serif text-[#F2EFE9]">
                Interpretato con Dreams by Ray D — Il Linguaggio dei Sogni
              </h1>
            </div>

            {invalidShare || !sharedDream ? (
              <div className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-10 text-center space-y-4">
                <h2 className="text-3xl font-serif text-[#F2EFE9]">Sogno non trovato</h2>
                <p className="text-sm text-[#9BA3B8] max-w-md mx-auto">
                  Questo link non è più valido o il sogno è stato rimosso.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('interpret')}
                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-sm font-medium transition-colors cursor-pointer"
                  >
                    Interpreta il tuo sogno
                  </button>
                </div>
              </div>
            ) : (
              <DreamResultView
                dream={sharedDream}
                isSaved={false}
                isSharedView
                onCopy={() => handleCopyDream(sharedDream)}
                onExportJpg={() => handleExportJpg(sharedDream)}
                onExportPdf={() => handleExportPdf(sharedDream)}
                onInterpretOwn={() => navigate('interpret')}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#F2EFE9]/10 py-8 px-4 sm:px-6 mb-16 md:mb-0 no-print">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8D96AC]">
          <p>© {new Date().getFullYear()} Dreams by Ray D — Il Linguaggio dei Sogni</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('diary')}
              className="hover:text-[#F2EFE9] transition-colors cursor-pointer"
            >
              Diario ({dreams.length})
            </button>
            {!isAndroidApk && (
              <button
                type="button"
                onClick={() => navigate('export')}
                className="hover:text-[#F2EFE9] transition-colors cursor-pointer"
              >
                Presentazione &amp; APK Android
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (hidden while keyboard is active so typing stays visible) */}
      {!isTypingOnMobile && (
        <nav
          aria-label="Navigazione mobile"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] bg-[#090B12]/95 backdrop-blur-md border-t border-[#F2EFE9]/10 no-print"
        >
          <div className={`grid h-16 ${navItems.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                    active ? 'text-[#D4AF6A]' : 'text-[#8D96AC]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#2B2112] border border-[#D4AF6A]/45 px-3.5 py-2 text-xs font-medium text-[#F2EFE9] shadow-lg"
        >
          <WifiOff className="w-4 h-4 text-[#D4AF6A] shrink-0" />
          <span>Modalità offline — Diario locale attivo</span>
        </div>
      )}

      {/* Share Sheet */}
      {shareTarget && (
        <ShareSheet
          title={shareTarget.title}
          shareUrl={shareTarget.url}
          onClose={() => setShareTarget(null)}
          onNotify={notify}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6 right-4 sm:right-6 z-50 rounded-lg bg-[#171C2B] border border-[#D4AF6A]/50 px-4 py-3 text-sm text-[#F2EFE9] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
