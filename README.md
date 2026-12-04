# Dreams by Ray D — Il Linguaggio dei Sogni

Applicazione di interpretazione onirica junghiana con diario personale, mappa dei simboli, download diretto di schede **PDF** e **JPG**, pagina rappresentativa **GitHub Pages** (`docs/index.html`) e build automatica **Android APK** (`Dreams-by-Ray-D.apk`) tramite GitHub Actions + Capacitor.

## Pubblicare su GitHub (Pagina Web + Download APK reale)
1. Carica questo repository su GitHub (branch `main`).
2. Vai su **Settings → Pages** e imposta **Source: GitHub Actions**.
3. Ad ogni push su `main` (o avviando manualmente **Build Android APK & Deploy GitHub Pages** nella scheda **Actions**):
   - Viene compilato il file nativo **`Dreams-by-Ray-D.apk`** con Java 21, Gradle e Capacitor.
   - Viene pubblicata una **GitHub Release** con il download diretto di `Dreams-by-Ray-D.apk`.
   - Viene pubblicata la pagina rappresentativa (`docs/index.html`) su **GitHub Pages** con il tasto **Scarica APK** collegato direttamente al file `.apk` e il link alla web app (`/app/`).

## Avvio locale
```bash
npm install
npm run dev
```
L'app risponde su `http://localhost:3000`.
