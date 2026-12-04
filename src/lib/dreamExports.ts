import { jsPDF } from 'jspdf';
import type { DreamEntry } from '../types/dream';
import { formatItalianDate } from './dreamStorage';
import { getDreamPlate } from './dreamArtworks';

interface AndroidFileBridge {
  saveFile: (base64Data: string, filename: string, mimeType: string) => string;
}

function getAndroidFileBridge(): AndroidFileBridge | null {
  const win = window as unknown as { AndroidFileBridge?: AndroidFileBridge };
  return win.AndroidFileBridge && typeof win.AndroidFileBridge.saveFile === 'function'
    ? win.AndroidFileBridge
    : null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Impossibile convertire il file in base64.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Errore lettura file.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality = 0.93): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            try {
              const dataUrl = canvas.toDataURL('image/jpeg', quality);
              const base64 = dataUrl.split(',')[1] || '';
              const bin = atob(base64);
              const bytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
              resolve(new Blob([bytes], { type: 'image/jpeg' }));
            } catch (err) {
              reject(err);
            }
          }
        },
        'image/jpeg',
        quality
      );
    } else {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const base64 = dataUrl.split(',')[1] || '';
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/jpeg' }));
    }
  });
}

export async function saveBlobFile(
  blob: Blob,
  filename: string,
  mimeType: string
): Promise<'android' | 'share' | 'download'> {
  // 1. Inside Android Capacitor APK: write directly to MediaStore Downloads via native bridge
  const androidBridge = getAndroidFileBridge();
  if (androidBridge) {
    const base64 = await blobToBase64(blob);
    const res = androidBridge.saveFile(base64, filename, mimeType);
    if (res && res.startsWith('OK')) {
      return 'android';
    }
    throw new Error(res || 'Errore salvataggio file su Android.');
  }

  // 2. If running in a restricted mobile viewer (e.g. file:// or content://) where Web Share files is supported
  const isRestrictedMobileScheme =
    window.location.protocol === 'file:' || window.location.protocol === 'content:';
  if (isRestrictedMobileScheme && typeof navigator.share === 'function' && typeof File === 'function') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return 'share';
      }
    } catch {
      // Fall through to standard Blob download
    }
  }

  // 3. Standard browser Blob download with generous revocation window (60s) for mobile browsers
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'download';
}

