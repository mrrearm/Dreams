export const GITHUB_APK_WORKFLOW_YAML = `name: Build Android APK & Deploy GitHub Pages — Dreams by Ray D

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: write
  pages: write
  id-token: write

concurrency:
  group: pages-and-apk
  cancel-in-progress: false

jobs:
  build-android-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Setup Java 21
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'

      - name: Accept preinstalled Android SDK licenses
        run: |
          SDK_ROOT="\${ANDROID_HOME:-/usr/local/lib/android/sdk}"
          echo "ANDROID_HOME=\$SDK_ROOT" >> "\$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=\$SDK_ROOT" >> "\$GITHUB_ENV"
          if [ -x "\$SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" ]; then
            yes | "\$SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null || true
          fi

      - name: Install project dependencies
        run: npm install --legacy-peer-deps

      - name: Build web bundle for Android APK
        env:
          VITE_STANDALONE_APK: 'true'
        run: npm run build

      - name: Install Capacitor CLI & Android platform
        run: npm install --no-save --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android

      - name: Initialize & Sync Android project
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Configure Android Safe-Area Insets & Dark System Bars
        run: |
          mkdir -p android/app/src/main/java/com/rayd/dreams
          cat << 'EOF' > android/app/src/main/java/com/rayd/dreams/MainActivity.java
          package com.rayd.dreams;

          import android.graphics.Color;
          import android.os.Bundle;
          import android.view.View;
          import android.view.Window;
          import androidx.core.graphics.Insets;
          import androidx.core.view.ViewCompat;
          import androidx.core.view.WindowCompat;
          import androidx.core.view.WindowInsetsCompat;
          import androidx.core.view.WindowInsetsControllerCompat;
          import com.getcapacitor.BridgeActivity;

          public class MainActivity extends BridgeActivity {
              @Override
              public void onCreate(Bundle savedInstanceState) {
                  super.onCreate(savedInstanceState);

                  int nightBg = Color.parseColor("#090B12");
                  Window window = getWindow();
                  window.getDecorView().setBackgroundColor(nightBg);
                  window.setStatusBarColor(nightBg);
                  window.setNavigationBarColor(nightBg);
                  WindowCompat.setDecorFitsSystemWindows(window, false);

                  WindowInsetsControllerCompat controller =
                      WindowCompat.getInsetsController(window, window.getDecorView());
                  if (controller != null) {
                      controller.setAppearanceLightStatusBars(false);
                      controller.setAppearanceLightNavigationBars(false);
                  }

                  View contentView = findViewById(android.R.id.content);
                  if (contentView != null) {
                      contentView.setBackgroundColor(nightBg);
                      ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                          Insets bars = windowInsets.getInsets(
                              WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                          );
                          Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                          int bottomInset = Math.max(bars.bottom, ime.bottom);
                          v.setPadding(bars.left, bars.top, bars.right, bottomInset);
                          return WindowInsetsCompat.CONSUMED;
                      });
                      ViewCompat.requestApplyInsets(contentView);
                  }
              }
          }
          EOF

      - name: Apply App Icon to Android mipmap resources
        run: |
          for dir in mipmap-mdpi mipmap-hdpi mipmap-xhdpi mipmap-xxhdpi mipmap-xxxhdpi; do
            mkdir -p android/app/src/main/res/\$dir
            rm -f android/app/src/main/res/\$dir/ic_launcher.webp android/app/src/main/res/\$dir/ic_launcher_round.webp android/app/src/main/res/\$dir/ic_launcher_foreground.webp
            cp public/pwa-512x512.png android/app/src/main/res/\$dir/ic_launcher.png
            cp public/pwa-maskable-512x512.png android/app/src/main/res/\$dir/ic_launcher_round.png
            cp public/pwa-maskable-512x512.png android/app/src/main/res/\$dir/ic_launcher_foreground.png
          done

      - name: Build Android APK with Gradle
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Copy compiled APK
        run: cp android/app/build/outputs/apk/debug/app-debug.apk Dreams-by-Ray-D.apk

      - name: Upload APK & HTML Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: Dreams-by-Ray-D-Release
          path: |
            Dreams-by-Ray-D.apk
            Dreams-by-Ray-D.html
          retention-days: 90

      - name: Publish GitHub Release with direct APK & HTML downloads
        uses: softprops/action-gh-release@v2
        with:
          tag_name: v1.0.\${{ github.run_number }}
          name: Dreams by Ray D v1.0.\${{ github.run_number }}
          body: |
            Build automatica di **Dreams by Ray D — Il Linguaggio dei Sogni**.
            - **Android**: scarica \`Dreams-by-Ray-D.apk\`
            - **HTML Offline**: scarica \`Dreams-by-Ray-D.html\`
          files: |
            Dreams-by-Ray-D.apk
            Dreams-by-Ray-D.html
          make_latest: true

      - name: Assemble GitHub Pages presentation site with APK & HTML
        env:
          VITE_STANDALONE_APK: 'true'
        run: |
          mkdir -p _site/app _site/assets
          cp docs/index.html _site/index.html
          cp Dreams-by-Ray-D.apk _site/Dreams-by-Ray-D.apk
          cp Dreams-by-Ray-D.html _site/Dreams-by-Ray-D.html
          cp public/pwa-512x512.png _site/assets/app-icon.png
          cp src/assets/images/hero_moonlit_observatory_*.jpg _site/assets/hero.jpg 2>/dev/null || true
          cp src/assets/images/dream_plate_ocean_*.jpg _site/assets/plate-ocean.jpg 2>/dev/null || true
          cp src/assets/images/dream_plate_forest_*.jpg _site/assets/plate-forest.jpg 2>/dev/null || true
          npx vite build --base=./
          cp -r dist/* _site/app/

      - name: Upload GitHub Pages Artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: _site

  deploy-pages:
    needs: build-android-apk
    runs-on: ubuntu-latest
    continue-on-error: true
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy GitHub Pages site
        id: deployment
        uses: actions/deploy-pages@v4
`;

