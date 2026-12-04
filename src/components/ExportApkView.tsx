import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Smartphone,
} from 'lucide-react';
import {
  CAPACITOR_CONFIG_JSON,
  GITHUB_APK_WORKFLOW_YAML,
  generateGithubPresentationHtml,
  generateStandaloneHtml,
} from '../lib/standaloneHtmlGenerator';
import { downloadTextFile } from '../lib/dreamExports';
import { DREAM_ARTWORK_PLATES, HERO_ARTWORK } from '../lib/dreamArtworks';

interface ExportApkViewProps {
  onNotify: (message: string) => void;
  onStartInterpret: () => void;
}

const GITHUB_REPO_STORAGE_KEY = 'dreams_by_ray_d_github_repo';

export const ExportApkView: React.FC<ExportApkViewProps> = ({
  onNotify,
  onStartInterpret,
}) => {
  const [githubRepo, setGithubRepo] = useState<string>(() => {
    try {
      return localStorage.getItem(GITHUB_REPO_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [activeFile, setActiveFile] = useState<'workflow' | 'capacitor' | 'pages'>('workflow');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [apkCheckStatus, setApkCheckStatus] = useState<string | null>(null);
  const githubSetupRef = useRef<HTMLElement | null>(null);

  const normalizedRepo = githubRepo
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const releaseApkUrl = normalizedRepo
    ? `https://github.com/${normalizedRepo}/releases/latest/download/Dreams-by-Ray-D.apk`
    : null;

  const handleRepoChange = (value: string) => {
    setGithubRepo(value);
    try {
      localStorage.setItem(GITHUB_REPO_STORAGE_KEY, value);
    } catch {
      // ignore
    }
  };

  const handleDownloadApk = async () => {
    setApkCheckStatus(null);

    // 1. If the user linked their GitHub repository, trigger direct APK download from GitHub Releases
    if (releaseApkUrl) {
      const a = document.createElement('a');
      a.href = releaseApkUrl;
      a.download = 'Dreams-by-Ray-D.apk';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onNotify('Download di Dreams-by-Ray-D.apk avviato da GitHub Releases.');
      return;
    }

    // 2. Check if a real compiled APK exists alongside this deployed site (e.g., on GitHub Pages)
    try {
      const res = await fetch('/Dreams-by-Ray-D.apk', { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      const isRealBinary =
        res.ok &&
        !contentType.includes('text/html') &&
        !contentType.includes('application/json');

      if (isRealBinary) {
        const a = document.createElement('a');
        a.href = '/Dreams-by-Ray-D.apk';
        a.download = 'Dreams-by-Ray-D.apk';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        onNotify('Download di Dreams-by-Ray-D.apk avviato.');
        return;
      }
    } catch {
      // Not hosted alongside a built APK yet
    }

    // 3. Honest explanation: local preview container has no Android SDK/Gradle — guide directly to GitHub Actions APK build
    setApkCheckStatus(
      'In questa anteprima cloud non è presente Android SDK/Gradle per compilare il binario .apk. Inserisci qui sotto il tuo repository GitHub (es. nomeutente/dreams-by-ray-d) dopo il push per scaricare direttamente Dreams-by-Ray-D.apk, oppure scarica i file pronti per GitHub Actions.'
    );
    githubSetupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadGithubPage = () => {
    const html = generateGithubPresentationHtml(normalizedRepo);
    downloadTextFile('index.html', html, 'text/html;charset=utf-8');
    onNotify('Pagina rappresentativa GitHub Pages (index.html) scaricata.');
  };

  const handleDownloadStandaloneHtml = () => {
    const html = generateStandaloneHtml();
    downloadTextFile('Dreams-by-Ray-D.html', html, 'text/html;charset=utf-8');
    onNotify('Versione web autonoma Dreams-by-Ray-D.html scaricata.');
  };

  const handleCopy = async (key: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedKey(key);
      onNotify('Codice copiato negli appunti.');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = content;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedKey(key);
        onNotify('Codice copiato negli appunti.');
        setTimeout(() => setCopiedKey(null), 2000);
      } catch {
        onNotify('Impossibile copiare negli appunti.');
      }
    }
  };

  const currentCode =
    activeFile === 'workflow'
      ? GITHUB_APK_WORKFLOW_YAML
      : activeFile === 'capacitor'
        ? CAPACITOR_CONFIG_JSON
        : generateGithubPresentationHtml(normalizedRepo);

  return (
    <div className="space-y-16">
      {/* 1. Representative Hero Showcase & Direct APK Download */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <div className="text-xs text-[#9BA3B8]">
            <span>Presentazione Ufficiale</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="text-[#D4AF6A]">Android APK &amp; GitHub Pages</span>
          </div>

          <h1 className="text-[clamp(2.6rem,4.5vw,4.1rem)] font-serif font-medium leading-[1.05] text-[#F2EFE9] max-w-xl">
            Dreams by Ray D —{' '}
            <span className="italic text-[#D4AF6A]">Il Linguaggio dei Sogni</span>
          </h1>

          <p className="text-base sm:text-lg text-[#B2BACB] max-w-xl leading-relaxed">
            Un’esperienza junghiana, evocativa e personale per ascoltare i simboli dell’inconscio, custodire il tuo diario onirico nel tempo ed esportare ogni interpretazione in PDF o JPG.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadApk}
              className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>Scarica APK Android (.apk)</span>
            </button>

            <button
              type="button"
              onClick={onStartInterpret}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-lg border border-[#F2EFE9]/18 text-[#F2EFE9] hover:bg-[#F2EFE9]/8 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Prova l’Interprete Web</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <p className="text-xs font-mono text-[#8D96AC]">
            Android 8.0+ · Pacchetto nativo .APK · Diario locale privato · Esportazione PDF e JPG
          </p>

          {apkCheckStatus && (
            <div
              role="status"
              className="rounded-xl border border-[#D4AF6A]/40 bg-[#171C2B] p-4 text-sm text-[#E6E1D8] leading-relaxed"
            >
              {apkCheckStatus}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <figure className="relative h-80 lg:h-full w-full rounded-2xl overflow-hidden border border-[#F2EFE9]/10 bg-[#111521]">
            <img
              src={HERO_ARTWORK}
              alt="Presentazione Dreams by Ray D"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#090B12]/90 via-[#090B12]/25 to-transparent"
              aria-hidden="true"
            />
            <figcaption className="absolute bottom-6 left-6 right-6 space-y-2">
              <p className="font-serif italic text-2xl text-[#F2EFE9] leading-snug">
                “Chi guarda fuori sogna; chi guarda dentro si sveglia.”
              </p>
              <p className="text-xs font-mono text-[#B8BFCE]">
                Carl Gustav Jung · Dreams by Ray D
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 2. Features Presentation */}
      <section className="space-y-8 border-t border-[#F2EFE9]/10 pt-12">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-mono text-[#D4AF6A]">01. Presentazione</p>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#F2EFE9]">
            Cosa trovi dentro Dreams by Ray D
          </h2>
          <p className="text-sm sm:text-base text-[#9BA3B8]">
            Dalla prima nota del mattino fino all’archivio PDF del tuo percorso interiore, ogni strumento è progettato per chiarezza e discrezione.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-6 space-y-3">
            <div className="text-xs font-mono text-[#D4AF6A]">Analisi archetipica</div>
            <h3 className="text-2xl font-serif text-[#F2EFE9]">Interprete Junghiano</h3>
            <p className="text-sm text-[#B2BACB] leading-relaxed">
              Scrivi liberamente il tuo sogno e ricevi titolo poetico, archetipo dominante, sintesi, lettura psicologica approfondita, simboli chiave e domanda finale per la riflessione.
            </p>
          </article>

          <article className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-6 space-y-3">
            <div className="text-xs font-mono text-[#D4AF6A]">Archivio personale</div>
            <h3 className="text-2xl font-serif text-[#F2EFE9]">Diario e Mappa Simboli</h3>
            <p className="text-sm text-[#B2BACB] leading-relaxed">
              Monitora sogni salvati, parole osservate, media e simbolo guida. Filtra istantaneamente le ricorrenze di simboli e temi e gestisci backup completi in JSON.
            </p>
          </article>

          <article className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl p-6 space-y-3">
            <div className="text-xs font-mono text-[#D4AF6A]">Condivisione &amp; Stampa</div>
            <h3 className="text-2xl font-serif text-[#F2EFE9]">PDF, JPG e Link Diretti</h3>
            <p className="text-sm text-[#B2BACB] leading-relaxed">
              Scarica un vero file PDF impaginato per il singolo sogno o per l’intero diario, esporta tavole grafiche JPG ad alta definizione oppure genera un link condivisibile.
            </p>
          </article>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <figure className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl overflow-hidden">
            <img
              src={DREAM_ARTWORK_PLATES.ocean.src}
              alt="Tavola onirica Specchio d'Acqua ed Eclissi"
              referrerPolicy="no-referrer"
              className="w-full h-52 object-cover"
            />
            <figcaption className="p-6 space-y-1.5">
              <div className="text-xs font-mono text-[#D4AF6A]">Atmosfera notturna</div>
              <h3 className="text-2xl font-serif text-[#F2EFE9]">Pensata per la quiete del risveglio</h3>
              <p className="text-sm text-[#A9B1C4]">
                Superfici scure riposanti, contrasto calibrato per lettura serale e navigazione progettata per l’uso con una sola mano su smartphone.
              </p>
            </figcaption>
          </figure>

          <figure className="bg-[#111521] border border-[#F2EFE9]/10 rounded-xl overflow-hidden">
            <img
              src={DREAM_ARTWORK_PLATES.forest.src}
              alt="Tavola onirica La Lanterna nel Bosco"
              referrerPolicy="no-referrer"
              className="w-full h-52 object-cover"
            />
            <figcaption className="p-6 space-y-1.5">
              <div className="text-xs font-mono text-[#D4AF6A]">Privacy prima di tutto</div>
              <h3 className="text-2xl font-serif text-[#F2EFE9]">Il diario resta sul tuo dispositivo</h3>
              <p className="text-sm text-[#A9B1C4]">
                Nessun account obbligatorio per iniziare: i sogni vengono custoditi localmente e puoi esportarli in qualsiasi momento in PDF o JSON.
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 3. GitHub APK Build & GitHub Pages Presentation Site */}
      <section
        ref={githubSetupRef}
        className="bg-[#111521] border border-[#F2EFE9]/10 rounded-2xl p-6 sm:p-8 space-y-8 scroll-mt-24"
      >
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#D4AF6A]">02. GitHub Actions + GitHub Pages</p>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#F2EFE9]">
            Compila l’APK Android e pubblica la Pagina Web su GitHub
          </h2>
          <p className="text-sm sm:text-base text-[#B2BACB] max-w-3xl leading-relaxed">
            Il repository include già <code className="font-mono text-[#F2EFE9]">docs/index.html</code> (pagina rappresentativa di presentazione e download APK), <code className="font-mono text-[#F2EFE9]">capacitor.config.json</code> e il workflow <code className="font-mono text-[#F2EFE9]">.github/workflows/build-apk.yml</code> che compila il vero file <code className="font-mono text-[#F2EFE9]">Dreams-by-Ray-D.apk</code> con Android SDK e lo pubblica sia nelle <strong>GitHub Releases</strong> sia su <strong>GitHub Pages</strong>.
          </p>
        </div>

        {/* Connect GitHub Repo for instant Release APK button */}
        <div className="bg-[#090B12] border border-[#F2EFE9]/10 rounded-xl p-5 space-y-3">
          <label
            htmlFor="github-repo-input"
            className="block text-xs font-mono text-[#D4AF6A]"
          >
            Collega il tuo repository GitHub (opzionale) per scaricare l’APK compilato direttamente da qui
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="github-repo-input"
              type="text"
              value={githubRepo}
              onChange={(e) => handleRepoChange(e.target.value)}
              placeholder="es. rayd/dreams-by-ray-d"
              className="flex-1 min-h-[44px] px-4 py-2 rounded-lg bg-[#111521] border border-[#F2EFE9]/15 text-sm font-mono text-[#F2EFE9] placeholder:text-[#667089] focus:outline-none focus:border-[#D4AF6A]/60"
            />
            {releaseApkUrl && (
              <a
                href={releaseApkUrl}
                download="Dreams-by-Ray-D.apk"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-[#D4AF6A] text-[#090B12] hover:bg-[#E1C286] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Scarica APK da GitHub</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>
          {releaseApkUrl && (
            <p className="text-xs font-mono text-[#9BA3B8] break-all">
              Link diretto APK: {releaseApkUrl}
            </p>
          )}
        </div>

        {/* 3 Steps */}
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-[#C7CCD9]">
          <li className="bg-[#0D111C] border border-[#F2EFE9]/8 rounded-xl p-5 space-y-1.5">
            <div className="font-mono text-xs text-[#D4AF6A]">Passaggio 1</div>
            <div className="font-medium text-[#F2EFE9]">Carica su GitHub</div>
            <p className="text-[#9BA3B8]">
              Fai push del progetto su <code className="font-mono text-[#F2EFE9]">main</code> e attiva <strong>Settings → Pages → Source: GitHub Actions</strong>.
            </p>
          </li>
          <li className="bg-[#0D111C] border border-[#F2EFE9]/8 rounded-xl p-5 space-y-1.5">
            <div className="font-mono text-xs text-[#D4AF6A]">Passaggio 2</div>
            <div className="font-medium text-[#F2EFE9]">Build automatica APK</div>
            <p className="text-[#9BA3B8]">
              GitHub Actions compila <code className="font-mono text-[#F2EFE9]">Dreams-by-Ray-D.apk</code> con Java 21 + Gradle + Capacitor e crea una Release scaricabile.
            </p>
          </li>
          <li className="bg-[#0D111C] border border-[#F2EFE9]/8 rounded-xl p-5 space-y-1.5">
            <div className="font-mono text-xs text-[#D4AF6A]">Passaggio 3</div>
            <div className="font-medium text-[#F2EFE9]">Sito vetrina online</div>
            <p className="text-[#9BA3B8]">
              La pagina rappresentativa viene pubblicata su GitHub Pages con il tasto <strong>Scarica APK</strong> collegato direttamente al file <code className="font-mono text-[#F2EFE9]">.apk</code>.
            </p>
          </li>
        </ol>

        {/* Download individual GitHub / HTML files */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F2EFE9]/10">
          <button
            type="button"
            onClick={handleDownloadGithubPage}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1A2033] text-[#F2EFE9] hover:bg-[#242C44] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#D4AF6A] shrink-0" />
            <span>Scarica Pagina GitHub (index.html)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadStandaloneHtml}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-sm text-[#F2EFE9] hover:bg-[#F2EFE9]/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Scarica App HTML Offline</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadTextFile('build-apk.yml', GITHUB_APK_WORKFLOW_YAML, 'text/yaml;charset=utf-8');
              onNotify('Workflow build-apk.yml scaricato.');
            }}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-sm text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCode2 className="w-4 h-4 shrink-0" />
            <span>Scarica build-apk.yml</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadTextFile('capacitor.config.json', CAPACITOR_CONFIG_JSON, 'application/json;charset=utf-8');
              onNotify('File capacitor.config.json scaricato.');
            }}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#F2EFE9]/15 text-sm text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCode2 className="w-4 h-4 shrink-0" />
            <span>Scarica capacitor.config.json</span>
          </button>
        </div>

        {/* Source Preview Switcher */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0D111C] border border-[#F2EFE9]/10">
              <button
                type="button"
                onClick={() => setActiveFile('workflow')}
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono transition-colors whitespace-nowrap cursor-pointer ${
                  activeFile === 'workflow'
                    ? 'bg-[#1D2436] text-[#F2EFE9]'
                    : 'text-[#8D96AC] hover:text-[#F2EFE9]'
                }`}
              >
                .github/workflows/build-apk.yml
              </button>
              <button
                type="button"
                onClick={() => setActiveFile('pages')}
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono transition-colors whitespace-nowrap cursor-pointer ${
                  activeFile === 'pages'
                    ? 'bg-[#1D2436] text-[#F2EFE9]'
                    : 'text-[#8D96AC] hover:text-[#F2EFE9]'
                }`}
              >
                docs/index.html
              </button>
              <button
                type="button"
                onClick={() => setActiveFile('capacitor')}
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono transition-colors whitespace-nowrap cursor-pointer ${
                  activeFile === 'capacitor'
                    ? 'bg-[#1D2436] text-[#F2EFE9]'
                    : 'text-[#8D96AC] hover:text-[#F2EFE9]'
                }`}
              >
                capacitor.config.json
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(activeFile, currentCode)}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#F2EFE9]/15 text-xs font-medium text-[#D4D8E3] hover:text-[#F2EFE9] hover:bg-[#F2EFE9]/8 transition-colors cursor-pointer"
            >
              {copiedKey === activeFile ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>Copiato</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copia codice</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 sm:p-5 rounded-xl bg-[#090B12] border border-[#F2EFE9]/10 text-xs font-mono text-[#C7CCD9] overflow-x-auto max-h-80 leading-relaxed">
            <code>{currentCode}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