export async function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8'
): Promise<'android' | 'share' | 'download'> {
  const blob = new Blob([content], { type: mimeType });
  return saveBlobFile(blob, filename, mimeType.split(';')[0]);
}

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'sogno'
  );
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line.slice(0, Math.max(0, line.length - 3))}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportDreamToJpg(dream: DreamEntry): Promise<'android' | 'share' | 'download'> {
  const width = 1200;
  const height = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contesto grafico non disponibile.');
  }

  ctx.fillStyle = '#090B12';
  ctx.fillRect(0, 0, width, height);

  const plate = getDreamPlate(dream.visualMotif);
  const img = await loadImage(plate.src);
  const artHeight = 560;
  if (img) {
    const scale = Math.max(width / img.width, artHeight / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, artHeight);
    ctx.clip();
    ctx.drawImage(img, (width - drawW) / 2, (artHeight - drawH) / 2, drawW, drawH);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, artHeight);
    grad.addColorStop(0, '#13192B');
    grad.addColorStop(1, '#090B12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, artHeight);
  }

  const scrim = ctx.createLinearGradient(0, 120, 0, artHeight);
  scrim.addColorStop(0, 'rgba(9, 11, 18, 0.12)');
  scrim.addColorStop(0.65, 'rgba(9, 11, 18, 0.72)');
  scrim.addColorStop(1, 'rgba(9, 11, 18, 1)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, width, artHeight);

  ctx.strokeStyle = 'rgba(212, 175, 106, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  const marginX = 96;
  const contentW = width - marginX * 2;

  ctx.fillStyle = '#D4AF6A';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText('DREAMS BY RAY D  ·  IL LINGUAGGIO DEI SOGNI', marginX, 104);

  ctx.fillStyle = '#B8BFCE';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${dream.archetype}  ·  ${dream.emotionalTone}  ·  ${formatItalianDate(dream.createdAt)}`,
    marginX,
    510
  );

  ctx.fillStyle = '#F2EFE9';
  ctx.font = '500 62px "Cormorant Garamond", Georgia, serif';
  let cursorY = wrapCanvasText(ctx, dream.title, marginX, 588, contentW, 70, 2);

  cursorY += 16;
  ctx.strokeStyle = 'rgba(242, 239, 233, 0.14)';
  ctx.beginPath();
  ctx.moveTo(marginX, cursorY);
  ctx.lineTo(width - marginX, cursorY);
  ctx.stroke();
  cursorY += 48;

  ctx.fillStyle = '#D4AF6A';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText('SINTESI ONIRICA', marginX, cursorY);
  cursorY += 36;

  ctx.fillStyle = '#E6E1D8';
  ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
  cursorY = wrapCanvasText(ctx, dream.summary, marginX, cursorY, contentW, 42, 4);

  cursorY += 28;
  ctx.fillStyle = '#D4AF6A';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText('LETTURA JUNGHIANA', marginX, cursorY);
  cursorY += 36;

  ctx.fillStyle = '#C7CCD9';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  cursorY = wrapCanvasText(ctx, dream.jungianReading.replace(/\n+/g, ' '), marginX, cursorY, contentW, 38, 8);

  if (dream.symbols.length > 0 && cursorY < 1340) {
    cursorY += 28;
    ctx.fillStyle = '#D4AF6A';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText('SIMBOLI CHIAVE', marginX, cursorY);
    cursorY += 36;

    ctx.fillStyle = '#F2EFE9';
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    const symbolsJoined = dream.symbols.map((s) => s.symbol).join('   ·   ');
    cursorY = wrapCanvasText(ctx, symbolsJoined, marginX, cursorY, contentW, 34, 2);
  }

  const quoteY = Math.max(cursorY + 34, 1410);
  ctx.strokeStyle = 'rgba(212, 175, 106, 0.35)';
  ctx.beginPath();
  ctx.moveTo(marginX, quoteY - 26);
  ctx.lineTo(width - marginX, quoteY - 26);
  ctx.stroke();

  ctx.fillStyle = '#F2EFE9';
  ctx.font = 'italic 28px "Cormorant Garamond", Georgia, serif';
  wrapCanvasText(ctx, `“${dream.reflectionQuestion}”`, marginX, quoteY + 14, contentW, 38, 3);

  ctx.fillStyle = '#7E879D';
  ctx.font = '400 18px "IBM Plex Mono", monospace';
  ctx.fillText('Dreams by Ray D — Archivio Onirico Personale', marginX, height - 76);

  const blob = await canvasToJpegBlob(canvas, 0.93);
  return saveBlobFile(blob, `dreams-by-ray-d-${slugifyTitle(dream.title)}.jpg`, 'image/jpeg');
}

// Normalize smart punctuation to WinAnsi-safe characters for built-in jsPDF serif/sans fonts
function pdfSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, ' | ');
}

function renderDreamIntoPdf(doc: jsPDF, dream: DreamEntry, isFirstPage: boolean): void {
  if (!isFirstPage) {
    doc.addPage();
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;
  const maxWidth = pageWidth - marginX * 2;
  let y = 22;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 20) {
      doc.addPage();
      y = 22;
      drawHeader();
    }
  };

  const drawHeader = () => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 108);
    doc.text('DREAMS BY RAY D  |  IL LINGUAGGIO DEI SOGNI', marginX, 14);
    doc.setDrawColor(214, 211, 209);
    doc.setLineWidth(0.3);
    doc.line(marginX, 16.5, pageWidth - marginX, 16.5);
    y = 24;
  };

  drawHeader();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(138, 106, 46);
  doc.text(
    pdfSafe(`${dream.archetype}  |  ${dream.emotionalTone}  |  ${formatItalianDate(dream.createdAt)}`),
    marginX,
    y
  );
  y += 9;

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(pdfSafe(dream.title), maxWidth);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 9 + 4;

  if (dream.summary) {
    doc.setFont('times', 'italic');
    doc.setFontSize(12);
    doc.setTextColor(55, 65, 81);
    const summaryLines = doc.splitTextToSize(pdfSafe(dream.summary), maxWidth);
    ensureSpace(summaryLines.length * 6 + 6);
    doc.text(summaryLines, marginX, y);
    y += summaryLines.length * 6 + 6;
  }

  if (dream.dreamText) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(138, 106, 46);
    doc.text('RACCONTO DEL SOGNO', marginX, y);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const dreamLines = doc.splitTextToSize(pdfSafe(dream.dreamText), maxWidth);
    for (const line of dreamLines) {
      ensureSpace(6);
      doc.text(line, marginX, y);
      y += 5.2;
    }
    y += 5;
  }

  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(138, 106, 46);
  doc.text('LETTURA JUNGHIANA', marginX, y);
  y += 6;

  doc.setFont('times', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(28, 25, 23);
  const paragraphs = dream.jungianReading
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of paragraphs) {
    const lines = doc.splitTextToSize(pdfSafe(para), maxWidth);
    for (const line of lines) {
      ensureSpace(6.5);
      doc.text(line, marginX, y);
      y += 5.8;
    }
    y += 3.5;
  }

  if (dream.symbols.length > 0) {
    ensureSpace(18);
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(138, 106, 46);
    doc.text('SIMBOLI CHIAVE', marginX, y);
    y += 6;

    for (const sym of dream.symbols) {
      const symText = pdfSafe(`${sym.symbol}: ${sym.meaning}`);
      const lines = doc.splitTextToSize(symText, maxWidth - 4);
      ensureSpace(lines.length * 5.5 + 3);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(39, 39, 42);
      doc.text(lines, marginX + 2, y);
      y += lines.length * 5.2 + 2.5;
    }
    y += 3;
  }

  if (dream.themes.length > 0) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(138, 106, 46);
    doc.text('TEMI RICORRENTI', marginX, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const themeLines = doc.splitTextToSize(pdfSafe(dream.themes.join('  |  ')), maxWidth);
    doc.text(themeLines, marginX, y);
    y += themeLines.length * 5.2 + 6;
  }

  if (dream.reflectionQuestion) {
    const qLines = doc.splitTextToSize(pdfSafe(`"${dream.reflectionQuestion}"`), maxWidth);
    ensureSpace(qLines.length * 6.5 + 16);
    doc.setDrawColor(196, 165, 102);
    doc.setLineWidth(0.4);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 7;
    doc.setFont('times', 'italic');
    doc.setFontSize(12.5);
    doc.setTextColor(15, 23, 42);
    doc.text(qLines, marginX, y);
    y += qLines.length * 6 + 3;
    doc.line(marginX, y, pageWidth - marginX, y);
  }
}

async function triggerPdfDownload(doc: jsPDF, filename: string): Promise<'android' | 'share' | 'download'> {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Dreams by Ray D  |  Pagina ${i} di ${pageCount}`, pageWidth / 2, pageHeight - 10, {
      align: 'center',
    });
  }

  const blob = doc.output('blob');
  return saveBlobFile(blob, filename, 'application/pdf');
}

export async function exportDreamToPdf(dream: DreamEntry): Promise<'android' | 'share' | 'download'> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  renderDreamIntoPdf(doc, dream, true);
  return triggerPdfDownload(doc, `dreams-by-ray-d-${slugifyTitle(dream.title)}.pdf`);
}

export async function exportJournalToPdf(dreams: DreamEntry[]): Promise<'android' | 'share' | 'download'> {
  if (dreams.length === 0) return 'download';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  dreams.forEach((dream, index) => {
    renderDreamIntoPdf(doc, dream, index === 0);
  });
  const dateTag = new Date().toISOString().slice(0, 10);
  return triggerPdfDownload(doc, `diario-onirico-dreams-by-ray-d-${dateTag}.pdf`);
}