export const CAPACITOR_CONFIG_JSON = `{
  "appId": "com.rayd.dreams",
  "appName": "Dreams by Ray D",
  "webDir": "dist",
  "backgroundColor": "#090B12",
  "android": {
    "allowMixedContent": true,
    "backgroundColor": "#090B12"
  },
  "server": {
    "androidScheme": "https"
  }
}
`;

export function generateGithubPresentationHtml(githubRepo?: string): string {
  const cleanRepo = (githubRepo ?? '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, '');
  const apkHref = cleanRepo
    ? `https://github.com/${cleanRepo}/releases/latest/download/Dreams-by-Ray-D.apk`
    : './Dreams-by-Ray-D.apk';

  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dreams by Ray D — Il Linguaggio dei Sogni | Scarica APK Android</title>
  <meta name="description" content="Dreams by Ray D: interpreta i tuoi sogni in chiave junghiana, custodisci il diario onirico, esplora la mappa dei simboli e scarica l'app Android APK." />
  <meta name="theme-color" content="#090B12" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root { --bg:#090B12; --surface:#111521; --ink:#F2EFE9; --muted:#9BA3B8; --gold:#D4AF6A; --border:rgba(242,239,233,0.10); }
    * { box-sizing:border-box; }
    body { margin:0; font-family:"Plus Jakarta Sans",system-ui,sans-serif; background:var(--bg); color:var(--ink); line-height:1.65; }
    h1,h2,h3 { font-family:"Cormorant Garamond",Georgia,serif; font-weight:500; margin:0; }
    .mono { font-family:"IBM Plex Mono",monospace; }
    a { color:inherit; text-decoration:none; }
    .container { max-width:1080px; margin:0 auto; padding:0 24px; }
    header { position:sticky; top:0; height:64px; background:rgba(9,11,18,0.92); backdrop-filter:blur(12px); border-bottom:1px solid var(--border); }
    .nav { height:100%; display:flex; align-items:center; justify-content:space-between; gap:24px; }
    .brand { font-family:"Cormorant Garamond",Georgia,serif; font-size:24px; font-weight:600; }
    .btn { display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:10px 22px; border-radius:8px; font-size:14px; font-weight:600; }
    .btn-primary { background:var(--gold); color:#090B12; }
    .btn-outline { border:1px solid rgba(242,239,233,0.2); color:var(--ink); }
    .hero { padding:64px 0; }
    .hero h1 { font-size:clamp(2.6rem,5vw,4.2rem); line-height:1.06; margin-top:12px; max-width:16ch; }
    .hero h1 em { color:var(--gold); font-style:italic; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:22px; margin-top:32px; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:26px; }
    section { padding:56px 0; border-top:1px solid var(--border); }
    footer { border-top:1px solid var(--border); padding:28px 0; font-size:13px; color:var(--muted); }
  </style>
</head>
<body>
  <header>
    <div class="container nav">
      <a href="#top" class="brand">Dreams by Ray D</a>
      <a href="${apkHref}" download="Dreams-by-Ray-D.apk" class="btn btn-primary">Scarica APK</a>
    </div>
  </header>
  <main id="top" class="container">
    <div class="hero">
      <div class="mono" style="font-size:12px;color:var(--gold);">IL LINGUAGGIO DEI SOGNI · ANDROID APK &amp; WEB</div>
      <h1>Cosa ti ha sussurrato <em>l’inconscio</em> stanotte?</h1>
      <p style="color:#B2BACB;max-width:56ch;font-size:17px;margin-top:16px;">
        Dreams by Ray D offre una lettura junghiana dei tuoi sogni, un diario onirico privato con mappa dei simboli ricorrenti ed esportazione immediata in PDF e JPG.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:26px;">
        <a href="${apkHref}" download="Dreams-by-Ray-D.apk" class="btn btn-primary">Scarica Dreams-by-Ray-D.apk</a>
        <a href="./app/" class="btn btn-outline">Apri Versione Web</a>
      </div>
    </div>
    <section>
      <h2 style="font-size:38px;">Caratteristiche di Dreams by Ray D</h2>
      <div class="grid">
        <div class="card"><h3 style="font-size:26px;">Interprete Junghiano</h3><p style="color:#B2BACB;">Analisi di archetipi, simboli chiave, tonalità emotiva e domanda per la riflessione.</p></div>
        <div class="card"><h3 style="font-size:26px;">Diario &amp; Simboli</h3><p style="color:#B2BACB;">Archivio locale privato, statistiche delle parole, ricorrenze simboliche e backup JSON.</p></div>
        <div class="card"><h3 style="font-size:26px;">PDF, JPG e Condivisione</h3><p style="color:#B2BACB;">Scarica schede PDF impaginate, tavole JPG ad alta definizione o condividi tramite link.</p></div>
      </div>
    </section>
  </main>
  <footer>
    <div class="container">© 2026 Dreams by Ray D — Il Linguaggio dei Sogni · GitHub Pages &amp; Android APK</div>
  </footer>
</body>
</html>`;
}

export function generateStandaloneHtml(): string {
  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dreams by Ray D — Il Linguaggio dei Sogni (HTML Standalone)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #090B12;
      --surface: #111521;
      --surface-2: #171C2B;
      --ink: #F2EFE9;
      --muted: #9BA3B8;
      --gold: #D4AF6A;
      --border: rgba(242, 239, 233, 0.10);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: "Plus Jakarta Sans", system-ui, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    h1, h2, h3 { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 500; margin: 0; }
    .mono { font-family: "IBM Plex Mono", monospace; font-variant-numeric: tabular-nums; }
    header {
      position: sticky; top: 0; z-index: 20;
      display: flex; align-items: center; justify-content: space-between; gap: 24px;
      padding: 16px 24px;
      background: rgba(9, 11, 18, 0.88);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }
    .brand { font-family: "Cormorant Garamond", Georgia, serif; font-size: 24px; font-weight: 600; color: var(--ink); white-space: nowrap; }
    nav { display: flex; gap: 20px; }
    nav button {
      background: none; border: none; color: var(--muted); font: inherit; font-size: 14px;
      cursor: pointer; padding: 8px 2px; border-bottom: 1px solid transparent; transition: 160ms;
    }
    nav button.active, nav button:hover { color: var(--ink); border-bottom-color: var(--gold); }
    main { max-width: 980px; margin: 0 auto; padding: 48px 20px 80px; }
    .hero-title { font-size: clamp(2.4rem, 5vw, 3.8rem); line-height: 1.08; max-width: 18ch; }
    .hero-title em { color: var(--gold); font-style: italic; }
    .subtitle { color: var(--muted); max-width: 56ch; margin-top: 14px; font-size: 16px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px;
      margin-top: 28px;
    }
    textarea, input, select {
      width: 100%; background: var(--surface-2); color: var(--ink);
      border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px;
      font: inherit; font-size: 15px; outline: none;
    }
    textarea { min-height: 160px; resize: vertical; line-height: 1.65; }
    textarea:focus, input:focus, select:focus { border-color: rgba(212, 175, 106, 0.55); }
    .row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-top: 16px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-height: 44px; padding: 10px 20px; border-radius: 8px; border: 1px solid var(--border);
      background: transparent; color: var(--ink); font: inherit; font-size: 14px; font-weight: 500;
      cursor: pointer; transition: 150ms;
    }
    .btn:hover { background: rgba(242, 239, 233, 0.08); }
    .btn-primary { background: var(--gold); color: #090B12; border-color: var(--gold); }
    .btn-primary:hover { background: #E1C286; }
    .meta { font-size: 13px; color: var(--muted); }
    .divider { border: 0; border-top: 1px solid var(--border); margin: 24px 0; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 16px; margin-top: 24px; }
    .stat { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
    .stat-num { font-family: "IBM Plex Mono", monospace; font-size: 26px; color: var(--ink); margin-top: 6px; }
    .quote {
      margin: 24px 0 0; padding: 18px 0;
      border-top: 1px solid rgba(212, 175, 106, 0.3);
      border-bottom: 1px solid rgba(212, 175, 106, 0.3);
      font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-size: 24px;
    }
    .hidden { display: none; }
    .toast {
      position: fixed; bottom: 20px; right: 20px; background: var(--surface-2);
      border: 1px solid var(--gold); color: var(--ink); padding: 12px 18px;
      border-radius: 10px; font-size: 13px; z-index: 50;
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">Dreams by Ray D</div>
    <nav>
      <button id="tab-interpret" class="active" onclick="showTab('interpret')">Interpreta</button>
      <button id="tab-diary" onclick="showTab('diary')">Diario</button>
    </nav>
    <button class="btn" onclick="exportAllPdf()">Scarica Diario PDF</button>
  </header>

  <main>
    <section id="view-interpret">
      <h1 class="hero-title">Cosa ti ha sussurrato <em>l’inconscio</em> stanotte?</h1>
      <p class="subtitle">Versione HTML autonoma di Dreams by Ray D. Scrivi il tuo sogno per ricevere una lettura simbolica junghiana anche offline, salvarlo nel diario ed esportarlo in PDF.</p>

      <div class="card">
        <textarea id="dream-input" placeholder="Ero in una foresta di specchi, e la mia ombra danzava..."></textarea>
        <div class="row">
          <select id="mood-select" style="width:auto;min-width:190px;">
            <option value="">Stato d’animo (opzionale)</option>
            <option value="Meraviglia">Meraviglia</option>
            <option value="Serenità">Serenità</option>
            <option value="Inquietudine">Inquietudine</option>
            <option value="Nostalgia">Nostalgia</option>
            <option value="Lucidità">Lucidità</option>
          </select>
          <button class="btn btn-primary" onclick="interpretDream()">Interpreta</button>
        </div>
      </div>

      <div id="result-box" class="card hidden"></div>
    </section>

    <section id="view-diary" class="hidden">
      <div class="row" style="margin-top:0;">
        <div>
          <div class="meta">Archivio personale</div>
          <h1 style="font-size:40px;margin-top:4px;">Il Tuo Diario Onirico</h1>
        </div>
        <button class="btn" onclick="exportAllPdf()">Esporta diario PDF</button>
      </div>
      <div id="diary-stats" class="stats"></div>
      <div class="row" style="margin-top:24px;">
        <input id="search-input" placeholder="Cerca nel titolo, nel sogno o nell'interpretazione…" oninput="renderDiary()" style="flex:1;min-width:240px;" />
        <select id="sort-select" onchange="renderDiary()" style="width:auto;min-width:160px;">
          <option value="newest">Più recenti</option>
          <option value="oldest">Più antichi</option>
          <option value="title">Titolo A–Z</option>
        </select>
      </div>
      <div id="diary-list"></div>
    </section>
  </main>

  <div id="toast" class="toast hidden"></div>

  <script>
    const KEY = 'dreams_by_ray_d_standalone_v1';
    const LEXICON = [
      { keys: ['specchio', 'specchi', 'rifless'], symbol: 'Specchio', archetype: 'L’Ombra e la Persona', theme: 'Identità', meaning: 'Lo specchio riflette il dialogo tra ciò che mostri all’esterno e una verità interiore pronta ad essere riconosciuta.' },
      { keys: ['ombra', 'buio', 'insegu'], symbol: 'Ombra', archetype: 'L’Ombra', theme: 'Integrazione', meaning: 'L’ombra custodisce energie vitali rimosse o inascoltate che chiedono accoglienza anziché fuga.' },
      { keys: ['acqua', 'mare', 'oceano', 'fiume', 'lago', 'pioggia'], symbol: 'Acqua', archetype: 'L’Inconscio Collettivo', theme: 'Profondità emotiva', meaning: 'L’acqua rappresenta la corrente profonda delle emozioni e la capacità rigenerativa della psiche.' },
      { keys: ['foresta', 'bosco', 'alber'], symbol: 'Foresta', archetype: 'La Soglia', theme: 'Ricerca di orientamento', meaning: 'La foresta è lo spazio selvatico dell’inconscio dove lo smarrimento precede una nuova chiarezza.' },
      { keys: ['volo', 'volare', 'cielo', 'stelle', 'luna'], symbol: 'Cielo e Luna', archetype: 'Il Sé', theme: 'Elevazione e prospettiva', meaning: 'Il cielo notturno e la luna aprono uno sguardo più ampio sopra le tensioni quotidiane.' },
      { keys: ['casa', 'stanza', 'porta', 'chiave', 'scala'], symbol: 'Soglia e Dimora', archetype: 'Il Vecchio Saggio', theme: 'Trasformazione', meaning: 'Stanze, porte e chiavi annunciano risorse interiori e nuove fasi di consapevolezza.' },
      { keys: ['fuoco', 'luce', 'lanterna', 'sole'], symbol: 'Luce e Lanterna', archetype: 'Il Sé', theme: 'Chiarezza', meaning: 'Una luce nella notte segnala la presenza di una guida interiore salda anche nell’incertezza.' },
      { keys: ['cadere', 'caduta', 'abisso', 'vuoto'], symbol: 'Caduta', archetype: 'L’Eroe', theme: 'Lasciare andare', meaning: 'La sensazione di cadere invita ad allentare il bisogno di controllo assoluto.' }
    ];

    let currentDream = null;

    function notify(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      setTimeout(() => el.classList.add('hidden'), 2600);
    }

    function loadDreams() {
      try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
    }

    function saveDreams(list) {
      localStorage.setItem(KEY, JSON.stringify(list));
    }

    function showTab(name) {
      document.getElementById('view-interpret').classList.toggle('hidden', name !== 'interpret');
      document.getElementById('view-diary').classList.toggle('hidden', name !== 'diary');
      document.getElementById('tab-interpret').classList.toggle('active', name === 'interpret');
      document.getElementById('tab-diary').classList.toggle('active', name === 'diary');
      if (name === 'diary') renderDiary();
    }

    // Minimal zero-dependency PDF 1.4 generator for real offline .pdf download
    function downloadSimplePdf(filename, lines) {
      const sanitize = (s) => String(s || '')
        .replace(/[\\u2018\\u2019]/g, "'")
        .replace(/[\\u201C\\u201D]/g, '"')
        .replace(/\\u2014|\\u2013/g, '-')
        .replace(/[^\\x20-\\x7E\\xA0-\\xFF]/g, ' ')
        .replace(/\\\\/g, '\\\\\\\\')
        .replace(/\\(/g, '\\\\(')
        .replace(/\\)/g, '\\\\)');

      const wrapped = [];
      lines.forEach((raw) => {
        const text = sanitize(raw);
        if (!text) { wrapped.push(''); return; }
        let rest = text;
        while (rest.length > 82) {
          let cut = rest.lastIndexOf(' ', 82);
          if (cut < 20) cut = 82;
          wrapped.push(rest.slice(0, cut));
          rest = rest.slice(cut).trim();
        }
        wrapped.push(rest);
      });

      const pages = [];
      for (let i = 0; i < wrapped.length; i += 48) {
        pages.push(wrapped.slice(i, i + 48));
      }
      if (!pages.length) pages.push(['Dreams by Ray D']);

      const objects = [];
      const addObj = (body) => { objects.push(body); return objects.length; };
      const fontId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      const pageIds = [];
      const pagesPlaceholder = addObj('');

      pages.forEach((pageLines) => {
        let stream = 'BT /F1 11 Tf 50 780 Td 15 TL\\n';
        pageLines.forEach((ln) => { stream += '(' + ln + ') Tj T*\\n'; });
        stream += 'ET';
        const contentId = addObj('<< /Length ' + stream.length + ' >>\\nstream\\n' + stream + '\\nendstream');
        const pageId = addObj('<< /Type /Page /Parent ' + pagesPlaceholder + ' 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ' + fontId + ' 0 R >> >> /Contents ' + contentId + ' 0 R >>');
        pageIds.push(pageId);
      });

      objects[pagesPlaceholder - 1] = '<< /Type /Pages /Kids [' + pageIds.map((id) => id + ' 0 R').join(' ') + '] /Count ' + pageIds.length + ' >>';
      const catalogId = addObj('<< /Type /Catalog /Pages ' + pagesPlaceholder + ' 0 R >>');

      let pdf = '%PDF-1.4\\n';
      const offsets = [0];
      objects.forEach((obj, i) => {
        offsets.push(pdf.length);
        pdf += (i + 1) + ' 0 obj\\n' + obj + '\\nendobj\\n';
      });
      const xrefPos = pdf.length;
      pdf += 'xref\\n0 ' + (objects.length + 1) + '\\n0000000000 65535 f \\n';
      offsets.slice(1).forEach((off) => {
        pdf += String(off).padStart(10, '0') + ' 00000 n \\n';
      });
      pdf += 'trailer\\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId + ' 0 R >>\\nstartxref\\n' + xrefPos + '\\n%%EOF';

      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function exportCurrentPdf() {
      if (!currentDream) return;
      const lines = [
        'DREAMS BY RAY D - IL LINGUAGGIO DEI SOGNI',
        '----------------------------------------',
        currentDream.title,
        currentDream.archetype + ' | ' + currentDream.emotionalTone,
        '',
        'SINTESI ONIRICA',
        currentDream.summary,
        '',
        'RACCONTO DEL SOGNO',
        currentDream.dreamText,
        '',
        'LETTURA JUNGHIANA',
        ...currentDream.jungianReading.split('\\n\\n'),
        '',
        'SIMBOLI CHIAVE',
        ...currentDream.symbols.map((s) => '- ' + s.symbol + ': ' + s.meaning),
        '',
        'DOMANDA PER LA RIFLESSIONE',
        '"' + currentDream.reflectionQuestion + '"'
      ];
      downloadSimplePdf('dreams-by-ray-d.pdf', lines);
      notify('File PDF scaricato.');
    }

    function exportAllPdf() {
      const list = loadDreams();
      if (!list.length) { notify('Nessun sogno salvato nel diario.'); return; }
      const lines = ['DREAMS BY RAY D - DIARIO ONIRICO PERSONALE', ''];
      list.forEach((d) => {
        lines.push('========================================');
        lines.push(d.title + ' (' + d.archetype + ')');
        lines.push(d.summary);
        lines.push(d.jungianReading.replace(/\\n+/g, ' '));
        lines.push('Domanda: ' + d.reflectionQuestion);
        lines.push('');
      });
      downloadSimplePdf('diario-onirico-dreams-by-ray-d.pdf', lines);
      notify('Diario esportato in PDF.');
    }

    function analyzeLocally(text, mood) {
      const lower = text.toLowerCase();
      const matched = LEXICON.filter((item) => item.keys.some((k) => lower.includes(k)));
      const picks = matched.length ? matched.slice(0, 4) : [
        { symbol: 'Soglia Notturna', archetype: 'Il Sé', theme: 'Individuazione', meaning: 'Le immagini emerse segnano un passaggio silenzioso di maturazione interiore.' },
        { symbol: 'Voce Interiore', archetype: 'L’Anima', theme: 'Ascolto', meaning: 'L’inconscio usa metafore delicate per riportare attenzione a un desiderio autentico.' }
      ];
      const primary = picks[0];
      return {
        id: 'dream-' + Date.now(),
        createdAt: new Date().toISOString(),
        dreamText: text,
        mood: mood || '',
        title: 'Il Richiamo di ' + primary.symbol,
        archetype: primary.archetype,
        emotionalTone: mood || 'Meraviglia sospesa',
        summary: 'Il sogno mette in scena l’archetipo de ' + primary.archetype + ' attraverso il simbolo di ' + picks.map((p) => p.symbol.toLowerCase()).join(', ') + '.',
        jungianReading: 'Nella prospettiva junghiana, questo sogno è una lettera simbolica indirizzata alla tua coscienza di veglia. La presenza di ' + primary.symbol.toLowerCase() + ' indica che una parte profonda sta elaborando un cambiamento reale, chiedendoti di osservare con curiosità ciò che normalmente resta ai margini.\\n\\nAccogliere queste immagini senza giudicarle permette all’energia psichica di trasformarsi in direzione concreta: il simbolo non predice il futuro, ma illumina il passo interiore che sei pronto a compiere ora.',
        symbols: picks.map((p) => ({ symbol: p.symbol, meaning: p.meaning })),
        themes: picks.map((p) => p.theme),
        reflectionQuestion: 'Quale aspetto della tua vita di veglia rispecchia oggi il simbolo di ' + primary.symbol.toLowerCase() + '?'
      };
    }

    function interpretDream() {
      const text = document.getElementById('dream-input').value.trim();
      const mood = document.getElementById('mood-select').value;
      if (text.length < 5) { notify('Descrivi il tuo sogno con più dettaglio.'); return; }
      currentDream = analyzeLocally(text, mood);
      renderResult(currentDream);
      notify('Il tuo sogno è stato interpretato.');
    }

    function renderResult(d) {
      const box = document.getElementById('result-box');
      box.classList.remove('hidden');
      box.innerHTML =
        '<div class="meta">' + d.archetype + ' · ' + d.emotionalTone + ' · ' + new Date(d.createdAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) + '</div>' +
        '<h2 style="font-size:36px;margin-top:8px;">' + d.title + '</h2>' +
        '<p style="font-style:italic;color:#E6E1D8;font-size:17px;">' + d.summary + '</p>' +
        '<hr class="divider" />' +
        '<div class="meta mono" style="color:var(--gold);margin-bottom:10px;">LETTURA JUNGHIANA</div>' +
        d.jungianReading.split('\\n\\n').map((p) => '<p style="color:#C7CCD9;">' + p + '</p>').join('') +
        '<hr class="divider" />' +
        '<div class="meta mono" style="color:var(--gold);margin-bottom:10px;">SIMBOLI CHIAVE</div>' +
        d.symbols.map((s) => '<p><strong>' + s.symbol + '</strong> — <span style="color:#C7CCD9;">' + s.meaning + '</span></p>').join('') +
        '<blockquote class="quote">“' + d.reflectionQuestion + '”</blockquote>' +
        '<div class="row">' +
          '<button class="btn btn-primary" onclick="saveCurrent()">Salva nel Diario</button>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            '<button class="btn" onclick="copyCurrent()">Copia testo</button>' +
            '<button class="btn" onclick="exportCurrentPdf()">Scarica PDF</button>' +
          '</div>' +
        '</div>';
    }

    function saveCurrent() {
      if (!currentDream) return;
      const list = loadDreams().filter((x) => x.id !== currentDream.id);
      list.unshift(currentDream);
      saveDreams(list);
      notify('Sogno salvato nel diario locale.');
    }

    function copyCurrent() {
      if (!currentDream) return;
      const txt = currentDream.title + '\\n\\n' + currentDream.summary + '\\n\\n' + currentDream.jungianReading + '\\n\\nDomanda: ' + currentDream.reflectionQuestion;
      navigator.clipboard.writeText(txt).then(() => notify('Interpretazione copiata negli appunti.'));
    }

    function renderDiary() {
      const all = loadDreams();
      const q = (document.getElementById('search-input').value || '').toLowerCase();
      const sort = document.getElementById('sort-select').value;
      const words = all.reduce((acc, d) => acc + (d.dreamText.trim().split(/\\s+/).filter(Boolean).length), 0);
      const avg = all.length ? Math.round(words / all.length) : 0;
      const symCount = {};
      all.forEach((d) => (d.symbols || []).forEach((s) => { symCount[s.symbol] = (symCount[s.symbol] || 0) + 1; }));
      const topSym = Object.entries(symCount).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

      document.getElementById('diary-stats').innerHTML =
        '<div class="stat"><div class="meta">Sogni salvati</div><div class="stat-num">' + all.length + '</div></div>' +
        '<div class="stat"><div class="meta">Parole osservate</div><div class="stat-num">' + words + '</div></div>' +
        '<div class="stat"><div class="meta">Media per sogno</div><div class="stat-num">' + avg + '</div></div>' +
        '<div class="stat"><div class="meta">Simbolo guida</div><div class="stat-num" style="font-size:20px;">' + topSym + '</div></div>';

      let items = all.filter((d) => !q || (d.title + ' ' + d.dreamText + ' ' + d.jungianReading).toLowerCase().includes(q));
      items.sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title, 'it') : sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));

      const listEl = document.getElementById('diary-list');
      if (!items.length) {
        listEl.innerHTML = '<div class="card"><p class="meta">Nessun sogno salvato corrisponde alla ricerca.</p></div>';
        return;
      }
      listEl.innerHTML = items.map((d) =>
        '<div class="card">' +
          '<div class="meta">' + d.archetype + ' · ' + new Date(d.createdAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) + '</div>' +
          '<h3 style="font-size:28px;margin-top:6px;">' + d.title + '</h3>' +
          '<p style="color:#C7CCD9;">' + d.dreamText.slice(0, 220) + (d.dreamText.length > 220 ? '…' : '') + '</p>' +
          '<div class="row">' +
            '<button class="btn" onclick="openDream(\\'' + d.id + '\\')">Visualizza</button>' +
            '<button class="btn" onclick="deleteDream(\\'' + d.id + '\\')">Elimina</button>' +
          '</div>' +
        '</div>'
      ).join('');
    }

    function openDream(id) {
      const found = loadDreams().find((d) => d.id === id);
      if (!found) return;
      currentDream = found;
      showTab('interpret');
      renderResult(found);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function deleteDream(id) {
      saveDreams(loadDreams().filter((d) => d.id !== id));
      renderDiary();
      notify('Sogno rimosso dal diario.');
    }
  </script>
</body>
</html>`;
}
