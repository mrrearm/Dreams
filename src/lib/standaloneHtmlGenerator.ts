import standaloneHtmlRaw from '../../Dreams-by-Ray-D.html?raw';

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
          VITE_IS_ANDROID_APK: 'true'
        run: npm run build

      - name: Install Capacitor CLI & Android platform
        run: npm install --no-save --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android

      - name: Initialize & Sync Android project
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Configure Android Safe-Area Insets, Keyboard Scroll & Native File Downloads
        run: |
          mkdir -p android/app/src/main/java/com/rayd/dreams
          cat << 'EOF' > android/app/src/main/java/com/rayd/dreams/MainActivity.java
          package com.rayd.dreams;

          import android.content.ContentResolver;
          import android.content.ContentValues;
          import android.graphics.Color;
          import android.net.Uri;
          import android.os.Build;
          import android.os.Bundle;
          import android.os.Environment;
          import android.provider.MediaStore;
          import android.util.Base64;
          import android.view.View;
          import android.view.ViewGroup;
          import android.view.Window;
          import android.webkit.JavascriptInterface;
          import android.webkit.WebView;
          import android.widget.Toast;
          import androidx.core.graphics.Insets;
          import androidx.core.view.ViewCompat;
          import androidx.core.view.WindowCompat;
          import androidx.core.view.WindowInsetsCompat;
          import androidx.core.view.WindowInsetsControllerCompat;
          import com.getcapacitor.BridgeActivity;
          import java.io.File;
          import java.io.FileOutputStream;
          import java.io.OutputStream;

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

                  if (getBridge() != null && getBridge().getWebView() != null) {
                      WebView webView = getBridge().getWebView();
                      webView.setBackgroundColor(nightBg);
                      webView.addJavascriptInterface(new AndroidFileBridge(), "AndroidFileBridge");

                      // Neutralize Capacitor 7/8 built-in parent/WebView edge-to-edge margins so
                      // they never stack with IME/systemBar insets and squish the WebView.
                      webView.post(() -> {
                          if (webView.getParent() instanceof View) {
                              View parent = (View) webView.getParent();
                              parent.setPadding(0, 0, 0, 0);
                              if (parent.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                                  ViewGroup.MarginLayoutParams plp = (ViewGroup.MarginLayoutParams) parent.getLayoutParams();
                                  plp.setMargins(0, 0, 0, 0);
                                  parent.setLayoutParams(plp);
                              }
                              ViewCompat.setOnApplyWindowInsetsListener(parent, (pv, insets) -> {
                                  pv.setPadding(0, 0, 0, 0);
                                  if (pv.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                                      ViewGroup.MarginLayoutParams plp = (ViewGroup.MarginLayoutParams) pv.getLayoutParams();
                                      if (plp.topMargin != 0 || plp.bottomMargin != 0 || plp.leftMargin != 0 || plp.rightMargin != 0) {
                                          plp.setMargins(0, 0, 0, 0);
                                          pv.setLayoutParams(plp);
                                      }
                                  }
                                  return insets;
                              });
                          }
                          webView.setPadding(0, 0, 0, 0);
                          if (webView.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                              ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) webView.getLayoutParams();
                              lp.setMargins(0, 0, 0, 0);
                              webView.setLayoutParams(lp);
                          }
                          ViewCompat.setOnApplyWindowInsetsListener(webView, (wv, insets) -> {
                              wv.setPadding(0, 0, 0, 0);
                              if (wv.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                                  ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) wv.getLayoutParams();
                                  if (lp.topMargin != 0 || lp.bottomMargin != 0 || lp.leftMargin != 0 || lp.rightMargin != 0) {
                                      lp.setMargins(0, 0, 0, 0);
                                      wv.setLayoutParams(lp);
                                  }
                              }
                              return insets;
                          });
                      });
                  }

                  View contentView = findViewById(android.R.id.content);
                  if (contentView != null) {
                      contentView.setBackgroundColor(nightBg);
                      final int[] latestInsets = new int[]{0, 0, 0, 0, 0}; // left, top, right, barsBottom, imeBottom
                      final Runnable updatePadding = () -> {
                          int decorH = window.getDecorView().getHeight();
                          int viewH = contentView.getHeight();
                          int alreadyShrunk = 0;
                          if (decorH > 0 && viewH > 0) {
                              int[] decorLoc = new int[2];
                              int[] viewLoc = new int[2];
                              window.getDecorView().getLocationOnScreen(decorLoc);
                              contentView.getLocationOnScreen(viewLoc);
                              alreadyShrunk = Math.max(0, (decorLoc[1] + decorH) - (viewLoc[1] + viewH));
                          }
                          int targetBottom = Math.max(latestInsets[3], latestInsets[4]);
                          int bottomInset = Math.max(0, targetBottom - alreadyShrunk);
                          if (contentView.getPaddingLeft() != latestInsets[0]
                              || contentView.getPaddingTop() != latestInsets[1]
                              || contentView.getPaddingRight() != latestInsets[2]
                              || contentView.getPaddingBottom() != bottomInset) {
                              contentView.setPadding(latestInsets[0], latestInsets[1], latestInsets[2], bottomInset);
                          }
                      };
                      ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                          Insets bars = windowInsets.getInsets(
                              WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                          );
                          Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                          latestInsets[0] = bars.left;
                          latestInsets[1] = bars.top;
                          latestInsets[2] = bars.right;
                          latestInsets[3] = bars.bottom;
                          latestInsets[4] = ime.bottom;
                          updatePadding.run();
                          return WindowInsetsCompat.CONSUMED;
                      });
                      contentView.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
                          if ((b - t) != (ob - ot)) {
                              contentView.post(updatePadding);
                          }
                      });
                      ViewCompat.requestApplyInsets(contentView);
                  }
              }

              private class AndroidFileBridge {
                  @JavascriptInterface
                  public String saveFile(String base64Data, String filename, String mimeType) {
                      try {
                          byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                          String safeName = (filename == null || filename.trim().isEmpty())
                              ? "dreams-by-ray-d-file"
                              : filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                          String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                              ? "application/octet-stream"
                              : mimeType;

                          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                              ContentResolver resolver = getContentResolver();
                              ContentValues values = new ContentValues();
                              values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                              values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                              values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                              values.put(MediaStore.Downloads.IS_PENDING, 1);

                              Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                              if (uri == null) {
                                  return "ERR:Impossibile creare il file in Download";
                              }
                              try (OutputStream out = resolver.openOutputStream(uri)) {
                                  if (out == null) {
                                      return "ERR:Impossibile aprire il file in scrittura";
                                  }
                                  out.write(bytes);
                                  out.flush();
                              }
                              values.clear();
                              values.put(MediaStore.Downloads.IS_PENDING, 0);
                              resolver.update(uri, values, null, null);
                          } else {
                              File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                              if (dir == null) {
                                  dir = getFilesDir();
                              }
                              if (!dir.exists()) {
                                  dir.mkdirs();
                              }
                              File outFile = new File(dir, safeName);
                              try (FileOutputStream fos = new FileOutputStream(outFile)) {
                                  fos.write(bytes);
                                  fos.flush();
                              }
                          }

                          runOnUiThread(() ->
                              Toast.makeText(
                                  MainActivity.this,
                                  "Salvato in Download: " + safeName,
                                  Toast.LENGTH_LONG
                              ).show()
                          );
                          return "OK:" + safeName;
                      } catch (Exception e) {
                          return "ERR:" + e.getMessage();
                      }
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
  "plugins": {
    "SystemBars": {
      "insetsHandling": "disable"
    }
  },
  "android": {
    "allowMixedContent": true,
    "backgroundColor": "#090B12",
    "adjustMarginsForEdgeToEdge": "disable"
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
  return standaloneHtmlRaw;
}
