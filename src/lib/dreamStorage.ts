import type { DreamEntry, JournalStats, SymbolFrequency } from '../types/dream';

const STORAGE_KEY = 'dreams_by_ray_d_journal_v1';

export function loadDreams(): DreamEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistDreams(dreams: DreamEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dreams));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveDreamEntry(entry: DreamEntry): DreamEntry[] {
  const existing = loadDreams();
  const filtered = existing.filter((d) => d.id !== entry.id);
  const next = [entry, ...filtered];
  persistDreams(next);
  return next;
}

export function deleteDreamEntry(id: string): DreamEntry[] {
  const next = loadDreams().filter((d) => d.id !== id);
  persistDreams(next);
  return next;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function computeJournalStats(dreams: DreamEntry[]): JournalStats {
  const totalDreams = dreams.length;
  const totalWords = dreams.reduce((acc, d) => acc + countWords(d.dreamText), 0);
  const averageWords = totalDreams > 0 ? Math.round(totalWords / totalDreams) : 0;

  const symbolMap = new Map<string, number>();
  const themeMap = new Map<string, number>();
  const archetypeMap = new Map<string, number>();

  for (const dream of dreams) {
    if (dream.archetype) {
      const key = dream.archetype.trim();
      archetypeMap.set(key, (archetypeMap.get(key) ?? 0) + 1);
    }
    for (const s of dream.symbols ?? []) {
      const key = s.symbol.trim();
      if (key) symbolMap.set(key, (symbolMap.get(key) ?? 0) + 1);
    }
    for (const t of dream.themes ?? []) {
      const key = t.trim();
      if (key) themeMap.set(key, (themeMap.get(key) ?? 0) + 1);
    }
  }

  const sortFreq = (m: Map<string, number>): SymbolFrequency[] =>
    Array.from(m.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'it'));

  const topSymbols = sortFreq(symbolMap).slice(0, 12);
  const topThemes = sortFreq(themeMap).slice(0, 10);
  const topArchetypes = sortFreq(archetypeMap);

  return {
    totalDreams,
    totalWords,
    averageWords,
    topSymbols,
    topThemes,
    topArchetype: topArchetypes[0]?.label ?? null,
  };
}

export function formatItalianDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('it-IT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDreamAsPlainText(dream: DreamEntry): string {
  const symbolLines = (dream.symbols ?? [])
    .map((s) => `• ${s.symbol}: ${s.meaning}`)
    .join('\n');

  return [
    `DREAMS BY RAY D — IL LINGUAGGIO DEI SOGNI`,
    `${dream.title}`,
    `Data: ${formatItalianDate(dream.createdAt)} · Archetipo: ${dream.archetype} · Tonalità: ${dream.emotionalTone}`,
    '',
    `RACCONTO DEL SOGNO`,
    dream.dreamText,
    '',
    `SINTESI ONIRICA`,
    dream.summary,
    '',
    `LETTURA JUNGHIANA`,
    dream.jungianReading,
    '',
    `SIMBOLI CHIAVE`,
    symbolLines,
    '',
    `TEMI RICORRENTI`,
    (dream.themes ?? []).join(' · '),
    '',
    `DOMANDA PER LA RIFLESSIONE`,
    dream.reflectionQuestion,
  ].join('\n');
}

export function encodeSharedDream(dream: DreamEntry): string {
  const compact = {
    t: dream.title,
    a: dream.archetype,
    e: dream.emotionalTone,
    s: dream.summary,
    j: dream.jungianReading,
    sy: dream.symbols,
    th: dream.themes,
    r: dream.reflectionQuestion,
    m: dream.visualMotif,
    d: dream.dreamText,
    c: dream.createdAt,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeSharedDream(encoded: string): DreamEntry | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const binary = atob(base64 + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    if (!data?.t || !data?.j) return null;
    return {
      id: 'shared',
      title: String(data.t),
      archetype: String(data.a ?? 'Il Sé'),
      emotionalTone: String(data.e ?? 'Sospensione'),
      summary: String(data.s ?? ''),
      jungianReading: String(data.j),
      symbols: Array.isArray(data.sy) ? data.sy : [],
      themes: Array.isArray(data.th) ? data.th : [],
      reflectionQuestion: String(data.r ?? ''),
      visualMotif: data.m ?? 'observatory',
      dreamText: String(data.d ?? ''),
      createdAt: String(data.c ?? new Date().toISOString()),
    };
  } catch {
    return null;
  }
}
